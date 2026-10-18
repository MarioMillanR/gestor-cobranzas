# Competencia · Moonflow (software de cobranza con IA)

Análisis del 2026-10-18 para preparar la propuesta comercial del Gestor de Cobranzas.

**Fuentes** (dos PDF que Mario recibió):
- deck comercial de Moonflow, 19 páginas;
- una propuesta comercial que Moonflow envió a otra empresa del sector, 7 páginas, emitida el 30/9/2026 y válida
  hasta el 16/10/2026.

**Qué se omitió a propósito:** la empresa que recibió esa propuesta, los nombres y contactos de personas, y todo
dato de VANTAGE. Aquí solo queda lo que Moonflow ofrece y cuánto cobra.

**Cómo leer las cifras:** las de Moonflow (ahorros de 50 % a 90 %, productividad ×15, SOC 2, Gartner) son
afirmaciones de su propio material y no están verificadas.

## 1. Quiénes son

- Software de cobranza "agéntico": agentes de IA de voz y texto que negocian y cierran pagos, más una plataforma
  omnicanal.
- Dicen tener más de 250 empresas en 25 países. Entre sus logos están Bci, Banco Ripley, Bancaribe, Payjoy, Kueski,
  Konfío, Kavak, Visma, Manpower y Rotoplas.
- Atienden personas y empresas, y apuntan a medianas y grandes.
- Equipo comercial en Argentina (el teléfono del ejecutivo es +54) e infraestructura en AWS.

## 2. Cuánto cobran (lo que muestra la propuesta)

Valores en USD, sin impuestos.

| Concepto | Mensual | Notas |
|---|---|---|
| Plan PRO, hasta 2.500 personas | 599 | El precio sube con el número de personas que se gestionan |
| Agente IA de texto | 25 | Solo la conexión; los tokens van aparte |
| Agente IA de voz | 25 | Solo la conexión; los tokens van aparte |
| Monitoreo de la conexión al ERP | 50 | |
| Descuento por 6 meses | −100 | Temporal. Ellos dicen "facturación regular USD 599"; por cálculo nuestro (599 + 25 + 25 + 50), al terminar el descuento serían 699 |
| **Integración (una vez)** | **2.000** | |
| **Primera factura** | **2.599** | Integración + primer mes con descuento |

**No incluido en la propuesta (variable, lo paga el cliente):**
- tokens de IA: unos USD 30 por cada 1.000 mensajes de los agentes, según su deck;
- saldo de SMS;
- minutos de telefonía;
- WhatsApp Business API (proveedor aparte);
- los "módulos adicionales", que cuestan extra. Entre ellos están "Cartera castigada" y "Asignación de asesores",
  justo lo central para una compradora de cartera.

**Planes del deck:**
- **Essential:** 5 usuarios, 50 plantillas, 1 flujo automatizado, portal de clientes, 4 sesiones de onboarding.
- **PRO:**
  - usuarios y plantillas ilimitados, más varios flujos;
  - machine learning, pero solo para cobranza a personas con alto volumen;
  - MFA y restricción por IP;
  - módulos adicionales, que se cobran aparte.
- **Concierge:** ellos operan la estrategia; recomendado para 100.000 cuentas o más.

**En pesos:** a una TRM de referencia de $ 4.000 (es un supuesto; usar la del día al cotizar), la integración es unos
$ 8.000.000 y la mensualidad unos $ 2.400.000 los primeros 6 meses, luego unos $ 2.800.000. A eso se suma lo
variable.

**Para una compradora de cartera castigada esto crece.** El plan de la propuesta es para 2.500 personas. Una cartera
como la de la directora tiene decenas de miles de titulares, así que estaría en un plan mayor o en Concierge, más el
módulo de cartera castigada.

## 3. Qué tienen ellos que nuestro aplicativo no tiene

Estado del Gestor de Cobranzas al 2026-10-18 (fases 1, 2, 3 y grupo A de la fase 5).

| # | Lo que ofrecen | Nuestro estado | Comentario |
|---|---|---|---|
| C1 | **Omnicanal real**: WhatsApp Business API, SMS, correo y llamadas desde la plataforma, con plantillas variables y métricas de entrega | El correo y el SMS están simulados. La tipificación "Mensaje por WhatsApp o SMS" existe, pero no envía nada | Es el hueco más visible en una demo. En el servidor se integra con un proveedor (Twilio, Infobip, Gupshup u otro de Colombia) |
| C2 | **Segmentación y estrategias automáticas** por segmento, con disparadores (por ejemplo, si la promesa vence, enviar un WhatsApp; si no responde, llamar) | Tenemos la cartera priorizada, alertas, el reparto y las campañas de SMS promo, pero no un motor de flujos | Se puede maquetar en el prototipo como "Estrategias" (segmento → secuencia de toques) |
| C3 | **Agentes de IA de texto y voz** que negocian solos 24/7 y pasan al humano cuando hace falta | No existe | Es su principal argumento de venta. Para nosotros sería una fase con servidor y un proveedor de IA. En el prototipo se puede mostrar un borrador: resumen de la llamada o una respuesta sugerida |
| C4 | **Bandeja de conversaciones** unificada (WhatsApp, correo, SMS) con "humano en el circuito" | No existe | Va con C1 |
| C5 | **Portal del deudor**: consultar la deuda, hacer promesas, reportar pagos, hablar con un asesor | Pendiente 5.5 (grupo C, con servidor) | Ellos lo traen desde el plan básico |
| C6 | **Medios de pago integrados** (en Colombia: PSE, puntos físicos) | La pasarela está simulada, con referencia de pago | Se integra en el servidor |
| C7 | **Ingesta automática** por SFTP, Google Drive, API o ERP | Hay cargue por archivo de campañas; la 5.3 (portafolio y ADA) espera la estructura de la directora | Se hace en el servidor |
| C8 | **Machine learning** que ajusta la estrategia | No existe | Es un argumento más de mercadeo que de producto inicial. Podemos ofrecer "priorización por probabilidad de pago" cuando haya historia |
| C9 | **Telefonía integrada** (Asterisk, Cloudtalk) y marcador | Botones "Llamar" con cronómetro, simulados; la marcación por lotes está en la fase 4 | Se integra con el proveedor de telefonía del cliente |
| C10 | **Cobranza en campo** (app) | No existe | Poco relevante para la directora; es opcional |
| C11 | **Seguridad certificada**: SOC 2 tipo II, ISO 27001 (de AWS), MFA, restricción por IP, centro de confianza público, SLA de 99,9 % | En el plan: Azure, roles, auditoría, doble factor para administradores, Habeas Data. No tenemos certificaciones | No se compite en certificación. Sí se puede ofrecer: datos en Azure (también ISO 27001 y SOC 2), una base de datos por cliente, MFA, restricción por IP, auditoría completa y un acuerdo de tratamiento de datos (Ley 1581) |
| C12 | **Marketplace** de integraciones (SAP, NetSuite, Odoo, Mercado Pago, Stripe) | No existe | Responder con "API abierta" e integraciones a la medida |

## 4. Qué tenemos nosotros que ellos no muestran

Su producto es de cobranza general: recordatorios, negociación y pago. El nuestro está hecho sobre el proceso de una
compradora de cartera castigada, como lo explicó la directora.

- **Auditoría de saldos desde la compra:** capital comprado − pagos − condonado contra la base maestra, para detectar
  rebajas de saldo sin recaudo.
- **Portafolios con precio de compra, recaudo y retorno**, y cartera por franja, producto y tipo de titular.
- **Condonación con tablas de política**, atribuciones escalonadas por cargo, comité de excepciones con soportes y PDF
  del acuerdo por excepción.
- **Conciliación de recaudo:** pasarela con referencia, soporte contra extracto, pasarela "en tránsito", pagos sin
  identificar y cierre de mes.
- **Paz y salvo automático** con prevalidación.
- **Reparto a casas de cobranza externas** y a asesores internos, con metas por casa y por asesor, productividad e
  informes de un clic.
- **Consola del asesor** con el árbol de tipificación de la directora, guiones, sugerencia de oferta por motivo de no
  pago y perfil de pago.
- **Todo descargable en Excel real** y tableros con proyección de cierre.
- **Cercanía:** empresa colombiana, en pesos y en español, con soporte local y desarrollo a la medida de sus reglas.
  Moonflow vende "Cartera castigada" como módulo adicional.

## 5. Debilidades de su oferta (argumentos para nuestra propuesta)

1. **Precio en dólares:** el cliente asume el riesgo de la tasa de cambio todos los meses.
2. **Costos variables sin tope:** tokens de IA, SMS, minutos y WhatsApp van aparte. La factura real es mayor que el
   valor de la propuesta y difícil de prever.
3. **El precio crece con las cuentas:** 2.500 personas es poco para una compradora de cartera.
4. **Lo propio de cartera castigada es un módulo extra.**
5. **El descuento es temporal** (6 meses) y la integración cuesta USD 2.000.
6. **El cronograma "no constituye compromiso"** (lo dice su propia propuesta).
7. **Producto estándar:** se adapta el proceso del cliente al software, no al revés.
8. **Soporte desde otro país.**

## 6. Cómo competir en precio (para que Mario decida)

**Nuestro costo base:** la infraestructura de Azure cuesta unos USD 50 – 250 al mes por cliente (ver
`infraestructura.md`). El resto del costo es desarrollo, implementación y acompañamiento.

**Referencia de mercado** (ya anotada en `infraestructura.md`): un aplicativo básico de un tercero se cobra hoy unos
$ 1.200.000 al mes de tarifa plana.

Opciones de estructura. Son ideas para la propuesta, **no precios decididos**:

| Opción | Cómo se cobra | A favor | En contra |
|---|---|---|---|
| A. Tarifa plana en pesos | Mensualidad fija por empresa, usuarios ilimitados, sin cobrar por cuenta | Es lo opuesto a Moonflow en lo que más duele (dólar, variables, tope de cuentas) | Hay que dimensionar bien el servidor para carteras grandes |
| B. Implementación + mensualidad | Valor único de implementación (migración de cartera y ADA, reglas, capacitación) + mensualidad menor | Recupera el desarrollo a la medida | Exige más inversión inicial del cliente |
| C. Mensualidad + canales al costo | Mensualidad plana; SMS, WhatsApp y telefonía se cobran al costo del proveedor, con reporte transparente | Es honesto y previsible frente a su "no incluido" | El cliente igual paga los canales |
| D. Fases | Fase 1 con el núcleo (lo que ya existe en el prototipo); los canales (C1, C4, C6) y la IA (C3) se suman cuando estén | Precio de entrada bajo | Sin canales ni IA de entrada, en la comparación técnica parecemos "menos" |

**Para comparar en la propuesta:**
- Moonflow: unos $ 8.000.000 de entrada + $ 2.400.000 – $ 2.800.000 al mes, más los variables. Eso es para 2.500
  personas, sin el módulo de cartera castigada.
- Cualquier opción nuestra en pesos, plana y con cartera castigada incluida se puede presentar contra esa cifra.

## 7. Qué podríamos sumar al aplicativo (propuesta para priorizar con Mario)

| # | Qué | En el prototipo | Con servidor |
|---|---|---|---|
| 6.1 | Envío por WhatsApp, SMS y correo desde la ficha, con plantillas variables (nombre, saldo, referencia, valor promo) y registro de entrega | Sí, simulado como el correo actual | Proveedor real |
| 6.2 | Estrategias por segmento: segmento (franja, motivo, promesa incumplida…) → secuencia de toques por canal, con disparadores | Sí, configurable y simulado | Se ejecuta con procesos programados |
| 6.3 | Bandeja de conversaciones (entrantes y salientes) por titular | Maqueta | Proveedor real |
| 6.4 | Asistente de IA para el asesor: resumen del caso, respuesta sugerida a objeciones, borrador del mensaje | Maqueta con reglas | Proveedor de IA |
| 6.5 | Agente de IA que negocia dentro de la política y pasa al asesor | No | Fase posterior |
| 6.6 | Portal del deudor (ya era la 5.5) | Maqueta | Real |
| 6.7 | Página de "seguridad y cumplimiento" en la propuesta: Azure, una base por cliente, MFA, IP, auditoría, Ley 1581 | Documento | — |
