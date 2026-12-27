import { computed, Injectable, signal } from '@angular/core';

interface Notification {
    severity: 'success' | 'error' | 'warn' | 'info' | 'achievement';
    summary: string;
    detail: string;
    life?: number;
    icon?: string;
}

export interface ToastMessage extends Notification {
    id: number;
    life: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
    private nextId = 0;
    private readonly queue = signal<ToastMessage[]>([]);
    readonly visible = computed(() => this.queue().slice(0, 2));

    add(message: Notification) {
        const toast = { ...message, id: ++this.nextId, life: message.life ?? 4500 };
        this.queue.update(queue => [...queue, toast]);
    }

    success(summary: string, detail: string) {
        this.add({ severity: 'success', summary, detail });
    }

    error(summary: string, detail: string) {
        this.add({ severity: 'error', summary, detail, life: 7500 });
    }

    warn(summary: string, detail: string) {
        this.add({ severity: 'warn', summary, detail, life: 6000 });
    }

    achievement(summary: string, detail: string, icon: string) {
        this.add({ severity: 'achievement', summary, detail, icon, life: 6000 });
    }

    dismiss(id: number) {
        this.queue.update(queue => queue.filter(toast => toast.id !== id));
    }

    clear() {
        this.queue.set([]);
    }
}
