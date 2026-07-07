import prisma from '../config/db';
import bcrypt from 'bcrypt';

export class UserService {
    async getUsers() {
        return await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                permissions: true
            }
        });
    }

    async createUser(data: any) {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        return await prisma.user.create({
            data: {
                ...data,
                password: hashedPassword,
                permissions: data.permissions ? JSON.stringify(data.permissions) : null
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                permissions: true
            }
        });
    }
    async getUserById(id: number) {
        return await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                permissions: true
            }
        });
    }

    async updateUser(id: number, data: any) {
        const updateData: any = {
            name: data.name,
            email: data.email,
            role: data.role,
            permissions: data.permissions ? JSON.stringify(data.permissions) : null
        };

        if (data.password) {
            updateData.password = await bcrypt.hash(data.password, 10);
        }

        return await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                permissions: true
            }
        });
    }
    async getUserListIds(userId: number): Promise<number[]> {
        const access = await prisma.userListAccess.findMany({
            where: { userId },
            select: { listId: true }
        });
        return access.map(a => a.listId);
    }

    async setUserListIds(userId: number, listIds: number[]) {
        await prisma.userListAccess.deleteMany({ where: { userId } });
        if (listIds.length > 0) {
            await prisma.userListAccess.createMany({
                data: listIds.map(listId => ({ userId, listId }))
            });
        }
    }

    async deleteUser(id: number) {
        // 1. Unassign from Lists (set ownerId to null)
        await prisma.list.updateMany({
            where: { ownerId: id },
            data: { ownerId: null }
        });

        // 2. Unassign from EventGuests (set assignedUserId to null)
        await prisma.eventGuest.updateMany({
            where: { assignedUserId: id },
            data: { assignedUserId: null }
        });

        // 3. Reassign campaigns to Admin User (ID 1)
        await prisma.campaign.updateMany({
            where: { creatorId: id },
            data: { creatorId: 1 } 
        });

        // 4. Nullify ContactHistory changes made by this user
        await prisma.contactHistory.updateMany({
            where: { changedById: id },
            data: { changedById: null }
        });

        // 5. Delete explicit user list access
        await prisma.userListAccess.deleteMany({
            where: { userId: id }
        });

        // 6. Delete the user
        return await prisma.user.delete({
            where: { id }
        });
    }
}
