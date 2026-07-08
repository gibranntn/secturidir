# SECTURIDIR - CRM Institucional: Proceso Completo Paso a Paso

## ¿Qué es este proyecto?

**SECTURIDIR** es una plataforma **CRM (Customer Relationship Management) institucional** construida para la **Secretaría de Turismo de Guanajuato, México**. Es una aplicación web full-stack diseñada para gestionar contactos institucionales, organizarlos en listas, enviar campañas masivas de correo electrónico, gestionar eventos con confirmación de invitados, y monitorear la "salud" de las listas de contactos mediante un sistema de ciclo de verificación.

---

## Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| **Frontend** | React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + Three.js (escena 3D login) + Recharts + jsPDF + Lucide Icons |
| **Backend** | Node.js + Express + TypeScript + Prisma ORM |
| **Base de Datos** | MySQL (configurable, originalmente SQLite) |
| **Autenticación** | JWT (JSON Web Tokens) + bcrypt para hashing de contraseñas |
| **Email** | Nodemailer (SMTP, soporta Gmail, Outlook, SendGrid) |
| **Subida de Archivos** | Multer (fotos, adjuntos de campañas, imágenes de cumpleaños, importación Excel) |
| **Procesamiento de Archivos** | Librería XLSX (importación y exportación Excel/CSV) |

---

## Estructura del Proyecto

```
secturidir/
├── backend/                    # API Node.js/Express
│   ├── src/
│   │   ├── index.ts            # Punto de entrada - Servidor Express
│   │   ├── config/db.ts        # Singleton de Prisma Client
│   │   ├── routes/             # 9 archivos de rutas (auth, contacts, lists, campaigns, events, import, users, dashboard, birthdays)
│   │   ├── controllers/        # 8 archivos de controladores
│   │   ├── services/           # 9 archivos de servicios (lógica de negocio)
│   │   ├── middleware/         # authMiddleware.ts, uploadMiddleware.ts
│   │   └── utils/email.ts      # Envío de emails con Nodemailer
│   ├── prisma/
│   │   ├── schema.prisma       # Esquema de base de datos (10 modelos)
│   │   ├── seed.ts             # Seed de usuario admin
│   │   └── migrations/         # Historial de migraciones Prisma
│   └── uploads/                # Archivos subidos (fotos, imágenes cumpleaños, adjuntos)
├── frontend/                   # SPA React/Vite
│   ├── src/
│   │   ├── main.tsx            # Punto de entrada
│   │   ├── App.tsx             # Configuración de rutas (16 rutas)
│   │   ├── api/client.ts       # Cliente HTTP con autenticación JWT
│   │   ├── layouts/DashboardLayout.tsx  # Layout principal con sidebar
│   │   ├── pages/              # 16 componentes de página
│   │   ├── components/         # 7 componentes reutilizables
│   │   └── utils/              # Utilidades de exportación, validación de importación
└── docs/                       # Documentación
```

---

## Flujo Completo del Proceso Paso a Paso

---

## FASE 1: Inicialización y Configuración de la Aplicación

### Paso 1: Configuración del Entorno

1. El backend lee el archivo `.env` mediante `dotenv.config()` en `backend/src/index.ts`
2. Variables clave configuradas:
   - `PORT`: Puerto del servidor (por defecto 5001)
   - `DATABASE_URL`: Cadena de conexión a MySQL
   - `JWT_SECRET`: Clave secreta para firmar tokens JWT
   - Credenciales SMTP (host, puerto, usuario, contraseña)
   - `SIMULATE_EMAIL`: Flag para simular envío de emails (log en consola)
3. El frontend lee su `.env` para `VITE_API_BASE_URL`

### Paso 2: Conexión a la Base de Datos

1. Prisma Client se inicializa como singleton en `backend/src/config/db.ts`
2. Se conecta a MySQL usando `DATABASE_URL`
3. El esquema define 10 modelos principales:
   - `User`: Usuarios del sistema (admin/standard)
   - `UserListAccess`: Acceso de usuarios a listas específicas
   - `Contact`: Contactos institucionales
   - `ContactEmail`: Múltiples emails por contacto
   - `ContactPhone`: Múltiples teléfonos por contacto
   - `List`: Listas de contactos
   - `ListMember`: Miembros de una lista (con verificación)
   - `Campaign`: Campañas de email
   - `CampaignTarget`: Listas/contactos objetivo de campañas
   - `Event`: Eventos
   - `EventGuest`: Invitados a eventos
   - `ContactHistory`: Historial de cambios en contactos

### Paso 3: Arranque del Servidor Backend

1. Se crea la aplicación Express en `backend/src/index.ts`
2. Se aplican middlewares:
   - CORS para permitir peticiones del frontend
   - Parseo de JSON
   - Servidor de archivos estáticos para `/uploads`
3. Se registran 9 grupos de rutas:
   - `/api/campaigns` → Campañas de email masivo
   - `/api/events` → Gestión de eventos
   - `/api/auth` → Autenticación
   - `/api/contacts` → CRUD de contactos
   - `/api/lists` → Gestión de listas
   - `/api/import` → Importación masiva Excel/CSV
   - `/api/users` → Gestión de usuarios (solo admin)
   - `/api/dashboard` → Estadísticas y recordatorios
   - `/api/birthdays` → Detección y envío de cumpleaños
4. El servidor escucha en el puerto 5001

### Paso 4: Construcción y Servicio del Frontend

1. El servidor de desarrollo Vite arranca en el puerto 5173
2. La aplicación React se renderiza con `BrowserRouter` usando la URL base del entorno
3. Se definen 16 rutas con guards de rutas protegidas

---

## FASE 2: Flujo de Autenticación de Usuario

### Paso 1: Página de Login (`/login`)

1. El usuario ingresa su email y contraseña
2. Se renderiza una escena animada 3D de fondo (Three.js)
3. El formulario envía un POST a `/api/auth/login`

### Paso 2: Autenticación en Backend (`AuthController.ts`)

1. Se busca el usuario por email en la base de datos
2. Se compara la contraseña usando bcrypt
3. Si es correcta, se genera un token JWT con el payload:
   ```
   { id, email, role, permissions }
   ```
   - Expiración: 24 horas
4. Se retorna: `{ token, user: { id, name, role, permissions } }`

### Paso 3: Almacenamiento del Token en Frontend

1. El token se guarda en `localStorage`
2. El objeto de usuario se guarda en `localStorage`
3. Redirección basada en jerarquía de permisos:
   - Si tiene `VIEW_DASHBOARD` → `/`
   - Si tiene `VIEW_CONTACTS` → `/contacts`
   - Si tiene `VIEW_LISTS` → `/lists`
   - Si tiene `VIEW_CAMPAIGNS` → `/campaigns`
   - Si tiene `VIEW_EVENTS` → `/events`

### Paso 4: Guard de Rutas Protegidas

1. Cada llamada posterior a la API incluye el header:
   ```
   Authorization: Bearer <token>
   ```
2. El middleware `authenticateToken` valida el JWT en rutas protegidas
3. El middleware `requirePermission` verifica permisos granulares:
   - `VIEW_DASHBOARD`, `VIEW_CONTACTS`, `VIEW_LISTS`, `VIEW_CAMPAIGNS`, `VIEW_EVENTS`
   - `MANAGE_LISTS`, `DELETE_LISTS`, `VERIFY_MEMBERS`
4. El middleware `requireAdmin` restringe rutas solo para administradores

---

## FASE 3: Gestión de Contactos (Funcionalidad Core)

### Paso 1: Ver Contactos (`/contacts`)

1. El frontend llama a `GET /api/contacts?page=1&limit=10&search=`
2. `ContactService.getContacts()`:
   - Paginación de resultados
   - Búsqueda por nombre, email, institución, cargo
   - Incluye emails, teléfonos y membresías a listas de cada contacto
3. Se muestran los contactos en tabla con paginación

### Paso 2: Crear Contacto

1. El usuario llena el formulario con:
   - Nombre, apellidos
   - Emails (múltiples)
   - Teléfonos (múltiples)
   - Cargo, institución
   - Fecha de cumpleaños
   - Foto opcional (upload vía multer)
2. `ContactService.createContact()`:
   - Verifica que no exista un contacto con el mismo email (retorna 409 si existe)
   - Crea el registro `Contact`
   - Crea registros `ContactEmail` asociados
   - Crea registros `ContactPhone` asociados
   - Guarda la foto en `/uploads/photos/`

### Paso 3: Editar Contacto

1. Se actualizan los campos del contacto
2. Cada cambio se rastrea en el modelo `ContactHistory`:
   - Valor anterior
   - Valor nuevo
   - Quién hizo el cambio
   - Cuándo se hizo
3. Se actualizan los registros `ContactEmail` y `ContactPhone`

### Paso 4: Eliminar Contacto

1. Se realiza eliminación en cascada:
   - Emails relacionados (`ContactEmail`)
   - Teléfonos relacionados (`ContactPhone`)
   - Membresías a listas (`ListMember`)
   - Invitaciones a eventos (`EventGuest`)
   - Objetivos de campañas (`CampaignTarget`)
   - Historial de cambios (`ContactHistory`)

### Paso 5: Importación Masiva (`POST /api/import/contacts`)

1. El usuario sube un archivo Excel (.xlsx) o CSV
2. `ImportService.importContacts()` procesa el archivo:
   - **Paso 5.1:** Lee la hoja de cálculo con la librería XLSX
   - **Paso 5.2:** Valida columnas requeridas (nombre, apellido)
   - **Paso 5.3:** Auto-detecta mapeo de columnas (soporta muchas variaciones de encabezados)
   - **Paso 5.4:** Por cada fila:
     - Verifica si el contacto ya existe por email
     - **Si existe:** Enriquece con nuevos emails/teléfonos, vincula a lista si se especifica
     - **Si es nuevo:** Crea el contacto con todos los campos, vincula a lista si se especifica
   - **Paso 5.5:** Retorna resumen:
     - `created`: Contactos nuevos creados
     - `reused`: Contactos existentes reutilizados
     - `linked`: Contactos vinculados a listas
     - `enriched`: Contactos enriquecidos con datos nuevos

### Paso 6: Exportar Contactos

1. El frontend exporta a Excel (XLSX) o PDF
2. Para PDF usa `jspdf` + `jspdf-autotable`
3. Se pueden exportar contactos filtrados por lista, búsqueda, etc.

---

## FASE 4: Gestión de Listas y Monitoreo de Salud

### Paso 1: Crear Lista

1. El administrador crea una lista con:
   - Nombre
   - Categoría
   - Jerarquía (nivel de prioridad)
2. `nextUpdateDue` se establece automáticamente a 3 meses desde la creación

### Paso 2: Ver Listas con Estado de Salud

1. `ListService.getLists()` calcula la salud de cada lista:
   - **Verde**: Última verificación hace menos de 1.5 meses
   - **Amarillo**: Última verificación hace 1.5-2.5 meses
   - **Rojo**: Última verificación hace más de 2.5 meses
2. Usuarios estándar solo ven listas a las que tienen acceso (vía `UserListAccess`)

### Paso 3: Agregar Miembros a una Lista

1. Se agregan contactos individuales o en bulk
2. Se genera automáticamente un código de nomenclatura (ej: "PRE-001")
3. Se establece `customHierarchy` para ordenamiento dentro de la lista

### Paso 4: Verificar Miembro (`POST /lists/:id/members/:contactId/verify`)

1. El usuario confirma que la información del contacto sigue siendo precisa
2. Se actualiza el timestamp `lastVerified` en `ListMember`
3. Opcionalmente se actualizan datos del contacto (se rastrea en `ContactHistory`)
4. Opcionalmente se actualiza el `cargo` específico para esta membresía
5. Si TODOS los miembros están en verde:
   - Se reinicia el ciclo de la lista
   - `lastUpdated` = ahora
   - `nextUpdateDue` = +3 meses

### Paso 5: Verificar Lista Completa (`POST /lists/:id/verify`)

1. Marca toda la lista como verificada de una vez
2. Reinicia el ciclo de 3 meses

### Paso 6: Control de Acceso

1. `assertListAccess()` verifica la tabla `UserListAccess`
2. Los administradores bypassan todas las verificaciones de acceso
3. Usuarios estándar solo pueden ver/editar listas explícitamente asignadas

---

## FASE 5: Flujo de Campañas de Email

### Paso 1: Crear Campaña (`POST /api/campaigns`)

1. El usuario crea una campaña con:
   - Asunto (subject)
   - Cuerpo del email (HTML)
   - Listas objetivo y/o contactos específicos
   - Archivo adjunto opcional (PDF, etc.)
   - `eventDate` opcional para conversión a evento
2. El estado se establece en `PENDING_APPROVAL` por defecto

### Paso 2: Resolución de Destinatarios (`CampaignService.buildRecipientResolution()`)

1. Recolecta todos los contactos de las listas objetivo + contactos directos
2. Agrupa por email normalizado (minúsculas, sin espacios)
3. Maneja duplicados: mismo email apareciendo en múltiples listas
4. Selecciona el "mejor" contacto basado en jerarquía (menor número = mayor prioridad)
5. Marca duplicados no resueltos para resolución manual

### Paso 3: Aprobación del Admin (`POST /api/campaigns/:id/approve`)

1. El administrador revisa la campaña
2. Si hay duplicados no resueltos, se bloquea la aprobación
3. Si se aprueba, el estado cambia a `APPROVED`
4. Si se configuró `eventDate`:
   - Automáticamente se crea un `Event`
   - Se crean registros `EventGuest` para cada destinatario

### Paso 4: Enviar Campaña (`POST /api/campaigns/:id/status` con `status=SENT`)

1. Itera a través de los destinatarios resueltos
2. Envía emails individuales vía `sendEmail()`:
   - Si `SIMULATE_EMAIL=true`: log en consola en lugar de enviar
   - Incluye adjunto si existe
3. Actualiza el estado de la campaña a `SENT`
4. Retorna resumen:
   - `total`: Total de destinatarios
   - `sent`: Emails enviados exitosamente
   - `failed`: Emails fallidos
   - `errors`: Lista de errores

### Paso 5: Estados de Campaña

```
DRAFT → PENDING_APPROVAL → APPROVED → SENT
```

---

## FASE 6: Gestión de Eventos

### Paso 1: Crear Evento

1. El usuario crea un evento con:
   - Nombre
   - Fecha

### Paso 2: Agregar Invitados desde Listas (`POST /events/:id/guests`)

1. El usuario selecciona una o más listas
2. El sistema encuentra el mejor contacto por email (menor jerarquía)
3. Verifica invitados existentes; actualiza si el nuevo contacto tiene mayor prioridad
4. Crea registros `EventGuest`

### Paso 3: Distribuir Invitados (`POST /events/distribute-guests`)

1. Distribuye equitativamente invitados no asignados entre usuarios seleccionados
2. Se usa para asignar responsabilidades de confirmación

### Paso 4: Actualizar Estado de Invitado

1. Se rastrea:
   - `status`: PENDING / CONFIRMED / DECLINED
   - `notes`: Notas adicionales
   - `contacted`: Booleano (sí/no contactado)
   - `confirmationMethod`: EMAIL / PHONE / WHATSAPP
2. El usuario asignado puede actualizar el estado de sus invitados

---

## FASE 7: Dashboard y Monitoreo de Salud

### Paso 1: Cargar Estadísticas del Dashboard (`GET /api/dashboard/stats`)

1. Se computan las siguientes métricas:
   - Total de contactos únicos
   - Listas vencidas (salud roja)
   - Aprobaciones de campañas pendientes
   - Eventos activos
   - Desglose de salud (conteo verde/amarillo/rojo)
   - Etapas de recordatorio (yellow_initial, yellow_repeat, pre_red, red)

### Paso 2: Cálculo de Etapas de Recordatorio

Basado en los días máximos desde que cualquier miembro fue verificado por última vez:

| Etapa | Días sin verificar | Color |
|-------|-------------------|-------|
| Yellow Initial | 45+ días | 🟡 |
| Yellow Repeat | 60+ días | 🟡 |
| Pre-Red | 75+ días | 🟠 |
| Red | 76+ días | 🔴 |

### Paso 3: Enviar Recordatorios de Listas Vencidas (`POST /api/dashboard/reminders/overdue-lists`)

1. Acción exclusiva de administrador
2. Agrupa listas por propietario
3. Envía email a cada propietario con sus listas vencidas
4. Envía email de escalación a administradores para listas pre-red y red
5. Retorna reporte:
   - `sent`: Emails enviados
   - `skipped`: Emails omitidos
   - `errors`: Errores
   - Desglose por etapa

### Paso 4: Widget de Cumpleaños

1. El frontend llama a `GET /api/birthdays/today`
2. El backend filtra contactos donde mes/día de cumpleaños coincide con hoy
3. Se muestra en el widget del dashboard con botón "Abrir Editor"

---

## FASE 8: Sistema de Emails de Cumpleaños

### Paso 1: Detectar Cumpleaños del Día

1. `BirthdayService.getTodayBirthdays()`:
   - Consulta todos los contactos con cumpleaños no nulo
   - Filtra por mes y día coincidentes (ignora el año)
   - Elimina duplicados por email

### Paso 2: Componer Email de Cumpleaños (página `/birthdays`)

1. El usuario puede elegir entre:
   - Mensaje estándar
   - HTML personalizado
2. El usuario puede subir una imagen (se guarda en `/uploads/birthday/`)
3. La plantilla soporta placeholders:
   - `{{nombre}}`: Nombre completo
   - `{{primer_nombre}}`: Primer nombre
   - `{{email}}`: Email del contacto
   - `{{institucion}}`: Institución
   - `{{imagen_url}}`: URL de la imagen subida

### Paso 3: Enviar Emails de Cumpleaños (`POST /api/birthdays/send`)

1. Itera a través de los contactos con cumpleaños hoy
2. Genera email HTML personalizado para cada uno
3. Envía vía `sendEmail()` con imagen opcional
4. Guarda entrada en `BirthdayHistoryService` (historial en memoria/archivo)
5. Retorna conteos: enviados/fallidos

---

## FASE 9: Gestión de Usuarios (Solo Admin)

### Paso 1: CRUD de Usuarios

1. Crear usuarios con:
   - Email
   - Nombre
   - Contraseña (hasheada con bcrypt)
   - Rol: ADMIN o STANDARD
   - Permisos (array JSON):
     - `VIEW_DASHBOARD`
     - `VIEW_CONTACTS`
     - `VIEW_LISTS`
     - `VIEW_CAMPAIGNS`
     - `VIEW_EVENTS`
     - `MANAGE_LISTS`
     - `DELETE_LISTS`
     - `VERIFY_MEMBERS`

### Paso 2: Asignar Acceso a Listas

1. El administrador otorga listas específicas a usuarios estándar vía `UserListAccess`
2. Controla qué listas puede ver y gestionar cada usuario

### Paso 3: Eliminar Usuario

1. Se realiza limpieza segura:
   - Desasigna propiedad de listas
   - Desasigna asignaciones de invitados a eventos
   - Reasigna campañas al admin (ID 1)
   - Nullifica referencias en historial de contactos
   - Elimina registros de acceso a listas del usuario

---

## Diagrama de Flujo de Datos

```
┌─────────────────────────────────────────────────────────────────┐
│                    NAVEGADOR DEL USUARIO                        │
│                  (React SPA - Puerto 5173)                      │
│                                                                 │
│  Login → Dashboard → Contactos → Listas → Campañas → Eventos   │
│                                                                 │
│  Almacena: Token JWT + Objeto Usuario en localStorage           │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               │ HTTP/JSON + Header Authorization: Bearer <token>
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                   SERVIDOR API EXPRESS                          │
│                    (Node.js - Puerto 5001)                      │
│                                                                 │
│  Middleware: CORS → JSON Parser → Auth → Rutas                 │
│                                                                 │
│  Rutas:                                                         │
│  ├── /api/auth          → Autenticación                        │
│  ├── /api/contacts      → CRUD Contactos                       │
│  ├── /api/lists         → Gestión de Listas                    │
│  ├── /api/campaigns     → Campañas de Email                    │
│  ├── /api/events        → Gestión de Eventos                   │
│  ├── /api/import        → Importación Excel/CSV                │
│  ├── /api/users         → Gestión de Usuarios (Admin)          │
│  ├── /api/dashboard     → Estadísticas y Recordatorios         │
│  └── /api/birthdays     → Sistema de Cumpleaños                │
│                                                                 │
│  Flujo interno: Routes → Controllers → Services                │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               │ Prisma ORM (Consultas tipadas)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BASE DE DATOS MySQL                          │
│                                                                 │
│  Modelos:                                                       │
│  ├── User              → Usuarios del sistema                  │
│  ├── UserListAccess    → Acceso a listas                       │
│  ├── Contact           → Contactos institucionales             │
│  ├── ContactEmail      → Emails por contacto                   │
│  ├── ContactPhone      → Teléfonos por contacto                │
│  ├── List              → Listas de contactos                   │
│  ├── ListMember        → Miembros de lista + verificación      │
│  ├── Campaign          → Campañas de email                     │
│  ├── CampaignTarget    → Objetivos de campaña                  │
│  ├── Event             → Eventos                               │
│  ├── EventGuest        → Invitados a eventos                   │
│  └── ContactHistory    → Historial de cambios                  │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ Envío de emails vía SMTP
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NODemailer + SMTP                            │
│                                                                 │
│  Proveedores soportados:                                        │
│  ├── Gmail                                                      │
│  ├── Outlook                                                    │
│  ├── SendGrid                                                   │
│  └── Cualquier servidor SMTP personalizado                      │
│                                                                 │
│  Modo simulación: SIMULATE_EMAIL=true → Log en consola          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Configuración e Instalación Paso a Paso

### Paso 1: Clonar el Repositorio

```bash
git clone <url-del-repositorio>
cd secturidir
```

### Paso 2: Configurar Variables de Entorno

1. Copiar `.env.example` a `.env` en backend:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Copiar `.env.example` a `.env` en frontend:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
3. Configurar en `backend/.env`:
   - `DATABASE_URL`: Cadena de conexión MySQL
   - `JWT_SECRET`: Clave secreta para JWT
   - Credenciales SMTP (o dejar `SIMULATE_EMAIL=true`)

### Paso 3: Configurar Base de Datos

1. Asegurarse de tener MySQL corriendo
2. Crear la base de datos:
   ```bash
   mysql -u root -e "CREATE DATABASE secturidir;"
   ```
3. Ejecutar migraciones de Prisma:
   ```bash
   cd backend
   npx prisma migrate dev
   ```
4. Seed de la base de datos (crea usuario admin):
   ```bash
   npx prisma db seed
   ```

### Paso 4: Instalar Dependencias

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Paso 5: Iniciar la Aplicación

```bash
# Terminal 1 - Backend
cd backend
npm run dev
# Servidor corriendo en http://localhost:5001

# Terminal 2 - Frontend
cd frontend
npm run dev
# Aplicación corriendo en http://localhost:5173
```

### Paso 6: Primer Acceso

1. Abrir navegador en `http://localhost:5173`
2. Iniciar sesión con credenciales de admin (creadas en el seed)
3. Configurar SMTP en `.env` para envío real de emails (opcional)

---

## Resultados y Outputs del Sistema

### Directorio de Contactos
- Base de datos completa de contactos institucionales
- Múltiples canales de comunicación por contacto (emails, teléfonos)
- Fotos, cargos, instituciones, fechas de cumpleaños

### Listas Organizadas
- Grupos segmentados de contactos
- Monitoreo de salud con semáforo (verde/amarillo/rojo)
- Códigos de nomenclatura automáticos
- Ciclos de verificación de 3 meses

### Campañas de Email
- Comunicaciones masivas con flujo de aprobación
- Resolución de duplicados
- Tracking de entrega (enviados/fallidos)
- Adjuntos soportados

### Gestión de Eventos
- Listas de invitados
- Tracking de confirmación (pendiente/confirmado/rechazado)
- Distribución de responsabilidades
- Métodos de contacto registrados

### Dashboard y Reportes
- Métricas de salud en tiempo real
- Alertas de listas vencidas
- Aprobaciones pendientes
- Widget de cumpleaños del día

### Emails de Cumpleaños
- Saludos personalizados automáticos
- Imágenes personalizadas
- Plantillas con placeholders

### Exportaciones
- Reportes en Excel (XLSX)
- Reportes en PDF
- Filtros por lista, búsqueda, etc.

### Auditoría Completa
- Modelo `ContactHistory` rastrea todos los cambios
- Registro de: valor anterior, valor nuevo, quién cambió, cuándo
- Trazabilidad completa de modificaciones

---

## Resumen del Flujo Completo

```
1. INSTALACIÓN
   ↓
2. CONFIGURACIÓN (env, DB, SMTP)
   ↓
3. ARRANQUE (Backend + Frontend)
   ↓
4. LOGIN (Autenticación JWT)
   ↓
5. GESTIÓN DE CONTACTOS (CRUD + Importación masiva)
   ↓
6. CREACIÓN DE LISTAS (Organización + Asignación de acceso)
   ↓
7. VERIFICACIÓN DE LISTAS (Ciclo de salud verde/amarillo/rojo)
   ↓
8. CREACIÓN DE CAMPAÑAS (Borrador → Aprobación → Envío)
   ↓
9. GESTIÓN DE EVENTOS (Invitados + Confirmaciones)
   ↓
10. MONITOREO (Dashboard + Recordatorios de salud)
    ↓
11. CUMPLEAÑOS (Detección + Envío de emails personalizados)
    ↓
12. EXPORTACIÓN (Excel/PDF de contactos, listas, campañas)
    ↓
13. AUDITORÍA (Historial completo de cambios en ContactHistory)
```
