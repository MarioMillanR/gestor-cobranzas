# Plan de arranque con el insumo real (propuesta, 2026-12-03, por aprobar)

Mario pidió "manos a la obra con lo que tenemos". Base: el inventario `docs/solicitudes-entrega-2026-12-01.md`,
el requisito `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md` y la Plataforma (fase 6 = Cobranzas).

## Por qué en dos etapas

Los datos son **reales y personales**. La Plataforma exige, antes del primer cliente con datos reales, firewall de
aplicación, Defender y el acuerdo de tratamiento de datos (Ley 1581), y para Cobranzas estima una instancia propia
de unos $860.000 al mes. Eso se decide con Mario y se hace desde el chat de Plataforma. Mientras tanto, **todo lo que
no depende de Azure se puede construir y probar ya en el equipo**, con el SQL Server local (está instalado y
corriendo) y sin que ningún dato salga del PC.

## Etapa A · En el equipo (no toca Azure ni Plataforma)

| # | Qué | Resultado verificable |
|---|---|---|
| A1 | **Modelo de datos real** `cb_*` en SQL Server, a partir de las columnas reales: ADA (126/164 columnas), asignación, gestión, extracto, PAGOS de las casas y comprobantes. Con las convenciones de la Plataforma (empresa_id, UTC, idempotente) para pasarlo tal cual a Azure | Script de migración y `docs/modelo-de-datos.md` reescrito |
| A2 | **Cargadores** de cada archivo real a la base local: base maestra, asignación y su historial mensual, gestión histórica, extracto, PAGOS y comprobantes (índice de archivos por cédula, valor y fecha) | Conteos y saldos que cuadran con los Excel, confirmados por una verificación independiente |
| A3 | **Motor de aplicación v0** sobre octubre y noviembre: cruzar extracto ↔ PAGOS de las casas ↔ comprobantes ↔ cartera, con reglas (referencia = cédula, valor y fecha, cuenta = cartera) y un tablero de cuánto se identifica solo y qué queda para revisión | Porcentaje identificado por regla y lista de casos sin cruzar |
| A4 | **Reglas de negocio** que ya están claras: los 5 tipos de pago y los estados, el descuento proporcional entre obligaciones, el tope de condonación, el saldo inicial frente al vigente y los campos calculados diarios. Los intereses propios quedan con la regla por definir | Pruebas con casos reales |

## Etapa B · En Azure (requiere el sí de Mario en el chat de Plataforma)

- Instancia del cliente (como la de GyF) con la seguridad exigida para datos reales.
- Migración `cb_*` y rutas de la API de Cobranzas sobre el núcleo común (ingreso, perfiles, auditoría).
- Pantallas del prototipo conectadas a la API, priorizando lo de la beta de enero: consola del asesor, cargues,
  aplicación de pagos y tableros.

## Decisiones que necesito de Mario

1. **Aprobar la etapa A** en el equipo con los datos reales (nada sale del PC; el código queda en el repo sin datos).
2. Después, para la etapa B: instancia propia del cliente, su costo y la seguridad para datos reales.
