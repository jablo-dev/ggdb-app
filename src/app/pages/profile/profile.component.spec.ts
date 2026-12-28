import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { DataService } from '../../service/data.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideTranslateService(), { provide: DataService, useValue: {} }]
    })
    .compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', await (await fetch('/assets/i18n/en.json')).json());
    translate.use('en');
    fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
  });

  it('shows the Settings heading', () => {
    expect(fixture.nativeElement.querySelector('h2').textContent.trim()).toBe('Settings');
  });
});
