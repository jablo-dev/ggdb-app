import { AfterViewInit, Directive, ElementRef, inject, Input, NgZone, OnDestroy } from '@angular/core';

@Directive({ selector: 'canvas[scoreFlames]', standalone: true })
export class ScoreFlamesDirective implements AfterViewInit, OnDestroy {
    @Input({ required: true }) scoreFlames = 7;

    private readonly canvas = inject(ElementRef<HTMLCanvasElement>).nativeElement;
    private readonly zone = inject(NgZone);
    private readonly phase = Math.random() * 100;
    private resize?: ResizeObserver;
    private visibility?: IntersectionObserver;
    private frame = 0;

    ngAfterViewInit() {
        const canvas = this.canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        this.zone.runOutsideAngular(() => {
            let width = 0;
            let accent = '';
            let last = -Infinity;
            const animate = (now: number) => {
                if (width && now - last >= 1000 / 30 - 1) {
                    this.draw(ctx, width, accent, now / 1000 + this.phase);
                    last = now;
                }
                this.frame = requestAnimationFrame(animate);
            };
            this.resize = new ResizeObserver(([entry]) => {
                width = entry.contentRect.width;
                accent = getComputedStyle(canvas).color;
                const ratio = Math.min(window.devicePixelRatio, 2);
                canvas.width = Math.round(width * ratio);
                canvas.height = Math.round(entry.contentRect.height * ratio);
                ctx.setTransform(ratio, 0, 0, -ratio, 0, canvas.height);
            });
            this.resize.observe(canvas);
            this.visibility = new IntersectionObserver(([entry]) => {
                cancelAnimationFrame(this.frame);
                if (entry.isIntersecting) this.frame = requestAnimationFrame(animate);
            });
            this.visibility.observe(canvas);
        });
    }

    private draw(ctx: CanvasRenderingContext2D, width: number, accent: string, time: number) {
        const heat = (this.scoreFlames - 6) / 4;
        const height = 6 + heat * 21;
        ctx.clearRect(0, 0, width, 32);

        // Overlapping tongues curl independently, with a bright core along the rail.
        const fire = ctx.createLinearGradient(0, 0, 0, height);
        fire.addColorStop(0, 'white');
        fire.addColorStop(0.38, accent);
        fire.addColorStop(1, accent);
        ctx.fillStyle = fire;
        for (let x = 5; x < width; x += 8) {
            const seed = x * 2.14;
            const wave = time * 8 + seed;
            const sway = Math.sin(time * 5 + x * 0.08);
            const h = height * (0.56 + 0.25 * Math.sin(wave) + 0.18 * Math.sin(seed * 4 + time * 4));
            const tip = x + h * (0.28 * sway + 0.14 * Math.cos(wave));
            const bend = x - h * 0.32 * sway;
            const radius = 4 + h * 0.25;
            ctx.globalAlpha = (0.32 + heat * 0.51) * (0.85 + 0.15 * Math.cos(wave));
            ctx.beginPath();
            ctx.moveTo(x - radius, 0);
            ctx.bezierCurveTo(x - radius, h * 0.32, bend - 1, h * 0.48, tip, h);
            ctx.bezierCurveTo(bend + 5, h * 0.45, x + radius, h * 0.4, x + radius, 0);
            ctx.fill();
        }

        ctx.fillStyle = accent;
        for (let x = 10; x < width; x += 38) {
            const age = (time * 1.35 + x * 0.617) % 1;
            ctx.globalAlpha = heat * (1 - age);
            ctx.beginPath();
            ctx.ellipse(x + Math.sin(x + age * 5) * 5, height * (0.3 + age * 0.84), 1, 1.9, 0.4, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    ngOnDestroy() {
        this.visibility?.disconnect();
        this.resize?.disconnect();
        cancelAnimationFrame(this.frame);
    }
}

