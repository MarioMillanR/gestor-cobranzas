# Propuesta de prioridades · 32 pendientes de las dos retroalimentaciones · 2026-10-17

**Estado: fases 1 y 2 APROBADAS y TERMINADAS (2026-10-17); fases 3 y 4 pendientes de aprobación.** No se toca código hasta que Mario apruebe cada fase.

Fuentes:
- **A** = `retroalimentacion-2026-10-17.md` (asesora experta, 20 puntos).
- **B** = `retroalimentacion-2026-10-17-b.md` (experta independiente, 12 puntos).

## Cómo se ordenó

1. **Primero lo que el asesor usa todo el día**, en la consola y en los acuerdos, y que no necesita reglas nuevas del
   cliente.
2. **Riesgo bajo antes que riesgo alto**: cambios que no tocan cifras ni el generador de datos van primero.
3. **Lo que necesita reglas de negocio** (liquidación, gastos, intereses, jurídico) va al final y **no se programa
   sin que el cliente las defina**, para no inventar cifras (regla dura 3).
4. **No volverlo complicado** (principio que pidió la experta B): cada cambio debe quitarle pasos al asesor, no
   agregárselos.

Tamaño relativo: **P** (pequeño), **M** (mediano), **G** (grande).

## Fase 1 · Arreglos de la consola y de los acuerdos (riesgo bajo, alto valor)

| # | Qué | Fuente | Tamaño |
|---|---|---|---|
| 1.1 | **Error del correo y la dirección**: el nuevo se agrega y el anterior queda en el histórico, igual que el teléfono | A7 | P |
| 1.2 | La gestión guarda **el teléfono que se marcó** | A8 | P |
| 1.3 | **Obligación a la vista**: en la ventana de gestión, la obligación se elige arriba y de primero (hoy está escondida en "Detalle") | B5 | P |
| 1.4 | **Soporte de pago desde la gestión**: al tipificar "confirma pago", la misma ventana pide valor, fecha, cuenta y comprobante | B6 | M |
| 1.5 | **"Asignado a" claro** frente al usuario conectado | A5 | P |
| 1.6 | Tipificaciones nuevas en contacto directo: **posible negociación** y **voluntad de pago** | A9 | P |
| 1.7 | **Valor de la cuota** y resumen de obligaciones ("4 obligaciones: 3 al día, 1 en mora") en la ficha | A1, A2 | P |
| 1.8 | **Avance del acuerdo en la lista**: "2 de 12", al día o con cuota caída, y lo mismo en el Excel | B1, B2 | M |
| 1.9 | **Cumplidos e incumplidos de una**: la lista de acuerdos muestra todo con un indicador por estado, sin pestañas obligatorias | B4 | M |

Al terminar la fase: revisión completa de pantallas y botones de los cinco perfiles, verificación independiente
del avance de cuotas (cifras) y republicación del enlace.

## Fase 2 · Metas, indicadores y seguimiento

| # | Qué | Fuente | Tamaño |
|---|---|---|---|
| 2.1 | **Metas configurables** por asesor y por casa (gestiones diarias y recaudo del mes). Se muestran en la jornada, en el ranking y en el Excel | A17, B10, B11 | M |
| 2.2 | **Indicadores que se abren al dar clic** (jornada y tableros) con la lista de clientes, incluidos los que faltan | A18 | M |
| 2.3 | **Alertas de promesas y agendas** al cumplirse la hora, con **bloqueo opcional** por política | A11 | M |
| 2.4 | **Histórico de pagos contra promesas** (pagó / no pagó) en la ficha | A3 | P |
| 2.5 | **Canal de la gestión** y entrante o saliente (se reaprovecha el selector que ya existe en el código) | A10 | P |
| 2.6 | **SMS promo**: al abrir el cliente, detalle de la oferta y tope según el cargo | A14 | P |
| 2.7 | **Cuentas de pago** visibles para enviarlas al cliente | A4 | P |
| 2.8 | **Datos de contacto completos**: tipo (celular, oficina), "ya no pertenece" e histórico | A6 | M |

## Fase 3 · Documentos, negociación guiada e informes

**Hecha el 2026-10-18.** Mario eligió los adjuntos en el navegador (IndexedDB) y el PDF real (jsPDF incrustado). La
3.4 quedó como supuesto configurable en Políticas. Detalle en la bitácora del LEAME.

| # | Qué | Fuente | Tamaño |
|---|---|---|---|
| 3.1 | **Adjuntar documentos de verdad** en excepciones, acuerdos y gestión | B7 | M |
| 3.2 | **PDF del acuerdo por excepción** al aprobarse | B8 | M |
| 3.3 | **Regla de vigencia del acuerdo configurable** (cuántas cuotas vencidas lo rompen) | B3 | P |
| 3.4 | **Perfilamiento por motivo de no pago** con sugerencia de oferta y rango mínimo y máximo | A13 | M |
| 3.5 | **Guiones de llamada** por tipo de cliente, con objeciones y lista de chequeo de cierre | A12 | M |
| 3.6 | **Informes de un clic** para el director | A20 | M |

Decisiones técnicas que Mario debe tomar antes de esta fase (el prototipo es un archivo sin internet):
- **Archivos adjuntos**: el almacenamiento del navegador ya estuvo cerca de su límite. En el prototipo se guardaría el
  archivo en IndexedDB o solo su nombre; en producción, en un almacenamiento en la nube (ver `infraestructura.md`).
- **PDF**: el visor de Artifacts no permite imprimir. Hay tres opciones:
  - incrustar una librería de PDF, que agrega unos 300 KB al archivo;
  - generar un documento HTML descargable;
  - dejarlo para la versión con servidor.

## Fase 4 · Necesitan reglas de negocio del cliente (no se programan sin ellas)

| # | Qué | Fuente | Qué hay que definir primero |
|---|---|---|---|
| 4.1 | **Liquidador de mora** | A15 | Fórmula real: cuotas, intereses de mora, otros conceptos |
| 4.2 | **Gastos de cobranza** por altura de mora | A16 | Porcentajes y a qué saldos aplican |
| 4.3 | **Sábana de pagos** (capital frente a intereses por cuota) | B9 | Cómo se distribuye cada pago; hoy el prototipo aplica todo a capital |
| 4.4 | **Jurídico**: títulos del Banco Agrario, retiro por el abogado, desistimiento tácito | B12 | Flujo real con los abogados y qué cargan |
| 4.5 | **Marcación por lote del asesor** | A19 | Telefonía real; en el prototipo solo se puede simular el recorrido de la lista |

En la versión de la Dra. Liliana (cartera castigada) varias de estas reglas van ligadas a la política de saldos que
ella aún no ha enviado.

## Fase de correcciones (2026-10-18, aprobada y hecha)

Salió de la trazabilidad de las tres fuentes (`trazabilidad-requisitos-2026-10-18.md`):
- **Contradicciones 2 a 8** corregidas:
  - las excepciones del equipo interno van a la dirección;
  - SMS promo solo la dirección y una persona autorizada;
  - aplicar a capital marcado como supuesto;
  - el pago ya no borra la diferencia con la base maestra;
  - el cierre de mes guarda la foto;
  - el paz y salvo valida la vigencia de la promoción;
  - los acuerdos con N cuotas vencidas pasan a incumplido (N por política, por defecto 2).
- **Lista de acuerdos**: valor de la cuota mensual; obligación, banco y cédula bajo el titular y como columnas en el
  Excel.
- **Lo que quedó a medias**:
  - correo y dirección con tipo y baja;
  - promesas del día en la jornada;
  - meta de recaudo por casa (la meta total pasa a ser la suma de las casas) y ranking de casas.

## Fase 5 · No capturado en ningún documento hasta la trazabilidad

**Grupo A hecho el 2026-10-18:** 5.1, 5.2, 5.7, 5.10, 5.11, 5.12 y 5.15 (ver LEAME).
**Grupo B:** necesita las respuestas de la directora (`preguntas-directora-2026-10-18.md`): 5.3, 5.4, 5.6, 5.8, 5.9 y 5.13.
**Grupo C:** versión con servidor: 5.5, 5.14 y 5.16.

| # | Qué | Fuente | Qué hay que definir |
|---|---|---|---|
| 5.1 | **Pago de una promo sin acuerdo creado**: reconocerlo como pago total, condonar, cerrar y programar el paz y salvo. Era su desarrollo clave para bajar el 40 % manual | Directora p27 | Regla de coincidencia (valor exacto, vigencia, obligación) |
| 5.2 | **Pasarela "en tránsito"**: no aplicar hasta ver el abono en el banco, y conciliar el reporte de la pasarela contra el banco | Directora p22 | Corte y tiempo de caída de la pasarela |
| 5.3 | **Cargue por archivo** de portafolio, base maestra (ADA) y asignación | Directora p22 | Estructura de ADA (pendiente de ella) |
| 5.4 | Reporte a centrales de riesgo | Directora p21 | Formato y periodicidad |
| 5.5 | Portal del titular: entrar con la cédula, ver el acuerdo, pagar y pedir el paz y salvo o un certificado | Directora p13, p21 | Va con la versión con servidor |
| 5.6 | Liquidación de las casas: cruzar su reporte de recaudo contra lo identificado y liquidar la comisión | Directora p17 | Fechas de corte y forma de pago |
| 5.7 | Usuarios y permisos: alta y baja de usuarios de las casas, y que la casa asigne su cartera a sus asesores | Directora p19 | Roles de cada casa |
| 5.8 | Recompra y sustitución con flujo (marcar, plazo, dinero devuelto, obligación de reemplazo) | Directora p30 | Contrato con cada banco |
| 5.9 | Política de condonación por mes, con versiones y sus tablas por capital, días de mora y cuotas | Directora p25 | Sus tablas reales |
| 5.10 | SMS promo: cargue por archivo con el valor por obligación y extender la vigencia | Directora p26, p28 | — |
| 5.11 | Perfilamiento antes de ofrecer (capacidad de pago, actividad económica, ingresos adicionales) y **catálogo configurable de motivos de no pago** (temporales, privado de la libertad, pagó a un tercero…) | Asesora experta p12-14, p24-25 | Va con la 3.4 |
| 5.12 | Confirmar los datos con el cliente: marcar un dato como confirmado, con fecha | Asesora experta p6 | — |
| 5.13 | Tipificaciones por probabilidad y las que faltan (no valida titularidad, abandono, ocupado, posible fraude) | Asesora experta p9 | Árbol final con la directora |
| 5.14 | Calidad o calibración de llamadas con rúbrica | Asesora experta p22-24 | Va con telefonía y grabación |
| 5.15 | "Reconsiderado" en las excepciones con flujo para reenviar; cruzar las excepciones aprobadas que nunca se pagan | Directora p24, p31 | — |
| 5.16 | Homologación o API con los aplicativos de las casas; grabación de llamadas; modelos predictivos de valoración y compras | Directora p12, p19, p32 | Fase con servidor y proveedores |

## Cómo se trabaja cada fase

1. Mario aprueba la fase (o la ajusta).
2. Antes de cada cambio se revisa qué puede romper.
3. Se implementa en `src/` y se arma `app/index.html`.
4. Revisión completa de pantallas y botones, más verificación independiente donde haya cifras.
5. Si cambia el generador, se sube `CONFIG.LS_KEY`.
6. LEAME, CLAUDE.md, memoria y skill al día, commit y republicación del enlace.

## Fase 6 · Lo que ofrece la competencia (propuesta, sin aprobar)

Sale del análisis de Moonflow (`docs/competencia-moonflow-2026-10-18.md`). No se programa sin la aprobación de Mario.
Decisión de Mario (2026-10-18): queda como tarea al final; lo que encaje se mete poco a poco en los ciclos de trabajo.

| # | Qué | Prototipo | Servidor |
|---|---|---|---|
| 6.1 | Envío por WhatsApp, SMS y correo desde la ficha, con plantillas variables y registro de entrega | Simulado | Proveedor real |
| 6.2 | Estrategias por segmento con secuencias de toques y disparadores | Configurable y simulado | Procesos programados |
| 6.3 | Bandeja de conversaciones por titular | Maqueta | Proveedor real |
| 6.4 | Asistente de IA para el asesor (resumen, respuesta sugerida, borrador) | Maqueta con reglas | Proveedor de IA |
| 6.5 | Agente de IA que negocia dentro de la política | — | Fase posterior |
| 6.6 | Portal del deudor (es la 5.5) | Maqueta | Real |
| 6.7 | Página de seguridad y cumplimiento para la propuesta | Documento | — |
