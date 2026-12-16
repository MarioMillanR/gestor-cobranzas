# Retroalimentación del cliente · 14/12/2026 · primera versión con la cartera real

Reunión virtual de 2 h 05 min. Por el cliente asistieron dos personas. Por
DATAMARK360, Mario y Johanna. Se recorrieron el módulo del asesor, el de dirección y el de recaudo, en la instancia
real con la base completa.

Insumo (fuera de git): `01_insumo/08_retroalimentaciones/02_cliente/2026-12-14/`
- video;
- transcripción en PDF y su texto;
- `transcripcion_completa_audio_20261214.txt`, transcripción local con faster-whisper;
- `fotogramas/`, 501 fotogramas, uno cada 15 s: `f_N` ≈ minuto (N−1)×15 s.

**Límite del insumo.** La grabación solo trae la voz de Mario. La voz del cliente no quedó en el audio: en los tramos
donde habla solo hay ruido, a −36 dB. Por eso lo que pidió el cliente se reconstruye con las respuestas de Mario
("me llevo eso") y con los fotogramas. Entre los minutos 30 y 41 el cliente compartió su Excel de aplicación de pagos.
Todo lo que sigue debe confirmarlo Mario.

Acta para el cliente: en el proyecto aparte `DATAMARK360/ACTAS/Cobranzas_Soluciona/Acta_01_2026-12-14_retroalimentacion/`, generada con
`DATAMARK360/ACTAS/herramientas/generar_acta.py` (proyecto aparte de actas).

## Compromisos de DATAMARK360 (tablero r1317–r1339)

| # | Qué | Minuto | Fotograma | Tablero |
|---|---|---|---|---|
| D1 | Saldo total = capital + intereses corrientes + mora + seguros + otros conceptos del ADA, desglosado; negociación sobre el total | 6:00–10:30 | f_0025–f_0042 | r1318 |
| D2 | Modelo para liquidar intereses moratorios y gastos (administración y cobranza), con explicación técnica para validación jurídica | 9:50 | f_0040 | r1319 |
| D3 | Saldos capitales negativos pequeños, obligaciones sin fecha de mora y obligaciones en $0 que siguen sumando días de mora | 2:49, 3:25, 10:36 | f_0012, f_0014, f_0043 | r1320 |
| D4 | "Otros conceptos" del titular revisado contra el ADA (posible error de cargue) | 14:20–15:30 | f_0058–f_0063 | r1321 |
| D5 | Fallecidos con saldo $0, saldo capital inicial y actual, franjas de mora del cliente | 1:31–1:36 | f_0365–f_0385 | r1322 |
| D6 | Pago sin acuerdo con varias obligaciones: reparto proporcional al saldo capital (Excel del cliente: 41 % / 59 %) | 28:31, 38–41 | f_0115, f_0153–f_0165 | r1323 |
| D7 | Simulador: negociar sobre una, dos o todas las obligaciones | 51:43 | f_0208 | r1324 |
| D8 | Cuentas de pago por convenio, atadas al tipo de obligación; el asesor ve solo la suya | 44:30–46:50, 1:04:02 | f_0179–f_0188, f_0257 | r1325 |
| D9 | Conciliación con los formatos reales (archivo CUENTAS) y caso de pagos sin comprobante | 1:44–1:47 | f_0417–f_0429 | r1317 |
| D10 | Cargue masivo de usuarios desde Excel, con usuario automático inicial.apellido | 19:42, 1:51:46 | f_0079, f_0448 | r1326 |
| D11 | Instructivo en video dentro del aplicativo (arranque de usuarios el 21/12) | 20:40 | f_0083 | r1327 |
| D12 | Asignación interna y externa: la casa no ve la gestión interna; el equipo interno sí ve la de la casa | 1:41–1:43 | f_0405–f_0413 | r1328 |
| D13 | Cargues masivos: cesión y centrales, pagaré y garantías, datos de contacto (solo lo nuevo) | 17:11, 44:13 | f_0069, f_0177 | r1329 |
| D14 | Teléfono autorizado / no autorizado para llamar | 42:00 | f_0169 | r1330 |
| D15 | Filtro rápido por entidad y los filtros que defina el cliente | 4:19, 5:19 | f_0018, f_0022 | r1331 |
| D16 | Ajustes y reversiones de pagos, solo para cargos autorizados | 29:34, 32:03 | f_0119, f_0129 | r1332 |
| D17 | Bandeja de recaudo con los pagos que reclaman los asesores | 1:57:11 | f_0469 | r1333 |
| D18 | Proyección de cierre en el dashboard del asesor | 1:20:37 | f_0323 | r1334 |
| D19 | Quitar "perfil de pago" en las novedades jurídicas; perfil jurídico que actualiza insolvencias | 1:26:35 | f_0347 | r1335 |
| D20 | Acuerdo con la marca y el texto del cliente, con firma electrónica | 1:00:52 | f_0244 | r1336 |
| D21 | Reparto y asignación más pulidos | 1:43:27 | f_0414 | r1337 |
| D22 | Alertas de auditoría a quien defina el cliente | 1:53:29 | f_0454 | r1338 |
| D23 | Explorar consulta en ADRES (comité) | 1:50:45 | f_0444 | r1339 |
| D24 | Explorar el análisis de la llamada con IA (futuro) | 1:10:44 | f_0283 | r1339 |

## Compromisos del cliente (tablero r1340)

| # | Qué |
|---|---|
| S1 | Regla de intereses, mora y gastos, o validar D2 |
| S2 | ADA de apertura certificado, cargado por el cliente, antes del 2/01/2027 |
| S3 | Lista de convenios de recaudo por tipo de obligación |
| S4 | Base de usuarios en Excel y lista definitiva de casas |
| S5 | Documentación de la API de su plataforma de telefonía |
| S6 | Manual de marca, borrador del acuerdo y correo remitente |
| S7 | Políticas de cuotas: máximo de cuotas, descuento en cuotas, atribución por cargo, renegociación |
| S8 | Cómo se aplican las promesas o abonos |
| S9 | Personas del comité y quién recibe las alertas |
| S10 | Filtros rápidos útiles para los asesores |
| S11 | Qué ve el perfil de recaudo en su tablero |
| S12 | Clasificación de teléfonos autorizados |
| S13 | Bloque "perfil de pago" al negociar, y dónde se ingresan los datos nuevos |
| S14 | Si las canceladas se rechazan al asignar; su tablero actual para comparar cifras |

## Acuerdos

- Reunión todos los lunes a la misma hora; la próxima es el 21/12.
- Desde el 21/12 los usuarios entran a prueba solo con el instructivo en video.
- Entre el 2 y el 6 de enero de 2027 empieza la operación en firme, con el último ADA certificado.
- Primero el mínimo viable y después mejoras mensuales; la meta es estar cerca del 100 % en febrero.
- La aplicación de pagos se valida en tres niveles: el sistema, la persona de recaudo y la dirección.
