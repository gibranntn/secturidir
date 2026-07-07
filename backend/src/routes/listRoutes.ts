import { Router } from 'express';
import {
    createList,
    getLists,
    getListById,
    updateList,
    deleteList,
    addMember,
    removeMember,
    verifyList,
    verifyMember,
    getContactHistory
} from '../controllers/ListController';
import { authenticateToken, requirePermission } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', requirePermission('MANAGE_LISTS'), createList);
router.get('/', requirePermission('VIEW_LISTS'), getLists);
router.get('/:id', requirePermission('VIEW_LISTS'), getListById);
router.put('/:id', requirePermission('MANAGE_LISTS'), updateList);
router.delete('/:id', requirePermission('DELETE_LISTS'), deleteList);

router.post('/:id/members', requirePermission('MANAGE_LISTS'), addMember);
router.delete('/:id/members/:contactId', requirePermission('MANAGE_LISTS'), removeMember);
router.post('/:id/members/:contactId/verify', requirePermission('VERIFY_MEMBERS'), verifyMember);

router.post('/:id/verify', requirePermission('VERIFY_MEMBERS'), verifyList);

router.get('/members/:contactId/history', requirePermission('VIEW_LISTS'), getContactHistory);

export default router;
