"""Hook de persistencia EXCLUSIVO del Gestor de Cobranzas (separado por decisión de Mario, 2026-10-17).

Uso (desde DATAMARK360/.claude/settings.json):  python persistencia_cobranzas.py stop | precompact | start

Solo conoce este proyecto: lee sus reglas de ../proyecto.json (junto a esta carpeta hooks) y nada más.
Solo actúa si ESTE chat escribió en la carpeta de cobranzas (lo lee del transcript del chat), así que nunca
frena ni toca a los chats de otros proyectos. Los otros proyectos tienen (o tendrán) sus propios hooks.

- stop:       si el proyecto tocado tiene cambios sin commit, o su memoria/skill quedaron atrás del trabajo,
              no deja cerrar el turno y dice exactamente qué falta actualizar.
- precompact: commit de respaldo de lo pendiente + foto del estado en <proyecto>/.claude/estado/.
- start:      tras compactar o reanudar, reinyecta estado, bitácora, últimos commits y rutas de memoria y skill.

Escape para commits triviales (un error de digitación): incluir "[trivial]" en el mensaje del último commit.
"""
import io
import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

REGLAS = Path(__file__).resolve().parents[1] / "proyecto.json"     # GESTOR DE COBRANZAS/.claude/proyecto.json
ESCRITURA = {"Write", "Edit", "MultiEdit", "NotebookEdit"}
COMANDOS = {"Bash", "PowerShell"}
# Un comando de terminal solo cuenta si REDIRIGE su salida a un archivo dentro de la carpeta del proyecto.
# Leer la carpeta (cat, python leyendo un PDF, ls) no cuenta: así lo exige "no pisar otros proyectos".
# Probado el 2026-10-17: la versión anterior (cualquier "python" o ">" junto al nombre) frenaba a los 4 chats.
REDIRIGE = r"(?:(?<![0-9&])>>?(?!&)|\b(?:Out-File|Set-Content|Add-Content|tee)\b(?:\s+-\w+)*)\s*[^|;&<>\n]{0,200}?"


def norm(ruta: str) -> str:
    r = str(ruta).replace("\\", "/").replace("%20", " ").lower()
    m = re.match(r"^/([a-z])/(.*)", r)                      # /c/users → c:/users (rutas de Git Bash)
    return f"{m.group(1)}:/{m.group(2)}" if m else r


def leer_entrada() -> dict:
    try:
        return json.load(sys.stdin)
    except Exception:
        return {}


def emitir(obj) -> None:
    print(json.dumps(obj, ensure_ascii=False))


def proyectos() -> list:
    """Solo el Gestor de Cobranzas (sus reglas en ../proyecto.json). No busca ni conoce otros proyectos."""
    try:
        cfg = json.loads(REGLAS.read_text(encoding="utf-8"))
    except Exception:
        return []
    cfg["dir"] = REGLAS.parent.parent
    cfg.setdefault("carpeta", cfg["dir"].name)
    return [cfg]


def tocados(entrada: dict, inscritos: list) -> list:
    """Proyectos inscritos que este chat modificó (según las herramientas que usó en su transcript)."""
    ruta = entrada.get("transcript_path")
    if not ruta or not Path(ruta).exists() or not inscritos:
        return []
    marcas = {id(p): (norm(p["dir"]) + "/", re.compile(REDIRIGE + re.escape(p["carpeta"]), re.I))
              for p in inscritos}
    hallados = set()
    try:
        with open(ruta, encoding="utf-8", errors="ignore") as fh:
            for linea in fh:
                if '"tool_use"' not in linea:
                    continue
                try:
                    reg = json.loads(linea)
                except Exception:
                    continue
                contenido = (reg.get("message") or {}).get("content") or []
                if not isinstance(contenido, list):
                    continue
                for item in contenido:
                    if not isinstance(item, dict) or item.get("type") != "tool_use":
                        continue
                    nombre, datos = item.get("name"), item.get("input") or {}
                    for p in inscritos:
                        pref, redirige = marcas[id(p)]
                        if nombre in ESCRITURA:
                            fp = datos.get("file_path") or datos.get("notebook_path") or ""
                            if norm(fp).startswith(pref):
                                hallados.add(id(p))
                        elif nombre in COMANDOS:
                            cmd = str(datos.get("command") or "")
                            if redirige.search(cmd):
                                hallados.add(id(p))
    except Exception:
        return []
    return [p for p in inscritos if id(p) in hallados]


def git(carpeta: Path, *args):
    try:
        r = subprocess.run(["git", *args], cwd=carpeta, capture_output=True, text=True, encoding="utf-8", timeout=30)
    except Exception:
        return None
    return r.stdout if r.returncode == 0 else None


def es_repo(carpeta: Path) -> bool:
    return (carpeta / ".git").exists()


def mtime(ruta) -> float:
    try:
        return Path(ruta).stat().st_mtime
    except Exception:
        return 0.0


def seccion(carpeta: Path, archivo: str, titulo: str, max_lineas: int = 40) -> str:
    f = carpeta / archivo
    if not f.exists():
        return ""
    lineas, dentro = [], False
    for l in f.read_text(encoding="utf-8").splitlines():
        if l.startswith("## "):
            dentro = l[3:].strip().lower() == titulo.lower()
            continue
        if dentro:
            lineas.append(l)
    return "\n".join(lineas[:max_lineas]).strip()


def faltantes(p: dict) -> list:
    """Qué le falta a un proyecto para quedar guardado en las tres capas."""
    d, faltas = p["dir"], []
    if es_repo(d):
        pend = [l for l in (git(d, "status", "--porcelain") or "").splitlines() if l.strip()]
        if pend:
            lista = ", ".join(l[3:] for l in pend[:12]) + (" …" if len(pend) > 12 else "")
            faltas.append(f"hay {len(pend)} archivo(s) sin commit ({lista})")
            return faltas + ["actualiza LEAME.md (estado + bitácora), CLAUDE.md si cambió una regla o decisión, "
                             "la memoria y el skill si corresponde; luego haz commit"]
        log = (git(d, "log", "-2", "--format=%ct%x09%s") or "").splitlines()
        if not log:
            return faltas
        ult_t, ult_msg = log[0].split("\t", 1) if "\t" in log[0] else (log[0], "")
        if "[trivial]" in ult_msg.lower():
            return faltas
        previo = float(log[1].split("\t", 1)[0]) if len(log) > 1 else 0.0
        if p.get("memoria") and mtime(p["memoria"]) <= previo:
            faltas.append(f"la memoria del proyecto no se actualizó desde el commit anterior: {p['memoria']}")
        if p.get("skill") and Path(p["skill"]).exists():
            # se compara contra la fecha del ARCHIVO CLAUDE.md, no del commit (el commit siempre va después del skill)
            if mtime(d / "CLAUDE.md") > mtime(p["skill"]):
                faltas.append(f"CLAUDE.md cambió después del skill; revisa y actualiza el skill: {p['skill']}")
        elif p.get("skill"):
            faltas.append(f"el skill del proyecto no existe: {p['skill']}")
    else:
        recientes = [mtime(f) for f in d.rglob("*") if f.is_file() and ".claude" not in f.parts]
        if recientes and mtime(d / "LEAME.md") + 60 < max(recientes):
            faltas.append("hay archivos más nuevos que LEAME.md: actualiza estado y bitácora")
        if p.get("memoria") and mtime(p["memoria"]) + 60 < max(recientes or [0]):
            faltas.append(f"la memoria del proyecto quedó atrás: {p['memoria']}")
    return faltas


def al_terminar(entrada: dict) -> None:
    if entrada.get("stop_hook_active"):                     # segunda pasada del mismo cierre: no insistir
        return
    pendientes = [(p, faltantes(p)) for p in tocados(entrada, proyectos())]
    pendientes = [(p, f) for p, f in pendientes if f]
    if not pendientes:
        return
    partes = []
    for p, f in pendientes:
        partes.append(f"• {p['nombre']} ({p['dir']}):\n  - " + "\n  - ".join(f))
    emitir({"decision": "block", "reason": (
        "Regla dura de Mario: las tres capas (documentación del proyecto, memoria persistente y skill) deben quedar "
        "al día antes de terminar el turno.\n" + "\n".join(partes) +
        "\nSolo se revisan los proyectos que este chat modificó. Si el último cambio fue trivial, usa [trivial] en el "
        "mensaje del commit.")})


def antes_de_compactar(entrada: dict) -> None:
    ahora, disparo, avisos = datetime.now().strftime("%Y-%m-%d %H:%M"), entrada.get("trigger", "auto"), []
    for p in tocados(entrada, proyectos()):
        d = p["dir"]
        if es_repo(d) and (git(d, "status", "--porcelain") or "").strip():
            git(d, "add", "-A")
            # el equipo no tiene identidad global de git: se usa la del último commit del repo, sin tocar la config
            quien = (git(d, "log", "-1", "--format=%an%x09%ae") or "DATAMARK360\tsin-correo").strip().split("\t")
            if git(d, "-c", f"user.name={quien[0]}", "-c", f"user.email={quien[-1]}", "commit", "-q", "-m", f"Checkpoint automático antes de compactar ({disparo}, {ahora}) [trivial]") is not None:
                avisos.append(f"{p['nombre']}: cambios pendientes guardados en un commit de respaldo")
        estado = d / ".claude" / "estado"
        estado.mkdir(parents=True, exist_ok=True)
        (estado / "ultimo-precompact.md").write_text(
            f"# Foto antes de compactar · {ahora} ({disparo})\n\n"
            f"## Últimos commits\n\n```\n{git(d, 'log', '--oneline', '-15') or '(sin git)'}```\n\n"
            f"## {p.get('leame_estado', 'Estado actual')} (LEAME)\n\n{seccion(d, 'LEAME.md', p.get('leame_estado', 'Estado actual'))}\n\n"
            f"## {p.get('leame_bitacora', 'Bitácora')} reciente (LEAME)\n\n{seccion(d, 'LEAME.md', p.get('leame_bitacora', 'Bitácora'), 25)}\n",
            encoding="utf-8")
        avisos.append(f"{p['nombre']}: foto del estado guardada")
    if avisos:
        emitir({"systemMessage": "Antes de compactar · " + " · ".join(avisos)})


def al_iniciar(entrada: dict) -> None:
    bloques = []
    for p in tocados(entrada, proyectos()):
        d = p["dir"]
        bloques.append(
            f"PROYECTO {p['nombre'].upper()} ({d})\n"
            f"Antes de seguir: lee {d / 'CLAUDE.md'}, el skill {p.get('skill', '(sin skill)')} y la memoria {p.get('memoria', '')}.\n\n"
            f"ESTADO ACTUAL (LEAME):\n{seccion(d, 'LEAME.md', p.get('leame_estado', 'Estado actual'))}\n\n"
            f"BITÁCORA RECIENTE (LEAME):\n{seccion(d, 'LEAME.md', p.get('leame_bitacora', 'Bitácora'), 20)}\n\n"
            f"ÚLTIMOS COMMITS:\n{git(d, 'log', '--oneline', '-10') or '(sin git)'}\n"
            f"Foto previa a la compactación: {d / '.claude' / 'estado' / 'ultimo-precompact.md'}")
    if bloques:
        emitir({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext":
            "Contexto recuperado por el hook de persistencia del Gestor de Cobranzas. Si el resumen de la conversación contradice "
            "estos archivos, prevalecen los archivos.\n\n" + "\n\n".join(bloques)}})


if __name__ == "__main__":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    evento = sys.argv[1] if len(sys.argv) > 1 else ""
    datos = leer_entrada()
    try:
        {"stop": al_terminar, "precompact": antes_de_compactar, "start": al_iniciar}.get(evento, lambda e: None)(datos)
    except Exception as e:                                   # un fallo del motor nunca debe trabar el chat
        emitir({"systemMessage": f"Hook de persistencia de cobranzas: error interno ({e}); revisar GESTOR DE COBRANZAS/.claude/hooks/persistencia_cobranzas.py"})
