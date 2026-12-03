# Levantamiento completo de lo que pide la directora · 2026-11-26

Fuentes leídas completas:
- **Videos:** las transcripciones automáticas de `01_insumo/02_transcripciones`: retroalimentaciones del 18/10, 23/10 y 07/11, revisión del 17/10 y arranque del 25/11.
- **Correos:** 19/10 "Estructura data" y 07/11 "Políticas" y "Ajustes planillas proyección". Los correos solo traen adjuntos.
- **Excel:** `POLITICAS1.xlsx` y `Libro4.xlsx` en `01_insumo/04_politicas_y_plantillas/`.

Cada punto se cruzó contra LEAME, docs y `src`. Estados:
- **HECHO**: está programado.
- **PARCIAL**: falta una parte.
- **ANOTADO**: está en un doc, sin programar.
- **NUEVO**: no estaba en ninguna parte.

Las marcas de tiempo son del video; la transcripción puede tener errores.

> Hallazgo: la retroalimentación del 18/10 (2 h 20 min) **nunca se había cruzado** contra el proyecto. Las listas
> `retroalimentacion-2026-10-17*.md` salieron de otras dos expertas, no de la directora.

## 1. Alcance y fechas acordados en el arranque (25/11)

**Orden de los módulos**
- **Bloque de enero:** 1 pagos y conciliación bancaria, 2 conciliación de saldos y 3 gestión de cobranza (acuerdos y excepciones).
- **Febrero:** 4 paz y salvo y 5 tableros.
- **Por confirmar:** en [07:18] se dijo que con la gestión sale un tablero "muy básico" (proyección, acuerdos, recaudo e indicadores de asesores), pero el deck pone el módulo 5 después de la salida.

**Fechas**
- Arranque el 30/11.
- Gestión, del 7 al 14 de diciembre.
- Excepciones, del 14 al 21 de diciembre.
- Del 28/12 al 4/01, la IA ya concilia y se prueba con usuarios reales.
- Salida del 11 al 15 de enero. La prueba de fuego es conciliar enero de forma automática y diaria.

**Insumos del 1/12** (reunión ese día)
- La directora entrega en una carpeta segura: la base ADA, los comprobantes de agosto a octubre y los 3 extractos.
- La validación consiste en simular agosto a octubre hasta que el sistema dé lo mismo que la empresa.

**Otros acuerdos**
- **Reglas:** llegan en Excel con sus fórmulas; DATAMARK360 las programa y homologa los formatos.
- **SMS:** no se envían desde el aplicativo; solo se trae la trazabilidad de los envíos.
- **Piloto:** el 07/11 se habló de un piloto con los asesores internos en diciembre y las casas en enero. Por confirmar.
- **Prioridad que dio ella el 07/11:** primero políticas y simulador; después la identificación del recaudo y el desagregado del pago.

## 2. Lo central nuevo: el pago desagregado (07/11 y POLITICAS1)

**Fórmula.** Cada pago del cliente = solución para la empresa + honorarios de la casa (25 %) + IVA (19 % sobre los honorarios). Es decir, pago = solución × 1,2975.
Ejemplo de ella: capital $2.000.000, solución $800.000, honorarios $200.000, IVA $38.000. El cliente paga $1.038.000.

**PARCIAL** (2026-11-27): ya están el simulador con los 3 valores, el acuerdo guardado con el desagregado, la aplicación
de solo la solución al saldo, la liquidación a casas y los % por casa en Políticas (ver CLAUDE.md). Faltan las metas
sobre el neto, la planilla de `Libro4.xlsx` y los escenarios por cédula. Implica:
- **Simulador:**
  - valida la política sobre la solución, no sobre lo que paga el cliente;
  - muestra los 3 valores separados;
  - ofrece escenarios mínimo, mediano y máximo por cédula.
- **Acuerdo:** queda guardado con el desagregado. Es "la camisa de fuerza" del asesor.
- **Conciliación:** marca las cuotas y calcula lo que se le paga a cada casa. Hoy esa liquidación se hace a mano y tarda unos 30 días.
- **Honorarios:** 25 % por defecto. Solo un funcionario interno habilitado los cambia, casa por casa (por ejemplo, para responder un comité).
- **Metas por casa:** se miden sobre el recaudo **neto** (la solución), no sobre el bruto.
- **Reporte invertido:** hoy cada casa manda 6 Excel diarios. En adelante, la casa descarga del aplicativo su planilla con la estructura de `Libro4.xlsx`:
  - por cartera: meta, recaudo de la empresa, GAC + IVA, % de cumplimiento, incumplidos y proyección de cierre;
  - por pago: detalle con la casa y el % de condonación sobre capital.

## 3. Políticas y atribuciones (POLITICAS1, 07/11)

- **Atribuciones de condonación de capital por cargo**, en 11 franjas de saldo, con 4 niveles: asesor, coordinador, gerente o director, y la empresa (60 % o más).
  - Ejemplo de una franja: asesor 20 %, coordinador 50 %, gerente 59 %.
  - Hoy el prototipo usa supuestos (15/35). **NUEVO**: reemplazar con la tabla real.
- **Pago a plazos** por franja y número de cuotas, hasta 24 cuotas en una versión. La del ADA llegaba hasta 6. **ANOTADO** (ADA §5).
- **Política por periodo:** noviembre con una tabla y diciembre con otra. **NUEVO**: vigencia por mes.
- **Política especial por cartera** (por ejemplo, 10 % a una cartera). **NUEVO o ANOTADO parcial.**
- **Comité de excepciones:** lo que sale de la tabla va al comité y le llega a ella. **HECHO.** Falta el perfil gerente.

## 4. Consola del asesor y gestión (18/10 y 17/10)

| # | Pide | Estado |
|---|---|---|
| 1 | El asesor **no descarga** su cartera ni las prioridades; solo descarga el líder [18/10 00:43] | NUEVO (choca con la regla "toda tabla descarga") |
| 2 | El líder exporta las tareas de sus asesores [00:44] | NUEVO |
| 3 | Resumen de las 8 a. m.: "tienes pagos de estos clientes" [01:02] | PARCIAL (hay aviso de comprobantes) |
| 4 | Dashboard del asesor con "tu mejor día" y "tu mejor hora" [01:13] | PARCIAL |
| 5 | Ingresos del perfil de pago en rangos de salarios mínimos (<1, 1-2, 2-3, 3-4, >4) [00:46] | NUEVO |
| 6 | Tipificación: unir o quitar "promesa" frente a "abono"; "voluntad de pago" / "renuente"; "cliente no recibe información" [01:00-01:05] | NUEVO (dudoso, confirmar) |
| 7 | Novedad jurídica: "pagó a otra casa", "ya tiene paz y salvo", "le pagó al banco" [01:05] | NUEVO |
| 8 | Marcar los datos del originador frente a los conseguidos después (teléfono, correo, dirección); los primeros nunca se borran [01:10] | PARCIAL (inactivar ya existe) |
| 9 | Columna de clasificación del cliente por contactabilidad en Mi cartera [17/10 02:55] | NUEVO (dudoso) |
| 10 | Volver a llamar con fecha, tercero obligatorio, comprobante en la confirmación y lista de chequeo | HECHO (los aprobó) |

## 5. Acuerdos

- La fecha de la primera cuota ya es editable (**HECHO**). Las cuotas desde la segunda, también editables, son **NUEVO** [18/10 00:48].
- **Primera cuota en máximo 2 pagos dentro del mes** [00:49]. **NUEVO.**
- **Pasarela:** el acuerdo queda activo hasta fin de mes; si no se cumple, se inactiva al cierre. **NUEVO** como regla.
- **Formatos reales** de acuerdo y de paz y salvo: los entrega ella. **NUEVO.**
- Lista de acuerdos con cuotas, incumplidos y su Excel. **HECHO** (le encantó).

## 6. Pagos y conciliación (para ella, "la llave ganadora")

- **Portal o enlace para el cliente:** cédula, obligación, valor, comentario y comprobante. Lo envía el asesor; no va por WhatsApp. **NUEVO.**
- **IA que lee el comprobante** y lo cruza con el extracto. Se entrena con comprobantes reales y un CSV de cada banco. **ANOTADO.**
- **Proceso masivo de lo atrasado:** carpeta con todos los comprobantes sin aplicar más los extractos, que la IA clasifica y cruza [07/11 54:28]. **NUEVO.**
- **Proceso diario** de carga y cruce por cuenta. **HECHO** (sin la IA). Los formatos de los corresponsales bancarios son distintos. **PARCIAL.**
- **Orden de aplicación del pago** e **interés moratorio** a la tasa de usura, solo informativo, que sale en la certificación de saldo y en los mensajes. **ANOTADO**; falta la tasa y desde cuándo se causa.

## 7. Usuarios, seguridad y otros

- **Perfiles que pide:** asesor, supervisor de casa, coordinador interno y gerente o comité. Hoy hay asesor, coordinador, dirección, recaudo y admin. **NUEVO en parte.**
- **Usuario con correo** y aviso al crearlo. **NUEVO.**
- **Auditoría de conexiones** (hora de ingreso; trabajan los sábados). **NUEVO.** La Plataforma ya audita los ingresos.
- **Control de la trampa del tiempo** (gestión abierta para inflar la duración) y productividad cruzada con el marcador. **NUEVO**; depende del marcador.
- **Paz y salvo** por correo cifrado (**NUEVO**) y emisión masiva de unos 400 atrasados (**NUEVO**, dudoso).
- **SMS:** contador de 160 caracteres por mensaje (**NUEVO**). En el aplicativo "SMS promo" pasa a llamarse "Marcación y control de campañas"; **HECHO** solo en la propuesta.
- **Vista de gerente:** solo los tableros de recaudo y gestión. **NUEVO.**
- **Casas:** usuarios propios en el aplicativo, homologación o cargue nocturno por lotes. **Sin decidir.**
- **Marcador:** en fase 2, botón de llamar con grabación (su proveedor tiene API). Los archivos para el marcador van en CSV. **ANOTADO o NUEVO.**
- **Portada:** el logo grande y una portada "viva" que explique y venda, como la de XisOne [17/10]. **NUEVO** (dudoso: ¿la del producto o la del cliente?).
- **Acuerdo de confidencialidad** firmado por su representante legal. **NUEVO** (administrativo).

## 8. Dudas para confirmar con la directora

1. ¿Cuál de las dos tablas de POLITICAS1 está vigente? ¿Cuál corresponde a noviembre y cuál a diciembre? ¿El plazo máximo es 6 o 24 cuotas?
2. ¿"La empresa" (60 % o más) es el comité de excepciones?
3. Su ejemplo de $800 mil sobre $2 M es un 60 % de descuento; ella dijo "máximo 40 %". ¿Cuenta como especial o como excepción?
4. ¿El 25 % es igual para todas las casas y se calcula sobre la solución?
5. ¿"Promesa de pago" se elimina o se une con abono? ¿Cómo quedan "voluntad de pago" y "renuente"?
6. ¿El asesor puede descargar algo?
7. ¿Va un tablero básico en enero?
8. ¿Se mantiene el piloto con los asesores internos en diciembre?
9. Interés moratorio: tasa, desde cuándo se causa y a qué cartera aplica. Orden de aplicación del pago, cuándo se rompe un acuerdo y cuándo se emite el paz y salvo.
10. ¿Las casas tendrán usuarios en el aplicativo o se cargan por lotes?
11. ¿El portal del cliente es solo para cargar el soporte o también para pagar?
12. **Comercial:** ella habló de una tarifa plana hasta 30 usuarios y de dejar la integración telefónica dentro del precio. La propuesta vigente dice hasta 50 usuarios y telefonía con cotización.
