"""Mide hasta dónde llega cada dibujo por franjas: el juego solo pinta lo que hay entre esos bordes y no el rectángulo entero.
Lee los paquetes de public/arte y escribe src/features/animation/contornos.json: por personaje, FRANJAS × (izquierda, derecha) en 1/255 del ancho."""
import base64,glob,json,os,sys
from concurrent.futures import ProcessPoolExecutor
import cv2,numpy as np
RA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); DI=f'{RA}/src/features/animation/dibujos'; PA=f'{RA}/public/arte'
FRANJAS=14; MARGEN=3  # píxeles de resguardo: el suavizado de la tarjeta se asoma un poco
def uno(b):
  a=cv2.imdecode(np.frombuffer(b,np.uint8),cv2.IMREAD_UNCHANGED)[...,3]>4; h,w=a.shape; out=[]
  for s in range(FRANJAS):
    y0,y1=int(np.floor(s*h/FRANJAS))-MARGEN,int(np.ceil((s+1)*h/FRANJAS))+MARGEN; c=np.flatnonzero(a[max(0,y0):min(h,y1)].any(0))
    out+=[255,0] if c.size==0 else [int(max(0,np.floor((c[0]-MARGEN)/w*255))),int(min(255,np.ceil((c[-1]+1+MARGEN)/w*255)))]
  return bytes(out)
def personaje(n):
  D=json.load(open(f'{DI}/{n}.json')); tam=D['paquete']['cuadros']; res=[None]*len(tam)
  for t in range(3):
    s=open(f'{PA}/{n}-{t+1}.js').read(); i=s.index('","')+3; bol=base64.b64decode(s[i:s.rindex('"')]); at=0
    for k,g in enumerate(D['tomos']):   # los dibujos van primero en cada tomo, en orden
      if g==t: res[k]=uno(bol[at:at+tam[k]]); at+=tam[k]
  return n,b''.join(res)
if __name__=='__main__':
  ids=[os.path.basename(f)[:-5] for f in sorted(glob.glob(f'{DI}/*.json'))]
  with ProcessPoolExecutor(2) as ex: R=dict(ex.map(personaje,ids))
  json.dump({n:base64.b64encode(b).decode() for n,b in R.items()},open(f'{RA}/src/features/animation/contornos.json','w'),separators=(',',':'))
  for n,b in R.items():
    a=np.frombuffer(b,np.uint8).reshape(-1,FRANJAS,2).astype(int); w=np.clip(a[...,1]-a[...,0],0,255)/255; L=np.concatenate([a[:,:1],np.minimum(a[:,1:],a[:,:-1]),a[:,-1:]],1)[...,0]; R_=np.concatenate([a[:,:1],np.maximum(a[:,1:],a[:,:-1]),a[:,-1:]],1)[...,1]; k=np.clip(R_-L,0,255)/255
    print(n,len(a),'franjas',round(float(w.mean()),3),'con nudos',round(float(((k[:,1:]+k[:,:-1])/2).mean()),3))
