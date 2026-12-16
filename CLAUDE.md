# Gestor de Cobranzas · DATAMARK360

Aplicativo de cobranza construido desde cero por DATAMARK360 con lo que pidió la Dra. Liliana Niño (directora de
cobranza, conversación del 2026-10-14, transcripción en `01_insumo/02_transcripciones/DRA LILIANA COBRANZAS_20261014.pdf`). Empresa objetivo:
una compradora de cartera castigada que hoy opera en Excel. **En la demo el cliente es ficticio** (Zenit
Recuperaciones S.A.S.); el nombre real solo se pone si hay contrato. Nombre del producto provisional:
"Gestor de Cobranzas" (luego se busca uno de marketing).

Este proyecto es solo cobranzas. XisOne, GESTOR OPERACIONES y GESTOR_LIBRANZAS se trabajan en otros chats.

## REGLAS DURAS DE MARIO (innegociables, 2026-10-17)

1. **Tres capas siempre al día**: memoria persistente (`gestor-cobranzas-alcance.md` y `reglas-duras-mario.md`),
   documentación del proyecto (este CLAUDE.md, LEAME.md, docs) y el skill `gestor-cobranzas`. Se actualizan en
   cada hito y ANTES de cualquier compactación, nunca "al final". Los hooks lo hacen cumplir (ver abajo).
2. **Nunca asumir ni cambiar nada por cuenta propia.** Proponer, esperar la revisión y autorización explícita de
   Mario, ejecutar. Un "sí" cubre un cambio, no la sesión.
3. **Nada de explicaciones adivinadas ni análisis superficiales**: validar a fondo, con evidencia amplia e
   irrefutable (no pruebas pequeñas sobre muestras pequeñas).
4. **Nunca dañar lo que funciona**: antes de cada cambio revisar sus implicaciones (¿altera o rompe algo que hoy
   funciona? ¿rompe otro código?) y después correr la revisión completa de pantallas y botones.
5. **Errores al mínimo**: casi todos vienen de romper reglas, adivinar, perder el contexto y no aprender de los
   errores previos (bitácora del LEAME).
6. **Verificación independiente** en lo delicado (cifras, saldos, conciliación): un subagente con código propio
   reproduce los números y BUSCA errores, no los confirma.
7. **No pisar otros proyectos**: cada proyecto tiene su skill, su CLAUDE.md, su LEAME y su archivo de memoria.
   Este chat solo toca lo de cobranzas.

### Guardado automático (hooks)

Hook **propio de cobranzas** (separado de los otros proyectos por decisión de Mario, 2026-10-17):
`.claude\hooks\persistencia_cobranzas.py` con sus reglas en `.claude\proyecto.json`, ambos en esta carpeta y
versionados. Solo conoce este proyecto. En `DATAMARK360\.claude\settings.json` están únicamente las tres líneas que
lo llaman: Claude Code solo lee hooks de la raíz con la que se abre el chat, y todos los chats se abren en
`DATAMARK360`. Solo frena al chat que tocó cobranzas:
- **Al terminar cada turno**: si hay cambios sin commit, o la memoria o el skill quedaron más viejos que el último
  commit, no deja cerrar el turno y dice qué falta (LEAME, CLAUDE.md, memoria, skill, commit).
- **Antes de compactar**: commit de respaldo automático y foto del estado en `.claude\estado\ultimo-precompact.md`.
- **Después de compactar**: reinyecta estado, bitácora, últimos commits y rutas de memoria y skill.

Un chat "tocó" el proyecto si usó Write/Edit sobre un archivo de esta carpeta, o si un comando de terminal redirigió
su salida a un archivo de esta carpeta (`>`, `Out-File`, `Set-Content`, `tee`). Leer la carpeta no cuenta. Probado el
2026-10-17 con los transcripts de los 4 chats de DATAMARK360: solo frena al de cobranzas. Escape para un commit
trivial: poner `[trivial]` en su mensaje.

## Dónde está cada cosa

- **Tablero de tareas en línea (fuente única):** https://claude.ai/artifact/9Nvs15n8nFAUNnJgiYwM3X (slug `43d8ec11-a7b4-4397-9c9b-0ad64bccc0a2`, colección `tareas` en su base; Claude la actualiza con db_write; fuente de la página en `04_entregables/tablero-tareas/index.html`). `TAREAS.md` es solo la copia del 9/12.
- `TAREAS.md` — copia de respaldo de la lista (2026-12-09, pedido de Mario: "no sé en qué vamos"). Todo pedido, insumo pendiente y avance se registra ahí; se actualiza en cada avance.
- `src/` — **fuente**. `plantilla.html`, `estilos.css` y los scripts numerados (se unen en orden):
  `01-base.js` utilidades, íconos, Excel, tabla tipo Excel, gráficas SVG animadas ·
  `02-datos.js` catálogos y generador de datos ficticios (determinista) ·
  `03-reglas.js` reglas de negocio puras · `04-app.js` sesión, portada, menús y enrutador ·
  `05-vistas-direccion.js` · `06-vistas-gestion.js` · `07-vistas-recaudo.js` ·
  `08-consola.js` **consola de gestión de cobro** (pantalla principal del asesor) ·
  `09-base-maestra.js` descarga de la base en el formato del cliente y cargue de novedades ·
  `11-pagos-sin-aplicar.js` **pagos sin aplicar** (Mario 2026-10-23): el asesor pide un pago de la plata sin dueño para una obligación suya con comprobante OBLIGATORIO (`crearReclamo`, `S.reclamos`); cartera lo aplica (`aprobarReclamo` → `identificarManual`) o lo rechaza con motivo; `pistasPago` sugiere dueños; `vistaPlataSinDueno` es la pestaña de cartera; `tablaPlataSinDueno` (cartera y asesor, filtros por columna, `tipoMov`); "Aplicar pago" (`abrirAplicarPago` → `aplicarManual`, observación obligatoria, queda en el historial del cliente con `p.aplObs`, no es gestión de cobro) ·
  `10-conciliacion.js` **conciliación paso a paso por cuenta** (Mario 2026-10-22): `cuentas()` (`S.cfg.cuentas`), `leerExtracto` (banco por columnas `FORMATOS_EXTRACTO` y número de cuenta; si no corresponde, rechaza), `cargarExtracto`, `conciliarCuenta` (usa `registrarCruce`; dos candidatos → `REVISION`; los no cruzados de esa cuenta → `s.alertaTs`), `vistaRevision`/`resolverRevision`, `avisoComprobantes` (Mi cartera) y `tarjetaCuentasBancarias` (Políticas). Los formatos son de ejemplo hasta tener los CSV reales · `99-arranque.js`.
- `app/index.html` — **generado**: archivo único, sin internet, con las fuentes de marca embebidas.
  Se arma con `python herramientas/construir.py`. Nunca editar `app/index.html` a mano.
- `app/servidor/index.html` — **versión en vivo** (2026-11-26; Mario: "tú controlas el aplicativo", la Plataforma da la
  infraestructura). Se genera con `python herramientas/construir.py --api /api` (en Git Bash, anteponer
  `MSYS_NO_PATHCONV=1`). Está fuera de git; se copia a `../../Plataforma/apps/cobranzas/index.html`, y el commit allá
  lo hace el chat de Plataforma. Modo servidor (`GC_API`, `SRV` en `02-datos.js`; `arrancarServidor` en `04-app.js`):
  - sin portada de perfiles; el usuario llega con la sesión de la Plataforma, y `/api/yo.referencia` es su id en `S.usuarios`;
  - `GET /api/estado/cobranzas` al abrir; el primero que entra con la base vacía siembra la demo una sola vez;
  - cada `guardar()` hace un PUT del S completo con versión, esperando 1,5 s para juntar cambios;
  - un 409 toma el estado vigente y avisa;
  - "reiniciar datos" está apagado; vigencias y paz y salvos programados pasan a tareas del servidor.
  - Sin `--api`, todo funciona igual que siempre (localStorage).
- `docs/modelo-de-datos.md` — **modelo de datos real `cb_*`** (31 tablas) sobre el núcleo de la Plataforma, armado con las
  columnas reales del insumo (2026-12-03). Estructura en `db/migraciones/cb_0001_modelo.sql`; base local `cobranzas_dev`
  en el SQL Server del equipo (`C:\SQLData`), creada con `python -X utf8 herramientas/migrar_local.py`. Los datos
  reales solo viven en esa base local; nunca en el repo. No tocar las bases `plataforma` ni `telemercadeo_dev`, que
  son de otros proyectos.
- `docs/plan-arranque-2026-12-03.md` — etapa A en el equipo (modelo, cargadores, motor v0, reglas) y etapa B en Azure.
- `docs/infraestructura.md` — qué se necesita para llevarlo a producción (Azure) y costos.
- `docs/retroalimentacion-2026-10-17.md` — lo GENERAL de la revisión de una asesora experta en cobranzas: 20
  pendientes por priorizar con Mario, con lo que existe y lo que falta en cada uno. Lo específico de otra empresa
  no se guarda en este repositorio.
- `docs/retroalimentaciones/mario-millan/2026-12-12-asesor.md` — revisión de Mario por video del módulo del asesor sobre la prueba real (26 arreglos a01–a26 con minuto y fotograma).
- `docs/retroalimentaciones/mario-millan/2026-12-13-asesor.md` — segunda revisión del asesor (27 arreglos b01–b27) y las preguntas acumuladas para la reunión con el cliente (correo remitente, atribuciones, piso de la empresa, soportes del comité).
- `docs/retroalimentaciones/cliente/2026-12-14-primera-version.md` — retroalimentación del cliente en la entrega de la primera versión (D1–D24 nuestros, S1–S14 del cliente, con minuto y fotograma). La grabación no trae la voz del cliente.
- `06_actas/AAAA-MM-DD_<tema>/` — **actas de reunión** (Mario 2026-12-15): borrador en Word (`Acta_Reunion_<cliente>_AAAAMMDD_vN.docx`) y su PDF con la marca, que genera `python -X utf8 herramientas/generar_acta.py <ruta del docx> "<cliente>"` (mismo método que la entrega del 1/12). Fuera de git: traen nombres reales. Presentación animada con voz del acta: `python -X utf8 herramientas/presentacion_voz.py voz|armar <carpeta>` sobre `<carpeta>/guion.json` y `capturas/*.png` (voz neuronal edge-tts en línea, PowerPoint por COM; Mario 2026-12-16).
- **Retroalimentaciones, separadas por origen (Mario 2026-12-13):** las de Mario (producción, DATAMARK360) van en `docs/retroalimentaciones/mario-millan/AAAA-MM-DD-<modulo>.md` y su insumo (video, transcripción, `fotogramas/`, `hojas/`) en `01_insumo/08_retroalimentaciones/01_mario_millan_produccion/AAAA-MM-DD/`; las del cliente (la empresa, desde la entrega) en `docs/retroalimentaciones/cliente/` y `01_insumo/08_retroalimentaciones/02_cliente/AAAA-MM-DD/`. Las grabaciones anteriores de la Dra. siguen en `01_videos`. Método: video + transcripción → fotogramas en los minutos que nombra → documento con cada arreglo, su minuto y su fotograma → aplicar → preguntar lo que no se entienda.
- `docs/retroalimentacion-2026-10-17-b.md` — segunda revisión, de una experta independiente en cobranzas: 12
  pendientes (avance de acuerdos "2 de 12", soporte de pago desde la gestión, documentos, PDF de excepción, sábana
  de pagos, metas en ranking y Excel, jurídico) y la advertencia de no volverlo complicado.
- `docs/base-maestra-estructura-2026-10-21.md` — estructura de la base de gestión real del cliente (159 columnas en
  16 bloques), cruce con el aplicativo y colores del logo del cliente. **Solo estructura**: la base trae datos reales
  de personas, que nunca se copian. La carpeta `01_insumo/` y los `.xlsx` están en `.gitignore`.
- `01_insumo/` — **único lugar de los insumos** (2026-11-26, decisión de Mario: su equipo es la fuente; Drive solo
  respaldo, no se trabaja desde Drive). Ignorada por git porque trae datos reales. Todo insumo de la directora va
  aquí (videos, transcripciones, bases, muestras, extractos, comprobantes). Subcarpetas numeradas (2026-12-03):
  `01_videos/` (reuniones, retroalimentaciones, grabaciones `VID_`, entrega oficial del 1/12), `02_transcripciones/`
  (PDF del 14/10 y `.txt` con marcas de tiempo), `03_bases/` (ADA, base de gestión, consolidados, comprimidos de
  los correos TXT), `04_politicas_y_plantillas/` (POLITICAS1, Libro4, plantillas de informes), `05_asignaciones/` (asignación
  por casa de cada mes), `06_extractos_y_comprobantes/` (`01_comprobantes/AAAA-MM_<casa>` y `02_extractos_bancarios`; ver `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`) y
  `07_referencias/` (PDF del aplicativo, competencia, fotos de pantallas de otro sistema, imagen de colores).
  Lo de XisOne (Six One) no va aquí: vive en `C:\Users\mario\Documents\PROYECTO DRA LILIANA`.
- `docs/ada-corte-septiembre-analisis-2026-11-12.md` — **base ADA real completa** (corte septiembre 2026: 152.973
  obligaciones, recaudo, política de condonación real y su calculadora). Estructura, cifras agregadas, relaciones exactas,
  hallazgos de calidad y qué cambia en el aplicativo. Sin datos ni nombres reales; el Excel está en la carpeta ignorada.
- `docs/base-maestra-descarga-y-cargue-2026-10-21.md` — descarga de la base en el formato del cliente y cargue de
  novedades: qué hace el aplicativo con cada una de las 159 columnas, reglas, supuestos y pruebas.
- `docs/acuerdos-y-pagos-requerimiento-2026-10-22.md` — requerimiento de Mario sobre acuerdos de pago (descuento por
  componente, multicartera, aprobaciones con alertas al aprobador y al asesor, envío del acuerdo aprobado) y aplicación
  de pagos (CSV de extractos bancarios, cruce con IA del comprobante, aplicación automática, avisos de pagos sin cruzar).
  También trae sus decisiones sobre promesas "Pendiente de confirmación", la fila Total en el Excel y el tipo de documento
  aparte. Solo estructura: las fotos del insumo traen datos reales.
- `docs/propuesta-cargues-cartera-asignacion-2026-10-22.md` — propuesta (por aprobar) del cargue de cartera nueva y del
  cargue de asignación por archivo, para dirección y coordinador, con preguntas para Mario.
- `docs/paquete-para-bandas-2026-10-26.md` — paquete de transferencia para el chat del aplicativo de bandas: decisiones,
  reglas de cálculo, estándares de pantalla, errores corregidos con su lección, rutina de pruebas y qué cambiaría allá.
  Sin datos ni nombres. Pendiente de subir al Drive del puente (el conector no tuvo permiso el 2026-10-26).
- `docs/competencia-moonflow-2026-10-18.md` — competencia (Moonflow): qué ofrece, precios, huecos frente al
  aplicativo, debilidades y opciones de precio. Sin la empresa destinataria, sin contactos y sin datos de VANTAGE.
- `docs/propuesta-prioridades-2026-10-17.md` — los 32 pendientes ordenados en 4 fases (propuesta; no se programa
  una fase sin aprobación de Mario).
- `02_propuesta/` — **propuesta comercial, UNA SOLA versión vigente** (2026-11-17). **Regla de Mario: nunca dejar
  versiones viejas guardadas al lado**, porque confunden. Para cambiar algo se edita esta y se regenera; el historial
  queda en git.
  - Contenido: presentación animada en HTML y en PDF (20 láminas) y propuesta escrita (`.md`, PDF y Word), que es la
    base del contrato. Se regenera con `python 02_propuesta/herramientas/generar_salidas.py`.
  - **Compra:** $40 M, pagos 40/30/30, mantenimiento opcional de $900.000 al mes (solo mantenimiento).
  - **Alquiler:** mes anticipado (prepago). Gestión / Gestión + Recaudo / Completo cuestan $2,4 / 3,1 / 3,6 M hasta
    50 usuarios y $3,3 / 4,2 / 5,0 M de 51 a 100. Plazo de 24 meses y montaje sin costo.
  - **Compra del código desde el mes 12:** $20 M × mensualidad ÷ $3,6 M.
  - **Cambios y funciones nuevas:** $90.000 la hora, siempre.
- `04_entregables/` — archivos entregados o para demos (extractos y guion de la demo de conciliación, comprimidos). **Regla de
  Mario (2026-11-25): todo archivo del proyecto se guarda en la carpeta del proyecto, nunca en Descargas.**
- `05_reunion_1dic/` — **documento de entrega de la sesión 1**: `Entrega_Sesion1_Aplicativo_Cobranzas_vN.docx` (el informe de Mario
  más "información recibida y lo que falta") y su PDF con marca `…_DATAMARK360.pdf`, que genera
  `python -X utf8 herramientas/generar_entrega_sesion1.py` (mismo método que el acta de Telemercadeo; usa
  `herramientas/marca_pdf.py`, copiado de GESTOR_LIBRANZAS). También el informe y el correo originales de Mario y el
  mensaje de WhatsApp para la directora. Los docx y txt están fuera de git porque traen nombres reales. Además, la hoja de una página con las preguntas para la directora en la reunión del 1/12 (HTML y PDF;
  el PDF se imprime con Edge sin encabezados). La pregunta comercial (30 vs 50 usuarios, telefonía) no va en la hoja:
  es solo para Mario.
- `03_reunion_arranque_25nov/` — reunión de arranque: el PDF y la presentación (HTML) a la vista, y en `fuente/` las
  láminas y `armar_imprimible.py`. Presentación en línea: https://claude.ai/artifact/HAWQ9tUWgyVGs5ECRsXUd8.
- **Publicado** (privado): https://claude.ai/artifact/EYD2TExthq3wZ85FC2x8go · capacidad `downloads` (Excel).
  Para actualizar: `python herramientas/construir.py && python herramientas/publicar.py` y publicar
  **siempre** `publicar/gestor-cobranzas.html` (mismo archivo = mismo enlace). El visor no muestra `confirm()`,
  `alert()` ni `window.print()`: confirmaciones dentro de la página.
- Ver en el navegador: `python -m http.server 8765 --directory app` (o la configuración `gestor-cobranzas`).

## Reglas duras

- **El aplicativo es el core del negocio (Mario 2026-12-12):** sobre la base se aplican pagos, paz y salvos y acuerdos; el cargue inicial debe cuadrar al centavo con las fuentes de la Dra. Cambios de saldo solo por cargue o por modificación manual auditada (una persona autorizada, motivo, antes y después).
- **Aplicativo PLANTILLA de cobranzas (Mario 2026-12-13):** este repositorio (`datamark360/gestor-cobranzas`) es la plantilla por excelencia de cobranzas. Hoy está adaptada al cliente actual; VANTAGE la bajará de GitHub en SU equipo como base para su aplicativo de cobranzas, y vendrán otros clientes. Por eso: lo de cada cliente va en configuración (tema del cliente, `S.cfg`, políticas, catálogos, datos de la Plataforma), nunca escrito en el código; ningún dato, nombre real ni archivo de un cliente entra al repo; y todo lo que se construya para un cliente debe servir a los demás. Este chat no toca nada de VANTAGE ni trae nada de allá.
- **Cuotas de los acuerdos (Mario 2026-12-13):** van el mismo día de cada mes (o el último día si el mes es más corto); si caen en sábado, domingo o festivo de Colombia, pasan al siguiente día hábil (`planCuotas`, `esHabil`, `festivosCO`). Si correrla la saca de su mes (fin de mes), va al día hábil anterior, para que ningún mes quede sin cuota ni con dos (Mario 13/12: "Sí, al anterior"); la primera cuota nunca se corre a antes de hoy. Si el comité aprueba una excepción después de la fecha del primer pago, pide una fecha nueva acordada con el titular (`fechaVencidaExc`, `#fexc-<id>`; la original queda en `e.f0Anterior`). La excepción guarda la fecha que eligió el asesor, no la corrida. Los días hábiles de la gracia de promesas y del paz y salvo también saltan festivos.
- **Revisión del asesor 2 (Mario 2026-12-13):** Abono no se negocia (es promesa); confirmación = pago total, cuota, promesa y "Pago no registrado" (sin acuerdo previo), y cada una solo con su acuerdo o promesa previos; toda confirmación lleva el comprobante, que va a Mis solicitudes; "Localizado" se llama "Nuevos datos"; el simulador solo ofrece la modalidad elegida y la excepción empieza en la atribución + 1; `PESO_TIP` (1 a 10) da la mejor gestión y los colores del historial (propuesta por validar); semáforo de Mi cartera verde 0–5, amarillo 6–30 y rojo más de 30 o nunca (propuesta por validar).
- **Prueba con datos reales (decisión de Mario 2026-12-12):** prueba-cobranzas trabaja con la base REAL completa de Soluciona (Mario lo autorizó sabiendo que es antes del acuerdo Ley 1581). Ya no se usan datos inventados ni la copia disfrazada en la prueba. El nombre real del cliente sale de la Plataforma (`/api/yo.empresa`), nunca escrito en el repo; tampoco nombres reales de casas o bancos.
- **Revisión del asesor (Mario 2026-12-12):** en línea la fecha es la real (no usar `--hoy` al publicar); el asesor nunca ve el capital comprado; no hay botón "Llamar" mientras no haya marcador; ninguna lista lleva la opción "Otro"; todo campo de pesos se formatea al escribir (`input.pesos` o `input.num[placeholder="$ 0"]`); el correo nunca se da por enviado si la Plataforma no lo confirmó; la API de mi-cartera y la página se publican juntas (forma compacta con `fijos`).
- **Área de trabajo en CLARO** (decisión de Mario 2026-10-16: se usa horas seguidas). Menú lateral y portada en
  oscuro (clase `.oscuro`).
- **Verde = paleta DATAMARK360 (Mario 2026-12-13):** el positivo `--menta` y `COL.menta` es #00A876 (menta DATAMARK360 sobre claro), no el verde oscuro #2F7D20 del logo del cliente. Iconografía con movimiento (`ic-vivo`) en pestañas y tarjetas; botones ajustados al texto (espacio mínimo entre el borde y el texto) e íconos grandes. El menú lateral siempre es angosto y se abre al pasar el mouse. Las pestañas de la ficha van en UNA fila con desplazamiento lateral; la franja de indicadores de arriba (jornada) va en 2 filas de 3.
- **Colores del CLIENTE** (2026-10-21; Mario los sacó del logo del cliente y la directora pidió magenta como
  principal y un color por módulo). Es una maqueta para iterar.
  - Viven en el bloque "TEMA DEL CLIENTE" de `:root` y de `.oscuro` en `estilos.css`; es una plantilla: para otra
    empresa se cambian solo esos bloques y `COL`.
  - `--marca` `#A31158` (magenta): botones, menú, pestañas y foco. Positivo `--menta` `#2F7D20` (verde). Información
    `--azul` `#0B6E80` (petróleo). Negativo `--fucsia` `#C21F32` (rojo). Los nombres de las variables son los de
    antes, para no tocar el resto del código.
  - Color por módulo (`MODULO_DE` en `04-app.js`): inicio magenta, cobranza petróleo, cartera naranja `#B35A00`,
    recaudo verde, configuración morado `#562D7E`. Sale en el punto del grupo del menú, en el ítem activo y en la
    barra del título.
  - El logo de DATAMARK360 no cambia: es la marca del producto. El nombre y el logo del cliente no se muestran.
- **Títulos grandes, en negrilla y en gris** (`--tit-gris`, pedido de Mario 2026-10-22) en toda el área clara.
- **Notas de ayuda** (`GLOSARIO`, `ayuda(html, clave)` en 01, 2026-10-22): todo concepto que la gente pueda no entender lleva
  una nota al pasar el mouse. Agregar la clave al glosario y envolver el estado con `ayuda()`.
- **Pestañas que no caben pasan a otra fila** (desde 761 px; en celular, una fila con desplazamiento lateral). En
  Conciliación, cambiar de pestaña o de paso vuelve la página arriba (`R._llaveConc` en `render`). Mario 2026-10-22.
- **Pestañas en cajitas** (`.tab` con borde y fondo; la activa en magenta; en la ficha con ícono animado `ICO_TAB`) y
  **títulos de tabla** de 12,5 px en negrilla y en gris sobre una franja suave (2026-10-22).
- **Tipografía**: Barlow Condensed (títulos), **Poppins (texto)** y **Barlow (cifras, con números de igual ancho)**. Pedidos de
  Mario del 2026-10-21; antes eran Inter y JetBrains Mono, que a Mario no le gustaron. Positivo = verde,
  negativo = rojo. Máximo 3 series por gráfica. El degradado solo dentro del logo. Nunca un número grande en la letra del texto (Poppins): las cifras van en Barlow.
- **Animado** (pedido de Mario): entradas escalonadas, cifras que cuentan, barras que crecen, líneas que se trazan,
  arcos que giran, cruce de recaudo animado. Todo cubierto por `prefers-reduced-motion`.
- Cifras de dinero **siempre completas** (`$ 30.200.000`), nunca abreviadas.
- Toda tabla de datos es `tablaX` (ordenar, filtrar por valores, pantalla completa, descarga .xlsx real).
  **Ninguna animación que quede puesta (`forwards`/`both`) con `transform` en un contenedor de tablas**: atrapa la
  pantalla completa (`position:fixed`) dentro de la tarjeta. Usar `backwards`.
  Todo tablero tiene "Ver datos" descargable. Toda cantidad va con su valor en pesos.
  **Toda columna de fecha lleva `tipo:'fecha'` o `'fechahora'`**: así ordena como fecha, sale como fecha en el Excel y su filtro es
  el árbol año → mes → día de Excel (`arbolFechas` en 01, 2026-10-22).
  **Toda tabla de titulares lleva la cédula** (pedido de Mario 2026-10-18): `conCedula` en `tablaX` la agrega sola si
  las filas traen `ced`; si el nombre ya la muestra debajo, solo sale en el Excel. En el Excel sale como número (pedido de Mario 2026-10-22: todo texto de solo dígitos va como número); un documento con letras o cero inicial sigue como texto. Paz y salvos
  también es `tablaX` (antes era una lista).
- Cada perfil ve solo lo suyo (`alcance()`); para cambiar de perfil se cierra sesión.
- **El precio de compra es reservado** (decisión de Mario 2026-10-21): solo la dirección y el administrador lo ven
  (`veCompra()`), en el detalle de la obligación, en los indicadores de Cartera y en la pestaña Portafolios.
- Datos 100 % ficticios: empresas, bancos, personas. Nunca datos ni código de VANTAGE.
- Reglas de negocio en `03-reglas.js`, separadas de las vistas: son las que pasarán a la API.
- Si se cambia el generador, subir `CONFIG.LS_KEY` para que los navegadores regeneren los datos.

## Reglas de negocio

**Corrección del 2026-10-18 (trazabilidad, ver `docs/trazabilidad-requisitos-2026-10-18.md`):** varias reglas de esta
sección se habían escrito como "de la directora" pero fueron **supuestos** para armar el prototipo. Ahora están
separadas. **Nunca presentar un supuesto como regla de un cliente.**

### Dichas por la directora (conversación del 2026-10-14)
- Auditoría de saldos desde la compra original: capital comprado − pagos verticales − condonado = saldo esperado vs
  base maestra (ADA). Detectar rebajas de saldo sin recaudo (p16).
- Condonación con tablas de política (por capital, días de mora y cuotas) que se prenden o apagan cada mes (p25).
- Atribuciones escalonadas por cargo; solo escala lo que sale de la atribución. **Sus ejemplos:** asesor 10 %,
  gerente de cartera hasta 60 %; por encima de 60 % decide ella. En la empresa nueva no hay coordinador interno:
  ella decide directo ("estoy yo directa con todo") (p25-26). Las casas externas, con su propia atribución.
- SMS promo: si el titular paga el valor de la campaña vigente, el acuerdo pasa directo sin política. **Solo ella y
  una persona más cargan campañas** (p26). El asesor no ve la tipificación SMS promo.
- Excepciones: el asesor la radica en la plataforma; en estudio → aprobado / negado / reconsiderado, con soportes
  (ADRES, vivienda, vehículo) (p25, p31).
- Recaudo: plan A pasarela con referencia del acuerdo; plan B soporte ↔ extracto bancario; conciliar primero la
  cuenta y después el saldo del cliente (p17-22). No aplicar lo de la pasarela hasta verlo en la cuenta (p22).
- Paz y salvo automático a los 3 días hábiles, con prevalidación de la tipificación (p28).
- Tipificaciones especiales (insolvencia, liquidación, PQR, recompra, sustitución) salen del marcador (p30-31).
- Contacto con tercero: nombre y parentesco obligatorios. Las confirmaciones no cuentan doble como contacto efectivo
  (p31-32).
- Necesita causar interés corriente y calcular días de mora (p24): hoy el prototipo aplica todo a capital (supuesto).

### Pago desagregado (directora, video del 07/11 y POLITICAS1; programado 2026-11-27)
- Lo que paga el titular = **solución** para la empresa + **honorarios de la casa** (% sobre la solución) + **IVA**
  sobre los honorarios. Ejemplo de ella: $800.000 + $200.000 (25 %) + $38.000 (19 %) = $1.038.000.
- Código en `03-reglas.js` (bloque "pago desagregado"): `desg()` (config `S.cfg.desagregado` = {activo, iva}),
  `honDeCasa` (el % es `casa.comision`), `desglosar` (desde la solución), `desglosarBruto` (desde lo que llegó al banco,
  suma exacta), `desglosePago`, `solucionDe`, `planDesagregado`, `liquidacionCasas`.
- **Política, atribución, cuota mínima y condonación se calculan sobre la solución.** Al saldo solo se aplica la
  solución (`aplicarPago` guarda `p.desg`); el pago que cumple el acuerdo absorbe el redondeo para que sume exacto.
- Acuerdo nuevo: `valor` = lo que paga el titular (suma de cuotas) y `desg` = {sol, hon, iva, pctHon, pctIva} con el
  % con que se pactó. Acuerdos anteriores (sin `desg`) valen lo pactado. `valorLogrado` cuenta la solución.
- Pantallas: desglose en el simulador, el documento y el PDF del acuerdo y la tarjeta de comité; pestaña
  **Liquidación a casas** en Recaudo (por casa y por pago, descargable); tarjeta **Pago desagregado** en Políticas
  (IVA y % por casa; solo dirección o admin; se audita). En Reparto, la columna de comisión pasó a honorarios + IVA.
- **Solo llevan honorarios los pagos de acuerdos pactados con el desagregado** (y la promo automática). Un pago sin
  acuerdo, de un acuerdo anterior o con saldo a favor es todo solución: así bajó el saldo, y la auditoría de saldos
  (`saldoEsperado`) resta la solución. Por eso la liquidación de los datos de demostración actuales da $0: se llena
  con los acuerdos nuevos. Corregido tras la verificación independiente del 2026-11-27.
- `desglosarBruto` calcula el IVA siempre como % de los honorarios y deja el residuo en la solución (nunca IVA
  negativo). El ajuste al cumplir el acuerdo tolera 2 pesos por cuota y sigue la cadena de acuerdos reemplazados.
- SMS promo: el valor del SMS es lo que paga el titular ("pague $X"); honorarios e IVA salen de ahí.
- Supuestos por confirmar (en la hoja del 1/12): equipo interno 0 %; valor del SMS promo = lo que paga el titular;
  pago sin acuerdo sin honorarios; el abono digitado es solución. Los % de las casas de la demo (20 a 30) son ficticios.
- SMS promo en el simulador (corregido 2026-12-02 con aprobación de Mario): el deslizador va en % enteros; si está en
  el % de la promoción, el valor es exactamente el del SMS, y `nivelAprobacion` recibe ese valor exacto
  (`valorPropuesto`). Antes, por el redondeo, a veces pedía aprobación de dirección. Probado: 95 de 95 en línea.
- Efecto en datos de demostración: los ya guardados no cambian; las aplicaciones quedan como antes.
- Falta (siguiente paso): metas por casa sobre el recaudo neto, la planilla tipo `Libro4.xlsx` que descarga cada
  casa y los escenarios mínimo, mediano y máximo por cédula en el simulador.

### Supuestos del prototipo (POR VALIDAR con la directora; no son reglas suyas)
- Atribuciones 15 % asesor / 35 % coordinador / dirección hasta la política (ella dio 10 % y 60 %).
- Reparto de apertura: insolvencias → casa jurídica; saldo > $ 30.000.000 → equipo interno; con acuerdo vigente se
  queda con quien lo logró; resto por participación de las casas.
- Cruce soporte ↔ extracto con ±3 días de tolerancia.
- Todo pago se aplica a capital.
- Proyección de cierre: promedio de 3 meses × (acumulado hoy ÷ acumulado promedio al mismo día).
- "Si incumple dos cuotas el acuerdo se anula" (texto del documento del acuerdo).
- Tolerancia del pago de promo sin acuerdo ($ 0), días de caída de la pasarela (1), reparto interno: lo que tiene
  acuerdo vigente se queda con su asesor, y piso de 90 % de descuento en las campañas por archivo.
- Fecha fija de la demo: `HOY` = 15 oct 2026.
- Valor de las promesas sembradas (`completarPromesasDemo`): lo pagado en la ventana de la promesa o la cuota estimada.
- Franjas del cliente (`FRANJAS_DIAS_CLIENTE`, `FRANJAS_SALDO_CLIENTE` en 03): los cortes de las franjas bajas no
  vienen en la muestra; son supuesto. Las 5 franjas de política (`FRANJAS`) siguen para la matriz de condonación.
- Intereses, seguros y otros conceptos son informativos: los pagos se siguen aplicando a capital.
- Proceso judicial (bloque 3): el catálogo de etapas y el tipo de juzgado según la cuantía son supuesto. Quién puede
  registrar actuaciones: los mismos perfiles que gestionan (asesor, coordinador y dirección), por confirmar.
- Pagos sin dueño con pista (`completarPistasDemo`, 2026-10-23): 3 consignaciones sembradas por el valor de una cuota o una
  promesa, para que la demo muestre "posibles dueños"; no tocan saldos.
- Acuerdos de las gestiones de prueba que no lo tenían (`completarAcuerdosDemo`, 2026-10-22): descuento, cuotas y fechas como el
  generador original; los pagos posteriores llenan las cuotas; no toca saldos ni pagos.
- Canal y teléfono de las gestiones sembradas (`completarGestionesDemo`): llamada saliente (WhatsApp para "Mensaje por
  WhatsApp o SMS") a un teléfono del titular.
- El coordinador autorizado para SMS promo carga campañas para toda la empresa (decisión provisional de Mario; por
  confirmar con la directora).
- Sugerencia de oferta por motivo de no pago (fase 3.4): enfoque y piso por motivo (`OFERTA_DEFECTO`, editable en
  Políticas). Nadie dio esa tabla.
- Guiones de llamada (fase 3.5): los textos de la demo son ejemplos; cada empresa carga los suyos.
- Base maestra (09): solo la dirección descarga y carga; se cruza por No. Operación; un cargue aplica solo contacto,
  cesión y centrales, pagaré y proceso judicial (lo demás se informa); una celda vacía no borra nada; los valores que
  no trae la muestra (estado pagada o devuelta, tipo de pago, tipo de cliente multi, altura de cuota) son supuestos.

## Consola de gestión de cobro (centro del aplicativo)

Una sola pantalla (`VISTAS.gestion`, `08-consola.js`).

**Inicio del asesor = "Mi cartera"** (pedido de Mario 2026-10-21, en iteración). La consola ya no abre un cliente sola
para el asesor (salvo el bloqueo por alertas): `inicioAsesor` muestra indicadores que se pueden pulsar
(`carteraAsesor`, `filtrosCartera`, `filtrarCartera`; cada uno filtra la tabla) y la tabla "Toda mi cartera"
(`tablaCartera`, tablaX `carteraAse`, UNA FILA POR OBLIGACIÓN con cada dato en su columna: cliente, cédula, obligación, saldo,
mora y franja, días y rango sin gestión, última gestión, acuerdo, promesa y estado; un clic abre la ficha con `selTitular`).
Segunda versión: tarjetas compactas `.tile` con ícono animado (`.t-ic .t-moneda/flota/late/balanceo/gira`) y título legible;
el recaudo se destaca con `.tile-destacado` (color y halo), no por tamaño. Mario no quiere tarjetas grandes ni sin íconos.
Tabla: cada fila en una cajita tenue (`#tx-carteraAse`), un solo tamaño de letra en gris medio, guion "—" en los vacíos;
acuerdo y promesa con palabras simples ("No tiene", "Al día · 2 de 6 cuotas", "Paga hoy", "No pagó"). El botón "Mi cartera" (`.cola-volver`)
vuelve a la tabla. Umbrales de días sin gestión: `SIN_GESTION_AVISO` 15 y `SIN_GESTION_ALERTA` 30 (supuesto). El
coordinador sigue como antes.

**Gráficas en pantalla completa, con datos y detalle** (2026-10-22, decisión de Mario: forma GENERAL de todos los
"Mi dashboard" del ecosistema; cada perfil tendrá el suyo con contenido distinto):
- Toda gráfica de dashboard se arma con `cardGraf(id, titulo, sub, cuerpo, {ic, anim, c, ayuda, datos:{cols, filas, totales, click}})`
  (`01-base.js`). Agrega el botón "Ampliar" y el ícono animado del título.
- `verGraf(id, 'graf'|'datos')` abre la ventana `modal(..., 'full')` con las pestañas Gráfica y Datos (`tablaX` con
  `sinFull`).
- Barras, porciones, puntos y leyenda aceptan `onclick`: `d.onclick`/`d.onclick2` en `grafBarras`, `d.onclick` en
  `grafDona`, `opts.onclick(i)` en `grafLineas`, y el tercer elemento en `leyenda`.
- El detalle del asesor es `detDash(tipo, quien, desde, hasta, filtro)` en `05-vistas-direccion.js`. Sale de
  `datosDashboard` para cuadrar siempre con la cifra.
- "Volver a la gráfica" usa `GRAF._abierta`, que `cerrarModal` limpia.
- La tabla Datos va angosta (`tablaX` con `compacta`). Los totales aceptan `pct` y un total propio (`opts.totFn`).
- **Valor de los créditos** (decisión de Mario): `saldoObs(gs)` es el saldo actual, una vez por obligación.
- **Promesas** (`promesasDe`, `EST_PRO`): Cumplida, Cumplida en parte, Incumplida, Pendiente y **Pendiente de confirmación** (`porconfirmar`: en la ventana solo hay pagos en tránsito o que no llegaron al banco; decisión de Mario 2026-10-22). Todo consumidor de estados de promesa debe manejar `porconfirmar`.
- **Excel de tablaX:** lleva la fila TOTAL fuera del autofiltro (`pie` en `archivosExcel`) y una nota si un total no es suma. La columna "Tipo de documento" va junto a la cédula, por ahora solo en el Excel (`tipoDocTxt`).
- **Observación obligatoria en toda gestión** (`guardarGestionConsola`).
- **Excel:** un texto de solo dígitos sin cero inicial sale como número con formato "0" (`archivosExcel`).

**Mi dashboard del asesor** (2026-10-22, en `05-vistas-direccion.js`; el menú "Mi productividad" pasó a "Mi dashboard"):
`vistaMiDashboard` con dos modos, el mes (`dashMes`, `R.dashMes`) y el histórico (`dashHistorico`, `R.dashDesde`/`R.dashHasta`).
Las cifras salen de `datosDashboard(uId, per)`. Total de gestiones y directos: `S.prodHist` en los meses cerrados (igual
que Productividad) y el detalle en el mes en curso. Tipificaciones, promesas y gestiones por día: solo el detalle, que
empieza a mitad de septiembre (`inicioDetalle`, `detalleParcial`: ese mes lleva aviso). Efectividad y promesas sin
detalle completo se muestran "Sin dato", nunca 0. Acuerdos siempre de `S.acuerdos` (`a.u`); recaudo con `p.asesor`.
`mesesDashboard(uId)` arranca en el primer mes con datos de ese asesor. Filtros de tabla: buscar marca los resultados;
buscar sin resultados y Aceptar no cambia el filtro. El coordinador y la dirección siguen con su
Productividad.

**Mi cartera es un panel que se abre y se cierra** (opción B, decisión de Mario 2026-10-18).
- Antes era una columna fija de 280 px que apretaba la ficha.
- Arriba va una barra con el botón "Mi cartera (N)" y un buscador siempre visible.
- La lista (filtros Prioridad, Agenda y promesas, SMS promo, Todos) se superpone a la ficha y se cierra al elegir un
  titular, con la X, con Escape o con clic afuera (`abrirCola`, `R.colaAbierta`).
- Dentro del panel hay también un buscador (`#colaQ2`, 2026-10-22), sincronizado con el de la barra.
- El buscador busca en toda la cartera, sin importar el filtro marcado: por nombre (sin tildes), por cédula (con o sin
  puntos) o por obligación (`coincideBusqueda`).

La ficha del cliente va a todo el ancho, **en bloques separados**
(decisión de Mario 2026-10-16: nada apretado): identificación (cédula, ciudad, tipo de cartera, asignado a) → saldo
total y datos de contacto (teléfonos que marcan con cronómetro) → obligaciones (importante cuando son varias) →
histórico de gestiones, acuerdos, pagos y terceros.

La gestión **no va en la ficha**: el botón **"Ingresar gestión"** abre una ventana emergente (`abrirGestion`,
`contenidoGestion`) con estado → subestado → detalle y el histórico reciente abajo. Al guardar se cierra y la ficha
muestra el histórico actualizado; "Guardar y siguiente cliente" pasa al próximo sin gestionar.

Fase 1 de las retroalimentaciones (2026-10-17, aprobada por Mario):
- **Franja superior de la ventana** (`.gest-top`): obligación que se gestiona (preselecciona la del usuario y marca
  las de otro asesor) y teléfono marcado, que se guarda en `g.tel`.
- **Confirmaciones de pago** (CPT, CPC, CPA): cargan el soporte en `S.soportes` (PENDIENTE, con `gestion`), que
  recaudo cruza en Conciliación.
- **Datos de contacto**:
  - correo y dirección nuevos pasan el anterior a `emailsAnt` / `direccionesAnt` (nunca se borran);
  - el teléfono se valida (7 a 10 dígitos), se guarda solo con dígitos y siempre se pinta con `esc()`.
- **Al cambiar de estado o de subestado** se limpian los datos del detalle (`limpiarDetalle`).
- **Agenda con hora**: `g.agenda` y `g.hora` para "volver a llamar", "posible negociación" y "voluntad de pago".
- **Fase 2 (2026-10-17)**:
  - `S.cfg` se crea con valores por defecto vía `cfg()` (no obliga a subir `LS_KEY`).
  - Metas: `metaAsesor(uId)` y `tarjetaMetas` / `guardarMetas`, que validan todo antes de aplicar.
  - Indicadores: `verIndicador(tipo, quien, rango)`; cada lista debe sumar lo mismo que su número.
  - Alertas: `alertasDelDia`, solo sobre la última gestión, de una obligación propia y registrada antes de su hora.
    Bloqueo en `S.cfg.alertas.bloqueo`, que se activa en Políticas.
  - Seguimiento: `promesasDe`, canal (`CANALES`), `detallePromo`, `verCuentasPago`.
  - Teléfonos: `t.telInfo` (tipo) y `t.telsBaja` (nunca se borran; al reactivar se marcan con `reactivado`).
- **Fase de correcciones (2026-10-18)**:
  - Excepciones: `tieneCoordinador`; casa sin coordinador → dirección.
  - SMS promo: `puedePromo` y `S.cfg.promo.autorizado` (solo un coordinador; lo elige la dirección en Políticas).
  - Vigencia: `revisarVigencias`, `simularVigencias` y `cuotasQueRompen`, con gracia `GRACIA_DIAS` y pagos por
    aplicar. Se marca `rotoPorSistema`, que se puede recuperar; `aplicarPago` lo reactiva. N vive en
    `S.cfg.acuerdos.cuotasRompe` y cada acuerdo guarda su `cuotasRompe`.
  - **Decisión de Mario (2026-10-18)**: cada acuerdo se rompe con la regla de su documento
    (`reglaDeAcuerdo(a)` = `a.cuotasRompe`, o la general si no tiene regla propia); el cambio en Políticas aplica
    solo a los acuerdos nuevos.
  - Base maestra: `aplicarPago` conserva la diferencia (`saldoADA` puede quedar negativa).
  - Cierre: `cerrarMes`.
  - Metas por casa en `S.cfg.metas.casa[periodo][casa]` (`metaDe`, `metaBaseCasa`).
  - Correo y dirección: `abrirBajaDato`/`darBajaDato`; `emailTipo`/`direccionTipo`.
  - tablaX: columnas `soloXl`, que solo salen en el Excel.
  - La auditoría automática va a nombre de `'SISTEMA'`.
- **Fase 5, grupo A (2026-10-18)**. Supuestos en `S.cfg`: `promo.autoCierre`/`tolerancia`, `pasarela.diasCaida`,
  `motivosNP`.
  - Pago de promo sin acuerdo: `acuerdoPromoAutomatico`, solo con saldo > 0 y gestionable; usa la fecha del pago,
    `u:'SISTEMA'` y `asesorCredito`.
  - Pagos a obligaciones sin saldo: quedan con `saldoAFavor` y sin paz y salvo.
  - Varias campañas vigentes sobre la misma obligación: `promoVigente` devuelve el valor más bajo.
  - **Paz y salvo automático y correo confirmado (Mario 2026-10-22):**
    - Al enviar un acuerdo se confirma el correo con `elegirCorreo`/`confirmarCorreo`, y el acuerdo guarda `correoEnvio`.
    - El paz y salvo se genera al quedar en cero (`aplicarPago`, con `correo` = `destinoPys`) y se envía solo a los 3 días hábiles (`emitirPysVencidos` al arrancar, `enviarPys` con `envios`). RETENIDO no se envía.
    - Pestaña de la ficha: `panelPys`.
    - `valorLogrado`: el incumplido por cambio no suma su valor.
  - **Cambio de acuerdo (Mario 2026-10-22):** una obligación con acuerdo vigente no admite otro; la ventana `modalAcuerdoVigente` ofrece "Cambiar el acuerdo" (`modalCambiarAcuerdo` → `iniciarCambioAcuerdo`, `R.reemplazo`). `reemplazarAcuerdo` deja el anterior en `REEMPLAZADO` (no es incumplido) con `reemplazadoPor` y `reemplazaA`. Un cambio por excepción guarda `e.reemplaza` y reemplaza al aprobarse. `aplicarPago` sigue la cadena con `acuerdoFinal`. Todo consumidor de estados de acuerdo debe manejar `REEMPLAZADO`. **Regla de Mario:** con al menos una cuota completa pagada (`cuotaCompletaPagada`), el anterior queda `REEMPLAZADO` (se muestra como **"Renegociado"**) y no cuenta como logrado (`cuentaComoLogrado`); sin ninguna cuota completa, queda `INCUMPLIDO` (`incumplidoPorCambio`) y cuentan los dos.
  - **Tres estados del pago visibles (Mario 2026-10-22):** Por confirmar, Aplicado y No llegó (`estadoPago`, `estadoSoporte`), más la bandeja "Plata sin dueño". Lo confirmado en el extracto se aplica solo (`registrarCruce`, `identificarManual` y `confirmarAbonoPasarela` llaman `aplicarPago`). `IDENTIFICADO` es solo un paso interno, y toda etiqueta de estado de pago usa `estadoPago`.
  - Pasarela: estados `EN_TRANSITO` y `RECHAZADO` ("no llegó al banco"), `lotesPasarela` y
    `confirmarAbonoPasarela(fecha, valor, uId, llegaron)`. `pagosPeriodo` excluye esos dos estados.
  - Excepciones: `aprobadasSinPago` (por acuerdos origen EXCEPCION) y `reenviarExcepcion`.
  - Campañas: `leerArchivoCampana` (CSV separado por ";") y `extenderCampana`.
  - Perfil de pago: `perfilEnGestion` (`t.perfil`). Confirmación de datos: `t.confirm`.
  - Usuarios: `activo(u)` y `asesoresDe` solo con activos; lo histórico (recaudo, gestiones) incluye a todos.
    `crearUsuario`, `cambiarActivo` y `repartirCasa`.
- **Fase 3 (2026-10-18)**:
  - Adjuntos: `guardarAdjuntos(files, ref, ced, categoria)` en `01-base.js`. El archivo va a IndexedDB
    (`gc_adjuntos`) y los metadatos a `S.adjuntos` (`ref` = {tipo: titular|obligacion|acuerdo|excepcion|soporte, id}).
    Tope `ADJ_MAX` 5 MB; tipos en `ADJ_TIPOS`. Si IndexedDB falla, queda solo el nombre (`guardado:false`).
    Ficha → pestaña `docs` (`panelDocumentos`).
  - PDF: jsPDF en `src/vendor/` (construir.py une `vendor/*.js` antes de los scripts y falla si alguno contiene
    `</script`). `pdfAcuerdo(id)` en 06; usa Helvetica/Courier estándar (WinAnsi: tildes y ñ sí; emojis no).
    `clausulaVigencia(a)` y `excepcionDeAcuerdo(a)` los comparten el documento en pantalla y el PDF.
  - Oferta: `sugerenciaOferta(o)` en 03 (supuesto, `cfg().oferta`); `cajaSugerencia` / `aplicarSugerencia` en 06.
  - Guiones: `cfg().guiones`, `guionPara(ced)` en 03; `bloqueGuion`, `listaCierre`, `cierreDe` en 08 (`G.guion`,
    `G.chk`; `G.chk` se limpia al cambiar de subestado). La gestión guarda `g.cierre`.
  - Informes: `informesDatos()` en 05 (mes en curso; el coordinador solo su casa).
- **Base del cliente, bloque 1 (2026-10-21)**. Modelo de datos aprobado por Mario (opción A):
  - la base maestra se carga una vez como semilla y desde ahí el aplicativo lleva las cuentas;
  - la base se descarga con la estructura del cliente;
  - los cargues posteriores son solo de novedades, con reporte de diferencias antes de aplicar.
  - Campos nuevos (los completa `completarBloque1Demo` en 02 en CADA arranque, con un generador por registro). **No se
    guardan** (`sinBloque1` en `guardar`), para no llenar el almacenamiento del navegador; salen idénticos siempre:
    - en `o`: `dueno`, `lote`, `valorCompra`, `desembolso`, `fDesembolso`, `fUltPagoBanco`, `intCte`, `intMora`,
      `seguros`, `otros`, `numTarjeta`, y `pagaduria`/`sector`/`subsector` solo en libranzas;
    - en `t`: `tipoDoc`, `genero`, `fNac`, `depto`.
  - "Ver detalle" abre `detalleObligacion` en una ventana emergente (`abrirDetalleOb`, 2026-10-22). Los títulos de los grupos
    llevan ícono animado (`ICO_GRUPO`).
  - Reglas en 03: `deudaDe`, `deudaTotal` (una obligación pagada = $ 0), `edadDe`, las franjas del cliente y
    `docCorto`/`docLargo` (tipo de documento real en documentos y pantallas). Pantalla: `detalleObligacion(o)` en 08,
    debajo de la tabla de obligaciones (`R.obDet`).
- **Base del cliente, bloque 2 (2026-10-21)**: varios correos y direcciones activos (tope `MAX_DATO`: 5 y 3).
  - El principal sigue en `t.email` / `t.direccion` (acuerdo, paz y salvo, envíos). Los adicionales van en
    `t.emailsAdic` / `t.direccionesAdic` = [{v, tipo, desde, u}].
  - Funciones en 08: `datosActivos`, `agregarDato` (rol principal o adicional), `hacerPrincipal`, `darBajaDato(ced,
    campo, idx)` (con idx -1 es el principal: sube el primer adicional) y `filasDato`.
  - Datos de prueba: `completarBloque2Demo`, una vez (`S.demoBloque2`). Estos campos SÍ se guardan, porque el asesor
    los edita.
- **Base del cliente, bloque 3 (2026-10-21)**: proceso judicial.
  - `procesoJud(o)` en 03 = `o.judManual` (registrado por un usuario) o `o.judBase` (prueba, NO se guarda), con la
    última actuación de `o.judAct` encima.
  - Catálogos en 03: `ETAPAS_JUD` (supuesto), `TIPOS_PROCESO` y `TIPOS_JUZGADO`.
  - Datos de prueba: `completarBloque3Demo` en 02, en cada arranque.
  - Pantalla en 08: `grupoJudicial`, `abrirActuacion`/`guardarActuacion` (no crean gestión de cobro) y
    `abrirProcesoJud`/`guardarProcesoJud`. El historial del titular muestra las actuaciones.
- **Base del cliente, bloque 4 (2026-10-21)**: cesión y centrales.
  - `centralesDe(o)` en 03 = `o.centBase` (prueba, no se guarda) + `o.centManual` (se guarda). Calcula
    `sePuedeReportar` (SUPUESTO: obligación activa + autorización de reporte + notificación previa + mora de menos de
    8 años; se lee como "se puede hacer un reporte nuevo") y las alertas (pagada o especial aún reportada, cumple y no
    está reportada, cesión sin notificar).
  - Pantalla en 08: `grupoCentrales`, `abrirCentrales`/`guardarCentrales`. Editan dirección y coordinador
    (`puedeCentrales`, supuesto). El historial queda en `o.centHist`.
- **Base del cliente, bloque 5 (2026-10-21)**: pagaré y garantías.
  - `pagareDe(o)` en 03: "tiene pagaré" = `centralesDe(o).pagareRecibido` (un solo dato con el bloque 4); el resto,
    `o.pagBase` (prueba, no se guarda) + `o.pagManual` (solo lo que difiere).
  - Pantalla en 08: `grupoPagare`, `abrirPagare`/`guardarPagare` (dirección y coordinador). El historial queda en
    `o.pagHist` (incluye el cambio de "pagaré recibido", que también va a `o.centHist`). Con el pagaré en No se
    conservan sus datos aunque no se muestren.
  - Supuesto: el custodio físico de prueba es el banco. Para descargar en el formato del cliente, convertir "Físico"
    a "Fisico", "Sí" a "Si" y los vacíos a "-".
- **Base maestra: descarga y cargue de novedades (2026-10-21)**, en `09-base-maestra.js`. Detalle en
  `docs/base-maestra-descarga-y-cargue-2026-10-21.md`.
  - `COLS_BASE`: las 150 columnas del cliente en su orden. Cada una lleva:
    - `h`: el encabezado exacto, con sus errores de escritura y saltos de línea; `{empresa}` = `CONFIG.empresa`;
    - `tipo`;
    - `cat`: clave, info, calc, hist, nocub, cent, pag, jud o cont;
    - `v(c)`: el valor que se descarga;
    - `k`: el campo que actualiza;
    - `canon`: para entender nombres abreviados.
  - `ctxBase(o, cache)` reúne lo de una fila.
  - Descarga: `descargarBaseMaestra` usa `libroExcelComprimido` (01). `libroExcel` ahora es
    `zipSimple(archivosExcel(hojas))` y produce lo mismo que antes.
  - Lectura: `leerXlsx` (zip con DecompressionStream; hoja leída por texto con `filasDeHoja`: con DOMParser tardaba
    12 s) y `leerCsv`.
  - Reporte: `analizarCargue(filas)` no cambia nada; devuelve el detalle y el plan. Lo valida con `validarCent`,
    `validarPag` y `validarJud`, que copian las reglas de `guardarCentrales`, `guardarPagare`, `guardarProcesoJud` y
    `guardarActuacion`. Si se cambia una regla de esos formularios, cambiarla también aquí.
  - Aplicación: `aplicarCargue` recalcula el reporte y aplica el plan.
    - El historial queda con origen "Cargue de novedades".
    - Proceso existente: la etapa y la fecha de actuación entran como actuación en `o.judAct` (como desde la ficha;
      un proceso terminado no cambia y la etapa no retrocede); los demás datos van a `o.judNov` (los lee `procesoJud`)
      y su historial a `o.judHist`.
    - Proceso nuevo: `o.judManual`.
    - `S.cargues` guarda los 10 últimos.
  - Prueba obligatoria tras cualquier cambio aquí o en los bloques 1 a 5: descargar toda la base y volver a cargarla
    tiene que dar 0 cambios, 0 informativos y 0 errores.
- **Cargues de cartera nueva y de asignación (2026-10-22)**, al final de `09-base-maestra.js`. Diseño en
  `docs/propuesta-cargues-cartera-asignacion-2026-10-22.md`.
  - **Cartera nueva:** `analizarCartera`, `reporteCartera`, `aplicarCartera` (pestaña Base maestra, solo dirección).
    - Una obligación que ya existe se rechaza.
    - Se crea un portafolio por banco y las obligaciones quedan sin asignar.
    - Lo cargado lleva `deCargue`: `sinBloque1` no le quita los campos del bloque 1, y `judBase`/`centBase`/`pagBase`
      en null evitan que los generadores de la demo le inventen datos.
  - **Asignación:** `analizarAsignacion`, `pintarCargueAsignacion`, `aplicarAsignacion`.
    - El asesor se identifica por su cédula (`u.doc`, `validarDocUsuario`).
    - El coordinador solo asigna dentro de su casa.
    - Casa sin asesor → el asesor con menos carga de esa casa.
    - El historial queda con `origen:'Cargue de asignación'`.
  - Montos en pesos enteros. Teléfonos de 7 a 10 dígitos y `RX_CORREO`: lo inválido no se carga y se avisa.
  - `guardadoOk()` confirma el guardado; `idCargue()` y `S.seqCargue` dan consecutivos únicos.
  - Los generadores de la demo ignoran las obligaciones `deCargue`.
  - **Regla:** todo texto libre dentro de un `onclick` va con `jsq()`, no con `esc()`.
  - **`sinAsignar()`:** cartera viva sin asignación. Alerta en el tablero de dirección y bandeja en Reparto.
  - Promesas: incumplida solo tras los 2 días hábiles de gracia (`promesasDe`, `promesasIncumplidas`).
- **Puente entre equipos**: Google Drive, carpeta "DATAMARK360 · Puente cobranzas", documento "Buenas prácticas de
  aplicativos de cobranza (puente entre equipos)". Leerlo al empezar, con los archivos de lecciones de la carpeta (del más
  reciente al más antiguo). Cada lección nueva va en un archivo aparte llamado "fecha · equipo · tema", porque el
  conector de Drive crea y lee archivos pero no edita uno existente. Nunca lleva datos.
- **Reglas en `03-reglas.js`**: `avanceAcuerdo` ("N de M", vencidas = fecha < HOY sin cubrir), `estadoAcuerdoTxt`,
  `situacionOb` y `resumenObligaciones`. `cuotaOriginal` es **estimada en la demo**; en producción usar `o.cuotaOrig`
  del banco.

Árbol de tipificación (`TIPIF` en `02-datos.js`, orden de la directora; decisión de Mario 2026-10-16):
1. **Contactabilidad**: contacto directo · contacto indirecto (tercero) · localizado · mensaje en buzón · no contacto.
2. **Resultado** según la contactabilidad. Directo: negociación (acuerdo total, a cuotas, abono, promesa, excepción),
   confirmación de pago, seguimiento (posible negociación, voluntad de pago, volver a llamar, negativa) y novedad
   jurídica (PQR, insolvencia, liquidación). **Los grupos se expanden y contraen** (acordeón, uno abierto a la vez;
   de entrada cerrados salvo el del subestado elegido, que se ve en el título al cerrarlo; `G.grupo`). Pedido de
   Mario 2026-10-17: la lista completa era demasiado larga. Los estados sin grupos (indirecto, localizado, buzón, no
   contacto) siguen como lista simple.
3. **Detalle**: tercero (nombre y parentesco obligatorios), nuevo dato, fecha y valor de la promesa, volver a llamar,
   motivo de no pago. Las de negociación abren el simulador en un modal. "Guardar y siguiente" (Ctrl+Enter).
Pantallas medianas (≤ 1180 px): la cartera pasa arriba; el árbol se acomoda al ancho de la tarjeta (container queries).

## Perfiles de demostración

direccion/DIR1234 · coordinador/COO1234 (Gestión Atlas) · asesor/ASE1234 (equipo interno) · recaudo/REC1234 ·
admin/ADM1234. Acceso directo: `index.html#direccion` (o el usuario).

## Cómo trabaja Mario aquí

Itera sobre el prototipo: proponer, mostrar en el navegador, esperar su indicación antes de cambios grandes.
Tras cada avance: bitácora en `LEAME.md`, este archivo al día, commit y `git push`.

## GitHub (2026-12-03)

Repo privado `datamark360/gestor-cobranzas` y respaldo privado `MarioMillanR/gestor-cobranzas`. Rama `main`.
`origin` tiene las dos URL de push: un solo `git push` actualiza ambas cuentas (`respaldo` sirve para leer la copia
personal). Credenciales en el Git Credential Manager de este PC; si el navegador no autoriza,
`git -c credential.gitHubAuthModes=device push`. Nunca subir datos reales ni archivos pesados (ver `.gitignore`).
