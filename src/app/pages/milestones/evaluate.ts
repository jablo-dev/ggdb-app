import type { GameRecord } from '../../models/record.model';
import type { Metric, MilestoneDefinition } from './catalog';

export interface MilestoneProgress extends MilestoneDefinition {
    progress: number;
    unlocked: boolean;
    unlockedOn: string | null;
}

const dayMs = 86400000;

function finishDay(record: GameRecord) {
    const date = record.finishDate?.slice(0, 10);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const time = Date.parse(date);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? date : null;
}

// Replay recorded finishes in order so the first qualifying date survives later streak resets.
// Undated games can advance lifetime counts but cannot establish a calendar achievement.
export function evaluateMilestones(definitions: readonly MilestoneDefinition[], records: GameRecord[], score: (game: GameRecord) => number): MilestoneProgress[] {
    const games = records
        .filter((r) => Number(r.backlogItem) !== 1 && Number(r.canceled) !== 1)
        .map((record) => ({ record, date: finishDay(record) }))
        .sort((a, b) => (a.date ?? '9999-99-99').localeCompare(b.date ?? '9999-99-99'));
    const progress: Record<Metric, number> = {
        finishes: 0,
        day: 0,
        month: 0,
        year: 0,
        weekdays: 0,
        leap: 0,
        days: 0,
        months: 0,
        platforms: 0,
        variety: 0,
        favorites: 0,
        replays: 0,
        gold: 0,
        perfect: 0,
        reviews: 0
    };
    const platforms = new Set<string>();
    const monthlyPlatforms = new Set<string>();
    const weekdays = new Set<number>();
    const dates = new Map<string, string | null>();
    let lastDay = -Infinity,
        lastMonth = -Infinity,
        lastYear = -Infinity;
    let daily = 0,
        monthly = 0,
        yearly = 0,
        dayRun = 0,
        monthRun = 0;

    for (const { record, date } of games) {
        progress.finishes++;
        if (+record.fav === 1) progress.favorites++;
        if (+record.replay === 1) progress.replays++;
        const rating = score(record);
        if (rating >= 95) progress.gold++;
        if (rating === 100) progress.perfect++;
        if (
            [record.scoreGameplay, record.scorePresentation, record.scoreNarrative, record.scoreQuality, record.scoreSound, record.scoreContent, record.scorePacing, record.scoreBalance, record.scoreUIUX, record.scoreImpression].every(
                (value) => value > 0
            )
        )
            progress.reviews++;
        const platform = record.location?.trim();
        if (platform) progress.platforms = platforms.add(platform).size;
        if (date) {
            const when = new Date(date);
            const day = when.getTime() / dayMs;
            const year = when.getUTCFullYear();
            const month = year * 12 + when.getUTCMonth();
            if (day !== lastDay) {
                daily = 0;
                dayRun = day === lastDay + 1 ? dayRun + 1 : 1;
                lastDay = day;
            }
            if (month !== lastMonth) {
                monthly = 0;
                monthlyPlatforms.clear();
                monthRun = month === lastMonth + 1 ? monthRun + 1 : 1;
                lastMonth = month;
            }
            if (year !== lastYear) {
                yearly = 0;
                lastYear = year;
            }
            progress.day = Math.max(progress.day, ++daily);
            progress.month = Math.max(progress.month, ++monthly);
            progress.year = Math.max(progress.year, ++yearly);
            progress.days = Math.max(progress.days, dayRun);
            progress.months = Math.max(progress.months, monthRun);
            progress.weekdays = weekdays.add(when.getUTCDay()).size;
            if (date.endsWith('-02-29')) progress.leap = 1;
            if (platform) progress.variety = Math.max(progress.variety, monthlyPlatforms.add(platform).size);
        }
        for (const item of definitions) {
            if (progress[item.metric] >= item.target && !dates.has(item.id)) dates.set(item.id, date);
        }
    }
    return definitions.map((item) => ({
        ...item,
        progress: Math.min(item.target, progress[item.metric]),
        unlocked: dates.has(item.id),
        unlockedOn: dates.get(item.id) ?? null
    }));
}
