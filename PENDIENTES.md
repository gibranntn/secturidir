# Pendientes de SECTURIDIR

Fecha de corte: 12 de agosto de 2026

## Enfoque actual

La base operativa principal ya esta construida. Lo que falta antes de pensar en produccion es:

- cerrar detalles funcionales del flujo de pre-eventos, confirmacion y QR
- validar el sistema con pruebas reales de punta a punta
- resolver decisiones de producto que todavia no estan cerradas
- aterrizar las plantillas finales de cumpleanos

## Pendientes activos antes de produccion

### 1. Flujo operativo de pre-eventos y eventos

Estado: casi cerrado, faltan validaciones reales

Ya existe:

- creacion de pre-eventos
- seleccion de listas y contactos individuales
- aprobacion con creacion automatica de evento
- reenvio individual de invitacion
- confirmacion por liga
- QR personal por invitado
- escaneo de acceso

Falta:

- validar punta a punta con casos reales que no se rompa ninguna transicion de estado
- confirmar si se necesita cancelacion formal de invitado o sustitucion
- revisar si hace falta alguna accion operativa extra en detalle de evento

### 2. Duplicados y seleccion de cargo

Estado: funcional, pero no totalmente cerrado

Ya existe:

- deteccion de duplicados por correo
- seleccion manual del registro/cargo correcto antes de aprobar o enviar

Falta:

- decidir si la deduplicacion tambien debe usar correos alternos del contacto
- decidir si la resolucion elegida debe guardarse para futuros envios
- decidir si hace falta una vista global de duplicados fuera del flujo de eventos

### 3. Confirmacion de asistencia e ingreso

Estado: funcional base completada

Ya existe:

- confirmacion desde liga publica
- visualizacion del QR en la invitacion
- escaneo y registro de asistencia
- proteccion para no volver a registrar como nueva entrada un QR ya atendido

Falta:

- validar el flujo completo con correo real y QR real
- decidir si se necesita bitacora visible de intentos de escaneo
- definir manejo operativo para invitados sin smartphone o sin correo

### 4. Remitentes y modos de envio de correo

Estado: parcial

Ya existe:

- remitente para invitaciones
- remitente para cumpleanos
- remitente para alertas

Falta:

- confirmar si funcionalmente deben quedarse dos modos o tres remitentes
- documentar claramente quien usa cada remitente
- probar credenciales SMTP reales por cada tipo
- confirmar fallback cuando falte configuracion especifica

### 5. Plantillas de cumpleanos con diseno final

Estado: pendiente

Ya existe:

- envio manual y automatico de cumpleanos
- configuracion admin de asunto y mensaje automatico

Falta:

- convertir los disenos finales a formato implementable
- decidir si la salida sera HTML, imagen generada o hibrida
- resolver la variante con foto sin recorte estandarizado
- definir fallback cuando no haya foto usable

### 6. Pruebas de punta a punta

Estado: pendiente final antes de produccion

Checklist sugerida para ejecutar y documentar:

- [ ] importacion de listas con contactos existentes
- [ ] duplicados en varias listas con distintos cargos
- [ ] aprobacion de pre-evento con creacion de evento
- [ ] envio real con liga y QR
- [ ] confirmacion desde correo
- [ ] escaneo y registro de asistencia el dia del evento
- [ ] reenvio individual de invitacion con correo real
- [ ] validacion con usuario no admin en flujo real
- [ ] validacion visual de mensajes de permiso en frontend
- [ ] validacion de remitentes SMTP reales por tipo de correo

### 7. Endurecimiento final para produccion

Estado: funcional base completada

Ya existe:

- rutas de pre-eventos protegidas con autenticacion y permisos
- creacion de pre-eventos usando el usuario autenticado como creador real
- cliente frontend conservando sesion ante errores 403 de permisos
- base local del frontend apuntando por defecto al backend en puerto 5001
- validacion por API de usuario no admin para ver eventos y pre-eventos
- bloqueo correcto por permiso al intentar agregar invitados sin MANAGE_EVENTS
- bloqueo correcto por permiso al intentar escanear sin acceso de escaneador
- mensajes visibles en frontend para rechazos de permiso y acciones exitosas

## Completado en base funcional

### Automatizacion de correos de cumpleanos

Estado: funcional base completada

- scheduler basico en backend
- configuracion persistente desde admin
- asunto y mensaje automatico configurables
- prueba manual inmediata
- proteccion contra reenvio automatico el mismo dia
- historial de corridas

Pendientes menores:

- advertencia mas clara de que la prueba puede enviar correos reales
- validar con SMTP real en ambiente operativo

### Automatizacion de alertas de salud de listas

Estado: funcional base completada

- scheduler basico en backend
- configuracion persistente desde admin
- prueba manual inmediata
- historial de corridas automaticas y manuales

Pendientes menores:

- advertencia mas clara de que la prueba puede enviar correos reales
- mostrar mas detalle de destinatarios y etapas
- validar con SMTP real en ambiente operativo

### Regla funcional de salud trimestral

Estado: funcional base completada

- regla centralizada para backend y frontend
- umbrales configurables desde admin
- ciclo formal configurable por dias
- dashboard y listas leyendo la misma regla

### Seguridad basica del flujo de pre-eventos

Estado: funcional base completada

- campañas ya no quedan expuestas sin login
- consulta, aprobacion, envio y detalle dependen de permisos
- la autoria se toma del usuario autenticado

### Validacion funcional local del flujo evento a asistencia

Estado: funcional base completada

- pre-evento de prueba creado localmente
- aprobacion con generacion automatica de evento validada
- consulta de evento validada por API
- invitacion publica validada por liga personal
- confirmacion de asistencia validada por liga
- escaneo de QR y registro de asistencia validados

## Resumen ejecutivo

Lo mas importante que falta antes de produccion es:

- correr pruebas reales de punta a punta
- cerrar decisiones finales de duplicados y operacion de eventos
- validar correos reales con SMTP operativo
- resolver las plantillas finales de cumpleanos
