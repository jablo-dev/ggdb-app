import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LayoutService } from '../../layout/service/layout.service';
import { GameRecord } from '../../models/record.model';
import { DataService } from '../../service/data.service';
import { DataDisplayService } from '../../service/data-display.service';
import { GamingInsights } from './gaming-insights';

const categories = ['Gameplay', 'Presentation', 'Narrative', 'Sound', 'Content', 'Pacing', 'Balance', 'Quality', 'UIUX', 'Impression'] as const;

function average(values: number[]) {
    return values.length ? Math.round((values.reduce((sum, n) => sum + n, 0) * 10) / values.length) / 10 : null;
}

const medalMinimum = { gold: 95, silver: 90, bronze: 85 } as const;

function summarize(games: { score: number }[]) {
    const scores = games.map((g) => g.score).filter((n) => n > 0);
    return {
        count: games.length,
        average: average(scores),
        rated: scores.length,
        gold: scores.filter((n) => n >= medalMinimum.gold).length,
        silver: scores.filter((n) => n >= medalMinimum.silver && n < medalMinimum.gold).length,
        bronze: scores.filter((n) => n >= medalMinimum.bronze && n < medalMinimum.silver).length,
        lower: scores.filter((n) => n < medalMinimum.bronze).length
    };
}

@Component({
    selector: 'app-dashboard',
    imports: [RouterLink, TranslatePipe, GamingInsights],
    templateUrl: './dashboard.html',
    styleUrl: './dashboard.scss'
})
export class Dashboard {
    private readonly data = inject(DataService);
    readonly display = inject(DataDisplayService);
    readonly layout = inject(LayoutService);
    readonly translate = inject(TranslateService);
    readonly currentYear = new Date().getFullYear();
    readonly records = signal<GameRecord[] | null>(null);
    readonly year = signal(0);
    readonly metric = signal<'count' | 'average'>('count');
    readonly expanded = signal(false);

    constructor() {
        this.data.getAllRecords(this.data.getUsername()).subscribe((response) => {
            this.records.set(Object.values(response).filter((r) => Number(r.backlogItem) !== 1 && Number(r.canceled) !== 1));
        });
    }

    readonly games = computed(() =>
        (this.records() ?? []).map((record) => {
            const date = new Date(record.finishDate || NaN);
            return {
                record,
                score: this.display.getTotalScore(record),
                year: date.getUTCFullYear(),
                month: date.getUTCMonth(),
                time: date.getTime() || 0
            };
        })
    );

    readonly history = computed(() => {
        const years = new Set([
            this.currentYear,
            this.currentYear - 1,
            ...this.games()
                .map((g) => g.year)
                .filter(Boolean)
        ]);
        return [...years]
            .sort((a, b) => b - a)
            .map((year) => ({
                year,
                ...summarize(this.games().filter((g) => g.year === year))
            }));
    });

    readonly stats = computed(() => {
        const games = this.games().filter((g) => !this.year() || g.year === this.year());
        const summary = summarize(games);
        const platforms = new Map<string, number>();
        for (const { record } of games) {
            if (record.location) platforms.set(record.location, (platforms.get(record.location) ?? 0) + 1);
        }
        const minutes = games.reduce((sum, g) => sum + (+g.record.playtime || 0), 0);
        const months = Array.from({ length: 12 }, (_, month) => ({
            month,
            ...summarize(games.filter((g) => g.month === month))
        }));
        return {
            ...summary,
            months,
            peak: months.reduce((a, b) => (a.count >= b.count ? a : b)),
            favorites: games.filter((g) => +g.record.fav === 1).length,
            replays: games.filter((g) => +g.record.replay === 1).length,
            time: minutes < 60 ? minutes + ' min' : Math.round(minutes / 6) / 10 + ' h',
            platforms: [...platforms].sort((a, b) => b[1] - a[1]),
            top: games
                .filter((g) => g.score)
                .sort((a, b) => b.score - a.score || b.time - a.time)
                .slice(0, 5),
            categories: categories
                .map((name) => ({
                    label: 'entry_card.score_' + name.toLowerCase(),
                    value: average(games.map((g) => Number(g.record[`score${name}`])).filter((n) => n > 0))
                }))
                .sort((a, b) => (b.value ?? 0) - (a.value ?? 0)),
            medals: [
                { label: 'entry_card.tier_gold', range: `${medalMinimum.gold}–100`, value: summary.gold },
                { label: 'entry_card.tier_silver', range: `${medalMinimum.silver}–${medalMinimum.gold - 1}`, value: summary.silver },
                { label: 'entry_card.tier_bronze', range: `${medalMinimum.bronze}–${medalMinimum.silver - 1}`, value: summary.bronze },
                { label: 'dashboard.lower', range: `< ${medalMinimum.bronze}`, value: summary.lower }
            ]
        };
    });

    readonly medalChart = computed(() => {
        const { medals, rated, lower } = this.stats();
        if (!rated) return null;

        const percent = new Intl.NumberFormat(this.translate.currentLang() || 'en', { style: 'percent', maximumFractionDigits: 1 });
        let total = 0;
        const slices = medals.map(({ label, value }, i) => {
            const start = total / rated;
            total += value;
            const color = `var(--slice-${i})`;
            return { label, color, share: percent.format(value / rated), stop: `${color} ${start}turn ${total / rated}turn` };
        });
        return {
            slices,
            fill: `conic-gradient(${slices.map(slice => slice.stop).join(', ')})`,
            awarded: percent.format((rated - lower) / rated)
        };
    });

    readonly chart = computed(() => {
        const metric = this.metric();
        const points = this.year()
            ? this.stats().months.map((m) => ({ label: this.months()[m.month], value: m[metric] }))
            : this.history()
                  .slice()
                  .reverse()
                  .map((y) => ({ label: String(y.year), value: y[metric] }));
        const max = metric === 'average' ? 100 : Math.max(1, ...points.map((p) => p.value ?? 0));
        return points.map((p) => ({ ...p, height: ((p.value ?? 0) * 100) / max }));
    });

    readonly months = computed(() => {
        const format = new Intl.DateTimeFormat(this.translate.currentLang() || 'en', { month: 'short' });
        return Array.from({ length: 12 }, (_, i) => format.format(new Date(2020, i, 1)));
    });

    readonly peaks = computed(() => {
        const years = this.history();
        const best = (key: 'average' | 'gold' | 'silver' | 'bronze' | 'count') => years.reduce((a, b) => ((a[key] ?? 0) >= (b[key] ?? 0) ? a : b)).year;
        return { average: best('average'), gold: best('gold'), silver: best('silver'), bronze: best('bronze'), count: best('count') };
    });
}
