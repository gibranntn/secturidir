import prisma from '../config/db';
import { Prisma } from '@prisma/client';
import { ContactService } from './ContactService';

export class ListService {
    private contactService = new ContactService();

    private getMemberHealth(lastVerified: Date | null, now: Date = new Date()): 'green' | 'yellow' | 'red' {
        if (!lastVerified) return 'red';
        const months = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
        if (months < 1.5) return 'green';
        if (months < 2.5) return 'yellow';
        return 'red';
    }

    private async refreshListCycleIfFullyGreen(listId: number, now: Date) {
        const members = await prisma.listMember.findMany({
            where: { listId },
            select: { lastVerified: true }
        });

        if (members.length === 0) return;

        const allGreen = members.every((member) => this.getMemberHealth(member.lastVerified, now) === 'green');
        if (!allGreen) return;

        const nextUpdateDue = new Date(now);
        nextUpdateDue.setMonth(nextUpdateDue.getMonth() + 3);

        await prisma.list.update({
            where: { id: listId },
            data: {
                lastUpdated: now,
                nextUpdateDue
            }
        });
    }

    private async assertListAccess(listId: number, userId?: number, userRole?: string) {
        if (userRole === 'ADMIN') return;
        if (!userId) throw new Error('Authentication required');

        const access = await prisma.userListAccess.findUnique({
            where: {
                userId_listId: {
                    userId,
                    listId
                }
            }
        });

        if (!access) {
            const error = new Error('No tienes acceso a esta lista');
            (error as any).statusCode = 403;
            throw error;
        }
    }

    async createList(data: Prisma.ListCreateInput) {
        const now = new Date();
        const nextUpdateDue = new Date(now.setMonth(now.getMonth() + 3));

        return await prisma.list.create({
            data: {
                ...data,
                nextUpdateDue
            }
        });
    }

    async getLists(page: number = 1, limit: number = 50, search?: string, userId?: number, userRole?: string) {
        const skip = (page - 1) * limit;
        let where: Prisma.ListWhereInput = search ? { name: { contains: search } } : {};

        if (userRole === 'STANDARD' && userId) {
            where = {
                ...where,
                userAccess: { some: { userId } }
            };
        }

        const now = new Date();

        const [lists, total] = await prisma.$transaction([
            prisma.list.findMany({
                where,
                skip,
                take: limit,
                orderBy: { hierarchy: 'asc' },
                include: {
                    _count: {
                        select: { members: true }
                    },
                    members: {
                        select: { lastVerified: true }
                    }
                }
            }),
            prisma.list.count({ where })
        ]);

        const listsWithHealth = lists.map(list => {
            const stats = { green: 0, yellow: 0, red: 0 };
            list.members.forEach(m => {
                stats[this.getMemberHealth(m.lastVerified, now)]++;
            });
            const { members, ...rest } = list;
            return { ...rest, healthStats: stats };
        });

        return {
            lists: listsWithHealth,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page
        };
    }

    async getListById(id: number, userId?: number, userRole?: string) {
        await this.assertListAccess(id, userId, userRole);

        return await prisma.list.findUnique({
            where: { id },
            include: {
                members: {
                    include: {
                        contact: {
                            include: {
                                contactEmails: true,
                                contactPhones: true
                            }
                        }
                    },
                    orderBy: [
                        { customHierarchy: 'asc' },
                        { contact: { primerApellido: 'asc' } }
                    ]
                }
            }
        });
    }

    async verifyMember(
        listId: number,
        contactId: number,
        lastComment: string,
        contactData?: Partial<Prisma.ContactUpdateInput>,
        listMemberData?: {
            cargo?: string;
            institucion?: string;
            municipio?: string;
            estado?: string;
            periodo?: string;
            fechaInicio?: string | Date | null;
            fechaTermino?: string | Date | null;
        },
        userId?: number,
        userRole?: string
    ) {
        await this.assertListAccess(listId, userId, userRole);
        const now = new Date();

        if (contactData) {
            const oldContact = await prisma.contact.findUnique({ where: { id: contactId } });
            if (oldContact) {
                const historyEntries: Prisma.ContactHistoryCreateManyInput[] = [];
                const fieldsToTrack = [
                    'nombres', 'primerApellido', 'segundoApellido', 'cargo',
                    'institucion', 'email', 'celular', 'telefonoOficina',
                    'asistente', 'asistenteTitulo', 'asistenteCargo', 'emailAsistente', 'telefonoAsistente',
                    'secretarioTitulo', 'secretarioNombre', 'secretarioCargo', 'secretarioEmail', 'secretarioTelefono',
                    'fechaInicioPeriodo', 'fechaFinPeriodo'
                ];

                for (const field of fieldsToTrack) {
                    const newValue = (contactData as any)[field];
                    const oldValue = (oldContact as any)[field];

                    if (newValue !== undefined && newValue !== oldValue) {
                        historyEntries.push({
                            contactId,
                            fieldName: field,
                            oldValue: oldValue ? String(oldValue) : null,
                            newValue: newValue ? String(newValue) : null,
                            comment: lastComment
                        });
                    }
                }

                if (historyEntries.length > 0) {
                    await prisma.contactHistory.createMany({ data: historyEntries });
                }

                await this.contactService.updateContact(contactId, contactData);
            }
        }

        const updatedMember = await prisma.listMember.update({
            where: {
                listId_contactId: {
                    listId,
                    contactId
                }
            },
            data: {
                lastVerified: now,
                lastComment,
                ...(listMemberData?.cargo !== undefined && { cargo: listMemberData.cargo || null }),
                ...(listMemberData?.institucion !== undefined && { institucion: listMemberData.institucion || null }),
                ...(listMemberData?.municipio !== undefined && { municipio: listMemberData.municipio || null }),
                ...(listMemberData?.estado !== undefined && { estado: listMemberData.estado || null }),
                ...(listMemberData?.periodo !== undefined && { periodo: listMemberData.periodo || null }),
                ...(listMemberData?.fechaInicio !== undefined && {
                    fechaInicio: listMemberData.fechaInicio ? new Date(listMemberData.fechaInicio) : null
                }),
                ...(listMemberData?.fechaTermino !== undefined && {
                    fechaTermino: listMemberData.fechaTermino ? new Date(listMemberData.fechaTermino) : null
                })
            }
        });

        await this.refreshListCycleIfFullyGreen(listId, now);

        return updatedMember;
    }

    async getContactHistory(contactId: number) {
        return await prisma.contactHistory.findMany({
            where: { contactId },
            include: {
                changedBy: {
                    select: { name: true }
                }
            },
            orderBy: { changeDate: 'desc' }
        });
    }

    async updateList(id: number, data: Prisma.ListUpdateInput, userId?: number, userRole?: string) {
        await this.assertListAccess(id, userId, userRole);

        return await prisma.list.update({
            where: { id },
            data
        });
    }

    async deleteList(id: number, userId?: number, userRole?: string) {
        await this.assertListAccess(id, userId, userRole);
        await prisma.listMember.deleteMany({ where: { listId: id } });
        await prisma.campaignTarget.deleteMany({ where: { listId: id } });

        return await prisma.list.delete({
            where: { id }
        });
    }

    async addMember(listId: number, contactId: number, customHierarchy?: number, userId?: number, userRole?: string) {
        return this.addMembersBulk(listId, [contactId], userId, userRole);
    }

    async addMembersBulk(listId: number, contactIds: number[], userId?: number, userRole?: string) {
        await this.assertListAccess(listId, userId, userRole);
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new Error('List not found');

        const currentCount = await prisma.listMember.count({ where: { listId } });
        let nextSequence = currentCount + 1;

        const operations = contactIds.map(contactId => {
            const code = `${list.name.substring(0, 3).toUpperCase()}-${(nextSequence++).toString().padStart(3, '0')}`;
            return prisma.listMember.create({
                data: {
                    listId,
                    contactId,
                    customHierarchy: 99,
                    code
                }
            });
        });

        return await prisma.$transaction(operations);
    }

    async removeMember(listId: number, contactId: number, userId?: number, userRole?: string) {
        await this.assertListAccess(listId, userId, userRole);
        return await prisma.listMember.deleteMany({
            where: {
                listId,
                contactId
            }
        });
    }

    async verifyList(id: number, userId?: number, userRole?: string) {
        await this.assertListAccess(id, userId, userRole);
        const now = new Date();
        const nextUpdateDue = new Date(now);
        nextUpdateDue.setMonth(now.getMonth() + 3);

        return await prisma.list.update({
            where: { id },
            data: {
                lastUpdated: now,
                nextUpdateDue: nextUpdateDue
            }
        });
    }
}
