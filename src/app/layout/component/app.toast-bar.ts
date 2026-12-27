import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastService } from '../../service/toast.service';

@Component({
    selector: 'app-toast-bar',
    imports: [RouterLink, TranslatePipe],
    styleUrl: './app.toast-bar.scss',
    template: `
        @for (toast of service.visible(); track toast.id) {
            <div [class]="'notice ' + toast.severity" [style.--life]="toast.life + 'ms'">
                <div class="badge" aria-hidden="true">
                    <svg viewBox="0 0 52 52">
                        <circle cx="26" cy="26" r="24" pathLength="100" />
                        <circle class="timer" cx="26" cy="26" r="24" pathLength="100" (animationend)="service.dismiss(toast.id)" />
                    </svg>
                    <i [class]="'bi bi-' + (toast.icon || icons[toast.severity])"></i>
                </div>
                <div class="copy" [attr.role]="toast.severity === 'error' ? 'alert' : 'status'" aria-atomic="true">
                    @if (toast.severity === 'achievement') {
                        <a routerLink="/milestones" (click)="service.dismiss(toast.id)">
                            <small><i class="bi bi-trophy-fill"></i> {{ 'notifications.unlocked' | translate }}</small>
                            <strong>{{ toast.summary }}</strong>
                            <span>{{ toast.detail }}</span>
                        </a>
                    } @else {
                        <strong>{{ toast.summary }}</strong>
                        @if (toast.detail) {
                            <span>{{ toast.detail }}</span>
                        }
                    }
                </div>
                <button type="button" [attr.aria-label]="'notifications.dismiss' | translate" (click)="service.dismiss(toast.id)">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
        }
    `
})
export class AppToastBar {
    readonly service = inject(ToastService);
    readonly icons = {
        success: 'check-lg',
        error: 'x-lg',
        warn: 'exclamation-triangle',
        info: 'info-lg',
        achievement: 'trophy-fill'
    };
}
