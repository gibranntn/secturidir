import prisma from '../config/db';
import * as xlsx from 'xlsx';
import { ContactService } from './ContactService';

type ImportedEmail = {
    email: string;
    label?: string | null;
    isPrimary: boolean;
};

type ImportedPhone = {
    number: string;
    type: string;
    isPrimary: boolean;
};

type ImportValidationSummary = {
    warnings: string[];
    detectedColumns: string[];
};

export type ImportColumnMapping = Partial<Record<
    | 'nombres'
    | 'primerApellido'
    | 'segundoApellido'
    | 'cargo'
    | 'institucion'
    | 'emailPrimary'
    | 'email2'
    | 'email3'
    | 'celularPrimary'
    | 'celular2'
    | 'whatsapp'
    | 'telefonoOficina'
    | 'telefonoOficina2'
    | 'cumpleanos'
    | 'asistente'
    | 'emailAsistente'
    | 'municipio'
    | 'estado'
    | 'periodo'
    | 'rubro'
    | 'titulo'
    | 'photoUrl', string>>;

export class ImportValidationError extends Error {
    statusCode: number;
    details: Record<string, unknown>;

    constructor(message: string, details: Record<string, unknown> = {}) {
        super(message);
        this.name = 'ImportValidationError';
        this.statusCode = 400;
        this.details = details;
    }
}

export class ImportService {
    private contactService = new ContactService();

    private normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private normalizePhone(phone?: string | null) {
        const normalized = phone?.trim();
        return normalized ? normalized : null;
    }

    private normalizeHeader(value: string) {
        return value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
    }

    private applyColumnMapping(row: any, columnMapping?: ImportColumnMapping) {
        if (!columnMapping) {
            return row;
        }

        const mappedRow = { ...row };
        const aliasMap: Record<string, string> = {
            nombres: 'NOMBRE(S)',
            primerApellido: 'PRIMER APELLIDO',
            segundoApellido: 'SEGUNDO APELLIDO',
            cargo: 'CARGO',
            institucion: 'ORGANISMO ó INSTITUCIÓN',
            emailPrimary: 'CORREO ELECTRÓNICO',
            email2: 'EMAIL 2',
            email3: 'EMAIL 3',
            celularPrimary: 'CELULAR/OFICINA PARTICULAR',
            celular2: 'CELULAR 2',
            whatsapp: 'WHATSAPP',
            telefonoOficina: 'TEL OFICINA',
            telefonoOficina2: 'TEL OFICINA 2',
            cumpleanos: 'CUMPLEAÑOS',
            asistente: 'Asistente',
            emailAsistente: 'Correo Asistente',
            municipio: 'MUNICIPIO',
            estado: 'ESTADO',
            periodo: 'PERIODO',
            rubro: 'RUBRO',
            titulo: 'TÍTULO',
            photoUrl: 'foto'
        };

        Object.entries(columnMapping).forEach(([targetField, sourceColumn]) => {
            if (!sourceColumn) {
                return;
            }

            const rawValue = row[sourceColumn];
            if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
                return;
            }

            const alias = aliasMap[targetField];
            if (alias) {
                mappedRow[alias] = rawValue;
            }
        });

        return mappedRow;
    }

    private getNormalizedRow(row: any) {
        return Object.entries(row).reduce<Record<string, string>>((acc, [key, value]) => {
            if (value === undefined || value === null) {
                return acc;
            }

            const normalizedKey = this.normalizeHeader(String(key));
            const normalizedValue = String(value).trim();
            if (normalizedKey && normalizedValue !== '') {
                acc[normalizedKey] = normalizedValue;
            }
            return acc;
        }, {});
    }

    private getRowValue(row: any, keys: string[]) {
        const normalizedRow = this.getNormalizedRow(row);
        for (const key of keys) {
            const value = normalizedRow[this.normalizeHeader(key)];
            if (value) {
                return value;
            }
        }
        return null;
    }

    private isNameHeader(header: string) {
        return ['NOMBRES', 'NOMBRE', 'NOMBRESYAPELLIDOS', 'NOMBRESAPELLIDOS'].includes(this.normalizeHeader(header));
    }

    private isFirstLastNameHeader(header: string) {
        return ['PRIMERAPELLIDO', 'APELLIDOPATERNO', 'PATERNO', 'APELLIDO1'].includes(this.normalizeHeader(header));
    }

    private isSecondLastNameHeader(header: string) {
        return ['SEGUNDOAPELLIDO', 'APELLIDOMATERNO', 'MATERNO', 'APELLIDO2'].includes(this.normalizeHeader(header));
    }

    private isPrimaryEmailHeader(header: string) {
        return ['CORREOELECTRONICO', 'EMAIL', 'CORREO', 'EMAIL1', 'CORREO1', 'EMAILPRINCIPAL', 'CORREOPRINCIPAL', 'MAIL'].includes(this.normalizeHeader(header));
    }

    private isEmailHeader(header: string) {
        const normalized = this.normalizeHeader(header);
        return this.isPrimaryEmailHeader(header)
            || /^(EMAIL|CORREO|CORREOELECTRONICO)[0-9]+$/.test(normalized)
            || /^EMAILADICIONAL[0-9]*$/.test(normalized)
            || /^CORREOADICIONAL[0-9]*$/.test(normalized);
    }

    private isCellPhoneHeader(header: string) {
        const normalized = this.normalizeHeader(header);
        return [
            'CELULAROFICINAPARTICULAR',
            'CELULAR',
            'CELULAR1',
            'CEL',
            'TELEFONO',
            'TELEFONOMOVIL',
            'MOVIL',
            'TELEFONOCELULAR'
        ].includes(normalized)
            || /^(CELULAR|CEL|MOVIL|TELEFONOMOVIL|TELEFONOCELULAR)[0-9]+$/.test(normalized);
    }

    private isWhatsappHeader(header: string) {
        const normalized = this.normalizeHeader(header);
        return normalized === 'WHATSAPP' || /^WHATSAPP[0-9]+$/.test(normalized);
    }

    private isOfficePhoneHeader(header: string) {
        const normalized = this.normalizeHeader(header);
        return [
            'TELEFONOOFICINA',
            'TELOFICINA',
            'TELEFONOOFICINA1',
            'OFICINA',
            'CONMUTADOR',
            'TELEFONOLABORAL',
            'TELEFONOTRABAJO'
        ].includes(normalized)
            || /^(TELEFONOOFICINA|TELOFICINA|OFICINA|CONMUTADOR|TELEFONOLABORAL|TELEFONOTRABAJO)[0-9]+$/.test(normalized);
    }

    private isKnownHeader(header: string) {
        const normalized = this.normalizeHeader(header);
        return this.isNameHeader(header)
            || this.isFirstLastNameHeader(header)
            || this.isSecondLastNameHeader(header)
            || this.isPrimaryEmailHeader(header)
            || this.isEmailHeader(header)
            || this.isCellPhoneHeader(header)
            || this.isWhatsappHeader(header)
            || this.isOfficePhoneHeader(header)
            || [
                'FOTO',
                'RUBRO',
                'TITULO',
                'CARGO',
                'ORGANISMOINSTITUCION',
                'INSTITUCION',
                'ASISTENTE',
                'CORREOASISTENTE',
                'EMAILASISTENTE',
                'MUNICIPIO',
                'ESTADO',
                'PERIODO',
                'CUMPLEANOS'
            ].includes(normalized);
    }

    private collectDetectedHeaders(rows: any[]) {
        return Array.from(
            new Set(
                rows.flatMap((row) => Object.keys(row).map((key) => String(key).trim()).filter(Boolean))
            )
        );
    }

    private validateTemplate(rows: any[]): ImportValidationSummary {
        if (!rows.length) {
            throw new ImportValidationError('El archivo está vacío o no contiene filas para importar.');
        }

        const detectedColumns = this.collectDetectedHeaders(rows);
        if (!detectedColumns.length) {
            throw new ImportValidationError('No se detectaron columnas válidas en el archivo.');
        }

        const missingColumns: string[] = [];

        if (!detectedColumns.some((header) => this.isNameHeader(header))) {
            missingColumns.push('NOMBRE(S)');
        }

        if (!detectedColumns.some((header) => this.isFirstLastNameHeader(header))) {
            missingColumns.push('PRIMER APELLIDO');
        }

        if (missingColumns.length > 0) {
            throw new ImportValidationError(
                `Faltan columnas requeridas para importar: ${missingColumns.join(', ')}.`,
                {
                    missingColumns,
                    detectedColumns
                }
            );
        }

        const warnings: string[] = [];

        if (!detectedColumns.some((header) => this.isPrimaryEmailHeader(header))) {
            warnings.push('No se detectó una columna de correo principal como `CORREO ELECTRÓNICO` o `EMAIL`. Sin correo principal no se podrán detectar duplicados por email durante la importación.');
        }

        const unknownColumns = detectedColumns.filter((header) => !this.isKnownHeader(header));
        if (unknownColumns.length > 0) {
            warnings.push(`Hay columnas no reconocidas que se ignorarán: ${unknownColumns.join(', ')}.`);
        }

        return {
            warnings,
            detectedColumns
        };
    }

    private async findExistingContactByEmail(email?: string | null) {
        const normalizedEmail = this.normalizeEmail(email);
        if (!normalizedEmail) return null;

        return prisma.contact.findFirst({
            where: {
                OR: [
                    { email: normalizedEmail },
                    { contactEmails: { some: { email: normalizedEmail } } }
                ]
            },
            include: {
                contactEmails: true,
                contactPhones: true
            }
        });
    }

    private collectEmails(row: any) {
        const entries: ImportedEmail[] = [];
        const possibleKeys = Object.keys(row);
        const primaryEmail = this.getRowValue(row, [
            'CORREO ELECTRÓNICO',
            'Correo Electrónico',
            'EMAIL',
            'Correo',
            'EMAIL 1',
            'CORREO 1',
            'Correo principal',
            'Email principal',
            'Mail'
        ]);

        if (primaryEmail) {
            const normalized = this.normalizeEmail(primaryEmail);
            if (normalized) {
                entries.push({ email: normalized, label: 'Principal', isPrimary: true });
            }
        }

        const dynamicEmailKeys = possibleKeys.filter((key) => this.isEmailHeader(key));
        for (const key of dynamicEmailKeys) {
            const normalized = this.normalizeEmail(String(row[key] || ''));
            if (!normalized || entries.some((entry) => entry.email === normalized)) continue;
            entries.push({ email: normalized, label: key, isPrimary: false });
        }

        if (entries.length > 0) {
            entries[0].isPrimary = true;
        }

        return entries;
    }

    private collectPhones(row: any) {
        const possibleKeys = Object.keys(row);
        const entries: ImportedPhone[] = [];

        const addPhone = (raw: unknown, type: string, isPrimary = false) => {
            const normalized = this.normalizePhone(raw ? String(raw) : null);
            if (!normalized) return;
            if (entries.some((entry) => entry.number === normalized && entry.type === type)) return;
            entries.push({ number: normalized, type, isPrimary });
        };

        addPhone(this.getRowValue(row, [
            'CELULAR/OFICINA PARTICULAR',
            'Celular',
            'Telefono',
            'TELÉFONO',
            'CELULAR',
            'CELULAR 1',
            'Móvil',
            'Teléfono móvil'
        ]), 'CELULAR', true);

        addPhone(this.getRowValue(row, [
            'TELEFONO OFICINA',
            'TEL OFICINA',
            'TELÉFONO OFICINA',
            'TELEFONO OFICINA 1',
            'Oficina',
            'Conmutador',
            'Teléfono trabajo'
        ]), 'OFICINA');

        const dynamicCellKeys = possibleKeys.filter((key) => this.isCellPhoneHeader(key));
        const dynamicWhatsappKeys = possibleKeys.filter((key) => this.isWhatsappHeader(key));
        const dynamicOfficeKeys = possibleKeys.filter((key) => this.isOfficePhoneHeader(key));

        dynamicCellKeys.forEach((key) => addPhone(row[key], 'CELULAR'));
        dynamicWhatsappKeys.forEach((key) => addPhone(row[key], 'WHATSAPP'));
        dynamicOfficeKeys.forEach((key) => addPhone(row[key], 'OFICINA'));

        if (entries.length > 0 && !entries.some((entry) => entry.isPrimary)) {
            entries[0].isPrimary = true;
        }

        return entries;
    }

    private mergeEmails(existingContact: any, importedEmails: ImportedEmail[]) {
        const merged = [
            ...(existingContact.contactEmails || []).map((item: any) => ({
                email: this.normalizeEmail(item.email),
                label: item.label || null,
                isPrimary: Boolean(item.isPrimary)
            })),
            ...importedEmails.map((item) => ({
                email: this.normalizeEmail(item.email),
                label: item.label || null,
                isPrimary: Boolean(item.isPrimary)
            }))
        ].filter((item): item is ImportedEmail => Boolean(item.email));

        const deduped = merged.filter((item, index, source) =>
            source.findIndex((candidate) => candidate.email === item.email) === index
        );

        if (deduped.length === 0) {
            return [];
        }

        const primaryEmail =
            this.normalizeEmail(existingContact.email) ||
            deduped.find((item) => item.isPrimary)?.email ||
            deduped[0].email;

        return deduped.map((item) => ({
            ...item,
            isPrimary: item.email === primaryEmail
        }));
    }

    private mergePhones(existingContact: any, importedPhones: ImportedPhone[]) {
        const merged = [
            ...(existingContact.contactPhones || []).map((item: any) => ({
                number: this.normalizePhone(item.number),
                type: item.type || 'OTRO',
                isPrimary: Boolean(item.isPrimary)
            })),
            ...importedPhones.map((item) => ({
                number: this.normalizePhone(item.number),
                type: item.type || 'OTRO',
                isPrimary: Boolean(item.isPrimary)
            }))
        ].filter((item): item is ImportedPhone => Boolean(item.number));

        const deduped = merged.filter((item, index, source) =>
            source.findIndex((candidate) => candidate.number === item.number && candidate.type === item.type) === index
        );

        if (deduped.length === 0) {
            return [];
        }

        const preferredPrimary =
            this.normalizePhone(existingContact.celular) ||
            deduped.find((item) => item.isPrimary)?.number ||
            deduped[0].number;

        return deduped.map((item) => ({
            ...item,
            isPrimary: item.number === preferredPrimary
        }));
    }

    async importContacts(buffer: Buffer, listId?: string, columnMapping?: ImportColumnMapping) {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawData = xlsx.utils.sheet_to_json(sheet);
        const data = (rawData as any[]).map((row) => this.applyColumnMapping(row, columnMapping));
        const parsedListId = listId ? parseInt(listId) : null;
        const validation = this.validateTemplate(data as any[]);

        let createdCount = 0;
        let reusedCount = 0;
        let linkedCount = 0;
        let updatedMembershipCount = 0;
        let enrichedCount = 0;
        let skippedDuplicates = 0;
        const errors: any[] = [];

        for (const row of data as any[]) {
            try {
                let birthdayDate = this.getRowValue(row, ['CUMPLEAÑOS', 'Cumpleaños']);
                let parsedBirthday = birthdayDate ? new Date(birthdayDate) : null;

                if (parsedBirthday && isNaN(parsedBirthday.getTime())) {
                    parsedBirthday = null;
                }

                if (parsedBirthday) {
                    parsedBirthday.setUTCFullYear(2000);
                }

                const emails = this.collectEmails(row);
                const phones = this.collectPhones(row);
                const primaryEmail = emails.find((entry) => entry.isPrimary)?.email || null;
                const primaryCellular = phones.find((entry) => entry.type === 'CELULAR')?.number || phones.find((entry) => entry.isPrimary)?.number || null;
                const primaryOffice = phones.find((entry) => entry.type === 'OFICINA')?.number || null;

                const contactData: any = {
                    photoUrl: this.getRowValue(row, ['foto', 'Foto', 'FOTO']),
                    rubro: this.getRowValue(row, ['RUBRO', 'Rubro']),
                    titulo: this.getRowValue(row, ['TÍTULO', 'Título', 'TITULO']),
                    nombres: this.getRowValue(row, ['NOMBRE(S)', 'Nombre(s)', 'NOMBRES', 'Nombre']),
                    primerApellido: this.getRowValue(row, ['PRIMER APELLIDO', 'Primer Apellido', 'Apellido paterno', 'Paterno']),
                    segundoApellido: this.getRowValue(row, ['SEGUNDO APELLIDO', 'Segundo Apellido', 'Apellido materno', 'Materno']),
                    cargo: this.getRowValue(row, ['CARGO', 'Cargo']),
                    institucion: this.getRowValue(row, ['ORGANISMO ó INSTITUCIÓN', 'Organismo ó Institución', 'INSTITUCION', 'Institucion']),
                    email: primaryEmail,
                    celular: primaryCellular,
                    telefonoOficina: primaryOffice,
                    cumpleanos: parsedBirthday,
                    asistente: this.getRowValue(row, ['Asistente', 'ASISTENTE']),
                    emailAsistente: this.getRowValue(row, ['Correo Asistente', 'Correo electrónico', 'EMAIL ASISTENTE', 'Email Asistente']),
                    municipio: this.getRowValue(row, ['MUNICIPIO', 'Municipio']),
                    estado: this.getRowValue(row, ['ESTADO', 'Estado']),
                    periodo: this.getRowValue(row, ['PERIODO', 'Periodo'])
                };

                if (!contactData.nombres || !contactData.primerApellido) {
                    continue;
                }

                const existingContact = primaryEmail ? await this.findExistingContactByEmail(primaryEmail) : null;

                if (existingContact) {
                    reusedCount++;

                    const mergedEmails = this.mergeEmails(existingContact, emails);
                    const mergedPhones = this.mergePhones(existingContact, phones);
                    const hasNewEmails = mergedEmails.length !== (existingContact.contactEmails?.length || 0);
                    const hasNewPhones = mergedPhones.length !== (existingContact.contactPhones?.length || 0);

                    if (hasNewEmails || hasNewPhones) {
                        await this.contactService.updateContact(existingContact.id, {
                            ...existingContact,
                            email: existingContact.email || primaryEmail,
                            celular: existingContact.celular || primaryCellular,
                            telefonoOficina: existingContact.telefonoOficina || primaryOffice,
                            contactEmails: mergedEmails,
                            contactPhones: mergedPhones
                        });
                        enrichedCount++;
                    }

                    if (!parsedListId) {
                        skippedDuplicates++;
                        continue;
                    }

                    const existingMembership = await prisma.listMember.findUnique({
                        where: {
                            listId_contactId: {
                                listId: parsedListId,
                                contactId: existingContact.id
                            }
                        }
                    });

                    if (!existingMembership) {
                        await prisma.listMember.create({
                            data: {
                                listId: parsedListId,
                                contactId: existingContact.id,
                                cargo: contactData.cargo || null
                            }
                        });
                        linkedCount++;
                    } else if ((contactData.cargo || null) !== (existingMembership.cargo || null)) {
                        await prisma.listMember.update({
                            where: {
                                listId_contactId: {
                                    listId: parsedListId,
                                    contactId: existingContact.id
                                }
                            },
                            data: {
                                cargo: contactData.cargo || null
                            }
                        });
                        updatedMembershipCount++;
                    }

                    continue;
                }

                if (emails.length > 0) {
                    contactData.contactEmails = {
                        create: emails.map((item) => ({
                            email: item.email,
                            label: item.label,
                            isPrimary: item.isPrimary
                        }))
                    };
                }

                if (phones.length > 0) {
                    contactData.contactPhones = {
                        create: phones.map((item) => ({
                            number: item.number,
                            type: item.type,
                            isPrimary: item.isPrimary
                        }))
                    };
                }

                if (parsedListId) {
                    contactData.listMemberships = {
                        create: {
                            listId: parsedListId,
                            cargo: contactData.cargo || null
                        }
                    };
                }

                await prisma.contact.create({
                    data: contactData
                });
                createdCount++;
                if (parsedListId) {
                    linkedCount++;
                }
            } catch (error) {
                console.error('Error importing row:', row, error);
                errors.push({ row, error });
            }
        }

        return {
            createdCount,
            reusedCount,
            linkedCount,
            updatedMembershipCount,
            enrichedCount,
            skippedDuplicates,
            warnings: validation.warnings,
            detectedColumns: validation.detectedColumns,
            errors
        };
    }
}
