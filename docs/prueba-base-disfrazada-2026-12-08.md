# Prueba del aplicativo actual con la base disfrazada de la Dra. (2026-12-08)

Pedido de Mario: "necesito el aplicativo de prueba con la base de la Dra. para validarlo" y "cárgala hoy". Mientras se
conectan las pantallas a las tablas `cb_*` (plan en `api-cobranzas-plan.md`), se carga una parte de la copia disfrazada
en el formato que ya usan las pantallas (el estado `S`).

- Fuente: `cobranzas_prueba_local` (copia disfrazada; montos reales, nombres, cédulas, teléfonos y correos inventados).
- Herramienta: `herramientas/prueba/estado_desde_copia.py` → `01_insumo/prueba_estado/estado_prueba.json` (fuera de git).
- Muestra: 3.000 titulares al azar (semilla fija) con todas sus obligaciones asignadas en noviembre a una de 6 casas.
  Con 5.000 el estado pesaba 18,6 MB y la API de estado admite 12 MB; con 3.000 pesa 9,5 MB.
- Resultado: 3.635 obligaciones (3.629 asignadas), 275 pagos históricos, 29.110 gestiones de noviembre, 12 portafolios,
  capital actual $15.072.697.691,57.
- Fecha de trabajo del aplicativo: 30/11/2026 (`construir.py --hoy 2026-11-30`); la gestión llega hasta ese día.

## Supuestos solo de esta prueba

- Casas: las 6 de la demo (ids INT, ATL, PRI, DEL, VER, ORI, a los que apuntan los usuarios de la Plataforma) llevan el
  nombre disfrazado de una casa real: EQUIPO INTERNO 33, CASA 05, CASA 07, CASA 01, CASA 32 y CASA 36.
- Asesores: cada titular queda con un asesor de su casa, repartido parejo. La gestión de toda la casa queda a nombre de
  ese asesor (por eso un asesor tiene cientos de gestiones al día: en la casa real las hacen muchos).
- Tipificación del cliente → árbol del aplicativo: No contesta, Ocupado y No contacto → No contesta; Buzón → Buzón;
  Tel errado → Número errado; Dificultad de pago y Renuente → Negativa; Contacto directo sin resultado y Volver a llamar →
  Volver a llamar; Voluntad de pago y Recordación de acuerdo → Voluntad de pago; Mensajes a terceros → Deja mensaje con
  el tercero (tercero "No registrado en la base del cliente"); Acuerdo total y a cuotas → los mismos; Ya pagó y Paz y salvo
  → Confirma pago total; PQR → Reclamación; Fallecido → Tercero informa fallecimiento. La original queda en `tipCliente`.
- Estados: Activo y Abonando → activa; Cancelado y Cancelado en otra casa → pagada; Insolvencia y Fallecido → estado
  especial; Recompra y Vendido → devuelta.
- Pagos históricos: cuenta "BC-AH" (el insumo no trae la cuenta) y sin asesor. Sin metas (el insumo no las trae).
- No hay acuerdos, excepciones, campañas ni extracto: se crean al usarlo. La observación libre la retiró el disfraz.
