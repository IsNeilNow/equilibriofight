"""Gestos de la historia: el cuerpo habla con las manos y la boca se mueve con las palabras."""
import math, numpy as np
from repertorio import K, Z
Zs=np.zeros(3); sin,cos,tau=math.sin,math.cos,2*math.pi
MANOS=('palma','palma')
R0=K(h=.945,z=0,pel=(6,0,0),pecho=(10,-5,0),cab=(12,-6,0),mn=(.29,-.36,.08),cn=(1.,-.2,-.9),dn=(-.10,-1.,.45),fn=(.2,0,1.),mf=(-.26,-.36,.12),cf=(-1.,-.2,-.9),df=(.10,-1.,.45),ff=(-.2,0,1.),pn=(.16,.10,-.12),tn=(34,0),rn=(.4,.1,1.),pf=(-.15,.10,.15),tf=(-8,0),rf=(-.2,.1,1.),vuelta=14)
BAJOS=dict(rana=dict(h=.80,pn=(.30,.10,-.16),pf=(-.26,.10,.22),tn=(44,0),tf=(-18,0),pecho=(10,-14,0),mn=(.42,-.26,.14),mf=(-.40,-.26,.18)),tigre=dict(h=.88,pecho=(10,-20,0),mn=(.36,-.32,.16),mf=(-.34,-.32,.20)),mono=dict(h=.87,pecho=(8,-22,0),mn=(.34,-.30,.18),mf=(-.32,-.30,.22)),oso=dict(h=.92,pecho=(8,-14,0),mn=(.40,-.28,.12),mf=(-.38,-.28,.16)),panda=dict(h=.90,pecho=(8,-8,0),mn=(.40,-.26,.12),mf=(-.38,-.26,.16)),pulpo=dict(h=.93),perro=dict(h=.92,pecho=(10,-10,0),mn=(.36,-.30,.14),mf=(-.34,-.30,.18)))
def agrega(n,o,pz,suma):
  b=K(R0,**BAJOS.get(n,{})); fem=n in('gato','caballo','ajolote'); man=('guante','guante') if n=='perro' else MANOS; a=.82 if n in('panda','pulpo','rana') else 1.12 if n in('mono','ajolote','perro') else 1.   # cuánto manotea cada quien
  def P(**k):
    q=dict(b); q.update(k); r=pz(n,q); r['man']=man; return r
  def clip(nom,N,dur,fn,gesto,loop=1):
    f=[]
    for i in range(N):
      t=i/N if loop else i/(N-1); q=fn(t); e=gesto(t,i) if callable(gesto) else gesto; to=np.float64(q.pop('_to',(0,0,0))); p=P(**q); p['cola']=np.float64((14*sin(t*tau),8+8*cos(t*tau))); p['onda']=np.float64(t); f.append((t,p,e,to))
    o[nom]=dict(f=f,loop=loop,dur=dur)
  bo=lambda *v:(lambda t,i:v[i%len(v)])
  V=lambda x,y,z:(x,y,z)
  mn,mf=b['mn'],b['mf']; hd=.02 if fem else 0.
  # plática: una mano explica, la cabeza acompaña
  clip('habla',10,104,lambda t:dict(mn=V(.30+.05*sin(t*tau),-.06+.10*a*sin(t*tau*2),.34+.05*cos(t*tau)),cn=(1.,-.7,-.3),dn=(-.1,.45+.35*sin(t*tau*2),1.),fn=(-.2,1.,-.2),mf=(mf[0],mf[1]+.03*sin(t*tau),mf[2]+.02),pecho=(10+5*sin(t*tau),b['pecho'][1]+2*sin(t*tau*2),2*sin(t*tau)),cab=(12+7*sin(t*tau+.6),-6+4*sin(t*tau*2),5*sin(t*tau)),h=b['h']+.004*sin(t*tau*2)),bo('calma','calma@55','calma@20','calma@80','calma@10','calma@60','calma','calma@70','calma@30','calma@50'))
  # reclamo: el dedo por delante y todo el cuerpo detrás
  clip('habla-e',8,66,lambda t:dict(z=.05,mf=V(-.10,.13+.05*sin(t*tau*2),.50+.06*cos(t*tau*2)),cf=(-1.,-.6,.0),df=(.1,.1,1.),mn=V(.34,-.20+.04*sin(t*tau),.02),cn=(1.,-.1,-.8),dn=(-.3,-.4,.8),pecho=(-6+4*sin(t*tau),b['pecho'][1]-10+4*sin(t*tau*2),0),cab=(10,-12+5*sin(t*tau*2),4*sin(t*tau)),h=b['h']-.02),bo('enojo@80','enojo@30','enojo@100','enojo@45','enojo@75','enojo@20','enojo@95','enojo@50'))
  clip('habla-t',8,128,lambda t:dict(mn=(mn[0]-.03,mn[1]-.01,mn[2]+.03),mf=(mf[0]+.03,mf[1]-.01,mf[2]+.03),pecho=(8,b['pecho'][1]-13-1.5*sin(t*tau),0),cab=(4+3*sin(t*tau),-30+3*sin(t*tau),4),h=b['h']-.02-.004*sin(t*tau)),bo('triste','triste@35','triste@10','triste@50','triste','triste@30','triste@15','triste@45'))
  clip('habla-f',8,76,lambda t:dict(mn=V(.44,.06+.10*a*sin(t*tau*2),.22),cn=(1.,-.6,-.4),dn=(.4,.7,.6),fn=(-.2,.3,1.),mf=V(-.42,.04+.10*a*sin(t*tau*2+.7),.28),cf=(-1.,-.6,-.4),df=(-.4,.7,.6),ff=(.2,.3,1.),pecho=(12+4*sin(t*tau),b['pecho'][1]+6,0),cab=(12+4*sin(t*tau),2+4*sin(t*tau*2),6*sin(t*tau)),h=b['h']+.010*abs(sin(t*tau))),bo('alegre@70','alegre@30','alegre@90','alegre@40','alegre@60','alegre@20','alegre@80','alegre@50'))
  # carcajada: mano a la panza y los hombros brincan
  clip('rie',8,52,lambda t:dict(mn=V(.13,-.15+.02*sin(t*tau*2),.27),cn=(1.,-.3,-.2),dn=(-1.,-.1,.3),mf=V(-.36,-.16,.20) if not fem else V(-.04,.22,.25),cf=(-1.,-.4,-.4),df=(-.2,-.3,1.) if not fem else (.5,.8,.3),pecho=(10,b['pecho'][1]+15+4*sin(t*tau*2),3*sin(t*tau)),pel=(6,6,0),cab=(12,16+6*sin(t*tau*2),4),h=b['h']-.012+.012*sin(t*tau*2)),bo('risa@95','risa@60','risa@100','risa@70','risa@90','risa@55','risa@100','risa@65'))
  # susto de historieta: brinco, brazos arriba y se queda tieso
  clip('sorpresa',8,46,lambda t:(lambda u_,s:dict(z=-.10*u_,mn=V(.30+.12*u_,mn[1]+(.56-mn[1])*u_,.16),cn=(1.,.1*u_-.3,-.3),dn=(.35*u_,.4+.6*u_,.4),fn=(0,.2,1.),mf=V(-.28-.12*u_,mf[1]+(.52-mf[1])*u_,.20),cf=(-1.,.1*u_-.3,-.3),df=(-.35*u_,.4+.6*u_,.4),ff=(0,.2,1.),pecho=(10,b['pecho'][1]+20*u_,3*s),pel=(6,8*u_,0),cab=(12,8*u_,4*s),pn=(b['pn'][0]+.05*u_,b['pn'][1],b['pn'][2]-.05*u_),h=b['h']-.03*u_,_to=(0,.16*max(0,sin(min(1,t*1.6)*math.pi)),0)))(min(1,t*2.6),sin(t*40)*max(0,t-.4)),lambda t,i:'sorpresa@90' if i<5 else 'sorpresa@50',0)
  clip('piensa',8,132,lambda t:dict(mn=V(.05,.185+.008*sin(t*tau*2),.27),cn=(.9,-1.,.2),dn=(-.45,.9,-.1),fn=(0,.1,-1.),mf=V(.04,-.06,.24),cf=(-1.,-.5,.1),df=(1.,.1,.2),ff=(0,1.,.2),pecho=(10+2*sin(t*tau),b['pecho'][1]-2,3),cab=(16+6*sin(t*tau),3+3*sin(t*tau),9+3*sin(t*tau))),bo('duda','duda@20','duda','duda@35','duda','duda@25','duda@10','duda@30'))
  # vergüenza: mano a la nuca
  clip('pena',8,96,lambda t:dict(mn=V(.20,.36+.02*sin(t*tau*2),-.06),cn=(1.,.5,-.2),dn=(-.8,.35,-.4),fn=(0,-.4,-1.),mf=(mf[0]+.02,mf[1],mf[2]+.02),pecho=(12,b['pecho'][1]-4,-4),cab=(20+4*sin(t*tau),-14,10),h=b['h']-.01),bo('pena@25','pena','pena@50','pena@10','pena@40','pena','pena@55','pena@20'))
  # enamorado: manos juntas y se mece
  clip('amor',8,112,lambda t:dict(mn=V(.05,.06+.012*sin(t*tau),.27),cn=(1.,-.8,-.1),dn=(-.35,1.,.2),fn=(1.,0,.2),mf=V(-.05,.06+.012*sin(t*tau),.28),cf=(-1.,-.8,-.1),df=(.35,1.,.2),ff=(-1.,0,.2),pel=(6,0,5*sin(t*tau)),pecho=(12,b['pecho'][1]+4,-6*sin(t*tau)),cab=(12,6,-12*sin(t*tau)),h=b['h']+.012*abs(sin(t*tau))),bo('amor','amor@20','amor','amor@45','amor@15','amor','amor@30','amor@10'))
  # brazos cruzados y el pie contando el tiempo
  clip('harto',6,58,lambda t:dict(mn=V(-.03,-.02,.27),cn=(1.,-.5,.0),dn=(-1.,.15,.0),fn=(0,1.,.2),mf=V(.05,.05,.24),cf=(-1.,-.5,.0),df=(1.,.2,-.1),ff=(0,1.,.2),pecho=(6,b['pecho'][1]+4,0),cab=(16,-3,7),tf=(b['tf'][0],10+12*max(0,sin(t*tau)))),bo('harto','harto@20','harto','harto@35','harto','harto@15'))
  clip('llora',8,60,lambda t:dict(mn=V(.30,-.24+.06*sin(t*tau*2),.18),dn=(.3,-.4,.8),mf=V(-.28,-.24-.06*sin(t*tau*2),.22),df=(-.3,-.4,.8),pecho=(12,b['pecho'][1]+10,3*sin(t*tau*2)),cab=(16,24+4*sin(t*tau*2),5*sin(t*tau)),h=b['h']-.02+.006*sin(t*tau*2)),bo('llora@100','llora@70','llora@95','llora@60','llora@100','llora@75','llora@90','llora@55'))
  clip('presume',8,98,lambda t:dict(mn=V(.27,-.17,.02),cn=(1.,.1,-.2),dn=(-.9,-.2,.2),fn=(0,-.3,1.),mf=V(-.10,.05,.30),cf=(-1.,-.5,.1),df=(.5,.8,.4),ff=(0,.3,-1.),pel=(0,4,-5 if fem else 0),pecho=(14+3*sin(t*tau),b['pecho'][1]+12+2*sin(t*tau),4 if fem else 0),cab=(14,9+3*sin(t*tau),-6)),bo('orgullo','orgullo@35','orgullo','picaro@50','picaro@20','picaro@60','orgullo@30','orgullo'))
  # caída de historieta: se va de espaldas con las patas al aire
  g=lambda t:min(1,t/.42)
  def zas(t):
    u_=g(t); s=sin(t*46)*(t>.45); q=dict(vuelta=14-52*u_,h=b['h']*(1-u_)+.20*u_,z=-.30*u_,pel=(6,86*u_,0),pecho=(12,74*u_+b['pecho'][1]*(1-u_),0),cab=(20,52*u_,14*u_),mn=V(.46,.10+.10*u_,.10+.05*s),cn=(1.,-.2,-.4),dn=(.6,.5,.4),mf=V(-.44,.12+.10*u_,.14-.05*s),cf=(-1.,-.2,-.4),df=(-.6,.5,.4),_to=(0,.22*sin(min(1,t/.42)*math.pi),0))
    q.update(pn=V(b['pn'][0]*(1-u_)+.10*u_,b['pn'][1]*(1-u_)+(.74+.06*s)*u_,b['pn'][2]*(1-u_)+.04*u_),rn=(.15,.3*u_+.1,1.),tn=(20*(1-u_),46*u_),pf=V(b['pf'][0]*(1-u_)-.09*u_,b['pf'][1]*(1-u_)+(.66-.06*s)*u_,b['pf'][2]*(1-u_)+.20*u_),rf=(-.12,.3*u_+.1,1.),tf=(-8*(1-u_),46*u_)); return q
  clip('zukon',10,62,zas,lambda t,i:'sorpresa@80' if i<4 else 'tonto@50',0)
