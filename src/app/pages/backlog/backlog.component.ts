import { AddGameComponent } from '../../components/add-game.component';
import { PageHelpComponent } from '../../components/page-help.component';
import { CollectionStatusComponent, collectionStatuses } from '../../components/collection-status.component';
import { ToastService } from '../../service/toast.service';
import { finalize } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, TemplateRef, ViewChild, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LayoutService } from '../../layout/service/layout.service';
import { GameRecord } from '../../models/record.model';
import { DataService } from '../../service/data.service';
import { DataDisplayService } from '../../service/data-display.service';
import { ToolbarService } from '../../service/toolbar.service';

@Component({
    selector: 'app-backlog',
    imports: [AddGameComponent, PageHelpComponent, CollectionStatusComponent, NgTemplateOutlet, RouterLink, TranslatePipe],
    templateUrl: './backlog.component.html',
    styleUrl: './backlog.component.scss'
})
export class BacklogComponent implements OnInit, OnDestroy {
    @ViewChild('toolbarTemplate', { static: true }) toolbarTemplate!: TemplateRef<unknown>;
    private readonly data = inject(DataService);
    private readonly toolbar = inject(ToolbarService);
    private readonly layout = inject(LayoutService);
    private readonly host = inject(ElementRef<HTMLElement>);
    private readonly key = 'ggdb.backlog.' + this.data.getUsername();
    readonly display = inject(DataDisplayService);
    readonly items = signal<GameRecord[] | null>(null);
    private readonly toast = inject(ToastService);
    private readonly translate = inject(TranslateService);
    readonly pending = signal(new Set<number>());
    readonly statuses = collectionStatuses;
    readonly status = signal(0);
    readonly search = signal('');
    readonly platform = signal('');
    readonly filter = signal<'all' | 'favorites' | 'tracked'>('all');
    readonly sort = signal('newest');
    readonly list = signal(localStorage.getItem(this.key + '.view') === 'list');
    readonly pinned = signal(Number(localStorage.getItem(this.key + '.next')));
    private readonly preview = signal<number | null>(null);
    readonly failed = signal(new Set<number>());
    readonly tracking = computed(() => !!this.layout.layoutConfig().playtimeEnabled);

    readonly platforms = computed(() => {
        const counts = new Map<string, number>();
        for (const game of this.items() ?? []) {
            if (game.location) counts.set(game.location, (counts.get(game.location) ?? 0) + 1);
        }
        return [...counts].sort((a, b) => b[1] - a[1]);
    });

    readonly results = computed(() => {
        const term = this.search().trim().toLowerCase();
        const sort = this.sort();
        const platform = this.platform();
        const filter = this.filter();
        return (this.items() ?? [])
            .filter((game) => {
                if (this.status() && Number(game.backlogItem) !== this.status()) return false;
                if (platform && game.location !== platform) return false;
                if (filter === 'favorites' && !Number(game.fav)) return false;
                if (filter === 'tracked' && this.tracking() && !(game.playtime > 0)) return false;
                return !term || game.name.toLowerCase().includes(term);
            })
            .sort((a, b) => {
                if (sort === 'title') return a.name.localeCompare(b.name);
                if (sort === 'oldest') return a.id - b.id;
                if (sort === 'time' && this.tracking()) return (b.playtime || 0) - (a.playtime || 0);
                return b.id - a.id;
            });
    });

    readonly pick = computed(() => {
        const games = this.results();
        return games.find((g) => g.id === this.preview()) ?? games.find((g) => g.id === this.pinned()) ?? games.find((g) => Number(g.fav)) ?? games[0];
    });

    constructor() {
        afterNextRender(() => this.host.nativeElement.closest('.layout-main')?.scrollTo(0, 0));
    }

    ngOnInit() {
        this.toolbar.setTemplate(this.toolbarTemplate);
        this.data.getAllRecords(this.data.getUsername()).subscribe((records) => {
            this.items.set(Object.values(records).filter((r) => Number(r.backlogItem) > 0));
        });
    }

    changeStatus(game: GameRecord, backlogItem: number) {
        if (this.pending().has(game.id) || Number(game.backlogItem) === backlogItem) return;
        this.pending.update(ids => new Set(ids).add(game.id));
        const updated = { ...game, backlogItem };
        this.data.updateRecord(this.data.getUsername(), updated).pipe(
            finalize(() => this.pending.update(ids => {
                const remaining = new Set(ids);
                remaining.delete(game.id);
                return remaining;
            }))
        ).subscribe(response => {
            if (!response || response.success === false || response.error) {
                this.toast.error(this.translate.instant('notifications.failed'), this.translate.instant('notifications.retry'));
                return;
            }
            this.items.update(items => items?.map(item => item.id === game.id ? updated : item) ?? null);
        });
    }

    setView(list: boolean) {
        this.list.set(list);
        localStorage.setItem(this.key + '.view', list ? 'list' : 'grid');
    }

    choose(id: number) {
        this.preview.set(null);
        const next = this.pinned() === id ? 0 : id;
        this.pinned.set(next);
        localStorage.setItem(this.key + '.next', String(next));
    }

    shuffle() {
        const options = this.results().filter((game) => game !== this.pick());
        if (options.length) this.preview.set(options[Math.floor(Math.random() * options.length)].id);
    }

    reset() {
        this.status.set(0);
        this.search.set('');
        this.platform.set('');
        this.filter.set('all');
    }

    duration(minutes: number) {
        return [minutes >= 60 ? Math.floor(minutes / 60) + ' h' : '', minutes % 60 ? (minutes % 60) + ' min' : ''].filter(Boolean).join(' ');
    }

    missingCover(id: number) {
        this.failed.update((ids) => new Set(ids).add(id));
    }

    ngOnDestroy() {
        this.toolbar.setTemplate(null);
    }
}
