"""Figuras de las láminas de «Los once mundos»: posturas quietas que no hacen falta en una pelea (de pie, sentados, brindando…)."""
import os,sys,hashlib,numpy as np
os.environ.setdefault('OMP_NUM_THREADS','1')
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import vivos as Vv,coreo as K,extras as X
from repertorio import Z,K as K_
CAJON=os.environ.get('MUNDOS','/tmp/mundos/f'); os.makedirs(CAJON,exist_ok=True)
# x: hacia la mano cercana · y: arriba · z: al frente. `vuelta` 0 = tres cuartos a la derecha; negativo = hacia la cámara
pie=dict(h=.97,z=0,pel=(0,0,0),pecho=(0,0,0),cab=(0,0,0),pn=(.13,.09,-.04),tn=(14,0),rn=(.2,.1,1.),pf=(-.13,.09,.06),tf=(-14,0),rf=(-.2,.1,1.))
baja=dict(mn=(.12,-.50,.06),cn=(1.,-.2,-.5),dn=(0,-1.,.15),mf=(-.12,-.50,.06),cf=(-1.,-.2,-.5),df=(0,-1.,.15),fn=(1.,0,0),ff=(-1.,0,0))
P=dict(
 parado=K_({**pie,**baja}),
 firme=K_({**pie,**baja},pn=(.07,.09,0),pf=(-.07,.09,0),tn=(6,0),tf=(-6,0),mn=(.06,-.54,.04),mf=(-.06,-.54,.04)),
 cabizbajo=K_({**pie,**baja},pecho=(0,-14,0),cab=(0,-22,0),h=.95),
 reverencia=K_({**pie,**baja},pel=(0,-16,0),pecho=(0,-46,0),cab=(0,-14,0),pn=(.07,.09,0),pf=(-.07,.09,0),mn=(.0,-.40,.30),mf=(-.0,-.40,.30),z=-.06),
 cede=K_({**pie,**baja},pecho=(0,-12,0),cab=(4,-6,0),mn=(.22,-.10,.46),cn=(1.,-.8,-.2),dn=(.3,0,1.),fn=(0,1.,0)),
 brinda=K_({**pie,**baja},pecho=(6,0,0),cab=(0,4,0),mn=(.14,.34,.38),cn=(1.,-.4,.2),dn=(0,1.,.2),mf=(-.16,-.36,.14)),
 abrazo=K_({**pie,**baja},h=.92,pecho=(0,-8,0),cab=(0,-8,0),pn=(.24,.09,0),pf=(-.24,.09,0),mn=(.34,-.12,.44),cn=(1.,-.1,.1),dn=(-.8,-.1,.6),mf=(-.34,-.12,.44),cf=(-1.,-.1,.1),df=(.8,-.1,.6)),
 suelta=K_({**pie,**baja},pecho=(0,8,0),cab=(0,6,0),mn=(.56,.20,.16),cn=(1.,-.4,-.4),dn=(.8,.6,.2),mf=(-.56,.20,.16),cf=(-1.,-.4,-.4),df=(-.8,.6,.2),fn=(0,.2,-1.),ff=(0,.2,-1.)),
 arriba=K_({**pie,**baja},pecho=(0,10,0),cab=(0,8,0),mn=(.34,.62,.06),cn=(1.,.2,-.3),dn=(.2,1.,0),mf=(-.34,.62,.06),cf=(-1.,.2,-.3),df=(-.2,1.,0)),
 baila=K_({**pie,**baja},h=.90,pel=(10,0,8),pecho=(-12,4,-10),cab=(4,4,8),mn=(.30,.56,.10),cn=(1.,.1,-.3),dn=(-.1,1.,.1),mf=(-.46,.06,.20),cf=(-1.,-.4,-.4),df=(-.5,.7,.4),pn=(.22,.30,.18),rn=(.6,.5,1.),tn=(20,-20),pf=(-.10,.09,0)),
 baila2=K_({**pie,**baja},h=.90,pel=(-10,0,-8),pecho=(14,4,12),cab=(-4,4,-8),mf=(-.30,.56,.10),cf=(-1.,.1,-.3),df=(.1,1.,.1),mn=(.46,.06,.20),cn=(1.,-.4,-.4),dn=(.5,.7,.4),pf=(-.22,.28,.18),rf=(-.6,.5,1.),tf=(-20,-20),pn=(.10,.09,0)),
 trono=K_({**pie,**baja},h=.56,pel=(0,6,0),pecho=(0,6,0),cab=(0,-2,0),pn=(.22,.09,.44),rn=(.35,.8,1.),pf=(-.22,.09,.44),rf=(-.35,.8,1.),mn=(.36,-.22,.30),cn=(1.,-.3,-.6),dn=(0,-.1,1.),mf=(-.36,-.22,.30),cf=(-1.,-.3,-.6),df=(0,-.1,1.)),
 mesa=K_({**pie,**baja},h=.22,pel=(0,4,0),pecho=(0,-4,0),cab=(0,-6,0),pn=(-.10,.08,.36),rn=(1.,.25,.4),tn=(-60,0),pf=(.10,.08,.42),rf=(-1.,.25,.4),tf=(60,0),mn=(.10,-.10,.44),cn=(1.,-.6,-.2),dn=(-.2,.2,1.),mf=(-.14,-.12,.42),cf=(-1.,-.6,-.2),df=(.2,.2,1.)),
 toca=K_({**pie,**baja},h=.92,pecho=(6,-6,0),cab=(6,-6,4),mn=(.12,-.06,.40),cn=(1.,-.5,-.2),dn=(-.3,.3,1.),mf=(-.30,.10,.34),cf=(-1.,-.4,0),df=(0,.8,.5)),
 toca2=K_({**pie,**baja},h=.92,pecho=(-6,-4,0),cab=(-4,0,-4),mn=(.20,-.02,.34),cn=(1.,-.5,-.2),dn=(-.6,.4,1.),mf=(-.30,.10,.34),cf=(-1.,-.4,0),df=(0,.8,.5)),
 mira=K_({**pie,**baja},cab=(0,14,0),pecho=(0,4,0)),
 palmada=K_({**pie,**baja},mn=(.04,-.02,.36),cn=(1.,-.6,-.2),dn=(-.6,.4,1.),mf=(-.04,-.02,.36),cf=(-1.,-.6,-.2),df=(.6,.4,1.)),
 manda=K_({**pie,**baja},h=.93,pecho=(-14,0,0),cab=(4,2,0),mn=(-.02,.30,.62),cn=(1.,-.4,0),dn=(0,.4,1.),pn=(.20,.09,-.16),pf=(-.18,.09,.26),mf=(-.24,-.26,.06)),
)
def fig(n,p,ex='normal',alto=600,vuelta=None,man=None,**k):
  """Dibuja a `n`; `alto` son los píxeles de una persona de talla 1. Devuelve la imagen BGRA y dónde pisa y dónde está la cabeza."""
  q=dict(P[p]) if p in P else dict(Z[p]); q.update(k); 
  if vuelta is not None: q['vuelta']=vuelta
  llave=hashlib.md5(repr((n,p,ex,alto,man,sorted((a,str(b)) for a,b in q.items()))).encode()).hexdigest()[:16]; ruta=f'{CAJON}/{n}-{llave}.npz'
  if os.path.exists(ruta): z=np.load(ruta); return z['im'],tuple(z['a']),tuple(z['h'])
  A=K.pz(n,q); A['man']=man or (('guante','guante') if n=='perro' else ('palma','palma')); fem=Vv.C[n]['fem']; sc=alto/2.12*Vv.C[n]['talla']
  e,f=Vv.crea(n,A,ex,manos=A['man']); im,b=X.pinta(e,sc,fem=fem,det=max(.8,1.9*alto/1080),n=n); a=X.px(np.zeros(3),b,sc); h=X.px(f.H,b,sc)
  im=np.clip(im*255+.5,0,255).astype(np.uint8); np.savez_compressed(ruta,im=im,a=a,h=h); return im,a,h
