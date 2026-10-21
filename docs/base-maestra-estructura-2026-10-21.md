# Base de gestión del cliente: estructura y cruce con el aplicativo

Análisis del 2026-10-21. Es la base que la directora llamó "base maestra" (ADA).

**Fuente:** `Videos Insumo Retroalimentacion/Base Gestion Original.xlsx`, una hoja con 9 obligaciones y 159
columnas. Mario la entregó como muestra de **estructura**: qué mira y qué captura el cliente.

**Cómo se trata:**
- La base trae datos reales de personas. **No se copia ningún dato** al aplicativo ni a este repositorio.
- La carpeta de insumos y los archivos Excel están en `.gitignore` desde 2026-10-21.
- Aquí solo quedan los nombres de las columnas, el tipo de dato y la lectura de la estructura.
- Tampoco se escriben el nombre del cliente, de su banco vendedor ni de sus casas de cobro: en la demo el cliente
  sigue siendo ficticio.

## 1. Qué dice la muestra (lectura de la estructura)

- **Perfil de la cartera:**
  - las 9 obligaciones son libranzas de pensionados (Colpensiones, Fopep, cajas de retiro), compradas a un banco en
    un mismo lote ("Compra" = banco + número de lote);
  - saldos entre $ 50 y $ 150 millones;
  - mora de 1.369 a 2.708 días;
  - todas con proceso judicial.
- **El precio de compra se registra por obligación** ("Valor Compra"): en la muestra es exactamente el 4,020 % del
  saldo de capital. El aplicativo hoy guarda el precio solo por portafolio.
- **"Total Obligación"** = saldo de capital + intereses corrientes + intereses de mora + seguros + otros conceptos.
  Se cumple en las 9 filas. El aplicativo hoy solo maneja capital.
- **"Fecha Castigo"** es igual a "Fecha Días Mora" en las 9 filas: la mora se cuenta desde el castigo.
- **Franjas propias:**
  - 10 de días de mora (por ejemplo "9. > 1080 Hasta 1440", "10. > 1440");
  - franjas por años de mora;
  - 11 por saldo de capital (por ejemplo "10. > $50m Hasta $100m", "11. > $100m");
  - una "Altura de Mora" ("Menor a 8 Años").

  El aplicativo usa 5 franjas de días que inventamos.
- **Historial de asignación por fecha de corte:** las últimas 9 columnas tienen una fecha por encabezado
  (2025-05-30 … 2027-07-05) y la casa de cobro asignada en cada corte.
- **Detalles por confirmar con el cliente:**
  - la columna 8 no tiene encabezado (es el número de documento);
  - "Fecha Presentación Demanda" viene como texto dd/mm/aaaa y no como fecha;
  - hay encabezados con errores de escritura ("Cidudad", "Asiganda", "Noticicacion");
  - 4 cortes tienen fechas de 2027, posteriores a hoy.
- **Hay 60 columnas vacías en toda la muestra.** Existen en la estructura, pero esta muestra no las usa: tasa,
  cuotas, codeudor, abogado, PQR, comentario de gestión, entre otras.

## 2. Cruce por bloques: qué tiene el aplicativo y qué no

Convención: ✅ ya existe · 🟡 existe a medias · ❌ no existe.

| Bloque | Columnas de la base | En el aplicativo | Estado |
|---|---|---|---|
| **1. Identificación de la obligación** | No. Operación, No. Tarjeta, Cantidad Créditos, Cuenta Cliente Carteras, Ident. Crédito, Dueño Cartera, Cartera (banco de origen), Compra (lote), Tipo Producto | Obligación, número original, banco, portafolio, producto | 🟡 Falta el **dueño de la cartera** (puede administrar cartera de terceros), número de tarjeta, cantidad de créditos y consecutivo |
| **2. Titular** | Tipo Cliente (monocartera…), Tipo Documento, número de documento, Nombre, Ciudad Origen Crédito, Género, Fecha de Nacimiento, Edad, Fecha Expedición, Departamento, Ciudad, Barrio | Cédula, nombre, ciudad, tipo de cartera (mono, multi) | 🟡 Falta el **tipo de documento**, género, nacimiento y edad, departamento, barrio y fecha de expedición |
| **3. Direcciones y contacto** | 3 direcciones (residencia, residencia 2, microempresa), 7 celulares, 5 fijos, 5 correos | Varios teléfonos con tipo e historial; 1 dirección y 1 correo activos, con historial | 🟡 Faltan **varios correos y direcciones activos a la vez**; el tipo "microempresa" |
| **4. Perfil laboral** | Nivel de Estudio, Actividad, Profesión, **Pagaduría, Subsector, Sector** | Perfil de pago (actividad, ingresos, capacidad) | 🟡 Falta la **pagaduría** con su sector: clave en libranzas |
| **5. Saldos y valores** | Valor Desembolso, Saldo Capital, Intereses Corrientes, Intereses de Mora, Seguros, Otros Conceptos, Total Obligación, Valor Compra, Valor Cuota, Saldo de Capital Actual, Valor Pagado, Condonado Fallecido, Valor Condonación Capital, Condonación de Capital, Condonación Total, Variación Capital | Capital comprado, saldo, pagado, condonado, precio por portafolio, cuota estimada | 🟡 Faltan el **desglose de la deuda** (intereses, seguros, otros, total), el **precio de compra por obligación**, el desembolso original, la condonación por fallecido y la variación de capital |
| **6. Condiciones del crédito** | Reestructurado, Tasa, Cuotas Pactadas, Pagadas y Restantes | Cuota original estimada | ❌ Vacías en la muestra; se incluyen si el cliente las tiene |
| **7. Fechas del crédito** | Desembolso, Inicio Mora, Vencimiento Final, **Castigo**, Último Pago (al banco), Fecha Días Mora, Días Mora Entregados | Fecha de mora | 🟡 Faltan **castigo**, desembolso, último pago al banco y días de mora entregados |
| **8. Mora y franjas** | Días Mora Actual, Bucket Días Mora, Años Mora, Bucket Años Mora, Bucket Saldo Capital, Altura de Mora | Días de mora y 5 franjas propias | 🟡 Hay que **adoptar sus franjas** (10 de días, años y 11 de saldo) |
| **9. Título valor y garantías** | Pagaré (sí/no), Tipo Pagaré (físico/desmaterializado), Código, Custodio, Carta de Instrucciones, Endoso, Codeudor (identificación, nombre, teléfono, correo), Otra Garantía | — | ❌ No existe |
| **10. Cesión y centrales de riesgo** | Notificación de Cesión, Autorización Centrales, Reporte en Centrales, Central de Riesgo, Crédito en Datacrédito / TransUnion, ¿Se puede reportar?, Pagaré Recibido, Autorización Reporte, Notificación | — | ❌ No existe (era el pendiente 5.4) |
| **11. Proceso judicial** | Judicialización, Tipo de Proceso, Etapa del Proceso, Número de Radicado, Número, Tipo y Ciudad del Juzgado, Abogado Apoderado (nombre, teléfono, correo), Fecha Presentación Demanda, Fecha Última Actuación | — | ❌ No existe (era el jurídico de la fase 4) |
| **12. Insolvencia** | Proceso de Insolvencia, Centro de Conciliación, Fecha de Ingreso, Tipo, Estado | Solo la marca "Ley de insolvencia" que saca del marcador | 🟡 Falta el **detalle del proceso** |
| **13. Novedades** | Paz y Salvo de Tercero, Suplantación, Fallecido, Recomprado (+ fecha), Vendido (+ a quién, + fecha) | Marcas fallecido, recompra y sustitución | 🟡 Faltan **venta** de cartera, suplantación y paz y salvo de tercero |
| **14. Pagos y acuerdo con la compañía** | Tipo de Pago, Fecha Último Pago (compañía), Cuotas Pactadas, Altura Cuota Acuerdo, Estado, Fecha Cancelación | Acuerdos completos con plan de cuotas, pagos y paz y salvo | ✅ Más completo que la base |
| **15. Gestión y PQR** | Tipificación, Última Fecha de Contacto, Canal, Tipo de Contacto, Comentario, Tipificación de PQR, Detalle, Estado, Fecha Radicado y Fecha Respuesta PQR | Gestiones con árbol, canal, teléfono, comentario e historial; PQR solo como marca | 🟡 Falta el **seguimiento de PQR** (estado y fechas) |
| **16. Asignación** | Casa de Cobro Asignada, Compra de Datos, Crédito Migrado, historial de la casa asignada por fecha de corte (9 columnas) | Asignación actual, reparto e historial de reasignaciones | 🟡 Falta la **foto de la asignación por corte** como columnas, la marca de compra de datos y la de crédito migrado |

**Resumen:**
- de 16 bloques, 1 está completo, 11 a medias y 4 no existen;
- lo que no existe: título valor y garantías, cesión y centrales, proceso judicial, condiciones del crédito;
- lo más importante a medias: desglose de la deuda, precio por obligación, pagaduría, sus franjas, fechas de castigo
  y desembolso, insolvencia y PQR con detalle, dueño de la cartera y foto de asignación por corte.

## 3. Colores de marca del cliente (para el aplicativo)

Sacados del logo en `Videos Insumo Retroalimentacion/Imagen con colores marca.jpeg`. El logo es un infinito con
degradado arcoíris y el texto en negro.

Colores más presentes en el logo:

| Color | Hex | % del logo | Contraste sobre blanco |
|---|---|---|---|
| Petróleo (el dominante) | `#058DA4` | 21 % | 3,9 |
| Petróleo oscuro (derivado para texto y botones) | `#0B6E80` | — | 5,9 |
| Naranja | `#F48207` | 15 % | 2,6 (solo acentos, no texto) |
| Ámbar | `#E5B007` | 16 % | 2,0 (solo acentos) |
| Rojo naranja | `#E54216` | 5 % | 4,1 |
| Magenta vino | `#A31158` | 4 % | 7,6 |
| Índigo | `#32438B` | 3 % | 9,1 |
| Morado | `#562D7E` | 3 % | 10,1 |
| Verde | `#409C2C` | 2 % | 3,5 |
| Texto del logo | `#030303` | — | — |

La propuesta de uso está en el mensaje del 2026-10-21 a Mario y no se aplica sin su aprobación.
