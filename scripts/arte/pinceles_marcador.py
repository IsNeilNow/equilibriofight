import os
"""Trazos nuevos del marcador: astas (barras de vida), ensō (aro del retrato) y tajo de energía. Blanco sobre transparente, para usarse como máscara."""
import numpy as np, cv2, math
F=np.float32; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src','assets','pincel')
def suave(r,n,g): k=max(2,int(n/g)); return np.interp(np.linspace(0,k-1,n),np.arange(k),r.normal(0,1,k))
def cinta(W,H,P,an,seco,sem,cerdas=150,q=2,rot=.0,hueco=.55):
  """P: curva (n,2); an(t): medio ancho; seco: a partir de qué fracción empieza a faltar tinta."""
  r=np.random.default_rng(sem); A=np.zeros((H*q,W*q),np.uint8); P=np.float64(P); n=len(P); d=np.gradient(P,axis=0); l=np.hypot(*d.T)+1e-6; N=np.stack([-d[:,1]/l,d[:,0]/l],1); t=np.linspace(0,1,n); w=np.array([an(x) for x in t])
  w=w*(1+.020*suave(r,n,60))
  for i in range(cerdas):
    o=(i+.5)/cerdas*2-1; o+=r.normal(0,.006); fi=1-abs(r.normal(0,.030))*(1+2*abs(o)**3); ini=abs(r.normal(0,.010)); ti=r.uniform(.35,1.); ca=seco+(1-seco)*ti; ru=suave(r,n,26)*.012; on=np.ones(n,bool); on&=(t>=ini)&(t<=fi)
    if ti<hueco: on&=~((t>ca)&(suave(r,n,18)>.2+.9*(1-(t-ca)/(1-ca+1e-6))-1.0*0))
    X=P+N*(w*(o+ru))[:,None]; an_=max(1,2*w.max()/cerdas*q*1.35)
    j=np.nonzero(on)[0]
    if len(j)<2: continue
    for s in np.split(j,np.nonzero(np.diff(j)>1)[0]+1):
      if len(s)>1:
        g=np.maximum(1,np.round(an_*w[s]/w.max()*(1 if o*o<.9 else .8))).astype(int); pts=(X[s]*q*16).astype(np.int32)
        cv2.polylines(A,[pts],False,255,int(np.median(g)),cv2.LINE_AA,4)
  a=cv2.resize(A,(W,H),interpolation=cv2.INTER_AREA).astype(F)/255; a=np.clip((cv2.GaussianBlur(a,(0,0),.7)-.32)/.36,0,1); return a
def guarda(n,a): cv2.imwrite(f'{D}/{n}.webp',np.dstack([np.full((*a.shape,3),255,np.uint8),(a*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,90]); print(n,a.shape)
def bez(P,n=400): t=np.linspace(0,1,n)[:,None]; P=np.float64(P); return (1-t)**3*P[0]+3*(1-t)**2*t*P[1]+3*(1-t)*t*t*P[2]+t**3*P[3]
# asta de vida: nace en punta junto al emblema (derecha), engorda enseguida y se seca hacia el retrato
W,H=1400,150; pun=lambda t:62*min(1,(t/.055)**.62)*(1-.10*t)
guarda('asta',cinta(W,H,bez([(1392,30),(1300,86),(900,74),(16,78)]),pun,.90,5))
guarda('asta-fondo',cinta(W,H,bez([(1396,22),(1300,86),(900,74),(6,78)]),lambda t:72*min(1,(t/.045)**.55)*(1-.06*t),.92,9,170))
# asta delgada para la guardia
guarda('asta-fina',cinta(1400,40,bez([(1390,10),(1200,24),(700,20),(10,20)]),lambda t:15*min(1,(t/.04)**.6)*(1-.35*t),.7,12,40))
# ensō: aro de una sola pincelada
n=700; a=np.linspace(-2.25,-2.25+2*math.pi*1.045,n); R=172; P=np.stack([210+R*np.cos(a)*(1+.012*np.sin(3*a)),210+R*np.sin(a)],1)
guarda('enso',cinta(420,420,P,lambda t:(23-9*t)*min(1,(t/.02)**.5+.25),.62,21,70))
# tajo de energía: corto, inclinado y con salida seca
guarda('tajo',cinta(420,110,bez([(14,62),(120,50),(260,58),(404,46)]),lambda t:43*min(1,(t/.03)**.5+.55),.80,33,110))
guarda('tajo-fondo',cinta(420,110,bez([(6,62),(120,50),(260,58),(414,46)]),lambda t:51*min(1,(t/.03)**.5+.6),.86,35,120))
