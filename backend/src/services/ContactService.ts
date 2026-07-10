import prisma from '../config/db';
import { Prisma } from '@prisma/client';

type ContactEmailInput = {
    email: string;
    label?: string | null;
    isPrimary: boolean;
};

type ContactPhoneInput = {
    number: string;
    type: string;
    isPrimary: boolean;
};

export class ContactService {
    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private normalizePhone(phone?: string | null) {
        const normalized = phone?.trim();
        return normalized ? normalized : null;
    }

    private sanitizeText(value?: string | null) {
        const normalized = value?.trim();
        return normalized ? normalized : null;
    }

    private toBoolean(value: unknown) {
        return value === true || value === 'true' || value === '1' || value === 1;
    }

    private async findExistingContactByEmail(email?: string | null, excludeId?: number) {
        const normalizedEmail = this.normalizeEmail(email);
        if (!normalizedEmail) return null;

        return prisma.contact.findFirst({
            where: {
                ...(excludeId ? { id: { not: excludeId } } : {}),
                OR: [
                    { email: normalizedEmail },
                    { contactEmails: { some: { email: normalizedEmail } } }
                ]
            }
        });
    }

    private buildBaseContactData(data: any, primaryEmail: string | null, phones: ContactPhoneInput[]) {
        const primaryCellular = phones.find((phone) => phone.type === 'CELULAR')?.number || null;
        const fallbackPrimaryPhone = phones.find((phone) => phone.isPrimary)?.number || phones[0]?.number || null;
        const officePhone = this.normalizePhone(data.telefonoOficina);

        return {
            photoUrl: data.photoUrl || null,
            rubro: this.sanitizeText(data.rubro),
            titulo: this.sanitizeText(data.titulo),
            nombres: data.nombres,
            primerApellido: data.primerApellido,
            segundoApellido: this.sanitizeText(data.segundoApellido),
            cargo: this.sanitizeText(data.cargo),
            institucion: this.sanitizeText(data.institucion),
            email: primaryEmail,
            celular: primaryCellular || fallbackPrimaryPhone,
            telefonoOficina: officePhone,
            extensionOficina: this.sanitizeText(data.extensionOficina),
            cumpleanos: data.cumpleanos || null,
            asistente: this.sanitizeText(data.asistente),
            asistenteTitulo: this.sanitizeText(data.asistenteTitulo),
            asistenteCargo: this.sanitizeText(data.asistenteCargo),
            emailAsistente: this.normalizeEmail(data.emailAsistente),
            telefonoAsistente: this.normalizePhone(data.telefonoAsistente),
            secretarioTitulo: this.sanitizeText(data.secretarioTitulo),
            secretarioNombre: this.sanitizeText(data.secretarioNombre),
            secretarioCargo: this.sanitizeText(data.secretarioCargo),
            secretarioEmail: this.normalizeEmail(data.secretarioEmail),
            secretarioTelefono: this.normalizePhone(data.secretarioTelefono),
            municipio: this.sanitizeText(data.municipio),
            estado: this.sanitizeText(data.estado),
            periodo: this.sanitizeText(data.periodo),
            fechaInicioPeriodo: data.fechaInicioPeriodo || null,
            fechaFinPeriodo: data.fechaFinPeriodo || null
        };
    }

    private buildContactEmails(data: any, existingContact?: any): ContactEmailInput[] {
        const provided = Array.isArray(data.contactEmails)
            ? data.contactEmails
            : Array.isArray(existingContact?.contactEmails)
                ? existingContact.contactEmails
                : [];

        const normalized = provided
            .map((item: any) => ({
                email: this.normalizeEmail(item?.email),
                label: this.sanitizeText(item?.label),
                isPrimary: this.toBoolean(item?.isPrimary)
            }))
            .filter((item: { email: string | null }) => Boolean(item.email))
            .map((item: { email: string | null; label: string | null; isPrimary: boolean }) => ({
                email: item.email!,
                label: item.label,
                isPrimary: item.isPrimary
            }));

        const legacyEmail = this.normalizeEmail(data.email ?? existingContact?.email);
        if (legacyEmail && !normalized.some((item: ContactEmailInput) => item.email === legacyEmail)) {
            normalized.unshift({
                email: legacyEmail,
                label: 'Principal',
                isPrimary: true
            });
        }

        const deduped = normalized.filter((item: ContactEmailInput, index: number, source: ContactEmailInput[]) =>
            source.findIndex((candidate) => candidate.email === item.email) === index
        );

        if (deduped.length === 0) {
            return [];
        }

        const primaryEmail = legacyEmail && deduped.some((item: ContactEmailInput) => item.email === legacyEmail)
            ? legacyEmail
            : (deduped.find((item: ContactEmailInput) => item.isPrimary)?.email || deduped[0].email);

        return deduped.map((item: ContactEmailInput) => ({
            ...item,
            isPrimary: item.email === primaryEmail
        }));
    }

    private buildContactPhones(data: any, existingContact?: any): ContactPhoneInput[] {
        const provided = Array.isArray(data.contactPhones)
            ? data.contactPhones
            : Array.isArray(existingContact?.contactPhones)
                ? existingContact.contactPhones
                : [];

        const normalized = provided
            .map((item: any) => ({
                number: this.normalizePhone(item?.number),
                type: this.sanitizeText(item?.type)?.toUpperCase() || 'OTRO',
                isPrimary: this.toBoolean(item?.isPrimary)
            }))
            .filter((item: { number: string | null }) => Boolean(item.number))
            .map((item: { number: string | null; type: string; isPrimary: boolean }) => ({
                number: item.number!,
                type: item.type,
                isPrimary: item.isPrimary
            }));

        const legacyCellular = this.normalizePhone(data.celular ?? existingContact?.celular);

        if (legacyCellular && !normalized.some((item: ContactPhoneInput) => item.number === legacyCellular)) {
            normalized.unshift({ number: legacyCellular, type: 'CELULAR', isPrimary: true });
        }

        const deduped = normalized.filter((item: ContactPhoneInput, index: number, source: ContactPhoneInput[]) =>
            item.type !== 'OFICINA' && source.findIndex((candidate) => candidate.number === item.number && candidate.type === item.type) === index
        );

        if (deduped.length === 0) {
            return [];
        }

        const primaryNumber = deduped.find((item: ContactPhoneInput) => item.isPrimary)?.number || deduped[0].number;

        return deduped.map((item: ContactPhoneInput) => ({
            ...item,
            isPrimary: item.number === primaryNumber
        }));
    }

    private async assertEmailsAvailable(emails: ContactEmailInput[], excludeId?: number) {
        for (const email of emails) {
            const existingContact = await this.findExistingContactByEmail(email.email, excludeId);
            if (existingContact) {
                throw new Error(`Ya existe un contacto con el correo ${email.email}. Usa el registro existente y asignalo a la lista correspondiente.`);
            }
        }
    }

    private includeContactRelations() {
        return {
            contactEmails: {
                orderBy: [
                    { isPrimary: 'desc' as const },
                    { id: 'asc' as const }
                ]
            },
            contactPhones: {
                orderBy: [
                    { isPrimary: 'desc' as const },
                    { id: 'asc' as const }
                ]
            },
            listMemberships: {
                include: {
                    list: true
                }
            }
        };
    }

    async createContact(data: any) {
        const emails = this.buildContactEmails(data);
        const phones = this.buildContactPhones(data);
        await this.assertEmailsAvailable(emails);

        const primaryEmail = emails.find((item) => item.isPrimary)?.email || null;
        const createData: any = this.buildBaseContactData(data, primaryEmail, phones);

        if (emails.length > 0) {
            createData.contactEmails = {
                create: emails.map((item) => ({
                    email: item.email,
                    label: item.label,
                    isPrimary: item.isPrimary
                }))
            };
        }

        if (phones.length > 0) {
            createData.contactPhones = {
                create: phones.map((item) => ({
                    number: item.number,
                    type: item.type,
                    isPrimary: item.isPrimary
                }))
            };
        }

        return prisma.contact.create({
            data: createData,
            include: this.includeContactRelations()
        });
    }

    async getContacts(page: number = 1, limit: number = 10, search?: string) {
        const skip = (page - 1) * limit;
        const where: Prisma.ContactWhereInput = search ? {
            OR: [
                { nombres: { contains: search } },
                { primerApellido: { contains: search } },
                { segundoApellido: { contains: search } },
                { email: { contains: search } },
                { institucion: { contains: search } },
                { contactEmails: { some: { email: { contains: search } } } },
                { contactPhones: { some: { number: { contains: search } } } }
            ]
        } : {};

        const [contacts, total] = await prisma.$transaction([
            prisma.contact.findMany({
                where,
                skip,
                take: limit,
                orderBy: { id: 'desc' },
                include: this.includeContactRelations()
            }),
            prisma.contact.count({ where })
        ]);

        return {
            contacts,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page
        };
    }

    async consultAccessibleLists(search: string, currentListId?: number) {
        const term = search.trim();
        if (term.length < 2) {
            return [];
        }

        const memberships = await prisma.listMember.findMany({
            where: {
                contact: {
                    OR: [
                        { nombres: { contains: term } },
                        { primerApellido: { contains: term } },
                        { segundoApellido: { contains: term } },
                        { email: { contains: term } },
                        { institucion: { contains: term } },
                        { cargo: { contains: term } },
                        { contactEmails: { some: { email: { contains: term } } } },
                        { contactPhones: { some: { number: { contains: term } } } }
                    ]
                }
            },
            include: {
                contact: {
                    include: {
                        contactEmails: true,
                        contactPhones: true
                    }
                },
                list: {
                    select: {
                        id: true,
                        name: true,
                        category: true
                    }
                }
            },
            orderBy: [
                { list: { name: 'asc' } },
                { contact: { primerApellido: 'asc' } },
                { contact: { nombres: 'asc' } }
            ]
        });

        const grouped = new Map<number, {
            id: number;
            nombres: string;
            primerApellido: string;
            segundoApellido: string | null;
            email: string | null;
            institucion: string | null;
            cargo: string | null;
            memberships: Array<{
                listId: number;
                listName: string;
                listCategory: string;
                cargo: string | null;
                lastVerified: Date | null;
                inCurrentList: boolean;
            }>;
        }>();

        for (const membership of memberships) {
            const primaryEmail = membership.contact.contactEmails.find((item) => item.isPrimary)?.email || membership.contact.email;
            const current = grouped.get(membership.contactId) || {
                id: membership.contact.id,
                nombres: membership.contact.nombres,
                primerApellido: membership.contact.primerApellido,
                segundoApellido: membership.contact.segundoApellido,
                email: primaryEmail,
                institucion: membership.contact.institucion,
                cargo: membership.contact.cargo,
                memberships: []
            };

            current.memberships.push({
                listId: membership.listId,
                listName: membership.list.name,
                listCategory: membership.list.category,
                cargo: membership.cargo || membership.contact.cargo || null,
                lastVerified: membership.lastVerified,
                inCurrentList: membership.listId === currentListId
            });

            grouped.set(membership.contactId, current);
        }

        return Array.from(grouped.values())
            .map((contact) => ({
                ...contact,
                inCurrentList: contact.memberships.some((membership) => membership.inCurrentList)
            }))
            .sort((a, b) => {
                if (a.inCurrentList !== b.inCurrentList) {
                    return a.inCurrentList ? -1 : 1;
                }

                const byLastName = a.primerApellido.localeCompare(b.primerApellido, 'es');
                if (byLastName !== 0) return byLastName;
                return a.nombres.localeCompare(b.nombres, 'es');
            })
            .slice(0, 25);
    }

    async getContactById(id: number) {
        return prisma.contact.findUnique({
            where: { id },
            include: this.includeContactRelations()
        });
    }

    async updateContact(id: number, data: any) {
        const existingContact = await prisma.contact.findUnique({
            where: { id },
            include: {
                contactEmails: true,
                contactPhones: true
            }
        });

        if (!existingContact) {
            throw new Error('Contact not found');
        }

        const emails = this.buildContactEmails(data, existingContact);
        const phones = this.buildContactPhones(data, existingContact);
        await this.assertEmailsAvailable(emails, id);

        const primaryEmail = emails.find((item) => item.isPrimary)?.email || null;
        const updateData: any = this.buildBaseContactData({ ...existingContact, ...data }, primaryEmail, phones);
        updateData.contactEmails = {
            deleteMany: {},
            create: emails.map((item) => ({
                email: item.email,
                label: item.label,
                isPrimary: item.isPrimary
            }))
        };
        updateData.contactPhones = {
            deleteMany: {},
            create: phones.map((item) => ({
                number: item.number,
                type: item.type,
                isPrimary: item.isPrimary
            }))
        };

        return prisma.contact.update({
            where: { id },
            data: updateData,
            include: this.includeContactRelations()
        });
    }

    async deleteContact(id: number) {
        await prisma.listMember.deleteMany({ where: { contactId: id } });
        await prisma.eventGuest.deleteMany({ where: { contactId: id } });
        await prisma.campaignTarget.deleteMany({ where: { contactId: id } });

        return prisma.contact.delete({
            where: { id }
        });
    }

    async assignToList(contactId: number, listId: number, customHierarchy?: number) {
        return prisma.listMember.create({
            data: {
                contactId,
                listId,
                customHierarchy
            }
        });
    }

    async removeFromList(contactId: number, listId: number) {
        return prisma.listMember.deleteMany({
            where: {
                contactId,
                listId
            }
        });
    }
}
