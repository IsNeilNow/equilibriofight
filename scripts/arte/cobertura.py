"""Mide qué partes de cada lámina tienen dibujo y cuáles son macizas, para que el juego no gaste en pintar lo transparente ni lo que queda tapado.
Desde la raíz del juego: python3 scripts/arte/cobertura.py   → src/features/rendering/fondos/cobertura.json
Cada lámina se divide en cuadritos de 24 píxeles (de los 3072 × 960): `v` = se ve algo ahí, `m` = ahí no se transparenta nada."""
import base64,glob,json,os,cv2,numpy as np
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.join(AQUI,'..','..'); E=f'{RAIZ}/src/assets/escenarios'; CAPAS=json.load(open(f'{RAIZ}/src/features/rendering/fondos/capas.json')); L=24; MARGEN=8
LEJOS=1.14; HUECO=(300,110)      # cuánto se puede correr el paisaje detrás de la pared al mover y abrir la cámara
def alfa(f): a=cv2.imread(f,-1); return a[...,3] if a.ndim==3 and a.shape[2]==4 else np.full(a.shape[:2],255,np.uint8)
def rejilla(a,ancho,alto):
  """Máximo y mínimo de cada cuadrito, contando un poco de los vecinos."""
  c,r=int(np.ceil(ancho/L)),int(np.ceil(alto/L)); h,w=a.shape; k=w/ancho; m=int(round(MARGEN*k))*2+1; n=np.ones((m,m),np.uint8); mx,mn=cv2.dilate(a,n),cv2.erode(a,n); V=np.zeros((r,c),bool); M=np.zeros((r,c),bool)
  for j in range(r):
    y0,y1=int(j*L*k),min(h,int(np.ceil((j+1)*L*k)))
    for i in range(c): x0,x1=int(i*L*k),min(w,int(np.ceil((i+1)*L*k))); V[j,i]=mx[y0:y1,x0:x1].max(initial=0)>3; M[j,i]=mn[y0:y1,x0:x1].min(initial=255)>=250
  return V,M
bits=lambda m:base64.b64encode(np.packbits(m.ravel(),bitorder='little').tobytes()).decode()
O={}
for f in sorted(glob.glob(f'{E}/*.webp')):
  n=os.path.basename(f)[:-5]
  if n.endswith('-vista'): continue
  g,_,p=n.partition('~'); x0,y0,x1,y1=CAPAS[g][p] if p else (0,0,3072,960); O[n]=rejilla(alfa(f),x1-x0,y1-y0)
for n,(V,M) in list(O.items()):
  if not n.endswith('-lejos'): continue
  b=O[n[:-6]][1]; r,c=V.shape; ex,ey=int(np.ceil(HUECO[0]/L)),int(np.ceil(HUECO[1]/L)); t=cv2.erode(np.pad(b,((ey,ey),(ex,ex)),mode='edge').astype(np.uint8),np.ones((2*ey+1,2*ex+1),np.uint8))[ey:-ey,ex:-ex].astype(bool)
  for j in range(r):
    for i in range(c):
      x=1536+((i+.5)*L-1536)*LEJOS; y=480+((j+.5)*L-480)*LEJOS; q,s=int(np.clip(y//L,0,r-1)),int(np.clip(x//L,0,c-1))
      if t[q,s]: V[j,i]=False
json.dump({n:dict(c=int(V.shape[1]),v=bits(V),**({'m':bits(M)} if M.any() else {})) for n,(V,M) in O.items()},open(f'{RAIZ}/src/features/rendering/fondos/cobertura.json','w'),separators=(',',':'))
if __name__=='__main__':
  P={}
  for n,(V,M) in O.items(): a=P.setdefault(n.split('~')[0].split('-')[0],[0,0,0]); full=V.size; a[0]+=full; a[1]+=V.sum(); a[2]+=(M&V).sum()
  for g,(a,b,c) in P.items(): print(f'{g:10} capas {a/5120:5.1f} → {b/5120:4.1f} (macizas {c/5120:.1f})')
