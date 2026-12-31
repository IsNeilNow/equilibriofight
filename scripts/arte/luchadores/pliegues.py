"""Pliegues pensados, no al azar: nacen donde la tela se jala o se aplasta (corva, entrepierna, codo, axila, cinta) y crecen con lo que se dobla cada parte."""
import numpy as np, math
from anat import V,u,curva
CAM=V(0,0,1)
LARGO=dict(panda=1.42,mono=1.66,tigre=1.12,pulpo=1.60)          # pantalón que pasa de la rodilla
CORTO=dict(perro=.74,cuervo=.62,rana=.5)                        # short con vuelo
JUSTO=dict(gato=.36,caballo=.40)                                # malla pegada
RAD=dict(panda=(.150,.140),mono=(.128,.116),tigre=(.138,.120),pulpo=(.128,.118),perro=(.140,.136),cuervo=(.124,.138),gato=(.105,.095),caballo=(.110,.100),rana=(.15,.14))
def _miembro(H,K,r0,r1):
  """Coordenadas de dibujo sobre un miembro: t a lo largo, v a lo ancho de la hoja (-1 a 1)."""
  H,K=np.float64(H),np.float64(K); d=u(K-H); S=np.cross(d,CAM); n=np.linalg.norm(S); S=S/n if n>.15 else V(1,0,0); fr=u(np.cross(S,d)); fr=fr if fr[2]>0 else -fr
  return (lambda t,v:H+(K-H)*t+S*(r0+(r1-r0)*min(max(t,0),1))*v+fr*(r0+(r1-r0)*min(max(t,0),1))*max(0,1-v*v)**.5),S
def linea(e,g,P,w=.0040,som=.016,n=14):
  """Un pliegue: nace grueso y muere en punta, con su sombra de un lado."""
  e.pliegues=getattr(e,'pliegues',[])+[(curva(P,n),[w,w*.92,w*.55,w*.08],som,g)]
def pierna(e,g,L,r,largo,lado,n):
  H,K,A=[np.float64(p) for p in L[:3]]; r0,r1=r; M,S=_miembro(H,K,r0,r1); M2,S2=_miembro(K,A,r1,r1*.95); fl=float(np.clip((1-np.dot(u(K-H),u(A-K)))/1.2,0,1))
  b=(A-K)-u(K-H)*np.dot(A-K,u(K-H)); s=np.sign(np.dot(b,S)) or 1.; s2=np.sign(np.dot(H-K,S2)) or 1.      # de qué lado queda la corva
  if largo>1:
    k=.35+.65*fl
    nb=np.linalg.norm(b)+1e-6; fr_=abs(np.dot(b,S))/nb
    if fl>.10 and fr_>.38:      # corva: abanico de tres que se abre desde el doblez
      th=math.tan(math.acos(float(np.clip(np.dot(u(K-H),u(A-K)),-1,1)))/2)*r1; k1=min(.30,th/np.linalg.norm(K-H)); k2=min(.34,th/np.linalg.norm(A-K)); linea(e,g,[M(.985-k1,s*.95),M(.92-k1,s*.45),M(.85-k1*.8,-.05*s)],.0046*k,.018*k); linea(e,g,[M2(k2+.03,s2*.95),M2(k2*.85+.09,s2*.45),M2(k2*.6+.13,-.08*s2)],.0050*k,.020*k); linea(e,g,[M2(k2+.16,s2*.93),M2(k2*.85+.23,s2*.52),M2(k2*.6+.30,s2*.08)],.0042*k,.016*k)
    f=largo-1
    linea(e,g,[M2(f*1.02,-s2*.42),M2(f*.80,-s2*.44),M2(f*.52,-s2*.30)],.0042,.014); linea(e,g,[M2(f*1.02,s2*.34),M2(f*.84,s2*.36),M2(f*.66,s2*.50)],.0038,.011)
    linea(e,g,[M(.10,s*.86),M(.26,s*.52),M(.46,s*.30)],.0042,.016); linea(e,g,[M(.04,-s*.66),M(.22,-s*.44),M(.44,-s*.50)],.0034,.012)
  else:
    f=largo      # short con vuelo: dos caídas desde el bajo, una tensión corta en la ingle y un jalón que baja de la pretina
    linea(e,g,[M(f*1.02,-s*.34),M(f*.80,-s*.36),M(f*.52,-s*.12)],.0040,.015); linea(e,g,[M(f*1.02,s*.44),M(f*.80,s*.40),M(f*.60,s*.56)],.0036,.012); linea(e,g,[M(.20,s*.80),M(.31,s*.50),M(.38,s*.12)],.0034,.013); linea(e,g,[M(-.02,-s*.40),M(.14,-s*.46),M(.32,-s*.62)],.0030,.011)
def manga(e,g,A,r,largo):
  S0,E,W=[np.float64(p) for p in A[:3]]; r0,r1=r; M,S=_miembro(S0,E,r0,r1); M2,S2=_miembro(E,W,r1,r1); fl=float(np.clip((1-np.dot(u(E-S0),u(W-E)))/1.2,0,1)); b=(W-E)-u(E-S0)*np.dot(W-E,u(E-S0)); s=np.sign(np.dot(b,S)) or 1.; s2=np.sign(np.dot(S0-E,S2)) or 1.; k=.4+.6*fl
  if fl>.08 and abs(np.dot(b,S))/(np.linalg.norm(b)+1e-6)>.38: th=math.tan(math.acos(float(np.clip(np.dot(u(E-S0),u(W-E)),-1,1)))/2)*r1; k1=min(.30,th/np.linalg.norm(E-S0)); k2=min(.30,th/np.linalg.norm(W-E)); linea(e,g,[M(.96-k1,s*.93),M(.86-k1,s*.44),M(.76-k1*.8,-s*.02)],.0044*k,.016*k); linea(e,g,[M2(k2+.05,s2*.93),M2(k2*.85+.12,s2*.46),M2(k2*.6+.19,s2*.02)],.0044*k,.016*k)
  linea(e,g,[M(.16,s*.80),M(.36,s*.42),M(.58,s*.34)],.0036,.013)
  if largo>1: f=largo-1; linea(e,g,[M2(f*1.05,s2*.30),M2(f*.55,s2*.10),M2(f*.20,-s2*.30)],.0034,.011)
def torso(e,f,g,flojo=1.):
  X,Y,Z=f.Rc.T; ax,ay,az=f.Rp.T; w=f.an; C=f.Pe+ay*.09
  for a,b,l in((-.62,-.86,.17),(-.18,-.10,.12),(.30,.58,.16),(.66,.98,.20)): P0=C+ax*.140*w*a+az*.115*w*(1-a*a*.6); linea(e,g,[P0,P0*.5+(f.Ch+X*.145*w*b+Z*.12-Y*(.20-l))*.5+az*.01,f.Ch+X*.145*w*b+Z*.10-Y*(.20-l)],.0036*flojo,.013*flojo)
  for s in(-1,1): P0=f.Ch+X*.150*w*s+Y*.02+Z*.05; linea(e,g,[P0,f.Ch+X*.105*w*s-Y*.03+Z*.125,f.Ch+X*.050*w*s-Y*.085+Z*.150],.0038*flojo,.013*flojo)
def pon(e,f,n):
  """Deja anotados los pliegues; `tinta` los sombrea y los entinta encima de la tela que se ve."""
  e.pliegues=[]; I=e.info; gp=getattr(e,'gpa',None)
  if n in LARGO: [pierna(e,gp,L,RAD[n],LARGO[n],s,n) for L,s in((f.Ln,1),(f.Lf,-1))]
  elif n in CORTO: [pierna(e,gp,L,RAD[n],CORTO[n],s,n) for L,s in((f.Ln,1),(f.Lf,-1))]
  if n=='pulpo': torso(e,f,e.gs); [manga(e,g,A,(.112,.108),1.28) for g,A in zip(f.gma,(f.An,f.Af))]
  if n in('gato',): torso(e,f,e.gs,.0) if 0 else None
def limpia(e,f,n):
  """El ruido de la tela y del pelo baja: la forma la dan los volúmenes y los pliegues."""
  for p in e.p:
    p[5]*=.30; p[7]*=.62; p[6]*=.12
    if p[4]==2 and p[2]>.004: p[2]*=.38
