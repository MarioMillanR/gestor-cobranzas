"""Acta de reunión en formato DATAMARK360, desde su borrador en Word.

El texto del Word no se cambia: solo se lleva a la marca (mismo método que generar_entrega_sesion1.py).
Estructura esperada del Word:
  - tres primeras líneas: antetítulo, título y subtítulo (fecha · modalidad · duración);
  - primera tabla: Indicador | Valor (salen como tarjetas en la portada);
  - secciones con "Título 1" numerado ("1. Datos de la reunión") y grupos con "Título 2";
  - párrafos cortos "Clave: valor" seguidos → tarjetas de datos;
  - viñetas ("List Paragraph") → tarjetas numeradas;
  - tablas con "#" → una tarjeta por fila (código, texto y la última columna como etiqueta);
  - un salto de página del Word → salto de página en el PDF.
Diseño despejado (Mario 2026-12-16: "todo se ve muy amontonado"): letra más grande, aire entre bloques, grupos
por tema y cada sección grande en su propia página (con el salto de página del Word).
Las actas viven en 06_actas/AAAA-MM-DD_<tema>/ (fuera de git: traen nombres reales).
Uso: python -X utf8 herramientas/generar_acta.py 06_actas/2026-12-14_retroalimentacion/Acta_..._v1.docx "Nombre del cliente"
Salida: el PDF junto al Word, con sufijo _DATAMARK360."""
import pathlib, re, sys
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph
from marca_pdf import documento, esc, pill

AQUI = pathlib.Path(__file__).resolve().parent
COL_PILL = ('estado', 'prioridad')
TILE_C = ('m', 'a', 'f', 'g')
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

CSS_ACTA = """
body{font-size:10.4pt;line-height:1.62}
h2{font-size:22pt;margin:22px 0 14px}
.salto+h2{margin-top:4px}
h2 .num{font-size:12pt;padding:4px 9px}
h3{font:700 14.5pt 'Barlow Condensed',sans-serif;color:#1F2836;margin:18px 0 9px;padding-left:10px;
   border-left:4px solid #00A876;page-break-after:avoid}
p{margin:0 0 10px}
.datos-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 18px}
.dg{border:1px solid #E3E8EE;border-radius:10px;padding:10px 14px;background:#FAFBFD;page-break-inside:avoid}
.dg.ancho{grid-column:1/-1}
.dg b{display:block;font:500 9pt 'Barlow Condensed',sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#79828F;margin-bottom:2px}
.dg span{font-size:10.8pt;color:#1F2836}
.lista-c{list-style:none;margin:4px 0 16px;padding:0;counter-reset:n}
.lista-c li{counter-increment:n;position:relative;margin:0 0 9px;padding:11px 14px 11px 50px;border:1px solid #E3E8EE;
   border-radius:10px;background:#fff;page-break-inside:avoid}
.lista-c li::before{content:counter(n);position:absolute;left:14px;top:11px;width:24px;height:24px;border-radius:50%;
   background:#E3F7F0;color:#00805A;font:700 10pt/24px 'JetBrains Mono',monospace;text-align:center}
.items{margin:0 0 8px}
.item{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:start;padding:9px 14px;margin:0 0 7px;
   border:1px solid #E3E8EE;border-radius:10px;background:#fff;page-break-inside:avoid}
.item .cod{font:700 10pt 'JetBrains Mono',monospace;color:#00805A;background:#E3F7F0;border-radius:6px;text-align:center;padding:2px 0}
.item .tx{color:#39424F}
.item .et{font-size:8.6pt;color:#58616F;white-space:nowrap;padding-top:2px}
.item .et .pill{font-size:8.4pt;padding:2px 10px}
"""


def es_dato(t):
    k = t.split(':', 1)
    return len(k) == 2 and 0 < len(k[0]) < 40 and len(t) < 200


def tabla_html(t):
    filas = [[c.text.strip() for c in r.cells] for r in t.rows]
    cab, cuerpo = filas[0], filas[1:]
    if cab and cab[0].strip() == '#' and len(cab) >= 3:  # compromisos: una tarjeta por fila
        nom_et = cab[-1].strip().lower()
        out = []
        for f in cuerpo:
            et = pill(f[-1]) if nom_et in COL_PILL else esc(f[-1])
            out.append(f'<div class="item"><div class="cod">{esc(f[0])}</div>'
                       f'<div class="tx">{esc(" · ".join(x for x in f[1:-1] if x))}</div><div class="et">{et}</div></div>')
        return '<div class="items">' + ''.join(out) + '</div>'
    th = ''.join(f'<th>{esc(c)}</th>' for c in cab)
    trs = []
    for f in cuerpo:
        tds = []
        for i, v in enumerate(f):
            nom = cab[i].strip().lower()
            if nom == '#':
                tds.append(f'<td class="n">{esc(v)}</td>')
            elif nom in COL_PILL:
                tds.append(f'<td>{pill(v)}</td>')
            else:
                tds.append(f'<td>{esc(v)}</td>')
        trs.append('<tr>' + ''.join(tds) + '</tr>')
    return f'<table><thead><tr>{th}</tr></thead><tbody>{"".join(trs)}</tbody></table>'


def tiene_salto(p):
    return any(br.get(W + 'type') == 'page' for br in p._p.iter(W + 'br'))


def main():
    fuente = (AQUI.parent / sys.argv[1]).resolve()
    cliente = sys.argv[2] if len(sys.argv) > 2 else ''
    salida = fuente.with_name(fuente.stem + '_DATAMARK360.pdf')
    d = docx.Document(fuente)
    bloques = []
    for el in d.element.body.iterchildren():
        tag = el.tag.split('}')[1]
        if tag == 'p':
            bloques.append(Paragraph(el, d))
        elif tag == 'tbl':
            bloques.append(Table(el, d))
    textos = [b.text.strip() for b in bloques if isinstance(b, Paragraph) and b.text.strip()]
    ante, titulo, sub = textos[0], textos[1], textos[2]
    ind = [[c.text.strip() for c in r.cells][:2] for r in d.tables[0].rows][1:]
    html, lista, datos, vistos, indice, primera = [], [], [], 0, [], True

    def cerrar():
        if lista:
            html.append('<ol class="lista-c">' + ''.join(f'<li>{esc(x)}</li>' for x in lista) + '</ol>')
            lista.clear()
        if datos:
            celdas = []
            for k, v in datos:
                ancho = ' ancho' if len(v) > 90 else ''
                celdas.append(f'<div class="dg{ancho}"><b>{esc(k)}</b><span>{esc(v.strip())}</span></div>')
            html.append('<div class="datos-g">' + ''.join(celdas) + '</div>')
            datos.clear()
    for b in bloques:
        if isinstance(b, Paragraph):
            t, st = b.text.strip(), b.style.name
            if tiene_salto(b) and vistos >= 3:
                cerrar()
                html.append('<div class="salto"></div>')
            if not t or vistos < 3:
                vistos += bool(t)
                continue
            if st == 'List Paragraph':
                lista.append(t)
                continue
            if st not in ('Heading 1', 'Título 1', 'Heading 2', 'Título 2') and es_dato(t):
                k, v = t.split(':', 1)
                datos.append((k, v))
                continue
            cerrar()
            if st in ('Heading 1', 'Título 1'):
                m = re.match(r'(\d+)\.\s*(.*)', t)
                num, nom = (m.group(1), m.group(2)) if m else ('', t)
                indice.append((num, nom))
                html.append(f'<h2><span class="num">{esc(num)}</span>{esc(nom)}</h2>')
            elif st in ('Heading 2', 'Título 2'):
                html.append(f'<h3>{esc(t)}</h3>')
            else:
                html.append(f'<p>{esc(t)}</p>')
        else:
            cerrar()
            if primera:
                primera = False
                continue
            html.append(tabla_html(b))
    cerrar()
    portada = dict(
        ante=ante, titulo=titulo, sub=sub,
        tiles=[dict(n=v, t=k, c=TILE_C[i % 4]) for i, (k, v) in enumerate(ind)],
        indice=indice,
        datos=[('Cliente', cliente)] if cliente else [])
    pie = f'Acta de reunión · {cliente}' if cliente else 'Acta de reunión'
    documento(''.join(html), portada, salida, pie=pie, css_extra=CSS_ACTA)


if __name__ == '__main__':
    main()
