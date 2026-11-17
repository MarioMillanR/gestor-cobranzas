# Propuesta comercial · GESTOR DE COBRANZAS (única versión vigente)

El 2026-11-17 Mario pidió dejar **una sola versión** y borrar las viejas. Las versiones anteriores confundieron a
todos; si hace falta consultarlas, están en el historial de git.

| Archivo | Qué es |
| --- | --- |
| `Presentacion_comercial_Gestor_Cobranzas.html` | Presentación **animada** de 20 láminas, en un solo archivo. Se avanza con las flechas, Espacio, un clic o deslizando; F activa la pantalla completa |
| `Presentacion_comercial_Gestor_Cobranzas.pdf` | La misma presentación, estática |
| `Propuesta_comercial_Gestor_Cobranzas.md` / `.pdf` / `.docx` | Propuesta escrita. **Es la base del contrato** |
| `presentacion_fuente/` | Láminas, `deck.json` e imágenes |
| `herramientas/generar_salidas.py` | Regenera todo: `python generar_salidas.py` |

## Condiciones vigentes (decididas por Mario)

**Opción 1 · Comprarlo: $40.000.000, un solo pago.**
- Incluye el aplicativo completo con código fuente, montaje y migración.
- Pagos: 40 % al firmar, 30 % al entregar el piloto y 30 % al salir en vivo.
- Garantía de 60 días.
- La nube la paga la empresa directo a Microsoft.
- **Mantenimiento opcional: $900.000 al mes**, única y exclusivamente mantenimiento: errores, seguridad, monitoreo,
  respaldos y caídas.
- **Cambios y funciones nuevas: $90.000 la hora.**

**Opción 2 · Alquilarlo (suscripción).**
- Se paga **mes anticipado (prepago)**: el primer mes al firmar, y con ese pago arranca el proyecto.
- Montaje sin costo, plazo de 24 meses, todo incluido.
- Mensualidad (Gestión / Gestión + Recaudo / Completo):
  - hasta 50 usuarios: $2,4 / 3,1 / 3,6 M;
  - de 51 a 100 usuarios: $3,3 / 4,2 / 5,0 M.
- Desde el mes 12 puede comprar el código de su plan:
  - hasta 50 usuarios: $13,5 / 17,0 / 20,0 M;
  - de 51 a 100 usuarios: $18,5 / 23,5 / 28,0 M.
  - Desde ese momento aplican el mantenimiento opcional de $900.000 al mes y los cambios a $90.000 la hora.

Las demás condiciones:
- Herramientas de terceros (SMS, WhatsApp, pasarela, telefonía y pentest): las paga la empresa a su proveedor.
- El éxito depende de la calidad de la información que entregue la empresa.
- Tiempos: en operación en la semana 6 y completo en la 10.

## Pendientes

- El valor de compra desde el mes 12 es proporcional a la mensualidad: $20 M × mensualidad ÷ $3,6 M. Mario lo validó
  en la presentación; confirmarlo al redactar el contrato.
- Redactar el contrato sobre `Propuesta_comercial_Gestor_Cobranzas.md`.
