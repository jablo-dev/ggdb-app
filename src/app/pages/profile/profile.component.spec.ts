import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { DataService } from '../../service/data.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  const records = [
    { name: 'A, "B"', finishDate: '2025-01-01', location: 'STEAM', scoreGameplay: 8, scoreSound: 9, note: '=1+2\nextra' },
    { name: 'Replay', finishDate: '2024-12-31', location: 'PC', replay: 1, canceled: 1 },
    { name: 'Backlog', finishDate: '2023-02-01', backlogItem: '1' }
  ];
  const data = {
    getUsername: () => 'player',
    getAllRecords: (username: string) => of(username === 'player' ? records : []),
    getLoadedRecords: () => records
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideTranslateService(), { provide: DataService, useValue: data }]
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

  let url: jasmine.Spy;
  let name: string;
  beforeEach(() => {
    url = spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
    spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) {
      name = this.download;
    });
  });

  async function download(filename: string) {
    fixture.nativeElement.querySelector('app-playthrough-export button').click();
    expect(name).toBe(filename);
    return (url.calls.mostRecent().args[0] as Blob).text();
  }

  it('exports all playthroughs with only the required fields by default', async () => {
    const csv = await download('playthroughs-all.csv');
    expect(csv).toBe('"Name","Location","End date","Total score"\r\n"A, ""B""","STEAM","2025-01-01","85"\r\n"Replay","PC","2024-12-31","0"');
  });

  it('filters by end year and includes selected notes in both formats', async () => {
    const panel = fixture.nativeElement.querySelector('app-playthrough-export');
    const [format, year] = panel.querySelectorAll('select');
    expect(year.options.length).toBe(3);
    year.value = '2025';
    year.dispatchEvent(new Event('change'));
    const labels = Array.from<HTMLElement>(panel.querySelectorAll('fieldset label'));
    labels.find(label => label.textContent?.trim() === 'Note')!.querySelector('input')!.click();
    fixture.detectChanges();
    const csv = await download('playthroughs-2025.csv');
    expect(csv).toContain('"\'=1+2\nextra"');
    expect(csv).not.toContain('Replay');
    format.value = 'txt';
    format.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const txt = await download('playthroughs-2025.txt');
    expect(txt).toBe('Name: A, "B"\r\nLocation: STEAM\r\nEnd date: 2025-01-01\r\nTotal score: 85\r\nNote: =1+2\nextra');
  });
});
