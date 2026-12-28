import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { PageHelpComponent } from './page-help.component';

describe('Page help', () => {
    for (const language of ['en', 'de']) {
        for (const page of ['playthroughs', 'collection', 'milestones']) {
            it(`opens and closes the ${page} guide in ${language}`, async () => {
                TestBed.configureTestingModule({
                    imports: [PageHelpComponent],
                    providers: [provideNoopAnimations(), provideTranslateService()]
                });
                const translations = await (await fetch(`/assets/i18n/${language}.json`)).json();
                const translate = TestBed.inject(TranslateService);
                translate.setTranslation(language, translations);
                translate.use(language);
                const fixture = TestBed.createComponent(PageHelpComponent);
                fixture.componentRef.setInput('page', page);
                fixture.detectChanges();
                const trigger = fixture.nativeElement.querySelector('button');
                const guide = translations.help[page];
                expect(trigger.getAttribute('aria-label')).toBe(guide.title);
                trigger.click();
                fixture.detectChanges();
                await fixture.whenStable();
                const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
                expect(dialog.textContent).toContain(guide.title);
                for (const topic of Object.keys(guide).filter(key => key !== 'title')) {
                    expect(dialog.textContent).toContain(guide[topic].text);
                }
                const close = dialog.querySelector<HTMLButtonElement>('button')!;
                expect(close.getAttribute('aria-label')).toBe(translations.help.close);
                close.click();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(fixture.componentInstance.visible).toBeFalse();
            });
        }
    }
});
