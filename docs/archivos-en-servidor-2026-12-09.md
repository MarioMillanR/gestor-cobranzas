# Comprobantes y documentos en el servidor (2026-12-09)

**Problema.** En la prueba en internet, el comprobante que sube el asesor se guardaba solo en su navegador (IndexedDB):
la persona de recaudo veía el registro, pero no la imagen. Mañana (10/12) el equipo de la Dra. empieza a gestionar y
a cargar comprobantes.

**Lado del aplicativo (hecho, commit de este día).** En modo servidor, `adjPut`/`adjGet` (`src/01-base.js`) suben y leen
el archivo de la Plataforma. Si la ruta no existe o falla, el archivo queda en el navegador como antes y se avisa
"El archivo quedó solo en este equipo". En modo local no cambia nada.

**Lo que necesita la Plataforma (lo hace Infraestructura, con el sí de Mario):**

| Ruta | Qué hace |
|---|---|
| `PUT /api/archivos/{aplicativo}/{id}` | Cuerpo = el archivo; tipo en `Content-Type` (PDF, JPG, PNG o WEBP); hasta 5 MB. Se guarda por `empresa_id` de la sesión + aplicativo + id. Si ya existe, 409 (no se reemplaza). Queda en auditoría. |
| `GET /api/archivos/{aplicativo}/{id}` | Devuelve el archivo con su tipo, solo a usuarios de la misma empresa. |

- `id` tiene la forma `ADJ` + 6 dígitos (consecutivo del estado de la empresa).
- Dónde guardarlo lo decide Infraestructura (Blob `archivos` o tabla en la base); en la prueba los volúmenes son
  pequeños.
- Sesión requerida (cookie de la Plataforma); `aplicativo` debe estar contratado por la empresa, igual que en
  `/api/estado`.
