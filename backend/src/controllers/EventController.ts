import { Request, Response } from 'express';
import { EventService } from '../services/EventService';

const eventService = new EventService();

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
            const { listIds } = req.body;
            const result = await eventService.addGuestsFromLists(id, listIds);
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
            const { status, notes, contacted, confirmationMethod } = req.body;

            const result = await eventService.updateGuestStatus(eventId, guestId, status, notes, contacted, confirmationMethod);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error: 'Error updating guest status' });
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
