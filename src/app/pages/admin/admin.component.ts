import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { finalize } from 'rxjs';
import { DataService } from '../../service/data.service';

interface AdminLog {
    timestamp: string | number;
    user: string;
    action: string;
    message?: string;
    details?: Record<string, unknown>;
}

const actions = new Map([
    ['login', 'sign-in'], ['logout', 'sign-out'], ['login_failed', 'lock'],
    ['create', 'plus'], ['update', 'pencil'], ['delete', 'trash'], ['error', 'exclamation-triangle']
]);

function parseTimestamp(value: string | number): Date | null {
    const raw = String(value).trim();
    const local = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(.*)$/);
    const iso = local ? `${local[3]}-${local[2].padStart(2, '0')}-${local[1].padStart(2, '0')}${local[4]}` : raw;
    const date = /^\d{10}(\d{3})?$/.test(raw)
        ? new Date(Number(raw) * (raw.length === 10 ? 1000 : 1))
        : new Date(iso.length === 10 && iso.includes('-') ? iso + 'T00:00' : iso.replace(' ', 'T'));
    return isNaN(date.getTime()) ? null : date;
}

function dayKey(date: Date): number {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function activity(log: AdminLog) {
    return {
        ...log,
        date: parseTimestamp(log.timestamp),
        icon: actions.get(log.action) ?? 'info-circle',
        label: actions.has(log.action) ? 'admin.' + log.action : null
    };
}

type Activity = ReturnType<typeof activity>;

@Component({
    selector: 'app-admin',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TranslatePipe],
    templateUrl: './admin.component.html',
    styleUrl: './admin.component.scss'
})
export class AdminComponent implements OnInit {
    private dataService = inject(DataService);
    private translate = inject(TranslateService);
    private locale = computed(() => this.translate.currentLang() || 'en');
    readonly monthFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }));
    readonly dayFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    readonly weekdays = computed(() => {
        const format = new Intl.DateTimeFormat(this.locale(), { weekday: 'short' });
        return Array.from({ length: 7 }, (_, i) => format.format(new Date(2024, 0, 1 + i)));
    });

    loading = false;
    tableView = false;
    hasUndatedLogs = false;
    logs: Activity[] = [];
    readonly selected = signal(new Date());
    private readonly byDay = signal(new Map<number, Activity[]>());
    readonly selectedLogs = computed(() => this.byDay().get(dayKey(this.selected())) ?? []);
    readonly days = computed(() => {
        const selected = this.selected();
        const year = selected.getFullYear();
        const month = selected.getMonth();
        const offset = (new Date(year, month, 1).getDay() + 6) % 7;
        const count = new Date(year, month + 1, 0).getDate();
        const today = dayKey(new Date());
        return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
            const date = new Date(year, month, i - offset + 1);
            const key = dayKey(date);
            const events = this.byDay().get(key) ?? [];
            return { date, key, outside: date.getMonth() !== month, today: key === today,
                selected: key === dayKey(selected), count: events.length, preview: events.slice(0, 2) };
        });
    });

    ngOnInit() {
        this.loadLogs(true);
    }

    loadLogs(initial = false) {
        const username = this.dataService.loginService.getUsername();
        if (!username || this.loading) return;
        this.loading = true;
        this.dataService.getAdminLogs(username).pipe(finalize(() => this.loading = false)).subscribe(data => {
            if (!Array.isArray(data)) return;
            this.logs = data.filter(log => log.action !== 'current-user').map(activity)
                .sort((a, b) => (b.date?.getTime() ?? -Infinity) - (a.date?.getTime() ?? -Infinity));
            const grouped = new Map<number, Activity[]>();
            for (const log of this.logs) {
                if (!log.date) continue;
                const key = dayKey(log.date);
                const entries = grouped.get(key);
                if (entries) entries.push(log);
                else grouped.set(key, [log]);
            }
            this.hasUndatedLogs = this.logs.some(log => !log.date);
            this.byDay.set(grouped);
            if (initial && this.logs[0]?.date) this.selected.set(this.logs[0].date);
        });
    }

    changeMonth(delta: number) {
        const current = this.selected();
        const first = new Date(current.getFullYear(), current.getMonth() + delta, 1);
        const latest = this.logs.find(({ date }) => date && date.getFullYear() === first.getFullYear() && date.getMonth() === first.getMonth());
        this.selected.set(latest?.date ?? first);
    }

    today() {
        this.selected.set(new Date());
    }

    copyDetails(details: unknown) {
        navigator.clipboard.writeText(JSON.stringify(details, null, 2));
    }
}
