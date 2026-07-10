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

type ImportedRow = Record<string, string>;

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
    | 'titulo', string>>;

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

    private sanitizeText(value?: string | null) {
        const normalized = value?.trim();
        return normalized ? normalized : null;
    }

    private normalizeHeader(value: string) {
        return value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
    }

    private getBaseHeaderToken(value: string) {
        return this.normalizeHeader(value.replace(/__\d+$/, ''));
    }

    private normalizeNameValue(value?: string | null) {
        return (value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    private applyColumnMapping(row: ImportedRow, columnMapping?: ImportColumnMapping) {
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
            email2: 'CORREO ELECTRÓNICO__2',
            email3: 'CORREO ELECTRÓNICO__3',
            celularPrimary: 'CELULAR',
            celular2: 'CELULAR__2',
            whatsapp: 'WHATSAPP',
            telefonoOficina: 'OFICINA',
            telefonoOficina2: 'OFICINA__2',
            cumpleanos: 'CUMPLEAÑOS',
            asistente: 'Asistente',
            emailAsistente: 'Correo Asistente',
            municipio: 'MUNICIPIO',
            estado: 'ESTADO',
            periodo: 'PERIODO',
            rubro: 'RUBRO',
            titulo: 'TÍTULO'
        };

        Object.entries(columnMapping).forEach(([targetField, sourceColumn]) => {
            if (!sourceColumn) return;

            const rawValue = row[sourceColumn];
            if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
                return;
            }

            const alias = aliasMap[targetField];
            if (alias) {
                mappedRow[alias] = String(rawValue).trim();
            }
        });

        return mappedRow;
    }

    private buildRowsFromSheet(sheet: xlsx.WorkSheet, columnMapping?: ImportColumnMapping) {
        const rows = xlsx.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
            header: 1,
            defval: ''
        });

        if (rows.length === 0) {
            return [];
        }

        const headerRow = rows[0].map((value) => String(value || '').trim());
        const counts = new Map<string, number>();
        const headers = headerRow.map((header, index) => {
            const fallback = header || `BLANK_${index + 1}`;
            const normalizedBase = this.normalizeHeader(fallback);
            const next = (counts.get(normalizedBase) || 0) + 1;
            counts.set(normalizedBase, next);
            return next === 1 ? fallback : `${fallback}__${next}`;
        });

        return rows
            .slice(1)
            .filter((row) => row.some((cell) => String(cell || '').trim() !== ''))
            .map((row) => {
                const rawRow = headers.reduce<ImportedRow>((acc, header, index) => {
                    acc[header] = String(row[index] ?? '').trim();
                    return acc;
                }, {});

                return this.applyColumnMapping(rawRow, columnMapping);
            });
    }

    private getNormalizedRow(row: ImportedRow) {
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

    private getRowValue(row: ImportedRow, keys: string[]) {
        const normalizedRow = this.getNormalizedRow(row);
        for (const key of keys) {
            const value = normalizedRow[this.normalizeHeader(key)];
            if (value) {
                return value;
            }
        }
        return null;
    }

    private getOrderedEntries(row: ImportedRow, predicate: (header: string) => boolean) {
        return Object.entries(row)
            .filter(([header, value]) => predicate(header) && String(value || '').trim() !== '')
            .map(([header, value]) => ({
                header,
                value: String(value).trim()
            }));
    }

    private isNameHeader(header: string) {
        return ['NOMBRES', 'NOMBRE', 'NOMBRESYAPELLIDOS', 'NOMBRESAPELLIDOS'].includes(this.getBaseHeaderToken(header));
    }

    private isFirstLastNameHeader(header: string) {
        return ['PRIMERAPELLIDO', 'APELLIDOPATERNO', 'PATERNO', 'APELLIDO1', 'APELLIDOPARTERNO'].includes(this.getBaseHeaderToken(header));
    }

    private isSecondLastNameHeader(header: string) {
        return ['SEGUNDOAPELLIDO', 'APELLIDOMATERNO', 'MATERNO', 'APELLIDO2'].includes(this.getBaseHeaderToken(header));
    }

    private isPrimaryEmailHeader(header: string) {
        return ['CORREOELECTRONICO', 'EMAIL', 'CORREO', 'EMAIL1', 'CORREO1', 'EMAILPRINCIPAL', 'CORREOPRINCIPAL', 'MAIL'].includes(this.getBaseHeaderToken(header));
    }

    private isEmailHeader(header: string) {
        const normalized = this.getBaseHeaderToken(header);
        return this.isPrimaryEmailHeader(header)
            || /^(EMAIL|CORREO|CORREOELECTRONICO)[0-9]+$/.test(normalized)
            || /^EMAILADICIONAL[0-9]*$/.test(normalized)
            || /^CORREOADICIONAL[0-9]*$/.test(normalized);
    }

    private isCellPhoneHeader(header: string) {
        const normalized = this.getBaseHeaderToken(header);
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
        const normalized = this.getBaseHeaderToken(header);
        return normalized === 'WHATSAPP' || /^WHATSAPP[0-9]+$/.test(normalized);
    }

    private isOfficePhoneHeader(header: string) {
        const normalized = this.getBaseHeaderToken(header);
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
        const normalized = this.getBaseHeaderToken(header);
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
                'CUMPLEANOS',
                'EXT',
                'FECHADEINICIO',
                'FECHADETERMINO'
            ].includes(normalized);
    }

    private collectDetectedHeaders(rows: ImportedRow[]) {
        return Array.from(
            new Set(
                rows.flatMap((row) => Object.keys(row).map((key) => String(key).trim()).filter(Boolean))
            )
        );
    }

    private validateTemplate(rows: ImportedRow[]): ImportValidationSummary {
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

        const duplicateHeaderWarning = detectedColumns.some((header) => /__\d+$/.test(header));
        if (duplicateHeaderWarning) {
            warnings.push('Se detectaron columnas repetidas. El importador tratará los primeros bloques como titular y los siguientes como datos de secretaria/asistente del titular.');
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

    private async findPotentialDuplicateByName(data: { nombres: string; primerApellido: string; segundoApellido?: string | null; }) {
        const nombres = this.normalizeNameValue(data.nombres);
        const primerApellido = this.normalizeNameValue(data.primerApellido);
        const segundoApellido = this.normalizeNameValue(data.segundoApellido || null);

        if (!nombres || !primerApellido) {
            return null;
        }

        const candidates = await prisma.contact.findMany({
            where: {
                primerApellido: data.primerApellido,
                nombres: data.nombres,
                ...(data.segundoApellido ? { segundoApellido: data.segundoApellido } : {})
            },
            include: {
                contactEmails: true
            },
            take: 5
        });

        return candidates.find((candidate) => (
            this.normalizeNameValue(candidate.nombres) === nombres
            && this.normalizeNameValue(candidate.primerApellido) === primerApellido
            && this.normalizeNameValue(candidate.segundoApellido || null) === segundoApellido
        )) || null;
    }

    private collectTitularEmails(row: ImportedRow) {
        const allEmailEntries = this.getOrderedEntries(row, (header) => this.isEmailHeader(header))
            .map(({ header, value }) => ({
                header,
                email: this.normalizeEmail(value)
            }))
            .filter((item): item is { header: string; email: string } => Boolean(item.email));

        return allEmailEntries
            .slice(0, 3)
            .filter((item, index, source) => source.findIndex((candidate) => candidate.email === item.email) === index)
            .map((item, index) => ({
                email: item.email,
                label: index === 0 ? 'Principal' : item.header,
                isPrimary: index === 0
            })) as ImportedEmail[];
    }

    private collectTitularPhones(row: ImportedRow) {
        const entries: ImportedPhone[] = [];
        const cellularEntries = this.getOrderedEntries(row, (header) => this.isCellPhoneHeader(header) || this.isWhatsappHeader(header));
        const officeEntries = this.getOrderedEntries(row, (header) => this.isOfficePhoneHeader(header));

        const primaryCellular = cellularEntries[0]?.value || null;
        const primaryOffice = officeEntries[0]?.value || null;
        const extension = this.getRowValue(row, ['EXT', 'ETX', 'EXT.']);

        if (primaryCellular) {
            entries.push({ number: primaryCellular, type: 'CELULAR', isPrimary: true });
        }

        if (primaryOffice) {
            const officeWithExtension = extension ? `${primaryOffice} ext ${extension}` : primaryOffice;
            entries.push({ number: officeWithExtension, type: 'OFICINA', isPrimary: !primaryCellular });
        }

        return entries;
    }

    private parseFlexibleDate(value?: string | null) {
        const raw = this.sanitizeText(value);
        if (!raw) return null;

        const directDate = new Date(raw);
        if (!Number.isNaN(directDate.getTime())) {
            return directDate;
        }

        const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
        if (slashMatch) {
            const [, day, month, year] = slashMatch;
            const parsedYear = Number(year) < 100 ? Number(`20${year}`) : Number(year);
            const parsed = new Date(parsedYear, Number(month) - 1, Number(day));
            return Number.isNaN(parsed.getTime()) ? null : parsed;
        }

        return null;
    }

    private parseBirthday(row: ImportedRow) {
        const entries = Object.entries(row);
        const birthdayIndex = entries.findIndex(([header]) => this.getBaseHeaderToken(header) === 'CUMPLEANOS');
        if (birthdayIndex < 0) return null;

        const [dayOrDate, monthMaybe, yearMaybe] = [
            entries[birthdayIndex]?.[1] || '',
            entries[birthdayIndex + 1]?.[1] || '',
            entries[birthdayIndex + 2]?.[1] || ''
        ].map((value) => String(value || '').trim());

        if (!dayOrDate) return null;

        const direct = this.parseFlexibleDate(dayOrDate);
        if (direct) {
            direct.setUTCFullYear(2000);
            return direct;
        }

        const monthMap: Record<string, number> = {
            ENE: 0, ENERO: 0,
            FEB: 1, FEBRERO: 1,
            MAR: 2, MARZO: 2,
            ABR: 3, ABRIL: 3,
            MAY: 4, MAYO: 4,
            JUN: 5, JUNIO: 5,
            JUL: 6, JULIO: 6,
            AGO: 7, AGOSTO: 7,
            SEP: 8, SEPT: 8, SEPTIEMBRE: 8,
            OCT: 9, OCTUBRE: 9,
            NOV: 10, NOVIEMBRE: 10,
            DIC: 11, DICIEMBRE: 11
        };

        const day = Number(dayOrDate);
        const monthToken = this.normalizeHeader(monthMaybe || '');
        const month = monthMap[monthToken];
        const year = Number(yearMaybe) || 2000;

        if (!Number.isNaN(day) && month !== undefined) {
            const parsed = new Date(Date.UTC(year, month, day));
            if (!Number.isNaN(parsed.getTime())) {
                parsed.setUTCFullYear(2000);
                return parsed;
            }
        }

        return null;
    }

    private buildSupportFullName(title?: string | null, names?: string | null, firstLastName?: string | null, secondLastName?: string | null) {
        const parts = [title, names, firstLastName, secondLastName]
            .map((item) => this.sanitizeText(item))
            .filter(Boolean);
        return parts.length > 0 ? parts.join(' ') : null;
    }

    private extractContactRowData(row: ImportedRow) {
        const titles = this.getOrderedEntries(row, (header) => this.getBaseHeaderToken(header) === 'TITULO').map((item) => item.value);
        const names = this.getOrderedEntries(row, (header) => this.isNameHeader(header)).map((item) => item.value);
        const firstLastNames = this.getOrderedEntries(row, (header) => this.isFirstLastNameHeader(header)).map((item) => item.value);
        const secondLastNames = this.getOrderedEntries(row, (header) => this.isSecondLastNameHeader(header)).map((item) => item.value);
        const cargos = this.getOrderedEntries(row, (header) => this.getBaseHeaderToken(header) === 'CARGO').map((item) => item.value);
        const celulares = this.getOrderedEntries(row, (header) => this.isCellPhoneHeader(header) || this.isWhatsappHeader(header)).map((item) => item.value);
        const emails = this.getOrderedEntries(row, (header) => this.isEmailHeader(header)).map((item) => item.value);

        const titularEmails = this.collectTitularEmails(row);
        const titularPhones = this.collectTitularPhones(row);
        const primaryEmail = titularEmails.find((entry) => entry.isPrimary)?.email || null;
        const primaryCellular = titularPhones.find((entry) => entry.type === 'CELULAR')?.number || titularPhones.find((entry) => entry.isPrimary)?.number || null;
        const primaryOffice = this.getOrderedEntries(row, (header) => this.isOfficePhoneHeader(header))[0]?.value || null;
        const officeExtension = this.getRowValue(row, ['EXT', 'ETX', 'EXT.']);

        return {
            photoUrl: null,
            rubro: this.getRowValue(row, ['RUBRO', 'Rubro']),
            titulo: titles[0] || this.getRowValue(row, ['TÍTULO', 'Titulo']),
            nombres: names[0] || this.getRowValue(row, ['NOMBRE(S)', 'Nombre(s)', 'NOMBRES', 'Nombre']),
            primerApellido: firstLastNames[0] || this.getRowValue(row, ['PRIMER APELLIDO', 'Apellido paterno', 'Apellido parterno']),
            segundoApellido: secondLastNames[0] || this.getRowValue(row, ['SEGUNDO APELLIDO', 'Apellido materno']),
            cargo: cargos[0] || this.getRowValue(row, ['CARGO', 'Cargo']),
            institucion: this.getRowValue(row, ['ORGANISMO ó INSTITUCIÓN', 'Organismo ó Institución', 'INSTITUCION', 'Institucion']),
            email: primaryEmail,
            celular: primaryCellular,
            telefonoOficina: primaryOffice,
            extensionOficina: officeExtension,
            cumpleanos: this.parseBirthday(row),
            asistente: this.buildSupportFullName(titles[2], names[2], firstLastNames[2], secondLastNames[2]),
            asistenteTitulo: this.sanitizeText(titles[2]),
            asistenteCargo: this.sanitizeText(cargos[2]),
            emailAsistente: this.normalizeEmail(emails[4] || emails[5] || this.getRowValue(row, ['Correo Asistente', 'Email Asistente'])),
            telefonoAsistente: this.normalizePhone(celulares[2]),
            secretarioTitulo: this.sanitizeText(titles[1]),
            secretarioNombre: this.buildSupportFullName(titles[1], names[1], firstLastNames[1], secondLastNames[1]),
            secretarioCargo: this.sanitizeText(cargos[1]),
            secretarioEmail: this.normalizeEmail(emails[2] || emails[3]),
            secretarioTelefono: this.normalizePhone(celulares[1]),
            municipio: this.getRowValue(row, ['MUNICIPIO', 'Municipio']),
            estado: this.getRowValue(row, ['ESTADO', 'Estado']),
            periodo: null,
            fechaInicioPeriodo: this.parseFlexibleDate(this.getRowValue(row, ['FECHA DE INICIO', 'Fecha de inicio'])),
            fechaFinPeriodo: this.parseFlexibleDate(this.getRowValue(row, ['FECHA DE TÉRMINO', 'Fecha de término', 'FECHA DE TERMINO'])),
            contactEmails: titularEmails,
            contactPhones: titularPhones,
            membershipData: {
                cargo: this.sanitizeText(cargos[0]),
                institucion: this.sanitizeText(this.getRowValue(row, ['ORGANISMO ó INSTITUCIÓN', 'Organismo ó Institución', 'INSTITUCION', 'Institucion'])),
                municipio: this.sanitizeText(this.getRowValue(row, ['MUNICIPIO', 'Municipio'])),
                estado: this.sanitizeText(this.getRowValue(row, ['ESTADO', 'Estado'])),
                periodo: this.sanitizeText(this.getRowValue(row, ['PERIODO', 'Periodo'])),
                fechaInicio: null,
                fechaTermino: null
            }
        };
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

    private buildUpdatedContactData(existingContact: any, importedData: any, mergedEmails: ImportedEmail[], mergedPhones: ImportedPhone[]) {
        return {
            rubro: importedData.rubro || existingContact.rubro,
            titulo: importedData.titulo || existingContact.titulo,
            nombres: importedData.nombres || existingContact.nombres,
            primerApellido: importedData.primerApellido || existingContact.primerApellido,
            segundoApellido: importedData.segundoApellido || existingContact.segundoApellido,
            cargo: importedData.cargo || existingContact.cargo,
            institucion: existingContact.institucion || importedData.institucion,
            email: existingContact.email || importedData.email,
            celular: existingContact.celular || importedData.celular,
            telefonoOficina: existingContact.telefonoOficina || importedData.telefonoOficina,
            extensionOficina: existingContact.extensionOficina || importedData.extensionOficina,
            cumpleanos: importedData.cumpleanos || existingContact.cumpleanos,
            asistente: importedData.asistente || existingContact.asistente,
            asistenteTitulo: importedData.asistenteTitulo || existingContact.asistenteTitulo,
            asistenteCargo: importedData.asistenteCargo || existingContact.asistenteCargo,
            emailAsistente: importedData.emailAsistente || existingContact.emailAsistente,
            telefonoAsistente: importedData.telefonoAsistente || existingContact.telefonoAsistente,
            secretarioTitulo: importedData.secretarioTitulo || existingContact.secretarioTitulo,
            secretarioNombre: importedData.secretarioNombre || existingContact.secretarioNombre,
            secretarioCargo: importedData.secretarioCargo || existingContact.secretarioCargo,
            secretarioEmail: importedData.secretarioEmail || existingContact.secretarioEmail,
            secretarioTelefono: importedData.secretarioTelefono || existingContact.secretarioTelefono,
            municipio: existingContact.municipio || importedData.municipio,
            estado: existingContact.estado || importedData.estado,
            periodo: existingContact.periodo || importedData.periodo,
            fechaInicioPeriodo: existingContact.fechaInicioPeriodo || importedData.fechaInicioPeriodo,
            fechaFinPeriodo: existingContact.fechaFinPeriodo || importedData.fechaFinPeriodo,
            contactEmails: mergedEmails,
            contactPhones: mergedPhones
        };
    }

    async importContacts(buffer: Buffer, listId?: string, columnMapping?: ImportColumnMapping) {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = this.buildRowsFromSheet(sheet, columnMapping);
        const parsedListId = listId ? parseInt(listId) : null;
        const validation = this.validateTemplate(data);

        let createdCount = 0;
        let reusedCount = 0;
        let linkedCount = 0;
        let updatedMembershipCount = 0;
        let enrichedCount = 0;
        let skippedDuplicates = 0;
        let removedMembershipCount = 0;
        let syncSkipped = false;
        const errors: any[] = [];
        const possibleDuplicates: Array<Record<string, unknown>> = [];
        const processedContactIds = new Set<number>();

        for (const row of data) {
            try {
                const contactData = this.extractContactRowData(row);

                if (!contactData.nombres || !contactData.primerApellido || !contactData.email) {
                    continue;
                }

                let contactId: number | null = null;
                const existingContact = await this.findExistingContactByEmail(contactData.email);
                const existingContactRecord: any = existingContact;

                if (existingContact) {
                    reusedCount++;
                    contactId = existingContact.id;

                    const mergedEmails = this.mergeEmails(existingContact, contactData.contactEmails);
                    const mergedPhones = this.mergePhones(existingContact, contactData.contactPhones);
                    const updatedContactData = this.buildUpdatedContactData(existingContact, contactData, mergedEmails, mergedPhones);

                    const hasChanges = JSON.stringify({
                        ...updatedContactData,
                        contactEmails: mergedEmails,
                        contactPhones: mergedPhones
                    }) !== JSON.stringify({
                        rubro: existingContactRecord.rubro,
                        titulo: existingContactRecord.titulo,
                        nombres: existingContactRecord.nombres,
                        primerApellido: existingContactRecord.primerApellido,
                        segundoApellido: existingContactRecord.segundoApellido,
                        cargo: existingContactRecord.cargo,
                        institucion: existingContactRecord.institucion,
                        email: existingContactRecord.email,
                        celular: existingContactRecord.celular,
                        telefonoOficina: existingContactRecord.telefonoOficina,
                        extensionOficina: existingContactRecord.extensionOficina,
                        cumpleanos: existingContactRecord.cumpleanos,
                        asistente: existingContactRecord.asistente,
                        asistenteTitulo: existingContactRecord.asistenteTitulo,
                        asistenteCargo: existingContactRecord.asistenteCargo,
                        emailAsistente: existingContactRecord.emailAsistente,
                        telefonoAsistente: existingContactRecord.telefonoAsistente,
                        secretarioTitulo: existingContactRecord.secretarioTitulo,
                        secretarioNombre: existingContactRecord.secretarioNombre,
                        secretarioCargo: existingContactRecord.secretarioCargo,
                        secretarioEmail: existingContactRecord.secretarioEmail,
                        secretarioTelefono: existingContactRecord.secretarioTelefono,
                        municipio: existingContactRecord.municipio,
                        estado: existingContactRecord.estado,
                        periodo: existingContactRecord.periodo,
                        fechaInicioPeriodo: existingContactRecord.fechaInicioPeriodo,
                        fechaFinPeriodo: existingContactRecord.fechaFinPeriodo,
                        contactEmails: existingContactRecord.contactEmails,
                        contactPhones: existingContactRecord.contactPhones
                    });

                    if (hasChanges) {
                        await this.contactService.updateContact(existingContact.id, updatedContactData);
                        enrichedCount++;
                    }
                } else {
                    const possibleDuplicate = await this.findPotentialDuplicateByName({
                        nombres: contactData.nombres,
                        primerApellido: contactData.primerApellido,
                        segundoApellido: contactData.segundoApellido
                    });
                    if (possibleDuplicate) {
                        possibleDuplicates.push({
                            imported: {
                                nombres: contactData.nombres,
                                primerApellido: contactData.primerApellido,
                                segundoApellido: contactData.segundoApellido,
                                email: contactData.email
                            },
                            existing: {
                                id: possibleDuplicate.id,
                                nombres: possibleDuplicate.nombres,
                                primerApellido: possibleDuplicate.primerApellido,
                                segundoApellido: possibleDuplicate.segundoApellido,
                                email: possibleDuplicate.email
                            }
                        });
                        skippedDuplicates++;
                        syncSkipped = true;
                        continue;
                    }

                    const createData: any = {
                        photoUrl: contactData.photoUrl,
                        rubro: contactData.rubro,
                        titulo: contactData.titulo,
                        nombres: contactData.nombres,
                        primerApellido: contactData.primerApellido,
                        segundoApellido: contactData.segundoApellido,
                        cargo: contactData.cargo,
                        institucion: contactData.institucion,
                        email: contactData.email,
                        celular: contactData.celular,
                        telefonoOficina: contactData.telefonoOficina,
                        extensionOficina: contactData.extensionOficina,
                        cumpleanos: contactData.cumpleanos,
                        asistente: contactData.asistente,
                        asistenteTitulo: contactData.asistenteTitulo,
                        asistenteCargo: contactData.asistenteCargo,
                        emailAsistente: contactData.emailAsistente,
                        telefonoAsistente: contactData.telefonoAsistente,
                        secretarioTitulo: contactData.secretarioTitulo,
                        secretarioNombre: contactData.secretarioNombre,
                        secretarioCargo: contactData.secretarioCargo,
                        secretarioEmail: contactData.secretarioEmail,
                        secretarioTelefono: contactData.secretarioTelefono,
                        municipio: contactData.municipio,
                        estado: contactData.estado,
                        periodo: contactData.periodo,
                        fechaInicioPeriodo: contactData.fechaInicioPeriodo,
                        fechaFinPeriodo: contactData.fechaFinPeriodo
                    };

                    if (contactData.contactEmails.length > 0) {
                        createData.contactEmails = {
                            create: contactData.contactEmails.map((item: ImportedEmail) => ({
                                email: item.email,
                                label: item.label,
                                isPrimary: item.isPrimary
                            }))
                        };
                    }

                    if (contactData.contactPhones.length > 0) {
                        createData.contactPhones = {
                            create: contactData.contactPhones.map((item: ImportedPhone) => ({
                                number: item.number,
                                type: item.type,
                                isPrimary: item.isPrimary
                            }))
                        };
                    }

                    const createdContact = await prisma.contact.create({
                        data: createData
                    });
                    contactId = createdContact.id;
                    createdCount++;
                }

                if (!contactId) {
                    continue;
                }

                if (parsedListId) {
                    processedContactIds.add(contactId);
                    const existingMembership = await prisma.listMember.findUnique({
                        where: {
                            listId_contactId: {
                                listId: parsedListId,
                                contactId
                            }
                        }
                    });
                    const existingMembershipRecord: any = existingMembership;

                    if (!existingMembership) {
                        await prisma.listMember.create({
                            data: {
                                listId: parsedListId,
                                contactId,
                                ...contactData.membershipData
                            }
                        });
                        linkedCount++;
                    } else {
                        const nextMembershipData = {
                            cargo: contactData.membershipData.cargo || null,
                            institucion: contactData.membershipData.institucion || null,
                            municipio: contactData.membershipData.municipio || null,
                            estado: contactData.membershipData.estado || null,
                            periodo: contactData.membershipData.periodo || null,
                            fechaInicio: contactData.membershipData.fechaInicio || null,
                            fechaTermino: contactData.membershipData.fechaTermino || null
                        };

                        const membershipChanged =
                            (existingMembershipRecord.cargo || null) !== nextMembershipData.cargo
                            || (existingMembershipRecord.institucion || null) !== nextMembershipData.institucion
                            || (existingMembershipRecord.municipio || null) !== nextMembershipData.municipio
                            || (existingMembershipRecord.estado || null) !== nextMembershipData.estado
                            || (existingMembershipRecord.periodo || null) !== nextMembershipData.periodo
                            || String(existingMembershipRecord.fechaInicio || '') !== String(nextMembershipData.fechaInicio || '')
                            || String(existingMembershipRecord.fechaTermino || '') !== String(nextMembershipData.fechaTermino || '');

                        if (membershipChanged) {
                            await prisma.listMember.update({
                                where: {
                                    listId_contactId: {
                                        listId: parsedListId,
                                        contactId
                                    }
                                },
                                data: nextMembershipData
                            });
                            updatedMembershipCount++;
                        }
                    }
                }
            } catch (error) {
                console.error('Error importing row:', row, error);
                errors.push({
                    row,
                    error: error instanceof Error ? error.message : String(error)
                });
                syncSkipped = true;
            }
        }

        if (parsedListId) {
            if (!syncSkipped) {
                if (processedContactIds.size === 0) {
                    syncSkipped = true;
                    validation.warnings.push('No se sincronizaron bajas porque no se detectaron titulares válidos para esa lista en el archivo.');
                }
            }

            if (!syncSkipped) {
                const removalResult = await prisma.listMember.deleteMany({
                    where: {
                        listId: parsedListId,
                        ...(processedContactIds.size > 0 ? { contactId: { notIn: Array.from(processedContactIds) } } : {})
                    }
                });
                removedMembershipCount = removalResult.count;
            } else {
                validation.warnings.push('La sincronización de bajas de la lista se omitió porque hubo errores o posibles duplicados por revisar.');
            }
        }

        return {
            createdCount,
            reusedCount,
            linkedCount,
            updatedMembershipCount,
            enrichedCount,
            skippedDuplicates,
            removedMembershipCount,
            possibleDuplicates,
            syncSkipped,
            warnings: validation.warnings,
            detectedColumns: validation.detectedColumns,
            errors
        };
    }
}
