"""Golpes de la pelea piloto: carga, cadera, contacto, seguimiento y regreso, con el peso pasando de una pierna a la otra."""
def instala(K,Z,R,k_,G):
  C=lambda b,**k:K(Z[b] if isinstance(b,str) else b,**k)
  # --- Zac, cruzado: se sienta en la pierna de atrás, gira la cadera, después el hombro y al final el puño
  a=dict(cn=(1.,-.35,-.8),dn=(-.25,.45,.85),rn=(.55,.1,.9),tn=(32,0))
  Z['cz1']=C('cruzado0',h=.845,z=-.105,pel=(26,-3,0),pecho=(60,-7,4),cab=(-8,-10,0),mn=(.34,.13,-.01),mf=(-.15,.20,.51),pf=(-.20,.13,.27),tf=(-4,-12),vuelta=6,**a)
  Z['cz1b']=C('cz1',h=.828,z=-.125,pecho=(68,-5,5),mn=(.36,.12,-.07),mf=(-.15,.21,.54),pf=(-.20,.15,.27),tf=(-4,-18))
  Z['cz2']=C('cruzado',h=.835,z=.05,pel=(-24,-6,0),pecho=(8,-18,2),cab=(4,-14,0),mn=(.25,.17,.20),cn=(1.,-.05,-.5),dn=(-.15,.20,1.),mf=(-.15,.19,.36),pn=(.25,.15,-.30),tn=(8,-26),pf=(-.21,.10,.39),vuelta=-10)
  Z['cz3']=C('cruzado',h=.815,z=.21,pel=(-36,-8,0),pecho=(-58,-26,-4),cab=(12,-12,4),mn=(-.02,.15,.94),dn=(-.05,.0,1.),mf=(-.14,.18,.18),pn=(.23,.20,-.28),tn=(-10,-42),pf=(-.21,.10,.43),vuelta=-26)
  Z['cz4']=C('cz3',h=.803,z=.235,pel=(-42,-8,0),pecho=(-76,-30,-8),cab=(18,-10,6),mn=(-.18,.06,.80),dn=(-.45,-.15,.9),mf=(-.15,.20,.15),vuelta=-30)
  Z['cz5']=C('cruzado',h=.83,z=.17,pel=(-28,-6,0),pecho=(-46,-28,-4),mn=(-.05,-.03,.45),cn=(.9,-.8,.1),dn=(-.3,.3,.9),vuelta=-18)
  Z['cz6']=C(G['perro'],h=.862,z=.03,pel=(9,-5,0),pecho=(26,-19,0),mn=(.23,-.02,.22),mf=(-.17,.13,.46))
  R['perro']['hp']=[k_(.28,'cz1','serio'),k_(.55,'cz1b','serio'),k_(.80,'cz2','grito'),k_(1,'cz3','grito'),k_(1.6,'cz4','grito'),k_(2.15,'cz5','fuerza'),k_(2.5,'cz6','fuerza')]
  # --- Zac, jab: hombro atrás un instante, latigazo y regreso por el mismo carril
  Z['jb1']=C('jab0',h=.875,z=-.06,pel=(-4,-4,0),pecho=(-12,-14,0),cab=(6,-12,0),mf=(-.20,.12,.25),mn=(.17,.14,.27),vuelta=-2)
  Z['jb3']=C('jab',h=.872,z=.165,pel=(20,-6,0),pecho=(52,-20,-4),mf=(-.13,.17,.91),df=(0,.02,1.),cf=(-.7,-.6,0.),mn=(.14,.18,.25),pf=(-.20,.10,.50),vuelta=-26)
  Z['jb4']=C('jb3',h=.862,z=.18,pecho=(60,-23,-7),mf=(-.10,.11,.87),vuelta=-28)
  Z['jb5']=C('jab',z=.07,pel=(10,-5,0),pecho=(32,-20,0),mf=(-.16,.12,.60),df=(.05,.45,.9),pf=(-.20,.10,.42),vuelta=-12)
  R['perro']['lp']=[k_(.5,'jb1','serio'),k_(1,'jb3','fuerza'),k_(1.7,'jb4','fuerza'),k_(2.3,'jb5','fuerza')]
  # --- Zac, volado: el puño baja desde atrás de la oreja y sigue de largo
  Z['vo3']=C('z_vol',h=Z['z_vol']['h']-.025,z=Z['z_vol']['z']+.02)
  p=Z['z_vol']; Z['vo4']=C('vo3',pecho=(p['pecho'][0]-20,p['pecho'][1]-9,p['pecho'][2]-6),mn=(p['mn'][0]-.17,p['mn'][1]-.17,p['mn'][2]-.12),h=p['h']-.045)
  Z['vo5']=C('cz5',mn=(-.08,-.08,.40),h=.82)
  R['perro']['hk']=[k_(.40,'z_vol0','serio'),k_(.62,'z_vol0','serio',x=-.02),k_(1,'vo3','grito'),k_(1.7,'vo4','grito'),k_(2.2,'vo5','fuerza'),k_(2.55,'cz6','fuerza')]
  # --- Kure, codo: el codo sube, la cadera jala y la punta corta en horizontal
  Z['cd1']=C('codo0',h=.915,z=-.06,pel=(20,-2,0),pecho=(48,-5,6),cab=(-6,-10,0),mn=(.30,.21,.02),cn=(1.,.40,-.7),dn=(-.5,.6,.4),mf=(-.13,.22,.47),pf=(-.17,.13,.26),tf=(-4,-16),vuelta=6)
  Z['cd1b']=C('cd1',h=.90,z=-.08,pecho=(56,-3,8),mn=(.32,.22,-.03),pf=(-.17,.15,.26),tf=(-4,-22))
  Z['cd2']=C('codo',h=.89,z=.10,pel=(-22,-4,-2),pecho=(2,-12,0),mn=(.15,.18,.15),cn=(1.,.30,.35),dn=(-.9,.2,.2),mf=(-.15,.20,.32),pn=(.23,.15,-.25),tn=(6,-28),vuelta=-14)
  Z['cd3']=C('codo',h=.865,z=.265,pel=(-38,-7,-4),pecho=(-72,-20,-8),cab=(8,-9,2),vuelta=-28)
  Z['cd4']=C('codo',h=.855,z=.28,pel=(-44,-7,-5),pecho=(-98,-18,-11),cab=(14,-8,4),mn=(-.29,.09,.11),vuelta=-20)
  Z['cd5']=C('codo',h=.88,z=.16,pel=(-24,-5,-2),pecho=(-54,-17,-4),mn=(-.10,.05,.27),cn=(.8,-.4,.5),dn=(-.6,.6,.4),vuelta=-14)
  Z['cd6']=C(G['cuervo'],h=G['cuervo']['h']-.02,z=.0,pel=(8,0,0),pecho=(24,-9,0),mn=(.14,.17,.27),mf=(-.14,.26,.43))
  R['cuervo']['hp']=[k_(.30,'cd1','serio'),k_(.55,'cd1b','serio'),k_(.80,'cd2','grito'),k_(1,'cd3','grito'),k_(1.6,'cd4','grito'),k_(2.15,'cd5','fuerza'),k_(2.5,'cd6','fuerza')]
  # --- Kure, patada circular: planta, enrosca, sube la rodilla y la tibia llega como látigo
  Z['tk1']=C('circular0',h=.91,z=.02,pel=(24,-4,-4),pecho=(42,-12,-6),cab=(-2,-12,0),mn=(.18,.22,.24),mf=(-.12,.22,.47),pn=(.26,.15,-.34),rn=(.5,.1,1.),tn=(22,-38),pf=(-.15,.10,.24),rf=(-.2,.2,1.),tf=(-20,0),vuelta=6)
  Z['tk2']=C('circular',h=.99,z=.06,pel=(-46,16,18),pecho=(-4,11,8),mn=(.27,-.12,.04),pn=(.31,1.02,.46),rn=(.9,.55,.6),tn=(2,-38),tf=(-56,0),vuelta=-18)
  Z['tk3']=C('circular',h=1.0,z=.10,pel=(-70,22,20),pecho=(-30,24,14),cab=(8,-6,0),mn=(.27,-.36,-.16),vuelta=-26)
  Z['tk4']=C('circular2',pel=(-102,15,12),pecho=(-66,13,6),pn=(-.42,1.00,.70),mn=(.26,-.30,-.06),vuelta=-12)
  Z['tk6']=C(G['cuervo'],h=G['cuervo']['h']-.045,z=.02,pel=(12,-2,0),pecho=(26,-13,0),mn=(.15,.18,.26),mf=(-.14,.24,.42),pn=(.22,.12,-.20),tn=(34,-12),tf=(-10,-8))
  R['cuervo']['hk']=[k_(.24,'tk1','serio'),k_(.55,'circular0','serio'),k_(.82,'tk2','grito'),k_(1,'tk3','grito'),k_(1.8,'tk4','grito'),k_(2.35,'camara','fuerza'),k_(2.7,'tk6','fuerza')]
  # --- Kure, directo largo: hombro atrás, el puño sale derecho y regresa a tapar la cara
  Z['kj1']=C('c_jab0',z=-.06,pel=(-4,-4,0),pecho=(-12,-10,0),cab=(6,-12,0),mf=(-.16,.21,.27),mn=(.12,.27,.30),vuelta=-2)
  Z['kj3']=C('c_jab',z=.155,pel=(20,-6,0),pecho=(48,-10,-4),mf=(-.09,.25,.90),pf=(-.18,.10,.51),vuelta=-26)
  Z['kj4']=C('kj3',h=Z['c_jab']['h']-.015,z=.17,pecho=(56,-13,-6),mf=(-.07,.19,.86),vuelta=-28)
  Z['kj5']=C('c_jab',z=.06,pel=(10,-4,0),pecho=(28,-8,0),mf=(-.13,.22,.60),df=(.05,.5,.9),pf=(-.17,.11,.40),tf=(-4,-8),vuelta=-10)
  R['cuervo']['lp']=[k_(.5,'kj1','serio'),k_(1,'kj3','grito'),k_(1.7,'kj4','fuerza'),k_(2.3,'kj5','fuerza')]
  # --- Kure, teep: la cadera empuja al final y el pie regresa doblado antes de pisar
  p=Z['teep']; Z['te3']=C('teep',h=p['h'],z=p['z']+.05,pel=(p['pel'][0]-4,p['pel'][1]+5,0),pecho=(p['pecho'][0],p['pecho'][1]+6,0),pf=(p['pf'][0],p['pf'][1]+.01,p['pf'][2]+.04))
  R['cuervo']['lk']=[k_(.5,'teep0','serio'),k_(1,'teep','grito'),k_(1.7,'te3','grito'),k_(2.4,'teep0','fuerza')]
