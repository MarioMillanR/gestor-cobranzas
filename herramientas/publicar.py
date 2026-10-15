"""Genera publicar/gestor-cobranzas.html para publicar como Artifact de claude.ai.

El visor envuelve la página en su propio esqueleto (doctype, head, body), así que aquí se
quitan esas etiquetas y quedan primero el <title> y el <style>. Siempre se publica ESTE archivo
(mismo archivo = mismo enlace).

Uso:  python herramientas/construir.py && python herramientas/publicar.py
"""
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parent.parent

html = (RAIZ / "app" / "index.html").read_text(encoding="utf-8")
html = re.sub(r"<!doctype html>\s*<html[^>]*>\s*<head>\s*", "", html, flags=re.I)
html = re.sub(r'<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*', "", html)
html = re.sub(r"</head>\s*<body>\s*", "\n", html)
html = re.sub(r"</body>\s*</html>\s*$", "\n", html)
assert html.lstrip().startswith("<title>"), "El archivo publicado debe empezar por <title>"
# charset explícito: si alguien abre este archivo directo en el navegador, sin él se lee mal y no arranca
html = '<meta charset="utf-8">\n' + html.lstrip()

salida = RAIZ / "publicar" / "gestor-cobranzas.html"
salida.parent.mkdir(exist_ok=True)
salida.write_text(html, encoding="utf-8")
print(f"OK {salida.relative_to(RAIZ)} · {salida.stat().st_size:,} bytes")
