"""Conteos de verificación de la carga (solo cifras agregadas, sin datos personales).
Corre contra la base local o contra la del cliente en Azure (variable COBRANZAS_DB), para comparar las mismas cifras.
Uso: python -X utf8 herramientas/cargue/conteos.py"""
from comun import conectar

CONSULTAS = [
    ('obligaciones', 'SELECT COUNT(*) FROM cb_obligaciones'),
    ('titulares', 'SELECT COUNT(*) FROM cb_titulares'),
    ('telefonos', 'SELECT COUNT(*) FROM cb_telefonos'),
    ('correos', 'SELECT COUNT(*) FROM cb_correos'),
    ('capital_inicial', 'SELECT CAST(SUM(capital_inicial) AS DECIMAL(20,2)) FROM cb_obligaciones'),
    ('capital_actual', 'SELECT CAST(SUM(capital_actual) AS DECIMAL(20,2)) FROM cb_obligaciones'),
    ('valor_pagado', 'SELECT CAST(SUM(valor_pagado) AS DECIMAL(20,2)) FROM cb_obligaciones'),
    ('total_inicial', 'SELECT CAST(SUM(total_inicial) AS DECIMAL(20,2)) FROM cb_obligaciones'),
    ('procesos_judiciales', 'SELECT COUNT(*) FROM cb_procesos_judiciales'),
    ('insolvencias', 'SELECT COUNT(*) FROM cb_insolvencias'),
    ('novedades', 'SELECT COUNT(*) FROM cb_novedades'),
    ('asignaciones_historicas', "SELECT COUNT(*) FROM cb_asignaciones WHERE origen='HISTORICO'"),
    ('asignaciones_noviembre', "SELECT COUNT(*) FROM cb_asignaciones WHERE periodo='2026-11-01'"),
    ('obligaciones_sin_casa_vigente', 'SELECT COUNT(*) FROM cb_obligaciones WHERE casa_id IS NULL'),
    ('pagos_historicos', "SELECT COUNT(*) FROM cb_pagos WHERE origen='HISTORICO'"),
    ('pagos_historicos_valor', "SELECT CAST(SUM(valor) AS DECIMAL(20,2)) FROM cb_pagos WHERE origen='HISTORICO'"),
    ('gestiones', 'SELECT COUNT(*) FROM cb_gestiones'),
    ('gestiones_con_obligacion', 'SELECT COUNT(*) FROM cb_gestiones WHERE obligacion_id IS NOT NULL'),
    ('movimientos', 'SELECT COUNT(*) FROM cb_movimientos'),
    ('movimientos_valor', 'SELECT CAST(SUM(valor) AS DECIMAL(20,2)) FROM cb_movimientos'),
    ('cuentas_recaudo', 'SELECT COUNT(*) FROM cb_cuentas_recaudo'),
    ('reportes_pago', 'SELECT COUNT(*) FROM cb_reportes_pago'),
    ('reportes_pago_valor', 'SELECT CAST(SUM(valor) AS DECIMAL(20,2)) FROM cb_reportes_pago'),
    ('comprobantes', 'SELECT COUNT(*) FROM cb_comprobantes'),
    ('casas', 'SELECT COUNT(*) FROM cb_casas'),
    ('duenos/carteras/compras', "SELECT CONCAT((SELECT COUNT(*) FROM cb_duenos),'/',(SELECT COUNT(*) FROM cb_carteras),'/',(SELECT COUNT(*) FROM cb_compras))"),
]


def main():
    cur = conectar().cursor()
    for nombre, sql in CONSULTAS:
        print(f'{nombre:32s} {cur.execute(sql).fetchone()[0]}')


if __name__ == '__main__':
    main()
