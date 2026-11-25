import json, io, re, sys
DECK = sys.argv[1]; SALIDA = sys.argv[2]
LOGOS = {
    '/_blob/72f34bb943f524f9bdcf5c41f53c0577': 'file:///C:/Users/mario/Documents/DATAMARK360/Logo/Principal-degradado/datamark360-horizontal-fondo-oscuro.svg',
    '/_blob/da7dcd581fe33fe536b41db0c0d25e1b': 'file:///C:/Users/mario/Documents/DATAMARK360/Logo/Principal-degradado/datamark360-horizontal-fondo-claro.svg',
    '/_blob/4fdb2fce8c149edd1956fb2fcf01a0aa': 'file:///C:/Users/mario/Documents/DATAMARK360/Logo/Principal-degradado/datamark360-isotipo-fondo-oscuro.svg',
}
# íconos de trazo (estilo Lucide, licencia ISC) para lo que el visor dibuja con <x-icon>
ICON = {
 'Play': '<polygon points="6 3 20 12 6 21 6 3"/>',
 'Star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
 'Verified': '<circle cx="12" cy="12" r="10"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
 'Warning': '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
 'Database': '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
 'Settings': '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
 'Chart': '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
 'Book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
 'Lock': '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 'Users': '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 'Activity': '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
 'Link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
 'CheckCircle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
}
deck = json.load(io.open(DECK + '/project/deck.json', encoding='utf-8'))
css = io.open(DECK + '/project/deck.css', encoding='utf-8').read()
css = re.sub(r'animation:[^;]*;', 'animation:none;', css)
partes = []
for i in deck['order']:
    h = io.open(DECK + f'/project/slides/{i}.html', encoding='utf-8').read()
    h = re.sub(r'<aside>.*?</aside>', '', h, flags=re.S)
    for k, v in LOGOS.items(): h = h.replace(k, v)
    def icono(m):
        n = m.group(1); assert n in ICON, n
        return f'<x-icon name="{n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:100%;height:100%;display:block">{ICON[n]}</svg></x-icon>'
    h = re.sub(r'<x-icon name="([A-Za-z]+)"></x-icon>', icono, h)
    partes.append(h)
fuentes = deck['faces']['inter']['href']
html = f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{deck["title"]}</title>
<link rel="stylesheet" href="{fuentes}">
<style>@page {{ size: 1920px 1080px; margin: 0; }} html,body {{ margin:0; padding:0; }}
{css}
x-icon {{ display:inline-block; }}
section {{ width:1920px; height:1080px; position:relative; overflow:hidden; break-after:page; }}
section:last-of-type {{ break-after:auto; }}
* {{ -webkit-print-color-adjust:exact; print-color-adjust:exact; }}
</style></head><body>
{"".join(partes)}
</body></html>'''
io.open(SALIDA, 'w', encoding='utf-8').write(html)
print('ok', len(partes))
