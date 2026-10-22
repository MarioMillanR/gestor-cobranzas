"""VERSIÓN 2. Genera las salidas comerciales de Cobranzas en PDF y Word a partir de sus fuentes.

  - Propuesta: ../Propuesta_comercial_Gestor_Cobranzas.md  ->  .pdf y .docx
  - Presentación: ../presentacion_fuente/ (las láminas del artifact)  ->  .pdf

Copia adaptada de GESTOR OPERACIONES/02_salidas/herramientas/generar_salidas.py (mismo formato).
El archivo INTERNO-costeo-y-supuestos.md NO se exporta: no va al cliente.

Uso:  python generar_salidas.py
Requiere: python-docx, markdown y Microsoft Edge (para imprimir a PDF)."""
import base64, json, pathlib, re, subprocess
import markdown
from docx import Document
from docx.shared import Pt, Cm

AQUI = pathlib.Path(__file__).resolve().parent
SAL = AQUI.parent
RAIZ = SAL.parents[3]                                  # ...\DATAMARK360 (v2 está un nivel más adentro)
FUENTES = RAIZ / 'Marca' / 'fuentes'
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
NOMBRE_P = 'Propuesta_comercial_Gestor_Cobranzas_v2'
NOMBRE_D = 'Presentacion_comercial_Gestor_Cobranzas_v2'

def fuentes_css():
    f = lambda fam, arch, peso: (f"@font-face{{font-family:'{fam}';src:url(data:font/ttf;base64,"
                                 f"{base64.b64encode((FUENTES/arch).read_bytes()).decode()}) format('truetype');font-weight:{peso}}}")
    return '\n'.join([f('Barlow Condensed', 'BarlowCond500.ttf', 500), f('Barlow Condensed', 'BarlowCond700.ttf', 700),
                      f('Inter', 'Inter.ttf', '100 900'), f('JetBrains Mono', 'JetBrainsMono400.ttf', 400),
                      f('JetBrains Mono', 'JetBrainsMono700.ttf', 700)])

def imprimir_pdf(html_path, pdf_path):
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=4000',
                    f'--print-to-pdf={pdf_path}', html_path.as_uri()], check=False, capture_output=True)
    print(('ok ' if pdf_path.exists() else 'FALLÓ ') + pdf_path.name)

# ------------------------------------------------------------------ propuesta: PDF
def propuesta_pdf(css_fuentes):
    md = (SAL / f'{NOMBRE_P}.md').read_text(encoding='utf-8')
    cuerpo = markdown.markdown(md, extensions=['tables'])
    logo = (RAIZ / 'Logo' / 'Principal-degradado' / 'datamark360-horizontal-fondo-claro.svg').read_text(encoding='utf-8')
    logo = re.sub(r'\s(width|height)="[^"]*"', '', logo, count=2)
    html = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{css_fuentes}
@page{{size:A4;margin:18mm 16mm 18mm}}
body{{font:10.5pt/1.5 Inter,sans-serif;color:#1F2836}}
.logo svg{{height:34px;width:auto}}
h1{{font:700 30pt/1.05 'Barlow Condensed',sans-serif;margin:18px 0 4px}}
h1+p{{color:#566174;margin-top:0}}
h2{{font:700 17pt 'Barlow Condensed',sans-serif;margin:26px 0 8px;padding-left:10px;border-left:4px solid #00A876;page-break-after:avoid}}
h3{{font:700 13.5pt 'Barlow Condensed',sans-serif;margin:18px 0 6px;color:#1F2836;page-break-after:avoid}}
table{{border-collapse:collapse;width:100%;margin:10px 0;font-size:9.5pt;page-break-inside:avoid}}
th{{background:#F3F6FA;text-align:left;padding:7px 8px;border-bottom:2px solid #D3DAE4}}
td{{padding:7px 8px;border-bottom:1px solid #E2E7EE;vertical-align:top}}
tr:last-child td{{background:#E5F7F0}}
strong{{color:#0B0E15}} a{{color:#2F5BC4}}
li{{margin:3px 0}}
</style></head><body><div class="logo">{logo}</div>{cuerpo}</body></html>"""
    h = SAL / 'herramientas' / '_propuesta.html'; h.write_text(html, encoding='utf-8')
    imprimir_pdf(h, SAL / f'{NOMBRE_P}.pdf')

# ------------------------------------------------------------------ propuesta: Word
def runs(par, texto):
    """Agrega texto con **negrillas** y [enlaces](url) (el enlace queda como texto)."""
    texto = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', texto)
    for i, trozo in enumerate(re.split(r'\*\*', texto)):
        if trozo: r = par.add_run(trozo); r.bold = bool(i % 2)
def propuesta_docx():
    md = (SAL / f'{NOMBRE_P}.md').read_text(encoding='utf-8').splitlines()
    doc = Document()
    st = doc.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(11)
    for s in doc.sections: s.left_margin = s.right_margin = Cm(2.2)
    i = 0
    while i < len(md):
        l = md[i]
        if l.startswith('# '):
            doc.add_heading(l[2:], 0)
        elif l.startswith('## '):
            doc.add_heading(l[3:], 1)
        elif l.startswith('### '):
            doc.add_heading(l[4:], 2)
        elif l.startswith('|'):
            filas = []
            while i < len(md) and md[i].startswith('|'):
                if not re.match(r'^\|\s*-', md[i]): filas.append([c.strip() for c in md[i].strip('|').split('|')])
                i += 1
            t = doc.add_table(rows=len(filas), cols=len(filas[0])); t.style = 'Light Grid Accent 1'
            for r, fila in enumerate(filas):
                for c, val in enumerate(fila): runs(t.cell(r, c).paragraphs[0], val)
            continue
        elif re.match(r'^\d+\. ', l):
            runs(doc.add_paragraph(style='List Number'), re.sub(r'^\d+\. ', '', l))
        elif l.startswith('- '):
            runs(doc.add_paragraph(style='List Bullet'), l[2:])
        elif l.strip():
            runs(doc.add_paragraph(), l)
        i += 1
    doc.save(SAL / f'{NOMBRE_P}.docx'); print('ok ' + NOMBRE_P + '.docx')

# ------------------------------------------------------------------ presentación: PDF
ICONOS = {
 'Check':'M5 12l5 5L20 7', 'CheckCircle':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
 'Chart':'M4 20V10M10 20V4M16 20v-7M22 20H2', 'Trust':'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
 'Verified':'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
 'Database':'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
 'Lightbulb':'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
 'Key':'M15 3a6 6 0 1 1-5.6 8.1L3 17.5V21h3.5v-2h2v-2h2l1.9-1.9A6 6 0 0 1 15 3zM16.5 7.5h.01',
 'Lock':'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', 'Clock':'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
 'Cloud':'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9z', 'Book':'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16',
 'Activity':'M3 12h4l3-8 4 16 3-8h4', 'Tool':'M14.7 6.3a4 4 0 0 0 5 5L11 20l-3-3 8.7-8.7a4 4 0 0 0-2-2z',
 'Star':'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
 'Users':'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
 'Search':'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5', 'Play':'M7 4l13 8-13 8z',
 'Chat':'M4 5h16v11H9l-5 4z', 'Globe':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', 'Lightning':'M13 2L4 14h7l-1 8 9-12h-7z',
}
def lamina(html, imagenes):
    html = re.sub(r'<aside>.*?</aside>', '', html, flags=re.S)
    def icono(m):
        attrs = m.group(1); nombre = re.search(r'name="([^"]+)"', attrs).group(1); estilo = re.search(r'style="([^"]*)"', attrs).group(1)
        if nombre not in ICONOS: print('AVISO: ícono sin dibujo en el PDF:', nombre)
        return (f'<svg style="{estilo};flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
                f'stroke-linecap="round" stroke-linejoin="round"><path d="{ICONOS.get(nombre, "")}"/></svg>')
    html = re.sub(r'<x-icon([^>]*)></x-icon>', icono, html)
    def forma(m):
        attrs = m.group(1); tipo = re.search(r'kind="([^"]+)"', attrs).group(1); estilo = re.search(r'style="([^"]*)"', attrs).group(1)
        extra = 'border-radius:50%' if tipo == 'ellipse' else 'clip-path:polygon(0 30%,60% 30%,60% 0,100% 50%,60% 100%,60% 70%,0 70%)'
        return f'<div style="{estilo};{extra};flex:none"></div>'
    html = re.sub(r'<x-shape([^>]*)></x-shape>', forma, html)
    def blob(m):
        if m.group(1) not in imagenes: print('AVISO: imagen sin archivo local:', m.group(1))
        return imagenes.get(m.group(1), '')
    return re.sub(r'/_blob/([0-9a-f]{32})', blob, html)
def presentacion_pdf(css_fuentes):
    F = SAL / 'presentacion_fuente'
    orden = json.loads((F / 'deck.json').read_text(encoding='utf-8'))['order']
    img = SAL.parent / 'presentacion_fuente' / 'imagenes'          # las imágenes son las mismas de la v1
    imagenes = {'229c45ac381468df60cb492f275805c8':'logo-oscuro.svg', '72f7d4978571cd4a98cc34b05422398f':'logo-claro.svg',
                '698eaa5ab00a1057469015906e933e13':'tablero.png', '4a0d89d3ce3e187ca024023420f8c813':'micartera.png',
                '81df5b86901d6437841051945caff61f':'ficha.png', 'dab454cabf681b3c62da9a855d646a50':'gestion.png',
                '494eb6c55bd763559ebb51c57efe7469':'comite.png', '1c1bf0d4bfc770ac1fdd72717cb54864':'politicas.png',
                'a613a1505cd3e026b4f411a4e0d0479c':'conciliacion.png', 'c08846b9478c4bb0f5675031e2a3ec36':'cartera.png'}
    imagenes = {k: (img / v).as_uri() for k, v in imagenes.items()}
    laminas = '\n'.join(lamina((F / 'slides' / f'{s}.html').read_text(encoding='utf-8'), imagenes) for s in orden)
    html = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{css_fuentes}
@page{{size:1920px 1080px;margin:0}}
*{{box-sizing:border-box;margin:0}}
body{{margin:0}}
section{{width:1920px;height:1080px;position:relative;overflow:hidden;page-break-after:always}}
/* En las láminas el contenido en flujo se pinta ENCIMA de los fondos fijados (left/top). En HTML normal pasa al
   revés: un fondo absoluto tapaba el título de la portada. Con position:relative el contenido vuelve a quedar arriba. */
section > :not([style*="position:absolute"]){{position:relative}}
div:not([style*="display"]){{display:flex;flex-direction:column}}
div[style*="flex-direction:column"]{{display:flex}}
h1,h2,h3,p{{margin:0}} ul{{padding-left:34px;margin:0}} hr{{border:none;width:100%}}
table{{border-collapse:collapse}} th,td{{padding:.35em .6em;border-bottom:1px solid #E2E7EE}}
</style></head><body>{laminas}</body></html>"""
    h = SAL / 'herramientas' / '_presentacion.html'; h.write_text(html, encoding='utf-8')
    imprimir_pdf(h, SAL / f'{NOMBRE_D}.pdf')

if __name__ == '__main__':
    css = fuentes_css()
    propuesta_pdf(css); propuesta_docx(); presentacion_pdf(css)
