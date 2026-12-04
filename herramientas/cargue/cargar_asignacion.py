"""Carga la asignación general de noviembre: cierra la asignación anterior de cada obligación, crea la de noviembre
y deja la casa vigente en cb_obligaciones. Las asignaciones por casa son la general partida por casa (verificado el
2026-12-03), así que basta con la general."""
import collections, datetime as dt
import pandas as pd
from comun import ident, txt, casa_normal, columnas, registrar_cargue, actualizar_cargue, insertar, INSUMO
from cargar_ada import asegurar_casas

ARCHIVO = INSUMO / '05_asignaciones' / '2026-11' / 'Asignacion General Noviembre.xlsx'
PERIODO = dt.date(2026, 11, 1)


def cargar(cur, emp, aviso=print):
    df = columnas(pd.read_excel(ARCHIVO, engine='calamine', dtype=object,
                                usecols=lambda c: str(c).strip().startswith(('No. Operaci', 'Casa de Cobro'))))
    col_casa = [c for c in df.columns if c.startswith('Casa de Cobro')][0]
    # volver a correr sin duplicar: se quita solo lo cargado por archivo en este periodo (nunca repartos ni reasignaciones)
    cur.execute("DELETE FROM cb_asignaciones WHERE empresa_id=? AND periodo=? AND origen='CARGUE'", emp, PERIODO)
    cur.execute("DELETE FROM cb_cargues WHERE empresa_id=? AND tipo='ASIGNACION' AND fecha_corte=?", emp, PERIODO)
    cg = registrar_cargue(cur, emp, 'ASIGNACION', ARCHIVO, fecha_corte=PERIODO)
    casas = asegurar_casas(cur, emp, collections.Counter(txt(x) for x in df[col_casa] if txt(x)))
    oid = dict(cur.execute('SELECT operacion, id FROM cb_obligaciones WHERE empresa_id=?', emp).fetchall())
    filas, rech, nuevas_casa = [], collections.Counter(), []
    for op, cs in zip(df['No. Operación'], df[col_casa]):
        o = oid.get(ident(op))
        n = casa_normal(cs)
        if not o:
            rech['operacion_no_esta_en_la_base'] += 1
            continue
        if not n:
            rech['sin_casa'] += 1
            continue
        filas.append((emp, o, PERIODO, casas[n], 'CARGUE', PERIODO, None, cg))
        nuevas_casa.append((casas[n], o))
    # cerrar lo vigente de esas obligaciones antes de abrir noviembre
    cur.execute('UPDATE cb_asignaciones SET hasta=? WHERE empresa_id=? AND hasta IS NULL AND periodo < ?',
                PERIODO - dt.timedelta(days=1), emp, PERIODO)
    cur.execute("DELETE FROM cb_asignaciones WHERE empresa_id=? AND periodo=? AND origen='CARGUE'", emp, PERIODO)
    insertar(cur, 'cb_asignaciones', ['empresa_id', 'obligacion_id', 'periodo', 'casa_id', 'origen', 'desde', 'hasta', 'cargue_id'], filas)
    cur.fast_executemany = True
    if nuevas_casa:
        cur.executemany('UPDATE cb_obligaciones SET casa_id=? WHERE id=?', nuevas_casa)
    # las que no vienen en el reparto de noviembre quedan sin casa vigente (su historial sigue en cb_asignaciones)
    cur.execute('UPDATE cb_obligaciones SET casa_id=NULL WHERE empresa_id=? AND id NOT IN '
                '(SELECT obligacion_id FROM cb_asignaciones WHERE empresa_id=? AND periodo=?)', emp, emp, PERIODO)
    sin_vigente = cur.rowcount
    actualizar_cargue(cur, cg, len(df), len(filas), sum(rech.values()),
                      {'rechazos': dict(rech), 'sin_casa_vigente_no_estan_en_noviembre': sin_vigente})
    aviso(f'asignación de noviembre: {len(filas)} de {len(df)} · rechazos {dict(rech)} · sin casa vigente {sin_vigente}')
