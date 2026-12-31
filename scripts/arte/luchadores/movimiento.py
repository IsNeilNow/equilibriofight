"""Cuerpo que se mueve de verdad: huesos de largo fijo, codos y rodillas resueltos por la mano y el pie, hombro que acompaña al brazo y columna que se curva."""
from anat import *; import anat, figuras as F
L_=dict(brazo=.312,ante=.300,mano=.105,muslo=.425,pierna=.430,cuello=.205,tronco=.372)
def ik(S,W,a,b,polo):
  """Codo o rodilla: triángulo de lados a y b que se dobla hacia `polo`."""
  d=W-S; n=np.linalg.norm(d); m=(a+b)*.972; 
  if n>m: W=S+d/n*m; d=W-S; n=m
  n=max(n,abs(a-b)*1.05+.02); x=(a*a-b*b+n*n)/(2*n); h=math.sqrt(max(a*a-x*x,0)); q=polo-u(d)*np.dot(polo,u(d)); return S+u(d)*x+u(q)*h,W
B=dict(h=.90,z=0.,x=0.,y=0., pel=(4,-4,0), pecho=(16,-20,0), cab=(2,-10,0), cabo=(0,0,0),
 mn=(.20,.04,.28), cn=(.9,-1.,-.3), dn=(-.45,.65,.6), mf=(-.17,.17,.48), cf=(-.8,-1.,.2), df=(.1,.75,.6),
 pn=(.27,.10,-.30), rn=(.55,.1,.9), tn=(32,0), pf=(-.20,.10,.32), rf=(-.35,.1,1.), tf=(-4,0))
def P_(**k): return {**B,**k}
POSES=dict(
 guardia=P_(),
 paso=P_(h=.915,z=.05,pecho=(12,-18,0),pf=(-.20,.13,.42),tf=(-4,14),pn=(.27,.125,-.26),tn=(26,-14)),
 jab=P_(h=.885,z=.07,pel=(16,-5,0),pecho=(44,-17,0),cab=(-4,-12,0),cabo=(.03,-.02,-.02),mf=(-.16,.17,.80),cf=(-.6,-1.,.0),df=(.0,.05,1.),mn=(.13,.17,.27),dn=(-.2,.9,.4),pf=(-.20,.10,.40)),
 cruzado=P_(h=.865,z=.09,pel=(-30,-6,0),pecho=(-46,-22,0),cab=(8,-14,0),cabo=(-.02,-.03,.02),mn=(.02,.17,.85),cn=(.6,-1.,.0),dn=(.0,.03,1.),mf=(-.13,.17,.24),cf=(-.7,-1.,.1),df=(.2,.9,.3),pn=(.24,.165,-.27),tn=(-6,-34),rn=(.05,-.1,1.)),
 gancho=P_(h=.875,z=.05,pel=(30,-5,4),pecho=(66,-16,6),cab=(0,-12,0),mf=(.02,.15,.44),cf=(-1.,.25,.1),df=(1.,.0,.12),mn=(.14,.16,.25),dn=(-.2,.9,.4),pf=(-.20,.125,.33),tf=(24,-20),rf=(.0,.0,1.)),
 carga=P_(h=.765,z=.0,pel=(14,-10,-6),pecho=(26,-42,-12),cab=(-6,-2,0),mn=(.26,-.20,.20),cn=(.5,-.6,-1.),dn=(-.3,.5,.9),mf=(-.16,.18,.36),pn=(.28,.10,-.30),pf=(-.22,.10,.34)),
 gancho_arriba=P_(h=.965,z=.10,pel=(-28,6,6),pecho=(-44,10,10),cab=(6,4,0),mn=(.05,.46,.40),cn=(.5,-1.,.3),dn=(-.1,1.,.1),mf=(-.16,.10,.22),cf=(-.8,-1.,-.1),df=(.2,.9,.3),pn=(.24,.185,-.18),tn=(-2,-42),rn=(.05,-.1,1.),pf=(-.20,.10,.36)),
 bloqueo=P_(h=.855,z=-.05,pel=(4,-10,0),pecho=(14,-36,0),cab=(2,-24,0),cabo=(0,-.04,-.02),mn=(.12,.23,.27),cn=(.35,-1.,.5),dn=(-.05,1.,.1),mf=(-.12,.24,.31),cf=(-.35,-1.,.5),df=(.05,1.,.1)),
 rodilla=P_(h=.945,z=.06,pel=(-16,8,6),pecho=(4,-8,4),cab=(4,-14,0),mn=(.24,-.02,.24),mf=(-.10,.16,.46),pn=(.10,.68,.13),rn=(.1,.6,1.),tn=(0,-52),pf=(-.14,.10,.06),tf=(-26,0),rf=(-.3,.1,1.)),
 patada=P_(h=.965,z=.05,pel=(-62,14,16),pecho=(-22,10,10),cab=(6,-8,0),mn=(.36,-.14,-.06),cn=(1.,-.6,-.6),dn=(.3,-.7,.4),mf=(-.10,.17,.30),df=(.2,.9,.3),pn=(-.02,1.00,.86),rn=(.7,.8,.4),tn=(10,-34),pf=(-.14,.10,.04),tf=(-62,0),rf=(-.5,.1,.8)),
 golpe_cara=P_(h=.875,z=-.12,pel=(14,14,0),pecho=(44,33,-10),cab=(54,48,20),cabo=(.02,-.02,-.05),mn=(.42,.02,.14),cn=(1.,-.6,-.5),dn=(.4,.1,.6),mf=(-.36,.10,.24),cf=(-1.,-.5,-.2),df=(-.3,.4,.7),pf=(-.20,.14,.30),tf=(0,18),pn=(.27,.10,-.34)),
 golpe_cuerpo=P_(h=.80,z=-.10,pel=(4,-30,0),pecho=(14,-66,0),cab=(6,-34,0),mn=(.14,-.24,.18),cn=(1.,-.2,-.8),dn=(-.9,-.1,.4),mf=(-.10,-.20,.24),cf=(-1.,-.1,-.6),df=(.9,-.1,.3),pn=(.25,.10,-.26),pf=(-.20,.10,.18)),
 agachado=P_(h=.545,z=-.02,pel=(6,-20,0),pecho=(18,-40,0),cab=(2,-8,0),mn=(.18,.10,.28),mf=(-.16,.17,.42),pn=(.34,.13,-.22),rn=(.9,.4,.8),tn=(34,-12),pf=(-.27,.10,.26),rf=(-.6,.4,1.)),
 salto=P_(h=1.30,z=.06,pel=(0,-14,0),pecho=(12,-26,0),cab=(2,-16,0),mn=(.26,.02,.22),mf=(-.22,.14,.40),pn=(.17,.66,-.14),rn=(.5,.3,1.),tn=(10,-38),pf=(-.16,.80,.22),rf=(-.3,.4,1.),tf=(0,-24)),
 cayendo=P_(h=.56,z=-.22,pel=(10,46,0),pecho=(26,40,-8),cab=(26,8,10),mn=(.46,-.10,-.10),cn=(1.,-.6,-.4),dn=(.5,-.5,.0),mf=(-.38,.10,.18),cf=(-1.,-.4,-.4),df=(-.3,.5,.6),pn=(.24,.10,.18),rn=(.4,.6,.8),tn=(10,4),pf=(-.16,.44,.52),rf=(-.2,1.,.4),tf=(0,46)),
 caido=P_(h=.150,z=-.20,pel=(6,84,0),pecho=(20,86,0),cab=(34,42,-84),cabo=(0,-.015,0),mn=(.52,-.12,-.02),cn=(1.,.15,.2),dn=(.4,.0,.9),mf=(-.46,-.05,-.22),cf=(-1.,.3,.2),df=(-.6,.1,-.7),pn=(.30,.125,.52),rn=(.45,1.,.0),tn=(46,56),pf=(-.16,.120,.68),rf=(-.35,1.,.0),tf=(-30,66)),
 levanta=P_(h=.50,z=-.04,pel=(6,-14,0),pecho=(22,-46,0),cab=(4,-10,0),mn=(.24,-.30,.18),cn=(1.,-.3,-.5),dn=(-.4,-.6,.4),mf=(-.20,-.06,.38),cf=(-.8,-.6,-.2),df=(.2,.2,.9),pn=(.20,.14,-.46),rn=(.3,-.8,.7),tn=(4,-58),pf=(-.18,.10,.24),rf=(-.3,.7,1.)),
 victoria=P_(h=.955,z=.0,pel=(20,4,0),pecho=(40,6,-6),cab=(10,10,0),mn=(.24,.62,.06),cn=(1.,.1,.2),dn=(-.05,1.,.0),mf=(-.28,-.16,.20),cf=(-1.,-.4,-.4),df=(.4,-.5,.6),pn=(.24,.10,-.14),pf=(-.22,.10,.14),tn=(44,0),tf=(2,0)))
def mezcla(a,b,t):
  t=float(np.clip(t,0,1)); return {k:(np.float64(a[k])*(1-t)+np.float64(b[k])*t) for k in a}
def esqueleto(P,yaw=46,m=1.6,ancho=1.40,esc=None):
  """De los parámetros de la pose a las articulaciones."""
  l={**L_,**(esc or {})}; f=F.Fig(); W=giro(yaw); w=lambda p:W@np.float64(p); f.W=W; f.fem=False; f.m=m; f.an=ancho; G=lambda t:giro(yaw+t[0],t[1],t[2])
  f.Rp=G(P['pel']); f.Rc=G(P['pecho']); f.Pe=w((P['x'],P['h'],P['z'])); X,Y,Z=f.Rc.T; ax,ay,az=f.Rp.T
  f.Ch=f.Pe+ay*l['tronco']*.52+Y*l['tronco']*.48+Z*.012; f.N1=f.Ch+Y*.205+Z*.030; f.Rh=G(P['cab'])
  acostado=np.clip((P['pecho'][1]-40)/40,0,1); arr=u(Y*(.72+.3*acostado)+V(0,1,0)*.42*(1-acostado)+Z*.40*(1-acostado)+f.Rh.T[2]*.10); f.H=f.N1+arr*l['cuello']+w(P['cabo']); f.N2=f.N1*.38+f.H*.62-f.Rh.T[2]*.035
  def brazo_(s,M,c,d):
    S0=f.Ch+X*.262*s*ancho/1.2+Y*.128; T=f.Ch+w(M); v=T-S0; al=np.clip(np.linalg.norm(v)/(l['brazo']+l['ante']),0,1); v=u(v); ele=np.dot(v,Y); ade=np.dot(v,Z)
    S=S0+Y*.060*max(0,ele)*1.-Y*.012*max(0,-ele)+Z*(.070*max(0,ade)*al**2-.020*max(0,-ade))-X*s*(.045*max(0,ele)+.030*max(0,ade)*al**2)      # la escápula acompaña
    E,W_=ik(S,T,l['brazo'],l['ante'],w(c)); return [S,E,W_,W_+u(u(w(d))+u(W_-E)*.55)*l['mano']]
  f.An=brazo_(1,P['mn'],P['cn'],P['dn']); f.Af=brazo_(-1,P['mf'],P['cf'],P['df'])
  def pierna_(s,A,r,t):
    C=f.Pe+ax*.100*s*ancho/1.2-ay*.055; A=w(A); y,p=np.radians(t); d=w((math.sin(y)*math.cos(p),math.sin(p),math.cos(y)*math.cos(p))); h_=w((math.sin(y),0,math.cos(y))); up=u(np.cross(np.cross(d,V(0,1,0)),d)) if abs(d[1])<.98 else -h_
    A[1]+=max(0,.030-(A-up*.070+d*.170)[1],.014-(A-up*.085-d*.075)[1])      # la suela nunca atraviesa el piso
    K,A2=ik(C,A,l['muslo'],l['pierna'],w(r)); return [C,K,A2,A2-up*.070+d*.170],up
  f.Ln,f.un=pierna_(1,P['pn'],P['rn'],P['tn']); f.Lf,f.uf=pierna_(-1,P['pf'],P['rf'],P['tf']); f.w=lambda x,y,z:W@V(x,y,z); 
  # columna: curva de la pelvis al pecho con su marco en cada punto
  L=np.linalg.norm(f.Ch-f.Pe); p0,p1,p2,p3=f.Pe,f.Pe+ay*L*.38,f.Ch-Y*L*.38,f.Ch
  def F_(t): c=p0*(1-t)**3+3*p1*t*(1-t)**2+3*p2*t*t*(1-t)+p3*t**3; y=u(3*(p1-p0)*(1-t)**2+6*(p2-p1)*t*(1-t)+3*(p3-p2)*t*t); x=f.Rp[:,0]*(1-t)+f.Rc[:,0]*t; z=u(np.cross(x,y)); z=z if np.dot(z,Z+az)>0 else -z; x=np.cross(y,z); x=x if np.dot(x,X)>0 else -x; return c,np.array([x,y,z]).T
  f.F=F_; f.L=L; return f
def tronco(e,f,mat,pecho=1.2,panza=0.,cu=1.6):
  """Torso que se dobla: abdomen y oblicuos sobre la curva de la columna; pectoral y dorsal anclados al húmero."""
  g=e.grupo(); e.gt=f.gt=g; c=dict(mat=mat,g=g); w=f.an; m=f.m; X,Y,Z=f.Rc.T; RT=f.Rc.T; q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z; fl=f.L/.372
  e.elip(f.Ch,V(.146*w,.182,.112*w**.35),RT,k=.03,**c); e.elip(f.Pe+f.Rp[:,1]*.005,V(.132*w,.10,.100*w**.4),f.Rp.T,k=.04,**c)
  for t in(.18,.36,.54,.72): C,R=f.F(t); e.elip(C+R[:,2]*.004,V((.113+.012*t)*w,.075,.092*w**.35),R.T,k=.05,**c)
  if panza: C,R=f.F(.5); bb=lambda f:(lambda c:[c[0],c[0]+c[1][:,2]*.12])(f.F(.5)); f.bam=f.off('bam',bb(f),('fn',bb)) if hasattr(f,'off') else V(0,0,0); e.elip(C+f.bam+R[:,2]*(.045+.03*panza),V(.150*w+.02*panza,.17,.105+.045*panza),R.T,k=.05,**c)
  for s,A in((1,f.An),(-1,f.Af)):
    S,E=A[0],A[1]; hu=S+(E-S)*.30
    # pectoral en tres abanicos hacia el húmero; se estira o se junta con el brazo
    for y0,y1,r in((.110,.030,.030),(.060,.0,.034),(.010,-.028,.030)):
      a=q(.026*s,y0,.098-.10*abs(y0-.05)); b=hu*.80+S*.20+Y*y1*.6+Z*.018; mi=(a*.56+b*.44)+Z*.020; d=b-a; L=np.linalg.norm(d); e.elip(mi,V(r*1.25*pecho,L*.50,r*.98*pecho*min(1.25,(.20/L)**.4)),marco(d,Z+X*s*.35),k=.010,**c)
    e.cono(q(.018*s,.146,.070),S*.72+q(.12*s,.165,.03)*.28+Y*.012,.0125,.0135,k=.012,**c)                                    # clavícula
    e.cono(q(.030*s,.225,-.030),S+Y*.018-Z*.02,.050*m,.034*m,k=.03,**c)                                                         # trapecio
    e.cono(q(.075*s,-.075,-.050),S+(E-S)*.20-Z*.020,.062*m,.030*m,k=.03,**c); e.elip(q(.098*s,.0,-.045),V(.044*m,.13,.056*m),marco(Y+X*s*.3,Z),k=.02,**c)      # dorsal
    e.elip(q(.072*s,.09,-.085),V(.060*w,.075,.030),RT,k=.02,**c)                                                               # escápula
    if panza<.6:
      for i,t in enumerate((.88,.68,.48)): C,R=f.F(t); e.caja(C+R[:,0]*(.0325-.002*i)*s*w**.5+R[:,2]*(.092*w**.35+(.010,.006,-.002)[i])+R[:,1]*.003*s,V((.029-.002*i)*w**.6,.0325*fl,.020),marco(R[:,1]+R[:,0]*s*(.10-.07*i),R[:,2]+R[:,0]*s*.30),mat,g,k=.012,red=.019)
      C,R=f.F(.20); e.elip(C+R[:,0]*.028*s+R[:,2]*.088*w**.35,V(.030*w,.070,.018),R.T,k=.012,**c)
      C,R=f.F(.48); e.elip(C+R[:,0]*.088*s*w+R[:,2]*.030,V(.032*w,.105*fl,.060),marco(R[:,1]+R[:,0]*s*.10,R[:,2]+R[:,0]*s*.6),k=.016,**c)          # oblicuo
      for i in range(4): e.elip(q(.114*s,-.030-.036*i,.058-.008*i),V(.034,.0120,.018),marco(Y+X*s*.75,Z+X*s*.8),k=.006,**c)
  e.cono(q(0,.17,-.01),f.N1,.080*cu,.068*cu,k=.04,**c); e.cono(f.N1,f.N2,.068*cu,.064*cu,k=.03,**c); e.cono(f.N2,f.H-f.Rh[:,2]*.03,.064*cu,.060*cu,k=.03,**c)
  for s in(-1,1): e.cono(q(.018*s,.160,.055),f.H+f.Rh[:,0]*.055*s*cu*.8-f.Rh[:,2]*.03,.017*cu,.021*cu,k=.012,**c)
def miembros(e,f,mat,mano=('puno','puno'),matmano=None,pie='bota',matpie=None,garra=None,dedos=4,ml=1.45,frn=None,frf=None,sin=()):
  for n,A,s,h in(('gaf',f.Af,-1,mano[1]),('gan',f.An,1,mano[0])):
    if n in sin: setattr(f,n,-1); continue
    d=u(A[3]-A[2]); up=V(0,1,0) if abs(d[1])<.75 else f.W@V(0,0,1); brazo(e,*A,f.m,mat,h,s,dedos,garra,matmano=matmano,frente=up); setattr(f,n,e.gb); setattr(f,n+'m',e.gmano)
  for n,L,up in(('glf',f.Lf,f.uf),('gln',f.Ln,f.un)):
    if n in sin: setattr(f,n,-1); continue
    e.pieup=up; pierna(e,*L,ml,mat,pie=pie,matpie=matpie,garra=garra,dedos=dedos); setattr(f,n,e.gp)
  e.pieup=None; e.juntas=[(f.An[0],.135*f.m**.5,(f.gt,f.gan)),(f.Af[0],.135*f.m**.5,(f.gt,f.gaf)),(f.Ln[0],.19,(f.gt,f.gln)),(f.Lf[0],.19,(f.gt,f.glf))]
def lado(A,B_,ref): R=marco(B_-A,ref); return R
def perro(P=None,ropa=True,sin=(),herida=True):
  e=F.nuevo(negro=((86,72,70),dict(fur=1,largo=.8,brillo=.35)),fuego=((78,118,166),dict(fur=1,largo=.8,linea=0)),iris=((20,110,190),dict(brillo=.9)),guante=((36,24,184),dict(brillo=.7)),short=((38,26,168),dict(brillo=.25)),franja=((196,206,212),{}),bota=((40,38,42),dict(brillo=.5)),cuero=((36,46,70),dict(brillo=.5)),hueso=((168,200,214),dict(brillo=.35)),musculo=((46,40,150),dict(brillo=.6)))
  f=esqueleto(P or POSES['guardia'],m=1.60,ancho=1.40); tronco(e,f,'negro',1.22,cu=1.62); miembros(e,f,'negro',('guante','guante'),'guante','bota','bota',sin=sin)
  g0=e.g
  if 'cabeza' not in sin: F.cabeza_perro(e,f.H,f.Rh,1.178)
  f.gcab=set(range(g0+1,e.g+1))
  X,Y,Z=f.Rc.T
  if ropa: pantalon(e,f.Pe,f.Rp,[L[:3] for n,L in(('gln',f.Ln),('glf',f.Lf))],'short',.62,(.134,.128),w=1.30,vuelo=.016,cint='franja',alto=.085,fold=.008,fq=15)
  for s in(-1,1): e.elip(f.Ch+X*.075*s+Y*.09+Z*.11,V(.055,.036,.05),f.Rc.T,'fuego',f.gt,op=2,k=.016)
  for n,A in(('gan',f.An),('gaf',f.Af)):
    if n not in sin: e.cono(A[1]+(A[2]-A[1])*.50,A[2],.075,.075,'fuego',getattr(f,n),op=2,k=.022)
  for n,L in(('gln',f.Ln),('glf',f.Lf)):
    if n not in sin: e.cono(L[1]+(L[2]-L[1])*.30,L[2],.045,.045,'fuego',getattr(f,n),op=2,k=.02)
  g0=e.g
  if 'cabeza' not in sin: d=f.N2-f.N1; F.picos(e,f.N1+d*.30,d,.150,13,L=.058,rz=.142,frente=Z)
  f.gpic=set(range(g0+1,e.g+1))
  if herida:
    q=getattr(e,'q',None)
    if q and 'cabeza' not in sin: F.mordida(e,q(.140,.0,.03),.018); rh=f.Rh.T; pass
    tajo(e,f.gt,f.F(.66)[0]+f.F(.66)[1][:,2]*.10+X*.055,Y+X*.9,Z,.17,.0055,puntos=6); pass
    if 'gan' not in sin: A=f.An; R=marco(A[1]-A[0],A[2]-A[1]); tajo(e,f.gan,A[0]*.62+A[1]*.38+R[0]*.075*(1 if R[0][2]>0 else -1),R[1]+R[2]*.25,R[0]*(1 if R[0][2]>0 else -1),.15,.0060,puntos=6)
    if 'gaf' not in sin: A=f.Af; R=marco(A[2]-A[1],A[0]-A[1]); o=1 if R[0][2]>0 else -1; pass
  return e,f
