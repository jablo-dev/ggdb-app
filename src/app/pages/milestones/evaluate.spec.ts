import type { GameRecord } from '../../models/record.model';
import { catalog } from './catalog';
import { evaluateMilestones } from './evaluate';

function finish(finishDate: string, extra: Partial<GameRecord> = {}) {
    return { finishDate, ...extra } as GameRecord;
}

function badges(records: GameRecord[]) {
    const results = evaluateMilestones(catalog, records, (game) => game.scoreGameplay * 10);
    return (id: string) => results.find((item) => item.id === id)!;
}

describe('Milestone progress', () => {
    it('uses unique IDs and includes the lifetime thresholds', () => {
        expect(new Set(catalog.map((item) => item.id)).size).toBe(catalog.length);
        const games = Array.from({ length: 500 }, () => finish('2024-02-20'));
        const badge = badges(games);
        for (const goal of [25, 50, 100, 150, 200, 300, 500]) expect(badge('finishes-' + goal).unlocked).toBeTrue();
        expect(badge('finishes-750').progress).toBe(500);
        expect(badge('finishes-750').unlocked).toBeFalse();
    });

    it('finds the first qualifying month independent of input order and separates years', () => {
        const games = ['2025-01-02', '2024-01-04', '2024-01-03', '2024-01-02', '2024-01-01'].map((day) => finish(day));
        expect(badges(games)('month-5').progress).toBe(4);
        games.unshift(finish('2024-01-09'), finish('2024-01-06'));
        expect(badges(games)('month-5').unlockedOn).toBe('2024-01-06');
    });

    it('excludes canceled and backlog records and keeps invalid dates out of calendar goals', () => {
        const collection = [1, 2, 3].map(backlogItem => finish('2024-02-29', { backlogItem }));
        const badge = badges([finish('2024-02-29', { canceled: 1 }), ...collection, finish('2023-02-29')]);
        expect(badge('finishes-5').progress).toBe(1);
        expect(badge('finishes-1').unlockedOn).toBeNull();
        expect(badge('leap-1').unlocked).toBeFalse();
        expect(badge('month-5').progress).toBe(0);
    });

    it('counts runs across year boundaries without counting the same day twice', () => {
        const badge = badges(['2023-12-31', '2024-01-01', '2024-01-01', '2024-01-02', '2024-02-29', '2024-04-04'].map((day) => finish(day)));
        expect(badge('days-3').unlockedOn).toBe('2024-01-02');
        expect(badge('days-7').progress).toBe(3);
        expect(badge('months-6').progress).toBe(3);
        expect(badge('leap-1').unlocked).toBeTrue();
    });

    it('distinguishes monthly and lifetime platform variety', () => {
        const badge = badges([finish('2024-02-01', { location: 'STEAM' }), finish('2024-02-08', { location: 'STEAM' }), finish('2024-02-09', { location: 'GOG' }), finish('2024-03-01', { location: 'XBOX' })]);
        expect(badge('platforms-3').unlocked).toBeTrue();
        expect(badge('variety-3').progress).toBe(2);
    });
});
