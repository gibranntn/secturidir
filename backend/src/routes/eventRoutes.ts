import { Router } from 'express';
import { EventController } from '../controllers/EventController';
import { authenticateToken, requireAdmin, requirePermission } from '../middleware/authMiddleware';

const router = Router();
const eventController = new EventController();

router.get('/invitation/:token', (req, res) => eventController.getInvitationByToken(req, res));
router.post('/invitation/:token/respond', (req, res) => eventController.respondToInvitationByToken(req, res));

router.use(authenticateToken);

router.post('/', requirePermission('MANAGE_EVENTS'), (req, res) => eventController.createEvent(req, res));
router.get('/', requirePermission('VIEW_EVENTS'), (req, res) => eventController.getEvents(req, res));
router.post('/scan/:token', (req, res) => eventController.markAttendanceByToken(req, res));
router.post('/distribute-guests', requirePermission('MANAGE_EVENTS'), (req, res) => eventController.distributeGuests(req, res));
router.get('/:id', requirePermission('VIEW_EVENTS'), (req, res) => eventController.getEventById(req, res));
router.delete('/:id', requirePermission('MANAGE_EVENTS'), (req, res) => eventController.deleteEvent(req, res));
router.post('/:id/guests', requirePermission('MANAGE_EVENTS'), (req, res) => eventController.addGuests(req, res));
router.get('/:id/guests/:guestId/history', requirePermission('VIEW_EVENTS'), (req, res) => eventController.getGuestHistory(req, res));
router.put('/:id/guests/:guestId', requirePermission('MANAGE_GUESTS'), (req, res) => eventController.updateGuestStatus(req, res));
router.post('/:id/guests/:guestId/resend', requirePermission('MANAGE_GUESTS'), (req, res) => eventController.resendInvitation(req, res));
router.get('/:id/scanners', requireAdmin, (req, res) => eventController.getScannerAccess(req, res));
router.put('/:id/scanners', requireAdmin, (req, res) => eventController.setScannerAccess(req, res));

export default router;
