"""Vista de cada escenario en una sola imagen, para las pantallas que lo usan como fondo quieto: junta el paisaje, la pared y sus piezas.
Desde la raíz del juego: python3 scripts/arte/vistas.py [nombre…]"""
import json,os,re,sys,cv2,numpy as np
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.join(AQUI,'..','..'); E=f'{RAIZ}/src/assets/escenarios'; ANCHO=1920; K=ANCHO/3072
CAPAS=json.load(open(f'{RAIZ}/src/features/rendering/fondos/capas.json')); LUGARES=open(f'{RAIZ}/src/features/rendering/fondos/lugares.ts').read()
def lee(f): a=cv2.imread(f,-1); return np.dstack([a,np.full(a.shape[:2],255,np.uint8)]) if a.shape[2]==3 else a
def orden(n,h):
  m=re.search(r"\n  "+n+r": \{(.*?)\n  \},\n",LUGARES,re.S); q=re.search(r"(?:'"+re.escape(h)+r"'|\b"+re.escape(h)+r"): \{ near: [^}]*?order: ([\d.]+)",m.group(1)) if m else None; return float(q.group(1)) if q else 1.2
def vista(n):
  b=np.zeros((int(960*K),ANCHO,3),np.float32)
  def pon(im,x0=0,y0=0,x1=3072,y1=960):
    w,h=int(round((x1-x0)*K)),int(round((y1-y0)*K)); im=im.astype(np.float32); im[...,:3]*=im[...,3:]/255; im=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA); x,y=int(round(x0*K)),int(round(y0*K)); h=min(h,b.shape[0]-y); w=min(w,ANCHO-x); a=im[:h,:w,3:]/255; b[y:y+h,x:x+w]=b[y:y+h,x:x+w]*(1-a)+im[:h,:w,:3]
  pon(lee(f'{E}/{n}-lejos.webp')); pon(lee(f'{E}/{n}.webp'))
  for h,c in sorted(CAPAS.get(n,{}).items(),key=lambda q:orden(n,q[0])): pon(lee(f'{E}/{n}~{h}.webp'),*c)
  for s in('publico-a','publico-b','util'):
    if os.path.exists(f'{E}/{n}-{s}.webp'): pon(lee(f'{E}/{n}-{s}.webp'))
  cv2.imwrite(f'{E}/{n}-vista.webp',np.clip(b*.94,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
if __name__=='__main__':
  for n in sys.argv[1:] or CAPAS: vista(n)
