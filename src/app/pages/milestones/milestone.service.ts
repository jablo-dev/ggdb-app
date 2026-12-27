import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DataService } from '../../service/data.service';
import { DataDisplayService } from '../../service/data-display.service';
import { catalog } from './catalog';
import { GameRecord } from '../../models/record.model';
import { evaluateMilestones, MilestoneProgress } from './evaluate';

@Injectable({ providedIn: 'root' })
export class MilestoneService {
    private readonly data = inject(DataService);
    private readonly display = inject(DataDisplayService);

    // A server-backed implementation can return the same definitions and per-user progress.
    load(): Observable<MilestoneProgress[]> {
        return this.data.getAllRecords(this.data.getUsername()).pipe(map((records) => this.evaluate(Object.values(records))));
    }

    newlyUnlocked(before: GameRecord[], saved: GameRecord): MilestoneProgress[] {
        if (saved.backlogItem || saved.canceled) return [];
        const existing = saved.id ? before.find((record) => +record.id === +saved.id) : undefined;
        if (saved.id && (!existing || (!Number(existing.backlogItem) && !Number(existing.canceled)))) return [];

        const earned = new Set(
            this.evaluate(before)
                .filter((item) => item.unlocked)
                .map((item) => item.id)
        );
        const after = before.filter((record) => record !== existing).concat(saved);
        return this.evaluate(after).filter((item) => item.unlocked && !earned.has(item.id));
    }

    private evaluate(records: GameRecord[]) {
        return evaluateMilestones(catalog, records, (game) => this.display.getTotalScore(game));
    }
}
