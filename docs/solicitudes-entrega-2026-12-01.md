# Solicitudes de la reunión de entrega del 1/12 (inventario v2, 2026-12-03)

Fuente: video y transcripción de "CAPACITACION PRIMERA ENTREGA APLICATIVO" (88 min), en `01_insumo/01_videos` y
`01_insumo/02_transcripciones`; fotogramas en `01_insumo/01_videos/fotogramas_20261201`. Los minutos son aproximados
porque la transcripción no trae marcas de tiempo; se calcularon por la posición en el texto y se ajustaron con los
fotogramas. En la reunión estuvieron la directora, Zayda (la que maneja el ADA y la aplicación) y, por DATAMARK360,
Mario y Johanna.

No se escriben nombres reales de bancos, casas ni dueños de cartera: se usan "dueño A", "cartera X", etc.

**Columna "Prototipo"**: si el prototipo actual ya lo muestra. **Sí** = existe; **Parcial** = existe una parte o solo
como dato de demostración; **No** = no existe. Nada de esto está todavía en Azure: allá Cobranzas es la fase 6 de la
Plataforma y el código sigue congelado hasta que Mario indique.

## 1. Carga del ADA y base maestra (0:06–0:33)

| # | Min | Solicitud | Prototipo | Qué falta |
|---|---|---|---|---|
| 1 | 0:06 | Cargar el ADA **completo**: 166 columnas y ~153.000 obligaciones. No todo se ve en la pantalla del asesor, pero todo debe estar cargado | Parcial (base maestra de muestra) | Cargue real de las 166 columnas, en tablas SQL |
| 2 | 0:08 | Segmentar por **dueño de cartera** (4–5 dueños), **cartera** y **compra** (un dueño tiene 3 compras que se miden por separado). Ver el total y, al tiempo, reportes y tableros independientes por cada uno | Parcial (hay dueño y portafolio) | Jerarquía dueño › cartera › compra en todos los informes |
| 3 | 0:10 | **Cada cartera recauda en su propia cuenta** (hay carteras con dos cuentas). El asesor debe ver en la ficha a qué cuenta pedirle el pago al titular. Un pago que entra a la cuenta equivocada se traslada de inmediato | No | Tabla de cuentas por cartera, visible en la ficha y usada por el cruce automático |
| 4 | 0:12 | Clientes vendidos: quedan en el radar como "fue nuestra", pero no suman a la cartera vigente | Parcial (estados especiales) | Marca de venta, fuera del total |
| 5 | 0:14 | El **saldo inicial** que migró del banco se conserva intacto; el aplicativo calcula aparte el saldo vigente, que baja con cada pago. Sin causar intereses propios (un inversionista lo propuso; está por decidir) | Parcial | Saldo inicial vs. saldo vigente, y la regla de intereses por decidir |
| 6 | 0:15 | Capital, intereses (corrientes y de mora), seguro y otros cargos, más el total consolidado con el que arranca el cobro. Lo habitual: condonar el 100 % de los intereses y una parte del capital según la política | Sí (simulador de política) | Ajustar a los campos reales |
| 7 | 0:16 | **El costo de compra es confidencial**: solo la dirección lo ve, nadie más | Parcial | Columnas ocultas por perfil, también en descargas |
| 8 | 0:17 | Campos que faltan según la cartera (cuota, tasa, cuotas pactadas o pagadas, fechas de mora o castigo): unos se cargan con guion y otros se calculan (días de mora desde la fecha de mora, edad desde la fecha de nacimiento) | Parcial | Reglas de cálculo cuando falta el dato |
| 9 | 0:18 | **Teléfonos comprados** (enriquecimiento de datos): cargarlos separados de los que venían del banco, para medir su efectividad. Si el titular autoriza en la llamada, ese número pasa a ser propio y autorizado | No | Origen del teléfono (banco o compra) y marca de autorizado |
| 10 | 0:21 | **Teléfonos: activar, desactivar y agregar**, y al desactivar escribir el motivo (no es el titular, lo pide una PQR…). Los desactivados pasan a una **lista negra** que se conserva. Que no dependa solo del criterio del asesor | No | Las tres acciones, el motivo, la lista negra y quién puede hacerlo |
| 11 | 0:23 | **Pagaré y documentos**: si hay pagaré, si es físico o desmaterializado, dónde está, el código y el custodio. El asesor debe saber de antemano qué documentos hay, para no ofrecer lo que no existe | Parcial (tipo de pagaré) | Bloque de documentación en la ficha, y búsqueda para la persona de documentos |
| 12 | 0:24 | Notificación de la cesión (casi todos notificados) | Parcial | Mostrar el dato |
| 13 | 0:25 | **Centrales de riesgo**: autorización (si no viene, se asume que sí), en qué central está y si está reportado. Algunas cuentas aparecen en las centrales con otro número: hay que homologarlas | Parcial | Campo de homologación de número |
| 14 | 0:27 | El aplicativo pasa a ser **el núcleo del negocio**: deja de consultarse el Excel y quien lo necesite lo descarga desde el aplicativo | — | Exportación por perfil |
| 15 | 0:31 | **Módulo de modificación de columnas**: se escogen las columnas a cambiar y el sistema genera una plantilla en Excel con la obligación como llave; se llena, se carga y cambia. Guarda la versión anterior para poder reversar. Sirve para insolvencias, fallecidos y novedades del mes. Solo para perfiles autorizados | No | Módulo completo, con historial y reverso |
| 16 | 0:32 | Cartera nueva con menos columnas: se homologa contra la base maestra, sin crear otra estructura. También salen las carteras que se venden | Parcial (cargue base maestra) | Homologación de columnas por cartera |
| 17 | 0:33 | Además del cargue masivo, cambios **uno a uno** (por ejemplo, retirar la gestión de un titular) | Parcial | Edición puntual con permiso y auditoría |

## 2. Jurídico, insolvencias y estados especiales (0:34–0:41)

| # | Min | Solicitud | Prototipo | Qué falta |
|---|---|---|---|---|
| 18 | 0:34 | Codeudores y garantías (cuando existan) | No | Bloque en la ficha |
| 19 | 0:35 | **Datos jurídicos desactualizados**: juzgado, radicado, abogado y etapa (por ejemplo, desistimiento tácito, que vuelve a la vía comercial). Una persona los está revisando | Parcial (estado jurídico) | Ficha jurídica editable |
| 20 | 0:36 | **Perfil jurídico** distinto al del asesor: actualiza procesos, radicados y etapas, y deja anotaciones. Van a judicializar más clientes; el jurídico presiona para lograr el pago por la vía comercial | No (hoy es una casa "jurídica") | Perfil, permisos y vista propia |
| 21 | 0:37 | **Seguimiento de insolvencias**: hoy solo dice si está o no en proceso. La persona responsable debe registrar estado, fechas y la última actualización, y quien consulte al titular debe verlo. Puede ir en el mismo perfil jurídico | Parcial (marca de insolvencia) | Registro y seguimiento del proceso |
| 22 | 0:39 | Suplantaciones, fallecidos y **recompras**. En la recompra hay dos controles: si ya devolvieron el dinero (con fecha) y si está pendiente | Parcial (estados especiales) | Control de la devolución de la recompra |

## 3. Campos calculados y estado del titular (0:40–0:46)

| # | Min | Solicitud | Prototipo | Qué falta |
|---|---|---|---|---|
| 23 | 0:40 | Campos calculados **que se actualizan a diario**: días de mora a hoy, franja por días, años de mora, franja por años y franja por saldo de capital, contra el saldo vigente y no solo el inicial | Parcial | Cálculo diario sobre el saldo vigente |
| 24 | 0:42 | **Tipos de pago cerrados**: abono, acuerdo de pago, acuerdo terminado, pago total y recompra; no puede haber otros. Cada tipo mueve el estado: pago total → cancelado; abono → activo abonando; acuerdo terminado → de abonando a cancelado. También fallecido, insolvencia y vendido. Con fecha de cancelación | Parcial | Máquina de estados con esos tipos exactos |
| 25 | 0:44 | El capital vigente baja con cada pago, sin tocar el inicial: si el titular pregunta, se le da el saldo a la fecha | Parcial | Igual que #5 |
| 26 | 0:45 | **Control de condonación**: % condonado por pago. Nada supera el tope de excepción (80 %); si aparece 98 %, o la casa reportó mal el tipo de pago o no se cumplió la política. El aplicativo debe alertarlo, junto con el cumplimiento de los acuerdos y el incumplimiento por asesor | Sí (comité, atribuciones, cumplimiento) | Alerta automática al aplicar |

## 4. Gestión, asignación y reparto (0:47–0:56)

| # | Min | Solicitud | Prototipo | Qué falta |
|---|---|---|---|---|
| 27 | 0:47 | La gestión del ADA está desactualizada; tienen **gestión histórica** más reciente para cargar | No | Cargue del histórico de gestión |
| 28 | 0:48 | Cuando una casa devuelve un titular a mitad de mes, **reasignarlo de una vez** en el aplicativo | Sí (reasignación masiva con historial) | Revisar el caso uno a uno |
| 29 | 0:50 | **Historial de asignación por mes**: quién tenía al titular en una fecha dada, para responder reclamaciones (hoy agregan una columna por mes al ADA) | Parcial | Tabla mensual de asignaciones, consultable |
| 30 | 0:53 | **Cargar el reparto** del mes (en masa, por cédula) o parametrizarlo para que el sistema lo simule. Falta subir el reparto de octubre y noviembre. **De enero o, a más tardar, febrero en adelante el reparto será 100 % interno** | Sí (reparto con regla y propuesta) | Cargue del reparto real y migración al reparto interno |
| 31 | 0:55 | El historial de asignación también sirve para liquidar comisiones y **evaluar asesores y casas** con sus indicadores históricos | Parcial (productividad) | Indicadores históricos por asesor y casa |
| 32 | 0:56 | Definir la **vista del asesor**: lo necesario para cobrar, sin saturarlo; las demás vistas, para los otros perfiles | Sí (consola) | Ajustar a los campos reales |

## 5. Aplicación de pagos (0:57–1:22)

Detalle completo en `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`.

| # | Min | Solicitud | Prototipo | Qué falta |
|---|---|---|---|---|
| 33 | 0:57 | Hoy, al cierre, la casa concilia con la persona de recaudo, envía el archivo de aplicación con el tipo de pago y la directora aplica. El aplicativo debe hacerlo solo, y ella solo revisar | Parcial (cruce y aplicación de demostración) | Proceso real |
| 34 | 1:01 | **Aplicación por obligación**; con varias obligaciones, **descuento proporcional al capital** e igual en todas. Hoy todo se aplica a capital; si sobra, queda saldo a favor | No | Regla de prorrateo |
| 35 | 1:04 | **Partidas sin identificar** (entraron a la cuenta y nadie las reportó): alertas y cruce mensual de lo aplicado contra lo no aplicado. El aplicativo actúa como auditor. Diferencia estimada: 5 a 10 % | Sí (sin identificar) | Con los extractos reales |
| 36 | 1:07 | **Pagos en bloque**: una sola partida para varias cédulas (recompras, ventas de cartera) | No | Abrir una partida en varias obligaciones |
| 37 | 1:08 | Regla dura: **nunca un pago aplicado que no esté en la cuenta** | Parcial | Validación obligatoria |
| 38 | 1:10 | Aplicar a diario y no al cierre, sin duplicados (que la casa y un interno no pidan el mismo pago) | Parcial | Control de duplicados |
| 39 | 1:12 | **Extracto parametrizado** (CSV o Excel). Se carga varias veces al día y el sistema filtra lo que no es recaudo. Solo entregan movimientos de recaudo | Parcial (lector de extracto de ejemplo) | Formatos reales |
| 40 | 1:13 | Aplicar = mover todo el núcleo: capital, cuotas del acuerdo, intereses, gastos de cobranza de la casa, franja, comisiones de asesor y de casa | Parcial (pago desagregado y liquidación) | Todo en un solo paso |
| 41 | 1:16 | Libro de conciliación de la directora (en pantalla): movimientos desde enero de 2025, cuentas, pagos, ADA y "dueño forzado". **Pedírselo** | — | Recibirlo |
| 42 | 1:20 | La IA aprende primero de la historia identificada (extractos, comprobantes y aplicación, de marzo a octubre) y después aplica noviembre. No se le entrega primero lo no identificado | — | Recibir la historia |

## 6. Entrega de información y cronograma (1:22–1:28)

| # | Min | Compromiso | Estado |
|---|---|---|---|
| 43 | 1:14 | La directora deja una **carpeta por mes** con extractos y comprobantes, además de "todo lo que aporte valor": la gestión histórica y los teléfonos nuevos | Octubre recibido (comprobantes de 2 casas, 3/12). Faltan extractos, noviembre y la gestión histórica |
| 44 | 1:22 | Sitio seguro que **administre la compradora** (no uno externo), para que ella pueda quitar permisos | En uso: SharePoint de la compradora (3/12) |
| 45 | 1:25 | Las casas dejan a diario la gestión en un SFTP de la compradora | Por definir si el aplicativo lo lee |
| 46 | 1:26 | **Beta usable en los primeros días de enero**, con los motores de IA para comprobantes. Después, cargar noviembre y diciembre e iterar hasta el 100 % | Compromiso de DATAMARK360 |
| 47 | 1:27 | Las preguntas de DATAMARK360 van por correo, y la compradora responde rápido para no frenar el desarrollo | Acordado |
| 48 | 1:27 | Siguiente reunión: cuando DATAMARK360 tenga la información, para ver una maqueta inicial | Pendiente de fecha |

## Lo que ya tenemos (revisado archivo por archivo el 2026-12-03)

Corrección de la v1: varias cosas que aparecían "por pedir" ya estaban en el insumo.

| Necesidad | Dónde está | Nota |
|---|---|---|
| ADA / base maestra | `03_bases/ADA_Consolidada_corte sep` (164 columnas: hojas de políticas, consulta, ADA y Recaudo) y `05_asignaciones/2026-11/Asignacion General Noviembre.xlsx` (126 columnas, 127.785 obligaciones, con la casa asignada) | La asignación de noviembre equivale al ADA de corte de octubre de lo asignado. El total de 152.973 incluye lo no asignado |
| Gestión histórica | `03_bases/consolidados`: agosto, septiembre y octubre (~1 millón de registros por mes) | Documento, obligación, fecha, acción, efecto, herramienta, cuotas, valor y fecha de pago, observación, casa |
| Reparto e historial de asignación | ADA de septiembre: "Casa de Cobro Asignada" y columnas mensuales; asignación general de noviembre; y una asignación inicial por casa para noviembre (5 archivos, sin clave desde el 3/12) | **Verificado: las 5 por casa son la general partida por casa.** Las 111.305 operaciones de los 5 archivos están en la general con la misma casa, y en una muestra de 500 filas por archivo solo cambia "Edad Calculada", que es un campo diario. La general suma además Soluciona Interno (10.405), Interno FGG (6.026) y Fallecidos (49), para un total de 127.785. Lo que va a las casas trae columnas extra: una casa recibe "Valor Compra", que la directora dijo que es confidencial; otra recibe pagos y condonación |
| Archivos de aplicación de las casas | `06_extractos_y_comprobantes/03_aplicacion_casas/2026-11`: PAGOS de 3 casas (369 pagos, subidos al SharePoint el 3/12) | Identificación, fecha y valor del pago, cartera, tipo de pago, comprobante, revisado |
| Comprobantes de octubre | `06_extractos_y_comprobantes/01_comprobantes` (2 casas, 567 archivos) | — |
| Políticas y plantillas | `04_politicas_y_plantillas` (políticas, proyección, plantillas de informes, gestión diaria, pagos diaria, excepciones) | Cuadros.xlsx tiene la misma estructura que POLITICAS1 |
| Extractos (PAGO.xlsx) | `02_extractos_bancarios` (clave quitada por Mario el 3/12) | **Es el extracto bancario consolidado**: 1.894 créditos del 1/09 al 16/11, de 5 cuentas (4 carteras). Columnas: cuenta, referencia, fecha, valor, descripción, cartera, cédula, número de cuenta, llave, naturaleza, casa, marca manual. 416 movimientos traen cédula y 1.478 no; incluye abonos de intereses de la cuenta, que no son recaudo y hay que filtrar |

## Lo que de verdad falta (no está en Drive, ni en el SharePoint, ni en el correo)

El SharePoint compartido solo tiene la carpeta OCTUBRE (comprobantes de 2 casas y PAGOS_NOVIEMBRE_CASAS).

1. **Extractos de los meses anteriores** (marzo a agosto): PAGO.xlsx solo cubre del 1/09 al 16/11.
2. **El libro de conciliación** que la directora mostró en pantalla (Conciliacion_Movimientos_y_Recaudo_Nuevo). No llegó.
3. **Archivos de aplicación** de meses anteriores (solo llegó noviembre) y comprobantes de noviembre.
4. **Teléfonos comprados** e **información de insolvencias** (se mencionaron en la reunión; no llegaron).
5. Respuestas: qué significan las marcas NO_REGISTRA, NO_ES y "sin marca" de los comprobantes. **Intereses (#5): decisión de Mario del 3/12: sí se causan intereses propios desde la entrega de cada cartera; la regla la construye DATAMARK360.**

## Siguiente paso propuesto

Con este inventario aprobado: priorizar para la beta de enero (módulos 1 a 3) y volverlo plan de trabajo sobre
Azure. Ese plan requiere el sí de Mario y descongelar el código.
