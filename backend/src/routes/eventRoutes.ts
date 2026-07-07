import { Router } from 'express';
import { EventController } from '../controllers/EventController';

const router = Router();
const eventController = new EventController();

router.post('/', (req, res) => eventController.createEvent(req, res));
router.get('/', (req, res) => eventController.getEvents(req, res));
router.get('/:id', (req, res) => eventController.getEventById(req, res));
router.delete('/:id', (req, res) => eventController.deleteEvent(req, res));
router.post('/:id/guests', (req, res) => eventController.addGuests(req, res));
router.post('/distribute-guests', (req, res) => eventController.distributeGuests(req, res));
router.put('/:id/guests/:guestId', (req, res) => eventController.updateGuestStatus(req, res));

export default router;
