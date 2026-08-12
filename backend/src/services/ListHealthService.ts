import { SystemSettingsService } from './SystemSettingsService';

export type MemberHealth = 'green' | 'yellow' | 'red';
export type ReminderStage = 'yellow_initial' | 'yellow_repeat' | 'pre_red' | 'red';

export class ListHealthService {
    private settingsService = new SystemSettingsService();

    getRules() {
        return this.settingsService.getListHealthRulesSettings();
    }

    getDaysSince(lastVerified: Date | null, now: Date = new Date()) {
        if (!lastVerified) return 999;
        return Math.floor((now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24));
    }

    getMemberHealth(lastVerified: Date | null, now: Date = new Date()): MemberHealth {
        if (!lastVerified) return 'red';
        const daysSince = this.getDaysSince(lastVerified, now);
        const rules = this.getRules();
        if (daysSince < rules.greenUntilDays) return 'green';
        if (daysSince < rules.yellowUntilDays) return 'yellow';
        return 'red';
    }

    getReminderStage(maxDaysSinceVerification: number): ReminderStage | null {
        const rules = this.getRules();
        if (maxDaysSinceVerification >= rules.reminderRedDays) return 'red';
        if (maxDaysSinceVerification >= rules.reminderPreRedDays) return 'pre_red';
        if (maxDaysSinceVerification >= rules.reminderYellowRepeatDays) return 'yellow_repeat';
        if (maxDaysSinceVerification >= rules.reminderYellowInitialDays) return 'yellow_initial';
        return null;
    }

    getReminderStageLabel(stage: ReminderStage) {
        switch (stage) {
            case 'yellow_initial':
                return 'Amarillo inicial';
            case 'yellow_repeat':
                return 'Amarillo reincidente';
            case 'pre_red':
                return 'Pre-rojo';
            case 'red':
                return 'Rojo';
            default:
                return stage;
        }
    }

    getReminderStageDescription(stage: ReminderStage) {
        switch (stage) {
            case 'yellow_initial':
                return 'La lista ya requiere seguimiento preventivo.';
            case 'yellow_repeat':
                return 'La lista sigue pendiente y necesita atencion pronta.';
            case 'pre_red':
                return 'La lista esta por entrar a estado critico.';
            case 'red':
                return 'La lista ya se encuentra en estado critico.';
            default:
                return '';
        }
    }
}
