import { Request, Response } from 'express';
import { DashboardService } from '../services/DashboardService';
import { DashboardAutomationService } from '../services/DashboardAutomationService';

const dashboardService = new DashboardService();
const dashboardAutomationService = new DashboardAutomationService();

export class DashboardController {
    async getStats(req: Request, res: Response) {
        try {
            const stats = await dashboardService.getStats();
            res.json(stats);
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
            res.status(500).json({ error: 'Error fetching dashboard stats' });
        }
    }

    async sendOverdueReminders(req: Request, res: Response) {
        try {
            const result = await dashboardService.sendOverdueListReminders({
                mode: 'manual',
                actorUserId: (req as any).user?.id,
                actorEmail: (req as any).user?.email
            });
            res.json(result);
        } catch (error) {
            console.error('Error sending overdue reminders:', error);
            res.status(500).json({ error: 'Error sending overdue reminders' });
        }
    }

    async runAutomatedReminderTest(_req: Request, res: Response) {
        try {
            const result = await dashboardAutomationService.runManualTest();
            res.json(result);
        } catch (error) {
            console.error('Error testing automated reminders:', error);
            res.status(500).json({ error: 'Error testing automated reminders' });
        }
    }
}
