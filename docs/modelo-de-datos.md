# Gestor de Cobranzas · Modelo de datos real (`cb_*`, v1 del 2026-12-03)

Reemplaza al modelo del prototipo, que guardaba todo en el navegador; esa versión sigue en el historial de git. Está
armado sobre las **columnas reales** del insumo del cliente: ADA, asignación, gestión de las casas, extracto, PAGOS de
las casas y comprobantes. El perfil de columnas (tipos, vacíos y largos, sin datos) se sacó el 2026-12-03, y las
relaciones exactas del ADA están en `docs/ada-corte-septiembre-analisis-2026-11-12.md`.

- **Estructura:** `db/migraciones/cb_0001_modelo.sql` (30 tablas; revisada por Plataforma el 2026-12-03: índices por empresa_id en todas, validaciones de valores, llaves foráneas compuestas por empresa en obligaciones, pagos y asignaciones, SHA-256). La copia cruda del ADA va aparte en `db/local/local_cb_original.sql`: solo en la base local, comprimida, nunca a Azure. Es idempotente y va sobre el núcleo de la
  Plataforma (`empresas`, `usuarios`, `auditoria`…).
- **Base local:** `cobranzas_dev`, en el SQL Server del equipo (`C:\SQLData`). Se crea o actualiza con
  `python -X utf8 herramientas/migrar_local.py`. Los datos reales viven solo ahí; el repo guarda solo la estructura.
- **Convenciones de la Plataforma** (para pasar a Azure sin cambios):
  - toda tabla lleva `empresa_id`, y sus índices empiezan por `empresa_id`;
  - fechas en UTC y dinero en `DECIMAL(18,2)`;
  - el vacío "-" del cliente se guarda como nulo.

## Mapa

| Grupo | Tablas | De dónde sale |
|---|---|---|
| Catálogos de la cartera | `cb_duenos` › `cb_carteras` › `cb_compras`; `cb_cuentas_recaudo` + `cb_cuenta_carteras`; `cb_casas` + `cb_casa_alias` | ADA (Dueño Cartera, Cartera, Compra, Casa de Cobro), extracto (Cuenta, Cartera) |
| Cargues y cambios | `cb_cargues` (todo archivo que entra, con hash y reverso); `cb_cambios` (valor anterior y nuevo de cada campo) | Módulo de modificación por plantilla, cargues masivos y cambios uno a uno |
| Titulares y contacto | `cb_titulares`; `cb_telefonos` (origen BASE/COMPRADO/ASESOR, autorizado, activo con motivo); `cb_lista_negra`; `cb_correos` | ADA: identificación, demográficos, Celular 1–7, Teléfono 1–5, Email 1–5 |
| Obligaciones | `cb_obligaciones` (condiciones originales intactas + estado vivo); `cb_obligaciones_original` (la fila completa en JSON); `cb_documentos`; `cb_centrales` + `cb_centrales_mensual`; `cb_codeudores`; `cb_procesos_judiciales`; `cb_insolvencias`; `cb_novedades` | ADA (164 columnas en septiembre, 126 en la asignación de noviembre) |
| Asignación | `cb_asignaciones` (una fila por obligación, mes y casa, con vigencia: reparto, reasignación e historial) | ADA (Casa de Cobro Asignada y columnas mensuales), asignación general de noviembre |
| Gestión | `cb_gestiones` (histórica de las casas y la del aplicativo) | Consolidados de agosto a octubre |
| Recaudo | `cb_movimientos` (extracto); `cb_reportes_pago` (archivo de aplicación de cada casa); `cb_comprobantes`; `cb_pagos` (pago aplicado); `cb_cruces` (rastro del motor) | PAGO.xlsx, PAGOS_<casa>, comprobantes, hoja Recaudo del ADA |
| Política | `cb_politica_unico` (mínimo, máximo y especial por franja de saldo); `cb_politica_plazos` (2 a 6 cuotas) | Hoja Politicas_Condonacion del ADA |

## Reglas que el modelo deja listas

- **Llave de todo cargue:** `cb_obligaciones.operacion` ("No. Operación"), única por empresa.
- **Saldo inicial intacto:** `capital_inicial`, `total_inicial` y demás condiciones originales no se tocan, y la fila
  original completa queda en `cb_obligaciones_original`. El saldo vivo es
  `capital_actual = capital_inicial − (valor_pagado + condonacion_capital + condonado_fallecido)`. En el ADA esta
  relación se cumple en las 152.973 filas.
- **Tipos de pago cerrados:** `tipo_pago` solo admite ABONO, ACUERDO_PAGO, ACUERDO_TERMINADO, PAGO_TOTAL y RECOMPRA.
  El tipo de pago mueve el `estado`: ACTIVO, ABONANDO, CANCELADO, CANCELADO_CASA_EXTERNA, FALLECIDO, INSOLVENCIA,
  RECOMPRA o VENDIDO.
- **Nunca un pago aplicado sin movimiento:** `cb_pagos.movimiento_id` es obligatorio para los pagos del motor y
  manuales. Solo el histórico del ADA llega sin él.
- **Pagos en bloque:** el movimiento queda en estado BLOQUE y se abre en varios `cb_pagos`.
- **Cuenta → cartera:** `cb_cuenta_carteras` le dice al asesor a qué cuenta pedir el pago, y le dice al motor de
  quién es lo que entra.
- **Historial de asignación:** `cb_asignaciones` guarda `desde` y `hasta`. Responde quién tenía cada obligación en
  cualquier fecha, para reclamaciones, comisiones y la evaluación de casas.
- **Reverso:** todo cargue queda en `cb_cargues`, y todo cambio de campo en `cb_cambios`.
- **Teléfonos:** al inactivar uno, el motivo es obligatorio y el número pasa a `cb_lista_negra`. Los comprados se
  distinguen por `origen`.
- **Confidencial:** `valor_compra` y `cb_compras.precio_pct` solo se muestran a la dirección. Se filtran en la API y
  en las descargas.

## Pendiente

- **Intereses propios:** el campo `intereses_propios` está creado. La regla (tasa, base de cálculo y fecha de inicio
  por cartera) la construye DATAMARK360, por decisión de Mario del 2026-12-03.
- Fecha de corte real de la base (el ADA de septiembre trae la mora calculada al 6/11) y el tratamiento de las
  1.169 obligaciones sin identificación.
- Árbol de tipificación propio del aplicativo (hoy se carga el de las casas: 3 acciones y unos 20 efectos).
