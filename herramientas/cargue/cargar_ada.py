"""Carga el ADA (base maestra) a cobranzas_dev: catálogos, titulares, teléfonos, correos, obligaciones con su fila
original, documentos, centrales, codeudores, procesos judiciales, insolvencias, novedades, el historial de asignación
de las columnas mensuales y los pagos históricos de la hoja Recaudo.

Las relaciones y las rarezas que se tratan están en docs/ada-corte-septiembre-analisis-2026-11-12.md."""
import collections, datetime as dt, gzip, re
import pyodbc
import pandas as pd
from comun import (SIN_ORIGINAL, txt, ident, num, entero, fecha, clave, codigo, columnas, a_json, casa_normal, casa_tipo,
                   registrar_cargue, actualizar_cargue, insertar, INSUMO)

# ADA vigente: entrega del 3/12, corte a octubre (docs/ada-entrega-2026-12-03-contraste.md). El de septiembre queda en
# 01_insumo/03_bases/ADA_Consolidada_corte sep/ como referencia.
ARCHIVO = INSUMO / '03_bases' / 'ADA_Consolidada_entrega_2026-12-03' / 'ADA_Consolidada_ENTREGA DATAMARK.xlsx'
CORTE = dt.date(2026, 10, 31)
TIPO_PAGO = {'PAGO_TOTAL': 'PAGO_TOTAL', 'ACUERDO_DE_PAGO': 'ACUERDO_PAGO', 'ACUERDO_TERMINADO': 'ACUERDO_TERMINADO',
             'ABONO': 'ABONO', 'RECOMPRA_BANCO': 'RECOMPRA', 'RECOMPRA': 'RECOMPRA'}
TELS = [f'Celular {i}' for i in range(1, 8)] + [f'Telefono {i}' for i in range(1, 6)]


def periodo_columna(nombre):
    """'2027-04-08 00:00:00' -> 2026-04-01 (el cliente escribió 2027 por 2026 de abril a julio)."""
    m = re.match(r'(\d{4})-(\d{2})-\d{2}', nombre)
    if not m:
        return None
    a, mes = int(m.group(1)), int(m.group(2))
    if a == 2027 and mes in (4, 5, 6, 7):
        a = 2026
    return dt.date(a, mes, 1)


def cargar(cur, emp, aviso=print):
    df = columnas(pd.read_excel(ARCHIVO, sheet_name='ADA_Consolidada', engine='calamine', dtype=object))
    vacias = df['No. Operación'].map(ident).isna()
    df = df[~vacias].reset_index(drop=True)          # la entrega del 3/12 trae 18 filas finales sin operación
    aviso(f'ADA leído: {len(df)} filas, {len(df.columns)} columnas · sin operación descartadas: {int(vacias.sum())}')
    cg = registrar_cargue(cur, emp, 'ADA', ARCHIVO, fecha_corte=CORTE)
    rech = collections.Counter()

    # ---------------- catálogos
    duenos, carteras, compras = {}, {}, {}
    for d in sorted({txt(x) for x in df['Dueño Cartera'] if txt(x)}):
        cur.execute('INSERT INTO cb_duenos (empresa_id, nombre) OUTPUT INSERTED.id VALUES (?,?)', emp, d)
        duenos[d] = cur.fetchone()[0]
    for (d, c) in sorted({(txt(a), txt(b)) for a, b in zip(df['Dueño Cartera'], df['Cartera']) if txt(a) and txt(b)}):
        cur.execute('INSERT INTO cb_carteras (empresa_id, dueno_id, nombre) OUTPUT INSERTED.id VALUES (?,?,?)', emp, duenos[d], c)
        carteras[(d, c)] = cur.fetchone()[0]
    for (d, c, k) in sorted({(txt(a), txt(b), txt(e)) for a, b, e in zip(df['Dueño Cartera'], df['Cartera'], df['Compra'])
                             if txt(a) and txt(b) and txt(e)}):
        cur.execute('INSERT INTO cb_compras (empresa_id, cartera_id, nombre) OUTPUT INSERTED.id VALUES (?,?,?)',
                    emp, carteras[(d, c)], k)
        compras[(d, c, k)] = cur.fetchone()[0]
    # precio de compra por lote = Valor Compra / Saldo Capital (un % fijo por lote; confidencial)
    acum = collections.defaultdict(lambda: [0.0, 0.0])
    for a, b, e, vc, sk in zip(df['Dueño Cartera'], df['Cartera'], df['Compra'], df['Valor Compra'], df['Saldo Capital']):
        x = acum[(txt(a), txt(b), txt(e))]
        x[0] += num(vc) or 0
        x[1] += num(sk) or 0
    for llave, cid in compras.items():
        vc, sk = acum[llave]
        if sk:
            cur.execute('UPDATE cb_compras SET precio_pct=? WHERE id=?', round(vc / sk * 100, 4), cid)

    # casas: de la asignación vigente, de las columnas mensuales y de la hoja Recaudo
    cols_mes = [c for c in df.columns if re.match(r'\d{4}-\d{2}-\d{2}', c)]
    vistas = collections.Counter()
    for c in ['Casa de Cobro Asiganda'] + cols_mes:
        for x in df[c]:
            if txt(x):
                vistas[txt(x)] += 1
    casas = asegurar_casas(cur, emp, vistas)

    # ---------------- titulares
    tit_key, tit_filas = {}, []
    registros = df.to_dict('records')
    for i, r in enumerate(registros):
        doc = ident(r['Identificacion'])
        td = clave(r['Tipo Documento']) or 'CC'
        k = (td, doc) if doc else ('SIN', i)
        if k in tit_key:
            continue
        tit_key[k] = len(tit_filas)
        tit_filas.append((emp, td, doc, txt(r['Nombre Cliente'], 200) or '(sin nombre)', txt(r['Genero'], 20),
                          fecha(r['Fecha De Nacimiento']), fecha(r['Fecha Expedicion']), txt(r['Departamento'], 80),
                          txt(r['Ciudad'], 80), txt(r['Barrio'], 120), txt(r['Direccion Residencia'], 250),
                          txt(r['Direccion Residencia 2'], 250), txt(r['Direccion Microempresa'], 250),
                          txt(r['Nivel de Estudio'], 80), txt(r['Actividad'], 120), txt(r['Profesion'], 120)))
    insertar(cur, 'cb_titulares', ['empresa_id', 'tipo_doc', 'identificacion', 'nombre', 'genero', 'fecha_nac',
                                   'fecha_expedicion', 'departamento', 'ciudad', 'barrio', 'direccion', 'direccion_2',
                                   'direccion_micro', 'nivel_estudio', 'actividad', 'profesion'], tit_filas)
    ids = [x[0] for x in cur.execute('SELECT id FROM cb_titulares WHERE empresa_id=? ORDER BY id', emp).fetchall()]
    if len(ids) != len(tit_filas):
        raise RuntimeError(f'titulares insertados {len(ids)} != {len(tit_filas)}')
    tit_id = {k: ids[pos] for k, pos in tit_key.items()}
    # comprobación: el orden de inserción coincide con el id (se valida contra la identificación)
    muestra = cur.execute('SELECT TOP 200 id, tipo_doc, identificacion FROM cb_titulares WHERE empresa_id=? AND identificacion IS NOT NULL ORDER BY NEWID()', emp).fetchall()
    for i_, td_, doc_ in muestra:
        if tit_id.get((td_, doc_)) != i_:
            raise RuntimeError('el orden de los titulares no coincide con su id')
    aviso(f'titulares: {len(tit_filas)}')

    def titular_de(i, r):
        doc = ident(r['Identificacion'])
        return tit_id[(clave(r['Tipo Documento']) or 'CC', doc) if doc else ('SIN', i)]

    # ---------------- teléfonos y correos (sin repetir por titular)
    tels, mails, vt, vm = [], [], set(), set()
    for i, r in enumerate(registros):
        t = titular_de(i, r)
        for orden, c in enumerate(TELS, 1):
            n = ident(r[c])
            if n and len(n) >= 7 and (t, n) not in vt:
                vt.add((t, n))
                tels.append((emp, t, n[:20], 'CELULAR' if len(n) == 10 and n.startswith('3') else 'FIJO', 'BASE', 0, 1, orden))
        for orden in range(1, 6):
            m = txt(r[f'Email {orden}'], 250)
            if m and '@' in m and (t, m.lower()) not in vm:
                vm.add((t, m.lower()))
                mails.append((emp, t, m, 'BASE', 1, orden))
    insertar(cur, 'cb_telefonos', ['empresa_id', 'titular_id', 'numero', 'tipo', 'origen', 'autorizado', 'activo', 'orden'], tels)
    insertar(cur, 'cb_correos', ['empresa_id', 'titular_id', 'correo', 'origen', 'activo', 'orden'], mails)
    aviso(f'teléfonos: {len(tels)} · correos: {len(mails)}')

    # ---------------- obligaciones
    obl, vistos_op = [], set()
    for i, r in enumerate(registros):
        op = ident(r['No. Operación'])
        if not op or op in vistos_op:
            rech['operacion_vacia_o_repetida'] += 1
            continue
        vistos_op.add(op)
        d, c, k = txt(r['Dueño Cartera']), txt(r['Cartera']), txt(r['Compra'])
        tp = TIPO_PAGO.get(codigo(r['Tipo de Pago']) or '', None)
        if txt(r['Tipo de Pago']) and not tp:
            rech['tipo_pago_desconocido'] += 1
        obl.append((emp, op, titular_de(i, r), compras[(d, c, k)], ident(r['No. Tarjeta']), txt(r['Ident. Credito'], 20),
                    txt(r['Tipo Producto'], 80), num(r['Valor Desembolso']), num(r['Saldo Capital']) or 0,
                    num(r['Intereses Corrientes']), num(r['Intereses de Mora']), num(r['Seguros']), num(r['Otros Conceptos']),
                    num(r['Total Obligacion']), num(r['Valor Compra']), num(r['Valor Cuota']), txt(r['Reestructurado'], 20),
                    txt(r['Tasa'], 60), entero(r['Cuotas Pactadas']), entero(r['Cuotas Pagadas']), entero(r['Cuotas Restantes']),
                    fecha(r['Fecha Desembolso']), fecha(r['Fecha Inicio Mora']), fecha(r['Fecha Vencimiento Final']),
                    fecha(r['Fecha Castigo']), fecha(r['Fecha Ultimo Pago']), entero(r['Dias Mora Entregados']),
                    txt(r['Cidudad Origen Credito'], 80), txt(r['Pagaduria'], 160), txt(r['Sector'], 80), txt(r['Subsector'], 80),
                    txt(r['Otra Garantia'], 200), estado_normal(r['Estado']), tp, num(r['Valor Pagado']) or 0,
                    num(r['Valor Condonación Capital']) or 0, num(r['Condonado Fallecido']) or 0,
                    num(r['Saldo de Capital Actual']) or 0, fecha(r['Fecha Ultimo Pago Soluciona']),
                    fecha(r['Fecha Cancelacion']), entero(r['Cuotas Pactadas Soluciona']), entero(r['Altura Cuota Acuerdo']),
                    casas.get(casa_normal(r['Casa de Cobro Asiganda'])), CORTE))
    insertar(cur, 'cb_obligaciones',
             ['empresa_id', 'operacion', 'titular_id', 'compra_id', 'no_tarjeta', 'ident_credito', 'tipo_producto',
              'valor_desembolso', 'capital_inicial', 'int_corrientes', 'int_mora', 'seguros', 'otros_conceptos',
              'total_inicial', 'valor_compra', 'valor_cuota', 'reestructurado', 'tasa', 'cuotas_pactadas', 'cuotas_pagadas',
              'cuotas_restantes', 'fecha_desembolso', 'fecha_inicio_mora', 'fecha_venc_final', 'fecha_castigo',
              'fecha_ultimo_pago_banco', 'dias_mora_entregados', 'ciudad_origen', 'pagaduria', 'sector', 'subsector',
              'otra_garantia', 'estado', 'tipo_pago', 'valor_pagado', 'condonacion_capital', 'condonado_fallecido',
              'capital_actual', 'fecha_ultimo_pago', 'fecha_cancelacion', 'cuotas_pactadas_acuerdo',
              'altura_cuota_acuerdo', 'casa_id', 'fecha_corte'], obl)
    oid = dict(cur.execute('SELECT operacion, id FROM cb_obligaciones WHERE empresa_id=?', emp).fetchall())
    aviso(f'obligaciones: {len(obl)}')

    # ---------------- fila original, documentos, centrales, codeudores, jurídico, insolvencia, novedades
    orig, docs, cen, cod, jur, nov, insolv, vis_ins = [], [], [], [], [], [], [], set()
    for i, r in enumerate(registros):
        op = ident(r['No. Operación'])
        o = oid.get(op)
        if not o:
            continue
        orig.append((o, cg, emp, a_json(r)))
        docs.append((o, emp, txt(r['Pagare'], 20), txt(r['Tipo Pagare'], 40), txt(r['Codigo Pagare Fisico'], 60),
                     txt(r['Custodio Fisico'], 120), txt(r['Codigo Pagare Desmaterializado'], 60),
                     txt(r['Custodio Desmaterializado'], 120), txt(r['Carta de Instrucciones'], 40), txt(r['Endoso'], 40),
                     txt(r['Codigo Endoso Fisico'], 60), txt(r['Notificacion de Cesión'], 40)))
        cen.append((o, emp, txt(r['Autorización Centrales'], 20), txt(r['Reporte en Centrales'], 20),
                    txt(r['Central de Riesgo'], 60), ident(r['Credito Datacredito']), ident(r['Credito Transunion'])))
        if clave(r['Codeudor']) == 'SI' or txt(r['Identificacion Codeudor']):
            cod.append((emp, o, ident(r['Identificacion Codeudor']), txt(r['Nombre Codeudor'], 200),
                        txt(r['Telefono Codeudor'], 40), txt(r['Correo Codeudor'], 160)))
        if clave(r['Judicializacion']) in ('SI', 'REVISAR') or txt(r['Número De Radicado']):
            jur.append((o, emp, txt(r['Judicializacion'], 20), txt(r['Tipo De Proceso'], 80), txt(r['Etapa Del Proceso Judicial'], 120),
                        txt(r['Número De Radicado'], 60), txt(r['Numero Del Juzgado'], 120), txt(r['Tipo De Juzgado'], 80),
                        txt(r['Ciudad Del Juzgado'], 80), txt(r['Abogado Apoderado'], 160), txt(r['Telefono Abogado Apoderado'], 40),
                        txt(r['Correo Abogado Apoderado'], 160), fecha(r['Fecha Presentacion Demanda']),
                        fecha(r['Fecha Ultima Actuación'])))
        if clave(r['Proceso de Insolvencia']) == 'SI':
            t = titular_de(i, r)
            if t not in vis_ins:
                vis_ins.add(t)
                insolv.append((emp, t, 'Si', txt(r['Centro de Conciliacion Insolvencia'], 160), fecha(r['Fecha Ingreso Insolvencia']),
                               txt(r['Tipo Proceso Insolvencia'], 80), txt(r['Estado de Proceso Insolvencia'], 80)))
        if clave(r['Fallecido']) == 'SI':
            nov.append((emp, o, 'FALLECIDO', None, None, None))
        if clave(r['Suplantacion']) == 'SI':
            nov.append((emp, o, 'SUPLANTACION', None, None, None))
        if clave(r['Recomprado']) == 'SI':
            fr = fecha(r['Fecha Recompra'])
            nov.append((emp, o, 'RECOMPRA', fr, None, 1 if fr else 0))
        if clave(r['Vendido']) == 'SI':
            nov.append((emp, o, 'VENTA', fecha(r['Fecha Venta']), txt(r['Entidad'], 120), None))
    if not SIN_ORIGINAL and cur.execute("SELECT OBJECT_ID('cb_obligaciones_original')").fetchone()[0]:
        # solo en la base local (db/local): comprimida, una copia por obligación
        # gzip en Python = mismo formato de COMPRESS(); SQL lo lee con CAST(DECOMPRESS(datos) AS NVARCHAR(MAX))
        filas = [(o_, c_, e_, gzip.compress(j_.encode('utf-16-le'))) for o_, c_, e_, j_ in orig]
        cur.fast_executemany = True
        cur.setinputsizes([None, None, None, (pyodbc.SQL_VARBINARY, 0, 0)])
        for i in range(0, len(filas), 2000):
            cur.executemany('INSERT INTO cb_obligaciones_original (obligacion_id, cargue_id, empresa_id, datos) '
                            'VALUES (?, ?, ?, ?)', filas[i:i + 2000])
        cur.setinputsizes(None)
    insertar(cur, 'cb_documentos', ['obligacion_id', 'empresa_id', 'pagare', 'tipo_pagare', 'codigo_pagare_fisico', 'custodio_fisico',
                                    'codigo_pagare_desmat', 'custodio_desmat', 'carta_instrucciones', 'endoso',
                                    'codigo_endoso_fisico', 'notificacion_cesion'], docs)
    insertar(cur, 'cb_centrales', ['obligacion_id', 'empresa_id', 'autorizacion', 'reportado', 'central',
                                   'credito_datacredito', 'credito_transunion'], cen)
    insertar(cur, 'cb_codeudores', ['empresa_id', 'obligacion_id', 'identificacion', 'nombre', 'telefono', 'correo'], cod)
    insertar(cur, 'cb_procesos_judiciales', ['obligacion_id', 'empresa_id', 'judicializado', 'tipo_proceso', 'etapa', 'radicado',
                                             'numero_juzgado', 'tipo_juzgado', 'ciudad_juzgado', 'abogado', 'telefono_abogado',
                                             'correo_abogado', 'fecha_demanda', 'fecha_ultima_actuacion'], jur)
    insertar(cur, 'cb_insolvencias', ['empresa_id', 'titular_id', 'en_proceso', 'centro_conciliacion', 'fecha_ingreso',
                                      'tipo_proceso', 'estado'], insolv)
    insertar(cur, 'cb_novedades', ['empresa_id', 'obligacion_id', 'tipo', 'fecha', 'entidad', 'pagada'], nov)
    aviso(f'anexos: original {len(orig)} · documentos {len(docs)} · codeudores {len(cod)} · jurídico {len(jur)} · '
          f'insolvencias {len(insolv)} · novedades {len(nov)}')

    # ---------------- historial de asignación (columnas mensuales; la repetida de septiembre gana la segunda)
    porp = {}
    for c in cols_mes:
        p = periodo_columna(c)
        porp[p] = c                      # la última columna de cada periodo gana (2026-09-04 .1)
    periodos = sorted(porp)
    asig = []
    for i, r in enumerate(registros):
        o = oid.get(ident(r['No. Operación']))
        if not o:
            continue
        for j, p in enumerate(periodos):
            cs = casa_normal(r[porp[p]])
            if cs:
                hasta = (periodos[j + 1] - dt.timedelta(days=1)) if j + 1 < len(periodos) else None
                asig.append((emp, o, p, casas[cs], 'HISTORICO', p, hasta, cg))
    insertar(cur, 'cb_asignaciones', ['empresa_id', 'obligacion_id', 'periodo', 'casa_id', 'origen', 'desde', 'hasta', 'cargue_id'], asig)
    aviso(f'asignaciones históricas: {len(asig)} en {len(periodos)} periodos')

    # ---------------- pagos históricos (hoja Recaudo)
    rec = columnas(pd.read_excel(ARCHIVO, sheet_name='Recaudo', engine='calamine', dtype=object))
    pagos = []
    for r in rec.to_dict('records'):
        o = oid.get(ident(r['No. Operación']))
        fp, v = fecha(r['Fecha Pago']), num(r['Valor Pagado'])
        tp = TIPO_PAGO.get(codigo(r['Tipo de Pago']) or '')
        if not o:
            rech['pago_sin_obligacion'] += 1
            continue
        if not fp or v is None:
            rech['pago_fecha_o_valor_invalido'] += 1
            continue
        if not tp:
            rech['pago_tipo_desconocido'] += 1
            continue
        cs = casa_normal(r['Casa De Cobro'])
        if cs and cs not in casas:
            casas.update(asegurar_casas(cur, emp, {txt(r['Casa De Cobro']): 1}))
        pct = num(r['Condonación Capital'])
        mr, mf = fecha(r['Mes Recaudo']), fecha(r['Mes Factura'])
        pagos.append((emp, o, fp, v, tp, v, pct if pct is not None and pct <= 1.5 else None, entero(r['Cuota Pagada']),
                      entero(r['Cuotas Pactadas']), casas.get(cs), txt(r['Canal de Pago'], 60),
                      mr.replace(day=1) if mr else None, mf.replace(day=1) if mf else None, 'HISTORICO', 'APLICADO', cg))
    insertar(cur, 'cb_pagos', ['empresa_id', 'obligacion_id', 'fecha_pago', 'valor', 'tipo_pago', 'aplica_capital',
                               'condonacion_pct', 'cuota_numero', 'cuotas_pactadas', 'casa_id', 'canal_pago', 'mes_recaudo',
                               'mes_factura', 'origen', 'estado', 'cargue_id'], pagos)
    aviso(f'pagos históricos: {len(pagos)} de {len(rec)}')

    actualizar_cargue(cur, cg, len(df), len(obl), sum(rech.values()),
                      {'rechazos': dict(rech), 'titulares': len(tit_filas), 'pagos_historicos': len(pagos),
                       'recaudo_filas': len(rec), 'asignaciones_historicas': len(asig)})
    return oid, casas


ESTADOS = {'ACTIVO', 'ABONANDO', 'CANCELADO', 'CANCELADO_CASA_EXTERNA', 'FALLECIDO', 'INSOLVENCIA', 'RECOMPRA', 'VENDIDO'}


def estado_normal(v):
    """'Cancelado <nombre de casa>' es el cancelado por casa externa; el resto debe estar en la lista cerrada."""
    e = codigo(v) or 'ACTIVO'
    if e.startswith('CANCELADO_'):
        return 'CANCELADO_CASA_EXTERNA'
    if e not in ESTADOS:
        raise ValueError(f'estado no previsto en la base: {e}')
    return e


def asegurar_casas(cur, emp, vistas):
    """Crea las casas que falten (nombre normalizado) y registra cada forma escrita como alias."""
    casas = dict(cur.execute('SELECT nombre, id FROM cb_casas WHERE empresa_id=?', emp).fetchall())
    alias = {a.upper() for (a,) in cur.execute('SELECT alias FROM cb_casa_alias WHERE empresa_id=?', emp).fetchall()}
    for escrito in vistas:
        n = casa_normal(escrito)
        if not n:
            continue
        if n not in casas:
            cur.execute('INSERT INTO cb_casas (empresa_id, nombre, tipo) OUTPUT INSERTED.id VALUES (?,?,?)', emp, n, casa_tipo(n))
            casas[n] = cur.fetchone()[0]
        a = txt(escrito, 120)
        if a.upper() not in alias:                 # la base no distingue mayúsculas
            cur.execute('INSERT INTO cb_casa_alias (empresa_id, alias, casa_id) VALUES (?,?,?)', emp, a, casas[n])
            alias.add(a.upper())
    return casas
