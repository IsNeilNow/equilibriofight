"""Los diez luchadores vivos: el mismo diseño de `figuras`, colgado del motor de movimiento, con gesto, cola, pelo y tela que reaccionan."""
import numpy as np, math
from anat import *; import figuras as F, movimiento as M, rana as _rana, ropa, gestos, pliegues, detalles, fisica, pelaje, bordados
GRABA=None      # cuaderno donde el diseño anota qué cuelga
# m y an: masa y ancho; hom/cad: medio ancho de hombros y cadera; resto, largos de hueso
C=dict(
 gato=dict(fem=1,m=1.17,an=.99,hom=.205,cad=.108,tronco=.352,cuello=.172,brazo=.285,ante=.272,muslo=.468,pierna=.470,mano=.098,talla=1.16),
 caballo=dict(fem=1,m=1.23,an=1.05,hom=.205,cad=.112,tronco=.366,cuello=.205,brazo=.292,ante=.280,muslo=.475,pierna=.485,mano=.100,talla=1.15),
 ajolote=dict(fem=1,m=1.28,an=1.07,hom=.208,cad=.112,tronco=.355,cuello=.172,brazo=.285,ante=.275,muslo=.440,pierna=.440,mano=.098,talla=1.16),
 perro=dict(fem=0,m=1.60,an=1.40,hom=.306,cad=.117,tronco=.372,cuello=.205,brazo=.312,ante=.300,muslo=.425,pierna=.430,mano=.105,talla=1.18),
 cuervo=dict(fem=0,m=1.42,an=1.22,hom=.268,cad=.108,tronco=.362,cuello=.205,brazo=.318,ante=.305,muslo=.440,pierna=.445,mano=.100,talla=1.17),
 panda=dict(fem=0,m=1.84,an=1.62,hom=.338,cad=.142,tronco=.400,cuello=.200,brazo=.322,ante=.315,muslo=.405,pierna=.410,mano=.120,talla=1.17),
 oso=dict(fem=0,m=2.02,an=1.72,hom=.362,cad=.150,tronco=.430,cuello=.235,brazo=.345,ante=.340,muslo=.420,pierna=.415,mano=.135,talla=1.22),
 mono=dict(fem=0,m=1.44,an=1.22,hom=.270,cad=.110,tronco=.358,cuello=.200,brazo=.345,ante=.335,muslo=.425,pierna=.435,mano=.105,talla=1.17),
 tigre=dict(fem=0,m=1.62,an=1.34,hom=.296,cad=.118,tronco=.370,cuello=.215,brazo=.330,ante=.320,muslo=.420,pierna=.435,mano=.115,talla=1.20),
 rana=dict(fem=0,m=1.78,an=1.60,hom=.322,cad=.150,tronco=.385,cuello=.165,brazo=.322,ante=.315,muslo=.440,pierna=.425,mano=.120,talla=1.16),
 pulpo=dict(fem=0,m=1.47,an=1.27,hom=.280,cad=.112,tronco=.370,cuello=.190,brazo=.318,ante=.305,muslo=.425,pierna=.430,mano=.105,talla=1.17))
IDS=list(C); CABEZA=dict(gato=1.20,cuervo=1.377,panda=1.368,caballo=1.24,perro=1.178,oso=1.349,mono=1.273,tigre=1.235,ajolote=1.17,pulpo=1.235,rana=1.33)
MANDIB=dict(perro=-1,oso=-1,tigre=-1,panda=-1,caballo=-1,mono=-1,cuervo=-1,gato=1,ajolote=2,pulpo=0,rana=-1)
EXTRA=dict(toca=0.,cola=(0.,0.),viento=(0.,0.,0.),vuelta=0.,fn=(0.,1.,.0),ff=(0.,1.,.0),onda=0.,lanza=0.,lengua=0.,papada=0.)
# tentáculos lanzados: rodean el cuerpo por el costado y se juntan delante (respecto al pecho; x al lado de la cámara, z al frente)
# el de arriba pasa por encima del sombrero y clava como cola de alacrán: la cara siempre queda libre
LANZA={0:[(.30,.46,-.42),(.18,.84,-.22),(.06,.94,.24),(.0,.76,.68),(.0,.44,1.00)],2:[(-.44,.02,-.06),(-.52,-.06,.34),(-.38,-.12,.72),(-.20,-.15,.98),(-.10,-.16,1.18)],3:[(.44,-.20,-.08),(.46,-.34,.28),(.36,-.36,.64),(.20,-.26,.92),(.14,-.08,1.04)]}
BACULO=dict(bac=0.,pbas=(.46,-.16,-.80),dbas=(-.10,.95,.30))
def pose(P): h=P.get('_h'); P={k:v for k,v in P.items() if k!='_h'}; q=pose_(P); q['_h']=h or {}; return q
def pose_(P): return {**{k:np.float64(v) for k,v in M.B.items()},**{k:np.float64(v) for k,v in EXTRA.items()},**{k:np.float64(v) for k,v in P.items() if k!='man'}}
def rot(eje,ang): a=u(np.float64(eje)); c,s=math.cos(ang),math.sin(ang); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)*c+s*K+(1-c)*np.outer(a,a)
def torso_f(e,f,m,mat,cu):
  """Torso de mujer sobre la curva de la columna: costillas cortas, cintura marcada, cadera ancha, y hombros atados al brazo."""
  g=e.grupo(); e.gt=f.gt=g; c=dict(mat=mat,g=g); w=f.an; X,Y,Z=f.Rc.T; ax,ay,az=f.Rp.T; RT=f.Rc.T; q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z
  e.elip(f.Ch+Y*.022,V(.134*w,.152,.098),RT,k=.03,**c); e.elip(f.Pe-ay*.022,V(.178*w,.102,.112),f.Rp.T,k=.05,**c)
  for t,rx,rz in((.14,.142,.100),(.30,.108,.084),(.46,.086,.074),(.62,.090,.076),(.78,.108,.086)): C,R=f.F(t); e.elip(C+R[:,2]*.004,V(rx*w,.066,rz),R.T,k=.045,**c)
  for s,A in((1,f.An),(-1,f.Af)):
    S,E=A[0],A[1]; hu=S+(E-S)*.24; e.elip(f.Pe+ax*.074*s*w-ay*.052-az*.058,V(.088,.094,.080),f.Rp.T,k=.03,**c)      # glúteo
    for y0,r in((.105,.026),(.060,.026)): a=q(.030*s,y0,.078); b=hu*.7+S*.3+Z*.010; d=b-a; e.elip((a+b)/2+Z*.010,V(r*1.2,np.linalg.norm(d)*.52,r),marco(d,Z+X*s*.35),k=.018,**c)      # pectoral hasta el húmero
    e.cono(q(.018*s,.146,.066),S*.78+q(.12*s,.165,.03)*.22+Y*.010,.0105,.0110,k=.012,**c); e.cono(q(.028*s,.225,-.028),S+Y*.012-Z*.014,.046*m,.036*m,k=.03,**c)      # clavícula y trapecio
    e.cono(q(.070*s,-.060,-.040),S+(E-S)*.14-Z*.014,.050*m,.034*m,k=.03,**c); e.elip(q(.072*s,.09,-.074),V(.054*w,.070,.026),RT,k=.02,**c)      # dorsal y escápula
    C,R=f.F(.40); e.elip(C+R[:,0]*.040*s*w+R[:,2]*.052,V(.030*w,.100,.030),marco(R[:,1]+R[:,0]*s*.10,R[:,2]),k=.02,**c)      # vientre firme
  C,R=f.F(.34); e.elip(C+R[:,2]*.088,V(.0055,.011,.012),R.T,op=1,k=.006,**c)      # ombligo
  e.cono(q(0,.17,-.01),f.N1,.074*cu,.064*cu,k=.04,**c); e.cono(f.N1,f.N2,.064*cu,.060*cu,k=.03,**c); e.cono(f.N2,f.H-f.Rh[:,2]*.03,.060*cu,.058*cu,k=.03,**c)
  for s in(-1,1): e.cono(q(.018*s,.165,.050),f.H+f.Rh[:,0]*.050*s*cu*.8-f.Rh[:,2]*.03,.015*cu,.019*cu,k=.012,**c)
class Molde:
  """Ocupa el lugar de `armazon` y `cuerpo` mientras se construye un luchador en una pose."""
  def heb(s,nom,P,tipo='forma',marc='pel',**k):
    """Pasa una pieza suelta por la física: devuelve sus puntos ya movidos."""
    P=[np.float64(p) for p in P]; f=s.f; h=s.P['_h'].get(nom)
    if GRABA is not None: fisica.anota(f,nom,P,tipo,marc,k)
    if h is None: return P
    return [p+f.W@np.float64(d) for p,d in zip(P,h)] if tipo=='forma' else [P[0]+f.W@np.float64(d) for d in h]
  def off(s,nom,P,marc='pel',**k): q=s.heb(nom,P,'forma',marc,**k); return q[-1]-np.float64(P[-1])
  def __init__(s,n,P,yaw=46): s.n=n; s.ncola=0; s.P=pose(P); s.c={**C[n],'n':n}; s.yaw=yaw
  def armazon(s,yaw,inc,h,alt,ad,gira,pel,rc,rol,fem):
    c=s.c; P=s.P; f=esq(P,c,s.yaw); f.fem=bool(fem); s.f=f; f.heb=s.heb; f.off=s.off
    if GRABA is not None: GRABA['arm']=(yaw,inc,h,alt,ad,gira,pel,rc,rol,fem)
    # las piezas sueltas (cola, tentáculos) se dibujaron para la guardia: se pasan al cuerpo en movimiento
    W=f.W; W0=giro(yaw); Rp0=giro(yaw+4,pel*.0,0); MP=f.Rp@Rp0.T@W0; Rc0=giro(yaw+gira,0,rc*0); MC=f.Rc@giro(0,-inc*.6,0).T@Rc0.T@W0 if 0 else f.Rc@Rc0.T@W0
    up=MP@V(0,1,0); incl=np.clip((up[1]-.2)/.6,0,1); Mv=W*0+MP      # la cola sale de la pelvis
    f.w=lambda x,y,z:f.Pe+Mv@V(x,y-h,z+.02); f.wd=lambda x,y,z:W@V(x,y,z); f.wh=lambda x,y,z:giro(math.degrees(math.atan2(f.Rh[2,2],f.Rh[0,2])))@V(x,y,z)
    vi=W@P['viento']; hp=P['_h'].get('pelo'); f.sop=(lambda t:vi*t**1.3) if not P['_h'] else (lambda t:np.zeros(3)) if hp is None else (lambda t:W@np.array([np.interp(np.clip(t,0,1),np.linspace(0,1,len(hp)),hp[:,j]) for j in range(3)])); s.sop=f.sop
    def tw0(Q,amp=1.):
      n=len(Q); T=[f.w(*q) for q in Q]; b=T[0]; lado_,al=P['cola']; T=[b]+T[1:]; R_=[b]
      for i in range(1,n):      # cada tramo gira un poco más que el anterior y pesa hacia abajo cuando el cuerpo se tumba
        d=T[i]-T[i-1]; k=i/(n-1); R=rot(V(0,1,0),math.radians(lado_*k*amp))@rot(f.Rp[:,0],math.radians(-al*k*amp)); q=R_[-1]+R@d; q[1]=max(q[1],.045); R_.append(q)
      return R_
    f.tw0=tw0
    def tw(Q,amp=1.):
      n=len(Q); nom='cola.%d'%s.ncola; s.ncola+=1; R_=s.heb(nom,tw0(Q,amp),'forma',('tw',Q))
      if not P['_h']: R_=[p+vi*.25*i/(n-1) for i,p in enumerate(R_)]
      R_=[V(p[0],max(p[1],.045),p[2]) for p in R_]
      cu=np.array([p for p in s.e.p if p[4]==0 and p[1] in(f.gt,f.gln,f.glf)],np.float64); return list(ropa.fuera(cu,R_,.052,2 if n>4 else 1,hacia=-W[:,2],tope=.16)) if len(cu) else R_
    f.tw=tw; ch0=(0,h+alt,ad)
    def tn0(k,Q):
      n=len(Q); o=float(P['onda']); la=float(P['lanza']); ba=float(P.get('bac',0.)); T=[]
      for i,q in enumerate(Q):
        t=(i+1)/n; p=f.Ch+(MC*.6+W*.4)@(np.float64(q)-np.float64(ch0)); a=o*6.283+k*1.7-i*.85; p=p+W@V(.05*math.sin(a),.055*math.cos(a*1.0+.6),.05*math.sin(a+1.1))*t+(vi*.5*t if not P['_h'] else 0)
        if k==1:      # el que trae el báculo no sale con los otros: solo se mueve en los golpes de báculo
          if ba: A_=np.float64(P['pbas']); S_=V(.42,.02,-.30); g=f.Ch+W@(S_*(.70,.34,0,0,0)[i]+A_*(.30,.66,1,1,1)[i]+V(*((.07,.04,0),(.07,.03,0),(0,-.055,0),(0,.045,0),(-.05,.07,.07))[i])); p=p*(1-ba)+g*ba+W@V(.12*math.sin(math.pi*ba),0,0)*t
        elif la: l=min(1.,la); g=f.Ch+W@(V(*LANZA[k][i])*V(1,1,.55+.45*la)+V(.05*math.sin(i*2.+k+o*6.),.05*math.cos(i*1.7+k+o*5.),0)*t); s_=math.sin(math.pi*l); p=p*(1-l)+g*l+(W@V(0,.20*s_*min(1,i/2),0) if k==0 else W@V((-1 if k==2 else 1)*.10*s_,0,0))      # salen por arriba y por los costados, nunca a través del cuerpo
        p[1]=max(p[1],.05); T.append(p)
      return T
    f.tn0=tn0
    def tn(k,Q,raiz=None):
      R0=[f.Ch if raiz is None else raiz]+tn0(k,Q); return s.heb('ten.%d'%k,R0,'forma',('tn',k,Q,f.Rc.T@(R0[0]-f.Ch)))[1:]
    f.tn=tn; bd=P.get('dbas'); f.dbaston=None if bd is None else W@bd; f.P=P; return f
  def cuerpo(s,e,f,mat,ml,mano,pie,matmano,matpie,garra,dedos,pecho,panza,cu,matpata,fem):
    P=s.P; W=f.W; ml=(ml or f.m*.86)*1.07; e.mlp=ml; e.fem=bool(fem); e.anp=f.an; mb=f.m*(.74 if fem else 1); mt=f.m*(.66 if fem else 1)
    if fem:
      e.km=1.25; torso_f(e,f,mt,mat,cu*1.10)
    else: M.tronco(e,f,mat,pecho,panza,cu*1.10)
    ax=f.Rp[:,0]; e.F=f.F       # la cadera entra en el muslo: ninguna pierna sale suelta
    for s_,L in((1,f.Ln),(-1,f.Lf)): H,K_=L[0],L[1]; rr=.074*ml; e.cono(f.Pe+ax*.045*s_-f.Rp[:,1]*.02,H+(K_-H)*.20,.092*f.an**.5,rr*.96,mat,f.gt,k=.05)
    e.gm=[0,0]; kb,kp=(2.3,1.9) if fem else (1.55,1.5) if s.n=='rana' else (1.25,1.); mano=P.get('manos_',mano) if isinstance(P.get('manos_'),tuple) else mano; mano=getattr(e,'manos',None) or mano
    for nn,A,l,h,fr in(('gaf',f.Af,-1,mano[1],P['ff']),('gan',f.An,1,mano[0],P['fn'])):
      d=u(A[3]-A[2]); up=W@fr; up=up if np.linalg.norm(np.cross(u(up),d))>.25 else (W@V(0,0,1) if abs(d[1])>.7 else V(0,1,0)); e.km=kb; brazo(e,*A,mb,mat,h,l,dedos,garra,vena=not fem,matmano=matmano,frente=up); setattr(f,nn,e.gb); setattr(f,nn+'m',e.gmano)
    e.gm=[f.ganm,f.gafm]
    for nn,L,up in(('glf',f.Lf,f.uf),('gln',f.Ln,f.un)): e.km=kp; e.pieup=up; e.afuera=f.Rp[:,0]*(1 if nn=='gln' else -1); pierna(e,*L,ml,matpata or mat,pie=pie,matpie=matpie,garra=garra,dedos=dedos); setattr(f,nn,e.gp)
    e.pieup=None; e.km=1.; e.miem=[(f.An,(f.gan,f.ganm)),(f.Af,(f.gaf,f.gafm)),(f.Ln,(f.gln,)),(f.Lf,(f.glf,))]; j=.135*f.m**.5; e.juntas=[(f.An[0],j,(f.gt,f.gan)),(f.Af[0],j,(f.gt,f.gaf)),(f.Ln[0],.19,(f.gt,f.gln)),(f.Lf[0],.19,(f.gt,f.glf))]; f.gcuerpo=e.g
HOCICO=dict(caballo=.18,cuervo=.29,perro=.19,oso=.185,tigre=.155,panda=.155,mono=.125,rana=.13)
def aparta(f,P,c,brazo_):
  """Ningún antebrazo ni mano atraviesa la cabeza, el pecho, la panza o el otro brazo: se corren hacia fuera."""
  n=c['n']; hs=CABEZA[n]; W=f.W; m=f.m; ra=.034*m**.8+.008; rm=(.060 if n=='perro' else .046)*m**.7; an=f.an; X,Y,Z=f.Rc.T
  bola=[(f.H+f.Rh[:,2]*.02*hs,V(.108,.100,.118)*hs,f.Rh),(f.Ch,V(.142*an,.185,.105*an**.35),f.Rc)]
  if n in('panda','rana'): bola.append(((f.Ch+f.Pe)*.5+Z*.075,V(.150*an,.16,.165),f.Rc))
  a_,b_=f.H+f.Rh[:,2]*.05*hs,f.H+f.Rh@V(0,-.045,HOCICO.get(n,.12))*hs; rh=.050*hs; fr=W[:,2]
  M_=[np.float64(P['mn']).copy(),np.float64(P['mf']).copy()]; O_=[q.copy() for q in M_]; A_=[f.An,f.Af]; key=(('cn','dn'),('cf','df'))
  for _ in range(16):
    peor=0
    for i,sg in((0,1),(1,-1)):
      S,E,Wr,Hd=A_[i]; emp=np.zeros(3)
      for p,r,k in((E*.55+Wr*.45,ra,1.7),(E*.25+Wr*.75,ra,1.25),(Wr,ra,1.),(Wr*.35+Hd*.65,rm,1.),(Hd,rm,1.)):
        for C_,R_,Q in bola:
          v=Q.T@(p-C_)/(R_+r); d=np.linalg.norm(v)
          if d<1: g=Q@(v/(R_+r)); g=u(g/max(1e-6,np.linalg.norm(g))+fr*.55); e_=(1-d)*min(R_+r)*k; emp=emp+g*e_ if e_>np.linalg.norm(emp) else emp
        t=np.clip(np.dot(p-a_,b_-a_)/np.dot(b_-a_,b_-a_),0,1); v=p-(a_+(b_-a_)*t); d=np.linalg.norm(v)
        if d<rh+r: g=u(v/max(1e-6,d)+f.Rh[:,0]*sg*.7+fr*.25); e_=(rh+r-d)*k; emp=emp+g*e_ if e_>np.linalg.norm(emp) else emp
      l_=np.linalg.norm(emp)
      if l_>.006:
        peor=max(peor,l_); M_[i]=M_[i]+W.T@emp*min(1.,.045/l_ if l_>.045 else 1.); d=M_[i]-O_[i]; nd=np.linalg.norm(d); M_[i]=O_[i]+d*min(1.,.26/max(nd,1e-6)); A_[i]=brazo_(sg,M_[i],P[key[i][0]],P[key[i][1]])
    # un brazo no cruza por dentro del otro: el de cámara pasa por delante
    b=None
    for t in(.35,.7,1.):
      for t2 in(.35,.7,1.):
        p=A_[0][1]*(1-t)+A_[0][2]*t; q=A_[1][1]*(1-t2)+A_[1][2]*t2; d=np.linalg.norm(p-q)
        if d<ra*2-.006 and(b is None or d<b[0]): b=(d,p-q)
    dh=np.linalg.norm(A_[0][3]-A_[1][3])
    if dh<rm*1.5 and(b is None or dh<b[0]): b=(dh,A_[0][3]-A_[1][3])
    if b is not None:
      g=u(b[1]+V(0,0,.05)); e_=min(.03,(ra*2-b[0])/2+.004); peor=max(peor,e_)
      for i,sg in((0,1),(1,-1)): M_[i]=M_[i]+W.T@g*e_*sg; A_[i]=brazo_(sg,M_[i],P[key[i][0]],P[key[i][1]])
    if peor<.008: break
  f.An,f.Af=A_
def esq(P,c,yaw=46):
  """Pose → articulaciones, con los largos de hueso de cada luchador."""
  f=F.Fig(); yaw=yaw+float(P['vuelta']); W=giro(yaw); w=lambda p:W@np.float64(p); f.W=W; f.m=c['m']; f.an=c['an']; G=lambda t:giro(yaw+t[0],t[1],t[2]); l=c
  # la columna y el cuello tienen tope: ni el pecho se tuerce de más sobre la cadera ni la cabeza sobre los hombros
  pl,pc,cb=[np.array(P[k],np.float64) for k in('pel','pecho','cab')]; d_=pc-pl; tope=np.array((44.,58.,26.)); pc=pl+tope*np.tanh(d_/tope*1.0)*np.where(abs(d_)<tope*.5,1,1)if 0 else pl+np.sign(d_)*np.where(abs(d_)<tope*.8,abs(d_),tope*.8+tope*.35*np.tanh((abs(d_)-tope*.8)/(tope*.6)))
  d_=cb-pc; tope=np.array((74.,54.,30.)); cb=pc+np.sign(d_)*np.where(abs(d_)<tope*.8,abs(d_),tope*.8+tope*.35*np.tanh((abs(d_)-tope*.8)/(tope*.6))); P['pecho'],P['cab']=pc,cb
  f.Rp=G(P['pel']); f.Rc=G(P['pecho']); f.Pe=w((P['x'],P['h'],P['z'])); X,Y,Z=f.Rc.T; ax,ay,az=f.Rp.T
  f.Ch=f.Pe+ay*l['tronco']*.52+Y*l['tronco']*.48+Z*.012; f.N1=f.Ch+Y*.205*(l['tronco']/.372)**.5+Z*.030; f.Rh=G(P['cab'])
  ac=np.clip((abs(P['pecho'][1])-40)/40,0,1); arr=u(Y*(.72+.3*ac)+V(0,1,0)*.14*(1-ac)+f.Rh.T[1]*.36+Z*(.40 if not c['fem'] else .24)*(1-ac)+f.Rh.T[2]*.10); f.H=f.N1+arr*l['cuello']+w(P['cabo']); f.N2=f.N1*.38+f.H*.62-f.Rh.T[2]*.035
  if c['fem']: f.N2=f.N1*.25+f.H*.75-V(0,.015,0)-f.Rh.T[2]*.02
  LB=l['brazo']+l['ante']
  def brazo_(s,Mm,cc,d):
    S0=f.Ch+X*l['hom']*s+Y*.128; T=f.Ch+w(Mm); v=T-S0; al=np.clip(np.linalg.norm(v)/LB,0,1); v=u(v); ele=np.dot(v,Y); ade=np.dot(v,Z); k=.75 if c['fem'] else 1.
    S=S0+(Y*.060*max(0,ele)-Y*.012*max(0,-ele)+Z*(.070*max(0,ade)*al**2-.020*max(0,-ade))-X*s*(.045*max(0,ele)+.030*max(0,ade)*al**2))*k
    # el codo cuelga: solo se levanta cuando el golpe lo pide o la mano va por encima del hombro
    pc_=w(cc); sube=np.clip((T[1]-S[1]-.02)/.22,0,1)
    if cc[1]<.05: pc_=u(pc_); pc_=pc_*(.62+.38*sube)-V(0,1,0)*(.62-.02*abs(pc_[1]))*(1-sube)
    E,W_=M.ik(S,T,l['brazo'],l['ante'],pc_); return [S,E,W_,W_+u(u(w(d))+u(W_-E)*.55)*l['mano']]
  L0=np.linalg.norm(f.Ch-f.Pe); f.An=brazo_(1,P['mn'],P['cn'],P['dn']); f.Af=brazo_(-1,P['mf'],P['cf'],P['df'])
  if not P.get('toca',0): aparta(f,P,c,brazo_)
  def pierna_(s,A,r,t):
    Cc=f.Pe+ax*l['cad']*s-ay*.055; A=w(A); y,p=np.radians(t); d=w((math.sin(y)*math.cos(p),math.sin(p),math.cos(y)*math.cos(p))); h_=w((math.sin(y),0,math.cos(y))); up=u(np.cross(np.cross(d,V(0,1,0)),d)) if abs(d[1])<.98 else -h_*np.sign(d[1])
    if P.get('_suelta',0)==0: A[1]+=max(0,.030-(A-up*.070+d*.170)[1],.014-(A-up*.085-d*.075)[1])
    K,A2=M.ik(Cc,A,l['muslo'],l['pierna'],w(r)); return [Cc,K,A2,A2-up*.070+d*.170],up
  f.Ln,f.un=pierna_(1,P['pn'],P['rn'],P['tn']); f.Lf,f.uf=pierna_(-1,P['pf'],P['rf'],P['tf'])
  L=np.linalg.norm(f.Ch-f.Pe); p0,p1,p2,p3=f.Pe,f.Pe+ay*L*.38,f.Ch-Y*L*.38,f.Ch
  def F_(t): c_=p0*(1-t)**3+3*p1*t*(1-t)**2+3*p2*t*t*(1-t)+p3*t**3; y=u(3*(p1-p0)*(1-t)**2+6*(p2-p1)*t*(1-t)+3*(p3-p2)*t*t); x=f.Rp[:,0]*(1-t)+f.Rc[:,0]*t; z=u(np.cross(x,y)); z=z if np.dot(z,Z+az)>0 else -z; x=np.cross(y,z); x=x if np.dot(x,X)>0 else -x; return c_,np.array([x,y,z]).T
  f.F=F_; f.L=L; return f
# ---------- cabezas: se anota qué grupos son cabeza y se aplica el gesto
def _env(fn,n):
  def g(e,H,R,s=1.):
    g0=e.g; e.sop=getattr(e,'_sop',lambda t:V(0,0,0)); r=fn(e,H,R,s); e.gcab=(g0+1,e.g); gesto(e,n,H,R); e.gcab=(g0+1,e.g); return r
  return g
for _n in IDS: setattr(F,'cabeza_'+_n,_env(getattr(F,'cabeza_'+_n),_n))
GESTOS={k:(v['ab'],v['ce']) for k,v in gestos.CARAS.items()}
def girap(p,O,R):
  """Gira un volumen (lista de esc) alrededor de O."""
  a=np.float64(p[8:11]); b=np.float64(p[11:14]); Rm=np.float64(p[17:26]).reshape(3,3); c=np.float64(p[26:29]); a=O+R@(a-O); c=O+R@(c-O); p[8:11]=list(a); p[26:29]=list(c); p[17:26]=list((Rm@R.T).reshape(-1))
  if p[0]==0: p[11:14]=list(O+R@(b-O))
# paladar (alto y fondo), ancho del paladar y punta de los dientes de cada boca
BOCA=dict(perro=(-.066,.190,.034),oso=(-.070,.182,.032),tigre=(-.066,.160,.031),panda=(-.068,.142,.032),mono=(-.064,.128,.040),caballo=(lambda z:-.030-.46*max(0,z-.04),.165,.024),rana=(-.046,.150,.108))
def boca_(e,n,jaw,gb,ab,Rm,O,X,Y,Z,s,R):
  """Boca con fondo, paladar y lengua: todo queda entre las dos quijadas y nada se sale por el labio."""
  yu,zu,wu=BOCA[n]; q=e.q; A,B,rA,rB=jaw; J=lambda p:O+Rm@(q(*p)-O); I=e.info; e.p=[p for p in e.p if not(int(p[1])==gb and p[3] in(I['boca'],I['lengua']))]; RT=R.T
  top=lambda t:V(0,*(A+(B-A)*t)[1:])+V(0,(rA+(rB-rA)*t)*.86,0); wid=lambda t:rA+(rB-rA)*t; zt=lambda t:(A+(B-A)*t)[2]
  if n=='rana': top=lambda t:V(0,-.058-.004*t,.02+.128*t); wid=lambda t:.112*math.sqrt(max(.05,1.02-t*t)); zt=lambda t:.02+.128*t
  if n=='mono': top=lambda t:V(0,-.092+.004*t,.035+.080*t); wid=lambda t:.046*math.sqrt(max(.10,1.05-t*t)); zt=lambda t:.035+.080*t
  g=gb
  for t in np.linspace(.0,.94,8):      # cuña oscura: del paladar a la quijada, metida del borde
    L=J(top(t)); z_=min(zt(t),zu-.018); U=q(0,yu(z_) if callable(yu) else yu,z_); d=U-L; h=np.linalg.norm(d)/2
    if h<.0025*s: continue
    e.elip((U+L)/2,V(min(wid(t),wu)*.80*s,h+.004*s,.021*s),marco(d,Z),'boca',g,k=.010*s)
  if ab<.2: return
  l=e.grupo(); an=.60 if n!='rana' else .56; Rj=Rm@R; P=[J(top(t)+V(0,.0035+.0060*math.sin(math.pi*min(1,t*1.05)),0)) for t in(.10,.34,.58,.80)]
  for i,(p,t) in enumerate(zip(P,(.10,.34,.58,.80))): e.elip(p,V(min(wid(t),wu)*an*(1.,1.,.94,.72)[i],.0085,.030 if n!='rana' else .034)*s,Rj.T,'lengua',l,k=.016*s)
  e.cono(P[0]+Rj[:,1]*.0085*s,P[3]+Rj[:,1]*.0085*s,.0020*s,.0012*s,'boca',l,op=2,k=.001)      # surco
def gesto(e,n,H,R):
  e.cara=gestos.cara(getattr(e,'exp','normal')); ab,ce=e.cara['ab'],e.cara['ce']; ab=0. if C[n]['fem'] and e.cara['n']=='feliz' else ab; s=e.sh; X,Y,Z=R.T; q=e.q; g0,g1=e.gcab; inv=lambda p:R.T@(np.float64(p)-H)/s; I=e.info; ps=[p for p in e.p if g0<=p[1]<=g1]; fem=C[n]['fem']
  e.abre=max(0.,ab) if fem else 0.; e.nom_=n; e.ce=ce
  if ab<.06 and not fem: detalles.boca_cerrada(e,n)
  if MANDIB[n] and abs(ab)>.01:
    gb=next((int(p[1]) for p in ps if p[3]==I['boca']),None); gj=(gb if n!='cuervo' else e.gpico+2)+MANDIB[n]; yb=inv(next(p for p in ps if int(p[1])==gb)[8:11])[1]; O=q(0,.0 if n!='cuervo' else -.02,-.01); an={'gato':15,'caballo':13,'ajolote':15,'cuervo':20,'panda':21,'mono':19,'rana':17}.get(n,23)*ab; Rm=rot(X,math.radians(-an)); e.Jm=(Rm,O); e.gjaw=gj
    jp=next(p for p in ps if int(p[1])==gj); jaw=(inv(jp[8:11]),inv(jp[11:14]),jp[14]/s,jp[15]/s) if jp[0]==0 else None; e.jaw0=jaw
    for p in ps:
      m=p[3]; k=False
      if int(p[1])==gj: k=True
      elif m==I['lengua']: k=True
      elif m==I['diente']: a=inv(p[8:11]); k=(inv(p[11:14])[1]>a[1]) if p[0]==0 else a[1]<yb-.004
      if k: girap(p,O,Rm)
      if (n not in BOCA or fem) and int(p[1])==gb and m==I['boca'] and ab>0: p[14+1]*=1+.75*ab; c=np.float64(p[8:11])-Y*.012*ab*s; p[8:11]=list(c); p[26:29]=list(c); p[29]*=1.4
    if n in BOCA and not fem: boca_(e,n,jaw or (V(0,0,0),V(0,0,1),0,0),gb,ab,Rm,O,X,Y,Z,s,R)
  elif n in BOCA and not fem:
    gb=next(int(p[1]) for p in ps if p[3]==I['boca']); jp=next(p for p in ps if int(p[1])==gb+MANDIB[n]); jaw=(inv(jp[8:11]),inv(jp[11:14]),jp[14]/s,jp[15]/s) if jp[0]==0 else (V(0,0,0),V(0,0,1),0,0)
    boca_(e,n,jaw,gb,0.,np.eye(3),q(0,0,-.01),X,Y,Z,s,R)
  mp=e.p[[i for i,p in enumerate(e.p) if p[1]==e.gc][0]][3]; mat=e.mats[mp]['n']; mat={'mono':'cara','ajolote':'mascara','panda':'negro'}.get(n,mat)
  gestos.aplica(e,n,H,R,fem,mat)
  if ce>.95:
    q_={I['iris'],I['pupila'],I.get('ciego',-9),I.get('brillo_',-9)}; e.p=[p for p in e.p if not(g0<=p[1]<=g1 and p[3] in q_)]
    if fem:
      for p in [p for p in ps if p[3]==I['ojo'] and p[0]==1]: c=np.float64(p[8:11]); r=max(p[14:17]); e.elip(c+Z*(-.0015*s),V(r*1.04,r*.99,r*.96),R.T,mat,e.gc,k=.012*s)
_rp=F.rudo_perro
def suelo_(e,tol=.02):
  """Pelo, colas, cintas y armas se recuestan en el piso: nada lo atraviesa."""
  n=0
  for p in e.p:
    if p[4]!=0: continue
    if p[0]==0:
      ra,rb=float(p[14]),float(p[15]); ya,yb=float(p[9]),float(p[12]); na,nb=max(ya,ra*.8),max(yb,rb*.8)
      if ya<ra*.8-tol-.02 or yb<rb*.8-tol-.02: n+=1; p[9],p[12]=na,nb; p[27]=(na+nb)/2; p[29]=float(np.linalg.norm(np.float64(p[11:14])-np.float64(p[8:11]))/2+max(ra,rb)+.03)
    elif p[0]==1:
      R=np.float64(p[17:26]).reshape(3,3); r=np.float64(p[14:17]); al=float(np.sqrt(((R[:,1]*r)**2).sum())); y=float(p[9])
      if y-al<-tol-.03 and max(r)<.30: n+=1; d=min(al*.9,-(y-al)); p[9]=y+d; p[27]=float(p[27])+d
  e.hundido=n; return n
def crea(n,P=None,exp='normal',yaw=46,manos=None,desgaste=True):
  """Luchador completo en la pose P, sin que nada atraviese nada. Devuelve (escultura, figura)."""
  P=dict(P or {}); Q0={k:np.array(P.get(k,M.B[k]),np.float64) for k in('mn','mf','pn','pf')}; mejor=None
  for v in range(7):
    e,f=_arma(n,P,exp,yaw,manos,desgaste); O,peor=ropa.empujes(e,f,n)
    if mejor is None or peor<mejor[0]: mejor=(peor,e,f)
    if not O: break
    for k,t in O.items():
      l=np.linalg.norm(t); a=np.array(P.get(k,M.B[k]),np.float64)+f.W.T@t*min(1.,.075/l); d=a-Q0[k]; tp=.30 if k[0]=='m' else .09; P[k]=Q0[k]+d*min(1.,tp/max(1e-6,np.linalg.norm(d)))
  _,e,f=mejor; ropa.cuelga(e,f,n); suelo_(e); ropa.abriga(e,f,n); pliegues.limpia(e,f,n); pliegues.pon(e,f,n); pelaje.prepara(e,f,n); return e,f
def _arma(n,P=None,exp='normal',yaw=46,manos=None,desgaste=True):
  mo=Molde(n,P or {},yaw); _nuevo=F.nuevo
  def nuevo(**m): e=_nuevo(**m); mo.e=e; e.exp=exp; e.manos=manos; e.papada=float(mo.P.get('papada',0)); e.heb=mo.heb; e.off=mo.off; e.f_=lambda:mo.f; e._sop=lambda t:mo.f.sop(t); return e
  F.nuevo=nuevo; F.POSE=mo
  try:
    if n=='perro': e,f=_perro(mo)
    else: e,f=getattr(F,n)()
  finally: F.nuevo=_nuevo; F.POSE=None
  ojo_={e.info[m] for m in('ojo','iris','pupila','diente','bigote','sombra','labio','fleco','metal','papel','fleco_','lente','cordon','hierro','hoja2','hoja3','flor','centro','nervio') if m in e.info}; e.finos={int(p[1]) for p in e.p if p[3] in ojo_}
  gestos.trazos(e,n,f.H,f.Rh,bool(C[n]['fem'])); detalles.cara(e,n,f.H,f.Rh)
  if C[n]['fem']: e.finos|={g for g in range(e.gcab[0],e.gcab[1]+1) if g not in(e.gc,)}|{getattr(e,'gps',-1)}
  f.n=n; f.gcab=e.gcab; f.s=CABEZA[n]; e.delantal=float(mo.P.get('delantal',0)); bordados.viste(n,e,f); return e,f
def _perro(mo):
  P=mo.P; esq0=M.esqueleto; mi0=M.miembros
  def esq_(P_,**k): f=mo.armazon(46,-20,.88,.355,.07,16,-4,0,0,False); return f
  def mi_(e,f,mat,mano=None,matmano=None,pie='bota',matpie=None,sin=(),**k):
    f.m=C['perro']['m']; e.mlp=f.m*1.45/1.6; e.gm=[0,0]; W=f.W
    for nn,A,l,h,fr in(('gaf',f.Af,-1,'guante',P['ff']),('gan',f.An,1,'guante',P['fn'])):
      d=u(A[3]-A[2]); up=W@fr; up=up if np.linalg.norm(np.cross(u(up),d))>.25 else (W@V(0,0,1) if abs(d[1])>.7 else V(0,1,0)); brazo(e,*A,f.m,mat,(e.manos or ('guante',)*2)[0 if l==1 else 1],l,4,None,matmano=matmano if (e.manos or ('guante',)*2)[0]=='guante' else 'negro',frente=up); setattr(f,nn,e.gb); setattr(f,nn+'m',e.gmano)
    e.gm=[f.ganm,f.gafm]
    for nn,L,up in(('glf',f.Lf,f.uf),('gln',f.Ln,f.un)): e.pieup=up; pierna(e,*L,e.mlp,mat,pie=pie,matpie=matpie); setattr(f,nn,e.gp)
    e.pieup=None; f.gcuerpo=e.g; e.juntas=[(f.An[0],.135*f.m**.5,(f.gt,f.gan)),(f.Af[0],.135*f.m**.5,(f.gt,f.gaf)),(f.Ln[0],.19,(f.gt,f.gln)),(f.Lf[0],.19,(f.gt,f.glf))]
  M.esqueleto=esq_; M.miembros=mi_
  try: e,f=M.perro(P)
  finally: M.esqueleto=esq0; M.miembros=mi0
  f.cola=None; return e,f
