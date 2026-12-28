import { DataDisplayService } from './data-display.service';
import { Injectable, inject } from "@angular/core";
import { GameRecord } from "../models/record.model";
import { VersionService } from "./version.service";
import { DataService } from "./data.service";
import { TranslateService } from "@ngx-translate/core";

@Injectable({
    providedIn: 'root'
})
export class ClipboardService {
    private readonly display = inject(DataDisplayService);
    private versionService = inject(VersionService);
    private dataService = inject(DataService);
    private translateService = inject(TranslateService);

    async generateAndCopyCardToClipboard(record: GameRecord, totalScore: number): Promise<void> {
        try {
            if (!navigator.clipboard || !ClipboardItem) {
                throw new Error('Clipboard API not supported');
            }

            const countInYear = this.getCountInYear(record);
            const canvas = await this.createCard(record, totalScore, countInYear);
            const blob = await this.canvasToBlob(canvas);

            if (!blob || blob.size === 0) {
                throw new Error('Failed to generate card image');
            }

            const clipboardItem = new ClipboardItem({
                'image/png': blob
            });

            await navigator.clipboard.write([clipboardItem]);
        } catch (error) {
            console.error('Failed to copy card to clipboard:', error);
            this.downloadCard(record, totalScore);
            throw new Error('Clipboard not supported. Image will be downloaded instead.');
        }
    }

    private async downloadCard(record: GameRecord, totalScore: number): Promise<void> {
        const countInYear = this.getCountInYear(record);
        const canvas = await this.createCard(record, totalScore, countInYear);
        const link = document.createElement('a');

        const safeName = (record.name || 'game-card')
            .replace(/[^a-z0-9]/gi, '_')
            .toLowerCase()
            .substring(0, 50);

        link.download = `${safeName}_stats_${totalScore}.png`;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    private async createCard(record: GameRecord, totalScore: number, countInYear: number): Promise<HTMLCanvasElement> {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;

        const width = 650;
        const height = 300; // Slightly taller to accommodate more subscores

        const devicePixelRatio = window.devicePixelRatio || 1;

        canvas.width = width * devicePixelRatio;
        canvas.height = height * devicePixelRatio;

        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';

        ctx.scale(devicePixelRatio, devicePixelRatio);

        const primaryColor = this.getPrimaryColor();
        const surfaceColor = this.getSurfaceColor();

        // Background
        ctx.fillStyle = surfaceColor;
        this.drawRoundedRect(ctx, 0, 0, width, height, 12, surfaceColor);

        let contentStartX = 0;

        // Draw Cover Image if available
        if (record.cover) {
            try {
                const img = await this.loadImage(record.cover);
                const coverWidth = 200; // Increased width to match design
                const coverHeight = height;

                ctx.save();
                this.drawRoundedRect(ctx, 0, 0, coverWidth, coverHeight, 12);
                ctx.clip();

                // Cover image scaling (object-cover equivalent)
                const imgRatio = img.width / img.height;
                const canvasRatio = coverWidth / coverHeight;
                let drawWidth, drawHeight, offsetX = 0, offsetY = 0;

                if (imgRatio > canvasRatio) {
                    drawHeight = coverHeight;
                    drawWidth = img.width * (coverHeight / img.height);
                    offsetX = (coverWidth - drawWidth) / 2;
                } else {
                    drawWidth = coverWidth;
                    drawHeight = img.height * (coverWidth / img.width);
                    offsetY = (coverHeight - drawHeight) / 2;
                }

                ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

                // Add a subtle overlay like in the UI
                ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                ctx.fillRect(0, 0, coverWidth, coverHeight);
                ctx.restore();

                contentStartX = coverWidth;
            } catch (e) {
                console.error('Failed to load cover image for canvas:', e);
            }
        }

        const contentWidth = width - contentStartX;

        // Match the entry card's fixed corner badge and shared header centerline.
        const scoreWidth = 62;
        const scoreHeight = 48;
        const scoreX = width - scoreWidth;
        const scoreY = 0;
        const centerY = scoreHeight / 2;
        const titleX = contentStartX + 20;
        const titleMaxWidth = scoreX - titleX - 8;
        const title = record.name || 'Unknown Game';

        ctx.save();
        ctx.font = '800 ' + (title.length > 25 ? 18 : 20) + 'px system-ui, sans-serif';
        ctx.fillStyle = primaryColor;
        ctx.textBaseline = 'middle';
        ctx.fillText(this.fitText(ctx, title, titleMaxWidth), titleX, centerY);

        this.drawRoundedRect(ctx, 0, 0, width, height, 12);
        ctx.clip();
        ctx.beginPath();
        ctx.roundRect(scoreX, scoreY, scoreWidth, scoreHeight, [0, 0, 0, 10]);
        if (totalScore >= 85) {
            let gradient: CanvasGradient;
            const rpgRarity = localStorage.getItem('rpgRarityEnabled') === 'true';
            if (rpgRarity) {
                if (totalScore >= 95) {
                    gradient = ctx.createLinearGradient(scoreX, scoreY, scoreX + scoreWidth, scoreY + scoreHeight);
                    gradient.addColorStop(0, '#FFD700');
                    gradient.addColorStop(0.5, '#FFC200');
                    gradient.addColorStop(1, '#B8860B');
                } else if (totalScore >= 90) {
                    gradient = ctx.createLinearGradient(scoreX, scoreY, scoreX + scoreWidth, scoreY + scoreHeight);
                    gradient.addColorStop(0, '#BF5FFF');
                    gradient.addColorStop(0.5, '#9B30FF');
                    gradient.addColorStop(1, '#7B00FF');
                } else {
                    gradient = ctx.createLinearGradient(scoreX, scoreY, scoreX + scoreWidth, scoreY + scoreHeight);
                    gradient.addColorStop(0, '#4FC3F7');
                    gradient.addColorStop(0.5, '#1E88E5');
                    gradient.addColorStop(1, '#1565C0');
                }
            } else {
                if (totalScore >= 95) {
                    gradient = ctx.createLinearGradient(scoreX, scoreY, scoreX + scoreWidth, scoreY + scoreHeight);
                    gradient.addColorStop(0, '#FFD700');
                    gradient.addColorStop(0.5, '#FFA500');
                    gradient.addColorStop(1, '#FF8C00');
                } else if (totalScore >= 90) {
                    gradient = ctx.createLinearGradient(scoreX, scoreY, scoreX + scoreWidth, scoreY + scoreHeight);
                    gradient.addColorStop(0, '#E8E8E8');
                    gradient.addColorStop(0.5, '#C0C0C0');
                    gradient.addColorStop(1, '#A8A8A8');
                } else {
                    gradient = ctx.createRadialGradient(scoreX + scoreWidth/2, scoreY + scoreHeight/2, 5, scoreX + scoreWidth/2, scoreY + scoreHeight/2, 20);
                    gradient.addColorStop(0, '#e49a6e');
                    gradient.addColorStop(1, '#b4693e');
                }
            }
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = primaryColor + '24';
        }
        ctx.fill();
        ctx.strokeStyle = primaryColor + '33';
        ctx.stroke();
        ctx.fillStyle = totalScore >= 85 ? '#000000' : '#f1f5f9';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(totalScore), scoreX + scoreWidth / 2, centerY);
        ctx.restore();

        // Category ratings
        const subScoreFields = [
            { key: 'scoreGameplay', label: 'Gameplay' },
            { key: 'scorePresentation', label: 'Presentation' },
            { key: 'scoreNarrative', label: 'Narrative' },
            { key: 'scoreSound', label: 'Sound' },
            { key: 'scoreContent', label: 'Content' },
            { key: 'scorePacing', label: 'Pacing' },
            { key: 'scoreBalance', label: 'Balance' },
            { key: 'scoreQuality', label: 'Quality' },
            { key: 'scoreUIUX', label: 'UI/UX' },
            { key: 'scoreImpression', label: 'Impression' }
        ];

        // Filter out 0 scores as in EntryCardComponent.buildSubScores
        const activeSubScores = subScoreFields
            .map(f => ({ label: f.label, value: (record[f.key as keyof GameRecord] as number) || 0 }))
            .filter(s => s.value > 0);

        const gridX = contentStartX + 20;
        const gridY = 55;
        const rowHeight = 33;
        const columnGap = 24;
        const columnWidth = (contentWidth - 40 - columnGap) / 2;
        const segmentGap = 3;
        const segmentWidth = (columnWidth - 9 * segmentGap) / 10;

        ctx.textBaseline = 'alphabetic';
        activeSubScores.forEach(({ label, value }, index) => {
            const x = gridX + (index % 2) * (columnWidth + columnGap);
            const y = gridY + Math.floor(index / 2) * rowHeight;

            ctx.fillStyle = '#d5dce7';
            ctx.font = '500 13px system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(label, x, y + 13);

            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 14px system-ui, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(String(value), x + columnWidth, y + 13);

            // Each lit segment represents one rating point.
            for (let point = 0; point < 10; point++) {
                const left = x + point * (segmentWidth + segmentGap);
                ctx.beginPath();
                ctx.roundRect(left, y + 18, segmentWidth, 5, 2);
                ctx.fillStyle = point < value ? primaryColor : 'rgba(255,255,255,0.10)';
                ctx.fill();
                if (point < value) {
                    ctx.fillStyle = 'rgba(255,255,255,' + point * 0.035 + ')';
                    ctx.fill();
                }
            }
        });

        if (activeSubScores.length === 0) {
            ctx.fillStyle = '#9ca3af';
            ctx.font = 'italic 14px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No scores available', contentStartX + contentWidth / 2, height / 2);
        }

        const statsY = height - 60;
        ctx.fillStyle = '#b7c1d0';
        ctx.font = '13px system-ui, sans-serif';
        const playtime = record.playtime > 0 ? `Playtime: ${(record.playtime / 60).toFixed(1)} hours` : '';
        const available = contentWidth - 40 - (playtime ? ctx.measureText(playtime).width + 16 : 0);
        const location = record.location ? this.display.getPlatformLabel(record.location) : '';
        const note = record.note?.trim();
        const details = [location, note === 'nan' ? '' : note].filter(Boolean).join(' | ');
        ctx.textAlign = 'left';
        const iconSpace = location ? await this.drawPlatformIcon(ctx, record.location, gridX, statsY) : 0;
        ctx.fillText(this.fitText(ctx, details, available - iconSpace), gridX + iconSpace, statsY);
        if (playtime) {
            ctx.textAlign = 'right';
            ctx.fillText(playtime, width - 20, statsY);
        }

        // Footer Metadata
        const footerY = height - 20;
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(gridX, footerY - 25, contentWidth - 40, 1);
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillStyle = '#9ca3af';

        let footerParts = [];
        if (record.finishDate) {
            const finishDate = new Date(record.finishDate);
            const dateString = finishDate.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });

            const year = finishDate.getFullYear();
            footerParts.push(`#${countInYear} of ${year}`);
            footerParts.push(dateString);
        }

        if (record.canceled === 1) {
            footerParts.push('Canceled');
        } else if (record.mainQuestDone === 1) {
            footerParts.push('Main Quest finished');
        }

        if (Number(record.backlogItem)) {
            footerParts.push(this.translateService.instant('collectionStatus.' + record.backlogItem));
        }

        const version = `ggdb.app : ${this.versionService.getVersion()}`;
        const versionX = width - 12;
        ctx.save();
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.42)';
        ctx.textAlign = 'right';
        ctx.fillText(version, versionX, footerY);
        const metadataWidth = versionX - ctx.measureText(version).width - 10 - gridX;
        ctx.restore();
        ctx.fillText(footerParts.join(' | '), gridX, footerY, metadataWidth);

        return canvas;
    }

    private async drawPlatformIcon(ctx: CanvasRenderingContext2D, location: string, x: number, baseline: number): Promise<number> {
        // Canvas needs the actual glyph behind the platform's CSS class.
        const icon = document.createElement('i');
        icon.className = this.display.getPlatformIconClass(location);
        icon.hidden = true;
        document.body.appendChild(icon);
        const style = getComputedStyle(icon, '::before');
        const glyph = style.content.replace(/^["']|["']$/g, '');
        const font = `15px ${style.fontFamily}`;
        icon.remove();

        if (Array.from(glyph).length !== 1) return 0;
        const faces = await document.fonts.load(font, glyph).catch(() => []);
        if (!faces.length) return 0;

        ctx.save();
        ctx.font = font;
        const metrics = ctx.measureText(glyph);
        const center = baseline - 5;
        ctx.fillText(glyph, x, center + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2);
        ctx.restore();
        return metrics.width + 6;
    }

    private fitText(ctx: CanvasRenderingContext2D, text: string, width: number): string {
        if (ctx.measureText(text).width <= width) return text;
        let result = '';
        for (const char of text) {
            if (ctx.measureText(result + char + '…').width > width) break;
            result += char;
        }
        return result + '…';
    }

    private loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = (e) => reject(e);
            img.src = url;
        });
    }

    private getCountInYear(record: GameRecord): number {
        const allRecords: GameRecord[] = this.dataService.getRecords() as GameRecord[];
        if (!record.finishDate || !allRecords.length) return 0;

        const targetDate = new Date(record.finishDate);
        const targetYear = targetDate.getFullYear();

        const yearRecords = allRecords
            .filter((r: GameRecord) => r.finishDate && new Date(r.finishDate).getFullYear() === targetYear)
            .sort((a: GameRecord, b: GameRecord) => new Date(a.finishDate).getTime() - new Date(b.finishDate).getTime());

        const index = yearRecords.findIndex((r: GameRecord) => r.id === record.id);
        return index !== -1 ? index + 1 : 0;
    }

    private getPrimaryColor(): string {
        const savedPrimary = localStorage.getItem('primaryColor') || 'emerald';

        const primaryPalettes: { [key: string]: string } = {
            'emerald': '#10b981',
            'green': '#22c55e',
            'lime': '#84cc16',
            'orange': '#f97316',
            'amber': '#f59e0b',
            'yellow': '#eab308',
            'teal': '#14b8a6',
            'cyan': '#06b6d4',
            'sky': '#0ea5e9',
            'blue': '#3b82f6',
            'indigo': '#6366f1',
            'violet': '#8b5cf6',
            'purple': '#a855f7',
            'fuchsia': '#d946ef',
            'pink': '#ec4899',
            'rose': '#f43f5e',
            'noir': '#6b7280'
        };

        return primaryPalettes[savedPrimary] || '#10b981';
    }

    private getSurfaceColor(): string {
        const savedSurface = localStorage.getItem('surfaceColor') || 'slate';

        const surfacePalettes: Record<string, string> = {
            'slate': '#1e293b',
            'gray': '#1f2937',
            'zinc': '#27272a',
            'neutral': '#262626',
            'stone': '#292524'
        };

        return surfacePalettes[savedSurface] || '#1e293b';
    }

    private canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error('Failed to create blob from canvas'));
                }
        }, 'image/png');
    });
    }

    private drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, fillColor: string | null = null, strokeOnly: boolean = false): void {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();

        if (!strokeOnly && fillColor) {
            ctx.fillStyle = fillColor;
            ctx.fill();
        }

        if (strokeOnly) {
            ctx.stroke();
        }
    }
}
