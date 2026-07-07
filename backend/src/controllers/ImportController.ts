import { Request, Response } from 'express';
import { ImportService, ImportValidationError } from '../services/ImportService';

const importService = new ImportService();

const parseJsonField = (value: unknown) => {
    if (!value || typeof value !== 'string') {
        return undefined;
    }

    try {
        return JSON.parse(value);
    } catch (_error) {
        return undefined;
    }
};

export const importContacts = async (req: Request, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { listId } = req.body;
        const columnMapping = parseJsonField(req.body?.columnMapping);
        const result = await importService.importContacts(req.file.buffer, listId, columnMapping);
        res.json(result);
    } catch (error) {
        console.error('Import error:', error);

        if (error instanceof ImportValidationError) {
            return res.status(error.statusCode).json({
                error: error.message,
                details: error.details
            });
        }

        res.status(500).json({ error: 'Error processing import' });
    }
};
