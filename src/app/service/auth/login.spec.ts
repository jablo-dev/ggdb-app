import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { DataService } from '../data.service';
import { Login } from './login';

describe('Login', () => {
    it('reopens the hidden app info panel directly on patch notes', () => {
        TestBed.configureTestingModule({
            imports: [Login],
            providers: [
                provideTranslateService(),
                { provide: DataService, useValue: {} },
                { provide: HttpClient, useValue: { get: () => of([]) } }
            ]
        });
        spyOn(Storage.prototype, 'getItem').and.returnValue(null);
        const save = spyOn(Storage.prototype, 'setItem');
        const fixture = TestBed.createComponent(Login);
        const page: HTMLElement = fixture.nativeElement;
        fixture.detectChanges();

        page.querySelector<HTMLElement>('.pi-times')!.click();
        fixture.detectChanges();
        expect(page.textContent).toContain('Show App Info');

        page.querySelector<HTMLElement>('.pi-receipt')!.click();
        fixture.detectChanges();
        expect(page.querySelector('h2')?.textContent).toBe('Patch Notes');
        expect(save).toHaveBeenCalledWith('ggdb-login-info-visible', 'true');
    });
});
