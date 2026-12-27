import { ToastService } from './toast.service';

describe('ToastService', () => {
    it('keeps save feedback visible and queues extra unlocks until a slot opens', () => {
        const service = new ToastService();
        service.success('Saved', 'Game');
        service.achievement('First', 'First goal', 'trophy');
        service.achievement('Second', 'Second goal', 'calendar3');
        expect(service.visible().map(item => item.summary)).toEqual(['Saved', 'First']);
        const first = service.visible()[1];
        service.dismiss(service.visible()[0].id);
        expect(service.visible()[0]).toBe(first);
        expect(service.visible()[1].summary).toBe('Second');
        service.clear();
        expect(service.visible()).toEqual([]);
    });
});
