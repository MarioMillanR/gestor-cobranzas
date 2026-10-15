# DATAMARK360 · Infraestructura para aplicativos web

Nota de referencia (15 oct 2026). Aplica a este gestor y a los próximos proyectos.

## Por qué un prototipo no es un aplicativo

Un prototipo publicado en Netlify (como XisOne) es un archivo que corre en el navegador de cada persona y guarda
los datos en ese mismo navegador. No tiene servidor, base de datos ni usuarios reales. Un aplicativo real necesita:

| Pieza | Qué hace | En cobranzas |
|---|---|---|
| Backend (API) | Recibe lo que hace cada usuario, aplica las reglas y valida permisos | Topes de condonación, cruce de pagos, saldos |
| Base de datos SQL | Guarda todo de forma central, compartida y con respaldo | Cartera, gestiones, acuerdos, pagos, auditoría |
| Almacenamiento de archivos | Guarda documentos | Soportes, extractos, cargues, paz y salvos |
| Procesos programados | Tareas que corren solas | Cruce diario, cierre de mes, envío de paz y salvos |

Además: dominio y HTTPS, inicio de sesión con roles, correo y SMS, respaldos, monitoreo y ambientes de pruebas y producción.

**No se compran servidores ni licencias de SQL Server.** Se alquilan servicios administrados por mes; la licencia va incluida.

## Recomendación: Microsoft Azure

- Azure App Service: aplicación web y API (Python · FastAPI).
- Azure SQL Database: SQL Server administrado, mismo T-SQL.
- Blob Storage: archivos. Azure Functions: procesos programados. Key Vault: claves.
- **Una base de datos por cliente**: aislamiento total y devolución de la data al terminar el contrato.
- Frontend en HTML/JS reutilizando lo construido (tablas tipo Excel, descargas .xlsx, tableros animados).

## Costos aproximados (verificar en la calculadora de Azure antes de cotizar)

| Concepto | USD/mes aprox. |
|---|---|
| App Service (básico o estándar) | 15 – 75 |
| Azure SQL Database (estándar o serverless) | 15 – 150 |
| Blob Storage + respaldos | 2 – 10 |
| Functions | 0 – 10 |
| Ambiente de pruebas | 15 – 30 |
| **Total por cliente en producción** | **~ 50 – 250** |

Fijos de la empresa: GitHub privado (gratis o ~USD 4 por usuario), gestor de contraseñas, dominio y correo (ya existen).
Variables por uso: SMS por mensaje; la pasarela cobra comisión por transacción (normalmente la asume el cliente).
Revisar créditos de cuenta nueva de Azure y el programa Microsoft for Startups.

Referencia de precio: un aplicativo básico de un tercero se cobra hoy ~$ 1.200.000 al mes de tarifa plana. Con
infraestructura de USD 100 – 200 al mes, el margen está en desarrollo, implementación y acompañamiento.

## Lo que no es infraestructura pero se necesita

- Seguridad: contraseñas con hash, roles, doble factor para administradores, auditoría, respaldos con recuperación a un punto en el tiempo.
- Habeas Data (Ley 1581 de 2012): DATAMARK360 actúa como **encargado** y el cliente como **responsable** del tratamiento.
- Contrato: confidencialidad, devolución de datos, SLA y política de tratamiento.
- Facturación electrónica de DATAMARK 360 SAS.
- Marcador y telefonía: fuera de esta infraestructura; se integran por API con su proveedor.

## Ruta

1. Prototipo (un HTML con datos ficticios) para mostrar e iterar.
2. MVP en Azure: mismas pantallas con API, SQL, usuarios y cartera reales.
3. Producción: respaldos, monitoreo, ambiente de pruebas y contrato firmado.

El prototipo se construye desde el primer día sobre el modelo de datos de la base SQL (`docs/modelo-de-datos.md`).
