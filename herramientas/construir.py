"""Arma app/index.html (archivo único, sin internet) a partir de src/.

Une la plantilla, los estilos y los scripts en orden, y embebe las fuentes de marca
DATAMARK360 en base64 para que el archivo se vea igual en cualquier equipo.

Uso:  python herramientas/construir.py                  → app/index.html (modo local, localStorage)
      python herramientas/construir.py --api /api       → app/servidor/index.html (modo servidor: datos en la
                                                           base de la Plataforma; ver SRV en src/02-datos.js)
"""
import base64
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SRC = RAIZ / "src"
SALIDA = RAIZ / "app" / "index.html"

FUENTES = [  # (familia, peso, archivo)
    ("Barlow Condensed", 500, "BarlowCond500.ttf"),
    ("Barlow Condensed", 700, "BarlowCond700.ttf"),
    ("Inter", "100 900", "Inter.ttf"),
    # Poppins: letra del texto desde 2026-10-21 (pedido de Mario; licencia OFL en fuentes/Poppins-OFL.txt)
    ("Poppins", 400, "Poppins400.ttf"),
    ("Poppins", 500, "Poppins500.ttf"),
    ("Poppins", 600, "Poppins600.ttf"),
    ("Poppins", 700, "Poppins700.ttf"),
    # Barlow (ancho normal): letra de las cifras desde 2026-10-21 (a Mario no le gustó JetBrains Mono; licencia OFL)
    ("Barlow", "400 500", "Barlow500.ttf"),
    ("Barlow", 600, "Barlow600.ttf"),
    ("Barlow", 700, "Barlow700.ttf"),
    ("JetBrains Mono", 400, "JetBrainsMono400.ttf"),
    ("JetBrains Mono", 700, "JetBrainsMono700.ttf"),
]


def fuentes_css() -> str:
    bloques = []
    for familia, peso, archivo in FUENTES:
        datos = base64.b64encode((SRC / "fuentes" / archivo).read_bytes()).decode()
        bloques.append(
            "@font-face{font-family:'%s';font-weight:%s;font-style:normal;font-display:swap;"
            "src:url(data:font/ttf;base64,%s) format('truetype')}" % (familia, peso, datos)
        )
    return "\n".join(bloques)


def main() -> None:
    api = None
    if "--api" in sys.argv:
        api = sys.argv[sys.argv.index("--api") + 1]
        if not re.fullmatch(r"[A-Za-z0-9/:._-]+", api):
            sys.exit("Ruta de API no válida")
    hoy = None
    if "--hoy" in sys.argv:
        hoy = sys.argv[sys.argv.index("--hoy") + 1]
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", hoy):
            sys.exit("--hoy debe ser AAAA-MM-DD")
    salida = SALIDA if api is None else RAIZ / "app" / "servidor" / "index.html"
    plantilla = (SRC / "plantilla.html").read_text(encoding="utf-8")
    css = (SRC / "estilos.css").read_text(encoding="utf-8")
    scripts = sorted(p for p in SRC.glob("*.js") if re.match(r"^\d\d-", p.name))
    # librerías de terceros incrustadas (src/vendor/, p. ej. jsPDF para los PDF): van primero y sin internet
    vendor = sorted((SRC / "vendor").glob("*.js")) if (SRC / "vendor").exists() else []
    for v in vendor:
        if "</script" in v.read_text(encoding="utf-8").lower():
            sys.exit(f"{v.name} contiene </script y rompería el HTML")
    js = "\n".join(
        ([f'window.GC_API = "{api}";   /* construido con --api: modo servidor */'] if api else [])
        + ([f'window.GC_HOY = "{hoy}";   /* construido con --hoy: fecha de trabajo fija */'] if hoy else [])
        + [f"/* ===== vendor/{v.name} ===== */\n" + v.read_text(encoding="utf-8") for v in vendor]
        + [f"/* ===== {p.name} ===== */\n" + p.read_text(encoding="utf-8") for p in scripts]
    )
    favicon = base64.b64encode((SRC / "favicon-grande.svg").read_bytes()).decode()

    html = (
        plantilla.replace("/*@@FUENTES@@*/", fuentes_css())
        .replace("/*@@CSS@@*/", css)
        .replace("/*@@JS@@*/", js)
        .replace("@@FAVICON@@", favicon)
    )
    for marca in ("@@FUENTES@@", "@@CSS@@", "@@JS@@", "@@FAVICON@@"):
        if marca in html:
            sys.exit(f"Quedó sin reemplazar: {marca}")
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(html, encoding="utf-8")
    print(f"OK {salida.relative_to(RAIZ)} · {salida.stat().st_size:,} bytes · {len(scripts)} scripts · {len(vendor)} librería(s)")


if __name__ == "__main__":
    main()
