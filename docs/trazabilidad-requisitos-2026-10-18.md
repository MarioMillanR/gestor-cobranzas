# Trazabilidad de requisitos · tres fuentes contra el prototipo · 2026-10-18

Mario preguntó si se estaban integrando con cuidado las tres fuentes. Respuesta honesta: **no de forma sistemática**.
Las dos retroalimentaciones se revisaron contra el código al llegar, pero los requisitos de la directora nunca se
habían cruzado uno por uno. Este documento es ese cruce.

Cómo se hizo:
- tres revisores independientes, uno por fuente, leyeron su fuente **completa** y contrastaron cada punto con el
  código;
- las contradicciones graves se verificaron después en el código y en la transcripción.

Actualización del mismo día: Mario aprobó la **fase de correcciones**. Las contradicciones C2 a C8, la cuota mensual
en la lista de acuerdos y los parciales de correo y dirección, promesas del día y meta por casa quedaron hechos (ver
LEAME). Lo no capturado grande pasó a la **Fase 5** de `propuesta-prioridades-2026-10-17.md`, por priorizar.

**Fuentes:**
- **L**: conversación con la directora de cobranza (Dra. Liliana), 2026-10-14, 41 páginas.
- **M**: revisión de la asesora experta que trabaja en otra empresa, 2026-10-17, 29 páginas. Aquí solo va lo general.
- **J**: revisión de la asesora independiente por WhatsApp, 17 y 18 de octubre: capturas, mensajes y 3 audios.

## Resumen

| Fuente | Requisitos | Hecho | Parcial | Pendiente planeado | No capturado | No aplica |
|---|---|---|---|---|---|---|
| L (directora) | 85 | 48 | 18 | 3 | 10 | 5 |
| M (generales) | 40 | 21 | 4 | 10 | 5 | — |
| J | 22 | 10 | 2 | 7 | 1 (+2 deducidos) | — |

En L hay además una contradicción en la tabla (punto 57) y 6 contradicciones de código y documentación.

## 1. Contradicciones: lo construido va contra lo que se pidió

Verificadas en el código y en la transcripción el 2026-10-18.

| # | Qué pasa | Evidencia | Fuente |
|---|---|---|---|
| C1 | **Excepciones del equipo interno sin quién las decida.** Lo que un asesor interno radica entre el 15 % y el 35 % va al nivel "coordinador". El equipo interno no tiene coordinador, porque ella decide directo ("estoy yo directa con todo"). La dirección solo ve un contador de esas excepciones, sin poder decidirlas. | `03-reglas.js:74`, `04-app.js:43`, `06-vistas-gestion.js:319,327`, `02-datos.js:135` | L p26 |
| C2 | **SMS promo:** ella pidió que solo ella y una persona más puedan cargarlos. Hoy cualquier coordinador crea campañas de hasta 90 % para su casa, y esas campañas se saltan la política. | `05-vistas-direccion.js:372,403,406`; `03-reglas.js:70-71` | L p26 |
| C3 | **Reglas atribuidas a la directora que fueron supuestos**: atribuciones de 15 % / 35 %, regla de reparto, ±3 días del cruce, fórmula de proyección y "dos cuotas incumplidas anulan el acuerdo". Sus ejemplos reales: asesor 10 % y gerente de cartera hasta 60 %; lo que supera 60 % lo decide ella. **Ya se corrigió en CLAUDE.md**: ahora están marcadas como supuestos por validar. | `CLAUDE.md` "Reglas de negocio"; transcripción p25 | L p25 |
| C4 | Todo pago se aplica a capital "como opera hoy la empresa". Ella dijo que tiene que causar interés corriente y calcular días de mora. Está como pendiente (fase 4), pero el código lo presenta como regla y no como supuesto. | `03-reglas.js:178` | L p24 |
| C5 | **Al aplicar un pago se borra la diferencia con la base maestra** (`o.saldoADA = o.saldo`), así que la auditoría pierde evidencia. Va contra su idea de auditar contra la fuente original. | `03-reglas.js:193` | L p16 |
| C6 | "Cerrar mes" dice "Foto de cierre guardada", pero no guarda nada. | `07-vistas-recaudo.js:55` | L p22 |
| C7 | El paz y salvo muestra "pago dentro de la vigencia" como validación hecha, pero viene escrito en los datos de la demo: al aplicar el pago no se valida la vigencia de la promoción. | `02-datos.js:240,422`; `03-reglas.js:181-204` | L p28 |
| C8 | Un acuerdo con 2 o más cuotas caídas sigue diciendo "Vigente". Para J, vigente significa al día. Hay 8 casos en la demo. | `03-reglas.js:105`; `LEAME.md` | J audio 3 |

## 2. No capturados: no estaban ni en el código ni en ningún documento

### De la directora (L)
1. **Pago de una promo sin acuerdo previo:** reconocerlo como pago total, condonar, cerrar la obligación y programar el paz y salvo. Era su "último desarrollo" para bajar el 40 % manual (p27).
2. **Pasarela con un día de caída:** estado "en tránsito"; no aplicar hasta ver el abono en el banco y conciliar lo que reporta la pasarela contra el banco (p22; ya perdió plata así).
3. Reporte a centrales de riesgo (p21).
4. Cargue por archivo de portafolio, base maestra y asignación (p22).
5. Portal del titular: entrar con la cédula, ver el acuerdo y pagar (p21).
6. Solicitud de paz y salvo y certificación en línea por el titular, con envío automático (p13).
7. Homologación o API con los aplicativos de las casas, o cargue de su gestión durante la transición (p19).
8. Modelos predictivos de valoración de carteras y de compras (p12).
9. Grabación de llamadas y bolsa de minutos (p32).
10. Detectar terceros inconsistentes ("tres esposas"), de impacto bajo (p32).

### De M (generales)
1. **Perfilamiento antes de ofrecer:** capacidad de pago, actividad económica, ingresos adicionales, ayudas. Solo había quedado como regla de un banco (p13-14, p24).
2. **Catálogo de motivos de no pago:** temporales (vacaciones, incapacidad), privado de la libertad, pagó a un tercero o al asesor y este no consignó. Hoy es una lista fija de 8 que no se puede configurar (p12-13, p25).
3. Confirmar los datos con el cliente ("su correo es tal, ¿está correcto?"): marcar un dato como confirmado, con fecha (p6).
4. Tipificaciones agrupadas por probabilidad, más "no valida titularidad", "abandono de llamada", "ocupado" y "posible fraude o suplantación". Es un concepto general, no un pedido explícito (p9).
5. Calidad o calibración de llamadas con una rúbrica. Es un concepto general para cualquier call center (p22-24).

### De J
1. **Valor de la cuota mensual en la lista de acuerdos y en su Excel.** Lo pidió hoy, 2026-10-18. Hoy solo se ve en la ficha.
2. (Deducido) La lista de acuerdos y su Excel no dicen la obligación ni el banco, y el Excel no trae la cédula. Con acuerdos por una sola obligación, eso hace falta.
3. (Deducido) Un soporte de pago cargado no se refleja en la lista de acuerdos mientras recaudo lo cruza.

## 3. Parciales que más pesan

| Fuente | Qué falta |
|---|---|
| L | Liquidación y conciliación del reporte de recaudo de cada casa contra lo identificado (p17). |
| L | Alta y baja de usuarios y permisos para las casas: hoy "Usuarios y casas" es solo de lectura (p19). |
| L | Que la casa asigne su cartera a sus asesores: hoy solo existe la reasignación masiva (p19). |
| L | Recompra y sustitución: existen como estado, pero no hay flujo para marcarlas ni registro del dinero devuelto o de la obligación de reemplazo (p30). |
| L | Política de condonación por mes, con versiones, y con sus tablas por capital, días de mora y cuotas (p25). |
| L | SMS promo: cargar por archivo con el valor por obligación y extender la vigencia (p26, p28). |
| L | "Reconsiderado" en las excepciones queda como estado final, sin flujo para reenviar (p31). |
| L | Cruzar las excepciones aprobadas que nunca se pagan (p24). |
| L | Cierre de mes real con foto de saldos (p22), ver C6. |
| M | Datos de contacto: el teléfono ya tiene tipo y baja; el correo y la dirección siguen con uno solo activo, sin tipo ni baja. La fase 2.8 se había dado por completa. |
| M | La jornada no muestra las promesas del día (p17). |
| M | Las barras de "Gestiones por día" no abren su detalle (p17). |
| J | Meta por casa de cobranza configurable: la propuesta 2.1 decía "por asesor y por casa", y solo se hizo por asesor. |
| J | Regla de vigencia del acuerdo y excepción por pago total (fase 3.3), ver C8. |

## 4. Correcciones de documentación hechas el 2026-10-18

- **CLAUDE.md**: las reglas supuestas ya no se atribuyen a la directora (C3).
- **`retroalimentacion-2026-10-17.md`**: ahora indica lo que ya se hizo en las fases 1 y 2.
- **`retroalimentacion-2026-10-17-b.md`**:
  - corregido el punto 4: la pestaña "Todos" ya existía; su queja real era tener que abrir cada cliente;
  - corregido el punto 3: la regla de incumplimiento solo la aplicaba el generador de datos;
  - agregado el pedido nuevo de la cuota mensual.

## 5. Lo que NO se hizo, a propósito

- Una revisora sugirió anotar en el paquete de VANTAGE cómo se obtuvo cierta información interna. No se hizo, para
  proteger a la persona que la compartió; el paquete ya dice "columnas vistas durante la revisión".
