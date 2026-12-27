export const groups = ['career', 'pace', 'streaks', 'collection', 'ratings'] as const;
export type Metric = 'finishes' | 'day' | 'month' | 'year' | 'weekdays' | 'leap' | 'days' | 'months' | 'platforms' | 'variety' | 'favorites' | 'replays' | 'gold' | 'perfect' | 'reviews';

export interface MilestoneDefinition {
    id: string;
    group: (typeof groups)[number];
    metric: Metric;
    target: number;
    icon: string;
    rule?: string;
}

// Stable IDs double as translation keys. Keep them unchanged if a badge is renamed.
export const catalog: readonly MilestoneDefinition[] = [
    { id: 'finishes-1', group: 'career', metric: 'finishes', target: 1, icon: 'trophy', rule: 'first' },
    { id: 'finishes-5', group: 'career', metric: 'finishes', target: 5, icon: 'trophy' },
    { id: 'finishes-10', group: 'career', metric: 'finishes', target: 10, icon: 'trophy' },
    { id: 'finishes-25', group: 'career', metric: 'finishes', target: 25, icon: 'trophy' },
    { id: 'finishes-50', group: 'career', metric: 'finishes', target: 50, icon: 'trophy' },
    { id: 'finishes-100', group: 'career', metric: 'finishes', target: 100, icon: 'trophy' },
    { id: 'finishes-150', group: 'career', metric: 'finishes', target: 150, icon: 'trophy' },
    { id: 'finishes-200', group: 'career', metric: 'finishes', target: 200, icon: 'trophy' },
    { id: 'finishes-300', group: 'career', metric: 'finishes', target: 300, icon: 'trophy' },
    { id: 'finishes-500', group: 'career', metric: 'finishes', target: 500, icon: 'trophy' },
    { id: 'finishes-750', group: 'career', metric: 'finishes', target: 750, icon: 'trophy' },
    { id: 'finishes-1000', group: 'career', metric: 'finishes', target: 1000, icon: 'trophy' },
    { id: 'finishes-1500', group: 'career', metric: 'finishes', target: 1500, icon: 'trophy' },
    { id: 'finishes-2000', group: 'career', metric: 'finishes', target: 2000, icon: 'trophy' },
    { id: 'day-2', group: 'pace', metric: 'day', target: 2, icon: 'lightning-charge' },
    { id: 'day-3', group: 'pace', metric: 'day', target: 3, icon: 'lightning-charge' },
    { id: 'month-5', group: 'pace', metric: 'month', target: 5, icon: 'calendar3' },
    { id: 'month-10', group: 'pace', metric: 'month', target: 10, icon: 'calendar3' },
    { id: 'month-20', group: 'pace', metric: 'month', target: 20, icon: 'calendar3' },
    { id: 'year-25', group: 'pace', metric: 'year', target: 25, icon: 'calendar-range' },
    { id: 'year-52', group: 'pace', metric: 'year', target: 52, icon: 'calendar-range' },
    { id: 'year-100', group: 'pace', metric: 'year', target: 100, icon: 'calendar-range' },
    { id: 'weekdays-7', group: 'pace', metric: 'weekdays', target: 7, icon: 'calendar-week' },
    { id: 'leap-1', group: 'pace', metric: 'leap', target: 1, icon: 'calendar-event' },
    { id: 'days-3', group: 'streaks', metric: 'days', target: 3, icon: 'fire' },
    { id: 'days-7', group: 'streaks', metric: 'days', target: 7, icon: 'fire' },
    { id: 'months-3', group: 'streaks', metric: 'months', target: 3, icon: 'infinity' },
    { id: 'months-6', group: 'streaks', metric: 'months', target: 6, icon: 'infinity' },
    { id: 'months-12', group: 'streaks', metric: 'months', target: 12, icon: 'infinity' },
    { id: 'months-24', group: 'streaks', metric: 'months', target: 24, icon: 'infinity' },
    { id: 'platforms-3', group: 'collection', metric: 'platforms', target: 3, icon: 'display' },
    { id: 'platforms-5', group: 'collection', metric: 'platforms', target: 5, icon: 'display' },
    { id: 'platforms-10', group: 'collection', metric: 'platforms', target: 10, icon: 'display' },
    { id: 'variety-3', group: 'collection', metric: 'variety', target: 3, icon: 'layers' },
    { id: 'favorites-5', group: 'collection', metric: 'favorites', target: 5, icon: 'heart' },
    { id: 'favorites-25', group: 'collection', metric: 'favorites', target: 25, icon: 'heart' },
    { id: 'replays-5', group: 'collection', metric: 'replays', target: 5, icon: 'arrow-repeat' },
    { id: 'replays-10', group: 'collection', metric: 'replays', target: 10, icon: 'arrow-repeat' },
    { id: 'gold-1', group: 'ratings', metric: 'gold', target: 1, icon: 'award', rule: 'firstGold' },
    { id: 'gold-5', group: 'ratings', metric: 'gold', target: 5, icon: 'award' },
    { id: 'gold-25', group: 'ratings', metric: 'gold', target: 25, icon: 'award' },
    { id: 'perfect-1', group: 'ratings', metric: 'perfect', target: 1, icon: 'stars' },
    { id: 'reviews-10', group: 'ratings', metric: 'reviews', target: 10, icon: 'sliders2' },
    { id: 'reviews-50', group: 'ratings', metric: 'reviews', target: 50, icon: 'sliders2' }
];
