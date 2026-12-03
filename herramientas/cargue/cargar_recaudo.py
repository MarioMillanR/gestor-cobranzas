"""Carga el recaudo: el extracto bancario (con sus cuentas y la cartera de cada cuenta), los reportes de pago de las
casas (PAGOS_<casa>) y el índice de comprobantes (archivo, hash, cédula, marca y valor leídos del nombre).
Los comprobantes no se copian: se registra la ruta dentro de 01_insumo."""
import collections, datetime as dt, re
import pandas as pd
from comun import (ident, txt, num, entero, fecha, fechahora, clave, casa_normal, columnas, huella, registrar_cargue,
                   actualizar_cargue, insertar, INSUMO, RAIZ)
from cargar_ada import asegurar_casas

EXTRACTO = INSUMO / '06_extractos_y_comprobantes' / '02_extractos_bancarios' / 'PAGO.xlsx'
REPORTES = INSUMO / '06_extractos_y_comprobantes' / '03_aplicacion_casas'
COMPROBANTES = INSUMO / '06_extractos_y_comprobantes' / '01_comprobantes'
NO_RECAUDO = ('ABONO INTERESES',)            # créditos de la cuenta que no son pagos de clientes
EXT_SOPORTE = {'.jpg', '.jpeg', '.png', '.pdf'}


def vaciar(cur, emp):
    """Permite volver a correr esta parte sin duplicar (solo borra lo del recaudo, no el histórico del ADA)."""
    cur.execute("DELETE FROM cb_cruces WHERE empresa_id=?", emp)
    cur.execute("DELETE FROM cb_pagos WHERE empresa_id=? AND origen <> 'HISTORICO'", emp)
    for t in ('cb_comprobantes', 'cb_reportes_pago', 'cb_movimientos', 'cb_cuenta_carteras', 'cb_cuentas_recaudo'):
        cur.execute(f'DELETE FROM {t} WHERE empresa_id=?', emp)
    cur.execute("DELETE FROM cb_cargues WHERE empresa_id=? AND tipo IN ('EXTRACTO','REPORTE_PAGO','COMPROBANTES')", emp)


def cargar(cur, emp, aviso=print):
    vaciar(cur, emp)
    extracto(cur, emp, aviso)
    reportes(cur, emp, aviso)
    comprobantes(cur, emp, aviso)


def extracto(cur, emp, aviso):
    df = columnas(pd.read_excel(EXTRACTO, engine='calamine', dtype=object))
    cg = registrar_cargue(cur, emp, 'EXTRACTO', EXTRACTO)
    # cuentas y su cartera: el nombre del extracto se busca como cartera y, si no, como dueño
    carteras = cur.execute('SELECT c.id, c.nombre, d.nombre FROM cb_carteras c JOIN cb_duenos d ON d.id=c.dueno_id WHERE c.empresa_id=?', emp).fetchall()
    cuentas, sin_cartera = {}, []
    for cta, cart in sorted({(txt(a), txt(b)) for a, b in zip(df['Cuenta'], df['Cartera']) if txt(a)}):
        if cta not in cuentas:
            cur.execute("INSERT INTO cb_cuentas_recaudo (empresa_id, banco, numero) OUTPUT INSERTED.id VALUES (?, 'POR DEFINIR', ?)", emp, cta)
            cuentas[cta] = cur.fetchone()[0]
        k = clave(cart)
        ids = [i for i, n, d in carteras if clave(n) == k] or [i for i, n, d in carteras if k and k in clave(d)]
        if not ids:
            sin_cartera.append(cart)
        for i in ids:
            cur.execute('IF NOT EXISTS (SELECT 1 FROM cb_cuenta_carteras WHERE cuenta_id=? AND cartera_id=?) '
                        'INSERT INTO cb_cuenta_carteras (cuenta_id, cartera_id, empresa_id) VALUES (?,?,?)',
                        cuentas[cta], i, cuentas[cta], i, emp)
    filas, vistas, rech = [], collections.Counter(), collections.Counter()
    for r in df.to_dict('records'):
        f, v = fecha(r['Fecha']), num(r['Valor'])
        if not f or v is None:
            rech['fecha_o_valor_invalido'] += 1
            continue
        base = txt(r['Llave'], 100) or f"{txt(r['Cuenta'])}-{f:%d%m%Y}-{v}"
        vistas[base] += 1
        llave = base if vistas[base] == 1 else f'{base}#{vistas[base]}'     # mismo valor el mismo día: consecutivo
        desc = txt(r['Descripcion'], 200)
        es_rec = 0 if desc and clave(desc).startswith(NO_RECAUDO) else 1
        ced = ident(r['Cedula'])
        estado = 'NO_RECAUDO' if not es_rec else ('IDENTIFICADO' if ced else 'SIN_IDENTIFICAR')
        filas.append((emp, cuentas[txt(r['Cuenta'])], f, v, desc, ident(r['Ref 1']), llave, ced, es_rec, estado, cg))
    insertar(cur, 'cb_movimientos', ['empresa_id', 'cuenta_id', 'fecha', 'valor', 'descripcion', 'referencia', 'llave',
                                     'identificacion', 'es_recaudo', 'estado', 'cargue_id'], filas)
    actualizar_cargue(cur, cg, len(df), len(filas), sum(rech.values()),
                      {'rechazos': dict(rech), 'cuentas': len(cuentas), 'carteras_sin_cruce': sin_cartera,
                       'llaves_repetidas': sum(1 for n in vistas.values() if n > 1)})
    aviso(f'extracto: {len(filas)} movimientos en {len(cuentas)} cuentas · sin cartera: {sin_cartera} · {dict(rech)}')


def reportes(cur, emp, aviso):
    for ruta in sorted(REPORTES.rglob('PAGOS_*.xlsx')):
        nombre_casa = ruta.stem.split('_', 1)[1]
        casas = asegurar_casas(cur, emp, {nombre_casa: 1})
        casa = casas[casa_normal(nombre_casa)]
        df = columnas(pd.read_excel(ruta, engine='calamine', dtype=object))
        cg = registrar_cargue(cur, emp, 'REPORTE_PAGO', ruta)
        get = lambda r, *ks: next((r[k] for k in ks if k in r), None)
        filas, rech = [], collections.Counter()
        for r in df.to_dict('records'):
            ced, v = ident(get(r, 'N° de Identificacion', 'Nº de Identificacion')), num(r.get('Valor Pago'))
            if not ced or v is None:
                rech['sin_cedula_o_valor'] += 1
                continue
            filas.append((emp, casa, fechahora(r.get('Fecha / Hora')), ced, fecha(r.get('Fecha pago')), v,
                          txt(r.get('Cartera'), 120), txt(r.get('Tipo de pago'), 40), txt(r.get('Numero de Cuota'), 20),
                          txt(r.get('COMPROBANTE'), 200), txt(r.get('REVISADO'), 40), cg))
        insertar(cur, 'cb_reportes_pago', ['empresa_id', 'casa_id', 'reportado_en', 'identificacion', 'fecha_pago', 'valor',
                                           'cartera_texto', 'tipo_pago', 'numero_cuota', 'comprobante', 'revisado', 'cargue_id'], filas)
        actualizar_cargue(cur, cg, len(df), len(filas), sum(rech.values()), {'rechazos': dict(rech)})
        aviso(f'reporte {ruta.name}: {len(filas)} de {len(df)}')


def leer_nombre(nombre):
    """Cédula, marca y valor desde el nombre del archivo (así los nombra hoy la compradora)."""
    n = nombre.upper()
    marca = 'NO_REGISTRA' if 'NO_REGISTRA' in n else 'NO_ES' if 'NO_ES' in n else 'OK' if re.search(r'_OK\b|__OK|_OK\.', n + '.') else 'SIN_MARCA'
    m = re.search(r'(\d{5,12})', re.sub(r'\$\s*[\d\.\,]+', ' ', n))
    v = re.search(r'\$\s*([\d\.\,]+)', n)
    return (m.group(1) if m else None), marca, (num(v.group(1)) if v else None)


def comprobantes(cur, emp, aviso):
    cg = registrar_cargue(cur, emp, 'COMPROBANTES', COMPROBANTES)
    filas, hashes, rech = [], set(), collections.Counter()
    for carpeta in sorted(p for p in COMPROBANTES.iterdir() if p.is_dir()):
        m = re.match(r'(\d{4})-(\d{2})_(.+)', carpeta.name)
        periodo = dt.date(int(m.group(1)), int(m.group(2)), 1) if m else None
        casa = None
        if m:
            casa = asegurar_casas(cur, emp, {m.group(3): 1}).get(casa_normal(m.group(3)))
        for arch in sorted(carpeta.rglob('*')):
            if not arch.is_file() or arch.suffix.lower() not in EXT_SOPORTE:
                if arch.is_file():
                    rech['no_es_soporte'] += 1
                continue
            h = huella(arch)
            if h in hashes:
                rech['duplicado_exacto'] += 1
                continue
            hashes.add(h)
            ced, marca, valor = leer_nombre(arch.name)
            # la carpeta del día (07__, 21__OK…) también trae marca en la casa B
            if marca == 'SIN_MARCA' and arch.parent != carpeta and arch.parent.name.upper().endswith('OK'):
                marca = 'OK'
            filas.append((emp, str(arch.relative_to(RAIZ)), h, casa, periodo, ced, marca, valor, 'NOMBRE', 'PENDIENTE', cg))
    insertar(cur, 'cb_comprobantes', ['empresa_id', 'archivo', 'hash_archivo', 'casa_id', 'periodo', 'identificacion', 'marca',
                                      'valor_leido', 'lectura', 'estado', 'cargue_id'], filas)
    actualizar_cargue(cur, cg, len(filas) + sum(rech.values()), len(filas), sum(rech.values()), {'avisos': dict(rech)})
    aviso(f'comprobantes: {len(filas)} · {dict(rech)}')
