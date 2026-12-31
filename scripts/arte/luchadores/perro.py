from anat import *
def cabeza_perro(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='negro',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.020,-.010),z(.098,.092,.112),RT,k=.03,**c); e.elip(q(0,.055,.045),z(.074,.046,.070),RT,k=.02,**c); e.cono(q(0,-.030,.060),q(0,-.040,.175),.060*s,.046*s,k=.03,**c); e.caja(q(0,-.024,.150),z(.044,.034,.060),RT,'negro',g,k=.025,red=.03*s)
  for a in(-1,1):
    e.elip(q(.036*a,-.052,.165),z(.030,.036,.055),marco(Y+Z*.25,Z+X*a*.3),k=.012,**c); e.elip(q(.046*a,-.076,.110),z(.022,.046,.052),RT,k=.014,**c)      # belfos
    e.elip(q(.082*a,-.030,.012),z(.040,.066,.062),RT,k=.02,**c); e.elip(q(.038*a,.050,.094),z(.040,.017,.028),marco(Y+X*a*-.45,Z),k=.008,**c)            # masetero, ceja fruncida
    e.elip(q(.045*a,-.006,.088),z(.026,.014,.030),RT,k=.012,**c)
    o=e.grupo(); e.elip(q(.045*a,.027,.0985),z(.019,.0165,.0165),RT,'ojo',o); e.elip(q(.049*a,.026,.1115),z(.0100,.0108,.0062),RT,'iris',o,k=0); e.elip(q(.0505*a,.026,.1158),z(.0048,.0056,.0035),RT,'pupila',o,k=0)
    l=e.grupo(); e.elip(q(.043*a,.0455,.101),z(.031,.0115,.022),marco(Y+X*a*-.50,Z),'negro',l); e.elip(q(.044*a,.010,.098),z(.024,.0065,.018),RT,'negro',l)
    h=e.grupo(); e.gor=h; P=[q(.066*a,.092,.010),q(.112*a,.092,.012),q(.138*a,.040,.022),q(.132*a,-.022,.036)]; oo=e.off('ore',[q(.112,.092,.012),q(.138,.04,.022),q(.132,-.022,.036)],'cab') if a==-1 and hasattr(e,'off') else oo if hasattr(e,'off') else V(0,0,0); P=[P[0],P[1],P[2]+oo*.45,P[3]+oo]
    for i,(p,rr) in enumerate(zip(curva(P,9),np.interp(np.linspace(0,1,10),[0,.35,.75,1],[.020,.036,.034,.012]))): e.elip(p,z(.013,.030,rr),marco(Y*(1 if i>3 else .3)+X*a*(.2 if i>3 else -1),Z),'negro',h,k=.02)
    e.elip(q(.040*a,-.055,.170),z(.034,.040,.075),RT,'fuego',g,op=2,k=.012); e.elip(q(.075*a,-.045,.050),z(.045,.042,.060),RT,'fuego',g,op=2,k=.015); e.elip(q(.040*a,.068,.094),z(.015,.011,.03),RT,'fuego',g,op=2,k=.008)
  for i in range(4): [e.cono(q(.020*a,-.006-.002*i,.118+.014*i),q(.044*a,-.018-.004*i,.108+.014*i),.0055*s,.004*s,'negro',g,k=.008) for a in(-1,1)]      # hocico arrugado al gruñir
  for i in range(3): e.cono(q(-.022,.022+.0*i,.082+.018*i),q(.022,.022,.082+.018*i),.006*s,.006*s,'negro',g,k=.010)
  j=e.grupo(); e.cono(q(0,-.100,.030),q(0,-.108,.150),.046*s,.030*s,'fuego',j,k=.02)       # mandíbula
  b=e.grupo(); e.elip(q(0,-.078,.120),z(.040,.022,.078),RT,'boca',b); 
  d=e.grupo()
  for a in(-1,1):
    e.cono(q(.032*a,-.060,.198),q(.032*a,-.108,.205),.0095*s,.0015*s,'diente',d); e.cono(q(.026*a,-.094,.182),q(.028*a,-.066,.190),.0075*s,.002*s,'diente',d)
    for i in range(4): e.cono(q(.045*a,-.066,.182-.020*i),q(.045*a,-.090,.180-.020*i),.0078*s,.003*s,'diente',d)
    for i in range(2): e.cono(q(.008*a+.009*a*i,-.068,.212-.002*i),q(.008*a+.009*a*i,-.082,.213-.002*i),.0052*s,.0042*s,'diente',d)
  n=e.grupo(); e.elip(q(0,.004,.206),z(.027,.020,.017),RT,'nariz',n,k=0)
  for a in(-1,1): e.elip(q(.0125*a,.001,.220),z(.007,.006,.008),RT,'nariz',n,op=1,k=.004)
  e.flujo=getattr(e,'flujo',{}); e.flujo[g]=(q(0,-.01,.22),(0,-.25,0)); return g
