import { DashboardService } from './DashboardService';
import { DashboardReminderHistoryService } from './DashboardReminderHistoryService';
import { SystemSettingsService } from './SystemSettingsService';

export class DashboardAutomationService {
    private timer: NodeJS.Timeout | null = null;
    private lastRunKey: string | null = null;
    private settingsService = new SystemSettingsService();
    private dashboardService = new DashboardService();

    private getDateKey(date: Date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private alreadySentToday(dateKey: string) {
        const history = DashboardReminderHistoryService.getHistory();
        return history.some((entry) =>
            entry.createdBy?.email === 'system@dashboard-automation'
            && entry.createdAt.startsWith(dateKey)
            && entry.sentCount >= 0
        );
    }

    private shouldRun(now: Date) {
        const settings = this.settingsService.getDashboardReminderAutomationSettings();
        if (now.getHours() !== settings.hour || now.getMinutes() !== settings.minute) {
            return false;
        }

        const dateKey = this.getDateKey(now);
        if (this.lastRunKey === dateKey) {
            return false;
        }

        if (this.alreadySentToday(dateKey)) {
            this.lastRunKey = dateKey;
            return false;
        }

        return true;
    }

    async runAutomatedSend(now: Date = new Date()) {
        const result = await this.dashboardService.sendOverdueListReminders();

        DashboardReminderHistoryService.saveEntry({
            id: `dashboard-reminders-auto-${Date.now()}`,
            createdAt: now.toISOString(),
            createdBy: {
                email: 'system@dashboard-automation'
            },
            mode: 'automatic',
            sentCount: result.sentCount,
            skippedCount: result.skippedCount,
            errorCount: result.errorCount,
            totalListsNeedingAttention: result.totalListsNeedingAttention,
            stageCounts: result.stageCounts
        });

        return result;
    }

    async runManualTest() {
        return this.runAutomatedSend(new Date());
    }

    async tick(now: Date = new Date()) {
        if (!this.settingsService.getDashboardReminderAutomationSettings().enabled) return;
        if (!this.shouldRun(now)) return;

        const dateKey = this.getDateKey(now);
        this.lastRunKey = dateKey;

        try {
            const result = await this.runAutomatedSend(now);
            console.log(`[DashboardAutomation] Completed automated reminders for ${dateKey}. Sent: ${result.sentCount}, skipped: ${result.skippedCount}, errors: ${result.errorCount}`);
        } catch (error) {
            console.error('[DashboardAutomation] Automated reminder send failed:', error);
        }
    }

    start() {
        if (this.timer) {
            clearInterval(this.timer);
        }

        const settings = this.settingsService.getDashboardReminderAutomationSettings();
        console.log(`[DashboardAutomation] Scheduler active. Automatic reminders are ${settings.enabled ? 'enabled' : 'disabled'} at ${String(settings.hour).padStart(2, '0')}:${String(settings.minute).padStart(2, '0')}.`);

        void this.tick();
        this.timer = setInterval(() => {
            void this.tick();
        }, 60 * 1000);
    }
}
