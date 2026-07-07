# Arquitectura de Base de Datos

Este proyecto utiliza una arquitectura moderna y eficiente basada en **SQLite** gestionada a través de **Prisma ORM**.

## 🏗️ Stack Tecnológico

1.  **Motor de Base de Datos**: [SQLite](https://www.sqlite.org/index.html)
    *   Es una base de datos relacional ligera que vive en un solo archivo (`/backend/prisma/dev.db`).
    *   **Ventaja**: No requiere instalar servidores (como MySQL o PostgreSQL). Es portable y muy rápida para este tipo de aplicaciones.

2.  **ORM (Object-Relational Mapper)**: [Prisma](https://www.prisma.io/)
    *   Es la capa que conecta tu código TypeScript con la base de datos.
    *   Permite escribir consultas usando código (ej: `prisma.user.findMany()`) en lugar de SQL puro.
    *   Garantiza que los tipos de datos sean correctos automáticamente.

## 🔄 Flujo de Datos

```mermaid
graph TD
    A[Frontend (React)] -->|HTTP Request| B[Backend (Express API)]
    B -->|Llama a Servicios| C[Prisma Client]
    C -->|Consulta/Transacción| D[(SQLite DB File)]
    D -->|Datos| C
    C -->|Objetos TypeScript| B
    B -->|JSON Response| A
```

## 🗺️ Estructura del Esquema (`schema.prisma`)

El "mapa" de tu base de datos está definido en `/backend/prisma/schema.prisma`. Aquí están los modelos principales y cómo se relacionan:

### 1. Usuarios y Permisos
*   **User**: Administradores y usuarios del sistema.
    *   Tiene relación con **List** (es dueño de listas) y **EventGuest** (gestiona confirmaciones).

### 2. Contactos y Listas (El Core)
*   **Contact**: La entidad central. Contiene toda la información de las personas (nombre, email, cumpleaños, cargo).
    *   *Relación*: Un contacto puede estar en muchas listas.
*   **List**: Agrupaciones de contactos (ej: "Presidentes Municipales", "Prensa").
    *   *Relación*: Una lista tiene muchos contactos.
*   **ListMember**: Tabla intermedia que une Contactos con Listas. Permite que un contacto esté en varias listas sin duplicar su información.

### 3. Eventos y Campañas
*   **Event**: Eventos presenciales (fechas, nombres).
    *   *Relación*: Tiene muchos **EventGuest**.
*   **EventGuest**: Un contacto invitado a un evento.
    *   Maneja el estado (`CONFIRMED`, `PENDING`) y quién lo está gestionando (`assignedUser`).
*   **Campaign**: Envíos de correos masivos.
    *   Se conecta con Listas o Contactos específicos para saber a quién enviar.

## 📂 Archivos Clave

*   `prisma/schema.prisma`: El plano arquitectónico. Si cambias esto, cambias la estructura de la DB.
*   `prisma/dev.db`: **¡CUIDADO!** Este archivo ES tu base de datos. Si lo borras, pierdes los datos.
*   `prisma/migrations/`: El historial de cambios. Cada vez que modificas el esquema, se crea una migración aquí para mantener la integridad.

## 🚀 Ciclo de Desarrollo

Cuando necesitas hacer un cambio en la base de datos (ej: agregar campo "teléfono"):

1.  Modificas `schema.prisma`.
2.  Ejecutas `npx prisma migrate dev`.
3.  Prisma actualiza el archivo `dev.db` y genera el nuevo cliente TypeScript.
4.  Ya puedes usar el nuevo campo en tu código (`contact.telefono`).
