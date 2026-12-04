"""Utilidades comunes de los cargadores de Cobranzas a la base local cobranzas_dev.

Reglas del cliente que se normalizan aquí (docs/ada-corte-septiembre-analisis-2026-11-12.md):
- El vacío llega como "-", "" o NaN: se guarda como nulo.
- Mayúsculas y espacios inconsistentes: se recortan y se colapsan los espacios dobles.
- Fechas como fecha real o como texto dd/mm/aaaa; números como número o como texto con coma decimal.
Los datos reales solo se leen de 01_insumo y se escriben en la base local; nunca al repositorio."""
import datetime as dt, hashlib, json, math, pathlib, re, unicodedata
import pyodbc

RAIZ = pathlib.Path(__file__).resolve().parents[2]
INSUMO = RAIZ / '01_insumo'
import os
# Destino: por defecto la base local. Para la base del cliente en Azure, la cadena de conexión llega en la variable
# COBRANZAS_DB (la pone quien corre el cargue; nunca va en el repo).
CONEXION = os.environ.get('COBRANZAS_DB') or ('DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost;DATABASE=cobranzas_dev;'
                                             'Trusted_Connection=yes;TrustServerCertificate=yes')
# La fila cruda del ADA (≈1,4 GB) no va a Azure: COBRANZAS_SIN_ORIGINAL=1 la omite.
SIN_ORIGINAL = os.environ.get('COBRANZAS_SIN_ORIGINAL') == '1'
VACIOS = {'', '-', '--', 'nan', 'NaN', 'None', 'N/A', 'NULL', 'null', '#N/A'}


def conectar():
    c = pyodbc.connect(CONEXION, autocommit=False)
    return c


def txt(v, largo=None):
    """Texto limpio o None."""
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    s = re.sub(r'\s+', ' ', str(v)).strip()
    if s in VACIOS:
        return None
    return s[:largo] if largo else s


def ident(v):
    """Identificación o número de operación como texto sin decimales."""
    s = txt(v)
    if s is None:
        return None
    s = re.sub(r'\.0$', '', s)
    return s.replace(' ', '')


def num(v):
    """Número decimal o None (acepta '1.234,56', '1234.56', números)."""
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = txt(v)
    if s is None:
        return None
    s = s.replace('$', '').replace(' ', '')
    if re.fullmatch(r'-?\d{1,3}(\.\d{3})+(,\d+)?', s):
        s = s.replace('.', '').replace(',', '.')
    elif ',' in s and '.' not in s:
        s = s.replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return None


def entero(v):
    n = num(v)
    return int(round(n)) if n is not None and abs(n) < 2**31 else None


def fecha(v):
    """date o None. Rechaza años imposibles (el cliente tiene 5026 por error de digitación)."""
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    if isinstance(v, dt.datetime):
        d = v.date()
    elif isinstance(v, dt.date):
        d = v
    else:
        s = txt(v)
        if s is None:
            return None
        d = None
        for f in ('%d/%m/%Y', '%Y-%m-%d', '%Y-%m-%d %H:%M:%S', '%d-%m-%Y', '%Y%m%d', '%d/%m/%y'):
            try:
                d = dt.datetime.strptime(s[:19] if 'H' in f else s[:10] if f != '%Y%m%d' else s[:8], f).date()
                break
            except ValueError:
                continue
        if d is None:
            return None
    return d if 1900 <= d.year <= 2100 else None


def fechahora(v):
    if isinstance(v, dt.datetime):
        return v if 1900 <= v.year <= 2100 else None
    d = fecha(v)
    return dt.datetime(d.year, d.month, d.day) if d else None


def clave(s):
    """Clave para comparar textos: sin tildes, mayúsculas, espacios simples."""
    if s is None:
        return None
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode()
    return re.sub(r'\s+', ' ', s).strip().upper()


def codigo(s):
    """'Cancelado (casa externa)' -> 'CANCELADO_CASA_EXTERNA'."""
    k = clave(s)
    return re.sub(r'[^A-Z0-9]+', '_', k).strip('_') if k else None


def columnas(df):
    """Nombres de columna sin saltos de línea ni espacios dobles."""
    df.columns = [re.sub(r'\s+', ' ', str(c)).strip() for c in df.columns]
    return df


def huella(ruta):
    """SHA-256 del archivo (como el núcleo de la Plataforma)."""
    h = hashlib.sha256()
    with open(ruta, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def a_json(fila):
    def conv(v):
        if v is None or (isinstance(v, float) and math.isnan(v)):
            return None
        if isinstance(v, (dt.datetime, dt.date)):
            return v.isoformat()
        return v if isinstance(v, (int, float, str, bool)) else str(v)
    return json.dumps({k: conv(v) for k, v in fila.items()}, ensure_ascii=False)


REMOTO = bool(os.environ.get('COBRANZAS_DB'))
# B1 (revisión de Plataforma, 2026-12-04): la empresa destino llega por COBRANZAS_EMPRESA (su clave). En una base
# remota es obligatoria y debe existir: la crea crear_empresa.py de la Plataforma, nunca un cargador.
CLAVE_EMPRESA = os.environ.get('COBRANZAS_EMPRESA') or (None if REMOTO else 'cliente1')


def empresa_id(cur, nombre_local='Cliente piloto de cobranzas'):
    if not CLAVE_EMPRESA:
        raise SystemExit('Falta COBRANZAS_EMPRESA (clave de la empresa destino) para cargar en una base remota.')
    cur.execute('SELECT id FROM empresas WHERE clave = ?', CLAVE_EMPRESA)
    r = cur.fetchone()
    if r:
        return r[0]
    if REMOTO:
        raise SystemExit(f'La empresa {CLAVE_EMPRESA!r} no existe en la base destino; créela con crear_empresa.py de la Plataforma.')
    # solo en la base local del equipo (en el repo no va el nombre real del cliente)
    cur.execute("INSERT INTO empresas (clave, nombre, aplicativos) OUTPUT INSERTED.id VALUES (?, ?, 'cobranzas')",
                CLAVE_EMPRESA, nombre_local)
    return cur.fetchone()[0]


# Datos que escribe el aplicativo (no un cargue). Si existe alguno, un cargador no borra nada en la base remota.
ESCRITO_POR_APP = {
    'gestiones del aplicativo': "SELECT COUNT(*) FROM cb_gestiones WHERE empresa_id=? AND origen <> 'HISTORICO'",
    'pagos del motor o manuales': "SELECT COUNT(*) FROM cb_pagos WHERE empresa_id=? AND origen <> 'HISTORICO'",
    'repartos y reasignaciones': "SELECT COUNT(*) FROM cb_asignaciones WHERE empresa_id=? AND origen IN ('REPARTO','REASIGNACION')",
    'teléfonos y correos de asesor': "SELECT (SELECT COUNT(*) FROM cb_telefonos WHERE empresa_id=? AND origen='ASESOR')"
                                     " + (SELECT COUNT(*) FROM cb_correos WHERE empresa_id=? AND origen='ASESOR')",
    'cruces': 'SELECT COUNT(*) FROM cb_cruces WHERE empresa_id=?',
    'cambios de campos': 'SELECT COUNT(*) FROM cb_cambios WHERE empresa_id=?',
    'lista negra': 'SELECT COUNT(*) FROM cb_lista_negra WHERE empresa_id=?',
}


def guardia_borrado(cur, emp, confirmado):
    """B2 (revisión de Plataforma): en una base remota con cartera, recargar borra. Se exige --confirmar-borrado y se
    niega si el aplicativo ya escribió datos propios. En la base local no aplica."""
    if not REMOTO:
        return
    if not cur.execute('SELECT COUNT(*) FROM cb_obligaciones WHERE empresa_id=?', emp).fetchone()[0]:
        return                                        # primera carga: no hay nada que borrar
    hallado = {}
    for k, sql in ESCRITO_POR_APP.items():
        n = cur.execute(sql, *([emp] * sql.count('?'))).fetchone()[0]
        if n:
            hallado[k] = n
    if hallado:
        raise SystemExit(f'No se recarga: el aplicativo ya escribió datos propios en esta empresa {hallado}. '
                         'Una recarga los borraría; se necesita un cargue incremental.')
    if not confirmado:
        raise SystemExit('La base remota ya tiene cartera. Recargar borra lo cargado antes: repita con --confirmar-borrado.')


def registrar_cargue(cur, emp, tipo, ruta, fecha_corte=None, filas=0, nuevos=0, rechazados=0, detalle=None):
    cur.execute('INSERT INTO cb_cargues (empresa_id, tipo, archivo, hash_archivo, fecha_corte, filas, nuevos, rechazados, detalle) '
                'OUTPUT INSERTED.id VALUES (?,?,?,?,?,?,?,?,?)',
                emp, tipo, str(pathlib.Path(ruta).relative_to(RAIZ)) if str(ruta).startswith(str(RAIZ)) else str(ruta),
                huella(ruta) if pathlib.Path(ruta).is_file() else None, fecha_corte, filas, nuevos, rechazados,
                json.dumps(detalle, ensure_ascii=False, default=str) if detalle else None)
    return cur.fetchone()[0]


def actualizar_cargue(cur, cargue_id, filas, nuevos, rechazados, detalle=None):
    cur.execute('UPDATE cb_cargues SET filas=?, nuevos=?, rechazados=?, detalle=? WHERE id=?',
                filas, nuevos, rechazados, json.dumps(detalle, ensure_ascii=False, default=str) if detalle else None, cargue_id)


def insertar(cur, tabla, cols, filas, lote=5000):
    """Inserción masiva rápida."""
    if not filas:
        return 0
    cur.fast_executemany = True
    sql = f'INSERT INTO {tabla} ({",".join(cols)}) VALUES ({",".join("?" * len(cols))})'
    for i in range(0, len(filas), lote):
        cur.executemany(sql, filas[i:i + lote])
    return len(filas)


# Casas: alias y casas internas vienen de un archivo local fuera de git (en el repo no van nombres reales).
# 01_insumo/config_cargue.json -> {"casa_alias": {"FORMA ESCRITA": "NOMBRE NORMAL"}, "prefijos_internos": ["..."]}
def _config():
    p = INSUMO / 'config_cargue.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


CONFIG = _config()
CASA_ALIAS = {clave(k): clave(v) for k, v in CONFIG.get('casa_alias', {}).items()}
PREFIJOS_INTERNOS = tuple(clave(x) for x in CONFIG.get('prefijos_internos', []))
DESTINOS = {clave(x) for x in CONFIG.get('casas_destino', [])}      # traslados, recompra, venta… no son casas
IGNORAR = {clave(x) for x in CONFIG.get('casas_ignorar', [])}


def casa_normal(s):
    k = clave(txt(s))                # "-" y vacíos -> None
    if not k:
        return None
    k = re.sub(r'\s*-\s*', ' - ', k)
    k = CASA_ALIAS.get(k, k)
    return None if k in IGNORAR else k


def casa_tipo(nombre):
    if ' - ' in nombre or nombre in DESTINOS:
        return 'ESPECIAL'          # obligación compartida entre dos casas
    return 'INTERNA' if PREFIJOS_INTERNOS and nombre.startswith(PREFIJOS_INTERNOS) else 'EXTERNA'
