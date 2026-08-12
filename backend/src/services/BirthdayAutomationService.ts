import { BirthdayHistoryService } from './BirthdayHistoryService';
import { BirthdayService } from './BirthdayService';
import { sendEmail } from '../utils/email';
import { EmailSenderType } from '../utils/emailSenders';
import { SystemSettingsService } from './SystemSettingsService';

type BirthdaySendResult = {
    contact: string;
    email: string;
    status: 'sent' | 'failed';
    error?: string;
};

export class BirthdayAutomationService {
    private timer: NodeJS.Timeout | null = null;
    private lastRunKey: string | null = null;
    private settingsService = new SystemSettingsService();

    private getSchedule() {
        return this.settingsService.getBirthdayAutomationSettings();
    }

    private getSubject() {
        return this.settingsService.getBirthdayAutomationSettings().subject;
    }

    private getMessage() {
        return this.settingsService.getBirthdayAutomationSettings().message;
    }

    private getDateKey(date: Date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private alreadySentToday(dateKey: string) {
        const history = BirthdayHistoryService.getHistory();
        return history.some((entry) =>
            entry.createdBy?.email === 'system@birthday-automation'
            && entry.createdAt.startsWith(dateKey)
            && entry.sent > 0
        );
    }

    private shouldRun(now: Date) {
        const { hour, minute } = this.getSchedule();
        if (now.getHours() !== hour || now.getMinutes() !== minute) {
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
        const birthdays = await BirthdayService.getTodayBirthdays();
        const subject = this.getSubject();
        const standardMessage = this.getMessage();
        const results: BirthdaySendResult[] = [];

        for (const contact of birthdays) {
            const fullName = `${contact.nombres} ${contact.primerApellido}`.trim();
            const htmlContent = BirthdayService.generateBirthdayEmail(fullName, standardMessage);

            try {
                await sendEmail({
                    to: contact.email,
                    subject,
                    html: htmlContent
                }, EmailSenderType.birthdays);

                results.push({
                    contact: fullName,
                    email: contact.email,
                    status: 'sent'
                });
            } catch (error) {
                results.push({
                    contact: fullName,
                    email: contact.email,
                    status: 'failed',
                    error: error instanceof Error ? error.message : 'Unknown error'
                });
            }
        }

        BirthdayHistoryService.saveEntry({
            id: `birthday-auto-${Date.now()}`,
            createdAt: now.toISOString(),
            createdBy: {
                email: 'system@birthday-automation'
            },
            subject,
            messageMode: 'standard',
            standardMessage,
            sent: results.filter((item) => item.status === 'sent').length,
            failed: results.filter((item) => item.status === 'failed').length,
            recipients: results
        });

        return {
            total: birthdays.length,
            sent: results.filter((item) => item.status === 'sent').length,
            failed: results.filter((item) => item.status === 'failed').length
        };
    }

    async runManualTest() {
        return this.runAutomatedSend(new Date());
    }

    async tick(now: Date = new Date()) {
        if (!this.settingsService.getBirthdayAutomationSettings().enabled) return;
        if (!this.shouldRun(now)) return;

        const dateKey = this.getDateKey(now);
        this.lastRunKey = dateKey;

        try {
            const result = await this.runAutomatedSend(now);
            console.log(`[BirthdayAutomation] Completed automated send for ${dateKey}. Sent: ${result.sent}, failed: ${result.failed}, total birthdays: ${result.total}`);
        } catch (error) {
            console.error('[BirthdayAutomation] Automated send failed:', error);
        }
    }

    start() {
        if (this.timer) {
            clearInterval(this.timer);
        }

        const settings = this.settingsService.getBirthdayAutomationSettings();
        console.log(`[BirthdayAutomation] Scheduler active. Automatic sending is ${settings.enabled ? 'enabled' : 'disabled'} at ${String(settings.hour).padStart(2, '0')}:${String(settings.minute).padStart(2, '0')}.`);

        void this.tick();
        this.timer = setInterval(() => {
            void this.tick();
        }, 60 * 1000);
    }
}
