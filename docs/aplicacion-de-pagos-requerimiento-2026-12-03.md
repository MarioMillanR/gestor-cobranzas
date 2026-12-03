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

## Lo que muestra el insumo (sin datos personales)

En `01_insumo/06_extractos_y_comprobantes/`, ignorado por git:

- `01_comprobantes/2026-10_<casa A>`: 317 archivos. La compradora ya los nombra con un patrón:
  `cédula - $valor - asesor - banco - fecha - últimos dígitos - concepto (CUOTA / PAZ Y SALVO)__OK | __NO_REGISTRA`.
  Hay 203 con OK, 6 con NO_REGISTRA y 108 sin marca, además de duplicados y 2 descargas incompletas.
- `01_comprobantes/2026-10_<casa B>`: 250 archivos en subcarpetas por día de pago (`07__`, `21__OK`, `30__`…),
  nombrados `CC <cédula>__OK | __NO_REGISTRA | __NO_ES`. Incluye páginas web guardadas de la consulta, 3 PDF y PAGO.xlsx.
- `01_comprobantes/dup_TXT3`: 36 archivos, subconjunto exacto de la casa B (lo que llegó por correo).
- `02_extractos_bancarios/PAGO.xlsx`: los extractos (correo TXT_2). Tiene clave.

Hay tres tipos de soporte:

| Tipo | Qué trae | Cómo cruzaría |
|---|---|---|
| Recaudo en un corresponsal o por convenio | Convenio, referencia igual a la cédula, valor, fecha, recibo y aprobación | Automático por referencia y valor |
| Transferencia desde la app del banco a la cuenta de la compradora | Valor, fecha y hora, número de comprobante; sin cédula | Por valor y fecha; la cédula la pone el asesor al subirlo |
| Transferencia desde otra entidad o billetera | Valor, fecha y un mensaje libre ("Pago septi") | Por valor y fecha; la cédula la pone el asesor |

## Pendiente

- Preguntar qué significan las marcas NO_REGISTRA (¿no aparece en el extracto?) y NO_ES, qué significa no tener marca y qué indican las subcarpetas por día con y sin OK.
- Abrir PAGO.xlsx (Mario tiene la clave) y ver sus columnas. Venía también dentro de la carpeta de la casa B en el
  SharePoint, así que puede ser el "archivo de aplicación" de esa casa y no el extracto del banco: hay que confirmarlo.
- Pedir los **extractos del banco** (CSV) de los meses ya identificados y la **base de aplicación** armada a mano,
  que es lo que la IA debe aprender a reproducir.
- Carpetas por mes en el SharePoint de la compradora: OCTUBRE ya se bajó el 2026-12-03; falta noviembre.
- Analizar por fotogramas el video del 1/12 en la parte de aplicación de pagos.
- Después: diseñar el cruce (reglas, tolerancias y lectura de imágenes) y llevarlo al aplicativo. Requiere el
  sí de Mario.
