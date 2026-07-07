import prisma from '../config/db';
import { Prisma } from '@prisma/client';

type RecipientOverride = {
    email: string;
    contactId: number;
};

type RecipientAppearance = {
    contactId: number;
    email: string;
    name: string;
    title: string | null;
    cargo: string | null;
    organization: string | null;
    source_list: string;
    hierarchy: number;
};

type FinalRecipient = Omit<RecipientAppearance, 'hierarchy'> & {
    duplicateCount: number;
};

export class CampaignService {
    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private async buildRecipientResolution(campaignId: number, overrides: RecipientOverride[] = []) {
        const campaign = await prisma.campaign.findUnique({
            where: { id: campaignId },
            include: {
                targets: {
                    include: { list: true, contact: true }
                }
            }
        });

        if (!campaign) throw new Error("Campaign not found");

        const listIds = campaign.targets.filter((t) => t.listId).map((t) => t.listId!);
        const directContacts = campaign.targets
            .filter((t) => t.contact)
            .map((t) => t.contact!)
            .filter((contact) => this.normalizeEmail(contact.email));

        const memberships = listIds.length === 0 ? [] : await prisma.listMember.findMany({
            where: {
                listId: { in: listIds }
            },
            include: {
                contact: true,
                list: true
            }
        });

        const groups = new Map<string, RecipientAppearance[]>();

        for (const membership of memberships) {
            const normalizedEmail = this.normalizeEmail(membership.contact.email);
            if (!normalizedEmail) continue;

            const appearance: RecipientAppearance = {
                contactId: membership.contact.id,
                email: normalizedEmail,
                name: `${membership.contact.nombres} ${membership.contact.primerApellido} ${membership.contact.segundoApellido || ''}`.trim(),
                title: membership.contact.titulo,
                cargo: membership.cargo || membership.contact.cargo || null,
                organization: membership.contact.institucion || null,
                source_list: membership.list.name,
                hierarchy: membership.customHierarchy ?? membership.list.hierarchy
            };

            const existing = groups.get(normalizedEmail) || [];
            existing.push(appearance);
            groups.set(normalizedEmail, existing);
        }

        for (const contact of directContacts) {
            const normalizedEmail = this.normalizeEmail(contact.email);
            if (!normalizedEmail) continue;

            const appearance: RecipientAppearance = {
                contactId: contact.id,
                email: normalizedEmail,
                name: `${contact.nombres} ${contact.primerApellido} ${contact.segundoApellido || ''}`.trim(),
                title: contact.titulo || null,
                cargo: contact.cargo || null,
                organization: contact.institucion || null,
                source_list: 'Selección Directa',
                hierarchy: 0
            };

            const existing = groups.get(normalizedEmail) || [];
            existing.push(appearance);
            groups.set(normalizedEmail, existing);
        }

        const overrideMap = new Map(
            overrides
                .map((override) => {
                    const normalizedEmail = this.normalizeEmail(override.email);
                    if (!normalizedEmail) return null;
                    return [normalizedEmail, override.contactId] as const;
                })
                .filter((entry): entry is readonly [string, number] => Boolean(entry))
        );

        const recipients: FinalRecipient[] = [];
        const exceptions: Array<{
            email: string;
            duplicateCount: number;
            selectedContactId: number;
            selectedCargo: string | null;
            appearances: RecipientAppearance[];
        }> = [];

        for (const [email, appearances] of groups.entries()) {
            const sortedAppearances = [...appearances].sort((a, b) => {
                if (a.hierarchy !== b.hierarchy) return a.hierarchy - b.hierarchy;
                return a.contactId - b.contactId;
            });

            const selectedContactId = overrideMap.get(email) ?? sortedAppearances[0].contactId;
            const selectedAppearance = sortedAppearances.find((appearance) => appearance.contactId === selectedContactId);

            if (!selectedAppearance) {
                throw new Error(`La selección para ${email} no coincide con ningún registro disponible.`);
            }

            const resolvedRecipient: FinalRecipient = {
                contactId: selectedAppearance.contactId,
                email,
                name: selectedAppearance.name,
                title: selectedAppearance.title,
                cargo: selectedAppearance.cargo,
                organization: selectedAppearance.organization,
                source_list: selectedAppearance.source_list,
                duplicateCount: sortedAppearances.length
            };

            if (sortedAppearances.length > 1) {
                exceptions.push({
                    email,
                    duplicateCount: sortedAppearances.length,
                    selectedContactId,
                    selectedCargo: selectedAppearance.cargo,
                    appearances: sortedAppearances
                });
            } else {
                recipients.push(resolvedRecipient);
            }
        }

        const allRecipients = [
            ...recipients,
            ...exceptions.map((exception) => {
                const selectedAppearance = exception.appearances.find((appearance) => appearance.contactId === exception.selectedContactId)!;
                return {
                    contactId: selectedAppearance.contactId,
                    email: exception.email,
                    name: selectedAppearance.name,
                    title: selectedAppearance.title,
                    cargo: selectedAppearance.cargo,
                    organization: selectedAppearance.organization,
                    source_list: selectedAppearance.source_list,
                    duplicateCount: exception.duplicateCount
                };
            })
        ];

        const unresolvedDuplicates = exceptions.filter((exception) => !overrideMap.has(exception.email));

        return {
            campaign,
            recipients,
            exceptions,
            allRecipients,
            unresolvedDuplicates,
            summary: {
                totalRawRecipients: Array.from(groups.values()).reduce((sum, appearances) => sum + appearances.length, 0),
                totalUniqueRecipients: allRecipients.length,
                duplicateGroups: exceptions.length
            }
        };
    }

    async createCampaign(data: { subject: string; body: string; creatorId: number; listIds: number[]; contactIds?: number[]; attachmentUrl?: string; eventDate?: Date; status?: string }) {
        const { listIds, contactIds, status, ...campaignData } = data;

        const targets: any[] = [];
        if (listIds && listIds.length > 0) {
            targets.push(...listIds.map(listId => ({ list: { connect: { id: listId } } })));
        }
        if (contactIds && contactIds.length > 0) {
            targets.push(...contactIds.map(contactId => ({ contact: { connect: { id: contactId } } })));
        }

        return await prisma.campaign.create({
            data: {
                ...campaignData,
                status: status || 'PENDING_APPROVAL',
                targets: {
                    create: targets
                }
            },
            include: {
                targets: {
                    include: { list: true, contact: true }
                }
            }
        });
    }

    async getCampaigns(page: number = 1, limit: number = 10, status?: string) {
        const skip = (page - 1) * limit;
        const where: any = { eventId: null };
        if (status) where.status = status;

        const [campaigns, total] = await prisma.$transaction([
            prisma.campaign.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    targets: {
                        include: { list: true, contact: true }
                    }
                }
            }),
            prisma.campaign.count({ where })
        ]);

        return {
            campaigns,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page
        };
    }

    async getCampaignById(id: number) {
        return await prisma.campaign.findUnique({
            where: { id },
            include: {
                targets: {
                    include: { list: true, contact: true }
                }
            }
        });
    }

    async updateCampaign(id: number, data: { subject?: string; body?: string; listIds?: number[]; contactIds?: number[]; attachmentUrl?: string }) {
        const { listIds, contactIds, ...updateData } = data;

        if (listIds || contactIds) {
            return await prisma.$transaction(async (tx) => {
                await tx.campaign.update({
                    where: { id },
                    data: updateData
                });

                await tx.campaignTarget.deleteMany({
                    where: { campaignId: id }
                });

                const targets: any[] = [];
                if (listIds && listIds.length > 0) {
                    targets.push(...listIds.map(listId => ({ list: { connect: { id: listId } } })));
                }
                if (contactIds && contactIds.length > 0) {
                    targets.push(...contactIds.map(contactId => ({ contact: { connect: { id: contactId } } })));
                }

                return await tx.campaign.update({
                    where: { id },
                    data: {
                        targets: {
                            create: targets
                        }
                    },
                    include: {
                        targets: {
                            include: { list: true, contact: true }
                        }
                    }
                });
            });
        }

        return await prisma.campaign.update({
            where: { id },
            data: updateData,
            include: {
                targets: {
                    include: { list: true, contact: true }
                }
            }
        });
    }

    async changeStatus(id: number, status: string) {
        return await prisma.campaign.update({
            where: { id },
            data: { status }
        });
    }

    async approveCampaign(id: number, overrides: RecipientOverride[] = []) {
        const resolution = await this.buildRecipientResolution(id, overrides);
        if (resolution.unresolvedDuplicates.length > 0) {
            throw new Error('Existen correos duplicados sin resolver. Revisa los destinatarios y elige el cargo correcto antes de aprobar.');
        }

        return await prisma.$transaction(async (tx) => {
            const campaign = await tx.campaign.findUnique({
                where: { id },
                include: { targets: true }
            }) as any;

            if (!campaign) throw new Error("Campaign not found");

            await tx.campaign.update({
                where: { id },
                data: { status: 'APPROVED' }
            });

            if (campaign.eventDate) {
                const event = await tx.event.create({
                    data: {
                        name: campaign.subject,
                        date: campaign.eventDate
                    }
                });

                if (resolution.allRecipients.length > 0) {
                    await tx.eventGuest.createMany({
                        data: resolution.allRecipients.map((recipient) => ({
                            eventId: event.id,
                            contactId: recipient.contactId,
                            status: 'PENDING'
                        }))
                    });
                }

                await tx.campaign.update({
                    where: { id },
                    data: { eventId: event.id } as any
                });

                return { campaignId: id, eventId: event.id, status: 'APPROVED' };
            }

            return { campaignId: id, status: 'APPROVED' };
        });
    }

    async getUniqueRecipients(campaignId: number, overrides: RecipientOverride[] = []) {
        const resolution = await this.buildRecipientResolution(campaignId, overrides);
        return {
            recipients: resolution.recipients,
            exceptions: resolution.exceptions,
            summary: resolution.summary
        };
    }

    async sendCampaign(id: number, overrides: RecipientOverride[] = []) {
        const campaign = await this.getCampaignById(id);
        if (!campaign) throw new Error("Campaign not found");

        const resolution = await this.buildRecipientResolution(id, overrides);
        if (resolution.unresolvedDuplicates.length > 0) {
            throw new Error('Existen correos duplicados sin resolver. Elige el cargo correcto antes de enviar.');
        }

        const { sendEmail } = await import('../utils/email');

        const results = {
            total: resolution.allRecipients.length,
            sent: 0,
            failed: 0,
            errors: [] as any[]
        };

        for (const recipient of resolution.allRecipients) {
            try {
                const attachments = campaign.attachmentUrl ? [{
                    filename: campaign.attachmentUrl.split('/').pop() || 'archivo',
                    path: require('path').join(__dirname, '../../', campaign.attachmentUrl)
                }] : undefined;

                await sendEmail({
                    to: recipient.email,
                    subject: campaign.subject,
                    html: campaign.body,
                    attachments
                });
                results.sent++;
            } catch (error) {
                results.failed++;
                results.errors.push({ email: recipient.email, error: (error as Error).message });
            }
        }

        await prisma.campaign.update({
            where: { id },
            data: { status: 'SENT' }
        });

        return results;
    }

    async deleteCampaign(id: number) {
        await prisma.campaignTarget.deleteMany({ where: { campaignId: id } });
        return await prisma.campaign.delete({
            where: { id }
        });
    }
}
