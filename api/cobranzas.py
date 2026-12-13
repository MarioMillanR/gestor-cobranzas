"""Gestor de Cobranzas: lectura de la cartera real (tablas cb_*) para las pantallas (módulo 1, 2026-12-12).

Destino: Plataforma/api/app/rutas/cobranzas.py (lo integra Infraestructura con el sí de Mario).
Las pantallas siguen trabajando con la forma de datos del prototipo (el estado S); esta API les entrega la cartera
real en esa misma forma, solo la que le toca a cada usuario, y el navegador la mezcla en memoria sin guardarla en el
estado (marcada _srv). Así el asesor trabaja sobre los 152.973 créditos sin cargarlos todos.

Reglas:
- La casa del usuario es `usuarios.casa` = id de cb_casas (lo configura Infraestructura). Sin casa: solo búsqueda
  para dirección, admin y recaudo; el asesor y el coordinador reciben 409.
- La cartera vigente es la asignación del último periodo cargado (cb_asignaciones).
- Reparto dentro de la casa (SUPUESTO de la prueba, documentado): la base no trae asesor por obligación; cada titular
  va al asesor activo de esa casa número (titular_id mod n), con los asesores ordenados por id. Así un titular con
  varias obligaciones queda completo con un solo asesor.
- valor_compra y precio solo salen para dirección y admin.
- Toda consulta va parametrizada y filtrada por empresa_id.

GET /api/cobranzas/mi-cartera          cartera del usuario (asesor: su parte; coordinador: toda su casa)
GET /api/cobranzas/titular/{ced}       ficha completa: obligaciones, teléfonos, correos, jurídico, gestiones y pagos
GET /api/cobranzas/buscar?q=           hasta 50 titulares por cédula, nombre, operación o teléfono (dentro de lo permitido)
"""
from __future__ import annotations

import re
import time
from datetime import date, datetime, timedelta, timezone
from typing import Any

try:                                   # dentro de la Plataforma
    from fastapi import APIRouter, Depends, HTTPException
    from ..db import filas, transaccion, una
    from ..seguridad import usuario_actual
    router = APIRouter(prefix="/api/cobranzas", tags=["cobranzas"])
except (ImportError, ValueError):      # pruebas locales del módulo, sin la Plataforma
    router = None

    class HTTPException(Exception):
        def __init__(self, status_code: int, detail: str = ""):
            super().__init__(detail)
            self.status_code, self.detail = status_code, detail

    def filas(cur):
        cols = [c[0] for c in cur.description]
        return [dict(zip(cols, f)) for f in cur.fetchall()]

    def una(cur):
        r = filas(cur)
        return r[0] if r else None

_CACHE_TABLERO: dict = {}
VEN_TODO = ("direccion", "admin", "operativo", "recaudo")
VEN_COMPRA = ("direccion", "admin")
ESTADO = {"ACTIVO": ("ACTIVA", None), "ABONANDO": ("ACTIVA", None), "CANCELADO": ("PAGADA", None),
          "CANCELADO_CASA_EXTERNA": ("PAGADA", None), "INSOLVENCIA": ("ACTIVA", "INSOLVENCIA"),
          "FALLECIDO": ("ACTIVA", "FALLECIDO"), "RECOMPRA": ("DEVUELTA", "RECOMPRA"), "VENDIDO": ("DEVUELTA", None)}
# tipificación del cliente (efecto) → árbol del aplicativo; la original viaja en tipCliente
EFECTO = {"16-No Contesta": "NCT", "03. NO CONTACTO": "NCT", "03 NO CONTACTO": "NCT", "18-Ocupado": "NCT",
          "17-Buzon Directo": "BUZ", "15-Tel Errado": "ERR", "07-Dificultad Pago": "NEG", "08-Renuente": "NEG",
          "01. CONTACTO DIRECTO": "VLL", "05-Voluntad de Pago": "VPA", "06-Volver a Llamar": "VLL",
          "04-Recordacion Acuerdo": "VPA", "12-Mensaje Familiar": "MST", "14-Mensaje Otro": "MST",
          "02. CONTACTO TERCERO": "MST", "02-Acuerdo Pago Total": "ACT", "03-Acuerdo Pago Cuotas": "ACC",
          "01-Ya Pago": "CPT", "00-Tramite Paz y Salvo": "CPT", "10-Reclamacion - PQR": "RCL", "11-Fallecido": "TFA"}
GRUPO = {"NCT": "NO_CONTACTO", "BUZ": "BUZON", "ERR": "NO_CONTACTO", "NEG": "DIRECTO", "VLL": "DIRECTO", "VPA": "DIRECTO",
         "MST": "TERCERO", "ACT": "DIRECTO", "ACC": "DIRECTO", "CPT": "DIRECTO", "RCL": "DIRECTO", "TFA": "TERCERO"}
TIPO_PAGO = {"PAGO_TOTAL": "Pago total", "ACUERDO_PAGO": "Cuota de acuerdo"}


def _iso(d) -> str | None:
    return d.isoformat()[:10] if d else None


COLOMBIA = timezone(timedelta(hours=-5))      # las fechas de la base son hora de Colombia (Azure corre en UTC)


def _ms(d) -> int | None:
    if not d:
        return None
    if not isinstance(d, datetime):
        d = datetime(d.year, d.month, d.day, 12)
    if d.tzinfo is None:
        d = d.replace(tzinfo=COLOMBIA)
    return int(d.timestamp() * 1000)


def _n(v) -> float:
    return float(v) if v is not None else 0.0


def _titulo(s):
    return " ".join(p.capitalize() for p in s.split()) if s else s


def _oid(i: int) -> str:
    return f"OB{i:06d}"


def _cid(i) -> str:
    return f"C{i}"


# ------------------------------------------------------------------ contexto del usuario
def periodo_vigente(cur, emp: int, casa: int | None = None):
    """Último periodo cargado: de la casa del usuario si tiene (cargar un mes para una casa no borra la cartera de las demás)."""
    if casa is not None:
        r = cur.execute("SELECT MAX(periodo) FROM cb_asignaciones WHERE empresa_id=? AND casa_id=?", emp, casa).fetchone()[0]
        if r:
            return r
    return cur.execute("SELECT MAX(periodo) FROM cb_asignaciones WHERE empresa_id=?", emp).fetchone()[0]


# Auditoría 13/12 (1.2): una casa sin asignación del último mes seguía viendo su cartera de un mes anterior, que ya estaba
# asignada a otras casas (unas 79.000 obligaciones en dos casas a la vez). Si el periodo de la casa es anterior al último
# de la empresa, solo cuentan las obligaciones que NO tienen una asignación más reciente. Para el periodo vigente no
# agrega nada (cero costo).
SUPERADA = (" AND NOT EXISTS (SELECT 1 FROM cb_asignaciones a2 WHERE a2.empresa_id=a.empresa_id"
            " AND a2.obligacion_id=a.obligacion_id AND a2.periodo>a.periodo)")


def _superada(cur, emp: int, per) -> str:
    ult = cur.execute("SELECT MAX(periodo) FROM cb_asignaciones WHERE empresa_id=?", emp).fetchone()[0]
    return SUPERADA if per is not None and ult is not None and per < ult else ""


def contexto(cur, u: dict) -> dict:
    """Casa del usuario, asesores de esa casa (para el reparto) y si ve toda la empresa."""
    emp, perfil = u["empresa_id"], u["perfil"]
    casa = int(u["casa"]) if str(u.get("casa") or "").isdigit() else None
    if casa is not None and not cur.execute("SELECT 1 FROM cb_casas WHERE empresa_id=? AND id=?", emp, casa).fetchone():
        casa = None
    ases = []
    if casa is not None:
        cur.execute("SELECT id, usuario, nombre, referencia FROM usuarios WHERE empresa_id=? AND perfil='asesor' AND activo=1 AND casa=? ORDER BY id",
                    emp, str(casa))
        ases = filas(cur)
    return {"emp": emp, "perfil": perfil, "casa": casa, "asesores": ases, "todo": perfil in VEN_TODO,
            "yo": next((i for i, a in enumerate(ases) if a["id"] == u["id"]), None)}


def _ref(a: dict) -> str:
    return a.get("referencia") or f"u{a['id']}"


def asesor_de_titular(ctx: dict, titular_id: int) -> str | None:
    n = len(ctx["asesores"])
    return _ref(ctx["asesores"][titular_id % n]) if n else None


def _filtro_cartera(ctx: dict) -> tuple[str, list]:
    """Condición SQL sobre a (asignación vigente) y o (obligación) para lo que el usuario puede ver."""
    if ctx["todo"]:
        return "", []
    if ctx["casa"] is None:
        raise HTTPException(409, "Su usuario no tiene casa asignada en Cobranzas. Pida al administrador que la configure.")
    if ctx["perfil"] == "asesor":
        if ctx["yo"] is None:
            raise HTTPException(409, "Su usuario no figura como asesor activo de su casa.")
        return " AND a.casa_id=? AND o.titular_id % ? = ?", [ctx["casa"], len(ctx["asesores"]), ctx["yo"]]
    return " AND a.casa_id=?", [ctx["casa"]]


# ------------------------------------------------------------------ forma de datos del prototipo
def obligacion_s(o: dict, ctx: dict, compras: dict, ve_compra: bool) -> dict:
    est, esp = ESTADO.get(o["estado"] or "", ("ACTIVA", None))
    comp = compras.get(o["compra_id"]) or {}
    x = {"id": _oid(o["id"]), "port": f"P{o['compra_id']}", "ced": o["identificacion"], "banco": comp.get("cartera") or comp.get("nombre") or "",
         "producto": o["tipo_producto"] or "", "numOrig": o["operacion"], "capital": None if ctx["perfil"] == "asesor" else _n(o["capital_inicial"]),
         "pagadoAntes": _n(o["valor_pagado"]), "fMora": _iso(o["fecha_inicio_mora"] or o["fecha_castigo"]),
         "saldo": _n(o["capital_actual"]), "condonado": _n(o["condonacion_capital"]) + _n(o["condonado_fallecido"]),
         "estado": est, "esp": esp, "mnp": None, "saldoADA": _n(o["capital_actual"]), "estadoCliente": o["estado"],
         "dueno": comp.get("dueno") or "", "lote": comp.get("nombre") or "", "desembolso": _n(o["valor_desembolso"]),
         "fDesembolso": _iso(o["fecha_desembolso"]), "fUltPagoBanco": _iso(o["fecha_ultimo_pago_banco"]),
         "intCte": _n(o["int_corrientes"]), "intMora": _n(o["int_mora"]), "seguros": _n(o["seguros"]), "otros": _n(o["otros_conceptos"]),
         "cuotaOrig": _n(o["valor_cuota"]) or None, "judBase": None, "centBase": None, "pagBase": None, "deCargue": True, "_srv": 1}
    if ve_compra:
        x["valorCompra"] = _n(o["valor_compra"])
    if o.get("no_tarjeta"):
        x["numTarjeta"] = o["no_tarjeta"]
    if o.get("pagaduria"):
        x.update(pagaduria=o["pagaduria"], sector=o["sector"], subsector=o["subsector"])
    return x


def gestion_s(g: dict, casas: dict, asesor: str | None) -> dict:
    acc = g["accion"] or ""
    tip = EFECTO.get(g["efecto"] or "") or ("MST" if acc.startswith("02") else "VLL" if acc.startswith("01") else "NCT")
    x = {"id": f"GX{g['id']}", "ob": _oid(g["obligacion_id"]), "ced": g["identificacion"], "u": asesor or "EXT", "ts": _ms(g["fecha"]),
         "contacto": GRUPO[tip], "tip": tip, "canal": "WhatsApp" if "whats" in (g["herramienta"] or "").lower() else "Llamada saliente",
         "tipCliente": f"{acc} · {g['efecto'] or ''}".strip(" ·"), "casaExt": casas.get(g["casa_id"], ""), "_srv": 1}
    if g.get("observacion"):
        x["nota"] = g["observacion"]
    if g.get("telefono"):
        x["tel"] = g["telefono"]
    if GRUPO[tip] == "TERCERO":
        x["tercero"], x["parentesco"] = "No registrado en la base del cliente", "Otro"
    return x


def _catalogos(cur, emp: int) -> tuple[dict, dict]:
    cur.execute("""SELECT c.id, c.nombre, ca.nombre AS cartera, d.nombre AS dueno, c.precio_pct FROM cb_compras c
                   LEFT JOIN cb_carteras ca ON ca.id=c.cartera_id LEFT JOIN cb_duenos d ON d.id=ca.dueno_id WHERE c.empresa_id=?""", emp)
    compras = {r["id"]: r for r in filas(cur)}
    cur.execute("SELECT id, nombre, tipo FROM cb_casas WHERE empresa_id=?", emp)
    casas = {r["id"]: r["nombre"] for r in filas(cur)}
    return compras, casas


LISTA_O = {"id", "port", "ced", "banco", "producto", "numOrig", "capital", "pagadoAntes", "fMora", "saldo", "condonado", "estado", "esp",
           "saldoADA", "estadoCliente", "deCargue", "judBase", "centBase", "pagBase", "_srv"}
COLS_O = """o.id, o.titular_id, o.compra_id, o.operacion, o.tipo_producto, o.capital_inicial, o.valor_pagado, o.fecha_inicio_mora,
    o.fecha_castigo, o.capital_actual, o.condonacion_capital, o.condonado_fallecido, o.estado, o.valor_desembolso, o.fecha_desembolso,
    o.fecha_ultimo_pago_banco, o.int_corrientes, o.int_mora, o.seguros, o.otros_conceptos, o.valor_cuota, o.valor_compra,
    o.no_tarjeta, o.pagaduria, o.sector, o.subsector, t.identificacion"""


def mi_cartera(cur, u: dict) -> dict:
    ctx = contexto(cur, u)
    if ctx["todo"] and ctx["casa"] is None:
        return {"modo": "busqueda", "casas": [], "obligaciones": []}
    if ctx["todo"]:                         # dirección con casa configurada: ve esa casa (la empresa completa va por búsqueda)
        ctx = {**ctx, "todo": False, "perfil": "supervisor"}
    emp, per = ctx["emp"], periodo_vigente(cur, ctx["emp"], ctx["casa"])
    sup = _superada(cur, emp, per)
    cond, par = _filtro_cartera(ctx)
    compras, casas = _catalogos(cur, emp)
    ve = u["perfil"] in VEN_COMPRA
    # última gestión por obligación: OUTER APPLY TOP 1 con el índice cubriente ix_cb_gest_ultima (medido en Azure S1 el 13/12:
    # coordinador 3,0 s, asesor 1,7 s; la versión con ROW_NUMBER tardaba 114 s porque ordenaba todas las gestiones de la casa)
    cur.execute(f"""SELECT {COLS_O}, t.nombre, t.ciudad, a.casa_id, a.desde,
                    lg.fecha AS g_fecha, lg.accion AS g_accion, lg.efecto AS g_efecto, lg.herramienta AS g_herr, lg.casa_id AS g_casa, lg.id AS g_id
                    FROM cb_asignaciones a JOIN cb_obligaciones o ON o.id=a.obligacion_id AND o.empresa_id=a.empresa_id
                    JOIN cb_titulares t ON t.id=o.titular_id AND t.empresa_id=o.empresa_id
                    OUTER APPLY (SELECT TOP 1 g.id, g.fecha, g.accion, g.efecto, g.herramienta, g.casa_id FROM cb_gestiones g
                                 WHERE g.empresa_id=o.empresa_id AND g.obligacion_id=o.id ORDER BY g.fecha DESC, g.id DESC) lg
                    WHERE a.empresa_id=? AND a.periodo=?{sup}{cond} ORDER BY t.id, o.id""", emp, per, *par)
    # Lista liviana (13/12, coordinador 35 k obligaciones: 15,8 MB y 17–21 s en el B1): se arman solo las columnas que usa
    # Mi cartera, en filas (sin diccionarios intermedios); los valores iguales en todas las filas van una sola vez en
    # "fijos" y la última gestión lleva solo lo que pinta la tabla. La ficha trae todo lo demás al abrirse.
    CO = ["id", "port", "ced", "banco", "producto", "numOrig", "capital", "pagadoAntes", "fMora", "saldo", "condonado", "estado", "esp", "saldoADA", "estadoCliente"]
    CG = ["id", "ob", "ced", "ts", "contacto", "tip", "casaExt"]
    tits, ofil, afil, gfil, usados, desde_def = {}, [], [], [], set(), _iso(per)
    for r in filas(cur):
        ced, oid = r["identificacion"] or f"SIN-{r['titular_id']}", _oid(r["id"])   # auditoría 13/12 (2.16): sin cédula, llave por titular
        if ced not in tits:
            tits[ced] = [ced, _titulo(r["nombre"]), _titulo(r["ciudad"]) or ""]
        est, esp = ESTADO.get(r["estado"] or "", ("ACTIVA", None))
        comp = compras.get(r["compra_id"]) or {}
        saldo = _n(r["capital_actual"]); usados.add(r["compra_id"])
        ofil.append([oid, f"P{r['compra_id']}", ced, comp.get("cartera") or comp.get("nombre") or "", r["tipo_producto"] or "", r["operacion"],
                     None if ctx["perfil"] == "asesor" else _n(r["capital_inicial"]), _n(r["valor_pagado"]), _iso(r["fecha_inicio_mora"] or r["fecha_castigo"]), saldo,
                     _n(r["condonacion_capital"]) + _n(r["condonado_fallecido"]), est, esp, saldo, r["estado"]])
        d = _iso(r["desde"])
        afil.append([oid, _cid(r["casa_id"]), asesor_de_titular(ctx, r["titular_id"]), d if d != desde_def else None])
        if r["g_id"]:
            acc = r["g_accion"] or ""
            tip = EFECTO.get(r["g_efecto"] or "") or ("MST" if acc.startswith("02") else "VLL" if acc.startswith("01") else "NCT")
            gfil.append([f"GX{r['g_id']}", oid, ced, _ms(r["g_fecha"]), GRUPO[tip], tip, casas.get(r["g_casa"], "")])
    usados = {f"P{k}" for k in usados}
    # Auditoría 13/12 (1.5): los pagos reales llegaban sin asesor y solo al abrir la ficha, así que "Recaudo del mes" salía
    # en $ 0. Se mandan los pagos de los últimos 12 meses de la cartera visible, con el asesor de la obligación.
    hoy = date.today(); mm = hoy.year * 12 + hoy.month - 1 - 11                    # el mes en curso y los 11 anteriores
    desde_p = date(mm // 12, mm % 12 + 1, 1)
    cur.execute(f"""SELECT p.id, p.obligacion_id, t.identificacion, o.titular_id, p.fecha_pago, p.valor, p.tipo_pago, p.canal_pago, p.casa_id
                    FROM cb_pagos p JOIN cb_obligaciones o ON o.id=p.obligacion_id AND o.empresa_id=p.empresa_id
                    JOIN cb_titulares t ON t.id=o.titular_id AND t.empresa_id=o.empresa_id
                    JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup}
                    WHERE p.empresa_id=? AND p.fecha_pago>=?{cond} ORDER BY p.fecha_pago""", per, emp, desde_p, *par)
    pfil = [[f"PX{x['id']}", _oid(x["obligacion_id"]), x["identificacion"] or f"SIN-{x['titular_id']}", _iso(x["fecha_pago"]), _n(x["valor"]), x["canal_pago"] or "Consignación",
             _cid(x["casa_id"]) if x["casa_id"] else None, asesor_de_titular(ctx, x["titular_id"]) if ctx["casa"] is not None else None,
             TIPO_PAGO.get(x["tipo_pago"], "Abono"), _ms(x["fecha_pago"])] for x in filas(cur)]
    return {"modo": "cartera", "periodo": _iso(per), "casa": {"id": _cid(ctx["casa"]), "nombre": casas.get(ctx["casa"], "")},
            "yo": _ref(ctx["asesores"][ctx["yo"]]) if ctx.get("yo") is not None else None,
            "asesores": [{"referencia": _ref(a), "nombre": a["nombre"], "casa": _cid(ctx["casa"])} for a in ctx["asesores"]],
            "casas": [{"id": _cid(k), "nombre": v} for k, v in casas.items()],
            "portafolios": [{"id": f"P{k}", "banco": c.get("cartera") or c.get("nombre") or "", "compra": "2025-01-01",
                             "precioPct": _n(c.get("precio_pct")) if ve else 0} for k, c in compras.items() if f"P{k}" in usados],
            "titulares": {"cols": ["ced", "nombre", "ciudad"], "filas": list(tits.values()),
                          "fijos": {"tels": [], "terceros": [], "deCargue": True, "_srv": 1, "_parcial": 1}},
            "obligaciones": {"cols": CO, "filas": ofil,
                             "fijos": {"deCargue": True, "judBase": None, "centBase": None, "pagBase": None, "_srv": 1, "_parcial": 1}},
            "gestiones": {"cols": CG, "filas": gfil, "fijos": {"u": "EXT", "canal": "Llamada saliente", "_srv": 1}},
            "asig": {"cols": ["id", "casa", "asesor", "desde"], "filas": afil, "fijos": {"desde": desde_def}},
            "pagos": {"cols": ["id", "ob", "ced", "fecha", "valor", "canal", "casa", "asesor", "tipo", "aplicadoTs"], "filas": pfil,
                      "fijos": {"cuenta": None, "origen": "SOPORTE", "estado": "APLICADO", "acuerdo": None, "_srv": 1}}}


def _puede_ver_titular(cur, ctx: dict, titular_id: int, per) -> bool:
    if ctx["todo"]:
        return True
    cond, par = _filtro_cartera(ctx)
    sup = _superada(cur, ctx["emp"], per)
    return bool(cur.execute(f"""SELECT TOP 1 1 FROM cb_asignaciones a JOIN cb_obligaciones o ON o.id=a.obligacion_id AND o.empresa_id=a.empresa_id
                               WHERE a.empresa_id=? AND a.periodo=?{sup} AND o.titular_id=?{cond}""", ctx["emp"], per, titular_id, *par).fetchone())


def titular(cur, u: dict, ced: str) -> dict:
    ctx = contexto(cur, u)
    emp, per = ctx["emp"], periodo_vigente(cur, ctx["emp"], None if ctx["todo"] else ctx["casa"])
    sup = _superada(cur, emp, per)
    sin = re.fullmatch(r"SIN-(\d+)", str(ced))                        # titular sin cédula en la base (llave propia)
    cands = filas(cur.execute("SELECT * FROM cb_titulares WHERE empresa_id=? AND id=? AND identificacion IS NULL", emp, int(sin.group(1)))) if sin else \
        filas(cur.execute("SELECT * FROM cb_titulares WHERE empresa_id=? AND identificacion=? ORDER BY id", emp, str(ced)[:30]))
    t = next((c for c in cands if _puede_ver_titular(cur, ctx, c["id"], per)), None)   # hay cédulas repetidas con distinto tipo de documento
    if not t:
        raise HTTPException(404, "Titular no encontrado en su cartera")
    compras, casas = _catalogos(cur, emp)
    ve = u["perfil"] in VEN_COMPRA
    cur.execute(f"""SELECT {COLS_O}, a.casa_id, a.desde FROM cb_obligaciones o JOIN cb_titulares t ON t.id=o.titular_id AND t.empresa_id=o.empresa_id
                    LEFT JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup}
                    WHERE o.empresa_id=? AND o.titular_id=? ORDER BY o.id""", per, emp, t["id"])
    rows = filas(cur)
    asesor = asesor_de_titular(ctx, t["id"]) if ctx["casa"] is not None else None
    obls = [obligacion_s(r, ctx, compras, ve) for r in rows]
    asig = {_oid(r["id"]): {"casa": _cid(r["casa_id"]), "asesor": asesor if r["casa_id"] == ctx["casa"] else None, "desde": _iso(r["desde"]) or _iso(per)}
            for r in rows if r["casa_id"]}
    jud = {r["obligacion_id"]: r for r in filas(cur.execute("SELECT * FROM cb_procesos_judiciales WHERE empresa_id=? AND obligacion_id IN (SELECT id FROM cb_obligaciones WHERE empresa_id=? AND titular_id=?)", emp, emp, t["id"]))}
    for o, r in zip(obls, rows):
        j = jud.get(r["id"])
        if j and j.get("judicializado"):
            o["judBase"] = {"tipo": j["tipo_proceso"] or "Ejecutivo singular", "etapa": j["etapa"] or "", "radicado": j["radicado"] or "",
                            "juzgadoNum": j["numero_juzgado"] or "", "juzgadoTipo": j["tipo_juzgado"] or "", "juzgadoCiudad": j["ciudad_juzgado"] or "",
                            "abogado": j["abogado"] or "", "firma": "", "abogadoTel": j["telefono_abogado"] or "", "abogadoCorreo": j["correo_abogado"] or "",
                            "fDemanda": _iso(j["fecha_demanda"]), "fUltAct": _iso(j["fecha_ultima_actuacion"])}
    tels = [r["numero"] for r in filas(cur.execute("SELECT numero FROM cb_telefonos WHERE empresa_id=? AND titular_id=? AND activo=1 ORDER BY orden, id", emp, t["id"]))]
    mails = [r["correo"] for r in filas(cur.execute("SELECT correo FROM cb_correos WHERE empresa_id=? AND titular_id=? AND activo=1 ORDER BY orden, id", emp, t["id"]))]
    cur.execute("""SELECT g.id, g.obligacion_id, g.identificacion, g.fecha, g.accion, g.efecto, g.herramienta, g.casa_id, g.observacion, g.telefono
                   FROM cb_gestiones g WHERE g.empresa_id=? AND g.obligacion_id IN (SELECT id FROM cb_obligaciones WHERE empresa_id=? AND titular_id=?)
                   AND g.origen='HISTORICO' ORDER BY g.fecha""", emp, emp, t["id"])
    gest = [gestion_s(g, casas, None) for g in filas(cur)]
    if t["identificacion"] and rows:   # auditoría 13/12 (2.16): 234.850 gestiones de la base vienen solo con la cédula
        cur.execute("""SELECT g.id, g.obligacion_id, g.identificacion, g.fecha, g.accion, g.efecto, g.herramienta, g.casa_id, g.observacion, g.telefono
                       FROM cb_gestiones g WHERE g.empresa_id=? AND g.obligacion_id IS NULL AND g.identificacion=? AND g.origen='HISTORICO' ORDER BY g.fecha""", emp, t["identificacion"])
        for g in filas(cur):
            x = gestion_s({**g, "obligacion_id": rows[0]["id"]}, casas, None)
            x["nota"] = ("(Gestión registrada a la cédula, sin obligación) " + (x.get("nota") or "")).strip()
            gest.append(x)
        gest.sort(key=lambda x: x["ts"] or 0)
    cur.execute("""SELECT id, obligacion_id, fecha_pago, valor, tipo_pago, canal_pago, casa_id FROM cb_pagos
                   WHERE empresa_id=? AND obligacion_id IN (SELECT id FROM cb_obligaciones WHERE empresa_id=? AND titular_id=?) ORDER BY fecha_pago""", emp, emp, t["id"])
    pagos = [{"id": f"PX{p['id']}", "ob": _oid(p["obligacion_id"]), "ced": t["identificacion"] or f"SIN-{t['id']}", "fecha": _iso(p["fecha_pago"]), "valor": _n(p["valor"]),
              "canal": p["canal_pago"] or "Consignación", "cuenta": None, "origen": "SOPORTE", "estado": "APLICADO", "casa": _cid(p["casa_id"]) if p["casa_id"] else None,
              "asesor": asig.get(_oid(p["obligacion_id"]), {}).get("asesor"), "acuerdo": None, "tipo": TIPO_PAGO.get(p["tipo_pago"], "Abono"), "aplicadoTs": _ms(p["fecha_pago"]), "_srv": 1} for p in filas(cur)]
    pagado = {}
    for p in pagos:
        pagado[p["ob"]] = pagado.get(p["ob"], 0) + p["valor"]
    for o in obls:                          # en el prototipo pagadoAntes + pagos = pagado total
        o["pagadoAntes"] = max(0.0, round(o["pagadoAntes"] - pagado.get(o["id"], 0), 2))   # 6 obligaciones traen valor_pagado menor que sus pagos (hallazgo de calidad)
    ced_t = t["identificacion"] or f"SIN-{t['id']}"
    for x in gest:
        x["ced"] = ced_t
    for o in obls:
        o["ced"] = ced_t
    tit = {"ced": ced_t, "nombre": _titulo(t["nombre"]), "ciudad": _titulo(t["ciudad"]) or "", "tels": tels,
           "email": mails[0] if mails else None, "direccion": t["direccion"], "terceros": [], "tipoDoc": t["tipo_doc"] or "CC",
           "genero": t["genero"] or "", "fNac": _iso(t["fecha_nac"]), "depto": t["departamento"] or "", "deCargue": True, "_srv": 1}
    if len(mails) > 1:
        tit["emailsAdic"] = [{"v": m, "tipo": "Otro", "desde": None, "u": None} for m in mails[1:]]
    return {"yo": _ref(ctx["asesores"][ctx["yo"]]) if ctx.get("yo") is not None else None, "titular": tit, "obligaciones": obls, "asig": asig, "gestiones": gest, "pagos": pagos,
            "casas": [{"id": _cid(k), "nombre": v} for k, v in casas.items()]}


def buscar(cur, u: dict, q: str) -> dict:
    ctx = contexto(cur, u)
    q = re.sub(r"\s+", " ", (q or "").strip())[:60]
    if len(q) < 3:
        return {"titulares": [], "obligaciones": [], "asig": {}}
    emp, per = ctx["emp"], periodo_vigente(cur, ctx["emp"], None if ctx["todo"] else ctx["casa"])
    sup = _superada(cur, emp, per)
    cond, par = _filtro_cartera(ctx)
    dig = re.sub(r"\D", "", q)
    if len(dig) < max(3, len(q.replace(" ", "")) * 0.8):     # números solo si la búsqueda es casi toda numérica
        dig = ""
    esc = lambda v: re.sub(r"([\\%_\[])", r"\\\1", v)
    cur.execute(f"""SELECT DISTINCT TOP 50 t.id, t.identificacion, t.nombre, t.ciudad FROM cb_titulares t
                    JOIN cb_obligaciones o ON o.titular_id=t.id AND o.empresa_id=t.empresa_id
                    LEFT JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup}
                    WHERE t.empresa_id=?{cond} AND (t.identificacion LIKE ? ESCAPE '\\' OR t.nombre LIKE ? ESCAPE '\\' OR o.operacion LIKE ? ESCAPE '\\' OR o.operacion LIKE ? ESCAPE '\\'
                      OR (? <> '' AND t.id IN (SELECT titular_id FROM cb_telefonos WHERE empresa_id=? AND numero LIKE ?)))""",
                per, emp, *par, esc(dig or q) + "%", "%" + esc(q) + "%", esc(dig or q) + "%", esc(q) + "%", dig, emp, (dig or "x") + "%")   # auditoría 13/12: operaciones con letras
    halla = filas(cur)[:20]
    if not halla:
        return {"titulares": [], "obligaciones": [], "asig": {}}
    compras, casas = _catalogos(cur, emp)
    ve = u["perfil"] in VEN_COMPRA
    ids = [r["id"] for r in halla]   # auditoría 13/12: por id del titular (un titular sin cédula también trae sus obligaciones)
    cur.execute(f"""SELECT {COLS_O}, a.casa_id, a.desde FROM cb_obligaciones o JOIN cb_titulares t ON t.id=o.titular_id AND t.empresa_id=o.empresa_id
                    LEFT JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup}
                    WHERE o.empresa_id=? AND t.id IN ({','.join('?' * len(ids))}){cond}""", per, emp, *ids, *par)
    obls, asig = [], {}
    for r in filas(cur):
        o = {k: v for k, v in obligacion_s(r, ctx, compras, ve).items() if k in LISTA_O}
        o["ced"] = r["identificacion"] or f"SIN-{r['titular_id']}"
        o["_parcial"] = 1
        obls.append(o)
        if r["casa_id"]:
            asig[o["id"]] = {"casa": _cid(r["casa_id"]), "asesor": asesor_de_titular(ctx, r["titular_id"]) if r["casa_id"] == ctx["casa"] else None,
                             "desde": _iso(r["desde"]) or _iso(per)}
    return {"titulares": [{"ced": r["identificacion"] or f"SIN-{r['id']}", "nombre": _titulo(r["nombre"]), "ciudad": _titulo(r["ciudad"]) or "", "tels": [], "terceros": [],
                           "deCargue": True, "_srv": 1, "_parcial": 1} for r in halla], "obligaciones": obls, "asig": asig}


def tablero(cur, u: dict, corte: str | None = None) -> dict:
    """Cifras del tablero de dirección calculadas en SQL sobre toda la cartera (dirección/admin) o la casa (coordinador)."""
    ctx = contexto(cur, u)
    if not ctx["todo"] and ctx["perfil"] != "supervisor":
        raise HTTPException(403, "Su perfil no ve el tablero")
    emp = ctx["emp"]
    per = periodo_vigente(cur, emp, None if ctx["todo"] else ctx["casa"])
    sup = _superada(cur, emp, per)
    corte = corte or (date.today().isoformat())
    if ctx["todo"]:
        base, par = "FROM cb_obligaciones o WHERE o.empresa_id=?", [emp]
    else:
        if ctx["casa"] is None:
            raise HTTPException(409, "Su usuario no tiene casa asignada en Cobranzas.")
        base, par = (f"FROM cb_obligaciones o JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup} AND a.casa_id=? "
                     "WHERE o.empresa_id=?"), [per, ctx["casa"], emp]
    def q(sql, *extra):
        return filas(cur.execute(sql, *par, *extra))
    tot = q(f"SELECT COUNT(*) obligaciones, COUNT(DISTINCT o.titular_id) titulares, SUM(o.capital_inicial) capital_inicial, SUM(o.capital_actual) capital_actual, SUM(o.valor_pagado) valor_pagado {base}")[0]
    est = q(f"SELECT o.estado k, COUNT(*) n, SUM(o.capital_actual) v {base} GROUP BY o.estado ORDER BY v DESC")
    franja = filas(cur.execute(f"""SELECT k, COUNT(*) n, SUM(capital_actual) v FROM (
                    SELECT o.capital_actual, CASE WHEN x.d IS NULL THEN 9 WHEN x.d<=360 THEN 1 WHEN x.d<=720 THEN 2 WHEN x.d<=1080 THEN 3 WHEN x.d<=1800 THEN 4 ELSE 5 END k
                    {base.replace('FROM cb_obligaciones o', 'FROM cb_obligaciones o CROSS APPLY (SELECT DATEDIFF(day, COALESCE(o.fecha_inicio_mora, o.fecha_castigo), CAST(? AS date)) d) x', 1)}
                    AND o.estado IN ('ACTIVO','ABONANDO')) z GROUP BY k ORDER BY k""", corte, *par))
    # por dueño: agrupar por compra y resolver los nombres aparte (con los 3 LEFT JOIN el plan era malo: 13,5 s en S1)
    por_compra = q(f"SELECT o.compra_id k, COUNT(*) n, SUM(o.capital_actual) v {base} GROUP BY o.compra_id")
    dueno_de = {r["id"]: r["dueno"] or "(sin dueño)" for r in filas(cur.execute(
        """SELECT c.id, d.nombre dueno FROM cb_compras c LEFT JOIN cb_carteras ca ON ca.id=c.cartera_id LEFT JOIN cb_duenos d ON d.id=ca.dueno_id
           WHERE c.empresa_id=?""", emp))}
    acum = {}
    for r in por_compra:
        k = dueno_de.get(r["k"], "(sin dueño)")
        x = acum.setdefault(k, {"k": k, "n": 0, "v": 0.0})
        x["n"] += int(r["n"] or 0); x["v"] += _n(r["v"])
    dueno = sorted(acum.values(), key=lambda x: -x["v"])
    compras_t = q(f"""SELECT COALESCE(c.nombre, '(sin compra)') k, COUNT(*) n, COUNT(DISTINCT o.titular_id) clientes, SUM(o.capital_actual) v
                  {base.replace(' WHERE o.empresa_id', ' LEFT JOIN cb_compras c ON c.id=o.compra_id WHERE o.empresa_id', 1)} AND o.estado IN ('ACTIVO','ABONANDO','INSOLVENCIA')
                  GROUP BY c.nombre ORDER BY v DESC""")
    casas = filas(cur.execute(f"""SELECT COALESCE(k.nombre, '(sin casa vigente)') k, COUNT(*) n, SUM(o.capital_actual) v FROM cb_obligaciones o
                  LEFT JOIN cb_asignaciones a ON a.obligacion_id=o.id AND a.empresa_id=o.empresa_id AND a.periodo=?{sup}
                  LEFT JOIN cb_casas k ON k.id=a.casa_id WHERE o.empresa_id=? {'' if ctx['todo'] else 'AND a.casa_id=?'}
                  GROUP BY k.nombre ORDER BY v DESC""", per, emp, *([] if ctx["todo"] else [ctx["casa"]])))
    filtro_g = "" if ctx["todo"] else " AND g.casa_id=?"
    pg = [] if ctx["todo"] else [ctx["casa"]]
    # sin FORMAT (es CLR y tardaba 84–106 s sobre 2,87 M filas en Azure S1; medido por Infraestructura 13/12)
    gest = filas(cur.execute(f"""SELECT DATEFROMPARTS(YEAR(g.fecha), MONTH(g.fecha), 1) mes, COUNT(*) n, SUM(CASE WHEN g.accion LIKE '01%' THEN 1 ELSE 0 END) directos
                  FROM cb_gestiones g WHERE g.empresa_id=?{filtro_g} GROUP BY DATEFROMPARTS(YEAR(g.fecha), MONTH(g.fecha), 1) ORDER BY mes""", emp, *pg))
    for r in gest:
        r["mes"] = r["mes"].isoformat()[:7]
        r["obligaciones"] = None
    if gest:                                # obligaciones tocadas: solo el último mes (el COUNT DISTINCT de todo era lo costoso)
        u0 = gest[-1]["mes"] + "-01"
        gest[-1]["obligaciones"] = cur.execute(f"""SELECT COUNT(DISTINCT g.obligacion_id) FROM cb_gestiones g WHERE g.empresa_id=?{filtro_g}
                  AND g.fecha >= ? AND g.fecha < DATEADD(month, 1, CAST(? AS date))""", emp, *pg, u0, u0).fetchone()[0]
    filtro_p = "" if ctx["todo"] else " AND p.casa_id=?"
    rec = filas(cur.execute(f"""SELECT DATEFROMPARTS(YEAR(p.fecha_pago), MONTH(p.fecha_pago), 1) mes, COUNT(*) n, SUM(p.valor) v FROM cb_pagos p WHERE p.empresa_id=?{filtro_p}
                  AND p.fecha_pago >= DATEADD(month, -12, DATEFROMPARTS(YEAR(CAST(? AS date)), MONTH(CAST(? AS date)), 1))
                  GROUP BY DATEFROMPARTS(YEAR(p.fecha_pago), MONTH(p.fecha_pago), 1) ORDER BY mes""", emp, *pg, corte, corte))   # auditoría 13/12: el primer mes completo
    for r in rec:
        r["mes"] = r["mes"].isoformat()[:7]
    num = lambda lista: [{**r, "v": _n(r.get("v")), "n": int(r.get("n") or 0)} for r in lista]
    return {"alcance": "empresa" if ctx["todo"] else casas[0]["k"] if casas else "", "periodo": _iso(per), "corte": corte,
            "totales": {k: (_n(v) if k.startswith(("capital", "valor")) else int(v or 0)) for k, v in tot.items()},
            "estados": num(est), "franjas": num(franja), "duenos": num(dueno), "casas": num(casas),
            "compras": [{**r, "v": _n(r["v"]), "n": int(r["n"]), "clientes": int(r["clientes"])} for r in compras_t],
            "gestion": [{**r, "n": int(r["n"]), "directos": int(r["directos"]), "obligaciones": int(r["obligaciones"]) if r["obligaciones"] is not None else None} for r in gest],
            "recaudo": num(rec)}


def _validar(u: dict) -> None:
    if "cobranzas" not in [a.strip() for a in (u.get("aplicativos") or "").split(",")]:
        raise HTTPException(403, "Su empresa no tiene contratado este aplicativo")


if router is not None:
    import gzip, json
    from fastapi import Request, Response

    @router.get("/mi-cartera")
    def ruta_mi_cartera(request: Request, u: dict = Depends(usuario_actual)):
        _validar(u)
        with transaccion() as cur:
            datos = mi_cartera(cur, u)
        cuerpo = json.dumps(datos, ensure_ascii=False, separators=(",", ":"), default=str).encode("utf-8")
        if "gzip" in (request.headers.get("accept-encoding") or ""):      # la cartera de un asesor pesa varios MB sin comprimir
            return Response(gzip.compress(cuerpo, 3), media_type="application/json", headers={"Content-Encoding": "gzip", "Cache-Control": "no-store"})
        return Response(cuerpo, media_type="application/json", headers={"Cache-Control": "no-store"})

    @router.get("/titular/{ced}")
    def ruta_titular(ced: str, response: Response, u: dict = Depends(usuario_actual)):
        _validar(u)
        response.headers["Cache-Control"] = "no-store"          # datos personales
        with transaccion() as cur:
            return titular(cur, u, ced)

    @router.get("/tablero")
    def ruta_tablero(response: Response, corte: str = "", u: dict = Depends(usuario_actual)):
        _validar(u)
        response.headers["Cache-Control"] = "no-store"
        if corte and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", corte):
            raise HTTPException(422, "corte debe ser AAAA-MM-DD")
        if u["perfil"] not in VEN_TODO and u["perfil"] != "supervisor":   # auditoría 13/12 (1.3): permiso ANTES de la caché
            raise HTTPException(403, "Su perfil no ve el tablero")
        try:
            date.fromisoformat(corte) if corte else None
        except ValueError:
            raise HTTPException(422, "corte no es una fecha válida")
        clave = (u["empresa_id"], u.get("casa"), u["perfil"], corte)
        if len(_CACHE_TABLERO) > 200:
            _CACHE_TABLERO.clear()
        hit = _CACHE_TABLERO.get(clave)
        if hit and time.time() - hit[0] < 600:                # 10 min: el cálculo recorre 2,9 M gestiones
            return hit[1]
        with transaccion() as cur:
            datos = tablero(cur, u, corte or None)
        _CACHE_TABLERO[clave] = (time.time(), datos)
        return datos

    @router.get("/buscar")
    def ruta_buscar(response: Response, q: str = "", u: dict = Depends(usuario_actual)):
        _validar(u)
        response.headers["Cache-Control"] = "no-store"
        with transaccion() as cur:
            return buscar(cur, u, q)
