import * as XLSX from 'xlsx';

export type ImportPreviewRow = Record<string, string>;

export type ImportColumnKey =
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
    | 'periodo';

export type ImportColumnMapping = Partial<Record<ImportColumnKey, string>>;

export type ImportPrevalidation = {
    detectedColumns: string[];
    missingColumns: string[];
    warnings: string[];
    previewRows: ImportPreviewRow[];
    canImport: boolean;
};

export const IMPORT_COLUMN_FIELDS: Array<{ key: ImportColumnKey; label: string; required?: boolean }> = [
    { key: 'nombres', label: 'NOMBRE(S)', required: true },
    { key: 'primerApellido', label: 'PRIMER APELLIDO', required: true },
    { key: 'segundoApellido', label: 'SEGUNDO APELLIDO' },
    { key: 'cargo', label: 'CARGO' },
    { key: 'institucion', label: 'INSTITUCION' },
    { key: 'emailPrimary', label: 'CORREO PRINCIPAL' },
    { key: 'email2', label: 'EMAIL 2' },
    { key: 'email3', label: 'EMAIL 3' },
    { key: 'celularPrimary', label: 'CELULAR PRINCIPAL' },
    { key: 'celular2', label: 'CELULAR 2' },
    { key: 'whatsapp', label: 'WHATSAPP' },
    { key: 'telefonoOficina', label: 'TEL OFICINA' },
    { key: 'telefonoOficina2', label: 'TEL OFICINA 2' },
    { key: 'cumpleanos', label: 'CUMPLEANOS' },
    { key: 'asistente', label: 'ASISTENTE' },
    { key: 'emailAsistente', label: 'CORREO ASISTENTE' },
    { key: 'municipio', label: 'MUNICIPIO' },
    { key: 'estado', label: 'ESTADO' },
    { key: 'periodo', label: 'PERIODO' }
];

const normalizeHeader = (value: string) => value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

const isNameHeader = (header: string) => ['NOMBRES', 'NOMBRE', 'NOMBRESYAPELLIDOS', 'NOMBRESAPELLIDOS'].includes(normalizeHeader(header));
const isFirstLastNameHeader = (header: string) => ['PRIMERAPELLIDO', 'APELLIDOPATERNO', 'PATERNO', 'APELLIDO1'].includes(normalizeHeader(header));
const isPrimaryEmailHeader = (header: string) => ['CORREOELECTRONICO', 'EMAIL', 'CORREO', 'EMAIL1', 'CORREO1', 'EMAILPRINCIPAL', 'CORREOPRINCIPAL', 'MAIL'].includes(normalizeHeader(header));
const isEmailHeader = (header: string) => {
    const normalized = normalizeHeader(header);
    return isPrimaryEmailHeader(header)
        || /^(EMAIL|CORREO|CORREOELECTRONICO)[0-9]+$/.test(normalized)
        || /^EMAILADICIONAL[0-9]*$/.test(normalized)
        || /^CORREOADICIONAL[0-9]*$/.test(normalized);
};
const isCellPhoneHeader = (header: string) => {
    const normalized = normalizeHeader(header);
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
};
const isWhatsappHeader = (header: string) => {
    const normalized = normalizeHeader(header);
    return normalized === 'WHATSAPP' || /^WHATSAPP[0-9]+$/.test(normalized);
};
const isOfficePhoneHeader = (header: string) => {
    const normalized = normalizeHeader(header);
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
};
const isKnownHeader = (header: string) => {
    const normalized = normalizeHeader(header);
    return isNameHeader(header)
        || isFirstLastNameHeader(header)
        || ['SEGUNDOAPELLIDO', 'APELLIDOMATERNO', 'MATERNO', 'APELLIDO2'].includes(normalized)
        || isPrimaryEmailHeader(header)
        || isEmailHeader(header)
        || isCellPhoneHeader(header)
        || isWhatsappHeader(header)
        || isOfficePhoneHeader(header)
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
};

export function getRemainingMissingColumns(precheck: ImportPrevalidation | null | undefined, mapping: ImportColumnMapping = {}) {
    const missing = new Set(precheck?.missingColumns || []);
    if (missing.has('NOMBRE(S)') && mapping.nombres) {
        missing.delete('NOMBRE(S)');
    }
    if (missing.has('PRIMER APELLIDO') && mapping.primerApellido) {
        missing.delete('PRIMER APELLIDO');
    }
    return Array.from(missing);
}

export function hasAnyColumnMapping(mapping: ImportColumnMapping = {}) {
    return Object.values(mapping).some(Boolean);
}

export async function prevalidateImportFile(file: File): Promise<ImportPrevalidation> {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    if (!rows.length) {
        return {
            detectedColumns: [],
            missingColumns: ['NOMBRE(S)', 'PRIMER APELLIDO'],
            warnings: ['El archivo esta vacio o no contiene filas para importar.'],
            previewRows: [],
            canImport: false
        };
    }

    const detectedColumns = Array.from(new Set(rows.flatMap((row) => Object.keys(row).map((key) => String(key).trim()).filter(Boolean))));
    const missingColumns: string[] = [];

    if (!detectedColumns.some((header) => isNameHeader(header))) {
        missingColumns.push('NOMBRE(S)');
    }

    if (!detectedColumns.some((header) => isFirstLastNameHeader(header))) {
        missingColumns.push('PRIMER APELLIDO');
    }

    const warnings: string[] = [];

    if (!detectedColumns.some((header) => isPrimaryEmailHeader(header))) {
        warnings.push('No se detecto correo principal como `CORREO ELECTRONICO` o `EMAIL`.');
    }

    const unknownColumns = detectedColumns.filter((header) => !isKnownHeader(header));
    if (unknownColumns.length > 0) {
        warnings.push(`Estas columnas no se reconocen y se ignoraran: ${unknownColumns.join(', ')}.`);
    }

    const previewColumns = detectedColumns.slice(0, 8);
    const previewRows = rows.slice(0, 5).map((row) => {
        return previewColumns.reduce<ImportPreviewRow>((acc, column) => {
            const rawValue = row[column];
            acc[column] = rawValue === undefined || rawValue === null ? '' : String(rawValue);
            return acc;
        }, {});
    });

    return {
        detectedColumns,
        missingColumns,
        warnings,
        previewRows,
        canImport: missingColumns.length === 0
    };
}
