# Configuración SMTP para Correos de Cumpleaños

Para que el sistema pueda enviar correos de cumpleaños, necesitas configurar tus credenciales SMTP.

## Archivo `.env`

Agrega estas variables al archivo `/backend/.env`:

```env
# SMTP Configuration for Email Sending
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu-email@gmail.com
SMTP_PASS=tu-contraseña-de-aplicación
SMTP_FROM="CRM Turismo <tu-email@gmail.com>"
```

## Configuración por Proveedor

### Gmail

1. **Host:** `smtp.gmail.com`
2. **Port:** `587`
3. **Secure:** `false`
4. **Contraseña de aplicación:**
   - Ve a tu cuenta de Google → Seguridad
   - Activa "Verificación en 2 pasos"
   - Ve a "Contraseñas de aplicaciones"
   - Genera una nueva para "Correo"
   - Usa esa contraseña en `SMTP_PASS`

**Ejemplo:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=turismo@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_FROM="Sistema CRM <turismo@gmail.com>"
```

### Outlook/Hotmail

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu-email@outlook.com
SMTP_PASS=tu-contraseña
SMTP_FROM="CRM Turismo <tu-email@outlook.com>"
```

### Office 365

```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu-email@tudominio.com
SMTP_PASS=tu-contraseña
SMTP_FROM="CRM Turismo <tu-email@tudominio.com>"
```

### SendGrid (Recomendado para producción)

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=TU_API_KEY_DE_SENDGRID
SMTP_FROM="CRM Turismo <noreply@tudominio.com>"
```

## Pasos Después de Configurar

1. **Edita el archivo `.env`** en `/backend/.env` con tus credenciales
2. **Reinicia el servidor backend:**
   ```bash
   cd backend
   npm run dev
   ```
3. **Prueba el envío** desde el Dashboard

## Cómo Probar

### 1. Agregar Contacto de Prueba

Ve a **Contactos** → **Nuevo Contacto** y agrega uno con:
- Nombre: Tu Nombre
- Email: Tu email personal
- Cumpleaños: **Fecha de hoy**

### 2. Ver en Dashboard

Recarga el Dashboard y deberías ver el widget "Cumpleaños de Hoy" con tu contacto.

### 3. Enviar Correo

1. Click en **"Enviar Saludos"**
2. Opcionalmente, sube una imagen de felicitación
3. Click en **"Enviar Correos"**
4. Revisa tu bandeja de entrada

## Solución de Problemas

### Error: "Authentication failed"
- Verifica que el usuario y contraseña sean correctos
- Si usas Gmail, asegúrate de usar una "Contraseña de aplicación"
- Verifica que la verificación en 2 pasos esté activada

### Error: "Connection timeout"
- Verifica el SMTP_HOST y SMTP_PORT
- Revisa que tu firewall no bloquee el puerto 587

### Error: "Self-signed certificate"
- Intenta cambiar `SMTP_SECURE=true` y `SMTP_PORT=465`
- O agrega esta opción al transporter en `/backend/src/utils/email.ts`:
  ```typescript
  tls: {
    rejectUnauthorized: false
  }
  ```

## Seguridad

> [!WARNING]
> **Nunca subas el archivo `.env` a GitHub o repositorios públicos.**
> 
> El archivo `.gitignore` ya está configurado para ignorar `.env`, pero verifica siempre antes de hacer commit.

## Contacto de Soporte

Si tienes problemas con la configuración SMTP, contacta al administrador del sistema.
