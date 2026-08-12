import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware';

const router = Router();
const dashboardController = new DashboardController();

router.use(authenticateToken);

router.get('/stats', (req, res) => dashboardController.getStats(req, res));
router.post('/reminders/overdue-lists', requireAdmin, (req, res) => dashboardController.sendOverdueReminders(req, res));
router.post('/reminders/overdue-lists/test', requireAdmin, (req, res) => dashboardController.runAutomatedReminderTest(req, res));

export default router;
