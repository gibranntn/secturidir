# 🚀 Guía Setup Local - secturidir CRM

## Requisitos Previos

- **Node.js** v18+ → https://nodejs.org/
- **MAMP** (MySQL, Apache, PHP) → https://www.mamp.info/
- **Git** configurado
- **Terminal/CMD**

---

## 1️⃣ Clonar Repositorio

```bash
git clone git@github.com:gibranntn/secturidir.git
cd secturidir
```

---

## 2️⃣ Configurar Variables de Entorno

### Backend `.env`

```bash
cp backend/.env.example backend/.env
```

**Edita `backend/.env`:**
```
PORT=5001
DATABASE_URL="mysql://root:root@localhost:8889/listas_db"
JWT_SECRET="mi-secreto-super-seguro-cambiar-en-produccion"
SIMULATE_EMAIL="true"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_SECURE="false"
SMTP_USER="tu-email@gmail.com"
SMTP_PASS="tu-app-password"
SMTP_FROM="App Name <tu-email@gmail.com>"
```

### Frontend `.env`

```bash
cp frontend/.env.example frontend/.env
```

**Edita `frontend/.env`:**
```
VITE_API_BASE_URL="http://localhost:5001"
```

---

## 3️⃣ Instalar Dependencias

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install

# Volver a raíz
cd ..
```

---

## 4️⃣ Configurar Base de Datos

### Paso 1: Iniciar MAMP

```bash
# Abre MAMP y verifica:
# ✓ Apache: verde
# ✓ MySQL: verde
# ✓ Puerto MySQL: 8889 (por defecto en MAMP)

open /Applications/MAMP/MAMP.app
```

### Paso 2: Crear BD

```bash
# Reemplaza la ruta según tu MAMP
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot -e "CREATE DATABASE IF NOT EXISTS listas_db;"

# Verifica que se creó
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot -e "SHOW DATABASES;" | grep listas_db
```

### Paso 3a: Opción A - BD Vacía (Desarrollo)

```bash
cd backend
npx prisma migrate dev --name init

# Prisma creará las tablas y te pedirá generar Prisma Client
```

### Paso 3b: Opción B - BD con Datos de Producción

Si tienes `secturidir_db_list.sql.gz`:

```bash
# Descomprimir
gunzip -c secturidir_db_list.sql.gz > secturidir_db_list.sql

# Limpiar BD actual
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot -e "DROP DATABASE listas_db; CREATE DATABASE listas_db;"

# Importar
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot listas_db < secturidir_db_list.sql

# Verificar
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot listas_db -e "SHOW TABLES;"
```

---

## 5️⃣ Actualizar Contraseñas (si importaste BD)

Si importaste datos de producción, las contraseñas vienen hasheadas. Para actualizar con contraseñas de prueba:

```bash
cd backend

# Genera hashes bcrypt
node -e "
const bcrypt = require('bcrypt');
const passwords = [
  { email: 'lfosoriog@guanajuato.gob.mx', password: '2026secturiCRM' },
  { email: 'jrangelca@guanajuato.gob.mx', password: 'CRMsecturi2026' },
  { email: 'edgar.hernandezm@guanajuato.gob.mx', password: 'CRMsecturi2026' }
];

(async () => {
  for (const user of passwords) {
    const hash = await bcrypt.hash(user.password, 10);
    console.log(\`UPDATE User SET password='\${hash}' WHERE email='\${user.email}';\`);
  }
})();
"

# Copia los UPDATE y ejecuta en MySQL
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot listas_db << 'EOF'
UPDATE User SET password='$2b$10$xg/eC5C941Lni20AWzomEeriGUKvdcQOCkMV6y.C.in5LSxDpNhGa' WHERE email='lfosoriog@guanajuato.gob.mx';
UPDATE User SET password='$2b$10$eqMSmumO4zntaIy18ixamuaa.Nbyho6Ak3gRlJO0dEvrTAIg5E.JW' WHERE email='jrangelca@guanajuato.gob.mx';
UPDATE User SET password='$2b$10$dTr3xDNqIZ4g5bPanCfHter55pKEmrzqNPSPfXbQe8/KPWvz7FWp6' WHERE email='edgar.hernandezm@guanajuato.gob.mx';
EOF
```

---

## 6️⃣ Levantar Servidores

### Terminal 1 - Backend

```bash
cd backend
npm run dev

# Debe mostrar:
# Server is running on port 5001
```

### Terminal 2 - Frontend

```bash
cd frontend
npm run dev

# Debe mostrar:
# ➜  Local:   http://localhost:5173/secturidir/
```

---

## 7️⃣ Acceder a la Aplicación

Abre navegador:
```
http://localhost:5173/secturidir/
```

**Credenciales de prueba:**
```
Email: lfosoriog@guanajuato.gob.mx
Contraseña: 2026secturiCRM
```

---

## ✅ Verificación Rápida

```bash
# BD
/Applications/MAMP/Library/bin/mysql80/bin/mysql -h localhost -u root -proot listas_db -e "SELECT COUNT(*) as usuarios FROM User;"

# Backend corriendo
curl http://localhost:5001/api/auth/login -X POST -H "Content-Type: application/json"

# Frontend corriendo
curl http://localhost:5173/secturidir/
```

---

## 🐛 Troubleshooting

| Problema | Solución |
|----------|----------|
| `Error: Can't reach database` | Abre MAMP y activa MySQL en puerto 8889 |
| `Port 5001 already in use` | Cambia `PORT` en backend/.env |
| `Port 5173 already in use` | Mata proceso: `lsof -i :5173 \| awk 'NR==2 {print $2}' \| xargs kill -9` |
| `Module not found: bcrypt` | Corre `npm install` en backend |
| `Invalid password` | Verifica que los hashes bcrypt estén en la BD |
| `CORS Error` | Verifica `VITE_API_BASE_URL` en frontend/.env apunta a localhost:5001 |

---

## 📝 Workflow de Desarrollo

```bash
# 1. Haz cambios en el código

# 2. Si cambiaste schema (Prisma)
cd backend
npx prisma migrate dev --name descripcion_change

# 3. Commit
git add .
git commit -m "descripción del cambio"
git push

# 4. Deploy manual a producción (cuando esté listo)
```

---

**¿Problemas? Revisa que:**
- ✓ MAMP esté corriendo (MySQL en puerto 8889)
- ✓ Variables de entorno sean correctas
- ✓ Base de datos exista
- ✓ Dependencias npm instaladas
- ✓ Puertos 5001 y 5173 no estén ocupados
