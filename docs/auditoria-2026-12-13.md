# Auditoría completa del aplicativo · 2026-12-13

Pedido de Mario: "aquí no podemos cometer ninguna clase de error". Seis auditores trabajaron cada uno por su lado y en paralelo, solo leyendo:

1. Reglas de negocio y cifras.
2. API y cuadre contra la base local.
3. Dashboards e indicadores.
4. Flujo del dinero (recaudo, conciliación y paz y salvo).
5. Seguridad y permisos.
6. Errores de ejecución.

Varios ejecutaron el código real en un navegador sin conexión; otros lo reprodujeron con código propio en Python o con consultas SQL. Claude volvió a revisar en el código los hallazgos críticos.

Ningún auditor cambió nada. Los arreglos se hacen por olas y cada ola necesita la aprobación de Mario. Este documento no trae nombres ni datos personales: solo conteos, sumas e ids internos.

## Lo que SÍ cuadra (comprobado)

- **Tablero de dirección contra SQL propio:**
  - 152.973 obligaciones y 128.782 titulares.
  - Capital inicial $ 610.433.839.174,79, capital actual $ 535.128.332.549,73 y pagado $ 13.149.150.468,43.
  - Estados, franjas, dueños, casas y compras cuadran al peso.
  - Gestión por mes: agosto 668.219, septiembre 424.452, octubre 796.093 y noviembre 981.606.
- **Coordinador de la casa 72:** 35.155 obligaciones, 34.515 titulares y $ 19.623.127.679,71 de saldo, exacto. Sus tres asesores suman 35.155 sin cruces. Un asesor no abre la ficha de otro ni lo encuentra en la búsqueda.
- **Cargue contra los documentos del 3/12:** obligaciones, titulares, estados, asignaciones, extracto, reportes de casas y comprobantes cuadran. Además: ninguna asignación duplicada, ninguna fecha futura y ningún texto truncado.
- **Pago desagregado:** en más de 400.000 casos la suma es exacta y nunca hay valores negativos. El ejemplo de la Dra. cuadra ($ 800.000 + $ 200.000 + $ 38.000).
- **Plan de cuotas:** la suma de las cuotas siempre da el valor del acuerdo.
- **El mismo movimiento bancario nunca se aplica dos veces.**
- **Sin inyección SQL:** la API usa parámetros en todas las consultas.
- **Pantallas:** todas las vistas de los seis perfiles abren sin error. Las cuatro confirmaciones nuevas, la excepción, "+ Agregar", los filtros en cápsula y el Excel funcionan en la demo.

## Ola 1 · urgente: datos que se dañan, dinero mal aplicado y permisos rotos (en vivo)

| # | Hallazgo | Dónde | Verificado |
|---|---|---|---|
| 1.1 | **En la cartera real, los titulares sin ficha completa comparten UNA misma lista de teléfonos y terceros.** Un número agregado antes de que cargue la ficha se guarda en todos esos titulares y queda persistido. | `02-datos.js` `expandir` + `api/cobranzas.py:251` | Claude, en el código |
| 1.2 | **Cada casa toma su propio último periodo de asignación.** Las casas sin asignación de noviembre siguen viendo su cartera de septiembre, que ya es de otras casas. Unas 79.000 obligaciones quedan visibles y gestionables en dos casas a la vez. | `api/cobranzas.py:102-108` | Claude, en el código, y el auditor con SQL |
| 1.3 | La caché del tablero se consulta antes de revisar el perfil: un asesor puede ver el tablero de su casa. | `api/cobranzas.py:453` | Claude |
| 1.4 | La API le manda al asesor el capital comprado. Se esconde en la pantalla, pero se ve con F12. | `api/cobranzas.py:153, 224` | auditor |
| 1.5 | **El recaudo del mes del asesor sale en $ 0 en la cartera real**, porque los pagos reales llegan sin asesor. | `api/cobranzas.py:301`; `08-consola.js:142` | Claude |
| 1.6 | **La misma plata aplicada dos veces:** un soporte que sigue vivo después de aplicar la solicitud, el soporte que sobra en una revisión, el abono de la pasarela aplicado otra vez a mano, y el mismo extracto en CSV y en Excel. | `11:41,63`; `10:63,105,136`; `03:610` | reproducido con el código real |
| 1.7 | **El sobrepago pierde el excedente:** no queda como saldo a favor y la casa cobra honorarios sobre el excedente. | `03-reglas.js:337,347,351` | Claude y dos auditores |
| 1.8 | Paz y salvo RETENIDO cuando la última gestión es Confirma cuota, Confirma promesa o Pago no registrado. | `03-reglas.js:357` | Claude |
| 1.9 | Lo que se rompió con los cambios de hoy: "Aplicar sugerencia" traba el simulador; "Cambiar el acuerdo" solo deja cuotas; Mi cartera usa tres escalas de color en la misma fila; el estado de Mis solicitudes no coincide con el filtro; "Confirma promesa" se puede repetir sin límite. | `06:226,317`; `08:118,175,186`; `11:129`; `08:542` | reproducido |
| 1.10 | Uso de `esc()` dentro de onclick en el teléfono de la ficha (regla del proyecto: va `jsq()`), y unos 150 casos de ids sin `jsq()`. | `08-consola.js:381` y otros | Claude |

## Ola 2 · cifras que no cuadran con su detalle o con otra pantalla

**Recaudo y plata sin dueño**
- 2.1 La lista de "Recaudo del mes" suma pagos en tránsito y rechazados que el número de arriba no cuenta (`08:665`).
- 2.2 "Plata sin dueño": el Tablero muestra $ 47,4 M y Conciliación $ 24,9 M (`05:73` contra `07:8`).
- 2.6 El recaudo por portafolio suma pagos en tránsito y rechazados (`05:196`).

**Acuerdos, gestiones y promesas**
- 2.3 "Acuerdos del mes": Mi cartera muestra 32 y $ 773 M; Mi dashboard, 17 y $ 381 M (`08:139`).
- 2.4 El contador "Sin gestión" no coincide con las filas rojas (`08:159` contra `:176`).
- 2.5 Informes incluyen coordinadores y SISTEMA, y Productividad no (`05:1106`).
- 2.10 En la tabla de acuerdos, cada fila muestra lo que paga el titular y el total muestra solo la solución (`05:519`, `08:659`).
- 2.11 Reactivar un acuerdo roto cuenta el pago dos veces (`03:352`).
- 2.17 El informe de promesas usa otra definición de "cumplida".

**Cálculos y fechas**
- 2.7 Cuando no hay base para calcular, sale 0 % en vez de "Sin dato" (`pct()` en varias pantallas).
- 2.8 La proyección de cierre se infla los días 29, 30 y 31: el 31/12 daría $ 91 M en lugar de $ 30 M (`03:398`).
- 2.9 El acuerdo de SMS promo hecho en el simulador guarda 48 % de descuento cuando el real es 60 % (`06:181`).
- 2.12 Los días hábiles no saltan festivos, así que el paz y salvo sale un día antes (`02:611`).
- 2.13 Las cuotas van cada 30 días y no cada mes; con primera cuota el 31/01 no hay cuota en febrero (`03:90`).
- 2.14 El redondeo a $ 1.000 condona hasta $ 499 sin aprobación (`06:186`).

**Datos de la base**
- 2.15 Se inventa la fecha de mora 2020-01-01 en 16.310 obligaciones activas sin fecha (`api:154`).
- 2.16 234.850 gestiones sin obligación (ligadas solo por cédula) no se ven en la ficha. 1.169 titulares sin cédula se funden en uno. El primer mes del recaudo del tablero sale cortado.

## Ola 3 · estructural: diseño con la Plataforma y decisiones

- 3.1 **El estado compartido viaja entero a cualquier usuario y los permisos solo existen en la pantalla.** Un asesor podría leer o reescribir políticas, acuerdos, auditoría y cambios de otros. Hay que validar perfil y casa en el servidor o pasar a tablas `cb_*` con permisos. Esto lo diseña Infraestructura y lo aprueba Mario.
- 3.2 **Archivos:** cualquier usuario de la empresa lista y descarga cualquier comprobante.
- 3.3 **Perfiles globales:** un usuario `operativo` o `recaudo` de otro aplicativo ve toda la cartera. Un usuario sin `referencia` entra como el primero de su perfil.
- 3.4 **La ficha trae obligaciones de otras casas del mismo titular**, y se pueden negociar con la atribución propia.
- 3.5 **El cruce del extracto no usa la referencia (cédula) y toma el primer movimiento**, no el más cercano.
- 3.6 **Nombres reales del cliente y de la directora en archivos versionados.** Pesa más porque el repositorio es la plantilla.
- 3.7 **En el servidor, el paz y salvo programado no se emite solo:** no existe la tarea.
- 3.8 **El cierre de mes toma la foto el día en que se cierra**, no la del último día del mes.

## Decisiones de negocio para Mario o la Dra.

- **Casas sin asignación de noviembre:** su cartera de septiembre, ¿ya no es suya? Lo más probable es que no, porque la asignación de noviembre la reparte entre otras casas. Además hay 604 obligaciones con saldo que quedaron sin casa en noviembre.
- **Cambio de casa entre el acuerdo y el pago:** ¿a qué casa se le liquidan los honorarios, a la que pactó o a la actual?
- **Pago que llega con la referencia de un acuerdo incumplido:** ¿lleva honorarios?
- **Pago mayor que el saldo:** ¿se devuelve o se aplica a otra obligación del mismo titular?
