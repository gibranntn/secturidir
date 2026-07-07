import { Router } from 'express';
import {
    createContact,
    getContacts,
    consultAccessibleLists,
    getContactById,
    updateContact,
    deleteContact,
    assignToList,
    removeFromList
} from '../controllers/ContactController';
import { authenticateToken, requirePermission } from '../middleware/authMiddleware';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();

router.use(authenticateToken); // Protect all contact routes

router.get('/consult/lists', requirePermission('VIEW_LISTS'), consultAccessibleLists);
router.post('/', upload.single('photo'), createContact);
router.get('/', getContacts);
router.get('/:id', getContactById);
router.put('/:id', upload.single('photo'), updateContact);
router.delete('/:id', deleteContact);

// List management for contacts
router.post('/:id/lists', assignToList);
router.delete('/:id/lists/:listId', removeFromList);

export default router;
