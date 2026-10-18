# Segunda retroalimentación · experta independiente en cobranzas · 2026-10-17

Persona con muchos años en cobranzas y en varios aplicativos. No es de VANTAGE ni de la empresa cliente, así que
**todo aplica al producto en general**. Revisó el prototipo por su cuenta y lo comentó por WhatsApp con capturas,
mensajes y tres audios, transcritos en local con faster-whisper.

Estado: **pendientes por priorizar con Mario.** En cada punto se indica qué hay hoy en el código (revisado el
2026-10-17). Los que repiten algo de la primera revisión (`retroalimentacion-2026-10-17.md`) lo dicen.

Su impresión general: el gestor es "bastante sencillo para el tema de gestor de cobro". Su advertencia: **con todo lo
que se agregue no debe volverse complicado**; debe seguir siendo "fácil, amigable, para el trabajo no desgastante".

## Acuerdos de pago

1. **Ver el avance del acuerdo sin entrar al titular**. En la lista de acuerdos debe verse, sin hacer clic:
   - el valor total y la cantidad de cuotas;
   - **en qué cuota va** ("2 de 12", "0 de 12");
   - si está **al día o con cuota caída**.

   Hoy la tabla (`VISTAS.acuerdos`) muestra modalidad ("12 cuotas"), valor acordado, pagado, próxima cuota y estado.
   No muestra cuotas pagadas de cuántas ni cuotas vencidas.
2. **El Excel descargado tampoco trae cuántas cuotas lleva pagas** ni cuántas debe. Sale de las mismas columnas de la
   tabla, así que se arregla junto con el punto 1.
3. **Regla de vigencia**: si faltan 2 o 3 cuotas, el acuerdo deja de ser viable, salvo que el cliente pague el total
   (sería una excepción interna). Si está vigente es porque está al día. Corrección del 2026-10-18: solo el
   generador de datos marca INCUMPLIDO con 2 o más cuotas vencidas; ninguna regla lo aplica mientras se usa la
   aplicación (hay 8 acuerdos "vigentes" con 2 o más caídas). Cuántas cuotas lo rompen debería ser **configurable
   por política**, con la excepción por pago total.
4. **Cumplidos e incumplidos sin abrir pestaña por pestaña**: el asesor debe ver "de una" el estado de sus acuerdos.
   Corrección del 2026-10-18: la pestaña "Todos" ya existía. Su queja real era tener que abrir cada cliente para
   saber cuántas cuotas debe, y eso lo resolvió la fase 1.8 con el avance y las cuotas vencidas en la lista.
5. **Acuerdo por una sola obligación** en clientes multiproducto: "no siempre el cliente puede pagar todas" (en otro
   aplicativo que usó, el acuerdo se hacía por un solo producto).
   - Hoy **sí se puede**: el simulador y la ventana de gestión tienen un selector de obligación.
   - Pero en la ventana de gestión el selector solo aparece en el paso "Detalle", y ella no lo encontró.
   - Es un problema de **visibilidad**: la obligación se debería elegir arriba, de primero y a la vista.

## Soportes y documentos

6. **Soporte de pago desde la gestión**: cuando el cliente dice que ya pagó pero el pago no aparece, el asesor le pide
   el comprobante y debe poder cargarlo para que quede el registro.
   - Hoy existe "Cargar soporte de pago" en la pestaña **Pagos** de la ficha (plan B, con archivo).
   - Pero las tipificaciones de confirmación de pago (confirma pago total, cuota o abono) no llevan ahí, y ella no lo
     encontró. Hay que **ofrecerlo dentro de la ventana de gestión** al tipificar una confirmación de pago.
7. **Cargar documentos "en cada caso, sí o sí"** para darle seguimiento: excepciones, jurídico, acuerdos. Hoy la
   excepción solo tiene casillas para marcar qué soportes acompañan; no se adjunta nada.
8. **Excepción aprobada → descargar en PDF el acuerdo de pago por excepción.** No existe.

## Estado del crédito

9. **Estado del crédito o sábana de pagos descargable** (opcional, lo marcó ella misma): por cada cuota o abono,
   cuánto fue a capital y cuánto a intereses de mora. Hay clientes que reclaman porque la deuda "no baja tanto".
   - Hoy el prototipo aplica todo el pago a capital, así que primero hay que definir con cada cliente cómo se
     distribuye el pago.
   - Encaja con el punto 3 de la primera revisión (histórico de pagos).

## Metas e indicadores

10. **Meta del mes** de cada asesor y de cada casa de cobranza **en el ranking** de recaudo. Hoy el ranking muestra
    recaudo y gestiones, sin meta.
11. **El Excel de productividad no trae la meta del mes.** Se arregla junto con el punto 10.

## Jurídico

12. **Jurídico se mide distinto**:
    - En proceso judicial se le descuenta al cliente (aunque sean mil pesos), y esos recursos quedan como **títulos
      en el Banco Agrario**.
    - Solo entran a la empresa o a la casa cuando **el abogado los retira**.
    - Es una forma de presión para que los abogados carguen esa información al sistema y la mantengan al día, hasta
      el **desistimiento tácito**.
    - Hoy no existe.

## Pedido nuevo · 2026-10-18

13. **Valor de la cuota mensual en la lista de acuerdos** (y en su Excel): "falta que se vea el valor de la cuota
    mensual que debe pagar el cliente". Hoy solo se ve en la ficha. No estaba capturado antes de este registro.
