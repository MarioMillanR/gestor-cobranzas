"""Documento de entrega de la sesión 1 (reunión del 2026-12-01) en formato DATAMARK360.

Fuente: 05_reunion_1dic/Entrega_Sesion1_Aplicativo_Cobranzas_v1.docx (el informe de Mario más la sección de
información recibida y pendientes). El texto no se cambia: solo se lleva a la marca. Salida: el PDF en la misma
carpeta, con sufijo _DATAMARK360. Mismo método que GESTOR_LIBRANZAS/herramientas/generar_acta_gf1.py.
Uso: python -X utf8 herramientas/generar_entrega_sesion1.py"""
import pathlib, re, sys
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph
from marca_pdf import documento, esc, pill

AQUI = pathlib.Path(__file__).resolve().parent
CARPETA = AQUI.parent / '05_reunion_1dic'
FUENTE = CARPETA / (sys.argv[1] if len(sys.argv) > 1 else 'Entrega_Sesion1_Aplicativo_Cobranzas_v1.docx')
SALIDA = CARPETA / (FUENTE.stem + '_DATAMARK360.pdf')
COL_PILL = ('estado', 'prioridad', 'decisión')
SALTOS = ('5', '8', '10', '11')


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
            elif i == 0 and len(cab) > 2:
                tds.append(f'<td><b>{esc(v)}</b></td>')
            else:
                tds.append(f'<td>{esc(v)}</td>')
        trs.append('<tr>' + ''.join(tds) + '</tr>')
    return f'<table><thead><tr>{th}</tr></thead><tbody>{"".join(trs)}</tbody></table>'


def main():
    d = docx.Document(FUENTE)
    bloques = []
    for el in d.element.body.iterchildren():
        tag = el.tag.split('}')[1]
        if tag == 'p':
            bloques.append(Paragraph(el, d))
        elif tag == 'tbl':
            bloques.append(Table(el, d))
    textos = [b for b in bloques if isinstance(b, Paragraph) and b.text.strip()]
    linea1, linea2 = textos[1].text.strip(), textos[2].text.strip()
    ind = dict([[c.text.strip() for c in r.cells][:2] for r in d.tables[0].rows][1:])
    html, lista, vistos, indice = [], [], 0, []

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
            if st == 'Heading 1':
                m = re.match(r'(\d+)\.\s*(.*)', t)
                num, nom = (m.group(1), m.group(2)) if m else ('', t)
                indice.append((num, nom))
                salto = ' class="salto"' if num in SALTOS else ''
                html.append(f'<h2{salto}><span class="num">{esc(num)}</span>{esc(nom)}</h2>')
            elif st == 'Heading 2':
                html.append(f'<h3>{esc(t)}</h3>')
            else:
                k = t.split(':', 1)
                if len(k) == 2 and len(k[0]) < 40:
                    html.append(f'<p><b>{esc(k[0])}:</b>{esc(k[1])}</p>')
                else:
                    html.append(f'<p>{esc(t)}</p>')
        else:
            cerrar_lista()
            html.append(tabla_html(b))
    cerrar_lista()

    def num(clave):
        m = re.match(r'[\d.]+', ind.get(clave, '') or '')
        return m.group(0) if m else '—'
    portada = dict(
        ante='Documento de entrega · Sesión 1',
        titulo=linea1.replace(' – ', ' · '),
        sub=linea2,
        tiles=[dict(n=num('Obligaciones en la base maestra'), t='Obligaciones en la base maestra', c='m'),
               dict(n=num('Requerimientos para el aplicativo'), t='Requerimientos para el aplicativo', c='a'),
               dict(n=num('Pendientes del cliente'), t='Pendientes de información del cliente', c='f')],
        indice=indice,
        datos=[('Cliente', 'Soluciona Cub 8 S.A.S.'), ('Sesión', 'Martes 1 de diciembre de 2026'),
               ('Versión beta', 'Primeros días de enero de 2027')])
    documento(''.join(html), portada, SALIDA, pie='Aplicativo de Cobranzas · Documento de entrega · Sesión 1')


if __name__ == '__main__':
    main()
