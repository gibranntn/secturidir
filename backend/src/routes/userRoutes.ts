import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware';

const router = Router();
const userController = new UserController();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/', (req, res) => userController.getUsers(req, res));
router.post('/', (req, res) => userController.createUser(req, res));
router.get('/:id', (req, res) => userController.getUserById(req, res));
router.put('/:id', (req, res) => userController.updateUser(req, res));
router.delete('/:id', (req, res) => userController.deleteUser(req, res));
router.get('/:id/lists', (req, res) => userController.getUserLists(req, res));
router.put('/:id/lists', (req, res) => userController.setUserLists(req, res));

export default router;
