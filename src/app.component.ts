import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { AppToastBar } from './app/layout/component/app.toast-bar';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule, HttpClientModule, AppToastBar],
    template: `<router-outlet></router-outlet><app-toast-bar />`
})
export class AppComponent {
    constructor(private translate: TranslateService) {
        this.translate.addLangs(['en', 'de']);
        this.translate.setFallbackLang('en');

        const savedLang = localStorage.getItem('language');
        if (savedLang) {
            this.translate.use(savedLang);
        } else {
            this.translate.use('en');
        }
    }
}
