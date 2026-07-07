/**
 * IMPORTACIÓN MASIVA — DIRECTORIO SECTURI 2024-2030
 *
 * Crea una Lista por cada hoja del Excel y carga todos los contactos.
 *
 * REGLA DE DEDUPLICACIÓN:
 *   - Si el mismo email ya existe → reutiliza el Contact, crea un nuevo ListMember con el cargo de esa lista.
 *   - Si no hay email → busca por Nombre + Primer Apellido exacto. Si coincide → reutiliza.
 *   - Un mismo contacto puede estar en N listas, cada una con su propio cargo en ListMember.
 *
 * USO:
 *   cd backend
 *   node scripts/importDirectorio.js
 *
 * NOTA: La hoja XXVII contiene Wedding Planners (202 contactos).
 */

const xlsx = require('../node_modules/xlsx');
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();

// ─── Mapeo romano → número para hierarchy ────────────────────────────────────
const ROMAN = {
  'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8,
  'IX': 9, 'X': 10, 'XI': 11, 'XII': 12, 'XIII': 13, 'XIV': 14, 'XV': 15,
  'XVI': 16, 'XVII': 17, 'XVIII': 18, 'XIX': 19, 'XX': 20, 'XXI': 21,
  'XXII': 22, 'XXIII': 23, 'XXIV': 24, 'XXV': 25, 'XXVI': 26, 'XXVII': 27
};

// ─── Limpiar texto ─────────────────────────────────────────────────────────────
function clean(val) {
  if (val === null || val === undefined) return null;
  return String(val).replace(/[\r\n]+/g, ' ').trim() || null;
}

function cleanEmail(val) {
  if (!val) return null;
  const str = String(val);
  // Extract the first email-looking string (handles cells with multiple emails or extra text)
  const match = str.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : null;
}

function cleanName(val) {
  if (!val) return null;
  // Handle names with newlines (e.g. "Karen\nTeresa")
  return String(val).replace(/[\r\n]+/g, ' ').trim() || null;
}

// ─── Encontrar fila de encabezados ─────────────────────────────────────────────
function findHeaderRow(data) {
  for (let i = 0; i < Math.min(data.length, 10); i++) {
    const row = data[i];
    if (row && row.some(c => typeof c === 'string' && (c.includes('NOMBRE') || c.includes('Nombre')))) {
      return i;
    }
  }
  return -1;
}

// ─── Parsear contactos de una hoja ────────────────────────────────────────────
function parseSheetContacts(sheet) {
  const data = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: null });
  const headerRowIdx = findHeaderRow(data);
  if (headerRowIdx === -1) return [];

  const headers = data[headerRowIdx];
  const contacts = [];

  for (let i = headerRowIdx + 1; i < data.length; i++) {
    const row = data[i];
    if (!row || row.every(c => c === null || c === undefined || c === '')) continue;

    // Mapear columnas por nombre de header
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[String(h).trim()] = row[idx];
    });

    const nombres = cleanName(
      obj['NOMBRE(S)'] || obj['Nombre(s)'] || obj['NOMBRES'] || obj['Nombre']
    );
    const primerApellido = cleanName(
      obj['PRIMER APELLIDO'] || obj['Primer Apellido']
    );

    // Saltar filas sin nombre/apellido (sub-títulos de sección, filas vacías)
    if (!nombres || !primerApellido) continue;

    // Saltar filas donde el "nombre" parece un título de sección (>60 chars y sin apellido real)
    if (nombres.length > 60 && !primerApellido) continue;

    contacts.push(obj);
  }

  return contacts;
}

// ─── Obtener nombre de lista desde el índice ──────────────────────────────────
function buildListNameMap(wb) {
  const idxSheet = wb.Sheets['Índice'];
  if (!idxSheet) return {};

  const data = xlsx.utils.sheet_to_json(idxSheet, { header: 1, defval: null });
  const map = {}; // romanKey → listName

  // El índice tiene dos columnas por fila: [roman, null, name, null, roman2, null, name2]
  for (const row of data) {
    for (let col = 0; col < row.length; col += 4) {
      const roman = row[col];
      const name = row[col + 2];
      if (roman && name && typeof roman === 'string' && typeof name === 'string') {
        const key = roman.trim().replace(/\.$/, '');
        if (ROMAN[key]) {
          map[key] = `${key}. ${name.trim()}`;
        }
      }
    }
  }
  return map;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function main() {
  const filePath = path.join(__dirname, '../../files cargados/DIRECTORIO SECTURI.xlsx');

  if (!fs.existsSync(filePath)) {
    console.error('ERROR: No se encontró el archivo en:', filePath);
    process.exit(1);
  }

  console.log('Leyendo archivo...');
  const buf = fs.readFileSync(filePath);
  const wb = xlsx.read(buf, { type: 'buffer' });

  const listNameMap = buildListNameMap(wb);
  const sheets = wb.SheetNames.filter(n => n !== 'Índice');

  // ── Cargar contactos existentes para deduplicación ─────────────────────────
  console.log('Cargando contactos existentes para deduplicación...');
  const existingContacts = await prisma.contact.findMany({
    select: { id: true, email: true, nombres: true, primerApellido: true }
  });

  const emailCache = new Map(); // email_lower → contactId
  const nameCache = new Map();  // "nombre apellido" lower → contactId

  for (const c of existingContacts) {
    if (c.email) {
      emailCache.set(c.email.trim().toLowerCase(), c.id);
    }
    const nameKey = `${(c.nombres || '').trim()} ${(c.primerApellido || '').trim()}`.toLowerCase();
    nameCache.set(nameKey, c.id);
  }

  console.log(`  ${existingContacts.length} contactos existentes cargados.\n`);

  let totalLists = 0;
  let totalCreated = 0;
  let totalReused = 0;
  let totalErrors = 0;

  const nextUpdateDue = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // +3 meses

  for (const sheetName of sheets) {
    const romanKey = sheetName.replace('.', '').trim();
    const hierarchy = ROMAN[romanKey] || 99;

    // Nombre de la lista: del índice o del primer row de la hoja
    let listName = listNameMap[romanKey];
    if (!listName) {
      const data = xlsx.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: null });
      const firstRow = data[0];
      listName = firstRow && firstRow[0] ? clean(String(firstRow[0])) : sheetName;
    }

    // Crear la lista
    const list = await prisma.list.create({
      data: {
        name: listName,
        category: 'Directorio SECTURI 2024-2030',
        hierarchy,
        lastUpdated: new Date(),
        nextUpdateDue
      }
    });
    totalLists++;

    const contacts = parseSheetContacts(wb.Sheets[sheetName]);
    let created = 0, reused = 0, errors = 0;

    for (const row of contacts) {
      try {
        const nombres = cleanName(
          row['NOMBRE(S)'] || row['Nombre(s)'] || row['NOMBRES'] || row['Nombre']
        );
        const primerApellido = cleanName(
          row['PRIMER APELLIDO'] || row['Primer Apellido']
        );

        if (!nombres || !primerApellido) continue;

        const email = cleanEmail(
          row['CORREO ELECTRÓNICO'] || row['Correo Electrónico'] || row['EMAIL'] || row['Correo']
        );
        const cargo = clean(row['CARGO'] || row['Cargo']);

        // ── Buscar contacto existente (email primero, luego nombre) ────────
        let existingId = null;
        if (email) existingId = emailCache.get(email) || null;
        if (!existingId) {
          const nameKey = `${nombres} ${primerApellido}`.toLowerCase();
          existingId = nameCache.get(nameKey) || null;
        }

        if (existingId) {
          // Verificar que no esté ya en esta lista (único constraint)
          const alreadyMember = await prisma.listMember.findFirst({
            where: { listId: list.id, contactId: existingId }
          });
          if (!alreadyMember) {
            await prisma.listMember.create({
              data: { listId: list.id, contactId: existingId, cargo }
            });
          }
          reused++;
        } else {
          // ── Parsear cumpleaños ──────────────────────────────────────────
          let birthday = null;
          const rawBday = row['CUMPLEAÑOS'];
          if (rawBday !== null && rawBday !== undefined && rawBday !== '') {
            birthday = new Date(rawBday);
            if (isNaN(birthday.getTime())) birthday = null;
            else birthday.setUTCFullYear(2000);
          }

          // ── Crear nuevo contacto + membresía ───────────────────────────
          const contact = await prisma.contact.create({
            data: {
              photoUrl: clean(row['foto'] || row['Foto'] || row['FOTO']),
              rubro: clean(row['RUBRO'] || row['Rubro']),
              titulo: clean(row['TÍTULO'] || row['Título'] || row['TITULO']),
              nombres,
              primerApellido,
              segundoApellido: cleanName(row['SEGUNDO APELLIDO'] || row['Segundo Apellido']),
              cargo,
              institucion: clean(row['ORGANISMO ó INSTITUCIÓN'] || row['Organismo ó Institución'] || row['INSTITUCION']),
              email: email || null,
              celular: clean(row['CELULAR/OFICINA PARTICULAR'] || row['Celular']),
              cumpleanos: birthday,
              asistente: clean(row['Asistente'] || row['ASISTENTE']),
              emailAsistente: cleanEmail(row['Correo electrónico'] || row['Correo Asistente']),
              municipio: clean(row['MUNICIPIO'] || row['Municipio']),
              estado: clean(row['ESTADO'] || row['Estado']),
              periodo: clean(row['PERIODO'] || row['Periodo']),
              listMemberships: {
                create: { listId: list.id, cargo }
              }
            }
          });

          // Actualizar caché
          if (email) emailCache.set(email, contact.id);
          const nameKey = `${nombres} ${primerApellido}`.toLowerCase();
          nameCache.set(nameKey, contact.id);

          created++;
        }
      } catch (err) {
        errors++;
        console.error(`  ERROR en hoja ${sheetName}:`, err.message?.substring(0, 120));
      }
    }

    totalCreated += created;
    totalReused += reused;
    totalErrors += errors;

    const icon = errors > 0 ? '⚠' : '✓';
    console.log(`${icon} ${sheetName.padEnd(7)} "${listName.substring(0, 55).padEnd(55)}" | +${String(created).padStart(3)} nuevos | ${String(reused).padStart(3)} reutilizados | ${errors} errores`);
  }

  console.log('\n══════════════════════════════════════════════════');
  console.log(`RESULTADO FINAL:`);
  console.log(`  Listas creadas:       ${totalLists}`);
  console.log(`  Contactos nuevos:     ${totalCreated}`);
  console.log(`  Reutilizados (dedup): ${totalReused}`);
  console.log(`  Errores:              ${totalErrors}`);

  const totalContacts = await prisma.contact.count();
  const totalMembers = await prisma.listMember.count();
  console.log(`\nEstado BD:`);
  console.log(`  Total contactos:      ${totalContacts}`);
  console.log(`  Total membresías:     ${totalMembers}`);
  console.log('══════════════════════════════════════════════════\n');
}

main()
  .catch(err => { console.error('FATAL:', err); process.exit(1); })
  .finally(() => prisma.$disconnect());
