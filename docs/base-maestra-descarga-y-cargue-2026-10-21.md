# Base maestra: descarga en el formato del cliente y cargue de novedades

2026-10-21. Pedido de Mario: "sigue con la descarga de la base maestra en el formato de 159 columnas del cliente y con
el cargue de novedades con reporte de diferencias". Es la parte que faltaba del modelo de datos A, aprobado el
2026-10-21:
- la base se carga una vez como semilla;
- desde ahí el aplicativo lleva las cuentas;
- la base se descarga con la estructura del cliente;
- los cargues posteriores traen solo novedades, con reporte de diferencias antes de aplicar.

**Dónde:** Cartera → pestaña **Base maestra**, solo para la dirección (supuesto). El código está en
`src/09-base-maestra.js`.

**Sin datos reales:** de la base del cliente solo se usaron los encabezados y el tipo de dato de cada columna.

## 1. Descarga

**Contenido:**
- una fila por obligación (2.320 en la demo);
- las 150 columnas de datos del cliente en su orden, con sus encabezados tal cual. Se respetan los errores de
  escritura ("Cidudad", "Asiganda", "Noticicacion"), la columna 8 sin encabezado (número de documento) y los saltos
  de línea dentro de algunos encabezados;
- al final, una columna con la fecha de hoy como encabezado y la casa asignada.

**Lo que no es idéntico, y por qué:**
- **Nombre de la empresa.** Dos encabezados del cliente llevan el nombre de su empresa ("Fecha Ultimo Pago …" y
  "Cuotas Pactadas …"). En la demo dicen "Zenit", el cliente ficticio. Para otra empresa salen de
  `CONFIG.empresa`.
- **Fechas de corte.** El cliente trae 9 columnas de casa asignada, una por fecha de corte. El aplicativo guarda la
  asignación vigente y los cambios, pero no la foto de cada corte. Por eso se descarga una sola columna, la de hoy.
  Guardar la foto al cierre de cada mes queda pendiente, por aprobar.
- **Datos que sobran.** Si un titular tiene más de 7 celulares, 5 fijos, 5 correos o 3 direcciones, van los primeros
  y la descarga avisa cuántos titulares tienen datos que no caben (69 en la demo).

**Convenciones del cliente** (salen de su muestra):
- "Si" y "No" sin tilde;
- "-" para vacío;
- "Fisico" y "Desmaterializado";
- "Notificado" y "No Notificado";
- "Datacredito", "Transunion", "Ninguna";
- "Menor a 8 Años";
- fechas como fecha de Excel, sin hora;
- valores en pesos como número.

**Tamaño:** el archivo va comprimido. La base de la demo pesa 1,9 MB; sin comprimir pesaría 23 MB.

## 2. Qué hace el aplicativo con cada columna

| Grupo | Columnas | En la descarga | En el cargue |
|---|---|---|---|
| Cruce | No. Operación, documento (col. 8) | Número de operación y documento | Se cruza por No. Operación; si viene el documento y no coincide, la fila no se lee |
| Datos que lleva el aplicativo | No. Tarjeta, Tipo Documento, Nombre, Dueño, Cartera, Compra, Tipo Producto, desembolso, saldo comprado, intereses, seguros, otros, Valor Compra, fechas de desembolso, castigo y último pago al banco, género, nacimiento, departamento, ciudad, actividad, pagaduría, sector, subsector, insolvencia, fallecido, recomprado, estado, saldo actual, condonación, casa asignada | El dato del aplicativo | **Solo se informa** la diferencia; no se cambia (el aplicativo lleva las cuentas) |
| Cesión y centrales | Pagaré, Notificación de cesión, Autorización centrales, Reporte en centrales, Central, códigos Datacrédito y TransUnion, Pagaré recibido, Autorización reporte, Notificación | Del bloque 4 | **Se aplica**, con las reglas del formulario |
| Pagaré y garantías | Tipo, códigos y custodios, carta de instrucciones, endoso y su código, codeudor (identificación, nombre, teléfono, correo), otra garantía | Del bloque 5 | **Se aplica**, con las reglas del formulario |
| Proceso judicial | Judicialización, tipo, etapa, radicado, juzgado (número, tipo, ciudad), abogado (nombre, teléfono, correo), demanda, última actuación | Del bloque 3 (con las actuaciones) | **Se aplica**: registra el proceso si no existe o actualiza el que hay |
| Contacto | 3 direcciones, 7 celulares, 5 teléfonos, 5 correos | Los activos del titular | **Se agrega** lo nuevo (como adicional); nunca se borra nada |
| Calculadas | Cantidad de créditos, cuenta cliente, consecutivo, tipo de cliente, total de la obligación, cuota, fecha días mora, días de mora entregados, ciudad de origen, edad, codeudor (Si/No), días de mora, años, franjas, tipo de pago, último pago a la empresa, cuotas del acuerdo, altura de cuota, fecha de cancelación, valor pagado, condonado fallecido, variación de capital, tipificación de PQR, ¿se puede reportar?, altura de mora | Se calculan | No se comparan |
| Historial | Última tipificación, fecha de contacto, canal, tipo de contacto, comentario | La última gestión | No se comparan |
| Aún no se guardan | Reestructurado, tasa, cuotas, inicio de mora, vencimiento, expedición, barrio, nivel de estudio, profesión, detalle de insolvencia, paz y salvo de tercero, suplantación, fecha de recompra, venta, condonación de capital y total, detalle de PQR, compra de datos, crédito migrado | "-" | Si vienen con datos, el reporte dice cuáles columnas y cuántas filas (no hay dónde guardarlos) |

## 3. Reglas del cargue (supuestos por confirmar con la directora)

1. **Formatos y columnas.** Se lee el Excel (.xlsx) o un CSV separado por punto y coma.
   - Puede traer solo las filas y columnas que cambian.
   - Las columnas que no son de la estructura se listan y no se leen.
2. **Celdas vacías.** Una celda vacía o con "-" nunca borra un dato del aplicativo; el reporte cuenta cuántas hubo.
3. **Mismas validaciones que la ficha.** Son las de los formularios de cesión y centrales, pagaré y proceso judicial:
   - no se reporta sin requisitos;
   - un proceso terminado no cambia de etapa;
   - una etapa no puede quedar con fecha anterior a la última actuación registrada;
   - los códigos deben corresponder a la central y al tipo de pagaré;
   - el codeudor no puede ser el titular.
4. **Errores por bloque.** Un error en una columna frena todo su bloque (centrales, pagaré o proceso) para esa
   obligación; el resto de la fila sí se lee.
5. **Pagaré y Pagaré recibido.** Son un solo dato: si el archivo los trae distintos, es error.
6. **Nombres abreviados.** Los de la muestra del cliente se entienden: "Singular", "Postjurliquida",
   "Aprobacionliqui", "Terminadotacito", "Promiscuo".
7. **Contacto dado de baja.** Un teléfono, correo o dirección dado de baja en el aplicativo no se reactiva desde el
   cargue; se informa.
8. **Obligaciones nuevas.** No entran por novedades, sino con la compra de un portafolio. El reporte lista las que no
   encuentra.
9. **Reporte y aplicación.** El reporte separa lo que se aplica, lo informativo y los errores. También muestra lo que
   cambia como consecuencia de otra columna, por ejemplo el código del endoso que se borra cuando el endoso pasa a
   "No". Antes de aplicar se pide confirmación en la misma página, y el reporte se recalcula en ese momento.
10. **Qué queda guardado.** Cada cambio queda en el historial de su obligación o titular, a nombre de quien cargó,
    con origen "Cargue de novedades" (`centHist`, `pagHist`, `judHist`, `telInfo`). En `S.cargues` se guarda el
    resumen de los 10 últimos cargues y queda la auditoría. El archivo no se guarda.

**Otros supuestos de la descarga:**
- "Cuenta Cliente Carteras" = documento + "-1", como la muestra.
- "Ident. Credito" = consecutivo de la obligación dentro del titular.
- "Tipo Cliente": monoproducto = "Monocartera"; los otros con el nombre del aplicativo.
- "Estado": Activo, Cancelado (pagada) o Devuelto.
- "Tipo de Pago" del acuerdo: Pago total, Cuotas o Abono.
- "Altura Cuota Acuerdo" = cuotas pagadas del acuerdo.
- "Días de mora entregados" = días de mora a la fecha de compra.
- "Variación capital" = saldo actual − saldo comprado.

## 4. Pruebas hechas (2026-10-21)

- **Ida y vuelta.** Se descargaron las 2.320 obligaciones y se cargó el mismo archivo: 0 cambios, 0 informativos y
  0 errores, comprimido y sin comprimir.
  - La primera prueba encontró las fechas corridas un día: Excel guarda la hora del mediodía y se redondeaba. Se
    corrigió.
  - Se repitió después de aplicar novedades, y sigue en cero.
- **Lector independiente.** El archivo se abrió con un lector distinto (openpyxl):
  - es un .xlsx válido y comprimido, con 151 columnas;
  - los encabezados son idénticos a los del cliente, salvo los dos con el nombre de la empresa.
- **Archivo "como lo guarda el cliente"** (cadenas compartidas, cédulas y teléfonos como número, fechas reales,
  encabezado de la columna 8 sin celda, columna ajena), con 10 filas de casos:
  - 21 cambios aplicados en 6 registros, el mismo número del reporte y del aviso final;
  - 1 informativo (saldo);
  - 5 errores: proceso terminado, pagaré contradictorio, documento distinto, fila repetida y correo mal escrito;
  - 1 obligación inexistente, 1 celda vacía conservada y 1 columna no guardada.
  - Todo persiste al recargar.
  - Al volver a cargar el mismo archivo hay 0 cambios.
  - El historial del titular muestra los cambios del proceso judicial.
- **Revisión de botones de los 5 perfiles, sin errores:** dirección 243 clics, coordinador 215, asesor 54, recaudo 55,
  administrador 59.
- **Permisos.** Recaudo no ve la pestaña, y la descarga o la aplicación llamadas a mano responden "Sin permiso".
- **Vista de celular** sin desbordes.
- **Almacenamiento** después del cargue: 4,0 millones de caracteres de 5,2.

**Verificación independiente (2026-10-21).** Encontró 2 errores altos, 5 medios y varios bajos; todos se corrigieron
y se volvieron a probar (detalle en la bitácora del LEAME). Desde entonces, en el proceso judicial:
- la etapa y la fecha de última actuación que llegan en el archivo se registran como una **actuación**, igual que desde
  la ficha;
- un proceso terminado no cambia de etapa ni de fecha;
- la etapa no retrocede con una fecha anterior a la última actuación;
- un proceso nuevo no se registra ya terminado.

**Dudas de diseño que dejó la verificación** (por decidir con Mario o la directora):
- Un proceso terminado sigue aceptando cambios de radicado, abogado y juzgado.
- Si el archivo cambia solo el documento del codeudor, se conservan el nombre, el teléfono y el correo del anterior
  (porque una celda vacía no borra).
- Las diferencias de solo mayúsculas o tildes no se aplican: se comparan sin tildes ni mayúsculas.
- La base del cliente trae la fecha de presentación de la demanda como texto: se lee como día/mes/año.

## 5. Pendientes

- Foto de la casa asignada al cierre de cada mes, para tener las columnas por fecha de corte (por aprobar).
- Guardar los datos que hoy no tienen dónde ir: insolvencia, PQR, venta, condiciones del crédito, crédito migrado.
- Confirmar con la directora los supuestos de las secciones 3 y 1.
