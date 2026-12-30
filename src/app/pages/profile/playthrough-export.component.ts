import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { GameRecord } from '../../models/record.model';
import { DataService } from '../../service/data.service';
import { DataDisplayService } from '../../service/data-display.service';

const required = {
    name: 'export.name',
    location: 'detail.location',
    finishDate: 'export.endDate',
    totalScore: 'export.totalScore'
};

const optional = {
    type: 'detail.type',
    status: 'overview.status',
    createDate: 'export.created',
    playtime: 'export.minutes',
    fav: 'detail.favorite',
    replay: 'detail.replay',
    replayValue: 'detail.replay_value',
    mainQuestDone: 'detail.main_quest_finished',
    canceled: 'detail.canceled',
    note: 'detail.note',
    cover: 'detail.cover',
    scoreGameplay: 'entry_card.score_gameplay',
    scorePresentation: 'entry_card.score_presentation',
    scoreNarrative: 'entry_card.score_narrative',
    scoreQuality: 'entry_card.score_quality',
    scoreSound: 'entry_card.score_sound',
    scoreContent: 'entry_card.score_content',
    scorePacing: 'entry_card.score_pacing',
    scoreBalance: 'entry_card.score_balance',
    scoreUIUX: 'entry_card.score_uiux',
    scoreImpression: 'entry_card.score_impression'
} satisfies Partial<Record<keyof GameRecord, string>>;

type OptionalField = keyof typeof optional;

function endYear(record: GameRecord): string {
    return record.finishDate?.match(/^(\d{4})-\d{2}-\d{2}/)?.[1] ?? '';
}

function csvCell(value: string): string {
    // Prevent user-entered text from being evaluated as a spreadsheet formula.
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replace(/"/g, '""') + '"';
}

@Component({
    selector: 'app-playthrough-export',
    imports: [FormsModule, ButtonModule, TranslatePipe],
    templateUrl: './playthrough-export.component.html'
})
export class PlaythroughExportComponent {
    private readonly data = inject(DataService);
    private readonly display = inject(DataDisplayService);
    private readonly translate = inject(TranslateService);
    readonly requiredLabels = Object.values(required);
    readonly fields = Object.keys(optional) as OptionalField[];
    readonly labels = optional;
    readonly selected: Partial<Record<OptionalField, boolean>> = {};
    readonly records = signal<GameRecord[] | null | undefined>(undefined);
    readonly year = signal('');
    readonly years = computed(() => [...new Set(this.records()?.map(endYear).filter(Boolean))].sort().reverse());
    readonly matches = computed(() => this.records()?.filter(record => !this.year() || endYear(record) === this.year()) ?? []);
    format: 'csv' | 'txt' = 'csv';

    constructor() {
        this.data.getAllRecords(this.data.getUsername()).pipe(takeUntilDestroyed()).subscribe(() => {
            this.records.set(this.data.getLoadedRecords()?.filter(record => !Number(record.backlogItem)) ?? null);
        });
    }

    download(): void {
        const records = this.matches();
        if (!records.length) return;

        const extras = this.fields.filter(key => this.selected[key]);
        const headers = [...this.requiredLabels, ...extras.map(key => optional[key])].map(key => this.translate.instant(key));
        const rows = records.map(record => [
            record.name, record.location, record.finishDate, this.display.getTotalScore(record),
            ...extras.map(key => record[key])
        ].map(value => String(value ?? '')));

        const csv = this.format === 'csv';
        const content = csv
            ? '\uFEFF' + [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')
            : rows.map(row => row.map((value, i) => headers[i] + ': ' + value).join('\r\n')).join('\r\n\r\n');

        const blob = new Blob([content], { type: (csv ? 'text/csv' : 'text/plain') + ';charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `playthroughs-${this.year() || 'all'}.${this.format}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}
