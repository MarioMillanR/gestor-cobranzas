"""Presentación de PowerPoint animada y con voz, a partir de un guion JSON.

Uso (desde la raíz del proyecto):
    python -X utf8 herramientas/presentacion_voz.py voz   <carpeta>   # genera audio/NN.mp3 con la voz neuronal
    python -X utf8 herramientas/presentacion_voz.py armar <carpeta>   # arma <carpeta>/<nombre>.pptx con PowerPoint

<carpeta> tiene:
    guion.json        láminas (tipo, textos, voz) — ver 06_actas/.../presentacion/guion.json
    capturas/*.png    pantallas del aplicativo que nombra cada lámina en "captura"
    audio/            lo crea el paso "voz"

La voz se genera con edge-tts (servicio en línea de Microsoft: el texto de la narración sale del equipo).
La presentación se arma con PowerPoint por COM (pywin32): formas nativas, animaciones de entrada sincronizadas con
la narración, audio que suena solo al entrar a la lámina y avance automático. Sin datos de clientes en este archivo.
"""
import asyncio
import json
import os
import subprocess
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DM = os.path.dirname(os.path.dirname(RAIZ))  # carpeta DATAMARK360
LOGO_OSCURO = os.path.join(DM, "Logo", "Principal-degradado", "datamark360-horizontal-fondo-oscuro.svg")
LOGO_CLARO = os.path.join(DM, "Logo", "Principal-degradado", "datamark360-horizontal-fondo-claro.svg")

# Paleta DATAMARK360 sobre claro / oscuro
C = {
    "fondo": "F5F7FA", "tarjeta": "FFFFFF", "linea": "DDE2EA", "texto": "39424F", "suave": "79828F",
    "menta": "00A876", "azul": "3D6FE0", "fucsia": "E01A7C",
    "base": "0B0E15", "sup": "161A23", "texto_o": "E8EBF0", "suave_o": "8B94A6", "menta_o": "00E5A0",
    "azul_o": "5B8CFF", "fucsia_o": "FF3D9A",
}
F_TIT = "Bahnschrift SemiBold Condensed"
F_ANTE = "Bahnschrift Condensed"
F_TXT = "Segoe UI"
F_NUM = "Bahnschrift SemiBold"

# Íconos: glifos de Segoe Fluent Icons dibujados a PNG (así se ven igual en cualquier equipo)
ICONOS = {
    "calendario": "", "persona": "", "cohete": "", "escalera": "",
    "escudo": "", "documento": "", "nube": "", "telefono": "",
    "filtro": "", "balanza": "", "grafica": "", "campana": "",
    "lupa": "", "ia": "", "banco": "", "pincel": "", "moneda": "",
    "grupo": "", "formulario": "",
}


def rgb(h):
    h = h.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return r + (g << 8) + (b << 16)  # BGR de Office


# ------------------------------------------------------------------ voz
async def _tts(texto, voz, vel, destino):
    import edge_tts
    await edge_tts.Communicate(texto, voz, rate=vel).save(destino)


def duracion(mp3):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                         capture_output=True, text=True).stdout.strip()
    return float(out)


def paso_voz(carpeta):
    g = json.load(open(os.path.join(carpeta, "guion.json"), encoding="utf-8"))
    os.makedirs(os.path.join(carpeta, "audio"), exist_ok=True)
    total = 0
    for i, l in enumerate(g["laminas"], 1):
        mp3 = os.path.join(carpeta, "audio", f"{i:02d}.mp3")
        asyncio.run(_tts(l["voz"], g.get("voz", "es-CO-SalomeNeural"), g.get("velocidad", "+0%"), mp3))
        d = duracion(mp3)
        total += d
        print(f"{i:02d}  {d:5.1f} s  {l.get('titulo', '')}")
    print(f"Total: {total / 60:.1f} min")


# ------------------------------------------------------------------ íconos
def iconos(carpeta, color):
    from PIL import Image, ImageDraw, ImageFont
    d = os.path.join(carpeta, "iconos")
    os.makedirs(d, exist_ok=True)
    fuente = None
    for f in ("SegoeIcons.ttf", "segmdl2.ttf"):
        p = os.path.join(os.environ["WINDIR"], "Fonts", f)
        if os.path.exists(p):
            fuente = ImageFont.truetype(p, 150)
            break
    col = tuple(int(color[i:i + 2], 16) for i in (0, 2, 4))
    for k, glifo in ICONOS.items():
        im = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        dr.text((110, 110), glifo, font=fuente, fill=col + (255,), anchor="mm")
        im.save(os.path.join(d, f"{k}.png"))
    return d


# ------------------------------------------------------------------ PowerPoint
class Armador:
    W, H = 960, 540

    def __init__(self, carpeta, guion):
        import win32com.client
        self.carpeta = carpeta
        self.g = guion
        self.app = win32com.client.DispatchEx("PowerPoint.Application")
        self.pres = self.app.Presentations.Add(WithWindow=False)
        self.pres.PageSetup.SlideWidth = self.W
        self.pres.PageSetup.SlideHeight = self.H
        self.dir_ic = iconos(carpeta, C["menta"])

    # utilidades de formas
    def caja(self, sl, x, y, w, h, color, radio=None, linea=None, sombra=False):
        tipo = 5 if radio is not None else 1  # msoShapeRoundedRectangle / Rectangle
        s = sl.Shapes.AddShape(tipo, x, y, w, h)
        if radio is not None:
            s.Adjustments.SetItem(1, radio)
        s.Fill.ForeColor.RGB = rgb(color)
        if linea:
            s.Line.ForeColor.RGB = rgb(linea)
            s.Line.Weight = 0.75
        else:
            s.Line.Visible = 0
        if sombra:
            s.Shadow.Visible = -1
            s.Shadow.Blur = 18
            s.Shadow.OffsetX = 0
            s.Shadow.OffsetY = 6
            s.Shadow.Transparency = 0.86
            s.Shadow.ForeColor.RGB = rgb("1B2230")
        return s

    def circulo(self, sl, x, y, d, color, transp=0.0):
        s = sl.Shapes.AddShape(9, x, y, d, d)
        s.Fill.ForeColor.RGB = rgb(color)
        s.Fill.Transparency = transp
        s.Line.Visible = 0
        return s

    def texto(self, sl, x, y, w, h, t, fuente=F_TXT, tam=16, color="texto", negrita=False, alin=1, esp=0,
              ancla=1):
        s = sl.Shapes.AddTextbox(1, x, y, w, h)
        tf = s.TextFrame
        tf.WordWrap = -1
        tf.AutoSize = 0
        tf.MarginLeft = tf.MarginRight = tf.MarginTop = tf.MarginBottom = 0
        tf.VerticalAnchor = ancla
        r = tf.TextRange
        r.Text = t
        r.Font.Name = fuente
        r.Font.Size = tam
        r.Font.Bold = -1 if negrita else 0
        r.Font.Color.RGB = rgb(C.get(color, color))
        r.ParagraphFormat.Alignment = alin
        if esp:
            s.TextFrame2.TextRange.Font.Spacing = esp
        return s

    def imagen(self, sl, ruta, x, y, w=-1, h=-1):
        """Inserta con su tamaño natural y escala sin deformar (las SVG traen proporciones raras si se fuerza)."""
        s = sl.Shapes.AddPicture(os.path.abspath(ruta), 0, -1, x, y)
        s.LockAspectRatio = -1
        if w > 0:
            s.Width = w
        elif h > 0:
            s.Height = h
        s.Left, s.Top = x, y
        return s

    # animaciones: todas "con la anterior" y con retraso absoluto desde que entra la lámina
    def anim(self, sl, forma, efecto=10, retraso=0.0, dur=0.6, enfasis=False):
        seq = sl.TimeLine.MainSequence
        e = seq.AddEffect(forma, efecto, 0, 2)  # 2 = msoAnimTriggerWithPrevious
        e.Timing.TriggerDelayTime = retraso
        e.Timing.Duration = dur
        if enfasis:
            e.Exit = 0
        return e

    def flotar(self, sl, forma, retraso, dx=0, dy=-0.02, dur=6.0):
        """Movimiento suave de ida y vuelta, en bucle, para que la lámina no quede quieta."""
        seq = sl.TimeLine.MainSequence
        e = seq.AddEffect(forma, 0, 0, 2)  # msoAnimEffectCustom
        m = e.Behaviors.Add(1)  # msoAnimTypeMotion
        m.MotionEffect.Path = f"M 0 0 L {dx} {dy} L 0 0 E"
        e.Timing.TriggerDelayTime = retraso
        e.Timing.Duration = dur
        e.Timing.RepeatCount = 50
        e.Timing.SmoothStart = -1
        e.Timing.SmoothEnd = -1
        return e

    def latir(self, sl, forma, retraso):
        e = sl.TimeLine.MainSequence.AddEffect(forma, 59, 0, 2)  # msoAnimEffectGrowShrink
        e.Timing.TriggerDelayTime = retraso
        e.Timing.Duration = 0.5
        e.Timing.AutoReverse = -1
        try:
            e.EffectParameters.Size = 112
        except Exception:
            pass
        return e

    def fondo_claro(self, sl):
        sl.FollowMasterBackground = 0
        sl.Background.Fill.ForeColor.RGB = rgb(C["fondo"])
        sl.Background.Fill.Solid()
        a = self.circulo(sl, 800, -120, 300, C["menta"], 0.93)
        b = self.circulo(sl, -90, 430, 220, C["azul"], 0.94)
        self.flotar(sl, a, 0, dx=-0.02, dy=0.03, dur=7)
        self.flotar(sl, b, 0, dx=0.02, dy=-0.03, dur=8)

    def fondo_oscuro(self, sl):
        sl.FollowMasterBackground = 0
        sl.Background.Fill.ForeColor.RGB = rgb(C["base"])
        sl.Background.Fill.Solid()
        burbujas = [(700, -80, 360, C["menta_o"], 0.88), (-120, 300, 380, C["azul_o"], 0.9),
                    (560, 380, 220, C["fucsia_o"], 0.9)]
        for i, (x, y, d, col, t) in enumerate(burbujas):
            c = self.circulo(sl, x, y, d, col, t)
            c.Fill.Transparency = t
            try:
                c.SoftEdge.Radius = 60
            except Exception:
                pass
            self.flotar(sl, c, 0, dx=0.03 * (-1) ** i, dy=0.04 * (-1) ** (i + 1), dur=7 + i)

    def encabezado(self, sl, ante, titulo):
        a = self.texto(sl, 48, 34, 640, 20, ante, F_ANTE, 13, "menta", esp=2.2)
        t = self.texto(sl, 48, 54, 700, 52, titulo, F_TIT, 34, "texto")
        barra = self.caja(sl, 48, 110, 64, 4, C["menta"], radio=0.5)
        logo = self.imagen(sl, LOGO_CLARO, 790, 36, w=126)
        pie = self.texto(sl, 48, 512, 600, 14, self.g.get("pie", ""), F_TXT, 9, "suave")
        self.anim(sl, a, 10, 0.0, 0.5)
        self.anim(sl, t, 2, 0.1, 0.7)
        self.anim(sl, barra, 22, 0.5, 0.6)
        self.anim(sl, logo, 10, 0.2, 0.8)
        self.anim(sl, pie, 10, 0.4, 0.6)

    def captura_ruta(self, nombre):
        if not nombre:
            return None
        p = os.path.join(self.carpeta, "capturas", f"{nombre}.png")
        return p if os.path.exists(p) else None

    def marco_captura(self, sl, ruta, x, y, w, h, retraso):
        # recorta la captura (por abajo) a la proporción del espacio, para que nunca se deforme
        from PIL import Image
        im = Image.open(ruta)
        alto_max = int(im.width * h / w)
        if im.height > alto_max:
            ruta = os.path.join(self.carpeta, "capturas", "_rec_" + os.path.basename(ruta))
            im.crop((0, 0, im.width, alto_max)).save(ruta)
        marco = self.caja(sl, x - 6, y - 6, w + 12, h + 12, C["tarjeta"], radio=0.03, linea=C["linea"], sombra=True)
        pic = self.imagen(sl, ruta, x, y, w=w)
        if pic.Height > h:
            pic.Height = h
        pic.Left = x + (w - pic.Width) / 2
        pic.Top = y
        marco.Width = pic.Width + 12
        marco.Height = pic.Height + 12
        marco.Left = pic.Left - 6
        marco.Top = pic.Top - 6
        self.anim(sl, marco, 23, retraso, 0.7)
        self.anim(sl, pic, 23, retraso, 0.7)
        return pic

    # ---------------- tipos de lámina
    def portada(self, sl, l, d):
        self.fondo_oscuro(sl)
        logo = self.imagen(sl, LOGO_OSCURO, 64, 58, w=210)
        a = self.texto(sl, 64, 196, 700, 22, l["ante"], F_ANTE, 16, C["menta_o"], esp=3)
        t = self.texto(sl, 64, 222, 820, 140, l["titulo"], F_TIT, 60, C["texto_o"])
        s = self.texto(sl, 64, 378, 820, 30, l["sub"], F_TXT, 17, C["suave_o"])
        barra = self.caja(sl, 64, 420, 90, 5, C["menta_o"], radio=0.5)
        self.anim(sl, logo, 23, 0.2, 0.9)
        self.anim(sl, a, 10, 0.8, 0.6)
        self.anim(sl, t, 2, 1.1, 0.9)
        self.anim(sl, s, 10, 1.9, 0.8)
        self.anim(sl, barra, 22, 2.3, 0.7)

    def cierre(self, sl, l, d):
        self.fondo_oscuro(sl)
        logo = self.imagen(sl, LOGO_OSCURO, 0, 120, w=300)
        logo.Left = (self.W - logo.Width) / 2
        t = self.texto(sl, 80, 250, 800, 90, l["titulo"], F_TIT, 72, C["texto_o"], alin=2)
        s = self.texto(sl, 80, 345, 800, 30, l["sub"], F_TXT, 20, C["menta_o"], alin=2)
        self.anim(sl, logo, 23, 0.2, 1.0)
        self.anim(sl, t, 23, 1.0, 0.8)
        self.anim(sl, s, 10, 2.0, 0.8)
        self.latir(sl, logo, 3.5)

    def cifras(self, sl, l, d):
        self.fondo_claro(sl)
        self.encabezado(sl, l["ante"], l["titulo"])
        ruta = self.captura_ruta(l.get("captura"))
        n = len(l["cifras"])
        x0, ancho = (48, 300) if ruta else (48, (864 - 24 * (n - 1)) / n)
        for i, c in enumerate(l["cifras"]):
            y = 140 + i * 118 if ruta else 200
            x = x0 if ruta else 48 + i * (ancho + 24)
            card = self.caja(sl, x, y, ancho, 100, C["tarjeta"], radio=0.12, linea=C["linea"], sombra=True)
            acento = self.caja(sl, x, y + 18, 5, 64, [C["menta"], C["azul"], C["fucsia"]][i % 3], radio=0.5)
            v = self.texto(sl, x + 22, y + 14, ancho - 34, 46, c["valor"], F_NUM, 30 if len(c["valor"]) < 12 else 23,
                           "texto", ancla=3)
            e = self.texto(sl, x + 22, y + 62, ancho - 34, 22, c["etq"].upper(), F_ANTE, 13, "suave", esp=1.5)
            t0 = 1.5 + i * (d * 0.45 / n)
            for f in (card, acento, v, e):
                self.anim(sl, f, 2, t0, 0.6)
            self.latir(sl, v, t0 + 0.9)
        if ruta:
            self.marco_captura(sl, ruta, 384, 140, 528, 346, 1.0)

    def lista(self, sl, l, d):
        self.fondo_claro(sl)
        self.encabezado(sl, l["ante"], l["titulo"])
        items = l["items"]
        n = len(items)
        cols = 2 if n <= 4 else (2 if n <= 6 else 3) if n != 7 else 2
        if n == 7:
            cols = 2
        filas = (n + cols - 1) // cols
        gx, gy = 20, 14
        area_y, area_h = 136, 366
        cw = (864 - gx * (cols - 1)) / cols
        ch = min(96, (area_h - gy * (filas - 1)) / filas)
        lapso = max(d - 4.0, 2.0)
        for i, it in enumerate(items):
            r, c = divmod(i, cols)
            x = 48 + c * (cw + gx)
            y = area_y + r * (ch + gy)
            card = self.caja(sl, x, y, cw, ch, C["tarjeta"], radio=0.14, linea=C["linea"], sombra=True)
            dc = min(ch - 22, 52)
            circ = self.circulo(sl, x + 16, y + (ch - dc) / 2, dc, C["menta"], 0.86)
            ic = self.imagen(sl, os.path.join(self.dir_ic, f"{it['ic']}.png"), x + 16 + dc * 0.2,
                             y + (ch - dc) / 2 + dc * 0.2, w=dc * 0.6, h=dc * 0.6)
            tx = x + 16 + dc + 16
            t = self.texto(sl, tx, y + 10, cw - (tx - x) - 14, 24, it["t"], F_TXT, 17 if ch > 70 else 15, "texto",
                           negrita=True, ancla=1)
            dd = self.texto(sl, tx, y + 10 + (28 if ch > 70 else 23), cw - (tx - x) - 14, ch - 40, it["d"], F_TXT,
                            13.5 if ch > 70 else 12, "5F6875")
            t0 = 1.8 + i * lapso / n
            self.anim(sl, card, 2, t0, 0.55)
            self.anim(sl, circ, 23, t0 + 0.15, 0.5)
            self.anim(sl, ic, 23, t0 + 0.25, 0.5)
            self.anim(sl, t, 10, t0 + 0.2, 0.5)
            self.anim(sl, dd, 10, t0 + 0.3, 0.5)
            self.latir(sl, ic, t0 + 0.8)

    def captura(self, sl, l, d):
        self.fondo_claro(sl)
        self.encabezado(sl, l["ante"], l["titulo"])
        ruta = self.captura_ruta(l.get("captura"))
        items = l["items"]
        if ruta:
            self.marco_captura(sl, ruta, 54, 146, 500, 340, 0.9)
            x, w = 590, 322
        else:
            x, w = 48, 864
        lapso = max(d - 4.0, 2.0)
        n = len(items)
        alto = min(66, 350 / n)
        for i, it in enumerate(items):
            y = 146 + i * alto
            num = self.circulo(sl, x, y + 2, 26, C["menta"])
            nt = self.texto(sl, x, y + 2, 26, 26, str(i + 1), F_NUM, 12, "FFFFFF", alin=2, ancla=3)
            t = self.texto(sl, x + 38, y, w - 38, alto - 6, it, F_TXT, 15 if w < 400 else 18, "texto")
            t0 = 1.8 + i * lapso / n
            self.anim(sl, num, 23, t0, 0.45)
            self.anim(sl, nt, 23, t0, 0.45)
            self.anim(sl, t, 2, t0 + 0.1, 0.55)

    def cronograma(self, sl, l, d):
        self.fondo_claro(sl)
        self.encabezado(sl, l["ante"], l["titulo"])
        hitos = l["hitos"]
        n = len(hitos)
        y = 280
        base = self.caja(sl, 150, y - 2, 660, 4, C["linea"], radio=0.5)
        avance = self.caja(sl, 150, y - 2, 660, 4, C["menta"], radio=0.5)
        self.anim(sl, base, 10, 0.8, 0.5)
        lapso = max(d - 4.0, 2.0)
        e = self.anim(sl, avance, 22, 1.6, lapso)
        try:
            e.EffectParameters.Direction = 4  # desde la izquierda
        except Exception:
            pass
        paso = 660 / (n - 1) if n > 1 else 0
        cols = [C["menta"], C["azul"], C["fucsia"], C["menta"]]
        for i, h in enumerate(hitos):
            cx = 150 + i * paso
            t0 = 1.6 + i * lapso / max(n - 1, 1) * 0.95
            nodo = self.circulo(sl, cx - 14, y - 14, 28, cols[i % 4])
            anillo = self.circulo(sl, cx - 22, y - 22, 44, cols[i % 4], 0.8)
            f = self.texto(sl, cx - 90, y - 78, 180, 34, h["f"], F_NUM, 24, cols[i % 4], alin=2, ancla=3)
            t = self.texto(sl, cx - 95, y + 34, 190, 24, h["t"], F_TXT, 16, "texto", negrita=True, alin=2)
            dd = self.texto(sl, cx - 95, y + 60, 190, 44, h["d"], F_TXT, 13, "5F6875", alin=2)
            self.anim(sl, anillo, 23, t0, 0.5)
            self.anim(sl, nodo, 23, t0, 0.5)
            self.anim(sl, f, 2, t0 + 0.1, 0.5)
            self.anim(sl, t, 10, t0 + 0.3, 0.5)
            self.anim(sl, dd, 10, t0 + 0.4, 0.5)
            self.latir(sl, nodo, t0 + 0.7)

    # ---------------- armado
    def audio(self, sl, mp3):
        a = sl.Shapes.AddMediaObject2(os.path.abspath(mp3), 0, -1, self.W + 20, self.H + 20, 30, 30)
        ps = a.AnimationSettings.PlaySettings
        ps.PlayOnEntry = -1
        ps.HideWhileNotPlaying = -1
        # el efecto de reproducir queda primero y "con la anterior", al entrar a la lámina
        seq = sl.TimeLine.MainSequence
        for k in range(1, seq.Count + 1):
            ef = seq.Item(k)
            if ef.Shape.Name == a.Name and ef.EffectType in (83,):  # msoAnimEffectMediaPlay
                ef.Timing.TriggerType = 2
                ef.Timing.TriggerDelayTime = 0.3
                ef.MoveTo(1)
                break
        else:
            for k in range(1, seq.Count + 1):
                ef = seq.Item(k)
                if ef.Shape.Name == a.Name:
                    ef.Timing.TriggerType = 2
                    ef.Timing.TriggerDelayTime = 0.3
                    ef.MoveTo(1)

    def armar(self, salida):
        for i, l in enumerate(self.g["laminas"], 1):
            mp3 = os.path.join(self.carpeta, "audio", f"{i:02d}.mp3")
            d = duracion(mp3)
            sl = self.pres.Slides.Add(i, 12)  # ppLayoutBlank
            getattr(self, l["tipo"])(sl, l, d)
            self.audio(sl, mp3)
            tr = sl.SlideShowTransition
            tr.EntryEffect = 1793  # ppEffectFadeSmoothly
            tr.Duration = 0.7
            tr.AdvanceOnClick = -1
            tr.AdvanceOnTime = -1
            tr.AdvanceTime = round(d + 1.6, 1)
            # notas del orador = la narración
            sl.NotesPage.Shapes.Placeholders(2).TextFrame.TextRange.Text = l["voz"]
            print(f"{i:02d} {l['tipo']:<10} {d:5.1f} s")
        self.pres.SaveAs(os.path.abspath(salida))
        self.pres.Close()
        self.app.Quit()
        print("Guardado:", salida)


def paso_armar(carpeta, nombre=None):
    g = json.load(open(os.path.join(carpeta, "guion.json"), encoding="utf-8"))
    nombre = nombre or g.get("archivo", "presentacion.pptx")
    Armador(carpeta, g).armar(os.path.join(carpeta, nombre))


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    paso, carpeta = sys.argv[1], os.path.abspath(sys.argv[2])
    if paso == "voz":
        paso_voz(carpeta)
    elif paso == "armar":
        paso_armar(carpeta, sys.argv[3] if len(sys.argv) > 3 else None)
    else:
        print(__doc__)
