import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Dialog } from 'primeng/dialog';

const topics = {
    playthroughs: { record: 'plus-circle', score: 'star', find: 'search' },
    collection: { add: 'collection', status: 'stoplights', pick: 'pin-angle', finish: 'flag' },
    milestones: { count: 'trophy', progress: 'bar-chart', dates: 'calendar-check' }
};

@Component({
    selector: 'app-page-help',
    imports: [Dialog, TranslatePipe],
    template: `
        @let prefix = 'help.' + page() + '.';
        @let title = (prefix + 'title') | translate;
        <button #trigger type="button" aria-haspopup="dialog" [attr.aria-label]="title" [title]="title" (click)="visible = true">
            <i class="pi pi-question-circle" aria-hidden="true"></i>
        </button>
        <p-dialog [(visible)]="visible" [header]="title" [closeAriaLabel]="'help.close' | translate"
            [modal]="true" [dismissableMask]="true" [draggable]="false" [resizable]="false"
            appendTo="body" [style]="{ width: 'min(34rem, 94vw)' }" (onHide)="trigger.focus()">
            @for (topic of sections(); track topic[0]) {
                <section>
                    <i [class]="'bi bi-' + topic[1]" aria-hidden="true"></i>
                    <div>
                        <h3>{{ prefix + topic[0] + '.title' | translate }}</h3>
                        <p>{{ prefix + topic[0] + '.text' | translate }}</p>
                    </div>
                </section>
            }
            <ng-content />
        </p-dialog>
    `,
    styles: `
        :host { flex: none; }
        button { display: grid; place-items: center; width: 36px; height: 36px; cursor: help;
            border-radius: 50%; border: 0; background: transparent; color: inherit; }
        button i { font-size: 1.3rem; }
        button:hover, button:focus-visible { background: color-mix(in srgb, currentColor 12%, transparent); }
        section { display: flex; gap: 1rem; align-items: flex-start; }
        section + section { margin-top: 1.25rem; }
        section i { display: grid; flex: none; place-items: center; width: 2.4rem; height: 2.4rem;
            background: color-mix(in srgb, var(--primary-color) 14%, transparent); border-radius: 10px; }
        h3 { margin: 0 0 .25rem; font-size: 1rem; font-weight: 650; }
        p { margin: 0; line-height: 1.55; color: var(--text-color-secondary); }
    `
})
export class PageHelpComponent {
    readonly page = input.required<keyof typeof topics>();
    readonly sections = computed(() => Object.entries(topics[this.page()]));
    visible = false;
}
