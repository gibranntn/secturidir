import { Router } from 'express';
import * as campaignController from '../controllers/CampaignController';
import { authenticateToken, requirePermission } from '../middleware/authMiddleware';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', requirePermission('CREATE_CAMPAIGNS'), upload.single('attachment'), campaignController.createCampaign);
router.get('/', requirePermission('VIEW_CAMPAIGNS'), campaignController.getCampaigns);
router.get('/:id', requirePermission('VIEW_CAMPAIGNS'), campaignController.getCampaignById);
router.put('/:id', requirePermission('CREATE_CAMPAIGNS'), campaignController.updateCampaign);
router.delete('/:id', requirePermission('APPROVE_CAMPAIGNS'), campaignController.deleteCampaign);
router.post('/:id/status', requirePermission('SEND_CAMPAIGNS'), campaignController.changeStatus);
router.post('/:id/approve', requirePermission('APPROVE_CAMPAIGNS'), campaignController.approveCampaign);
router.get('/:id/recipients', requirePermission('VIEW_CAMPAIGNS'), campaignController.getUniqueRecipients);

export default router;
