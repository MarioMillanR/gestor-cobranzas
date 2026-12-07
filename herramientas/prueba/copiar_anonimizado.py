"""Copia ANONIMIZADA de la cartera local (cobranzas_dev) a una base de prueba (pedido de Mario, 2026-12-04).

Toma una muestra de titulares con todo su historial y la escribe en la base destino con datos personales inventados:
- se conservan montos, saldos, fechas de mora, estados, productos, ciudades, gestiones, asignaciones y pagos;
- se inventan cédulas, nombres, teléfonos, correos, direcciones, números de operación, tarjeta, pagaré y radicado, y
  la cédula inventada es la misma para el titular en todas las tablas (gestiones, extracto, reportes, comprobantes);
- dueños, carteras, compras y casas pasan a nombres genéricos (la prueba es de una empresa ficticia);
- textos libres (observaciones, descripciones, detalles) se reemplazan; la fila cruda del ADA nunca se copia;
- el reemplazo es aleatorio, no una función de la cédula real, así que no se puede revertir con un diccionario; los
  valores inventados nunca coinciden con uno real de la base (cédulas, teléfonos, correos);
- los ids se renumeran al azar a partir del máximo de cada tabla en el destino (no se pueden unir con la base real y no
  chocan con otra empresa); las llaves foráneas se remapean.

Seguridad de la base destino: nunca borra. Se niega si la empresa no existe o si cualquier tabla cb_ ya tiene filas,
de ESA empresa ya tiene filas (cada tabla se escribe en una sola transacción; si una corrida se corta, Plataforma
vacía la empresa de prueba y se corre de nuevo). Los ids nuevos parten del MAX de cada tabla: correr cuando nadie más
esté escribiendo en esa base.
La semilla (01_insumo/prueba_semilla.txt) más la base real reproducen el mapeo: NUNCA viaja con la base de prueba.
Requiere permiso para SET IDENTITY_INSERT (dueño de la tabla o ALTER).

Uso (la cadena de conexión la pone quien corre, en memoria):
  COBRANZAS_DB="..." COBRANZAS_EMPRESA=zenit python -X utf8 herramientas/prueba/copiar_anonimizado.py [--titulares 30000] [--solo-estimar]
La semilla de la muestra queda en 01_insumo/prueba_semilla.txt (fuera de git) para que una reanudación elija lo mismo."""
import argparse, collections, datetime as dt, hashlib, json, os, pathlib, random, sys, time
import pyodbc

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ORIGEN = ('DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost;DATABASE=cobranzas_dev;'
          'Trusted_Connection=yes;TrustServerCertificate=yes')
SEMILLA = RAIZ / '01_insumo' / 'prueba_semilla.txt'

NOMBRES = ['ANA', 'LUIS', 'MARIA', 'CARLOS', 'LAURA', 'JORGE', 'SOFIA', 'ANDRES', 'PAULA', 'DIEGO', 'CAMILA', 'JUAN',
           'VALENTINA', 'MIGUEL', 'DANIELA', 'FELIPE', 'NATALIA', 'SANTIAGO', 'ISABEL', 'MATEO', 'CAROLINA', 'DAVID',
           'GLORIA', 'OSCAR', 'MARTHA', 'JULIAN', 'DIANA', 'RICARDO', 'LUCIA', 'HERNAN', 'ADRIANA', 'MAURICIO']
APELLIDOS = ['GOMEZ', 'RODRIGUEZ', 'MARTINEZ', 'LOPEZ', 'GARCIA', 'PEREZ', 'SANCHEZ', 'RAMIREZ', 'TORRES', 'DIAZ',
             'VARGAS', 'ROJAS', 'MORENO', 'JIMENEZ', 'CASTRO', 'ORTIZ', 'RUIZ', 'SUAREZ', 'HERRERA', 'MEDINA', 'AGUILAR',
             'CARDENAS', 'PARRA', 'OSPINA', 'CABRERA', 'MEJIA', 'RIOS', 'SALAZAR', 'GUTIERREZ', 'NIETO', 'ACOSTA', 'MOLINA']
VIAS = ['CALLE', 'CARRERA', 'DIAGONAL', 'TRANSVERSAL', 'AVENIDA']


class Falso:
    """Reemplazos inventados, consistentes dentro de una corrida."""

    def __init__(self, rnd, reales):
        self.r = rnd
        self.ced, self.tel, self.ops, self.cods, self.mails, self.noms, self.dias = {}, {}, {}, {}, {}, {}, {}
        self.usados = set(reales)          # nunca inventar un valor que exista en la base real

    def _unico(self, gen):
        while True:
            v = gen()
            if v not in self.usados:
                self.usados.add(v)
                return v

    def cedula(self, real):
        if real is None:
            return None
        if real not in self.ced:
            n = min(max(len(real), 6), 12) if real.isdigit() else 10      # mismo largo que la real
            self.ced[real] = self._unico(lambda: str(self.r.randint(10 ** (n - 1), 10 ** n - 1)))
        return self.ced[real]

    def telefono(self, real):
        """Mismo tipo y prefijo que el real; '57'+celular se trata como el celular; relleno (< 7 dígitos) queda igual."""
        if real is None:
            return None
        if len(real) < 7:                   # relleno: un dígito queda igual; otro número corto pasa a ceros
            return real if len(real) == 1 else '0' * len(real)
        pre, num = ('57', real[2:]) if len(real) == 12 and real.startswith('57') else ('', real)
        if num not in self.tel:
            cel = len(num) == 10 and num.startswith('3')
            self.tel[num] = self._unico(lambda: (f'3{self.r.randint(0, 2)}{self.r.randint(0, 99_999_999):08d}' if cel
                                                 else f'60{self.r.randint(1, 8)}{self.r.randint(0, 9_999_999):07d}'))
        return pre + self.tel[num]

    def operacion(self, real):
        if real not in self.ops:
            self.ops[real] = self._unico(lambda: f'P{self.r.randint(0, 9_999_999_999):010d}')
        return self.ops[real]

    def codigo(self, real, prefijo='X'):
        if real is None:
            return None
        k = (prefijo, real)
        if k not in self.cods:
            self.cods[k] = self._unico(lambda: f'{prefijo}{self.r.randint(0, 999_999_999):09d}')
        return self.cods[k]

    def nombre(self):
        r = self.r
        return f'{r.choice(NOMBRES)} {r.choice(NOMBRES)} {r.choice(APELLIDOS)} {r.choice(APELLIDOS)}'

    def correo(self, real):
        if real is None:
            return None
        k = real.strip().lower()
        if k not in self.mails:
            self.mails[k] = self._unico(lambda: f'titular{self.r.randint(0, 99_999_999):08d}@ejemplo.test')
        return self.mails[k]

    def nombre_de(self, real):
        if real is None:
            return None
        if real not in self.noms:
            self.noms[real] = self.nombre()
        return self.noms[real]

    def direccion(self, real):
        if real is None:
            return None
        r = self.r
        return f'{r.choice(VIAS)} {r.randint(1, 180)} # {r.randint(1, 120)}-{r.randint(1, 99)}'

    def corrimiento(self, clave):
        """Un mismo corrimiento (±1 año) para todas las fechas personales de un titular: conserva sus relaciones."""
        if clave not in self.dias:
            self.dias[clave] = dt.timedelta(days=self.r.randint(-365, 365))
        return self.dias[clave]


def filas(cur, sql, *p):
    cur.execute(sql, *p)
    cols = [d[0] for d in cur.description]
    return cols, [list(x) for x in cur.fetchall()]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--titulares', type=int, default=30000)
    ap.add_argument('--solo-estimar', action='store_true', help='arma la copia en memoria y cuenta filas, sin escribir')
    a = ap.parse_args()
    destino, clave = os.environ.get('COBRANZAS_DB'), os.environ.get('COBRANZAS_EMPRESA')
    if not a.solo_estimar and (not destino or not clave):
        sys.exit('Faltan COBRANZAS_DB y COBRANZAS_EMPRESA (base y empresa de prueba).')
    if destino and 'cobranzas_dev' in destino.lower():
        sys.exit('El destino no puede ser la base local con los datos reales.')

    src = pyodbc.connect(ORIGEN).cursor()
    emp_src = src.execute("SELECT id FROM empresas WHERE clave='cliente1'").fetchone()[0]
    huella_origen = hashlib.sha256(json.dumps([src.execute(f'SELECT COUNT(*), MAX({k}) FROM {t}').fetchone()[:] for t, k in (
        ('cb_titulares', 'id'), ('cb_obligaciones', 'id'), ('cb_gestiones', 'id'), ('cb_asignaciones', 'id'), ('cb_pagos', 'id'),
        ('cb_movimientos', 'id'), ('cb_cargues', 'id'), ('cb_comprobantes', 'id'))], default=str).encode()).hexdigest()
    if not SEMILLA.exists():
        SEMILLA.write_text(json.dumps({'semilla': random.SystemRandom().randrange(1, 2**62), 'huella': huella_origen}), encoding='utf-8')
    sem = json.loads(SEMILLA.read_text(encoding='utf-8'))
    if sem['huella'] != huella_origen:
        print('Aviso: la base de origen cambió desde que se creó la semilla; la muestra y los conteos pueden diferir de los entregados.')
    rnd = random.Random(sem['semilla'])
    reales = set()
    for sql in ('SELECT identificacion FROM cb_titulares', 'SELECT identificacion FROM cb_codeudores', 'SELECT numero FROM cb_telefonos',
                'SELECT telefono FROM cb_gestiones', 'SELECT telefono FROM cb_codeudores', 'SELECT telefono_abogado FROM cb_procesos_judiciales',
                'SELECT correo FROM cb_correos', 'SELECT identificacion FROM cb_movimientos', 'SELECT identificacion FROM cb_reportes_pago',
                'SELECT identificacion FROM cb_gestiones', 'SELECT identificacion FROM cb_comprobantes'):
        for (v,) in src.execute(sql):
            if v:
                reales.update({v, v.lstrip('0'), v.lower()})
                if len(v) == 12 and v.startswith('57'):
                    reales.add(v[2:])
    F = Falso(rnd, reales)
    T = {}

    # ---------- muestra: titulares al azar (orden fijo por id para que la semilla la repita)
    todos = [x[0] for x in src.execute('SELECT id FROM cb_titulares WHERE empresa_id=? ORDER BY id', emp_src)]
    tits = set(rnd.sample(todos, min(a.titulares, len(todos))))

    # ---------- catálogos con nombres genéricos
    c, d = filas(src, 'SELECT id, nombre, tercero FROM cb_duenos WHERE empresa_id=? ORDER BY id', emp_src)
    for i, x in enumerate(d):
        x[1] = f'DUEÑO {chr(65 + i)}'
    T['cb_duenos'] = (c, d)
    letra = {x[0]: chr(65 + i) for i, x in enumerate(d)}
    c, d = filas(src, 'SELECT id, dueno_id, nombre FROM cb_carteras WHERE empresa_id=? ORDER BY id', emp_src)
    n = collections.Counter()
    nom_cartera = {}
    for x in d:
        n[x[1]] += 1
        x[2] = f'CARTERA {letra[x[1]]}{n[x[1]]}'
        nom_cartera[x[0]] = x[2]
    T['cb_carteras'] = (c, d)
    c, d = filas(src, 'SELECT id, cartera_id, nombre, fecha_compra, precio_pct FROM cb_compras WHERE empresa_id=? ORDER BY id', emp_src)
    n = collections.Counter()
    for x in d:
        n[x[1]] += 1
        x[2] = f'{nom_cartera[x[1]].replace("CARTERA ", "COMPRA ")}-{n[x[1]]}'
    T['cb_compras'] = (c, d)
    c, d = filas(src, 'SELECT id, nombre, tipo, activa FROM cb_casas WHERE empresa_id=? ORDER BY id', emp_src)
    nom_casa = {}
    for i, x in enumerate(d):
        x[1] = f'CASA {i + 1:02d}' if x[2] != 'INTERNA' else f'EQUIPO INTERNO {i + 1:02d}'
        nom_casa[x[0]] = x[1]
    T['cb_casas'] = (c, d)
    c, d = filas(src, 'SELECT alias, casa_id FROM cb_casa_alias WHERE empresa_id=?', emp_src)
    vistos = set()
    alias = []
    for x in d:                                   # un alias genérico por casa (los reales traen nombres de empresas)
        if x[1] not in vistos:
            vistos.add(x[1])
            alias.append([nom_casa[x[1]], x[1]])
    T['cb_casa_alias'] = (c, alias)
    for t in ('cb_politica_unico', 'cb_politica_plazos'):
        c, d = filas(src, f'SELECT * FROM {t} WHERE empresa_id=?', emp_src)
        T[t] = ([k for k in c if k != 'empresa_id'], [[v for k, v in zip(c, x) if k != 'empresa_id'] for x in d])
    c, d = filas(src, 'SELECT id, tipo, fecha_corte, filas, nuevos, actualizados, rechazados, estado, cargado_en '
                      'FROM cb_cargues WHERE empresa_id=? ORDER BY id', emp_src)
    for x in d:
        x += [f'prueba/{x[1].lower()}_{x[0]}.xlsx', hashlib.sha256(f'{x[0]}-{rnd.random()}'.encode()).hexdigest()]
    T['cb_cargues'] = (c + ['archivo', 'hash_archivo'], d)
    c, d = filas(src, 'SELECT id, banco, numero, tipo, activa FROM cb_cuentas_recaudo WHERE empresa_id=? ORDER BY id', emp_src)
    for x in d:
        x[2] = f'000-{rnd.randint(100000, 999999)}-{x[0]:02d}'
    T['cb_cuentas_recaudo'] = (c, d)
    T['cb_cuenta_carteras'] = filas(src, 'SELECT cuenta_id, cartera_id FROM cb_cuenta_carteras WHERE empresa_id=?', emp_src)

    # ---------- titulares y contacto
    c, d = filas(src, 'SELECT id, tipo_doc, identificacion, genero, fecha_nac, fecha_expedicion, departamento, ciudad, '
                      'nivel_estudio, actividad, profesion, direccion FROM cb_titulares WHERE empresa_id=? ORDER BY id', emp_src)
    tit_d = []
    for x in d:
        if x[0] not in tits:
            continue
        x[2] = F.cedula(x[2])
        dd_ = F.corrimiento(x[0])
        x[4], x[5] = (x[4] + dd_ if x[4] else None), (x[5] + dd_ if x[5] else None)
        x[11] = F.direccion(x[11])
        tit_d.append(x + [F.nombre()])
    T['cb_titulares'] = (c + ['nombre'], tit_d)
    c, d = filas(src, 'SELECT id, titular_id, numero, tipo, origen, autorizado, activo, orden FROM cb_telefonos WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_telefonos'] = (c, [x[:2] + [F.telefono(x[2])] + x[3:] for x in d if x[1] in tits])
    c, d = filas(src, 'SELECT id, titular_id, origen, activo, orden, correo FROM cb_correos WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_correos'] = (c, [x[:5] + [F.correo(x[5])] for x in d if x[1] in tits])
    c, d = filas(src, 'SELECT id, titular_id, en_proceso, centro_conciliacion, fecha_ingreso, tipo_proceso, estado '
                      'FROM cb_insolvencias WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_insolvencias'] = (c, [x for x in d if x[1] in tits])

    # ---------- obligaciones y anexos
    c, d = filas(src, 'SELECT * FROM cb_obligaciones WHERE empresa_id=? ORDER BY id', emp_src)
    i_tit, i_op, i_tar, i_ic = c.index('titular_id'), c.index('operacion'), c.index('no_tarjeta'), c.index('ident_credito')
    obl, obls = [], set()
    for x in d:
        if x[i_tit] not in tits:
            continue
        x[i_op] = F.operacion(x[i_op])
        x[i_tar] = F.codigo(x[i_tar], 'T')
        x[i_ic] = F.codigo(x[i_ic], 'C')[:20] if x[i_ic] else None
        obl.append(x)
        obls.add(x[0])
    cols = [k for k in c if k not in ('empresa_id', 'actualizado_en')]
    T['cb_obligaciones'] = (cols, [[v for k, v in zip(c, x) if k in cols] for x in obl])
    c, d = filas(src, 'SELECT * FROM cb_documentos WHERE empresa_id=?', emp_src)
    cols = [k for k in c if k != 'empresa_id']
    dd = []
    for x in d:
        if x[0] in obls:
            r = dict(zip(c, x))
            for k in ('codigo_pagare_fisico', 'codigo_pagare_desmat', 'codigo_endoso_fisico'):
                r[k] = F.codigo(r[k], 'G')
            dd.append([r[k] for k in cols])
    T['cb_documentos'] = (cols, dd)
    c, d = filas(src, 'SELECT obligacion_id, autorizacion, reportado, central, credito_datacredito, credito_transunion '
                      'FROM cb_centrales WHERE empresa_id=?', emp_src)
    T['cb_centrales'] = (c, [x[:4] + [F.codigo(x[4], 'D'), F.codigo(x[5], 'U')] for x in d if x[0] in obls])
    T['cb_centrales_mensual'] = (lambda cd: (cd[0], [x for x in cd[1] if x[0] in obls]))(
        filas(src, 'SELECT obligacion_id, periodo, reportado FROM cb_centrales_mensual WHERE empresa_id=?', emp_src))
    c, d = filas(src, 'SELECT id, obligacion_id, identificacion, telefono, nombre, correo FROM cb_codeudores WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_codeudores'] = (c, [[x[0], x[1], F.cedula(x[2]), F.telefono(x[3]), F.nombre_de(x[4]), F.correo(x[5])]
                              for x in d if x[1] in obls])
    c, d = filas(src, 'SELECT obligacion_id, judicializado, tipo_proceso, etapa, radicado, numero_juzgado, tipo_juzgado, '
                      'ciudad_juzgado, abogado, telefono_abogado, correo_abogado, fecha_demanda, fecha_ultima_actuacion '
                      'FROM cb_procesos_judiciales WHERE empresa_id=?', emp_src)
    jj = []
    for x in d:
        if x[0] in obls:
            x[4] = F.codigo(x[4], 'R')
            x[8] = F.nombre_de(x[8])
            x[9] = F.telefono(x[9])
            x[10] = F.correo(x[10])
            jj.append(x)
    T['cb_procesos_judiciales'] = (c, jj)
    c, d = filas(src, 'SELECT id, obligacion_id, tipo, fecha, entidad, pagada FROM cb_novedades WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_novedades'] = (c, [x for x in d if x[1] in obls])

    # ---------- asignaciones, gestiones y pagos de la muestra
    c, d = filas(src, 'SELECT id, obligacion_id, periodo, casa_id, origen, desde, hasta, cargue_id, motivo '
                      'FROM cb_asignaciones WHERE empresa_id=? ORDER BY id', emp_src)
    T['cb_asignaciones'] = (c, [x for x in d if x[1] in obls])
    ced_muestra = {x[2] for x in tit_d}
    c, d = filas(src, 'SELECT id, obligacion_id, identificacion, fecha, telefono, accion, efecto, herramienta, perfil_gestion, '
                      'cuotas, valor_pago, fecha_pago, observacion, casa_id, origen, cargue_id FROM cb_gestiones WHERE empresa_id=? ORDER BY id', emp_src)
    gg = []
    for x in d:
        ok = x[1] in obls if x[1] else (x[2] in F.ced and F.ced[x[2]] in ced_muestra)
        if ok:
            x[2] = F.cedula(x[2])
            x[4] = F.telefono(x[4])
            x[12] = 'Observación de prueba (texto original retirado)' if x[12] else None
            gg.append(x)
    T['cb_gestiones'] = (c, gg)
    c, d = filas(src, 'SELECT * FROM cb_pagos WHERE empresa_id=? ORDER BY id', emp_src)
    cols = [k for k in c if k not in ('empresa_id', 'aplicado_por', 'aplicado_en')]
    io = c.index('obligacion_id')
    T['cb_pagos'] = (cols, [[v for k, v in zip(c, x) if k in cols] for x in d if x[io] in obls])

    # ---------- recaudo completo con cédulas inventadas (los no muestreados quedan como pagos sin dueño en la prueba)
    c, d = filas(src, 'SELECT id, cuenta_id, fecha, valor, descripcion, referencia, identificacion, es_recaudo, estado, cargue_id '
                      'FROM cb_movimientos WHERE empresa_id=? ORDER BY id', emp_src)
    for x in d:
        x[4] = 'CONSIGNACION' if x[7] else 'ABONO INTERESES'
        x[5] = F.cedula(x[5]) if x[5] in F.ced else F.codigo(x[5], 'F')
        x[6] = F.cedula(x[6])
        x.append(f'M{x[0]:07d}')
    T['cb_movimientos'] = (c + ['llave'], d)
    c, d = filas(src, 'SELECT id, casa_id, reportado_en, identificacion, fecha_pago, valor, cartera_texto, tipo_pago, numero_cuota, '
                      'revisado, cargue_id, comprobante FROM cb_reportes_pago WHERE empresa_id=? ORDER BY id', emp_src)
    for x in d:
        x[3] = F.cedula(x[3])
        x[6] = 'CARTERA' if x[6] else None
        # texto libre de la casa (puede traer cédulas o nombres): solo se conserva si dice OK
        x[9] = None if not x[9] else ('OK' if str(x[9]).strip().upper() == 'OK' else 'REVISADO')
        x[11] = f'comprobante_{x[0]:05d}.jpg' if x[11] else None
    T['cb_reportes_pago'] = (c, d)
    c, d = filas(src, 'SELECT id, casa_id, periodo, identificacion, marca, tipo_soporte, valor_leido, lectura, estado, cargue_id '
                      'FROM cb_comprobantes WHERE empresa_id=? ORDER BY id', emp_src)
    for x in d:
        x[3] = F.cedula(x[3])
        x += [f'prueba/comprobantes/{x[0]:05d}.jpg', hashlib.sha256(f'c{x[0]}-{rnd.random()}'.encode()).hexdigest()]
    T['cb_comprobantes'] = (c + ['archivo', 'hash_archivo'], d)

    orden = ['cb_duenos', 'cb_carteras', 'cb_compras', 'cb_casas', 'cb_casa_alias', 'cb_politica_unico', 'cb_politica_plazos',
             'cb_cargues', 'cb_cuentas_recaudo', 'cb_cuenta_carteras', 'cb_titulares', 'cb_telefonos', 'cb_correos',
             'cb_insolvencias', 'cb_obligaciones', 'cb_documentos', 'cb_centrales', 'cb_centrales_mensual', 'cb_codeudores',
             'cb_procesos_judiciales', 'cb_novedades', 'cb_asignaciones', 'cb_gestiones', 'cb_pagos', 'cb_movimientos',
             'cb_reportes_pago', 'cb_comprobantes']
    print(f'Muestra: {len(tits)} titulares · {len(obls)} obligaciones')
    for t in orden:
        print(f'  {t:26s} {len(T[t][1]):>9,d}')
    if a.solo_estimar:
        return

    dst_con = pyodbc.connect(destino, autocommit=False)
    dst = dst_con.cursor()
    r = dst.execute('SELECT id FROM empresas WHERE clave=?', clave).fetchone()
    if not r:
        sys.exit(f'La empresa {clave!r} no existe en el destino (la crea la Plataforma).')
    emp = r[0]
    con_filas = {t: dst.execute(f'SELECT COUNT(*) FROM {t} WHERE empresa_id=?', emp).fetchone()[0] for t in orden}
    if any(con_filas.values()):
        sys.exit(f'El destino ya tiene filas en tablas cb_ {dict((k, v) for k, v in con_filas.items() if v)}; este programa no borra.')
    identidad = {x[0] for x in dst.execute("SELECT OBJECT_NAME(object_id) FROM sys.identity_columns WHERE OBJECT_NAME(object_id) LIKE 'cb[_]%'")}
    # ids nuevos al azar desde el máximo del destino (no chocan con otra empresa ni se pueden unir con la base real)
    nuevo = {}
    rid = random.Random(sem['semilla'] + 1)
    for t in orden:
        if t not in identidad or 'id' not in T[t][0]:
            continue
        ids = [x[T[t][0].index('id')] for x in T[t][1]]
        base = dst.execute(f'SELECT ISNULL(MAX(id), 0) FROM {t}').fetchone()[0]
        orden_azar = ids[:]
        rid.shuffle(orden_azar)
        nuevo[t] = {v: base + k + 1 for k, v in enumerate(orden_azar)}
    FK = {'id': None, 'dueno_id': 'cb_duenos', 'cartera_id': 'cb_carteras', 'compra_id': 'cb_compras', 'casa_id': 'cb_casas',
          'cuenta_id': 'cb_cuentas_recaudo', 'titular_id': 'cb_titulares', 'obligacion_id': 'cb_obligaciones',
          'cargue_id': 'cb_cargues', 'movimiento_id': 'cb_movimientos', 'reporte_id': 'cb_reportes_pago',
          'comprobante_id': 'cb_comprobantes'}
    for t in orden:
        cols, dat = T[t]
        for j, k in enumerate(cols):
            if k in FK:
                m = nuevo.get(t if k == 'id' else FK[k])
                if m is None:
                    continue
                for x in dat:
                    if x[j] is not None:
                        x[j] = m[x[j]]
    # textos armados con el id: se rehacen con el id NUEVO (con el real se podía unir con la base real)
    def rehacer(t, col, fn):
        cols, dat = T[t]
        i, j = cols.index('id'), cols.index(col)
        for x in dat:
            x[j] = fn(x[i], x[j], dict(zip(cols, x)))
    rehacer('cb_movimientos', 'llave', lambda i, v, r: f'M{i:07d}')
    rehacer('cb_reportes_pago', 'comprobante', lambda i, v, r: f'comprobante_{i:05d}.jpg' if v else None)
    rehacer('cb_comprobantes', 'archivo', lambda i, v, r: f'prueba/comprobantes/{i:05d}.jpg')
    rehacer('cb_cargues', 'archivo', lambda i, v, r: f'prueba/{r["tipo"].lower()}_{i}.xlsx')
    rehacer('cb_cuentas_recaudo', 'numero', lambda i, v, r: v.rsplit('-', 1)[0] + f'-{i:02d}')
    dst.fast_executemany = True
    for t in orden:
        cols, dat = T[t]
        t0 = time.time()
        sql = f'INSERT INTO {t} (empresa_id,{",".join(cols)}) VALUES (?,{",".join("?" * len(cols))})'
        if t in identidad:
            dst.execute(f'SET IDENTITY_INSERT {t} ON')
        for i in range(0, len(dat), 5000):
            dst.executemany(sql, [[emp] + x for x in dat[i:i + 5000]])
        if t in identidad:
            dst.execute(f'SET IDENTITY_INSERT {t} OFF')
        dst_con.commit()                                # una transacción por tabla
        print(f'  {t}: {len(dat):,d} en {time.time() - t0:.0f} s')
    print('Copia terminada. Contravalidar con herramientas/cargue/conteos.py contra el destino.')


if __name__ == '__main__':
    main()
