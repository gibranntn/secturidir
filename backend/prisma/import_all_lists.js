const XLSX = require('xlsx');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Map each Excel sheet key to the DB list ID
// IDs retrieved from DB: 136-162
const SHEET_TO_LIST_ID = {
    'I.': 136,
    'II.': 137,
    'III.': 138,
    'IV.': 139,
    'V.': 140,
    'VI.': 141,
    'VII.': 142,
    'VIII.': 143,
    'IX.': 144,
    'X.': 145,
    'XI.': 146,
    // 'Índice' = 147, skip
    'XIII.': 148,
    'XIV.': 149,
    'XV.': 150,
    'XVI.': 152,
    'XVII.': 151,
    'XVIII.': 153,
    'XIX.': 154,
    'XX.': 155,
    'XXI.': 156,
    'XXII.': 157,
    'XXIII.': 158,
    'XXIV.': 159,
    'XXV.': 160,
    'XXVI.': 161,
    'XXVII': 162,
};

// Safely trim and truncate a string to a maximum character length
const t = (val, max) => {
    if (!val && val !== 0) return null;
    const s = val.toString().replace(/\s+/g, ' ').trim();
    return s ? s.substring(0, max) : null;
};

async function main() {
    const excelPath = path.join(__dirname, '../../docs/DIRECTORIO SECTURI.xlsx');
    const wb = XLSX.readFile(excelPath);

    console.log('=== IMPORTANDO CONTACTOS A LISTAS ===\n');

    // Load existing contacts by email
    const existingContacts = await prisma.contact.findMany({ select: { id: true, email: true } });
    const existingByEmail = new Map(existingContacts.map(c => [c.email?.toLowerCase().trim(), c.id]));
    console.log('Contactos existentes en BD:', existingContacts.length);

    let newContacts = 0;
    let reused = 0;
    let memberLinks = 0;
    let noEmail = 0;
    let errors = 0;

    for (const [sheetKey, listId] of Object.entries(SHEET_TO_LIST_ID)) {
        const sheet = wb.Sheets[sheetKey];
        if (!sheet) {
            console.log(`⚠️  Hoja "${sheetKey}" no encontrada`);
            continue;
        }

        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        const listTitle = t(rows[0]?.[0], 100) || sheetKey;

        // Find data start row (after the header row with "NOMBRE")
        let dataStartRow = 4;
        for (let r = 0; r < Math.min(7, rows.length); r++) {
            if (rows[r].some(c => c.toString().toUpperCase().includes('NOMBRE'))) {
                dataStartRow = r + 1;
                break;
            }
        }

        let sheetContacts = 0;
        let sheetLinks = 0;

        for (let r = dataStartRow; r < rows.length; r++) {
            const row = rows[r];

            const nombres = t(row[4], 100);
            const primerApellido = t(row[5], 100);
            if (!nombres && !primerApellido) continue;

            // Parse email - take first valid email if multiple
            const rawEmail = (row[9] || '').toString().trim();
            const email = rawEmail.split(/[\s,;]+/).find(e => e.includes('@'))?.toLowerCase().trim();
            if (!email) { noEmail++; continue; }

            const cargo = t(row[7], 191);

            let contactId;
            if (existingByEmail.has(email)) {
                contactId = existingByEmail.get(email);
                reused++;
            } else {
                try {
                    const contact = await prisma.contact.create({
                        data: {
                            nombres,
                            primerApellido,
                            segundoApellido: t(row[6], 100),
                            titulo: t(row[3], 50),
                            cargo,
                            institucion: t(row[8], 191),
                            email,
                            celular: t(row[10], 50),
                            municipio: t(row[16], 100),
                            cumpleanos: parseBirthday(row[11], row[12]),
                        }
                    });
                    existingByEmail.set(email, contact.id);
                    contactId = contact.id;
                    newContacts++;
                    sheetContacts++;
                } catch (e) {
                    console.error(`  ❌ Error creando contacto ${email}:`, e.message);
                    errors++;
                    continue;
                }
            }

            // Create list membership
            try {
                await prisma.listMember.create({
                    data: { listId, contactId, cargo }
                });
                memberLinks++;
                sheetLinks++;
            } catch (e) {
                // Unique constraint — already linked, skip silently
            }
        }

        console.log(`✅ ${sheetKey.padEnd(8)} (ID ${listId}): +${sheetContacts} contactos nuevos, +${sheetLinks} vínculos`);
    }

    console.log('\n=== RESUMEN FINAL ===');
    console.log(`👥 Contactos nuevos:        ${newContacts}`);
    console.log(`🔄 Contactos reutilizados:  ${reused}`);
    console.log(`🔗 Vínculos lista-contacto: ${memberLinks}`);
    console.log(`⏭️  Filas sin email válido:  ${noEmail}`);
    console.log(`❌ Errores:                 ${errors}`);
    console.log('\n¡Importación completa!');
}

function parseBirthday(dayVal, monthVal) {
    const monthMap = { ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, OCT: 10, NOV: 11, DIC: 12 };
    const day = dayVal?.toString().trim();
    const mon = monthVal?.toString().trim().toUpperCase().substring(0, 3);
    if (day && monthMap[mon]) {
        return new Date(2000, monthMap[mon] - 1, parseInt(day) || 1);
    }
    return null;
}

main()
    .catch(e => { console.error('Error fatal:', e.message); process.exit(1); })
    .finally(() => prisma.$disconnect());
