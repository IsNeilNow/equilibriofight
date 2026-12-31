"""El volumen de cada dibujo: hacia dónde mira cada punto y cuánto lo tapa lo que tiene cerca (oclusión ambiental).
Sale de la misma escultura con la que se entintó, así que coincide punto por punto con el dibujo y no lo cambia."""
import math,numpy as np,cv2
import tinta,vivos as Vv
from PIL import Image
from anat import *
F=np.float32; RADIO=.34; DIR=14; PASOS=(.10,.22,.38,.60,.88)
def oclusion(D,N,ok,sc):
  """Mira alrededor de cada punto: lo que sobresale hacia la cámara le quita luz, y menos mientras más lejos esté."""
  Z=np.where(ok,D,F(-9)); h,w=Z.shape; o=np.zeros((h,w),F); m=int(math.ceil(RADIO*sc))+2; G_=cv2.copyMakeBorder(Z,m,m,m,m,cv2.BORDER_CONSTANT,value=-9.); nx,ny,nz=N[...,0],N[...,1],N[...,2]
  for i in range(DIR):
    a=2*math.pi*(i+.5)/DIR; c,s=math.cos(a),math.sin(a); mejor=np.zeros((h,w),F)
    for p in PASOS:
      r=RADIO*p; dx,dy=int(round(c*r*sc)),int(round(-s*r*sc)); rr=max(1e-3,math.hypot(dx,dy)/sc); q=G_[m+dy:m+dy+h,m+dx:m+dx+w]-Z; q=np.clip(q,-9,1.2); L=np.sqrt(q*q+F(rr*rr)); v=(nx*F(c*rr)+ny*F(s*rr)+nz*q)/L; v=np.clip(v-F(.10),0,1)*np.clip(1-L/F(RADIO*2.1),0,1); np.maximum(mejor,v,out=mejor)
    o+=mejor
  return np.where(ok,np.clip(1-o/DIR*F(2.15),0,1),F(1))
def volumen(n,P,exp,man,ruta,limites,PPU,PAD,CAM):
  ta=Vv.C[n]['talla']; sc=PPU*ta; e,f=Vv.crea(n,P,exp,manos=man); x0,x1,y0,y1=limites(e,sc); pad=PAD/sc; x0-=pad;x1+=pad;y0-=pad;y1+=pad
  W=int(math.ceil((x1-x0)*sc)); H=int(math.ceil((y1-y0)*sc)); W+=W%2; H+=H%2; cx=x0+W/2/sc; cy=y0+H/2/sc; w,h=W//2,H//2
  D,N,I,M,AO=tinta._r(e.array(),CAM,cx,cy,sc/2,w,h,1); ok=I>=0; o=oclusion(D,N,ok,sc/2); corto=cv2.GaussianBlur(np.where(ok,AO,F(1)),(0,0),1.6); o=o*(.62+.38*corto)
  # fuera de la figura se prolonga lo de la orilla: la línea de tinta también recibe su luz
  V=np.dstack([np.where(ok,N[...,0],0),np.where(ok,N[...,1],0),np.where(ok,o,0)]).astype(F); k=ok.astype(F); b=cv2.blur(V,(9,9))/np.maximum(cv2.blur(k,(9,9)),1e-3)[...,None]; V=np.where(ok[...,None],V,b); V=cv2.GaussianBlur(V,(0,0),.8)
  V[...,:2]=V[...,:2]*.5+.5; V=cv2.resize(V,(max(8,round(W/3)),max(8,round(H/3))),interpolation=cv2.INTER_AREA); Image.fromarray((np.clip(V,0,1)*255+.5).astype(np.uint8)).save(ruta,'WEBP',quality=76,method=4); return W,H
