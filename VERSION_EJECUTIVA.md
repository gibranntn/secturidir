# SECTURIDIR - Versión Ejecutiva

## Qué resuelve el sistema

SECTURIDIR es un CRM institucional para:

- concentrar contactos de directorio
- organizarlos en listas
- evitar duplicados
- enviar felicitaciones de cumpleaños
- invitar personas a eventos por correo
- confirmar asistencia
- generar un QR único por invitado
- registrar asistencia real el día del evento

---

## Problema que resuelve

En la operación real una misma persona puede aparecer en muchas listas.

Ejemplo:

- una gobernadora
- un secretario
- un diputado

pueden estar repetidos en varias listas por razones válidas.

El problema no es que aparezcan en varias listas.

El problema sería:

- tenerlos duplicados como contacto
- mandarles dos o tres correos iguales
- perder control de cuál información es global y cuál solo pertenece a una lista

SECTURIDIR resuelve justo eso.

---

## Regla principal del sistema

**Una persona debe existir una sola vez como contacto global, aunque aparezca en muchas listas.**

Esto significa:

- un contacto global único
- múltiples apariciones en listas
- sin duplicar la persona

---

## Cómo se divide la información

## 1. Datos generales

Son datos de la persona y aplican para todo el sistema.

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

Si alguien cambia un dato general, se actualiza en todas las listas donde aparezca esa persona.

## 2. Datos auxiliares por lista

Son datos que solo aplican en una lista específica.

Ejemplos:

- cargo en esa lista
- jerarquía en esa lista
- notas de saneamiento

Si alguien cambia un dato auxiliar, solo cambia esa lista.

---

## Regla de edición

El sistema opera así:

- editar general = impacta todo el contacto
- editar auxiliar = impacta solo la lista

Esto permite sanear listas sin romper la estructura global.

---

## Importación de listas

El flujo correcto es:

1. crear listas
2. subir un Excel por lista
3. si una persona ya existía por correo, no se crea otra
4. solo se agrega esa persona a la nueva lista

Resultado:

- una sola persona en contactos
- varias apariciones válidas en listas

---

## Estructura real de origen

Las hojas llegan con información como:

- titular
- secretaria particular
- asistente
- municipio
- estado
- fechas de periodo

La decisión funcional es:

- el titular sí es el contacto principal
- secretaria y asistente no son contactos globales separados
- son parte del contexto del titular

---

## Foto y datos únicos

La foto es única por contacto.

También se maneja como dato general:

- teléfono de oficina
- extensión

En cambio sí puede haber varios:

- correos
- celulares

---

## Pre-evento y evento

Para operación, el sistema se entiende mejor así:

- `Pre-evento`: preparación de invitación
- `Evento`: cuando ya fue aprobado

Flujo:

1. usuario crea pre-evento
2. selecciona listas y/o contactos
3. sistema detecta duplicados
4. admin aprueba
5. el pre-evento se convierte en evento

---

## Cómo se evitan correos duplicados

Si una persona aparece en varias listas pero tiene el mismo correo:

- solo recibe un correo
- solo se genera una invitación por evento

Pero el sistema sí puede mostrar:

- en qué listas apareció
- con qué cargos apareció

para elegir con qué contexto se le enviará.

---

## Confirmaciones

La asistencia se puede confirmar de dos maneras:

## 1. Confirmación interna

Un usuario del sistema llama o da seguimiento y registra:

- confirmado
- no asistirá
- sin respuesta
- llamar después
- comentarios

## 2. Confirmación del invitado

El invitado recibe un correo con:

- su liga personal
- su QR personal

Desde esa liga puede confirmar o rechazar su asistencia.

Si ya confirmó ahí, el sistema ya no debe tratarlo como pendiente.

---

## QR y acceso el día del evento

Cada invitado tiene un QR único por evento.

El día del evento:

1. usuarios autorizados escanean el QR desde celular
2. el sistema muestra nombre, datos y foto
3. el escaneador valida visualmente
4. se registra la asistencia real

Esto da control rápido y ordenado en acceso.

---

## Qué control real le da a la operación

Con este modelo se puede saber:

- cuántos contactos únicos existen
- en cuántas listas aparece cada persona
- quién confirmó
- quién no asistirá
- quién asistió
- quién dio seguimiento
- qué cambios fueron globales y cuáles solo de lista

---

## Beneficio principal

SECTURIDIR evita el caos típico de directorios institucionales:

- contactos duplicados
- listas incongruentes
- correos repetidos
- fotos distintas de la misma persona
- falta de control en confirmaciones
- falta de control de acceso en eventos

Y lo sustituye por un modelo claro:

- una persona, un contacto global
- muchas listas, sin duplicar identidad
- una invitación por evento
- un QR por invitado
- una asistencia real validada

---

## Resumen ejecutivo final

SECTURIDIR está diseñado para que una institución pueda trabajar directorios, invitaciones y eventos con orden real.

La lógica correcta del sistema es:

- contacto único por persona
- múltiples listas por contexto
- datos generales globales
- datos auxiliares por lista
- no duplicar correos
- confirmar asistencia por llamada o por liga
- validar entrada con QR único

Ese es el modelo que mejor protege la calidad de datos y la operación diaria.
