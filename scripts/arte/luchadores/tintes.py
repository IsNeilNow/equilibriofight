"""Rampas para cambiar de color un dibujo ya hecho: se aprenden comparando dibujos nativos en los dos colores.
Cada luchador tiene 4 variaciones; cada color con nombre guarda 64 tonos, de la tinta a la luz."""
import os; os.environ.setdefault('OMP_NUM_THREADS','1')
import sys,json,io,math,numpy as np,cv2
import tinta, vivos as Vv, coreo as K, exporta as X, colores as Co
from PIL import Image
F=np.float32; LU=Co.LU; N=64
def dib(n,P,ex,pal,mitad=False):
  """Dibujo nativo con una paleta. Devuelve imagen, a qué color pertenece cada punto y su luz, a tamaño de juego."""
  c=Vv.C[n]; sc=X.PPU*c['talla']; e,f=Vv.crea(n,P,ex,manos=P['man']); e.paleta=pal; x0,x1,y0,y1=X.limites(e,sc); pad=X.PAD/sc; x0-=pad;x1+=pad;y0-=pad;y1+=pad; W=int(math.ceil((x1-x0)*sc)); H=int(math.ceil((y1-y0)*sc)); W+=W%2; H+=H%2
  im,inf=tinta.dibuja(e,W*2,H*2,sc*2,x0+W/2/sc,y0+H/2/sc,detalle=1.25,suave=float(c['fem']),semilla=7); r=X.reduce_(im,2); PI=inf['PI']; q=PI.reshape(H,2,W,2); return r,PI[1::2,1::2],None if inf['luz'] is None else X.luz_(X.reduce_(inf['luz'],2),PI[1::2,1::2],pal.osc),(q.max((1,3))==q.min((1,3)))
def paso(im,q=82,al=70):
  """Ida y vuelta por el mismo formato del juego: así la rampa aprende también lo que el archivo pierde."""
  o=(np.clip(im,0,1)*255+.5).astype(np.uint8); b=io.BytesIO(); Image.fromarray(np.dstack([o[...,2::-1],o[...,3]])).save(b,'WEBP',quality=q,alpha_quality=al,method=4); r=np.array(Image.open(b).convert('RGBA')).astype(F)/255; return np.dstack([r[...,2::-1],r[...,3]])
def pasol(l,q=45): b=io.BytesIO(); Image.fromarray(l).save(b,'WEBP',quality=q,method=4); return np.array(Image.open(b).convert('L')).astype(F)/255
def monotona(x,y,w,sig):
  g=np.exp(-.5*(np.arange(-8,9)/sig)**2); ws=np.convolve(w,g,'same'); return np.stack([np.convolve(y[:,j],g,'same') for j in range(y.shape[1])],1)/np.maximum(ws,1e-9)[:,None],ws
INK=F([.085,.060,.060])
def curva(x,y,seg=None):
  """Color medio por claridad, suave, con la tinta fija en la orilla oscura."""
  b=np.clip(np.round(x*(N-1)),0,N-1).astype(int); w=np.bincount(b,minlength=N).astype(np.float64); m=np.stack([np.bincount(b,y[:,j],minlength=N) for j in range(3)],1); r,ws=monotona(None,m,w,1.15); ok=ws>max(6.,w.sum()*4e-5); ix=np.arange(N)
  if ok.sum()<2: return None
  o=np.stack([np.interp(ix,ix[ok],r[ok,j]) for j in range(3)],1)
  # más allá de lo visto, sigue hacia el blanco
  u=ix[ok].max(); 
  if u<N-1: t=((ix-u)/(N-1-u)).clip(0,1)[:,None]; o=np.where(ix[:,None]>u,o[u]+(np.maximum(1.,o[u])-o[u])*t*.7,o)
  return o
class Rampas:
  """nat: claridad del dibujo → color nuevo; luz: luz apuntada → color nuevo (solo lo oscuro)."""
  def __init__(s,n,nr): s.nat=np.zeros((nr+1,N,3),F); s.luz=np.zeros((nr+1,N,3),F); s.hay=np.zeros(nr+1,bool)
def muestras(n,posturas,datos):
  L,C_,hu=datos; return [L[C_[c]['f'][min(j,len(C_[c]['f'])-1)][1]] for c,j in posturas]
POSES=(('idle',0),('bhk',5),('victory',3),('hp',4),('sp2',3),('intro',99))
def aprende(n,cambios,datos,posturas=POSES,tapa=None):
  """Una lista de cambios {hex: hex} → una lista de Rampas."""
  p0=Co.Paleta(n); nr=len(p0.nom); X_=[[[] for _ in range(nr+1)] for _ in range(2)]; Y_=[[[] for _ in range(nr+1)] for _ in cambios]; Y2=[[[] for _ in range(nr+1)] for _ in cambios]
  for P,ex in [q[1:3] for q in muestras(n,posturas,datos)]:
    a,z,l,li=dib(n,P,ex,p0); w=paso(a); ll=None if l is None else pasol(l); ok=li&(a[...,3]>.98); nat=[dib(n,P,ex,Co.Paleta(n,c,luz=False))[0] for c in cambios]
    for k in range(1,nr+1):
      m=ok&(z==k)
      if m.sum()<30: continue
      X_[0][k].append(w[m][:,:3]@LU); 
      if ll is not None and k in p0.osc: X_[1][k].append(ll[m])
      for v,b in enumerate(nat): Y_[v][k].append(b[m][:,:3])
  o=[]
  for v,c in enumerate(cambios):
    r=Rampas(n,nr)
    for k in range(1,nr+1):
      if not X_[0][k]: continue
      y=np.concatenate(Y_[v][k]); x=np.concatenate(X_[0][k]); q=curva(x,y)
      if q is None: continue
      r.nat[k]=q; r.hay[k]=True
      if X_[1][k]: q=curva(np.concatenate(X_[1][k]),y); r.luz[k]=q if q is not None else r.nat[k]
    o.append(r)
  return o
def lee(R,z,x): x=np.clip(x,0,1)*(N-1); a=np.floor(x).astype(int); b=np.minimum(a+1,N-1); t=(x-a)[...,None]; return R[z,a]*(1-t)+R[z,b]*t
def pinta(im,z,ll,r,osc,toca):
  """El mismo cálculo que hace el juego. toca: colores que de verdad cambian."""
  x=im[...,:3]@LU; so=np.isin(z,list(osc)) if ll is not None else np.zeros(z.shape,bool); c=np.where(so[...,None],lee(r.luz,z,ll if ll is not None else x),lee(r.nat,z,x)); o=im.copy(); o[...,:3]=np.where(np.isin(z,list(toca))[...,None],np.clip(c,0,1),im[...,:3]); return o
def cambio(n,d):
  """{'pelo':'#ffffff', ...} → {hex viejo: hex nuevo}. Los tonos hermanos conservan su distancia al principal."""
  o={}
  for k,v in d.items():
    hs=Co.ROLES[n][k]; vs=v.split()
    if len(vs)==len(hs): o.update(zip(hs,vs)); continue
    A=lab(hs[0]); B=lab(vs[0]); 
    for h in hs:
      q=lab(h); ca,cb=np.hypot(*A[1:]),np.hypot(*B[1:]); dl=q[0]-A[0]; cq=np.hypot(*q[1:]); dh=math.atan2(q[2],q[1])-math.atan2(A[2],A[1]) if min(ca,cq)>.02 else 0.; hb=math.atan2(B[2],B[1])+dh; cn=cb*(cq/ca if ca>.02 else 1.); o[h]=unlab(np.clip(B[0]+dl*(1. if B[0]+dl<1 else .5),0,1),cn*math.cos(hb),cn*math.sin(hb))
  return o
def lab(h):
  c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); l=np.cbrt(np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])@c); return np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.7827717662,-.8086757660]])@l
def unlab(L,a,b):
  l=(np.array([[1,.3963377774,.2158037573],[1,-.1055613458,-.0638541728],[1,-.0894841775,-1.2914855480]])@np.array([L,a,b]))**3; c=np.clip(np.array([[4.0767416621,-3.3077115913,.2309699292],[-1.2684380046,2.6097574011,-.3413193965],[-.0041960863,-.7034186147,1.7076147010]])@l,0,1); c=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055); return '#%02x%02x%02x'%tuple(int(round(v*255)) for v in c)
def sobre(im,fondo=(.55,.50,.45)): a=im[...,3:]; return F(fondo)*(1-a)+im[...,:3]*a
