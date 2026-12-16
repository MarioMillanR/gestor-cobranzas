# Copia de GESTOR_LIBRANZAS/herramientas/marca_pdf.py (2026-12-03); cambio: "recibido" va en menta.
"""Plantilla de documentos con marca DATAMARK360 para entregar al cliente (PDF por Edge headless).

Uso desde otro script:
    from marca_pdf import documento
    documento(cuerpo_html, portada=dict(...), salida=Path('x.pdf'))

Marca (skill datamark360-marca): fondo claro, Barlow Condensed para títulos, Inter para texto,
JetBrains Mono para cifras; menta = positivo, fucsia = negativo/alerta; degradado solo dentro del logo."""
import base64, pathlib, re, subprocess, html as _h

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]                                # ...\DATAMARK360
FUENTES = RAIZ / 'Marca' / 'fuentes'
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'

esc = _h.escape


def fuentes_css():
    f = lambda fam, arch, peso: (f"@font-face{{font-family:'{fam}';src:url(data:font/ttf;base64,"
                                 f"{base64.b64encode((FUENTES / arch).read_bytes()).decode()}) format('truetype');font-weight:{peso}}}")
    return '\n'.join([f('Barlow Condensed', 'BarlowCond500.ttf', 500), f('Barlow Condensed', 'BarlowCond700.ttf', 700),
                      f('Inter', 'Inter.ttf', 700), f('JetBrains Mono', 'JetBrainsMono400.ttf', 400),
                      f('JetBrains Mono', 'JetBrainsMono700.ttf', 700)])


def logo(variante='claro', forma='horizontal'):
    svg = (RAIZ / 'Logo' / 'Principal-degradado' / f'datamark360-{forma}-fondo-{variante}.svg').read_text(encoding='utf-8')
    return re.sub(r'\s(width|height)="[^"]*"', '', svg, count=2)


CSS = """
@page{size:A4;margin:22mm 18mm 20mm 18mm;
  @bottom-left{content:'DATAMARK360 · __PIE__';font:8pt Inter,sans-serif;color:#79828F}
  @bottom-right{content:counter(page) ' / ' counter(pages);font:8pt 'JetBrains Mono',monospace;color:#79828F}}
@page portada{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
*{box-sizing:border-box}
body{margin:0;font:400 9.6pt/1.5 Inter,sans-serif;color:#39424F;background:#fff}
b,strong{font-weight:600}
.indice{columns:2;column-gap:14mm;margin:0 0 10mm;padding:0;list-style:none;font-size:10pt}
.indice li{display:flex;gap:8px;padding:5px 0;border-bottom:1px dashed #E3E8EE;break-inside:avoid}
.indice li span{font:700 9pt 'JetBrains Mono',monospace;color:#00A876;width:20px}
.portada{page:portada;height:297mm;padding:26mm 22mm 20mm;display:flex;flex-direction:column;position:relative;
  background:linear-gradient(180deg,#F4F7FA 0%,#fff 62%);page-break-after:always}
.portada .logo svg{height:46px;width:auto}
.portada .ante{margin-top:34mm;font:500 12pt 'Barlow Condensed',sans-serif;letter-spacing:4px;text-transform:uppercase;color:#00A876}
.portada h1{font:700 44pt/1 'Barlow Condensed',sans-serif;margin:8px 0 10px;color:#1F2836}
.portada .sub{font-size:13pt;color:#58616F;max-width:150mm}
.portada .barra{width:64px;height:5px;background:#00A876;border-radius:3px;margin:22px 0}
.portada .datos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:auto}
.portada .dato{border-top:2px solid #E3E8EE;padding-top:8px}
.portada .dato b{display:block;font:500 9pt 'Barlow Condensed',sans-serif;letter-spacing:2px;text-transform:uppercase;color:#79828F}
.portada .dato span{font-size:11pt;color:#1F2836;font-weight:600}
.portada .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18mm 0 14mm}
.tile{background:#fff;border:1px solid #E3E8EE;border-radius:10px;padding:12px 14px}
.tile .n{font:700 26pt/1 'JetBrains Mono',monospace;color:#1F2836}
.tile .t{font-size:8.6pt;color:#79828F;margin-top:6px}
.tile.m .n{color:#00A876}.tile.a .n{color:#3D6FE0}.tile.f .n{color:#E01A7C}
.cab{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E3E8EE;padding-bottom:6px;margin-bottom:6px}
.cab svg{height:20px;width:auto}.cab span{font:500 8.5pt 'Barlow Condensed',sans-serif;letter-spacing:2px;text-transform:uppercase;color:#79828F}
h2{font:700 19pt/1.1 'Barlow Condensed',sans-serif;color:#1F2836;margin:22px 0 8px;display:flex;align-items:center;gap:10px;page-break-after:avoid}
h2 .num{font:700 11pt 'JetBrains Mono',monospace;color:#fff;background:#00A876;border-radius:6px;padding:3px 7px}
h3{font:700 13pt 'Barlow Condensed',sans-serif;color:#3D6FE0;margin:14px 0 6px;page-break-after:avoid}
p{margin:0 0 7px}
ul{margin:0 0 8px;padding-left:18px}li{margin:2px 0}
table{border-collapse:collapse;width:100%;margin:8px 0 12px;font-size:8.7pt}
thead{display:table-header-group}
tr{page-break-inside:avoid}
th{background:#1F2836;color:#fff;text-align:left;font:500 8.6pt 'Barlow Condensed',sans-serif;letter-spacing:1.2px;text-transform:uppercase;padding:6px 8px}
td{border-bottom:1px solid #E3E8EE;padding:6px 8px;vertical-align:top}
tr:nth-child(even) td{background:#F8FAFC}
td.n{font-family:'JetBrains Mono',monospace;font-weight:700;color:#79828F;width:26px}
.pill{display:inline-block;border-radius:20px;padding:1px 9px;font:600 7.8pt Inter,sans-serif;white-space:nowrap}
.p-m{background:#E3F7F0;color:#00805A}.p-a{background:#E6EEFF;color:#2F5BC4}.p-f{background:#FCE4F0;color:#B8135F}.p-g{background:#EEF1F4;color:#58616F}
.nota{background:#F4F7FA;border-left:4px solid #3D6FE0;border-radius:6px;padding:10px 14px;margin:10px 0}
.alerta{background:#FDF0F6;border-left:4px solid #E01A7C;border-radius:6px;padding:10px 14px;margin:10px 0}
.ok{background:#EEFAF5;border-left:4px solid #00A876;border-radius:6px;padding:10px 14px;margin:10px 0}
.mono{font-family:'JetBrains Mono',monospace}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.card{border:1px solid #E3E8EE;border-radius:10px;padding:12px 14px;page-break-inside:avoid}
.card h4{margin:0 0 6px;font:700 13pt 'Barlow Condensed',sans-serif;color:#1F2836}
.salto{page-break-before:always}
.cierre{margin-top:18px;border-top:1px solid #E3E8EE;padding-top:10px;display:flex;justify-content:space-between;align-items:center;color:#79828F;font-size:8.5pt}
.cierre svg{height:18px;width:auto}
"""


def pill(texto):
    t = (texto or '').lower()
    if any(k in t for k in ('listo', 'resuelto', 'aprobado', 'hecho', 'recibido', 'recomendad', 'sí')):
        c = 'p-m'
    elif any(k in t for k in ('alta', 'crític', 'pendiente', 'no ')):
        c = 'p-f'
    elif any(k in t for k in ('media', 'ajuste', 'sujeto', 'por ', 'curso', 'parcial')):
        c = 'p-a'
    else:
        c = 'p-g'
    return f'<span class="pill {c}">{esc(texto)}</span>'


def portada_html(p):
    tiles = ''.join(f'<div class="tile {t.get("c", "")}"><div class="n">{esc(str(t["n"]))}</div><div class="t">{esc(t["t"])}</div></div>'
                    for t in p.get('tiles', []))
    datos = ''.join(f'<div class="dato"><b>{esc(k)}</b><span>{esc(v)}</span></div>' for k, v in p.get('datos', []))
    return (f'<section class="portada"><div class="logo">{logo("claro")}</div>'
            f'<div class="ante">{esc(p["ante"])}</div><h1>{esc(p["titulo"])}</h1><div class="sub">{esc(p.get("sub", ""))}</div>'
            f'<div class="barra"></div>{f"<div class=tiles>{tiles}</div>" if tiles else ""}'
            + (('<ul class="indice">' + ''.join(f'<li><span>{i}</span>{esc(n)}</li>' for i, n in p['indice']) + '</ul>') if p.get('indice') else '')
            + f'<div class="datos">{datos}</div></section>')


def documento(cuerpo, portada, salida, pie, css_extra=''):
    salida = pathlib.Path(salida)
    css = CSS.replace('__PIE__', pie.replace("'", "’")) + css_extra
    cab = f'<div class="cab">{logo("claro")}<span>{esc(pie)}</span></div>'
    cierre = f'<div class="cierre">{logo("claro")}<span>DATAMARK360 · De la operación a la decisión</span></div>'
    html = (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{esc(portada["titulo"])}</title>'
            f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=block"><style>{fuentes_css()}{css}</style></head><body>{portada_html(portada)}{cab}{cuerpo}{cierre}</body></html>')
    import tempfile
    tmp = pathlib.Path(tempfile.gettempdir()) / ('_dm360_' + salida.stem + '.html')
    tmp.write_text(html, encoding='utf-8')
    if salida.exists():
        try:
            salida.unlink()
        except PermissionError:
            print(f'FALLÓ {salida.name}: está abierto en otro programa; ciérrelo y vuelva a correr')
            return False
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=5000',
                    f'--print-to-pdf={salida}', tmp.as_uri()], check=False, capture_output=True)
    ok = salida.exists()
    print(('ok ' if ok else 'FALLÓ ') + str(salida))
    return ok
