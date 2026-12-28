import { PageHelpComponent } from '../../components/page-help.component';
import { Component, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { groups } from './catalog';
import { MilestoneService } from './milestone.service';

@Component({
    selector: 'app-milestones',
    imports: [PageHelpComponent, TranslatePipe],
    templateUrl: './milestones.html',
    styleUrl: './milestones.scss'
})
export class Milestones {
    readonly parseDate = Date.parse;
    private readonly translate = inject(TranslateService);
    readonly items = toSignal(inject(MilestoneService).load());
    readonly groups = groups;
    readonly filters = ['all', 'earned', 'locked'] as const;
    readonly filter = signal<(typeof this.filters)[number]>('all');
    readonly category = signal('any');
    readonly date = computed(() => new Intl.DateTimeFormat(this.translate.currentLang() || 'en', { dateStyle: 'medium', timeZone: 'UTC' }));
    readonly earned = computed(() => this.items()?.filter((item) => item.unlocked).length ?? 0);
    readonly closest = computed(
        () =>
            this.items()
                ?.filter((item) => !item.unlocked)
                .sort((a, b) => b.progress / b.target - a.progress / a.target)[0]
    );
    readonly sections = computed(() =>
        groups
            .filter((group) => this.category() === 'any' || this.category() === group)
            .map((group) => {
                const items = (this.items() ?? []).filter((item) => item.group === group);
                return {
                    group,
                    total: items.length,
                    earned: items.filter((item) => item.unlocked).length,
                    visible: items.filter((item) => this.filter() === 'all' || item.unlocked === (this.filter() === 'earned'))
                };
            })
            .filter((section) => section.visible.length)
    );

    constructor() {
        const host = inject(ElementRef<HTMLElement>).nativeElement;
        afterNextRender(() => host.closest('.layout-main')?.scrollTo(0, 0));
    }
}
