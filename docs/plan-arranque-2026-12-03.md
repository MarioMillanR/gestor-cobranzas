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

## Camino al enlace del cliente (respuesta de Infraestructura y Telemercadeo, 2026-12-03)

**Cómo se hizo GyF:**
- **Instancia propia:** `app-datamark360-gf` + `sqldb-gf`, en el plan B1 compartido.
- **Subdominio:** grupofinanciero.datamark360.com.
- **Montaje:** el script `infra/crear-azure.ps1`; medio día de trabajo más la espera del DNS.
- **Front:** se adaptó con una capa que habla con la API, pero cada usuario recibe todo su perfil. Para Cobranzas no
  sirve: las listas, los filtros y los indicadores deben ir en el servidor.

**Para Cobranzas:**
- **API:** `/api/estado` no sirve (tope de 12 MB). Hacen falta `api/app/rutas/cobranzas.py`, con las tablas `cb_*` y
  consultas paginadas, y entregar por módulos.
- **Instancia:** propia, `app-datamark360-<clave>` + `sqldb-<clave>` + `<subdominio>.datamark360.com`.
- **Base:**
  - Basic no sirve (tope de 2 GB). La recomendada es S1 (≈ USD 30 al mes); S0 (≈ USD 15) sirve para arrancar.
  - El JSON crudo del ADA (1,4 GB) no va a Azure: se queda en el PC o en almacenamiento frío.
  - Con 50 usuarios hará falta plan propio (P0v3, ≈ USD 70 al mes).
- **Seguridad para datos reales:** hoy no está ni en GyF. Hace falta el acuerdo de tratamiento de datos (Ley 1581)
  firmado, Defender para SQL (≈ USD 15 al mes), auditoría de SQL y una retención de respaldos mayor. El WAF
  (≈ USD 35 al mes) es opcional. El doble factor está decidido pero no construido.
- **Datos:** la migración `cb_` la integra Plataforma. Los cargadores corren desde este PC contra la base del
  cliente, con conteos que Plataforma contravalida. Nunca pasan por el repo ni por ningún chat.

**Decisiones de Mario (en el chat de Infraestructura):**
1. Instancia real con datos reales del cliente.
2. Clave de la empresa y subdominio.
3. Talla de la base y la seguridad (Defender, auditoría, WAF).
4. El acuerdo de tratamiento firmado, o su decisión explícita de cargar sin él.
5. El sí para cada archivo que entre al repo.

**Orden:**
1. Acuerdo y decisiones.
2. Instancia y base (medio día).
3. Migración y API del módulo 1 (este chat).
4. Carga y contravalidación.
5. Dominio y usuarios del cliente → enlace.

Mientras tanto, solo existe la demo con datos ficticios en la instancia de prueba.
