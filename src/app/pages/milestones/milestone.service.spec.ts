import { TestBed } from '@angular/core/testing';
import { GameRecord } from '../../models/record.model';
import { DataService } from '../../service/data.service';
import { MilestoneService } from './milestone.service';

describe('New achievement notifications', () => {
    let milestones: MilestoneService;
    const finish = { id: 0, finishDate: '2026-03-05', scoreGameplay: 7 } as GameRecord;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [{ provide: DataService, useValue: {} }] });
        milestones = TestBed.inject(MilestoneService);
    });

    it('reports all newly unlocked badges without replaying older ones', () => {
        const previous = Array.from({ length: 4 }, (_, i) => ({ ...finish, id: i + 1, finishDate: '2026-03-01' }));
        expect(milestones.newlyUnlocked(previous, finish).map(item => item.id)).toEqual(['finishes-5', 'month-5']);
        expect(milestones.newlyUnlocked([...previous, { ...finish, id: 5 }], finish)).toEqual([]);
    });

    it('counts a backlog completion once but ignores a normal edit', () => {
        const saved = { ...finish, id: 7 };
        expect(milestones.newlyUnlocked([{ ...saved, backlogItem: 1 }], saved).map(item => item.id)).toEqual(['finishes-1']);
        expect(milestones.newlyUnlocked([saved], { ...saved, scoreGameplay: 10 })).toEqual([]);
    });

    it('never awards unfinished or canceled games', () => {
        expect(milestones.newlyUnlocked([], { ...finish, backlogItem: 1 })).toEqual([]);
        expect(milestones.newlyUnlocked([], { ...finish, canceled: 1 })).toEqual([]);
    });
});
