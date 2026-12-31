"""Cómo cae y cómo se levanta cada quien. Un cuerpo ligero rebota y se incorpora de un resorte; uno pesado se queda pegado al piso y sube por partes.
CUADROS: lo que tarda en levantarse; son las mismas cifras que `standUp` en src/features/combat/saltos.ts."""
from repertorio import Z, K
import saltos
CUADROS=dict(gato=22,cuervo=28,panda=34,caballo=27,perro=28,oso=33,mono=25,tigre=23,ajolote=26,rana=25,pulpo=34)
# cuánto rebota al caer de espaldas: primer bote y segundo (0 = no hay)
BOTE=dict(gato=(.15,.05),cuervo=(.16,.06),panda=(.05,0),caballo=(.10,.02),perro=(.08,.02),oso=(.03,0),mono=(.15,.06),tigre=(.09,.02),ajolote=(.13,.05),rana=(.11,.05),pulpo=(.07,0))
P=lambda a,b,**k: Z.__setitem__(a,K(Z[b],**k))
_=lambda t,p,e='serio',y=0.,rot=0.: (t,p,e,{**(dict(y=y) if y else {}),**(dict(rot=rot) if rot else {})})
BOLA=-.50      # el ovillo gira alrededor de la cadera: así toca el piso
P('tb_cuna','bola',pn=(.16,.60,.12),pf=(-.16,.66,.22),mn=(.30,-.10,.34),dn=(-.4,.2,.9),mf=(-.30,-.08,.38),df=(.4,.2,.9))
P('tb_ala','cs2',h=.96,pel=(-4,14,0),pecho=(6,10,0),cab=(-14,-16,0),pn=(.18,.40,.02),rn=(.4,.6,1.),tn=(8,-50),pf=(-.15,.52,.24),rf=(-.3,.7,1.),tf=(0,-40),vuelta=-6)
P('tb_codo','levanta1',h=.30,pel=(6,52,0),pecho=(22,34,0),cab=(8,-22,0),mn=(.38,-.20,-.22),dn=(.3,-1.,-.3),mf=(-.32,-.18,-.04),df=(-.3,-1.,.1),pn=(.24,.12,.44),pf=(-.20,.12,.34))
P('tb_guante','hincado',h=.46,pel=(8,-22,0),pecho=(16,-44,0),cab=(6,10,0),mn=(.26,-.44,.26),cn=(1.,-.2,-.4),dn=(0,-1.,.3),mf=(-.10,-.20,.30),df=(.2,.4,.9))
P('tb_yegua','os4',h=.60,z=-.04,pel=(4,-58,0),pecho=(6,-62,0),cab=(2,30,0),mn=(.24,-.56,.20),cn=(1.,.2,-.3),dn=(0,-1.,.2),mf=(-.22,-.54,.30),cf=(-1.,.2,-.3),df=(0,-1.,.2),pn=(.18,.12,-.34),rn=(.3,.2,1.),tn=(10,-40),pf=(-.16,.10,-.10),rf=(-.3,.3,1.),tf=(-4,-20),vuelta=-22)
P('ms5~','ms5',pn=(.0,.60,-.80),pf=(.0,.50,.90))
P('tb_gato','ts7',h=.36,pel=(12,-20,4),pecho=(24,-40,6),cab=(-8,14,-4),vuelta=-14)
LEVANTA=dict(
 # de espaldas se encoge, tira las piernas y queda parada de un latigazo
 gato=[_(0,'caido','fuerza'),_(.55,'bola','fuerza',BOLA+.05,112),_(1.05,'gs7','grito',-.06,56),_(1.5,'gs4','fuerza',.10,14),_(2.0,'gs0','serio'),_(3,'G')],
 # aletea y se despega del piso antes de poner los pies
 cuervo=[_(0,'caido','dolor'),_(.6,'levanta1','fuerza'),_(1.1,'tb_ala','grito',.10,16),_(1.55,'cs2','fuerza',.20),_(1.9,'cs4','serio',.10),_(2.3,'cs6','serio'),_(3,'G')],
 # se mece como tentetieso hasta que se queda sentado, y sube con calma
 panda=[_(0,'caido','susto'),_(.45,'tb_cuna','fuerza',BOLA,104),_(.95,'tb_cuna','susto',BOLA+.03,28),_(1.35,'tb_cuna','fuerza',BOLA+.09,60),_(1.85,'ps4','fuerza'),_(2.35,'ps5','susto'),_(3,'G')],
 # como yegua: primero las manos, luego la grupa
 caballo=[_(0,'caido','dolor'),_(.7,'levanta1','fuerza'),_(1.35,'tb_yegua','fuerza'),_(1.95,'hs4','grito'),_(2.35,'hs5','serio'),_(3,'G')],
 # cuenta del réferi: codo, rodilla y guante al piso, y arriba con la guardia puesta
 perro=[_(0,'caido','dolor'),_(.6,'tb_codo','dolor'),_(1.25,'tb_guante','cansado'),_(1.9,'tb_guante','fuerza'),_(2.4,'zs4','fuerza'),_(3,'G')],
 # se voltea en cuatro patas y se endereza rugiendo
 oso=[_(0,'caido','dolor'),_(.75,'tb_codo','fuerza'),_(1.4,'os4','fuerza'),_(1.95,'os5','grito'),_(2.35,'os1','grito'),_(3,'G')],
 # rueda por la mano y sale parado de cabeza
 mono=[_(0,'caido','feliz'),_(.5,'levanta1','feliz',0,6),_(.95,'ms5','feliz',-.10,96),_(1.2,'ms5','grito',.30,141),_(1.42,'ms5~','grito',.42,186),_(1.65,'ms5','feliz',.28,236),_(1.88,'ms5~','feliz',-.08,290),_(2.25,'ms4','feliz',0,360),_(3,'G')],
 # gira a ras de piso y queda agazapado
 tigre=[_(0,'caido','fuerza'),_(.6,'levanta1','fuerza'),_(1.15,'tb_gato','fuerza'),_(1.7,'ts4','grito'),_(2.2,'ts7','serio'),_(3,'G')],
 # maroma hacia atrás y brazos abiertos para el público
 ajolote=[_(0,'caido','fuerza'),_(.45,'bola','fuerza',BOLA+.10,108),_(.9,'bola','fuerza',BOLA+.34,222),_(1.35,'bola','fuerza',BOLA+.12,328),_(1.85,'as4','feliz',0,360),_(2.4,'as5','feliz',0,360),_(3,'G')],
 # patalea y salta derecho a su postura de sumo
 rana=[_(0,'caido','fuerza'),_(.5,'tb_cuna','fuerza',BOLA,100),_(.95,'ns1','grito',.16,34),_(1.35,'ns3','grito',.24,4),_(1.8,'ns4','grito'),_(2.35,'ns5','serio'),_(3,'G')],
 # no se levanta: el cuerpo tieso sube solo, como marea
 pulpo=[_(0,'caido','serio'),_(.5,'mirada','serio',-.56,80),_(1.2,'mirada','serio',-.24,40),_(1.8,'mirada','serio',.10,6),_(2.3,'us4','serio',.05),_(2.6,'us5','serio'),_(3,'G')])
def cae(n):
  a,b=BOTE[n]; return [_(0,'rebote','dolor'),_(.18,'caido','dolor'),_(.5,'rebote','dolor',a),_(.85,'caido','ko')]+([_(1.08,'rebote','ko',b),_(1.32,'caido','ko')] if b else [])+[_(3,'caido','ko')]
