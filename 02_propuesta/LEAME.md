# Propuesta comercial · GESTOR DE COBRANZAS

Hecha el 2026-10-22 con el mismo formato de la de GESTOR OPERACIONES. La primera versión era solo suscripción; en la
revisión del mismo día Mario pidió precios por paquete de usuarios y una opción de compra.

| Archivo | Qué es |
| --- | --- |
| `Presentacion_comercial_Gestor_Cobranzas.pdf` | La presentación de 22 láminas, lista para proyectar o enviar |
| `Propuesta_comercial_Gestor_Cobranzas.pdf` | La propuesta comercial para enviar (6 páginas) |
| `Propuesta_comercial_Gestor_Cobranzas.docx` | La misma propuesta en Word, para editar |
| `Propuesta_comercial_Gestor_Cobranzas.md` | El texto fuente de la propuesta |
| `INTERNO-costeo-y-supuestos.md` | **NO va al cliente.** De dónde salen los precios, supuestos y pendientes |
| `presentacion_fuente/` | Las láminas (HTML), el índice y las imágenes (capturas reales del prototipo con datos ficticios) |
| `herramientas/generar_salidas.py` | Regenera los PDF y el Word desde las fuentes (`python generar_salidas.py`) |

Versión viva de la presentación, editable en línea (privada hasta compartirla; desde ahí también se descarga en
PowerPoint): https://claude.ai/artifact/1tu6pvpLV6YfzvRb6xa1Dd

Si se cambia algo en la versión en línea, hay que copiar las láminas a `presentacion_fuente/slides/` y volver a
generar los PDF. Los `.pdf` y los `_*.html` generados no se versionan (`.gitignore`).

**Lo que ofrece:**

- **Suscripción.** Tres planes: Gestión, Gestión + Recaudo y Completo. Precios por paquete de usuarios:
  - hasta 25: $2,2 / 2,9 / 3,5 M al mes;
  - hasta 50: $2,9 / 3,7 / 4,4 M al mes;
  - hasta 100: $3,9 / 5,0 / 6,0 M al mes.
  - Deudores ilimitados.
- **Dos formas de arrancar la suscripción.**
  - A: implementación de $12.000.000 (referencia $16.000.000).
  - B: sin pago inicial, +$600.000 al mes durante 24 meses.
- **Compra.** $55.000.000 por el plan Completo. Después, la nube va a nombre del cliente y el mantenimiento opcional
  cuesta $1.500.000 al mes.

**Revisión del PDF:** el fondo decorativo tapaba el título de la portada. Se arregló en `generar_salidas.py`
(position:relative en el contenido) y se revisaron las 22 láminas una por una.

**Pendientes antes de enviar** (detalle en `INTERNO-costeo-y-supuestos.md`): aprobación de precios por Mario, nombre
del cliente en la portada, cotización de la prueba de seguridad, IVA con el contador, acuerdo de datos con abogado y
tiempos contra la agenda real.
