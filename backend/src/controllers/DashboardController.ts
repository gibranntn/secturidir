import { Request, Response } from 'express';
import { DashboardService } from '../services/DashboardService';

const dashboardService = new DashboardService();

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
            const result = await dashboardService.sendOverdueListReminders();
            res.json(result);
        } catch (error) {
            console.error('Error sending overdue reminders:', error);
            res.status(500).json({ error: 'Error sending overdue reminders' });
        }
    }
}
