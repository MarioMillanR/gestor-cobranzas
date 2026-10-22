# Propuesta · cargues de cartera y de asignación (2026-10-22)

Estado: **propuesta para revisión de Mario. No se programa sin su aprobación.**
Origen: pedido de Mario del 2026-10-22 (ver `acuerdos-y-pagos-requerimiento-2026-10-22.md`, sección 4).

## Lo que existe hoy

- **Dirección → Cartera → pestaña Base maestra:**
  - Descarga la base con la estructura del cliente (150 columnas).
  - Carga novedades en CSV o Excel con un reporte antes de aplicar.
  - Solo actualiza obligaciones que ya existen, cruzando por No. Operación. Las que no encuentra solo se reportan.
- **Dirección → Reparto a casas:**
  - Propuesta de reparto con regla: insolvencias a la casa jurídica, saldos altos al equipo interno, lo que tiene
    acuerdo se queda con quien lo logró y el resto por participación. El reparto se aplica sobre esa propuesta.
  - Reasignación masiva de un asesor a otro (incapacidad, vacaciones, retiro).
- **Coordinador → Asignación de asesores:** reparte la cartera de su casa entre sus asesores, equilibrando el saldo.
- **Historial de asignación:** `S.asigHist` guarda quién tenía cada obligación, desde y hasta cuándo, el motivo y
  quién la movió.

## Propuesta

### A. Cargue de cartera nueva (dirección)

- **Dónde:** en la misma pestaña Base maestra, un segundo tipo de cargue, "Cartera nueva", junto al de
  "Novedades".
- **Formato:** la misma estructura del archivo del cliente, en CSV o Excel.
- **Reporte antes de aplicar** (como el de novedades):
  - obligaciones nuevas (cantidad y saldo);
  - titulares nuevos;
  - obligaciones que ya existen, que pasan al flujo de novedades y no se duplican;
  - errores, como faltar un dato obligatorio o tener un saldo o una fecha inválidos.
- **Al aplicar:**
  - Crea los titulares y las obligaciones con su portafolio o lote.
  - Quedan **"Sin asignar"**, a la espera del cargue de asignación o del reparto con regla.
  - Desde ahí el aplicativo lleva las cuentas: los pagos afectan esos saldos. Es la opción A ya aprobada.
- **Siembra inicial:** es este mismo cargue sobre una base vacía.

### B. Cargue de asignación (dirección y coordinador)

- **Plantilla descargable** con cuatro columnas: No. Operación (o cédula), casa, asesor y motivo.
  - **Por obligación:** con el No. Operación.
  - **Por cliente:** solo con la cédula. Así todas las obligaciones del cliente quedan con el mismo asesor.
- **Dirección:** asigna a cualquier casa y, si quiere, a un asesor.
- **Coordinador:** solo asigna obligaciones de su casa y a sus asesores activos.
- **Reporte antes de aplicar:**
  - las que cambian, las que se quedan igual y las que hoy están sin asignar;
  - errores: casa o asesor que no existe, asesor inactivo, una obligación de otra casa (en el caso del coordinador)
    u obligación inexistente.
- **Al aplicar:**
  - Actualiza la asignación.
  - Deja historial con el motivo "Cargue de asignación" y queda en la auditoría.
- **Bandeja "Sin asignar"** en el tablero de dirección, con una alerta mientras haya cartera nueva sin repartir.
- El reparto con regla y la reasignación masiva siguen como están.

## Preguntas para Mario

1. **¿El "gerente" es el perfil de dirección,** o hay que crear un perfil nuevo de gerente entre la dirección y el
   coordinador?
2. **¿Cómo se identifica al asesor en el archivo de asignación:** por su usuario, por su nombre o por su cédula?
   Recomendación: por usuario, y que también acepte el nombre exacto.
3. **¿El coordinador también carga archivos de asignación** para su casa, o solo la dirección? Recomendación: sí,
   limitado a su casa.
4. **Datos obligatorios de la cartera nueva:** la propuesta es No. Operación, cédula, nombre, banco, producto,
   capital o saldo y fecha de mora. Lo demás es opcional.
5. **Si una obligación de la cartera nueva ya existe:** ¿se trata como novedad, que es lo recomendado, o se rechaza?

## Respuestas de Mario (2026-10-22)

1. **El gerente es el perfil de dirección.** No se crea un perfil nuevo.
2. **El asesor se identifica por su cédula** en el archivo de asignación. Hay que registrar la cédula de cada asesor
   en Usuarios: es un campo nuevo, obligatorio para los asesores.
3. **Si una obligación de la cartera nueva ya existe, se rechaza:** sale como error en el reporte y no se toca. Las
   novedades se cargan por el cargue de novedades.
4. **Promesa con un pago que no llegó al banco:** se queda en "Pendiente de confirmación", como está.
5. Quedan como recomendación, porque Mario no las objetó:
   - el coordinador carga asignación solo para su casa;
   - los datos obligatorios de la cartera nueva son No. Operación, cédula, nombre, banco, producto, saldo y fecha de
     mora.

Falta la aprobación de Mario para programar.

