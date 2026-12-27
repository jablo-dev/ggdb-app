import { Component, DestroyRef, ElementRef, OnInit, afterNextRender, inject, TemplateRef, ViewChild, OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ScoreFlamesDirective } from './score-flames.directive';

// PrimeNG Modules
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { FloatLabelModule } from 'primeng/floatlabel';
import { ButtonModule } from 'primeng/button';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { RadioButton } from 'primeng/radiobutton';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import { RecordType } from '../../enum/type.enum';
import { Locations } from '../../enum/location.enum';
import { ActivatedRoute, Router } from '@angular/router';
import { LayoutService } from '../../layout/service/layout.service';
import { DataService } from '../../service/data.service';
import { GameRecord } from '../../models/record.model';
import { ToastService } from '../../service/toast.service';
import { ConfirmationService } from 'primeng/api';
import { MilestoneService } from '../milestones/milestone.service';
import { Toolbar } from 'primeng/toolbar';
import { ClipboardService } from '../../service/clipboard.service';
import { IgdbService, IgdbCover, IgdbGame } from '../../service/igdb.service';
import { AutoComplete } from 'primeng/autocomplete';
import { ToolbarService } from '../../service/toolbar.service';
import { DataDisplayService } from '../../service/data-display.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize, map, of, Subscription, switchMap } from 'rxjs';

@Component({
    selector: 'app-detail',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, InputTextModule, ToggleSwitchModule, SelectModule, InputNumberModule, DatePickerModule, TextareaModule, FloatLabelModule, ButtonModule, TooltipModule, DialogModule, ProgressSpinnerModule, AutoComplete, TranslatePipe, ScoreFlamesDirective],
    templateUrl: './detail.component.html',
    styleUrl: './detail.component.scss'
})
export class DetailComponent implements OnInit, OnDestroy {
    @ViewChild('toolbarTemplate', { static: true }) toolbarTemplate!: TemplateRef<any>;

    private source: string | null = null;
    private original?: GameRecord;
    private readonly destroyRef = inject(DestroyRef);
    private readonly milestones = inject(MilestoneService);
    saving = false;
    dataDisplay: DataDisplayService = inject(DataDisplayService);
    form!: FormGroup;
    formEditable = false;
    isGeneratingCard = false;
    dataService = inject(DataService);
    recordTypes = Object.values(RecordType);
    locationTypes = Object.keys(Locations).map(key => ({
        label: Locations[key as keyof typeof Locations],
        value: key
    }));

    layoutService: LayoutService = inject(LayoutService);
    private toolbarService = inject(ToolbarService);

    scoreFields: string[] = ['scoreGameplay', 'scorePresentation', 'scoreNarrative', 'scoreQuality', 'scoreSound', 'scoreContent', 'scorePacing', 'scoreBalance', 'scoreUIUX', 'scoreImpression'];

    coverDialogVisible = false;
    coverSearchLoading = false;
    coverResults: IgdbCover[] = [];
    selectedCoverUrl: string | null = null;

    gameSuggestions: IgdbGame[] = [];

    playtimeDialogVisible = false;
    customHoursToAdd = 1;

    private readonly translate = inject(TranslateService);
    private langChangeSubscription: Subscription = new Subscription();

    scoreFieldComments: Record<string, string> = {};

    replayValueOptions: { value: number; label: string }[] = [];

    updateOptions() {
        this.scoreFieldComments = {
            scoreGameplay: this.translate.instant('detail.score_comments.scoreGameplay'),
            scorePresentation: this.translate.instant('detail.score_comments.scorePresentation'),
            scoreNarrative: this.translate.instant('detail.score_comments.scoreNarrative'),
            scoreQuality: this.translate.instant('detail.score_comments.scoreQuality'),
            scoreSound: this.translate.instant('detail.score_comments.scoreSound'),
            scoreContent: this.translate.instant('detail.score_comments.scoreContent'),
            scorePacing: this.translate.instant('detail.score_comments.scorePacing'),
            scoreBalance: this.translate.instant('detail.score_comments.scoreBalance'),
            scoreUIUX: this.translate.instant('detail.score_comments.scoreUIUX'),
            scoreImpression: this.translate.instant('detail.score_comments.scoreImpression')
        };

        this.replayValueOptions = [
            { value: 1, label: this.translate.instant('detail.replay_values.1') },
            { value: 2, label: this.translate.instant('detail.replay_values.2') },
            { value: 3, label: this.translate.instant('detail.replay_values.3') },
            { value: 4, label: this.translate.instant('detail.replay_values.4') },
            { value: 5, label: this.translate.instant('detail.replay_values.5') }
        ];
    }

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private route: ActivatedRoute,
        private toast: ToastService,
        private confirmationService: ConfirmationService,
        private clipboardService: ClipboardService,
        private igdbService: IgdbService
    ) {
        const host = inject(ElementRef<HTMLElement>).nativeElement;
        afterNextRender(() => host.closest('.layout-main')?.scrollTo(0, 0));
    }

    getReplayValueLabel(value: number): string {
        const option = this.replayValueOptions.find(opt => opt.value === value);
        return option ? option.label : '';
    }

    ngOnInit(): void {
        this.updateOptions();
        this.langChangeSubscription = this.translate.onLangChange.subscribe(() => this.updateOptions());
        this.toolbarService.setTemplate(this.toolbarTemplate);
        this.route.queryParams.pipe(
            switchMap(params => {
                this.source = params['source'] || null;
                const id = Number(params['record']);
                if (!id) return of(null);
                return this.dataService.getAllRecords(this.dataService.getUsername()).pipe(
                    map(records => ({ record: Object.values(records).find(r => +r.id === id), finish: params['action'] === 'finish' }))
                );
            }),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(result => {
            if (!result) {
                this.formEditable = true;
                this.initForm();
            } else if (!result.record) {
                this.returnToOverview();
            } else {
                this.formEditable = false;
                this.initForm(result.record);
                if (Number(result.record.backlogItem) === 1 && result.finish) this.finishGame();
            }
        });
    }

    get playtimeEnabled(): boolean {
        return this.layoutService.layoutConfig().playtimeEnabled ?? false;
    }

    initForm(record?: GameRecord): void {
        this.original = record;
        const isBacklog = record ? Number(record.backlogItem) === 1 : this.source === 'backlog';

        this.form = this.fb.group({
            id: [record?.id ?? 0],
            ownerId: [record?.ownerId ?? 0],
            name: [record?.name ?? '', Validators.required],
            status: [record?.status ?? ''],
            type: [record?.type ?? '', Validators.required],
            location: [record?.location ?? '', Validators.required],
            createDate: [record?.createDate ? this.parseStringToDate(record.createDate) : ''],
            finishDate: [record?.finishDate ? this.parseStringToDate(record.finishDate) : '', isBacklog ? [] : [Validators.required]],
            note: [record?.note ?? ''],
            replayValue: [record?.replayValue ?? 1, isBacklog ? [] : [Validators.required]],
            mainQuestDone: [record?.mainQuestDone === 1],
            fav: [record?.fav === 1],
            replay: [record?.replay === 1],
            backlogItem: [isBacklog],
            canceled: [record?.canceled === 1],
            cover: [record?.cover ?? ''],
            playtime: [record?.playtime ?? 0],
            ...Object.fromEntries(this.scoreFields.map((field) => [field, record?.[field as keyof GameRecord] ?? 1])),
            ...Object.fromEntries(this.scoreFields.map((field) => [`${field}Enabled`, record ? record[field as keyof GameRecord] !== 0 : true]))
        });

        if (this.source === 'backlog' && !record?.id) {
            this.form.get('backlogItem')?.disable();
        }

        // Subscribe to backlogItem changes to update validation
        this.form.get('backlogItem')?.valueChanges.subscribe((backlog) => {
            const finishDateControl = this.form.get('finishDate');
            const replayValueControl = this.form.get('replayValue');

            if (backlog) {
                finishDateControl?.clearValidators();
                replayValueControl?.clearValidators();
            } else {
                finishDateControl?.setValidators([Validators.required]);
                replayValueControl?.setValidators([Validators.required]);
            }
            finishDateControl?.updateValueAndValidity();
            replayValueControl?.updateValueAndValidity();
        });

        this.scoreFields.forEach((field) => {
            const toggleControl = this.form.get(`${field}Enabled`);
            const scoreControl = this.form.get(field);

            toggleControl?.valueChanges.subscribe((enabled) => {
                if (!enabled) {
                    scoreControl?.setValue(0);
                } else {
                    if (scoreControl?.value === 0) {
                        scoreControl.setValue(1);
                    }
                }
            });
        });
        if (!this.formEditable) {
            this.form.disable();
        }
    }

    get totalScore(): number {
        const rawValue = this.form.getRawValue();
        const rawRecord: GameRecord = {
            ...rawValue,
            mainQuestDone: rawValue.mainQuestDone ? 1 : 0,
            fav: rawValue.fav ? 1 : 0,
            replay: rawValue.replay ? 1 : 0,
            backlogItem: rawValue.backlogItem ? 1 : 0,
            canceled: rawValue.canceled ? 1 : 0
        };
        return this.dataDisplay.getTotalScore(rawRecord);
    }

    toggleEdit(): void {
        this.formEditable = !this.formEditable;

        if (this.formEditable) {
            this.form.enable();
            if (this.source === 'backlog' && !this.form.get('id')?.value) {
                this.form.get('backlogItem')?.disable();
            }
        } else {
            this.initForm(this.original);
        }
    }

    finishGame(): void {
        this.formEditable = true;
        this.form.enable();
        this.form.get('backlogItem')?.enable();
        this.form.patchValue({
            backlogItem: false,
            mainQuestDone: true
        });
        // The valueChanges subscription in initForm will handle validators
    }

    cancelGame(): void {
        this.formEditable = true;
        this.form.enable();
        this.form.get('backlogItem')?.enable();
        this.form.patchValue({
            backlogItem: false,
            canceled: true
        });
    }

    save(): void {
        if (this.saving) return;
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const raw = this.form.getRawValue();
        const payload = {
            id: raw.id,
            name: raw.name,
            status: raw.status,
            type: raw.type,
            location: raw.location,
            createDate: raw.createDate ? this.formatDateToString(raw.createDate) : '',
            finishDate: raw.finishDate ? this.formatDateToString(raw.finishDate) : '',
            note: raw.note,
            replay: raw.replay ? 1 : 0,
            mainQuestDone: raw.mainQuestDone ? 1 : 0,
            fav: raw.fav ? 1 : 0,
            backlogItem: raw.backlogItem ? 1 : 0,
            canceled: raw.canceled ? 1 : 0,
            scoreGameplay: raw.scoreGameplay,
            scorePresentation: raw.scorePresentation,
            scoreNarrative: raw.scoreNarrative,
            scoreQuality: raw.scoreQuality,
            scoreSound: raw.scoreSound,
            scoreContent: raw.scoreContent,
            scorePacing: raw.scorePacing,
            scoreBalance: raw.scoreBalance,
            scoreUIUX: raw.scoreUIUX,
            scoreImpression: raw.scoreImpression,
            replayValue: raw.replayValue,
            cover: raw.cover,
            playtime: raw.playtime
        };

        const username = this.dataService.loginService.getUsername();
        if (!username) {
            console.error('No username found');
            return;
        }

        const isUpdate = raw.id && raw.id > 0;
        const request$ = isUpdate ? this.dataService.updateRecord(username, payload) : this.dataService.createRecord(username, payload);
        const baseline$ = payload.backlogItem || payload.canceled
            ? of(null)
            : this.dataService.getAllRecords(username).pipe(map(() => this.dataService.getLoadedRecords()));
        this.saving = true;
        baseline$.pipe(
            switchMap(before => request$.pipe(map(response => ({before, response})))),
            finalize(() => this.saving = false)
        ).subscribe(({ before, response }) => {
            if (!response || response.success === false || response.error) {
                this.toast.error(this.translate.instant('notifications.failed'), response?.message || this.translate.instant('notifications.retry'));
                return;
            }
            this.toast.success(this.translate.instant(isUpdate ? 'notifications.updated' : 'notifications.created'), payload.name);
            if (before) {
                const saved = { ...payload, ownerId: raw.ownerId };
                for (const badge of this.milestones.newlyUnlocked(before, saved)) {
                    this.toast.achievement(
                        this.translate.instant('milestones.names.' + badge.id),
                        this.translate.instant('milestones.rules.' + (badge.rule ?? badge.metric), { n: badge.target }),
                        badge.icon
                    );
                }
            }
            this.router.navigate([payload.backlogItem ? '/backlog' : '/overview']);
        });
    }

    confirmDelete(): void {
        this.confirmationService.confirm({
            message: 'Are you sure you want to delete this playthrough?',
            header: 'Confirm Deletion',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.performDelete();
            }
        });
    }

    performDelete(): void {
        const id = this.form.get('id')?.value;
        const username = this.dataService.loginService.getUsername();
        if (!username || !id) return;

        this.dataService.deleteRecord(username, id).subscribe({
            next: response => {
                if (!response || response.success === false || response.error) {
                    this.toast.error(this.translate.instant('notifications.deleteFailed'), response?.message || this.translate.instant('notifications.retry'));
                    return;
                }
                this.toast.success(this.translate.instant('notifications.deleted'), this.form.get('name')?.value);
                this.returnToOverview();
            }
        });
    }

    reset(): void {
        this.initForm();
    }

    getEnumKeyFromValue(enumObj: any, value: string): string {
        return Object.keys(enumObj).find((key) => enumObj[key] === value) || value;
    }

    formatDateToString(date: Date | string): string {
        if (!date) return '';

        const dateObj = date instanceof Date ? date : new Date(date);

        // Use local date components to avoid timezone issues
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    parseStringToDate(dateString: string): Date | null {
        if (!dateString) return null;

        // Parse the date string and create a date in local timezone
        const [year, month, day] = dateString.split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    returnToOverview() {
        this.router.navigate([this.source === 'backlog' ? '/backlog' : '/overview']);
    }

    addPlaytimeHours(hours: number): void {
        const currentMinutes = this.form.get('playtime')?.value || 0;
        this.form.get('playtime')?.setValue(currentMinutes + Math.round(hours * 60));
        this.form.markAsDirty();
    }

    showPlaytimeDialog(): void {
        this.customHoursToAdd = 1;
        this.playtimeDialogVisible = true;
    }

    quickAddAndSave(hours: number): void {
        if (!this.formEditable) {
            this.toggleEdit();
        }
        this.addPlaytimeHours(hours);
        this.playtimeDialogVisible = false;
    }

    formatPlaytime(minutes: number): string {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        if (h === 0) return `${m}m`;
        if (m === 0) return `${h}h`;
        return `${h}h ${m}m`;
    }

    openCoverDialog(): void {
        const name = this.form.get('name')?.value;
        if (!name) {
            this.toast.warn(this.translate.instant('notifications.missingName'), this.translate.instant('notifications.enterName'));
            return;
        }
        const username = this.dataService.loginService.getUsername();
        if (!username) return;

        this.coverDialogVisible = true;
        this.coverSearchLoading = true;
        this.coverResults = [];

        this.igdbService.searchCovers(name, username).subscribe({
            next: (covers) => {
                this.coverResults = covers;
                this.coverSearchLoading = false;
            },
            error: () => {
                this.coverSearchLoading = false;
                this.toast.error('IGDB Error', 'Failed to fetch cover images.');
            }
        });
    }

    selectCover(cover: IgdbCover): void {
        if (!this.formEditable) {
            this.toggleEdit();
        }
        const coverUrl = 'https:' + cover.url.replace('t_thumb', 't_cover_big');
        this.selectedCoverUrl = coverUrl;
        this.form.get('cover')?.setValue(coverUrl);
        this.form.markAsDirty();
        this.coverDialogVisible = false;
        this.toast.success('Cover selected', `Cover for "${cover.game_name}" selected.`);
    }

    async copyCardToClipboard(): Promise<void> {
        if (this.isGeneratingCard) return; // Prevent multiple clicks

        this.isGeneratingCard = true;

        try {
            const rawValue = this.form.getRawValue();
            const rawRecord: GameRecord = {
                ...rawValue,
                mainQuestDone: rawValue.mainQuestDone ? 1 : 0,
                fav: rawValue.fav ? 1 : 0,
                replay: rawValue.replay ? 1 : 0,
                backlogItem: rawValue.backlogItem ? 1 : 0,
                canceled: rawValue.canceled ? 1 : 0
            };

            await this.clipboardService.generateAndCopyCardToClipboard(rawRecord, this.totalScore);
            this.toast.success('Copied!', 'Game card copied to clipboard as PNG');
        } catch (error) {
            console.error('Failed to copy card:', error);
            if (error instanceof Error && error.message.includes('downloaded')) {
                this.toast.success('Downloaded', 'Clipboard not supported. Image downloaded instead.');
            } else {
                this.toast.error('Copy failed', 'Unable to copy card to clipboard');
            }
        } finally {
            this.isGeneratingCard = false;
        }
    }

    ngOnDestroy(): void {
        this.langChangeSubscription.unsubscribe();
        this.toolbarService.setTemplate(null);
    }

    searchGames(event: any): void {
        const query = event.query;
        const username = this.dataService.getUsername();
        if (query && username) {
            this.igdbService.suggestGames(query, username).subscribe(games => {
                this.gameSuggestions = games;
            });
        }
    }
}
