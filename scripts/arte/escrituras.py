"""El arte de cada peleador escrito como se escribe en su tierra, con el pincel o la prensa que le toca.

  태권도 Corea · มวยไทย Tailandia · 太極拳 y 武術 China · 相撲 y 柔術 Japón · سيلت Minangkabau, en jawi
  ΠΑΛΗ Grecia · CAPOEIRA grabado de cordel, Brasil · BOXING cartel de pelea · LUCHA LIBRE cartel de arena, México

Los caracteres chinos y japoneses siguen el orden y la dirección real de cada trazo.
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from pincel import C, R, SALIDA, ruido, silaba, trazo

AQUI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(AQUI, 'escrituras')
HAN = json.load(open(os.path.join(D, 'trazos_han.json')))

def recorta(a, m=6):
    ys, xs = np.where(a > 40); y0, y1, x0, x1 = max(ys.min() - m, 0), ys.max() + m, max(xs.min() - m, 0), xs.max() + m; return a[y0:y1, x0:x1]
def apila(partes, hueco, abajo=True):
    if not abajo: return apila([p.T for p in partes], hueco).T
    w = max(p.shape[1] for p in partes); out = []
    for i, p in enumerate(partes): b = np.zeros((p.shape[0] + (hueco if i < len(partes) - 1 else 0), w), np.uint8); x = (w - p.shape[1]) // 2; b[:p.shape[0], x:x + p.shape[1]] = p; out.append(b)
    return np.vstack(out)

# ---------------------------------------------------------------- pincel
def han(ch, peso=1.0):
    """Un carácter trazo por trazo: cada línea carga, corre y se seca según su largo."""
    med = HAN[ch]; n = len(med); a = np.zeros((1300, 1300), np.uint8); rng = np.random.default_rng(ord(ch)); w0 = np.clip(150 * (7 / n) ** .42, 88, 165) * peso
    for k, m in enumerate(med):
        p = np.array(m, float); d = np.hypot(*np.diff(p, axis=0).T).sum(); corto = d < 230
        if len(p) > 4: p = np.vstack([p[0], (p[:-2] + 2 * p[1:-1] + p[2:]) / 4, p[-1]])
        # Los puntos se apoyan y se levantan; los barridos largos terminan secos.
        trazo(a, p, w0 * (1.02 if corto else 1 + rng.normal(0, .05)), .8 if corto else .5 + .12 * rng.random(), rng, False, 1.0, (150, 1080), 1.0, .5 if k == n - 1 else .2)
    return recorta(a)
def hangul(ch):
    av, tr = silaba(ch); a = np.zeros((1300, 1300), np.uint8); rng = np.random.default_rng(ord(ch))
    for r, p, w, s in tr: trazo(a, p, w * 1.28, s, rng, r, 1.0, (170, 1000), 1.0, .4)
    return recorta(a)
def griego(txt):
    """Mayúsculas rectas, como talladas en piedra y repasadas con brocha."""
    L = {'Π': (640, [((70, 690), (590, 712), 140), ((150, 690), (140, -10), 150), ((500, 700), (505, -15), 150)]), 'Α': (640, [((330, 740), (70, -10), 130), ((310, 745), (560, -15), 168), ((150, 205), (490, 225), 100)]),
         'Λ': (620, [((320, 740), (65, -10), 130), ((300, 745), (555, -15), 168)]), 'Η': (640, [((130, 715), (125, -10), 154), ((520, 725), (518, -15), 154), ((125, 345), (520, 368), 112)])}
    out = []; rng = np.random.default_rng(300)
    for ch in txt:
        av, tr = L[ch]; a = np.zeros((1200, av + 240), np.uint8)
        for p, q, w in tr: trazo(a, [p, q], w * 1.1, .6, rng, True, .9, (120, 950), 1.0, .3)
        out.append(a)
    b = np.zeros((1200, sum(o.shape[1] - 230 for o in out) + 260), np.uint8); x = 0
    for o in out: b[:, x:x + o.shape[1]] = np.maximum(b[:, x:x + o.shape[1]], o); x += o.shape[1] - 230
    return recorta(b)
def letra(txt, fuente, alto, engorda=0, dire=None, idioma=None):
    f = ImageFont.truetype(os.path.join(D, fuente + '.ttf'), alto, layout_engine=ImageFont.Layout.RAQM); k = dict(direction=dire, language=idioma) if dire else {}
    x0, y0, x1, y1 = f.getbbox(txt, **k); im = Image.new('L', (x1 - x0 + 160, y1 - y0 + 160)); ImageDraw.Draw(im).text((80 - x0, 80 - y0), txt, fill=255, font=f, **k); a = np.array(im)
    return cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (engorda * 2 + 1,) * 2)) if engorda else a
def cerdas(a, sem, angulo=0., seco=.5, borde=9.):
    """Le devuelve las cerdas a una letra de contorno: orilla mordida y surcos en la dirección de la mano."""
    H, W = a.shape; r = np.random.default_rng(sem); S = int(np.hypot(H, W)) + 4
    def surco(fino, largo): q = cv2.resize(r.random((max(4, int(S / fino)), max(4, int(S / largo)))).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC); M = cv2.getRotationMatrix2D((S / 2, S / 2), angulo, 1); M[:, 2] += (W - S) / 2, (H - S) / 2; return cv2.warpAffine(q, M, (W, H), borderMode=cv2.BORDER_REFLECT)
    s = surco(4, 260) * .55 + surco(9, 420) * .45; f = cv2.resize(r.random((H // 26 + 2, W // 26 + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); g = cv2.resize(r.random((H // 150 + 2, W // 150 + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    d = cv2.distanceTransform((a > 127).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((a <= 127).astype(np.uint8), cv2.DIST_L2, 5)
    v = d + (f - .5) * borde + (s - .5) * borde * 1.7; falta = np.clip((g - .5) * 2.4, 0, 1) * seco
    return recorta((((v > 0) & (s > falta * .62)).astype(np.uint8)) * 255)

# ---------------------------------------------------------------- prensa y gubia
def madera(a, sem, gasto=1.0):
    """Tipo de madera de cartel: tinta pareja con vetas, golpes y zonas que no alcanzaron a imprimir."""
    H, W = a.shape; r = np.random.default_rng(sem); k = lambda e, x=1, y=1: cv2.resize(r.random((int(H / (e * y)) + 3, int(W / (e * x)) + 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    veta = k(5, 1, 34) * .6 + k(9, 1, 60) * .4; grano = k(3); parche = k(120) * .6 + k(50) * .4; b = cv2.GaussianBlur(a, (0, 0), 2.2).astype(np.float32) / 255 + (k(9) - .5) * .34
    m = (b > .5) & ~((veta > .80 - .16 * gasto * (parche > .56)) & (parche > .40)) & ~((grano > .90) & (parche > .52))
    for _ in range(int(9 * gasto)): x, y = r.integers(W), r.integers(H); q = np.zeros((H, W), np.uint8); cv2.line(q, (int(x), int(y)), (int(x + r.normal(0, 90)), int(y + r.normal(0, 20))), 255, int(2 + 4 * r.random())); m &= q == 0
    return recorta(m.astype(np.uint8) * 255)
def gubia(a, sem):
    """Grabado de cordel: la letra sale del taco con filos rectos y muescas de cuchilla adentro."""
    r = np.random.default_rng(sem); cs, h = cv2.findContours((a > 127).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); b = np.zeros_like(a)
    P = [cv2.approxPolyDP(c, 5.5, True) + r.integers(-4, 5, (len(cv2.approxPolyDP(c, 5.5, True)), 1, 2)) for c in cs]; [cv2.fillPoly(b, [p], 255) for p, q in zip(P, h[0]) if q[3] < 0]; [cv2.fillPoly(b, [p], 0) for p, q in zip(P, h[0]) if q[3] >= 0]
    d = cv2.distanceTransform(b, cv2.DIST_L2, 5); ys, xs = np.where((d > 13) & (d < 34)); gx, gy = cv2.Sobel(d, cv2.CV_32F, 1, 0, ksize=5), cv2.Sobel(d, cv2.CV_32F, 0, 1, ksize=5)
    for i in r.permutation(len(xs))[:int(len(xs) / 1500)]:
        x, y = xs[i], ys[i]; n = np.hypot(gx[y, x], gy[y, x])
        if n < 1e-3: continue
        u = np.array([gx[y, x], gy[y, x]]) / n; v = np.array([-u[1], u[0]]); L, w = 16 + 20 * r.random(), 2.5 + 3 * r.random(); p = np.array([x, y], float); cv2.fillPoly(b, [np.round([p - u * L * .5, p + v * w, p + u * L * .5, p - v * w]).astype(int)], 0)
    return recorta(b)

def lucha():
    a, b = letra('LUCHA', 'anton', 560, 6), letra('LIBRE', 'anton', 560, 6); w = max(a.shape[1], b.shape[1]); f = lambda x: cv2.resize(recorta(x), (w, int(recorta(x).shape[0] * .92)), interpolation=cv2.INTER_AREA)
    return madera(apila([np.pad(f(a), 30), np.pad(f(b), 30)], 0), 41, .8)
ESCRITOS = {
    'gato': lambda: apila([hangul(c) for c in '태권도'], 70),
    'cuervo': lambda: cerdas(letra('มวยไทย', 'charm-thai', 900, 9), 5, 30, .85, 6),
    'panda': lambda: apila([han('太', 1.1), han('極', .94), han('拳')], 60),
    'caballo': lambda: apila([han('武'), han('術', .9)], 60),
    'perro': lambda: madera(letra('BOXING', 'anton', 620, 4), 21, 1.2),
    'oso': lambda: griego('ΠΑΛΗ'),
    'mono': lambda: gubia(letra('CAPOEIRA', 'londrina', 560, 3), 9),
    'tigre': lambda: cerdas(letra('سيلت', 'rakkas-arabe', 900, 7, 'rtl', 'ms'), 12, -12, .85, 6),
    'ajolote': lucha,
    'rana': lambda: apila([han('相', 1.02), han('撲', 1.12)], 40),
    'pulpo': lambda: apila([han('柔'), han('術', .9)], 60),
}
if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    for n in (sys.argv[1:] or ESCRITOS):
        a = ESCRITOS[n](); k = 900 / max(a.shape); a = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); v = np.full((*a.shape, 4), 255, np.uint8); v[..., 3] = a
        f = os.path.join(SALIDA, f'arte-{n}.webp'); cv2.imwrite(f, v, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(n, a.shape, os.path.getsize(f) // 1024, 'KB')
