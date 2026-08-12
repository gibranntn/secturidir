import crypto from 'crypto';
import prisma from '../config/db';
import QRCode from 'qrcode';

type UpdateGuestPayload = {
    status?: string;
    notes?: string;
    contacted?: boolean;
    confirmationMethod?: string;
    comment?: string;
};

export class EventService {
    private buildGuestToken() {
        return crypto.randomUUID().replace(/-/g, '');
    }

    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized || null;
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

    private formatEventDate(value?: Date | null) {
        if (!value) return null;

        return new Intl.DateTimeFormat('es-MX', {
            dateStyle: 'full',
            timeStyle: 'short',
            timeZone: process.env.APP_TIMEZONE || 'America/Mexico_City'
        }).format(new Date(value));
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

    private buildInvitationEmailHtml(options: {
        recipientName: string;
        cargo?: string | null;
        organization?: string | null;
        eventName: string;
        eventDate?: Date | null;
        invitationUrl: string;
        qrImageUrl: string;
    }) {
        const eventDateLabel = this.formatEventDate(options.eventDate);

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
                <h1 style="margin:10px 0 0;font-size:30px;line-height:1.1;color:#0f172a;">${this.escapeHtml(options.eventName)}</h1>
                ${eventDateLabel ? `<p style="margin:12px 0 0;color:#475569;font-size:14px;">Fecha y hora del evento: <strong>${this.escapeHtml(eventDateLabel)}</strong></p>` : ''}
            </div>
            <div style="margin-bottom: 22px; padding: 18px 20px; border-radius: 18px; background: #f8fafc; border: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 17px; line-height: 1.7; color: #0f172a; font-weight: 600;">Estimado(a) ${this.escapeHtml(options.recipientName)}</p>
                ${(options.cargo || options.organization) ? `
                    <p style="margin: 10px 0 0; color: #475569; font-size: 14px; line-height: 1.7;">
                        ${options.cargo ? `<strong>Cargo:</strong> ${this.escapeHtml(options.cargo)}` : ''}
                        ${options.cargo && options.organization ? '<br>' : ''}
                        ${options.organization ? `<strong>Institución:</strong> ${this.escapeHtml(options.organization)}` : ''}
                    </p>
                ` : ''}
            </div>
            <div style="font-size:16px;line-height:1.75;color:#334155;">
                <p>Te reenviamos tu invitación personal al evento.</p>
                <p>Puedes confirmar o rechazar tu asistencia desde tu liga individual. El día del evento tu acceso se validará con este mismo QR.</p>
            </div>
            <div style="margin-top: 28px; padding: 24px; border-radius: 18px; background: #eff6ff; border: 1px solid #bfdbfe;">
                <a href="${options.invitationUrl}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 14px 20px; border-radius: 12px; font-weight: 700;">
                    Abrir invitación personal
                </a>
                <div style="margin-top: 20px;">
                    <img src="${options.qrImageUrl}" alt="QR de acceso al evento" style="width: 220px; max-width: 100%; border-radius: 16px; border: 1px solid #dbeafe; background: white; padding: 10px;" />
                </div>
            </div>
        </div>
    </div>
</body>
</html>
        `;
    }

    async createEvent(data: { name: string; date: Date | string }) {
        return await prisma.event.create({
            data: {
                name: data.name,
                date: new Date(data.date)
            }
        });
    }

    async getEvents() {
        return await prisma.event.findMany({
            orderBy: { date: 'asc' },
            include: {
                _count: {
                    select: { guests: true }
                }
            }
        });
    }

    async getEventById(id: number) {
        return await prisma.event.findUnique({
            where: { id },
            include: {
                scannerAccess: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true, role: true }
                        }
                    }
                },
                guests: {
                    include: {
                        contact: true,
                        assignedUser: true,
                        history: {
                            orderBy: { createdAt: 'desc' },
                            take: 20,
                            include: {
                                createdByUser: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    async getScannerUserIds(eventId: number) {
        const rows = await prisma.eventScannerAccess.findMany({
            where: { eventId },
            select: { userId: true }
        });
        return rows.map((row) => row.userId);
    }

    async setScannerUserIds(eventId: number, userIds: number[]) {
        await prisma.eventScannerAccess.deleteMany({ where: { eventId } });
        if (userIds.length > 0) {
            await prisma.eventScannerAccess.createMany({
                data: userIds.map((userId) => ({ eventId, userId }))
            });
        }
        return { ok: true };
    }

    async userCanScanEvent(eventId: number, userId?: number, role?: string) {
        if (!userId) return false;
        if (role === 'ADMIN') return true;

        const access = await prisma.eventScannerAccess.findUnique({
            where: {
                eventId_userId: {
                    eventId,
                    userId
                }
            }
        });

        return Boolean(access);
    }

    async addGuests(eventId: number, listIds: number[] = [], contactIds: number[] = []) {
        const candidates = listIds.length === 0 ? [] : await prisma.listMember.findMany({
            where: { listId: { in: listIds } },
            include: {
                contact: true,
                list: { select: { hierarchy: true } }
            }
        });

        const directContacts = contactIds.length === 0 ? [] : await prisma.contact.findMany({
            where: { id: { in: contactIds } }
        });

        const bestCandidates = new Map<string, { contactId: number, hierarchy: number, email: string }>();

        for (const candidate of candidates) {
            const email = this.normalizeEmail(candidate.contact.email);
            if (!email) continue;

            const hierarchy = candidate.customHierarchy ?? candidate.list.hierarchy;
            const existing = bestCandidates.get(email);

            if (!existing || hierarchy < existing.hierarchy) {
                bestCandidates.set(email, {
                    contactId: candidate.contactId,
                    hierarchy,
                    email
                });
            }
        }

        for (const contact of directContacts) {
            const email = this.normalizeEmail(contact.email);
            if (!email) continue;

            const existing = bestCandidates.get(email);
            if (!existing || 0 < existing.hierarchy) {
                bestCandidates.set(email, {
                    contactId: contact.id,
                    hierarchy: 0,
                    email
                });
            }
        }

        const existingGuests = await prisma.eventGuest.findMany({
            where: { eventId },
            include: { contact: true }
        });

        const existingMap = new Map<string, { id: number, contactId: number }>();
        for (const guest of existingGuests) {
            const email = this.normalizeEmail(guest.contact.email);
            if (!email) continue;
            existingMap.set(email, {
                id: guest.id,
                contactId: guest.contactId
            });
        }

        let addedCount = 0;
        let updatedCount = 0;
        const operations: any[] = [];

        for (const [email, candidate] of bestCandidates) {
            const existing = existingMap.get(email);

            if (existing) {
                const currentGuestBestTier = await prisma.listMember.findFirst({
                    where: { contactId: existing.contactId },
                    orderBy: [{ list: { hierarchy: 'asc' } }],
                    include: { list: true }
                });

                const currentHierarchy = currentGuestBestTier?.list.hierarchy ?? 999;

                if (candidate.hierarchy < currentHierarchy) {
                    operations.push(
                        prisma.eventGuest.update({
                            where: { id: existing.id },
                            data: { contactId: candidate.contactId }
                        })
                    );
                    updatedCount++;
                }
            } else {
                operations.push(
                    prisma.eventGuest.create({
                        data: {
                            eventId,
                            contactId: candidate.contactId,
                            qrToken: this.buildGuestToken(),
                            history: {
                                create: {
                                    action: 'CREATED',
                                    method: 'SYSTEM',
                                    comment: 'Invitado agregado al evento.'
                                }
                            }
                        }
                    })
                );
                addedCount++;
            }
        }

        if (operations.length > 0) {
            await prisma.$transaction(operations);
        }

        return { added: addedCount, updated: updatedCount };
    }

    async distributeGuests(eventId: number, userIds: number[]) {
        if (userIds.length === 0) throw new Error('No users provided for distribution');

        const guests = await prisma.eventGuest.findMany({
            where: { eventId },
            orderBy: { id: 'asc' }
        });

        const totalGuests = guests.length;
        const totalUsers = userIds.length;
        const baseCount = Math.floor(totalGuests / totalUsers);
        const remainder = totalGuests % totalUsers;

        let currentGuestIndex = 0;
        const updates = [];

        for (let i = 0; i < totalUsers; i++) {
            const userId = userIds[i];
            const countForThisUser = baseCount + (i < remainder ? 1 : 0);
            const guestsForUser = guests.slice(currentGuestIndex, currentGuestIndex + countForThisUser);

            for (const guest of guestsForUser) {
                updates.push(
                    prisma.eventGuest.update({
                        where: { id: guest.id },
                        data: {
                            assignedUserId: userId,
                            history: {
                                create: {
                                    action: 'ASSIGNED',
                                    method: 'SYSTEM',
                                    comment: `Invitado asignado al usuario ${userId}.`
                                }
                            }
                        }
                    })
                );
            }

            currentGuestIndex += countForThisUser;
        }

        if (updates.length > 0) {
            await prisma.$transaction(updates);
        }

        return { message: `Distributed ${totalGuests} guests among ${totalUsers} users.` };
    }

    async updateGuestStatus(eventId: number, guestId: number, payload: UpdateGuestPayload, actorUserId?: number) {
        const existing = await prisma.eventGuest.findFirst({
            where: {
                id: guestId,
                eventId
            }
        });

        if (!existing) {
            throw new Error('Guest not found');
        }

        const nextStatus = payload.status || existing.status;
        const nextContacted = typeof payload.contacted === 'boolean' ? payload.contacted : existing.contacted;
        const nextMethod = payload.confirmationMethod || existing.confirmationMethod || undefined;
        const now = new Date();

        const historyAction = nextStatus === 'ATTENDED'
            ? 'ATTENDED'
            : nextStatus === 'CONFIRMED'
                ? 'CONFIRMED'
                : nextStatus === 'DECLINED'
                    ? 'DECLINED'
                    : nextStatus === 'NO_RESPONSE'
                        ? 'NO_RESPONSE'
                        : nextStatus === 'CALLBACK'
                            ? 'CALLBACK'
                            : 'UPDATED';

        return await prisma.eventGuest.update({
            where: { id: guestId },
            data: {
                status: nextStatus,
                notes: payload.notes,
                contacted: nextContacted,
                confirmationMethod: nextMethod,
                lastContactedAt: nextContacted ? now : existing.lastContactedAt,
                confirmedAt: nextStatus === 'CONFIRMED' ? now : nextStatus === 'PENDING' ? null : existing.confirmedAt,
                declinedAt: nextStatus === 'DECLINED' ? now : nextStatus === 'PENDING' ? null : existing.declinedAt,
                attendedAt: nextStatus === 'ATTENDED' ? now : existing.attendedAt,
                history: {
                    create: {
                        action: historyAction,
                        method: nextMethod || 'MANUAL',
                        comment: payload.comment || payload.notes || null,
                        createdByUserId: actorUserId
                    }
                }
            },
            include: {
                contact: true,
                assignedUser: true,
                history: {
                    orderBy: { createdAt: 'desc' },
                    take: 20,
                    include: {
                        createdByUser: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                }
            }
        });
    }

    async getGuestHistory(eventId: number, guestId: number) {
        const guest = await prisma.eventGuest.findFirst({
            where: {
                id: guestId,
                eventId
            },
            include: {
                history: {
                    orderBy: { createdAt: 'desc' },
                    include: {
                        createdByUser: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                }
            }
        });

        if (!guest) {
            throw new Error('Guest not found');
        }

        return guest.history;
    }

    async getInvitationByToken(qrToken: string) {
        const guest = await prisma.eventGuest.findFirst({
            where: { qrToken },
            include: {
                event: true,
                contact: true
            }
        });

        if (!guest) {
            throw new Error('Invitation not found');
        }

        const invitationUrl = `${this.getAppBaseUrl()}/invitation/${guest.qrToken}`;
        const qrImageUrl = guest.qrToken ? await this.buildQrDataUrl(invitationUrl) : null;

        return {
            event: {
                id: guest.event.id,
                name: guest.event.name,
                date: guest.event.date
            },
            guest: {
                id: guest.id,
                status: guest.status,
                qrToken: guest.qrToken,
                nombres: guest.contact.nombres,
                primerApellido: guest.contact.primerApellido,
                email: guest.contact.email,
                photoUrl: guest.contact.photoUrl,
                cargo: guest.contact.cargo,
                institucion: guest.contact.institucion
            },
            invitationUrl,
            qrImageUrl
        };
    }

    async respondToInvitationByToken(qrToken: string, response: 'CONFIRMED' | 'DECLINED') {
        const guest = await prisma.eventGuest.findFirst({
            where: { qrToken },
            include: {
                event: true,
                contact: true
            }
        });

        if (!guest) {
            throw new Error('Invitation not found');
        }

        const now = new Date();
        const method = 'LINK';

        const updated = await prisma.eventGuest.update({
            where: { id: guest.id },
            data: {
                status: response,
                contacted: true,
                confirmationMethod: method,
                lastContactedAt: now,
                confirmedAt: response === 'CONFIRMED' ? now : guest.confirmedAt,
                declinedAt: response === 'DECLINED' ? now : guest.declinedAt,
                history: {
                    create: {
                        action: response,
                        method,
                        comment: response === 'CONFIRMED'
                            ? 'Invitado confirmó asistencia desde la liga del correo.'
                            : 'Invitado indicó que no asistirá desde la liga del correo.'
                    }
                }
            }
        });

        return {
            eventName: guest.event.name,
            guestName: `${guest.contact.nombres} ${guest.contact.primerApellido}`.trim(),
            status: updated.status
        };
    }

    async markAttendanceByToken(qrToken: string, actorUserId?: number) {
        const guest = await prisma.eventGuest.findFirst({
            where: { qrToken },
            include: {
                event: true,
                contact: true
            }
        });

        if (!guest) {
            throw new Error('QR no encontrado');
        }

        if (guest.status === 'ATTENDED' && guest.attendedAt) {
            return guest;
        }

        const now = new Date();
        return await prisma.eventGuest.update({
            where: { id: guest.id },
            data: {
                status: 'ATTENDED',
                attendedAt: now,
                history: {
                    create: {
                        action: 'ATTENDED',
                        method: 'QR',
                        comment: 'Ingreso validado por lectura de QR.',
                        createdByUserId: actorUserId
                    }
                }
            },
            include: {
                event: true,
                contact: true
            }
        });
    }

    async resendInvitation(eventId: number, guestId: number, actorUserId?: number) {
        const guest = await prisma.eventGuest.findFirst({
            where: {
                id: guestId,
                eventId
            },
            include: {
                event: true,
                contact: true
            }
        });

        if (!guest) {
            throw new Error('Guest not found');
        }

        const email = this.normalizeEmail(guest.contact.email);
        if (!email) {
            throw new Error('El invitado no tiene correo disponible.');
        }

        if (!guest.qrToken) {
            guest.qrToken = this.buildGuestToken();
            await prisma.eventGuest.update({
                where: { id: guest.id },
                data: { qrToken: guest.qrToken }
            });
        }

        const invitationUrl = `${this.getAppBaseUrl()}/invitation/${guest.qrToken}`;
        const qrImageUrl = await this.buildQrDataUrl(invitationUrl);
        const { sendEmail } = await import('../utils/email');
        const { EmailSenderType } = await import('../utils/emailSenders');

        await sendEmail({
            to: email,
            subject: guest.event.name,
            html: this.buildInvitationEmailHtml({
                recipientName: `${guest.contact.nombres} ${guest.contact.primerApellido}`.trim(),
                cargo: guest.contact.cargo,
                organization: guest.contact.institucion,
                eventName: guest.event.name,
                eventDate: guest.event.date,
                invitationUrl,
                qrImageUrl
            })
        }, EmailSenderType.invitations);

        await prisma.eventGuest.update({
            where: { id: guest.id },
            data: {
                contacted: true,
                confirmationMethod: 'LINK',
                lastContactedAt: new Date(),
                history: {
                    create: {
                        action: 'RESENT',
                        method: 'LINK',
                        comment: 'Invitación reenviada manualmente desde la gestión del evento.',
                        createdByUserId: actorUserId
                    }
                }
            }
        });

        return {
            ok: true,
            invitationUrl
        };
    }

    async deleteEvent(id: number) {
        await prisma.eventGuest.deleteMany({ where: { eventId: id } });
        return await prisma.event.delete({
            where: { id }
        });
    }
}
