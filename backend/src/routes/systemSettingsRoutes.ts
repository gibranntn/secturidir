import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware';
import {
    getBirthdayAutomationSettings,
    getDashboardReminderAutomationSettings,
    getListHealthRulesSettings,
    runBirthdayAutomationTest,
    updateBirthdayAutomationSettings,
    updateDashboardReminderAutomationSettings,
    updateListHealthRulesSettings
} from '../controllers/SystemSettingsController';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/birthday-automation', getBirthdayAutomationSettings);
router.put('/birthday-automation', updateBirthdayAutomationSettings);
router.post('/birthday-automation/test', runBirthdayAutomationTest);
router.get('/dashboard-reminder-automation', getDashboardReminderAutomationSettings);
router.put('/dashboard-reminder-automation', updateDashboardReminderAutomationSettings);
router.get('/list-health-rules', getListHealthRulesSettings);
router.put('/list-health-rules', updateListHealthRulesSettings);

export default router;
