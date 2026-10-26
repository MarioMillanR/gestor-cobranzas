# Paquete de transferencia: lo aprendido en el Gestor de Cobranzas, para el aplicativo de bandas

**Fecha:** 2026-10-26 · **De:** chat del Gestor de Cobranzas (DATAMARK360) · **Para:** el chat que construye el
aplicativo de cobranzas de bandas.

**Qué es este documento.** Todo lo que se decidió, se construyó, se corrigió y se aprendió en el Gestor de Cobranzas
entre el 2026-10-15 y el 2026-10-26, escrito para que el otro equipo lo reutilice **sin copiarlo a ciegas**. El otro
aplicativo tiene otra estructura (base, cartera, tipificaciones, perfiles). Cada sección dice qué es regla general y
qué hay que revisar.

**Qué NO trae.** Ningún dato de personas ni de clientes, ningún nombre de empresa real y nada de otros proyectos. Solo
funcionamiento, reglas, decisiones y lecciones.

**Cómo leerlo.**
- "**Decisión de Mario**": la tomó el dueño del producto y vale como criterio general.
- "**Supuesto**": nadie del cliente lo validó. No se presenta como regla del negocio.
- "**Lección**": un error que ya nos pasó, con su arreglo.

---

## 0. Las reglas de trabajo con Mario (las más importantes de todo el paquete)

1. **Nunca asumir ni cambiar nada por cuenta propia.** Proponer, explicar las opciones en el texto, esperar el "sí"
   explícito y ejecutar. Un "sí" cubre ese cambio, no la sesión. Si un pedido se entiende de dos formas, se pregunta.
2. **Tres capas siempre al día:** la memoria persistente, la documentación del proyecto (CLAUDE.md, LEAME con
   bitácora y docs) y el skill del proyecto. Se actualizan en cada avance, no "al final".
3. **Evidencia amplia, nunca análisis superficial.** Cada cifra se valida contra un recálculo propio.
4. **No dañar lo que funciona.** Antes de cambiar, revisar qué más toca. Después, correr la revisión de botones de
   todos los perfiles afectados y volver a ensayar lo que ya funcionaba (por ejemplo, la demo de conciliación).
5. **Verificación independiente en lo delicado** (cifras, saldos, pagos, conciliación): un subagente con su propio
   código reproduce los números y **busca errores**. En este proyecto cada verificación encontró entre 3 y 11 errores
   reales. Hay que darle una pestaña de navegador propia: un verificador que usó la misma pestaña interrumpió nuestras
   pruebas, y otro dejó un servidor viejo encendido.
6. **Todo en español**, con palabras simples. Nada de jerga técnica en lo que ve Mario.
7. **Datos reales nunca se copian.** Si Mario manda fotos o bases reales, se toma solo la estructura (columnas,
   pantallas). Las carpetas de insumos van en `.gitignore`.
8. **Nunca `git add -A`:** otra sesión puede estar trabajando en la misma carpeta. Se agregan rutas explícitas.

---

## 1. Mapa funcional: qué tiene el aplicativo y para quién

| Perfil | Qué ve |
|---|---|
| **Asesor** | Mi cartera (inicio), ficha del cliente, ingresar gestión, negociación, Mis acuerdos, **Pagos sin aplicar**, Mi dashboard |
| **Coordinador** (casa de cobranza) | Tablero de su casa, gestión, excepciones por aprobar, acuerdos, productividad, informes, asignación de asesores, campañas, asesores de la casa |
| **Dirección** | Tablero de dirección, todo lo de cobranza, comité de excepciones, cartera y portafolios, reparto a casas, recaudo y conciliación, políticas, campañas, usuarios, auditoría |
| **Recaudo / cartera** (back office) | Conciliación de pagos (por cuenta, revisión, por confirmar, plata sin dueño, no llegó, cierre de mes), paz y salvos, consulta |
| **Administrador** | Usuarios y casas, políticas, auditoría, consulta |

Cada perfil ve **solo lo suyo**: el asesor su cartera y el coordinador su casa. Para cambiar de perfil se cierra la
sesión.

### Módulos
1. **Mi cartera del asesor:** indicadores que se pueden pulsar y filtran la tabla, y "Toda mi cartera", **una fila por
   obligación**, con cliente, cédula, obligación, saldo, mora y franja, días sin gestión, última gestión, acuerdo,
   promesa y estado.
2. **Ficha del cliente** en bloques separados (identificación → saldo y contacto → obligaciones → histórico). Pestañas:
   Histórico, Acuerdos, Pagos, Terceros, Documentos y Paz y salvo.
3. **Ingresar gestión** en una **ventana emergente**, no en la ficha. Tiene árbol de tipificación (estado → subestado
   → detalle), observación obligatoria, teléfono marcado y obligación gestionada. "Guardar y siguiente cliente".
4. **Negociación** con simulador de política (descuento por franja, mora y cuotas), atribuciones por cargo y
   excepción al comité si se pasa.
5. **Acuerdos de pago:** plan de cuotas, documento y PDF, correo confirmado al enviar, avance "N de M cuotas", vigencia
   (se rompe con N cuotas vencidas), cambio de acuerdo con la regla de renegociado o incumplido.
6. **Comité de excepciones:** aprobar, negar o reconsiderar, con soportes e historial.
7. **Recaudo:** conciliación cuenta por cuenta con el extracto, cruce contra los comprobantes de los asesores, plata sin
   dueño, pasarela, pagos que no llegaron y cierre de mes.
8. **Pagos sin aplicar:** el asesor pide con comprobante y cartera aplica o rechaza.
9. **Paz y salvo automático.**
10. **Dashboards** con gráficas que se amplían, pestaña de datos y clic al detalle.
11. **Base maestra:** se descarga en el formato del cliente y se cargan solo novedades, con reporte antes de aplicar.
12. **Cargues** de cartera nueva y de asignación por archivo (CSV o Excel).
13. **Auditoría** de todo lo que cambia saldos, pagos y datos.

---

## 2. Decisiones de negocio de Mario (con su razón)

### 2.1 Pagos: solo tres estados visibles
- **Por confirmar:** reportado (soporte del asesor o pasarela), pero aún no se ve en el extracto.
- **Aplicado:** se vio en el extracto, es del cliente y ya se descontó del saldo.
- **No llegó:** nunca apareció en el banco.
- **Razón:** antes había ocho estados de tres registros distintos y nadie los entendía. Los estados internos (por
  ejemplo, "identificado") no se muestran.
- **Lo confirmado se aplica solo.** No existe "identificado sin aplicar": el cruce, la aplicación manual y la
  confirmación de la pasarela aplican al saldo en el acto.
- **La pasarela no se aplica hasta verla en el banco.** Queda por confirmar y se confirma por lote con el abono del día.

### 2.2 Conciliación cuenta por cuenta
1. **Se elige la cuenta** con un único botón desplegable, sin tarjetas.
   - Las cuentas bancarias son configurables (agregar y desactivar).
   - No se desactiva una cuenta con comprobantes pendientes.
2. **Se carga el extracto** en CSV o Excel.
   - El banco se reconoce por sus columnas y la cuenta por el número rotulado en el archivo.
   - **Si no corresponde, se rechaza** con un mensaje claro: "Este extracto es de BBVA, no de Bancolombia ****4821".
   - Solo las consignaciones son pagos; los débitos se ignoran.
   - Lo ya cargado no se repite: la clave es fecha, valor y referencia o descripción. Dos iguales en el mismo archivo
     son dos pagos.
3. **El cruce** contra los comprobantes por confirmar se hace con valor exacto y fecha ±3 días (supuesto), en la misma
   cuenta.
   - Si hay un solo candidato, se aplica.
   - Si hay dos posibles, o uno que decía otra cuenta, va a **revisión**, donde recaudo escoge.
   - Si no hay ninguno, queda como plata sin dueño.
   - Se ve como una animación con líneas extracto ↔ comprobante.
4. **Resultado:** ventana "Pagos aplicados" y Excel de tres hojas (aplicados, extracto sin aplicar, comprobantes sin
   aplicar).
5. **Alerta al asesor:** los comprobantes de esa cuenta que no cruzaron le salen en su inicio, y solo si el extracto
   cargado ya cubre la fecha de su pago.
- **Supuesto:** los formatos de extracto son de ejemplo hasta tener los CSV reales de cada banco.

### 2.3 Plata sin dueño y pagos sin aplicar
- **Tabla, no lista**, con el mismo aspecto de cajitas.
  - Columnas: botón, fecha, días, valor, cuenta, tipo de movimiento (transferencia, ACH, PSE, corresponsal o
    consignación en efectivo, sacado de la descripción del banco), descripción con la referencia, posible dueño (solo
    cartera) y estado.
  - Filtros por columna tipo Excel y pestañas por cuenta.
  - **El botón va en la primera columna** para que se vea aunque la tabla no quepa.
- **El asesor ve la misma tabla** y pide un pago **solo para una obligación de su cartera y solo anexando el
  comprobante, que es obligatorio**. Decisión de Mario: "no es que van encontrando pagos y piden que se los apliquen".
  - Un movimiento no puede tener dos solicitudes pendientes.
  - Lo de la pasarela no se pide.
- **Cartera** revisa las solicitudes con el comprobante y **aplica o rechaza con motivo**, que el asesor ve. Si cartera
  aplica a otra obligación, el motivo no revela la obligación de otro cliente.
- **"Aplicar pago"** (reemplazó "Identificar y aplicar", que no se entendía):
  - se elige la obligación entre los **posibles dueños** (comprobante, cuota de acuerdo o promesa por el mismo valor
    y fecha cercana) o con la búsqueda;
  - la **observación es obligatoria** y el comprobante opcional;
  - no se aplica a una obligación pagada o devuelta;
  - el doble clic no aplica dos veces.
- **El registro de la aplicación** va al **historial del cliente** ("Aplicación de pago": quién, cuándo, cuenta y
  observación) y **no cuenta como gestión de cobro**. Decisión de Mario: no debe alterar la productividad.
- **"No llegó"** solo se puede marcar después de **3 días hábiles** de espera. Antes dice "Esperando". La columna se
  llama "Asesor que lo cargó", no "Cargó", que se leía como "cargo" (puesto).

### 2.4 Promesas de pago
- Estados: **Cumplida, Cumplida en parte** (estado aparte), **Incumplida, Pendiente y Pendiente de confirmación**.
- **Incumplida solo después de 2 días hábiles de gracia** tras la fecha prometida.
- **Pendiente de confirmación:** en la ventana de la promesa solo hay pagos en tránsito o que no llegaron. No cuenta
  como cumplida ni en el recaudo, y tampoco como incumplida.
- **Lección:** todo lo que consuma estados de promesa debe manejar los cinco estados.

### 2.5 Acuerdos de pago
- Una obligación con acuerdo vigente **no admite otro**. Aparece la ventana "Ya tiene un acuerdo vigente", con el
  botón "Cambiar el acuerdo", que pide motivo.
- **Regla del cambio:**
  - Si el cliente ya pagó **al menos una cuota completa**, el anterior queda **"Renegociado"** y **solo cuenta el
    vigente**: el renegociado no suma como acuerdo logrado ni suma su valor.
  - Si **no pagó ninguna cuota completa**, el anterior queda **Incumplido** y **cuentan los dos**, aunque el
    incumplido por cambio no suma su valor.
  - Los pagos con la referencia vieja van al acuerdo nuevo, siguiendo toda la cadena de cambios.
  - Si el nuevo pasa la atribución, va a excepción y el anterior sigue vigente hasta que se aprueba.
- **Abono cumplido no condona el resto.** Solo el acuerdo de pago total cumplido cierra la deuda. **Lección:** había
  una regla que condonaba con cualquier acuerdo cumplido.
- **Correo confirmado al enviar el acuerdo:** ventana con los correos activos o uno nuevo, validado y guardado. El
  acuerdo guarda a qué correo se envió.
- **Vigencia:** cada acuerdo se rompe con la regla de **su propio documento** (N cuotas vencidas). Un cambio en
  Políticas aplica solo a los acuerdos nuevos.

### 2.6 Paz y salvo
- Se genera apenas la obligación queda en cero y **se envía solo a los 3 días hábiles**, al último correo confirmado
  que siga activo o, si no, al principal.
- Queda **retenido** si no pasa la prevalidación (por ejemplo, la última tipificación no es de pago).
- **Lección:** existía "programado", pero nada lo emitía al llegar la fecha. Ahora se emite al abrir el aplicativo.

### 2.7 Gestión y tipificación
- Árbol de tres niveles: **contactabilidad** (directo, indirecto con tercero, localizado, buzón, no contacto) →
  **resultado** → **detalle**.
- Los grupos de resultados se abren y cierran como acordeón: la lista completa era demasiado larga.
- **Tercero:** nombre y parentesco obligatorios.
- **Observación obligatoria en toda gestión.**
- Al cambiar de estado o subestado se limpian los datos del detalle.
- Teléfono validado (7 a 10 dígitos). Teléfonos, correos y direcciones **nunca se borran**: se dan de baja y quedan en
  el historial. Hay varios correos y direcciones activos, con uno principal.
- Agenda con fecha y hora para "volver a llamar" y similares. Las alertas salen solo sobre la última gestión del
  cliente.
- **Lección:** la tipificación de las especiales (insolvencia, PQR, liquidación) saca la obligación del marcador.

### 2.8 Cargues y base maestra
- **Modelo de datos (opción A):**
  - la base del cliente se carga una vez como semilla y desde ahí el aplicativo lleva las cuentas;
  - la base se descarga con la estructura del cliente;
  - los cargues posteriores son **solo de novedades, con reporte de diferencias antes de aplicar**.
- **Prueba obligatoria:** descargar toda la base y volver a cargarla tiene que dar **0 cambios, 0 informativos y 0
  errores**. Detecta cualquier diferencia de formato.
- **Cartera nueva:**
  - una obligación que ya existe **se rechaza**;
  - se rechazan los repetidos, los saldos en cero y las fechas imposibles o futuras;
  - lo cargado queda sin asignar y con alerta en el tablero.
- **Asignación por archivo:**
  - el asesor se identifica **por su cédula**, que es un campo obligatorio y único en Usuarios;
  - si viene la casa sin asesor, va al asesor con menos carga de esa casa;
  - el coordinador solo asigna dentro de su casa.
- **Fechas** aceptadas: dd/mm/aaaa, dd-mm-aaaa, dd/mm/aa, aaaa-mm-dd, aaaa/mm/dd y la fecha de Excel. Se rechazan
  31/02 y el mes 13.
- **Montos en pesos enteros:** los centavos dejaban obligaciones que nunca llegaban a cero.

### 2.9 Seguridad de la información
- **El precio de compra de la cartera es reservado:** solo dirección y administrador lo ven.
- Cada perfil, solo su alcance.
- Todo cambio de saldo, pago o dato queda en la auditoría, con usuario y hora.

---

## 3. Reglas de cálculo (para que las cifras cuadren)

- **Recaudo del mes:** solo pagos aplicados. Los que están en tránsito o no llegaron no cuentan.
- **Acuerdos logrados:** los del asesor que los hizo, sin contar los renegociados.
  - El valor logrado no suma los incumplidos por cambio.
  - Un abono cuenta su valor, no el saldo.
- **Valor de los créditos gestionados:** el saldo actual de cada obligación, **una sola vez**, aunque esté en dos
  tipificaciones. El total es menor que la suma de las filas, y el Excel lo explica con una nota.
- **Cada lista de detalle sale de la misma función que dibuja la cifra.** Así, la lista siempre suma igual que el
  número.
- **Meses cerrados:** se toma el resumen mensual. **Mes en curso:** el detalle.
  - Si un mes no tiene detalle completo, se muestra "Sin dato", nunca 0.
  - Los meses empiezan en el primero con datos de ese asesor.
- **Proyección de cierre** (supuesto): promedio de 3 meses × (acumulado de hoy ÷ acumulado promedio al mismo día).
- **Todo pago se aplica a capital** (supuesto). El cliente necesita interés corriente y mora; está pendiente de
  definir la imputación (mora → intereses → capital).

### Lo que dijo la directora del cliente frente a lo que supusimos
**Lección importante:** varias reglas se habían escrito como "del cliente" y eran supuestos nuestros. Hay que separarlas
siempre.
- **Dichas por la directora:**
  - auditoría de saldos desde la compra;
  - condonación con tablas por capital, mora y cuotas;
  - atribuciones escalonadas por cargo;
  - campaña promo que pasa sin política;
  - excepciones con soportes;
  - pasarela con referencia y soporte contra extracto;
  - paz y salvo a los 3 días hábiles;
  - especiales fuera del marcador;
  - tercero con nombre y parentesco.
- **Supuestos:**
  - los porcentajes de atribución;
  - la regla de reparto;
  - la tolerancia de ±3 días;
  - todo a capital;
  - la proyección;
  - "se anula con 2 cuotas vencidas";
  - los formatos de extracto;
  - las franjas bajas;
  - los guiones de llamada;
  - la sugerencia de oferta.

---

## 4. Estándares de pantalla (decisiones de Mario que aplican a todo el ecosistema)

- **Área de trabajo en claro**, porque se usa horas seguidas. Menú lateral y portada en oscuro.
- **Colores del cliente en un solo bloque de variables**, para cambiar de empresa sin tocar el resto. Un color por
  módulo (inicio, cobranza, cartera, recaudo, configuración), visible en el menú y en la barra del título.
- **Tipografía:** títulos en Barlow Condensed, texto en Poppins y **cifras en Barlow con números de igual ancho**. Mario
  rechazó Inter y JetBrains Mono. Nunca un número grande en la letra del texto.
- **Títulos grandes, en negrilla y en gris.**
- **Cifras de dinero siempre completas:** "$ 30.200.000", nunca "30,2 M".
- **Positivo en verde, negativo en rojo.** Máximo 3 series por gráfica.
- **Animado:** entradas escalonadas, cifras que cuentan y barras que crecen, todo respetando "reducir movimiento".
- **Toda tabla de datos:**
  - ordena, filtra por valores como Excel y tiene pantalla completa;
  - descarga un .xlsx real con la fila TOTAL fuera del filtro y una nota si un total no es suma;
  - las columnas de fecha se filtran con el árbol año → mes → día;
  - **toda tabla de clientes lleva la cédula**;
  - en el Excel, los textos de solo dígitos salen como número.
- **Filas en cajitas** (bordes suaves, se resaltan al pasar el mouse) en las tablas principales. Mario no quiere
  "tarjetas gigantes".
- **Indicadores compactos con ícono animado.** El destacado se resalta con color, no con tamaño.
- **Pestañas en cajitas.** Si no caben, pasan a otra fila; en celular, una fila que se desliza.
- **Todo dashboard:** botón "Ampliar" con las pestañas Gráfica y Datos, y **clic en cualquier barra, porción o punto
  para ver los registros**, con "Volver a la gráfica".
- **Formularios en ventanas emergentes**, no en pantallas apretadas.
- **Confirmaciones dentro de la página:** el visor donde se publica no muestra `confirm()` ni `alert()`.
- **Notas de ayuda** al pasar el mouse sobre todo concepto que se pueda no entender.
- **Palabras simples en los estados:** "Al día · 2 de 6 cuotas", "Paga hoy", "No pagó", "No tiene" y "—" en los
  vacíos.
- **Antes de aplicar algo irreversible** (un pago, por ejemplo), hay un paso de confirmación con el cliente y el saldo
  a la vista.

---

## 5. Errores que ya corregimos y su lección (para no repetirlos)

### Cifras y datos
1. **"150,000" se leía como $ 150.** Hay que leer los miles con punto o con coma, los decimales con la otra marca y
   "(15.000)" como débito.
2. **El número de cuenta se confundía** con fechas, NIT o convenios. Solo se leen las celdas **rotuladas** como número
   de cuenta, y si aparece otra cuenta, se rechaza.
3. **Un comprobante que decía otra cuenta "robaba" el pago** de esa cuenta. Ahora va a revisión.
4. **Asignar dos veces la misma plata sin dueño la aplicaba dos veces.** Todo movimiento con dueño queda bloqueado.
5. **Doble clic** en "Enviar" o "Aplicar" duplicaba registros y adjuntos. Ahora hay una marca "enviando", el botón se
   desactiva y se copia el estado antes de cada espera.
6. **Un abono cumplido condonaba toda la deuda.**
7. **Se podía aplicar a una obligación ya pagada:** quedaba saldo a favor y el aviso decía "se descontó del saldo".
8. **Una fecha de pago salía corrida un día en el historial.** La fecha se guardaba a mediodía y se le sumaban 12 horas
   más. Las fechas sin hora se muestran solo como fecha.
9. **Pagos sin aplicar contados en las cuotas** sumaban dos veces al aplicarse. Solo cuentan los pagos aplicados.
10. **Los consecutivos de cargue se repetían** desde el 11. Los consecutivos van en su propio contador.
11. **Un domingo con gestiones se perdía** en "Gestiones por día", y un pago con fecha posterior a hoy no entraba en la
    línea del mes.
12. **Alertar sin evidencia:** se alertaba al asesor aunque el extracto no cubría la fecha de su pago.

### Pantalla
13. **La lista desplegable se montaba** sobre el contenido y la tarjeta la recortaba (`overflow:hidden`): solo se veían
    2 de 7 cuentas. Dentro de tarjetas, las listas van dentro del flujo y empujan el contenido.
14. **Tarjetas cortadas bajo el título fijo:** al cambiar de paso o pestaña, la página vuelve arriba.
15. **Una tabla más ancha que la pantalla** escondía el botón de acción. El botón va en la primera columna y los textos
    largos bajan de línea.
16. **Una animación que queda puesta con `transform`** en un contenedor de tablas atrapaba la "pantalla completa"
    dentro de la tarjeta. Las animaciones van con `backwards`.
17. **Las notas de ayuda se cruzaban con los globos de las gráficas.** Cada una tiene su propia marca.

### Seguridad
18. **Un banco con apóstrofo** ("D'Occidente") rompía botones. El texto libre dentro de un `onclick` se escapa para
    JavaScript, no para HTML.
19. **Siempre escapar** lo que escribe el usuario (notas, motivos, nombres) antes de pintarlo.
20. **Permisos en la regla, no solo en la pantalla:** quién aplica, quién rechaza y quién reenvía se valida en la
    función de negocio.

### Forma de trabajar
21. **Un comentario `//` en medio de una línea anuló el resto del código.** Los comentarios van en su propia línea.
22. **Un revisor de llaves que termina con "todo bien" aunque encontró un error** no sirve: debe fallar de verdad y no
    se debe ocultar su salida.
23. **Recargar la página solo cambiando el `#`** no recarga el código y se prueba la versión vieja. Hay que cambiar un
    parámetro.
24. **Se agregaron archivos de otra sesión al commit** con `git add -A`. Rutas explícitas siempre.
25. **El guion de revisión de botones vivía en el navegador** y se perdió. Va en un archivo.
26. **Pedir la aprobación al final de un mensaje largo** se pierde. Las opciones se explican primero en el texto y la
    pregunta va al final, sola.

---

## 6. Cómo se prueba cada cambio (la rutina que funcionó)

1. **Construir** el archivo único y revisar el balance de llaves en cada archivo tocado.
2. **Probar la regla con datos frescos:** se reinician los datos y se compara cada cifra contra un recálculo propio
   (saldo antes y después, recaudo del mes, conteos que suman).
3. **Casos borde:** sin permiso, doble clic, dato inválido, obligación pagada o devuelta, lo ya aplicado.
4. **Revisión automática de botones** por perfil: clics reales sobre cada botón de cada pantalla, sin guardar datos.
   La meta es 0 errores.
5. **Ensayo de lo que ya funcionaba** (por ejemplo, los tres extractos de la demo deben dar las mismas cifras).
6. **Verificación independiente** en lo delicado, con un subagente que busca errores.
7. **Ver en el navegador** al tamaño de la pantalla del usuario y en celular.
8. **Publicar, anotar en la bitácora y en la memoria, y hacer commit.**

---

## 7. Qué cambiaría en bandas (revisar antes de reutilizar)

No copiar a ciegas. En bandas seguramente cambian estas cosas:

1. **La estructura de la base y los productos:** campos, llaves (aquí, No. Operación + cédula), tipos de cartera y si
   hay compra de cartera o cartera propia. El precio de compra reservado puede no aplicar.
2. **Las tipificaciones:** el árbol de aquí sigue el orden de una directora concreta. Se reutiliza la mecánica (tres
   niveles, acordeón, tercero obligatorio, observación obligatoria, limpiar al cambiar), no el catálogo.
3. **Perfiles y casas de cobranza:** aquí hay casas externas con coordinador y un equipo interno. Hay que revisar qué
   jerarquía tiene bandas y quién aprueba qué (atribuciones).
4. **Política de descuentos y atribuciones:** aquí son supuestos (15 % / 35 % / dirección).
5. **Recaudo:**
   - qué bancos y cuentas, qué formatos de extracto, si hay pasarela y si hay descuento por nómina o libranza (en ese
     caso el cruce es contra la planilla de la pagaduría, no contra el extracto);
   - la mecánica de la conciliación por cuenta, la plata sin dueño y el comprobante obligatorio sí se reutiliza.
6. **Imputación de pagos:** aquí todo va a capital (supuesto). Bandas puede necesitar mora, intereses, seguros y
   capital, en ese orden.
7. **Reglas de vigencia y paz y salvo:** los 3 días hábiles y las 2 cuotas vencidas deben confirmarse con el cliente de
   bandas.
8. **Lo que sí aplica tal cual:**
   - los tres estados del pago;
   - las promesas con gracia y "pendiente de confirmación";
   - la regla de renegociado o incumplido;
   - el registro de la aplicación manual en el historial;
   - todos los estándares de pantalla;
   - la rutina de pruebas;
   - las lecciones de la sección 5.

---

## 8. Dónde está cada cosa en el Gestor de Cobranzas (por si el otro equipo puede consultar la fuente)

Carpeta del proyecto: `Proyectos en Produccion/GESTOR DE COBRANZAS`. La fuente está en `src/` y se arma con
`python herramientas/construir.py`.

| Archivo | Contiene |
|---|---|
| `01-base.js` | Utilidades, tabla tipo Excel (`tablaX`), Excel real, gráficas, notas de ayuda, adjuntos y ventanas |
| `03-reglas.js` | Reglas de negocio puras: pagos, aplicación, promesas, acuerdos, vigencia, paz y salvo |
| `06-vistas-gestion.js` | Negociación, acuerdos, historial del cliente |
| `08-consola.js` | Mi cartera, ficha, ingresar gestión |
| `09-base-maestra.js` | Descarga y cargue de novedades, cartera nueva, asignación |
| `10-conciliacion.js` | Conciliación por cuenta, lectura de extractos, cruce, revisión, alerta al asesor |
| `11-pagos-sin-aplicar.js` | Plata sin dueño, solicitudes del asesor, "Aplicar pago" |
| `docs/modelo-de-datos.md` | Tablas SQL que replica el estado |
| `docs/infraestructura.md` | Qué se necesita para producción (Azure) |
| `LEAME.md` | Bitácora completa, la más reciente arriba |
