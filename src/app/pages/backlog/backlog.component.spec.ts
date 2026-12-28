import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, Subject } from 'rxjs';
import { LayoutService } from '../../layout/service/layout.service';
import { DataService } from '../../service/data.service';
import { ToastService } from '../../service/toast.service';
import { BacklogComponent } from './backlog.component';

describe('Collection', () => {
    const records = [0, 1, 2, 3].map(id => ({ id, name: 'Game ' + id, backlogItem: String(id), note: 'Keep me' }));
    let updateRecord: jasmine.Spy;
    let error: jasmine.Spy;

    beforeEach(() => {
        updateRecord = jasmine.createSpy();
        error = jasmine.createSpy();
        TestBed.configureTestingModule({
            imports: [BacklogComponent],
            providers: [
                provideRouter([]), provideTranslateService(),
                { provide: LayoutService, useValue: { layoutConfig: () => ({}) } },
                { provide: ToastService, useValue: { error } },
                { provide: DataService, useValue: { getUsername: () => 'tester', getAllRecords: () => of(records), updateRecord } }
            ]
        });
    });

    it('shows only collection games and saves the selected light in both views', () => {
        const fixture = TestBed.createComponent(BacklogComponent);
        const page = fixture.componentInstance;
        fixture.detectChanges();
        expect(page.results().map(game => game.id)).toEqual([3, 2, 1]);
        updateRecord.and.returnValue(of({ success: true }));
        for (const [list, light, value] of [[false, 2, 2], [true, 0, 1], [true, 1, 3]] as const) {
            page.list.set(list);
            fixture.detectChanges();
            fixture.nativeElement.querySelectorAll('article:first-child app-collection-status button')[light].click();
            fixture.detectChanges();
            expect(updateRecord).toHaveBeenCalledWith('tester', { ...records[3], backlogItem: value });
            expect(page.results()[0].backlogItem).toBe(value);
        }
        page.status.set(3);
        expect(page.results().map(game => game.id)).toEqual([3]);
    });

    it('blocks overlapping saves and retains the original status on failure', () => {
        const fixture = TestBed.createComponent(BacklogComponent);
        fixture.detectChanges();
        const page = fixture.componentInstance;
        const request = new Subject();
        updateRecord.and.returnValue(request);
        page.changeStatus(page.results()[0], 1);
        page.changeStatus(page.results()[0], 2);
        expect(updateRecord).toHaveBeenCalledTimes(1);
        request.next({ success: false });
        request.complete();
        expect(error).toHaveBeenCalled();
        expect(page.pending().size).toBe(0);
        expect(Number(page.results()[0].backlogItem)).toBe(3);
    });
});
