"""Letra propia del juego, pintada trazo por trazo con un pincel ancho de caligrafía coreana.

Cada letra se describe con los trazos que daría la mano: por dónde pasa el pincel, qué tan
ancho va y dónde se le acaba la tinta. El pincel deja la cabeza cargada, las orillas rotas
y la cola seca con las cerdas abiertas. De ahí salen dos cortes: «Pincel» para textos
chicos (tinta llena) y «Pincel Seco» para los grandes. Las minúsculas son una segunda
pasada de cada mayúscula, así dos letras seguidas nunca son idénticas.

  python3 pincel.py            escribe los .woff2 y las manchas de tinta en src/assets
  python3 pincel.py muestra    además deja una hoja de prueba junto al script
"""
import os, sys, zlib
import cv2, numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', '..', 'src', 'assets', 'pincel')
UPM = 1000

# ---------------------------------------------------------------- pincel

def curva(p, recta):
    """Camino del pincel: recto con esquinas vivas o curva que pasa por todos los puntos."""
    p = np.array(p, float)
    if recta or len(p) < 3:
        seg = [np.linspace(a, b, max(2, int(np.hypot(*(b - a)) / 2)), endpoint=False) for a, b in zip(p, p[1:])]
        return np.concatenate(seg + [p[-1:]])
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        n = max(2, int(np.hypot(*(c - b)) / 2)); t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out + [p[-1:]])


def ruido(rng, n, grano):
    m = max(4, int(n / grano) + 3)
    x = np.linspace(0, m - 1.001, n); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); v = rng.random(m + 1)
    return v[i] * (1 - f) + v[i + 1] * f


def trazo(alfa, puntos, ancho, seco, rng, recta=False, sequedad=1.0, origen=(0, 0), escala=1.0, salpica=0.0):
    """Pinta un trazo sobre `alfa` (uint8). `seco` es la parte del recorrido donde empieza a faltar tinta."""
    H, W = alfa.shape
    c = curva(puntos, recta) * escala; ancho = ancho * escala
    ox, oy = origen
    c = np.stack([c[:, 0] + ox, oy - c[:, 1]], 1)
    largo = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))]); total = max(largo[-1], 1)
    n = max(8, int(total)); s = np.linspace(0, total, n); c = np.stack([np.interp(s, largo, c[:, 0]), np.interp(s, largo, c[:, 1])], 1)
    tg = np.gradient(c, axis=0); k = np.ones(9) / 9
    tg = np.stack([np.convolve(np.pad(tg[:, j], 4, 'edge'), k, 'valid') for j in (0, 1)], 1); tg /= np.maximum(np.hypot(*tg.T), 1e-6)[:, None]
    u = s / total
    # Presión: cabeza cargada, cintura un poco más delgada y salida en vuelo.
    presion = 1.06 + .16 * np.exp(-(u / .13) ** 2) - .15 * np.sin(np.pi * np.clip(u, 0, 1)) - .10 * np.clip((u - .8) / .2, 0, 1)
    medio = ancho / 2 * presion
    m = int(ancho * 1.25) + 8
    x0, y0 = np.maximum(np.floor(c.min(0) - m).astype(int), 0); x1, y1 = np.minimum(np.ceil(c.max(0) + m).astype(int), (W, H))
    if x1 <= x0 or y1 <= y0: return
    semilla = np.full((y1 - y0, x1 - x0), 255, np.uint8); ix = np.clip(np.round(c - (x0, y0)).astype(int), 0, (x1 - x0 - 1, y1 - y0 - 1)); semilla[ix[:, 1], ix[:, 0]] = 0
    _, lab = cv2.distanceTransformWithLabels(semilla, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    tabla = np.zeros(lab.max() + 1, np.int32); tabla[lab[ix[:, 1], ix[:, 0]]] = np.arange(n); i = tabla[lab]
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dx, dy = xx - c[i, 0], yy - c[i, 1]; tx, ty = tg[i, 0], tg[i, 1]
    a = dx * tx + dy * ty; t = (-dx * ty + dy * tx) / np.maximum(medio[i], 1)
    # Orillas: cada lado tiembla por su cuenta, con mordidas finas de cerda.
    g = max(escala, .3)
    borde = lambda: 1 - .13 * ruido(rng, n, 60 * g) - .075 * ruido(rng, n, 11 * g) - .05 * ruido(rng, n, 3.2 * g) + .07
    izq, der = borde(), borde(); lado = np.where(t < 0, izq[i], der[i])
    cerdas = int(np.clip(ancho * .85, 96, 260)); cg = cerdas / 96; ti = np.clip(((t + 1.15) / 2.3 * cerdas).astype(int), 0, cerdas - 1)
    cerda = .5 * ruido(rng, cerdas, 9 * cg) + .3 * ruido(rng, cerdas, 3 * cg) + .2 * rng.random(cerdas)
    # Entrada: el pincel apoya en diagonal. Salida: cada cerda se levanta a su tiempo.
    fin = (i >= n - 3) & (a > 0); ini = (i <= 2) & (a < 0)
    sale = ancho * (.02 + .62 * (cerda - .28) + .10 * rng.random(cerdas)); entra = ancho * (.24 + .16 * np.linspace(-1, 1, cerdas) * rng.choice([-1, 1]) + .08 * (cerda - .5))
    dentro = (np.abs(t) < lado) & (fin | ini | (np.hypot(dx, dy) < medio[i] * 1.1))
    if seco >= .9: sale = np.maximum(sale * .25, ancho * .30)
    dentro &= ~fin | (a < sale[ti] * np.sqrt(np.clip(1.15 - t * t, 0, 1)))
    dentro &= ~ini | (-a < entra[ti] * np.sqrt(np.clip(1.1 - t * t, 0, 1)))
    # Tinta que se acaba: surcos largos en el sentido del trazo.
    sm = max(6, int(total / (46 * g))); campo = cv2.resize(rng.random((sm, cerdas // 2)).astype(np.float32), (cerdas, n), interpolation=cv2.INTER_CUBIC)
    falta = np.clip((u - seco) / max(1 - seco, .05), 0, 1) ** 1.15
    falta = np.where(fin, 1.12, falta[i]) if seco < .9 else np.zeros_like(a)
    tinta = .62 * cerda[ti] + .38 * campo[i, ti] + .10 * (1 - np.abs(t))
    hueco = tinta < falta * .66 * sequedad
    # Orilla cargada: el borde se despeina antes que el centro.
    hueco |= (np.abs(t) > .80 * lado) & (campo[i, ti] < .20 * sequedad + .35 * falta * sequedad)
    capa = (dentro & ~hueco).astype(np.uint8) * 255
    np.maximum(alfa[y0:y1, x0:x1], capa, out=alfa[y0:y1, x0:x1])
    if salpica > 0:
        for _ in range(rng.poisson(5 * salpica)):
            f = rng.random(); j = int((.75 + .25 * f) * (n - 1)); d = ancho * (.15 + 1.0 * rng.random() ** 1.6) * salpica ** .3
            q = c[j] + tg[j] * d + np.array([-tg[j][1], tg[j][0]]) * ancho * (rng.random() - .5) * 1.5; r = min(ancho, 170) * (.010 + .040 * rng.random() ** 3)
            an = np.degrees(np.arctan2(tg[j][1], tg[j][0])); cv2.ellipse(alfa, tuple(int(v) for v in np.round(q)), (max(1, int(r * (1 + 1.6 * rng.random()))), max(1, int(r))), an, 0, 360, 255, -1)

# ---------------------------------------------------------------- letras (y hacia arriba, mayúscula = 700)
# (avance, [(tipo, puntos, ancho, seco)])   tipo: r = recta, c = curva

R, C = True, False
L = {
 'A': (560, [(R, [(305, 735), (78, -5)], 128, .55), (R, [(290, 745), (470, -15)], 168, .62), (R, [(120, 200), (455, 238)], 92, .45)]),
 'B': (525, [(R, [(105, 715), (98, 0)], 156, .8), (C, [(60, 655), (250, 684), (392, 590), (335, 455), (150, 372)], 116, .75), (C, [(150, 388), (372, 366), (432, 214), (315, 55), (50, 26)], 128, .6)]),
 'C': (480, [(C, [(425, 585), (335, 684), (195, 640), (100, 440), (112, 190), (232, 40), (345, 44), (448, 135)], 148, .55)]),
 'D': (540, [(R, [(105, 715), (100, 0)], 156, .8), (C, [(50, 660), (255, 684), (425, 555), (452, 330), (365, 125), (205, 36), (45, 24)], 136, .55)]),
 'E': (465, [(R, [(108, 715), (100, 10)], 156, .75), (R, [(55, 650), (428, 684)], 112, .45), (R, [(110, 350), (388, 378)], 98, .4), (R, [(55, 32), (442, 62)], 116, .45)]),
 'F': (440, [(R, [(108, 710), (98, -30)], 158, .55), (R, [(55, 650), (425, 686)], 114, .4), (R, [(110, 345), (375, 374)], 100, .4)]),
 'G': (535, [(C, [(430, 595), (335, 686), (195, 640), (100, 440), (112, 190), (235, 40), (355, 50), (440, 150)], 146, .7), (R, [(285, 318), (500, 342)], 96, .5), (R, [(445, 330), (440, -30)], 128, .5)]),
 'H': (555, [(R, [(105, 720), (98, -10)], 152, .65), (R, [(455, 735), (450, -25)], 152, .55), (R, [(90, 335), (470, 376)], 102, .5)]),
 'I': (215, [(R, [(110, 725), (104, -15)], 162, .5)]),
 'J': (405, [(C, [(302, 728), (306, 300), (255, 75), (140, 30), (42, 115)], 150, .5)]),
 'K': (540, [(R, [(105, 720), (98, -15)], 154, .7), (R, [(462, 722), (135, 318)], 118, .4), (R, [(205, 420), (468, -10)], 154, .55)]),
 'L': (435, [(R, [(108, 725), (100, 20)], 158, .75), (R, [(50, 34), (425, 66)], 126, .4)]),
 'M': (660, [(R, [(108, 705), (90, -15)], 130, .5), (R, [(118, 730), (325, 195)], 130, .7), (R, [(540, 735), (322, 185)], 108, .6), (R, [(548, 730), (562, -25)], 152, .55)]),
 'N': (560, [(R, [(100, 705), (92, -15)], 134, .55), (R, [(108, 730), (458, 10)], 148, .65), (R, [(468, 740), (462, -10)], 130, .5)]),
 'O': (560, [(C, [(300, 668), (165, 610), (92, 380), (138, 120), (284, 28), (430, 110), (470, 360), (405, 600), (300, 682), (185, 676)], 144, .6)]),
 'P': (490, [(R, [(105, 715), (98, -25)], 158, .55), (C, [(55, 655), (270, 686), (402, 565), (345, 395), (130, 312)], 122, .55)]),
 'Q': (570, [(C, [(300, 668), (165, 610), (92, 380), (138, 120), (284, 28), (430, 110), (470, 360), (405, 600), (300, 682), (185, 676)], 142, .7), (R, [(305, 215), (515, -45)], 124, .4)]),
 'R': (535, [(R, [(105, 715), (98, -15)], 156, .65), (C, [(55, 655), (270, 686), (398, 568), (338, 415), (130, 340)], 118, .8), (R, [(235, 385), (466, -12)], 154, .5)]),
 'S': (465, [(C, [(402, 590), (290, 686), (135, 640), (105, 490), (232, 385), (350, 285), (372, 140), (255, 28), (55, 85)], 132, .55)]),
 'T': (475, [(R, [(28, 638), (452, 684)], 124, .5), (R, [(248, 660), (238, -25)], 158, .5)]),
 'U': (545, [(C, [(102, 725), (94, 300), (138, 88), (268, 26), (398, 90), (448, 300), (452, 735)], 142, .6)]),
 'V': (520, [(R, [(82, 728), (268, 15)], 158, .65), (R, [(446, 745), (258, 5)], 116, .4)]),
 'W': (720, [(R, [(85, 725), (212, 15)], 136, .7), (R, [(362, 640), (212, 15)], 100, .6), (R, [(350, 645), (492, 15)], 136, .7), (R, [(642, 745), (498, 15)], 110, .4)]),
 'X': (530, [(R, [(85, 722), (450, -15)], 158, .55), (R, [(446, 735), (72, -20)], 116, .45)]),
 'Y': (500, [(R, [(78, 725), (250, 345)], 136, .75), (R, [(440, 742), (250, 330), (190, -25)], 138, .5)]),
 'Z': (485, [(R, [(48, 645), (425, 682)], 114, .6), (R, [(405, 670), (88, 50)], 124, .75), (R, [(45, 34), (455, 64)], 126, .4)]),
 '0': (505, [(C, [(265, 668), (150, 610), (90, 380), (128, 120), (252, 28), (378, 110), (416, 360), (360, 600), (270, 682), (165, 676)], 138, .6)]),
 '1': (315, [(R, [(48, 560), (195, 700)], 96, .7), (R, [(200, 725), (192, -20)], 158, .5)]),
 '2': (470, [(C, [(80, 545), (165, 672), (320, 668), (378, 520), (270, 300), (85, 50)], 134, .8), (R, [(48, 38), (442, 66)], 126, .4)]),
 '3': (465, [(C, [(75, 612), (215, 690), (358, 602), (330, 448), (180, 376)], 118, .85), (C, [(180, 386), (368, 340), (388, 165), (262, 28), (48, 82)], 132, .5)]),
 '4': (505, [(R, [(300, 735), (72, 262)], 112, .8), (R, [(42, 232), (475, 266)], 110, .5), (R, [(362, 500), (356, -25)], 152, .5)]),
 '5': (465, [(R, [(125, 700), (102, 395)], 118, .9), (R, [(70, 656), (418, 690)], 112, .45), (C, [(92, 390), (290, 432), (392, 272), (315, 62), (48, 48)], 130, .5)]),
 '6': (485, [(C, [(385, 712), (195, 560), (95, 300), (135, 80), (268, 28), (392, 130), (366, 310), (238, 378), (110, 270)], 130, .7)]),
 '7': (460, [(R, [(42, 640), (425, 680)], 120, .7), (R, [(410, 668), (185, -25)], 150, .5)]),
 '8': (480, [(C, [(290, 672), (135, 640), (125, 490), (280, 380), (385, 215), (330, 45), (195, 20), (92, 110), (118, 250), (255, 370), (362, 495), (352, 625), (235, 688)], 112, .9)]),
 '9': (485, [(C, [(372, 500), (258, 378), (118, 430), (100, 590), (215, 688), (355, 620), (390, 430), (330, 170), (215, -20)], 128, .6)]),
 '.': (200, [(R, [(95, 80), (105, 45)], 128, .95)]),
 ',': (205, [(R, [(118, 85), (70, -80)], 118, .7)]),
 ':': (215, [(R, [(105, 430), (112, 395)], 124, .95), (R, [(98, 80), (105, 45)], 126, .95)]),
 ';': (215, [(R, [(110, 430), (118, 395)], 122, .95), (R, [(118, 85), (70, -80)], 116, .7)]),
 '!': (240, [(R, [(140, 740), (112, 235)], 164, .75), (R, [(98, 70), (106, 38)], 132, .95)]),
 '?': (440, [(C, [(68, 560), (165, 684), (325, 640), (330, 480), (225, 370), (205, 220)], 128, .7), (R, [(190, 68), (200, 36)], 128, .95)]),
 '-': (330, [(R, [(45, 262), (285, 286)], 112, .45)]),
 '–': (480, [(R, [(45, 262), (435, 292)], 108, .45)]),
 '—': (680, [(R, [(45, 262), (635, 296)], 108, .5)]),
 '…': (560, [(R, [(95, 80), (105, 45)], 122, .95), (R, [(275, 82), (285, 47)], 122, .95), (R, [(455, 84), (465, 49)], 122, .95)]),
 "'": (170, [(R, [(105, 740), (75, 545)], 98, .7)]),
 '"': (300, [(R, [(105, 740), (78, 545)], 94, .7), (R, [(232, 745), (205, 550)], 94, .7)]),
 '“': (330, [(R, [(70, 545), (135, 740)], 92, .7), (R, [(200, 550), (265, 745)], 92, .7)]),
 '”': (330, [(R, [(135, 740), (70, 545)], 92, .7), (R, [(265, 745), (200, 550)], 92, .7)]),
 '(': (290, [(C, [(235, 790), (105, 560), (90, 250), (215, -70)], 108, .6)]),
 ')': (290, [(C, [(70, 790), (190, 560), (195, 250), (65, -70)], 108, .6)]),
 '/': (390, [(R, [(335, 770), (60, -60)], 112, .5)]),
 '%': (680, [(R, [(540, 740), (150, -20)], 96, .6), (C, [(195, 680), (95, 600), (130, 445), (250, 440), (290, 580), (215, 690), (140, 680)], 78, .9), (C, [(515, 255), (410, 175), (445, 30), (565, 25), (600, 160), (530, 268), (455, 255)], 78, .9)]),
 '+': (460, [(R, [(45, 305), (420, 332)], 110, .5), (R, [(235, 520), (228, 110)], 122, .55)]),
 '×': (420, [(R, [(70, 480), (355, 140)], 118, .6), (R, [(350, 490), (65, 130)], 104, .5)]),
 '=': (440, [(R, [(45, 400), (400, 424)], 98, .5), (R, [(45, 190), (400, 214)], 98, .5)]),
 '&': (590, [(C, [(500, 360), (400, 110), (225, 25), (85, 120), (120, 280), (300, 440), (350, 590), (245, 690), (145, 590), (230, 400), (535, -10)], 112, .7)]),
 '·': (210, [(R, [(98, 330), (110, 298)], 128, .95)]),
 '°': (270, [(C, [(140, 732), (65, 670), (90, 570), (180, 560), (215, 655), (150, 742), (95, 730)], 74, .95)]),
 '*': (330, [(R, [(165, 760), (160, 480)], 84, .7), (R, [(55, 690), (275, 550)], 80, .7), (R, [(275, 695), (55, 545)], 80, .7)]),
 '«': (440, [(R, [(225, 510), (70, 300), (225, 95)], 84, .8), (R, [(395, 510), (240, 300), (395, 95)], 84, .8)]),
 '»': (440, [(R, [(55, 510), (210, 300), (55, 95)], 84, .8), (R, [(225, 510), (380, 300), (225, 95)], 84, .8)]),
 '#': (520, [(R, [(230, 700), (150, 0)], 96, .6), (R, [(400, 710), (320, 10)], 96, .6), (R, [(50, 460), (480, 490)], 90, .5), (R, [(35, 215), (460, 245)], 90, .5)]),
 '_': (480, [(R, [(20, -70), (460, -50)], 90, .5)]),
}

def gira(g):
    av, t = g
    return av, [(r, [(av - x, 650 - y) for x, y in p], w, s) for r, p, w, s in t]
def suma(base, dx=0, extra=(), av=0):
    a, t = L[base]; return a + av, t + [(r, [(x + dx, y) for x, y in p], w, s) for r, p, w, s in extra]
AGUDO = [(R, [(0, 800), (130, 905)], 86, .6)]; DIER = [(R, [(-70, 860), (-62, 825)], 104, .95), (R, [(100, 868), (108, 833)], 104, .95)]; TILDE = [(C, [(-130, 815), (-50, 880), (45, 825), (145, 895)], 72, .6)]
L['¡'] = gira(L['!']); L['¿'] = gira(L['?'])
for b, c, dx in (('A', 'Á', 270), ('E', 'É', 215), ('I', 'Í', 90), ('O', 'Ó', 250), ('U', 'Ú', 245)): L[c] = suma(b, dx, AGUDO)
L['Ü'] = suma('U', 258, DIER); L['Ñ'] = suma('N', 278, TILDE); L['’'] = L["'"]; L['‘'] = (170, [(R, [(75, 545), (105, 740)], 98, .7)])
L['À'] = suma('A', 0, [(R, [(200, 915), (330, 800)], 86, .7)])
# Portugués: los nombres de los golpes de Marc (São, Bênção, Cabeçada).
TECHO = [(R, [(-105, 800), (5, 905)], 80, .75), (R, [(0, 900), (120, 805)], 80, .65)]; CEDILLA = [(C, [(20, 10), (45, -70), (5, -128), (-75, -140)], 74, .7)]
alza = lambda tr, dy: [(r, [(x, y + dy) for x, y in p], w, s) for r, p, w, s in tr]
for b, c, dx, dy in (('A', 'Ã', 272, 62), ('O', 'Õ', 255, 0)): L[c] = suma(b, dx, alza(TILDE, dy))
for b, c, dx, dy in (('A', 'Â', 272, 62), ('E', 'Ê', 225, 25), ('O', 'Ô', 250, 0)): L[c] = suma(b, dx, alza(TECHO, dy))
L['Ç'] = suma('C', 262, CEDILLA)

# ---------------------------------------------------------------- hangul: jamo dentro de su caja

J = {
 'ㄱ': [(R, [(0, .88), (.92, .96), (.66, -.02)], 1, .5)],
 'ㄴ': [(R, [(.1, 1), (.08, .1), (1, .16)], 1, .55)],
 'ㄷ': [(R, [(.05, .9), (.95, .98)], .9, .6), (R, [(.12, .9), (.1, .08), (1, .14)], 1, .6)],
 'ㄹ': [(R, [(.03, .92), (.9, .99), (.86, .56)], .82, .9), (R, [(.05, .5), (.88, .56)], .82, .9), (R, [(.1, .5), (.08, .04), (1, .1)], .86, .6)],
 'ㅁ': [(R, [(.1, .96), (.12, .02)], 1, .8), (R, [(.08, .9), (.92, .97), (.88, -.02)], 1, .7), (R, [(.1, .08), (.9, .12)], .86, .7)],
 'ㅂ': [(R, [(.12, 1), (.13, .02)], 1, .8), (R, [(.9, 1.02), (.88, -.02)], 1, .7), (R, [(.12, .54), (.9, .58)], .72, .8), (R, [(.12, .07), (.9, .11)], .78, .7)],
 'ㅅ': [(R, [(.56, 1), (.0, 0)], .95, .55), (R, [(.42, .62), (1, .0)], 1.05, .6)],
 'ㅇ': [(C, [(.52, .95), (.16, .8), (.05, .42), (.36, .04), (.8, .14), (.95, .58), (.74, .92), (.4, 1), (.2, .93)], .92, .65)],
 'ㅈ': [(R, [(.05, .92), (.95, .98)], .9, .6), (R, [(.6, .9), (.0, 0)], .95, .55), (R, [(.44, .52), (1, .0)], 1.05, .6)],
 'ㅊ': [(R, [(.4, 1.2), (.66, 1.12)], .9, .9), (R, [(.05, .82), (.95, .88)], .86, .6), (R, [(.58, .8), (.0, 0)], .92, .55), (R, [(.44, .46), (1, .0)], 1, .6)],
 'ㅋ': [(R, [(0, .9), (.92, .97), (.66, -.02)], .95, .5), (R, [(.05, .44), (.8, .52)], .78, .6)],
 'ㅌ': [(R, [(.05, .92), (.95, .98)], .8, .6), (R, [(.12, .5), (.9, .55)], .74, .6), (R, [(.12, .92), (.1, .06), (1, .12)], .92, .6)],
 'ㅍ': [(R, [(.02, .9), (.98, .97)], .86, .6), (R, [(.32, .85), (.36, .12)], .84, .8), (R, [(.7, .88), (.64, .12)], .84, .8), (R, [(0, .06), (1, .13)], .9, .55)],
 'ㅎ': [(R, [(.38, 1.2), (.66, 1.13)], .85, .9), (R, [(.02, .84), (.98, .92)], .85, .6), (C, [(.5, .6), (.2, .46), (.16, .2), (.45, .0), (.8, .12), (.84, .42), (.55, .64), (.3, .6)], .8, .8)],
}
for d, s in (('ㄲ', 'ㄱ'), ('ㄸ', 'ㄷ'), ('ㅃ', 'ㅂ'), ('ㅆ', 'ㅅ'), ('ㅉ', 'ㅈ')): J[d] = [(r, [(x * .46 + o, y) for x, y in p], w * .8, k) for o in (0, .54) for r, p, w, k in J[s]]
CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'; JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'; JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
VERT = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ'; COMP = {'ㅘ': 'ㅗㅏ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ', 'ㅙ': 'ㅗㅐ', 'ㅞ': 'ㅜㅔ'}

def caja(j, x0, y0, x1, y1, w): return [(r, [(x0 + x * (x1 - x0), y0 + y * (y1 - y0)) for x, y in p], w * k, s) for r, p, k, s in J[j]]
def vocal_v(v, x, y0, y1, w):
    h = y1 - y0; m = lambda f: y0 + h * f; o = []; palo = lambda px: (R, [(px, y1), (px - 6, y0)], w, .6)
    tick = lambda a, f, b: (R, [(a, m(f)), (b, m(f + .03))], w * .8, .5)
    if v == 'ㅣ': return [palo(x)]
    if v in 'ㅏㅐ': o = [palo(x - (45 if v == 'ㅐ' else 30)), tick(x - 30, .5, x + 105)]
    if v == 'ㅐ': o = [(R, [(x - 95, y1 - 30), (x - 99, y0 + 60)], w * .8, .6), (R, [(x - 90, m(.5)), (x + 90, m(.53))], w * .66, .8), (R, [(x + 115, y1), (x + 109, y0)], w * .9, .6)]
    if v == 'ㅑ': o = [palo(x - 30), tick(x - 30, .62, x + 105), tick(x - 30, .36, x + 105)]
    if v == 'ㅓ': o = [tick(x - 130, .5, x), palo(x + 15)]
    if v == 'ㅔ': o = [tick(x - 185, .5, x - 90), (R, [(x - 80, y1 - 30), (x - 84, y0 + 60)], w * .8, .6), (R, [(x + 115, y1), (x + 109, y0)], w * .9, .6)]
    if v == 'ㅕ': o = [tick(x - 130, .62, x), tick(x - 130, .38, x), palo(x + 15)]
    if v == 'ㅖ': o = [tick(x - 160, .62, x - 60), tick(x - 160, .38, x - 60), palo(x - 60), palo(x + 80)]
    return o
def vocal_h(v, x0, x1, y0, y1, w):
    m = (x0 + x1) / 2; ba = lambda y: (R, [(x0, y), (x1, y + 34)], w * .92, .5); pu = lambda x, a, b: (R, [(x, a), (x - 4, b)], w, .8)
    if v == 'ㅡ': return [ba((y0 + y1) / 2)]
    if v == 'ㅗ': return [pu(m, y1, y0 + 40), ba(y0 + 20)]
    if v == 'ㅛ': return [pu(m - 110, y1, y0 + 40), pu(m + 110, y1, y0 + 40), ba(y0 + 20)]
    if v == 'ㅜ': return [ba(y1 - 45), pu(m, y1 - 30, y0 - 20)]
    if v == 'ㅠ': return [ba(y1 - 45), pu(m - 100, y1 - 30, y0 - 20), pu(m + 100, y1 - 30, y0 - 20)]
def silaba(ch):
    n = ord(ch) - 0xAC00; c, v, f = CHO[n // 588], JUNG[n % 588 // 28], JONG[n % 28]; w = 128
    if v in VERT:
        if f == ' ': t = caja(c, 90, 90, 500, 640, w) + vocal_v(v, 730, -60, 800, w * 1.08)
        else: t = caja(c, 100, 420, 480, 745, w * .86) + vocal_v(v, 730, 320, 815, w * .92) + caja(f, 210, -50, 770, 220, w * .82)
    elif v in COMP:
        h, s = COMP[v]
        if f == ' ': t = caja(c, 110, 400, 470, 730, w * .88) + vocal_h(h, 40, 580, 90, 300, w * .88) + vocal_v(s, 770, -60, 800, w)
        else: t = caja(c, 130, 520, 450, 760, w * .74) + vocal_h(h, 50, 560, 330, 460, w * .74) + vocal_v(s, 760, 300, 815, w * .85) + caja(f, 210, -50, 770, 200, w * .78)
    elif f == ' ': t = caja(c, 220, 390, 730, 750, w * .95) + vocal_h(v, 45, 900, 30, 290, w)
    else: t = caja(c, 240, 530, 710, 780, w * .78) + vocal_h(v, 45, 900, 300, 460, w * .84) + caja(f, 230, -60, 720, 180, w * .8)
    return 950, t

# ---------------------------------------------------------------- de tinta a contorno

ESC = 1.0; MX, MY = 120, 260          # píxeles por unidad y márgenes del lienzo
def pinta(glifo, semilla, seco, salpica, forma=(1, 1, 0, 1)):
    av, tr = glifo; rng = np.random.default_rng(zlib.crc32(semilla.encode())); a = np.zeros((int(1340 * ESC), int((av + 2 * MX) * ESC)), np.uint8)
    ex, ey, inc, peso = forma; giro = np.radians(rng.normal(0, .8))
    for r, p, w, s in tr:
        q = []
        for x, y in p:
            x, y = x * ex + rng.normal(0, 5), y * ey + rng.normal(0, 5); x, y = x - av * ex / 2, y - 300
            x, y = x * np.cos(giro) - y * np.sin(giro) + av * ex / 2, x * np.sin(giro) + y * np.cos(giro) + 300
            q.append((x + inc * (y - 300), y))
        g = w * (1 + rng.normal(0, .025)) * (peso if w > 118 else 1 + (peso - 1) * .55)
        trazo(a, q, g, s if seco or s >= .9 else 1 - (1 - s) * .32, rng, r, 1.0 if seco else .5, (MX * ESC, (1340 - MY) * ESC), ESC, salpica)
    return a

def contornos(a, eps, minimo):
    b = cv2.GaussianBlur(cv2.resize(a, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), (0, 0), 1.7); _, b = cv2.threshold(b, 118, 255, 0)
    cs, h = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); out = []
    for k, c in enumerate(cs):
        area = cv2.contourArea(c) / 4
        if area < (minimo if h[0][k][3] < 0 else minimo * 1.4): continue
        p = cv2.approxPolyDP(c, eps * 2, True)[:, 0].astype(float) / 2
        if len(p) < 3: continue
        p[:, 0] = p[:, 0] / ESC - MX; p[:, 1] = (1340 - MY) - p[:, 1] / ESC
        s = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); fuera = h[0][k][3] < 0
        out.append(p[::-1] if (s > 0) == fuera else p)        # TrueType: fuera a favor del reloj, hueco en contra
    return out

def fuente(nombre, ruta, seco, extra='', eps=1.1, minimo=40, salpica=0.0):
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    glifos, metr, mapa, orden = {}, {}, {}, ['.notdef', 'space', 'nbsp']
    vacio = TTGlyphPen(None).glyph(); glifos.update({'.notdef': vacio, 'space': vacio, 'nbsp': vacio}); metr.update({'.notdef': (300, 0), 'space': (235, 0), 'nbsp': (235, 0)}); mapa.update({32: 'space', 160: 'nbsp'})
    # (ancho, alto, inclinación, peso): la inicial manda y las demás la siguen un poco más bajas.
    alta, baja, han = (1.06, 1.06, .075, 1.26), (.97, .9, .075, 1.22), (1, 1, 0, 1.24)
    lista = [(c, g, c, alta if c.isalpha() else (1, 1, .075, 1.15)) for c, g in L.items()] + [(c.lower(), g, c + '2', baja) for c, g in L.items() if c.lower() != c] + [(c, silaba(c), c, han) for c in extra]
    for c, g, sem, forma in lista:
        n = f'u{ord(c):04X}'; pen = TTGlyphPen(None); pts = contornos(pinta(g, nombre + sem, seco, salpica, forma), eps, minimo); xs = []
        for p in pts:
            q = [tuple(int(round(v)) for v in xy) for xy in p]; pen.moveTo(q[0]); [pen.lineTo(z) for z in q[1:]]; pen.closePath(); xs += [z[0] for z in q]
        orden.append(n); glifos[n] = pen.glyph(); metr[n] = (int(g[0] * forma[0]) + 14, min(xs) if xs else 0); mapa[ord(c)] = n
    fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(orden); fb.setupCharacterMap(mapa); fb.setupGlyf(glifos); fb.setupHorizontalMetrics(metr)
    fb.setupHorizontalHeader(ascent=930, descent=-190); fb.setupNameTable({'familyName': nombre, 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=930, sTypoDescender=-190, usWinAscent=1000, usWinDescent=260, sCapHeight=700); fb.setupPost()
    # Parejas que dejan hueco: se acercan como lo haría la mano.
    par = {('A', 'V'): -62, ('V', 'A'): -62, ('A', 'T'): -58, ('T', 'A'): -66, ('L', 'T'): -62, ('L', 'V'): -58, ('L', 'Y'): -66, ('A', 'Y'): -60, ('Y', 'A'): -70, ('P', 'A'): -62, ('F', 'A'): -58, ('T', 'O'): -26, ('R', 'T'): -20, ('A', 'C'): -18, ('A', 'O'): -18, ('L', 'O'): -18, ('T', 'R'): -14, ('T', 'E'): -14, ('K', 'O'): -26, ('O', 'V'): -20, ('V', 'O'): -26}
    gl = lambda x: [f'u{ord(k):04X}' for k in (x, x.lower())]
    fb.addOpenTypeFeatures('feature kern {\n' + '\n'.join(f"  pos [{' '.join(gl(a))}] [{' '.join(gl(b))}] {v};" for (a, b), v in par.items()) + '\n} kern;')
    f = fb.font; f.flavor = 'woff2'; f.save(ruta); print(nombre, os.path.getsize(ruta) // 1024, 'KB', len(orden), 'glifos')

SILABAS = '승리대결시작필살최후끝태권도조화강인함균형'

# ---------------------------------------------------------------- brochazos y sello

def brochazo(nombre, w, h, puntos, ancho, seco, semilla, salpica=1.2):
    a = np.zeros((h, w), np.uint8); rng = np.random.default_rng(semilla)
    for q, g, s in zip(puntos, ancho, seco): trazo(a, q, g, s, rng, False, 1.0, (0, h), 1.0, salpica)
    ys, xs = np.where(a > 0); a = cv2.GaussianBlur(a[max(ys.min() - 3, 0):ys.max() + 4, max(xs.min() - 3, 0):xs.max() + 4], (0, 0), .7); v = np.full((*a.shape, 4), 255, np.uint8); v[..., 3] = a
    cv2.imwrite(os.path.join(SALIDA, nombre + '.webp'), v, [cv2.IMWRITE_WEBP_QUALITY, 84])

def sello_rojo(nombre, texto, lado=420):
    """Sello de cinabrio (nakkwan): las sílabas van en blanco, talladas sobre la pasta roja."""
    rng = np.random.default_rng(77); H, W = lado * len(texto) + 120, lado + 120; a = np.zeros((H, W), np.uint8)
    cv2.rectangle(a, (60, 60), (W - 60, H - 60), 255, -1); hueco = np.zeros_like(a)
    for k, ch in enumerate(texto):
        g = pinta(silaba(ch), 'sello' + ch, False, 0, (1, 1, 0, 1.02)); ys, xs = np.where(g > 0); g = g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        g = cv2.resize(g, (lado - 110, lado - 90), interpolation=cv2.INTER_AREA); y = 60 + k * lado + 45; hueco[y:y + g.shape[0], 115:115 + g.shape[1]] = g
    cv2.rectangle(hueco, (84, 84), (W - 84, H - 84), 255, 9)
    n = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 7); n = (n - n.mean()) / n.std(); f = rng.random((H, W)).astype(np.float32); f = cv2.GaussianBlur(f, (0, 0), 1.6); f = (f - f.mean()) / f.std()
    m = cv2.GaussianBlur(cv2.subtract(a, hueco), (0, 0), 5).astype(np.float32) / 255 + n * .10 + f * .05
    al = np.clip((m - .5) * 5 + .5, 0, 1) * np.where(f + n * .6 < -2.0, .15, 1); dentro = cv2.GaussianBlur(cv2.erode(a, np.ones((9, 9))), (0, 0), 3).astype(np.float32) / 255
    v = np.zeros((H, W, 4), np.uint8); v[..., :3] = (np.array([176, 218, 238]) * (1 - al[..., None]) + np.array([30, 24, 190]) * al[..., None]); v[..., 3] = np.maximum(al, dentro) * 255
    cv2.imwrite(os.path.join(SALIDA, nombre + '.webp'), cv2.resize(v, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])

if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    fuente('Pincel', os.path.join(SALIDA, 'pincel.woff2'), False, eps=1.5, minimo=140)
    fuente('Pincel Seco', os.path.join(SALIDA, 'pincel-seco.woff2'), True, SILABAS, eps=1.15, minimo=45, salpica=.55)
    brochazo('brochazo-a', 1500, 420, [[(150, 205), (560, 232), (1000, 214), (1270, 250)]], [270], [.58], 5)
    brochazo('brochazo-b', 1500, 420, [[(150, 220), (520, 196), (980, 222), (1290, 206)]], [262], [.50], 12)
    brochazo('brochazo-c', 1500, 420, [[(140, 190), (600, 224), (1050, 200), (1300, 232)]], [255], [.55], 23)
    brochazo('bloque', 1600, 1100, [[(190, 900), (700, 935), (1330, 900)], [(150, 690), (760, 720), (1390, 700)], [(200, 480), (720, 500), (1350, 505)], [(170, 270), (700, 285), (1270, 262)]], [290, 300, 290, 280], [.55, .5, .52, .45], 31, 1.6)
    sello_rojo('sello-rojo', '균형')
