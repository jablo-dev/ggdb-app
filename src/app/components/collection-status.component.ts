import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

// Keep the API values independent of the traffic light display order.
export const collectionStatuses = [
    { value: 1, icon: 'bi-stack', color: '#fb6666' },
    { value: 3, icon: 'bi-pause-fill', color: '#facc15' },
    { value: 2, icon: 'bi-play-fill', color: '#34d399' }
] as const;

@Component({
    selector: 'app-collection-status',
    imports: [TranslatePipe],
    template: `
        <div role="group" [attr.aria-label]="('overview.status' | translate) + ' ' + game()">
            @for (status of statuses; track status.value) {
                @let label = ('collectionStatus.' + status.value) | translate;
                <button type="button" [style.--light]="status.color" [title]="label"
                    [attr.aria-label]="label" [attr.aria-pressed]="value() === status.value"
                    [disabled]="disabled()" (click)="value() !== status.value && changed.emit(status.value)">
                    <i class="bi" [class]="status.icon" aria-hidden="true"></i>
                </button>
            }
        </div>
        <span>{{ ('collectionStatus.' + value()) | translate }}</span>
    `,
    styles: `
        :host, div, button { display: flex; align-items: center; justify-content: center; }
        :host { gap: 5px 10px; flex-wrap: wrap; font-size: .85rem; font-weight: 600; }
        div { background: #171d29; border-radius: 24px; padding: 2px; }
        button { width: 36px; height: 36px; border-radius: 50%; cursor: pointer; background: transparent; border: 0; padding: 0; }
        i { display: grid; place-items: center; border-radius: 50%; width: 24px; height: 24px;
            background: var(--light); color: #141821; opacity: .48; font-size: 15px; }
        button[aria-pressed=true] i { opacity: 1; outline: 2px solid white; outline-offset: 2px; }
        button:enabled:hover i { opacity: 1; }
        button:focus-visible { outline: 2px solid var(--light); outline-offset: 2px; }
        button:disabled { cursor: default; }
    `
})
export class CollectionStatusComponent {
    readonly statuses = collectionStatuses;
    readonly value = input.required<number>();
    readonly game = input('');
    readonly disabled = input(false);
    readonly changed = output<number>();
}
