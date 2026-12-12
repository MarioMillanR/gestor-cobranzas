-- Prueba con la base real (decisión de Mario 2026-12-12). Lo corre Infraestructura en sqldb-prueba-cobranzas.
-- Pone en usuarios.casa el id de cb_casas de las 6 casas con más obligaciones asignadas en el último periodo:
-- la interna más grande para asesor04–07 y las 5 externas más grandes para cada coordinador y sus asesores
-- (mismo orden de la semilla: coordinador08+asesor09–11, coordinador12+asesor13–15, coordinador16+asesor17–18,
--  coordinador19+asesor20–21, coordinador22+asesor23–24). No escribe nombres: solo ids.
DECLARE @emp INT = (SELECT id FROM empresas WHERE clave = 'zenit');   -- clave de la empresa de la prueba
DECLARE @per DATE = (SELECT MAX(periodo) FROM cb_asignaciones WHERE empresa_id = @emp);
WITH c AS (SELECT a.casa_id, k.tipo, COUNT(*) n FROM cb_asignaciones a JOIN cb_casas k ON k.id = a.casa_id
           WHERE a.empresa_id = @emp AND a.periodo = @per GROUP BY a.casa_id, k.tipo),
     i AS (SELECT TOP 1 casa_id FROM c WHERE tipo = 'INTERNA' ORDER BY n DESC),
     e AS (SELECT casa_id, ROW_NUMBER() OVER (ORDER BY n DESC) r FROM c WHERE tipo = 'EXTERNA')
UPDATE u SET casa = CAST(x.casa_id AS NVARCHAR(60))
FROM usuarios u JOIN (
  SELECT usuario, casa_id FROM (VALUES ('asesor04',0),('asesor05',0),('asesor06',0),('asesor07',0),
     ('coordinador08',1),('asesor09',1),('asesor10',1),('asesor11',1),('coordinador12',2),('asesor13',2),('asesor14',2),('asesor15',2),
     ('coordinador16',3),('asesor17',3),('asesor18',3),('coordinador19',4),('asesor20',4),('asesor21',4),
     ('coordinador22',5),('asesor23',5),('asesor24',5)) v(usuario, g)
  CROSS APPLY (SELECT CASE WHEN v.g = 0 THEN (SELECT casa_id FROM i) ELSE (SELECT casa_id FROM e WHERE r = v.g) END casa_id) z
) x ON x.usuario = u.usuario
WHERE u.empresa_id = @emp;
SELECT usuario, perfil, casa FROM usuarios WHERE empresa_id = @emp ORDER BY usuario;
