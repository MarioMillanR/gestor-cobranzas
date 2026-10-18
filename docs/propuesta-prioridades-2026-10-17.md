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

## Cómo se trabaja cada fase

1. Mario aprueba la fase (o la ajusta).
2. Antes de cada cambio se revisa qué puede romper.
3. Se implementa en `src/` y se arma `app/index.html`.
4. Revisión completa de pantallas y botones, más verificación independiente donde haya cifras.
5. Si cambia el generador, se sube `CONFIG.LS_KEY`.
6. LEAME, CLAUDE.md, memoria y skill al día, commit y republicación del enlace.
