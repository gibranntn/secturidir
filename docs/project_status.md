# Sistema de Cumpleaños - Versión Manual

## Backend
- [x] Crear `BirthdayService.ts` con lógica para obtener cumpleaños del día
- [x] Crear endpoint `GET /api/birthdays/today` para consultar cumpleaños
- [x] Crear endpoint `POST /api/birthdays/send` para enviar correos con imagen
- [x] Crear template HTML para el correo de cumpleaños
- [x] Configurar multer para subir imágenes
- [x] Registrar rutas en `index.ts`
- [x] Instalar dependencias (nodemailer, multer)

## Frontend
- [x] Crear widget "Cumpleaños de Hoy" en Dashboard
- [x] Crear modal para subir imagen y enviar correos
- [x] Mostrar lista de personas que cumplen años
- [x] Preview de la imagen antes de enviar
- [x] Botón "Enviar Saludos"
- [x] Feedback de éxito/error
- [x] Integrar BirthdayWidget en Dashboard

## Configuración
- [ ] Configurar credenciales SMTP en `.env`
- [ ] Probar envío de correos

## Testing
- [ ] Agregar contactos de prueba con cumpleaños de hoy
- [ ] Probar consulta de cumpleaños
- [ ] Probar subida de imagen
- [ ] Probar envío de correos
