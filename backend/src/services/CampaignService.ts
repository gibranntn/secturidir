import prisma from '../config/db';
import { Prisma } from '@prisma/client';
import crypto from 'crypto';
import QRCode from 'qrcode';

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
    private buildGuestToken() {
        return crypto.randomUUID().replace(/-/g, '');
    }

    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private getAppBaseUrl() {
        return (process.env.APP_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    }

    private escapeHtml(value: string) {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    private nl2br(value: string) {
        return this.escapeHtml(value).replace(/\n/g, '<br>');
    }

    private formatEventDate(value?: Date | null) {
        if (!value) return null;

        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'full',
            timeStyle: 'short',
            timeZone: process.env.APP_TIMEZONE || 'America/Mexico_City'
        }).format(new Date(value));
    }

    private buildInvitationEmailHtml(options: {
        body: string;
        recipientName: string;
        cargo?: string | null;
        organization?: string | null;
        eventName?: string | null;
        eventDate?: Date | null;
        invitationUrl?: string | null;
        qrImageUrl?: string | null;
    }) {
        const {
            body,
            recipientName,
            cargo,
            organization,
            eventName,
            eventDate,
            invitationUrl,
            qrImageUrl
        } = options;

        const eventDateLabel = this.formatEventDate(eventDate);
        const honorificName = recipientName.trim();
        const protocolGreeting = cargo
            ? `Estimado(a) ${this.escapeHtml(honorificName)}, ${this.escapeHtml(cargo)}`
            : `Estimado(a) ${this.escapeHtml(honorificName)}`;
        const personalizedBody = body
            .split('{{nombre}}').join(recipientName)
            .split('{{cargo}}').join(cargo || '')
            .split('{{institucion}}').join(organization || '')
            .split('{{evento}}').join(eventName || '')
            .split('{{fecha_evento}}').join(eventDateLabel || '')
            .split('{{confirmar_url}}').join(invitationUrl || '')
            .split('{{qr_url}}').join(qrImageUrl || '');

        const ctaSection = invitationUrl ? `
            <div style="margin-top: 28px; padding: 24px; border-radius: 18px; background: #eff6ff; border: 1px solid #bfdbfe;">
                <h2 style="margin: 0 0 10px; font-size: 18px; color: #1e3a8a;">Confirma tu asistencia</h2>
                <p style="margin: 0 0 18px; color: #1e40af; line-height: 1.6;">
                    Puedes confirmar o rechazar tu asistencia desde este enlace personal. El día del evento se validará tu acceso con el QR asociado de forma exclusiva a esta invitación.
                </p>
                <a href="${invitationUrl}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 14px 20px; border-radius: 12px; font-weight: 700;">
                    Abrir invitación personal
                </a>
                ${qrImageUrl ? `
                    <div style="margin-top: 20px;">
                        <img src="${qrImageUrl}" alt="QR de acceso al evento" style="width: 220px; max-width: 100%; border-radius: 16px; border: 1px solid #dbeafe; background: white; padding: 10px;" />
                    </div>
                ` : ''}
                <div style="margin: 18px 0 0; color: #475569; font-size: 13px; line-height: 1.7;">
                    <div><strong>1.</strong> Abre tu liga personal.</div>
                    <div><strong>2.</strong> Confirma o rechaza tu asistencia.</div>
                    <div><strong>3.</strong> Conserva este mismo correo o el QR para presentarlo el día del evento.</div>
                </div>
            </div>
        ` : '';

        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8" />
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
    <div style="max-width:680px;margin:0 auto;padding:28px 18px;">
        <div style="background:white;border-radius:24px;padding:32px;border:1px solid #e2e8f0;box-shadow:0 12px 40px rgba(15,23,42,0.08);">
            <div style="margin-bottom:18px;">
                <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#64748b;font-weight:700;">Invitación institucional</div>
                <h1 style="margin:10px 0 0;font-size:30px;line-height:1.1;color:#0f172a;">${this.escapeHtml(eventName || 'Pre-evento')}</h1>
                ${eventDateLabel ? `<p style="margin:12px 0 0;color:#475569;font-size:14px;">Fecha y hora del evento: <strong>${this.escapeHtml(eventDateLabel)}</strong></p>` : ''}
            </div>

            <div style="margin-bottom: 22px; padding: 18px 20px; border-radius: 18px; background: #f8fafc; border: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 17px; line-height: 1.7; color: #0f172a; font-weight: 600;">${protocolGreeting}</p>
                ${(cargo || organization) ? `
                    <p style="margin: 10px 0 0; color: #475569; font-size: 14px; line-height: 1.7;">
                        ${cargo ? `<strong>Cargo:</strong> ${this.escapeHtml(cargo)}` : ''}
                        ${cargo && organization ? '<br>' : ''}
                        ${organization ? `<strong>Institución:</strong> ${this.escapeHtml(organization)}` : ''}
                    </p>
                ` : ''}
            </div>

            <div style="font-size:16px;line-height:1.75;color:#334155;">
                ${personalizedBody.includes('<') ? personalizedBody : `<p style="margin:0;">${this.nl2br(personalizedBody)}</p>`}
            </div>

            ${ctaSection}

            <div style="margin-top: 22px; padding-top: 18px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; line-height: 1.7;">
                Este mensaje fue generado para un destinatario identificado de forma única. Si recibiste esta invitación, utiliza exclusivamente tu enlace personal para confirmar y presentar tu QR el día del evento.
            </div>
        </div>
    </div>
</body>
</html>
        `;
    }

    private async buildQrDataUrl(value: string) {
        return QRCode.toDataURL(value, {
            margin: 1,
            width: 260,
            color: {
                dark: '#0f172a',
                light: '#ffffff'
            }
        });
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
                            status: 'PENDING',
                            qrToken: this.buildGuestToken()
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
        const { EmailSenderType } = await import('../utils/emailSenders');
        const eventGuests = campaign.eventId ? await prisma.eventGuest.findMany({
            where: {
                eventId: campaign.eventId,
                contactId: { in: resolution.allRecipients.map((recipient) => recipient.contactId) }
            }
        }) : [];
        const guestMap = new Map(eventGuests.map((guest) => [`${guest.eventId}-${guest.contactId}`, guest]));
        const appBaseUrl = this.getAppBaseUrl();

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
                const guest = campaign.eventId ? guestMap.get(`${campaign.eventId}-${recipient.contactId}`) : null;
                const invitationUrl = guest?.qrToken ? `${appBaseUrl}/invitation/${guest.qrToken}` : null;
                const qrImageUrl = invitationUrl
                    ? await this.buildQrDataUrl(invitationUrl)
                    : null;
                const html = this.buildInvitationEmailHtml({
                    body: campaign.body,
                    recipientName: recipient.name,
                    cargo: recipient.cargo,
                    organization: recipient.organization,
                    eventName: campaign.subject,
                    eventDate: campaign.eventDate || null,
                    invitationUrl,
                    qrImageUrl
                });

                await sendEmail({
                    to: recipient.email,
                    subject: campaign.subject,
                    html,
                    attachments
                }, EmailSenderType.invitations);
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
