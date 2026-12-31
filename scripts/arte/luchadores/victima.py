"""Quien recibe: cómo cuelga, se tuerce o patalea mientras lo sujetan, y cómo reacciona según de dónde viene el golpe.
Las usan los once cuando les toca recibir; el juego las acomoda en las manos de quien los agarra."""
from repertorio import Z, K, AG
P=lambda a,b,**k: Z.__setitem__(a,K(Z[b] if isinstance(b,str) else b,**k))
# ---------- sujeto del cuello: la cabeza jalada hacia abajo y las manos en los brazos del otro (clinch, frente a frente)
P('v_cue1','cuerpo1',h=.80,z=-.04,pel=(4,-26,0),pecho=(12,-58,0),cab=(4,-34,0),mn=(.24,.00,.44),cn=(1.,-.4,.0),dn=(-.2,.4,1.),mf=(-.22,.04,.48),cf=(-1.,-.4,.0),df=(.2,.4,1.),pn=(.27,.12,-.34),tn=(20,-20),pf=(-.21,.10,.22))
P('v_cue2','v_cue1',h=.74,pel=(10,-30,8),pecho=(30,-68,10),cab=(14,-40,14),mn=(.34,-.18,.30),dn=(.1,-.2,1.),mf=(-.18,-.02,.46),pf=(-.23,.13,.12),tf=(-4,-28))
P('v_cue3','v_cue1',h=.76,pel=(-4,-24,-8),pecho=(-10,-60,-10),cab=(-8,-34,-12),mn=(.20,.06,.46),mf=(-.34,-.14,.30),df=(-.1,-.2,1.),pn=(.28,.17,-.24),tn=(16,-40))
# ---------- la nuca (o el brazo) en manos del otro, a cualquier altura: el juego escoge el dibujo según qué tan arriba estén esas manos
P('v_nuc1','cuerpo1',h=1.0,z=.02,pel=(4,2,0),pecho=(8,-8,0),cab=(6,-34,6),mn=(.25,-.30,.36),cn=(1.,.0,-.4),dn=(-.15,.1,1.),mf=(-.24,-.26,.40),cf=(-1.,.0,-.4),df=(.15,.1,1.),pn=(.18,.17,-.16),rn=(.4,.2,1.),tn=(12,-50),pf=(-.16,.15,.12),rf=(-.3,.3,1.),tf=(-2,-46))
P('v_nuc2','v_nuc1',h=.95,z=.0,pel=(6,-10,0),pecho=(16,-28,4),cab=(8,-42,8),mn=(.26,-.22,.40),mf=(-.23,-.18,.44),pn=(.24,.12,-.28),tn=(16,-24),pf=(-.19,.10,.18),tf=(-4,0))
P('v_nuc3','v_cue1',h=.86,z=-.02,pel=(6,-20,0),pecho=(16,-46,3),cab=(8,-42,6),mn=(.25,-.12,.43),mf=(-.22,-.08,.47),pn=(.26,.12,-.32),pf=(-.20,.10,.21))
P('v_nuc4','v_cue1',h=.74,z=-.06,pel=(8,-34,0),pecho=(18,-76,2),cab=(10,-40,4),mn=(.26,-.08,.38),mf=(-.22,-.04,.44),pn=(.30,.12,-.36),tn=(22,-18),pf=(-.23,.10,.24))
P('v_nuc5','v_cue1',h=.58,z=-.10,pel=(8,-46,0),pecho=(18,-98,0),cab=(10,-44,2),mn=(.32,-.20,.30),dn=(.0,-.6,1.),mf=(-.28,-.16,.36),df=(.0,-.5,1.),pn=(.32,.13,-.38),tn=(24,-28),pf=(-.25,.11,.26))
P('v_cod1','agarre',h=.97,z=.0,pel=(-10,0,-3),pecho=(-26,-6,-8),cab=(-8,10,-10),mf=(-.04,.30,.76),cf=(-.6,-.6,.0),df=(.0,.5,1.),ff=(0,-1.,.2),mn=(.42,.06,.02),cn=(1.,.0,-.4),dn=(.6,.4,.6),pn=(.24,.14,-.28),tn=(18,-40),pf=(-.20,.13,.20),tf=(0,-30),vuelta=-8)
P('v_cod2','v_cod1',h=.90,pel=(-12,-14,-4),pecho=(-34,-30,-10),cab=(-12,4,-14),mf=(-.04,.22,.80),df=(.0,.35,1.),mn=(.42,-.10,.06),dn=(.5,-.3,.7),pn=(.28,.12,-.36),tn=(20,-24),pf=(-.22,.10,.26),tf=(0,0),vuelta=-8)
P('v_nuc3b','v_cue1',mn=(.24,-.08,.42),mf=(-.22,-.04,.46))
SUBE=('v_nuc1','v_nuc2','v_nuc3','v_nuc3b','v_nuc4','v_nuc5')
CODO=('v_cod1','v_cod2','v_bra1','v_bra2','v_cod5')
# ---------- en vilo, tomado del cuerpo: patalea y empuja
P('v_vil1','colgado',h=1.0,pel=(4,8,3),pecho=(8,16,-3),cab=(10,20,4),mn=(.36,.24,.36),cn=(1.,-.3,-.1),dn=(.1,.7,.8),mf=(-.34,.30,.40),cf=(-1.,-.3,-.1),df=(-.1,.7,.8),pn=(.16,.30,-.30),rn=(.3,.1,1.),tn=(4,-58),pf=(-.15,.60,.30),rf=(-.3,.8,1.),tf=(-2,-34))
P('v_vil2','v_vil1',pel=(4,10,-3),pecho=(12,20,3),cab=(14,26,-6),mn=(.42,.40,.12),dn=(.4,1.,.2),mf=(-.30,.10,.46),df=(.1,.4,1.),pn=(.18,.58,.22),rn=(.4,.8,1.),tn=(6,-34),pf=(-.14,.32,-.24),rf=(-.2,.1,1.),tf=(-2,-58))
# ---------- cargado en alto, boca arriba
P('v_alt1','vuelo3',h=.98,pel=(6,84,0),pecho=(12,98,-4),cab=(20,62,-30),mn=(.44,.10,-.24),cn=(1.,.1,-.3),dn=(.6,-.6,-.5),mf=(-.46,.22,-.10),cf=(-1.,.1,-.3),df=(-.6,.5,-.6),pn=(.12,.90,.70),rn=(.2,1.,.0),tn=(8,30),pf=(-.10,.72,.58),rf=(-.1,1.,.2),tf=(0,10),vuelta=-40)
P('v_alt2','v_alt1',pecho=(12,102,4),cab=(20,70,-24),mn=(.40,.30,-.14),dn=(.5,.6,-.6),mf=(-.42,-.02,-.26),df=(-.6,-.6,-.4),pn=(.12,.74,.64),pf=(-.10,.92,.66),vuelta=-40)
# ---------- atravesado en los hombros o sobre un muslo, boca abajo
P('v_baj1','doblado',h=.98,pel=(4,-62,0),pecho=(8,-112,0),cab=(8,-84,0),mn=(.20,-.44,-.02),cn=(1.,.0,-.4),dn=(.1,-1.,.0),mf=(-.22,-.42,.04),cf=(-1.,.0,-.4),df=(-.1,-1.,.0),pn=(.16,.46,-.42),rn=(.2,-.2,1.),tn=(4,-70),pf=(-.14,.60,-.28),rf=(-.2,.1,1.),tf=(-2,-66),vuelta=-22)
P('v_baj2','v_baj1',pecho=(14,-104,6),cab=(14,-66,8),mn=(.34,-.36,.12),dn=(.4,-.8,.4),pn=(.16,.62,-.20),pf=(-.14,.44,-.44),vuelta=-22)
# ---------- de cuerpo entero por el aire: así pasa por encima de la cadera o del hombro (el juego lo gira)
P('v_rec1','vuelo1',h=1.0,pel=(8,6,2),pecho=(14,2,-4),cab=(10,8,-6),mn=(.44,.42,.14),cn=(1.,.0,-.2),dn=(.3,1.,.3),mf=(-.42,.30,.30),cf=(-1.,.0,-.2),df=(-.3,.8,.6),pn=(.20,.28,-.34),rn=(.4,.0,1.),tn=(6,-60),pf=(-.16,.46,.44),rf=(-.3,.8,.9),tf=(-2,-24))
P('v_rec2','v_rec1',pecho=(20,-14,4),cab=(14,-12,6),mn=(.46,.12,.32),dn=(.4,.2,1.),mf=(-.40,.46,.10),df=(-.3,1.,.2),pn=(.18,.52,.30),rn=(.4,.8,1.),pf=(-.16,.34,-.28),rf=(-.2,.1,1.),tf=(-2,-56))
# ---------- un brazo atrapado y estirado: se inclina para que no se le rompa
P('v_bra1','agarre',h=.70,z=-.02,pel=(-14,-34,-6),pecho=(-40,-62,-14),cab=(-14,-6,-16),mf=(-.04,.14,.82),cf=(-.6,-.6,.0),df=(.0,.2,1.),ff=(0,-1.,.2),mn=(.40,-.24,.06),cn=(1.,.0,-.5),dn=(.4,-.7,.6),pn=(.30,.13,-.42),tn=(20,-26),pf=(-.23,.10,.30),vuelta=-8)
P('v_bra2','v_bra1',h=.58,pel=(-18,-42,-10),pecho=(-48,-78,-20),cab=(-20,10,-24),mf=(-.02,.26,.78),mn=(.34,-.46,.16),dn=(.2,-1.,.5),pn=(.32,.14,-.50),rn=(.6,-.1,1.),tn=(14,-40))
P('v_cod5','v_bra2',h=.50,z=-.04,pel=(-18,-50,-10),pecho=(-46,-98,-18),cab=(-20,14,-24),mf=(-.02,.14,.74),df=(.0,-.2,1.),mn=(.36,-.50,.14),pn=(.30,.12,-.54),tn=(12,-52),pf=(-.24,.10,.22),vuelta=-8)
# ---------- lo toman de una pierna: se va de espaldas aleteando los brazos
P('v_pie1','vuelo1',h=.86,z=-.06,pel=(4,24,0),pecho=(10,22,-4),cab=(8,-4,-6),mn=(.50,.24,-.02),cn=(1.,.0,-.4),dn=(.7,.8,-.1),mf=(-.46,.32,.10),cf=(-1.,.0,-.4),df=(-.6,.9,.1),pn=(.22,.13,-.10),rn=(.5,.3,1.),tn=(24,-30),pf=(-.10,.80,.72),rf=(-.2,1.,.4),tf=(0,20),vuelta=-26)
P('v_pie2','v_pie1',h=.80,pel=(6,34,0),pecho=(16,34,4),cab=(12,4,6),mn=(.44,.42,-.18),dn=(.5,1.,-.4),mf=(-.50,.10,-.02),df=(-.8,.2,.2),pf=(-.10,.90,.66),vuelta=-28)
# ---------- apretado contra el pecho: sin aire, la cabeza se va hacia atrás
P('v_abr1','colgado',h=1.0,pel=(4,4,0),pecho=(8,20,0),cab=(10,44,6),mn=(.38,-.08,.22),cn=(1.,.2,-.4),dn=(.3,-.5,.9),mf=(-.36,-.04,.28),cf=(-1.,.2,-.4),df=(-.3,-.5,.9),pn=(.15,.24,-.12),rn=(.3,.1,1.),tn=(6,-66),pf=(-.14,.28,.06),rf=(-.2,.2,1.),tf=(-2,-64))
P('v_abr2','v_abr1',pel=(4,12,0),pecho=(8,34,0),cab=(10,62,-6),mn=(.44,.16,.06),dn=(.8,.6,.2),mf=(-.42,.20,.12),df=(-.8,.6,.2),pn=(.18,.38,.10),rn=(.4,.6,1.),tn=(6,-40),pf=(-.16,.42,.26),rf=(-.3,.8,1.),tf=(-2,-36))
# ---------- sin aire: las manos al cuello y de puntas
P('v_aho1','colgado',h=.95,pel=(4,4,0),pecho=(10,8,0),cab=(8,28,0),mn=(.09,.20,.20),cn=(1.,-.5,.1),dn=(-.7,.8,-.1),fn=(-.3,0,-1.),mf=(-.09,.22,.22),cf=(-1.,-.5,.1),df=(.7,.8,-.1),ff=(.3,0,-1.),pn=(.17,.17,-.16),rn=(.4,.2,1.),tn=(10,-52),pf=(-.15,.15,.10),rf=(-.2,.3,1.),tf=(-2,-46))
P('v_aho2','v_aho1',h=.97,pel=(6,8,4),pecho=(16,14,5),cab=(14,38,10),mn=(.12,.16,.22),mf=(-.08,.24,.20),pn=(.18,.34,.12),rn=(.4,.8,1.),tn=(8,-30),pf=(-.15,.17,.04),tf=(-2,-52))
# ---------- de rodillas, con el otro encima
P('v_rod1','hincado',h=.48,pel=(6,-12,0),pecho=(14,-30,0),cab=(8,26,8),mn=(.30,.04,.34),cn=(1.,-.4,-.1),dn=(-.2,.8,.6),mf=(-.26,-.36,.24),pn=(.22,.10,-.42),pf=(-.20,.10,-.32))
P('v_rod2','v_rod1',h=.44,pecho=(24,-44,10),cab=(16,14,16),mn=(.36,-.22,.30),dn=(.1,-.3,1.),mf=(-.30,-.46,.22))
# ================================================================= REACCIONES
# de abajo hacia arriba: la barbilla se dispara al cielo y queda de puntas
P('r_arr1','cara1',h=.97,z=-.08,pel=(6,12,0),pecho=(14,28,0),cab=(8,64,4),cabo=(0,.02,-.05),mn=(.48,.00,-.12),cn=(1.,.1,-.5),dn=(.7,.2,-.3),mf=(-.46,.06,.02),cf=(-1.,.1,-.5),df=(-.7,.2,-.2),pn=(.24,.18,-.18),tn=(14,-56),pf=(-.18,.16,.12),tf=(-2,-48))
P('r_arr2','cara2',h=.86,z=-.16,pel=(8,12,0),pecho=(20,24,4),cab=(12,30,8),mn=(.44,-.18,-.02),dn=(.4,-.5,.6),mf=(-.42,-.10,.10),df=(-.4,-.4,.7),pn=(.28,.11,-.40),pf=(-.20,.13,.12),tf=(-2,-14))
# de arriba hacia abajo: la cabeza se hunde y las rodillas se doblan
P('r_aba1','cuerpo1',h=.62,z=.0,pel=(4,-32,0),pecho=(12,-74,0),cab=(6,-60,4),cabo=(0,-.05,.05),mn=(.38,-.14,.12),cn=(1.,.3,-.3),dn=(.5,-.8,.3),mf=(-.36,-.10,.18),cf=(-1.,.3,-.3),df=(-.5,-.8,.3),pn=(.32,.13,-.26),rn=(.8,.4,.8),tn=(28,-22),pf=(-.26,.10,.22),rf=(-.6,.5,1.))
P('r_aba2','r_aba1',h=.68,pecho=(20,-58,6),cab=(12,-22,10),mn=(.26,-.38,.22),dn=(-.2,-.8,.5),mf=(-.18,.14,.30),cf=(-1.,-.4,.1),df=(.5,.9,.1),cabo=(0,-.01,.01))
# de lado: el torso se tuerce y la cara sale disparada hacia un costado
P('r_lad1','cara1',h=.84,z=-.06,pel=(26,2,10),pecho=(64,4,20),cab=(76,2,30),cabo=(.05,-.02,-.02),mn=(.40,.20,-.10),cn=(1.,.0,-.5),dn=(.6,.6,-.2),mf=(.02,.04,.40),cf=(-.8,-.4,.3),df=(.6,.2,.8),pn=(.30,.11,-.24),tn=(36,-8),pf=(-.20,.15,.22),tf=(10,-26))
P('r_lad2','cara2',h=.82,z=-.10,pel=(16,-6,6),pecho=(42,-16,14),cab=(46,-20,26),mn=(.36,-.26,.04),dn=(.1,-.7,.6),mf=(-.10,.10,.40),df=(.4,.5,.7),pn=(.30,.10,-.30),pf=(-.22,.11,.24))
# se le van los pies: cae de costado
P('r_bar1','pierna1',h=.74,z=-.04,pel=(4,20,-10),pecho=(14,6,-14),cab=(8,-18,-10),mn=(.50,.24,.06),cn=(1.,.0,-.3),dn=(.6,.8,.1),mf=(-.44,.10,-.10),cf=(-1.,.0,-.4),df=(-.6,-.2,-.3),pn=(.14,.24,.40),rn=(.2,.7,1.),tn=(10,10),pf=(-.12,.14,.24),rf=(-.2,.9,.7),tf=(-2,24),vuelta=-22)
P('r_bar2','vuelo2',h=.62,z=-.06,pel=(6,56,-6),pecho=(18,48,-12),cab=(16,14,-30),mn=(.46,-.20,-.26),cn=(1.,.2,-.4),dn=(.4,-.8,-.4),mf=(-.42,.26,-.06),cf=(-1.,.0,-.4),df=(-.6,.6,-.2),pn=(.13,.72,.70),rn=(.2,1.,.1),tn=(10,30),pf=(-.11,.62,.52),rf=(-.1,1.,.2),tf=(-2,40),vuelta=-40)
P('r_bar3','rebote',h=.42,z=-.12,pel=(6,72,0),pecho=(20,68,-6),cab=(24,36,-46),mn=(.46,-.18,-.16),mf=(-.40,.24,-.08),pn=(.13,.72,.68),pf=(-.11,.60,.56),vuelta=-40)
# se tambalea: pasos hacia atrás buscando el equilibrio
P('r_tam1','mareo1',h=.84,z=-.04,pel=(6,10,8),pecho=(16,14,14),cab=(10,-6,20),mn=(.52,.20,.02),cn=(1.,.0,-.4),dn=(.7,.7,.2),mf=(-.38,-.26,.18),cf=(-1.,.1,-.4),df=(-.4,-.7,.5),pn=(.24,.11,-.44),tn=(20,-14),pf=(-.20,.18,.02),tf=(-4,-30))
P('r_tam2','mareo1',h=.80,z=-.02,pel=(6,-10,-8),pecho=(14,-26,-14),cab=(8,-30,-18),mn=(.34,-.30,.24),dn=(.2,-.6,.8),mf=(-.50,.18,.08),df=(-.7,.7,.2),pn=(.24,.19,-.10),tn=(16,-34),pf=(-.20,.10,-.30),tf=(-6,0))
SUELTOS=('v-','r-')
def clips(n,pz,mix,k_,sr,np):
  """nombre → clip. Los `v-` son bucles cortos: mientras dura el agarre el cuerpo no deja de luchar."""
  o={}; nada=np.zeros(3)
  def vaiven(a,b,dur,ex='dolor',c=None):
    A,B_=pz(n,a),pz(n,b); L=[A,mix(A,B_,.5),B_] if c is None else [A,B_,pz(n,c)]; f=[L[0],L[1],L[2],L[1]] if c is None else [L[0],mix(L[0],L[1],.5),L[1],mix(L[1],L[0],.5),L[0],mix(L[0],L[2],.5),L[2],mix(L[2],L[0],.5)]
    return dict(f=[(i/len(f),q,ex,nada) for i,q in enumerate(f)],loop=1,dur=dur)
  o['v-cuello']=vaiven('v_cue1','v_cue2',24,c='v_cue3'); o['v-vilo']=vaiven('v_vil1','v_vil2',16); o['v-alto']=vaiven('v_alt1','v_alt2',18); o['v-bajo']=vaiven('v_baj1','v_baj2',22); o['v-recto']=vaiven('v_rec1','v_rec2',18)
  o['v-brazo']=vaiven('v_bra1','v_bra2',20); o['v-pie']=vaiven('v_pie1','v_pie2',16); o['v-abrazo']=vaiven('v_abr1','v_abr2',18); o['v-ahogo']=vaiven('v_aho1','v_aho2',14); o['v-rodillas']=vaiven('v_rod1','v_rod2',20)
  def escala(ps,N):
    Q=[pz(n,p) for p in ps]; f=[]
    for i in range(N): u=i/(N-1)*(len(Q)-1); j=min(len(Q)-2,int(u)); f.append((i/N,mix(Q[j],Q[j+1],u-j),'dolor',nada))
    return dict(f=f,loop=0,dur=N*8)      # despacio, para que la tela y las cintas caigan solas
  o['v-nuca']=escala(SUBE,11); o['v-codo']=escala(CODO,9)      # no se animan: cada dibujo es una altura, de arriba a abajo
  o['r-arriba']=sr([k_(0,'cara0','dolor'),k_(.35,'r_arr1','dolor',y=.05),k_(.8,'r_arr1','dolor'),k_(1.7,'r_arr2','dolor')],24,4,fino=2.6)
  o['r-abajo']=sr([k_(0,'cara0','dolor'),k_(.4,'r_aba1','dolor'),k_(.9,'r_aba1','dolor'),k_(1.8,'r_aba2','dolor')],24,4,fino=2.6)
  o['r-lado']=sr([k_(0,'cara0','dolor'),k_(.4,'r_lad1','dolor',x=-.04),k_(.9,'r_lad1','dolor'),k_(1.8,'r_lad2','dolor')],24,4,fino=2.6)
  o['r-barrida']=sr([k_(0,'pierna1','dolor'),k_(.5,'r_bar1','dolor'),k_(1.4,'r_bar2','dolor'),k_(3,'r_bar3','dolor')],22,3.4,False,fino=2.6)
  o['r-tambalea']=vaiven('r_tam1','r_tam2',30,'dolor')
  return o
