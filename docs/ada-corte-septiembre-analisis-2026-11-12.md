# Base ADA real a corte de septiembre de 2026: análisis

Análisis del 2026-11-12 de `Videos Insumo Retroalimentacion/ADA_Consolidada_corte sep/ADA_Consolidada_corte sep.xlsx`
(165 MB). Es la primera base **completa** del cliente. La del 2026-10-21 era una muestra de 9 filas.

**Cómo se trata:**
- La base trae datos reales de personas y **no se copia nada al repositorio**: la carpeta está en `.gitignore`.
- Aquí solo quedan la estructura, cifras agregadas y la calidad de los datos.
- Los dueños de cartera, los bancos vendedores y las casas de cobro van **sin su nombre real** (letras y números),
  como en el análisis del 21/10.
- La lectura se hizo con copias temporales fuera del proyecto. Todas las relaciones de abajo se comprobaron sobre las
  152.973 filas, no sobre una muestra.

## 1. Qué trae el archivo

| Hoja | Filas útiles | Columnas | Qué es |
|---|---|---|---|
| **ADA_Consolidada** | 152.973 obligaciones | 164 | La base maestra: una fila por obligación |
| **Recaudo** | 19.314 pagos | 22 | Pagos de agosto de 2024 a septiembre de 2026 |
| **Politicas_Condonacion** | 2 tablas | — | **La política real de condonación** (pago único y pago a plazos) |
| **Consulta_Cliente** | formulario | — | Su herramienta actual: busca un cliente y calcula la negociación |

Las 164 columnas de ADA son las 159 de la muestra más 5: dos cortes de asignación nuevos (agosto y septiembre de
2026, con la columna de septiembre repetida), "Año Cancelación", "Mes Cancelación" y "Cuenta Cliente Carteras"
completa.

## 2. La cartera en cifras

- **152.973 obligaciones** de **127.611 clientes**:
  - 15.530 clientes tienen 2 o más obligaciones;
  - 2.069 obligaciones son de clientes "multicartera".
- **Saldo de capital comprado:** $ 610.433.839.175. **Saldo de capital actual:** $ 537.597.733.695.
- **Deuda total** (capital + intereses corrientes + mora + seguros + otros): $ 967.362.440.369.
- **Precio pagado** (suma de "Valor Compra"): $ 42.818.737.819, es decir, el **7,0 %** del capital.
- **6 entidades vendedoras**, **14 lotes de compra** y **5 dueños de cartera**: la empresa administra cartera propia y
  de terceros.
- **Estados:**

| Estado | Obligaciones | Saldo actual |
|---|---|---|
| Activo | 126.149 | $ 517.020.538.861 |
| Abonando | 1.865 | $ 15.632.622.380 |
| Insolvencia | 341 | $ 4.040.918.933 |
| Cancelado | 8.022 | $ 903.653.522 |
| Cancelado (casa externa) | 12.850 | $ 0 |
| Fallecido | 3.398 | $ 0 |
| Recompra | 274 | $ 0 |
| Vendido | 74 | $ 0 |

- **Mora:** de 163 a 11.025 días. El 77 % tiene más de 1.440 días.
- **Productos:**
  - 32 nombres que se reducen a unos 20 al unificar mayúsculas;
  - los principales son microcrédito (52.524), tarjeta de crédito (≈ 48.000), consumo (22.811) y adelanto de nómina
    (17.325);
  - libranza es minoría (≈ 2.800).
- **Tipo de documento:** CC 152.394, CE 316, NIT 167, pasaporte 80 y TI 16.
- **Recaudo histórico** (hoja Recaudo): $ 12.400.578.334 en 19.314 pagos.
  - En 2026 va de $ 343 millones (febrero) a $ 1.022 millones (julio) al mes.
  - Septiembre de 2026: $ 635 millones en 1.122 pagos.

## 3. Relaciones exactas encontradas (reglas del cliente, comprobadas en todas las filas)

1. **Total Obligación = Saldo Capital + Intereses Corrientes + Intereses de Mora + Seguros + Otros Conceptos.** Cumple
   en 152.954 filas; fallan 19.
2. **Saldo de Capital Actual = Saldo Capital − Variación Capital.** Cumple en las **152.973** filas.
3. **Variación Capital = Valor Pagado + Condonación de Capital + Condonado Fallecido.** Cumple en 149.411 filas; el
   resto es de recompras y ventas.
   - Esta es la **ecuación de la auditoría de saldos** que pidió la directora: capital comprado − pagado − condonado.
   - Ya está en la base y se puede auditar fila por fila.
4. **Precio de compra = un porcentaje fijo del capital por lote.** Cada lote tiene un solo porcentaje: 4,02 %, 4,5 %,
   5,5 %, 5,9 %, 5,95 %, 6,0 %, 6,6 % o 9,0 %. Un lote mezcla 4,5 % y 5,5 %.
5. **Cantidad Créditos = número real de obligaciones del cliente** (cumple en todas). "Ident. Crédito" es el
   consecutivo de la obligación dentro del cliente.
6. **Tipo Cliente "Multicartera"** = cliente con obligaciones en más de una entidad vendedora (cumple en 149.257).
7. **Valor Pagado de ADA = suma de la hoja Recaudo por operación** en 152.967 de 152.973 obligaciones (ver hallazgo
   3.2).
8. **Casa de Cobro Asignada = la asignación del último corte** en 103.553 filas.

## 4. Hallazgos de calidad (para revisar con el cliente antes de cargar)

### 4.1 Graves
1. **1.169 obligaciones con identificación "-"** y 1.110 nombres distintos, todas "Cancelado (casa externa)".
   - El aplicativo las agruparía como un solo cliente.
   - Se cargan como canceladas sin titular o se piden los documentos.
2. **6 obligaciones tienen pagos en la hoja Recaudo pero "Valor Pagado" en 0 en ADA.** La diferencia es exactamente
   **$ 30.000.000** (pagos de $ 1,5 a $ 8,3 millones). Es justo el tipo de caso que la auditoría de saldos debe
   detectar.
3. **La fecha de corte no es septiembre.** "Días Mora Actual" está calculado al **6 de noviembre de 2026** (fecha de
   días de mora + días = 06/11/2026 en el 99,6 %). Parece una fórmula con la fecha de hoy al guardar. Hay que fijar
   la fecha de corte y recalcular la mora.
4. **3 pagos con año 5026** en la hoja Recaudo (error de digitación).

### 4.2 De formato (el cargue los debe normalizar)
- **El vacío se escribe "-"** en casi todas las columnas (por ejemplo, 112.180 en "Reestructurado"). Hay que leerlo
  como vacío.
- **Mayúsculas y espacios inconsistentes:** "No" / "NO" / "No ", "Masculino " y "Femenino  ", "Acuerdo de Pago" /
  "Acuerdo de pago", la misma casa de cobro escrita de 2 o 3 formas, "Tarjeta de Credito" / "Tarjeta De Credito",
  etapas judiciales en mayúsculas y minúsculas.
- **Fechas como texto dd/mm/aaaa** mezcladas con fechas reales en: inicio de mora, nacimiento, presentación de la
  demanda y última actuación.
- **Números como texto:** valor de la cuota, tasa ("DTF + 25,23 %"), cuotas pactadas y desembolso.
- **Encabezados de corte con año 2027** que en realidad son 2026 (abril a julio): el orden es 2025-05 … 2026-02,
  "2027"-04 … "2027"-07, 2026-08, 2026-09.
- **Encabezado repetido:** dos columnas "2026-09-04" con asignaciones distintas (la segunda coincide con "Casa de
  Cobro Asignada").
- **Errores de escritura que se conservan en la descarga:** "Cidudad", "Asiganda", "Noticicacion" y dobles espacios
  en "Tipo De  Proceso" y "Tipificacion  Gestión".
- 28 saldos de capital actual negativos y 19 totales que no cuadran.

### 4.3 Columnas vacías o casi vacías
- **Del todo vacías:** carta de instrucciones, código de endoso físico, centro de conciliación y fechas de
  insolvencia, paz y salvo de tercero, canal de contacto y fecha de respuesta de PQR.
- **Casi vacías:**
  - perfil laboral (87 % sin dato);
  - pagaduría y sector (99 % sin dato, porque casi no hay libranzas);
  - codeudor (37 casos);
  - proceso judicial (≈ 4.600 judicializados);
  - insolvencia (343).
- **Gestión:** la última fecha de contacto es casi toda de **noviembre de 2024**. El campo no se actualiza: la gestión
  real vive en otro sistema.

## 5. La política de condonación real (hoja Politicas_Condonacion)

**Reemplaza los supuestos del prototipo.** Es por franja de saldo de capital, sobre el capital.

**Pago único** (condonación de capital; mínimo, máximo y especial):

| Franja de saldo | Mínimo | Máximo | Especial |
|---|---|---|---|
| $ 10 mil a $ 500 mil | 0 % | 0 % | 40 % |
| $ 500 mil a $ 1 M | 20 % | 50 % | 40 % |
| $ 1 M a $ 3 M | 20 % | 40 % | 60 % |
| $ 3 M a $ 5 M | 25 % | 40 % | 60 % |
| $ 5 M a $ 7 M | 30 % | 40 % | 60 % |
| $ 7 M a $ 10 M | 35 % | 40 % | 60 % |
| $ 10 M a $ 15 M | 40 % | 40 % | 60 % |
| $ 15 M en adelante (4 franjas) | 35 % | 40 % | 60 % |

**Pago a plazos** (condonación de capital según el número de cuotas):

| Franja de saldo | 2 cuotas | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|
| $ 10 mil a $ 500 mil | 0 % | 0 % | 0 % | 0 % | 0 % |
| $ 500 mil a $ 1 M | 30 % | 30 % | 25 % | 15 % | 5 % |
| $ 1 M a $ 5 M | 35 % | 35 % | 30 % | 20 % | 10 % |
| $ 5 M a $ 10 M | 35 % | 35 % | 30 % | 20 % | 10 % |
| $ 10 M a $ 15 M | 30 % | 30 % | 20 % | 20 % | 10 % |
| $ 15 M a $ 50 M | 25 % | 25 % | 15 % | 10 % | 5 % |
| $ 50 M en adelante | 25 % | 25 % | 20 % | 10 % | 5 % |

**Observaciones:**
- La tabla de plazos usa **franjas de saldo distintas** a las de la base: 9 contra 11.
- En pago único, el mínimo de la franja de $ 10 a $ 15 M (40 %) es mayor que el de las franjas más altas (35 %).
- Llega hasta **6 cuotas**.
- No depende de los días de mora: en la conversación del 14/10 la directora mencionó mora y cuotas, y esta tabla solo
  usa saldo y cuotas.
- La hoja Recaudo trae la condonación aplicada en cada pago como porcentaje: 0,5, 0,6, 0,7 y hasta 0,8. Supera el 60 %
  "especial", así que hubo excepciones.

## 6. Su herramienta actual (hoja Consulta_Cliente)

- Busca por identificación, celular o correo.
- Muestra los créditos del cliente (cartera, lote, producto, estado, casa de cobro, pagaré, juzgado y centrales), con
  10 teléfonos y 5 correos.
- Trae una **calculadora de negociación**:
  - condonación mínima, media y máxima sobre capital, intereses y otros conceptos;
  - cálculo por valor o por porcentaje;
  - **el ingreso neto para la empresa**: pago de capital, ingreso menos costo, honorarios de la casa, gastos e
    ingreso neto facturado.
- **El aplicativo ya reemplaza la búsqueda y el simulador.** Le falta ese cálculo de rentabilidad de la negociación
  (honorarios de la casa y costo de compra), que es nuevo frente a lo que sabíamos.

## 7. Frente al aplicativo: qué confirma y qué cambia

**Confirma lo que ya está:**
- los bloques 1 a 5 (identificación, contacto múltiple, proceso judicial, cesión y centrales, pagaré y garantías);
- la descarga y el cargue con su estructura;
- el precio de compra reservado.

**Cambia o falta (propuestas, no programadas):**
1. **Condonación:**
   - cambiar la matriz de política supuesta por las dos tablas reales (pago único con mínimo, máximo y especial, y
     plazos de 2 a 6 cuotas);
   - la atribución de cada cargo podría ser "mínimo", "máximo" y "especial".
2. **Franjas reales:**
   - 6 de días de mora en uso (de las 10 de la muestra), 11 de años y 12 de saldo (incluida "0. Cancelado");
   - y las 9 de saldo de la tabla de plazos.
3. **Precio por lote** (no por portafolio genérico): 14 lotes con su porcentaje.
4. **Dueño de la cartera** como dato de primer nivel: hay 5 y uno es cartera de un tercero.
5. **Estados reales:** Activo, Abonando, Cancelado, Cancelado (casa externa), Fallecido, Insolvencia, Recompra y
   Vendido. "Tipo de pago" (Pago total, Acuerdo de pago, Abono, Acuerdo terminado, Recompra banco) es aparte.
6. **Rentabilidad de la negociación:** ingreso neto después de honorarios de la casa y del costo de compra.
7. **Casas de cobro reales:** unas 20, con historial de asignación por corte; varias obligaciones están compartidas
   entre dos casas ("A - B").
8. **Cargue real:** normalizar "-" como vacío, mayúsculas, fechas en texto, números en texto, los encabezados de 2027
   y la columna repetida. Los 4 hallazgos graves se reportan antes de aplicar.
9. **Escala:** 153.000 obligaciones no caben en el almacenamiento del navegador (el tope de la demo es de unas
   900 obligaciones más). Cargar la base real exige la base de datos de producción o una demo con una muestra.
