"""Vacía los datos del piloto en cobranzas_dev y vuelve a cargar todo el insumo real, en orden.
Uso: python -X utf8 herramientas/cargue/cargar_todo.py [ada] [asignacion] [gestion] [recaudo]
Sin argumentos carga todo. Cada parte queda registrada en cb_cargues.
Base remota (COBRANZAS_DB + COBRANZAS_EMPRESA): si ya tiene cartera hay que agregar --confirmar-borrado, y se niega si el
aplicativo ya escribió datos propios (guardia_borrado en comun.py)."""
import sys, time
from comun import conectar, empresa_id, guardia_borrado

ORDEN_BORRADO = ['cb_cruces', 'cb_pagos', 'cb_comprobantes', 'cb_reportes_pago', 'cb_movimientos', 'cb_gestiones',
                 'cb_asignaciones', 'cb_novedades', 'cb_insolvencias', 'cb_procesos_judiciales', 'cb_codeudores',
                 'cb_centrales_mensual', 'cb_centrales', 'cb_documentos', 'cb_obligaciones_original', 'cb_cambios',
                 'cb_obligaciones', 'cb_correos', 'cb_telefonos', 'cb_lista_negra', 'cb_titulares', 'cb_cargues',
                 'cb_cuenta_carteras', 'cb_cuentas_recaudo', 'cb_casa_alias', 'cb_casas', 'cb_compras', 'cb_carteras',
                 'cb_duenos', 'cb_politica_plazos', 'cb_politica_unico']


def vaciar(cur, emp):
    for t in ORDEN_BORRADO:
        if cur.execute('SELECT OBJECT_ID(?)', t).fetchone()[0]:     # la copia cruda del ADA solo existe en local
            cur.execute(f'DELETE FROM {t} WHERE empresa_id = ?', emp)


def main(args):
    confirmado = '--confirmar-borrado' in args
    partes = [a for a in args if not a.startswith('--')] or ['ada', 'asignacion', 'gestion', 'recaudo']
    con = conectar()
    cur = con.cursor()
    emp = empresa_id(cur)
    guardia_borrado(cur, emp, confirmado)
    t0 = time.time()
    if 'ada' in partes:
        vaciar(cur, emp)
        con.commit()
        import cargar_ada
        cargar_ada.cargar(cur, emp)
        con.commit()
        print(f'ADA listo en {time.time() - t0:.0f} s')
    for nombre in ('asignacion', 'gestion', 'recaudo'):
        if nombre in partes:
            t = time.time()
            mod = __import__(f'cargar_{nombre}')
            mod.cargar(cur, emp)
            con.commit()
            print(f'{nombre} listo en {time.time() - t:.0f} s')
    print(f'TOTAL {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main(sys.argv[1:])
