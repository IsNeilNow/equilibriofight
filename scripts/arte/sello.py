"""El emblema de la Fundación pintado a pincel: el yin y yang y las astas que giran a su alrededor. python3 scripts/arte/sello.py"""
import json, math, os
import cv2, numpy as np

F = np.float32; S = 1400; C = S / 2; AQUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(AQUI, '..', '..', 'src', 'assets', 'portada')
E = json.load(open(os.path.join(AQUI, 'emblema.json'))); RAD = 640
rgb = lambda h: F([int(h[i:i + 2], 16) / 255 for i in (5, 3, 1)]); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
yy, xx = np.mgrid[0:S, 0:S].astype(F); X, Y = xx - C, yy - C; R = np.hypot(X, Y); A = np.arctan2(Y, X)

def ruido(e, sem, oc=4):
    r = np.random.default_rng(sem); o = np.zeros((S, S), F); a = 1.; t = 0
    for i in range(oc): k = max(2, e / 2 ** i); o += a * cv2.resize(r.random((int(S / k) + 2, int(S / k) + 2)).astype(F), (S, S), interpolation=cv2.INTER_CUBIC); t += a; a *= .55
    return o / t
def cerdas(finas, largo, sem):
    """Surcos que giran con las astas: casi circulares, abriéndose un poco hacia afuera."""
    vuelta = 192; r = np.random.default_rng(sem); q = r.random((round(finas * vuelta / 1400), largo)).astype(F); q = np.tile(q, (9, 3))   # se repite en las dos direcciones: no hay costura
    a = cv2.resize(q, (6144, 9 * vuelta), interpolation=cv2.INTER_CUBIC)[:, 2048:4104]
    giro = (A + math.pi) / (2 * math.pi); return cv2.remap(a, (giro * 2047).astype(F), (R / C * 1200 + giro * vuelta).astype(F), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

tinta = np.zeros((S * 2, S * 2), np.uint8); p = lambda q: np.round((np.array(q, float) * RAD + C) * 2).astype(int)
cv2.drawContours(tinta, [p(q) for q in E['contornos']], -1, 255, -1); tinta = cv2.resize(tinta, (S, S), interpolation=cv2.INTER_AREA).astype(F) / 255
grano, mancha = ruido(24, 5), ruido(230, 9); hebra = cerdas(230, 26, 3) * .6 + cerdas(330, 60, 4) * .4
# Orilla de pincel y surcos secos donde el trazo ya va de salida.
m = G(tinta, 2.2) + (grano - .5) * .34 + (hebra - .5) * .30; tinta = ss(.40, .60, m)
def ojo(q, dentro):
    d = np.hypot(X - q[0] * RAD, Y - q[1] * RAD) + (grano - .5) * 9; k = ss(q[2] * RAD * 1.12 + 2, q[2] * RAD * 1.12 - 2, d); return k if dentro else 1 - k
tinta = np.minimum(tinta, ojo(E['ojo_claro'], False)); tinta = np.maximum(tinta, ojo(E['ojo_oscuro'], True))
# Papel hueso debajo: rellena los claros entre astas y deja una orilla clara para que se lea sobre fondos oscuros.
llena = (tinta > .5).astype(np.uint8) * 255; cierra = cv2.morphologyEx(llena, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (97, 97)))
cs, _ = cv2.findContours(cierra, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); base = np.zeros((S, S), np.uint8); cv2.drawContours(base, cs, -1, 255, -1); base = cv2.dilate(base, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27)))
alfa = ss(.36, .64, G(base.astype(F) / 255, 3) + (grano - .5) * .5 + (hebra - .5) * .25)
hueso = rgb('#fff4d8') * (1 - .13 * ss(.45, .75, mancha))[..., None]; hueso = hueso * (1 - .11 * ss(.56, .68, hebra))[..., None]
negro = rgb('#0c0918') + rgb('#4a3f78') * (.75 * ss(.60, .72, hebra) * ss(.42, .64, mancha))[..., None]
im = hueso * (1 - tinta[..., None]) + negro * tinta[..., None]
o = np.dstack([im, alfa]); cv2.imwrite(f'{OUT}/emblema.webp', (np.clip(o, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print('emblema', os.path.getsize(f'{OUT}/emblema.webp') // 1024, 'KB')
# El mismo emblema como objeto de pelea.
k = cv2.resize(np.dstack([im * alfa[..., None], alfa]), (452, 452), interpolation=cv2.INTER_AREA); k[..., :3] /= np.maximum(k[..., 3:], 1e-3)
cv2.imwrite(os.path.join(OUT, '..', 'efectos', 'yinyang.webp'), (np.clip(k, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
