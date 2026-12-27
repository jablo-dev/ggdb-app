import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, TemplateRef, ViewChild, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LayoutService } from '../../layout/service/layout.service';
import { GameRecord } from '../../models/record.model';
import { DataService } from '../../service/data.service';
import { DataDisplayService } from '../../service/data-display.service';
import { ToolbarService } from '../../service/toolbar.service';

@Component({
    selector: 'app-backlog',
    imports: [NgTemplateOutlet, RouterLink, TranslatePipe],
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
            this.items.set(Object.values(records).filter((r) => Number(r.backlogItem) === 1));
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
