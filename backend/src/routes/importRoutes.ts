import { Router } from 'express';
import multer from 'multer';
import { importContacts } from '../controllers/ImportController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticateToken);

router.post('/contacts', upload.single('file'), importContacts);

export default router;
