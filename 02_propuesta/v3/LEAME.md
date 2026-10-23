# Propuesta comercial · GESTOR DE COBRANZAS · VERSIÓN 3

Hecha el 2026-10-23, urgente para una reunión. Parte de la v2; la v1 y la v2 no se tocan.

| Archivo | Qué es |
| --- | --- |
| `Presentacion_comercial_Gestor_Cobranzas_v3.html` | **Presentación animada en un solo archivo**, sin internet: fuentes e imágenes van dentro. Se avanza con las flechas, Espacio, Enter, un clic o deslizando el dedo; F activa la pantalla completa; `#N` en la dirección abre la lámina N |
| `Presentacion_comercial_Gestor_Cobranzas_v3.pdf` | La misma presentación, 20 láminas, estática |
| `presentacion_fuente/` | Láminas y `deck.json`. Las imágenes son las de la v1 |
| `herramientas/generar_salidas.py` | Genera el PDF y el HTML animado (`presentacion_animada`) y, si existe el `.md` de la v3, la propuesta escrita |

## Decisiones de Mario (2026-10-23)

- **Compra: $40.000.000** con todas las funcionalidades (gestión, recaudo y tablero de dirección), código fuente,
  montaje e implementación, pagos 40/30/30, 60 días de garantía y nube a cargo de la empresa.
- **Suscripción.** Se quitó el paquete de 25 usuarios; los precios que tenía el de 50 pasan a ser los de "hasta 50", y
  los de 100 quedan para "de 51 a 100" (Gestión / Gestión + Recaudo / Completo):
  - hasta 50 usuarios: $2,4 / 3,1 / 3,6 M al mes;
  - de 51 a 100 usuarios: $3,3 / 4,2 / 5,0 M al mes.
  - Montaje sin costo y plazo de 24 meses.
- **Precios visibles en la lámina de planes** (los de hasta 50 usuarios).
- **"Campañas de SMS promo" pasa a llamarse "Marcación y control de campañas".**
- **Opción de quedarse con el código desde el mes 12, proporcional al plan:** la mitad del precio de compra ($20 M)
  multiplicada por la mensualidad del plan y dividida por la del Completo de 50 usuarios ($3,6 M):
  - hasta 50 usuarios: $13,5 / 17,0 / 20,0 M;
  - de 51 a 100 usuarios: $18,5 / 23,5 / 28,0 M.
  - La empresa recibe el código de los módulos de su plan. **Es un supuesto de Claude: Mario lo valida.**
- **Calidad de la información:** banda destacada en la lámina de tiempos. El éxito depende de la calidad de la
  información que entregue la empresa: base, extractos, tablas de condonación y reglas.
- **Seguridad explicada técnicamente** en 9 tarjetas: Azure (servidor web y SQL administrados), base exclusiva,
  doble factor (código de 6 dígitos que cambia cada 30 s en el celular), permisos por perfil revisados en el
  servidor, auditoría que no se borra, firewall de aplicación de Cloudflare, Microsoft Defender, cifrado HTTPS y en
  reposo, y respaldos de 35 días más uno mensual por un año.

## Pendiente

- La propuesta escrita v3 (`.md`, PDF y Word) **no se ha hecho**. La v2 escrita tiene los precios anteriores.
- Validar con Mario la fórmula proporcional de la opción de compra.
- Publicar la v3 en línea, si la quiere así además del HTML.
