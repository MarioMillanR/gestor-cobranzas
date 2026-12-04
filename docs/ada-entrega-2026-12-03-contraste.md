# ADA consolidada del 3/12 frente al corte de septiembre y al insumo cargado (2026-12-04)

Archivo: `01_insumo/03_bases/ADA_Consolidada_entrega_2026-12-03/` (161 MB, compartido por la coordinadora del
cliente el 4/12; SHA-256 `20ad2f21…1ece`). Solo cifras agregadas; sin nombres ni datos de personas. Scripts de
contraste en el scratchpad de la sesión (lectura; no tocan la base).

## Qué trae

| | Corte sept | Entrega 3/12 |
|---|---|---|
| Hojas | Políticas, Consulta, ADA, Recaudo | Las mismas |
| Obligaciones | 152.973 | 152.973 (+18 filas vacías al final, sin operación) |
| Columnas ADA | 164 | 166: `transuniion` y `fallecidos` nuevas |
| Pagos en Recaudo | 19.314 por $12.400,6 M | 20.422 por $13.179,2 M |
| Recaudo de octubre | — | **1.062 pagos por $758.828.068** (1 al 31 de octubre, 4 casas) |

Es el **corte a octubre** que faltaba. Las mismas 152.973 operaciones (ninguna nueva ni retirada). Capital, total y
valor de compra iguales al centavo.

## Qué cambió en las obligaciones (operaciones comunes)

- Valor pagado: +$778,6 M (1.077 obligaciones). Capital actual: $537.597,7 M → $535.128,3 M.
- Estado: 475 Activo → Cancelado, 129 Activo → Fallecido, 82 Activo → Abonando, 44 Abonando → Cancelado,
  10 Activo → Insolvencia, 10 Cancelado → Abonando (a revisar), 2 Abonando → Recompra.
- Condonación de capital +$1.268,6 M; condonado por fallecido +$513,6 M (130 obligaciones).
- Casa asignada cambió en 274; mora y años de mora recalculados en todas.
- Fallecidos nuevos: la columna `fallecidos` trae la cédula del titular en 129 obligaciones, todas en estado Fallecido.
- `transuniion`: un número de 20 dígitos en 52.010 obligaciones (38.319 distintos), que no coincide con la operación, el
  crédito ni la cuenta. Probablemente el número reportado en la central: **por confirmar**.
- **Corrección (mismo día):** la columna `2026-09-04` repetida NO es nueva; ya venía en el corte de septiembre
  (`docs/ada-corte-septiembre-analisis-2026-11-12.md`, "encabezado repetido") y no cambió. La ADA nueva **no trae la
  asignación de octubre** como columna mensual.

## Comparación detallada (agregada a pedido de Mario, 2026-12-04)

| Estado | Sept (obligaciones · capital actual) | Octubre | Cambio |
|---|---|---|---|
| Activo | 126.149 · $517.020,5 M | 125.453 · $514.202,2 M | −696 |
| Abonando | 1.865 · $15.632,6 M | 1.910 · $15.790,5 M | +45 |
| Cancelado | 8.022 | 8.531 | +509 |
| Cancelado en otra casa | 12.850 | 12.850 | = |
| Fallecido | 3.398 | 3.528 | +130 |
| Insolvencia | 341 · $4.040,9 M | 351 · $4.200,2 M | +10 |
| Recompra | 274 · $0 | 276 · $27,5 M | +2 (ahora con capital) |
| Vendido | 74 | 74 | = |

- **Pagos agregados a meses ya cerrados:** la ADA nueva trae 46 pagos más entre abril y septiembre, por ≈ $19,8 M
  (abril +2, mayo +3, junio +3, julio +1, agosto +13 y septiembre +24). El recaudo de un mes cerrado puede cambiar
  después: el aplicativo debe guardar la versión de cada corte.
- **Recompras:** las 274 obligaciones que estaban en una casa de recompra pasaron a otra casa (las 274 casas cambiadas).
- **Capital por dueño:** baja en los cinco dueños; la mayor caída es la del dueño principal (−$1.315,9 M).

## Contraste con lo que ya está cargado

- **Extracto (PAGO.xlsx):** cubre del 1/9 al 16/11; octubre tiene 714 movimientos por $959,3 M. De los 1.062 pagos de
  octubre del ADA, 462 tienen un movimiento del mismo valor a ±3 días, y solo 81 con la misma cédula. El resto: pagos en
  bloque, otras cuentas o un registro distinto. Es el insumo para el motor de cruce (módulo 3).
- **Comprobantes (397, octubre de dos casas):** 246 de las 279 cédulas de los comprobantes tienen pago en octubre en el
  ADA. Con el mismo valor exacto, 93 de 220. En 93 casos el comprobante es menor que el pago del ADA (razón frecuente
  ≈ 0,42), y en 26 casos es mayor. **Hipótesis por verificar:** varios comprobantes por un pago, o el ADA registra un
  valor distinto del consignado (pago desagregado). No se concluye sin la respuesta del cliente.
- **Reportes PAGOS_ de las casas:** van del 28/10 al 30/12; 95 de 358 cuadran por cédula y valor con el Recaudo del ADA
  (el resto es de noviembre, que el ADA aún no trae).

## Preguntas para la directora

1. ¿`transuniion` es el número reportado a la central?
2. ¿Nos pueden enviar la asignación de octubre (no viene como columna mensual)?
3. Los 10 que pasaron de Cancelado a Abonando: ¿reversos?
4. En octubre el Recaudo trae vacíos el canal y la cuenta bancaria: ¿se pueden llenar? Sin la cuenta, el cruce con el
   extracto es más débil.
5. ¿Por qué un comprobante vale menos que el pago del ADA (razón ≈ 0,42)?

## Qué implica para la carga

Para cargar este ADA en lugar del de septiembre:

- cambiar `ARCHIVO` y la fecha de corte (31/10) en `cargar_ada.py`;
- saltar las 18 filas sin operación;
- tratar `transuniion` y `fallecidos` (hoy solo quedan en la copia cruda local).

Se hace con el sí de Mario, junto con B1 y B2.
