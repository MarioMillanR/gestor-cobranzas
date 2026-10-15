# Gestor de Cobranzas · Modelo de datos (SQL)

El prototipo guarda su estado en el navegador, pero **cada colección del estado `S` es una tabla de esta base**.
Pasar a Azure SQL es crear estas tablas, conectar la API y cargar la cartera real; las pantallas no se rehacen.

Convenciones: `id` como llave primaria; fechas en `date`/`datetime2`; dinero en `decimal(18,0)` (pesos, sin decimales);
toda tabla transaccional lleva `creado_por` y `creado_en`. Una base de datos por cliente.

## Catálogos y configuración

| Tabla | Columnas principales | Notas |
|---|---|---|
| `casas` | id, nombre, tipo (Interna/Externa), enfoque, comision_pct, participacion_reparto_pct | Casas de cobranza, incluida la operación propia |
| `usuarios` | id, usuario, hash_clave, nombre, rol, casa_id, cargo, activo | Roles: direccion, coordinador, asesor, recaudo, admin |
| `cuentas_recaudo` | id, nombre, banco, tipo | Cuentas bancarias y pasarela |
| `franjas_mora` | id, nombre, dias_min, dias_max | 181–360 · 361–720 · 721–1.080 · 1.081–1.800 · >1.800 |
| `tipificaciones` | codigo, nombre, grupo_contacto, contacto_efectivo, pide_agenda, crea_negociacion, marca_estado_especial, restringida | Árbol contacto → resultado |
| `politica_condonacion` | periodo, activa, tramo_cap_1, tramo_cap_2, cuota_minima, plazo_max | Una por mes |
| `politica_matriz` | periodo, franja_id, tramo_capital, descuento_max_pct | Descuento máximo de pago total |
| `politica_factor` | periodo, modalidad (TOTAL/C6/C12/C24/ABONO), factor | Reduce el máximo según el plazo |
| `atribuciones` | rol, descuento_max_pct | Hasta dónde aprueba cada cargo en línea |
| `metas` | periodo, casa_id (null = total), valor | Meta de recaudo |

## Cartera

| Tabla | Columnas principales | Notas |
|---|---|---|
| `portafolios` | id, banco_vendedor, fecha_compra, capital_comprado, precio_pct, precio_pagado | Cada compra de cartera |
| `titulares` | cedula, nombre, ciudad, direccion, email | Datos mínimos (Habeas Data) |
| `titular_telefonos` | cedula, telefono, tipo, valido | Varios por titular |
| `titular_terceros` | cedula, nombre, parentesco, registrado_en, registrado_por | Nombre y parentesco obligatorios |
| `obligaciones` | id, portafolio_id, cedula, producto, numero_original, capital_comprado, pagado_antes_compra, fecha_inicio_mora, saldo_capital, condonado, estado, estado_especial, motivo_no_pago | estado: ACTIVA, ACUERDO, PAGADA, DEVUELTA · especial: INSOLVENCIA, LIQUIDACION, PQR, RECOMPRA, SUSTITUCION, FALLECIDO |
| `obligaciones_base_maestra` | obligacion_id, saldo_reportado, fecha_corte | Saldo que trae la base del cliente (ADA), para la auditoría |

Regla de auditoría (conciliación inicial):
`saldo esperado = capital comprado − pagos verticales aplicados − condonado` · se compara con `saldo_reportado`.

## Asignación

| Tabla | Columnas principales | Notas |
|---|---|---|
| `asignaciones` | id, obligacion_id, casa_id, asesor_id, desde, hasta (null = vigente), motivo, asignado_por | **Historial**: nunca se sobrescribe |
| `repartos` | id, periodo, regla, aplicado_por, aplicado_en, total_obligaciones | Reparto de apertura de cada mes |

## Gestión y negociación

| Tabla | Columnas principales | Notas |
|---|---|---|
| `gestiones` | id, obligacion_id, cedula, usuario_id, fecha_hora, canal, tipo_contacto, tipificacion, tercero_nombre, tercero_parentesco, motivo_no_pago, fecha_agenda, observacion | Alimenta productividad y contactabilidad |
| `acuerdos` | id (AC-AAAA-NNNNNN), referencia_pago, obligacion_id, cedula, usuario_id, casa_id, modalidad, saldo_base, descuento_pct, valor_acordado, estado, origen (POLITICA/EXCEPCION/SMS_PROMO), aprobado_por, correo_enviado | La referencia permite identificar el pago en la pasarela |
| `acuerdo_cuotas` | acuerdo_id, numero, fecha, valor, pagado, pago_id | Plan de pagos |
| `excepciones` | id, obligacion_id, solicitado_por, casa_id, nivel (coordinador/direccion), modalidad, cuotas, descuento_pct, valor, saldo, motivo, estado | EN_ESTUDIO, APROBADO, NEGADO, RECONSIDERADO |
| `excepcion_soportes` | excepcion_id, tipo, archivo_url | ADRES, no propiedad de vivienda o vehículo, etc. |
| `excepcion_decisiones` | excepcion_id, usuario_id, fecha_hora, estado, nota | Trazabilidad del comité |
| `campanas_sms` | id, nombre, desde, hasta, descuento_pct, mensaje, cargada_por | Solo dirección y coordinadores |
| `campana_items` | campana_id, obligacion_id, valor_promocional, sms_enviado | Salta la tabla de política dentro de la vigencia |

## Recaudo

| Tabla | Columnas principales | Notas |
|---|---|---|
| `movimientos_banco` | id, cuenta_id, fecha, valor, descripcion, referencia, estado (PENDIENTE/CONCILIADO/SIN_IDENTIFICAR), pago_id, archivo_extracto | Carga diaria del extracto |
| `soportes_pago` | id, obligacion_id, cedula, valor, fecha, cuenta_id, cargado_por, casa_id, archivo_url, estado, movimiento_id | Plan B de identificación |
| `pagos` | id, obligacion_id, cedula, fecha, valor, canal, cuenta_id, origen (PASARELA/SOPORTE/MANUAL), estado (IDENTIFICADO/APLICADO), casa_id, asesor_id, acuerdo_id, movimiento_id, aplicado_en | Pagos verticales del titular |
| `aplicaciones` | pago_id, obligacion_id, valor_capital, valor_condonado, aplicado_por, aplicado_en | Detalle contable de cada aplicación |
| `paz_y_salvos` | id, obligacion_id, fecha_pago, fecha_emision, estado (PROGRAMADO/RETENIDO/EMITIDO), validaciones, motivo_retencion | Emisión a 3 días hábiles con prevalidación |
| `cierres` | periodo, meta, recaudo, pagos, fecha_cierre, cerrado_por, foto_saldos | Foto de cierre mensual |
| `liquidacion_casas` | periodo, casa_id, recaudo_base, comision_pct, valor | Comisión sobre recaudo conciliado |

## Plataforma

| Tabla | Columnas principales |
|---|---|
| `auditoria` | id, usuario_id, fecha_hora, accion, detalle, ip, tabla, registro_id, valor_anterior, valor_nuevo |
| `sesiones` | id, usuario_id, inicio, fin, ip, dispositivo |

## Pendiente de confirmar con la directora

- Estructura real de la base maestra (ADA) y si se conservan los archivos originales de compra.
- Si el saldo debe causar interés corriente y días de mora, o solo capital (hoy todo se aplica a capital).
- Tablas reales de condonación y topes por cargo.
- Lista oficial de tipificaciones del CRM actual.
- Pasarela contratada, cuentas y formato de los extractos.
