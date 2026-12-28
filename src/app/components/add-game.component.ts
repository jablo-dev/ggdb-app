import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
    selector: 'app-add-game',
    imports: [RouterLink, TranslatePipe],
    template: `
        @let label = 'backlog.add' | translate;
        <a routerLink="/detail" [queryParams]="{ record: 'new', source: source() }" [title]="label" [attr.aria-label]="label">
            <i class="bi bi-controller" aria-hidden="true"></i>
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
        </a>
    `,
    styles: `
        :host { flex: none; }
        a {
            position: relative;
            display: grid;
            place-items: center;
            width: 42px;
            height: 42px;
            border-radius: 12px;
            background: var(--primary-color);
            color: var(--primary-contrast-color);
            font-size: 24px;
            line-height: 1;
        }
        a:hover { filter: brightness(1.1); }
        a:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 3px; }
        .bi-plus-lg {
            position: absolute;
            top: -3px;
            right: -3px;
            display: grid;
            place-items: center;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            border: 2px solid var(--surface-card);
            background: var(--text-color);
            color: var(--surface-card);
            font-size: 11px;
            -webkit-text-stroke: .7px;
        }
    `
})
export class AddGameComponent {
    readonly source = input.required<'overview' | 'collection'>();
}
