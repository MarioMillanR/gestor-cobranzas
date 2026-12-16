# Gestor de Cobranzas · DATAMARK360 — LEAME

Prototipo funcional del aplicativo de cobranza: cartera auditada desde la compra, reparto a casas y asesores,
gestión con árbol de tipificación, negociación con política y atribuciones, comité de excepciones, campañas SMS
promo, recaudo identificado (pasarela y soportes contra extracto), aplicación al saldo, paz y salvos y tableros.

## Cómo abrirlo

Doble clic en `app/index.html` (funciona sin internet), o en una terminal:

```
python -m http.server 8765 --directory app
```

y abrir http://localhost:8765. Datos 100 % ficticios; botón de reinicio arriba a la derecha.

| Perfil | Usuario | Clave |
|---|---|---|
| Dirección de cobranza | direccion | DIR1234 |
| Coordinador de casa (Gestión Atlas) | coordinador | COO1234 |
| Asesor (equipo interno) | asesor | ASE1234 |
| Back office de recaudo | recaudo | REC1234 |
| Administrador | admin | ADM1234 |

## Editar y construir

Se edita `src/` y se arma con `python herramientas/construir.py` (genera `app/index.html` con las fuentes embebidas).

## Estado actual

- ✅ Portada animada (red de datos en movimiento, logo vivo, cifras que cuentan) con ingreso por perfil.
- ✅ Tablero de dirección: recaudo vs meta, proyección de cierre por ritmo, acumulado diario vs promedio de 3 meses,
  recaudo por casa, recaudo mensual, embudo de gestión, cartera por franja, identificación del recaudo y lectura
  automática de hallazgos. Versión filtrada para el coordinador de cada casa.
- ✅ Cartera y portafolios: compra, precio, recaudo y retorno por portafolio; composición por franja, producto y tipo
  de titular (mono, multiproducto, multibanco); estados especiales fuera del marcador.
- ✅ Auditoría de saldos (conciliación inicial) con hallazgos sembrados, incluido "saldo en cero sin recaudo".
- ✅ Reparto del mes con regla, propuesta y aplicación; reasignación masiva con historial.
- ✅ Bandeja del asesor priorizada (cuotas vencidas, promesas, agendados, SMS promo, sin gestión).
- ✅ Ficha del titular: gestión con árbol de tipificación (tercero obligatorio), negociación con simulador de política
  y atribuciones, acuerdo con documento y correo (simulado), carga de soportes, historial y contacto.
- ✅ Comité de excepciones (aprobar, negar, reconsiderar) con historial del titular y trazabilidad.
- ✅ Acuerdos de pago con plan de cuotas y cumplimiento; campañas SMS promo con conversión.
- ✅ Recaudo: cruce automático animado, sin identificar con identificación manual, aplicación al saldo, cierre de mes.
- ✅ Paz y salvos programados, retenidos por validación y emitidos (documento).
- ✅ Productividad (asesor, casa y dirección), políticas editables, usuarios y casas, auditoría.
- ✅ Vista de celular sin desbordes.
- ✅ Publicado como enlace privado: https://claude.ai/artifact/EYD2TExthq3wZ85FC2x8go (se comparte desde el menú Compartir de claude.ai).
- ✅ **Propuesta comercial: una sola versión vigente** (2026-11-17) en `02_propuesta/`.
  - Compra: $40 M, con mantenimiento opcional de $900.000 al mes.
  - Alquiler: prepago, desde $2,4 M al mes.
  - Compra del código desde el mes 12.
  - Cambios a $90.000 la hora.
  - Presentación animada en HTML y en PDF; propuesta escrita en PDF y Word, que es la base del contrato.
  - Las versiones anteriores se borraron (quedan en git).
- ✅ Fases 1 y 2 de las retroalimentaciones (consola, acuerdos, metas, indicadores y seguimiento), ver bitácora del 2026-10-17.
- ✅ Fase 3 (2026-10-18): adjuntos reales, PDF del acuerdo, sugerencia de oferta (supuesto), guiones de llamada e
  informes de un clic. Ver bitácora.
- ⏳ Por aprobar: fase 4 de los 20 + 12 pendientes de las dos retroalimentaciones del 2026-10-17
  (`docs/retroalimentacion-2026-10-17.md` y `-b.md`), entre ellos el error del correo y la dirección que se sobrescriben.
- ✅ Pago desagregado (solución + honorarios + IVA) y liquidación a casas (2026-11-27). Faltan metas sobre el neto y
  la planilla para las casas.
- ⏳ Por validar con la directora: estructura de ADA, política de saldos (interés y mora), tablas reales de
  condonación, tipificaciones del CRM actual, pasarela y extractos.

## Bitácora

Una entrada por avance, la más reciente arriba.

- **2026-12-16** · **Actas fuera de este proyecto** (Mario: "proyecto aparte de actas, para no mezclar temas"). El Acta 01 se movió a `DATAMARK360/ACTAS/Cobranzas_Soluciona/Acta_01_2026-12-14_retroalimentacion/` (25 archivos, mismos bytes) y `06_actas/` ya no existe aquí. El insumo de la reunión sigue en `01_insumo/`.

- **2026-12-16** · **Las actas salen de este chat** (Mario: grupo de chats "Actas", un chat por proyecto, actas dentro de cada proyecto, herramientas en GitHub). Herramientas y guía en `DATAMARK360/ACTAS` (repo `datamark360/actas`, skill `actas-datamark360`); de aquí se quitaron `generar_acta.py` y `presentacion_voz.py` (`marca_pdf.py` se queda: lo usa la entrega del 1/12). El acta del 14/12 pasó a `06_actas/Acta_01_2026-12-14_retroalimentacion/` (`Acta_Soluciona_01_20261214_DATAMARK360.pdf`, `Presentacion_Soluciona_01_20261214.ppsx`, correo y `fuente/`). Las próximas actas de Cobranzas las hace el chat "Actas · Cobranzas (Soluciona)".

- **2026-12-16** · **Carpeta del acta limpia** (Mario: "quítame basura, solo deja la versión definitiva"). A la papelera (recuperable): actas v1 y v2 (Word y PDF), presentación v1, muestras de voz e íconos. Quedan en `06_actas/2026-12-14_retroalimentacion/`: `Acta_Reunion_Soluciona_14dic2026_DATAMARK360.pdf`, `Presentacion_Acta_Soluciona_14dic2026.ppsx` y `correo_envio_acta.txt`; lo editable (Word v3, `.pptx`, guion, audio, capturas) en `fuente/`, que es la carpeta que usa `presentacion_voz.py` para rehacerla. Acceso del Escritorio y correo actualizados.

- **2026-12-16** · **Acta final v3** (Mario: "quita la palabra borrador del acta"): igual a la v2, la portada dice solo "ACTA DE REUNIÓN". `Acta_Reunion_Soluciona_20261214_v3` (Word y PDF, 7 páginas) es la que se adjunta en `correo_envio_acta.txt`. "Borrador" solo queda en D20 y S6, donde se refiere al borrador del acuerdo que entrega Soluciona.

- **2026-12-16** · **Presentación en modo automático** (Mario: "que tan pronto se abra se abra en modo presentación"): `Presentacion_Acta_Soluciona_20261214_v2.ppsx` (PowerPoint Show), es la que se adjunta; el acceso del Escritorio apunta a ella. Envío desde Zoho automatizado: tarea pendiente r1342 (Mario: "por ahora no"). Los correos de Soluciona no están en el proyecto ni en el Gmail; Mario los busca en Zoho.

- **2026-12-16** · **Acta v2 despejada** (Mario: "mejores el orden del acta, todo se ve muy amontonado"). Mismo texto (verificado: los 38 compromisos idénticos a la v1; solo se agregan los títulos de grupo). Compromisos agrupados por tema, como en la presentación (saldos, pagos, negociación, usuarios, datos, más adelante; insumos y definiciones de Soluciona); datos de la reunión y acuerdos en tarjetas; letra más grande; saltos de página del Word respetados. `generar_acta.py` ahora pinta tarjetas (datos "Clave: valor", viñetas numeradas, una tarjeta por compromiso) y `marca_pdf.documento` acepta `css_extra` (no cambia los otros documentos). `Acta_Reunion_Soluciona_20261214_v2` (Word y PDF, 7 páginas). Mario autorizó usar su correo para enviar actas; falta definir desde qué cuenta y a quién, y su sí al envío.

- **2026-12-16** · **Presentación con voz v2 aprobada** (Mario: "Sí, queda lista"). r1341 cerrada. Se envía junto con el acta, que sigue en borrador v1 esperando la revisión de Mario; nada se ha enviado al cliente.

- **2026-12-16** · **Presentación con voz v2: voz Ava** (Mario: "La 7 (Ava)", elegida entre 10 muestras en `presentacion/muestras_voz/`). Voz `en-US-AvaMultilingualNeural` leyendo español; `presentacion_voz.py` ahora reintenta hasta 4 veces porque las voces multilingües a veces cortan la conexión. `Presentacion_Acta_Soluciona_20261214_v2.pptx` (5,5 min), verificada con video de prueba (327 s, voz en todas las láminas). La v1 queda al lado. Acceso en el Escritorio "Presentacion acta Soluciona 14-12" apunta a la v2.

- **2026-12-16** · **Presentación con voz del acta del 14/12, v1 lista (r1341).** Pedido de Mario: PowerPoint animado y narrado para Soluciona. Decisiones de Mario: solo PowerPoint, voz neuronal en línea (edge-tts, es-CO-SalomeNeural: el texto de la narración sale a Microsoft), pantallas de la prueba real. Mario entró con dirección; se tomaron 5 pantallas (tablero, ficha, simulador, recaudo, usuarios y casas) tapando nombre, cédula, ciudad, obligaciones y banco solo en la imagen, sin guardar nada (el simulador se cerró sin crear acuerdo). Herramienta nueva `herramientas/presentacion_voz.py` (pasos `voz` y `armar`). `Presentacion_Acta_Soluciona_20261214_v1.pptx` en `06_actas/2026-12-14_retroalimentacion/presentacion/` (fuera de git): 13 láminas, 6,3 min, voz automática, avance solo, narración en las notas. Verificado con un video de prueba (378 s, audio −22,5 dB, animaciones al ritmo de la voz). Lección: el audio con `AnimationSettings.PlaySettings` reescribe toda la secuencia (todo quedaba esperando la voz) y un movimiento en bucle frena el avance (el video daba 57 min); se usa `AddEffect` MediaPlay primero y movimiento de una sola pasada. Sigue el acta v1, aún sin aprobar.

- **2026-12-15** · **Retroalimentación del cliente del 14/12 y borrador del acta.** Video (2 h 05 min) y transcripción ubicados en `01_insumo/08_retroalimentaciones/02_cliente/2026-12-14/` (huella verificada), con 501 fotogramas cada 15 s y una transcripción local completa con faster-whisper. **La grabación solo trae la voz de Mario**: lo del cliente se reconstruyó con sus respuestas y los fotogramas (entre los minutos 30 y 41 el cliente mostró su Excel: un pago que cubre varias obligaciones se reparte en proporción al saldo capital). 24 compromisos nuestros (D1–D24) y 14 del cliente (S1–S14), con minuto y fotograma, en `docs/retroalimentaciones/cliente/2026-12-14-primera-version.md` y en el tablero (r1318–r1340; D9 es r1317). Borrador del acta en Word y PDF con la marca en la carpeta nueva `06_actas/2026-12-14_retroalimentacion/` (fuera de git), con el generador nuevo `herramientas/generar_acta.py`. Por revisar con Mario antes de enviarla. Aviso: en el minuto 2 se vio en pantalla el Excel de claves del equipo; se recomendó cambiar esas claves.

- **2026-12-14** · **Archivo CUENTAS recibido (conciliación)**. No estaba ni en el proyecto ni en Drive (revisado por nombre, por huella SHA-256 y por los números de cuenta dentro de todos los insumos). Copiado a `01_insumo/06_extractos_y_comprobantes/02_extractos_bancarios/CUENTAS_recibido_2026-12-14.xlsx` (huella 81badefc…, igual a la de Descargas). Trae las 7 cuentas de recaudo con su cartera (PAGO.xlsx tenía 5) y una muestra de cada uno de los 4 formatos de extracto (diciembre, y octubre en una cuenta). Estructura en `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`.

- **2026-12-14** · **REAL DE SOLUCIONA IGUAL A LA PRUEBA** (Mario a Infraestructura: "Sí, reemplázalo"). El estado guardado del real ya es el estado base (el mismo de la prueba); la demostración quedó respaldada en la Plataforma. Tablero 200 con 152.973 y el capital. Código, cartera, casas y estado iguales a la prueba. Observación (r1316, por decidir): el estado base guarda las claves de los 24 usuarios del prototipo; el ingreso real no las usa.

- **2026-12-14** · **Casas del real asignadas** (Mario a Infraestructura: "Sí, asígnalas igual que en la prueba"). Asesores en la casa interna (id 100; 5.217 obligaciones cada uno, Mi cartera en 1,7–2,0 s, tablero 403) y supervisores en la 72 (34.515 titulares, Mi cartera en 4,4–7,0 s, tablero 4,7 s). Ningún correo. Falta (r1315): quitar la demostración ficticia del estado guardado del real, con el sí de Mario.

- **2026-12-14** · **Casas del real: igual que la prueba** (Mario: "Igual que la prueba"). Pedido a Infraestructura: los 2 asesores a la casa interna (100) y los 2 supervisores a la 72, con prueba rápida, y revisar sin cambiar nada qué tiene el estado del aplicativo del real. Falta su confirmación. Infraestructura revisó el estado del real sin tocarlo: es la DEMOSTRACIÓN sembrada (891 acuerdos, 2.626 pagos, 6.302 gestiones, 74 excepciones y 24 usuarios ficticios), no el estado base. Infraestructura pide el sí de Mario en su chat para las casas y para reemplazarlo por el estado base (con respaldo), como en la prueba.

- **2026-12-13** · **CARTERA REAL CARGADA EN EL REAL** (Mario a Infraestructura: "Sí, cárgala"; copia bcp 19:44–20:37, 5.313.782 filas en 28 tablas). Los 26 conteos de `conteos.py` son idénticos a la fuente: 152.973 obligaciones, 128.782 titulares, capital $535.128.332.549,73, pagado $13.149.150.468,43, 2.870.370 gestiones, 20.416 pagos, 38 casas. Estadísticas FULLSCAN hechas. Humo: tablero 200 (0,3 s con caché), buscar 1,1 s, salud 200, ningún correo. Falta: casa de los 2 asesores y 2 supervisores (decisión de Mario) y decidir qué hacer con el estado del aplicativo del real (4,2 MB, no se tocó).

- **2026-12-13** · **Cargue de la cartera en el real pedido a Infraestructura** (Mario: "carga la cartera en el real"). Misma base que la prueba (copia desde cobranzas_dev), sin el estado de prueba, con los conteos de referencia (152.973 obligaciones; capital $535.128.332.549,73). Las casas de los 11 usuarios del real no se asignan hasta que Mario decida cada una; Infraestructura manda la lista.

- **2026-12-13** · **Real del cliente al día** (Mario: "pásalo al real"; botón 17:42). Ahora tiene la misma página (e145aa5, 91885b96) y la misma API (e9547e43) que la prueba, **sin cartera**. Infraestructura lo verificó: tablero 200 en 0,8 s, mi-cartera vacía en 0,3 s, el correo no se envía y las migraciones 0011 y 0012 se aplicaron sin sembrar nada. Pendiente: asignar casa a asesores y supervisores cuando se cargue la cartera (sin casa reciben 409).

- **2026-12-13** · **Fecha nueva del comité en vivo en prueba-cobranzas** (e145aa5; Infraestructura verificó la página 91885b96 a las 17:14; API sin cambio). Prueba rápida: mi-cartera del asesor en 1,2 s, tablero del asesor 403 y salud 200.

- **2026-12-13** · **Cuotas de fin de mes y fechas de excepción en vivo en prueba-cobranzas** (9d6f9ee; botón de Mario 16:57, Infraestructura verificó la página ca633f4e a las 17:02; API sin cambio). Prueba rápida: mi-cartera del asesor en 1,3 s, tablero del asesor 403 y salud 200.

- **2026-12-13** · **Excepción aprobada después de la fecha del primer pago: se pide otra fecha** (Mario: "Pedir otra fecha"). Si la fecha ya pasó, la tarjeta del comité muestra el campo "fecha nueva del primer pago" y no deja aprobar sin ella; la decisión anota el cambio y el acuerdo arranca en la fecha nueva. Probado en el navegador. Ajustes del auditor aprobados por Mario: la fecha solo se mueve si de verdad se crea el acuerdo, y el registro de auditoría guarda la fecha nueva. Verificado por el auditor; página 91885B96 pasada a Infraestructura, falta el botón de Mario.

- **2026-12-13** · **Excepción aprobada con las mismas fechas que se simularon** (hallazgo del auditor de reglas; Mario: "Sí, corrígelo"). La excepción guardaba la fecha de la primera cuota ya corrida a día hábil, y al aprobarla el plan se recalculaba desde ahí: en 536 de 1.618 planes las cuotas cambiaban de día. Ahora guarda la fecha que eligió el asesor. Venía desde el cambio a día hábil, ya publicado en la prueba. Verificado por el auditor (0 diferencias en 19.416 combinaciones; antes 6.300). Página CA633F4E pasada a Infraestructura junto con las cuotas de fin de mes; falta el botón de Mario. Pendiente de decisión: excepción aprobada después de la fecha del primer pago.

- **2026-12-13** · **Cuotas de fin de mes al día hábil anterior** (Mario: "Sí, al anterior"). Si correr una cuota al siguiente día hábil la saca de su mes, va al hábil anterior; la primera nunca va antes de hoy. Probado en 1.096 planes (2026–2028): 0 errores, ningún mes sin cuota ni con dos. En verificación independiente; sin publicar.

- **2026-12-13** · **Diseño de la revisión 2 en vivo en prueba-cobranzas** (36c4270; botón de Mario 16:25, Infraestructura verificó la página 3b2c2250 a las 16:33; API sin cambio, e9547e43). Prueba rápida: mi-cartera del asesor en 1,2 s, tablero del asesor 403 y salud 200. El real sigue esperando el "pásalo".

- **2026-12-13** · **Olas 1 y 2 publicadas en prueba-cobranzas** (botón de Mario 14:41; página 9c541ec9 verificada por Infraestructura). Prueba rápida:
  - mi-cartera del asesor 1,5 s y trae los pagos;
  - tablero del asesor responde 403, como debe;
  - mi-cartera del coordinador 10,4 s.

  La página con las correcciones de diseño de Mario (36c4270, 3b2c2250) llegó después y necesita otro botón. El real sigue esperando el "pásalo".

- **2026-12-13** · **Revisión 2 de Mario: "arreglaste unas cosas y dañaste otra"** (`docs/retroalimentaciones/mario-millan/2026-12-13-asesor-2.md`). Las dos filas de tres eran la franja de indicadores de arriba, no las pestañas. Arreglos:
  - pestañas otra vez en una fila;
  - botones ajustados al texto e íconos grandes con movimiento;
  - el asesor encima de la fecha;
  - verde de la paleta DATAMARK360 (#00A876 en vez del #2F7D20 del cliente);
  - ingresos adicionales en lista desplegable;
  - sin el texto "cerca o lejos del pago";
  - el menú lateral siempre se oculta solo.

  Probado en local. Durante la prueba se rompió y se corrigió la posición de la lista desplegable: un comentario se había tragado una línea. Lección: entender cuál bloque señala Mario en el fotograma antes de cambiar.

- **2026-12-13** · **Ola 2 de la auditoría verificada** (2f00d2d; aprobada por Mario: "Sí, ola 2"). Cifras que cuadran con su detalle:
  - recaudo, plata sin dueño, acuerdos del mes, sin gestión, portafolio y tablas de acuerdos;
  - festivos de Colombia;
  - cuotas mensuales;
  - redondeo hacia arriba;
  - "Sin dato" donde no hay base para calcular;
  - fecha de mora sin inventar;
  - titulares sin cédula con llave SIN-<id>;
  - gestiones registradas a la cédula;
  - búsqueda por operación con letras;
  - fecha del primer pago obligatoria.

  Pasada a Infraestructura junto con la ola 1: API e9547e43 y página 9c541ec9, con sha calculados antes de enviarlos. Quedan para decidir: las cuotas que caen en domingo o festivo, y las 525 obligaciones sin casa.

- **2026-12-13** · **Ola 1 verificada por los seis auditores** (ce558aa). Durante la verificación salieron tres regresiones, ya corregidas: el excedente que se iba como IVA de la casa, el abono de la pasarela que se ligaba a la transferencia de un tercero y el tablero de las casas superadas que daba error de SQL. Las cifras cuadran: casa 72 sin cambios; pagos por asesor al peso contra SQL; 152.448 obligaciones vistas por alguna casa + 525 sin casa = 152.973, sin duplicar. Se pasaron a Infraestructura la API (sha 7ae040ce) y la página (sha 0dc79413) para publicarlas juntas con el botón de Mario. Error de proceso: Claude mandó primero unos sha inventados y los corrigió en un segundo mensaje. Lección: calcular el sha ANTES de escribir el mensaje.

- **2026-12-13** · **Ola 1 de la auditoría aplicada (aprobada por Mario: "Sí, ola 1"), en verificación; todavía SIN publicar.**
  - API:
    - una casa con un periodo anterior ya no ve obligaciones reasignadas (SUPERADA);
    - el permiso del tablero se revisa antes de la caché;
    - el asesor ya no recibe el capital;
    - mi-cartera trae los pagos de 12 meses con su asesor.
  - Front:
    - cada titular tiene su propia lista de teléfonos y terceros (los fijos se copian por fila);
    - comprobantes duplicados o que quedaban vivos se cierran, y el repetido se rechaza;
    - el abono de la pasarela queda ligado al banco;
    - el extracto ya no se duplica entre CSV y Excel;
    - el sobrepago queda como excedente para devolver, sin honorarios;
    - el paz y salvo acepta las confirmaciones nuevas;
    - arreglados aplicarSugerencia, "Cambiar el acuerdo", la escala única del semáforo, Confirma promesa una sola vez y el estado en Mis solicitudes;
    - 192 interpolaciones pasan por jsq().
  - Probado en local: los pagos llegan con su asesor (octubre $ 11.295.494) y las listas ya no se comparten. Faltan los cinco auditores.

- **2026-12-13** · **Auditoría completa terminada** (`docs/auditoria-2026-12-13.md`). Las cifras de la API cuadran al peso con la base (tablero, casa 72, cargue). Hallazgos graves en vivo:
  - teléfonos y terceros compartidos entre titulares sin ficha completa (forma compacta del 12/12);
  - cada casa toma su último periodo, así que unas 79.000 obligaciones quedan en dos casas;
  - la caché del tablero se salta el permiso;
  - el asesor recibe el capital comprado;
  - el recaudo del asesor sale en $0 en la cartera real;
  - la misma plata se puede aplicar dos veces;
  - el sobrepago pierde el excedente;
  - el paz y salvo queda retenido con las confirmaciones nuevas;
  - cuatro errores de lo hecho hoy.

  Organizado en olas 1 a 3, más decisiones de negocio. Ningún arreglo hasta que Mario lo apruebe.

- **2026-12-13** · **Auditoría completa pedida por Mario** ("aquí no podemos cometer ninguna clase de error"): seis auditores independientes en paralelo, cada uno con un frente: reglas y cifras, API y cuadre contra la base, dashboards e indicadores, flujo del dinero (recaudo, conciliación y paz y salvo), seguridad y permisos, y errores de ejecución. Ninguno cambia el código. Claude verifica cada hallazgo y los arreglos esperan la aprobación de Mario. Según Mario, los cambios del 13/12 ya están en la instancia real y en la demo.

- **2026-12-13** · **372895e publicado en prueba-cobranzas** (botón de Mario 12:18; index 39520037 verificado por Infraestructura a las 12:21; la API no cambió; mi-cartera del asesor 1,1 s). Falta que Mario revise la segunda pasada del asesor en vivo.

- **2026-12-13** · **Instancia real (11:34, Mario: "Pásalo al real")**: tiene la página 0d05b06 y el correo D18, pero sigue SIN cartera (0 obligaciones, 11 usuarios); cargarla es decisión aparte de Mario. 372895e quedó preparado en Plataforma (3b3e729) para prueba-cobranzas y espera el botón de Mario. Infraestructura anotó D19 (plantilla) en ARQUITECTURA.md, pendiente de la confirmación de Mario allá.

- **2026-12-13** · **Segunda revisión de Mario al módulo del asesor (video de 49 min)**: 27 arreglos b01–b27 en `docs/retroalimentaciones/mario-millan/2026-12-13-asesor.md`, aplicados y probados en local (servidor de prueba con la base real y demo). Mi cartera: ordenada por días sin gestión (nunca arriba), filas en semáforo, Promesas de hoy abre la lista y el encabezado va en una sola fila. Ficha: saldo resaltado con el pago mínimo según la atribución, contacto en tarjetas con "+ Agregar", asesor asignado arriba con su carita, pestañas en dos filas de tres, historial con el color del peso de la tipificación y botón "Mejor gestión". Gestión: Abono fuera del árbol; confirmaciones solo con su acuerdo o promesa previos; nuevas "Confirma promesa de pago" y "Pago no registrado"; "Localizado" pasa a "Nuevos datos"; comprobante obligatorio; el simulador solo muestra la modalidad elegida y la excepción arranca en atribución + 1. Además: filtro de mes en Mis acuerdos y en Mi dashboard, y Mis solicitudes con los comprobantes de las gestiones. Verificado en la base: las gestiones sí están (2.870.370, de agosto a noviembre); la cartera interna casi no tiene. Retroalimentaciones separadas por origen: las de Mario y las del cliente. Decisión de Mario: este repositorio es la PLANTILLA de cobranzas (el cliente actual hoy, VANTAGE la usará como base desde GitHub en su equipo).

- **2026-12-12** · **Correo real del acuerdo en vivo en prueba-cobranzas** (ruta D18 de la Plataforma + página 0d05b06, 15:30). Remitente DATAMARK360 <no-responder@datamark360.com>; asunto con la empresa al inicio. Infraestructura comprobó los errores sin enviar; falta la prueba de envío de Mario con su correo.

- **2026-12-12** · **8f69d25 publicado en prueba-cobranzas** (Infraestructura, 15:17). En vivo: asesor04 mi-cartera 1,2 s (antes 1,8–3,3); coordinador08 10,5 s (antes 17–21; queda armar y comprimir 10,8 MB en el B1); tablero frío 15,8 s, con caché 0,3 s. La ruta de correo sigue en 404 hasta que Mario apruebe en el chat de Infraestructura; la página avisa que no se envió.

- **2026-12-12** · **Arreglos del asesor construidos (aprobados por Mario: "sube y arranquemos")**. En línea la fecha es la real (sin `--hoy`; la demo sigue en 15/10). Menú lateral angosto de íconos redondos que se despliega al pasar el mouse y vuelve con ☰ (se recuerda). Mi cartera: 6 tarjetas parejas (3 + 3), cartera y saldo en una, subdatos en una línea, buscador nuevo, la cédula ordena como número. Ficha en dos bloques (cliente fijo a la izquierda con contacto, cuentas de pago e Ingresar gestión; obligaciones e historial a la derecha), sin "Llamar" ni cronómetro, el asesor no ve el capital comprado, pestañas sobrias. Ingresar gestión al estilo Telemercadeo; No contesta con próximo contacto obligatorio; sin "Otro" en ninguna lista; sin Ayudas o apoyos; sin perfil en confirmación de pago; pesos con puntos al escribir; comprobante obligatorio si se marca cargar soporte; histórico reciente en bloques; descuento con − / + y % escrito. "Ver" PDF abre otra pestaña (la Plataforma prohíbe marcos). Correo del acuerdo: envío real por POST /api/correo/cobranzas (pedido a Infraestructura); si no existe, avisa en rojo que NO se envió. Cartera del coordinador más liviana: 15,8 → 10,8 MB y 5,5 → 3,0 s en local; comparación fila a fila contra la versión anterior: 0 diferencias en 35.155 obligaciones. Probado en el navegador (asesor real local y demo). Pendiente: publicar API y página JUNTAS.

- **2026-12-12** · **Revisión de Mario por video, módulo del asesor** (45 min, prueba con la cartera real). Video y transcripción en `01_insumo/01_videos` y `02_transcripciones`; 77 fotogramas en `01_insumo/01_videos/fotogramas_20261212/`. 26 arreglos con minuto y fotograma en `docs/retroalimentacion-asesor-2026-12-12.md` y en el tablero (grupo nuevo "Revisión de Mario 12/12", a01–a26). Lo más grave: la prueba está anclada al 30/11 (`--hoy`), el correo del acuerdo no se envía (falta servicio de correo en la Plataforma), "Ver" comprobante sale roto, el botón Llamar deja la llamada abierta, el asesor ve el capital comprado. El resto es diseño: menú que se oculta, ficha en dos bloques, indicadores parejos, ventana de gestión al estilo Telemercadeo, formato de pesos al escribir, quitar "Otro". Nada construido todavía: espera el sí de Mario.

- **2026-12-13** · Medición en vivo de 768a423 (Infraestructura): ficha 1,0 s, búsqueda 1,7 s, tablero con caché 0,3 s, pero mi-cartera con ROW_NUMBER empeoró (coordinador 114 s) y "por dueño" tomaba 13,5 s. Corregido: mi-cartera vuelve al OUTER APPLY TOP 1 (con el índice cubriente `ix_cb_gest_ultima` que Infraestructura creó: coordinador ≈3 s, asesor ≈1,7 s) y "por dueño" agrupa por compra y resuelve nombres aparte. Mismas cifras.

- **2026-12-13** · **Velocidad (medida por Infraestructura en Azure S1):** el tablero usaba FORMAT (CLR) sobre 2,87 M gestiones: 84–106 s y saturaba la base, por eso la ficha y la cartera salían lentas. Reescrito con DATEFROMPARTS; "obligaciones tocadas" solo del último mes; la última gestión de la cartera en una sola pasada (ROW_NUMBER) en vez de OUTER APPLY. Infraestructura aplicó en prueba la migración 0010 (índices por cédula y por fecha de gestión). Mismas cifras en la prueba local.

- **2026-12-13** · **LA PRUEBA YA TIENE LA BASE REAL DE SOLUCIONA** (Infraestructura, con el sí de Mario; copia bcp desde cobranzas_dev porque el cargador fila a fila iba a 50 filas/s). Conteos exactos a los de referencia; empresa "Soluciona"; casas de usuarios: asesor04–07 y los asesores del equipo → casa interna (id 100), coordinador08/09–11 → id 72, 12–15 → 74, 16–18 → 68, 19–21 → 99, 22–24 → 103; estado base (v6); versión e0f7ad1 publicada. Humo: asesor04 1.749 obligaciones; coordinador08 35.155; tablero de dirección con 152.973 y $535.128.332.549,73. Lento: primera ficha ~16 s y cartera del coordinador ~19 s: pedidas a Infraestructura estadísticas FULLSCAN e índice `ix_cb_titulares_ident`.

- **2026-12-12** · **Rompecabezas del recaudo de octubre** (pedido de Mario: cuadrar la lógica antes de construir). `herramientas/analisis/rompecabezas.py` y `docs/rompecabezas-recaudo-2026-12-12.md`: de 1.059 pagos del ADA ($758,5 M), 83 están en el extracto con la misma cédula, 217 solo por valor y fecha, 154 con varios candidatos y 605 no aparecen ($447,6 M) (cifras tras la verificación independiente: un movimiento con otra cédula no cuenta como candidato); 86 tienen comprobante del mismo valor, 69 de otro valor y 166 tienen comprobante sin valor leído; 365 tienen gestión previa de pago o acuerdo; el extracto trae 365 movimientos sin pago que los explique (incluye pagos a proveedores e interbancarios). Conclusión: falta una llave común (cuenta-fecha-valor) y la relación de cuentas por cartera; hipótesis del pago desagregado. Flujo propuesto y 5 preguntas para la Dra. Verificación independiente hecha: reprodujo las cifras y sus dos observaciones quedaron corregidas. El tablero real usa ya la terminología del tablero del cliente (saldo capital, clientes, recaudo, casa cobro, propietario) y suma saldo por cartera.

- **2026-12-12** · **Principio de Mario: el aplicativo es el core del negocio.** Sobre la base se aplican pagos, paz y salvos y acuerdos: el cargue inicial debe ser perfecto y las cifras alineadas con las fuentes de la Dra. Se construirán el módulo de cargues (corrección por archivo), la modificación manual con controles estrictos (una persona, motivo, quién, cuándo, antes y después) y un tablero de recaudo que reproduzca el Power BI del cliente con mucha mejor calidad. Tareas m06–m08 en el tablero.

- **2026-12-12** · **Filtro del Power BI del cliente reproducido:** propietario "Soluciona" = todos los dueños menos FGG (y GAF sin saldo); estados Activo + Abonando + Insolvencia. ADA corte octubre: 116.101 obligaciones / 95.134 clientes / $496.482 M vs PBI (corte septiembre) 116.779 / 95.717 / $497.084 M; la diferencia ≈ 650 son cancelados y fallecidos de octubre. Pendiente: filtro por propietario y estado en el tablero. El enlace del PBI es público (avisar a la Dra.).

- **2026-12-12** · **Revisado el Power BI "Tablero de Recaudo" del cliente** (enlace público que pasó Mario; actualizado el 18/10/2026). 8 pestañas: Recaudo (mensual, por cartera y casa), Recaudo diario, Balance diario (vacío), Variación recaudo (casi vacío), PYG (vacío), Saldo capital (por cartera), Cartera por departamento (con zonas de terremoto) y Efectividad (% de recuperación por compra). Filtros: propietario, cartera, compra, casa, estado, judicialización, departamento. Contraste con nuestra base: recaudo 2026 (ene–18 oct) PBI $6.378.764.442 en 7.601 pagos vs base $6.480.226.436 en 10.894 (todos los dueños); saldo capital PBI $497.084 M / 116.779 obligaciones vs base activo+abonando $530.046 M / 127.363. Cercano pero no igual: falta saber los filtros exactos del PBI (propietario "Soluciona" y estados). Mario explicará para qué lo quiere.

- **2026-12-12** · **Tablero de dirección con la cartera real.** `GET /api/cobranzas/tablero` calcula en SQL (caché de 10 min): totales, cartera por estado, franja de mora, casa y dueño, gestión por mes y recaudo de 12 meses (dirección/admin: empresa; coordinador: su casa). Probado con la base real local: 152.973 obligaciones, 128.782 titulares, capital actual $535.128.332.549,73 y valor pagado $13.149.150.468,43, iguales a los conteos de referencia; sumas por casa y por estado = 152.973. Vista `vistaTableroReal` en 05 (reemplaza el tablero de la demo cuando hay API), con "Ampliar" y "Ver datos" en cada gráfica.

- **2026-12-12** · **Módulo 1 corregido tras la verificación independiente.** Reparto, saldos y permisos cuadraron (sumas iguales a la base, 404 a titulares ajenos, valor de compra solo para dirección). Corregido: (1) lo que el asesor cambia sobre registros reales (estado, saldo, teléfonos, correos) se guarda en `S.realCambios` y se vuelve a poner encima al recargar o al abrir la ficha (probado: recarga y conserva); (3) la casa real de los usuarios queda solo en memoria; cédulas repetidas con distinto tipo de documento; periodo vigente por casa; hora de Colombia; búsqueda con comodines escapados y solo numérica cuando corresponde; `no-store` en ficha y búsqueda; JOIN con empresa; pagado anterior nunca negativo; sesión re-enlazada tras un 409; **búsqueda en la base completa para dirección** (`/buscar` trae titulares y obligaciones y la consola la usa cuando hay pocos resultados locales). Riesgos aceptados de la prueba (para Mario): las gestiones y cambios sobre registros reales viven en el estado compartido de la empresa hasta tener escritura en cb_*; el reparto por casa cambia si cambia el número de asesores; 234.850 gestiones sin obligación aún no salen en la ficha; recaudo y operativo ven cualquier ficha.

- **2026-12-12** · **Módulo 1: pantallas del asesor sobre la cartera real.** `api/cobranzas.py` (destino `Plataforma/api/app/rutas/cobranzas.py`): `GET /api/cobranzas/mi-cartera` (la parte del asesor o toda la casa del coordinador, en forma compacta y comprimida: ≈ 0,8 MB por asesor con 11.700 obligaciones), `/titular/{ced}` (ficha completa) y `/buscar`. Casa del usuario = `usuarios.casa` (id de cb_casas); reparto dentro de la casa por titular (supuesto de la prueba). El navegador mezcla la cartera en memoria (`_srv`, `REAL`, `realCargarCartera`, `realCargarTitular`, `paraGuardar` en 02) y nunca la guarda en el estado. Probado en local con la base real y un servidor simulado: asesor con 8.754 obligaciones, ficha completa al abrir, historial de la casa, lo guardado pesa 8 KB y sin cartera. Para Infraestructura: integrar la ruta, `herramientas/prueba/casas_usuarios_prueba.sql` (casa de cada usuario de prueba) y cargar `01_insumo/prueba_estado/estado_base.json` (estado sin cartera).

- **2026-12-12** · **DECISIÓN DE MARIO: la prueba trabaja con la base REAL completa de Soluciona** (textual: "Sí, hazlo ahora. Sí, sube la base completa real de Soluciona a la prueba ya y vamos a iterar sobre la prueba"). Se acaba la copia disfrazada y el nombre Zenit en prueba-cobranzas. Se pidió a Infraestructura: agrandar `sqldb-prueba-cobranzas` (la base real pesa ≈ 1,75 GB), renombrar la empresa y correr `cargar_todo.py --confirmar-borrado` con la cadena solo en memoria y `COBRANZAS_SIN_ORIGINAL=1`, con los conteos de referencia. El aplicativo toma el nombre de la empresa de `/api/yo` (`02-datos.js`). Siguiente: pantallas del asesor leyendo `cb_*` (módulo 1).

- **2026-12-12** · **Publicado en prueba-cobranzas (70946e6, 07:21, con el sí de Mario).** Infraestructura verificó: index igual byte a byte; asesor sube un PDF a `/api/archivos/cobranzas` (201) y recaudo lo ve (GET 200). La API guarda X-Nombre y X-Tipo-Doc codificados tal cual: el aplicativo muestra el nombre desde su propio estado, así que no afecta. Tablero: comprobantes (e04) e histórico separado (l01) listos para revisar.

- **2026-12-12** · **Histórico de la casa separado del aplicativo (L1, pedido de la Dra. el 9/12).** Cada gestión cargada de los consolidados se muestra como "CASA X · histórico de la casa" con su tipificación original; las del aplicativo, con el asesor ("Tú"). Columna "Origen" en el detalle de gestiones (`esExterna`, `autorGestion`, `origenGestion` en 03). En la prueba la casa sale del asesor asignado (coincide en el 99,3 % de noviembre). Archivos: la Plataforma ya tiene `/api/archivos` (D16, 11/12); el aplicativo manda además referencia (cédula), tipo de documento y nombre, y el id lleva sufijo para no chocar. Probado en local con la base disfrazada: vistas sin errores. Falta publicar en prueba-cobranzas (Infraestructura, con el sí de Mario).

- **2026-12-09** · Decisión de Mario: para la entrega del 10/12 se usan los **usuarios de prueba** (hoja Ficticios del Excel único). Casa de cada uno en la prueba: asesor04–07 → EQUIPO INTERNO 33; coordinador08 y asesor09–11 → CASA 05; coordinador12 y asesor13–15 → CASA 07; coordinador16 y asesor17–18 → CASA 01; coordinador19 y asesor20–21 → CASA 32; coordinador22 y asesor23–24 → CASA 36.

- **2026-12-09** · **Para la entrega del 10/12.** (1) Comprobantes al servidor: en modo servidor `adjPut`/`adjGet` suben y leen de `/api/archivos/cobranzas/{id}`; si falla, quedan en el navegador y se avisa (probado en local: sin cambios en modo local). Falta la ruta en la Plataforma: especificación en `docs/archivos-en-servidor-2026-12-09.md` para Infraestructura. (2) Guía del primer día (5 pasos) en `04_entregables/guia-primer-dia/`. Tablero actualizado (e04 en curso, e05 listo).

- **2026-12-09** · **Tablero de tareas como app de escritorio** (pedido de Mario: abrirlo desde la barra de tareas, ícono propio, preguntarle a Claude). Mismo enlace. Ícono magenta de portapapeles con chulos (distinto del de Telemercadeo), botón "Instalar como app", ícono en la bandeja de Windows con lo que falta, botón "Explícame esta tarea" (la explicación queda guardada en la tarea), chat "Pregúntale a Claude" con las tareas a la vista (conversación guardada) e historial de cambios.

- **2026-12-09** · **Tablero de tareas en línea** (pedido de Mario: visibilidad y checklist): https://claude.ai/artifact/9Nvs15n8nFAUNnJgiYwM3X con 44 tareas en 6 grupos (entrega del 10/12, reunión del 14/12, recaudo, gestión, base, insumos del cliente). Mario marca ✓ lo revisado, cambia estado y prioridad, deja notas y agrega tareas; los cambios se guardan en la base del artefacto. Hallazgo para mañana: el comprobante que sube el asesor queda solo en su navegador (IndexedDB); recaudo no ve la imagen.

- **2026-12-09** · **Retroalimentación de la Dra. del 9/12 y lista única de tareas.** Video (56 min) y transcripción ubicados en `01_insumo` (hash verificado; el PDF ya está en Drive "Mi portátil"), texto en `.txt` y 11 fotogramas en `fotogramas_20261209`. Nuevo `TAREAS.md` en la raíz: una sola lista con el estado de todo lo pedido (inventario del 1/12 + 9/12), lo urgente para el lunes 14/12 (6 a. m. con la Dra., 4 p. m. entrega de la primera versión), el recaudo depurado que entregará el cliente y los insumos pendientes.

- **2026-12-08** · **Base disfrazada de la Dra. en el aplicativo actual (Mario: "Sí, cárgala hoy").** `herramientas/prueba/estado_desde_copia.py` arma el estado de las pantallas con 3.000 titulares de la copia disfrazada (3.635 obligaciones, 29.110 gestiones de noviembre, 275 pagos; 9,5 MB; con 5.000 pesaba 18,6 MB y la API admite 12). `construir.py --hoy AAAA-MM-DD` fija la fecha de trabajo (30/11 para esta prueba). Probado en local: todas las vistas de los 5 perfiles abren sin errores. Supuestos en `docs/prueba-base-disfrazada-2026-12-08.md`. Falta: verificación independiente, publicar la versión y cargar el estado en prueba-cobranzas.

- **2026-12-08** · **Ingreso a la prueba sin bloqueo** (pedido de Mario). Un usuario de la Plataforma sin `referencia` (los del equipo DATAMARK360) entra como el primer usuario activo de su mismo perfil (supervisor → coordinador, operativo → recaudo). El aviso "Usuario sin perfil" queda centrado y con botón "Cerrar sesión". Construido en `app/servidor/index.html`; falta que Plataforma lo publique en prueba-cobranzas.

- **2026-12-07** · **Consolidados de gestión nuevos** (bajados por Mario del SharePoint del cliente, en
  `01_insumo/03_bases/consolidados/`).
  - **Agosto y septiembre:** idénticos a los que ya teníamos (mismo hash).
  - **Octubre, completo:** 801.080 filas; antes eran 365.014 y solo hasta el día 19.
    - La versión anterior quedó en `versiones_anteriores/`.
    - 4.986 filas de una casa vienen sin fecha.
    - Hay columnas sobrantes (`Unnamed`, `Casa.1`).
  - **Noviembre, nuevo:** 981.607 filas del 1 al 30, con dos casas nuevas en la gestión y la herramienta "Localización".
  - **Cargados con el sí de Mario.** La gestión pasó a 2.870.370 filas (2.635.520 ligadas a su obligación; en noviembre
    ninguna sin cruce), y las 4.986 de octubre sin fecha se rechazan. Copia anonimizada rehecha con la misma muestra:
    658.803 gestiones, 515 MB, 0 cédulas ni teléfonos reales. Entregada a Infraestructura con los conteos nuevos.

- **2026-12-04** · **B1/B2 de Plataforma y copia anonimizada para la prueba (en curso, con el sí de Mario).**
  - **B1:** la empresa destino llega por `COBRANZAS_EMPRESA`. En una base remota es obligatoria y debe existir, y un
    cargador nunca la crea.
  - **B2:** `guardia_borrado` cubre la base remota con cartera. Exige `--confirmar-borrado` y se niega si el
    aplicativo ya escribió gestiones, pagos, repartos, teléfonos de asesor, cruces o cambios. La asignación solo borra
    lo de origen CARGUE.
  - **Cargador del ADA:** usa la ADA del 3/12 (corte 31/10) y descarta 18 filas vacías.
  - **Copia anonimizada:** `herramientas/prueba/copiar_anonimizado.py` toma una muestra de 30.000 titulares con todo su
    historial. Cédulas, nombres, teléfonos, correos, direcciones, operaciones y códigos se inventan de forma
    consistente; catálogos y casas quedan genéricos; nunca borra. Se ensayó en `cobranzas_prueba_local` (otra empresa
    sembrada al lado): 35.835 obligaciones, 309 MB.
  - **Dos verificaciones independientes.** La primera halló una cédula real en un texto libre de los reportes, choque
    con otra empresa por ids reales, teléfonos inventados que existían de verdad y fechas mal protegidas. La segunda
    halló el id real dentro de cuatro textos armados (llave, archivo, comprobante, cargue). Todo se corrigió: ids
    renumerados al azar, inventados que excluyen los reales, un corrimiento de fechas por titular y textos rehechos.
  - **Decisión de Mario (2026-12-07): valores reales.** Los montos y fechas de mora quedan exactos, aunque permitan
    reidentificar con la base real o el ADA; la prueba es privada de DATAMARK360 y no se comparte con terceros. La
    semilla nunca viaja con la base de prueba. Entregado a Infraestructura (commit a44a1ed) con los conteos esperados.

- **2026-12-04** · **ADA del 3/12 revisada: es el corte a octubre** (`docs/ada-entrega-2026-12-03-contraste.md`).
  Mismas 152.973 obligaciones; 1.062 pagos de octubre por $758,8 M; 475 cancelados y 129 fallecidos nuevos; dos columnas
  nuevas (`transuniion`, `fallecidos`); no trae la asignación de octubre (la columna de septiembre repetida ya venía antes). 246 de 279 cédulas de
  los comprobantes tienen pago de octubre en el ADA. Cinco preguntas para la directora. No se ha cargado: cambia
  `cargar_ada.py` y espera el sí de Mario, junto con B1/B2.

- **2026-12-04** · **PENDIENTE URGENTE: ADA consolidada nueva.** La coordinadora del cliente compartió hoy una carpeta
  en su OneDrive con la ADA consolidada más actualizada (Excel de 161 MB, modificada el 3/12). Mario: "es el ADA más
  actualizado; hay mucho que contrastar contra los comprobantes y todo lo que ya tenemos". Siguiente paso: Mario la baja a
  Descargas, Claude la ubica en `01_insumo/03_bases/`, la perfila y la compara contra el ADA de septiembre, la asignación,
  la gestión, el extracto, los reportes y los comprobantes. Queda en espera la corrección de B1/B2 de los cargadores
  (empresa por variable y guardia de borrados), pedida por Plataforma antes de la carga real.

- **2026-12-03** · **Estructura nueva probada de punta a punta.** Base local recreada desde cero (la migración corre dos
  veces sin error) y carga completa: los conteos dan idénticos a los de referencia. Al repetir la asignación y el
  recaudo no se duplicó nada (un cargue por archivo). La fila cruda del ADA quedó en 290 MB comprimida, solo en el
  PC. El índice único por huella rechazó un segundo cargue del mismo ADA cuando dos corridas coincidieron por error.
  Se le confirmó a Plataforma con los commits 53ce791 y c2605cc.

- **2026-12-03** · **Migración endurecida según la revisión de Plataforma.**
  - **Copia cruda del ADA:** sale de la migración de Azure; queda en `db/local/local_cb_original.sql`, solo local y
    comprimida.
  - **Índices:** todas las tablas tienen un índice que empieza por `empresa_id`, más los de las consultas pesadas.
  - **Validaciones:** estado, tipo de cargue, novedades, marcas, lectura y origen solo admiten valores permitidos.
  - **Aislamiento:** llaves foráneas compuestas por empresa en obligaciones, pagos y asignaciones.
  - **Huella:** SHA-256, y cargue único por archivo.
  - **Pagos:** un pago que no es histórico exige su movimiento.
  - **Otros:** día 1 en periodos y meses; política única y entre 0 y 100.
  - **Cargadores:** cada parte se puede volver a correr sin duplicar; el estado "Cancelado <casa>" pasa a
    CANCELADO_CASA_EXTERNA.
  - **API:** el plan suma `GET /salud/conteos` para que Plataforma contravalide.

  La recarga completa con la estructura nueva está corriendo.

- **2026-12-03** · **Mario confirmó en el chat de Infraestructura: Cobranzas pasa a real ya** (D10 en ARQUITECTURA), en
  instancia propia y con los datos reales. Reglas D8/D9: cada aplicativo es un producto aparte y no se combina con
  nada. Infraestructura le pide hoy a Mario la clave, el subdominio, la talla (S1), la seguridad y el acuerdo 1581.
  Se le entregaron:
  - la migración `cb_0001_modelo.sql`;
  - `docs/api-cobranzas-plan.md`: módulo 1 en 2 a 3 días, módulo 2 en 3 a 4 y módulo 3 en 4 a 6;
  - `herramientas/cargue/conteos.py`, con las cifras de referencia.

  Los cargadores ya apuntan a otra base con la variable `COBRANZAS_DB` y omiten la fila cruda del ADA con
  `COBRANZAS_SIN_ORIGINAL=1`.

- **2026-12-03** · **Mario pidió el aplicativo en línea para el cliente, como el de GyF.** Sus palabras: "carga todo y
  dame de una vez el enlace para entregárselo a esta empresa... usuario, contraseña y empezar a probar". Se consultó a
  los chats de Infraestructura General Proyectos y de Telemercadeo cómo se montó GyF: instancia, seguridad para datos
  reales (Ley 1581), talla de la base, rutas de API frente al puente /api/estado, cómo subir los datos y usuarios.
  Hecho clave: el front actual guarda todo en un JSON (/api/estado) y no aguanta 153.000 obligaciones, así que hacen
  falta rutas reales de API. La base real local ocupa ~2,3 GB. Esperando sus respuestas para presentarle el plan a
  Mario.

- **2026-12-03** · **Recarga con las correcciones (16 min).** La gestión de agosto queda con 527.947 de 668.219 ligadas a
  su obligación por evidencia (número, 15 dígitos o tarjeta). Antes eran 122.423, y la mayoría se ligaba por cédula.
  Septiembre queda con 343.266 y octubre con 333.274. Las 25.188 obligaciones que no están en noviembre quedaron sin
  casa vigente. Etapa A2 terminada; sigue A3, el motor de aplicación v0.

- **2026-12-03** · **Verificación independiente de la carga: las cifras cuadran.** Ver `docs/verificacion-carga-2026-12-03.md`.
  Se corrigieron 4 errores del cargador (gestión de agosto por 15 dígitos y tarjeta, casa vigente, casas especiales,
  tipo de teléfono) y se recarga todo. Las dudas sobre los datos del cliente quedaron listadas para la directora.

- **2026-12-03** · **Carga completa del insumo real en la base local (en verificación).** `cargar_todo.py` tardó unos
  15 minutos. Quedó cargado:
  - **ADA:** 152.973 obligaciones; 128.782 titulares; 175.859 teléfonos; 71.854 correos; 4.918 procesos jurídicos;
    229 insolvencias (por titular); 4.790 novedades; 1.446.893 asignaciones históricas en 11 periodos; 19.311 de
    19.314 pagos históricos.
  - **Asignación de noviembre:** 127.785 de 127.785.
  - **Gestión:** 668.219 (agosto), 424.452 (septiembre) y 365.014 (octubre).
  - **Recaudo:** 1.894 movimientos en 5 cuentas, todos con su cartera; 369 reportes de las casas; 397 comprobantes
    únicos (119 repetidos exactos y 51 archivos que no son soporte).

  Correcciones en el camino:
  - el "-" se leía como casa;
  - jurídico cargaba también los "No".

  **Hallazgo para la directora:** buena parte de la gestión de agosto y septiembre trae un número de obligación que no
  es el del ADA (16 y 12 dígitos, al parecer el número propio de cada casa). Se liga por operación sin ceros a la
  izquierda, o por cédula cuando el cliente tiene una sola obligación; si tiene varias, queda solo con la cédula
  (165.141 en agosto, 79.096 en septiembre y 10.749 en octubre). Ninguna quedó sin cliente. La verificación
  independiente está corriendo.

- **2026-12-03** · **A2 en curso: cargadores del insumo real escritos.** En `herramientas/cargue/`:
  - `comun.py`: limpieza ("-" como vacío, fechas en texto, números con coma, años imposibles), registro de cargues
    e inserción masiva.
  - `cargar_ada.py`: catálogos, titulares, teléfonos, correos, obligaciones con la fila original, anexos, historial
    de asignación de las columnas mensuales (corrige el año 2027 por 2026) y pagos históricos.
  - `cargar_asignacion.py`: noviembre.
  - `cargar_gestion.py`: consolidados de agosto a octubre.
  - `cargar_recaudo.py`: extracto con cuentas y cartera, PAGOS de las casas e índice de comprobantes leídos del
    nombre.
  - `cargar_todo.py`: vacía el piloto y recarga en orden.

  Los alias de casas y los prefijos de la operación interna van en `01_insumo/config_cargue.json` (fuera de git), para
  que el código no lleve nombres reales. El ADA se está cargando; faltan las otras partes y la verificación
  independiente.

- **2026-12-03** · **Etapa A aprobada por Mario ("Sí, arranca"). A1 hecho: modelo de datos real.** El perfil de las columnas
  reales salió sin copiar datos: ADA de 164 columnas, asignación de 126, gestión, extracto, PAGOS de las casas y
  políticas. Con eso se escribió `db/migraciones/cb_0001_modelo.sql` (31 tablas `cb_*`: catálogos de cartera y
  cuentas, cargues y cambios con reverso, titulares, teléfonos con origen y lista negra, obligaciones con las
  condiciones originales intactas y la fila completa en JSON, documentos, centrales, jurídico, insolvencias,
  novedades, historial de asignación, gestión, extracto, reportes de las casas, comprobantes, pagos, rastro del motor
  y política real). Base local `cobranzas_dev` creada en `C:\SQLData`; la carpeta por defecto del SQL Server está
  comprimida y no deja crear bases. `herramientas/migrar_local.py` la crea y es idempotente (se probó corriéndolo dos
  veces). Se ajustaron dos largos según el perfil (correo de 250 y juzgado de 120). `docs/modelo-de-datos.md`
  reescrito. Sigue A2: los cargadores.

- **2026-12-03** · **Correo de entrega enviado y plan de arranque propuesto.** Mario envió el correo con el PDF de entrega
  (con "Soluciona Cub 8 S.A.S." en la portada) solo a la directora. Pidió arrancar con lo que hay. Propuesta en
  `docs/plan-arranque-2026-12-03.md`: etapa A en el equipo con SQL Server local (modelo `cb_*`, cargadores, motor de
  aplicación v0 sobre octubre y noviembre, reglas) y etapa B en Azure con su sí en el chat de Plataforma. Pendiente:
  que apruebe la etapa A.

- **2026-12-03** · **Documento de entrega de la sesión 1 (v1, para revisión de Mario).** Se tomó el informe que escribió
  Mario (Word) y, sin reescribirlo, se agregó la sección 11 "Información recibida y lo que falta" (8 grupos recibidos,
  7 pendientes del cliente y la regla de intereses por definir con desarrollo). También se actualizaron los estados de
  los compromisos (contrato firmado el 2/12, canal SharePoint, gestión histórica y repartos recibidos; base maestra y
  extractos en parcial) y se agregó la decisión de intereses. Salida: `05_reunion_1dic/Entrega_Sesion1_Aplicativo_Cobranzas_v1.docx`
  y `…_DATAMARK360.pdf` (11 páginas, marca DATAMARK360, mismo método que el acta de Telemercadeo). **Decisión de Mario:
  se causarán intereses propios desde la fecha en que se recibió cada cartera; la regla (tasa, base de cálculo y fecha)
  la construimos nosotros.** Se quitó esa pregunta del mensaje de WhatsApp.

- **2026-12-03** · **Asignaciones por casa verificadas contra la general.** Mario les quitó la clave (no era la del correo).
  Las 5 asignaciones iniciales de noviembre son la asignación general partida por casa: las 111.305 operaciones están
  en la general con la misma casa, y en una muestra de 500 filas por archivo solo cambia "Edad Calculada". La general
  suma además los internos y los fallecidos (127.785). Observación para Mario: el archivo que va a una casa trae
  "Valor Compra", que la directora dijo que es confidencial. El mensaje de WhatsApp para la directora se ajustó: se
  quitó la clave y quedaron 5 pedidos y 3 preguntas.

- **2026-12-03** · **PAGO.xlsx abierto (Mario le quitó la clave): es el extracto bancario consolidado.** 1.894 créditos del
  1/09 al 16/11, de 5 cuentas (4 carteras), con columnas de cartera, cédula (416 identificados, 1.478 sin cédula), casa
  y marca manual; incluye abonos de intereses que no son recaudo. Faltan los extractos de marzo a agosto. Mario sigue
  quitando la clave a las 5 asignaciones por casa, una por una.

- **2026-12-03** · **Error corregido: el inventario pedía cosas que ya teníamos.** Mario lo señaló. La v1 se escribió sin
  abrir los consolidados ni las asignaciones que bajamos hoy, y sin revisar todo el SharePoint. Revisado archivo por
  archivo: la gestión histórica son los consolidados de agosto a octubre; el reparto y su historial están en el ADA de
  septiembre y en las asignaciones de noviembre; la asignación general de noviembre es el ADA asignado a octubre. En el
  SharePoint apareció hoy PAGOS_NOVIEMBRE_CASAS (reportes de pago de 3 casas, 369 pagos), que quedó en
  `06_extractos_y_comprobantes/03_aplicacion_casas/2026-11`. El informe y el borrador de correo de la reunión
  (docx, hechos hoy) quedaron en `05_reunion_1dic` y fuera de git, porque traen nombres reales. El inventario pasó a
  v2 con "lo que ya tenemos" y "lo que de verdad falta": claves, extractos, libro de conciliación, aplicación de
  meses anteriores, teléfonos comprados e insolvencias.

- **2026-12-03** · **Inventario de solicitudes del 1/12 (v1, por revisar con Mario).** `docs/solicitudes-entrega-2026-12-01.md`:
  48 puntos con su minuto, en 6 temas: carga del ADA y base maestra, jurídico e insolvencias, campos calculados y
  estados, gestión y reparto, aplicación de pagos, y entrega de información y cronograma. Cada punto dice si el
  prototipo ya lo tiene y qué falta. Lo grande que no existe: cuentas de recaudo por cartera visibles al asesor,
  teléfonos con origen y lista negra, módulo de modificación de columnas con reverso, perfil jurídico con seguimiento
  de insolvencias, historial mensual de asignaciones, aplicación por obligación con prorrateo y pagos en bloque.
  Compromiso: beta a comienzos de enero. Incluye la lista de lo que hay que pedirle a la directora. El código sigue
  congelado.

- **2026-12-03** · **Consolidados, asignaciones y plantillas de noviembre en el proyecto.** Mario bajó de Drive los ZIP de
  02-Datos Adicionales y 11-Noviembre; quedaron en `03_bases/consolidados` (agosto, septiembre y octubre),
  `05_asignaciones/2026-11` (6 asignaciones y Cuadros) y `04_politicas_y_plantillas/plantillas_informes` (5 plantillas,
  entre ellas la de pagos diaria y el formato de excepciones). Los 15 archivos se verificaron por hash. Los ZIP de
  Descargas y PAGO.xlsx (idéntico al del proyecto) fueron a la papelera. Con el sí de Mario, y después de verificar que
  los 17 archivos ya estaban en el respaldo de "Mi portátil" con el mismo tamaño, se mandaron a la papelera de Drive
  las carpetas ENTREGA OFICIAL, 02-Datos Adicionales y 11-Noviembre de Mi unidad. En 1 GESTOR DE COBRANZAS solo
  queda APLICATIVO COBRANZAS (vacía, con desktop.ini). Regla de las dos copias cumplida para todo el insumo de Drive.

- **2026-12-03** · **Análisis por fotogramas del video del 1/12.** Salieron 527 fotogramas, uno cada 10 s. Hallazgos para
  aplicación de pagos (detalle en `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`): la directora concilia con un
  libro "Conciliacion_Movimientos_y_Recaudo_Nuevo" (~35.600 movimientos desde enero de 2025, con hojas de movimientos,
  pagos, ADA, cuentas y "dueño forzado"); la hoja Recaudo del ADA tiene la estructura del pago aplicado; y las casas
  dejan la gestión diaria en un SFTP. **Hay que pedirle ese libro de conciliación.** La grabación capturó también la
  pantalla de Mario con otro proyecto: esos 61 fotogramas se sacaron de la carpeta del proyecto a una carpeta temporal,
  pendientes de papelera.

- **2026-12-03** · **Video del 1/12 en el equipo.** Mario lo bajó a Descargas; quedó en `01_insumo/01_videos/CAPACITACION
  PRIMERA ENTREGA APLICATIVO_20261201.mp4` (5,6 GB, 88 min, mismo tamaño que en Drive) y su PDF en `02_transcripciones`.
  Se están sacando fotogramas, uno cada 10 s, a `01_videos/fotogramas_20261201`. Lo que se acordó en esa reunión
  sobre aplicación de pagos quedó en `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`. El original en Drive
  (ENTREGA OFICIAL) se borra cuando el respaldo de "Mi portátil" termine de subir. 02-Datos Adicionales y
  11-Noviembre no llegaron a Descargas.

- **2026-12-03** · **Regla de las dos copias (decisión de Mario).** Drive para escritorio respalda toda la carpeta
  Documentos en "Mi portátil" y eso se queda. Al terminar cada proceso solo deben quedar dos copias: la del equipo
  (carpeta del proyecto) y su respaldo en "Mi portátil". Las demás copias en Drive se borran, mostrando antes la
  lista y con el sí de Mario. Flujo: Mario descarga a Descargas; Claude ubica, verifica y limpia. Primera aplicación:
  5 copias sobrantes (los videos del 14/10, 18/10, 23/10 y 07/11, y el PDF del 14/10; 13,2 GB) se mandaron a la
  papelera de Drive desde Mi unidad › DRA LILIANA › 1 GESTOR DE COBRANZAS › APLICATIVO COBRANZAS, después de
  verificar que el respaldo existe con el mismo tamaño. Pendiente: Mario baja ENTREGA OFICIAL (video y PDF del 1/12),
  02-Datos Adicionales (consolidados) y 11-Noviembre (asignaciones y plantillas); Claude los ubica y luego se borran
  de Drive.

- **2026-12-03** · **Comprobantes de pago de octubre (Mario lo pidió: "bájate todo lo que podamos").** Fuentes:
  los correos de la directora en el Zoho de Mario (DOC_TXT1, TXT_2 y TXT_3, del 17 y 18/11, reenviados hoy) y la
  carpeta "OCTUBRE" que compartió hoy desde su SharePoint (Mario inició la sesión). Todo es de **octubre** y viene
  separado por casa. En `01_insumo/06_extractos_y_comprobantes/01_comprobantes/` quedaron:
  - `2026-10_<casa A>`: 317 archivos (igual a DOC_TXT1). El nombre trae cédula, valor, asesor, banco, fecha,
    últimos dígitos y concepto. Hay duplicados y 2 descargas incompletas.
  - `2026-10_<casa B>`: 250 archivos en subcarpetas por día ("07__", "21__OK"…). Incluye páginas web guardadas,
    3 PDF y PAGO.xlsx.
  - Los 36 de TXT_3 eran un subconjunto exacto de la casa B. Con el sí de Mario se mandaron a la papelera la copia
    `dup_TXT3`, OCTUBRE.zip y RV__TXT_3.zip de Descargas, después de verificar por hash que todo estaba en el proyecto.
  Marcas que aparecen: `__OK`, `__NO_REGISTRA`, `__NO_ES` y sin marca. Su significado está pendiente de preguntar.
  PAGO.xlsx (TXT_2), "son los extractos" según la directora, tiene clave y quedó en `02_extractos_bancarios`.
  Hay 3 tipos de soporte (ver `docs/aplicacion-de-pagos-requerimiento-2026-12-03.md`, donde también está el
  requisito de la bandeja de comprobantes y el cruce automático). Todavía no se cruza nada: Mario lo pidió así.
  Pendiente: los de noviembre (la directora los pide), el ADA que comparte Zayda (no ha llegado ni al Zoho ni al
  Gmail) y el video del 1/12.

- **2026-12-03** · **Duplicados del Drive a la papelera** (Mario: "Sí, a la papelera"). La carpeta 9 DUPLICADOS PARA
  REVISAR se mandó a la papelera con todo su contenido (se recupera desde la papelera de Drive por 30 días).
  Verificado: la carpeta y sus subcarpetas quedan en papelera; el video del 1/12 sigue en ENTREGA OFICIAL APLICATIVO.
  Drive queda con 3 carpetas: 1 GESTOR DE COBRANZAS, 2 GESTOR OPERACIONES y 3 SIX ONE.

- **2026-12-03** · **Drive ordenado** (Mario lo pidió). "Mi unidad/DRA LILIANA" quedó con 4 carpetas:
  1 GESTOR DE COBRANZAS (videos y transcripción del 14/10, retroalimentaciones, ENTREGA OFICIAL, 02-Datos Adicionales,
  11-Noviembre), 2 GESTOR OPERACIONES (video, PDF, baseMaestro, capturas), 3 SIX ONE (5 videos) y 9 DUPLICADOS PARA
  REVISAR (7 copias repetidas, mismo nombre y tamaño, y la carpeta anidada vacía). El conector no puede mover archivos
  que no creó; se movieron desde Drive web con Claude en Chrome. Verificado con el conector. Nada borrado.

- **2026-12-03** · **`01_insumo` ordenado en carpetas numeradas** (aprobado por Mario): 01_videos, 02_transcripciones,
  03_bases, 04_politicas_y_plantillas, 05_asignaciones, 06_extractos_y_comprobantes (espera a la directora) y
  07_referencias. Rutas corregidas en CLAUDE.md y docs. Ya no se usa `06_entrega_oficial_1dic`: el video del 1/12 va en
  01_videos. Mario lo descarga (el conector no baja 5,6 GB) y después se analiza por fotogramas, no solo la transcripción.

- **2026-12-03** · **Video del 1/12 y comprobantes.** El video de la entrega oficial (5,6 GB) sigue solo en Drive, en
  la carpeta anidada DRA LILIANA/ENTREGA OFICIAL APLICATIVO; no se movió ni se perdió. Su transcripción quedó en
  `01_insumo/transcripciones/CAPACITACION PRIMERA ENTREGA APLICATIVO_20261201.txt`. Los comprobantes y extractos
  no han llegado: en esa reunión la directora quedó de dejarlos en una carpeta por mes. Se quitó la carpeta vacía
  `Videos Insumo Retroalimentacion`.

- **2026-12-03** · **Orden del material (Drive y equipo)**, plan aprobado por Mario.
  - Drive "Mi unidad/DRA LILIANA" mezclaba Cobranzas, Operaciones y Six One, con una carpeta DRA LILIANA anidada
    (la anidada es la completa) y videos repetidos. Mario lo reorganiza en la web en 1 GESTOR DE COBRANZAS /
    2 GESTOR OPERACIONES / 3 SIX ONE; el conector no tiene permiso para mover ni borrar ahí.
  - Falta en el equipo y Mario lo descarga: consolidados ago–oct, asignación y plantillas de noviembre (van a
    `01_insumo/documentos de la Dra/`, ignorados por git) y la ENTREGA OFICIAL (video y PDF de la capacitación del 1/12,
    va a `06_entrega_oficial_1dic/`). Después de ordenar se analiza esa capacitación.
  - Descargas: el video de Six One del 07/10 pasó a `PROYECTO DRA LILIANA`; el PDF y las 9 capturas de Operaciones eran
    copias idénticas (comparadas byte a byte) de lo que ya tiene GESTOR OPERACIONES. Con el sí de Mario, esas copias y el .zip fueron
    a la Papelera de reciclaje.
  - Aclaración sobre la entrada del 2026-12-02: la corrección se hizo por el botón "Sí, corrígelo" (pregunta del
    27/11), tocado el 02/12; Mario no recuerda haberlo pedido. Generar el build y entregarlo a Plataforma no tuvo
    autorización explícita. No hay más cambios de código ni builds hasta que Mario lo indique.

- **2026-12-03** · **Proyecto en GitHub** (aprobado por Mario). Repo privado `datamark360/gestor-cobranzas` y respaldo
  `MarioMillanR/gestor-cobranzas`; un solo `git push` actualiza las dos cuentas. Antes de subir se revisaron las 129
  versiones: ninguna tiene bases, Excel, CSV, PDF ni videos. La rama pasó de `master` a `main`, como en Plataforma.

- **2026-12-02** · **SMS promo corregido en el simulador** (aprobado por Mario). Por el redondeo del % del descuento, a
  veces no se reconocía la promoción y pedía aprobación de dirección. Ahora el valor es exactamente el del SMS y pasa en
  línea: probado en las 95 obligaciones con promo vigente; un punto más de descuento ya no cuenta como promo.

- **2026-11-27** · **Pago desagregado programado** y **hoja de preguntas para el 1/12**.
  - Lo que paga el titular = solución + honorarios de la casa (% de cada casa) + IVA sobre los honorarios. Cuadra con el
    ejemplo de la directora ($800.000 + $200.000 + $38.000 = $1.038.000).
  - Simulador, acuerdo (documento y PDF) y comité muestran los 3 valores; la política y la condonación van sobre la
    solución; al saldo solo se aplica la solución, exacto al peso al cumplir el acuerdo.
  - Nueva pestaña "Liquidación a casas" en Recaudo y tarjeta "Pago desagregado" en Políticas (IVA y % por casa).
  - Probado en el navegador: acuerdo a 6 cuotas pagado completo (solución, honorarios e IVA exactos; condonación
    exacta), excepción aprobada, liquidación y políticas sin errores. Datos guardados intactos; con datos nuevos solo
    cambian 32 saldos de casas externas.
  - Verificación independiente: encontró 9 fallas (pagos viejos partidos con honorarios que descuadraban la auditoría
    de saldos, redondeo con 24 cuotas, IVA negativo con 0 %, saldo a favor, promo). Corregidas y vueltas a probar:
    8.190 combinaciones de fórmula sin error, 24 cuotas exactas al peso y la auditoría sin diferencias nuevas.
    Ahora solo llevan honorarios los acuerdos nuevos: la liquidación de la demo actual da $0 hasta que se paguen.
  - `05_reunion_1dic/`: hoja de una página con 13 preguntas (HTML y PDF). Versión en vivo reconstruida.
  - Build entregado a Plataforma; la API ya corre en Azure y lo sube en su próximo despliegue.

- **2026-11-26** · **Levantamiento completo de lo que pide la directora** en `docs/levantamiento-directora-2026-11-26.md`.
  Cruza los 5 videos, los correos y sus Excel contra lo hecho. Lo central nuevo es el pago desagregado: solución,
  honorarios de la casa (25 %) e IVA (19 %), con metas, liquidación a casas y la planilla de proyección.
  También: atribuciones reales por cargo, política por mes, portal del cliente, IA de comprobantes y 12 dudas para ella.

- **2026-11-26** · **Versión en vivo conectada a la base de la Plataforma** (infraestructura primero; la demo del
  sábado 29/11 es la de TELEMERCADEO, no esta. Cobranzas va a corto plazo con lo que pidió la Dra. en videos y correos). Mario: "tú controlas el aplicativo"; el chat de Plataforma pone Azure, la API, el ingreso y las
  tareas programadas.
  - `construir.py --api /api` genera `app/servidor/index.html`. Lee y guarda contra `/api/estado/cobranzas` con
    control de versión; el ingreso y el perfil vienen de la Plataforma. Sin `--api`, todo queda igual (localStorage).
  - Probado contra una API simulada con el mismo contrato:
    - sin sesión, manda al ingreso;
    - siembra la demo una sola vez;
    - dirección y asesor ven los mismos datos;
    - un choque de versiones (409) conserva el cambio ajeno y el siguiente guardado entra;
    - la salida cierra la sesión.
  - El modo local se probó después del cambio y sigue igual.
  - Entregado en `Plataforma/apps/cobranzas/index.html`; el commit allá lo hace su chat.
  - Siguiente: con las transcripciones, levantar todo lo que pidió la Dra. y planear las fases sobre esta base.

- **2026-11-26** · **Transcritos los 4 videos locales** en `01_insumo/transcripciones/` (todos terminan en `[FIN]`).
  - De cobranzas: `VID_20261017_115028` (retroalimentación de la app; habla hasta el minuto 13 y luego silencio) y
    `VID_20261125_123214` (reunión de arranque).
  - Que NO son de cobranzas: `VID_20261114_091712` (reunión de libranzas con José León, la misma del audio de ese día)
    se movió con su transcripción a `GESTOR_LIBRANZAS/04_recursos/reuniones-2026-11-14/`. `VID_20261125_175803`
    (marketing en redes para otro cliente) se movió a `DATAMARK360/Prospectos/MARKETING POLARIZADOS/`, un prospecto
    aparte que no es el marketing de DATAMARK360.
  - Las 3 retroalimentaciones de Drive (18/10, 23/10 y 07/11) ya están en `01_insumo/videos`, completas (el tamaño
    coincide con Drive). Transcritas: 18/10 (2:19:50, 23 mil palabras), 23/10 (26 min) y 07/11 (1:07).

- **2026-11-26** · **Carpetas numeradas otra vez** (regla de Mario): `01_insumo` (antes `INSUMO`), `02_propuesta`,
  `03_reunion_arranque_25nov` (antes `REUNION ARRANQUE 25 NOV`) y `04_entregables`. Las carpetas del código no llevan
  número porque los scripts y el hook dependen de ellas. Las rutas viejas de las entradas de abajo apuntan a los nombres
  anteriores. `Videos Insumo Retroalimentacion/` quedó vacía y Windows no la deja borrar; Mario la borra a mano.

- **2026-11-26** · **Insumo unificado en `INSUMO/`** (decisión de Mario: el equipo es la fuente, Drive solo respaldo).
  - Reemplaza a `Videos Insumo Retroalimentacion/`. Subcarpetas: `videos/`, `transcripciones/`, `documentos de la Dra/`
    y `referencias/`. El video y el PDF del 14/10 salieron de la raíz del proyecto hacia `INSUMO`.
  - Comparado con la carpeta DRA LILIANA de Drive: de cobranzas solo faltan en el equipo las 3 retroalimentaciones
    (18/10, 23/10 y 07/11); Mario las descarga a `INSUMO/videos`. Los videos de Six One van al proyecto XisOne.
  - Transcripción local con faster-whisper (CPU) a `INSUMO/transcripciones/*.txt`, con marcas de tiempo.
    Lista: VID_20261017_101049. En curso, los otros 4 `VID_` (modo por lotes, beam 1: unas 2,8 veces más rápido que
    el audio; con beam 5 iba a la mitad de la velocidad del audio).
    La carpeta vieja quedó vacía; no se deja borrar mientras esté abierta en el Explorador.
  - Rutas actualizadas en CLAUDE.md, `.gitignore` y los docs.

- **2026-11-25** · **Todo lo de la reunión de arranque en una sola carpeta**, `REUNION ARRANQUE 25 NOV/` (pedido de Mario).
  - A la vista: el PDF y la presentación en HTML.
  - En `fuente/`: las láminas y `armar_imprimible.py`.
  - Antes estaba en `03_reunion_arranque_2026-11-25/` y el PDF en la raíz; las rutas viejas de esta bitácora apuntan
    ahí.

- **2026-11-25** · **Todo en la carpeta del proyecto** (regla de Mario: "almacena todo en la carpeta del proyecto, no en
  descargas"). Lo que había quedado en Descargas pasó a `04_entregables/`:
  - `Demo conciliacion/` (3 extractos y el guion de la demo);
  - `paquete-para-bandas-2026-10-26.zip`;
  - `fuente-gestor-cobranzas-2026-10-26.zip`.
  Se borró la copia repetida del PDF de la presentación; el original está en la raíz del proyecto.
  Con el visto bueno de Mario también se movieron sus 3 descargas de cobranzas:
  - el PDF del aplicativo del 17/10 y el deck de la competencia, a `Videos Insumo Retroalimentacion/` (carpeta
    ignorada por git);
  - el Excel de conciliación de la demo, a `04_entregables/`.
  - Los `.zip` de `04_entregables` están en `.gitignore`.

- **2026-11-25** · **Presentación para la reunión de arranque con la empresa** (pedido urgente de Mario; la directora
  pidió: 1. lista de requerimientos y 2. cronograma por módulos en semanas, con salida la segunda semana de enero de 2027).
  - Deck de 6 láminas: https://claude.ai/artifact/HAWQ9tUWgyVGs5ECRsXUd8 (copia en `03_reunion_arranque_2026-11-25/`).
  - **Se plantea desde cero:** la empresa no sabe que la directora ya nos pasó base y documentos, así que el deck pide
    todo y no menciona nada de lo recibido.
  - Cronograma de 10 semanas, alineado con la propuesta: arranque el 30/11; salida a producción del 11 al 15 de enero
    (semana 7, por los festivos); completo del 1 al 5 de febrero.
  - **Rediseño** (Mario: "no veo logos, muy plana, muy básica"):
    - logo real de DATAMARK360, paleta exacta de la marca, Barlow Condensed e Inter;
    - portada oscura con una red de datos alrededor del bombillo;
    - la meta como línea de tiempo;
    - íconos en cada bloque y cronograma con colores por etapa;
    - se quitó la barra con degradado, porque la marca solo permite el degradado dentro del logo;
    - las láminas claras se agrandaron para que no queden con espacio vacío.
  - **Ajuste a lo que pidió la directora por WhatsApp a las 12:15:**
    - Sus 5 módulos: 1 Pagos y conciliación bancaria, 2 Conciliación de saldos, 3 Gestión de cobranza (3.1 acuerdos de
      pago, 3.2 manejo de excepciones), 4 Paz y salvo y 5 Tableros BI en línea.
    - Aparte, "por ahora", la integración de telefonía y correo corporativo.
    - **Salen 1, 2 y 3 en la segunda semana de enero.** El resto depende del resultado de la salida: primero se
      ajusta y luego se pasa a 4 y 5.
    - La presentación quedó con 7 láminas: lámina nueva "Cinco módulos" con cuándo sale cada uno, y cronograma con
      "Ajustes con el resultado de la salida" en la semana del 18 de enero y 4 y 5 tentativos ("a confirmar").
  - **PDF:** en la carpeta principal del proyecto, `Gestor de Cobranzas - Plan de arranque.pdf`, sin copias fuera del proyecto.
    Sale de `03_reunion_arranque_2026-11-25/armar_imprimible.py`, que pone los logos locales y los íconos como dibujo,
    y luego Edge imprime el PDF.

- **2026-11-17** · **Propuesta comercial: una sola versión y condiciones claras para el contrato** (la lámina
  vieja de "Dos formas de arrancar", con pago inicial o sin él, confundió a todos).
  - **Se borraron la v1 y la v2** (archivos y presentaciones en línea). Lo vigente quedó en la raíz de
    `02_propuesta/`, con nombres sin número de versión.
  - Condiciones de Mario:
    - compra $40 M (40/30/30) y luego mantenimiento opcional de **$900.000 al mes**, solo mantenimiento;
    - cambios y funciones nuevas a **$90.000 la hora**;
    - alquiler con **mes anticipado**: con el primer pago arranca el proyecto;
    - al comprar el código desde el mes 12, aplican el mismo mantenimiento de $900.000 y las mismas horas.
  - Lámina "Comprarlo o alquilarlo" reescrita en lenguaje simple, con "Cómo se paga" y "Después".
  - Propuesta escrita nueva, con tablas de condiciones, para redactar el contrato.
  - Se revisaron las 20 láminas y la propuesta escrita.

- **2026-11-12** · **Base ADA real a corte de septiembre: análisis** (pedido de Mario: "antes de cualquier cosa,
  analízala y conócela en detalle"). Detalle en `docs/ada-corte-septiembre-analisis-2026-11-12.md`. **No se programó
  nada.**
  - 4 hojas: ADA_Consolidada (152.973 obligaciones, 164 columnas), Recaudo (19.314 pagos), Politicas_Condonacion (la
    política real) y Consulta_Cliente (su calculadora actual).
  - Relaciones exactas en todas las filas: total = componentes; saldo actual = capital − variación; variación =
    pagado + condonado (la ecuación de la auditoría de saldos); precio de compra = % fijo por lote; Valor Pagado =
    suma de Recaudo.
  - Hallazgos graves:
    - 1.169 obligaciones con identificación "-";
    - 6 obligaciones con $ 30.000.000 de pagos en Recaudo que no figuran en ADA;
    - la mora está calculada al 06/11/2026 y no al corte de septiembre;
    - 3 pagos con año 5026.
  - La política de condonación real (pago único con mínimo, máximo y especial; plazos de 2 a 6 cuotas por franja de
    saldo) reemplazará los supuestos cuando Mario lo apruebe.
  - Los datos reales se leyeron solo con copias temporales fuera del proyecto; el documento no lleva nombres reales.

- **2026-10-26** · **Paquete de transferencia para el aplicativo de bandas** (pedido de Mario).
  - `docs/paquete-para-bandas-2026-10-26.md`: reglas de trabajo con Mario, mapa funcional por perfil, decisiones de
    negocio con su razón, reglas de cálculo, dicho por la directora frente a supuestos, estándares de pantalla,
    26 errores corregidos con su lección, rutina de pruebas, qué cambiaría en bandas y dónde está cada cosa.
  - Sin datos, sin nombres de personas ni de clientes, y sin nada de otros proyectos (revisado con búsqueda).
  - **No se pudo subir al Drive del puente:** el conector respondió "The caller does not have permission" al crear el
    archivo en la carpeta "DATAMARK360 · Puente cobranzas", también con texto plano. Mario lo sube a mano o se
    reconecta el conector de Drive.
  - Este chat no se puede comunicar con el chat de bandas: el otro equipo no comparte contexto con este.

- **2026-10-23** · **Propuesta v3, urgente para una reunión** (decisiones de Mario; detalle en
  `02_propuesta/v3/LEAME.md`).
  - Precios:
    - compra $40 M con todas las funcionalidades;
    - suscripción hasta 50 usuarios: $2,4 / 3,1 / 3,6 M;
    - suscripción de 51 a 100 usuarios: $3,3 / 4,2 / 5,0 M;
    - precios a la vista en la lámina de planes.
  - Opción de quedarse con el código en el mes 12, proporcional al plan: de $13,5 M a $28 M.
  - "Marcación y control de campañas" reemplaza "SMS promo".
  - Banda de la calidad de la información en la lámina de tiempos.
  - Seguridad explicada técnicamente en 9 tarjetas.
  - Nuevo: presentación en HTML animado de un solo archivo, que genera `presentacion_animada` en
    `v3/herramientas/generar_salidas.py`. Trae navegación por teclado, clic y toque, entradas escalonadas, barras que
    crecen y círculos que flotan.

- **2026-10-23** · **Plata sin dueño en tabla, botón "Aplicar pago" con registro en el historial y "No llegó" a los 3 días
  hábiles** (pedido y decisiones de Mario).
  - **Tabla** (`tablaPlataSinDueno` en 11, la misma para cartera `psdC` y asesor `psdA`):
    - filas en cajitas como "Toda mi cartera";
    - columnas: botón, Fecha, Días, Valor, Cuenta, Tipo (`tipoMov`: transferencia, ACH, PSE, corresponsal o
      consignación en efectivo, sacado de la descripción del banco), Descripción con la referencia, Posible dueño (solo
      cartera) y Estado;
    - filtros por columna como en Excel y pestañas por cuenta (`chipsCuentas`);
    - el botón va primero para que se vea aunque la tabla no quepa a lo ancho.
  - **"Aplicar pago"** reemplaza "Identificar y aplicar" (se borraron `modalIdentificar` y las funciones relacionadas
    de 07). La ventana (`abrirAplicarPago`) pide:
    - la obligación (posibles dueños o búsqueda);
    - una **observación obligatoria** (10 caracteres o más);
    - un comprobante opcional.
    `aplicarManual` aplica con `identificarManual` y guarda `p.aplU`, `p.aplTs`, `p.aplObs` y `p.aplAdj`.
  - **Registro (opción A de Mario):** "Aplicación de pago" en el historial del cliente (`panelHistorial`), con quién,
    cuándo, cuenta y observación. No cuenta como gestión de cobro. Las solicitudes aprobadas también quedan ahí.
  - **No llegó:** la columna pasa a "Asesor que lo cargó". El botón "Marcar: no llegó al banco" (con nota de ayuda)
    sale desde 3 días hábiles de espera (`DIAS_NO_LLEGO`); antes dice "Esperando". En los datos de la demo todos los
    soportes llevan 0 a 2 días, así que hoy ninguno muestra el botón.
  - **Pruebas:**
    - la promesa sembrada se aplica: el saldo baja $ 1.420.000 y queda en el historial;
    - sin observación no aplica;
    - el doble clic deja un solo pago;
    - la tabla del asesor se filtra por cuenta;
    - 0 errores.
  - **Verificación independiente** (subagente; las cifras y la conciliación cuadraron). Corregido:
    - se podía aplicar a una obligación PAGADA (quedaba saldo a favor y el aviso decía "se descontó del saldo"): ahora se
      rechaza en `aplicarManual` y en `aprobarReclamo`, y no sale en la búsqueda ni en las pistas;
    - al asesor le llegaba el número de obligación de otro cliente en el motivo del rechazo;
    - faltaba la auditoría "Solicitud de pago aplicada";
    - un comprobante de otra obligación ya no se cruza.
  - **Fecha del pago en el historial (aprobado por Mario, versión 49):** "Pago de" salía un día corrido (`aFecha` ya da
    mediodía y se le sumaban 12 horas). Ahora se ordena al final de su día y se muestra solo la fecha real (`e.f` en
    `panelHistorial`).
  - Botones: Recaudo 100 clics y Asesor 73 clics, 0 errores. El ensayo de la demo da las mismas cifras. Publicado como
    versión 48. Guion actualizado.

- **2026-10-23** · **La lista de cuentas ya no queda montada** (Mario la vio en su pantalla y aprobó el arreglo).
  - **Antes:** "Seleccionar cuenta ▾" abría una lista flotante. La lista se montaba sobre el texto y el recuadro de
    la pasarela, y la tarjeta (`overflow:hidden`) la recortaba, así que solo se veían 2 de las 7 cuentas.
  - **Ahora:** se abre dentro de la tarjeta y empuja el contenido (`.conc-sel`/`.conc-menu` en estilos, sin
    `position:absolute`).
  - **Pruebas:**
    - se ven las 7 cuentas dentro de la tarjeta, sin montarse;
    - al elegir una, la lista se cierra y la página vuelve arriba;
    - en celular no desborda;
    - la demo con los tres archivos da las mismas cifras.
  - Solo cambió el estilo. Publicado como versión 47.

- **2026-10-23** · **Tres pagos sin dueño con "posible dueño" para la demo** (aprobado por Mario).
  - `completarPistasDemo` en 02 (una sola vez, `S.demoPistas`; corre al arrancar y al reiniciar). Agrega 3
    consignaciones sin dueño, sin tocar saldos:
    - $ 2.225.000 en Bancolombia ****4821: cuota del acuerdo de un cliente del asesor de la demo (U04);
    - $ 1.329.000 en BBVA ****7752: cuota del acuerdo de un cliente de otro asesor;
    - $ 1.420.000 en Bancolombia ****1093: promesa de un cliente de U04.
  - Pruebas:
    - cada una muestra su pista;
    - aplicar la cuota de abono deja el acuerdo cumplido sin condonar el resto;
    - recargar la página no las duplica;
    - la demo de conciliación con los tres archivos da las mismas cifras.
  - Publicado como versión 46. Guion actualizado.

- **2026-10-23** · **Pagos sin aplicar: el asesor los pide con comprobante y cartera los aplica** (pedido de Mario).
  - **Asesor:** menú nuevo **"Pagos sin aplicar"** (`VISTAS.sinaplicar`, `src/11-pagos-sin-aplicar.js`).
    - Muestra la plata sin dueño de todos los bancos, por cuenta (pestañas con la cantidad).
    - El asesor pulsa "Es de mi cliente", busca la obligación (solo salen las de su cartera) y **anexa el comprobante,
      que es obligatorio**: sin comprobante no se puede enviar.
    - "Mis solicitudes" muestra la respuesta de cartera (en revisión, aplicado o rechazado con motivo).
  - **Cartera** (recaudo, dirección y administrador), pestaña **Plata sin dueño** de Conciliación:
    - arriba, las solicitudes de los asesores, con el comprobante para revisarlo, y los botones "Aplicar" y
      "Rechazar" (con motivo);
    - abajo, la plata sin dueño con "Identificar y aplicar": pistas de posibles dueños (`pistasPago`: comprobante,
      cuota de acuerdo o promesa por el mismo valor y fecha cercana) y búsqueda a mano;
    - antes de aplicar hay un paso de confirmación (`pasoIdentificar`); antes, un clic aplicaba de una vez.
  - Todo se aplica con `identificarManual`: el saldo baja el valor exacto, el pago queda a nombre del asesor de la
    obligación y entra al recaudo del mes. El pago de una solicitud lleva `origen:'SOLICITUD'`.
  - Datos: `S.reclamos` (SP-####, `S.seqReclamo`); adjuntos con `ref.tipo:'reclamo'`.
  - Pruebas: solicitud con y sin comprobante, obligación ajena, solicitud repetida, aplicar ($ 167.600: el saldo bajó
    lo mismo y el recaudo del mes también), rechazar con y sin motivo, identificar a mano con confirmación. Revisión de
    botones: Asesor 72 clics y Recaudo 51 clics, 0 errores.
  - En los datos de la demo ninguna plata sin dueño tiene pistas (no hay comprobante, cuota ni promesa por el mismo
    valor); se identifica con la búsqueda.
  - **Verificación independiente** (subagente; las cifras cuadraron). Corregido:
    - doble clic en "Enviar a cartera" daba error y duplicaba el comprobante: ahora se envía una sola vez;
    - lo de la pasarela no se puede pedir (`sePuedePedir`); si se aplica, queda "Por confirmar en el banco"
      (`PORCONFIRMAR`), no "Aplicado";
    - aplicar desde "Identificar y aplicar" con una solicitud abierta ahora audita y muestra el comprobante;
    - `crearReclamo` valida en la regla: solo el asesor, un adjunto que exista, y una obligación ni pagada ni devuelta.
  - Queda sin hacer: al pulsar "Cambiar" se pierde el archivo elegido (el envío lo exige otra vez); el archivo de un
    envío fallido queda en IndexedDB.
  - Ensayo de la demo de conciliación otra vez: mismas cifras. Publicado como versión 45. Guion actualizado en
    `04_entregables/Demo conciliacion`.

- **2026-10-22** · **Conciliación: tarjetas completas y pestañas que caben** (Mario lo vio en su pantalla y aprobó el
  arreglo).
  - **Tarjetas cortadas:** con el zoom del navegador la página quedaba un poco más alta que la ventana; si estaba
    desplazada, las tarjetas pasaban debajo del título fijo. Ahora, al cambiar de pestaña o de paso en Conciliación, la
    página vuelve arriba (`render` en 04, `R._llaveConc` = pestaña + paso). Abrir el menú de cuentas no mueve la página.
  - **Pestañas:** cuando no caben pasan a otra fila, en todo el aplicativo (`.tabs` con `flex-wrap` desde 761 px). En
    celular siguen en una fila con desplazamiento lateral.
  - Pruebas: a 1280 px las 6 pestañas quedan en 2 filas sin barra; en celular, 1 fila sin desbordar la página;
    revisión de botones de Recaudo (74 clics) y Dirección (251 clics), 0 errores. La demo con los tres archivos vuelve
    a dar las mismas cifras. Publicado como versión 44.

- **2026-10-22** · **Archivos para la demostración en vivo de la conciliación** (pedido de Mario, demo del 2026-10-23).
  - En `04_entregables/Demo conciliacion/` (antes en Descargas) quedaron tres extractos simulados (Bancolombia ****4821,
    Bancolombia ****1093 y BBVA ****7752) y el `GUION DE LA DEMO.txt`. Datos ficticios; no se versionan (`*.csv` está
    en `.gitignore`).
  - Cómo se armaron: con los datos recién reiniciados, cada archivo lleva los movimientos pendientes que ya tenía esa
    cuenta (salen como "ya cargadas") más los nuevos de `descargarExtractoEjemplo`. Al de BBVA se le quitó la
    consignación de $ 1.842.000 (SP000098) para que quede un comprobante sin pago y se vea la alerta a la asesora.
  - Ensayo con los archivos guardados, leídos por `leerArchivoExtracto`: ****4821 → 9 aplicados por $ 5.370.000;
    ****1093 → 4 por $ 1.004.000; BBVA → 2 por $ 2.042.000 y 1 asesora alertada (U06, ase.int3 / ASE1234). Los dos
    rechazos (archivo de BBVA y archivo de la ****1093 en la ****4821) funcionan.
  - **Hay que reiniciar los datos antes de la demo**: si ya se cargó un extracto, las cifras cambian. El usuario
    "asesor" no tiene comprobantes pendientes; la alerta se muestra con ase.int3.
  - No se cambió código.

- **2026-10-22** · **Conciliación por cuenta, segunda versión** (pedido de Mario).
  - **Cuenta:** un solo botón **"Seleccionar cuenta ▾"** que despliega las cuentas. Se quitaron las 7 tarjetas y la
    fila de botones de cuentas.
  - **Cruce con líneas** (como el cruce anterior que a Mario le gustó):
    - a la izquierda, los movimientos del extracto; a la derecha, los datos leídos de cada comprobante (cliente,
      fecha, banco, cuenta y archivo);
    - al ejecutar, se recorre el extracto y se dibuja la línea de cada movimiento con su comprobante (verde) o con
      sus posibles, si va a revisión (punteada azul);
    - luego se aplica.
    - **Supuesto de la demo:** los datos del comprobante salen de lo que registró el asesor; en producción los lee la
      IA. La pantalla lo dice.
  - **Ventana de informe "Pagos aplicados":** movimientos del extracto, pagos aplicados con comprobante, valor
    aplicado, pagos del extracto pendientes, comprobantes pendientes y asesores alertados.
    - Excel de tres hojas: **Pagos aplicados**, **Extracto sin aplicar** (sin comprobante o en revisión) y
      **Comprobantes sin aplicar**. Se vuelve a abrir con "Ver informe".
  - El cruce se separó en `planCruce` (el plan sin aplicar, para dibujar) y `conciliarCuenta` (aplica), con la misma
    regla que se verificó.
  - **Pruebas:** recorrido completo con 9 aplicados por $ 5.370.000 en la cuenta ****4821; líneas dibujadas antes de
    aplicar; Excel con sus tres hojas; recaudo con 150 clics sin errores. **Publicado** en la versión 43.

- **2026-10-22** · **Recaudo: conciliación paso a paso por cuenta** (pedido de Mario; él decidió: cuentas
  configurables, validar el extracto por el formato del banco y el número de cuenta, que lo dudoso vaya a revisión y
  alertar al asesor apenas se concilia su cuenta).
  - **Nuevo módulo `src/10-conciliacion.js`.** La pestaña "Conciliar por cuenta" tiene cuatro pasos: cuenta, extracto,
    cruce y resultado. Arriba se ve qué cuentas ya se conciliaron hoy.
  - **Extracto en CSV o Excel:**
    - El banco se reconoce por sus columnas y la cuenta por el número que trae el archivo.
    - Un extracto de otro banco o de otra cuenta se rechaza ("Este extracto es de BBVA, no de Bancolombia Ahorros
      ****4821").
    - Solo las consignaciones son pagos; los débitos se ignoran y lo ya cargado no se repite.
    - Botón "Extracto de ejemplo" por cuenta, porque los formatos son de ejemplo (supuesto) hasta tener los reales.
  - **Cruce contra los comprobantes por confirmar de los asesores** (valor exacto y fecha con ±3 días; se prefieren
    los que dicen esa cuenta):
    - lo que cruza se aplica solo, con saldo, cuotas, paz y salvo y cifras;
    - dos comprobantes posibles van a la pestaña **"En revisión"**, donde recaudo escoge cuál es;
    - lo que no tiene comprobante queda como plata sin dueño.
  - **Alerta al asesor:** los comprobantes que decían la cuenta ya conciliada y no cruzaron le salen en Mi cartera
    ("Tienes N comprobantes que no se han podido aplicar"). La alerta se mantiene hasta que se apliquen.
  - **Cuentas bancarias en Configuración:** 7 cuentas de prueba más la pasarela. Se pueden agregar y desactivar.
  - **Pruebas:**
    - Extracto de otro banco y de otra cuenta: rechazados.
    - Extracto correcto: 11 consignaciones cargadas y 1 débito ignorado.
    - Cruce: 10 aplicados, 1 a revisión (resuelto) y quedan 8 de 18 comprobantes.
    - La alerta llegó al asesor.
    - Clics sin errores: recaudo 198 y asesor 56.
  - **Verificación independiente:** encontró 11 errores, corregidos y probados con sus mismos casos.
    1. **Grave:** "150,000" se leía como $ 150. Ahora se leen los miles con punto o con coma, los decimales con la
       otra marca y "(15.000)" como débito. La base maestra sigue con 0 cambios.
    2. Dos consignaciones iguales en el mismo archivo contaban como una sola. Ahora solo se descuentan las ya cargadas
       antes.
    3. y 4. El número de cuenta se confundía con fechas, NIT, convenios o "estado de cuenta" y rechazaba archivos
       buenos o aceptaba malos. Ahora solo lee celdas rotuladas como número de cuenta, y si aparece otra cuenta,
       rechaza. También funciona con el número en Excel sin ceros a la izquierda.
    5. y 6. En la revisión salía un comprobante ya usado y el no escogido quedaba sin alerta. Corregido.
    7. Un comprobante que decía otra cuenta se aplicaba solo y "robaba" el pago de esa cuenta. Ahora va a revisión.
    8. Se alertaba al asesor aunque no se hubiera cargado el extracto de la fecha de su pago. Ahora solo se alerta lo
       que el extracto ya cubre.
    9. El aviso solo lo veía el perfil asesor. Ahora lo ve quien cargó el comprobante, sea cual sea su perfil.
    10. No se deja desactivar una cuenta con comprobantes por confirmar.
    11. El extracto de ejemplo traía fechas futuras y consignaciones repetidas. Además, el extracto rechaza fechas
        futuras, acepta la fecha con hora y el cierre de mes cuenta lo que está en revisión.
  - Después de las correcciones: recaudo con 168 clics sin errores. **Publicado** en la versión 42.

- **2026-10-22** · **Paz y salvo automático, confirmación del correo y regla del valor de los acuerdos** (pedido de
  Mario; él decidió: generar ya y enviar a los 3 días hábiles como dijo la directora, retener lo que no pase la
  validación, que el incumplido por cambio no sume su valor y que el roto antes de aprobar siga incumplido).
  - **Confirmar el correo antes de enviar el acuerdo:** ventana como la de los teléfonos, con los correos activos del
    cliente o uno nuevo (se valida y queda guardado en la ficha). El acuerdo guarda a qué correo se envió
    (`correoEnvio`). También "Crear sin enviar". El reenvío del acuerdo usa la misma ventana.
  - **Paz y salvo automático:**
    - Se genera apenas la obligación queda en cero y se envía solo a los 3 días hábiles al correo del acuerdo (o al
      principal si no hubo acuerdo). Lo retenido no se envía hasta liberarlo.
    - **Corrección:** antes el paz y salvo quedaba "programado" pero nada lo emitía al llegar la fecha. Ahora
      `emitirPysVencidos` lo emite y lo envía al abrir el aplicativo.
  - **Pestaña "Paz y salvo" en la ficha** (ver y reenviar), y el documento sale en Documentos como "Paz y salvo
    cliente".
  - **Valor de los acuerdos:** el incumplido por cambio cuenta en la cantidad, pero no suma su valor (`valorLogrado`).
    El que el sistema rompió antes de aprobarse el cambio sigue incumplido.
  - **Pruebas:**
    - Acuerdo con correo confirmado. Pago total: paz y salvo programado al 20/10 para ese correo.
    - Emisión automática al llegar la fecha, y reenvío a un correo nuevo, que quedó guardado.
    - Clics del asesor (56) sin errores.
  - **Verificación independiente:** encontró 6 errores, corregidos.
    1. El paz y salvo podía ir a un correo dado de baja. Ahora el correo se decide al enviar: el último confirmado que
       siga activo o, si no, el principal.
    2. "Reenviar" desde un acuerdo viejo reenviaba otro acuerdo.
    3. Cualquier perfil podía reenviar y agregar correos. Ahora: el asesor de la cartera, el coordinador de la casa y
       la dirección; recaudo, solo el paz y salvo. El correo agregado queda en la auditoría.
    4. El total de los detalles no explicaba los acuerdos que no suman. Ahora la fila lo dice y el Excel trae la nota
       correcta.
    5. "Crear sin enviar" decía "creado y enviado".
    6. Un correo escrito con otras mayúsculas se guardaba tal cual. Ahora se usa el registrado.
  - **Publicado** en la versión 41.

- **2026-10-22** · **Cómo queda y cómo cuenta un acuerdo que se cambia** (regla de Mario).
  - **Si el cliente ya pagó al menos una cuota completa:** el acuerdo anterior queda **"Renegociado"** (estado
    interno `REEMPLAZADO`) y **solo cuenta el vigente**. El renegociado no suma como acuerdo logrado ni suma su valor
    (`cuentaComoLogrado`) en Mi dashboard, Mi cartera, productividad, indicadores ni informes.
  - **Si no ha pagado ninguna cuota completa:** el anterior queda **Incumplido** (`incumplidoPorCambio`) y queda en
    el registro del cliente. **Cuentan los dos**: el incumplido y el nuevo.
  - En los dos casos queda ligado al nuevo, y los pagos con su referencia van al nuevo.
  - La ventana y el simulador avisan, antes de cambiar, cuál de los dos va a pasar.
  - La tarjeta del comité muestra cuántos acuerdos incumplidos tiene el cliente.
  - El informe de acuerdos por asesor muestra "Renegociados (no suman)" aparte.
  - **Pruebas:** con cuota completa, el anterior quedó "Renegociado" y no cuenta; sin cuota completa, quedó
    Incumplido y cuentan los dos; el pago con la referencia vieja fue al nuevo; clics del asesor (87) sin errores.
  - **Verificación independiente:**
    - Confirmó el límite (una cuota pagada con $ 1 menos da Incumplido; completa, Renegociado) y que todos los conteos
      cuadran entre sí: 25 = 18 vigentes + 2 cumplidos + 5 incumplidos, con 2 renegociados aparte.
    - Encontró 2 errores, corregidos:
      1. "Acuerdos hoy" de la franja superior contaba los renegociados.
      2. "Excepciones aprobadas sin pago" mostraba un acuerdo cambiado sin pagar, aunque ya tiene uno nuevo.
    - La nota de ayuda de "Incumplido" ahora explica también el caso del cambio sin cuota completa.
  - **Publicado** en la versión 40.

- **2026-10-22** · **Cambio de acuerdo de pago** (pedido de Mario; decisiones: el anterior queda "Reemplazado", lo
  cambia el asesor con motivo, y los pagos con la referencia vieja van al nuevo).
  - **Ventana de aviso:** al intentar negociar una obligación con acuerdo vigente, aparece "Ya tiene un acuerdo de pago
    vigente" con el resumen del acuerdo: cuotas pagas, lo pagado y el saldo de hoy. Antes, la obligación simplemente
    no salía en el simulador.
  - **"Cambiar el acuerdo"** (en la ventana y en la pestaña Acuerdos de la ficha): pide el motivo y abre el simulador
    sobre el saldo de hoy. Lo pagado ya bajó la deuda y no se pierde.
  - **El acuerdo anterior queda "Reemplazado":** no cuenta como incumplido. Queda ligado al nuevo ("Reemplazado por" /
    "Reemplaza al") y conserva sus pagos.
    - Si el nuevo supera la atribución, va a excepción, y el anterior sigue vigente hasta que se aprueba.
    - Mis acuerdos tiene la pestaña "Reemplazados".
  - **Pagos con la referencia del acuerdo viejo:** se abonan a las cuotas del nuevo (`acuerdoFinal`).
  - **Pruebas con el ejemplo de Mario:**
    - Acuerdo de 8 cuotas con 2 pagadas ($ 12.544.000). Cambio a 12 cuotas sobre el saldo de $ 49.405.000. El
      anterior quedó "Reemplazado".
    - Un pago con la referencia vieja fue a la cuota 1 del nuevo.
    - Cambio por excepción: el anterior siguió vigente hasta que la dirección aprobó, y después quedó "Reemplazado".
    - Clics sin errores: dirección 238 y asesor 94. Base maestra de ida y vuelta: 0 cambios.
  - **Verificación independiente:** encontró 6 errores del cambio y 1 viejo; todos corregidos.
    1. Aprobar una excepción de cambio que ya no aplica (el acuerdo ya cambió o se cumplió) decía "se creó el
       acuerdo" sin crearlo. Ahora la aprobación se bloquea con un aviso, y no se puede pedir un segundo cambio del
       mismo acuerdo mientras el primero está en estudio.
    2. Un cambio dejado a medias quedaba pegado al negociar otro cliente. Ahora se borra al cerrar la ventana o la
       sesión.
    3. El asesor podía cambiar acuerdos de otra cartera. Ahora el asesor solo cambia los de su cartera, el coordinador
       los de su casa y la dirección todos.
    4. Mi cartera y el informe de acuerdos por asesor no mostraban los reemplazados, y las cuentas no cuadraban. Se
       agregaron el filtro y la columna.
    5. Si el acuerdo viejo se rompía mientras su cambio esperaba aprobación, los pagos con su referencia no llegaban
       al nuevo. Ahora se reemplaza al aprobar.
    6. Los pagos en camino con la referencia vieja solo se seguían un paso atrás en la cadena. Ahora se sigue toda
       (`cadenaAcuerdo`).
    7. Error viejo: al reenviar una excepción reconsiderada no se recalculaba su nivel de aprobación, porque un
       comentario anulaba la línea. Corregido.
    - Después de las correcciones: clics de dirección (241) y asesor (67) sin errores; base maestra con 0 cambios.
  - **Pregunta para Mario:** cada cambio cuenta como un acuerdo logrado más, y su valor se suma otra vez en Mi
    dashboard y en los informes.
  - **Error mío, corregido antes de entregar:** quedó una llave de más en `06-vistas-gestion.js` y el aplicativo no
    cargaba. El revisor de llaves la veía, pero terminaba con código de "todo bien" y yo ocultaba su salida. Ahora
    falla de verdad.

- **2026-10-22** · **Tres estados del pago, aplicación automática y bandeja "Plata sin dueño"** (Mario, opción A).
  - Antes el usuario veía ocho estados de tres registros distintos (soporte, movimiento del banco y pago). Ahora el
    pago tiene solo tres:
    - **Por confirmar:** reportado, pero aún no se ve en el extracto.
    - **Aplicado:** visto en el extracto, del cliente y descontado del saldo de una vez.
    - **No llegó:** nunca apareció en el banco.
  - **Aplicación automática:** el cruce, la asignación manual de plata sin dueño y la confirmación del lote de la
    pasarela aplican el pago al saldo en el acto. Ya no existe "identificado sin aplicar", ni la pestaña ni el botón
    "Por aplicar".
  - **Conciliación:** pestañas Cruce del día, Por confirmar (lotes de la pasarela y soportes cargados), Plata sin
    dueño, No llegó y Cierre de mes.
    - Recaudo puede marcar un soporte como "No llegó", con motivo (`marcarSoporteNoLlego`).
  - **Demo:** los 37 pagos de prueba que estaban identificados se aplicaron una sola vez
    (`completarAplicacionAutoDemo`). El recaudo del mes no cambia, porque ya los contaba.
  - **Etiquetas iguales en todas partes** (`estadoPago`, `estadoSoporte`, `BDG_PAGO`): ficha, Mi dashboard,
    indicadores, tablero y extracto. El glosario explica cada estado.
  - **Pruebas:**
    - Cruce: 18 cruzados y aplicados, 4 a plata sin dueño. La asignación manual baja el saldo justo por su valor.
    - Lote de pasarela parcial: 6 aplicados y 1 "No llegó". El soporte marcado "No llegó" sale en su pestaña.
    - Sin saldos negativos ni cuotas sobrepagadas.
    - Base maestra de ida y vuelta: 0 cambios, 0 errores.
    - Clics sin errores: recaudo 206, dirección 237, coordinador 178 y asesor 66.
  - **Verificación independiente:** confirmó que no hay dobles aplicaciones, que los saldos y las cuotas cuadran y que
    el recaudo no cambia. Encontró 6 errores, corregidos:
    1. **Un acuerdo de abono cumplido cerraba la deuda y condonaba el resto** (regla que ya existía). Ahora el abono
       cumplido baja solo su valor, y la obligación vuelve a "en gestión" si no le queda otro acuerdo vigente. Caso de
       la demo: queda con saldo $ 2.812.000, sin condonar y sin paz y salvo.
    2. **Asignar dos veces la misma plata sin dueño la aplicaba dos veces.** Ahora un movimiento con dueño no se
       vuelve a asignar.
    3. **Un soporte sugerido al asignar seguía "por confirmar".** Ahora queda aplicado con su movimiento.
    4. **Historial de la ficha:** decía "identificado"; ahora muestra el estado real.
    5. **Extracto del mes:** el estado de cada movimiento ahora es el de su pago (por confirmar, aplicado o no llegó).
    6. **Textos viejos:** se cambiaron en los avisos de conciliación, el cierre, la dona del tablero ("Plata sin
       dueño"), "Ver datos" del recaudo y las notas de ayuda.
    - Además, solo recaudo, dirección y admin pueden marcar un soporte como "No llegó".
  - **Pendiente para Mario:** que la lista de cierre de mes revise los soportes por confirmar.
  - Tras las correcciones: recaudo con 199 clics sin errores; base maestra de ida y vuelta con 0 cambios y 0 errores.

- **2026-10-22** · **Propuesta comercial v2, aparte de la v1** (pedido de Mario: "no me quites las que ya están";
  a la empresa le están ofreciendo aplicativos por unos $30 M). Detalle en `02_propuesta/v2/LEAME.md`.
  - 20 láminas con "Quiénes somos" (15 años en datos) y títulos más directos.
  - Compra con código fuente por $32 M y suscripción desde $1,8 M al mes, con montaje sin costo, plazo de 24 meses y
    opción de compra en el mes 12 por $14 M.
  - Secciones de terceros, tarifas y horas copiadas del modelo de Libranzas.
  - Tiempos: en operación en la semana 6 y completo en la 10.
  - Se revisaron las 20 láminas una por una. Se encontró y corrigió una nota del presentador que se veía en la
    lámina de planes: un error del reemplazo por PowerShell, donde la coma del arreglo pesa más que el `+`.

- **2026-10-22** · **Propuesta comercial, revisión de Mario.**
  - **Portada cortada en el PDF:** el fondo decorativo de la derecha, fijado con posición absoluta, tapaba el título.
    En las láminas en línea no pasa, porque ahí el contenido se pinta encima de los fondos; en el HTML que se imprime
    a PDF pasaba al revés.
    - Arreglo: `generar_salidas.py` da `position:relative` al contenido en flujo de cada lámina.
    - El título de la portada y el del cierre se angostaron a 1.000 px, para que no lleguen a la zona decorativa.
    - Se revisaron las 22 láminas una por una. También se ajustaron textos que dejaban una palabra sola en la última
      línea (alternativas) y la altura de las tarjetas de "Cómo funciona".
  - **"Integral" no se entendía:** ahora se llama **Completo**. Una lámina nueva explica para qué sirve cada plan y
    qué agrega: Gestión ordena el cobro, Gestión + Recaudo identifica cada peso y Completo da la vista de dirección y
    los envíos reales.
  - **Precios por paquete de usuarios** (lámina nueva): Gestión, Gestión + Recaudo y Completo:
    - hasta 25 usuarios: $2,2 / 2,9 / 3,5 M;
    - hasta 50 usuarios: $2,9 / 3,7 / 4,4 M;
    - hasta 100 usuarios: $3,9 / 5,0 / 6,0 M;
    - más de 100 usuarios, a convenir.
  - **Opción de compra** (lámina nueva): $55 M por el plan Completo, con licencia perpetua, instalación en la nube del
    cliente, implementación, prueba de seguridad y 90 días de garantía. Después, la nube va a nombre del cliente
    (~$860.000 al mes) y hay mantenimiento opcional de $1,5 M al mes.
  - **Pendientes de decisión de Mario:** si la compra entrega el código fuente, si se baja a $50 M y todos los
    precios.

- **2026-10-22** · **Más formatos de fecha en los cargues y publicación** (pedido de Mario).
  - Los cargues de cartera, de novedades y de asignación leen dd/mm/aaaa, **dd-mm-aaaa**, **dd/mm/aa** (hasta el año
    en curso es 20aa; si no, 19aa), aaaa-mm-dd, **aaaa/mm/dd** y la fecha de Excel.
  - Siguen rechazando las fechas imposibles, como 31/02 o el mes 13.
  - Probado con 14 casos y con la base maestra de ida y vuelta: 0 cambios, 0 errores.
  - **Publicado** en el enlace privado (versión 37). Incluye todo lo de hoy:
    - Mi dashboard con pantalla completa, Datos y detalle;
    - promesas con sus estados y gracia;
    - Excel con Total y tipo de documento;
    - cargues de cartera y asignación;
    - cédula del asesor.

- **2026-10-22** · **Cargues de cartera nueva y de asignación, cédula del asesor y promesas con gracia** (aprobado por
  Mario).
  - **Promesas:** quedan incumplidas solo cuando pasan los 2 días hábiles de gracia después de la fecha prometida.
    Antes era desde el día siguiente. Se ajustaron también los textos de ayuda.
  - **Cédula del asesor** en Usuarios: columna, botón "Cédula" para editarla y campo al crear un usuario.
    - Es obligatoria para asesores, de 5 a 12 dígitos y no se repite.
    - Los asesores de prueba recibieron una cédula ficticia (`completarDocUsuariosDemo`).
  - **Cargue de cartera nueva** (Cartera → Base maestra, dirección):
    - Recibe el mismo archivo del cliente en CSV o Excel, y trae plantilla descargable.
    - Obligatorias: No. Operación, documento, nombre, cartera, producto, saldo de capital y fecha de castigo.
    - Una obligación que ya existe se rechaza (decisión de Mario). También se rechazan los repetidos en el archivo,
      los datos inválidos y las fechas imposibles o futuras.
    - Antes de aplicar muestra un reporte. Al aplicar:
      - crea los clientes y las obligaciones, o suma obligaciones a un cliente que ya existía;
      - crea un portafolio nuevo por banco;
      - las deja sin asignar.
    - Lo que llega por cargue se guarda tal cual: no se regenera ni se le inventan datos de pagaré, centrales o
      proceso judicial.
  - **Cargue de asignación** (Reparto, dirección y coordinador):
    - Columnas: No. Operación (o solo la cédula del cliente), casa, cédula del asesor y motivo.
    - Si viene la casa sin asesor, la obligación va al asesor con menos carga de esa casa.
    - El coordinador solo asigna dentro de su casa.
    - Muestra un reporte antes de aplicar, y el historial guarda el motivo y el origen.
  - **Cartera sin asignar:** alerta en el tablero de dirección y bandeja en Reparto, con el botón "Asignar con
    archivo".
  - **Pruebas:**
    - Cartera nueva: un archivo con 3 filas buenas y 4 con error (ya existe, saldo en cero, repetida y fecha
      imposible). Creó 3 obligaciones y rechazó las 4.
    - Al recargar, lo cargado se conserva igual.
    - Asignación: por casa (asignó por carga), por cédula del asesor y 3 errores esperados. El coordinador quedó
      limitado a su casa.
    - Base maestra de ida y vuelta: 2.323 de 2.323, 0 cambios, 0 errores.
    - Clics sin errores: dirección 246, coordinador 179 y asesor 66.
  - **Verificación independiente:** encontró 9 errores, todos corregidos y probados de nuevo.
    1. Una fila sin casa ni asesor rompía todo el análisis de asignación. Ahora es un error de esa fila.
    2. Teléfonos y correos inválidos entraban y rompían la prueba de la base maestra. Ahora no se cargan y el
       reporte lo avisa.
    3. Montos con centavos dejaban obligaciones que nunca llegaban a cero. Ahora se llevan en pesos enteros.
    4. Se podían reasignar obligaciones pagadas o devueltas por No. Operación. Ahora se rechazan.
    5. Si el almacenamiento estaba lleno, el usuario no se enteraba. Ahora hay un aviso claro (`guardadoOk`).
    6. Un cargue grande congelaba la pantalla. 600 filas pasaron de 16 a 24 segundos a 0,8 segundos.
    7. Un cargue cambiaba la fecha de nacimiento de prueba de un cliente existente. Además, se avisa que los datos de
       un cliente existente no se cambian por este cargue.
    8. Un banco con apóstrofo ("D'Occidente") rompía botones. Se agregó `jsq` para el texto dentro de los botones.
    9. Los consecutivos de cargue se repetían desde el cargue 11. Ahora son únicos, con el mismo formato.
  - **Límite de la demo:** el almacenamiento del navegador llega a su tope con unas 900 obligaciones más. En
    producción va en base de datos.
  - Tras las correcciones: base maestra de ida y vuelta con 0 cambios y 0 errores, y clics de dirección (238) sin
    errores.

- **2026-10-22** · **Propuesta de cargues de cartera y de asignación** en
  `docs/propuesta-cargues-cartera-asignacion-2026-10-22.md`.
  - Está por aprobar.
  - Lleva cinco preguntas para Mario.
  - **Respuestas de Mario:**
    - El gerente es el perfil de dirección.
    - El asesor se identifica por su cédula, que será un campo nuevo en Usuarios.
    - Una obligación de cartera nueva que ya existe se rechaza.
    - Una promesa con pago rechazado sigue "Pendiente de confirmación".
  - Falta su visto bueno para programar.

- **2026-10-22** · **Las tres decisiones de Mario, programadas.**
  - **Promesa "Pendiente de confirmación":** si en el plazo de la promesa solo hay pagos en tránsito o que no
    llegaron al banco, la promesa queda en ese estado. No cuenta como cumplida ni en el recaudo, y tampoco como
    incumplida ni vencida.
    - Se ve en Mi dashboard (tarjeta, dona, Datos y detalle), en Mi cartera, en la ficha y en el informe de promesas.
    - El informe de promesas tiene una columna nueva para ese estado.
  - **Fila Total en el Excel** de toda tabla que la tiene en pantalla: va después de una fila en blanco y fuera del
    filtro del Excel.
    - Cuando un total no es una suma, como el valor de los créditos sin repetir obligaciones, va una nota que lo
      aclara.
  - **Tipo de documento en columna aparte**, junto a la cédula. Por ahora solo en el Excel. Sacarlo también en
    pantalla agregaría una columna a todas las tablas, y se le pregunta a Mario.
  - **Pruebas:**
    - Pago en tránsito simulado en memoria: la promesa pasa a "Pendiente de confirmación" en todas las pantallas, y
      al quitarlo vuelve a "Pendiente".
    - Excel revisado por dentro.
    - Clics de asesor (99) y dirección (213) sin errores.
    - Base maestra de ida y vuelta: 0 cambios, 0 errores.
  - **Verificación independiente:** encontró tres errores, ya corregidos.
    - **Mi cartera:** las promesas pendientes de confirmación no tenían filtro propio y los filtros no sumaban el total.
      Ahora tienen el filtro "por confirmar", que sale solo cuando hay alguna (17 = 2 + 11 + 2 + 2).
    - **Tipo de documento:** salía "Cédula de ciudadanía" en filas sin cédula. Ahora queda vacío.
    - **Informes de un clic:** los Excel de la tarjeta y el informe completo no traían la fila Total ni el tipo de
      documento. Ya los traen.
    - Después de las correcciones: clics de asesor (66) y dirección (213) sin errores.
  - **Auditoría de clics reescrita:** hace clics reales, no guarda datos y vive en un archivo fuera del navegador.
    La anterior se perdió cuando se reinició el navegador.

- **2026-10-22** · **Requerimiento de acuerdos de pago y aplicación de pagos** (Mario, por voz y con cinco fotos de
  pantallas de otro sistema). Queda registrado en `docs/acuerdos-y-pagos-requerimiento-2026-10-22.md`, solo con la
  estructura: las fotos traen datos reales y no se copian. **Todavía no se programa nada**: falta la propuesta y la
  aprobación de Mario.
  - **Decisiones de Mario sobre las dudas de la verificación:**
    - Un pago en tránsito o que no llegó al banco deja la promesa como "Pendiente de confirmación" y no cuenta en el
      recaudo.
    - El Excel lleva la fila Total, con la aclaración de que no repite obligaciones.
    - El tipo de documento va en una columna aparte.
  - **Complemento:**
    - Los cargues aceptan CSV o Excel.
    - Se siembra la cartera completa, y la cartera nueva llega con la misma estructura para crearse.
    - Falta diseñar el cargue de asignación.
    - Siguiente paso: los módulos de gerente y coordinador.

- **2026-10-22** · **Ajustes de Mario a la pestaña Datos, promesas, observación y Excel.** Lo que se pudo entender de dos
  formas se le preguntó, y estas son sus respuestas.
  - **Tabla de la pestaña Datos** angosta y centrada. Antes, con pocas columnas, quedaba un vacío en la mitad. La fila
    Total muestra la participación en 100 %.
  - **Valor de los créditos en las tipificaciones** (gráfica, leyenda, globo y Datos). Decisión de Mario: es el
    **saldo actual** de cada obligación gestionada, contada **una sola vez**.
    - Una obligación gestionada en dos tipificaciones cuenta en las dos filas, pero una sola vez en el total.
    - Por eso el total es menor que la suma de las filas: octubre suma $ 3.023.833.000 en 280 gestiones.
  - **Promesas** con cantidad y estado actual: Cumplida, **Cumplida en parte** (estado aparte, decisión de Mario),
    Incumplida y Pendiente.
    - Reemplaza "Pagó / Pagó una parte / Por pagar / No pagó" en Mi dashboard.
    - La regla no cambió: dos días hábiles de gracia después de la fecha prometida.
  - **Observación obligatoria en toda gestión.** Antes solo en negociación, reclamo, insolvencia y liquidación.
    - Las gestiones de prueba sin observación (las de no contacto) se llenaron con una observación según el resultado
      (decisión de Mario, `completarNotasDemo`).
  - **Excel:** los textos de solo dígitos (celular, cédula, número de obligación) salen como número, sin separador de
    miles.
    - Con cero a la izquierda o letras siguen como texto.
    - La base maestra baja y vuelve a subir sin diferencias falsas: 2.320 de 2.320 encontradas, 0 cambios, 0 errores.
  - **Pruebas:**
    - El valor de los créditos y las promesas cuadran con un recálculo propio.
    - La observación vacía bloquea el guardado.
    - Auditoría de dirección: 209 clics sin errores.
  - **Segunda verificación independiente:** sin errores confirmados en el valor de los créditos, las promesas, el
    Excel ni la observación.
    - Se ajustó la frase de prueba para que una gestión con contacto nunca reciba una frase de "sin contacto".
    - En CLAUDE.md, la nota "cédula siempre como texto" se cambió por la regla nueva.
  - **Acuerdos por modalidad pasa a dona** (Mario: con las barras no se veía): Pago total, A cuotas y Abono, con
    cantidad y valor acordado.
  - **Error mío, corregido antes de entregar:** un comentario quedó en medio de una línea de `02-datos.js` y anuló el
    resto de la línea. Ahora el revisor de llaves detiene el trabajo cuando encuentra algo así.

- **2026-10-22** · **Pantalla completa, versión de datos y clic al detalle en Mi dashboard** (pedido de Mario,
  diseño aprobado).
  - **Decisión de Mario:** todos los perfiles tendrán su "Mi dashboard", cada uno con su contenido. Esta forma de ver
    las gráficas es la general de todo el ecosistema. Se empezó por el del asesor; falta llevarla a los demás perfiles
    y decidir los nombres del menú de dirección y coordinador.
  - **Ampliar:** cada gráfica tiene el botón "Ampliar". Se abre en pantalla completa con dos pestañas:
    - **Gráfica:** la misma gráfica, grande.
    - **Datos:** la tabla con las cifras que la dibujan, con filtros tipo Excel, totales y descarga a Excel.
  - **Clic al detalle:** al hacer clic en una tarjeta, una barra, una porción, un punto, la leyenda o una fila de
    Datos, se abre en pantalla completa la lista de registros que forman ese número. Ejemplos: los pagos de un mes o de
    un día, los acuerdos de abril, todas las gestiones "no contacto" del histórico, las promesas que no pagaron.
  - **Navegación del detalle:**
    - "Volver a la gráfica" regresa a la pestaña donde estaba.
    - Cada fila abre el cliente; los acuerdos traen el botón "Ver acuerdo".
  - **Cualquier mes abre su detalle:** antes solo el mes en curso abría las listas.
  - **Antes del 16/09/2026** no hay gestiones una por una: el detalle lo avisa con el total del resumen mensual.
  - **Cuadre probado:** cada lista suma igual que su cifra, porque sale de la misma función que dibuja la gráfica.
    - Octubre: $ 61.380.000, 280 gestiones, 90 directos, 45 efectivos, 17 acuerdos y 19 promesas.
    - Histórico: $ 495.764.000, 42 acuerdos y 202 "no contacto".
  - **Pruebas:**
    - En los cuatro modos (octubre, septiembre, mayo e histórico) se abrieron 269 clics de detalle y todas las
      gráficas en pantalla completa y en Datos, sin errores.
    - Auditoría: asesor con 56 clics y dirección con 225, sin errores; celular sin desbordes.
  - **Verificación independiente:** todas las cifras cuadraron con su propio recálculo. Encontró tres fallas de lógica
    que con los datos de prueba no se veían; ya están corregidas:
    - un domingo con gestiones se perdía en "Gestiones por día";
    - en el mes en curso, un pago con fecha posterior a hoy no entraba en la línea de recaudo ni en Datos;
    - en el histórico, el clic sobre "Contacto directo" abría todas las gestiones. Ahora cada serie tiene su punto.
  - Las dudas de presentación del verificador quedan para decisión de Mario.

- **2026-10-22** · **Propuesta comercial completa, solo por suscripción** (pedido de Mario: "como la de operaciones",
  con presentación del producto, costos y alternativas para el cliente; el aplicativo no se vende).
  - Carpeta nueva `02_propuesta/` con el mismo formato de `GESTOR OPERACIONES/02_salidas`:
    - presentación de 20 láminas, publicada en línea (https://claude.ai/artifact/1tu6pvpLV6YfzvRb6xa1Dd) y en PDF;
    - propuesta en `.md`, PDF y Word;
    - `INTERNO-costeo-y-supuestos.md`, que no va al cliente.
  - Precios propuestos por Claude, **pendientes de aprobación de Mario**:
    - planes Gestión $2.900.000, Gestión y Recaudo $3.700.000 e Integral $4.400.000 al mes, hasta 50 usuarios y
      deudores ilimitados;
    - implementación A: $12.000.000 (referencia $16.000.000), con 12 meses de permanencia;
    - implementación B: sin pago inicial, +$600.000 al mes por 24 meses, con 24 meses de permanencia.
  - Base del costeo: infraestructura segura en Azure ≈ $860.000 al mes (precios oficiales,
    `Documentos/COSTEO-INFRAESTRUCTURA.md`). La IA solo LEE los comprobantes; el cruce contra el extracto es una
    regla propia, exacta y auditable.
  - Las 12 capturas se sacaron con Edge sin interfaz sobre copias del `app/index.html`, con el movimiento reducido
    para que los contadores no salgan a mitad de la animación. El prototipo no se tocó.
  - El software genérico de la competencia aparece sin nombre ni cifras.

- **2026-10-22** · **"Mi dashboard" del asesor y correcciones de la verificación** (pedido de Mario).
  - "Mi productividad" pasa a llamarse **"Mi dashboard"**. Tiene **dos tarjetas principales**:
    - **Mi dashboard del mes:** se escoge cualquier mes desde el primero con datos del asesor. Tiene:
      - indicadores con ícono animado: recaudo frente a la meta, gestiones, contactabilidad, efectividad, acuerdos y
        promesas;
      - gráficas: tipificaciones de contacto (dona), resultados más frecuentes, gestiones por día, acuerdos por estado
        y por modalidad, promesas (pagó, pagó una parte, por pagar, no pagó) y recaudo acumulado frente al ritmo de la
        meta.
    - **Mi dashboard histórico:** con rango desde–hasta. Tiene recaudo mensual frente a la meta, acuerdos logrados y
      pagados completos por mes, gestiones y contacto directo, promesas por mes, tipificaciones y acuerdos cumplidos e
      incumplidos.
  - **Fuentes:** gestiones con detalle desde septiembre de 2026; antes, el resumen mensual, sin tipificaciones, y la
    pantalla lo avisa. Acuerdos logrados por el asesor. Recaudo de su cartera.
  - **Cuadre** con Productividad en octubre: 280 gestiones, 17 acuerdos y $ 61.380.000.
  - **Correcciones de la verificación independiente** de los acuerdos de prueba y del filtro de fechas:
    - **Pagos sin aplicar:** en 2 acuerdos se contaban en las cuotas, y al aplicarlos sumaban dos veces. Ahora solo
      cuentan los pagos aplicados.
    - Un abono mayor que el saldo, y 6 planes con cuotas por debajo de la mínima: corregidos.
    - **Navegadores con la versión anterior:** los acuerdos se rehacen solos (`S.demoAcuerdosV2`), sin tocar saldos ni
      pagos.
    - **Filtro con búsqueda:** al escribir y dar Aceptar, queda solo lo que se ve (como en Excel). Probado con "14/10",
      26 filas, y con "abono", 112.
    - Las notas de ayuda usan su propia marca (`data-ayuda`): se cruzaban con los globos de las gráficas.
  - **Pruebas:** asesor sin errores y celular sin desbordes en los dos modos.
  - **Segunda verificación independiente de Mi dashboard, hallazgos corregidos:**
    - **Una sola fuente por mes:** los meses cerrados toman el total de gestiones y de contacto directo del resumen
      mensual (lo mismo que Productividad); el mes en curso, del detalle. Septiembre ya no sale distinto (507).
    - **Septiembre tiene detalle parcial** (el registro empieza el 16/09/2026): la pantalla lo avisa y las
      tipificaciones dicen "gestiones con detalle".
    - **"Sin dato"** en efectividad y promesas cuando el mes no tiene el detalle completo (antes decía 0).
    - **Los meses empiezan en el primero con datos de ese asesor:** antes salía marzo por acuerdos de otros y bajaba
      el promedio.
    - Se quitó un cálculo de acuerdos que no se usaba; los acuerdos salen siempre de los acuerdos registrados.
    - "1 mes" en singular; el aviso de resumen mensual solo si el rango lo incluye; un rango al revés se voltea.
    - **Filtros:** al buscar se marcan solos los resultados (como en Excel); una búsqueda sin resultados y Aceptar
      deja el filtro como estaba, también en las columnas de fecha.
    - Probado: asesor 49 clics sin errores, celular sin desbordes en mes con detalle, mes sin detalle e histórico.
  - **Publicado** en el enlace privado (versión 36): acuerdos de prueba, filtro de fechas tipo Excel y Mi dashboard.

- **2026-10-22** · **Filtro de fechas como en Excel en todas las tablas** (pedido de Mario: las fechas filtraban como
  texto y no se podía escoger un día).
  - En toda columna de fecha, el filtro del encabezado es un árbol **año → mes → día** con casillas.
    - Se puede marcar un año, un mes o días sueltos.
    - Los padres quedan a medias si solo hay algunos marcados.
    - "Seleccionar todo" y búsqueda por día (por ejemplo "14/10") abren su mes.
    - En las columnas con hora, un día agrupa todas sus horas; las fechas vacías van aparte como "(vacío)".
  - Se marcaron como fecha seis columnas que no lo estaban: fecha y hora de la auditoría y de las gestiones,
    "Registrada", "Próxima cuota". Ahora ordenan como fecha y salen como fecha en el Excel.
  - Pruebas:
    - un día deja exactamente sus filas (17 de 872);
    - un mes, las suyas (221);
    - el mes queda a medias al marcar un día;
    - el orden de los meses es de marzo a octubre;
    - funciona en una columna con hora (auditoría);
    - dirección y asesor sin errores.
  - El guion de revisión de botones se volvió a escribir: vivía en el almacenamiento del navegador anterior y se perdió
    al reiniciar la sesión.

- **2026-10-22** · **Acuerdos que faltaban en los datos de prueba** (opción A aprobada por Mario).
  - `completarAcuerdosDemo()` en 02 crea una sola vez (`S.demoAcuerdos`) el acuerdo de las gestiones de prueba
    tipificadas como acuerdo que no lo tenían: **310 acuerdos**, con documento, plan de cuotas y PDF, marcados con
    `demo:true`. Las demás no aplicaban porque la obligación está en estado especial, devuelta, pagada antes o ya tiene
    acuerdo.
    - Modalidad según la gestión: 66 pago total, 132 a cuotas, 112 abono.
    - Los pagos que el cliente ya hizo desde la fecha de la gestión llenan las cuotas.
    - No se toca ningún saldo ni pago: el recaudo y la auditoría de saldos quedan iguales.
  - Ya no queda ninguna gestión de acuerdo sin su acuerdo. Ejemplo: Carolina Ruiz Cárdenas, acuerdo de 3 cuotas, 0
    pagadas.
  - **Pruebas:**
    - planes que suman bien;
    - ninguna obligación con dos acuerdos vigentes;
    - estabilidad al recargar (acuerdos, saldos y etapas judiciales iguales);
    - ida y vuelta de la base en cero;
    - 5 perfiles sin errores;
    - almacenamiento de 4,15 millones de caracteres.
  - **Duda para Mario y la directora:** con la regla actual (se rompe con 2 cuotas vencidas), un acuerdo de una sola
    cuota (pago total o abono) nunca pasa a incumplido; quedan "vigentes con cuota vencida" (92 de los nuevos).

- **2026-10-22** · **Notas de ayuda en los conceptos y hallazgo en los datos de prueba** (pedido de Mario).
  - Al pasar el mouse (o con el teclado) sobre un estado sale una nota corta que lo explica: `GLOSARIO` y `ayuda()` en
    01. La nota es de posición fija, así que no la recorta la tabla. Por ahora cubre:
    - estados de pago (identificado, aplicado, en tránsito, no llegó al banco), en la pestaña Pagos;
    - estados del acuerdo y de la promesa, en "Mi cartera".
  - **Hallazgo (sin corregir, por decidir con Mario):** 404 de las 408 gestiones de prueba tipificadas como acuerdo
    (pago total, a cuotas o abono) no tienen el acuerdo creado. Por ejemplo, Carolina Ruiz Cárdenas dice "Acuerdo de
    pago a cuotas" y su pestaña Acuerdos está vacía. Cuando un asesor registra un acuerdo de verdad, el aplicativo sí
    lo crea; el error es solo del generador de datos de prueba. Hay 562 acuerdos reales en la demo, con su documento.

- **2026-10-22** · **Pestañas en cajitas, títulos de tabla resaltados y documento del acuerdo a la vista** (pedido de
  Mario).
  - **Documento del acuerdo.** Ya existía (ficha → pestaña Acuerdos → "Ver acuerdo", con PDF y reenvío), pero Mario no
    lo encontraba. Ahora también:
    - la tabla de "Mis acuerdos" tiene una columna "Documento" con el botón "Ver acuerdo";
    - en la ficha, debajo del estado de la obligación, hay un enlace "Ver acuerdo".
  - **Pestañas en todo el aplicativo como cajitas:** borde, fondo y título gris en negrilla; la activa en magenta y con
    sombra suave. En la ficha llevan ícono animado (histórico, acuerdos, pagos, terceros, documentos) y el número en
    una burbuja.
  - **Títulos de todas las tablas:** 12,5 px en negrilla y en gris sobre una franja suave (antes eran 10,5 px y claros).
  - Pruebas:
    - el documento abre desde la ficha con PDF;
    - asesor (50 clics) y dirección (276) sin errores;
    - celular sin desbordes en todas las pantallas de dirección y en la ficha.

- **2026-10-22** · **Detalle de la obligación en ventana emergente y títulos en gris** (pedido de Mario).
  - "Ver detalle" en la tabla de obligaciones de la ficha abre una ventana emergente (`abrirDetalleOb`). Antes se
    desplegaba debajo de la tabla.
  - En esa ventana, cada grupo va en un recuadro con su título grande, en negrilla y en gris, y un ícono animado:
    compra (maletín que flota), crédito original (banco que late), deuda (moneda que gira), mora (reloj que gira),
    proceso judicial (balanza que se balancea), cesión y centrales (escudo que late), pagaré (documento que flota) y
    pagaduría (casa).
  - **En todo el aplicativo** los títulos van grandes, en negrilla y en gris (`--tit-gris` `#575F6C`): el de cada
    pantalla, los de las tarjetas, los de las ventanas, el nombre del cliente en la ficha y el de pantalla completa. El
    menú y la portada, que son oscuros, no cambian.
  - Pruebas: los botones de la ventana (registrar actuación, centrales, pagaré, cerrar) sin errores; dirección sin
    errores (273 clics).

- **2026-10-22** · **Buscador dentro del panel "Mi cartera"** (pedido de Mario).
  - Busca en toda la cartera por nombre (sin tildes), cédula (con o sin puntos), obligación o número original, como la
    tabla.
  - Queda sincronizado con el buscador de la barra de arriba; al elegir un resultado se abre su ficha.
  - Probado con los 4 tipos de búsqueda; coordinador sin errores (215 clics).

- **2026-10-21** · **Mi cartera, cuarta iteración: la tabla** (pedido de Mario).
  - Cada fila va en una cajita tenue, separada, con un borde magenta muy suave; al pasar el mouse se resalta y se corre
    un poco. Sigue siendo tablaX: ordena, filtra y descarga igual.
  - Un solo tamaño de letra (13 px) en un gris medio; los nombres sin negrita. Columnas alineadas: el texto a la
    izquierda y las cifras a la derecha.
  - Un guion "—" donde no hay dato (159 en la demo); "$ 0" y "No tiene" en gris claro.
  - **Acuerdo y promesa más claros** (Mario no entendía "sin promesa" ni "cumplido"):
    - **Acuerdo (plan de cuotas):** No tiene · Al día (2 de 6 cuotas) · Con cuota vencida · Pagado completo ·
      Incumplido.
    - **Promesa (fecha de pago):** No tiene · Paga hoy · Por pagar (con la fecha) · Pagó · Pagó una parte · No pagó.
  - Pruebas: filas de 38 px y asesor sin errores (49 clics).

- **2026-10-21** · **Mi cartera, tercera iteración** (pedido de Mario).
  - **Letra de las cifras:** a Mario no le gustó JetBrains Mono (además, sus números anchos sacaban el saldo de la
    tarjeta). Ahora las cifras van en **Barlow** de ancho normal, de la familia de los títulos, con números de igual
    ancho para alinear columnas (licencia OFL en `src/fuentes/Barlow-OFL.txt`). JetBrains Mono e Inter siguen
    incrustadas como respaldo hasta que Mario apruebe.
  - **Tarjetas más compactas:** relleno de 10 × 13 px, ícono de 36 px. Ninguna cifra sale de su tarjeta (corregido el
    desborde del saldo).
  - **Tabla:**
    - filas de 35 px (antes 48);
    - carita del cliente según el género de la base (mujer magenta, hombre petróleo, neutra sin dato), que aparece con
      animación y se mueve al pasar el mouse;
    - la fila se resalta con una línea magenta;
    - colores en la franja de mora (más de 1.440 días rojo, más de 720 petróleo, pagada verde) y en el estado;
    - saldo en negrita;
    - acuerdo y promesa en una sola línea.
  - **Pruebas:** dirección sin cifras cortadas ni desbordes en escritorio y en celular; asesor con filas de 35 px y
    tarjetas sin desborde.

- **2026-10-21** · **Mi cartera, segunda versión** (Mario rechazó la primera: "reguero de tarjetas gigantescas",
  títulos chiquitos, recaudo exagerado, cliente y cédula juntos en la tabla, sin franjas de mora).
  - **Indicadores** en tarjetas compactas (dos filas), cada una con:
    - un ícono animado y suave (moneda que gira, maletín que flota, banco que late, alerta que se balancea, reloj que
      gira, calendario que late);
    - un título legible de 14 px;
    - la cifra y el detalle.
    El recaudo del mes se destaca por color, ícono magenta y un halo que respira, no por tamaño. Los acuerdos y las
    promesas del mes llevan botones pequeños (cumplidos, incumplidos, vigentes o por vencer) que filtran la tabla. Una
    cifra nunca se corta: si no cabe, la tarjeta baja de fila.
  - **Tabla: una fila por obligación** y cada dato en su columna, para ordenar y filtrar por lo que piensa un asesor al
    escoger a quién llamar:
    - cliente, cédula, obligación, producto;
    - saldo capital, días de mora, franja de mora (las del cliente);
    - días sin gestión y su rango (al día, 8 a 15, 16 a 30, más de 30, nunca);
    - última gestión y su fecha;
    - acuerdo de pago (sin acuerdo, vigente al día, vigente con cuota vencida, cumplido, incumplido);
    - promesa (sin promesa, para hoy, vigente, incumplida, cumplida);
    - estado.
  - Las cifras no cambiaron (son las que ya verificó el agente independiente).
  - **Pruebas:** tarjetas y botones, orden por saldo, filtro "Sin acuerdo" (68), fila → ficha → volver, asesor sin
    errores (49 clics), celular sin desbordes.

- **2026-10-21** · **Visual, primera iteración** (pedido de Mario: "muéstrame cómo quedaría y vamos iterando").
  - **Letra Poppins en el texto.** Está incrustada (licencia OFL en `src/fuentes/Poppins-OFL.txt`), así que funciona sin
    internet. Los títulos siguen en Barlow Condensed y las cifras en JetBrains Mono (por ejemplo, el saldo total del
    cliente). Inter sigue incrustada como respaldo mientras Mario aprueba.
  - **Inicio del asesor: "Mi cartera".** Antes la consola abría de una vez un cliente. Ahora muestra:
    - **Indicadores que se pueden pulsar:**
      - recaudo del mes, destacado y grande, con el porcentaje de la meta;
      - cartera asignada (clientes y obligaciones);
      - saldo total de capital (al pulsarlo ordena la tabla de mayor a menor);
      - clientes sin gestión hace más de 30 días;
      - promesas para hoy y promesas hechas hoy;
      - acuerdos de pago del mes, con cumplidos, incumplidos y vigentes;
      - promesas del mes, con cumplidas, incumplidas y por vencer.
      Cada uno filtra la tabla.
    - **Tabla "Toda mi cartera"**, un cliente por fila:
      - columnas: saldo total, obligaciones, días de mora, última gestión, días sin gestión (verde hasta 15, petróleo
        de 16 a 30, rojo más de 30 o nunca) y situación;
      - buscador por nombre, cédula u obligación; se ordena y filtra desde cada encabezado; Excel y pantalla completa;
      - al pulsar un cliente se abre su ficha, y el botón "Mi cartera" vuelve a la tabla.
  - **Supuestos:**
    - acuerdos del mes = creados en el mes o con cuotas que vencen en el mes;
    - promesas del mes = registradas en el mes por el asesor;
    - días sin gestión = desde la última gestión de cualquier usuario;
    - alerta a los 30 días.
  - Solo cambia el asesor; coordinador y dirección siguen igual.
  - **Pruebas:**
    - cifras cruzadas con un cálculo directo (84 clientes, saldo y recaudo iguales);
    - filtros, buscador, ficha y regreso;
    - botones del asesor (inicio y ficha) y del coordinador sin errores;
    - celular sin desbordes en todas las pantallas de dirección y del asesor.
  - **Verificación independiente** de las cifras. Recalculó los 7 indicadores y los 12 filtros con código propio en tres
    estados (inicial, con promesas y pagos, y tras recargar): todo coincide, y no hay inyección de HTML. Corregido:
    - "sin gestión" y "última gestión" miran al cliente completo (antes solo sus obligaciones con el asesor);
    - el resaltado de las tarjetas "Cartera asignada" y "Recaudo";
    - Enter y Espacio activan las tarjetas;
    - el aviso de alertas también aparece en "Mi cartera".
  - **Dudas para Mario:**
    - las tarjetas de promesas cuentan promesas y el filtro muestra clientes (19 promesas en 17 clientes);
    - el recaudo es el del asesor que tenía la obligación cuando entró el pago, y "clientes con pago" usa la asignación
      actual.

- **2026-10-21** · Datos de prueba del bloque 5: los correos de los codeudores salían con tilde en el nombre (por
  ejemplo "iván.castro…"), que no es un correo válido. Corregido con autorización de Mario: 0 de 339 correos inválidos,
  los mismos codeudores, ida y vuelta de la base en cero y botones de la dirección sin errores.

- **2026-10-21** · **Base maestra: descarga en el formato del cliente y cargue de novedades** (aprobado por Mario).
  Detalle completo en `docs/base-maestra-descarga-y-cargue-2026-10-21.md`. Código nuevo en `src/09-base-maestra.js`.
  - Cartera → pestaña **Base maestra**, solo para la dirección (supuesto).
  - **Descarga:**
    - las 150 columnas de datos del cliente en su orden, con sus encabezados tal cual y sus convenciones ("Si"/"No",
      "-" para vacío, "Fisico", "No Notificado", "Datacredito");
    - al final, la casa asignada a hoy. El aplicativo no guarda la foto de cada fecha de corte: queda pendiente;
    - va comprimida: 1,9 MB en vez de 23 MB.
  - **Cargue de novedades** (.xlsx o CSV; puede traer solo algunas filas y columnas). Se cruza por No. Operación y,
    si viene, se verifica el documento.
    - Se aplican contacto (se agrega, nunca se borra), cesión y centrales, pagaré y proceso judicial, con las
      validaciones de los formularios de la ficha.
    - Lo que lleva el aplicativo (saldos, estados, asignación) solo se informa.
    - Una celda vacía no borra nada.
    - El reporte de diferencias muestra qué se aplica, qué se informa y qué tiene error, y lo que cambia como
      consecuencia de otra columna. Se confirma en la misma página.
    - Cada cambio queda en el historial, a nombre de quien cargó.
  - **Pruebas:**
    - ida y vuelta de toda la base en cero (encontró y se corrigió un día de corrimiento en las fechas);
    - lectura del archivo con un lector independiente: encabezados idénticos a los del cliente;
    - archivo "como lo guarda el cliente" con 10 casos buenos y malos: todo lo esperado;
    - persistencia al recargar;
    - botones de los 5 perfiles sin errores (243, 215, 54, 55 y 59 clics);
    - permisos y vista de celular.
  - **Lección:** un comentario `//` puesto en medio de una línea volvió a dañar el script (ya pasó con el bloque 4).
    Ahora se revisa el balance de llaves y paréntesis antes de cada construcción.
  - **Verificación independiente.** Confirmó como buenos la ida y vuelta en cero (después de muchos tipos de cambios),
    la fidelidad del formato, la seguridad y los permisos. Encontró 2 altas, 5 medias y varias bajas, todas corregidas:
    - **Etapa y fecha del proceso:**
      - un cambio de etapa no se aplicaba si había una actuación con la misma fecha;
      - cambiar solo la fecha devolvía la etapa de base, y hasta reabría un proceso terminado.
      - Corrección: la etapa y la fecha que llegan en el archivo ahora entran como una actuación, igual que desde la
        ficha. Un proceso terminado no acepta cambios de etapa ni de fecha, y la etapa no retrocede con una fecha vieja.
    - Un proceso nuevo no se registra en una etapa de terminación.
    - Fechas imposibles (31/02, mes 13) se rechazan.
    - El conteo del reporte ahora es el de cambios reales: "Pagare" y "Pagare Recibido" son uno, y las 4 columnas del
      codeudor son una.
    - **Almacenamiento:** un cargue muy grande de teléfonos podía llenarlo. Ahora el origen se guarda corto, se
      guardan menos detalles por cargue y, si el navegador no pudo guardar, el aviso lo dice.
    - **Lector y presentación:**
      - textos vacíos en el Excel;
      - celdas de fecha ISO;
      - comillas dentro de un campo CSV;
      - "$ -";
      - una columna sin encabezado que no es la del documento;
      - fechas en el reporte;
      - el origen en el historial de centrales y pagaré;
      - el espacio final de un encabezado.
    - Los `.csv` quedan fuera del repositorio, como los Excel.
    - Se repitieron las pruebas: ida y vuelta en cero, los 7 casos de la verificación corregidos, archivo del cliente
      igual que antes y 5 perfiles sin errores.

- **2026-10-21** · **Bloque 5 de la base: pagaré y garantías** (aprobado por Mario).
  - Las columnas de la base, por obligación:
    - pagaré y su tipo (físico o desmaterializado);
    - código y custodio;
    - carta de instrucciones;
    - endoso con su código;
    - codeudor (identificación, nombre, teléfono y correo);
    - otra garantía.
  - "Pagaré" y "Pagaré recibido" son el mismo dato en las 9 filas de la muestra: aquí es un solo dato, compartido con
    cesión y centrales, para que nunca se contradigan.
  - En la ficha: marca "Con codeudor" en la tabla de obligaciones y un grupo "Pagaré y garantías" en el detalle.
  - **Actualizar pagaré y garantías** (dirección y coordinador, en su cartera; supuesto). Validaciones:
    - el codeudor necesita cédula y nombre, y no puede ser el mismo titular;
    - teléfono y correo del codeudor;
    - formato de los códigos;
    - el endoso con código tiene que estar marcado.

    Cada cambio queda en el historial.
  - Datos de prueba: 900 pagarés (646 físicos con custodio el banco, 254 desmaterializados en Deceval), 339
    codeudores (solo en obligaciones con pagaré) y 107 prendas de vehículo, ficticios. Carta, endoso y codeudor vienen
    vacíos en la muestra; se pusieron en una parte para ver la pantalla. Se recalculan en cada arranque y no gastan
    espacio.
  - Pruebas: las 28 tipificaciones; recorrido de dirección, asesor y coordinador sin errores.
  - **Verificación independiente**: sin fallas de seguridad, de permisos ni cifras alteradas; 4 medias y varias bajas,
    todas corregidas:
    - desmarcar y volver a marcar el pagaré borraba sus datos (ahora se conservan aunque no se muestren);
    - marcar el pagaré desde cesión y centrales hacía aparecer datos ocultos (ahora, sin pagaré, no hay datos de
      pagaré ni codeudor de prueba);
    - al cambiar el tipo pasaban el código y el custodio del tipo anterior;
    - un codeudor que también es titular de la cartera ahora genera un aviso (no se bloquea: puede pasar, por
      ejemplo entre cónyuges);
    - se guarda solo lo que de verdad cambia;
    - el cambio de "pagaré recibido" también queda en el historial del pagaré;
    - si el endoso pasa a No, su código se borra solo;
    - tipo de documento del codeudor (CC, CE o pasaporte);
    - alerta nueva si el pagaré y la autorización de reporte no coinciden (en la base real siempre coinciden).
  - Supuestos y notas para la descarga en el formato del cliente:
    - el custodio físico de la demo es el banco (en la base es un almacén del grupo del banco);
    - la base escribe "Fisico", "Si" sin tilde y "-" para vacío; habrá que convertirlo al descargar.

- **2026-10-21** · **Bloque 4 de la base: cesión y centrales de riesgo** (aprobado por Mario).
  - Las columnas de la base, por obligación:
    - notificación de la cesión;
    - autorización de centrales;
    - pagaré recibido;
    - autorización de reporte y notificación previa;
    - altura de mora;
    - ¿se puede reportar?;
    - reportado y en qué central;
    - códigos en Datacrédito y TransUnion.
  - **Regla para reportar (supuesto por confirmar)**: autorización de reporte + notificación previa + mora de menos
    de 8 años. Sale de la muestra del cliente, donde se cumple en las 9 filas, y es coherente con la ley de habeas
    data.
  - **Alertas** en el detalle:
    - reportado sin cumplir los requisitos;
    - pagada y aún reportada (hay que actualizar el reporte);
    - cumple y no está reportada;
    - cesión no notificada.
  - **Actualizar cesión y centrales** (dirección y coordinador, en su cartera; supuesto): valida la central contra el
    reporte y los códigos, no deja reportar sin requisitos y deja cada cambio en el historial del titular.
  - Datos de prueba con las proporciones de la muestra (casi la mitad reportadas sin requisitos, como en la base
    real); se recalculan en cada arranque y no gastan espacio. Lo que cambia el usuario sí se guarda.
  - Pruebas: las 28 tipificaciones; recorrido de asesor, dirección, coordinador y recaudo sin errores.
  - **Verificación independiente**: encontró 2 fallas altas y 4 medias, todas corregidas:
    - pagar una obligación cambiaba sus datos de prueba de centrales al recargar;
    - se podía reportar como nueva una obligación pagada, devuelta o en estado especial (ahora la regla exige que
      esté activa);
    - los códigos no se cruzaban con la central elegida (ahora se exige el código de la central elegida y se borra
      el de una central que no aplica);
    - se podía ampliar un reporte a otra central sin cumplir los requisitos;
    - como en la base real, la notificación previa coincide con la cesión notificada;
    - **se quitó la alerta "reportado sin requisitos"**: en la base real 4 de 6 reportadas dicen "¿Se puede
      reportar? No", así que esa columna parece indicar si se puede hacer un reporte NUEVO. Queda como pregunta
      para la directora.
    - Se agregó una alerta para devueltas o en estado especial que siguen reportadas.
    - Se guarda solo lo que cambia frente al dato de base, para ahorrar espacio.
    - Los años de mora se cuentan con años bisiestos.

- **2026-10-21** · **Bloque 3 de la base: proceso judicial** (aprobado por Mario).
  - Las columnas judiciales de la base del cliente, por obligación:
    - judicialización y tipo de proceso;
    - etapa;
    - radicado;
    - juzgado (número, tipo y ciudad);
    - abogado apoderado con su teléfono y correo;
    - fecha de presentación de la demanda y de la última actuación.
  - En la ficha: marca "Proceso judicial" en la tabla de obligaciones y un grupo "Proceso judicial" en el detalle.
  - **Registrar actuación**: nueva etapa, fecha y detalle. Valida que la fecha no sea futura ni anterior a la demanda,
    y queda en el historial del titular. No cuenta como gestión de cobro, para no inflar la productividad.
  - **Registrar proceso judicial** en una obligación que aún no lo tiene.
  - Datos de prueba:
    - 261 procesos ficticios: una parte de las obligaciones de saldo alto y algunas más;
    - las pagadas salen "Terminado por pago" y las insolvencias no tienen proceso ejecutivo;
    - la mayoría en "liquidación aprobada", como la muestra;
    - se recalculan en cada arranque y no gastan espacio; lo que registra el usuario sí se guarda.
  - **Supuestos por confirmar con la directora**: el catálogo de etapas (la muestra solo trae 4, abreviadas) y el tipo
    de juzgado según la cuantía.
  - Pruebas: las 28 tipificaciones; recorrido de asesor, dirección, coordinador y recaudo sin errores.
  - **Verificación independiente**: no encontró fallas de seguridad, de permisos ni cifras alteradas. Sí 3 medias y
    varias bajas, todas corregidas:
    - pagar o reasignar una obligación cambiaba su radicado y su abogado de prueba (ahora las tomas aleatorias van en
      orden fijo);
    - una actuación con fecha vieja devolvía la etapa (ahora vale la de fecha más reciente);
    - un proceso terminado o una obligación pagada se podía "reabrir" (ahora, pagada = terminado por pago, y un
      proceso terminado no admite actuaciones);
    - **como en la base real, la demanda ahora es anterior al castigo** (antes la generaba después);
    - registrar un proceso: solo el tipo y la etapa son obligatorios, porque la base real trae procesos incompletos;
      lo demás se valida si viene (formato del radicado, número del juzgado, teléfono sin letras, demanda no
      anterior al desembolso);
    - no se puede registrar en obligaciones pagadas, especiales o de otra cartera;
    - se agregó el juzgado "Promiscuo Municipal", que trae la base;
    - los datos de prueba no ponen procesos en obligaciones especiales, ni desistimiento con acuerdo vigente.

- **2026-10-21** · **Bloque 2 de la base: varios correos y direcciones activos** (aprobado por Mario).
  - Como la base del cliente: hasta 5 correos y 3 direcciones activos por titular.
  - El principal sigue siendo el que usan el acuerdo, el paz y salvo y los envíos.
  - En la ficha, cada dato muestra su tipo y su marca de confirmado, más "Principal", "Hacer principal" y un botón
    de baja.
  - Localizado → nuevo correo o dirección: el asesor elige si queda como **principal** (el anterior pasa a
    adicional y sigue activo) o como **adicional**.
  - Validaciones: el formato del correo, el tope y los repetidos (no se duplican), antes de guardar la gestión.
  - La baja del principal sube al primer adicional; lo dado de baja queda en el histórico.
  - Confirmar datos y la pestaña Terceros incluyen todos los activos. Tipo de dirección nuevo: Microempresa.
  - Datos de prueba: 874 titulares con correos adicionales y 763 con direcciones adicionales, ficticios, generados
    una sola vez (`completarBloque2Demo`). Lo guardado pasó de 3,82 a 3,99 millones de caracteres.
  - Pruebas: todos los flujos; las 28 tipificaciones; recorrido de asesor, coordinador, dirección y recaudo sin
    errores.
  - **Verificación independiente**: encontró 1 falla alta, 3 medias y 5 bajas, todas corregidas.
    - **Seguridad**: un correo con comilla podía ejecutar código en el botón "Reenviar al correo" del acuerdo (venía
      de antes). Ahora el correo nunca va dentro del botón y el formato rechaza comillas y etiquetas.
    - En estados guardados viejos podía quedar un titular con adicionales y sin principal; ahora sube el primero.
    - Correos largos sacaban los botones de la tarjeta en celular.
    - La nota de la gestión decía "correo nuevo" aunque el dato ya existía; ahora dice lo que de verdad pasó y queda
      auditado el cambio de principal.
    - Un principal que pasaba a adicional perdía su tipo.
    - Al dar de baja un dato se conservaba su "confirmado".
    - "Calle 10 # 5-20" y "Calle 10 #5-20" contaban como direcciones distintas.
    - Textos ("direcciones activas", "Dirección nueva").
    - Confirmar datos ahora pide permiso de gestión también al abrir.

- **2026-10-21** · **Precio de compra reservado** (decisión de Mario).
  - Solo la dirección y el administrador ven el valor de compra de cada obligación (y su % sobre el capital), el
    precio pagado por los portafolios, el retorno sobre el precio y la pestaña Portafolios.
  - Asesores, coordinadores y recaudo no lo ven. Recaudo entra a Cartera directo en la auditoría de saldos.
  - Regla `veCompra()` en `03-reglas.js`.
  - Probado por perfil, también forzando la pestaña. Recorrido de botones de recaudo y dirección sin errores.

- **2026-10-21** · **Bloque 1 de la base del cliente y puente entre equipos** (aprobado por Mario, junto con el
  modelo de datos A: semilla y el aplicativo lleva las cuentas).
  - **Puente**: documento "Buenas prácticas de aplicativos de cobranza (puente entre equipos)" en la carpeta de Google
    Drive "DATAMARK360 · Puente cobranzas". Solo lleva prácticas genéricas, sin datos. Cada Claude lo lee al empezar y
    agrega lo aprendido al terminar.
  - **Datos nuevos de cada obligación**:
    - dueño de la cartera;
    - lote de compra y valor de compra (capital × precio del portafolio);
    - valor y fecha de desembolso, y último pago al banco;
    - intereses corrientes, intereses de mora, seguros, otros conceptos y total de la obligación;
    - número de tarjeta, solo en tarjetas;
    - pagaduría, sector y subsector, **solo en libranzas**.
  - **Datos nuevos del titular**: tipo de documento, género, fecha de nacimiento (edad) y departamento.
  - Se completan una sola vez al arrancar (`completarBloque1Demo`), con un generador aparte por registro: no se
    alteró ningún dato que ya existía. Todo es ficticio.
  - **Ficha**: el bloque Documento muestra el tipo, el género y la edad; Ciudad muestra el departamento.
  - **Detalle de cada obligación** (botón "Detalle"): compra, crédito original, deuda con su total, mora con las
    franjas del cliente (días, años y saldo) y pagaduría.
  - Comprobado:
    - el valor de compra suma lo mismo que el precio de cada portafolio, con menos de $ 1.000 de diferencia por
      redondeo;
    - la pagaduría solo está en las 176 libranzas;
    - las fechas son coherentes;
    - los datos salen idénticos al regenerar.
  - Recorrido de botones de los 5 perfiles: 627 clics sin errores.
  - **Verificación independiente**: encontró 2 fallas altas, 4 medias y 5 bajas, todas corregidas:
    - los documentos (acuerdo, PDF, paz y salvo) decían "C.C." o "cédula de ciudadanía" aunque el titular tuviera
      cédula de extranjería o pasaporte; ahora dicen el tipo real;
    - las obligaciones pagadas mostraban deuda por intereses; ahora su total es $ 0;
    - los valores del detalle se veían en gris claro;
    - el detalle se salía de la vista en pantallas medianas y en celular: ahora va debajo de la tabla, con un enlace
      "Ver detalle" en cada obligación;
    - el valor desembolsado salía menor que el saldo en el 64 % de los casos; ahora sigue la relación de la base
      real (el saldo es entre 58 % y 103 % de lo desembolsado);
    - las franjas no aguantaban un valor vacío;
    - un saldo en cero ahora dice "Sin saldo";
    - edades más verosímiles en libranzas de activos y docentes (28 a 60 años).
    - **Espacio del navegador**: con el bloque 1, los datos guardados pasaban de 3,8 a 4,5 millones de caracteres,
      cerca del límite de unos 5,2 millones de Chrome y Edge. Ahora esos datos no se guardan: se recalculan
      idénticos en cada arranque. Lo guardado volvió a 3,8 millones.

- **2026-10-21** · **Colores del cliente** (pedido de Mario, con la idea de la directora: magenta como principal y un
  color por módulo; es una maqueta para iterar).
  - El verde menta hacía dos trabajos (marca y "positivo"); se separaron:
    - `--marca` magenta `#A31158` para botones, menú y pestañas;
    - verde `#2F7D20` para lo positivo, rojo `#C21F32` para lo negativo y petróleo `#0B6E80` para la información.
  - Cada módulo tiene su color: inicio magenta, cobranza petróleo, cartera naranja, recaudo verde y configuración
    morado. Se ve en el menú y en la barra del título.
  - También cambiaron el encabezado de los Excel, el documento y el PDF del acuerdo, el mapa de calor y las franjas.
  - Todo el color vive en un bloque "TEMA DEL CLIENTE": para otra empresa se cambia solo ese bloque.
  - Contraste revisado: todos los tonos se leen sobre blanco (de 4,8 a 10,1) y sobre el menú oscuro.
  - Recorrido de botones de dirección y asesor sin errores.

- **2026-10-21** · **Base de gestión del cliente y colores de marca: análisis** (pedido de Mario; no se programó
  nada) → `docs/base-maestra-estructura-2026-10-21.md`.
  - La base, la "base maestra" de la directora, tiene 159 columnas en 16 bloques: 1 completo en el aplicativo,
    11 a medias y 4 que no existen (título valor y garantías, cesión y centrales, proceso judicial, condiciones del
    crédito).
  - Hallazgos de estructura:
    - el precio de compra va por obligación (4,02 % del saldo en la muestra);
    - "Total Obligación" desglosa capital, intereses, seguros y otros;
    - la mora se cuenta desde el castigo;
    - el cliente usa sus propias franjas de mora y de saldo;
    - hay un historial de casa asignada por fecha de corte.
  - Colores del logo del cliente extraídos, con su contraste: petróleo `#058DA4` dominante, naranja, ámbar, magenta,
    índigo y morado. Propuesta por aprobar.
  - **Protección**: la base trae datos reales de personas y la carpeta de insumos no estaba excluida del
    repositorio. Se agregaron a `.gitignore` la carpeta y los archivos Excel; nunca se versionó ninguno.

- **2026-10-18** · **Celular y Paz y salvos** (Mario aprobó arreglar lo que había quedado anotado).
  - **Celular**: la etiqueta del SMS promo se salía del borde porque su contenedor se encogía a 33 px. Ahora el bloque
    del nombre ocupa todo el ancho, la etiqueta se parte en 2 líneas y las pestañas de la ficha se ven todas, sin
    quedar escondidas a la derecha. Solo aplica a pantallas de 760 px o menos.
  - **Paz y salvos** pasa de lista a tabla tipo Excel, con estado, titular, cédula, obligación, banco, fechas y motivo
    de retención, sus botones (Revisar, Liberar y emitir, Emitir ya, Ver) y descarga en Excel con la cédula. Antes
    mostraba solo los primeros 60.
  - Pruebas: los botones de la tabla funcionan; recorrido de botones de recaudo y dirección sin errores; celular sin
    nada fuera del borde.

- **2026-10-18** · **Consola: Mi cartera, buscador, cédula y canal/teléfono** (reporte de Mario).
  - **Mi cartera ahora es un panel que se abre** (opción B, elegida por Mario):
    - botón "Mi cartera (N)" con el resumen de los filtros y un buscador siempre visible;
    - la lista se superpone a la ficha y se cierra al elegir un titular;
    - en 1.366 px la ficha pasó de 756 a 1.052 px de ancho; capital comprado, mora máxima y pagado ya no se
      aprietan (de 86 a 129 px cada uno); la tabla de obligaciones ya no se corre hacia la derecha.
  - **Buscador**: antes buscaba solo dentro del filtro marcado (Prioridad, 10 de 73 titulares), y no encontraba sin
    tildes ni con la cédula escrita con puntos. Ahora busca en toda la cartera por nombre, cédula u obligación.
  - **Cédula en todas las tablas de titulares y en sus Excel**: se agregó en Pagos, Auditoría de saldos, Pagos por
    aplicar, Promesas e indicadores; va como texto.
  - **Canal y teléfono**: las 6.299 gestiones de prueba no los tenían (esos campos existen desde la fase 1), por eso
    salían vacíos en "gestiones hoy" y "contactos directos". Se completan al arrancar, sin tocar el generador.
  - Pruebas: recorrido de botones de los 5 perfiles sin errores, 28 tipificaciones y celular sin desbordes.
  - **Verificación independiente**: encontró 4 fallas medias y 8 bajas, todas corregidas.
    - Dentro de la ficha, la cédula repetida en Pagos y Promesas creaba scroll; ahora en esas tablas sale solo en el
      Excel, porque ya está arriba.
    - El completado de canal y teléfono marcaba como "llamada" gestiones nuevas sin canal. Ahora corre una sola vez,
      y el acuerdo, la excepción y el pago automático guardan su propio canal.
    - El panel tapaba la barra superior y quedaba en parte fuera de la pantalla.
    - Un Escape cerraba la ventana y el panel a la vez.
    - El buscador: un signo devolvía toda la cartera, y una o dos cifras sueltas también; además faltaban los avisos
      de "mínimo 3 caracteres" y "primeros 60".
    - El filtro seguía resaltado mientras se buscaba.
    - Ir a una alerta no limpiaba la búsqueda.
    - El aviso de alertas del temporizador quedaba fuera de lugar.
    - Fuera de este cambio, sin tocar: en celular se corta la etiqueta del SMS promo, y Paz y salvos es una lista, no
      una tabla, así que no lleva columna de cédula.

- **2026-10-18** · **Tres pendientes cortos cerrados** (decisiones de Mario).
  - La lista de chequeo "antes de colgar" sigue **opcional**: no impide guardar y queda registrado cuántos puntos
    confirmó el asesor.
  - Las **promesas de los datos de prueba ya tienen valor**:
    - `completarPromesasDemo()` corre al arrancar y al reiniciar, sin tocar el generador;
    - si entró un pago en la ventana de la promesa, el valor es lo pagado; si no, la cuota estimada sin pasar del saldo;
    - 540 promesas completadas y ninguna cambió de estado (24 cumplidas, 439 incumplidas, 77 vigentes);
    - el informe de promesas ya no muestra $ 0 ($ 261.187.000 prometidos en el mes);
    - las promesas completadas quedan marcadas con `valorDemo`.
  - El coordinador autorizado para SMS promo **sigue con campañas para toda la empresa**. Queda como pregunta 6 en
    `docs/preguntas-directora-2026-10-18.md` para confirmarlo con la directora.
  - Lo de Moonflow (fase 6) queda como tarea al final; lo que encaje se mete poco a poco en los ciclos de trabajo.

- **2026-10-18** · **Análisis de la competencia: Moonflow** (pedido de Mario, para estructurar la propuesta y el
  costeo) → `docs/competencia-moonflow-2026-10-18.md`.
  - Qué ofrecen y cuánto cobran: USD 599 al mes por 2.500 personas + USD 2.000 de integración, con los variables
    aparte. El módulo de cartera castigada se cobra aparte.
  - 12 cosas que tienen y nosotros no. Las grandes: canales reales (WhatsApp, SMS, correo), estrategias
    automáticas, agentes de IA, bandeja de conversaciones y portal del deudor.
  - Lo que tenemos y ellos no muestran, y las debilidades de su oferta.
  - Opciones de estructura de precio, para que Mario decida.
  - Se omitieron la empresa que recibió la propuesta, los nombres de personas y todo dato de VANTAGE.
  - Fase 6 propuesta (sin aprobar) en `docs/propuesta-prioridades-2026-10-17.md`.

- **2026-10-18** · **Fase 3** (aprobada por Mario; él eligió adjuntos en el navegador y PDF real).
  - **3.1 Adjuntos reales**:
    - el archivo se guarda en el navegador (IndexedDB `gc_adjuntos`) y sus datos en `S.adjuntos`;
    - PDF o imagen, máximo 5 MB por archivo; se ven y se descargan;
    - van en la excepción (el comité los ve en su tarjeta), en el comprobante de pago (pestaña Pagos y ventana de
      gestión) y en la pestaña nueva **Documentos** de la ficha (titular, obligación, acuerdo o excepción);
    - cada equipo ve lo que se cargó en él; en producción irán a la nube.
  - **3.2 PDF del acuerdo**:
    - jsPDF 2.5.1 (MIT) incrustado en `src/vendor/`; `construir.py` lo une primero;
    - PDF real con el logo, los colores de marca, el plan de cuotas, la referencia, la cláusula de vigencia y las firmas;
    - si el acuerdo viene de una excepción, se titula "por excepción" y cita la excepción, quién la aprobó y cuándo;
    - al aprobar una excepción se abre el acuerdo con su botón de PDF.
    - De paso: el documento y el PDF usan la regla de vigencia del acuerdo o, si no la tiene, la vigente en Políticas
      (antes decía 2 fijo), y el acuerdo que nace de una excepción guarda su regla.
  - **3.4 Sugerencia de oferta (supuesto por validar)**:
    - en el simulador, según el motivo de no pago y la capacidad de pago del perfil;
    - rango de descuento desde un piso hasta el máximo de la política (nunca más), con el valor y la cuota;
    - si la capacidad no alcanza, pasa a cuotas o a un abono de lo que puede pagar;
    - "No reconoce la deuda" y "Pagó a un tercero" no ofrecen: primero validar;
    - avisa si el mínimo ya supera la atribución del asesor;
    - tabla por motivo editable en Políticas y marcada como supuesto.
  - **3.5 Guiones de llamada**:
    - plegados en "Ingresar gestión", elegidos solos: jurídico, varias obligaciones o general;
    - apertura, perfilamiento, objeciones con su respuesta;
    - lista de cierre ("antes de colgar") en promesas y negociaciones; no bloquea, queda registrada ("cierre 3 de 5");
    - la dirección los crea y edita en Políticas; los de la demo son textos de ejemplo.
  - **3.6 Informes de un clic** (menú de dirección y coordinador):
    - contactabilidad, acuerdos, cartera por motivo de no pago, recaudo contra meta, promesas y excepciones;
    - cada uno con "Ver" y "Excel", y un "Informe completo" con una hoja por informe;
    - el coordinador ve solo su casa; los totales cuadran con Productividad, Acuerdos y el tablero.
  - Pruebas: recorrido de botones de los 5 perfiles (611 clics, 0 errores), 28 tipificaciones (24 guardan, 4 abren el
    simulador), PDF revisado como imagen, informes cruzados contra las otras pantallas y verificación independiente.
  - Hallazgo de los datos de prueba (no corregido, para decidir con Mario): las 541 promesas sembradas no tienen valor
    prometido, así que el informe de promesas muestra $ 0 en "valor prometido" salvo las nuevas.
  - **Verificación independiente**: encontró 2 fallas altas, 5 medias y 7 bajas, todas corregidas salvo la que es una
    decisión de negocio:
    - la sugerencia podía dejar la cuota por encima de la capacidad de pago y aun así decir que cabía;
    - con piso 100 % podía pasar el máximo de la política, y en saldos pequeños dejaba el simulador bloqueado.
      Ahora el plazo se elige con la cuota más alta (la del mínimo descuento, con el residuo); si no cabe, pasa a
      abono, y si el saldo no alcanza para cuotas, a pago total.
      Probado en 1.527 obligaciones con 7 escenarios: 0 casos fuera de regla.
    - la lista de cierre conservaba las marcas al cambiar de guion;
    - el acuerdo ficticio por excepción citaba a una asesora como "comité";
    - un comprobante no válido creaba igual el soporte;
    - avisos contradictorios al adjuntar;
    - letras fuera del alfabeto latino se veían ilegibles en el PDF;
    - un piso vacío se guardaba como 0;
    - los informes no contaban a los coordinadores ni los acuerdos automáticos.
    - Además: recaudo ve el comprobante desde "Soportes por cruzar", el documento en pantalla dice "por excepción" y
      la cláusula del abono ya no habla de cuotas vencidas.
    - **Decisión de Mario** sobre la vigencia: cada acuerdo se rompe con la regla que dice su documento, y el cambio
      en Políticas aplica solo a los acuerdos nuevos.
      - Los acuerdos sin regla propia (los 562 de los datos de demostración) siguen la regla de Políticas, que es la
        que muestra su documento.
      - Probado: un acuerdo con "3 cuotas" en su documento sigue vigente con la regla general en 1; los demás se
        rompen y se recuperan como antes.
      - Al cargar, el estado queda igual que antes del cambio (231 vigentes y 16 incumplidos).
    - Bajas sin corregir: el tipo de archivo se valida por la extensión que informa el navegador, y el guion jurídico
      sale si cualquier obligación del titular está en un estado especial.

- **2026-10-18** · **Fase 5, grupo A** (aprobado por Mario, con supuestos marcados y configurables en Políticas).
  - **5.1 Pago de SMS promo sin acuerdo**: si el pago cubre el valor de la promoción vigente (menos la tolerancia,
    supuesto por defecto $ 0), se crea solo el acuerdo de pago total. Se condona el resto, se cierra la obligación y
    se programa el paz y salvo. El acuerdo queda a nombre de "Sistema", con el crédito para el asesor.
  - **5.2 Pasarela en tránsito**: lo que reporta la pasarela no se aplica hasta confirmar el abono en el banco, por
    lote diario. Se confirma pago por pago: lo que no llegó queda "no llegó al banco", para reclamarlo a la pasarela.
    Lo que está en tránsito no cuenta como recaudo. Días de caída: supuesto de 1 día hábil (ella dijo "mañana a las
    12"). El cierre de mes exige que no quede nada en tránsito.
  - **5.15 Excepciones**:
    - tarjeta "Aprobadas que no se están pagando" en el comité;
    - las reconsideradas vuelven al asesor (aviso en la ficha) para reenviarlas ajustadas, con el saldo actual.
  - **5.10 SMS promo**: carga por archivo CSV (obligación;valor), con vista previa, validaciones (incluido un máximo
    de 90 % de descuento) y plantilla, y botón para extender la vigencia.
  - **5.11 Perfil de pago** del cliente en la ventana de gestión, y **motivos de no pago configurables**.
  - **5.12 Confirmar datos** con el cliente, con fecha.
  - **5.7 Usuarios**:
    - el coordinador crea, activa y desactiva a sus asesores, y la dirección a todos;
    - un desactivado no entra ni recibe cartera, y su historial se conserva;
    - reparto interno de la casa equilibrando el saldo (supuesto: lo que tiene acuerdo vigente se queda con su asesor).
  - **Documento de preguntas para la directora**: `docs/preguntas-directora-2026-10-18.md` (grupo B y supuestos).

  Verificación:
  - recorrido de botones de los 5 perfiles (622 clics, 0 errores) y 28 tipificaciones;
  - la verificación independiente encontró 3 problemas graves y varios menores, todos corregidos y probados antes del
    commit:
    - un CSV con comas de miles condonaba toda la deuda;
    - el acuerdo automático quedaba con fecha del día siguiente;
    - un lote de la pasarela con diferencia no tenía salida;
    - además: tolerancia, pagos a obligaciones ya pagadas (ahora quedan como saldo a favor), campañas superpuestas,
      coordinador desactivado, listas con desactivados, permisos dentro de las funciones.

  Dato de la demo que conviene saber: las excepciones aprobadas del generador no están ligadas a sus acuerdos, y una
  tiene una decisión con fecha futura (28 de octubre). Ya venía así; no se tocó el generador.

- **2026-10-18** · **Fase de correcciones** (aprobada por Mario, sale de la trazabilidad).

  Contradicciones corregidas:
  - **Excepciones**: las del equipo interno (sin coordinador) las decide la dirección.
  - **SMS promo**: solo la dirección y una persona autorizada, que se elige en Políticas.
  - **Capital**: aplicar todo a capital queda marcado como supuesto.
  - **Base maestra**: un pago ya no borra la diferencia con ella.
  - **Cierre de mes**: guarda de verdad la foto, vuelve a validar los puntos y no cierra un mes que no ha terminado.
  - **Paz y salvo**: valida la vigencia de la promoción y queda retenido si no la encuentra.
  - **Vigencia de acuerdos**: con N cuotas vencidas sin pago (N en Políticas, por defecto 2) el acuerdo pasa a
    incumplido. Detalles de la regla:
    - da 5 días de gracia y descuenta los pagos y soportes que ya llegaron y faltan por aplicar;
    - un pago que lo pone al día lo reactiva;
    - cambiar N muestra el efecto y pide confirmación, y lo que rompió la regla se recupera si N sube;
    - el acuerdo roto queda como prioridad para renegociar;
    - el estado dice por qué sigue vigente (pago por aplicar o días de gracia).

  Lista de acuerdos:
  - valor de la cuota mensual;
  - obligación, banco y cédula bajo el titular, y como columnas en el Excel (`soloXl` en tablaX).

  Completado:
  - correo y dirección con tipo y baja con motivo, que pasa al histórico;
  - "promesas hoy" en la jornada;
  - meta de recaudo por casa, guardada por mes: la meta total pasa a ser la suma de las casas, más el ranking de
    casas y la meta en Reparto.

  Propuesta: nueva **Fase 5** con lo no capturado, por priorizar.

  Verificación:
  - recorrido de botones de los 5 perfiles (575 clics, 0 errores; repetido en 3 perfiles después de las correcciones);
  - 28 tipificaciones;
  - la verificación independiente reprodujo el valor de cuota de 562 acuerdos, las metas por casa y las promesas
    sin diferencias. Encontró 11 problemas, todos corregidos y probados. El más grave: la regla de vigencia rompía
    acuerdos que ya tenían el pago recibido por aplicar.

- **2026-10-18** · **Trazabilidad de requisitos** (`docs/trazabilidad-requisitos-2026-10-18.md`).
  - Por qué: Mario preguntó si se estaban integrando con cuidado las tres fuentes (directora, asesora experta de
    otra empresa, asesora independiente). Respuesta honesta: la directora nunca se había cruzado punto por punto.
  - Cómo: tres revisores independientes leyeron cada fuente completa y la contrastaron con el código.
  - Resultado: 147 requisitos en total.
  - Hallazgos:
    - 8 contradicciones verificadas, entre ellas excepciones del equipo interno sin quién las decida, SMS promo que
      cualquier coordinador puede cargar, reglas supuestas escritas como de la directora, un pago que borra la
      diferencia con la base maestra y un cierre de mes que no guarda nada;
    - 18 puntos no capturados, entre ellos el pago de una promo sin acuerdo, la pasarela "en tránsito", el reporte
      a centrales, el cargue por archivo y el valor de la cuota mensual en la lista de acuerdos (pedido de hoy).
  - Se corrigió la documentación (CLAUDE.md separa las reglas de la directora de los supuestos). El código no se
    tocó y espera la aprobación de Mario.

- **2026-10-17** · **Fase 2 de la propuesta de prioridades** (aprobada por Mario): metas, indicadores y seguimiento.
  - **Metas configurables por asesor** (gestiones diarias y recaudo del mes): las editan el coordinador (su casa) y la
    dirección (todas, más la meta diaria general) en Productividad. Se ven en la jornada, en el ranking ("28 % de
    $ 64.676.000") y en el Excel. Sin meta propia, el recaudo es la meta de la casa repartida entre sus asesores.
  - **Indicadores que se abren**: las 5 cifras de la jornada y los indicadores de Productividad abren la lista que
    forma el número, incluidos los clientes que faltan; clic en una fila abre el titular.
  - **Alertas de promesas y agendas**: aviso en la consola y ventana automática cuando llega la hora. Con **bloqueo
    opcional** (lo activa la dirección en Políticas), el asesor no abre otro cliente hasta gestionar lo vencido.
  - **Promesas contra pagos** en la pestaña Pagos de la ficha.
  - **Canal de la gestión** (llamada saliente o entrante, WhatsApp, SMS, correo, visita, chat, videollamada).
  - **Detalle del SMS promo**: qué se le ofreció al cliente y hasta dónde puede ofrecer el cargo según la política.
  - **Cuentas de pago** con el texto listo para copiar y enviar al cliente.
  - **Teléfonos con tipo** y botón "Ya no pertenece" con motivo. La baja queda en el histórico y, si se reactiva, se
    marca como reactivada.

  Verificación:
  - recorrido de botones de los 5 perfiles (515 clics, 0 errores);
  - 28 tipificaciones con clics reales;
  - la verificación independiente reprodujo metas, listas, 540 promesas y alertas sin diferencias, y encontró 12
    problemas que se corrigieron antes del commit. Los más importantes:
    - una promesa o agenda registrada hoy con hora ya pasada se volvía alerta al guardarla;
    - alertas por obligaciones de otro asesor;
    - metas inválidas que alteraban datos;
    - el recaudo del coordinador sin las metas propias;
    - la baja de un teléfono se borraba al reactivarlo.

  Reglas que conviene confirmar con el cliente:
  - la alerta depende de la última gestión del titular (cualquier gestión posterior la apaga);
  - la hora es la real del equipo y la fecha es la de la demo.

- **2026-10-17** · Corregido: **el botón "Pantalla completa" de las tablas no hacía nada** (lo reportó Mario).
  - Causa: la animación de entrada de las tarjetas (`.contenido>*`, `subir … both`) dejaba en la tarjeta un
    transform neutro al terminar. Con eso, la tabla en `position:fixed` quedaba atrapada dentro de la tarjeta y
    recortada: medía 691 × 43 px y la tabla 0 px de alto.
  - Corrección: la animación usa `backwards` (se ve igual) y hay una regla de seguridad (`:has(.tx-full)`) que le quita
    animación y transform a la tarjeta mientras la tabla está ampliada.
  - Probado en los 5 perfiles, con las animaciones terminadas y sin esperarlas: todas las tablas de las pantallas, las
    de las pestañas, las de "Ver datos" (en ventana emergente) y las de la ficha cubren la pantalla y cierran con el
    botón y con Esc. 0 fallas.

- **2026-10-17** · Ventana de gestión: los resultados de contacto directo quedan **agrupados en secciones que se
  expanden y contraen** (Negociación, Confirmación de pago, Seguimiento, Novedad jurídica; una abierta a la vez).
  Lo pidió Mario porque la lista era demasiado larga: la columna pasa de 775 px a 329 px con los grupos cerrados.
  Probado:
  - las 28 tipificaciones con clics reales (estado → grupo → subestado): 24 se guardan y 4 abren el simulador;
  - recorrido de botones del asesor y del coordinador sin errores.

- **2026-10-17** · **Fase 1 de la propuesta de prioridades** (aprobada por Mario): arreglos de la consola y de los
  acuerdos.
  - Correos y direcciones nuevos ya no borran el anterior: quedan como histórico desplegable. El teléfono nuevo se
    valida (7 a 10 dígitos), se guarda solo con dígitos y no se duplica.
  - La gestión guarda el teléfono marcado y la hora de volver a llamar.
  - La ventana de gestión tiene arriba la obligación (preselecciona la del usuario y marca las de otro asesor) y el
    teléfono.
  - Al tipificar una confirmación de pago se carga ahí mismo el soporte, que llega a recaudo como pendiente.
  - "Asesor asignado" dice "Tú" y avisa si hay obligaciones de otros asesores.
  - Tipificaciones nuevas: "Posible negociación" y "Voluntad de pago".
  - La ficha muestra la cuota de cada obligación (la del acuerdo con "N de M", o la original) y el resumen "2
    obligaciones: 1 con acuerdo al día · 1 en mora sin acuerdo". La cuota original es **estimada en la demo**
    (capital y plazo típico del producto a 1,8 % mensual); en producción viene de la base del banco.
  - La lista de acuerdos abre en "Todos", con "Cuotas pagas" ("2 de 12"), "Cuotas vencidas" y estado legible, los de
    cuota caída arriba, y todo eso sale en el Excel.

  Verificación:
  - recorrido de botones de los 5 perfiles sin errores;
  - prueba de las 28 tipificaciones;
  - una verificación independiente reprodujo las cifras (562 acuerdos y 37 titulares, sin diferencias tras las
    correcciones) y encontró 8 problemas que se corrigieron antes del commit: un teléfono podía inyectar código,
    asesor asignado según la primera obligación, cuotas vencidas en 0 en los incumplidos, teléfonos duplicados con
    espacios, hora sin campo propio, valores que se arrastraban entre subestados, cuota de un acuerdo ya pagado y
    textos.

  Sigue pendiente, no se tocó:
  - a 1280 px la tabla de obligaciones ya se desbordaba antes del cambio y ahora se desborda un poco más;
  - 8 acuerdos siguen "vigentes" con 2 o más cuotas caídas (es la regla de vigencia de la fase 3).

- **2026-10-17** · Propuesta de prioridades: los 32 pendientes en 4 fases
  (`docs/propuesta-prioridades-2026-10-17.md`):
  1. arreglos de consola y acuerdos;
  2. metas e indicadores;
  3. documentos, negociación guiada e informes;
  4. lo que necesita reglas del cliente.
  Pendiente de aprobación de Mario.

- **2026-10-17** · Segunda retroalimentación, de una experta independiente en cobranzas (capturas, mensajes y tres
  audios por WhatsApp; los audios se transcribieron en local con faster-whisper, autorizado por Mario). Todo es
  general y quedó en `docs/retroalimentacion-2026-10-17-b.md`: 12 pendientes contrastados con el código. Lo que más
  pesa:
  - ver el avance del acuerdo ("2 de 12", al día o con cuota caída) en la lista y en el Excel;
  - cargar el soporte de pago desde la ventana de gestión: hoy existe, pero solo en la pestaña Pagos;
  - adjuntar documentos de verdad;
  - PDF del acuerdo por excepción;
  - metas en el ranking y en el Excel;
  - jurídico con títulos del Banco Agrario.
  El acuerdo por una sola obligación ya existe, pero no se ve.

- **2026-10-17** · Retroalimentación de una asesora experta en cobranzas (llamada de 29 páginas). Mario aprobó
  separarla así:
  - lo **general** quedó en `docs/retroalimentacion-2026-10-17.md`, con 20 pendientes por priorizar;
  - lo exclusivo de otra empresa va solo en un paquete de arranque para otro equipo de Mario, en
    `publicar/paquete-vantage/` y su zip. Esa carpeta no se versiona.
  - Lo privado de la llamada no quedó en ningún archivo.

  Error confirmado del prototipo: el correo y la dirección nuevos sobrescriben el anterior sin histórico, y la
  gestión no guarda el teléfono marcado.

  Una verificación independiente auditó el paquete:
  - el código construye un HTML idéntico byte a byte al prototipo;
  - se corrigieron puntos que estaban como pendientes y ya existían (jornada con meta 40, pestaña Pagos, etiqueta
    del SMS promo);
  - se marcaron los supuestos;
  - el ejemplo de liquidación de la llamada no cuadra con las reglas dichas, así que queda por validar.

  Por decisión de Mario, del paquete se quitó lo comercial y lo privado de DATAMARK360:
  - el documento de infraestructura (precios, márgenes, costos, facturación);
  - el nombre del cliente y su grabación;
  - el enlace privado y las claves de demostración en los documentos (siguen en el código del prototipo,
    que las necesita);
  - la lista de los otros proyectos.
  Resultado: zip de 29 archivos, verificado desde cero.

- **2026-10-17** · Reglas duras de Mario en CLAUDE.md y skill propio `gestor-cobranzas`. Guardado automático con hooks
  separado por proyecto (decisión de Mario): script propio `.claude\hooks\persistencia_cobranzas.py` y sus reglas en
  `.claude\proyecto.json` (solo conoce cobranzas); `DATAMARK360\.claude\settings.json` solo tiene las tres líneas que
  lo llaman. Primero se armó como motor común y Mario pidió separarlo; el motor común se eliminó. Al terminar un turno no
  deja cerrar si quedó algo sin commit o la memoria o el skill quedaron atrás; antes de compactar hace un commit de
  respaldo y guarda una foto en `.claude\estado\` (no versionada); después de compactar reinyecta el estado.
  **Error encontrado en las pruebas y corregido antes de conectarlo**: la primera versión frenaba a los 4 chats porque
  contaba cualquier comando con "python" o ">" que mencionara la carpeta (por ejemplo, leer el PDF de la directora).
  Ahora solo cuenta Write/Edit dentro de la carpeta o una redirección a un archivo de la carpeta: con los transcripts
  reales solo frena a este chat y 12 casos de prueba dan 0 fallos.

- **2026-10-16** · Revisión de botones: auditoría automática de todos los botones de los cinco perfiles (más de 1.000 clics,
  0 errores, 0 funciones faltantes). Los botones desactivados se ven grises con candado y dicen qué falta; los teléfonos
  pasan a ser botones "Llamar" ("En llamada" mientras corre el cronómetro).

- **2026-10-16** · La gestión se ingresa en una ventana emergente (botón "Ingresar gestión"): estado, subestado, detalle
  e histórico reciente; al guardar vuelve a la ficha. La ficha del cliente se separa en bloques: identificación, saldo,
  datos de contacto, obligaciones e histórico.

- **2026-10-16** · "Registrar gestión" pasa arriba, debajo del titular, con el árbol de decisión en tres columnas:
  contactabilidad (directo, indirecto, localizado, buzón, no contacto) → resultado → detalle. Antes quedaba al final y
  en pantallas medianas se tapaba con la lista. La cartera pasa arriba en pantallas de 1180 px o menos.

- **2026-10-16** · Rediseño por retroalimentación de Mario: el área de trabajo pasa a tema claro (paleta DATAMARK360 para
  fondo blanco; menú y portada siguen oscuros) y nace la **consola de gestión de cobro**: cartera priorizada, titular y
  registro de la gestión en tres pasos con tipificación en botones, llamada con cronómetro y "Guardar y siguiente".
  Menús reorganizados por tarea (Cobranza, Cartera, Recaudo, Configuración). Bandeja y ficha anteriores quedan unificadas en la consola.

- **2026-10-15** · Publicado como Artifact privado de claude.ai (`herramientas/publicar.py` quita el esqueleto HTML; descargas Excel por la capacidad `downloads`). El reinicio de datos ahora confirma dentro de la página porque el visor no muestra `confirm()`.

- **2026-10-15** · Primera versión del prototipo. Estructura `src/` + armador de archivo único, marca DATAMARK360,
  generador de datos ficticios (4 portafolios, 2.320 obligaciones, 6 casas, 23 usuarios), reglas de negocio puras y
  las pantallas de los cinco perfiles. Documentados el modelo de datos SQL y la infraestructura para producción.
