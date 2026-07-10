import prisma from '../config/db';
import { sendEmail } from '../utils/email';
import { EmailSenderType } from '../utils/emailSenders';

type MemberHealth = 'green' | 'yellow' | 'red';
type ReminderStage = 'yellow_initial' | 'yellow_repeat' | 'pre_red' | 'red';

interface ListOwner {
    id: number;
    name: string;
    email: string | null;
}

interface ListMemberHealthData {
    lastVerified: Date | null;
}

interface ListWithMembersAndOwner {
    id: number;
    name: string;
    category: string;
    hierarchy: number;
    nextUpdateDue: Date;
    owner: ListOwner | null;
    members: ListMemberHealthData[];
}

export class DashboardService {
    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private getMemberHealth(lastVerified: Date | null, now: Date = new Date()): MemberHealth {
        if (!lastVerified) return 'red';
        const months = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
        if (months < 1.5) return 'green';
        if (months < 2.5) return 'yellow';
        return 'red';
    }

    private getDaysSince(lastVerified: Date | null, now: Date = new Date()) {
        if (!lastVerified) return 999;
        return Math.floor((now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24));
    }

    private getReminderStage(maxDaysSinceVerification: number): ReminderStage | null {
        if (maxDaysSinceVerification >= 76) return 'red';
        if (maxDaysSinceVerification >= 75) return 'pre_red';
        if (maxDaysSinceVerification >= 60) return 'yellow_repeat';
        if (maxDaysSinceVerification >= 45) return 'yellow_initial';
        return null;
    }

    private getReminderStageLabel(stage: ReminderStage) {
        switch (stage) {
            case 'yellow_initial':
                return 'Amarillo inicial';
            case 'yellow_repeat':
                return 'Amarillo reincidente';
            case 'pre_red':
                return 'Pre-rojo';
            case 'red':
                return 'Rojo';
            default:
                return stage;
        }
    }

    private getReminderStageDescription(stage: ReminderStage) {
        switch (stage) {
            case 'yellow_initial':
                return 'La lista ya requiere seguimiento preventivo.';
            case 'yellow_repeat':
                return 'La lista sigue pendiente y necesita atencion pronta.';
            case 'pre_red':
                return 'La lista esta por entrar a estado critico.';
            case 'red':
                return 'La lista ya se encuentra en estado critico.';
            default:
                return '';
        }
    }

    private assessReminderStage(list: ListWithMembersAndOwner, now: Date) {
        const stats = { green: 0, yellow: 0, red: 0 };
        let maxDaysSinceVerification = 0;

        list.members.forEach((member) => {
            const health = this.getMemberHealth(member.lastVerified, now);
            const daysSinceVerification = this.getDaysSince(member.lastVerified, now);
            stats[health]++;
            maxDaysSinceVerification = Math.max(maxDaysSinceVerification, daysSinceVerification);
        });

        const stage = this.getReminderStage(maxDaysSinceVerification);
        return {
            stage,
            stageLabel: stage ? this.getReminderStageLabel(stage) : null,
            stageDescription: stage ? this.getReminderStageDescription(stage) : null,
            maxDaysSinceVerification,
            stats
        };
    }

    private async getAdminRecipients() {
        const admins = await prisma.user.findMany({
            where: { role: 'ADMIN' },
            select: { id: true, name: true, email: true }
        });

        return admins
            .map((admin) => ({
                id: admin.id,
                name: admin.name,
                email: this.normalizeEmail(admin.email)
            }))
            .filter((admin) => admin.email);
    }

    private async getListsWithMembersAndOwners(): Promise<ListWithMembersAndOwner[]> {
        return prisma.list.findMany({
            include: {
                owner: { select: { id: true, name: true, email: true } },
                members: { select: { lastVerified: true } }
            },
            orderBy: { hierarchy: 'asc' }
        });
    }

    async getStats() {
        const now = new Date();

        const [
            contacts,
            pendingCampaignsCount,
            totalEvents
        ] = await prisma.$transaction([
            prisma.contact.findMany({
                select: { id: true, email: true }
            }),
            prisma.campaign.count({
                where: { status: 'PENDING_APPROVAL' }
            }),
            prisma.event.count()
        ]);

        const allListsWithMembers = await this.getListsWithMembersAndOwners();

        const uniqueEmails = new Set<string>();
        let contactsWithoutEmail = 0;

        for (const contact of contacts) {
            const normalizedEmail = this.normalizeEmail(contact.email);
            if (normalizedEmail) {
                uniqueEmails.add(normalizedEmail);
            } else {
                contactsWithoutEmail++;
            }
        }

        const totalContacts = uniqueEmails.size + contactsWithoutEmail;
        const healthStats = { green: 0, yellow: 0, red: 0 };
        const reminderStages = { yellowInitial: 0, yellowRepeat: 0, preRed: 0, red: 0 };
        const attentionLists: Array<{
            id: number;
            name: string;
            responsable: string;
            diasVencido: number;
            nivel: number;
            reminderStage: ReminderStage;
            reminderStageLabel: string;
            redCount: number;
            yellowCount: number;
        }> = [];

        allListsWithMembers.forEach((list) => {
            const assessment = this.assessReminderStage(list, now);
            const stats = assessment.stats;

            if (stats.red > 0) {
                healthStats.red++;
            } else if (stats.yellow > 0) {
                healthStats.yellow++;
            } else {
                healthStats.green++;
            }

            if (!assessment.stage || !assessment.stageLabel) {
                return;
            }

            if (assessment.stage === 'yellow_initial') reminderStages.yellowInitial++;
            if (assessment.stage === 'yellow_repeat') reminderStages.yellowRepeat++;
            if (assessment.stage === 'pre_red') reminderStages.preRed++;
            if (assessment.stage === 'red') reminderStages.red++;

            attentionLists.push({
                id: list.id,
                name: list.name,
                responsable: list.owner?.name || 'Sin asignar',
                diasVencido: assessment.maxDaysSinceVerification,
                nivel: list.hierarchy,
                reminderStage: assessment.stage,
                reminderStageLabel: assessment.stageLabel,
                redCount: stats.red,
                yellowCount: stats.yellow
            });
        });

        const pendingCampaigns = await prisma.campaign.findMany({
            where: { status: 'PENDING_APPROVAL' },
            include: {
                targets: {
                    include: { list: true }
                },
                creator: {
                    select: { name: true }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        return {
            stats: {
                totalContacts,
                overdueLists: healthStats.red,
                pendingCampaigns: pendingCampaignsCount,
                totalEvents,
                health: healthStats,
                reminderStages
            },
            overdueLists: attentionLists
                .sort((a, b) => b.diasVencido - a.diasVencido)
                .slice(0, 5),
            pendingCampaigns: pendingCampaigns.map((camp) => ({
                id: camp.id,
                asunto: camp.subject,
                listas: camp.targets.map((target) => target.list?.name).filter(Boolean),
                fechaCreacion: camp.createdAt.toISOString().split('T')[0],
                creador: camp.creator.name
            }))
        };
    }

    async sendOverdueListReminders() {
        const now = new Date();
        const allListsWithMembers = await this.getListsWithMembersAndOwners();
        const admins = await this.getAdminRecipients();
        const stageCounts = { yellowInitial: 0, yellowRepeat: 0, preRed: 0, red: 0 };

        const assessedLists = allListsWithMembers
            .map((list) => ({
                ...list,
                ...this.assessReminderStage(list, now)
            }))
            .filter((list) => list.stage);

        assessedLists.forEach((list) => {
            if (list.stage === 'yellow_initial') stageCounts.yellowInitial++;
            if (list.stage === 'yellow_repeat') stageCounts.yellowRepeat++;
            if (list.stage === 'pre_red') stageCounts.preRed++;
            if (list.stage === 'red') stageCounts.red++;
        });

        const missingOwnerLists = assessedLists
            .filter((list) => !list.owner)
            .map((list) => ({ id: list.id, name: list.name, stage: list.stageLabel }));

        const missingOwnerEmailLists = assessedLists
            .filter((list) => list.owner && !this.normalizeEmail(list.owner.email))
            .map((list) => ({
                id: list.id,
                name: list.name,
                ownerName: list.owner?.name || 'Sin asignar',
                stage: list.stageLabel
            }));

        const groupedByOwner = new Map<number, {
            ownerId: number;
            ownerName: string;
            ownerEmail: string | null;
            lists: Array<{
                id: number;
                name: string;
                category: string;
                nextUpdateDue: Date;
                reminderStage: ReminderStage;
                reminderStageLabel: string;
                reminderStageDescription: string;
                maxDaysSinceVerification: number;
                redMembers: number;
                yellowMembers: number;
            }>;
        }>();

        assessedLists.forEach((list) => {
            if (!list.owner || !list.stage || !list.stageLabel || !list.stageDescription) return;

            const current = groupedByOwner.get(list.owner.id) || {
                ownerId: list.owner.id,
                ownerName: list.owner.name,
                ownerEmail: list.owner.email,
                lists: []
            };

            current.lists.push({
                id: list.id,
                name: list.name,
                category: list.category,
                nextUpdateDue: list.nextUpdateDue,
                reminderStage: list.stage,
                reminderStageLabel: list.stageLabel,
                reminderStageDescription: list.stageDescription,
                maxDaysSinceVerification: list.maxDaysSinceVerification,
                redMembers: list.stats.red,
                yellowMembers: list.stats.yellow
            });

            groupedByOwner.set(list.owner.id, current);
        });

        const ownerSent: Array<{ ownerId: number; ownerName: string; ownerEmail: string; listCount: number }> = [];
        const adminSent: Array<{ adminId: number; adminName: string; adminEmail: string; listCount: number }> = [];
        const skipped: Array<{ recipientType: 'OWNER' | 'ADMIN'; name: string; reason: string }> = [];
        const errors: Array<{ recipientType: 'OWNER' | 'ADMIN'; name: string; email: string | null; error: string }> = [];

        for (const group of groupedByOwner.values()) {
            const normalizedEmail = this.normalizeEmail(group.ownerEmail);
            if (!normalizedEmail) {
                skipped.push({
                    recipientType: 'OWNER',
                    name: group.ownerName,
                    reason: 'Usuario responsable sin correo configurado'
                });
                continue;
            }

            const listItemsHtml = group.lists
                .sort((a, b) => b.maxDaysSinceVerification - a.maxDaysSinceVerification)
                .map((list) => `
                    <li style="margin-bottom: 12px;">
                        <strong>${list.name}</strong> (${list.category})<br />
                        Etapa: ${list.reminderStageLabel}<br />
                        ${list.reminderStageDescription}<br />
                        Dias sin verificar: ${list.maxDaysSinceVerification}<br />
                        Contactos en amarillo: ${list.yellowMembers} · en rojo: ${list.redMembers}<br />
                        Proxima revision: ${new Date(list.nextUpdateDue).toLocaleDateString('es-MX')}
                    </li>
                `)
                .join('');

            const html = `
                <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
                    <h2 style="color: #1d4ed8; margin-bottom: 12px;">Recordatorios de salud de listas</h2>
                    <p>Hola <strong>${group.ownerName}</strong>,</p>
                    <p>SECTURIDIR detecto listas asignadas a tu cargo que requieren seguimiento en distintas etapas.</p>
                    <p><strong>Listas por atender:</strong></p>
                    <ul style="padding-left: 18px;">${listItemsHtml}</ul>
                    <p>Por favor ingresa al sistema y actualiza estas listas para mantenerlas al dia.</p>
                    <p style="margin-top: 18px; color: #64748b; font-size: 12px;">Este recordatorio fue enviado desde el dashboard administrativo.</p>
                </div>
            `;

            try {
                await sendEmail({
                    to: normalizedEmail,
                    subject: `SECTURIDIR: ${group.lists.length} lista(s) requieren seguimiento`,
                    html
                }, EmailSenderType.alerts);
                ownerSent.push({
                    ownerId: group.ownerId,
                    ownerName: group.ownerName,
                    ownerEmail: normalizedEmail,
                    listCount: group.lists.length
                });
            } catch (error) {
                errors.push({
                    recipientType: 'OWNER',
                    name: group.ownerName,
                    email: normalizedEmail,
                    error: error instanceof Error ? error.message : 'Error desconocido'
                });
            }
        }

        const adminAttentionLists = assessedLists
            .filter((list) => list.stage === 'pre_red' || list.stage === 'red')
            .map((list) => ({
                id: list.id,
                name: list.name,
                category: list.category,
                responsable: list.owner?.name || 'Sin asignar',
                responsableEmail: this.normalizeEmail(list.owner?.email),
                reminderStageLabel: list.stageLabel || 'Sin etapa',
                maxDaysSinceVerification: list.maxDaysSinceVerification,
                redMembers: list.stats.red,
                yellowMembers: list.stats.yellow
            }));

        for (const admin of admins) {
            if (!admin.email) {
                skipped.push({
                    recipientType: 'ADMIN',
                    name: admin.name,
                    reason: 'Admin sin correo configurado'
                });
                continue;
            }

            if (adminAttentionLists.length === 0 && missingOwnerLists.length === 0 && missingOwnerEmailLists.length === 0) {
                skipped.push({
                    recipientType: 'ADMIN',
                    name: admin.name,
                    reason: 'No hay listas en pre-rojo o rojo para escalar'
                });
                continue;
            }

            const criticalItemsHtml = adminAttentionLists.map((list) => `
                <li style="margin-bottom: 12px;">
                    <strong>${list.name}</strong> (${list.category})<br />
                    Responsable: ${list.responsable}${list.responsableEmail ? ` (${list.responsableEmail})` : ''}<br />
                    Etapa: ${list.reminderStageLabel}<br />
                    Dias sin verificar: ${list.maxDaysSinceVerification}<br />
                    Contactos en amarillo: ${list.yellowMembers} · en rojo: ${list.redMembers}
                </li>
            `).join('');

            const exceptionsHtml = [
                ...missingOwnerLists.map((list) => `<li>${list.name} · ${list.stage} · sin responsable asignado</li>`),
                ...missingOwnerEmailLists.map((list) => `<li>${list.name} · ${list.stage} · responsable sin correo (${list.ownerName})</li>`)
            ].join('');

            const html = `
                <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
                    <h2 style="color: #b91c1c; margin-bottom: 12px;">Escalamiento de salud de listas</h2>
                    <p>Hola <strong>${admin.name}</strong>,</p>
                    <p>SECTURIDIR detecto listas en etapa <strong>pre-rojo</strong> o <strong>rojo</strong> que requieren seguimiento administrativo.</p>
                    ${adminAttentionLists.length > 0 ? `<p><strong>Listas escaladas:</strong></p><ul style="padding-left: 18px;">${criticalItemsHtml}</ul>` : ''}
                    ${exceptionsHtml ? `<p><strong>Incidencias de asignacion:</strong></p><ul style="padding-left: 18px;">${exceptionsHtml}</ul>` : ''}
                    <p style="margin-top: 18px; color: #64748b; font-size: 12px;">Este aviso fue generado manualmente desde el dashboard del admin.</p>
                </div>
            `;

            try {
                await sendEmail({
                    to: admin.email,
                    subject: `SECTURIDIR: ${adminAttentionLists.length} lista(s) requieren escalamiento`,
                    html
                }, EmailSenderType.alerts);
                adminSent.push({
                    adminId: admin.id,
                    adminName: admin.name,
                    adminEmail: admin.email,
                    listCount: adminAttentionLists.length
                });
            } catch (error) {
                errors.push({
                    recipientType: 'ADMIN',
                    name: admin.name,
                    email: admin.email,
                    error: error instanceof Error ? error.message : 'Error desconocido'
                });
            }
        }

        return {
            totalOverdueLists: assessedLists.length,
            totalListsNeedingAttention: assessedLists.length,
            recipients: groupedByOwner.size + admins.length,
            sentCount: ownerSent.length + adminSent.length,
            skippedCount: skipped.length,
            errorCount: errors.length,
            stageCounts,
            missingOwnerLists,
            missingOwnerEmailLists,
            ownerSent,
            adminSent,
            skipped,
            errors
        };
    }
}
