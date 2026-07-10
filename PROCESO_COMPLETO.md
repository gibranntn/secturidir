# SECTURIDIR - Proceso Completo Actualizado

## Qué es SECTURIDIR

SECTURIDIR es un CRM institucional pensado para administrar contactos de directorio, listas temáticas, pre-eventos, eventos, invitaciones por correo, confirmaciones de asistencia y control de acceso por QR.

La idea central del sistema es esta:

- Existe un solo contacto global por persona.
- Ese mismo contacto puede aparecer en muchas listas.
- Cada lista puede tener datos auxiliares propios de esa aparición.
- Al invitar a un evento no se deben mandar correos duplicados.
- Cada invitado debe tener un QR único por evento.
- El día del evento ese QR debe servir para registrar asistencia real.

---

## Principio Rector del Sistema

La regla más importante del proyecto es:

**una persona no debe existir duplicada como contacto global solo porque aparece en varias listas.**

Ejemplo:

- Libia puede estar en varias listas.
- Puede tener diferentes cargos o contextos por lista.
- Pero sigue siendo una sola persona en el sistema.

Por eso el sistema se divide en dos niveles:

### 1. Datos generales del contacto

Son los datos únicos y globales de la persona.

Estos datos viven en `Contact`.

Ejemplos:

- Foto
- Nombre
- Apellidos
- Título
- Correo principal
- Correos adicionales del contacto
- Celulares del contacto
- Teléfono de oficina
- Extensión
- Institución general
- Rubro
- Cumpleaños
- Inicio de periodo
- Fin de periodo

Si se cambia un dato general, **se actualiza el contacto completo** y por lo tanto ese cambio se refleja en todas las listas donde aparezca.

### 2. Datos auxiliares o específicos de la lista

Son datos que cambian dependiendo de la lista donde aparece esa persona.

Estos datos viven en `ListMember`.

Ejemplos:

- Cargo en esa lista
- Jerarquía personalizada dentro de esa lista
- Notas de saneamiento de esa lista
- Estado de verificación de esa aparición

Si se cambia un dato auxiliar, **solo cambia esa aparición dentro de esa lista** y no afecta a las demás listas.

---

## Cómo está modelada la información

## Contacto global

Un contacto global representa a una sola persona real.

Debe existir una sola vez.

Campos generales relevantes:

- `titulo`
- `nombres`
- `primerApellido`
- `segundoApellido`
- `cargo` general
- `institucion`
- `rubro`
- `email` principal
- correos adicionales
- celulares
- `telefonoOficina`
- `extension`
- `cumpleanos`
- `periodoInicio`
- `periodoFin`
- `photoUrl`

## Lista

Una lista representa un grupo de trabajo o clasificación.

Ejemplos:

- Secretarías de Turismo
- Diputados
- Alcaldes
- Gabinete ampliado

La lista sirve para:

- organizar contactos
- segmentar campañas
- asignar responsables
- llevar control de salud y saneamiento

## Miembro de lista

La unión entre un contacto global y una lista es `ListMember`.

Eso significa:

- una persona puede pertenecer a varias listas
- cada lista puede tener una versión contextual de esa persona
- no se crean varios contactos solo por pertenecer a varias listas

Ejemplo conceptual:

- Contacto global: Libia Dennise
- Lista A: aparece como Gobernadora
- Lista B: aparece como Invitada de Honor
- Lista C: aparece con una jerarquía especial

Sigue siendo el mismo contacto global, con distintas apariciones en listas.

---

## Llave principal y deduplicación

Hoy la lógica principal de deduplicación parte del correo.

## Regla práctica actual

- El correo principal es la referencia más fuerte para detectar si una persona ya existe.
- Al importar listas, el sistema intenta reutilizar el contacto ya existente en lugar de crear otro.
- Si la persona ya existe, se crea o actualiza su aparición dentro de la nueva lista.

## Riesgo importante

Si alguien cambia el correo llave manualmente, pueden pasar dos cosas:

- que el sistema piense que es una persona nueva
- que se rompa la relación esperada con el contacto anterior

## Recomendación funcional

La mejor práctica para este proyecto es:

- mantener un `correo principal`
- permitir correos secundarios
- no usar el cambio libre del correo principal como si fuera una identidad totalmente nueva sin validación

### Regla recomendada de negocio

Si cambia el correo principal:

1. el sistema debe conservar el historial
2. el correo anterior idealmente debe quedar guardado como secundario
3. no se debe crear un contacto nuevo automáticamente solo por ese cambio

Eso ayuda a no duplicar personas.

---

## Estructura real de las listas de origen

Las listas que se van a cargar vienen con una estructura tipo directorio extendido.

Ejemplo real:

- un titular principal
- datos de secretaria particular
- datos de asistente
- municipio
- estado
- fechas de inicio y fin

## Decisión funcional ya tomada

En este proyecto:

- el **titular sí es el contacto principal**
- secretaria particular y asistente **no son contactos globales independientes**
- son parte auxiliar o contextual del registro del titular

Eso significa que el sistema debe respetar el formato en que llegan las hojas, pero sin romper la unicidad del contacto principal.

---

## Regla de edición: cómo funciona en la práctica

## Editar desde Contactos

Cuando alguien entra a editar un contacto desde el módulo de contactos:

- se abre un modal completo
- aparecen todos los campos
- los datos generales editan el contacto global
- la foto es única y global

Esto afecta todas las listas donde exista ese contacto.

## Editar desde una lista

Cuando alguien sanea o edita un registro desde una lista:

- usa el mismo modal base
- ve todos los datos para tener contexto completo
- si cambia un dato general, se actualiza el contacto global
- si cambia un dato auxiliar, solo cambia esa lista

## Regla simple

- `general = se refleja en todo el sistema`
- `auxiliar = solo cambia esa lista`

---

## Importación de listas y comportamiento esperado

Flujo esperado por el usuario:

1. borrar datos de prueba
2. crear listas nuevas
3. subir un Excel por lista
4. después subir otra lista
5. si en la segunda lista ya viene una persona que estaba en la primera, el sistema no debe duplicarla

## Qué pasa cuando una persona ya existe en una lista nueva

Si el contacto ya existe globalmente:

- no se crea otro contacto
- se reutiliza el contacto existente
- se crea una nueva relación `ListMember` con la nueva lista
- se conservan los datos generales compartidos
- se guardan aparte los datos auxiliares específicos de la nueva lista

## Resultado esperado

- una sola persona en contactos
- muchas apariciones válidas en listas

---

## Reglas de teléfonos y correos

Después del ajuste funcional, la estructura correcta quedó así:

## Datos que pueden ser múltiples

- correo principal y correos adicionales
- celulares

## Datos que deben ser únicos por contacto

- teléfono de oficina
- extensión
- foto

## Implicación

No debe haber:

- una foto diferente por lista
- un teléfono fijo diferente por lista, salvo que se decida después como dato auxiliar

Hoy la recomendación funcional correcta es:

- **foto única por contacto**
- **teléfono de oficina único por contacto**
- **extensión única por contacto**

---

## Foto única del contacto

La foto quedó definida como un dato global.

## Qué significa

- si la persona está en 5 listas, siempre se ve la misma foto
- si alguien cambia la foto del contacto, cambia para todo el sistema
- la foto no depende de la lista ni del evento

Esto evita inconsistencias visuales y duplicación innecesaria.

---

## Salud y saneamiento de listas

Cada lista necesita mantenerse vigente.

El sistema contempla un flujo de saneamiento donde usuarios responsables revisan la información de sus listas.

## Qué se busca al sanear

- corregir datos generales del contacto
- corregir datos auxiliares de esa lista
- detectar si la persona sigue vigente
- dejar la lista en mejor estado

## Regla ya definida

Cuando en saneamiento se edita:

- un dato general: se actualiza en todas las listas
- un dato auxiliar: solo cambia en esa lista

---

## Campañas y nuevo nombre funcional

Antes se manejaba el concepto de `campaña`.

Ahora, a nivel funcional con el usuario, la recomendación es hablar de:

- **Pre-evento**
- **Evento**

## Por qué

Porque en la operación real:

- primero se prepara una invitación
- luego un admin la valida
- y hasta entonces se convierte en evento formal

Entonces:

- `campaña` internamente sigue existiendo a nivel técnico
- en la experiencia del usuario se maneja como `pre-evento`

---

## Flujo correcto de Pre-evento a Evento

## Paso 1. Creación del pre-evento

Un usuario crea un pre-evento con:

- asunto
- cuerpo del correo
- listas invitadas y/o contactos directos
- fecha del evento
- adjunto opcional

Estado inicial:

- `PENDING_APPROVAL`

## Paso 2. Revisión de duplicados

Antes de aprobar o enviar:

- se juntan contactos de listas y contactos directos
- se agrupan por correo normalizado
- si una persona aparece en varias listas, no debe salir duplicada para envío

## Paso 3. Resolución de duplicados

Si un mismo correo aparece varias veces:

- el sistema detecta excepciones
- muestra con qué cargo o lista aparece
- permite elegir cuál contexto usar para el envío

Esto es clave para tu caso porque quieres:

- un solo correo por persona
- pero saber con qué lista o cargo saldrá invitada

## Paso 4. Aprobación administrativa

Si todo está correcto, el admin aprueba.

Entonces:

- el pre-evento cambia a `APPROVED`
- si tiene fecha de evento, se crea el evento formal
- se generan los invitados del evento

---

## Cómo se evita mandar correos duplicados

Esta parte es central.

## Regla de envío

Para una invitación:

- si una persona está en varias listas
- pero comparte el mismo correo principal

entonces:

- solo se manda un correo
- solo se genera un invitado por evento
- pero se puede elegir el contexto correcto de envío

## Qué resuelve el sistema

- deduplicación por correo
- elección del cargo/lista que representará a esa persona en el envío
- bloqueo de aprobación si hay duplicados sin resolver

## Resultado

No se envían correos duplicados al mismo destinatario para el mismo pre-evento/evento.

---

## Invitados del evento

Cuando un pre-evento se aprueba y se convierte en evento:

- se crea el `Event`
- se crean los `EventGuest`

Cada `EventGuest` representa:

- un contacto invitado
- para un evento específico
- con su propio estado de seguimiento
- con su QR único

## Estados del invitado

El sistema ya contempla estos estados:

- `PENDING`
- `CONFIRMED`
- `DECLINED`
- `NO_RESPONSE`
- `CALLBACK`
- `ATTENDED`

## Datos de seguimiento del invitado

Además del estado, el sistema guarda:

- si ya fue contactado
- fecha del último contacto
- fecha de confirmación
- fecha de rechazo
- fecha de asistencia
- método de confirmación
- comentarios
- historial de movimientos

---

## Distribución de invitados entre usuarios

Una vez creado el evento:

- se pueden distribuir invitados entre usuarios
- cada usuario da seguimiento telefónico o por gestión directa

## Qué puede hacer el usuario asignado

- ver a quién le toca contactar
- registrar comentarios
- cambiar el estado
- marcar si ya habló con la persona
- dejar notas

## Confirmación por teléfono

Cuando un usuario llama:

- puede registrar si confirmó
- si no asistirá
- si hay que llamar después
- si no respondió

Todo queda guardado.

---

## Confirmación por liga personal

Además de la confirmación manual por teléfono, el invitado puede confirmar solo.

## Cómo funciona

En el correo de invitación va:

- una liga personal
- un QR personal del evento

Desde la liga personal el invitado puede:

- confirmar asistencia
- rechazar asistencia

## Regla funcional importante

Si el invitado ya confirmó desde su propia liga:

- en el módulo de seguimiento ya no debe aparecer como pendiente de confirmar
- debe verse como confirmado o rechazado

Así los usuarios no duplican trabajo.

---

## QR único por evento

Cada invitado tiene un `qrToken` único por evento.

Eso significa:

- la misma persona puede tener distintos QR en distintos eventos
- dentro de un mismo evento no debe compartir QR con nadie

## Qué contiene funcionalmente

El QR lleva a una invitación personal o sirve como token único de acceso para ese evento.

---

## Correo de invitación institucional

El correo ya quedó planteado con lógica institucional:

- saludo formal
- nombre del evento
- fecha y hora del evento
- cargo e institución del invitado
- enlace personal
- QR
- bloque claro para confirmar

## Reglas del correo

- es uno por destinatario deduplicado
- usa el contexto resuelto de lista/cargo
- puede incluir adjunto
- el QR se genera internamente

---

## Lectura del QR el día del evento

El día del evento debe existir operación ágil desde celular.

## Cómo funciona

- el admin define qué usuarios pueden escanear en ese evento
- uno o varios escaneadores pueden asistir al evento
- esos usuarios tienen acceso a la vista de escaneo

## Flujo del escaneo

1. el invitado llega con su QR
2. el escaneador lo lee desde su celular
3. el sistema muestra:
   - nombre
   - datos
   - foto
   - estado actual
4. el escaneador valida visualmente que sí sea la persona
5. da acceso
6. el sistema registra fecha y hora de asistencia

## Regla importante

No es solo escanear y ya.

Se debe ver la persona y confirmar visualmente antes de dar acceso.

---

## Si alguien no confirmó pero sí llegó

Ya quedó definida la regla operativa:

- si la persona llega
- trae su QR
- o se valida como invitado correcto

entonces puede entrar y marcarse como `ATTENDED`.

Es decir:

- confirmar asistencia y asistir no son exactamente lo mismo
- lo que manda el día del evento es el registro real de entrada

---

## Historial y trazabilidad

El sistema ya va orientado a guardar trazabilidad de cambios importantes.

## En contactos

Debe quedar registrado:

- quién cambió datos
- qué cambió
- cuándo cambió

## En invitados de evento

Debe quedar historial de:

- contacto realizado
- confirmación
- rechazo
- asistencia
- comentarios
- usuario que hizo el movimiento

Esto ayuda para control, auditoría y seguimiento real.

---

## Filtros y operación del evento

En la vista del evento ya se contemplan filtros funcionales para trabajar mejor:

- ver todos
- ver solo mis asignados
- ver pendientes
- ver confirmados
- ver no asistirán
- ver asistieron
- ver sin respuesta
- ver llamar después

Esto sirve para:

- seguimiento telefónico
- operación del evento
- exportación limpia

---

## Exportaciones

La operación necesita poder sacar reportes rápidos.

Por eso el evento y otros módulos deben permitir exportar lo filtrado en:

- Excel
- PDF

Idealmente exportando solo lo que se está viendo en pantalla.

---

## Cumpleaños

El sistema también sirve para felicitaciones de cumpleaños.

## Regla clave

Aunque una persona esté en varias listas, no se le debe felicitar dos veces el mismo día por duplicación del contacto.

Entonces:

- se detecta el cumpleaños por el contacto global
- se deduplica por contacto/correo
- se envía un solo mensaje por persona

---

## Flujo operativo completo recomendado

## Fase 1. Limpiar y arrancar bien

1. borrar datos de prueba
2. crear listas reales
3. revisar encabezados de importación
4. confirmar reglas de deduplicación por correo

## Fase 2. Cargar listas

1. subir Excel de la primera lista
2. crear contactos globales nuevos cuando no existan
3. crear relaciones `ListMember`
4. subir la segunda lista
5. si una persona ya existía, reutilizar contacto global
6. crear solo la nueva aparición en lista

## Fase 3. Sanear

1. usuario entra a su lista
2. corrige datos
3. si edita general, impacta todo
4. si edita auxiliar, impacta solo esa lista

## Fase 4. Preparar invitación

1. crear pre-evento
2. seleccionar listas y/o contactos
3. detectar duplicados
4. resolver con qué cargo/lista se invitará
5. aprobar por admin

## Fase 5. Convertir a evento

1. crear invitados únicos
2. generar QR único por evento
3. distribuir invitados entre usuarios

## Fase 6. Confirmaciones

1. usuarios llaman o dan seguimiento
2. registran comentarios
3. invitado también puede confirmar desde la liga del correo
4. el estado se actualiza sin duplicar trabajo

## Fase 7. Día del evento

1. admin define escaneadores
2. escaneadores leen QR desde celular
3. validan foto y datos
4. dan acceso
5. se marca asistencia real

## Fase 8. Reporte final

1. exportar confirmados
2. exportar asistentes
3. revisar no respuesta
4. conservar historial para futuros eventos

---

## Recomendaciones de negocio para que el sistema se mantenga sano

## 1. No crear contactos manualmente duplicados

Siempre intentar buscar primero por correo principal antes de crear uno nuevo.

## 2. No usar la lista como si fuera el contacto

La lista es contexto.
La persona vive en el contacto global.

## 3. Cuidar el cambio de correo principal

Cambiar correo principal sin control puede generar duplicados lógicos.

Lo ideal es:

- guardar histórico
- mover el correo anterior como secundario
- no crear otro contacto

## 4. Mantener clara la frontera entre general y auxiliar

Si algo representa a la persona, es general.
Si algo representa su aparición en una lista, es auxiliar.

## 5. Un solo QR por invitado por evento

Nunca reciclar el mismo QR entre eventos.

## 6. Una sola foto por contacto

Eso evita inconsistencias visuales y errores de validación.

---

## Resumen ejecutivo

SECTURIDIR debe trabajar así:

- una persona = un contacto global
- una persona puede estar en muchas listas
- cada lista guarda contexto propio
- editar general impacta todo
- editar auxiliar impacta solo esa lista
- no se envían correos duplicados
- cada evento genera invitado único y QR único
- la confirmación puede venir por usuario o por liga personal
- la asistencia real se valida con escaneo QR y revisión visual

Ese es el modelo correcto para que tengas control real de:

- cuántos contactos únicos tienes
- en cuántas listas aparece cada persona
- quién confirmó
- quién asistió
- qué usuario dio seguimiento
- y cómo evitar duplicados operativos en correos, listas y eventos
