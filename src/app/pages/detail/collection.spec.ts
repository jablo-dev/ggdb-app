import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { ConfirmationService } from 'primeng/api';
import { of } from 'rxjs';
import { LayoutService } from '../../layout/service/layout.service';
import { ClipboardService } from '../../service/clipboard.service';
import { DataService } from '../../service/data.service';
import { IgdbService } from '../../service/igdb.service';
import { DetailComponent } from './detail.component';

describe('Collection detail form', () => {
    it('defaults to backlog, preserves playing and paused, and clears both on exit', () => {
        const createRecord = jasmine.createSpy().and.returnValue(of({ success: true }));
        const updateRecord = jasmine.createSpy().and.returnValue(of({ success: true }));
        const game = { id: 8, name: 'Example', location: 'steam', type: 'Full Release', backlogItem: 3 };
        const data = { createRecord, updateRecord, loginService: { getUsername: () => 'tester' } };
        TestBed.configureTestingModule({
            imports: [DetailComponent],
            providers: [
                provideRouter([]), provideTranslateService(), ConfirmationService,
                { provide: ActivatedRoute, useValue: { queryParams: of({ source: 'collection', record: 'new' }) } },
                { provide: DataService, useValue: data },
                { provide: LayoutService, useValue: {} },
                { provide: ClipboardService, useValue: {} },
                { provide: IgdbService, useValue: {} }
            ]
        });
        spyOn(TestBed.inject(Router), 'navigate');
        const page = TestBed.createComponent(DetailComponent).componentInstance;
        page.ngOnInit();
        expect(page.form.value.backlogItem).toBe(1);
        page.form.patchValue({ ...game, id: 0, backlogItem: 2 });
        page.save();
        expect(createRecord).toHaveBeenCalledWith('tester', jasmine.objectContaining({ backlogItem: 2 }));
        page.initForm({ ...createRecord.calls.first().args[1], ...game });
        page.save();
        expect(updateRecord).toHaveBeenCalledWith('tester', jasmine.objectContaining({ backlogItem: 3 }));
        page.finishGame();
        expect(page.form.value.backlogItem).toBe(0);
        expect(page.form.controls['finishDate'].hasError('required')).toBeTrue();
        page.form.patchValue({ backlogItem: 2 });
        page.cancelGame();
        expect(page.form.value.backlogItem).toBe(0);
        expect(page.form.value.canceled).toBeTrue();
    });
});
