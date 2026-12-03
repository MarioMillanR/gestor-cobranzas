-- SOLO BASE LOCAL (cobranzas_dev). No va a Azure ni a Plataforma: la fila cruda del ADA (≈1,4 GB) se queda en el PC.
-- Una copia por obligación (la del último cargue del ADA), comprimida.
IF OBJECT_ID('cb_obligaciones_original') IS NULL
CREATE TABLE cb_obligaciones_original (
    obligacion_id INT PRIMARY KEY REFERENCES cb_obligaciones(id),
    empresa_id    INT NOT NULL REFERENCES empresas(id),
    cargue_id     INT NOT NULL REFERENCES cb_cargues(id),
    datos         VARBINARY(MAX) NOT NULL              -- COMPRESS(JSON {columna original: valor}); se lee con DECOMPRESS
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_cb_original_empresa')
CREATE INDEX ix_cb_original_empresa ON cb_obligaciones_original (empresa_id, cargue_id);
