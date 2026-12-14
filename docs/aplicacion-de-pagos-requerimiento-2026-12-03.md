# Aplicación de pagos: requerimiento (2026-12-03)

Lo explicó Mario el 2026-12-03. Es uno de los procesos centrales del aplicativo, aparte de guardar la gestión. La
reunión de entrega del 1/12 explica cómo se mueve el proceso: falta analizarla por fotogramas cuando esté el video.

## Cómo debe funcionar en el aplicativo

1. **El asesor sube el comprobante** cuando el titular le paga (foto, captura o PDF), desde la ficha del titular.
2. **Bandeja de comprobantes**: todos los comprobantes subidos llegan a la bandeja del administrador o de la persona
   de financiero.
3. **Financiero sube el extracto** que descarga del banco (CSV o Excel).
4. **Un clic, cruce automático**: el sistema lee cada comprobante, lo cruza contra los movimientos del extracto y
   **aplica el pago** al saldo del titular. Lo que no cruza queda para identificación manual.

No es fácil: hay que leer imágenes de distintos formatos y casarlas con movimientos que a veces no traen referencia.

## Cómo se hace hoy y qué se acordó (reunión de entrega del 1/12, transcripción)

**Hoy (manual y mensual):**
- Se aplica **al cierre**: en los primeros 5 días del mes las casas cierran y envían sus "archivos de aplicación";
  la directora los revisa y aplica. Lo hacen mensual para evitar duplicados (que la casa y un interno pidan el mismo pago).
- La aplicación es **por obligación**. Si el titular tiene varias, el descuento debe ser **proporcional al capital**
  e igual en todas. Errores típicos de las casas: reportar cuotas cuando era pago total, negociar todo el cliente y
  reportar una sola obligación, o una condonación que pasa los límites.
- El recaudo aplicado queda en el ADA.
- **Partidas sin identificar**: pagos que entraron a la cuenta pero que ninguna casa reportó. Aparecen cuando el
  titular pide el paz y salvo. Al final del mes se cruza lo aplicado contra lo que quedó sin aplicar. Estima que
  la diferencia es del 5 al 10 %.
- **Pagos en bloque**: una sola partida en el banco para varios titulares (por ejemplo, una recompra o una venta de
  cartera de 20 millones para 5 cédulas). No casa por cédula, pero la plata sí está.
- Regla dura: **nunca puede haber un pago aplicado que no esté en la cuenta**.
- Tienen acceso diario a los movimientos (una cuenta pequeña llega 3 veces al mes). Entregan solo los movimientos de
  recaudo, por confidencialidad. El banco descarga en CSV.

**Lo que pidió Mario para el aplicativo:**
- Estructura del extracto parametrizada (CSV y Excel). Se puede cargar **varias veces al día**, sin esperar al otro
  día, y el sistema filtra solo los movimientos que no son recaudo. Debe aguantar cargas repetidas en un cierre.
- **Aplicar no es solo identificar**: el pago debe mover el núcleo del negocio, es decir, capital, cuotas del
  acuerdo, intereses, gastos de cobranza de la casa, franja de mora, comisiones del asesor y de la casa.
- El aplicativo también actúa como **auditor**: avisa lo que no cuadra.
- **Cómo aprende la IA**: primero la historia ya identificada (extractos, comprobantes y la base de aplicación que la
  directora arma a mano, desde marzo hasta octubre). La IA reconstruye la lógica con la que se armó esa base; se
  itera hasta llegar al 100 %. Después se le da noviembre, que está sin identificar. **No sirve entregarle primero lo
  no identificado.**
- Estructura acordada para la entrega: una carpeta por mes, con extractos y comprobantes, en un sitio que administra
  la compradora (SharePoint, en uso desde el 3/12).
- Meta: beta en los primeros días de enero, con los motores de IA para los comprobantes.

## Lo que mostraron en pantalla el 1/12 (fotogramas)

Fotogramas en `01_insumo/01_videos/fotogramas_20261201/`, uno cada 10 s, con nombre `tHHhMMmSSs` (tiempo del video;
el reloj de la reunión va cerca de 1:28 adelante).

- **Libro de conciliación** ("Conciliacion_Movimientos_y_Recaudo_Nuevo", hacia el minuto 1:12-1:17). Es la pieza
  central que hay que pedir. Hojas: `Resumen_Diario`, `Consolidado_Movimientos`, `Pagos`, `ADA`, `Cuentas_Bancarias`
  y `Dueño_Forzado`. `Consolidado_Movimientos` tiene unos 35.600 registros desde enero de 2025, de 2 bancos. Columnas:
  Consecutivo · Fecha Pago · Valor Pago · descripción del movimiento (consignación en corresponsal, consignación
  nacional, transferencia desde billetera, pago interbancario, cheque…) · Recaudo · Tipo Movimiento (Recaudo / otros)
  · Banco · Número de Cuenta. Los nombres de las hojas sugieren cómo se resuelve hoy: los movimientos se cruzan contra
  Pagos y el ADA, y en `Dueño_Forzado` se asigna a mano el titular de los movimientos que no casan.
- **Hoja Recaudo del ADA** (minutos 0:58-1:01 y 1:19-1:21): No. Operación · Cuotas Pactadas · Cuota Pagada · Fecha
  Pago · Valor Pagado · Canal de Pago · Cuenta Bancaria · Casa de Cobro · Saldo Capital · Condonación Capital (%) · Mes
  Recaudo · Mes Factura. Viene desde 2024. El ADA de corte de septiembre que ya tenemos trae esta hoja; falta el corte
  de octubre.
- **Gestión diaria de las casas** (minutos 1:25-1:28): cada casa deja a diario una "Plantilla De Gestión Diaria
  Casas" en un SFTP de la compradora, en una carpeta por casa y por mes. Es otra fuente para el cargue diario.

**Ojo:** la grabación capturó también la pantalla de Mario fuera de la reunión, con contenido de otro proyecto,
en los minutos 0:16-0:18, 1:00-1:09, 1:13, 1:17-1:18 y 1:22. Esos 61 fotogramas se sacaron de la carpeta del
proyecto. El video original sigue completo.

## Lo que muestra el insumo (sin datos personales)

En `01_insumo/06_extractos_y_comprobantes/`, ignorado por git:

- `01_comprobantes/2026-10_<casa A>`: 317 archivos. La compradora ya los nombra con un patrón:
  `cédula - $valor - asesor - banco - fecha - últimos dígitos - concepto (CUOTA / PAZ Y SALVO)__OK | __NO_REGISTRA`.
  Hay 203 con OK, 6 con NO_REGISTRA y 108 sin marca, además de duplicados y 2 descargas incompletas.
- `01_comprobantes/2026-10_<casa B>`: 250 archivos en subcarpetas por día de pago (`07__`, `21__OK`, `30__`…),
  nombrados `CC <cédula>__OK | __NO_REGISTRA | __NO_ES`. Incluye páginas web guardadas de la consulta, 3 PDF y PAGO.xlsx.
- `01_comprobantes/dup_TXT3`: 36 archivos, subconjunto exacto de la casa B (lo que llegó por correo).
- `02_extractos_bancarios/PAGO.xlsx`: **extracto bancario consolidado** (correo TXT_2): 1.894 créditos del 1/09 al 16/11, de 5 cuentas (4 carteras), con columnas de cartera, cédula (416 identificados, 1.478 sin cédula), casa y marca manual. Trae abonos de intereses de la cuenta que no son recaudo. Es la base para el cruce contra comprobantes y PAGOS de las casas.

- `02_extractos_bancarios/CUENTAS_recibido_2026-12-14.xlsx` (Mario, 14/12; no estaba antes ni en el proyecto ni en Drive): **el mapa de cuentas de recaudo y un extracto de muestra por formato**. Hoja CUENTAS: las **7 cuentas** de la compradora, cada una con su cartera (PAGO.xlsx solo traía 5). Una hoja por formato de extracto:
  - formato consolidado (las mismas columnas de PAGO.xlsx: cuenta, referencias, fecha, valor, descripción, cartera, cédula, llave, naturaleza, casa, marca manual): 4 cuentas, 212 movimientos del 1 al 7/12;
  - formato de banco con código de banco y oficina, código de movimiento, documento y tres referencias (la segunda trae la cédula y la tercera el nombre): 1 cuenta, 9 movimientos del 7/12;
  - dos formatos cortos de las carteras de terceros (cuenta, referencias, fecha, valor, descripción, naturaleza, casa; uno trae además una referencia con la cédula): 1 cuenta cada uno, 5 movimientos de diciembre y 3 de octubre.
  Es la base para reemplazar los formatos de ejemplo de `FORMATOS_EXTRACTO` y las cuentas de `S.cfg.cuentas` en `10-conciliacion.js` (por aprobar con Mario).

Hay tres tipos de soporte:

| Tipo | Qué trae | Cómo cruzaría |
|---|---|---|
| Recaudo en un corresponsal o por convenio | Convenio, referencia igual a la cédula, valor, fecha, recibo y aprobación | Automático por referencia y valor |
| Transferencia desde la app del banco a la cuenta de la compradora | Valor, fecha y hora, número de comprobante; sin cédula | Por valor y fecha; la cédula la pone el asesor al subirlo |
| Transferencia desde otra entidad o billetera | Valor, fecha y un mensaje libre ("Pago septi") | Por valor y fecha; la cédula la pone el asesor |

## Pendiente

- Preguntar qué significan las marcas NO_REGISTRA (¿no aparece en el extracto?) y NO_ES, qué significa no tener marca y qué indican las subcarpetas por día con y sin OK.
- PAGO.xlsx confirmado como extracto bancario consolidado (3/12).
- Pedir los **extractos del banco** (CSV) de los meses ya identificados y el **libro de conciliación**
  (Conciliacion_Movimientos_y_Recaudo_Nuevo), que es lo que la IA debe aprender a reproducir. También el ADA con
  corte a octubre.
- Carpetas por mes en el SharePoint de la compradora: OCTUBRE ya se bajó el 2026-12-03; falta noviembre.
- Analizar por fotogramas el video del 1/12 en la parte de aplicación de pagos.
- Después: diseñar el cruce (reglas, tolerancias y lectura de imágenes) y llevarlo al aplicativo. Requiere el
  sí de Mario.
