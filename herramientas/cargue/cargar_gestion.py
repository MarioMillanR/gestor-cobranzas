"""Carga la gestión histórica de las casas (consolidados mensuales) a cb_gestiones.
Agosto viene en tres hojas (Manual, Correo y WhatsApp) con columnas propias (HOMOLOGACION, PERFIL GESTION); septiembre y
octubre en una sola hoja con el formato de la plantilla de gestión diaria."""
import collections
import pandas as pd
from comun import ident, txt, num, entero, fecha, fechahora, clave, casa_normal, columnas, registrar_cargue, actualizar_cargue, insertar, INSUMO
from cargar_ada import asegurar_casas

CARPETA = INSUMO / '03_bases' / 'consolidados'
HOJAS = {'Consolidado Agosto.xlsx': ['Manual', 'Correo', 'WhatsApp'],
         'Consolidado Septiembre.xlsx': ['Hoja1'],
         'Consolidado Octubre.xlsx': ['Data']}


def col(df, *candidatas):
    claves = {clave(c): c for c in df.columns}
    for cand in candidatas:
        for k, c in claves.items():
            if cand in k:
                return c
    return None


def cargar(cur, emp, aviso=print):
    oid = dict(cur.execute('SELECT operacion, id FROM cb_obligaciones WHERE empresa_id=?', emp).fetchall())
    for archivo, hojas in HOJAS.items():
        ruta = CARPETA / archivo
        cg = registrar_cargue(cur, emp, 'GESTION', ruta)
        total, filas, rech = 0, [], collections.Counter()
        for hoja in hojas:
            df = columnas(pd.read_excel(ruta, sheet_name=hoja, engine='calamine', dtype=object))
            c = dict(doc=col(df, 'DOCUMENTO'), obl=col(df, 'OBLIGACION'), fecha=col(df, 'FECHA DE GESTION'),
                     tel=col(df, 'TEL CONTACTO'), accion=col(df, 'NOMBRE DE LA ACCION'),
                     efecto=col(df, 'NOMBRE DEL EFECTO', 'HOMOLOGACION'), herr=col(df, 'HERRAMIENTA'),
                     perfil=col(df, 'PERFIL GESTION'), cuotas=col(df, 'NUMERO CUOTAS'), valor=col(df, 'VALOR DE PAGO'),
                     fpago=col(df, 'FECHA DE PAGO'), obs=col(df, 'OBSERVACION'), casa=col(df, 'CASA'))
            g = lambda r, k: r[c[k]] if c[k] else None
            vistas = collections.Counter(txt(x) for x in df[c['casa']] if txt(x)) if c['casa'] else {}
            casas = asegurar_casas(cur, emp, vistas)
            for r in df.to_dict('records'):
                total += 1
                f = fechahora(g(r, 'fecha'))
                if not f:
                    rech['sin_fecha'] += 1
                    continue
                op = ident(g(r, 'obl'))
                filas.append((emp, oid.get(op), ident(g(r, 'doc')), f, txt(g(r, 'tel'), 40), txt(g(r, 'accion'), 120),
                              txt(g(r, 'efecto'), 120), txt(g(r, 'herr'), 60), txt(g(r, 'perfil'), 60), entero(g(r, 'cuotas')),
                              num(g(r, 'valor')), fecha(g(r, 'fpago')), txt(g(r, 'obs')), casas.get(casa_normal(g(r, 'casa'))),
                              'HISTORICO', cg))
                if op and op not in oid:
                    rech['obligacion_no_esta_en_la_base'] += 1
        insertar(cur, 'cb_gestiones', ['empresa_id', 'obligacion_id', 'identificacion', 'fecha', 'telefono', 'accion', 'efecto',
                                       'herramienta', 'perfil_gestion', 'cuotas', 'valor_pago', 'fecha_pago', 'observacion',
                                       'casa_id', 'origen', 'cargue_id'], filas, lote=10000)
        actualizar_cargue(cur, cg, total, len(filas), rech['sin_fecha'], {'avisos': dict(rech)})
        aviso(f'gestión {archivo}: {len(filas)} de {total} · {dict(rech)}')
