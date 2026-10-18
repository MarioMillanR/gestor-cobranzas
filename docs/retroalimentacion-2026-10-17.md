# Retroalimentación de una asesora experta en cobranzas · 2026-10-17

Revisó el prototipo con Mario en una llamada. Aquí está **solo lo que aplica al producto en general**, es decir, al
Gestor de Cobranzas DATAMARK360 y a la versión de la Dra. Liliana. Lo específico de otra empresa va en un documento
aparte, fuera de este repositorio (separación aprobada por Mario el 2026-10-17).

Estado: **actualizado el 2026-10-18.** Las fases 1 y 2 ya resolvieron los puntos 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 14,
17 y 18 (el 6 queda parcial: el teléfono tiene tipo y baja, el correo y la dirección todavía no). El estado vivo de
cada punto está en `docs/trazabilidad-requisitos-2026-10-18.md`. Las descripciones de abajo son las del 2026-10-17.

## Ficha del cliente y obligaciones

1. **Varias obligaciones**: decirle al asesor cuántas tiene el titular, cuántas al día, cuántas en mora y cuál
   motiva la llamada ("tiene 4 obligaciones, 3 al día y 1 en mora"). En cartera castigada casi todas están en mora,
   pero el titular multiproducto o multibanco sí existe.
2. **Valor de la cuota** en la tabla de obligaciones (hoy hay número, capital y saldo total).
3. **Histórico de pagos** del titular, comparado con lo que prometió (pagó / no pagó). Existe la pestaña "Pagos" en
   la ficha; falta cruzarla con las promesas.
4. **Cuentas de pago** visibles para enviarle al cliente dónde consignar.
5. **"Asignado a" claro**: se confundió al ver el nombre de la asesora asignada y pensar que era el usuario conectado.

## Datos de contacto

6. Agregar **teléfonos, correos y direcciones** con su tipo (celular, oficina, residencia), marcar los que ya no
   sirven ("el número ya no le pertenece") y guardar el **histórico**. Así funciona un aplicativo de cobranza que ella
   usa hoy.
7. **Error confirmado** (`src/08-consola.js`, `guardarGestionConsola`): un correo o una dirección nuevos
   **sobrescriben** el anterior sin dejar histórico; el teléfono sí se agrega.
8. La gestión debe quedar asociada al **teléfono que se marcó**. Hoy no pasa: "Llamar" arranca el cronómetro, pero
   la gestión solo guarda la duración, no el número (`guardarGestionConsola`). En el aplicativo que ella usa se
   elige el teléfono y la gestión queda con ese número.

## Gestión y tipificación

9. **Contacto directo**: agregar "posible negociación" y "voluntad de pago" ("volver a llamar" ya existe).
10. **Canal** de la gestión (llamada, WhatsApp, visita, chat, videollamada) y **entrante o saliente**. Hoy lo que se
    guarda desde la consola queda siempre como "Llamada saliente". Las gestiones generadas y las que crean la
    negociación o la excepción no tienen canal. En `06-vistas-gestion.js` hay un selector de canal de la vista vieja
    (saliente, entrante, WhatsApp, SMS, correo, visita), que hoy no se usa y se puede reaprovechar.
11. **Alertas de promesas y agendas**: aviso emergente cuando se cumple la hora y, si se configura, **bloqueo**: no
    deja buscar otro cliente hasta gestionar la promesa del día (así funcionaba en una financiera donde trabajó).
12. **Guiones de llamada** en una pestaña, varios según el tipo de cliente (por ejemplo, insolventes) o el
    dueño de la cartera: apertura, perfilamiento, manejo de objeciones por tipo y **reglas de cierre como lista de
    chequeo** (por ejemplo, que el asesor confirme valor, fecha y medio de pago antes de colgar). Ayuda mucho a los
    asesores nuevos. Cada cliente del aplicativo carga sus propios guiones.
13. **Perfilamiento por motivo de no pago**: no se ofrece igual a un embargado que a quien tuvo un problema temporal
    (vacaciones, incapacidad, reducción de ingreso). El sistema debe sugerir **qué ofrecer y un rango mínimo y
    máximo**.
14. **SMS promo**: al abrir el cliente, ver qué se le ofreció por SMS y hasta dónde se puede ofrecer según el cargo
    (encaja con las atribuciones que ya pidió la Dra. Liliana). Hoy la ficha ya muestra la etiqueta "SMS promo:
    paga $X hasta…"; falta el detalle de la oferta y el tope por cargo al abrir el cliente.

## Liquidación

15. **Liquidador de mora**: cuotas pendientes, cuánto suman, desde qué mes está en mora, intereses y gastos de
    cobranza, para explicárselo sencillo al cliente sin preparar la llamada a mano.
16. **Gastos de cobranza** configurables por altura de mora.

## Productividad e indicadores

17. **Productividad diaria del asesor**: meta del día (ejemplo: 60 gestiones), cuántas lleva, cuántos contactados,
    cuántas promesas y acuerdos. Ya existe la franja de la jornada en la consola (`jornada()`): gestiones de hoy
    contra una meta **fija de 40**, contactos directos, acuerdos, recaudo y prioridades pendientes. Falta la meta
    configurable y las promesas.
18. **Indicadores que se abren al dar clic** (los de la franja de la jornada y los tableros): "17/40 gestiones",
    "contactos directos 29", acuerdos → lista de
    clientes (incluidos los que faltan por gestionar). Lo mismo en todos los tableros.
19. **Marcación por lote del propio asesor** (predictivo autónomo): arma su lista (por ejemplo, los no contactados)
    y el sistema la va marcando. La meta del sector es de 60 a 70 llamadas diarias por asesor.
20. **Informes de un clic para el director**: cuántos contactados, cuántos con acuerdo, por motivo de no pago, etc.
