"""Toda la sangre que no va sobre un cuerpo: en el aire, en el piso, en la lente y en los súper. python3 scripts/arte/sangre.py [aire|gotas|piso|charco|lente|cine]

Primero se dibuja la huella del líquido (gotas, hilos que se rompen en cuentas, dedos que salen del golpe), luego sangre.c levanta su altura
con tensión en la orilla y calcula cuánta luz lo atraviesa y cuánta rebota."""
import ctypes, json, math, os, subprocess, sys, tempfile
import cv2, numpy as np

F = np.float32; AQUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(AQUI, '..', '..', 'src', 'assets')
def motor():
    so = os.path.join(tempfile.gettempdir(), 'sangre.so'); fuente = os.path.join(AQUI, 'sangre.c')
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(fuente): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', so, fuente, '-lm'])
    return ctypes.CDLL(so)
C = motor(); P = lambda a: a.ctypes.data_as(ctypes.c_void_p); fl = ctypes.c_float
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Charco:
    """Una huella que se va dibujando y al final se vuelve líquido. Las medidas van en puntos de la imagen final; por dentro trabaja al doble."""
    def __init__(s, w, h, x2=2): s.w, s.h, s.k = w, h, x2; s.m = np.zeros((h * x2, w * x2), np.uint8); s.fino = np.zeros_like(s.m)
    def gota(s, x, y, r, fina=False): cv2.circle(s.fino if fina else s.m, (int(x * s.k * 16), int(y * s.k * 16)), max(1, int(r * s.k * 16)), 255, -1, cv2.LINE_AA, 4)
    def huevo(s, x, y, a, b, giro, fina=False): cv2.ellipse(s.fino if fina else s.m, (int(x * s.k * 16), int(y * s.k * 16)), (max(1, int(a * s.k * 16)), max(1, int(b * s.k * 16))), math.degrees(giro), 0, 360, 255, -1, cv2.LINE_AA, 4)
    def lagrima(s, x, y, a, b, giro, fina=False):
        """Gota que viaja: cabeza redonda adelante y cola que se afila atrás."""
        n = 22; c, z = math.cos(giro), math.sin(giro)
        for i in range(n):
            t = i / (n - 1); r = b * (1 - t) ** .75 * (1 if t > .02 else 1); s.gota(x - c * a * 2 * t, y - z * a * 2 * t, max(.3, r), fina)
    def hilo(s, pts, radios, fina=False):
        for (x0, y0), (x1, y1), r0, r1 in zip(pts[:-1], pts[1:], radios[:-1], radios[1:]):
            n = max(1, int(math.hypot(x1 - x0, y1 - y0) * s.k / 1.5))
            for j in range(n):
                t = j / n; r = r0 + (r1 - r0) * t
                if r > .25: s.gota(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, fina)
    def cuaja(s, sigma):
        """La tensión junta lo que casi se toca y deja cuellos suaves donde se encuentran dos formas."""
        g = cv2.GaussianBlur(s.m.astype(F) / 255, (0, 0), sigma * s.k); s.g = np.maximum(ss(.44, .56, g), s.fino.astype(F) / 255); return s
    def ondula(s, fuerza, tam, sem):
        """Mueve la huella con ruido: ninguna orilla queda redonda de compás."""
        r = np.random.default_rng(sem); a, l = s.m.shape; ruido = lambda e: cv2.resize(r.random((int(a / e / s.k) + 3, int(l / e / s.k) + 3)).astype(F) - .5, (l, a), interpolation=cv2.INTER_CUBIC)
        dx = ruido(tam) + ruido(tam / 2.6) * .5; dy = ruido(tam) + ruido(tam / 2.6) * .5; yy, xx = np.mgrid[0:a, 0:l].astype(F)
        s.m = cv2.remap(s.m, xx + dx * fuerza * s.k * 2, yy + dy * fuerza * s.k * 2, cv2.INTER_LINEAR); return s
    def pinta(s, ancho=9., relieve=1., tumbado=0., fuerza=26., claro=1., orilla=1.6, sem=1, gordo=1., rizo=.10):
        """`ancho`: cuántos puntos tarda en subir desde la orilla; `gordo`: grosor que ya cuenta como opaco; `rizo`: cuánto ondula por dentro."""
        a, l = s.g.shape; huella = (s.g > .5).astype(np.uint8); h = np.zeros((a, l), F); e = ancho * s.k
        C.altura(P(h), P(huella), l, a, fl(1. / (e * e)), int(60 + e * 9)); h /= e                                 # adentro tiende a `e`; en la orilla sube con pendiente cercana a 1
        r = np.random.default_rng(sem); onda = cv2.resize(r.random((14, 20)).astype(F), (l, a), interpolation=cv2.INTER_CUBIC) * .6 + cv2.resize(r.random((40, 60)).astype(F), (l, a), interpolation=cv2.INTER_CUBIC) * .4
        q = cv2.GaussianBlur(h + (onda - .5) * e * rizo * huella, (0, 0), .8 * s.k); dx = cv2.Sobel(q, cv2.CV_32F, 1, 0, ksize=3, scale=relieve / 8.); dy = cv2.Sobel(q, cv2.CV_32F, 0, 1, ksize=3, scale=relieve / 8.)
        dist = cv2.distanceTransform(huella, cv2.DIST_L2, 5) / s.k; o = np.zeros((a, l, 4), F); g = h / (e * gordo); lin = dist / orilla
        C.tinta(P(o), P(dx), P(dy), P(g), P(lin.astype(F)), P(onda), ctypes.c_long(a * l), fl(tumbado), fl(fuerza), fl(claro))
        o[..., 3] *= s.g * huella; o[..., :3] = np.clip(o[..., :3], 0, 1) * o[..., 3:]; return cv2.resize(o, (s.w, s.h), interpolation=cv2.INTER_AREA)
def guarda(o, ruta, calidad=90, suelta=True):
    o = o.copy(); a = o[..., 3:]; o[..., :3] = np.where(a > 1e-3, o[..., :3] / np.maximum(a, 1e-3), 0)
    if suelta:                                                                                                          # el color sigue un poco más allá de la orilla: al achicarse no aparece un halo
        m = (a[..., 0] > .02).astype(np.uint8); c = o[..., :3] * m[..., None]
        k = cv2.GaussianBlur(c, (0, 0), 3) / np.maximum(cv2.GaussianBlur(m.astype(F), (0, 0), 3), 1e-3)[..., None]; o[..., :3] = np.where(m[..., None] > 0, o[..., :3], k)
    ruta = os.path.join(OUT, ruta); cv2.imwrite(ruta, (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, calidad]); print(os.path.basename(ruta), o.shape[1], o.shape[0], os.path.getsize(ruta) // 1024, 'KB')

def cuentas(r, n, rompe, fase, paso):
    """Radio a lo largo de un hilo que se estira: primero liso, luego se estrangula y queda en cuentas."""
    t = np.linspace(0, 1, n); return r * np.maximum(0, 1 + rompe * np.cos(t * paso * 2 * math.pi + fase))
def salpicon(w, h, R, sem, lado=(0., 0.), dedos=30, largo=1., finas=170, nucleo=1., cerca=1.):
    """Golpe de lleno: núcleo con dedos que salen de la orilla, gotas que se desprenden en la misma dirección y rocío."""
    r = np.random.default_rng(sem); c = Charco(w, h); cx, cy = w / 2, h / 2; lx, ly = lado; fuerza = math.hypot(lx, ly); rumbo = math.atan2(ly, lx)
    for _ in range(9): a = r.random() * 6.28; d = R * r.random() * .42; c.gota(cx + math.cos(a) * d, cy + math.sin(a) * d, R * (.30 + r.random() * .34) * nucleo)
    a0 = r.random() * 6.28
    for i in range(dedos):
        a = a0 + (i + r.random() * .9) / dedos * 6.283; favor = 1 + fuerza * math.cos(a - rumbo) * 1.6; L = R * (.75 + r.exponential(.55)) * largo * max(.25, favor); L = min(L, min(w, h) * .47); g = R * (.045 + r.random() * .085) * nucleo
        n = 26; t = np.linspace(0, 1, n); vuelta = (r.random() - .5) * .30; s = R * .42 + (L - R * .42) * t; an = a + vuelta * t * t + np.sin(t * 5 + r.random() * 6) * .018; pts = [(cx + math.cos(q) * v, cy + math.sin(q) * v) for q, v in zip(an, s)]
        rad = g * (1.5 * (1 - t) ** 1.6 + .34) * (1 + .35 * np.cos(t * (3 + r.random() * 5) * 6.28 + r.random() * 6) * t); corte = .62 + r.random() * .55; rad = np.where(t > corte, 0, rad); c.hilo(pts, rad)
        if L > R * .8: e = min(corte, 1.); x, y = pts[int(e * (n - 1))]; b = g * (.75 + r.random() * .75); c.huevo(x, y, b * (1.25 + .5 * favor), b, an[-1])
        for _ in range(int(r.integers(0, 4) * max(.4, favor))):                                                     # lo que se soltó de ese dedo
            q = an[-1] + (r.random() - .5) * .09; d = L * (1.06 + r.exponential(.22)); b = g * (.22 + r.random() * .62)
            if d < min(w, h) * .485 * cerca: c.huevo(cx + math.cos(q) * d, cy + math.sin(q) * d, b * (1.4 + r.random() * 1.4), b, q, b < 4)
    for _ in range(finas):
        a = r.random() * 6.28; favor = 1 + fuerza * math.cos(a - rumbo); d = R * (.9 + r.exponential(.75)) * max(.3, favor); b = .5 + r.exponential(R * .010)
        if d < min(w, h) * .488 * cerca: c.huevo(cx + math.cos(a) * d, cy + math.sin(a) * d, b * (1 + r.random() * 1.3), b, a, True)
    return c
def rafaga(w, h, t, sem, abre=.60, alcance=.92, desde=(.035, .45), grueso=1.):
    """Lo que salta del golpe hacia la derecha, en el instante `t` (0..1): una lámina que se rasga en hilos, hilos que se rompen en cuentas, cuentas que caen."""
    r = np.random.default_rng(sem); c = Charco(w, h); ox, oy = w * desde[0], h * desde[1]; largo = w * alcance; av = 1 - (1 - t) ** 2.2; cae = h * .20 * t * t; adelgaza = 1 / math.sqrt(1 + 4.2 * t)
    punta = lambda a, d, p=1.: (ox + math.cos(a) * d, oy + math.sin(a) * d + cae * p)
    dentro = lambda x, y: 5 < x < w - 5 and 5 < y < h - 5
    chorros = [(math.copysign(abs(u) ** 1.2, u) * abre, .55 + .45 * v, .5 + z) for u, v, z in zip(np.linspace(-1, 1, 8) + r.normal(0, .10, 8), r.random(8), r.random(8))]
    for i in range(62):
        ca, cv, cg = chorros[i % 8]; u = r.random(12); a = ca + r.normal(0, .055); v = cv * (.52 + .55 * u[0]); g = h * grueso * (.0032 + .0145 * u[1] ** 2.6) * cg; n = 44; s = np.linspace(0, 1, n)
        atras = .01 + .70 * t ** 1.25 + u[2] * .20 * t; d = largo * v * av * (atras + (1 - atras) * s); an = a + (u[3] - .5) * .30 * (s - .5) * t + np.sin(s * (5 + u[4] * 7) + u[5] * 6) * .016; peso = (.30 + .70 * s) * (.55 + .85 * u[6])
        pts = [punta(q, e, p) for q, e, p in zip(an, d, peso)]; rompe = max(0., (t - .12) * 2.1) * (.5 + u[7]); rad = cuentas(g * adelgaza, n, rompe, u[8] * 6.28, 3 + u[9] * 6) * (.55 + .8 * s); c.hilo(pts, rad, g * adelgaza < h * .0055)
        b = g * (1.2 + .8 * u[10]) * (.66 + .34 * adelgaza); x, y = pts[-1]; c.lagrima(x, y, b * (1.2 + 1.8 * u[11] * (1 - t)), b, an[-1] + .55 * t * t, b < h * .009)
    q = np.random.default_rng(sem + 50); hueco = np.random.default_rng(sem + 51)
    if t < .62:                                                                                                      # la lámina del principio, ya con agujeros
        e = 1 - t / .62
        for _ in range(150):
            u = q.random(3); ca, cv, _g = chorros[int(q.integers(8))]; d = largo * av * cv * u[0] ** .75 * .60; x, y = punta(ca + (u[1] - .5) * .26, d, .3); c.gota(x, y, h * (.006 + .030 * u[2]) * e ** .7 * (1 - d / largo * .7))
        for _ in range(26): u = hueco.random(3); d = largo * av * (.16 + .5 * u[0]); x, y = punta((u[1] * 2 - 1) * abre * .8, d, .3); cv2.circle(c.m, (int(x * 32), int(y * 32)), int(h * (.006 + .030 * u[2]) * t / .62 * 32), 0, -1, cv2.LINE_AA, 4)
    z = np.random.default_rng(sem + 52)
    for i in range(330):                                                                                             # gotas sueltas y rocío, afiladas hacia donde van
        u = z.random(6); ca, cv, _g = chorros[i % 8]; a = ca + z.normal(0, .15); d = largo * av * min(1.02, cv * (.20 + .98 * u[0])); b = h * grueso * (.0011 + .0085 * u[1] ** 5.5); x, y = punta(a, d, .4 + u[2])
        if u[3] < t * 3.4 and d > largo * av * (.55 * t) and dentro(x, y): c.lagrima(x, y, b * (1 + 2.6 * (1 - t) * u[4]), b, a + .65 * t * t * (.6 + u[2]), b < h * .007)
    return c

def neblina(o, c, sigma, fuerza):
    """Lo más fino queda flotando como bruma roja alrededor."""
    m = cv2.resize(np.maximum(c.m, c.fino), (c.w, c.h), interpolation=cv2.INTER_AREA).astype(F) / 255; b = np.minimum(1, cv2.GaussianBlur(m, (0, 0), sigma) * .75 + cv2.GaussianBlur(m, (0, 0), sigma * 2.4) * .5) * fuerza
    a, l = b.shape; yy, xx = np.mgrid[0:a, 0:l].astype(F); b *= ss(0, 22, np.minimum(np.minimum(xx, l - 1 - xx), np.minimum(yy, a - 1 - yy)))
    f = np.dstack([b * .050, b * .035, b * .52, b]); return o + f * (1 - o[..., 3:])
def orillas(o, n=14):
    a, l = o.shape[:2]; yy, xx = np.mgrid[0:a, 0:l].astype(F); return o * ss(0, n, np.minimum(np.minimum(xx, l - 1 - xx), np.minimum(yy, a - 1 - yy)))[..., None]
def acomoda(cuadros, ancho):
    """Recorta cada cuadro a lo que tiene dibujo y los pega en renglones: la imagen no carga con aire."""
    cajas = []
    for o in cuadros:
        y, x = np.where(o[..., 3] > .012); cajas.append((max(0, x.min() - 2), max(0, y.min() - 2), min(o.shape[1], x.max() + 3), min(o.shape[0], y.max() + 3)))
    orden = sorted(range(len(cuadros)), key=lambda i: cajas[i][1] - cajas[i][3]); sitio = {}; x = y = alto = 0
    for i in orden:
        x0, y0, x1, y1 = cajas[i]; w, h = x1 - x0, y1 - y0
        if x + w + 4 > ancho: x, y, alto = 0, y + alto + 4, 0
        sitio[i] = (x, y); x += w + 4; alto = max(alto, h)
    total = math.ceil((y + alto) / 4) * 4; hoja = np.zeros((total, ancho, 4), F); datos = []
    for i, o in enumerate(cuadros):
        (x0, y0, x1, y1), (u, v) = cajas[i], sitio[i]; hoja[v:v + y1 - y0, u:u + x1 - x0] = o[y0:y1, x0:x1]; a, l = o.shape[:2]; r = lambda q: round(float(q), 5)
        # Polígono que lo ciñe, en partes del recorte y desde abajo a la izquierda: lo que queda fuera no se pinta.
        m = cv2.dilate(np.pad((o[y0:y1, x0:x1, 3] > .02).astype(np.uint8), 8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))); q = cv2.approxPolyDP(cv2.convexHull(cv2.findNonZero(m)), 5, True)[:, 0] - 8
        borde = [[round(float(np.clip(x / (x1 - x0), 0, 1)), 4), round(float(np.clip(1 - y / (y1 - y0), 0, 1)), 4)] for x, y in q]
        # de la hoja: esquina de abajo y tamaño; del cuadro completo: dónde queda su centro y cuánto mide
        datos.append({'borde': borde, 'hoja': [r(u / ancho), r(1 - (v + y1 - y0) / total), r((x1 - x0) / ancho), r((y1 - y0) / total)], 'sitio': [r((x0 + x1) / 2 / l - .5), r(.5 - (y0 + y1) / 2 / a), r((x1 - x0) / l), r((y1 - y0) / a)]})
    return hoja, datos
def anota(clave, datos, hoja):
    ruta = os.path.join(OUT, '..', 'features', 'rendering', 'sangre.json'); todo = json.load(open(ruta)) if os.path.exists(ruta) else {}; todo[clave] = {'ancho': hoja.shape[1], 'cuadros': datos}; json.dump(todo, open(ruta, 'w'), separators=(',', ':')); open(ruta, 'a').write('\n')

def aire():
    cuadros = []
    for sem in (3, 8):
        for t in (.06, .15, .27, .41, .57, .75, .95):
            c = rafaga(560, 440, t, sem).ondula(2.2, 30, sem).cuaja(1.2); o = neblina(c.pinta(ancho=6), c, 9, .34 * (1 - .55 * t)); cuadros.append(orillas(o))
    hoja, datos = acomoda(cuadros, 1980); guarda(hoja, 'sangre/aire.webp', 88); anota('aire', datos, hoja)
def gotas():
    """Lo que vuela suelto, con la punta hacia la derecha: lágrima, gota que tiembla, hilo con cuentas, coágulo, hilo curvo y puñado."""
    cuadros = []
    for i in range(6):
        c = Charco(200, 100, 4); r = np.random.default_rng(40 + i)
        if i == 0: c.lagrima(146, 50, 58, 26, 0)
        if i == 1: c.huevo(112, 50, 40, 31, .1); c.gota(84, 53, 20)
        if i == 2: x = np.linspace(16, 160, 60); c.hilo(list(zip(x, 50 + np.sin(x * .045) * 7)), 3.4 + 7.5 * np.maximum(0, np.cos((x - 160) * .098)) ** 3 * (x / 160)); c.gota(164, 52, 17)
        if i == 3: [c.gota(100 + (u[0] - .5) * 84, 50 + (u[1] - .5) * 40, 9 + u[2] * 13) for u in r.random((11, 3))]; c.hilo([(60, 52), (20, 60)], [7, 1.5])
        if i == 4: t = np.linspace(0, 1, 60); c.hilo(list(zip(30 + 140 * t, 66 - 34 * np.sin(t * 2.6))), 2.5 + 9 * t ** 1.6); c.gota(168, 47, 14); c.gota(16, 78, 5)
        if i == 5: [c.lagrima(40 + u[0] * 138, 14 + u[1] * 72, 4 + u[2] * 16, 3 + u[2] ** 2 * 11, (u[1] - .5) * .5) for u in r.random((13, 3))]
        cuadros.append(c.ondula(1.6 if i in (1, 3) else .5, 24, i).cuaja(1.0).pinta(ancho=9, orilla=2.2, rizo=0.))
    hoja, datos = acomoda(cuadros, 420); guarda(hoja, 'sangre/gotas.webp', 92); anota('gotas', datos, hoja)
def piso():
    """Manchas tendidas en el piso, vistas casi de canto: se pintan enteras y al final se aplastan."""
    cuadros = []; TUMBA = .36
    for i, (R, lado, dedos, largo, finas) in enumerate([(118, (0, 0), 30, .80, 200), (92, (.9, .1), 26, 1.0, 190), (132, (.25, -.3), 36, .62, 150), (74, (1.15, 0), 22, 1.05, 170), (104, (-.5, .4), 40, .85, 260), (58, (0, 0), 24, 1.25, 240)]):
        c = salpicon(760, 640, R, 21 + i * 7, lado, dedos, largo, finas, cerca=.72).ondula(9, 52, i).cuaja(2.4); o = c.pinta(ancho=11, relieve=.8, tumbado=1., fuerza=2.0, claro=.86, orilla=2.6, sem=i, rizo=.17); cuadros.append(cv2.resize(orillas(o), (512, int(640 * 512 / 760 * TUMBA)), interpolation=cv2.INTER_AREA))
    hoja, datos = acomoda(cuadros, 1028); guarda(hoja, 'sangre/piso.webp', 90); anota('piso', datos, hoja)
def charco():
    """Cómo avanza un charco: rojo, en qué momento llega la sangre a cada punto; verde y azul, hacia dónde mira la orilla en ese momento."""
    W, H = 640, 176; filas = []
    for sem in (5, 12):
        r = np.random.default_rng(sem); yy, xx = np.mgrid[0:H, 0:W].astype(F); x, y = (xx / W - .5) * 2, (yy / H - .5) * 2; a = np.arctan2(y, x); d = np.hypot(x, y); borde = np.zeros_like(d)
        for k in range(2, 13): borde += np.cos(a * k + r.random() * 6.28) * (.125 / k ** .75)
        ruido = lambda e: cv2.resize(r.random((max(3, int(H / e) + 2), int(W / e) + 2)).astype(F) - .5, (W, H), interpolation=cv2.INTER_CUBIC)
        t = d / (.80 * (1 + borde)) + ruido(58) * .16 * ss(.1, .5, d) + ruido(24) * .06 * ss(.1, .5, d); t = cv2.GaussianBlur(t, (0, 0), 1.6); gx, gy = cv2.Sobel(t, cv2.CV_32F, 1, 0, ksize=5), -cv2.Sobel(t, cv2.CV_32F, 0, 1, ksize=5); l = np.hypot(gx, gy) + 1e-6
        filas.append(np.dstack([gy / l * .5 + .5, gx / l * .5 + .5, np.clip(t * .8, 0, 1)]))
    ruta = os.path.join(OUT, 'sangre', 'charco.webp'); cv2.imwrite(ruta, (np.clip(np.vstack(filas), 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 101]); print('charco.webp', W, H * 2, os.path.getsize(ruta) // 1024, 'KB')
def lente():
    """Lo que salpica a la cámara: se pega al vidrio y escurre."""
    cuadros = []
    for i in range(4):
        r = np.random.default_rng(70 + i); w, h = 300, 560; c = salpicon(w, h, 46 + 11 * (i % 3), 90 + i, (0, 0), 22, .56, 80, .9); s = Charco(w, h); s.m[:] = 0; k = np.float32([[1, 0, 0], [0, 1, -100 * 2]]); s.m = cv2.warpAffine(c.m, k, (w * 2, h * 2)); s.fino = cv2.warpAffine(c.fino, k, (w * 2, h * 2))
        for _ in range(int(r.integers(4, 7))):                                                                       # hilos que bajan y acaban en gota
            u = r.random(5); x = w / 2 + (u[0] - .5) * 92; y0 = h * .33 + u[1] * 30; L = 60 + u[2] ** 1.6 * 230; n = 50; t = np.linspace(0, 1, n); g = 3 + u[3] * 4.5; s.hilo(list(zip(x + np.cumsum(r.normal(0, .55, n)), y0 + L * t)), g * (1.15 - .62 * t)); s.lagrima(x + 0, y0 + L, g * 2.4, g * 1.7, math.pi / 2)
        cuadros.append(orillas(s.ondula(4, 40, i).cuaja(2.0).pinta(ancho=9, claro=1.12, orilla=1.8, gordo=1.5)))
    hoja, datos = acomoda(cuadros, 1024); guarda(hoja, 'sangre/lente.webp', 88); anota('lente', datos, hoja)
def hilos():
    """Escurrimientos largos con su gota abajo: el juego los descubre de la gota hacia arriba, así crecen sin estirarse."""
    cuadros = []
    for i in range(4):
        r = np.random.default_rng(130 + i); w, h = 72, 640; c = Charco(w, h, 3); n = 90; t = np.linspace(0, 1, n); x = w / 2 + np.cumsum(r.normal(0, .42, n)) * .8; x -= (x[-1] - w / 2) * t
        c.hilo(list(zip(x, 2 + (h - 24) * t)), (8.4 - 3.6 * np.sin(t * math.pi) ** 1.5) * (1 + .16 * np.cos(t * (9 + 4 * i) + i))); b = 14 + 2 * r.random(); c.lagrima(x[-1], h - 22, b * 1.9, b, math.pi / 2); c.m[-2 * c.k:] = 0
        cuadros.append(c.cuaja(1.4).pinta(ancho=7, orilla=2., rizo=.03))
    hoja, datos = acomoda(cuadros, 300); guarda(hoja, 'sangre/hilos.webp', 90); anota('hilos', datos, hoja)
def corte():
    """Lo que se ve donde faltaba un miembro: haces de músculo, grasa, hueso astillado con su médula y vasos abiertos, todo mojado. Uno, dos huesos y cuello."""
    from scipy.spatial import cKDTree
    N, R = 640, 205.; yy, xx = np.mgrid[0:N, 0:N].astype(F); X, Y = (xx - N / 2) / R, (N / 2 - yy) / R; cuadros = []
    color = lambda *k: np.array(k[::-1], F)
    for tipo in range(3):
        g = np.random.default_rng(300 + tipo); ruido = lambda e: cv2.resize(g.random((int(N / e) + 3, int(N / e) + 3)).astype(F) - .5, (N, N), interpolation=cv2.INTER_CUBIC)
        wx, wy = X + ruido(70) * .13 + ruido(26) * .045, Y + ruido(70) * .13 + ruido(26) * .045; r, a = np.hypot(wx, wy), np.arctan2(wy, wx); pts = np.dstack([wx, wy]).reshape(-1, 2)
        def celdas(q): d, i = cKDTree(q).query(pts, k=2); return d[:, 0].reshape(N, N).astype(F), d[:, 1].reshape(N, N).astype(F), i[:, 0].reshape(N, N)
        def alrededor(n, r0, r1): t = (np.arange(n) + g.random(n) * .7) / n * 6.283; q = r0 + (r1 - r0) * g.random(n); return np.stack([np.cos(t) * q, np.sin(t) * q], 1)
        borde = 1.0 + .10 * np.interp((a + math.pi) / 6.2832 * 40, np.arange(41), np.r_[(v := g.random(40)), v[0]]) - .05 + ruido(9) * .05                                          # piel rasgada
        # Músculo: haces grandes, y dentro de cada uno los hilos cortados.
        d0, d1, haz = celdas(np.r_[alrededor(9, .62, .80), alrededor(6, .34, .50), alrededor(12, .84, .96)]); f0, f1, hilo = celdas(alrededor(900, 0, 1.15) * np.sqrt(g.random((900, 1))) ** .3)
        junta, fina = 1 - ss(.0, .050, d1 - d0), 1 - ss(.0, .014, f1 - f0); tono = g.random(64)[haz % 64]; chico = g.random(900)[hilo % 900]
        col = color(.40, .022, .040) * (1 - tono[..., None]) + color(.66, .085, .085) * tono[..., None]; col = col * (.80 + .42 * chico[..., None]); col = col * (1 - fina[..., None] * .38); col = col * (1 - junta[..., None] * .72) + color(.86, .50, .44) * junta[..., None] * .72
        h = .30 * ss(0, .17, d1 - d0) + .045 * ss(0, .03, f1 - f0) + .02 * chico; seco = np.zeros((N, N), F)
        # Grasa bajo la piel, en lóbulos.
        g0, g1, _ = celdas(alrededor(150, .88, 1.05)); grasa = ss(-.115, -.095, r - borde) * (1 - ss(-.035, -.022, r - borde)); lob = ss(0, .035, g1 - g0); col = col * (1 - grasa[..., None]) + (color(.97, .80, .52) * (.72 + .30 * lob[..., None])) * grasa[..., None]; h = h * (1 - grasa) + (.26 + .10 * lob) * grasa
        piel = ss(-.035, -.022, r - borde); col = col * (1 - piel[..., None]) + color(.26, .055, .060) * piel[..., None]
        def hueso(cx, cy, rb, alto=1.):
            nonlocal col, h, seco
            q = np.hypot(X - cx, Y - cy); t = np.arctan2(Y - cy, X - cx); orilla = rb * (1 + .10 * np.interp((t + math.pi) / 6.2832 * 17, np.arange(18), np.r_[(v := g.random(17) - .5), v[0]])) + ruido(14) * .02; d = q - orilla
            sombra = np.exp(-np.maximum(0, d) * 15) * .72 * (d > -.01); col = col * (1 - sombra[..., None]); m = 1 - ss(-.006, .006, d); dentro = 1 - ss(-.006, .006, d + rb * .42)
            grieta = 1 - ss(.0, .05, np.abs(np.sin(t * 3.5 + g.random() * 6 + ruido(40) * 5)) + .02 + .5 * g.random()); corteza = color(.985, .925, .80) * (.86 + .22 * ruido(18)[..., None] + .10); corteza = corteza * (1 - .5 * grieta[..., None])
            m0, m1, _ = celdas(np.stack([cx + (g.random(170) - .5) * rb * 2, cy + (g.random(170) - .5) * rb * 2], 1)); espuma = 1 - ss(.004, .020, m1 - m0); medula = color(.46, .050, .050) * (1 - espuma[..., None] * .8) + color(.93, .66, .50) * espuma[..., None] * .8
            c2 = corteza * (1 - dentro[..., None]) + medula * dentro[..., None]; col = col * (1 - m[..., None]) + c2 * m[..., None]; h = h * (1 - m) + (.62 * alto + .10 * ruido(16) - .30 * dentro + .05 * espuma * dentro) * m; seco = np.maximum(seco, m * (1 - dentro) * .8)
        def vaso(cx, cy, rv, pared, ancho=.42, aplasta=1.):
            nonlocal col, h
            q = np.hypot(X - cx, (Y - cy) * aplasta) + ruido(20) * .012; m = 1 - ss(rv - .006, rv + .006, q); luz = 1 - ss(rv * (1 - ancho) - .006, rv * (1 - ancho) + .006, q); s_ = np.exp(-np.maximum(0, q - rv) * 26) * .5
            col = col * (1 - s_[..., None] * (1 - m[..., None])); col = col * (1 - m[..., None]) + color(*pared) * m[..., None]; col = col * (1 - luz[..., None]) + color(.10, .0, .012) * luz[..., None]; h = h * (1 - m) + (.44 - .42 * luz) * m
        if tipo == 0: hueso(-.02, .03, .27); vaso(.42, .30, .075, (.90, .56, .50)); vaso(.55, .14, .060, (.42, .16, .26)); vaso(-.46, -.34, .045, (.86, .50, .46))
        if tipo == 1: hueso(-.22, .05, .22); hueso(.36, -.10, .150, .92); vaso(.10, .42, .062, (.90, .56, .50)); vaso(.24, .50, .052, (.42, .16, .26)); vaso(-.12, -.50, .045, (.86, .50, .46))
        if tipo == 2:
            for k in (-1, 1): hueso(k * .30, .34, .105, .8)
            hueso(0, .25, .235); vaso(0, .52, .075, (.95, .90, .76), .35); vaso(0, -.40, .200, (.90, .84, .78), .30, 1.15); vaso(.0, -.10, .10, (.78, .38, .38), .55, 2.4); [vaso(k * .46, -.18, .078, (.90, .56, .50)) or vaso(k * .60, -.02, .066, (.42, .16, .26)) for k in (-1, 1)]
        # Sangre que se junta en los huecos y tapa parte del corte.
        baja = cv2.GaussianBlur(h, (0, 0), 16) - h; b = ss(.46, .78, .50 + ruido(60) * .85 + ruido(22) * .35 + baja * 1.1 + .10 * r); b *= 1 - seco * .55
        col = col * (1 - b[..., None] * .86) + color(.42, .003, .018) * b[..., None] * .86; h = h * (1 - .72 * b) + (cv2.GaussianBlur(h, (0, 0), 12) + .06) * .72 * b
        h = h.astype(F); q = cv2.GaussianBlur(h * 30, (0, 0), 1.1); dx, dy = cv2.Sobel(q, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(q, cv2.CV_32F, 0, 1, ksize=3) / 8; l = 1 / np.sqrt(dx * dx + dy * dy + 1); nx, ny, nz = -dx * l, dy * l, l
        ndl = np.maximum(0, nx * -.46 + ny * .60 + nz * .66); H = np.array([-.25, .33, .91]); ndh = np.maximum(0, nx * H[0] + ny * H[1] + nz * H[2]); hondo = np.clip(baja * 1.6, 0, .6); col = col * (.50 + .66 * ndl)[..., None] * (1 - hondo[..., None])
        brillo = (ndh ** 90 * .95 + ndh ** 22 * .16) * (.30 + .70 * np.maximum(b, .35)) * (1 - seco * .75); col = col + brillo[..., None] * color(1., .86, .82)
        # Jirones que cuelgan de la orilla.
        z = Charco(N, N, 1)
        for i in range(52):
            u = g.random(6); t = u[0] * 6.283; e = R * (.93 + .05 * u[1]); L = R * (.05 + .24 * u[2] ** 2.0); n = 16; w = np.linspace(0, 1, n); an = t + (u[3] - .5) * .55 * w; z.hilo(list(zip(N / 2 + np.cos(an) * (e + L * w), N / 2 - np.sin(an) * (e + L * w))), R * (.020 + .040 * u[4]) * (1 - w) ** .7 * (1 + .3 * np.cos(w * 9 + u[5] * 6)))
        z.cuaja(1.6); j = z.pinta(ancho=9, orilla=2.2, claro=.92, rizo=.1); m = (1 - ss(-.004, .010, r - borde))[..., None]; o = np.dstack([np.clip(col, 0, 1) * m, m]); o = o + j * (1 - m)
        fuera = cv2.GaussianBlur(o[..., 3], (0, 0), 1.6); linea = ss(.10, .50, fuera) * (1 - ss(.72, .97, fuera)); o[..., :3] *= 1 - .72 * linea[..., None]; cuadros.append(cv2.resize(o, (256, 256), interpolation=cv2.INTER_AREA))
    guarda(np.hstack(cuadros), 'sangre/corte.webp', 92)
def cine():
    """Las manchas grandes de los súper y lo que escupe quien recibe."""
    for i, (R, lado, dedos, largo) in enumerate([(205, (.25, .15), 40, .92), (170, (-.35, .2), 46, 1.05), (235, (.1, -.3), 38, .80)]):
        c = salpicon(1400, 1400, R, 101 + i * 9, lado, dedos, largo, 420).ondula(13, 70, i).cuaja(3.4); guarda(orillas(neblina(c.pinta(ancho=17, orilla=2.6), c, 16, .16), 30), f'cine/mancha-{i + 1}.webp', 88)
def boca():
    """Lo que escupe quien recibe el súper: sale del punto que cinema.ts pone sobre la boca."""
    c = rafaga(1320, 1260, .47, 23, .46, 1.12, (.25 / 2.2, .95 / 2.1), .72); c.ondula(4, 60, 23).cuaja(2.4); guarda(orillas(neblina(c.pinta(ancho=12, orilla=2.4), c, 20, .22), 30), 'cine/boca.webp', 88)
HACE = {f.__name__: f for f in (aire, gotas, piso, charco, lente, hilos, corte, cine, boca)}
if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'sangre'), exist_ok=True)
    for nombre in sys.argv[1:] or HACE: HACE[nombre]()
