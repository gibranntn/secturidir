import { Request, Response } from 'express';
import { UserService } from '../services/UserService';

const userService = new UserService();

export class UserController {
    async getUsers(req: Request, res: Response) {
        try {
            const users = await userService.getUsers();
            res.json(users);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching users' });
        }
    }

    async createUser(req: Request, res: Response) {
        try {
            const user = await userService.createUser(req.body);
            res.status(201).json(user);
        } catch (error) {
            res.status(500).json({
                error: 'Error creating user'
            });
        }
    }

    async getUserById(req: Request, res: Response) {
        try {
            const user = await userService.getUserById(Number(req.params.id));
            if (!user) return res.status(404).json({ error: 'User not found' });
            res.json(user);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching user' });
        }
    }

    async updateUser(req: Request, res: Response) {
        try {
            const user = await userService.updateUser(Number(req.params.id), req.body);
            res.json(user);
        } catch (error) {
            res.status(500).json({ error: 'Error updating user' });
        }
    }
    async deleteUser(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            await userService.deleteUser(id);
            res.status(204).send();
        } catch (error) {
            res.status(500).json({ error: 'Error deleting user' });
        }
    }

    async getUserLists(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const listIds = await userService.getUserListIds(id);
            res.json(listIds);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching user lists' });
        }
    }

    async setUserLists(req: Request, res: Response) {
        try {
            const id = parseInt(req.params.id);
            const { listIds } = req.body;
            await userService.setUserListIds(id, listIds);
            res.json({ ok: true });
        } catch (error: any) {
            console.error('setUserLists error:', error?.message || error);
            res.status(500).json({ error: error?.message || 'Error setting user lists' });
        }
    }
}
