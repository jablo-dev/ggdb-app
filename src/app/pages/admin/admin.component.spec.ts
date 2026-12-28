import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { DataService } from '../../service/data.service';
import { AdminComponent } from './admin.component';

describe('Admin activity calendar', () => {
    const logs = [
        { timestamp: '03.05.2026 09:00:00', user: 'user1', action: 'login' },
        { timestamp: '2026-05-03 10:30:00', user: 'user2', action: 'login' },
        { timestamp: '2026-05-03T11:00:00', user: 'user2', action: 'create', details: { entry_name: 'Example' } },
        { timestamp: '2026-05-04 12:00:00', user: 'user2', action: 'current-user' },
        { timestamp: '2026-04-30 23:59:59', user: 'user1', action: 'logout' }
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [AdminComponent],
            providers: [
                provideTranslateService(),
                { provide: DataService, useValue: { loginService: { getUsername: () => 'admin' }, getAdminLogs: () => of(logs) } }
            ]
        });
        const translate = TestBed.inject(TranslateService);
        translate.setTranslation('en', { admin: { login: 'Login', create: 'Game added' } });
        translate.use('en');
    });

    it('shows all actions for the latest active date, newest first', () => {
        const fixture = TestBed.createComponent(AdminComponent);
        fixture.detectChanges();
        const root: HTMLElement = fixture.nativeElement;
        const rows = root.querySelectorAll('article');
        expect(rows.length).toBe(3);
        expect(Array.from(rows, row => row.querySelector('.event-heading strong')?.textContent)).toEqual(['Game added', 'Login', 'Login']);
        expect(Array.from(rows, row => row.querySelector('.actor')?.textContent)).toEqual(['user2', 'user2', 'user1']);
        expect(rows[0].querySelector('time')?.textContent).toBe('11:00:00');
        expect(rows[0].textContent).toContain('Example');
        expect(root.querySelector<HTMLElement>('[aria-pressed=true] .preview')?.title).toBe('Game added · user2');
        expect(root.querySelectorAll('[aria-pressed=true] .preview').length).toBe(2);
        expect(root.querySelector('[aria-pressed=true] .count')?.textContent).toBe('3');
    });

    it('shows the username and aligns timestamps on wide screens', () => {
        const fixture = TestBed.createComponent(AdminComponent);
        const root: HTMLElement = fixture.nativeElement;
        root.style.width = '90rem';
        fixture.detectChanges();
        const preview = root.querySelector<HTMLElement>('[aria-pressed=true] .preview span')!;
        expect(preview.textContent).toBe('user2');
        expect(preview.clientWidth).toBeGreaterThan(0);
        expect(preview.scrollWidth).toBeLessThanOrEqual(preview.clientWidth);
        const times = Array.from(root.querySelectorAll('time'), time => time.getBoundingClientRect().right);
        expect(new Set(times).size).toBe(1);
    });

    it('keeps counts and the daily list visible on small screens', () => {
        const fixture = TestBed.createComponent(AdminComponent);
        const root: HTMLElement = fixture.nativeElement;
        root.style.width = '320px';
        fixture.detectChanges();
        expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
        expect(getComputedStyle(root.querySelector('.preview')!).display).toBe('none');
        expect(root.querySelector<HTMLElement>('.count')!.offsetWidth).toBeGreaterThan(0);
        expect(root.querySelector<HTMLElement>('aside')!.offsetTop).toBeGreaterThan(root.querySelector<HTMLElement>('.grid-days')!.offsetTop);
    });

    it('selects an adjacent month and keeps the selected day on refresh', () => {
        const fixture = TestBed.createComponent(AdminComponent);
        fixture.detectChanges();
        const component = fixture.componentInstance;
        expect(component.days()[0].date.getDay()).toBe(1);
        fixture.nativeElement.querySelector('.outside:has(.count)').click();
        component.loadLogs();
        fixture.detectChanges();
        expect(component.selected().getMonth()).toBe(3);
        expect(component.selectedLogs()[0].action).toBe('logout');
        component.changeMonth(1);
        expect(component.selectedLogs().length).toBe(3);
        component.changeMonth(1);
        expect(component.selectedLogs()).toEqual([]);
    });
});
