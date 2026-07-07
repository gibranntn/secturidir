# Guía de Migración y Despliegue (Mac → Windows/WAMP)

Esta guía detalla cómo mover tu proyecto de desarrollo en Mac a un entorno de producción en Windows (usando WAMP para la base de datos).

## 🚨 Conceptos Clave

1.  **Tecnología**: Tu proyecto usa **Node.js** (Backend) y **React** (Frontend).
    *   No depende de Apache ni PHP (que son el núcleo de WAMP).
    *   Sin embargo, **WAMP incluye MySQL**, que es lo que nos interesa si quieres usar **phpMyAdmin**.

2.  **Base de Datos**:
    *   Actualmente usas **SQLite** (archivo local).
    *   **phpMyAdmin** SOLO funciona con **MySQL/MariaDB**.
    *   **Decisión**: Para usar phpMyAdmin, debemos migrar de SQLite a MySQL.

---

## 🛠️ Paso 1: Preparar Entorno en Windows

Antes de copiar los archivos, necesitas instalar en Windows:

1.  **Node.js LTS**: Descargar e instalar desde [nodejs.org](https://nodejs.org/).
2.  **Git for Windows**: (Opcional, recomendado).
3.  **WAMP Server** (o XAMPP):
    *   Inícialo y asegúrate de que MySQL esté corriendo.
    *   Entra a **phpMyAdmin** (usualmente `http://localhost/phpmyadmin`).
    *   Crea una nueva base de datos llamada `crm_turismo`.

---

## 📦 Paso 2: Copiar Archivos

1.  Copia toda la carpeta del proyecto `listas full` de Mac a Windows.
2.  **IMPORTANTE**: Borra las carpetas `node_modules` dentro de `backend` y `frontend` antes o después de copiar. (Las dependencias de Mac no siempre funcionan en Windows, es mejor reinstalar).
    *   `listas full/backend/node_modules` 🗑️
    *   `listas full/frontend/node_modules` 🗑️

3.  En Windows, abre una terminal (PowerShell o CMD) en la carpeta del proyecto y reinstala:
    ```bash
    cd backend
    npm install

    cd ../frontend
    npm install
    ```

---

## 🗄️ Paso 3: Migrar Base de Datos (SQLite → MySQL)

Para usar **phpMyAdmin**, necesitamos cambiar el motor de base de datos.

1.  Editar `/backend/prisma/schema.prisma`:
    ```prisma
    // Cambiar esto:
    // datasource db {
    //   provider = "sqlite"
    //   url      = env("DATABASE_URL")
    // }

    // Por esto:
    datasource db {
      provider = "mysql"
      url      = env("DATABASE_URL")
    }
    ```

2.  Editar `/backend/.env`:
    ```env
    # Comentar la línea de SQLite
    # DATABASE_URL="file:./dev.db"

    # Agregar conexión a MySQL (WAMP suele usar user: root, pass: vacío)
    DATABASE_URL="mysql://root:@localhost:3306/crm_turismo"
    ```

3.  Ejecutar la migración inicial:
    ```bash
    cd backend
    npx prisma migrate dev --name init_mysql
    ```
    *Esto creará todas las tablas en tu MySQL local.*

4.  **¿Y los datos?**
    *   Al cambiar de motor, los datos de `dev.db` **NO** se pasan automáticamente.
    *   Opción A (Recomendada): Empezar limpio y volver a crear el usuario admin.
        ```bash
        npx prisma db seed
        ```
    *   Opción B (Avanzada): Exportar datos de SQLite a SQL e importar en MySQL (puede ser complejo por diferencias de sintaxis).

---

## 🐬 Paso 4: Conectar DBeaver

1.  Abre DBeaver.
2.  Nueva Conexión → **MySQL**.
3.  Host: `localhost`, Port: `3306`.
4.  Database: `crm_turismo`.
5.  User: `root`, Password: (vacío, o el que hayas puesto en WAMP).
6.  ¡Listo! Ahora verás lo mismo que en phpMyAdmin.

---

## 🚀 Paso 5: Preparar para Producción

### Frontend (React)
El servidor de desarrollo (`npm run dev`) no es para producción. Debemos "construir" el sitio.

1.  Generar build:
    ```bash
    cd frontend
    npm run build
    ```
2.  Esto crea una carpeta `dist`.
3.  Para servirlo en producción, puedes usar `serve`:
    ```bash
    npm install -g serve
    serve -s dist -l 5173
    ```

### Backend (Node)
1.  Compilar TypeScript a JavaScript:
    ```bash
    cd backend
    npm run build
    ```
2.  Esto crea una carpeta `dist`.
3.  Ejecutar en producción:
    ```bash
    node dist/index.js
    ```
    *(Asegúrate de copiar el archivo `.env` y la carpeta `prisma` a producción también).*

### Process Manager (PM2)
En producción (Windows), no quieres tener terminales abiertas. Usa PM2 para mantener el backend vivo:
```bash
npm install -g pm2
pm2 start dist/index.js --name "crm-backend"
```
