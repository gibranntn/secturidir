import { Request, Response } from 'express';
import { ListService } from '../services/ListService';

const listService = new ListService();

const getStatusCode = (error: unknown) => (error as any)?.statusCode || 500;
const getMessage = (error: unknown, fallback: string) => (error as Error)?.message || fallback;

export const createList = async (req: any, res: Response) => {
    try {
        const list = await listService.createList(req.body);
        res.status(201).json(list);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error creating list') });
    }
};

export const getLists = async (req: any, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const search = req.query.search as string;

        const result = await listService.getLists(page, limit, search, req.user?.id, req.user?.role);
        res.json(result);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error fetching lists') });
    }
};

export const getListById = async (req: any, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const list = await listService.getListById(id, req.user?.id, req.user?.role);
        if (!list) return res.status(404).json({ error: 'List not found' });
        res.json(list);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error fetching list') });
    }
};

export const updateList = async (req: any, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const list = await listService.updateList(id, req.body, req.user?.id, req.user?.role);
        res.json(list);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error updating list') });
    }
};

export const deleteList = async (req: any, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        await listService.deleteList(id, req.user?.id, req.user?.role);
        res.status(204).send();
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error deleting list') });
    }
};

export const addMember = async (req: any, res: Response) => {
    try {
        const listId = parseInt(req.params.id);
        const { contactId, contactIds } = req.body;

        if (contactIds && Array.isArray(contactIds)) {
            const result = await listService.addMembersBulk(listId, contactIds, req.user?.id, req.user?.role);
            return res.status(201).json(result);
        }

        if (contactId) {
            const member = await listService.addMember(listId, contactId, undefined, req.user?.id, req.user?.role);
            return res.status(201).json(member);
        }

        res.status(400).json({ error: 'Provide contactId or contactIds' });
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error adding member(s) to list') });
    }
};

export const removeMember = async (req: any, res: Response) => {
    try {
        const listId = parseInt(req.params.id);
        const contactId = parseInt(req.params.contactId);
        await listService.removeMember(listId, contactId, req.user?.id, req.user?.role);
        res.status(204).send();
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error removing member from list') });
    }
};

export const verifyList = async (req: any, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const list = await listService.verifyList(id, req.user?.id, req.user?.role);
        res.json(list);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error verifying list') });
    }
};

export const verifyMember = async (req: any, res: Response) => {
    try {
        const listId = parseInt(req.params.id);
        const contactId = parseInt(req.params.contactId);
        const { lastComment, contactData, listMemberCargo } = req.body;

        const result = await listService.verifyMember(listId, contactId, lastComment, contactData, listMemberCargo, req.user?.id, req.user?.role);
        res.json(result);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error verifying member') });
    }
};

export const getContactHistory = async (req: Request, res: Response) => {
    try {
        const contactId = parseInt(req.params.contactId);
        const history = await listService.getContactHistory(contactId);
        res.json(history);
    } catch (error) {
        res.status(getStatusCode(error)).json({ error: getMessage(error, 'Error fetching history') });
    }
};
