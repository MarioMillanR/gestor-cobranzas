"""Acta de reunión en formato DATAMARK360, desde su borrador en Word.

El texto del Word no se cambia: solo se lleva a la marca (mismo método que generar_entrega_sesion1.py).
Estructura esperada del Word:
  - tres primeras líneas: antetítulo, título y subtítulo (fecha · modalidad · duración);
  - primera tabla: Indicador | Valor (salen como tarjetas en la portada);
  - secciones con "Título 1" numerado ("1. Datos de la reunión"), viñetas con "List Paragraph" y tablas con "#".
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


def tabla_html(t):
    filas = [[c.text.strip() for c in r.cells] for r in t.rows]
    cab, cuerpo = filas[0], filas[1:]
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
    html, lista, vistos, indice, primera = [], [], 0, [], True

    def cerrar_lista():
        if lista:
            html.append('<ul>' + ''.join(f'<li>{esc(x)}</li>' for x in lista) + '</ul>')
            lista.clear()
    for b in bloques:
        if isinstance(b, Paragraph):
            t, st = b.text.strip(), b.style.name
            if not t or vistos < 3:
                vistos += bool(t)
                continue
            if st == 'List Paragraph':
                lista.append(t)
                continue
            cerrar_lista()
            if st in ('Heading 1', 'Título 1'):
                m = re.match(r'(\d+)\.\s*(.*)', t)
                num, nom = (m.group(1), m.group(2)) if m else ('', t)
                indice.append((num, nom))
                html.append(f'<h2><span class="num">{esc(num)}</span>{esc(nom)}</h2>')
            elif st in ('Heading 2', 'Título 2'):
                html.append(f'<h3>{esc(t)}</h3>')
            else:
                k = t.split(':', 1)
                if len(k) == 2 and len(k[0]) < 40:
                    html.append(f'<p><b>{esc(k[0])}:</b>{esc(k[1])}</p>')
                else:
                    html.append(f'<p>{esc(t)}</p>')
        else:
            cerrar_lista()
            if primera:
                primera = False
                continue
            html.append(tabla_html(b))
    cerrar_lista()
    portada = dict(
        ante=ante, titulo=titulo, sub=sub,
        tiles=[dict(n=v, t=k, c=TILE_C[i % 4]) for i, (k, v) in enumerate(ind)],
        indice=indice,
        datos=[('Cliente', cliente)] if cliente else [])
    pie = f'Acta de reunión · {cliente}' if cliente else 'Acta de reunión'
    documento(''.join(html), portada, salida, pie=pie)


if __name__ == '__main__':
    main()
