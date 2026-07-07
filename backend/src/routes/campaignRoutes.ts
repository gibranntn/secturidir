import { Router } from 'express';
import * as campaignController from '../controllers/CampaignController';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();

router.post('/', upload.single('attachment'), campaignController.createCampaign);
router.get('/', campaignController.getCampaigns);
router.get('/:id', campaignController.getCampaignById);
router.put('/:id', campaignController.updateCampaign);
router.delete('/:id', campaignController.deleteCampaign);
router.post('/:id/status', campaignController.changeStatus);
router.post('/:id/approve', campaignController.approveCampaign);
router.get('/:id/recipients', campaignController.getUniqueRecipients);

export default router;
