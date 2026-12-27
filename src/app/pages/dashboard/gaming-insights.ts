import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { GameRecord } from '../../models/record.model';
import { RouterLink } from '@angular/router';
import { catalog } from '../milestones/catalog';

interface Finish {
    record: GameRecord;
    time: number;
    year: number;
    month: number;
}

const dayMs = 86400000;

function duration(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours && hours + ' h', rest && rest + ' min'].filter(Boolean).join(' ');
}

function longestRun(dates: number[], period: (date: number) => number) {
    let count = 0;
    let start = 0;
    let previous = -Infinity;
    let best = { count: 0, start: 0, end: 0 };
    for (const date of dates) {
        const key = period(date);
        if (key !== previous) {
            if (key !== previous + 1) {
                count = 0;
                start = date;
            }
            count++;
            previous = key;
        }
        if (count >= best.count) best = { count, start, end: date };
    }
    return best;
}

function busiest(games: Finish[], key: (game: Finish) => number) {
    const counts = new Map<number, number>();
    let best = { date: 0, count: 0 };
    for (const game of games) {
        const date = key(game);
        const count = (counts.get(date) ?? 0) + 1;
        counts.set(date, count);
        if (count >= best.count) best = { date, count };
    }
    return best;
}

@Component({
    selector: 'app-gaming-insights',
    imports: [TranslatePipe, RouterLink],
    templateUrl: './gaming-insights.html',
    styleUrl: './gaming-insights.scss'
})
export class GamingInsights {
    readonly games = input.required<Finish[]>();
    readonly year = input.required<number>();
    readonly tracking = input.required<boolean>();
    private readonly translate = inject(TranslateService);
    private readonly locale = computed(() => this.translate.currentLang() || 'en');
    private readonly selected = computed(() => this.games().filter((g) => !this.year() || g.year === this.year()));
    private readonly dated = computed(() =>
        this.selected()
            .filter((g) => Number.isFinite(g.year))
            .sort((a, b) => a.time - b.time)
    );
    readonly years = computed(() => [...new Set(this.dated().map((g) => g.year))]);
    readonly mapYear = linkedSignal(() => this.year() || this.years().at(-1) || new Date().getFullYear());
    readonly mapIndex = computed(() => this.years().indexOf(this.mapYear()));

    readonly calendar = computed(() => {
        const year = this.mapYear();
        const days = new Map<number, string[]>();
        for (const g of this.dated()) {
            if (g.year !== year) continue;
            const key = Math.floor(g.time / dayMs);
            const names = days.get(key) ?? [];
            names.push(g.record.name);
            days.set(key, names);
        }
        const monthName = new Intl.DateTimeFormat(this.locale(), { month: 'short', timeZone: 'UTC' });
        const dateName = new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeZone: 'UTC' });
        const weekday = new Intl.DateTimeFormat(this.locale(), { weekday: 'short', timeZone: 'UTC' });
        const start = Date.UTC(year, 0, 1);
        const end = Date.UTC(year + 1, 0, 1);
        const monday = start - ((new Date(start).getUTCDay() + 6) % 7) * dayMs;
        const weekdays = [0, 2, 4].map((i) => weekday.format(monday + i * dayMs));
        const weeks = Math.ceil((end - monday) / (7 * dayMs));
        const cells = Array.from({ length: (end - start) / dayMs }, (_, i) => {
            const time = start + i * dayMs;
            const names = days.get(time / dayMs) ?? [];
            const date = dateName.format(time);
            return { level: Math.min(4, names.length), date, label: names.length ? date + ' · ' + names.join(', ') : '' };
        });
        // Split on a Monday so even mobile layouts keep each week together.
        const offset = (start - monday) / dayMs;
        const split = 26 * 7 - offset;
        const bands = [0, 26].map((first) => ({
            columns: first ? weeks - first : 26,
            offset: first ? 0 : offset,
            cells: first ? cells.slice(split) : cells.slice(0, split),
            months: Array.from({ length: 6 }, (_, i) => {
                const date = Date.UTC(year, (first ? 6 : 0) + i, 1);
                return { name: monthName.format(date), column: i ? Math.round((date - monday) / (7 * dayMs)) - first + 1 : 1 };
            })
        }));
        return { bands, weekdays, active: days.size };
    });
    readonly detail = linkedSignal({ source: this.calendar, computation: () => '' });

    readonly streaks = computed(() => {
        const dates = this.dated().map((g) => Math.floor(g.time / dayMs));
        const format = new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeZone: 'UTC' });
        const runs = [
            longestRun(dates, (d) => d),
            // The Unix epoch was a Thursday. Shift by three days for Monday-based weeks.
            longestRun(dates, (d) => Math.floor((d + 3) / 7)),
            longestRun(dates, (d) => {
                const date = new Date(d * dayMs);
                return date.getUTCFullYear() * 12 + date.getUTCMonth();
            })
        ];
        return runs.map((run, i) => ({
            label: ['days', 'weeks', 'months'][i],
            count: run.count,
            range: run.count ? format.formatRange(run.start * dayMs, run.end * dayMs) : '–'
        }));
    });

    readonly records = computed(() => {
        const games = this.dated();
        const day = (g: Finish) => Date.UTC(g.year, g.month, new Date(g.time).getUTCDate());
        const month = (g: Finish) => Date.UTC(g.year, g.month);
        const dayFormat = new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium', timeZone: 'UTC' });
        const monthFormat = new Intl.DateTimeFormat(this.locale(), { month: 'short', year: 'numeric', timeZone: 'UTC' });
        return [
            { label: 'bestDay', ...busiest(games, day), format: dayFormat },
            { label: 'bestMonth', ...busiest(games, month), format: monthFormat },
            {
                label: 'favMonth',
                ...busiest(
                    games.filter((g) => +g.record.fav === 1),
                    month
                ),
                format: monthFormat
            }
        ];
    });

    readonly playtime = computed(() => {
        const tracked = this.selected().filter((g) => +g.record.playtime > 0);
        if (!tracked.length) return null;
        const total = tracked.reduce((sum, g) => sum + Number(g.record.playtime), 0);
        const longest = tracked.reduce((a, b) => (+a.record.playtime >= +b.record.playtime ? a : b)).record;
        return { count: tracked.length, total: duration(total), average: duration(Math.round(total / tracked.length)), longest: duration(+longest.playtime), name: longest.name };
    });

    readonly milestones = computed(() => {
        const count = this.games().length;
        const goals = catalog.filter(item => item.metric === 'finishes').map(item => item.target);
        const index = goals.filter(n => n <= count).length;
        return { count, next: goals[index], badges: goals.slice(Math.max(0, index - 3), Math.max(4, index + 1)) };
    });
}
