# Verificación independiente de la carga a cobranzas_dev (2026-12-03)

Un agente aparte recalculó todo con su propio código desde los Excel y consultó la base solo en modo lectura. Aquí van
solo cifras agregadas: sin nombres, cédulas ni nombres de casas.

## Resultado: todas las cifras cuadran

| Punto | Excel | Base |
|---|---|---|
| Obligaciones | 152.973 | 152.973 |
| Capital comprado | 610.433.839.174,79 | igual |
| Capital actual | 537.597.733.694,70 | 537.597.733.694,75 |
| Valor pagado (ADA) | 12.370.578.334,25 | 12.370.578.334,49 |
| Valor de compra | 42.818.737.818,71 | +$16 por redondeo a 2 decimales |
| Total obligación | 967.362.440.369,21 | igual |
| Estados, dueños, carteras y compras | 8 / 5 / 6 / 14 | idénticos fila a fila |
| Titulares | 128.782 | 128.782 |
| Teléfonos y correos | ningún dato válido perdido | +4 teléfonos y +3 correos por 3 personas con dos tipos de documento |
| Pagos históricos | 19.314 | 19.311 (faltan los 3 con año 5026: $920.000) |
| Asignaciones | 1.446.893 históricas + 127.785 de noviembre | iguales, también por casa |
| Gestión | 668.221 / 424.452 / 365.014 | 668.219 (1 fila vacía y 1 sin fecha) / 424.452 / 365.014 |
| Extracto | 1.894; $2.000.992.078,67 | igual |
| Reportes de las casas | 369; $288.428.755 | igual |
| Comprobantes | 567 archivos: 397 únicos, 119 repetidos, 51 que no son soporte | 397 |

## Errores del cargador, corregidos el mismo día

1. **Gestión de agosto:** las operaciones de 16 dígitos vienen como número, y Excel solo guarda 15 cifras. Ahora se
   cruzan, en este orden:
   - por los 15 primeros dígitos;
   - por el número de tarjeta;
   - por la cédula, solo si el cliente tiene una única obligación y no hay evidencia contraria.

   En todos los casos se exige la cédula concordante. Esto elimina 460 ligas por cédula que contradecían el número.
2. **Casa vigente:** las obligaciones que no vienen en la asignación de noviembre conservaban la casa vieja. Ahora
   quedan sin casa vigente, y su historial sigue en `cb_asignaciones`.
3. **Casas:**
   - las erratas se unifican;
   - los destinos que no son casas (traslados, recompra, venta, fallecidos) quedan como ESPECIAL;
   - un encabezado repetido que se había creado como casa se ignora.

   Todo se configura en `01_insumo/config_cargue.json`, fuera de git.
4. **Teléfonos:** el tipo (celular o fijo) se deduce del número y no de la columna.

## Calidad de los datos del cliente (no se corrige sin preguntar)

1. **Recaudo histórico con filas repetidas:** 84 filas idénticas en todo ($45.378.005) y 118 que repiten operación,
   fecha y valor ($66.011.821). Puede tratarse de pagos reales iguales o de duplicados.
2. **6 obligaciones** en las que la hoja Recaudo suma exactamente $30.000.000 más que el "Valor Pagado" del ADA
   (ya visto en el análisis de noviembre).
3. **Extracto con 34 filas exactamente repetidas** ($40.740.000). Se cargaron todas, con un consecutivo en la llave.
   Hay que confirmar si son movimientos reales distintos.
4. **Movimientos que quizá no son pagos de clientes:** reversos, reintegros y cobros de IVA. Una cuenta tiene un solo
   movimiento de $1,20.
5. **No hay corte de octubre** en el historial de asignación: septiembre va hasta el 31/10. La "Casa de Cobro
   Asignada" del ADA difiere de la columna de septiembre en 21.417 obligaciones.
6. **Gestión de septiembre:** 79.028 filas traen un texto de 12 caracteres en lugar del número de obligación (145
   valores distintos). Quedan ligadas solo a la cédula.
7. **Teléfonos sospechosos:**
   - 34 números que aparecen en más de 20 clientes;
   - 58 números con todos los dígitos iguales;
   - unos 7.500 números de 9 dígitos;
   - 36.651 fijos sin indicativo.

   Se cargaron todos; falta definir con el cliente cuáles se marcan.
8. **Fuente:**
   - 67 obligaciones canceladas tienen saldo mayor que $1;
   - 28 tienen capital actual negativo;
   - 6.289 no cumplen capital = actual + pagado + condonado;
   - 637 identificaciones tienen más de un nombre.
9. **Comprobantes:** 2 descargas incompletas y 12 archivos ".descarga" que podrían ser soportes perdidos. Además, 77
   quedaron sin marca.
10. **Pagos con año 5026** (3, $920.000): no se cargan hasta que el cliente confirme que el año es 2026.
