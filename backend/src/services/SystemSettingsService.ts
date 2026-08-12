import fs from 'fs';
import path from 'path';

export type BirthdayAutomationSettings = {
    enabled: boolean;
    hour: number;
    minute: number;
    subject: string;
    message: string;
};

export type DashboardReminderAutomationSettings = {
    enabled: boolean;
    hour: number;
    minute: number;
};

export type ListHealthRulesSettings = {
    greenUntilDays: number;
    yellowUntilDays: number;
    cycleDays: number;
    reminderYellowInitialDays: number;
    reminderYellowRepeatDays: number;
    reminderPreRedDays: number;
    reminderRedDays: number;
};

type SystemSettings = {
    birthdayAutomation: BirthdayAutomationSettings;
    dashboardReminderAutomation: DashboardReminderAutomationSettings;
    listHealthRules: ListHealthRulesSettings;
};

const DEFAULT_SETTINGS: SystemSettings = {
    birthdayAutomation: {
        enabled: process.env.BIRTHDAY_AUTOSEND_ENABLED === 'true',
        hour: Number(process.env.BIRTHDAY_AUTOSEND_HOUR || '8'),
        minute: Number(process.env.BIRTHDAY_AUTOSEND_MINUTE || '0'),
        subject: (process.env.BIRTHDAY_AUTOSEND_SUBJECT || '🎂 ¡Feliz Cumpleaños!').trim(),
        message: (
            process.env.BIRTHDAY_AUTOSEND_MESSAGE ||
            `En este día tan especial, queremos enviarte nuestros mejores deseos.
Que este nuevo año de vida esté lleno de éxitos, alegría y momentos inolvidables.`
        ).trim()
    },
    dashboardReminderAutomation: {
        enabled: process.env.DASHBOARD_REMINDER_AUTOSEND_ENABLED === 'true',
        hour: Number(process.env.DASHBOARD_REMINDER_AUTOSEND_HOUR || '9'),
        minute: Number(process.env.DASHBOARD_REMINDER_AUTOSEND_MINUTE || '0')
    },
    listHealthRules: {
        greenUntilDays: Number(process.env.LIST_HEALTH_GREEN_UNTIL_DAYS || '45'),
        yellowUntilDays: Number(process.env.LIST_HEALTH_YELLOW_UNTIL_DAYS || '75'),
        cycleDays: Number(process.env.LIST_HEALTH_CYCLE_DAYS || '90'),
        reminderYellowInitialDays: Number(process.env.LIST_HEALTH_REMINDER_YELLOW_INITIAL_DAYS || '45'),
        reminderYellowRepeatDays: Number(process.env.LIST_HEALTH_REMINDER_YELLOW_REPEAT_DAYS || '60'),
        reminderPreRedDays: Number(process.env.LIST_HEALTH_REMINDER_PRE_RED_DAYS || '75'),
        reminderRedDays: Number(process.env.LIST_HEALTH_REMINDER_RED_DAYS || '76')
    }
};

export class SystemSettingsService {
    private getSettingsPath() {
        const settingsDir = path.join(__dirname, '../../uploads/system');
        if (!fs.existsSync(settingsDir)) {
            fs.mkdirSync(settingsDir, { recursive: true });
        }
        return path.join(settingsDir, 'settings.json');
    }

    private sanitizeBirthdayAutomationSettings(input?: Partial<BirthdayAutomationSettings>): BirthdayAutomationSettings {
        const hour = Number(input?.hour);
        const minute = Number(input?.minute);

        return {
            enabled: Boolean(input?.enabled),
            hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_SETTINGS.birthdayAutomation.hour,
            minute: Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : DEFAULT_SETTINGS.birthdayAutomation.minute,
            subject: String(input?.subject || DEFAULT_SETTINGS.birthdayAutomation.subject).trim(),
            message: String(input?.message || DEFAULT_SETTINGS.birthdayAutomation.message).trim()
        };
    }

    private sanitizeDashboardReminderAutomationSettings(input?: Partial<DashboardReminderAutomationSettings>): DashboardReminderAutomationSettings {
        const hour = Number(input?.hour);
        const minute = Number(input?.minute);

        return {
            enabled: Boolean(input?.enabled),
            hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_SETTINGS.dashboardReminderAutomation.hour,
            minute: Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : DEFAULT_SETTINGS.dashboardReminderAutomation.minute
        };
    }

    private sanitizeListHealthRulesSettings(input?: Partial<ListHealthRulesSettings>): ListHealthRulesSettings {
        const greenUntilDays = Number(input?.greenUntilDays);
        const yellowUntilDays = Number(input?.yellowUntilDays);
        const cycleDays = Number(input?.cycleDays);
        const reminderYellowInitialDays = Number(input?.reminderYellowInitialDays);
        const reminderYellowRepeatDays = Number(input?.reminderYellowRepeatDays);
        const reminderPreRedDays = Number(input?.reminderPreRedDays);
        const reminderRedDays = Number(input?.reminderRedDays);

        const normalized = {
            greenUntilDays: Number.isInteger(greenUntilDays) && greenUntilDays >= 0 ? greenUntilDays : DEFAULT_SETTINGS.listHealthRules.greenUntilDays,
            yellowUntilDays: Number.isInteger(yellowUntilDays) && yellowUntilDays >= 0 ? yellowUntilDays : DEFAULT_SETTINGS.listHealthRules.yellowUntilDays,
            cycleDays: Number.isInteger(cycleDays) && cycleDays >= 1 ? cycleDays : DEFAULT_SETTINGS.listHealthRules.cycleDays,
            reminderYellowInitialDays: Number.isInteger(reminderYellowInitialDays) && reminderYellowInitialDays >= 0 ? reminderYellowInitialDays : DEFAULT_SETTINGS.listHealthRules.reminderYellowInitialDays,
            reminderYellowRepeatDays: Number.isInteger(reminderYellowRepeatDays) && reminderYellowRepeatDays >= 0 ? reminderYellowRepeatDays : DEFAULT_SETTINGS.listHealthRules.reminderYellowRepeatDays,
            reminderPreRedDays: Number.isInteger(reminderPreRedDays) && reminderPreRedDays >= 0 ? reminderPreRedDays : DEFAULT_SETTINGS.listHealthRules.reminderPreRedDays,
            reminderRedDays: Number.isInteger(reminderRedDays) && reminderRedDays >= 0 ? reminderRedDays : DEFAULT_SETTINGS.listHealthRules.reminderRedDays
        };

        normalized.yellowUntilDays = Math.max(normalized.yellowUntilDays, normalized.greenUntilDays);
        normalized.cycleDays = Math.max(normalized.cycleDays, normalized.yellowUntilDays);
        normalized.reminderYellowRepeatDays = Math.max(normalized.reminderYellowRepeatDays, normalized.reminderYellowInitialDays);
        normalized.reminderPreRedDays = Math.max(normalized.reminderPreRedDays, normalized.reminderYellowRepeatDays);
        normalized.reminderRedDays = Math.max(normalized.reminderRedDays, normalized.reminderPreRedDays);

        return normalized;
    }

    getSettings(): SystemSettings {
        const settingsPath = this.getSettingsPath();
        if (!fs.existsSync(settingsPath)) {
            this.saveSettings(DEFAULT_SETTINGS);
            return DEFAULT_SETTINGS;
        }

        try {
            const raw = fs.readFileSync(settingsPath, 'utf8');
            const parsed = JSON.parse(raw);
            return {
                birthdayAutomation: this.sanitizeBirthdayAutomationSettings(parsed?.birthdayAutomation),
                dashboardReminderAutomation: this.sanitizeDashboardReminderAutomationSettings(parsed?.dashboardReminderAutomation),
                listHealthRules: this.sanitizeListHealthRulesSettings(parsed?.listHealthRules)
            };
        } catch (error) {
            console.error('Error reading system settings:', error);
            return DEFAULT_SETTINGS;
        }
    }

    saveSettings(settings: SystemSettings) {
        const settingsPath = this.getSettingsPath();
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    }

    getBirthdayAutomationSettings() {
        return this.getSettings().birthdayAutomation;
    }

    updateBirthdayAutomationSettings(input: Partial<BirthdayAutomationSettings>) {
        const current = this.getSettings();
        const next = {
            ...current,
            birthdayAutomation: this.sanitizeBirthdayAutomationSettings({
                ...current.birthdayAutomation,
                ...input
            })
        };

        this.saveSettings(next);
        return next.birthdayAutomation;
    }

    getDashboardReminderAutomationSettings() {
        return this.getSettings().dashboardReminderAutomation;
    }

    updateDashboardReminderAutomationSettings(input: Partial<DashboardReminderAutomationSettings>) {
        const current = this.getSettings();
        const next = {
            ...current,
            dashboardReminderAutomation: this.sanitizeDashboardReminderAutomationSettings({
                ...current.dashboardReminderAutomation,
                ...input
            })
        };

        this.saveSettings(next);
        return next.dashboardReminderAutomation;
    }

    getListHealthRulesSettings() {
        return this.getSettings().listHealthRules;
    }

    updateListHealthRulesSettings(input: Partial<ListHealthRulesSettings>) {
        const current = this.getSettings();
        const next = {
            ...current,
            listHealthRules: this.sanitizeListHealthRulesSettings({
                ...current.listHealthRules,
                ...input
            })
        };

        this.saveSettings(next);
        return next.listHealthRules;
    }
}
