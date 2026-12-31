"""Coreografía: guardia, andares y todos los golpes de cada luchador según su arte marcial. De aquí salen los dibujos."""
import os
import json, math, numpy as np
from repertorio import Z, K, B, AG
import vivos as Vv, habla
from movimiento import mezcla
C=Vv.C
MAN=dict(gato=('puno','puno'),caballo=('puno','palma'),ajolote=('palma','palma'),perro=('guante','guante'),cuervo=('puno','puno'),panda=('palma','palma'),oso=('palma','palma'),mono=('puno','palma'),tigre=('palma','palma'),pulpo=('palma','palma'),rana=('palma','palma'))
PALMAS={'palma0','palma','doble0','doble','garra0','garra','garra2','garraarriba0','garraarriba','lanza0','lanza','agarre0','agarre','carga_alto','azota','estrella','compas0','compas','compas2','pisoton0','pisoton','suple1','suple2','suple3','abrazo','abrazo2','shiko0','shiko','pisa0','pisa','tachiai0','tachiai','tsu1','tsu2','lengua0','lengua','lengua2','sal0','sal','panzasuelo','ranasalto','patadaestrella','lentes','clinch','clinchR','picada','tope','dropkick','tijera','lazo0','lazo'}
PUNOS={'jab0','jab','cruzado0','cruzado','cruzado2','gancho0','gancho','gancho2','derecha0','derecha','derecha2','upper','upper2','carga','mazo0','mazo','mazo2','bajo0','bajo1','reves0','reves','aireP'}
G={}
G['gato']=K(h=.925,z=.0,pel=(-16,2,7),pecho=(4,-6,-5),cab=(8,-9,3),mn=(.15,.13,.25),cn=(.7,-1.,-.3),dn=(-.35,.9,.5),mf=(-.17,.06,.40),cf=(-.6,-1.,.1),df=(.1,.55,.9),pn=(.15,.14,-.22),tn=(40,-26),rn=(.45,.1,.9),pf=(-.14,.13,.24),tf=(-2,-22),rf=(-.2,.1,1.),vuelta=-4)
G['caballo']=K(h=.86,z=-.10,pel=(-10,3,-7),pecho=(8,2,5),cab=(6,-6,-2),mn=(.34,-.02,-.04),cn=(1.,-.5,-.8),dn=(.2,-.5,.6),mf=(-.15,.20,.50),cf=(-.4,-1.,.2),df=(.0,1.,.35),ff=(0,.2,-1.),pn=(.20,.10,-.20),tn=(40,0),rn=(.6,.2,.9),pf=(-.15,.15,.30),tf=(-4,-34),rf=(-.15,.3,1.),vuelta=-6)
G['ajolote']=K(h=.80,z=.0,pel=(2,-8,7),pecho=(14,-14,-6),cab=(4,-8,3),mn=(.40,.04,.22),cn=(1.,-.6,-.4),dn=(.05,.9,.7),fn=(0,.45,-1.),mf=(-.30,.24,.34),cf=(-1.,-.6,.0),df=(.1,1.,.45),ff=(0,.35,-1.),pn=(.27,.10,-.24),tn=(34,0),pf=(-.22,.10,.28),tf=(-8,0))
G['perro']=K(h=.885,pel=(4,-5,0),pecho=(16,-22,0),pf=(-.20,.11,.33),pn=(.27,.13,-.29),tn=(30,-22))
G['cuervo']=K(h=.93,z=-.02,pel=(4,0,0),pecho=(14,-10,0),cab=(2,-12,0),mn=(.14,.24,.29),cn=(.9,-.8,.2),dn=(-.3,.8,.55),mf=(-.16,.28,.42),cf=(-.9,-.8,.2),df=(.1,.85,.5),pn=(.22,.11,-.24),tn=(34,-8),pf=(-.16,.16,.22),tf=(-4,-36),rf=(-.2,.3,1.))
G['panda']=K(h=.73,z=-.03,pel=(4,-2,0),pecho=(14,-10,0),cab=(2,-6,0),mn=(.18,-.14,.34),cn=(1.,-.3,-.3),dn=(-.5,.1,1.),fn=(0,1.,-.1),mf=(-.17,.14,.54),cf=(-.8,-1.,.0),df=(.05,1.,.35),ff=(0,.25,-1.),pn=(.34,.10,-.28),rn=(.8,.2,.8),tn=(40,0),pf=(-.26,.10,.34),rf=(-.4,.3,1.),tf=(-6,0))
G['oso']=K(h=.79,z=.0,pel=(4,-14,0),pecho=(12,-42,0),cab=(2,-6,0),mn=(.24,-.08,.46),cn=(1.,-.5,-.3),dn=(-.15,.35,1.),fn=(.2,.9,-.5),mf=(-.24,.06,.56),cf=(-1.,-.5,-.1),df=(.15,.45,1.),ff=(-.2,.9,-.5),pn=(.32,.10,-.30),rn=(.7,.2,.8),tn=(34,0),pf=(-.26,.10,.32),tf=(-8,0))
G['mono']=K(h=.72,z=-.02,x=.0,pel=(-6,-14,-4),pecho=(-16,-34,6),cab=(4,-8,-4),mn=(-.06,.16,.40),cn=(.8,-.6,.4),dn=(-.8,.5,.3),mf=(-.34,-.10,-.04),cf=(-1.,-.3,-.5),df=(-.3,-.1,.8),pn=(.24,.17,-.58),rn=(.2,-.3,1.),tn=(6,-46),pf=(-.20,.10,.22),rf=(-.3,.4,1.),tf=(-6,0))
G['tigre']=K(h=.60,z=-.02,pel=(4,-24,0),pecho=(18,-50,0),cab=(2,-2,0),mn=(.26,-.26,.40),cn=(1.,.0,-.5),dn=(-.1,-.1,1.),fn=(0,1.,.0),mf=(-.26,.14,.50),cf=(-1.,-.3,-.1),df=(.1,.55,.9),ff=(0,.6,-.8),pn=(.38,.10,-.30),rn=(.9,.3,.7),tn=(40,0),pf=(-.27,.10,.36),rf=(-.5,.5,1.),tf=(-8,0))
G['pulpo']=K(h=.86,z=-.02,pel=(4,0,0),pecho=(14,-6,0),cab=(2,-6,0),mn=(.14,-.04,.36),cn=(1.,-.6,-.3),dn=(-.3,.4,1.),fn=(0,.8,-.6),mf=(-.15,.12,.54),cf=(-.8,-.9,.0),df=(.1,.6,.9),ff=(0,.6,-.8),pn=(.25,.10,-.28),tn=(38,0),pf=(-.19,.10,.30),tf=(-4,0))
G['rana']=K(h=.60,z=-.02,pel=(4,-16,0),pecho=(12,-34,0),cab=(2,4,0),mn=(.30,-.10,.46),cn=(1.,-.2,-.4),dn=(-.1,.6,1.),fn=(0,.5,-1.),mf=(-.26,.10,.54),cf=(-1.,-.3,-.1),df=(.1,.8,.8),ff=(0,.4,-1.),pn=(.44,.10,-.22),rn=(1.,.2,.7),tn=(46,0),pf=(-.36,.10,.34),rf=(-.8,.4,1.),tf=(-18,0))
# ---------- guardia de cada arte marcial: alta, alta con el golpe encima, baja y baja con el golpe
CUB={}
def cub_(n,mn,cn,dn,mf,cf,df,fn=(0,1.,-.2),ff=(0,1.,-.2),**k):
  br=dict(mn=mn,cn=cn,dn=dn,fn=fn,mf=mf,cf=cf,df=df,ff=ff); g=G[n]; a=K(g,**{**dict(pecho=(float(g['pecho'][0])*.6+4,-16,0),cab=(4,-17,0)),**k,**br}); at=lambda v,y,z:(v[0],v[1]+y,v[2]+z)
  b=K(a,h=a['h']-.03,z=a.get('z',0)-.09,pecho=(a['pecho'][0],a['pecho'][1]+9,0),cab=(4,-24,0),mn=at(mn,-.01,-.05),mf=at(mf,-.01,-.05))
  c=K(AG,h=min(.54,g['h']),pecho=(12,-34,0),cab=(2,-20,0),mn=at(mn,-.05,.02),cn=cn,dn=dn,fn=fn,mf=at(mf,-.07,.02),cf=cf,df=df,ff=ff); d=K(c,h=c['h']-.02,z=c.get('z',0)-.07,pecho=(12,-27,0),cab=(2,-26,0))
  CUB[n]=dict(cubre=a,cubre2=b,cubrebajo=c,cubrebajo2=d)
cub_('gato',(.12,.24,.40),(.5,-1.,.1),(-.12,1.,.1),(-.14,.03,.48),(-.8,-.8,.1),(1.,.18,.25))                                   # taekwondo: antebrazo alto y antebrazo cruzado
cub_('cuervo',(.24,.27,.36),(.6,-1.,.2),(-.12,1.,.1),(-.22,.29,.42),(-.6,-1.,.3),(.12,1.,.1),h=.95,pn=(.06,.10,-.10),tn=(30,0),rn=(.4,.1,1.),pf=(-.14,.50,.30),rf=(-.3,.7,1.),tf=(-6,-38))      # muay thai: tibia arriba y brazos altos
cub_('panda',(.14,-.02,.52),(1.,-.25,-.1),(-1.,.10,.15),(-.10,.20,.54),(-1.,-.25,.0),(1.,.12,.1),fn=(0,.2,-1.),ff=(0,.2,-1.))      # tai chi: los dos brazos redondos
cub_('caballo',(.02,.04,.44),(1.,-.6,.0),(-.7,.7,.2),(-.12,.27,.50),(-.4,-1.,.2),(.0,1.,.08),ff=(0,.2,-1.))                      # puño largo: brazo parado y palma de apoyo
cub_('perro',(.15,.26,.36),(.45,-1.,.2),(-.10,1.,.12),(-.15,.27,.40),(-.45,-1.,.2),(.10,1.,.12),pecho=(10,-24,0),cab=(3,-26,0))      # boxeo: guantes pegados a la cara
cub_('oso',(.24,.10,.50),(1.,-.7,.1),(-.35,.75,.6),(-.22,.18,.54),(-1.,-.7,.1),(.35,.75,.6),fn=(0,.3,1.),ff=(0,.3,1.),pecho=(8,-34,0),cab=(2,-20,0))      # grecorromana: marco de antebrazos y cabeza escondida
cub_('mono',(-.06,.24,.44),(1.,-.25,.2),(-1.,.30,.1),(-.20,.02,.46),(-1.,-.7,.2),(.6,.5,.5),pecho=(4,-28,0),cab=(4,-14,0),h=.74,pn=(.28,.10,-.40),tn=(34,-10),rn=(.6,.2,.9),pf=(-.22,.10,.24),tf=(-6,0),rf=(-.4,.3,1.))      # capoeira: antebrazo delante de la cara
cub_('tigre',(.20,.04,.52),(1.,-.6,.0),(-.4,.8,.45),(-.12,.26,.50),(-1.,-.6,.1),(.25,1.,.25),fn=(0,.2,1.),ff=(0,.2,1.),pecho=(12,-40,0),cab=(2,-16,0))      # silat: garras escalonadas
cub_('ajolote',(-.05,.20,.42),(1.,-.7,.2),(-.55,.85,.1),(.05,.13,.50),(-1.,-.7,.2),(.55,.85,.1),pecho=(6,-14,0),cab=(4,-14,0))      # lucha libre: antebrazos en cruz
cub_('rana',(.20,.10,.56),(1.,-.6,-.1),(-.05,.95,.35),(-.18,.18,.60),(-1.,-.6,-.1),(.05,.95,.35),fn=(0,.1,1.),ff=(0,.1,1.),pecho=(8,-30,0),cab=(2,2,0))      # sumo: palmas al frente, codos cerrados
cub_('pulpo',(.16,.00,.52),(1.,-.6,.0),(-.2,.7,.7),(-.12,.20,.58),(-1.,-.6,.0),(.2,.9,.4),fn=(0,.3,1.),ff=(0,.3,1.))      # jiu-jitsu: manos listas para sujetar
EST=dict(rana=(-.05,-6),gato=(.012,4),caballo=(.008,4),ajolote=(-.01,0),perro=(0,0),cuervo=(.008,3),panda=(-.03,3),oso=(-.02,-5),mono=(-.04,-5),tigre=(-.07,-9),pulpo=(.005,5))
num=lambda P:{k:v for k,v in P.items() if k!='man'}
def adapta(n,P,est=True):
  """Ajusta una postura a los huesos y al estilo de un luchador."""
  c=C[n]; P={**{k:np.float64(v) for k,v in B.items()},**{k:np.float64(v) for k,v in Vv.EXTRA.items()},**{k:np.float64(v) for k,v in num(P).items()}}; cl=(c['muslo']+c['pierna'])/.855; ca=(c['brazo']+c['ante'])/.612; ho=max(.80,c['hom']/.306); cd=max(.86,c['cad']/.117)
  h=float(P['h']); up=h>.42; dh,dp=EST[n] if est else (0,0)
  if up and abs(P['pecho'][1])<44 and min(P['pn'][1],P['pf'][1])<.22: h+=dh*(1 if max(P['pn'][1],P['pf'][1])<.3 else .4); P['pecho']=P['pecho']+np.float64((0,dp,0))
  P['h']=np.float64(.10+(h-.10)*cl if up else h*(c['an']/1.40)**.6)
  for k in('mn','mf'): P[k]=P[k]*np.float64((ho,ca,ca))
  for k in('pn','pf'): v=P[k]; P[k]=np.float64((v[0]*cd,.10+(v[1]-.10)*cl,v[2]*cl))
  P['z']=P['z']*cl; P['cabo']=P['cabo']*1.; return P
# ---------- técnicas: (momento 0–3, postura, gesto, colocación)
def k_(t,p,e='normal',**to): return (t,p,e,to)
S={}
S['jab']=[k_(.5,'jab0'),k_(1,'jab','fuerza'),k_(2,'jab','fuerza')]
S['cruzado']=[k_(.5,'cruzado0'),k_(1,'cruzado','grito'),k_(2,'cruzado2','fuerza')]
S['gancho']=[k_(.5,'gancho0'),k_(1,'gancho','grito'),k_(2,'gancho2','fuerza')]
S['derecha']=[k_(.5,'derecha0'),k_(1,'derecha','grito'),k_(2,'derecha2','fuerza')]
S['upper']=[k_(.6,'carga'),k_(1,'upper','grito'),k_(1.8,'upper2','grito'),k_(2.3,'upper2','fuerza')]
S['upperalto']=[k_(.6,'carga'),k_(1,'upper','grito'),k_(1.8,'upper2','grito',y=.30),k_(2.3,'caidaaire','fuerza',y=.12)]
S['mazo']=[k_(.6,'mazo0','fuerza'),k_(1,'mazo','grito'),k_(2,'mazo2','fuerza')]
S['bajo']=[k_(.0,'agachado'),k_(.5,'bajo0'),k_(1,'bajo1','fuerza'),k_(2,'bajo1','fuerza'),k_(3,'agachado')]
S['reves']=[k_(.45,'reves0'),k_(1,'reves','grito'),k_(2,'reves','fuerza')]
S['revesgiro']=[k_(.35,'reves0'),k_(.7,('reves0',-170),'fuerza'),k_(1,('reves',-360),'grito'),k_(2,('reves',-360),'fuerza'),k_(3,'G-360')]
S['codo']=[k_(.5,'codo0'),k_(1,'codo','grito'),k_(2,'codo2','fuerza')]
S['codoarriba']=[k_(.6,'codoarriba0'),k_(1,'codoarriba','grito'),k_(2,'codoarriba','fuerza')]
S['codogiro']=[k_(.35,'codo0'),k_(.7,('codo0',-170),'fuerza'),k_(1,('codo',-360),'grito'),k_(2,('codo2',-360),'fuerza'),k_(3,'G-360')]
S['palma']=[k_(.55,'palma0'),k_(1,'palma','grito'),k_(2,'palma','fuerza')]
S['doble']=[k_(.6,'doble0'),k_(1,'doble','grito'),k_(2,'doble','fuerza')]
S['cabeza']=[k_(.6,'cabeza0'),k_(1,'cabeza','grito'),k_(2,'cabeza','fuerza')]
S['hombro']=[k_(.6,'hombro0'),k_(1,'hombro','grito'),k_(2,'hombro','grito')]
S['antebrazo']=[k_(.5,'derecha0'),k_(1,'antebrazo','grito'),k_(2,'antebrazo2','fuerza')]
S['garra']=[k_(.55,'garra0','fuerza'),k_(1,'garra','grito'),k_(1.7,'garra2','grito'),k_(2.2,'garra2','fuerza')]
S['garraarriba']=[k_(.6,'garraarriba0'),k_(1,'garraarriba','grito'),k_(2.1,'garraarriba','fuerza')]
S['lazo']=[k_(.6,'lazo0'),k_(1,'lazo','grito'),k_(2,'antebrazo2','fuerza')]
S['rodilla']=[k_(.5,'rodilla0'),k_(1,'rodilla','grito'),k_(2,'rodilla','fuerza')]
S['baja']=[k_(.5,'baja0'),k_(1,'baja','fuerza'),k_(2,'baja','fuerza'),k_(2.4,'camara')]
S['frontal']=[k_(.6,'camara'),k_(1,'frontal','grito'),k_(2,'frontal','fuerza'),k_(2.4,'camara')]
S['circular']=[k_(.55,'circular0'),k_(1,'circular','grito'),k_(1.8,'circular2','fuerza'),k_(2.4,'camara')]
S['alta']=[k_(.55,'circular0'),k_(1,'alta','grito'),k_(2,'alta','fuerza'),k_(2.4,'camara')]
S['lateral']=[k_(.6,'lateral0'),k_(1,'lateral','grito'),k_(2,'lateral','fuerza'),k_(2.4,'lateral0')]
S['coz']=[k_(.35,('G',-80)),k_(.65,'coz0'),k_(1,'coz','grito'),k_(2,'coz','fuerza'),k_(2.4,('coz0',-250)),k_(3,'G-360')]
S['girada']=[k_(.3,('G',-90)),k_(.6,('circular0',-210),'fuerza',y=.06),k_(1,('alta',-382),'grito',y=.10),k_(1.8,('circular2',-400),'fuerza',y=.06),k_(2.4,('camara',-376)),k_(3,'G-360')]
S['hacha']=[k_(.35,'camara'),k_(.75,'hacha0','fuerza'),k_(1,'hacha','grito'),k_(1.6,'hacha2','fuerza'),k_(2.2,'hacha2','fuerza')]
S['rasa']=[k_(0,'agachado'),k_(1,'rasa','fuerza'),k_(2,'rasa','fuerza'),k_(3,'agachado')]
S['barrida']=[k_(0,'agachado'),k_(.4,('barrida0',-120)),k_(.7,('barrida0',-220)),k_(1,('barrida',-380),'fuerza'),k_(1.8,('barrida2',-380),'fuerza'),k_(2.3,('barrida0',-430)),k_(3,('agachado',-360))]
S['aireP']=[k_(0,'salto'),k_(1,'aireP','grito'),k_(2,'aireP','fuerza'),k_(3,'caidaaire')]
S['aireG']=[k_(0,'salto'),k_(.6,('garraaire0',0)),k_(1,'garraaire','grito'),k_(2,'garraaire','fuerza'),k_(3,'caidaaire')]
S['aireK']=[k_(0,'salto'),k_(1,'aireK','grito'),k_(2,'aireK','fuerza'),k_(3,'caidaaire')]
S['aireV']=[k_(0,'salto'),k_(1,'volada','grito'),k_(2,'volada','fuerza'),k_(3,'caidaaire')]
S['aireR']=[k_(0,'salto'),k_(1,'rodillaaire','grito'),k_(2,'rodillaaire','fuerza'),k_(3,'caidaaire')]
S['aireT']=[k_(0,'salto'),k_(1,'tope','grito',rot=-14),k_(2,'tope','grito',rot=-22),k_(3,'caidaaire')]
S['airePl']=[k_(0,'salto'),k_(1,'picada','grito',rot=-18),k_(2,'picada','grito',rot=-26),k_(3,'caidaaire')]
S['volada']=[k_(.5,'rodillaaire0'),k_(1,'volada','grito',y=.40),k_(1.9,'volada','fuerza',y=.30),k_(2.4,'caidaaire','normal',y=.10),k_(2.6,'agachado')]
S['rodillaaire']=[k_(.5,'rodillaaire0'),k_(1,'rodillaaire','grito',y=.36),k_(1.9,'rodillaaire','fuerza',y=.28),k_(2.4,'caidaaire','normal',y=.06),k_(2.6,'agachado')]
def ciclon(v,pose='alta',y=.42):
  r=[k_(.55,'agachado')]; n=v*4
  for i in range(n+1): r.append(k_(1+i/n,((pose if i%2==0 else 'circular2'),-20-90*i),'grito',y=y*(1-.25*abs(i/n*2-1))))
  a=-360*v; return r+[k_(2.4,('caidaaire',a),'fuerza',y=.10),k_(3,'G%d'%a)]
S['ciclon2']=ciclon(2); S['ciclon3']=ciclon(3); S['ciclon6']=ciclon(6)
S['voltereta']=[k_(.6,'rodillaaire0'),k_(1,'alta','grito',y=.45,rot=50),k_(1.35,'salto','grito',y=.95,rot=150),k_(1.7,'bola','fuerza',y=1.0,rot=240),k_(2,'bola','fuerza',y=.8,rot=300),k_(2.4,'caidaaire','normal',y=.35,rot=360),k_(2.7,'agachado','normal',rot=360)]
S['lanza']=[k_(.7,'lanza0','fuerza'),k_(1,'lanza','grito'),k_(2.2,'lanza','grito')]
S['parry']=[k_(1,'cubre','serio'),k_(1.4,'manga1','serio'),k_(1.7,'manga2','serio'),k_(2,'cubre','serio')]
S['pisoton']=[k_(.6,'pisoton0','fuerza'),k_(1,'pisoton','grito'),k_(2.2,'pisoton','grito')]
S['azote']=[k_(.6,'latigo0'),k_(1,'latigo','grito'),k_(2,'latigo2','fuerza')]
S['agarreF']=[k_(.6,'agarre0'),k_(1,'agarre','grito'),k_(1.35,'agarre','fuerza'),k_(1.6,'carga_alto','grito'),k_(1.85,'azota','grito'),k_(2.4,'azota','fuerza')]
S['agarreB']=[k_(.6,'agarre0'),k_(1,'agarre','grito'),k_(1.35,'jalon','fuerza'),k_(1.6,('carga_alto',-90),'grito'),k_(1.85,('azota',-180),'grito'),k_(2.4,('azota',-180),'fuerza'),k_(3,'G-360')]
S['suple']=[k_(.6,'agarre0'),k_(1,'agarre','grito'),k_(1.25,'suple1','fuerza'),k_(1.55,'suple2','grito'),k_(1.8,'suple3','grito'),k_(2.2,'suple3','fuerza'),k_(2.6,'levanta1')]
S['abrazo']=[k_(.6,'agarre0'),k_(1,'agarre','grito'),k_(1.2,'abrazo','fuerza'),k_(1.4,'abrazo2','grito'),k_(1.55,'abrazo','fuerza'),k_(1.7,'abrazo2','grito'),k_(1.85,'azota','grito'),k_(2.3,'azota','fuerza')]
S['muerde']=[k_(.6,'agarre0'),k_(1,'agarre','grito'),k_(1.25,'muerde','grito'),k_(1.5,('muerde2'),'serio'),k_(1.7,'muerde','grito'),k_(1.9,'muerde2','serio'),k_(2.2,'jalon','grito')]
S['clinch']=[k_(.6,'agarre0'),k_(1,'clinch','fuerza')]+[k_(1.15+.15*i,('clinchR' if i%2==0 else 'clinch'),'grito' if i%2==0 else 'fuerza') for i in range(6)]+[k_(2.2,'codo2','fuerza')]
S['estrella']=[k_(.4,'compas0m'),k_(.7,'estrella','fuerza',rot=-60,y=.02),k_(1,'estrella','grito',rot=-130,y=.10),k_(1.4,'estrella','grito',rot=-200,y=.10),k_(1.9,'estrella','fuerza',rot=-290,y=.04),k_(2.4,'agachado','normal',rot=-360)]
S['compas']=[k_(.35,'compas0'),k_(.7,('compas',-110),'fuerza'),k_(1,'compas','grito'),k_(1.8,'compas2','grito'),k_(2.3,('compas0',-300)),k_(3,'G-360')]
S['bananeira']=[k_(.55,'compas0m'),k_(1,'patadaabajo','grito',rot=-168,y=.16),k_(1.5,'estrella','fuerza',rot=-180,y=.12),k_(2,'patadaabajo','grito',rot=-174,y=.16),k_(2.5,'agachado','normal',rot=-360)]
S['armada']=S['girada']
S['tijera']=[k_(.5,'rodillaaire0'),k_(1,'tijera','grito',y=.14),k_(1.6,'tijera','grito',y=.05),k_(2,('tijera2'),'fuerza',y=-.12),k_(2.6,'levanta1')]
S['pounce']=[k_(.6,'garraarriba0'),k_(1,'garraaire','grito',y=.35),k_(1.7,'garraaire','grito',y=.26),k_(2.1,'garra2','fuerza')]
S['tope']=[k_(.55,'rodillaaire0'),k_(1,'tope','grito',y=.34),k_(2,'tope','grito',y=.16,rot=-10),k_(2.4,'levanta')]
S['dropkick']=[k_(.5,'rodillaaire0'),k_(1,'dropkick','grito',y=.34),k_(1.9,'dropkick','fuerza',y=.16),k_(2.2,'caido','normal'),k_(2.6,'levanta1')]
S['tornillo']=[k_(.5,'rodillaaire0')]+[k_(1+i/8,('tope#',45*i),'grito',y=.52-.02*i) for i in range(9)]+[k_(2.4,'levanta')]
S['huraca']=[k_(.5,'rodillaaire0'),k_(1,'huraca','grito',y=.54),k_(1.3,'huraca','fuerza',y=.60,rot=40),k_(1.6,'huraca','grito',y=.62,rot=150),k_(1.85,'bola','fuerza',y=.40,rot=260),k_(2.2,'agachado','normal',rot=360)]
S['seoi']=[k_(.6,'agarre0'),k_(1,'agarre','fuerza'),k_(1.3,('jalon',-150),'fuerza'),k_(1.6,('azota',-190),'grito'),k_(2.3,('azota',-190),'fuerza'),k_(3,'G-360')]
def rafaga(P,n,e='grito',ini=None,**to):
  """Alterna las posturas de P mientras dura el golpe."""
  r=[k_(.55,ini or 'jab0')]; return r+[k_(1+i/n,P[i%len(P)],e,**to) for i in range(n)]+[k_(2.05,P[(n-1)%len(P)],'fuerza')]
# posturas sueltas que faltan
Z['garraaire0']=K(Z['salto'],pecho=(10,10,0),cab=(4,-6,0),mn=(.26,.50,.04),mf=(-.24,.52,.12),dn=(0,.8,.5),df=(0,.8,.5),fn=(0,.3,-1.),ff=(0,.3,-1.))
Z['garraaire']=K(h=1.02,z=.02,pel=(-6,-48,0),pecho=(-6,-58,0),cab=(2,-20,0),mn=(.16,.10,.62),cn=(1.,-.2,0),dn=(-.1,-.1,1.),fn=(0,1.,.1),mf=(-.18,.14,.64),cf=(-1.,-.2,0),df=(.1,-.1,1.),ff=(0,1.,.1),pn=(.18,.66,-.56),rn=(.4,-.3,1.),tn=(4,-60),pf=(-.17,.74,-.30),rf=(-.4,.2,1.),tf=(-2,-60),vuelta=-22)
Z['manga1']=K(Z['cubre'],h=.80,pecho=(30,-14,0),mn=(.20,-.16,.40),dn=(.2,.6,.8),mf=(-.10,.26,.46),df=(0,1.,.3),fn=(0,.3,-1.),ff=(0,.3,-1.))
Z['manga2']=K(Z['cubre'],h=.80,pecho=(-8,-14,0),mn=(.12,.24,.44),dn=(0,1.,.3),mf=(-.24,-.14,.40),df=(-.2,.6,.8),fn=(0,.3,-1.),ff=(0,.3,-1.))
Z['muerde2']=K(Z['muerde'],pecho=(0,-46,8),cab=(14,-14,16),cabo=(.02,.02,.06))
Z['tijera2']=K(Z['tijera'],pel=(-70,64,60),pecho=(-50,58,40),pn=(-.10,1.10,.86),pf=(.02,.62,.84))
Z['huraca']=K(h=1.0,z=-.05,pel=(-16,60,0),pecho=(-10,40,0),cab=(2,0,0),mn=(.40,.10,-.10),cn=(1.,.1,-.5),dn=(.6,.3,-.2),mf=(-.38,.14,.0),cf=(-1.,.1,-.5),df=(-.6,.3,-.2),pn=(.17,1.24,.66),rn=(.8,1.,.0),tn=(-30,40),pf=(-.17,1.26,.66),rf=(-.8,1.,.0),tf=(30,40),vuelta=-20)
Z['patadaabajo']=K(Z['alta'],h=.96,pel=(-40,20,10),pecho=(-30,6,6),cab=(-20,-10,0),mn=(.24,.58,.10),cn=(1.,.3,0),dn=(.1,1.,0),mf=(-.24,.58,.10),cf=(-1.,.3,0),df=(-.1,1.,0),fn=(0,0,-1.),ff=(0,0,-1.),pn=(.02,.80,-.86),rn=(.1,-.4,-.6),tn=(0,-60),pf=(-.10,.22,.16),tf=(0,-60),vuelta=10)
Z['compas0m']=K(Z['compas0'],vuelta=-40,pecho=(-20,-60,-6),cab=(0,-20,0),pel=(-6,-30,0))
Z['latigo0']=K(Z['palma0'],lanza=0.,h=.86,mn=(.30,.30,-.10),dn=(.2,.9,-.2)); Z['latigo']=K(Z['doble'],lanza=1.,h=.84,mn=(.26,.10,.52),mf=(-.28,.14,.56)); Z['latigo2']=K(Z['latigo'],lanza=.85,h=.82,pecho=(-10,-34,0),onda=.4)
# ---------- golpes de cada quien
R={}
R['gato']=dict(lp='jab',hp='cruzado',lk='frontal',hk='alta',fhp='mazo',bhp='revesgiro',fhk='hacha',bhk='coz',dlp='bajo',dhp='upperalto',dlk='rasa',dhk='barrida',ap='aireP',ak='aireV')
R['gato'].update({'throw-f':'agarreF','throw-b':'agarreB','end1':rafaga(['circular','alta'],2,ini='circular0'),'end2':'girada','end3':'volada','sp1':'circular','sp2':'ciclon3','sp3':'volada','sp4':'voltereta','super':'ciclon6','ult':'ciclon2','oculto':'volada','fat1':[k_(.6,'lanza0','fuerza'),k_(1,'mirada','grito'),k_(2.4,'mirada','grito')],'fat2':'hacha'})
R['caballo']=dict(lp='jab',hp='cruzado',lk='baja',hk='lateral',fhp='mazo',bhp='revesgiro',fhk='volada',bhk='coz',dlp='bajo',dhp='upper',dlk='rasa',dhk='barrida',ap='aireP',ak='aireV')
R['caballo'].update({'throw-f':'agarreF','throw-b':'agarreB','end1':'cruzado','end2':'girada','end3':'hombro','sp1':'lanza','sp2':'hombro','sp3':rafaga(['jab','cruzado'],6),'sp4':'voltereta','super':rafaga(['cruzado','lateral','jab','alta'],8),'ult':'hombro','oculto':'volada','fat1':'coz','fat2':'volada'})
R['ajolote']=dict(lp='palmaz',hp='lazo',lk='baja',hk='dropkick',fhp='lazo',bhp='codo',fhk='volada',bhk='coz',dlp='bajo',dhp='upperalto',dlk='rasa',dhk='barrida',ap='airePl',ak='aireT')
R['ajolote'].update({'throw-f':'agarreF','throw-b':'huraca','end1':'tope','end2':'upperalto','end3':'tornillo','sp1':'lanza','sp2':'tope','sp3':'tornillo','sp4':'huraca','super':rafaga(['lazo','antebrazo2','palma'],7),'ult':'dropkick','oculto':'tornillo','fat1':'dropkick','fat2':'lazo'})
S['palmaz']=[k_(.5,'palma0'),k_(1,'palma','fuerza'),k_(2,'palma','fuerza')]
R['perro']=dict(lp='jab',hp='cruzado',lk='baja',hk='circular',fhp='mazo',bhp='gancho',fhk='rodilla',bhk='coz',dlp='bajo',dhp='upper',dlk='rasa',dhk='barrida',ap='aireP',ak='aireK')
R['perro'].update({'throw-f':'agarreF','throw-b':'agarreB','end1':'derecha','end2':'upperalto','end3':'cruzado','sp1':'cruzado','sp2':[k_(.6,'esquiva'),k_(1,'upper','grito'),k_(1.7,'upper2','grito',y=.24),k_(2.3,'caidaaire','fuerza',y=.08)],'sp3':rafaga(['derecha','gancho'],8),'sp4':'muerde','super':rafaga(['derecha','gancho','bajo1','gancho2'],9),'ult':rafaga(['gancho','derecha'],4),'oculto':'upperalto','fat1':'upperalto','fat2':'cruzado'})
Z['esquiva']=K(Z['carga'],h=.66,x=.06,pel=(20,-14,-12),pecho=(34,-44,-22),cab=(0,-8,-8))
R['cuervo']=dict(lp='jab',hp='codo',lk='frontal',hk='circular',fhp='codocae',bhp='codogiro',fhk='rodillaaire',bhk='coz',dlp='bajo',dhp='codoarriba',dlk='rasa',dhk='barrida',ap='aireCodo',ak='aireR')
S['codocae']=[k_(.6,'mazo0','fuerza'),k_(1,'codocae','grito'),k_(2,'codocae','fuerza')]; Z['codocae']=K(Z['codo'],h=.80,pecho=(-50,-44,-8),mn=(-.10,.02,.20),cn=(.3,-.6,1.),dn=(-.7,.7,-.2),cab=(4,-16,0))
S['aireCodo']=[k_(0,'salto'),k_(1,'aireCodo','grito'),k_(2,'aireCodo','fuerza'),k_(3,'caidaaire')]; Z['aireCodo']=K(Z['aireP'],mn=(-.10,.04,.20),cn=(.3,-.5,1.),dn=(-.7,.7,-.2),pecho=(-48,-40,-6))
R['cuervo'].update({'throw-f':'clinch','throw-b':'agarreB','end1':'rodilla','end2':'codoarriba','end3':'alta','sp1':[k_(.6,'alas0'),k_(1,'alas','grito'),k_(2.2,'alas','fuerza')],'sp2':'rodillaaire','sp3':rafaga(['codo','reves','codoarriba'],6),'sp4':'clinch','super':rafaga(['codo','reves','codoarriba','rodilla'],8),'ult':'rodillaaire','oculto':'rodillaaire','fat1':[k_(.6,'alas0'),k_(1,'alas','grito'),k_(2.4,'alas','grito')],'fat2':'codocae'})
Z['alas0']=K(h=.86,z=-.06,pel=(0,-6,0),pecho=(4,-34,0),cab=(2,-20,0),mn=(-.10,.10,.24),cn=(1.,.1,.4),dn=(-.8,.5,.2),mf=(.08,.06,.28),cf=(-1.,.1,.4),df=(.8,.5,.2),pf=(-.2,.10,.34))
Z['alas']=K(h=.93,z=.06,pel=(-6,4,0),pecho=(-4,8,0),cab=(4,-10,0),mn=(.54,.24,.10),cn=(.6,-.8,-.4),dn=(.7,.4,.5),mf=(-.50,.28,.22),cf=(-.6,-.8,-.4),df=(-.7,.4,.5),pf=(-.2,.10,.42),pn=(.24,.15,-.28),tn=(10,-28),vuelta=-10)
R['panda']=dict(lp='palmaz',hp='palma',lk='baja',hk='alta',fhp='mazo',bhp='reves',fhk='pisoton',bhk='coz',dlp='bajo',dhp='garraarriba',dlk='rasa',dhk='barrida',ap='airePl',ak='aireNalga')
S['aireNalga']=[k_(0,'salto'),k_(1,'sentado','grito'),k_(2,'sentado','grito'),k_(3,'caidaaire')]; Z['sentado']=K(Z['salto'],pel=(0,30,0),pecho=(4,-4,0),pn=(.22,.86,.52),pf=(-.22,.90,.58),rn=(.6,1.,.2),rf=(-.6,1.,.2),tn=(10,30),tf=(-10,30),mn=(.42,.24,.10),mf=(-.40,.28,.20),vuelta=-18)
R['panda'].update({'throw-f':'doble','throw-b':'agarreB','end1':'doble','end2':'panza','end3':'garraarriba','sp1':'lanza','sp2':'parry','sp3':'pisoton','sp4':[k_(.6,'hombro0')]+[k_(1+i/5,'bola','grito',y=-.10,rot=-90*i-40) for i in range(6)]+[k_(2.5,'levanta1','fuerza',rot=-720)],'super':rafaga(['palma','manga2','doble','manga1'],7,ini='palma0'),'ult':'doble','oculto':'doble','fat1':'doble','fat2':'pisoton'})
S['panza']=[k_(.6,'panza0','fuerza'),k_(1,'panza','grito'),k_(2,'panza','fuerza')]; Z['panza0']=K(h=.76,z=-.08,pel=(4,-16,0),pecho=(10,-30,0),mn=(.36,-.10,.0),mf=(-.34,-.06,.12)); Z['panza']=K(h=.80,z=.22,pel=(-8,24,0),pecho=(-6,26,0),cab=(4,10,0),mn=(.46,.02,-.12),dn=(.5,.4,-.2),cn=(1.,0,-.6),mf=(-.44,.06,.0),df=(-.5,.4,-.2),cf=(-1.,0,-.6),pf=(-.24,.12,.46),tf=(-4,10),pn=(.30,.13,-.20),tn=(16,-26),vuelta=-20)
R['oso']=dict(lp='palmaz',hp='antebrazo',lk='baja',hk='hombro',fhp='mazo',bhp='derecha',fhk='rodilla',bhk='doble',dlp='bajo',dhp='garraarriba',dlk='rasa',dhk='barrida',ap='airePl',ak='aireNalga')
R['oso'].update({'throw-f':'agarreF','throw-b':'suple','end1':'hombro','end2':'garraarriba','end3':'mazo','sp1':'disco','sp2':'abrazo','sp3':'hombro','sp4':'suple','super':rafaga(['garra2','antebrazo2','palma','mazo2'],6),'ult':rafaga(['mazo2','mazo0'],4),'oculto':'suple','fat1':'abrazo','fat2':'mazo'})
S['disco']=[k_(.5,'lazo0'),k_(.8,('lazo0',-160),'fuerza'),k_(1,('lazo',-360),'grito'),k_(2.2,('antebrazo2',-360),'fuerza'),k_(3,'G-360')]
R['mono']=dict(lp='palmaz',hp='codo',lk='frontal',hk='alta',fhp='doble',bhp='revesgiro',fhk='estrella',bhk='compas',dlp='bajo',dhp='bananeira',dlk='rasa',dhk='barrida',ap='aireP',ak='aireV')
R['mono'].update({'throw-f':'tijera','throw-b':'cabeza','end1':'armada','end2':'compas','end3':'ciclon2','sp1':'circular','sp2':'estrella','sp3':'ciclon3','sp4':'compas','super':rafaga(['alta',('compas',-204),('lateral',-360),('alta',-382),('compas',-564),('alta',-742)],6,ini='circular0')+[k_(3,'G-720')],'ult':'ciclon2','oculto':'compas','fat1':'compas','fat2':'bananeira'})
R['tigre']=dict(lp='palmaz',hp='garra',lk='baja',hk='circular',fhp='garra',bhp='codo',fhk='rodillaaire',bhk='coz',dlp='bajo',dhp='garraarriba',dlk='rasa',dhk='barrida',ap='aireG',ak='aireK')
R['tigre'].update({'throw-f':'muerde','throw-b':'tijera','end1':rafaga(['garra','garraarriba'],2,ini='garra0'),'end2':'garraarriba','end3':'pounce','sp1':'garra','sp2':'pounce','sp3':'tijera','sp4':[k_(.6,'acecho','serio'),k_(1,'garraarriba','grito'),k_(1.8,'garra2','grito'),k_(2.3,'garra2','fuerza')],'super':rafaga(['garra','garraarriba','garra2','palma'],10,ini='garra0'),'ult':'pounce','oculto':'pounce','fat1':'garra','fat2':'muerde'})
Z['acecho']=K(G['tigre'],h=.46,pecho=(18,-64,0),cab=(2,6,0))
R['pulpo']=dict(lp='palmaz',hp='azote',lk='frontal',hk='alta',fhp='azote2',bhp='reves',fhk='hacha',bhk='coz',dlp='bajo',dhp='garraarriba',dlk='rasa',dhk='barrida',ap='aireG',ak='aireK')
S['azote2']=[k_(.6,'latigo0','fuerza'),k_(1,'latigo3','grito'),k_(2,'latigo3','fuerza')]; Z['latigo3']=K(Z['mazo'],lanza=.9,mn=(.20,-.02,.56),mf=(-.22,.0,.58))
R['pulpo'].update({'throw-f':'seoi','throw-b':'suple','end1':rafaga(['latigo','latigo0'],4,ini='latigo0'),'end2':'doble','end3':'girada','sp1':'lanza','sp2':[k_(.6,'latigo0'),k_(1,'latigo','grito'),k_(1.3,'abrazoT','fuerza'),k_(1.5,'abrazoT2','grito'),k_(1.7,'abrazoT','fuerza'),k_(1.9,'abrazoT2','grito'),k_(2.2,'latigo','fuerza')],'sp3':rafaga(['latigo','latigo2','latigo0'],6,ini='latigo0'),'sp4':'parry','super':rafaga(['latigo','palma','latigo2','codo','latigo0'],9,ini='latigo0'),'ult':'azote','oculto':'azote2','fat1':'azote','fat2':'seoi'})
Z['abrazoT']=K(Z['agarre'],lanza=1.); Z['abrazoT2']=K(Z['abrazo2'],lanza=.8,onda=.3)
Z['mirada']=K(h=.93,z=.08,pel=(-10,4,4),pecho=(-6,-8,0),cab=(2,-10,0),mn=(.42,-.26,-.10),cn=(1.,-.3,-.6),dn=(.4,-.8,.2),mf=(-.38,-.22,.0),cf=(-1.,-.3,-.6),df=(-.4,-.8,.2),pf=(-.2,.10,.42),pn=(.22,.14,-.24),tn=(10,-26),vuelta=-22)
# ---------- victorias, burlas y entradas propias
CAD=dict(mn=(.24,-.30,.02),cn=(1.,.0,-.7),dn=(-.7,-.5,.3))      # mano en la cadera
Q={}
Q['gato']=dict(vic=[K(h=.945,pel=(-34,2,9),pecho=(-6,2,-12),cab=(16,-2,6),pf=(-.12,.10,.16),tf=(0,0),pn=(.10,.10,-.08),tn=(50,0),mf=(-.16,.40,-.02),cf=(-.8,.6,.3),df=(.5,.6,-.6),**CAD),K(h=.945,pel=(-30,2,11),pecho=(4,4,-14),cab=(24,4,10),pf=(-.12,.10,.16),tf=(0,0),pn=(.10,.10,-.08),tn=(50,0),mf=(-.46,.26,-.02),cf=(-.8,-.2,-.3),df=(-.6,.6,-.2),**CAD)],bur=[K(h=.96,pel=(-20,6,8),pecho=(4,0,-6),cab=(10,-6,4),pf=(-.12,.74,.52),rf=(-.1,1.,.6),tf=(0,-20),pn=(.10,.10,-.04),tn=(36,0),mf=(-.18,.06,.50),df=(0,.9,.5),mn=(.18,.02,.22)),K(h=.96,pel=(-20,6,8),pecho=(4,0,-6),cab=(10,-6,4),pf=(-.12,.98,.72),rf=(-.1,1.,.6),tf=(0,10),pn=(.10,.10,-.04),tn=(36,0),mf=(-.18,.12,.44),df=(0,1.,-.1),mn=(.18,.02,.22))])
Q['caballo']=dict(vic=[K(h=.94,pel=(0,2,-6),pecho=(14,4,4),cab=(8,4,0),pf=(-.09,.10,.10),tf=(-6,0),pn=(.10,.10,-.06),tn=(30,0),mn=(.05,.02,.34),cn=(1.,-.1,.2),dn=(-1.,.5,.1),mf=(-.06,.02,.36),cf=(-1.,-.1,.2),df=(.7,1.,.1),ff=(0,.1,-1.)),K(h=.94,pel=(-10,2,-9),pecho=(18,6,8),cab=(26,8,-4),pf=(-.09,.10,.12),tf=(-6,0),pn=(.10,.10,-.06),tn=(40,0),mf=(-.44,.34,.06),cf=(-.6,-.8,-.2),df=(-.5,1.,.0),**CAD)],bur=[K(Z['doble0'],h=.80),K(h=.90,z=0,pel=(-14,8,-4),pecho=(10,10,4),cab=(12,4,0),pf=(-.12,.14,.40),tf=(-4,-40),pn=(.18,.10,-.18),mn=(.44,.30,-.16),dn=(.5,.8,-.2),cn=(1.,-.4,-.2),mf=(-.20,.20,.52),df=(0,1.,.2),ff=(0,.2,-1.))])
Q['ajolote']=dict(vic=[K(h=.88,pel=(8,2,9),pecho=(26,6,-12),cab=(16,4,6),pf=(-.20,.10,.18),pn=(.18,.10,-.12),tn=(44,0),mn=(.34,.54,.04),cn=(1.,.0,.1),dn=(-.1,1.,.1),fn=(0,.2,-1.),mf=(-.32,.56,.08),cf=(-1.,.0,.1),df=(.1,1.,.1),ff=(0,.2,-1.)),K(h=.90,pel=(0,2,-9),pecho=(24,4,10),cab=(20,2,-4),pf=(-.18,.10,.18),pn=(.18,.10,-.12),tn=(44,0),mf=(-.50,.14,.10),cf=(-.8,-.3,-.2),df=(-.6,.7,.2),ff=(0,.2,-1.),**CAD)],bur=[K(h=.88,pel=(-10,0,8),pecho=(20,0,-8),cab=(16,-6,8),mn=(.04,.12,.25),cn=(.9,-.7,.2),dn=(-.3,1.,.1),fn=(0,0,1.),mf=(-.26,-.28,.04),cf=(-1.,0,-.7),df=(.7,-.5,.3)),K(h=.88,pel=(-10,0,-8),pecho=(20,0,8),cab=(16,-4,-4),mn=(.12,.18,.56),cn=(.9,-.7,.2),dn=(-.1,.5,1.),fn=(0,1.,-.3),mf=(-.26,-.28,.04),cf=(-1.,0,-.7),df=(.7,-.5,.3))])
Q['perro']=dict(vic=[K(Z['victoria']),K(Z['victoria'],h=.93,mn=(.26,.56,.10),mf=(-.30,.56,.14),cf=(-1.,.1,.2),df=(.1,1.,0))],bur=[K(h=.89,pecho=(20,-6,0),cab=(10,-2,8),mn=(.10,.02,.34),dn=(-1.,.2,.4),mf=(-.10,.02,.36),df=(1.,.2,.4),cn=(1.,-.3,0),cf=(-1.,-.3,0)),K(h=.89,pecho=(26,2,0),cab=(14,4,-6),mn=(.44,.02,.14),dn=(.4,.6,.6),mf=(-.42,.06,.26),df=(-.4,.6,.6),cn=(1.,-.6,-.4),cf=(-1.,-.6,-.4))])
Q['cuervo']=dict(vic=[K(Z['alas'],vuelta=0,h=.95,pecho=(14,10,0),mn=(.54,.36,.02),mf=(-.52,.38,.10),pf=(-.18,.10,.18),pn=(.2,.10,-.12)),K(h=.94,pecho=(20,-2,0),cab=(12,-16,0),pf=(-.18,.10,.16),pn=(.18,.10,-.10),mn=(.04,-.02,.24),cn=(1.,.0,.1),dn=(-1.,.4,0),mf=(-.04,.04,.26),cf=(-1.,.0,.1),df=(1.,.4,0))],bur=[K(h=.95,pel=(0,8,0),pecho=(10,-2,0),pn=(.08,.80,.24),rn=(.1,1.,1.),tn=(0,-50),pf=(-.10,.10,.02),mn=(.18,.24,.30),mf=(-.18,.26,.38)),K(h=.95,pel=(0,8,0),pecho=(14,-2,0),pf=(-.08,.84,.30),rf=(-.1,1.,1.),tf=(0,-50),pn=(.10,.10,-.04),mn=(.18,.28,.26),mf=(-.18,.30,.34))])
Q['panda']=dict(vic=[K(h=.80,pel=(4,0,0),pecho=(16,-4,0),cab=(8,-4,0),pf=(-.22,.10,.16),pn=(.22,.10,-.10),mn=(.03,.08,.36),cn=(1.,-.5,.1),dn=(-.2,1.,.2),fn=(1.,0,.0),mf=(-.04,.08,.37),cf=(-1.,-.5,.1),df=(.2,1.,.2),ff=(-1.,0,.0)),K(h=.78,pel=(4,-10,0),pecho=(16,-34,0),cab=(8,-40,0),pf=(-.22,.10,.16),pn=(.22,.10,-.10),mn=(.03,.06,.36),cn=(1.,-.5,.1),dn=(-.2,1.,.3),fn=(1.,0,.0),mf=(-.04,.06,.37),cf=(-1.,-.5,.1),df=(.2,1.,.3),ff=(-1.,0,.0))],bur=[K(Z['manga1'],h=.72),K(Z['manga2'],h=.72)])
Q['oso']=dict(vic=[K(h=.90,pel=(4,6,0),pecho=(18,14,0),cab=(8,18,0),mn=(.44,.34,.10),cn=(1.,-.4,-.2),dn=(.0,1.,.1),fn=(0,.3,-1.),mf=(-.42,.38,.16),cf=(-1.,-.4,-.2),df=(0,1.,.1),ff=(0,.3,-1.),pf=(-.24,.10,.22),pn=(.26,.10,-.16)),K(h=.87,pel=(4,2,0),pecho=(22,2,0),cab=(8,6,0),mn=(.12,.04,.24),cn=(1.,-.2,-.2),dn=(-1.,.3,-.2),mf=(-.12,.06,.26),cf=(-1.,-.2,-.2),df=(1.,.3,-.2),pf=(-.24,.10,.22),pn=(.26,.10,-.16))],bur=[K(h=.86,pecho=(20,0,0),cab=(10,4,0),mn=(.44,-.06,.18),dn=(.3,.6,.8),mf=(-.42,-.02,.28),df=(-.3,.6,.8),cn=(1.,-.5,-.4),cf=(-1.,-.5,-.4)),K(h=.84,pecho=(16,-20,0),cab=(8,-2,0),mn=(.10,-.10,.30),dn=(-.8,.2,.4),mf=(-.10,-.06,.32),df=(.8,.2,.4),cn=(1.,-.3,0),cf=(-1.,-.3,0))])
Q['mono']=dict(vic=[K(Z['estrella'],vuelta=20),K(h=.84,pel=(10,0,8),pecho=(26,2,-10),cab=(14,2,6),mn=(.36,.44,.06),cn=(1.,-.1,0),dn=(.1,1.,0),mf=(-.36,.30,.16),cf=(-1.,-.4,0),df=(-.1,1.,.2),ff=(0,.2,-1.),pf=(-.22,.10,.20),pn=(.22,.10,-.14))],bur=[K(h=.70,pel=(6,-10,-10),pecho=(24,-20,14),cab=(10,-4,-10),mn=(.36,-.02,.20),dn=(.3,.7,.6),mf=(-.36,.16,.26),df=(-.3,.7,.6)),K(h=.74,pel=(6,-10,10),pecho=(24,-20,-14),cab=(10,-4,10),mn=(.36,.16,.20),dn=(.3,.7,.6),mf=(-.36,-.02,.26),df=(-.3,.7,.6))])
Q['tigre']=dict(vic=[K(h=.72,pel=(10,2,0),pecho=(26,8,0),cab=(12,16,0),mn=(.44,.06,.20),cn=(1.,-.4,-.3),dn=(.2,.7,.7),fn=(0,.5,-1.),mf=(-.42,.10,.28),cf=(-1.,-.4,-.3),df=(-.2,.7,.7),ff=(0,.5,-1.),pn=(.34,.10,-.18),pf=(-.28,.10,.26)),K(h=.66,pel=(10,-16,0),pecho=(24,-36,0),cab=(10,-6,8),mn=(.04,.14,.30),cn=(1.,-.7,0),dn=(-.3,.9,.2),fn=(0,.1,1.),mf=(-.30,-.20,.36),cf=(-1.,.0,-.3),df=(0,-.1,1.),ff=(0,1.,0),pn=(.36,.10,-.24),pf=(-.27,.10,.30))],bur=[K(G['tigre'],h=.50,pecho=(18,-62,-8),cab=(8,6,8)),K(G['tigre'],h=.52,pecho=(18,-58,8),cab=(8,4,-10),mf=(-.26,-.24,.46),df=(.1,-.1,1.),ff=(0,1.,0),mn=(.26,.10,.44),dn=(0,.5,.9),fn=(0,.6,-.8))])
Q['pulpo']=dict(vic=[K(h=.90,pel=(4,2,0),pecho=(16,4,0),cab=(8,0,0),pf=(-.14,.10,.10),pn=(.16,.10,-.06),mn=(.02,-.06,.24),cn=(1.,-.2,.1),dn=(-1.,.1,0),mf=(-.02,-.02,.27),cf=(-1.,-.2,.1),df=(1.,.1,0),onda=0.),K(h=.89,pel=(4,-6,0),pecho=(16,-26,0),cab=(8,-34,0),pf=(-.14,.10,.10),pn=(.16,.10,-.06),mn=(.02,-.06,.24),cn=(1.,-.2,.1),dn=(-1.,.1,0),mf=(-.02,-.02,.27),cf=(-1.,-.2,.1),df=(1.,.1,0),onda=.5)],bur=[K(h=.88,pecho=(16,0,0),cab=(8,-4,6),mn=(.32,-.24,-.02),dn=(.0,-.8,.4),mf=(-.16,.12,.50),df=(0,.9,.3),ff=(0,0,1.),onda=0.),K(h=.88,pecho=(16,0,0),cab=(8,-4,-4),mn=(.32,-.24,-.02),dn=(.0,-.8,.4),mf=(-.16,.16,.42),df=(0,.6,-.6),ff=(0,0,1.),onda=.5)])

# ---------- sumo de Neil
Z['shiko0']=K(h=.86,z=.0,pel=(0,2,-24),pecho=(14,-6,-30),cab=(6,2,-14),mn=(.34,-.36,.10),cn=(1.,.1,-.4),dn=(-.2,-.9,.3),mf=(-.44,-.02,.22),cf=(-1.,-.2,-.3),df=(-.3,-.5,.8),pn=(.16,.10,-.02),rn=(.7,.1,.7),tn=(48,0),pf=(-.94,1.04,.20),rf=(-.8,.7,.6),tf=(-64,8))
Z['shiko']=K(h=.54,z=.02,pel=(4,-14,0),pecho=(12,-30,0),cab=(4,2,0),mn=(.34,-.36,.24),cn=(1.,.2,-.2),dn=(-.2,-.8,.6),mf=(-.34,-.30,.30),cf=(-1.,.2,-.2),df=(.2,-.8,.6),pn=(.50,.10,-.10),rn=(1.,.3,.6),tn=(52,0),pf=(-.46,.10,.26),rf=(-1.,.4,.8),tf=(-28,0))
Z['pisa0']=K(h=.88,z=.02,pel=(-14,14,-12),pecho=(4,6,-16),cab=(4,-6,-6),mn=(.38,.10,.06),cn=(1.,-.3,-.5),dn=(.2,.6,.6),mf=(-.36,.16,.24),cf=(-1.,-.4,-.2),df=(-.1,.7,.7),pn=(.18,.10,-.06),tn=(40,0),pf=(-.26,.98,.66),rf=(-.7,1.,.4),tf=(-6,16),vuelta=-10)
Z['pisa']=K(h=.60,z=.18,pel=(0,-14,0),pecho=(4,-36,0),cab=(4,-8,0),mn=(.38,-.22,.22),cn=(1.,.1,-.3),dn=(-.1,-.5,.9),mf=(-.36,-.16,.34),cf=(-1.,.1,-.3),df=(.1,-.5,.9),pn=(.38,.11,-.36),rn=(.9,.2,.7),tn=(36,-6),pf=(-.30,.10,.62),rf=(-.7,.6,1.),tf=(-10,0),vuelta=-14)
Z['tachiai0']=K(h=.50,z=-.06,pel=(4,-20,0),pecho=(10,-58,0),cab=(2,22,0),mn=(.26,-.40,.30),cn=(1.,.2,-.4),dn=(-.1,-1.,.3),mf=(-.24,-.36,.40),cf=(-1.,.2,-.4),df=(.1,-1.,.3),pn=(.42,.11,-.28),rn=(1.,.4,.7),tn=(40,-10),pf=(-.36,.10,.28),rf=(-.9,.6,1.),tf=(-20,0))
Z['tachiai']=K(h=.66,z=.24,pel=(-4,-24,0),pecho=(-4,-50,0),cab=(2,-6,0),mn=(.18,.06,.68),cn=(1.,-.6,-.2),dn=(.1,1.,.5),fn=(0,.3,-1.),mf=(-.16,.10,.72),cf=(-1.,-.6,-.2),df=(-.1,1.,.5),ff=(0,.3,-1.),pn=(.34,.18,-.54),rn=(.6,-.1,1.),tn=(10,-42),pf=(-.30,.10,.56),rf=(-.6,.5,1.),tf=(-10,0),vuelta=-18)
Z['tsu1']=K(Z['palma'],h=.70,z=.16,pn=(.40,.11,-.36),rn=(.9,.2,.8),pf=(-.32,.10,.46),rf=(-.7,.5,1.),pecho=(-44,-26,0),mn=(-.02,.12,.88))
Z['tsu2']=K(h=.70,z=.16,pel=(20,-10,0),pecho=(38,-28,0),cab=(0,-8,0),mf=(-.02,.12,.90),cf=(-.6,-1.,0),df=(0,1.,.35),ff=(0,.3,-1.),mn=(.28,-.08,.14),cn=(1.,-.4,-.5),dn=(-.2,.7,.6),fn=(0,.2,-1.),pn=(.40,.11,-.36),rn=(.9,.2,.8),tn=(24,-8),pf=(-.32,.10,.46),rf=(-.7,.5,1.),tf=(-10,0),vuelta=-22)
Z['lengua0']=K(h=.58,z=-.06,pel=(4,-8,0),pecho=(10,-8,0),cab=(2,18,0),mn=(.40,-.24,.12),cn=(1.,.0,-.6),dn=(.1,-.4,.8),mf=(-.38,-.16,.20),cf=(-1.,.0,-.6),df=(-.1,-.4,.8),pn=(.44,.10,-.22),rn=(1.,.2,.7),tn=(46,0),pf=(-.36,.10,.34),rf=(-.8,.4,1.),tf=(-18,0),papada=1.)
Z['lengua']=K(Z['lengua0'],h=.60,z=.12,pel=(0,-18,0),pecho=(0,-46,0),cab=(0,2,0),mn=(.46,-.16,-.02),mf=(-.44,-.10,.06),pf=(-.34,.10,.50),pn=(.42,.11,-.34),lengua=1.22,papada=0.,vuelta=-18)
Z['lengua2']=K(Z['lengua'],lengua=.42,pecho=(0,-26,0),cab=(0,8,0),z=.04)
Z['sal0']=K(h=.74,z=-.06,pel=(12,-2,0),pecho=(38,6,8),cab=(4,-6,0),mn=(.46,.30,-.22),cn=(1.,.1,-.5),dn=(.2,.9,-.3),fn=(0,1.,.2),mf=(-.24,.06,.42),df=(0,.9,.5),ff=(0,.3,-1.),pn=(.38,.10,-.28),tn=(36,0),pf=(-.30,.10,.40),rf=(-.7,.5,1.))
Z['sal']=K(h=.72,z=.14,pel=(-26,-8,0),pecho=(-46,-16,-8),cab=(8,-8,0),mn=(.02,.34,.74),cn=(1.,-.2,.2),dn=(-.1,.5,1.),fn=(0,1.,.3),mf=(-.32,-.06,.10),cf=(-1.,-.2,-.6),df=(0,.2,1.),pn=(.38,.12,-.36),tn=(20,-20),pf=(-.30,.10,.50),rf=(-.7,.5,1.),vuelta=-22)
Z['panzasuelo']=K(h=.30,z=.10,pel=(-6,-80,0),pecho=(-6,-78,0),cab=(2,-26,0),mn=(.58,.06,.10),cn=(1.,.4,.0),dn=(.5,.2,.8),mf=(-.56,.08,.12),cf=(-1.,.4,.0),df=(-.5,.2,.8),pn=(.46,.18,-.62),rn=(.8,.2,-.2),tn=(20,-50),pf=(-.44,.18,-.58),rf=(-.8,.2,-.2),tf=(-20,-50),vuelta=-14)
Z['ranasalto']=K(h=1.10,z=.0,pel=(0,-34,0),pecho=(4,-50,0),cab=(2,12,0),mn=(.40,.10,.46),cn=(1.,-.2,-.2),dn=(.2,.3,1.),mf=(-.38,.14,.50),cf=(-1.,-.2,-.2),df=(-.2,.3,1.),pn=(.44,.44,-.62),rn=(1.,.6,.4),tn=(20,-56),pf=(-.42,.50,-.54),rf=(-1.,.6,.4),tf=(-20,-56),vuelta=-14)
S['pisa']=[k_(.6,'pisa0','fuerza'),k_(1,'pisa','grito'),k_(2.1,'pisa','fuerza')]
S['tachiai']=[k_(.6,'tachiai0','fuerza'),k_(1,'tachiai','grito'),k_(2,'tachiai','grito')]
S['tsu']=[k_(.5,'palma0'),k_(1,'tsu1','grito'),k_(2,'tsu1','fuerza')]
S['lenguazo']=[k_(.6,'lengua0','serio'),k_(1,'lengua','grito'),k_(1.4,'lengua','grito'),k_(1.7,'lengua2','grito'),k_(2.,'tsu2','grito'),k_(2.4,'tsu2','fuerza')]
S['sal']=[k_(.6,'sal0','serio'),k_(1,'sal','grito'),k_(2.2,'sal','fuerza')]
S['saltorana']=[k_(.45,'tachiai0','fuerza'),k_(.75,'ranasalto','grito',y=.75,rot=14),k_(1,'picada','grito',y=1.15,rot=-6),k_(1.55,'picada','grito',y=.55,rot=-22),k_(1.85,'panzasuelo','grito'),k_(2.4,'panzasuelo','fuerza'),k_(2.75,'levanta1')]
R['rana']=dict(lp='palmaz',hp='tsu',lk='baja',hk='pisa',fhp='doble',bhp='garra',fhk='pisoton',bhk='rodilla',dlp='bajo',dhp='garraarriba',dlk='rasa',dhk='barrida',ap='airePl',ak='aireNalga')
R['rana'].update({'throw-f':'agarreF','throw-b':'suple','end1':'doble','end2':'garraarriba','end3':'tachiai','sp1':'sal','sp2':'tachiai','sp3':rafaga(['tsu1','tsu2'],8,ini='palma0'),'sp4':'lenguazo','super':rafaga(['tsu1','tsu2','doble','tsu2','garra'],10,ini='tachiai0'),'ult':'saltorana','oculto':'suple','fat1':'lenguazo','fat2':'saltorana','shiko':[k_(.8,'shiko0','fuerza'),k_(1.3,'shiko0','grito'),k_(1.7,'shiko','grito'),k_(2.4,'shiko','serio')]})
# ---------- la patada estrella de Lucy
Z['patadaestrella']=K(h=1.02,z=.06,pel=(-84,10,62),pecho=(-70,4,58),cab=(-30,-4,26),cabo=(0,.02,0),mn=(.60,-.06,-.12),cn=(1.,-.1,-.3),dn=(.9,-.1,-.1),mf=(-.50,.34,.06),cf=(-1.,.2,-.2),df=(-.6,.8,.1),pn=(-.04,1.44,.98),rn=(.4,1.,.3),tn=(-6,8),pf=(-.10,.96,-.86),rf=(-.2,1.,-.2),tf=(176,-10),vuelta=-22)
Z['lentes']=K(h=.945,z=0,pel=(-30,2,8),pecho=(-8,2,-10),cab=(14,-12,4),mf=(-.02,.33,.16),cf=(-1.,-.5,.3),df=(.45,.9,.15),ff=(.2,0,-1.),pf=(-.12,.10,.16),tf=(0,0),pn=(.10,.10,-.08),tn=(50,0),**CAD)
Z['lentes2']=K(Z['lentes'],pecho=(0,6,-12),cab=(20,2,6),mf=(-.40,-.02,.12),cf=(-1.,-.2,-.5),df=(-.2,-.2,1.),ff=(0,1.,0))
S['dragon']=[k_(.45,'agachado','fuerza'),k_(.75,('circular0',-150),'fuerza',y=.20),k_(1,('alta',-382),'grito',y=.52),k_(1.2,('circular2',-470),'fuerza',y=.62),k_(1.4,('circular0',-590),'fuerza',y=.70),k_(1.6,('alta',-742),'grito',y=.74),k_(1.8,('circular0',-930),'fuerza',y=.72),k_(2,('patadaestrella',-1102),'grito',y=.66),k_(2.4,('patadaestrella',-1102),'grito',y=.56),k_(2.7,('caidaaire',-1090),'fuerza',y=.16),k_(2.9,('agachado',-1080),'fuerza')]
S['estrellafinal']=[k_(.4,('circular0',-150),'fuerza',y=.30),k_(1,('patadaestrella',-382),'grito',y=.50),k_(2,('patadaestrella',-392),'grito',y=.46),k_(2.4,('caidaaire',-370),'fuerza',y=.14),k_(2.7,('agachado',-360),'serio')]
S['lentes']=[k_(.7,'lentes','serio'),k_(1.6,'lentes','serio'),k_(2.2,'lentes2','feliz'),k_(2.6,'lentes2','feliz')]
R['gato'].update({'fat1':'dragon','estrellafinal':'estrellafinal','lentes':'lentes'})
DUR={'gato/fat1':(20,62,26),'gato/estrellafinal':(14,22,24),'gato/lentes':(24,30,46),'rana/fat1':(20,46,20),'rana/fat2':(24,34,30),'rana/shiko':(30,20,40)}
Q['rana']=dict(vic=[K(h=.62,pel=(4,-6,0),pecho=(16,-14,0),cab=(8,6,0),mn=(.56,.16,.10),cn=(1.,-.2,-.4),dn=(.6,.6,.4),fn=(0,1.,0),mf=(-.54,.18,.18),cf=(-1.,-.2,-.4),df=(-.6,.6,.4),ff=(0,1.,0),pn=(.46,.10,-.12),rn=(1.,.3,.6),tn=(50,0),pf=(-.42,.10,.26),rf=(-1.,.4,.8),tf=(-26,0),papada=1.),K(h=.58,pel=(4,-10,0),pecho=(16,-26,0),cab=(8,2,0),mn=(.10,.02,.42),cn=(1.,-.4,0),dn=(-.6,.8,.3),mf=(-.10,.04,.44),cf=(-1.,-.4,0),df=(.6,.8,.3),pn=(.46,.10,-.12),rn=(1.,.3,.6),tn=(50,0),pf=(-.42,.10,.26),rf=(-1.,.4,.8),tf=(-26,0),papada=0.)],bur=[K(h=.62,pel=(4,4,0),pecho=(16,8,0),cab=(8,8,0),mn=(.30,-.22,.34),cn=(1.,.1,-.4),dn=(-.7,-.1,.4),mf=(-.28,-.16,.38),cf=(-1.,.1,-.4),df=(.7,-.1,.4),pn=(.44,.10,-.16),rn=(1.,.3,.6),tn=(50,0),pf=(-.40,.10,.28),rf=(-1.,.4,.8),tf=(-24,0),papada=1.),K(h=.60,pel=(4,0,0),pecho=(16,-6,0),cab=(8,0,0),mn=(.52,-.06,.20),cn=(1.,-.1,-.5),dn=(.3,.2,.9),mf=(-.50,-.02,.28),cf=(-1.,-.1,-.5),df=(-.3,.2,.9),pn=(.44,.10,-.16),rn=(1.,.3,.6),tn=(50,0),pf=(-.40,.10,.28),rf=(-1.,.4,.8),tf=(-24,0),papada=.2)])
# todos salen volando y caen de perfil, con la pierna cercana por delante: se lee mejor y nadie queda de frente con las piernas abiertas
PERFIL_=dict(vuelo1=dict(vuelta=-20.),vuelo2=dict(vuelta=-34.),vuelo3=dict(vuelta=-40.),rebote=dict(vuelta=-40.,pn=(.16,.34,.64),pf=(-.14,.50,.48)),caido=dict(vuelta=-40.,pn=(.17,.11,.62),rn=(.30,1.,.0),tn=(24,60),pf=(-.14,.12,.42),rf=(-.2,1.,.1),tf=(-14,10)),levanta1=dict(vuelta=-26.,pn=(.20,.12,.46),pf=(-.16,.12,.22)),tomoe2=dict(vuelta=-38.),r_ddt2=dict(vuelta=-36.))
PERFIL={n:PERFIL_ for n in C}
def pz(n,p):
  """Postura por nombre, con giro opcional: 'codo', ('codo',-360), 'G-360'."""
  v=None; r=None
  if isinstance(p,tuple): p,v=p
  if isinstance(p,str) and p=='tope#': r=v; v=None; p='tope'
  if isinstance(p,str) and p in CUB[n]: p=CUB[n][p]
  if isinstance(p,str) and p.startswith('G'): v=float(p[1:]) if len(p)>1 else v; q=dict(G[n]); nom='G'; v0=float(q.get('vuelta',0)); q['vuelta']=v0+(v or 0)
  elif isinstance(p,str): q=dict(Z[p]); nom=p; q['vuelta']=v if v is not None else q.get('vuelta',0)
  else: q=dict(p); nom=''
  if n in PERFIL and v is None and nom in PERFIL[n]: q.update(PERFIL[n][nom])
  if n=='rana' and np.float64(q['pecho'])[1]>55: q['cab']=(np.float64(q['cab'])[0]*.4+44,22,14); q['cabo']=(.02,.05,.06)      # la panza no le tapa la cara al caer
  m=MAN[n]
  if n!='perro':
    if nom in PALMAS or nom.rstrip('~') in saltos.PALMAS: m=('palma','palma')
    elif nom in PUNOS: m=('puno','puno')
  A=adapta(n,q,est=nom not in('G','')); 
  if nom=='G' or nom=='': A['h']=np.float64(.10+(float(q['h'])-.10)*(C[n]['muslo']+C[n]['pierna'])/.855) if q['h']>.42 else A['h']
  if r is not None: A['pel']=A['pel']+np.float64((0,0,r)); A['pecho']=A['pecho']+np.float64((0,0,r)); A['cab']=A['cab']+np.float64((0,0,r))
  if n=='pulpo': A.update({k:np.float64(q.get(k,v)) for k,v in Vv.BACULO.items()})
  A['man']=m; return A
def mix(a,b,t):
  r=mezcla({k:v for k,v in a.items() if k!='man'},{k:v for k,v in b.items() if k!='man'},t); r['man']=a['man'] if t<.5 else b['man']; return r
def T_(t,f): s,a,r=f; return t*s if t<=1 else s+(t-1)*a if t<=2 else s+a+(t-2)*r
# movimientos que se ven a cada rato: un dibujo cada dos cuadros o menos
FINOS={'lp':2.0,'hp':2.1,'lk':2.0,'hk':2.1,'dlp':2.0,'dhp':2.2,'dlk':2.0,'dhk':2.2,'fhp':2.4,'bhp':2.4,'fhk':2.4,'bhk':2.4,'ap':2.2,'ak':2.2,'end1':2.8,'end2':2.8,'end3':2.8,'contra':3.0,'fat1':3.4,'fat2':3.4}
FINO_EN=set(C)
def serie(n,keys,f,paso=2.6,fin=True,tope=(3,5)):
  """Llaves → dibujos con intermedios: [t, pose, gesto, colocación]."""
  K_=[(t,pz(n,p),e,to) for t,p,e,to in keys]
  if K_[0][0]>0: K_.insert(0,(0,pz(n,'G'),'normal',{}))
  if fin and K_[-1][0]<3: K_.append((3,pz(n,'G'),'normal',{}))
  tos=lambda d:np.float64([d.get('x',0),d.get('y',0),d.get('rot',0)]); o=[]
  # Al terminar una voltereta sigue derecho: no la deshace girando al revés.
  for i in range(1,len(K_)):
    if 'rot' not in K_[i][3] and abs(v:=K_[i-1][3].get('rot',0))>180: K_[i]=(*K_[i][:3],{**K_[i][3],'rot':360.*round(v/360)})
  if keys[0][0]==0: o.append((0,K_[0][1],K_[0][2],tos(K_[0][3])))
  for (t0,a,e0,d0),(t1,b,e1,d1) in zip(K_[:-1],K_[1:]):
    d=T_(t1,f)-T_(t0,f); golpe=abs(t1-1)<.01; same=all(np.allclose(a[k],b[k]) for k in a if k!='man') and a['man']==b['man'] and e0==e1
    if same: 
      if not np.allclose(tos(d0),tos(d1)): o.append((t1,b,e1,tos(d1)))
      continue
    m=max(1,min(tope[0] if golpe else tope[1],round(d/(paso*.92 if t0<2 else paso*(1.9 if tope[0]<5 else 1.45)))))
    for i in range(1,m+1):
      s=i/m; q=s**1.7 if golpe else s*s*(3-2*s) if t0>=2 else 1-(1-s)**1.6
      if t1==3 and i==m: continue
      o.append((t0+(t1-t0)*(s if golpe or t0>=2 else (s*.8 if m>1 else .45)) if not golpe else t0+(t1-t0)*s,mix(a,b,q),e1 if s>.5 or golpe else e0,tos(d0)*(1-s)+tos(d1)*s))
  return o
def salta(n,keys,f,paso=2.7):
  """Un salto entero: pasa por las posturas sin detenerse en ninguna, y el despegue siempre tiene su propio dibujo."""
  K_=[(T_(t,f),pz(n,p),e,to.get('rot',0.)) for t,p,e,to in keys]; tk=[q[0] for q in K_]; fin,sal=sum(f),f[0]; ts=[0.]; N=len(K_); cl=[k for k in K_[0][1] if k!='man']
  while ts[-1]<fin-paso*.75:
    t=ts[-1]; q=t+(1.9 if t<sal-.01 else paso*(1.3 if abs(t-sal-f[1])<3 else 1.)); ts.append(sal if t<sal-.01 and q>sal-.7 else q)
  if fin-ts[-1]<1.1: ts.pop()
  V_=[{**{k:np.float64(q[1][k]) for k in cl},'rot':np.float64(q[3])} for q in K_]
  def tang(i,k):
    if i in(0,N-1): return np.zeros_like(V_[i][k])
    if abs(tk[i]-sal)<.01: return (V_[i+1][k]-V_[i][k])/(tk[i+1]-tk[i])*.9      # el tirón del despegue no se arrastra al vuelo
    a,b=(V_[i][k]-V_[i-1][k])/(tk[i]-tk[i-1]),(V_[i+1][k]-V_[i][k])/(tk[i+1]-tk[i]); return np.where(a*b<=0,0,(a+b)*.42)
  o=[]
  for t in ts:
    i=max(0,min(N-2,sum(q<=t+1e-6 for q in tk)-1)); d=tk[i+1]-tk[i]; s=(t-tk[i])/d; a,b=V_[i],V_[i+1]; P={}
    for k in list(cl)+['rot']:
      if tk[i+1]<=sal+.01: P[k]=a[k]+(b[k]-a[k])*(s**1.7 if abs(tk[i+1]-sal)<.01 else s*s*(3-2*s))
      elif k=='rot': P[k]=a[k]+(b[k]-a[k])*s
      else: P[k]=(2*s**3-3*s*s+1)*a[k]+(s**3-2*s*s+s)*d*tang(i,k)+(3*s*s-2*s**3)*b[k]+(s**3-s*s)*d*tang(i+1,k)
    if t>sal+.01:
      # lo que cuelga llega tarde: al subir los brazos se quedan abajo y los pies apuntan al piso; al caer los brazos flotan y las piernas lo buscan
      va=lambda z:max(-1.,min(1.,(1-(z-sal)/f[1]) if z<sal+f[1] else -(z-sal-f[1])/f[2])); v=va(max(sal,t-3.2)); w=max(0.,1-abs(math.sin(math.radians(float(P['rot'])/2)))*1.6)*min(1.,(t-sal)/3.); lig=dict(oso=.7,rana=.75,panda=.8,pulpo=.8,perro=1.25).get(n,1.); ce=max(0.,-v-.55)/.45
      ad=lambda k,x,y,z:P.__setitem__(k,P[k]+np.float64((x,y,z))*w*lig)
      ad('mn',-.025*v,-.075*v,.0); ad('mf',.025*v,-.085*v,.0); ad('pecho',1.5*v,-4.*v,-1.*v); ad('cab',0,5.*v,0); ad('pn',0,-.05*ce,.02*v); ad('pf',0,-.04*ce,-.02*v); P['tn']=P['tn']+np.float64((0,-14.*max(0.,v)))*w; P['tf']=P['tf']+np.float64((0,-14.*max(0.,v)))*w
    g=float(P.pop('rot')); P['man']=(K_[i] if s<.5 else K_[i+1])[1]['man']; o.append((t/fin,P,(K_[i] if s<.5 else K_[i+1])[2],np.float64((0,0,g))))
  return o
def ciclo(n,N,fn): return [(i/N,fn(i/N),'normal',np.zeros(3)) for i in range(N)]
def suma(P,**k): P=dict(P); [P.__setitem__(a,np.float64(P[a])+np.float64(b)) for a,b in k.items()]; return P
def clips(n,datos):
  """Todos los clips de un luchador: nombre → dict(f=dibujos, dur, loop)."""
  g=pz(n,'G'); o={}; sin,cos,pi2=math.sin,math.cos,2*math.pi; fem=C[n]['fem']
  bote=dict(rana=.016,perro=.022,ajolote=.020,gato=.022,mono=.0).get(n,.010); amp=dict(rana=1.4,tigre=1.6,panda=1.,pulpo=.8).get(n,1.)
  def idle(p,cans=False):
    s=sin(p*pi2); l=sin(p*pi2-.9); q=suma(g,h=-bote*(.5+.5*cos(p*pi2)),pecho=(1.5*l,1.6*s*amp,(2.2*l if fem else .8*l)),pel=(1.2*s,0,(2.6*s if fem else .6*s)),cab=(-1.*l,-1.2*l,-1.2*s),mn=(.006*l,.016*s*amp,.010*l),mf=(0,.018*l*amp,.012*s))
    q['cola']=np.float64((16*l,10*s)); q['viento']=np.float64((.02*s,.01*l,.02*l-.02)); q['onda']=np.float64(p); q['papada']=np.float64(max(0,s)**.6 if n=='rana' else 0); return q
  if n=='mono':
    a=pz(n,'G'); b=pz(n,K(G['mono'],pel=(18,-14,4),pecho=(34,-34,-6),cab=(2,-8,4),mf=(.02,.16,.42),cf=(-.8,-.6,.4),df=(.8,.5,.3),mn=(.36,-.08,-.06),cn=(1.,-.3,-.5),dn=(.3,-.1,.8),pf=(-.24,.17,-.52),rf=(-.2,-.3,1.),tf=(-6,-46),pn=(.20,.10,.20),rn=(.3,.4,1.),tn=(10,0))); c_=pz(n,K(G['mono'],h=.80,pel=(6,-6,0),pecho=(10,-22,0),cab=(2,-8,0),mn=(.26,.06,.26),mf=(-.26,.08,.30),pn=(.28,.10,-.10),pf=(-.26,.10,.06),tn=(20,0),tf=(-20,0),rn=(.5,.2,1.),rf=(-.5,.2,1.)))
    def idle(p,cans=False):
      f=p*4; i=int(f)%4; t=f-int(f); L=[a,c_,b,c_]; t=t*t*(3-2*t); q=mix(L[i],L[(i+1)%4],t); q['man']=('palma','palma'); q['cola']=np.float64((22*sin(p*pi2),12*cos(p*pi2))); return q
  N=16 if n=='mono' else 14
  o['idle']=dict(f=ciclo(n,N,idle),loop=1,dur=dict(perro=36,gato=44,ajolote=44,mono=70,panda=88,pulpo=84,oso=72,tigre=80,rana=76).get(n,58))
  # cansado: se vence, jadea y baja los brazos
  def cansa(p): q=idle(p); q=suma(q,h=-.035,pecho=(0,-13+3*sin(p*pi2*1),3),cab=(4,-13+3*sin(p*pi2),5),mn=(.03,-.13,.01),mf=(-.03,-.17,-.03)); return q
  o['idle-c']=dict(f=[(t,P,'cansado',to) for t,P,e,to in ciclo(n,10 if n!='mono' else 12,cansa)],loop=1,dur=int(o['idle']['dur']*1.15))
  o['idle-b']=dict(f=[(t,P,'cerrado',to) for t,P,e,to in o['idle']['f']],loop=1,dur=o['idle']['dur'])
  for nom,ex in(('idle-f','fuerza'),('idle-a','feliz'),('idle-m','susto')): o[nom]=dict(f=[(t,P,ex,to) for t,P,e,to in o['idle']['f']][::2],loop=1,dur=o['idle']['dur'])
  # andar: un pie abre y el otro cierra
  cl=(C[n]['muslo']+C[n]['pierna'])/.855; pa=dict(rana=.40,tigre=.36,panda=.36,oso=.38,pulpo=.30).get(n,.42)*cl; base=g if n!='mono' else pz(n,K(G['mono'],h=.80,pel=(4,-10,0),pecho=(12,-26,0),cab=(2,-8,0),mn=(.24,.04,.28),mf=(-.24,.10,.36),pn=(.26,.10,-.26),pf=(-.22,.10,.26),tn=(24,0),tf=(-8,0),rn=(.5,.2,.9),rf=(-.3,.2,1.)))
  def anda(p,d):
    def pie(f):
      t=(p+f)%1
      if t<.40: s=t/.40; return (-pa/2+pa*(s*s*(3-2*s)),.10*math.sin(s*math.pi)*(1.1 if n!='tigre' else .8),18*math.cos(s*math.pi))
      return (pa/2-pa*(t-.40)/.60,0,0)
    a_,b_=pie(0),pie(.5); s=sin(p*pi2); q=dict(base); sg=1 if d>0 else -1
    if d<0: a_,b_=[(-v[0],v[1],-v[2]*.6) for v in (b_,a_)]
    q=suma(q,pf=(0,a_[1],a_[0]*.8),pn=(0,b_[1],b_[0]*.8),tf=(0,-a_[2]*(1 if a_[1]>0 else 0)),tn=(0,-b_[2]*(1 if b_[1]>0 else 0)),h=-.012+.014*cos(p*pi2*2),pel=(5*s,0,(6*s if fem else 2.5*s)),pecho=(-6*s,(-3 if d>0 else 4),(-3.5*s if fem else -1.5*s)),cab=(1*s,0,0),mn=(0,.012*s,.030*s),mf=(0,-.012*s,-.030*s)); q['cola']=np.float64((18*s,8*cos(p*pi2))); q['viento']=np.float64((.02*s,.01,-.05*sg)); q['onda']=np.float64(p); return q
  fr=lambda v:max(14,round(pa/.60*C[n]['talla']/v))
  if n=='mono': o['walk-f']=dict(f=ciclo(n,12,lambda p:anda(p,1)),loop=1,dur=min(34,fr(datos['walk']))); o['walk-b']=dict(f=ciclo(n,12,lambda p:anda(p,-1)),loop=1,dur=min(34,fr(datos['walk']*.85)))
  else:
    for d_,q_,v_ in(('walk-f',1,datos['walk']),('walk-b',-1,datos['walk']*.85)): du_,zz_=mecanica.ritmo(n,v_); o[d_]=dict(f=ciclo(n,12,lambda p,q_=q_,zz_=zz_:mecanica.anda(n,g,p,q_,zz_)),loop=1,dur=du_)      # cada arte camina a su manera y el pie que pisa no patina
  ag=pz(n,'agachado') if n not in('tigre','rana') else pz(n,K(G['rana'],h=.47,pecho=(12,-46,0),cab=(2,10,0))) if n=='rana' else pz(n,K(G['tigre'],h=.48,pecho=(18,-58,0),cab=(2,4,0)))
  def agc(p): s=sin(p*pi2); q=suma(ag,h=.006*s,pecho=(0,1.4*s,0),mn=(0,.010*s,0),mf=(0,.012*s,0)); q['cola']=np.float64((12*s,8*s)); q['onda']=np.float64(p); return q
  o['crouch']=dict(f=ciclo(n,8,agc),loop=1,dur=72)
  F3=(10,10,10); ft=n in FINO_EN; sr=lambda ks,dur,paso=3.4,fin=True,lp=0,fino=0:dict(f=[(t/3,P,e,to) for t,P,e,to in serie(n,ks,(dur/3,)*3,fino if ft and fino else paso,fin,(6,8) if ft and fino else (3,5))],loop=lp,dur=dur)
  for d_,q_ in(('jump-n','n'),('jump-f','f'),('jump-b','b')): sj=saltos.fases(n,d_); o[d_]=dict(f=salta(n,saltos.S[n][q_],sj),loop=0,dur=sum(sj))      # cada quien salta con su impulso, su altura y su caída
  o['land']=sr(saltos.S[n]['cae'],saltos.FASES[n][5],3,True,fino=2.4)
  if 'cae_b' in saltos.S[n]: o['land-b']=sr(saltos.S[n]['cae_b'],saltos.ATRAS[n][5],3,True,fino=2.4)
  o['dash-f']=sr([k_(.3,'hombro0','fuerza'),k_(.8,'embiste','fuerza'),k_(2,'embiste','fuerza')],18,3,fino=1.2)
  o['dash-b']=sr([k_(.3,'cubre'),k_(.9,'atras',y=.10),k_(1.8,'atras',y=.04)],20,3,fino=2.2)
  o['block']=sr([k_(0,'cubre','serio'),k_(.6,'cubre2','serio'),k_(1.6,'cubre','serio')],40,14,False,fino=5.0); o['block-low']=sr([k_(0,'cubrebajo','serio'),k_(.6,'cubrebajo2','serio'),k_(1.6,'cubrebajo','serio')],40,14,False,fino=5.0)
  o['hit-high']=sr([k_(0,'cara0','dolor'),k_(.5,'cara1','dolor',x=-.05),k_(1.6,'cara2','dolor')],24,4,fino=2.4)
  o['hit-mid']=sr([k_(0,'cuerpo0','dolor'),k_(.5,'cuerpo1','dolor',x=-.05),k_(1.7,'cuerpo2','dolor')],24,4,fino=2.4); o['hit-belly']=o['hit-mid']
  o['hit-low']=sr([k_(0,'agachado','dolor'),k_(.6,'cubrebajo2','dolor'),k_(2,'agachado','fuerza')],24,5,False,fino=2.6)
  o['hit-leg']=sr([k_(.4,'pierna1','dolor',x=-.03),k_(1.6,'pierna1','dolor')],24,5,fino=2.6); o['hit-arm']=sr([k_(0,'brazoh0','dolor'),k_(.6,'brazoh','dolor',x=-.04),k_(1.8,'brazoh','dolor')],24,4,fino=2.4)
  o['launched']=sr([k_(0,'cara1','dolor'),k_(.6,'vuelo1','dolor',y=.05),k_(1.6,'vuelo2','dolor',y=.10),k_(3,'vuelo3','dolor',y=.14)],26,3.4,False,fino=2.4)
  o['down']=sr(tumbos.cae(n),60,5,False,fino=3.4)
  o['getup']=sr(tumbos.LEVANTA[n],tumbos.CUADROS[n],2.6,True,fino=2.2)
  o['dizzy']=dict(f=[(i/12,mix(pz(n,'mareo1'),pz(n,'mareo2'),.5-.5*cos(i/12*pi2)),'ko',np.zeros(3)) for i in range(12)],loop=1,dur=84)
  o['held']=dict(f=[(i/4,suma(pz(n,'colgado'),pn=(0,0,.08*sin(i/4*pi2)),pf=(0,0,-.08*sin(i/4*pi2)),pecho=(0,2*sin(i/4*pi2),3*cos(i/4*pi2)),cab=(4*sin(i/4*pi2),0,0)),'dolor',np.zeros(3)) for i in range(4)],loop=1,dur=30)
  o['folded']=sr([k_(0,'cuerpo1','dolor'),k_(1,'doblado','dolor',y=.04),k_(3,'doblado','ko',y=.04)],40,6,False)
  o['kneel']=sr([k_(0,'G'),k_(1.4,'hincado','cansado'),k_(3,'hincado','cansado')],60,7,False)
  va=[pz(n,q) for q in('vuelo1','vuelo2','doblado')]; o['whirl']=dict(f=[(i/6,mix(va[i//2],va[(i//2+1)%3],.5*(i%2)),'dolor',np.float64((0,0,-60*i))) for i in range(6)],loop=1,dur=17)      # sale girando como muñeco de trapo
  o.update(victima.clips(n,pz,mix,k_,sr,np))
  o['charge']=dict(f=[(i/4,suma(pz(n,'carga' if n!='tigre' else 'garraarriba0'),h=-.01*(i%2),pecho=(1.5*(-1)**i,0,0),mn=(0,.010*(i%2),0)),'fuerza',np.zeros(3)) for i in range(2)],loop=1,dur=8)
  o['charge']['f']=[(i/2,o['charge']['f'][i][1],'fuerza',np.zeros(3)) for i in range(2)]
  o['gaze']=dict(f=[(i/2,suma(pz(n,'mirada'),h=.004*i,mn=(0,.01*i,0)),'grito',np.zeros(3)) for i in range(2)],loop=1,dur=8)
  o['headless']=sr([k_(0,'cara1','muerto'),k_(.35,'sincab1','muerto'),k_(.8,'sincab2','muerto'),k_(1.2,'sincab1','muerto'),k_(1.6,'hincado','muerto'),k_(1.95,'hincado2','muerto'),k_(2.2,'bocabajo','muerto'),k_(3,'bocabajo','muerto')],118,7,False)
  o['maimed']=sr([k_(0,'cara1','dolor'),k_(.5,'mocho1','dolor'),k_(1.2,'mocho2','dolor'),k_(2,'mocho1','dolor'),k_(3,'mocho2','dolor')],70,7,False)
  v=Q[n]['vic']; b=Q[n]['bur']; ev,eb=('feliz','feliz') if fem or n in('panda','pulpo') else ('grito','serio')
  if n=='mono': o['victory']=dict(f=[(i/12,mix(pz(n,v[1]),suma(pz(n,v[1]),pel=(0,0,-16),pecho=(-20,0,20),mn=(0,-.10,.06),mf=(0,.14,-.04)),.5-.5*cos(i/12*pi2*2)) if i>=4 else pz(n,v[0]),'feliz',np.float64((0,(.02 if i<4 else .03*abs(sin(i/12*pi2*2))),([-120,-180,-240,-330][i] if i<4 else 0)))) for i in range(12)],loop=1,dur=84)
  else: o['victory']=dict(f=[(i/12,(lambda P:(P.__setitem__('cola',np.float64((18*sin(i/12*pi2),10*cos(i/12*pi2)))),P.__setitem__('onda',np.float64(i/12)),P)[-1])(mix(pz(n,v[0]),pz(n,v[1]),float(np.interp(i/12*8,range(9),[0,.0,.35,.8,1,1,.7,.25,0])))),ev,np.float64((0,(.10*abs(sin(i/12*pi2)) if n in('perro',) else 0),0))) for i in range(12)],loop=1,dur=dict(perro=44,oso=64,ajolote=70,rana=90).get(n,110))
  o['taunt']=sr([k_(.5,b[0],eb),k_(1.1,b[1],eb),k_(1.6,b[0],eb),k_(2.1,b[1],eb),k_(2.5,b[0],eb)],96 if n in('panda','pulpo','cuervo') else 80,6)
  o['intro']=sr([k_(0,'bola','serio',y=1.9,rot=-300),k_(.7,'bola','serio',y=.8,rot=-60),k_(1.0,saltos.PLANTA[n],'fuerza'),k_(1.4,saltos.PLANTA[n],'fuerza'),k_(1.9,b[0],eb),k_(2.4,b[1],eb)],70,5) if n in('gato','mono','tigre','ajolote') else sr([k_(0,v[0],'serio'),k_(.8,v[0],'serio'),k_(1.4,b[0],eb),k_(2.2,b[1],eb)],70,6)
  if n=='rana':      # entra como gran campeón, con el delantal bordado; al abrir los brazos se lo quita y empieza la pelea
    q=[(t,{**P,'delantal':np.float64(1.)},e,to) for t,P,e,to in sr([k_(0,v[0],'serio'),k_(.45,v[0],'serio'),k_(.95,'shiko0','fuerza'),k_(1.25,'shiko0','grito'),k_(1.6,'shiko','grito'),k_(2.05,'shiko','serio'),k_(2.4,b[1],'serio')],92,6,False)['f']]; o['intro']=dict(f=q+[(.84,pz(n,v[0]),'grito',np.zeros(3)),(.92,mix(pz(n,v[0]),pz(n,'G'),.5),'serio',np.zeros(3))],loop=0,dur=92)
  mv={m['id']:m for m in datos['moves']}; o['derrota']=sr(DERROTA[n],88,6,False,fino=5.4)
  for m,s in {**R[n],'contra':CONTRA[n]}.items():
    ks=S[s] if isinstance(s,str) else s; dd=DUR.get(n+'/'+m,(18,14,24)); f=mv[m if m!='contra' else 'end2']['f'] if m in mv or m=='contra' else dict(startup=dd[0],active=dd[1],recovery=dd[2])
    ff=(f['startup'],f['active'],f['recovery']); aire=m in('ap','ak')
    if aire: ks=[(t_,saltos.AIRE[n].get(p_,p_) if isinstance(p_,str) else p_,e_,to_) for t_,p_,e_,to_ in ks]
    fi_=FINOS.get(m) if ft else None; o[m]=dict(f=serie(n,ks,ff,fi_ or (4.0 if m in mv else 4.6),fin=not aire,tope=(6,8) if fi_ else (3,5)),loop=0,dur=sum(ff),mov=1 if m in mv or m=='contra' else 0,ff=ff)
    if (n,m) not in acrobacias.ACRO and not aire and m in MECANICA: o[m]['f']=mecanica.serie(n,m,ks,ff,pz,mix,T_,o[m]['f'])      # la fuerza sube del piso y los pies no patinan
    if (n,m) in acrobacias.ACRO: o[m]['f']=acrobacias.hace(n,m,pz,ff)      # apoyos de verdad: manos y pies clavados
    if m not in mv and m!='contra': o[m]['f']=[(T_(t,ff)/sum(ff),P,e,to) for t,P,e,to in o[m]['f']]
  # siempre al final: así los demás dibujos conservan su número
  o['run']=corre(n); habla.agrega(n,o,pz,suma)
  for c in o.values():
    if not c['loop']: c['f']=[(t,{**P,'cola':np.zeros(2),'onda':np.float64(t*1.2)},e,to) for t,P,e,to in c['f']]
  import fisica; return fisica.corre(n,o,datos['walk'])
Z['embiste']=K(h=.80,z=.10,pel=(-6,-22,0),pecho=(-10,-44,0),cab=(4,-8,0),mn=(.26,-.16,-.12),cn=(1.,-.2,-.7),dn=(0,-.4,.4),mf=(-.20,.04,.34),pf=(-.2,.12,.52),tf=(-4,14),pn=(.22,.22,-.50),tn=(2,-54),rn=(.1,-.3,1.),vuelta=-18,viento=(0,.04,-.16))
Z['atras']=K(h=.93,z=-.06,pel=(6,12,0),pecho=(16,2,0),cab=(2,-12,0),mn=(.20,.10,.30),mf=(-.20,.16,.42),pf=(-.18,.26,.42),tf=(-4,-20),pn=(.24,.22,-.16),tn=(10,-50),viento=(0,.03,.14))
Z['cubre2']=K(Z['cubre'],h=.83,z=-.09,pecho=(12,-28,0)); Z['cubrebajo2']=K(Z['cubrebajo'],h=.49,z=-.08,pecho=(12,-38,0))
Z['brazoh0']=K(Z['cara2'],h=.87); Z['brazoh']=K(h=.82,z=-.08,pel=(16,-6,-6),pecho=(34,-22,-12),cab=(20,-18,-14),mn=(.02,.10,.26),cn=(1.,-.6,.3),dn=(-.9,.2,.1),mf=(-.22,-.18,.24),cf=(-1.,-.2,-.4),df=(.3,-.5,.8),pf=(-.2,.11,.26))
Z['sincab1']=K(h=.86,z=-.04,pel=(8,2,6),pecho=(20,6,8),mn=(.36,.02,.26),cn=(1.,-.5,-.3),dn=(.1,.0,1.),mf=(-.34,.10,.36),cf=(-1.,-.5,-.2),df=(0,.1,1.),pf=(-.2,.10,.20),pn=(.26,.12,-.24)); Z['sincab2']=K(Z['sincab1'],h=.80,x=.05,pel=(4,-4,-8),pecho=(14,-14,-10),mn=(.28,.14,.34),mf=(-.38,-.06,.24),pf=(-.22,.12,.30),tf=(-4,10))
Z['hincado2']=K(Z['hincado'],h=.44,pel=(8,-14,0),pecho=(16,-40,0),z=.04); Z['bocabajo']=K(h=.15,z=.05,pel=(4,-90,0),pecho=(8,-93,0),cab=(40,-84,0),mn=(.30,-.10,-.38),cn=(1.,.5,.2),dn=(.2,-.1,-1.),mf=(-.38,-.10,.42),cf=(-1.,.5,-.1),df=(.25,-.1,1.),fn=(0,-1.,0),ff=(0,-1.,0),pn=(.16,.12,-.78),rn=(.3,-1.,-.2),tn=(4,-70),pf=(-.15,.12,-.76),rf=(-.3,-1.,-.2),tf=(-4,-70))
Z['mocho1']=K(h=.84,z=-.04,pel=(10,-4,4),pecho=(24,-20,8),cab=(24,12,12),mn=(-.04,.12,.28),cn=(.8,-.7,.3),dn=(-.9,.2,.1),mf=(-.30,.06,.24),cf=(-1.,-.6,-.2),df=(0,.4,.9),pf=(-.2,.10,.22),pn=(.26,.11,-.24)); Z['mocho2']=K(Z['mocho1'],h=.80,pecho=(18,-32,-4),cab=(14,-10,-4),x=.03)
def secundario(n,o):
  """Cola, pelo y tentáculos van con retraso: siguen al cuerpo como un resorte."""
  ta=C[n]['talla']
  for nom,c in o.items():
    if c['loop'] or c.get('_s'): continue
    c['_s']=1; f=c['f']; pv=np.zeros(3); vel=np.zeros(3); ac=al=0.; ant=None; nf=[]
    for t,P,e,to in f:
      P=dict(P); a=math.radians(float(P['vuelta'])); now=np.float64((float(P['x']),float(P['h'])+to[1]/ta,float(P['z'])+to[0]/ta)); d=(now-ant[0]) if ant is not None else np.zeros(3); dv=(float(P['vuelta'])-ant[1]) if ant is not None else 0.; dp=(float(P['pecho'][1])-ant[2]) if ant is not None else 0.
      vel=vel*.55-d*.75; ac=ac*.5-dv*.35; al=al*.5-dp*.3-d[1]*80; P['viento']=np.clip(P['viento']+vel+np.float64((-math.sin(math.radians(np.clip(dv,-80,80)))*.12,0,-abs(dv)/90*.04)),-.24,.24); P['cola']=np.float64((np.clip(ac,-60,60),np.clip(al,-45,45))); P['onda']=np.float64(t*1.2); ant=(now,float(P['vuelta']),float(P['pecho'][1])); nf.append((t,P,e,to))
    c['f']=nf
Z['corre0']=K(h=.86,z=0,pel=(0,-16,0),pecho=(0,-30,0),cab=(2,-10,0),mn=(.24,.02,.10),cn=(1.,-.5,-.5),dn=(-.2,.5,.8),mf=(-.24,.02,.10),cf=(-1.,-.5,-.5),df=(.2,.5,.8),pf=(-.13,.12,0),pn=(.13,.12,0),tf=(0,0),tn=(0,0),rn=(.15,.1,1.),rf=(-.15,.1,1.),viento=(0,.03,-.16),vuelta=-10)
PASO=np.float64([(0,.36,.13,12),(.17,.02,.115,0),(.34,-.40,.17,-38),(.48,-.52,.46,-78),(.64,-.20,.56,-70),(.80,.24,.44,-28),(1.,.36,.13,12)])
def corre(n,N=14):
  """Carrera de verdad: apoyo, despegue, talón arriba, rodilla al frente y los brazos al contrario de las piernas."""
  sin,cos,tau=math.sin,math.cos,2*math.pi; fem=C[n]['fem']; base=pz(n,Z['corre0']); largo=dict(rana=.78,panda=.84,oso=.88,pulpo=.80).get(n,1.)*(C[n]['muslo']+C[n]['pierna'])/.855; incl=dict(rana=-6,oso=-6,tigre=16,perro=6).get(n,0)
  def pie(t):
    t%=1.; v=[]
    for j in(1,2,3): # curva suave que pasa por cada apoyo
      i=int(np.searchsorted(PASO[:,0],t,'right'))-1; i=min(i,len(PASO)-2); u=(t-PASO[i,0])/(PASO[i+1,0]-PASO[i,0]); p=lambda k: PASO[k%6,j]; a,b,c,d=p(i-1),p(i),PASO[i+1,j],p(i+2); v.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return v
  def paso(p):
    zf,yf,tf=pie(p); zn,yn,tn=pie(p+.5); s=cos(p*tau); q=dict(base); br=lambda f:(.02+.02*f,.02+.13*f,.10+.30*f)   # f=1 mano adelante y arriba
    an,af=br(s),br(-s)
    q=suma(q,h=-.018+.034*sin((p-.02)*2*tau-.9),pf=(0,yf-.12,zf*largo),pn=(0,yn-.12,zn*largo),tf=(0,tf),tn=(0,tn),pel=(9*s,0,(4*s if fem else 2*s)),pecho=(-17*s,-incl*1.,(-3*s if fem else -1.5*s)),cab=(7*s,incl*.6,0),mn=(an[0]-.02,an[1]-.02,an[2]-.10),mf=(-(af[0]-.02),af[1]-.02,af[2]-.10)); q['cola']=np.float64((16*s,14+10*sin(p*2*tau))); q['viento']=np.float64((.02*s,.03+.03*sin(p*2*tau),-.17)); q['onda']=np.float64(p); return q
  return dict(f=ciclo(n,N,paso),loop=1,dur=dict(oso=26,panda=27,rana=26,pulpo=26,caballo=20,gato=21,tigre=21).get(n,23))
def huella(P,e): return e+'|'+str(P['man'])+'|'+','.join('%.3f'%x for k in sorted(P) if k not in('man','_h') for x in np.atleast_1d(P[k]))+('|'+'|'.join(k+','.join('%d'%round(float(x)*80) for x in np.ravel(v)) for k,v in sorted(P['_h'].items())) if P.get('_h') else '')
import propios; propios.instala(S,R,k_,rafaga,ciclon)
import golpes10; golpes10.instala(K,Z,R,k_,G)
import golpes15; CONTRA,DERROTA=golpes15.instala(K,Z,R,S,k_,G,EST,PALMAS,PUNOS,{**B,**Vv.EXTRA})
# en las invertidas las manos sí llegan al piso
Z['compas']=K(Z['compas'],h=.80,mn=(.18,-.62,.20),mf=(-.17,-.60,.24),cn=(1.,.1,-.2),cf=(-1.,.1,-.2)); Z['compas2']=K(Z['compas'],vuelta=-262,pn=(.30,1.10,-.80)); Z['t_mul']=K(Z['t_mul'],h=.62,mn=(.18,-.50,.16),mf=(-.18,-.48,.20),cn=(1.,.1,-.2),cf=(-1.,.1,-.2))
if __name__=='__main__':
  D={d['id']:d for d in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json')))}; tot=0
  for n in Vv.IDS:
    o=clips(n,D[n]); u={huella(P,e) for c in o.values() for t,P,e,to in c['f']}; k=sum(len(c['f']) for c in o.values()); tot+=len(u); print(n,'clips',len(o),'dibujos',k,'únicos',len(u))
  print(tot)
import saltos, victima, tumbos      # usan posturas de arriba: van al final
import acrobacias, mecanica
# taekwondo: en la patada tornado la pierna se recoge mientras da la espalda y solo se estira al volver a ver al rival
R['gato']['sp2']=[k_(.42,('agachado',-24),'fuerza'),k_(.74,('circular0',-170),'fuerza',y=.14),k_(1,('alta',-382),'grito',y=.34),k_(1.22,('circular2',-430),'fuerza',y=.42),k_(1.46,('circular0',-590),'fuerza',y=.44),k_(1.70,('alta',-742),'grito',y=.38),k_(1.90,('circular2',-770),'fuerza',y=.26),k_(2.14,('caidaaire',-900),'normal',y=.08),k_(2.34,('agachado',-1010)),k_(3,'G-1080')]
R['gato']['end2']=[k_(.26,('G',-80)),k_(.52,('agachado',-140),'fuerza'),k_(.76,('circular0',-250),'fuerza',y=.16),k_(1,('alta',-382),'grito',y=.30),k_(1.45,('circular2',-402),'grito',y=.30),k_(1.95,('camara',-384),'fuerza',y=.14),k_(2.3,('agachado',-366)),k_(3,'G-360')]
# tai chi: la serpiente que baja. Se sienta en la pierna de atrás, la otra se estira al ras del piso y la mano corre por encima de la espinilla
_Z=lambda a,b,**k: Z.__setitem__(a,K(Z[b],**k))
_Z('sn0','agachado',h=.84,z=-.06,pel=(16,2,2),pecho=(26,-4,4),cab=(-6,-8,0),mn=(.34,.30,-.02),cn=(1.,.1,-.4),dn=(.1,-.9,-.3),mf=(-.16,.18,.34),cf=(-1.,-.4,-.2),df=(.1,.9,.4),pn=(.20,.10,-.18),rn=(.7,.2,.8),tn=(44,0),pf=(-.14,.46,.24),rf=(-.2,.7,1.),tf=(-4,-26))
_Z('sn1','agachado',h=.36,z=-.20,pel=(18,-18,0),pecho=(22,-46,-4),cab=(-8,26,0),mn=(.36,.20,-.30),cn=(1.,.1,-.6),dn=(.1,-.8,-.5),fn=(0,-.4,-1.),mf=(-.10,-.24,.50),cf=(-1.,.0,-.2),df=(0,-.3,1.),ff=(0,-1.,-.1),pn=(.26,.10,-.36),rn=(.9,.5,.5),tn=(58,0),pf=(-.12,.075,.76),rf=(-.2,1.,.2),tf=(-8,12))
_Z('sn2','sn1',h=.38,z=-.08,pecho=(12,-56,0),cab=(-4,34,0),mf=(-.08,-.26,.64),pf=(-.12,.08,.84))
_Z('sn3','sn1',h=.62,z=.14,pel=(12,-12,0),pecho=(14,-28,0),cab=(-2,10,0),mf=(-.08,.16,.56),df=(0,.7,.8),pn=(.24,.15,-.52),rn=(.3,.2,1.),tn=(30,-34),pf=(-.14,.10,.56),rf=(-.3,.6,1.),tf=(-6,0))
R['panda']['dhk']=[k_(0,'agachado'),k_(.42,'sn0','serio'),k_(1,'sn1','fuerza'),k_(1.8,'sn2','fuerza'),k_(2.4,'sn3','serio'),k_(3,'agachado')]
# lucha: la entrada a las piernas. Baja el nivel, una rodilla toca la lona, los brazos cierran y la otra pierna pasa al frente
_Z('en1','agachado',h=.58,z=.02,pel=(4,-30,0),pecho=(8,-54,0),cab=(2,44,0),mn=(.20,-.16,.44),cn=(1.,-.4,-.2),dn=(-.1,.1,1.),mf=(-.18,-.12,.50),cf=(-1.,-.4,-.2),df=(.1,.1,1.),pn=(.24,.13,-.34),rn=(.4,.3,1.),tn=(24,-20),pf=(-.17,.10,.36),rf=(-.3,.5,1.),tf=(-6,0))
_Z('en2','en1',h=.37,z=.20,pel=(2,-26,0),pecho=(4,-50,0),cab=(0,46,0),mn=(.17,-.10,.62),dn=(-.3,.1,1.),mf=(-.15,-.08,.66),df=(.3,.1,1.),pn=(.20,.14,-.78),rn=(.2,-.2,1.),tn=(16,-52),pf=(-.16,.10,-.10),rf=(-.12,-.35,1.),tf=(-4,-56))
_Z('en3','en2',h=.42,z=.26,pecho=(2,-40,0),cab=(0,36,0),mn=(.10,-.02,.52),dn=(-.8,.2,.6),mf=(-.08,-.02,.56),df=(.8,.2,.6),pn=(.34,.12,.16),rn=(.7,.5,.9),tn=(24,0),pf=(-.16,.10,-.06))
R['oso']['dhk']=[k_(0,'agachado'),k_(.42,'en1','fuerza'),k_(1,'en2','grito'),k_(1.9,'en2','grito'),k_(2.35,'en3','fuerza'),k_(3,'agachado')]
MECANICA=set('lp,hp,lk,hk,fhp,bhp,fhk,bhk,dlp,dhp,dlk,dhk,throw-f,throw-b,end1,end2,end3,sp1,sp2,sp3,sp4,sp5,sp6,ult,oculto,contra,fat1,fat2'.split(','))
