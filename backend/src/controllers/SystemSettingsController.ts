import { Request, Response } from 'express';
import { SystemSettingsService } from '../services/SystemSettingsService';
import { BirthdayAutomationService } from '../services/BirthdayAutomationService';

const settingsService = new SystemSettingsService();
const birthdayAutomationService = new BirthdayAutomationService();

export const getBirthdayAutomationSettings = (_req: Request, res: Response) => {
    try {
        res.json(settingsService.getBirthdayAutomationSettings());
    } catch (error) {
        console.error('Error fetching birthday automation settings:', error);
        res.status(500).json({ error: 'Error fetching birthday automation settings' });
    }
};

export const updateBirthdayAutomationSettings = (req: Request, res: Response) => {
    try {
        const { enabled, hour, minute, subject, message } = req.body || {};
        const settings = settingsService.updateBirthdayAutomationSettings({ enabled, hour, minute, subject, message });
        res.json(settings);
    } catch (error) {
        console.error('Error updating birthday automation settings:', error);
        res.status(500).json({ error: 'Error updating birthday automation settings' });
    }
};

export const runBirthdayAutomationTest = async (_req: Request, res: Response) => {
    try {
        const result = await birthdayAutomationService.runManualTest();
        res.json(result);
    } catch (error) {
        console.error('Error running birthday automation test:', error);
        res.status(500).json({ error: 'Error running birthday automation test' });
    }
};

export const getDashboardReminderAutomationSettings = (_req: Request, res: Response) => {
    try {
        res.json(settingsService.getDashboardReminderAutomationSettings());
    } catch (error) {
        console.error('Error fetching dashboard reminder automation settings:', error);
        res.status(500).json({ error: 'Error fetching dashboard reminder automation settings' });
    }
};

export const updateDashboardReminderAutomationSettings = (req: Request, res: Response) => {
    try {
        const { enabled, hour, minute } = req.body || {};
        const settings = settingsService.updateDashboardReminderAutomationSettings({ enabled, hour, minute });
        res.json(settings);
    } catch (error) {
        console.error('Error updating dashboard reminder automation settings:', error);
        res.status(500).json({ error: 'Error updating dashboard reminder automation settings' });
    }
};

export const getListHealthRulesSettings = (_req: Request, res: Response) => {
    try {
        res.json(settingsService.getListHealthRulesSettings());
    } catch (error) {
        console.error('Error fetching list health rules settings:', error);
        res.status(500).json({ error: 'Error fetching list health rules settings' });
    }
};

export const updateListHealthRulesSettings = (req: Request, res: Response) => {
    try {
        const settings = settingsService.updateListHealthRulesSettings(req.body || {});
        res.json(settings);
    } catch (error) {
        console.error('Error updating list health rules settings:', error);
        res.status(500).json({ error: 'Error updating list health rules settings' });
    }
};
