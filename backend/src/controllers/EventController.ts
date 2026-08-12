import { Request, Response } from 'express';
import { EventService } from '../services/EventService';

const eventService = new EventService();

type AuthRequest = Request & {
    user?: {
        id?: number;
        role?: string;
    };
};

export class EventController {
    async createEvent(req: Request, res: Response) {
        try {
            const event = await eventService.createEvent(req.body);
            res.status(201).json(event);
        } catch (error) {
            res.status(500).json({ error: 'Error creating event' });
        }
    }

    async getEvents(req: Request, res: Response) {
        try {
            const events = await eventService.getEvents();
            res.json(events);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching events' });
        }
    }

    async getEventById(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const event = await eventService.getEventById(id);
            if (!event) return res.status(404).json({ error: 'Event not found' });
            res.json(event);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching event' });
        }
    }

    async addGuests(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const { listIds = [], contactIds = [] } = req.body;
            const result = await eventService.addGuests(id, listIds, contactIds);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error adding guests' });
        }
    }

    async distributeGuests(req: Request, res: Response) {
        try {
            const { eventId, userIds } = req.body;

            if (!eventId || typeof eventId !== 'number') {
                return res.status(400).json({ error: 'Invalid eventId provided.' });
            }
            if (!userIds || !Array.isArray(userIds)) {
                return res.status(400).json({ error: 'Invalid userIds provided. Must be an array of numbers.' });
            }

            const result = await eventService.distributeGuests(eventId, userIds);
            res.json(result);
        } catch (error) {
            console.error('Error in distributeGuests:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
    async updateGuestStatus(req: Request, res: Response) {
        try {
            const eventId = parseInt(req.params.id);
            const guestId = parseInt(req.params.guestId);
            const { status, notes, contacted, confirmationMethod, comment } = req.body;

            const result = await eventService.updateGuestStatus(eventId, guestId, {
                status,
                notes,
                contacted,
                confirmationMethod,
                comment
            }, (req as AuthRequest).user?.id);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error updating guest status' });
        }
    }

    async getScannerAccess(req: Request, res: Response) {
        try {
            const eventId = parseInt(req.params.id);
            const result = await eventService.getScannerUserIds(eventId);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching scanner access' });
        }
    }

    async setScannerAccess(req: Request, res: Response) {
        try {
            const eventId = parseInt(req.params.id);
            const { userIds = [] } = req.body;
            const result = await eventService.setScannerUserIds(eventId, userIds);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error saving scanner access' });
        }
    }

    async getGuestHistory(req: Request, res: Response) {
        try {
            const eventId = parseInt(req.params.id);
            const guestId = parseInt(req.params.guestId);
            const result = await eventService.getGuestHistory(eventId, guestId);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching guest history' });
        }
    }

    async getInvitationByToken(req: Request, res: Response) {
        try {
            const result = await eventService.getInvitationByToken(req.params.token);
            res.json(result);
        } catch (error) {
            res.status(404).json({ error: 'Invitation not found' });
        }
    }

    async respondToInvitationByToken(req: Request, res: Response) {
        try {
            const response = req.body?.response === 'DECLINED' ? 'DECLINED' : 'CONFIRMED';
            const result = await eventService.respondToInvitationByToken(req.params.token, response);
            res.json(result);
        } catch (error) {
            res.status(400).json({ error: 'Error responding to invitation' });
        }
    }

    async markAttendanceByToken(req: AuthRequest, res: Response) {
        try {
            const eventId = Number(req.body?.eventId);
            const allowed = await eventService.userCanScanEvent(eventId, req.user?.id, req.user?.role);
            if (!allowed) {
                return res.status(403).json({ error: 'No tienes permiso para escanear en este evento.' });
            }

            const result = await eventService.markAttendanceByToken(req.params.token, req.user?.id);
            res.json(result);
        } catch (error) {
            res.status(400).json({ error: 'Error marking attendance' });
        }
    }

    async resendInvitation(req: AuthRequest, res: Response) {
        try {
            const eventId = parseInt(req.params.id);
            const guestId = parseInt(req.params.guestId);
            const result = await eventService.resendInvitation(eventId, guestId, req.user?.id);
            res.json(result);
        } catch (error) {
            res.status(400).json({ error: error instanceof Error ? error.message : 'Error resending invitation' });
        }
    }

    async deleteEvent(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await eventService.deleteEvent(id);
            res.status(204).send();
        } catch (error) {
            console.error('Error deleting event:', error);
            res.status(500).json({ error: 'Error deleting event' });
        }
    }
}
