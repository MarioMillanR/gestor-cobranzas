# TAREAS · Gestor de Cobranzas (lista única, al día)

> **La lista viva es el tablero en línea:** https://claude.ai/artifact/9Nvs15n8nFAUNnJgiYwM3X (Mario marca ✓ lo revisado y
> agrega tareas; Claude actualiza estados). Este archivo queda como copia de respaldo del 9/12 y no se mantiene en paralelo.

**Una sola lista para saber en qué vamos.** Cada pedido del cliente, cada insumo que falta y cada avance queda aquí con
su estado. Se actualiza en cada avance; lo viejo no se borra, se marca. Última actualización: **2026-12-09**.

Estados: ✅ hecho · 🔨 en curso · ⏳ por hacer · 📥 esperando al cliente · 🟡 supuesto por confirmar

Fuentes: reunión de entrega del 1/12 (`docs/solicitudes-entrega-2026-12-01.md`, ítems #1–#48) y retroalimentación del
9/12 (`01_insumo/02_transcripciones/RETROALIMENTACION DRA LILIANA_20261209.txt`, fotogramas en
`01_insumo/01_videos/fotogramas_20261209/`). Sin nombres reales de bancos ni casas.

---

## 0. Dónde estamos hoy (en una mirada)

| Pieza | Estado |
|---|---|
| Aplicativo (pantallas) | ✅ Todas las pantallas del prototipo funcionan (consola, ficha, gestión, acuerdos, comité, recaudo, conciliación, paz y salvos, tableros) |
| Prueba en internet | ✅ prueba-cobranzas.datamark360.com con **3.000 clientes disfrazados** de la Dra. y su gestión de noviembre (8/12). Entrada con los usuarios del Excel único `Plataforma\.claves-equipo-datamark.xlsx` |
| Base completa de la Dra. | ✅ En la base del equipo: 152.973 obligaciones (ADA corte octubre), 1,45 M asignaciones, 2,87 M gestiones (ago–nov), pagos y extracto. ⏳ Las pantallas aún no la leen completa (por tamaño): falta conectarlas a las tablas |
| Base real en Azure (soluciona) | ⏳ Vacía. Se carga con el acuerdo de datos (Ley 1581) y el sí de Mario |
| Recaudo (extractos + comprobantes) | 🔨 Lo más urgente para el cliente. Faltan insumos (sección 2) |

## 1. Para el lunes 14/12 (6 a. m. revisión con la Dra.; 4 p. m. entrega de la primera versión)

En la entrega de las 4 p. m. estarán la directora, la persona que aplica los pagos y la gerencia. Van a preguntar
sobre todo por los comprobantes.

| # | Tarea | Estado |
|---|---|---|
| L1 | Prueba con la base de la Dra. en internet, entrada sin bloqueos | ✅ (8/12) |
| L2 | Revisión de Mario por videos, área por área, y corrección de lo que salga | ⏳ Mario graba; Claude corrige |
| L3 | Histórico de gestión visible por cliente, **separado**: externo (casas) y propio (aplicativo), con la **casa que hizo cada gestión** (9/12, min 33:47) | ⏳ |
| L4 | Tableros básicos con los datos reales (cartera por estado, casa, franja; gestión del mes; recaudo por mes) | 🔨 Funcionan con la muestra de 3.000; noviembre sale sin recaudo porque el ADA llega al 31/10 |
| L5 | Mostrar el flujo de comprobantes y conciliación con el extracto que ya tenemos (sep–nov) | ⏳ |
| L6 | Decidir con Mario si para el lunes se muestra la muestra de 3.000 o la cartera completa conectada | ⏳ Decisión de Mario |

## 2. Recaudo: extractos, comprobantes y conciliación (lo más urgente; 9/12)

La directora pidió que el aplicativo quede haciendo este proceso **antes del cierre de diciembre** (detalle solo en la
transcripción, fuera del repositorio).

**Cómo lo hacen hoy (9/12, min 1:48–24:00):** bajan el extracto en CSV cuenta por cuenta (≈ 9 cuentas: 7 de un banco
y 2 de otro, más cuentas de fondos), separan por delimitador, quitan columnas vacías, cambian puntos por comas, quitan
los negativos (salidas) y los movimientos entre cuentas, y pegan en un libro con columnas: valor, código, descripción,
fecha, **cartera (sale del número de cuenta)**, cédula, fecha2, número de cuenta, **llave = cuenta-fecha-valor**,
naturaleza, casa. Luego un cuadro de pagos por fecha, cartera, cuenta, banco, casa, agente y "sin identificar", contra
el mes anterior.

**Decisión del cliente:** a DATAMARK360 **solo le entregan el recaudo ya depurado**, nunca el extracto completo. La
depuración previa la sigue haciendo una persona (no se programa).

| # | Tarea | Estado |
|---|---|---|
| R1 | Cargue de extractos de recaudo: **varios archivos a la vez**, separados por banco; el sistema reconoce la cuenta por la primera columna | ⏳ (hay lector de ejemplo en el prototipo) |
| R2 | Control: **no dejar cargar un archivo en la cuenta que no es** | ⏳ |
| R3 | Alerta diaria (≈ 9 a. m.): qué cuentas no se cargaron hoy, y **correo automático** a la directora y a dos personas de la gerencia | ⏳ |
| R4 | Consolidado único de todas las cuentas, con descarga del **archivo conciliado para contabilidad** | ⏳ |
| R5 | Cruce comprobante ↔ extracto con IA (lee el comprobante y lo casa con el movimiento) | 🔨 En el prototipo con datos de ejemplo; falta con formatos reales |
| R6 | **Validación humana antes de aplicar** al ADA (la persona de aplicación da el OK); después el ADA queda al día en línea | ⏳ |
| R7 | Tablero de recaudo como el que arman hoy: por fecha, cartera, cuenta, banco, casa, agente, sin identificar y frente al mes anterior | ⏳ |
| R8 | Conciliar diciembre en paralelo con el proceso manual, para comprobar que coincide antes del cierre de diciembre | 📥 Esperando el recaudo y los soportes de diciembre |
| R9 | Aplicación por obligación con descuento proporcional al capital; pagos en bloque; nunca aplicar lo que no está en la cuenta; sin duplicados (1/12 #34, #36–#38) | ⏳ |

## 3. Histórico de gestión y estrategia (9/12, min 33:47–36:53)

| # | Tarea | Estado |
|---|---|---|
| G1 | Cargar el histórico de gestión de las casas | ✅ 2,87 M gestiones (ago–nov) en la base del equipo; 29.110 de noviembre en la prueba |
| G2 | Histórico externo separado del propio, con la casa de origen en cada gestión | ⏳ (= L3) |
| G3 | **Cotejo de teléfonos**: alertar cuando una casa contactó al titular en un número que no venía en la compra (hoy la contactabilidad es ≈ 4 %) | ⏳ Necesita la base de teléfonos comprados (📥) |
| G4 | Marcas por cliente: **cliente único, multibanco, multiproducto** (corregir los errores de la marca actual) | ⏳ |
| G5 | **Nivel de contacto** y **nivel de hábito de pago** por cliente, para decidir qué va a casas y qué queda interno | ⏳ La directora enviará por correo lo que quiere |
| G6 | Última fecha de contacto y "nunca contactado" (no contacto puro) para localización | ⏳ |

## 4. Base maestra, jurídico y estados (inventario del 1/12)

| # | Tarea (1/12) | Estado |
|---|---|---|
| B1 | ADA completo cargado: 166 columnas, 152.973 obligaciones (#1) | ✅ En la base (corte octubre, 3/12) |
| B2 | Dueño › cartera › compra en informes (#2) | 🔨 En la base; en pantallas parcial |
| B3 | Cuenta de recaudo de cada cartera visible en la ficha (#3) | ⏳ Necesita la relación de cuentas (📥) |
| B4 | Vendidos fuera del total (#4); saldo inicial intacto y saldo vigente aparte (#5, #25) | 🔨 Parcial |
| B5 | Intereses propios desde la entrega de cada cartera (#5) | ⏳ Decisión de Mario 3/12: sí se causan; regla por construir |
| B6 | Costo de compra solo para dirección, también en descargas (#7) | ✅ En el prototipo |
| B7 | Teléfonos: activar, desactivar con motivo, agregar; lista negra; teléfonos comprados aparte (#9, #10) | ⏳ Tablas listas; pantallas por hacer |
| B8 | Pagaré, documentos, cesión, centrales con homologación de número (#11–#13) | 🔨 Parcial |
| B9 | Módulo de modificación de columnas por plantilla, con historial y reverso (#15); cambios uno a uno (#17) | ⏳ |
| B10 | Codeudores, ficha jurídica editable, **perfil jurídico**, seguimiento de insolvencias, recompras con control de devolución (#18–#22) | ⏳ Parcial |
| B11 | Campos calculados a diario sobre el saldo vigente (#23); tipos de pago cerrados que mueven el estado (#24) | ⏳ |
| B12 | Alerta de condonación por encima del tope (#26) | 🔨 Parcial |
| B13 | Historial de asignación por mes consultable (#29); cargue del reparto (#30); reparto 100 % interno desde enero-febrero | 🔨 Historial en la base (11 meses); cargue en el prototipo |
| B14 | Indicadores históricos por asesor y casa (#31); vista del asesor ajustada a campos reales (#32) | ⏳ |

## 5. Lo que debe entregar el cliente (📥)

| # | Insumo | Quién | Estado |
|---|---|---|---|
| C1 | **Relación de cuentas**: banco, número, cartera, a qué empresa pertenece | Coordinador operativo | 📥 Prometido el 9/12 |
| C2 | Estructura del extracto del segundo banco (y la del primero ya depurada) | Coordinador operativo | 📥 Prometido el 9/12 |
| C3 | **Recaudo y soportes de diciembre** (carpeta compartida) para conciliar en paralelo | Coordinador operativo / directora | 📥 Prometido el 9/12 |
| C4 | Libro de conciliación de la persona de aplicación (#41) | Persona de aplicación | 📥 No ha llegado |
| C5 | Archivos de aplicación de las casas desde septiembre u octubre; estructuras de reporte de pagos de las casas | Directora | 📥 Prometido el 9/12 |
| C6 | **Base de teléfonos comprados** | Persona de aplicación | 📥 No ha llegado |
| C7 | Significado de las marcas de comprobantes (NO_REGISTRA, NO_ES, sin marca) | Directora | 📥 Lo está averiguando |
| C8 | Correo de la directora con las columnas que quiere en el histórico de gestión (G5) | Directora | 📥 Prometido el 9/12 |
| C9 | Extractos de marzo a agosto | — | ❌ El cliente dijo que no los entregará |

Insolvencias: ya vienen en el ADA (estado y datos del proceso). ✅

## 6. Bitácora de esta lista

- **2026-12-09** · Lista creada con el inventario del 1/12 y la retroalimentación del 9/12. Video y transcripción del
  9/12 ubicados en `01_insumo` (verificados por hash); el PDF ya está respaldado en Drive "Mi portátil".
