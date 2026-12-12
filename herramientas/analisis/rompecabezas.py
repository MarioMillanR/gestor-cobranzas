"""Rompecabezas del recaudo (pedido de Mario 2026-12-12): cruza, pago por pago, las piezas que ya están en la base
local (cobranzas_dev) para ver si cuadran antes de construir la aplicación automática de pagos.

Piezas:
  A · pagos del ADA (hoja Recaudo, cb_pagos)          → lo que la empresa dio por aplicado
  M · extracto bancario (cb_movimientos, recaudo)      → la plata que entró a la cuenta
  C · comprobantes que suben las casas (cb_comprobantes) → el soporte del pago
  R · reportes de pago de las casas (cb_reportes_pago)  → lo que la casa dice que recaudó
  G · gestiones con pago o acuerdo (cb_gestiones)       → lo que el asesor registró

Reglas de cruce (supuestos de este análisis, no reglas del cliente):
  - mismo valor: diferencia de hasta $1; misma fecha: hasta 3 días de diferencia (el extracto puede ir 1-3 días después).
  - gestión relacionada: de pago o acuerdo, misma cédula, entre 45 días antes y 5 días después del pago.
Solo imprime cifras agregadas (sin nombres, cédulas ni teléfonos).

Uso: python -X utf8 herramientas/analisis/rompecabezas.py [AAAA-MM]   (por defecto 2026-10)
"""
import sys
from collections import Counter, defaultdict
from datetime import timedelta
import pyodbc

MES = sys.argv[1] if len(sys.argv) > 1 else '2026-10'
CON = 'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost;DATABASE=cobranzas_dev;Trusted_Connection=yes;TrustServerCertificate=yes'
PAGO_G = ('01-Ya Pago', '00-Tramite Paz y Salvo', '02-Acuerdo Pago Total', '03-Acuerdo Pago Cuotas', '04-Recordacion Acuerdo')
cur = pyodbc.connect(CON).cursor()
emp = cur.execute("SELECT id FROM empresas WHERE clave='cliente1'").fetchone()[0]
y, m = map(int, MES.split('-'))
ini = f'{MES}-01'
fin = f'{y + m // 12}-{m % 12 + 1:02d}-01'
casa = {r.id: r.nombre for r in cur.execute('SELECT id, nombre FROM cb_casas WHERE empresa_id=?', emp)}
alias_casa = {}                                   # nombre de casa en el reporte → "Casa n" para el documento (sin nombres reales)
def ncasa(cid):
    if cid not in alias_casa:
        alias_casa[cid] = f'Casa {len(alias_casa) + 1}'
    return alias_casa[cid]

A = cur.execute("""SELECT p.id, t.identificacion ced, p.valor, p.fecha_pago f, p.casa_id, p.tipo_pago, p.canal_pago
                   FROM cb_pagos p JOIN cb_obligaciones o ON o.id=p.obligacion_id JOIN cb_titulares t ON t.id=o.titular_id
                   WHERE p.empresa_id=? AND p.origen='HISTORICO' AND p.fecha_pago>=? AND p.fecha_pago<?""", emp, ini, fin).fetchall()
M = cur.execute("""SELECT id, identificacion ced, valor, fecha f, cuenta_id, estado FROM cb_movimientos
                   WHERE empresa_id=? AND es_recaudo=1 AND fecha>=DATEADD(day,-3,?) AND fecha<DATEADD(day,5,?)""", emp, ini, fin).fetchall()
C = cur.execute("""SELECT id, identificacion ced, valor_leido valor, casa_id, marca FROM cb_comprobantes
                   WHERE empresa_id=? AND periodo=?""", emp, ini).fetchall()
R = cur.execute("""SELECT id, identificacion ced, valor, fecha_pago f, casa_id, tipo_pago FROM cb_reportes_pago
                   WHERE empresa_id=? AND fecha_pago>=? AND fecha_pago<?""", emp, ini, fin).fetchall()
G = cur.execute(f"""SELECT identificacion ced, fecha f, efecto FROM cb_gestiones WHERE empresa_id=? AND fecha>=DATEADD(day,-45,?) AND fecha<DATEADD(day,5,?)
                   AND efecto IN ({','.join('?' * len(PAGO_G))})""", emp, ini, fin, *PAGO_G).fetchall()
M_mes = [x for x in M if ini <= x.f.isoformat() < fin]

def igual(a, b):
    return a is not None and b is not None and abs(float(a) - float(b)) <= 1

def cerca(f1, f2, dias=3):
    return abs((f1 - f2).days) <= dias

m_por_ced, m_por_val = defaultdict(list), defaultdict(list)
for x in M:
    if x.ced:
        m_por_ced[x.ced].append(x)
    m_por_val[round(float(x.valor))].append(x)
c_por_ced = defaultdict(list)
for x in C:
    if x.ced:
        c_por_ced[x.ced].append(x)
r_por_ced = defaultdict(list)
for x in R:
    r_por_ced[x.ced].append(x)
g_por_ced = defaultdict(list)
for x in G:
    g_por_ced[x.ced].append(x)

fila, usados_m = [], set()
for a in A:
    ext_ced = [x for x in m_por_ced.get(a.ced, []) if igual(x.valor, a.valor) and cerca(x.f, a.f)]
    ext_val = [x for v in (round(float(a.valor)) - 1, round(float(a.valor)), round(float(a.valor)) + 1) for x in m_por_val.get(v, [])
               if cerca(x.f, a.f) and not x.ced]                 # un movimiento con OTRA cédula no es candidato (verificación 12/12)
    comp = c_por_ced.get(a.ced, [])
    comp_val = [x for x in comp if igual(x.valor, a.valor)]
    rep = [x for x in r_por_ced.get(a.ced, []) if igual(x.valor, a.valor)]
    ges = [x for x in g_por_ced.get(a.ced, []) if -45 <= (x.f.date() - a.f).days <= 5]
    for x in ext_ced or ext_val[:1]:
        usados_m.add(x.id)
    fila.append({'valor': float(a.valor), 'casa': ncasa(a.casa_id) if a.casa_id else 'Sin casa', 'tipo': a.tipo_pago or '-',
                 'ext': 'misma cédula' if ext_ced else ('solo valor y fecha' if len(ext_val) == 1 else 'varios candidatos' if ext_val else 'no'),
                 'comp': 'mismo valor' if comp_val else ('otro valor' if any(x.valor for x in comp) else 'sin valor leído' if comp else 'no'), 'rep': bool(rep), 'ges': bool(ges)})

def tabla(titulo, clave):
    cnt, val = Counter(), Counter()
    for f in fila:
        cnt[clave(f)] += 1
        val[clave(f)] += f['valor']
    print(f'\n### {titulo}\n\n| | Pagos | Valor |\n|---|---:|---:|')
    for k, n in cnt.most_common():
        print(f'| {k} | {n:,} | ${val[k]:,.0f} |'.replace(',', '.'))

tot = sum(f['valor'] for f in fila)
print(f'# Rompecabezas del recaudo · {MES}\n')
print(f'- **A · Pagos del ADA:** {len(A):,} por ${tot:,.0f}'.replace(',', '.'))
print(f'- **M · Movimientos de recaudo en el extracto:** {len(M_mes):,} por ${sum(float(x.valor) for x in M_mes):,.0f} ({sum(1 for x in M_mes if x.ced):,} con cédula)'.replace(',', '.'))
print(f'- **C · Comprobantes de las casas:** {len(C):,} ({sum(1 for x in C if x.valor):,} con valor leído del nombre del archivo; {len({x.casa_id for x in C})} casas)'.replace(',', '.'))
print(f'- **R · Reportes de pago de las casas con fecha en el mes:** {len(R):,}'.replace(',', '.'))
print(f'- **G · Gestiones de pago o acuerdo (45 días antes al mes):** {len(G):,}'.replace(',', '.'))
tabla('¿El pago del ADA está en el extracto?', lambda f: f['ext'])
tabla('¿El pago del ADA tiene comprobante de la casa?', lambda f: f['comp'])
tabla('¿Hay una gestión de pago o acuerdo antes del pago?', lambda f: 'sí' if f['ges'] else 'no')
tabla('Piezas completas por pago (extracto · comprobante · gestión)', lambda f: f"{'E' if f['ext'] in ('misma cédula', 'solo valor y fecha') else '-'}{'C' if f['comp'] != 'no' else '-'}{'G' if f['ges'] else '-'}")
tabla('Por casa', lambda f: f['casa'])

sin = [x for x in M_mes if x.id not in usados_m]
print(f'\nUn mismo movimiento puede servir a varios pagos en "solo valor y fecha": el cruce no es uno a uno todavía.')
print(f'\n### Extracto sin pago del ADA que lo explique\n\n{len(sin):,} movimientos de recaudo del mes por ${sum(float(x.valor) for x in sin):,.0f}: plata que entró y el ADA no muestra aplicada (o se aplicó con otra fecha o valor).'.replace(',', '.'))
c_sin = [x for x in C if not any(a.ced == x.ced for a in A)]
print(f'\n### Comprobantes sin pago del ADA en el mes\n\n{len(c_sin):,} de {len(C):,} comprobantes no tienen ningún pago de esa cédula en el ADA del mes.'.replace(',', '.'))
print('\nMarca de los comprobantes:', dict(Counter(x.marca or '-' for x in C)))
print('Tipos de pago del ADA:', dict(Counter(f['tipo'] for f in fila)))
