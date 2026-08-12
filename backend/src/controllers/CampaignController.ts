import { Request, Response } from 'express';
import { CampaignService } from '../services/CampaignService';

const campaignService = new CampaignService();
type AuthRequest = Request & {
    user?: {
        id?: number;
        role?: string;
    };
};

const parseRecipientOverrides = (value: unknown) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }
    return [];
};

export const createCampaign = async (req: AuthRequest, res: Response) => {
    try {
        const campaignData = req.body;
        if (req.file) {
            campaignData.attachmentUrl = `/uploads/${req.file.filename}`;
        }
        campaignData.creatorId = req.user?.id || parseInt(campaignData.creatorId);
        if (typeof campaignData.listIds === 'string') {
            try {
                campaignData.listIds = JSON.parse(campaignData.listIds);
            } catch (e) {
                campaignData.listIds = [];
            }
        }
        if (typeof campaignData.contactIds === 'string') {
            try {
                campaignData.contactIds = JSON.parse(campaignData.contactIds);
            } catch (e) {
                campaignData.contactIds = [];
            }
        }
        if (campaignData.eventDate) {
            campaignData.eventDate = new Date(campaignData.eventDate);
        }
        const campaign = await campaignService.createCampaign(campaignData);
        res.status(201).json(campaign);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error creating campaign' });
    }
};

export const getCampaigns = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const status = req.query.status as string | undefined;
        const result = await campaignService.getCampaigns(page, limit, status);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching campaigns' });
    }
};

export const getCampaignById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const campaign = await campaignService.getCampaignById(id);
        if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
        res.json(campaign);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching campaign' });
    }
};

export const updateCampaign = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const campaignData = req.body;
        if (typeof campaignData.listIds === 'string') {
            try { campaignData.listIds = JSON.parse(campaignData.listIds); } catch (e) { campaignData.listIds = []; }
        }
        if (typeof campaignData.contactIds === 'string') {
            try { campaignData.contactIds = JSON.parse(campaignData.contactIds); } catch (e) { campaignData.contactIds = []; }
        }
        const campaign = await campaignService.updateCampaign(id, campaignData);
        res.json(campaign);
    } catch (error) {
        res.status(500).json({ error: 'Error updating campaign' });
    }
};

export const changeStatus = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const { status } = req.body;
        const recipientOverrides = parseRecipientOverrides(req.body.recipientOverrides);

        let result;
        if (status === 'SENT') {
            result = await campaignService.sendCampaign(id, recipientOverrides);
        } else {
            result = await campaignService.changeStatus(id, status);
        }

        res.json(result);
    } catch (error) {
        console.error('Error changing campaign status:', error);
        res.status(400).json({ error: (error as Error).message || 'Error changing status' });
    }
};

export const approveCampaign = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const recipientOverrides = parseRecipientOverrides(req.body?.recipientOverrides);
        const result = await campaignService.approveCampaign(id, recipientOverrides);
        res.json(result);
    } catch (error) {
        console.error('Error approving campaign:', error);
        res.status(400).json({ error: (error as Error).message || 'Error approving campaign' });
    }
};

export const getUniqueRecipients = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        const recipientOverrides = parseRecipientOverrides(req.query.recipientOverrides);
        const recipients = await campaignService.getUniqueRecipients(id, recipientOverrides);
        res.json(recipients);
    } catch (error) {
        console.error('Error calculating recipients:', error);
        res.status(500).json({ error: 'Error calculating recipients' });
    }
};
export const deleteCampaign = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        await campaignService.deleteCampaign(id);
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting campaign:', error);
        res.status(500).json({ error: 'Error deleting campaign' });
    }
};
