# Acuerdos de pago y aplicación de pagos · requerimiento de Mario (2026-10-22)

Insumo: lo que pidió Mario por voz el 2026-10-22 y cinco fotos de pantallas del sistema de cobranza de una empresa
del sector, que están en `Videos Insumo Retroalimentacion/` (ignorada por git). Las fotos traen datos reales de personas.
**Aquí va solo la estructura.** Ningún nombre, documento, correo ni la empresa.

Estado: **entendido y registrado; no se ha programado nada.** Falta la propuesta y la aprobación de Mario.

## 1. Decisiones de Mario sobre las dudas de la verificación

1. **Pago en tránsito o que no llegó al banco:** no cuenta como promesa cumplida.
   - La promesa queda en un estado nuevo: **"Pendiente de confirmación"**.
   - No cuenta en el recaudo.
2. **Excel de tablas con total propio (valor de los créditos):**
   - Se agrega la fila Total al Excel.
   - La fila lleva la aclaración de que el total no repite obligaciones gestionadas en varias tipificaciones.
3. **Documento de identidad:** el número queda normal. El tipo (cédula, cédula de extranjería, pasaporte) va en
   **una columna aparte**, nunca dentro del número.

## 2. Acuerdos de pago

### Lo que mostraron las pantallas (estructura)

- **Nuevo acuerdo multicartera:** un acuerdo puede cubrir varias obligaciones del mismo titular.
- **Arriba, la deuda original por componente:** capital, interés corriente, interés de mora y total.
- **Dos formas de calcular:**
  - **Por descuento directo:** un descuento en pesos por cada componente (capital, interés corriente, interés de
    mora), con su equivalente en porcentaje.
  - **Por valor propuesto:** el valor que se cobra de cada componente.
- **Resumen del acuerdo:**
  - Totales: total original, total capital, descuento de capital en pesos y porcentaje, y total de descuentos con el
    desglose por componente.
  - Valor total a pagar.
  - Fecha inicial, número de cuotas, teléfono y correo.
  - Botón "Calcular plan de pagos" y botón "Confirmar y crear acuerdo".
  - Nota: al guardar se genera la tabla de amortización.
- **Documento del acuerdo:** código y versión del formato; texto con el titular, el documento, el asesor y la fecha
  límite; botones "Enviar acuerdo por correo" y "Descargar PDF".
- **Detalle por obligación:**
  - Banco de origen, número, saldo capital, interés corriente, interés moratorio y saldo total.
  - Porcentaje de descuento por cada componente y valor a pagar.
  - Fila de totales.
- **Cuotas:** fecha (editable), valor y estado (Pendiente).
- **Aprobación y acciones:** estado con color (rojo denegado, verde aprobado).
- **Correo de trámite de excepción a los aprobadores:**
  - Quién lo creó y el motivo (ej.: "descuento de X % a N cuotas requiere autorización de alta gerencia").
  - Consecutivo, titular, documento, obligaciones, número de cuotas, fecha inicial y estado del trámite.
  - Resumen de los trámites del titular.
  - Soportes adjuntos (consultas en bases públicas como ADRES, RUES, Supernotariado y RUNT).
  - Botón "Revisar y gestionar acuerdo".

### Lo que pidió Mario

- **Correo al cliente:** el acuerdo le llega directamente al correo.
- **Atribuciones:** si el descuento supera la del asesor, el acuerdo va al coordinador o al director, según el
  porcentaje.
- **Alerta para quien aprueba:** el coordinador y el director ven en su dashboard o ambiente los acuerdos pendientes
  de aprobar.
- **El asesor ve sus acuerdos pendientes de autorización**, para poder insistir en que se los aprueben.
- **Aviso de aprobación al asesor:** cuando dirección o coordinación aprueba, se le avisa, y él mismo dispara el envío
  del acuerdo autorizado al cliente.

### Lo que ya existe en el prototipo

- Simulador con política y atribuciones, y comité de excepciones (aprobar, negar, reconsiderar) con soportes.
- Documento y PDF del acuerdo, y correo simulado.
- Excepciones aprobadas sin pago.

### Lo que falta o hay que revisar

- Descuento por componente (capital, interés corriente, interés de mora). Hoy todo se aplica a capital (supuesto).
- Acuerdo de varias obligaciones en uno solo (multicartera).
- Cálculo por valor propuesto.
- Fechas de cuota editables.
- Bandeja y alertas de "pendientes de aprobar" (aprobadores) y "pendientes de autorización" (asesor).
- Aviso al asesor cuando se aprueba, y envío del acuerdo por el asesor.
- Correo de trámite con el formato de la foto.

## 3. Aplicación de pagos

### Lo que pidió Mario

- **Cruce con el extracto:** un pago cargado (comprobante del cliente o soporte del asesor) se verifica contra el
  recaudo.
- **Recaudo de los bancos:** llega como **CSV de extractos bancarios** (Bancolombia, BBVA; Mario enviará la
  estructura).
- **Validación automática:**
  - Confirma que el pago está en el extracto y que los datos coinciden, no solo el valor: dos pagos de $ 500.000
    pueden ser de clientes distintos.
  - Para eso hay que integrar inteligencia artificial que lea el comprobante y los movimientos del CSV y decida.
- **Aplicación al confirmar:**
  - Marca el pago como aplicado.
  - Afecta de inmediato los saldos (capital y demás componentes).
  - Actualiza el historial de pagos.
- **Pagos sin cruzar:**
  - La persona de cartera que aplica pagos ve los no aplicados para revisarlos.
  - Si la IA no logra cruzar un pago cargado por el asesor, se le avisa al asesor.
- **Por qué importa:** hoy la empresa necesita muchas personas aplicando y verificando pagos.

### Lo que ya existe en el prototipo

- Conciliación con cruce automático soporte ↔ extracto: tolerancia de ±3 días (supuesto) y extracto simulado.
- Sin identificar con identificación manual, por aplicar, pasarela en tránsito y cierre de mes.
- `aplicarPago` descuenta del saldo (a capital) y actualiza las cuotas del acuerdo.

### Lo que falta

- **Cargue del CSV real de cada banco:** formatos por banco, pendiente de que Mario envíe la estructura.
- **Lectura del comprobante con IA:** imagen o PDF, extrayendo fecha, valor, referencia, banco y pagador.
- **Motor de cruce** con nivel de confianza y explicación.
- **Aplicación por componente** (interés de mora, interés corriente, capital: orden por definir).
- **Avisos:** al asesor (pago suyo sin aplicar) y a cartera (bandeja de pagos sin cruzar).

### Preguntas abiertas (antes de proponer)

- Orden de imputación del pago: ¿mora, corriente y después capital, o lo define el acuerdo?
- Estructura de los CSV de cada banco (la envía Mario).
- La IA necesita conexión a un servicio de inteligencia artificial. En la demo, que hoy funciona sin internet, habría
  que simularla o usar la que ofrece el visor. En producción, una API. Decisión de Mario.

## 4. Archivos que se cargan (complemento de Mario, 2026-10-22)

- **Formatos flexibles:** todo cargue debe aceptar varios formatos, generalmente CSV o Excel. Aplica a los extractos de
  pagos y a los demás archivos.
- **Cargue de cartera:**
  - **Primera etapa, sembrar la cartera:** el cliente entrega el archivo de cartera completo, con su estructura, y esos
    son los datos que se suben y se muestran. Desde ahí, aplicar un pago afecta esos datos.
  - **Cartera nueva:** llega con la misma estructura y se sube con un cargue normal. Agrega obligaciones y titulares
    nuevos.
  - Hoy el cargue de la base maestra (09) solo aplica novedades a obligaciones que ya existen, cruzando por
    No. Operación. Las que no encuentra solo las reporta, no las crea.
- **Cargue de asignación:**
  - Un archivo aparte que dice a quién (casa o asesor) se asigna cada obligación.
  - Por diseñar cuando se trabajen los módulos de gerente o director y de coordinador.
  - Hoy existen el reparto a casas con regla y la reasignación masiva en pantalla, pero no por archivo.
- **Siguiente paso anunciado por Mario:** pasar a los módulos de gerente y coordinador para definir cómo se hacen los
  cargues de cartera y de asignación.

## 5. Conciliación paso a paso (Mario, 2026-10-22, módulo de recaudo)

1. **Elegir la cuenta** del extracto que se va a cargar. La empresa tiene varias (por ejemplo siete: Bancolombia
   ****544, BBVA ****622…).
2. **Cargar el extracto** de esa cuenta en CSV o Excel.
   - El sistema debe reconocer si el archivo corresponde a esa cuenta, por el formato del banco y el número de cuenta.
   - Si se carga un extracto de BBVA en la cuenta de Bancolombia, se rechaza y no deja seguir.
3. **Juntar los comprobantes de pago sin aplicar:** los que cargaron los asesores desde la gestión y siguen por
   confirmar.
4. **Actualizar o cruzar:** concilia los movimientos del banco contra los comprobantes.
   - Lo que cruza **queda aplicado**: baja el saldo (por ahora a capital, porque las reglas de imputación están
     pendientes), el asesor lo ve como pago aplicado y suben sus cifras.
   - Si fue pago total, se genera el paz y salvo.
   - Se mueven las cifras de toda la empresa.
   - Ejemplo: había 100 comprobantes, la cuenta Bancolombia aplicó 50 y quedan 50.
5. **Seguir con la siguiente cuenta** (BBVA aplica 30 y quedan 20…) hasta que no quede nada.
6. **Los comprobantes que sigan sin aplicar generan una alerta automática al asesor que los cargó:** "tu comprobante no
   ha podido ser aplicado, verifica con tu cliente". La alerta se mantiene hasta que quede aplicado.
7. **Pendiente para después** (Mario): lo que está en el banco sin comprobante, es decir, la plata sin dueño.

