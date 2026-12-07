# API de Cobranzas sobre la Plataforma: plan por módulos (v1, 2026-12-03)

Base: el modelo `cb_*` (`db/migraciones/cb_0001_modelo.sql`) y el núcleo de la Plataforma (ingreso Argon2id con cookie,
usuarios por empresa, perfiles, auditoría, `ip_cliente` y bloqueo tras 5 intentos). Patrón de
`rutas/telemercadeo.py`, con una diferencia clave: **todo lo pesado se resuelve en el servidor** (listas paginadas,
filtros, búsquedas e indicadores). Al navegador solo llega la página que se está viendo y la ficha abierta. Los
volúmenes son 153.000 obligaciones, 1,5 M de gestiones y 1,6 M de asignaciones.

Router: `api/app/rutas/cobranzas.py` → `/api/cobranzas/*`. Todas las consultas van parametrizadas y filtran por
`empresa_id` de la sesión y por perfil. Todo texto que entra se limpia (`< >`), y todo cambio queda en `auditoria`
y en `cb_cambios`.

## Perfiles y alcance de datos

| Perfil | Ve | Hace |
|---|---|---|
| asesor | Su cartera: las obligaciones asignadas a su casa en el periodo vigente | Gestiona, agenda y negocia dentro de sus atribuciones |
| supervisor (coordinador de casa) | Toda la cartera de su casa | Lo del asesor, más reasignar dentro de su casa e indicadores de su casa |
| operativo / recaudo | Toda la empresa (sin el valor de compra) | Cargues de extracto y reportes, comprobantes, aplicación (módulo 3) |
| direccion | Todo, incluido el valor de compra | Aprobaciones, políticas, reparto e indicadores globales |
| admin | Todo | Usuarios, casas, parámetros |

`valor_compra` y `precio_pct` solo salen en las respuestas a dirección. Se filtran en el servidor, también en las
descargas.

## Módulo 1 · Cartera, ficha y gestión (para el primer enlace) · 2 a 3 días

| Ruta | Qué hace |
|---|---|
| `GET /cartera` | Lista paginada (50 por página) con filtros en el servidor: casa, estado, franja de mora, franja de saldo, cartera, dueño, compra, con o sin gestión reciente. Búsqueda por cédula, nombre, operación o teléfono. Orden por prioridad |
| `GET /cartera/resumen` | Totales del filtro actual: obligaciones, clientes, capital actual, distribución por estado y franja |
| `GET /titular/{id}` | Ficha: datos, obligaciones con saldos (sin valor de compra salvo dirección), teléfonos y correos, documentos, centrales, jurídico, insolvencia, novedades, cuenta de recaudo de cada cartera |
| `GET /titular/{id}/historial` | Gestiones y pagos paginados, y asignaciones por mes |
| `POST /gestion` | Registra la gestión con el árbol (contactabilidad → resultado → detalle; tercero obligatorio en contacto indirecto), compromiso de pago y próximo contacto |
| `POST /telefono` · `PATCH /telefono/{id}` | Agrega teléfono (origen ASESOR); inactiva con motivo obligatorio y pasa a la lista negra; marca autorizado |
| `GET /salud/conteos` | Solo dirección y admin: los mismos agregados de `conteos.py` (obligaciones, titulares, sumas de capital, asignaciones por periodo y por casa, gestiones, movimientos, pagos), para que Plataforma contravalide la carga desde la API |
| `GET /tablero` | Indicadores de dirección calculados en SQL: cartera por estado, casa, franja y dueño; gestión del mes; recaudo histórico por mes |
| Tiempos | Este chat: módulo 1, 2 a 3 días. Plataforma: instancia y base, medio día; carga con contravalidación, un día |
| Pruebas | `prueba_api_cobranzas.py`: empresa al azar con datos ficticios; permisos por perfil (el asesor no ve otra casa, nadie ve el valor de compra salvo dirección), paginación, filtros y XSS |

Front: se adapta el prototipo con una capa de servidor, como en Telemercadeo. Las vistas de cartera, ficha, gestión y
tablero leen estas rutas en lugar del estado en memoria; el resto de módulos se ve como "próximamente".

## Módulo 2 · Negociación, acuerdos y reparto · 3 a 4 días

- Simulador con la **política real** (pago único con mínimo, máximo y especial; plazos de 2 a 6 cuotas), atribuciones
  por cargo, comité de excepciones con historial.
- Acuerdos de pago con plan de cuotas, cumplimiento e incumplimiento por asesor y casa.
- **Cargues:** reparto del mes (por plantilla o regla) con historial de asignación, y el **módulo de modificación por
  plantilla**: se eligen columnas, se descarga el Excel, se carga por operación, queda la versión anterior y se puede
  reversar.
- Perfil jurídico y seguimiento de insolvencias.

## Módulo 3 · Aplicación de pagos · 4 a 6 días

- Cargue del extracto por cuenta (CSV o Excel, formato parametrizado; varias veces al día; filtra lo que no es
  recaudo).
- Bandeja de comprobantes: el asesor los sube y financiero los ve.
- Motor de cruce: referencia/cédula, valor y fecha, cuenta = cartera, reportes de las casas y comprobantes. Propone
  cruces con puntaje; financiero acepta. Aplica por obligación con prorrateo, tope de condonación, pagos en bloque y
  nunca sin movimiento.
- Partidas sin identificar, alertas de auditor, paz y salvos.
- Lectura de comprobantes con IA: se prueba aquí, después de entrenar con la historia identificada.

## Entrega a Plataforma (cada archivo con el sí de Mario en ese chat)

1. `cb_0001_modelo.sql`: Plataforma lo numera y lo integra; lo aplica `arranque.sh`.
2. `rutas/cobranzas.py`, sus pruebas y el `index.html` construido, por módulo, con una auditoría independiente antes
   de cada entrega.
3. Carga de datos: se corren los cargadores desde este PC contra la base del cliente, con `COBRANZAS_DB` (cadena de
   conexión puesta por quien corre) y `COBRANZAS_SIN_ORIGINAL=1` (la fila cruda del ADA no sube). Al terminar se
   corre `herramientas/cargue/conteos.py` y se comparan las cifras con las de la base local:

| Conteo | Base local (referencia, ADA corte octubre, 2026-12-04) |
|---|---|
| obligaciones / titulares | 152.973 / 128.782 |
| capital inicial / actual | 610.433.839.174,79 / 535.128.332.549,73 |
| asignaciones históricas / noviembre / sin casa vigente | 1.446.893 / 127.785 / 25.188 |
| pagos históricos (valor) | 20.416 (13.177.860.468,11) |
| gestiones / con obligación (agosto a noviembre) | 2.870.370 / 2.635.520 |
| movimientos (valor) / reportes (valor) / comprobantes | 1.894 (2.000.992.078,67) / 369 (288.428.755) / 397 |
| valor pagado / insolvencias / novedades / casas | 13.149.150.468,43 / 233 / 4.921 / 38 |

**Prueba anonimizada** (`herramientas/prueba/copiar_anonimizado.py`, muestra de 30.000 titulares, ensayo local del
2026-12-07 con la gestión de agosto a noviembre): 35.835 obligaciones, capital inicial 145.896.575.623,35 y actual
127.574.218.451,67, valor pagado 3.194.095.049,16, 338.730 asignaciones históricas y 29.885 de noviembre (5.950 sin casa
vigente), 658.803 gestiones (603.412 con obligación), 4.771 pagos históricos por 3.193.935.049,10, 40.994 teléfonos,
16.789 correos, 1.172 procesos, 56 insolvencias, 1.133 novedades; extracto (1.894), reportes (369) y comprobantes (397)
completos con cédulas inventadas; 38 casas y 5/9/15 dueños, carteras y compras. Ocupa 515 MB.
