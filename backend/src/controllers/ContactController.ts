import { Request, Response } from 'express';
import { ContactService } from '../services/ContactService';

const contactService = new ContactService();

const parseJsonField = (value: unknown) => {
    if (typeof value !== 'string' || !value.trim()) return undefined;
    try {
        return JSON.parse(value);
    } catch (error) {
        return undefined;
    }
};

const normalizeContactPayload = (contactData: any) => {
    const contactEmails = parseJsonField(contactData.contactEmails);
    const contactPhones = parseJsonField(contactData.contactPhones);

    if (contactEmails !== undefined) {
        contactData.contactEmails = contactEmails;
    }

    if (contactPhones !== undefined) {
        contactData.contactPhones = contactPhones;
    }

    if (contactData.fechaInicioPeriodo === '') contactData.fechaInicioPeriodo = null;
    if (contactData.fechaFinPeriodo === '') contactData.fechaFinPeriodo = null;
    if (contactData.fechaInicioPeriodo) contactData.fechaInicioPeriodo = new Date(contactData.fechaInicioPeriodo);
    if (contactData.fechaFinPeriodo) contactData.fechaFinPeriodo = new Date(contactData.fechaFinPeriodo);

    return contactData;
};

export const createContact = async (req: Request, res: Response) => {
    try {
        const contactData = req.body;
        normalizeContactPayload(contactData);
        if (req.file) {
            contactData.photoUrl = `/uploads/${req.file.filename}`;
        }

        if (contactData.cumpleanos === '') contactData.cumpleanos = null;
        if (contactData.cumpleanos) contactData.cumpleanos = new Date(contactData.cumpleanos);

        const contact = await contactService.createContact(contactData);
        res.status(201).json(contact);
    } catch (error) {
        console.error('Error creating contact:', error);
        const message = (error as Error).message || 'Error creating contact';
        const status = message.includes('Ya existe') ? 409 : 500;
        res.status(status).json({ error: message });
    }
};

export const getContacts = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const search = req.query.search as string;

        const result = await contactService.getContacts(page, limit, search);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching contacts' });
    }
};

export const consultAccessibleLists = async (req: Request, res: Response) => {
    try {
        const search = String(req.query.search || '');
        const currentListId = req.query.currentListId ? parseInt(req.query.currentListId as string) : undefined;

        const result = await contactService.consultAccessibleLists(
            search,
            currentListId
        );

        res.json({ results: result });
    } catch (error) {
        console.error('Error consulting accessible lists:', error);
        res.status(500).json({ error: 'Error al consultar coincidencias en listas' });
    }
};

export const getContactById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const contact = await contactService.getContactById(id);
        if (!contact) return res.status(404).json({ error: 'Contact not found' });
        res.json(contact);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching contact' });
    }
};

export const updateContact = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const contactData = req.body;
        normalizeContactPayload(contactData);
        if (req.file) {
            contactData.photoUrl = `/uploads/${req.file.filename}`;
        }

        if (contactData.cumpleanos === '') contactData.cumpleanos = null;
        if (contactData.cumpleanos) contactData.cumpleanos = new Date(contactData.cumpleanos);

        const contact = await contactService.updateContact(id, contactData);
        res.json(contact);
    } catch (error) {
        console.error('Error updating contact:', error);
        const message = (error as Error).message || 'Error updating contact';
        const status = message.includes('Ya existe') ? 409 : 500;
        res.status(status).json({ error: message });
    }
};

export const deleteContact = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        await contactService.deleteContact(id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: 'Error deleting contact' });
    }
};

export const assignToList = async (req: Request, res: Response) => {
    try {
        const contactId = parseInt(req.params.id);
        const { listId, customHierarchy } = req.body;
        const membership = await contactService.assignToList(contactId, listId, customHierarchy);
        res.status(201).json(membership);
    } catch (error) {
        res.status(500).json({ error: 'Error assigning to list' });
    }
};

export const removeFromList = async (req: Request, res: Response) => {
    try {
        const contactId = parseInt(req.params.id);
        const listId = parseInt(req.params.listId);
        await contactService.removeFromList(contactId, listId);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: 'Error removing from list' });
    }
};
