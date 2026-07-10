# SECTURIDIR - Manual Operativo

## Objetivo de este manual

Este manual sirve para que el equipo use SECTURIDIR de forma correcta en la operación diaria.

La meta es trabajar:

- sin duplicar contactos
- sin romper listas
- sin mandar correos duplicados
- con control claro de confirmaciones
- con acceso ágil por QR el día del evento

---

## Regla más importante antes de empezar

**Una persona debe existir una sola vez como contacto global, aunque aparezca en varias listas.**

Por eso siempre hay que distinguir:

- datos generales del contacto
- datos auxiliares de la lista

---

## Qué es dato general

Dato general es todo lo que pertenece a la persona.

Ejemplos:

- nombre
- apellidos
- foto
- correo principal
- correos adicionales
- celulares
- teléfono de oficina
- extensión
- institución
- cumpleaños
- periodo de inicio
- periodo de fin

Si un usuario edita un dato general, el cambio impacta en todas las listas donde aparezca esa persona.

---

## Qué es dato auxiliar

Dato auxiliar es todo lo que solo corresponde a una lista específica.

Ejemplos:

- cargo en esa lista
- jerarquía en esa lista
- notas de saneamiento

Si un usuario edita un dato auxiliar, solo cambia esa lista.

---

## Módulo de Contactos

## Para qué sirve

Sirve para administrar la base global de personas.

Aquí vive la persona real, no la lista.

## Cuándo usarlo

Usarlo cuando se necesite:

- crear un contacto manualmente
- corregir datos generales
- actualizar foto
- revisar correos o teléfonos

## Qué cuidar

Antes de crear un contacto nuevo:

1. buscarlo por correo
2. revisar si ya existe
3. si ya existe, no volverlo a crear

## Regla operativa

Si la persona ya existe, se reutiliza ese contacto.

---

## Módulo de Listas

## Para qué sirve

Sirve para agrupar contactos por tema, sector, institución o función.

Ejemplos:

- Secretarías de Turismo
- Alcaldes
- Diputados
- Delegaciones

## Qué hace una lista

Una lista no crea una persona nueva.

Solo relaciona a una persona ya existente con un contexto específico.

## Cuándo usarlo

Usarlo cuando se necesite:

- crear una nueva lista
- cargar una hoja de directorio
- sanear información
- revisar salud de la lista

---

## Cómo cargar listas correctamente

## Paso 1. Crear la lista

Primero se crea la lista con su nombre correcto.

## Paso 2. Subir el Excel de esa lista

Se importa la hoja completa.

## Paso 3. Qué hace el sistema

Por cada registro:

- si la persona no existe, crea el contacto global
- si la persona ya existe, reutiliza el contacto
- crea o actualiza la relación de esa persona con la lista

## Resultado correcto

- una sola persona en contactos
- varias apariciones de esa persona en listas si aplica

---

## Cómo interpretar hojas con titular, secretaria y asistente

Cuando llegue una hoja con estructura como:

- titular
- secretaria particular
- asistente

la regla operativa es:

- el titular es el contacto principal
- secretaria y asistente no se manejan como contactos globales separados en este flujo
- forman parte del contexto del titular según la estructura definida del sistema

Esto evita inflar contactos innecesarios.

---

## Cómo sanear una lista

Sanear una lista significa revisar y corregir sus registros.

## Qué debe hacer el usuario

1. entrar a la lista asignada
2. abrir el registro a corregir
3. revisar todos los campos del modal
4. decidir si el cambio es general o auxiliar

## Si el cambio es general

Ejemplos:

- nombre
- foto
- correo principal
- celular
- institución

Entonces se actualiza el contacto global y se refleja en todas las listas.

## Si el cambio es auxiliar

Ejemplos:

- cargo de esa lista
- nota interna de esa lista

Entonces solo cambia esa lista.

---

## Regla de fotos

La foto es única por contacto.

Eso significa:

- no debe haber una foto diferente por lista
- si se cambia la foto en contactos, cambia en todas partes

---

## Regla de teléfonos y correos

## Se permiten múltiples

- correos
- celulares

## Se manejan únicos por contacto

- teléfono de oficina
- extensión
- foto

---

## Módulo de Pre-eventos

## Para qué sirve

Sirve para preparar una invitación antes de que se convierta en evento formal.

## Flujo del usuario

1. crear pre-evento
2. capturar asunto
3. capturar cuerpo del correo
4. elegir listas y/o contactos
5. guardar

## Qué pasa después

El pre-evento queda pendiente de aprobación.

---

## Cómo se manejan duplicados en pre-eventos

Si una misma persona aparece en varias listas:

- no debe recibir varios correos
- el sistema agrupa por correo

Si detecta duplicados:

- muestra excepciones
- permite elegir con qué cargo o contexto se enviará

## Regla operativa

No aprobar ni enviar un pre-evento si hay duplicados sin resolver.

---

## Aprobación del pre-evento

Cuando el admin aprueba:

- el pre-evento se valida
- si tiene fecha, se crea el evento
- se crean invitados únicos del evento

---

## Módulo de Eventos

## Para qué sirve

Sirve para trabajar la asistencia real de un evento.

Aquí se administra:

- lista final de invitados
- seguimiento de confirmaciones
- distribución entre usuarios
- QR
- escaneo de asistencia

---

## Cómo se agregan invitados a un evento

Los invitados pueden venir de:

- listas
- contactos directos

El sistema debe:

- deduplicar por correo
- dejar un solo invitado por persona en ese evento

---

## Distribución de invitados

El admin puede distribuir invitados entre usuarios.

Esto sirve para que cada usuario sepa a quién contactar.

## Qué hace el usuario asignado

Puede:

- revisar sus invitados
- marcar seguimiento
- capturar comentarios
- registrar confirmación o rechazo

---

## Estados de invitados

Los estados operativos son:

- `PENDING`
- `CONFIRMED`
- `DECLINED`
- `NO_RESPONSE`
- `CALLBACK`
- `ATTENDED`

## Cómo usarlos

- `PENDING`: todavía no se confirma
- `CONFIRMED`: sí asistirá
- `DECLINED`: no asistirá
- `NO_RESPONSE`: no respondió
- `CALLBACK`: llamar después
- `ATTENDED`: sí llegó físicamente al evento

---

## Confirmación por llamada

Cuando el usuario hable con el invitado:

1. abrir el invitado
2. registrar resultado
3. marcar método de confirmación
4. guardar comentario

Todo debe quedar documentado.

---

## Confirmación por correo

El invitado puede confirmar desde su liga personal.

## Qué recibe el invitado

- correo institucional
- liga personal
- QR del evento

## Qué puede hacer desde la liga

- confirmar asistencia
- rechazar asistencia

## Regla operativa

Si el invitado ya confirmó por su liga, ya no debe tratarse como pendiente.

---

## Correo de invitación

El correo debe salir:

- sin duplicados
- con tono institucional
- con fecha y hora del evento
- con su enlace personal
- con su QR

## Qué cuidar

Antes de enviar:

1. revisar destinatarios
2. revisar duplicados resueltos
3. revisar asunto
4. revisar cuerpo

---

## Uso del QR

Cada invitado tiene un QR único por evento.

Ese QR no debe compartirse entre eventos.

## Para qué sirve

- identificar al invitado
- confirmar asistencia
- registrar entrada el día del evento

---

## Escaneo el día del evento

## Antes del evento

El admin debe definir qué usuarios pueden escanear.

## Durante el evento

El escaneador:

1. abre el módulo de escaneo
2. lee el QR desde celular
3. revisa que aparezcan nombre, datos y foto
4. valida visualmente a la persona
5. da acceso

## Resultado

El sistema registra hora y fecha de asistencia.

---

## Si una persona llega sin haber confirmado

Si el invitado no confirmó antes pero sí llegó:

- se puede permitir el acceso
- se marca como `ATTENDED`

La asistencia real del evento es el dato final más importante.

---

## Filtros dentro del evento

Para trabajar mejor, el equipo puede revisar:

- todos
- solo mis asignados
- pendientes
- confirmados
- no asistirán
- asistieron
- sin respuesta
- llamar después

Esto ayuda a ordenar el seguimiento.

---

## Exportaciones

Se recomienda exportar según necesidad:

- Excel
- PDF

Idealmente después de aplicar filtros para sacar listas operativas reales.

---

## Cumpleaños

El sistema también permite enviar felicitaciones.

## Regla clave

Aunque una persona esté en varias listas:

- solo debe recibir una felicitación

porque la persona es un contacto global único.

---

## Buenas prácticas para el equipo

## 1. Buscar antes de crear

Siempre revisar si la persona ya existe.

## 2. No duplicar por lista

La lista no reemplaza al contacto.

## 3. Pensar antes de editar

Antes de guardar, confirmar:

- esto es general
- o esto es auxiliar

## 4. Resolver duplicados antes de enviar

No mandar invitaciones si hay conflicto de contexto.

## 5. Validar visualmente en el acceso

No confiar solo en el QR.

También revisar foto y nombre.

---

## Resumen de trabajo diario

### Para cargar directorios

1. crear lista
2. importar archivo
3. revisar resultados
4. sanear si hace falta

### Para corregir información

1. abrir registro
2. decidir si el cambio es general o auxiliar
3. guardar

### Para invitar a un evento

1. crear pre-evento
2. seleccionar listas/contactos
3. revisar duplicados
4. aprobar
5. enviar

### Para confirmar asistencia

1. distribuir invitados
2. dar seguimiento
3. guardar comentarios
4. actualizar estados

### Para el día del evento

1. habilitar escaneadores
2. escanear QR
3. validar identidad
4. registrar asistencia

---

## Cierre

Si el equipo sigue estas reglas, SECTURIDIR se mantiene ordenado y útil.

La lógica correcta siempre es:

- una persona = un contacto global
- varias listas = varios contextos
- una invitación por evento
- un QR por invitado
- una asistencia real registrada
