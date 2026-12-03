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
- Abrir el extracto (Mario tiene la clave) y ver sus columnas.
- Carpetas por mes en el SharePoint de la compradora: OCTUBRE ya se bajó el 2026-12-03; falta noviembre.
- Analizar por fotogramas el video del 1/12 en la parte de aplicación de pagos.
- Después: diseñar el cruce (reglas, tolerancias y lectura de imágenes) y llevarlo al aplicativo. Requiere el
  sí de Mario.
