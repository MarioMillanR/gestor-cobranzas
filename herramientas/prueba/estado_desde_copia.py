"""Arma el estado del aplicativo (el JSON `S` que hoy usan las pantallas) con una parte de la copia DISFRAZADA de la
base de la Dra. (base local cobranzas_prueba_local, empresa zenit), para probar el aplicativo actual con su estructura
real sin esperar la conexión completa a las tablas cb_* (pedido de Mario, 2026-12-08: "cárgala hoy").

Fuente: solo la copia disfrazada (nombres, cédulas, teléfonos y correos inventados; montos reales, decisión de Mario).
Nunca lee cobranzas_dev (datos reales).

Qué toma:
- Titulares al azar (semilla fija) cuyas obligaciones asignadas en noviembre están en las 6 casas que tienen
  usuarios en la prueba. Por defecto 3.000 (la API de estado admite 12 MB).
- Sus obligaciones, teléfonos, correos, procesos judiciales, pagos históricos y la gestión de noviembre.
- Las 6 casas conservan los ids de la demo (los usuarios de la Plataforma apuntan a ellos) con el nombre disfrazado
  de la casa real. Cada titular queda con un asesor de su casa (reparto parejo).
Supuestos (solo para esta prueba, documentados en docs/prueba-base-disfrazada-2026-12-08.md): equivalencia de la
tipificación del cliente con el árbol del aplicativo, cuenta de recaudo de los pagos históricos y fecha de compra
de cada portafolio (la primera asignación de sus obligaciones).

Uso:  python -X utf8 herramientas/prueba/estado_desde_copia.py [--titulares 5000] [--salida RUTA]
Salida por defecto: 01_insumo/prueba_estado/estado_prueba.json (carpeta ignorada por git).
"""
import argparse, datetime as dt, json, pathlib, random, sys
from collections import defaultdict
import pyodbc

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CONEXION = ('DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost;DATABASE=cobranzas_prueba_local;'
            'Trusted_Connection=yes;TrustServerCertificate=yes')
SEMILLA = 20261208

# casa de la demo (id que usan los usuarios de la Plataforma) ← casa disfrazada de la copia
CASAS = [('INT', 'EQUIPO INTERNO 33', 'Interna'), ('ATL', 'CASA 05', 'Externa'), ('PRI', 'CASA 07', 'Externa'),
         ('DEL', 'CASA 01', 'Externa'), ('VER', 'CASA 32', 'Externa'), ('ORI', 'CASA 36', 'Externa')]
# usuarios de la demo: mismos ids, roles y casas que la semilla de la Plataforma (U01–U24)
USUARIOS = [('U01', 'direccion', 'Dirección de Cobranza', 'direccion', 'INT', 'Directora de cobranza'),
            ('U02', 'recaudo', 'Recaudo y Back Office', 'recaudo', 'INT', 'Analista de recaudo y aplicación'),
            ('U03', 'admin', 'Administrador Zenit', 'admin', 'INT', 'Administración')]
_n = 4
for cid, nAse in [('INT', 4), ('ATL', 3), ('PRI', 3), ('DEL', 2), ('VER', 2), ('ORI', 2)]:
    if cid != 'INT':
        USUARIOS.append((f'U{_n:02d}', f'coordinador{_n:02d}', f'Coordinador {_n:02d}', 'coordinador', cid, 'Coordinador de casa')); _n += 1
    for _ in range(nAse):
        USUARIOS.append((f'U{_n:02d}', f'asesor{_n:02d}', f'Asesor {_n:02d}', 'asesor', cid, 'Asesor(a) de cobranza')); _n += 1

# tipificación del cliente (efecto) → árbol del aplicativo (SUPUESTO de la prueba)
EFECTO = {'16-No Contesta': 'NCT', '03. NO CONTACTO': 'NCT', '03 NO CONTACTO': 'NCT', '18-Ocupado': 'NCT',
          '17-Buzon Directo': 'BUZ', '15-Tel Errado': 'ERR', '07-Dificultad Pago': 'NEG', '08-Renuente': 'NEG',
          '01. CONTACTO DIRECTO': 'VLL', '05-Voluntad de Pago': 'VPA', '06-Volver a Llamar': 'VLL',
          '04-Recordacion Acuerdo': 'VPA', '12-Mensaje Familiar': 'MST', '14-Mensaje Otro': 'MST',
          '02. CONTACTO TERCERO': 'MST', '02-Acuerdo Pago Total': 'ACT', '03-Acuerdo Pago Cuotas': 'ACC',
          '01-Ya Pago': 'CPT', '00-Tramite Paz y Salvo': 'CPT', '10-Reclamacion - PQR': 'RCL', '11-Fallecido': 'TFA'}
SIN_GESTION = {'04. SIN GESTION', '19-Sin Gestion'}
GRUPO = {'NCT': 'NO_CONTACTO', 'BUZ': 'BUZON', 'ERR': 'NO_CONTACTO', 'NEG': 'DIRECTO', 'VLL': 'DIRECTO', 'VPA': 'DIRECTO',
         'MST': 'TERCERO', 'ACT': 'DIRECTO', 'ACC': 'DIRECTO', 'CPT': 'DIRECTO', 'RCL': 'DIRECTO', 'TFA': 'TERCERO'}
ESTADO = {'ACTIVO': ('ACTIVA', None), 'ABONANDO': ('ACTIVA', None), 'CANCELADO': ('PAGADA', None),
          'CANCELADO_CASA_EXTERNA': ('PAGADA', None), 'INSOLVENCIA': ('ACTIVA', 'INSOLVENCIA'),
          'FALLECIDO': ('ACTIVA', 'FALLECIDO'), 'RECOMPRA': ('DEVUELTA', 'RECOMPRA'), 'VENDIDO': ('DEVUELTA', None)}
TIPO_PAGO = {'PAGO_TOTAL': 'Pago total', 'ACUERDO_PAGO': 'Cuota de acuerdo'}


def iso(d):
    return d.isoformat()[:10] if d else None


def ms(d):
    return int(d.timestamp() * 1000)


def num(v):
    return float(v) if v is not None else 0.0


def fmora(o):
    """Inicio de mora: el del insumo; si no viene, el castigo; si no, la fecha de corte menos los días de mora entregados.
    Último recurso (marcado en el resumen): 2020-01-01."""
    f = o.fecha_inicio_mora or o.fecha_castigo
    if not f and o.dias_mora_entregados and o.fecha_corte:
        f = o.fecha_corte - dt.timedelta(days=int(o.dias_mora_entregados))
    if not f:
        SIN_MORA.append(o.id)
    return iso(f) or '2020-01-01'


SIN_MORA = []


def titulo(s):
    return ' '.join(p.capitalize() for p in s.split()) if s else s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--titulares', type=int, default=3000)   # 5.000 pesaban 18,6 MB; la API admite 12 MB
    ap.add_argument('--salida', default=str(RAIZ / '01_insumo' / 'prueba_estado' / 'estado_prueba.json'))
    a = ap.parse_args()
    cur = pyodbc.connect(CONEXION).cursor()
    emp = cur.execute("SELECT id FROM empresas WHERE clave='zenit'").fetchone()[0]
    q = lambda sql, *p: cur.execute(sql, *p).fetchall()

    casa_id = {r.nombre: r.id for r in q('SELECT id, nombre FROM cb_casas WHERE empresa_id=?', emp)}
    demo_de = {casa_id[n]: cid for cid, n, _ in CASAS}
    per = q('SELECT MAX(periodo) FROM cb_asignaciones WHERE empresa_id=?', emp)[0][0]
    asig_nov = {r.obligacion_id: r.casa_id for r in q('SELECT obligacion_id, casa_id FROM cb_asignaciones WHERE empresa_id=? AND periodo=?', emp, per)}
    obs_tit = defaultdict(list)
    for r in q('SELECT id, titular_id FROM cb_obligaciones WHERE empresa_id=?', emp):
        obs_tit[r.titular_id].append(r.id)
    # titular elegible: todas sus obligaciones asignadas en noviembre están en una de las 6 casas (y al menos una)
    eleg = []
    for t, obs in obs_tit.items():
        cs = {asig_nov.get(o) for o in obs} - {None}
        if cs and cs <= set(demo_de) and len(cs) == 1:
            eleg.append(t)
    eleg.sort()
    rnd = random.Random(SEMILLA)
    elegidos = set(rnd.sample(eleg, min(a.titulares, len(eleg))))
    print(f'titulares elegibles {len(eleg)} · elegidos {len(elegidos)}')

    # reparto parejo: cada titular a un asesor de su casa
    ases = defaultdict(list)
    for u in USUARIOS:
        if u[3] == 'asesor':
            ases[u[4]].append(u[0])
    carga = defaultdict(int)
    asesor_de = {}
    for t in sorted(elegidos):
        c = demo_de[next(asig_nov[o] for o in obs_tit[t] if o in asig_nov)]
        u = min(ases[c], key=lambda x: carga[x]); carga[u] += 1
        asesor_de[t] = (c, u)

    ids_t = sorted(elegidos)
    lote = lambda xs, n=1000: (xs[i:i + n] for i in range(0, len(xs), n))
    def filas(sql, ids):
        out = []
        for p in lote(ids):
            out += q(sql.format(','.join('?' * len(p))), emp, *p)
        return out

    T = {r.id: r for r in filas('SELECT * FROM cb_titulares WHERE empresa_id=? AND id IN ({})', ids_t)}
    O = filas('SELECT * FROM cb_obligaciones WHERE empresa_id=? AND titular_id IN ({}) ORDER BY id', ids_t)
    ids_o = [o.id for o in O]
    tels = defaultdict(list)
    for r in filas('SELECT titular_id, numero, activo, orden FROM cb_telefonos WHERE empresa_id=? AND titular_id IN ({}) ORDER BY orden, id', ids_t):
        if r.activo:
            tels[r.titular_id].append(r.numero)
    mails = defaultdict(list)
    for r in filas('SELECT titular_id, correo, activo FROM cb_correos WHERE empresa_id=? AND titular_id IN ({}) ORDER BY orden, id', ids_t):
        if r.activo:
            mails[r.titular_id].append(r.correo)
    jud = {r.obligacion_id: r for r in filas('SELECT * FROM cb_procesos_judiciales WHERE empresa_id=? AND obligacion_id IN ({})', ids_o)}
    compras = {r.id: r for r in q('SELECT * FROM cb_compras WHERE empresa_id=?', emp)}
    carteras = {r.id: r for r in q('SELECT * FROM cb_carteras WHERE empresa_id=?', emp)}
    duenos = {r.id: r for r in q('SELECT * FROM cb_duenos WHERE empresa_id=?', emp)}
    prim_asig = {r.obligacion_id: r.p for r in filas('SELECT obligacion_id, MIN(periodo) p FROM cb_asignaciones WHERE empresa_id=? AND obligacion_id IN ({}) GROUP BY obligacion_id', ids_o)}
    P = filas('SELECT * FROM cb_pagos WHERE empresa_id=? AND obligacion_id IN ({}) ORDER BY fecha_pago, id', ids_o)
    ini, fin = dt.datetime(per.year, per.month, 1), dt.datetime(per.year + per.month // 12, per.month % 12 + 1, 1)
    G = []
    for p in lote(ids_o):
        G += q(f"SELECT * FROM cb_gestiones WHERE empresa_id=? AND fecha>=? AND fecha<? AND obligacion_id IN ({','.join('?' * len(p))}) ORDER BY fecha, id",
               emp, ini, fin, *p)

    # ---- titulares
    titulares = []
    for tid in ids_t:
        t = T[tid]
        titulares.append({'ced': t.identificacion, 'nombre': titulo(t.nombre), 'ciudad': titulo(t.ciudad) or '',
                          'tels': tels.get(tid, []), 'email': (mails.get(tid) or [None])[0], 'direccion': t.direccion,
                          'terceros': [], 'tipoDoc': t.tipo_doc or 'CC', 'genero': t.genero or '',
                          'fNac': iso(t.fecha_nac), 'depto': t.departamento or '', 'deCargue': True})
    ced_de = {tid: T[tid].identificacion for tid in ids_t}

    # ---- portafolios (uno por compra)
    pagado_s = defaultdict(float)
    for p in P:
        pagado_s[p.obligacion_id] += num(p.valor)
    port_ids = sorted({o.compra_id for o in O})
    portafolios = []
    for cid in port_ids:
        c = compras[cid]; cart = carteras.get(c.cartera_id)
        obs = [o for o in O if o.compra_id == cid]
        f0 = min((prim_asig[o.id] for o in obs if o.id in prim_asig), default=per)
        cap = sum(num(o.capital_inicial) for o in obs)
        portafolios.append({'id': f'P{cid:02d}', 'banco': cart.nombre if cart else c.nombre, 'compra': iso(c.fecha_compra) or iso(f0),
                            'precioPct': num(c.precio_pct), 'n': len(obs), 'capital': round(cap, 2),
                            'precio': round(sum(num(o.valor_compra) for o in obs), 2),
                            'recaudoAntes': round(sum(num(o.valor_pagado) - pagado_s[o.id] for o in obs), 2)})

    # ---- obligaciones y asignación vigente
    obligaciones, asig = [], {}
    for o in O:
        est, esp = ESTADO.get(o.estado, ('ACTIVA', None))
        comp = compras[o.compra_id]; cart = carteras.get(comp.cartera_id); du = duenos.get(cart.dueno_id) if cart else None
        j = jud.get(o.id)
        jb = None
        if j and j.judicializado:
            jb = {'tipo': j.tipo_proceso or 'Ejecutivo singular', 'etapa': j.etapa or '', 'radicado': j.radicado or '',
                  'juzgadoNum': j.numero_juzgado or '', 'juzgadoTipo': j.tipo_juzgado or '', 'juzgadoCiudad': j.ciudad_juzgado or '',
                  'abogado': j.abogado or '', 'firma': '', 'abogadoTel': j.telefono_abogado or '', 'abogadoCorreo': j.correo_abogado or '',
                  'fDemanda': iso(j.fecha_demanda), 'fUltAct': iso(j.fecha_ultima_actuacion)}
        x = {'id': f'OB{o.id:06d}', 'port': f'P{o.compra_id:02d}', 'ced': ced_de[o.titular_id], 'banco': cart.nombre if cart else comp.nombre,
             'producto': o.tipo_producto or '', 'numOrig': o.operacion, 'capital': num(o.capital_inicial),
             'pagadoAntes': round(num(o.valor_pagado) - pagado_s[o.id], 2), 'fMora': fmora(o),
             'saldo': num(o.capital_actual), 'condonado': round(num(o.condonacion_capital) + num(o.condonado_fallecido), 2),
             'estado': est, 'esp': esp, 'mnp': None, 'saldoADA': num(o.capital_actual), 'estadoCliente': o.estado,
             'dueno': du.nombre if du else '', 'lote': comp.nombre, 'valorCompra': num(o.valor_compra), 'desembolso': num(o.valor_desembolso),
             'fDesembolso': iso(o.fecha_desembolso), 'fUltPagoBanco': iso(o.fecha_ultimo_pago_banco), 'intCte': num(o.int_corrientes),
             'intMora': num(o.int_mora), 'seguros': num(o.seguros), 'otros': num(o.otros_conceptos), 'cuotaOrig': num(o.valor_cuota) or None,
             'judBase': jb, 'centBase': None, 'pagBase': None, 'deCargue': True}
        if o.no_tarjeta:
            x['numTarjeta'] = o.no_tarjeta
        if o.pagaduria:
            x.update(pagaduria=o.pagaduria, sector=o.sector, subsector=o.subsector)
        obligaciones.append(x)
        if o.id in asig_nov and est != 'DEVUELTA':
            c, u = asesor_de[o.titular_id]
            asig[x['id']] = {'casa': c, 'asesor': u, 'desde': iso(per)}

    # ---- pagos históricos
    pagos = []
    for i, p in enumerate(P, 1):
        ob_id = f'OB{p.obligacion_id:06d}'; a_ = asig.get(ob_id)
        pagos.append({'id': f'PG{i:06d}', 'ob': ob_id, 'ced': next(x['ced'] for x in obligaciones if x['id'] == ob_id) if False else None,
                      'fecha': iso(p.fecha_pago), 'valor': num(p.valor), 'canal': p.canal_pago or 'Consignación', 'cuenta': 'BC-AH',
                      'origen': 'SOPORTE', 'estado': 'APLICADO', 'casa': demo_de.get(p.casa_id, a_['casa'] if a_ else 'INT'),
                      'asesor': None, 'acuerdo': None, 'tipo': TIPO_PAGO.get(p.tipo_pago, 'Abono'),
                      'aplicadoTs': ms(dt.datetime.combine(p.fecha_pago, dt.time(12)) + dt.timedelta(days=1))})
    ced_ob = {x['id']: x['ced'] for x in obligaciones}
    for p in pagos:
        p['ced'] = ced_ob[p['ob']]

    # ---- gestión de noviembre (a nombre del asesor de la obligación)
    gestiones, omit = [], defaultdict(int)
    for g in G:
        if (g.efecto or '') in SIN_GESTION:
            omit['sin_gestion'] += 1; continue
        ob_id = f'OB{g.obligacion_id:06d}'; a_ = asig.get(ob_id)
        if not a_:
            omit['sin_asignacion'] += 1; continue
        acc = (g.accion or '')
        tip = EFECTO.get(g.efecto or '') or ('MST' if acc.startswith('02') else 'VLL' if acc.startswith('01') else 'NCT')
        x = {'id': f'G{len(gestiones) + 1:07d}', 'ob': ob_id, 'ced': ced_ob[ob_id], 'u': a_['asesor'], 'ts': ms(g.fecha),
             'contacto': GRUPO[tip], 'tip': tip,
             'canal': 'WhatsApp' if 'whats' in (g.herramienta or '').lower() else 'Llamada saliente',
             'tipCliente': f'{acc} · {g.efecto or ""}'.strip(' ·')}
        if g.observacion and 'texto original retirado' not in g.observacion:   # la copia disfrazada retiró el texto libre
            x['nota'] = g.observacion
        if g.telefono:
            x['tel'] = g.telefono
        if GRUPO[tip] == 'TERCERO':
            x['tercero'] = 'No registrado en la base del cliente'; x['parentesco'] = 'Otro familiar' if 'Familiar' in (g.efecto or '') else 'Otro'
        gestiones.append(x)

    # ---- cierres mensuales con el recaudo histórico (meta = recaudo: no hay metas en el insumo)
    rec = defaultdict(lambda: [0.0, 0])
    for p in pagos:
        rec[p['fecha'][:7]][0] += p['valor']; rec[p['fecha'][:7]][1] += 1
    cierres = [{'periodo': k, 'meta': 0, 'recaudo': round(v[0], 2), 'pagos': v[1], 'fechaCierre': f'{k}-28', 'u': 'U02', 'sinIdentificar': 0}
               for k, v in sorted(rec.items()) if k < f'{per.year}-{per.month:02d}']

    # metas (SUPUESTO de la prueba: el insumo no trae metas): la del mes = promedio del recaudo de los 3 meses anteriores
    pa = f'{per.year}-{per.month:02d}'
    prev = [k for k in sorted(rec) if k < pa][-3:]
    metas = {pa: round(sum(rec[k][0] for k in prev) / max(1, len(prev)), -3)} if prev else {}
    for c in cierres:
        c['meta'] = round(c['recaudo'], -3) or 1000   # meses cerrados: meta = recaudo (100 %), para no mostrar 0 % ni barras vacías
        metas[c['periodo']] = c['meta']
    S = {'version': 1, 'creado': ms(dt.datetime.now()),
         'config': {'producto': 'Gestor de Cobranzas', 'empresa': 'Zenit Recuperaciones S.A.S.', 'nitEmpresa': '901.000.000-0',
                    'LS_KEY': 'gc_demo_v2', 'SEMILLA': 'prueba-base-disfrazada-2026-12-08', 'origen': 'copia disfrazada de la base de la Dra.'},
         'casas': [{'id': cid, 'nombre': n, 'tipo': tp, 'comision': 0, 'enfoque': '', 'participacion': 0} for cid, n, tp in CASAS],
         'usuarios': [{'id': i, 'usuario': us, 'clave': '-', 'nombre': nm, 'rol': r, 'casa': c, 'cargo': cg} for i, us, nm, r, c, cg in USUARIOS],
         'portafolios': portafolios, 'titulares': titulares, 'obligaciones': obligaciones, 'asig': asig, 'asigHist': [],
         'pagos': pagos, 'acuerdos': [], 'excepciones': [], 'campanas': [], 'movimientos': [], 'soportes': [], 'pys': [],
         'cierres': cierres, 'gestiones': gestiones, 'prodHist': {}, 'metas': metas,
         'politica': {'activa': True, 'tramosCap': [5000000, 20000000], 'matriz': [[10, 12, 15], [20, 25, 30], [35, 40, 45], [45, 50, 55], [55, 60, 70]],
                      'factor': {'TOTAL': 1, 'C6': .7, 'C12': .5, 'C24': .3, 'ABONO': 0}, 'cuotaMin': 150000, 'plazoMax': 24, 'cuotaInicialPct': 10},
         'atrib': {'asesor': 15, 'coordinador': 35, 'direccion': 100},
         'audit': [{'ts': ms(dt.datetime.now()), 'u': 'SISTEMA', 'accion': 'Carga de prueba',
                    'det': f'Copia disfrazada de la base de la Dra.: {len(titulares)} titulares, {len(obligaciones)} obligaciones, {len(gestiones)} gestiones de noviembre'}],
         'seq': {'pago': len(pagos) + 1, 'ac': 1, 'mov': 1, 'sop': 1, 'pys': 1, 'exc': 1, 'g': len(gestiones) + 1},
         # los completadores de la demo NO inventan nada sobre estos datos
         'sembrado': True, 'demoPromesas': True, 'demoCanal': True, 'demoNotas': True, 'demoDocUsuarios': False,
         'demoAcuerdos': True, 'demoAcuerdosV2': True, 'demoPistas': True, 'demoAplicaAuto': True, 'demoBloque2': True}
    salida = pathlib.Path(a.salida); salida.parent.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(S, ensure_ascii=False, separators=(',', ':'))
    salida.write_text(texto, encoding='utf-8')
    print(f'titulares {len(titulares)} · obligaciones {len(obligaciones)} · asignadas {len(asig)} · pagos {len(pagos)} '
          f'· gestiones {len(gestiones)} · omitidas {dict(omit)} · portafolios {len(portafolios)}')
    print(f'sin fecha de mora ni días (quedan en 2020-01-01): {len(SIN_MORA)} · metas {metas.get(pa)}')
    print(f'capital actual {sum(o["saldo"] for o in obligaciones):,.2f} · tamaño {len(texto.encode()) / 1e6:.1f} MB → {salida}')
    por = defaultdict(int)
    for v in asig.values():
        por[v['asesor']] += 1
    print('obligaciones por asesor', dict(sorted(por.items())))


if __name__ == '__main__':
    sys.exit(main())
