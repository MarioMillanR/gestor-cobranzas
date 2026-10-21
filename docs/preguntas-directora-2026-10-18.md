# Preguntas para la Dra. Liliana · aplicativo de cobranza

**Para qué es:** confirmar lo que entendimos de nuestra conversación del 14 de octubre, corregir lo que supusimos
para poder armar la versión de prueba y definir lo que falta. Con sus respuestas seguimos construyendo sin parar.
Las páginas (p) son de la transcripción de esa conversación. Donde hay casillas, basta marcar o dar un número.

## Lo que ya entendimos (y ya está en la versión de prueba)

Por favor confírmelo o corríjalo de una vez:

1. Una sola plataforma con un perfil para cada cargo: dirección, casas de cobranza, asesores y recaudo (p18, p30).
2. Auditoría de saldos desde la compra original: comprado − pagos − condonado debe dar el saldo de la base maestra (p16).
3. Gestión con árbol: contactabilidad → resultado → detalle. Con tercero, nombre y parentesco obligatorios (p31-32).
4. Excepciones radicadas en la plataforma, con soportes: en estudio, aprobada, negada o reconsiderada (p25, p31).
5. SMS promo: si el titular paga el valor de la campaña vigente, el acuerdo pasa sin la tabla de política (p26).
6. Recaudo: plan A por pasarela con la referencia del acuerdo; plan B, soporte cruzado con el extracto. Primero la
   cuenta, después el saldo del cliente (p17, p21-22).
7. Paz y salvo automático a los 3 días, con una revisión previa de la tipificación (p28).
8. Insolvencia, liquidación, PQR, recompra y sustitución sacan al titular de las llamadas (p30-31).

## A. Lo que supusimos y usted debe confirmar o corregir

1. **Atribuciones de descuento.** Usted contó: asesor 10 %, gerente de cartera "hasta el 60" y lo demás era suyo
   (p25). Hoy la versión de prueba usa asesor 15 % y coordinador 35 %. En la empresa nueva:
   - Asesor interno: ___ %. ¿Sobre qué: el saldo, el capital o la deuda total?
   - Por encima del asesor interno decide usted directo ("estoy yo directa con todo", p26). ¿Correcto? ☐ Sí ☐ No
   - Casas externas (p25-26): asesor de casa ___ %, coordinador de casa ___ %. ¿Lo que pase de ahí llega a usted?
2. **Reparto de cada mes** (p19). Supusimos: insolvencias a la casa jurídica; saldos mayores de $ 30.000.000 al
   equipo interno; si hay acuerdo vigente, se queda con quien lo logró; el resto según la participación de cada casa.
   ¿Es así? ¿Qué cambiaría?
3. **Cruce del soporte con el extracto.** Aceptamos hasta 3 días de diferencia entre la fecha del soporte y la del
   banco, con el valor exacto. ¿Cuántos días acepta? ¿Acepta alguna diferencia de valor (por ejemplo, costos bancarios)?
4. **Cómo se aplica el pago.** Usted dijo que hoy va todo a capital, pero que hay que causar interés corriente y
   calcular los días de mora (p24). ¿En qué orden se aplica? ☐ Primero mora, luego interés, luego capital
   ☐ Todo a capital ☐ Otro: ___. ¿Con qué tasa se causa el interés? ¿Se causa a todas las carteras o solo a algunas?
5. **Cuándo se cae un acuerdo.** Supusimos que se rompe con 2 cuotas vencidas, dando 5 días de gracia a cada una.
   ¿Cuántas cuotas y cuántos días? ¿Un acuerdo caído se puede recuperar si el titular se pone al día?
6. **Quién carga los SMS promo.** Usted pidió que solo usted y una persona más (p26). ¿Qué cargo tiene esa persona?
   ¿Puede cargar campañas para la cartera de todas las casas, o cada casa solo sobre la suya? ¿Hay un tope de descuento?
   (Hoy, por decisión provisional de Mario del 2026-10-18, esa persona carga campañas para toda la empresa.)

## B. Pago de una promo sin acuerdo creado (su "último desarrollo", p27-28)

El caso: el titular recibe el SMS, paga los $ 500.000 y nadie le creó el acuerdo. Usted quiere que el sistema
reconozca el pago total, "condone todos los saldos" y programe el paz y salvo (p28).

1. ¿Qué diferencia de valor acepta? ☐ Solo el valor exacto ☐ Hasta $ ___ menos ☐ Hasta ___ % menos
2. Si paga después de la fecha de la promo: ☐ queda como abono ☐ se acepta si son ___ días ☐ lo decide alguien
3. ¿Se cierra solo o lo revisa alguien antes del paz y salvo? ¿Quién? Si el titular tiene varias obligaciones,
   ¿a cuál se aplica?

## C. Pasarela de pagos

Usted contó que la plata se ve al día siguiente hacia el mediodía y que no se aplica hasta verla en la cuenta (p22).

1. ¿Con qué pasarela va a trabajar la empresa nueva? ¿Ya está contratada?
2. ¿A qué horas son sus cortes y cuántos días tarda en caer el dinero?
3. Si la pasarela reporta un pago y el banco no lo muestra: ¿cuántos días se espera antes de avisar? ¿Quién lo
   reclama? ¿El titular ve su pago como "en camino" mientras tanto?

## D. Cargue de información

1. **Base maestra (ADA)** (p11, p17): ¿qué columnas trae? Necesitamos al menos cédula, obligación, banco, compra,
   capital comprado, saldo, fecha de mora y cuota original. ¿Faltan o sobran? ¿Cada cuánto se actualiza?
2. **Asignación a casas:** ¿en qué archivo y con qué columnas se envía? ¿Cada mes, al abrir el mes?
3. **Extracto bancario:** ¿de qué bancos y en qué formato los descargan? ¿Diario?
4. **SMS con valores** (p26): ¿qué trae el archivo? (cédula, obligación, valor, fecha límite…)

## E. Liquidación de las casas de cobranza

Usted dio el ejemplo de 50 millones recaudados, de los que la casa se queda con el 30 % (p17).

1. ¿Cuándo se corta? ☐ Fin de mes ☐ Quincenal ☐ Otro: ___. ¿En qué formato reporta cada casa su recaudo?
2. ¿La comisión es igual para todas las casas, o cambia por casa, por cartera o por días de mora?
3. ¿Se paga sobre lo que entró al banco o sobre lo que la casa reporta? ¿Qué pasa con un pago que dos casas reclaman?

## F. Recompra y sustitución (p30-31)

1. ¿Con qué bancos aplica cada una? ¿Cuántos días hay para pedirla después de la compra?
2. En la recompra, ¿cómo se registra el dinero que devuelve el banco? En la sustitución, ¿la obligación nueva llega
   con las mismas condiciones y a quién se asigna?

## G. Política de condonación (p25)

Usted dejó tablas por capital, por días de mora y por cuotas, que prendía o apagaba cada mes.

1. ¿Cuántas tablas va a tener aquí? ¿Nos comparte las que va a usar? (los rangos y el descuento de cada uno)
2. ¿Cambian cada mes? ¿Hay que guardar cuál estaba vigente cuando se hizo cada acuerdo?

## H. Reporte a centrales de riesgo (p21)

1. ¿A qué central reportan? ¿Cada cuánto y en qué formato?
2. ¿Quién lo hace hoy? ¿Qué debe generar el aplicativo: el archivo completo o solo las novedades (pagos, paz y salvos)?

## I. Tipificaciones y motivos de no pago

1. Le llevamos impreso el árbol actual (contacto directo, indirecto, localizado, buzón, no contacto, y sus
   resultados). ¿Qué quita, agrega o renombra? Por ejemplo: "no valida titularidad", "ocupado", "posible fraude".
2. ¿Qué motivos de no pago usan hoy? (por ejemplo: desempleo, enfermedad, no reconoce la deuda, pagó a un tercero)

## J. Perfiles y usuarios

1. ¿Qué cargos habrá? ☐ Gerente general ☐ Directora ☐ Coordinadores ☐ Asesores internos ☐ Back office o recaudo
   ☐ Casas (coordinador y asesores) ☐ Otro: ___
2. ¿Qué ve y qué puede hacer cada uno? Por ejemplo: ¿el gerente general solo consulta tableros?
3. ¿La casa asigna su cartera a sus asesores dentro del aplicativo (p19)? ¿Quién crea y da de baja usuarios?

## Después de la reunión: lo que necesitamos que nos envíe

Con datos cambiados o tapados (sin nombres ni cédulas reales):

- [ ] Una muestra de la base maestra ADA (unas 20 filas con todas sus columnas).
- [ ] Un extracto bancario de ejemplo de cada banco.
- [ ] Un reporte de recaudo de una casa de cobranza y un archivo de asignación.
- [ ] Las tablas de condonación que va a usar.
- [ ] Un archivo de SMS promo con valores.
- [ ] Si lo tiene: el formato del reporte a centrales y la lista de motivos de no pago.

## D. Preguntas sobre la base de gestión (bloques 1 a 4, agregadas el 2026-10-21)

Salen de la muestra de su base (estructura, sin datos de personas). Hoy funcionan como supuestos en el prototipo.

1. **Franjas**: la muestra trae las franjas 9 y 10 de días de mora y las 10 y 11 de saldo. ¿Cuáles son los cortes
   de las franjas más bajas?
2. **Intereses**: ¿los pagos se aplican primero a intereses, seguros y otros conceptos, o a capital?
3. **Etapas del proceso judicial**: la muestra trae "Postjurliquida", "Aprobacionliqui", "Terminado" y
   "Terminadotacito". ¿Cuál es el catálogo completo de etapas?
4. **Juzgado**: ¿el tipo de juzgado se define por la cuantía? ¿Con qué cortes?
5. **¿Quién registra?** ¿Quién registra las actuaciones judiciales (asesor, coordinador, jurídica)? ¿Quién actualiza
   la cesión y las centrales? Hoy lo hacen la dirección y el coordinador.
6. **"¿Se puede reportar?"**: en su muestra vale Sí solo cuando hay autorización de reporte y notificación, con mora de
   menos de 8 años. ¿Esa es la regla? ¿Significa "se puede hacer un reporte nuevo"? En la muestra hay obligaciones
   reportadas que dicen No.
7. **Plazo de 8 años**: ¿se cuenta desde la fecha de castigo o desde el inicio de la mora?
8. **Fechas de corte**: ¿qué son las columnas con fechas en el encabezado (casa asignada por corte)? ¿Por qué hay
   cortes en 2027?

## E. Preguntas sobre la descarga y el cargue de la base (agregadas el 2026-10-21)

1. **¿Quién descarga y carga la base?** Hoy solo la dirección. ¿También el administrador o alguien de operaciones?
2. **¿Qué se puede cambiar con un cargue?** Hoy se aplican contacto, cesión y centrales, pagaré y proceso judicial.
   Saldos, pagos, estados y asignación solo se informan, porque el aplicativo lleva esas cuentas. ¿Está bien así?
3. **Celdas vacías**: hoy una celda vacía no borra el dato del aplicativo. ¿Hay casos en que el archivo debe borrar
   un dato?
4. **Cruce**: ¿el No. Operación es único en toda su cartera, o puede repetirse entre bancos?
5. **Fotos por fecha de corte**: ¿cada cuánto toman la foto de la casa asignada? ¿Al cierre de cada mes?
6. **Valores que no vienen en la muestra**: ¿cómo escriben el estado de una obligación pagada o devuelta, el tipo de
   pago del acuerdo y el tipo de cliente multiproducto o multibanco?
7. **"Altura Cuota Acuerdo"**: ¿es el número de cuotas pagadas o el valor de la cuota?
8. **Columnas que aún no se guardan** (crédito migrado, compra de datos, venta, detalle de insolvencia y de PQR,
   condiciones del crédito): ¿cuáles son prioritarias?
