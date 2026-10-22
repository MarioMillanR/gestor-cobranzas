# INTERNO · Costeo y supuestos de la propuesta de Cobranzas

**No se envía al cliente.** Explica de dónde salen los precios de la propuesta del 2026-10-22 y qué falta validar.
Todos los precios son **propuesta de Claude, pendientes de aprobación de Mario**.

## Decisión de Mario que rige (2026-10-22)

- **Solo suscripción.** No hay opción de venta ni de compra del código.
- Mismo formato que Operaciones: presentación del producto, propuesta, costos y alternativas para el cliente.

## Base de costos

Fuente: `DATAMARK360\Documentos\COSTEO-INFRAESTRUCTURA.md` (precios oficiales de Azure del 18 al 22 de octubre de 2026) y el
costeo detallado conversado el 2026-10-22. Tasa de costeo: $3.300 por dólar. Sin IVA (pendiente con el contador).

### Infraestructura segura para 50 usuarios (USD/mes)

| Pieza | USD | COP |
|---|---|---|
| App Service P0v3 (con ambiente de pruebas) | 56,58 | 187.000 |
| Azure SQL S2 (35 días de recuperación incluidos) | 73,62 | 243.000 |
| Azure SQL Basic (pruebas) | 4,90 | 16.000 |
| Blob Storage 50 GB | 1,92 | 6.000 |
| Functions (procesos programados) | ~3 | 10.000 |
| Correo transaccional (20.000/mes) | 5 | 16.000 |
| Log Analytics 10 GB | 13,80 | 46.000 |
| Defender para SQL, App Service y Storage | 39,38 | 130.000 |
| Respaldos mensuales por 12 meses (LTR) | ~6 | 20.000 |
| Cloudflare Pro (no verificado, USD 20–25) | 25 | 82.000 |
| Lectura de comprobantes con IA (3.000/mes) | 30 | 99.000 |
| **Total plan Integral / Recaudo** | **≈ 259** | **≈ 860.000** |
| Plan Gestión (sin IA, menos Functions y correo) | ≈ 212 | ≈ 700.000 |

### Implementación: compras de entrada

| Concepto | COP |
|---|---|
| Prueba de seguridad externa (pentest) | 8 – 15 M (**por cotizar**; no hay tarifa colombiana publicada) |
| Abogado: acuerdo de tratamiento de datos y contrato | 2 – 3 M (supuesto) |
| Infraestructura durante la construcción | ~0,8 M (la pueden cubrir los créditos de Microsoft for Startups) |
| **Total** | **≈ 11 – 19 M** |

### Horas de construcción

- Estimación por módulo con método tradicional: **≈ 890 h** (rango 750 – 1.050).
- Calibrado con el ritmo real de Mario en Operaciones (130 – 150 h para 10 semanas): **≈ 400 – 500 h para 14 semanas**.
  **Supuesto por validar con Mario.**
- La plataforma es una plantilla reutilizable: no se recupera todo el desarrollo con el primer cliente.

## Cómo salen los precios

Fórmula de la mensualidad: (infraestructura + horas de soporte a $90.000 + recuperación del desarrollo) × 1,2
(administración, riesgo y margen).

| Plan | Infra | Soporte | Recuperación | × 1,2 ≈ |
|---|---|---|---|---|
| Gestión | 0,70 M | 10 h · 0,90 M | ~0,82 M | **2,9 M** |
| Gestión y Recaudo | 0,86 M | 15 h · 1,35 M | ~0,87 M | **3,7 M** |
| Integral | 0,86 M | 20 h · 1,80 M | ~1,0 M | **4,4 M** |

**Prueba de que cuadra (plan Integral, 24 meses, opción A):**
ingreso 12 M + 4,4 M × 24 = 117,6 M − infraestructura 20,6 M − compras de entrada ~13 M = **84 M** para
~450 h de construcción + 480 h de soporte = 930 h → **≈ $90.000 por hora**, la tarifa publicada.

**Opción B (sin pago inicial):** 600.000 × 24 = 14,4 M, frente a 12 M de contado (≈ 20 % más por financiar y por el
riesgo de 24 meses).

## Referencias de mercado usadas (no van con nombre al cliente)

- Software de cobranza internacional (ver `docs/competencia-moonflow-2026-10-18.md`): integración ≈ USD 2.000 y
  mensualidad desde ≈ USD 600–700 para 2.500 personas, en dólares, con IA, mensajería y el módulo de cartera castigada
  aparte. En la propuesta solo aparece como "software genérico", sin nombre ni cifras.
- Aplicativo básico de un tercero: ≈ $1.200.000 al mes de tarifa plana (dicho por la directora).
- Por usuario: Integral 4,4 M / 50 = $88.000. Comparar con $80.000 (usuario adicional de Libranzas) y $40.000 (Operaciones).

## Pendientes antes de enviar

- [ ] Mario aprueba precios, implementación ($12 M / referencia $16 M), opción B ($600.000 × 24) y permanencias.
- [ ] Cotizar la prueba de seguridad con 2 o 3 firmas colombianas.
- [ ] Confirmar con el contador el IVA de la factura de Azure.
- [ ] Confirmar con abogado la ubicación de datos en EE. UU. (Ley 1581) y redactar el acuerdo de tratamiento.
- [ ] Nombre del cliente en la portada de la presentación (`[Nombre del cliente]`).
- [ ] Validar los tiempos (semana 9 y 14) contra la agenda real de Mario.
- [ ] Revisar que las tablas, tipificaciones y reglas que se muestren estén configuradas con las de la empresa,
      no con los supuestos del prototipo.
