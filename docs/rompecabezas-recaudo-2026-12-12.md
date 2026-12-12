# Rompecabezas del recaudo: ¿cuadran las piezas? (2026-12-12)

Pedido de Mario: antes de construir la aplicación automática de pagos, la lógica del negocio tiene que estar clara y
las cifras tienen que cuadrar. "El aplicativo es el core: sobre la base se aplican pagos, paz y salvos y acuerdos."

Herramienta: `herramientas/analisis/rompecabezas.py [AAAA-MM]` (lee la base local con la información real; imprime solo
cifras agregadas). Mes analizado: **octubre de 2026**, el único con todas las piezas a la vez.

## Las piezas

| Pieza | Qué es | Octubre |
|---|---|---|
| A · ADA (hoja Recaudo) | Lo que la empresa dio por aplicado | 1.059 pagos por $758.458.068 |
| M · Extracto | La plata que entró a las cuentas (4 cuentas con movimiento en octubre) | 714 movimientos de recaudo por $959.326.160; solo 164 traen cédula |
| C · Comprobantes | El soporte que suben las casas | 397 de 2 casas; 247 con valor en el nombre del archivo; sin fecha leída todavía |
| R · Reportes de las casas | Lo que la casa dice que recaudó | 1 con fecha en octubre (los demás son de noviembre) |
| G · Gestiones | Lo que registró el asesor ("Ya pagó", acuerdo, paz y salvo…) | 3.198 entre mediados de agosto y octubre |

## Lo que muestra el cruce (supuestos: mismo valor ±$1, ±3 días; gestión de pago o acuerdo 45 días antes)

Verificación independiente (12/12): las seis cifras se reproducen con código propio. Corregido tras ella: un
movimiento con otra cédula ya no cuenta como candidato y los comprobantes sin valor leído van aparte.

**1. ¿El pago del ADA está en el extracto?**

| | Pagos | Valor |
|---|---:|---:|
| Con la misma cédula | 83 | $75.471.633 |
| Solo por valor y fecha (un candidato sin cédula) | 217 | $148.494.516 |
| Varios candidatos posibles | 154 | $86.880.000 |
| No aparece | 605 | $447.611.919 |

**2. ¿Tiene comprobante de la casa?** Mismo valor: 86 ($33,9 M) · otro valor: 69 ($33,5 M) · comprobante sin valor leído: 166 ($161,1 M) · ninguno: 738 ($530,0 M).
Solo 2 casas subieron comprobantes de octubre.

**3. ¿Hubo una gestión de pago o acuerdo antes?** Sí: 365 ($288,6 M) · no: 694 ($469,8 M).

**4. Piezas completas por pago** (E = extracto, C = comprobante, G = gestión): con las tres, 82 pagos ($56,8 M); sin
ninguna, 496 ($339,2 M). En "solo valor y fecha" un mismo movimiento puede servir a varios pagos: el cruce aún no es uno a uno.

**5. Extracto sin pago del ADA que lo explique:** 365 movimientos por $707,1 M. Entre los 28 mayores a $5 M ($447,9 M)
hay pagos a proveedores e interbancarios entre empresas: no son pagos de titulares. Confirma lo que dijo el coordinador
el 9/12: el extracto crudo trae movimientos que no son recaudo, y por eso ellos entregarán solo el recaudo depurado.

**6. Comprobantes sin pago en el ADA del mes:** 48 de 397.

## Lo que esto dice de la lógica del negocio

1. **Hoy no hay una llave común** entre el pago del ADA, el movimiento del banco y el comprobante: solo 164 de 714
   movimientos traen cédula y el ADA de octubre no trae canal ni cuenta. Sin llave, el cruce se hace por valor y fecha,
   y en 154 pagos hay varios candidatos. **La llave que usa el coordinador (cuenta-fecha-valor) y la relación de
   cuentas por cartera son indispensables** (pendientes del cliente).
2. **El 57 % de los pagos del ADA de octubre (605 de 1.059) no aparece en el extracto que tenemos.** Explicaciones posibles, por
   verificar: pagos en cuentas que no están en ese extracto (el cliente tiene cerca de 9 cuentas y el extracto trae 4
   con movimiento), pagos consolidados por las casas, o valores distintos (pago desagregado: lo que paga el titular
   incluye honorarios e IVA de la casa, y el ADA registra la solución).
3. **Los comprobantes casi no traen el valor leído** (166 sin lectura); de los que sí, 86 igualan el pago del ADA y 69
   no. Hace falta leer el valor del comprobante (IA) antes de concluir sobre el pago desagregado.
4. **La gestión no siempre acompaña al pago:** en dos de cada tres pagos no hay una gestión de pago o acuerdo antes.

## Flujo que debe quedar en el aplicativo (propuesta para validar con la Dra.)

1. El asesor registra la gestión ("confirma pago") y sube el comprobante → queda **Por confirmar**.
2. Recaudo carga el extracto depurado de cada cuenta → el sistema cruza comprobante ↔ movimiento por la **llave
   cuenta-fecha-valor** (y cédula cuando venga).
3. **Validación humana** (la persona de aplicación da el OK, pedido del 9/12).
4. **Aplicación al saldo**: baja el saldo capital vigente sin tocar el inicial, mueve el estado (abonando, cancelado)
   según el tipo de pago, cumple cuotas del acuerdo y deja la condonación.
5. Paz y salvo cuando el saldo queda en cero.
6. Lo que entra al banco sin comprobante queda en **Plata sin dueño** hasta identificarlo.
Cada paso deja quién, cuándo y por qué.

## Preguntas para la Dra. y su equipo

1. ¿El valor del ADA es la solución (sin honorarios ni IVA de la casa) y el del banco el total pagado?
2. ¿Qué cuentas reciben recaudo y de qué cartera es cada una? (relación prometida el 9/12)
3. ¿Las casas consignan pago por pago o en bloque?
4. ¿Por qué octubre trae vacíos el canal y la cuenta en el ADA?
5. ¿Qué significan las marcas de los comprobantes (OK, NO_REGISTRA, NO_ES, sin marca)?

## Siguiente paso

Repetir el cruce cuando lleguen el extracto depurado y la relación de cuentas, y con el recaudo de diciembre en
paralelo al proceso manual. La meta: que cada peso del ADA tenga su movimiento en el banco y su soporte, o una razón
conocida.
