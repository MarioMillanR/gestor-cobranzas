-- cb_0001 · Gestor de Cobranzas: modelo de datos sobre el núcleo de la Plataforma (empresas, usuarios, auditoría).
-- Fuente: las columnas reales del ADA, la asignación, la gestión de las casas, el extracto, los PAGOS de las casas y
-- los comprobantes (docs/modelo-de-datos.md). Convenciones de la Plataforma: toda tabla con empresa_id e índice que
-- empieza por empresa_id, fechas DATETIME2 en UTC, dinero DECIMAL(18,2), idempotente. Prefijo cb_ = Cobranzas.
-- Requiere 0001_plataforma.sql. Nunca datos reales en el repositorio: esto es solo la estructura.
-- Aislamiento por empresa: la API filtra siempre por empresa_id; además, en las tablas críticas (obligaciones, pagos,
-- asignaciones) las llaves foráneas son compuestas (empresa_id, x_id) contra UNIQUE (empresa_id, id) del padre, para
-- que la base impida cruzar datos de dos empresas.
-- Los campos sí/no del cliente se guardan como texto "como llega" (Si, No, Revisar…) para no perder valores.
-- El índice filtrado de cb_titulares requiere QUOTED_IDENTIFIER ON (pyodbc y migrar.py lo traen por defecto).
-- La fila cruda del ADA NO va en esta migración: vive solo en la base local (db/local/local_cb_original.sql).

------------------------------------------------------------------ catálogos de la cartera
IF OBJECT_ID('cb_duenos') IS NULL
CREATE TABLE cb_duenos (                               -- dueño de la cartera (se reporta por separado)
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    nombre      NVARCHAR(120) NOT NULL,
    tercero     BIT NOT NULL DEFAULT 0,                -- cartera en administración, no propia
    CONSTRAINT uq_cb_duenos UNIQUE (empresa_id, nombre)
);

IF OBJECT_ID('cb_carteras') IS NULL
CREATE TABLE cb_carteras (                             -- entidad vendedora dentro de un dueño ("Cartera" del ADA)
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    dueno_id    INT NOT NULL REFERENCES cb_duenos(id),
    nombre      NVARCHAR(120) NOT NULL,
    CONSTRAINT uq_cb_carteras UNIQUE (empresa_id, dueno_id, nombre)
);

IF OBJECT_ID('cb_compras') IS NULL
CREATE TABLE cb_compras (                              -- lote de compra ("Compra" del ADA); se mide por separado
    id           INT IDENTITY PRIMARY KEY,
    empresa_id   INT NOT NULL REFERENCES empresas(id),
    cartera_id   INT NOT NULL REFERENCES cb_carteras(id),
    nombre       NVARCHAR(120) NOT NULL,
    fecha_compra DATE NULL,                            -- base para causar intereses propios (regla por definir)
    precio_pct   DECIMAL(7,4) NULL,                    -- % del capital pagado en la compra (confidencial)
    CONSTRAINT uq_cb_compras UNIQUE (empresa_id, cartera_id, nombre),
    CONSTRAINT uq_cb_compras_emp UNIQUE (empresa_id, id)
);

IF OBJECT_ID('cb_cuentas_recaudo') IS NULL
CREATE TABLE cb_cuentas_recaudo (                      -- cada inversión recauda en su propia cuenta
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    banco       NVARCHAR(80)  NOT NULL,
    numero      NVARCHAR(40)  NOT NULL,                -- como lo trae el extracto
    tipo        NVARCHAR(20)  NOT NULL DEFAULT 'AHORROS',
    activa      BIT NOT NULL DEFAULT 1,
    CONSTRAINT uq_cb_cuentas UNIQUE (empresa_id, numero)
);

IF OBJECT_ID('cb_cuenta_carteras') IS NULL
CREATE TABLE cb_cuenta_carteras (                      -- qué carteras recaudan en cada cuenta (el asesor la ve en la ficha)
    cuenta_id   INT NOT NULL REFERENCES cb_cuentas_recaudo(id),
    cartera_id  INT NOT NULL REFERENCES cb_carteras(id),
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    PRIMARY KEY (cuenta_id, cartera_id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_cuenta_carteras_empresa')
CREATE INDEX ix_cb_cuenta_carteras_empresa ON cb_cuenta_carteras (empresa_id, cartera_id);

IF OBJECT_ID('cb_casas') IS NULL
CREATE TABLE cb_casas (                                -- casas de cobranza y operación interna
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    nombre      NVARCHAR(120) NOT NULL,                -- nombre normalizado
    tipo        NVARCHAR(10)  NOT NULL DEFAULT 'EXTERNA' CHECK (tipo IN ('EXTERNA','INTERNA','ESPECIAL')),
    activa      BIT NOT NULL DEFAULT 1,
    CONSTRAINT uq_cb_casas UNIQUE (empresa_id, nombre),
    CONSTRAINT uq_cb_casas_emp UNIQUE (empresa_id, id)
);

IF OBJECT_ID('cb_casa_alias') IS NULL
CREATE TABLE cb_casa_alias (                           -- las formas en que llega escrita cada casa
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    alias       NVARCHAR(120) NOT NULL,
    casa_id     INT NOT NULL REFERENCES cb_casas(id),
    PRIMARY KEY (empresa_id, alias)
);

------------------------------------------------------------------ cargues e historial de cambios
IF OBJECT_ID('cb_cargues') IS NULL
CREATE TABLE cb_cargues (                              -- todo archivo que entra queda registrado y se puede reversar
    id           INT IDENTITY PRIMARY KEY,
    empresa_id   INT NOT NULL REFERENCES empresas(id),
    tipo         NVARCHAR(30)  NOT NULL CHECK (tipo IN ('ADA','ASIGNACION','REPARTO','GESTION','EXTRACTO','REPORTE_PAGO','COMPROBANTES','MODIFICACION')),
    archivo      NVARCHAR(260) NOT NULL,
    hash_archivo CHAR(64)      NULL,                   -- SHA-256 (como el núcleo): evita cargar dos veces el mismo archivo
    fecha_corte  DATE NULL,
    filas        INT NOT NULL DEFAULT 0,
    nuevos       INT NOT NULL DEFAULT 0,
    actualizados INT NOT NULL DEFAULT 0,
    rechazados   INT NOT NULL DEFAULT 0,
    estado       NVARCHAR(12)  NOT NULL DEFAULT 'APLICADO' CHECK (estado IN ('VALIDANDO','APLICADO','REVERSADO','FALLIDO')),
    detalle      NVARCHAR(MAX) NULL,                   -- JSON con rechazos y avisos
    cargado_por  INT NULL REFERENCES usuarios(id),
    cargado_en   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_cargues_empresa')
CREATE INDEX ix_cb_cargues_empresa ON cb_cargues (empresa_id, tipo, cargado_en);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ux_cb_cargues_hash')
CREATE UNIQUE INDEX ux_cb_cargues_hash ON cb_cargues (empresa_id, tipo, hash_archivo) WHERE hash_archivo IS NOT NULL AND estado = 'APLICADO';

IF OBJECT_ID('cb_cambios') IS NULL
CREATE TABLE cb_cambios (                              -- valor anterior y nuevo de cada campo modificado (reverso)
    id             BIGINT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    tabla          NVARCHAR(60)  NOT NULL,
    registro_id    BIGINT NOT NULL,
    columna        NVARCHAR(80)  NOT NULL,
    valor_anterior NVARCHAR(MAX) NULL,
    valor_nuevo    NVARCHAR(MAX) NULL,
    cargue_id      INT NULL REFERENCES cb_cargues(id),  -- nulo = cambio uno a uno desde la ficha
    usuario_id     INT NULL REFERENCES usuarios(id),
    motivo         NVARCHAR(300) NULL,
    fecha          DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_cambios_registro')
CREATE INDEX ix_cb_cambios_registro ON cb_cambios (empresa_id, tabla, registro_id, fecha);

------------------------------------------------------------------ titulares y contacto
IF OBJECT_ID('cb_titulares') IS NULL
CREATE TABLE cb_titulares (
    id              INT IDENTITY PRIMARY KEY,
    empresa_id      INT NOT NULL REFERENCES empresas(id),
    tipo_doc        NVARCHAR(10)  NOT NULL DEFAULT 'CC',
    identificacion  NVARCHAR(30)  NULL,                -- nulo cuando la base trae "-" (no se agrupan)
    nombre          NVARCHAR(200) NOT NULL,
    genero          NVARCHAR(20)  NULL,
    fecha_nac       DATE NULL,
    fecha_expedicion DATE NULL,
    departamento    NVARCHAR(80)  NULL,
    ciudad          NVARCHAR(80)  NULL,
    barrio          NVARCHAR(120) NULL,
    direccion       NVARCHAR(250) NULL,
    direccion_2     NVARCHAR(250) NULL,
    direccion_micro NVARCHAR(250) NULL,
    nivel_estudio   NVARCHAR(80)  NULL,
    actividad       NVARCHAR(120) NULL,
    profesion       NVARCHAR(120) NULL,
    creado_en       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT uq_cb_titulares_emp UNIQUE (empresa_id, id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ux_cb_titulares_doc')
CREATE UNIQUE INDEX ux_cb_titulares_doc ON cb_titulares (empresa_id, tipo_doc, identificacion) WHERE identificacion IS NOT NULL;

IF OBJECT_ID('cb_telefonos') IS NULL
CREATE TABLE cb_telefonos (
    id             INT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    titular_id     INT NOT NULL REFERENCES cb_titulares(id),
    numero         NVARCHAR(20)  NOT NULL,
    tipo           NVARCHAR(10)  NOT NULL DEFAULT 'CELULAR' CHECK (tipo IN ('CELULAR','FIJO')),
    origen         NVARCHAR(12)  NOT NULL DEFAULT 'BASE' CHECK (origen IN ('BASE','COMPRADO','ASESOR')),
    autorizado     BIT NOT NULL DEFAULT 0,             -- el titular lo confirmó y autorizó en la llamada
    activo         BIT NOT NULL DEFAULT 1,
    motivo_inactivo NVARCHAR(200) NULL,                -- obligatorio al inactivar
    cambiado_por   INT NULL REFERENCES usuarios(id),
    cambiado_en    DATETIME2 NULL,
    orden          TINYINT NULL,                       -- posición original (Celular 1..7, Teléfono 1..5)
    CONSTRAINT uq_cb_telefonos UNIQUE (titular_id, numero)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_telefonos_empresa')
CREATE INDEX ix_cb_telefonos_empresa ON cb_telefonos (empresa_id, numero);

IF OBJECT_ID('cb_lista_negra') IS NULL
CREATE TABLE cb_lista_negra (                          -- números retirados (no es el titular, PQR…): no se vuelven a cargar
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    numero      NVARCHAR(20)  NOT NULL,
    motivo      NVARCHAR(200) NOT NULL,
    usuario_id  INT NULL REFERENCES usuarios(id),
    fecha       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT uq_cb_lista_negra UNIQUE (empresa_id, numero)
);

IF OBJECT_ID('cb_correos') IS NULL
CREATE TABLE cb_correos (
    id          INT IDENTITY PRIMARY KEY,
    empresa_id  INT NOT NULL REFERENCES empresas(id),
    titular_id  INT NOT NULL REFERENCES cb_titulares(id),
    correo      NVARCHAR(250) NOT NULL,
    origen      NVARCHAR(12)  NOT NULL DEFAULT 'BASE' CHECK (origen IN ('BASE','COMPRADO','ASESOR')),
    activo      BIT NOT NULL DEFAULT 1,
    orden       TINYINT NULL,
    CONSTRAINT uq_cb_correos UNIQUE (titular_id, correo)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_correos_empresa')
CREATE INDEX ix_cb_correos_empresa ON cb_correos (empresa_id, titular_id);

------------------------------------------------------------------ obligaciones (la base maestra)
IF OBJECT_ID('cb_obligaciones') IS NULL
CREATE TABLE cb_obligaciones (
    id                     INT IDENTITY PRIMARY KEY,
    empresa_id             INT NOT NULL REFERENCES empresas(id),
    operacion              NVARCHAR(40)  NOT NULL,     -- "No. Operación": llave de todos los cargues
    titular_id             INT NOT NULL,
    compra_id              INT NOT NULL,
    no_tarjeta             NVARCHAR(40)  NULL,
    ident_credito          NVARCHAR(20)  NULL,         -- consecutivo de la obligación dentro del cliente
    tipo_producto          NVARCHAR(80)  NULL,
    -- condiciones originales (las que migró el banco; no se modifican)
    valor_desembolso       DECIMAL(18,2) NULL,
    capital_inicial        DECIMAL(18,2) NOT NULL DEFAULT 0,   -- "Saldo Capital" migrado
    int_corrientes         DECIMAL(18,2) NULL,
    int_mora               DECIMAL(18,2) NULL,
    seguros                DECIMAL(18,2) NULL,
    otros_conceptos        DECIMAL(18,2) NULL,
    total_inicial          DECIMAL(18,2) NULL,
    valor_compra           DECIMAL(18,2) NULL,         -- CONFIDENCIAL: solo dirección (se filtra en la API y en descargas)
    valor_cuota            DECIMAL(18,2) NULL,
    reestructurado         NVARCHAR(20)  NULL,
    tasa                   NVARCHAR(60)  NULL,         -- llega como texto ("DTF + 25,23 %")
    cuotas_pactadas        INT NULL,
    cuotas_pagadas         INT NULL,
    cuotas_restantes       INT NULL,
    fecha_desembolso       DATE NULL,
    fecha_inicio_mora      DATE NULL,
    fecha_venc_final       DATE NULL,
    fecha_castigo          DATE NULL,
    fecha_ultimo_pago_banco DATE NULL,
    dias_mora_entregados   INT NULL,
    ciudad_origen          NVARCHAR(80)  NULL,
    pagaduria              NVARCHAR(160) NULL,
    sector                 NVARCHAR(80)  NULL,
    subsector              NVARCHAR(80)  NULL,
    otra_garantia          NVARCHAR(200) NULL,
    -- estado vivo (lo mueve la aplicación de pagos y las novedades)
    estado                 NVARCHAR(30)  NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','ABONANDO','CANCELADO','CANCELADO_CASA_EXTERNA','FALLECIDO','INSOLVENCIA','RECOMPRA','VENDIDO')),
    tipo_pago              NVARCHAR(20)  NULL CHECK (tipo_pago IN ('ABONO','ACUERDO_PAGO','ACUERDO_TERMINADO','PAGO_TOTAL','RECOMPRA')),
    valor_pagado           DECIMAL(18,2) NOT NULL DEFAULT 0,
    condonacion_capital    DECIMAL(18,2) NOT NULL DEFAULT 0,
    condonado_fallecido    DECIMAL(18,2) NOT NULL DEFAULT 0,
    capital_actual         DECIMAL(18,2) NOT NULL DEFAULT 0,   -- capital_inicial − (pagado + condonado)
    intereses_propios      DECIMAL(18,2) NOT NULL DEFAULT 0,   -- regla por definir (se causan desde la compra)
    fecha_ultimo_pago      DATE NULL,
    fecha_cancelacion      DATE NULL,
    cuotas_pactadas_acuerdo INT NULL,
    altura_cuota_acuerdo   INT NULL,
    casa_id                INT NULL,                  -- casa vigente (el historial está en cb_asignaciones)
    fecha_corte            DATE NULL,                  -- corte de la base con la que se cargó
    actualizado_en         DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT uq_cb_obligaciones UNIQUE (empresa_id, operacion),
    CONSTRAINT uq_cb_obligaciones_emp UNIQUE (empresa_id, id),
    CONSTRAINT fk_cb_oblig_titular FOREIGN KEY (empresa_id, titular_id) REFERENCES cb_titulares(empresa_id, id),
    CONSTRAINT fk_cb_oblig_compra FOREIGN KEY (empresa_id, compra_id) REFERENCES cb_compras(empresa_id, id),
    CONSTRAINT fk_cb_oblig_casa FOREIGN KEY (empresa_id, casa_id) REFERENCES cb_casas(empresa_id, id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_oblig_compra')
CREATE INDEX ix_cb_oblig_compra ON cb_obligaciones (empresa_id, compra_id, estado);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_oblig_titular')
CREATE INDEX ix_cb_oblig_titular ON cb_obligaciones (empresa_id, titular_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_oblig_casa')
CREATE INDEX ix_cb_oblig_casa ON cb_obligaciones (empresa_id, casa_id, estado);

IF OBJECT_ID('cb_documentos') IS NULL
CREATE TABLE cb_documentos (                           -- pagaré, endoso y cesión (el asesor ve qué existe)
    obligacion_id        INT PRIMARY KEY REFERENCES cb_obligaciones(id),
    empresa_id           INT NOT NULL REFERENCES empresas(id),
    pagare               NVARCHAR(20)  NULL,
    tipo_pagare          NVARCHAR(40)  NULL,
    codigo_pagare_fisico NVARCHAR(60)  NULL,
    custodio_fisico      NVARCHAR(120) NULL,
    codigo_pagare_desmat NVARCHAR(60)  NULL,
    custodio_desmat      NVARCHAR(120) NULL,
    carta_instrucciones  NVARCHAR(40)  NULL,
    endoso               NVARCHAR(40)  NULL,
    codigo_endoso_fisico NVARCHAR(60)  NULL,
    notificacion_cesion  NVARCHAR(40)  NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_documentos_empresa')
CREATE INDEX ix_cb_documentos_empresa ON cb_documentos (empresa_id, obligacion_id);

IF OBJECT_ID('cb_centrales') IS NULL
CREATE TABLE cb_centrales (                            -- reporte a centrales de riesgo
    obligacion_id       INT PRIMARY KEY REFERENCES cb_obligaciones(id),
    empresa_id          INT NOT NULL REFERENCES empresas(id),
    autorizacion        NVARCHAR(20)  NULL,            -- si no viene, se asume que sí
    reportado           NVARCHAR(20)  NULL,
    central             NVARCHAR(60)  NULL,
    credito_datacredito NVARCHAR(60)  NULL,            -- número con que aparece (homologación)
    credito_transunion  NVARCHAR(60)  NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_centrales_empresa')
CREATE INDEX ix_cb_centrales_empresa ON cb_centrales (empresa_id, obligacion_id);

IF OBJECT_ID('cb_centrales_mensual') IS NULL
CREATE TABLE cb_centrales_mensual (                    -- marca mensual de reporte
    obligacion_id INT NOT NULL REFERENCES cb_obligaciones(id),
    periodo       DATE NOT NULL,                       -- primer día del mes
    empresa_id    INT NOT NULL REFERENCES empresas(id),
    reportado     BIT NOT NULL,
    PRIMARY KEY (obligacion_id, periodo),
    CONSTRAINT ck_cb_centrales_mensual_periodo CHECK (DAY(periodo) = 1)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_centrales_mensual_empresa')
CREATE INDEX ix_cb_centrales_mensual_empresa ON cb_centrales_mensual (empresa_id, periodo);

IF OBJECT_ID('cb_codeudores') IS NULL
CREATE TABLE cb_codeudores (
    id             INT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    obligacion_id  INT NOT NULL REFERENCES cb_obligaciones(id),
    identificacion NVARCHAR(30)  NULL,
    nombre         NVARCHAR(200) NULL,
    telefono       NVARCHAR(40)  NULL,
    correo         NVARCHAR(160) NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_codeudores_empresa')
CREATE INDEX ix_cb_codeudores_empresa ON cb_codeudores (empresa_id, obligacion_id);

IF OBJECT_ID('cb_procesos_judiciales') IS NULL
CREATE TABLE cb_procesos_judiciales (                  -- lo actualiza el perfil jurídico
    obligacion_id       INT PRIMARY KEY REFERENCES cb_obligaciones(id),
    empresa_id          INT NOT NULL REFERENCES empresas(id),
    judicializado       NVARCHAR(20)  NULL,
    tipo_proceso        NVARCHAR(80)  NULL,
    etapa               NVARCHAR(120) NULL,
    radicado            NVARCHAR(60)  NULL,
    numero_juzgado      NVARCHAR(120) NULL,
    tipo_juzgado        NVARCHAR(80)  NULL,
    ciudad_juzgado      NVARCHAR(80)  NULL,
    abogado             NVARCHAR(160) NULL,
    telefono_abogado    NVARCHAR(40)  NULL,
    correo_abogado      NVARCHAR(160) NULL,
    fecha_demanda       DATE NULL,
    fecha_ultima_actuacion DATE NULL,
    actualizado_por     INT NULL REFERENCES usuarios(id),
    actualizado_en      DATETIME2 NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_judicial_empresa')
CREATE INDEX ix_cb_judicial_empresa ON cb_procesos_judiciales (empresa_id, obligacion_id);

IF OBJECT_ID('cb_insolvencias') IS NULL
CREATE TABLE cb_insolvencias (                         -- seguimiento del proceso (hoy solo hay un sí/no)
    id                 INT IDENTITY PRIMARY KEY,
    empresa_id         INT NOT NULL REFERENCES empresas(id),
    titular_id         INT NOT NULL REFERENCES cb_titulares(id),
    en_proceso         NVARCHAR(20)  NULL,
    centro_conciliacion NVARCHAR(160) NULL,
    fecha_ingreso      DATE NULL,
    tipo_proceso       NVARCHAR(80)  NULL,
    estado             NVARCHAR(80)  NULL,
    detalle            NVARCHAR(MAX) NULL,
    actualizado_por    INT NULL REFERENCES usuarios(id),
    actualizado_en     DATETIME2 NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_insolv_titular')
CREATE INDEX ix_cb_insolv_titular ON cb_insolvencias (empresa_id, titular_id);

IF OBJECT_ID('cb_novedades') IS NULL
CREATE TABLE cb_novedades (                            -- fallecido, suplantación, recompra, venta, paz y salvo de tercero
    id             INT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    obligacion_id  INT NOT NULL REFERENCES cb_obligaciones(id),
    tipo           NVARCHAR(30)  NOT NULL CHECK (tipo IN ('FALLECIDO','SUPLANTACION','RECOMPRA','VENTA','PAZ_SALVO_TERCERO')),
    fecha          DATE NULL,
    entidad        NVARCHAR(120) NULL,                 -- a quién se vendió / quién recompró
    pagada         BIT NULL,                           -- recompra: la entidad ya devolvió el dinero
    detalle        NVARCHAR(400) NULL,
    registrado_por INT NULL REFERENCES usuarios(id),
    registrado_en  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_novedades_oblig')
CREATE INDEX ix_cb_novedades_oblig ON cb_novedades (empresa_id, obligacion_id, tipo);

------------------------------------------------------------------ asignación y reparto (historial mensual)
IF OBJECT_ID('cb_asignaciones') IS NULL
CREATE TABLE cb_asignaciones (
    id             BIGINT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    obligacion_id  INT NOT NULL,
    periodo        DATE NOT NULL CHECK (DAY(periodo) = 1),   -- primer día del mes del reparto
    casa_id        INT NOT NULL,
    origen         NVARCHAR(14)  NOT NULL DEFAULT 'CARGUE' CHECK (origen IN ('CARGUE','REPARTO','REASIGNACION','HISTORICO')),
    desde          DATE NOT NULL,
    hasta          DATE NULL,                          -- nulo = vigente
    cargue_id      INT NULL REFERENCES cb_cargues(id),
    motivo         NVARCHAR(200) NULL,
    CONSTRAINT fk_cb_asig_oblig FOREIGN KEY (empresa_id, obligacion_id) REFERENCES cb_obligaciones(empresa_id, id),
    CONSTRAINT fk_cb_asig_casa FOREIGN KEY (empresa_id, casa_id) REFERENCES cb_casas(empresa_id, id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_asig_periodo')
CREATE INDEX ix_cb_asig_periodo ON cb_asignaciones (empresa_id, periodo, casa_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_asig_oblig')
CREATE INDEX ix_cb_asig_oblig ON cb_asignaciones (empresa_id, obligacion_id, desde);

------------------------------------------------------------------ gestión (histórica de las casas y la del aplicativo)
IF OBJECT_ID('cb_gestiones') IS NULL
CREATE TABLE cb_gestiones (
    id             BIGINT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    obligacion_id  INT NULL REFERENCES cb_obligaciones(id),
    identificacion NVARCHAR(30)  NULL,                 -- como llegó (para casos sin obligación)
    fecha          DATETIME2 NOT NULL,
    telefono       NVARCHAR(40)  NULL,
    accion         NVARCHAR(120) NULL,
    efecto         NVARCHAR(120) NULL,
    herramienta    NVARCHAR(60)  NULL,
    perfil_gestion NVARCHAR(60)  NULL,
    cuotas         INT NULL,
    valor_pago     DECIMAL(18,2) NULL,                 -- valor prometido
    fecha_pago     DATE NULL,
    observacion    NVARCHAR(4000) NULL,               -- la más larga real tiene ~3.100 caracteres
    casa_id        INT NULL REFERENCES cb_casas(id),
    usuario_id     INT NULL REFERENCES usuarios(id),   -- nulo en el histórico
    origen         NVARCHAR(12)  NOT NULL DEFAULT 'HISTORICO' CHECK (origen IN ('HISTORICO','APLICATIVO')),
    cargue_id      INT NULL REFERENCES cb_cargues(id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_gest_oblig')
CREATE INDEX ix_cb_gest_oblig ON cb_gestiones (empresa_id, obligacion_id, fecha);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_gest_fecha')
CREATE INDEX ix_cb_gest_fecha ON cb_gestiones (empresa_id, fecha, casa_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_gest_usuario')
CREATE INDEX ix_cb_gest_usuario ON cb_gestiones (empresa_id, usuario_id, fecha);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_gest_ident')
CREATE INDEX ix_cb_gest_ident ON cb_gestiones (empresa_id, identificacion);

------------------------------------------------------------------ recaudo: extracto, reportes de las casas, comprobantes, pagos
IF OBJECT_ID('cb_movimientos') IS NULL
CREATE TABLE cb_movimientos (                          -- extracto bancario (solo créditos de recaudo)
    id             BIGINT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    cuenta_id      INT NOT NULL REFERENCES cb_cuentas_recaudo(id),
    fecha          DATE NOT NULL,
    valor          DECIMAL(18,2) NOT NULL,
    descripcion    NVARCHAR(200) NULL,
    referencia     NVARCHAR(60)  NULL,
    llave          NVARCHAR(120) NOT NULL,             -- cuenta + fecha + valor + consecutivo: evita duplicados
    identificacion NVARCHAR(30)  NULL,                 -- cédula si el extracto o el cliente ya la trae
    es_recaudo     BIT NOT NULL DEFAULT 1,             -- 0 = intereses de la cuenta, reintegros, etc.
    estado         NVARCHAR(16)  NOT NULL DEFAULT 'SIN_IDENTIFICAR'
                   CHECK (estado IN ('SIN_IDENTIFICAR','IDENTIFICADO','APLICADO','BLOQUE','NO_RECAUDO','TRASLADO')),
    cargue_id      INT NULL REFERENCES cb_cargues(id),
    CONSTRAINT uq_cb_movimientos UNIQUE (empresa_id, llave),
    CONSTRAINT uq_cb_movimientos_emp UNIQUE (empresa_id, id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_mov_cuenta')
CREATE INDEX ix_cb_mov_cuenta ON cb_movimientos (empresa_id, cuenta_id, fecha);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_mov_estado')
CREATE INDEX ix_cb_mov_estado ON cb_movimientos (empresa_id, estado);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_mov_fecha')
CREATE INDEX ix_cb_mov_fecha ON cb_movimientos (empresa_id, fecha, valor);

IF OBJECT_ID('cb_reportes_pago') IS NULL
CREATE TABLE cb_reportes_pago (                        -- archivo de aplicación que envía cada casa
    id             BIGINT IDENTITY PRIMARY KEY,
    empresa_id     INT NOT NULL REFERENCES empresas(id),
    casa_id        INT NOT NULL REFERENCES cb_casas(id),
    reportado_en   DATETIME2 NULL,
    identificacion NVARCHAR(30)  NOT NULL,
    fecha_pago     DATE NULL,
    valor          DECIMAL(18,2) NOT NULL,
    cartera_texto  NVARCHAR(120) NULL,
    tipo_pago      NVARCHAR(40)  NULL,                 -- como lo reporta la casa (se valida contra el acuerdo)
    numero_cuota   NVARCHAR(20)  NULL,
    comprobante    NVARCHAR(200) NULL,
    revisado       NVARCHAR(40)  NULL,
    cargue_id      INT NULL REFERENCES cb_cargues(id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_rep_ident')
CREATE INDEX ix_cb_rep_ident ON cb_reportes_pago (empresa_id, identificacion, fecha_pago);

IF OBJECT_ID('cb_comprobantes') IS NULL
CREATE TABLE cb_comprobantes (                         -- imagen o PDF que sube el asesor o la casa
    id               BIGINT IDENTITY PRIMARY KEY,
    empresa_id       INT NOT NULL REFERENCES empresas(id),
    archivo          NVARCHAR(400) NOT NULL,           -- ruta en el almacenamiento (nunca en el repo)
    hash_archivo     CHAR(64)      NOT NULL,             -- SHA-256
    casa_id          INT NULL REFERENCES cb_casas(id),
    subido_por       INT NULL REFERENCES usuarios(id),
    periodo          DATE NULL,
    identificacion   NVARCHAR(30)  NULL,               -- del nombre del archivo o leída
    marca            NVARCHAR(16)  NULL CHECK (marca IN ('OK','NO_REGISTRA','NO_ES','SIN_MARCA')),   -- como llega hoy
    tipo_soporte     NVARCHAR(20)  NULL CHECK (tipo_soporte IN ('CORRESPONSAL','TRANSFERENCIA','BILLETERA','OTRO')),
    valor_leido      DECIMAL(18,2) NULL,
    fecha_leida      DATETIME2 NULL,                   -- fecha y hora del soporte (el pago se aplica con DATE)
    referencia_leida NVARCHAR(60)  NULL,
    convenio_leido   NVARCHAR(30)  NULL,
    banco_leido      NVARCHAR(80)  NULL,
    lectura          NVARCHAR(10)  NULL CHECK (lectura IN ('NOMBRE','IA','MANUAL')),
    confianza        DECIMAL(5,2)  NULL,
    estado           NVARCHAR(16)  NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE','CRUZADO','RECHAZADO','DUPLICADO')),
    cargue_id        INT NULL REFERENCES cb_cargues(id),
    CONSTRAINT uq_cb_comprobantes UNIQUE (empresa_id, hash_archivo)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_comp_ident')
CREATE INDEX ix_cb_comp_ident ON cb_comprobantes (empresa_id, identificacion, estado);

IF OBJECT_ID('cb_pagos') IS NULL
CREATE TABLE cb_pagos (                                -- pago aplicado a una obligación (histórico del ADA o del motor)
    id                  BIGINT IDENTITY PRIMARY KEY,
    empresa_id          INT NOT NULL REFERENCES empresas(id),
    obligacion_id       INT NOT NULL,
    movimiento_id       BIGINT NULL,                   -- nunca un pago aplicado sin movimiento (salvo histórico)
    reporte_id          BIGINT NULL REFERENCES cb_reportes_pago(id),
    comprobante_id      BIGINT NULL REFERENCES cb_comprobantes(id),
    fecha_pago          DATE NOT NULL,
    valor               DECIMAL(18,2) NOT NULL,
    tipo_pago           NVARCHAR(20)  NOT NULL CHECK (tipo_pago IN ('ABONO','ACUERDO_PAGO','ACUERDO_TERMINADO','PAGO_TOTAL','RECOMPRA')),
    aplica_capital      DECIMAL(18,2) NOT NULL DEFAULT 0,
    aplica_intereses    DECIMAL(18,2) NOT NULL DEFAULT 0,
    condonacion_capital DECIMAL(18,2) NOT NULL DEFAULT 0,
    condonacion_pct     DECIMAL(7,4)  NULL,
    cuota_numero        INT NULL,
    cuotas_pactadas     INT NULL,
    casa_id             INT NULL,
    canal_pago          NVARCHAR(60)  NULL,
    cuenta_id           INT NULL REFERENCES cb_cuentas_recaudo(id),
    mes_recaudo         DATE NULL CHECK (DAY(mes_recaudo) = 1),
    mes_factura         DATE NULL CHECK (DAY(mes_factura) = 1),
    origen              NVARCHAR(12)  NOT NULL CHECK (origen IN ('HISTORICO','MOTOR','MANUAL')),
    regla               NVARCHAR(60)  NULL,            -- qué regla del motor lo cruzó
    estado              NVARCHAR(12)  NOT NULL DEFAULT 'APLICADO' CHECK (estado IN ('PROPUESTO','APLICADO','REVERSADO')),
    aplicado_por        INT NULL REFERENCES usuarios(id),
    aplicado_en         DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    cargue_id           INT NULL REFERENCES cb_cargues(id),
    CONSTRAINT fk_cb_pagos_oblig FOREIGN KEY (empresa_id, obligacion_id) REFERENCES cb_obligaciones(empresa_id, id),
    CONSTRAINT fk_cb_pagos_mov FOREIGN KEY (empresa_id, movimiento_id) REFERENCES cb_movimientos(empresa_id, id),
    CONSTRAINT fk_cb_pagos_casa FOREIGN KEY (empresa_id, casa_id) REFERENCES cb_casas(empresa_id, id),
    CONSTRAINT ck_cb_pagos_movimiento CHECK (origen = 'HISTORICO' OR movimiento_id IS NOT NULL)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_oblig')
CREATE INDEX ix_cb_pagos_oblig ON cb_pagos (empresa_id, obligacion_id, fecha_pago);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_mov')
CREATE INDEX ix_cb_pagos_mov ON cb_pagos (empresa_id, movimiento_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_casa')
CREATE INDEX ix_cb_pagos_casa ON cb_pagos (empresa_id, casa_id, fecha_pago);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_mes')
CREATE INDEX ix_cb_pagos_mes ON cb_pagos (empresa_id, mes_recaudo);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_reporte')
CREATE INDEX ix_cb_pagos_reporte ON cb_pagos (empresa_id, reporte_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_comprobante')
CREATE INDEX ix_cb_pagos_comprobante ON cb_pagos (empresa_id, comprobante_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_pagos_cuenta')
CREATE INDEX ix_cb_pagos_cuenta ON cb_pagos (empresa_id, cuenta_id);

IF OBJECT_ID('cb_cruces') IS NULL
CREATE TABLE cb_cruces (                               -- rastro del motor: por qué casó cada movimiento
    id              BIGINT IDENTITY PRIMARY KEY,
    empresa_id      INT NOT NULL REFERENCES empresas(id),
    movimiento_id   BIGINT NOT NULL REFERENCES cb_movimientos(id),
    obligacion_id   INT NULL REFERENCES cb_obligaciones(id),
    reporte_id      BIGINT NULL REFERENCES cb_reportes_pago(id),
    comprobante_id  BIGINT NULL REFERENCES cb_comprobantes(id),
    regla           NVARCHAR(60)  NOT NULL,
    puntaje         DECIMAL(5,2)  NOT NULL,
    decision        NVARCHAR(12)  NOT NULL DEFAULT 'PROPUESTO' CHECK (decision IN ('PROPUESTO','ACEPTADO','RECHAZADO')),
    corrida         NVARCHAR(40)  NOT NULL,            -- identificador de la ejecución del motor
    creado_en       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_cruces_mov')
CREATE INDEX ix_cb_cruces_mov ON cb_cruces (empresa_id, movimiento_id, corrida);

------------------------------------------------------------------ política de condonación real
IF OBJECT_ID('cb_politica_unico') IS NULL
CREATE TABLE cb_politica_unico (                       -- pago único: % de condonación de capital por franja de saldo
    id            INT IDENTITY PRIMARY KEY,
    empresa_id    INT NOT NULL REFERENCES empresas(id),
    vigente_desde DATE NOT NULL,
    saldo_desde   DECIMAL(18,2) NOT NULL,
    saldo_hasta   DECIMAL(18,2) NULL,
    pct_minimo    DECIMAL(5,2) NOT NULL CHECK (pct_minimo BETWEEN 0 AND 100),
    pct_maximo    DECIMAL(5,2) NOT NULL CHECK (pct_maximo BETWEEN 0 AND 100),
    pct_especial  DECIMAL(5,2) NOT NULL CHECK (pct_especial BETWEEN 0 AND 100),
    CONSTRAINT uq_cb_politica_unico UNIQUE (empresa_id, vigente_desde, saldo_desde)
);
IF OBJECT_ID('cb_politica_plazos') IS NULL
CREATE TABLE cb_politica_plazos (                      -- pago a plazos: % por franja y número de cuotas (2 a 6)
    id            INT IDENTITY PRIMARY KEY,
    empresa_id    INT NOT NULL REFERENCES empresas(id),
    vigente_desde DATE NOT NULL,
    saldo_desde   DECIMAL(18,2) NOT NULL,
    saldo_hasta   DECIMAL(18,2) NULL,
    cuotas        TINYINT NOT NULL,
    pct           DECIMAL(5,2) NOT NULL CHECK (pct BETWEEN 0 AND 100),
    CONSTRAINT uq_cb_politica_plazos UNIQUE (empresa_id, vigente_desde, saldo_desde, cuotas)
);

IF NOT EXISTS (SELECT 1 FROM migraciones WHERE nombre = 'cb_0001_modelo')
INSERT INTO migraciones (nombre) VALUES ('cb_0001_modelo');
