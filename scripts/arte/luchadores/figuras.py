import sys,time,cv2,numpy as np; from anat import *; import tinta, ropa
from perro import cabeza_perro
import piezas10 as Z10
BASE=dict(ojera=((44,34,52),dict(linea=0,fur=.6,largo=.6)),labio=((70,44,150),dict(brillo=.6)),sombra=((120,70,120),dict(linea=0)),sangre=((24,16,128),dict(brillo=.7,linea=0)),hierro=((150,142,134),dict(brillo=.8)),cicatriz=((122,124,192),dict(linea=0)),carne=((60,44,150),dict(brillo=.6,linea=0)),negrop=((52,46,48),dict(brillo=.12)),ojo=((190,214,224),dict(brillo=.8)),pupila=((8,8,10),dict(brillo=1.)),boca=((50,40,120),dict(brillo=.5)),lengua=((96,84,190),dict(brillo=.6)),diente=((200,226,236),dict(brillo=.6)),nariz=((34,30,32),dict(brillo=.9)),cuero=((36,46,70),dict(brillo=.5)),suela=((170,180,186),{}),cordon=((206,214,220),dict(brillo=0.)),una=((60,66,74),dict(brillo=.7)),venda=((172,196,206),{}),metal=((60,150,205),dict(brillo=1.)))
def nuevo(**m):
  e=Esc(); e.gm=[]; e.gv=[]
  for n,(c,k) in (BASE|m).items(): e.mat(n,c,**k)
  e.flujo={}; return e
class Fig: pass
POSE=None      # cuando hay pose, el armazón y el cuerpo salen del motor de movimiento
def armazon(yaw=46,inc=-20,h=.88,alt=.355,ad=.07,m=1.3,ancho=1.2,cab=(-.03,.38,.20),yc=4,pc=-8,gira=16,hombro=(.262,.262),pel=-4,rc=0,fem=False,rol=0):
  """Pelvis, pecho, cuello, hombros y cabeza de una guardia."""
  if POSE is not None: return POSE.armazon(yaw,inc,h,alt,ad,gira,pel,rc,rol,fem)
  m*=1.10 if fem else 1.20; ancho*=1.05 if fem else 1.12; f=Fig(); W=giro(yaw); f.w=lambda x,y,z:W@V(x,y,z); f.wd=f.w; f.tw=lambda P,amp=1.:[f.w(*p) for p in P]; f.sop=lambda t:V(0,0,0); f.wh=f.w; w=f.w; f.Pe=w(0,h,-.02); f.fem=fem; f.Rp=giro(yaw+4,pel,rol); f.Rc=giro(yaw+gira,inc,rc); f.Ch=w(-.01,h+alt,ad); f.m=m; f.an=ancho; X,Y,Z=f.Rc.T; f.H=f.Ch+W@V(*cab); f.N1=f.Ch+Y*.215+Z*.035; f.N2=f.Ch*.22+f.H*.78-V(0,.02,0); f.Rh=giro(yaw+yc,pc); f.Sn=f.Ch+X*hombro[0]*ancho/1.2+Y*.135+Z*-.01; f.Sf=f.Ch-X*hombro[1]*ancho/1.2+Y*.130+Z*.0; return f
def cuerpo(e,f,mat,An,Af,Ln,Lf,ml=None,mano=('puno','puno'),pie='pie_desnudo',matmano=None,matpie=None,garra=None,dedos=4,frn=(0,.3,1),frf=(0,.2,1),pecho=1.15,panza=0.,cu=1.4,torso_=True,matpata=None,fem=False):
  """An/Af: codo, muñeca, mano. Ln/Lf: cadera, rodilla, tobillo, punta (coordenadas locales)."""
  if POSE is not None: return POSE.cuerpo(e,f,mat,ml,mano,pie,matmano,matpie,garra,dedos,pecho,panza,cu,matpata,fem)
  w=f.w; f.An=[f.Sn]+[w(*p) for p in An]; f.Af=[f.Sf]+[w(*p) for p in Af]; f.Ln=[w(*p) for p in Ln]; f.Lf=[w(*p) for p in Lf]; ml=(ml or f.m*.86)*1.07
  mb=f.m*(.74 if fem else 1); mt=f.m*(.66 if fem else 1); e.km=1.25 if fem else 1.
  if torso_: torso(e,f.Pe,f.Ch,f.Rp,f.Rc,mt,mat,cuello=(f.N1,f.N2),pecho=pecho,ancho=f.an,cu=cu*1.10,panza=panza,fem=fem); f.gt=e.gt; e.km=2.3 if fem else 1.
  brazo(e,*f.Af,mb,mat,mano[1],-1,dedos,garra,vena=not fem,matmano=matmano,frente=w(*frf)); e.km=2.3 if fem else 1.; f.gaf=e.gb; gf=e.gmano; brazo(e,*f.An,mb,mat,mano[0],1,dedos,garra,vena=not fem,matmano=matmano,frente=w(*frn)); f.gan=e.gb; e.gm=[e.gmano,gf]; e.km=1.9 if fem else 1.
  pierna(e,*f.Lf,ml,matpata or mat,pie=pie,matpie=matpie,garra=garra,dedos=dedos); f.glf=e.gp; pierna(e,*f.Ln,ml,matpata or mat,pie=pie,matpie=matpie,garra=garra,dedos=dedos); f.gln=e.gp; e.km=1.
PN=[(.115,.83,-.05),(.25,.48,-.06),(.27,.10,-.30),(.36,.03,-.15)]; PF=[(-.115,.83,.03),(-.21,.49,.30),(-.20,.10,.32),(-.21,.03,.51)]
PNd=PN[:3]+[(.37,.02,-.16)]; PFd=PF[:3]+[(-.21,.02,.50)]
GN=[(.37,1.12,.13),(.20,1.27,.34),(.14,1.36,.44)]; GF=[(-.33,1.15,.40),(-.22,1.40,.56),(-.19,1.50,.63)]
# ------------------------------------------------------------------ PERRO
def perro():
  e=nuevo(negro=((84,74,72),dict(fur=1,largo=.8,brillo=.35)),fuego=((44,92,158),dict(fur=1,largo=.8)),iris=((20,110,190),dict(brillo=.9)),guante=((38,30,150),dict(brillo=.7)),short=((34,30,132),dict(brillo=.25)),franja=((196,206,212),{}),bota=((40,38,42),dict(brillo=.5)),cuero=((36,46,70),dict(brillo=.5)))
  f=armazon(m=1.36,ancho=1.26,cab=(-.02,.385,.19)); cuerpo(e,f,'negro',GN,GF,PN,PF,mano=('guante','guante'),matmano='guante',pie='bota',matpie='bota',pecho=1.22,cu=1.55,ml=1.25)
  cabeza_perro(e,f.H,f.Rh,1.178); pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'short',.74,(.128,.122),w=1.22,vuelo=.014,cint='franja')
  X,Y,Z=f.Rc.T
  for s in(-1,1): e.elip(f.Ch+X*.09*s+Y*.09+Z*.10,V(.055,.040,.06),f.Rc.T,'fuego',f.gt,op=2,k=.02)
  for g,A in((f.gan,f.An),(f.gaf,f.Af)): e.cono(A[1]+(A[2]-A[1])*.45,A[2],.075,.075,'fuego',g,op=2,k=.03)
  return e,f
# ------------------------------------------------------------------ GATO
def cabeza_gato(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='negro',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.018,-.008),z(.102,.094,.102),RT,k=.03,**c); e.elip(q(0,.016,.058),z(.072,.062,.044),RT,k=.03,**c); e.elip(q(0,-.046,.058),z(.044,.038,.050),RT,k=.03,**c)      # frente redonda y cara en corazón
  for a in(-1,1):
    e.elip(q(.018*a,-.0435,.096),z(.022,.0165,.022),RT,k=.010,**c); e.elip(q(.060*a,-.010,.050),z(.030,.026,.036),RT,k=.02,**c)      # bigotera corta y pómulo alto
    for i in range(3): e.cono(q(.078*a,-.026-.018*i,.010),q(.108*a,-.044-.018*i,-.020),.014*s,.003*s,'negro',g,k=.012)              # patillas de pelo
    o=e.grupo(); e.gor=o; B=q(.062*a,.080,-.005); 
    for t in np.linspace(0,1,7): e.elip(B+(X*a*.050+Y*.098+Z*-.015)*s*t,z(.052*(1-t)**.75+.003,.020,.016*(1-t)+.004),marco(Y+X*a*.4,Z+X*a*.35),'negro',o,k=.018)
    for t in np.linspace(.05,.8,6): e.elip(B+(X*a*.050+Y*.096+Z*-.015)*s*t+(Z+X*a*.3)*.013*s*(1-t*.6),z(.034*(1-t)+.002,.018,.007),marco(Y+X*a*.4,Z+X*a*.35),'oreja',o,k=.01)
    if a==1: e.elip(B+(X*.085+Y*.075)*s,z(.020,.013,.05),marco(Y+X*-.5,Z),'negro',o,op=1,k=.004)
  e.cono(q(0,.024,.088),q(0,-.024,.108),.013*s,.010*s,k=.02,**c)      # puente fino de la nariz
  for a in(-1,1): ojo_f(e,q,RT,s,a,(.0455,.010,.0785),pu=(.0042,.0160),rx=.0365,ry=.0335)
  n=e.grupo(); e.elip(q(0,-.0285,.1165),z(.0105,.0070,.0080),RT,'nariz',n)
  b=e.grupo(); e.elip(q(0,-.070,.078),z(.024,.014,.026),RT,'boca',b); j=e.grupo(); e.elip(q(0,-.0800,.070),z(.027,.0165,.036),marco(Y+Z*.15,Z),'negro',j)      # barbilla pequeña
  d=e.grupo()
  for a in(-1,1): e.cono(q(.021*a,-.068,.132),q(.021*a,-.102,.132),.0065*s,.0012*s,'diente',d); e.cono(q(.018*a,-.096,.122),q(.018*a,-.076,.128),.0055*s,.0012*s,'diente',d)
  w=e.grupo()
  for a in():
    for i in range(3): e.tubo(curva([q(.034*a,-.042-.008*i,.104),q(.092*a,-.040-.016*i,.112),q(.146*a,-.056-.024*i,.082)],6),[.0014*s,.0005*s],'bigote',w,k=0)
  e.flujo[g]=(q(0,-.03,.17),(0,-.2,0))
def gato():
  e=nuevo(negro=((86,64,60),dict(fur=1,largo=.8,brillo=.4)),oreja=((92,84,150),{}),corte=((150,146,232),dict(linea=0)),melena=((66,26,34),dict(fur=.0,largo=2.2,brillo=.12)),melena_b=((168,104,120),dict(fur=0,brillo=0.,linea=0)),iris=((24,150,226),dict(brillo=.9)),cicatriz=((120,120,190),dict(linea=0)),bigote=((200,206,210),{}),dobok=((222,232,238),dict(brillo=.05)),ribete=((34,28,30),{}),cinta=((36,24,184),dict(brillo=.2)),pant=((222,232,238),dict(brillo=.05)),muneq=((34,22,186),dict(brillo=.25)))
  f=armazon(yaw=48,inc=-2,h=.96,alt=.355,ad=-.03,m=1.06,ancho=.94,cab=(-.01,.375,.06),yc=2,pc=-6,gira=12,hombro=(.208,.208),fem=True,rol=7,pel=6)
  Ln=[(.10,.92,-.02),(.15,.52,.02),(.14,.10,-.08),(.24,.02,.10)]; Lf=[(-.10,.93,.05),(-.13,1.10,.42),(-.12,.72,.56),(-.12,.80,.76)]
  cuerpo(e,f,'negro',[(.36,1.12,.02),(.22,1.24,.24),(.17,1.33,.33)],[(-.36,1.18,.18),(-.24,1.36,.38),(-.20,1.46,.45)],Ln,Lf,ml=1.27,garra='una',pecho=1.0,cu=.80,fem=True)
  cabeza_gato(e,f.H,f.Rh,1.20); f.gs=gi_corto(e,f,'dobok','ribete'); sisa(e,f,f.gs,'ribete',vivo=.011); nudo(e,f.Pe+f.Rp[:,1]*.085,f.Rp,'cinta',.98,0,.42)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'pant',.36,(.118,.112),w=1.10,vuelo=.0,fold=.004); f.gp=e.gpa
  for A in(f.An,f.Af): Z10.munequera(e,A[1]+(A[2]-A[1])*.60,A[2]+(A[3]-A[2])*.04,.0475,.0430,'muneq','ribete')
  for L in(f.Ln,f.Lf): vendas(e,L[1]+(L[2]-L[1])*.34,L[2],.068,.046,'venda',9)
  T_=f.tw([(.0,.93,-.12),(.10,.80,-.36),(.10,.98,-.58),(.06,1.22,-.56),(.05,1.30,-.44)]); f.cola=curva(T_,16); f.gco=e.g+1; e.tubo(curva(T_,24),[.034,.032,.030,.026,.016],'negro',e.grupo(),k=.02); suelta(e,e.g,T_[0],.80); return e,f
# ------------------------------------------------------------------ OSO
def cabeza_oso(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='pardo',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.018,-.012),z(.116,.104,.116),RT,k=.03,**c); e.elip(q(0,.060,.050),z(.078,.048,.066),RT,k=.02,**c); e.cono(q(0,-.030,.070),q(0,-.040,.168),.062*s,.045*s,'claro',g,k=.025)
  for a in(-1,1):
    e.elip(q(.092*a,-.030,.010),z(.050,.070,.070),RT,k=.02,**c); e.elip(q(.042*a,.056,.092),z(.042,.018,.028),marco(Y+X*a*-.45,Z),k=.008,**c); e.elip(q(.034*a,-.056,.150),z(.030,.034,.046),RT,'claro',g,k=.010)
    h=e.grupo(); e.gor=h; e.cor=q; C=q(.094*a,.108,-.020); e.elip(C,z(.038,.040,.022),marco(Y+X*a*.5,Z+X*a*.3),'pardo',h); e.elip(C+Z*.016*s,z(.022,.024,.012),marco(Y+X*a*.5,Z+X*a*.3),'oscuro',h,k=.008)
    for i in range(4): e.cono(q(.110*a,-.030-.026*i,.0),q(.142*a,-.062-.028*i,-.02),.024*s,.004*s,'pardo',g,k=.015)
    ojo(e,q,RT,s,a,(.047,.026,.098),.0150); l=e.grupo(); e.elip(q(.044*a,.047,.101),z(.029,.011,.020),marco(Y+X*a*-.40,Z),'pardo',l); e.elip(q(.046*a,.011,.099),z(.023,.007,.016),RT,'pardo',l)
  for i in range(3): e.cono(q(-.020,.018,.092+.016*i),q(.020,.018,.092+.016*i),.0055*s,.0055*s,'pardo',g,k=.010)
  j=e.grupo(); e.cono(q(0,-.106,.020),q(0,-.120,.146),.050*s,.030*s,'pardo',j,k=.02); e.elip(q(0,-.128,.150),z(.026,.018,.020),RT,'pardo',j,k=.02); b=e.grupo(); e.elip(q(0,-.092,.120),z(.036,.030,.062),RT,'boca',b); e.elip(q(0,-.104,.135),z(.022,.010,.040),RT,'lengua',b,k=0); d=e.grupo()
  for a in(-1,1):
    e.cono(q(.029*a,-.068,.186),q(.029*a,-.108,.190),.0085*s,.0015*s,'diente',d); e.cono(q(.025*a,-.118,.158),q(.026*a,-.082,.170),.008*s,.0015*s,'diente',d)
    for i in range(3): e.cono(q((.0042+.0078*i)*a,-.074,.196-.002*i),q((.0042+.0078*i)*a,-.0815-.001*i,.198-.002*i),.0036*s,.0026*s,'diente',(d,e.grupo())[i%2]); e.cono(q(.034*a,-.078,.168-.018*i),q(.034*a,-.092,.166-.018*i),.0065*s,.003*s,'diente',d)
  n=e.grupo(); e.elip(q(0,-.004,.204),z(.029,.020,.018),RT,'nariz',n); [e.elip(q(.013*a,-.008,.219),z(.007,.006,.008),RT,'nariz',n,op=1,k=.004) for a in(-1,1)]
  e.flujo[g]=(q(0,-.02,.20),(0,-.25,0))
  o=e.grupo(); e.elip(q(.118,.012,-.008),z(.016,.044,.040),RT,'casco',o); e.elip(q(-.118,.012,-.008),z(.016,.044,.040),RT,'casco',o); e.tubo(curva([q(.116,.03,-.01),q(.088,.112,.012),q(0,.138,.014),q(-.088,.112,.012),q(-.116,.03,-.01)],16),[.0095*s]*2,'casco',o)
def oso():
  e=nuevo(pardo=((56,72,112),dict(fur=1.25,largo=1.1,brillo=.1)),claro=((136,168,190),dict(fur=.8,largo=.7,linea=0)),oscuro=((44,46,70),dict(fur=.6)),iris=((20,90,150),dict(brillo=.9)),cicatriz=((130,150,210),dict(linea=0)),casco=((186,84,24),dict(brillo=.6)),malla=((178,74,18),dict(brillo=.35,linea=1.9)),ribete=((50,160,214),dict(brillo=.4)),bota=((36,26,168),dict(brillo=.4)))
  f=armazon(yaw=48,inc=-22,h=.90,alt=.40,ad=.09,m=1.66,ancho=1.52,cab=(-.02,.42,.20),yc=2,hombro=(.262,.262))
  Ln=[(.15,.84,-.05),(.31,.48,-.02),(.33,.11,-.28),(.43,.03,-.12)]; Lf=[(-.15,.84,.03),(-.27,.50,.30),(-.27,.11,.32),(-.29,.03,.52)]
  cuerpo(e,f,'pardo',[(.56,1.20,.16),(.46,1.36,.42),(.42,1.44,.56)],[(-.52,1.16,.34),(-.42,1.44,.58),(-.38,1.56,.68)],Ln,Lf,ml=1.42,mano=('palma','palma'),garra='una',pie='bota',matpie='bota',pecho=1.35,panza=.9,cu=1.9,frn=(.2,.6,-.6),frf=(0,.5,-.8))
  cabeza_oso(e,f.H,f.Rh,1.349)
  X,Y,Z=f.Rc.T; g=e.grupo(); w=f.an; e.gmalla=g; e.elip((f.Ch*.36+f.Pe*.64)+Z*.078+getattr(f,'bam',V(0,0,0)),V(.176*w,.200,.160),f.Rc.T,'malla',g,k=.03,fold=.003,fq=14); e.elip(f.Pe,V(.150*w,.12,.122*w),f.Rp.T,'malla',g,k=.04,fold=.003,fq=14)
  F_=getattr(f,'F',None)
  for s in(-1,1):
    if F_ is None: break
    C1,R1=F_(.42); C2,R2_=F_(.30)
    Pf=[f.Ch+X*.092*s*w+Y*.235,f.Ch+X*.092*s*w+Y*.170+Z*.080,f.Ch+X*.084*s*w+Y*.06+Z*.150,f.Ch+X*.066*s*w-Y*.06+Z*.180,C1+R1[:,0]*.052*s*w+R1[:,2]*.20]
    Pt=[f.Ch+X*.092*s*w+Y*.235,f.Ch+X*.088*s*w+Y*.150-Z*.090,f.Ch+X*.070*s*w+Y*.02-Z*.130,f.Ch+X*.052*s*w-Y*.12-Z*.125,C2+R2_[:,0]*.036*s*w-R2_[:,2]*.12]
    for Q,ws in((Pf,[.030,.031,.036,.050,.070]),(Pt,[.030,.028,.028,.034,.056])):
      Q=curva(Q,20); W_=np.interp(np.linspace(0,1,len(Q)-1),np.linspace(0,1,5),ws)
      for i in range(len(Q)-1): d=Q[i+1]-Q[i]; ce=(Q[i]+Q[i+1])/2; no=ce-(f.Ch-Y*.02); no=no-X*np.dot(no,X); e.caja(ce,V(W_[i]*w**.5*1.12,np.linalg.norm(d)*.75,.150),marco(d,no),'malla',f.gt,op=2,k=.0008,red=.004)
  for L in(f.Ln,f.Lf): e.cono(L[0],L[0]+(L[1]-L[0])*.62,.122*1.34,.108*1.38,'malla',g,k=.04,fold=.003,fq=16); d=L[1]-L[0]; R_=marco(d,CAM); e.cil(L[0]+d*.80+u(d)*.20,V(.21,.20,.21),R_,None,g,op=1,k=.002,red=.004); anillo(e,L[0]+d*.790,d,.1440,.0120,'ribete',hueco=.0135)
  for A in(f.An,f.Af): vendas(e,A[1]+(A[2]-A[1])*.62,A[2]+(A[3]-A[2])*.08,.062,.052,'venda',5)
  return e,f

def mece(f,P):
  """El collar se columpia desde los hombros y nunca entra al pecho."""
  if not hasattr(f,'off'): return P
  X,Y,Z=f.Rc.T; oc=f.off('col',[f.Ch+Y*.16,f.Ch+Z*.16],'pecho'); oc=oc-Z*min(0,np.dot(oc,Z)); return [p+oc*math.sin(math.pi*i/(len(P)-1)) for i,p in enumerate(P)]
def sisa(e,f,g,borde=None,r=.082,vivo=.016):
  """Corte de la manga: la tela termina parejo alrededor del hombro, con su vivo de color."""
  for A in(f.An,f.Af):
    d=A[1]-A[0]; m=f.m*.74
    if borde: e.cono(A[0]+d*.17,A[0]+d*1.05,r*m**.5*1.05+vivo,r*m**.5*1.1+vivo,borde,g,op=2,k=.0008)
    e.cono(A[0]+d*.17,A[0]+d*1.05,r*m**.5*1.05,r*m**.5*1.1,None,g,op=1,k=.002)
def suelta(e,g,raiz,L,p=1.): e.blando=getattr(e,'blando',[])+[(g,np.float64(raiz),L,p)]
def aletas(P,lat):
  """Marcos que acompañan a la cola sin voltearse: la aleta siempre queda de canto."""
  R=[]; x=np.float64(lat)
  for i in range(len(P)-1): d=u(P[i+1]-P[i]); x=x-d*np.dot(x,d); x=u(x) if np.linalg.norm(x)>.05 else (R[-1][0] if R else V(1,0,0)); R.append(np.array([x,d,np.cross(x,d)]))
  return R
def liston(e,i,P): return e.heb('liston.%d'%i,P,'libre','cab',n=6) if hasattr(e,'heb') else P
# ------------------------------------------------------------------ TIGRE
def rayas(e,A,B,r,g,n,mat='raya',fr=None,off=.0,h=.010):
  A,B=np.float64(A),np.float64(B); d=u(B-A); R=marco(d,V(0,.2,1) if fr is None else fr); L=np.linalg.norm(B-A)
  for i in range(n):
    t=(i+.5+off)/n; s=1 if i%2 else -1; T=marco(d+R[0]*.30*s+R[2]*.12,R[2]); e.elip(A+(B-A)*t+R[0]*r*.75*s+R[2]*r*.45,V(r*.95,h*(1+.35*(i%3)),r*1.0),T,mat,g,op=2,k=.010)
def cabeza_tigre(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='naranja',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.018,-.010),z(.108,.096,.112),RT,k=.03,**c); e.elip(q(0,.052,.050),z(.068,.044,.062),RT,k=.02,**c); e.cono(q(0,.005,.070),q(0,-.018,.150),.040*s,.030*s,k=.02,**c)
  for a in(-1,1):
    e.elip(q(.032*a,-.048,.140),z(.036,.034,.038),RT,k=.010,**c); e.elip(q(.082*a,-.028,.025),z(.044,.058,.060),RT,k=.02,**c); e.elip(q(.040*a,.050,.092),z(.040,.016,.028),marco(Y+X*a*-.5,Z),k=.008,**c)
    for i in range(5): e.cono(q(.098*a,-.010-.026*i,.010-.004*i),q((.150-.008*i)*a,-.045-.034*i,-.020),.026*s,.0035*s,'naranja',g,k=.016)
    h=e.grupo(); e.gor=h; e.cor=q; C=q(.080*a,.108,-.015); e.elip(C,z(.036,.040,.020),marco(Y+X*a*.4,Z+X*a*.3),'naranja',h); e.elip(C+Z*.015*s,z(.022,.025,.011),marco(Y+X*a*.4,Z+X*a*.3),'blanco',h,k=.008); e.elip(C+Y*.03*s,z(.05,.014,.05),marco(Y+X*a*.4,Z),'raya',h,op=2,k=.008)
    ojo(e,q,RT,s,a,(.047,.024,.100),.0165,iris='iris' if a<0 else 'ciego',pu=(.0046,.0056) if a<0 else (.0012,.0012)); l=e.grupo(); e.elip(q(.045*a,.047,.103),z(.031,.0105,.021),marco(Y+X*a*-.5,Z),'naranja',l); e.elip(q(.047*a,.007,.101),z(.024,.0065,.016),marco(Y+X*a*-.3,Z),'raya',l)
    for P,rr in(((.034,-.055,.150),(.040,.036,.05)),((.092,-.060,.03),(.036,.055,.05)),((.050,.062,.10),(.018,.010,.03)),((.070,-.004,.085),(.018,.014,.03))): e.elip(q(P[0]*a,P[1],P[2]),z(*rr),RT,'blanco',g,op=2,k=.012)
    for i in range(4): e.elip(q((.062+.012*i)*a,.082-.036*i,.060-.012*i),z(.034,.0065,.05),marco(Y+X*a*(.75-.5*i*.7),Z),'raya',g,op=2,k=.008)
    for i in range(3): e.elip(q((.108)*a,-.028-.030*i,.012),z(.030,.0065,.05),marco(Y+X*a*(-.2-.2*i),Z),'raya',g,op=2,k=.008)
  for i,y in enumerate((.078,.096,.112)): e.elip(q(0,y,.060-.012*i),z(.036-.006*i,.006,.05),RT,'raya',g,op=2,k=.006)
  for a in(-1,1): e.cono(q(-.0+.012*a,.012,.112),q(.012*a,.034,.098),.0055*s,.004*s,'naranja',g,k=.01)
  j=e.grupo(); e.cono(q(0,-.106,.020),q(0,-.118,.126),.044*s,.027*s,'blanco',j,k=.02); e.elip(q(0,-.128,.130),z(.022,.018,.018),RT,'blanco',j,k=.02); b=e.grupo(); e.elip(q(0,-.092,.105),z(.032,.036,.056),RT,'boca',b); e.elip(q(0,-.112,.118),z(.019,.009,.034),RT,'lengua',b,k=0); d=e.grupo()
  for a in(-1,1):
    e.cono(q(.027*a,-.066,.166),q(.027*a,-.116,.170),.0092*s,.0012*s,'diente',d); e.cono(q(.023*a,-.124,.138),q(.024*a,-.082,.150),.0082*s,.0012*s,'diente',d)
    for i in range(3): e.cono(q((.0036+.0068*i)*a,-.071,.172),q((.0036+.0068*i)*a,-.0775-.001*i,.174),.0031*s,.0022*s,'diente',(d,e.grupo())[i%2])
  n=e.grupo(); e.elip(q(0,-.014,.180),z(.021,.013,.013),RT,'nariz',n); e.cono(q(0,-.022,.184),q(0,-.046,.178),.003*s,.003*s,'raya',n)
  w=e.grupo()
  for a in():
    for i in range(3): e.tubo(curva([q(.050*a,-.044-.010*i,.165),q(.115*a,-.036-.018*i,.160),q(.175*a,-.055-.026*i,.115)],6),[.0022*s,.0008*s],'bigote',w,k=0)
  e.flujo[g]=(q(0,-.03,.19),(0,-.2,0)); o=e.grupo(); T=marco(Y-Z*.28,Z); e.gdia=o; e.dia=(q(0,.076,.004),T[1],T[2]); e.cil(q(0,.076,.004),z(.112,.017,.112),T,'tela',o,red=.008,fold=.003,fq=30); e.elip(q(.045,.060,-.108),z(.024,.022,.022),RT,'tela',o,k=.01)
  for i in(0,1): banda(e,curva(liston(e,i,[q(.040+.018*i,.058,-.112),q(.050+.03*i,.03-.03*i,-.200),q(.055+.04*i,-.08-.05*i,-.290)]),10),[.016*s,.022*s,.024*s],.005,X,'tela',e.grupo(),k=.004); suelta(e,e.g,q(.045,.060,-.108),.30*s)
def tigre():
  e=nuevo(ciego=((206,206,190),dict(brillo=.9)),naranja=((38,126,222),dict(fur=1.1,largo=1.,brillo=.1)),blanco=((190,214,226),dict(fur=1,largo=.9,linea=0)),raya=((34,32,36),dict(fur=.9,linea=0)),iris=((40,190,226),dict(brillo=.9)),bigote=((225,230,232),{}),tela=((38,26,168),dict(brillo=.1)),negro=((58,48,46),dict(brillo=.1)),oro=((50,150,204),dict(brillo=.6)))
  f=armazon(yaw=44,inc=-44,h=.70,alt=.30,ad=.19,m=1.36,ancho=1.20,cab=(-.02,.31,.32),yc=4,pc=-6,gira=20,hombro=(.262,.262),pel=-18)
  Ln=[(.12,.66,-.04),(.40,.42,-.02),(.38,.10,-.34),(.50,.02,-.24)]; Lf=[(-.12,.66,.04),(-.30,.52,.40),(-.24,.10,.36),(-.27,.02,.56)]
  cuerpo(e,f,'naranja',[(.46,.72,.26),(.38,.58,.54),(.36,.52,.68)],[(-.40,.86,.52),(-.32,1.06,.76),(-.30,1.17,.84)],Ln,Lf,mano=('palma','palma'),garra='una',pecho=1.2,cu=1.6,frn=(.6,.6,-.2),frf=(-.1,.4,-.9))
  cabeza_tigre(e,f.H,f.Rh,1.235); X,Y,Z=f.Rc.T
  for g,A in((f.gan,f.An),(f.gaf,f.Af)): rayas(e,A[0]+(A[1]-A[0])*-.1,A[1],.062,g,6); rayas(e,A[1],A[2],.050,g,6,off=.2)
  for g,A in((f.gln,f.Ln),(f.glf,f.Lf)): rayas(e,A[1],A[2],.058,g,6)
  for s in(-1,1):
    for i in range(6): e.elip(f.Ch+X*(.15)*s+Y*(.12-.065*i)+Z*(.075-.006*i),V(.075,.011,.09),marco(Y+X*s*.45,Z+X*s*.6),'raya',f.gt,op=2,k=.012)
  if hasattr(f,'F'):
    for i in range(7):
      C_,R_=f.F(.10+.145*i)
      for s in(-1,1): e.elip(C_+R_[:,0]*s*(.075+.010*i)*f.an**.5-R_[:,2]*.115,V(.066,.0105*(1+.3*(i%2)),.085),marco(R_[:,1]+R_[:,0]*s*-.34,-R_[:,2]+R_[:,0]*s*.35),'raya',f.gt,op=2,k=.010)
  C_=f.Ch*.42+f.Pe*.58; e.elip(C_+(Z+f.Rp[:,2])*.06,V(.085,.150,.10),marco(Y+f.Rp[:,1],Z+f.Rp[:,2]),'blanco',f.gt,op=2,k=.012)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'negro',1.12,(.130,.112),w=1.16,vuelo=.012); nudo(e,f.Pe+f.Rp[:,1]*.075,f.Rp,'tela',1.16,0,.30)
  ax,ay,az=f.Rp.T; e.paneles=[(f.Pe+ay*.060+az*.128+ax*.03,ax,az+ax*.15,.40,1,dict(w=[.080,.105,.112,.100],mat='tela'))]
  for L in(f.Ln,f.Lf): d=L[2]-L[1]; anillo(e,L[1]+d*.13,d,.108,.012,'oro')
  for A in(f.An,f.Af): d=A[2]-A[1]; anillo(e,A[1]+d*.80,d,.052,.026,'oro')
  P=curva(f.tw([(.0,.68,-.14),(.10,.56,-.40),(.12,.78,-.66),(.05,1.06,-.70),(.0,1.20,-.56)]),22); f.gco=e.g+1; f.cola=P; g=e.grupo(); e.tubo(P,[.040,.038,.036,.034,.024],'naranja',g,k=.02)
  for i in range(3,len(P)-1,3): e.elip(P[i],V(.06,.012,.06),marco(P[i+1]-P[i],V(1,0,0)),'raya',g,op=2,k=.006)
  suelta(e,g,P[0],.90); return e,f
# ------------------------------------------------------------------ AJOLOTE
def cabeza_ajolote(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='mascara',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.022,-.006),z(.116,.094,.108),RT,k=.03,**c); e.elip(q(0,-.026,.052),z(.082,.052,.066),RT,'piel',g,k=.03); e.elip(q(0,-.056,.058),z(.044,.030,.052),RT,'piel',g,k=.03); e.elip(q(0,.052,.036),z(.080,.048,.066),RT,k=.02,**c)
  br_=e.off('bra',[q(.10,.03,-.03),q(.20,.12,-.10),q(.28,.16,-.14)],'cab') if hasattr(e,'off') else V(0,0,0)
  for a in(-1,1):
    e.elip(q(.066*a,-.020,.042),z(.034,.034,.042),RT,'piel',g,k=.03); ojo_f(e,q,RT,s,a,(.0500,.0145,.0760)); l=e.grupo(); e.tubo(curva([q(.014*a,.040,.100),q(.048*a,.060,.090),q(.088*a,.050,.062),q(.110*a,.066,.034)],12),[.0014*s,.0028*s,.0030*s,.0008*s],'borde',l)      # el antifaz enmarca el ojo
    # branquias: tallo grueso con filamentos
    for j,(y,yy,zz,L) in enumerate(((.075,.80,-.30,.17),(.025,.28,-.45,.19),(-.030,-.22,-.45,.15))):
      o=e.grupo(); A=q(.108*a,y,-.030); d=u(X*a*.9+Y*yy+Z*zz); up=u(Y*1.-d*np.dot(Y,d)); ob=br_*(.75+.25*j); P=curva([A,A+d*L*.5*s+up*.012*s+ob*.35,A+(d*L+up*.045*L/.17)*s+ob],9); e.tubo(P,[.016*s,.012*s,.005*s],'branquia',o,k=.008)
      for i in range(1,len(P)):
        for sg in(-1,1): f_=P[i]; dd=u(up*sg*.9+d*.55+Z*.15*sg); ll=(.052-.0034*i)*s; e.cono(f_,f_+dd*ll,.0062*s,.0016*s,'fleco',o,k=.004)
  e.elip(q(0,.095,.060),z(.022,.060,.06),marco(Y-Z*.5,Z),'borde',g,op=2,k=.002); e.elip(q(0,.095,.060),z(.014,.052,.06),marco(Y-Z*.5,Z),'piel',g,op=2,k=.002)
  b=e.grupo(); e.elip(q(0,-.066,.086),z(.026,.010,.026),RT,'boca',b); lb=e.grupo(); [e.tubo(curva([q(.066*math.sin(t_*1.35),-.054-.004*(1-abs(t_))+yy_,.096+.052*math.cos(t_*1.35)-dz_) for t_ in np.linspace(-1,1,7)],14),[.004*s,.0085*s,.004*s],'labio',lb,k=.004) for yy_,dz_ in((0,0),(-.027,.004))]; j=e.grupo(); e.elip(q(0,-.080,.054),z(.036,.019,.046),marco(Y+Z*.12,Z),'piel',j)
  d=e.grupo()
  for a in(-1,1):
    for i in range(6): an=math.radians(6+13*i); p=(.066*math.sin(an)*a,.090+.052*math.cos(an)); e.cono(q(p[0],-.052,p[1]),q(p[0],-.067-.008*(i%2),p[1]),.0050*s,.0014*s,'diente',d); e.cono(q(p[0]*.96,-.079,p[1]-.004),q(p[0]*.96,-.069,p[1]-.003),.0046*s,.0014*s,'diente',d)
  n=e.grupo(); [e.elip(q(.0085*a,-.0275,.1180),z(.0030,.0020,.0030),RT,'nariz',n) for a in(-1,1)]
  e.cono(q(.064,-.028,.124),q(.092,-.058,.090),.0085*s,.006*s,'cicatriz',g,op=2,k=.003); f=e.grupo(); e.cil(q(0,-.105,-.030),z(.080,.016,.082),marco(Y-Z*.35,Z),'mascara',f,red=.006)
def enbota(e,g,B,T,R2,holgura=.007):
  """La pierna termina dentro de la bota: se mide qué tan gruesa va ahí para que la caña siempre la abrace. Devuelve cuánto correr la boca y su radio."""
  d=u(T-B); h=np.linalg.norm(T-B)/2+.05; A=np.array([p for p in e.p if p[1]==g and p[4]==0],np.float64); q=[]
  for v in(R2[2],-R2[2],R2[0],-R2[0]):
    P=(B+v*.26)[None]
    for _ in range(26): P=P-v*np.clip(ropa.cerca(A,P),-.02,.04)[:,None]
    q.append(float(np.clip((P[0]-B)@v,.05,.135)))
  q[1]=min(q[1],q[0]+.015,.105); o=(q[0]-q[1])/2; r=float(np.clip(max((q[0]+q[1])/2,q[2],q[3])+holgura,.092,.125)); e.cil(B+d*(h+.012)+R2[2]*o,V(r+.012,h,r+.012),R2,None,g,op=1,k=.004,red=.004); return R2[2]*o,r
def ajolote():
  e=nuevo(piel=((166,142,222),dict(brillo=.35)),mascara=((158,150,22),dict(brillo=.6)),borde=((40,160,214),dict(brillo=.8)),branquia=((112,40,174),dict(brillo=.3)),fleco=((148,62,218),dict(brillo=.2)),iris=((150,90,40),dict(brillo=.9)),cicatriz=((96,80,150),dict(linea=0)),malla=((152,144,20),dict(brillo=.5)),bota=((132,38,172),dict(brillo=.6)),faja=((116,30,148),dict(brillo=.5)))
  f=armazon(yaw=50,inc=-16,h=.88,alt=.36,ad=.05,m=1.16,ancho=1.02,cab=(-.01,.36,.14),yc=0,pc=-4,hombro=(.208,.208),fem=True,rol=7)
  e.sincordon=True; cuerpo(e,f,'piel',[(.46,1.20,.02),(.50,1.42,.22),(.50,1.54,.27)],[(-.46,1.12,.32),(-.36,1.36,.52),(-.33,1.47,.60)],PN,PF,mano=('palma','puno'),dedos=3,pie='bota',matpie='bota',pecho=1.0,cu=.88,ml=1.34,frn=(-.2,.2,-1),fem=True); f.gs=top(e,f,'malla','borde')
  cabeza_ajolote(e,f.H,f.Rh,1.17); ax,ay,az=f.Rp.T; w=f.an; g=e.grupo(); e.elip(f.Pe-ay*.012,V(.150*w,.09,.10*w),f.Rp.T,'malla',g,k=.04)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'malla',.24,(.126,.124),w=1.16,vuelo=.0,fold=.002)
  for L,gp_ in((f.Ln,f.gln),(f.Lf,f.glf)): d=L[2]-L[1]; k_=e.grupo(); R2=marco(d,L[1]-L[0]); at=-R2[2]*.012; do=float(np.clip((.35-np.dot(u(d),u(L[1]-L[0])))/1.1,0,1))*.17; at,ra=enbota(e,gp_,L[1]+d*(.225+do),L[2],R2); e.tubo([L[1]+d*(.18+do)+at,L[1]+d*(.40+do*.8)-R2[2]*.016,L[1]+d*.70,L[2]],[ra,max(.104,ra*.98),.080,.060],'bota',k_,k=.03,fold=.002,fq=24); e.cil(L[1]+d*(.225+do)+at-u(d)*.20,V(.30,.20,.30),R2,None,k_,op=1,k=.002,red=.004); anillo(e,L[1]+d*(.225+do)+at,d,ra+.006,.012,'borde')
  C=f.Pe+ay*.085; e.cil(C,V(.152*w,.034,.118*w),f.Rp.T,'faja',e.grupo(),red=.010); b=e.grupo(); F_=C+az*.120*w; T=f.Rp.T; e.cil(F_+az*.006,V(.074,.012,.056),marco(az,ay),'borde',b,red=.006); e.cil(F_+az*.016,V(.052,.012,.038),marco(az,ay),'faja',b,red=.004); e.cil(F_+az*.024,V(.026,.012,.022),marco(az,ay),'borde',b,red=.004)
  for s in(-1,1): e.cil(F_+ax*.105*s-az*.018,V(.026,.012,.034),marco(az+ax*s*.55,ay),'borde',b,red=.005)
  for A in(f.An,f.Af): d=A[2]-A[1]; vendas(e,A[1]+d*.55,A[2]+d*.02,.053,.045,'faja',4); anillo(e,A[1]+d*.55,d,.056,.008,'borde')
  for L in(f.Ln,f.Lf): d,d2=u(L[1]-L[0]),u(L[2]-L[1]); k_=e.grupo(); R2=marco(d+d2,(d-d2)+az*.30); e.elip(L[1]+R2[2]*.046-R2[1]*.004,V(.076,.092,.062),R2,'faja',k_); e.elip(L[1]+R2[2]*.088-R2[1]*.004,V(.040,.052,.030),R2,'borde',k_,k=.0)
  P=curva(f.tw([(.0,.86,-.14),(.08,.64,-.40),(.10,.66,-.70),(.04,.90,-.92)]),18); f.gco=e.g+1; f.cola=P; g=e.grupo(); n=len(P)
  Ra=aletas(P,ax); sg=1. if np.dot(Ra[0][2],ay)>0 else -1.
  for i in range(n-1): t=i/n; d=P[i+1]-P[i]; e.elip((P[i]+P[i+1])/2,V(.050*(1-t)**.7+.006,np.linalg.norm(d)*.9,.090*(1-t)**.35+.004),Ra[i],'piel',g,k=.02)
  for i in range(2,n-1): t=i/n; d=P[i+1]-P[i]; up=Ra[i][2]*sg; e.elip(P[i]+up*(.098*(1-t)**.35),V(.007,np.linalg.norm(d)*1.25,.036),Ra[i],'fleco',g,k=.016)
  suelta(e,g,P[0],.62)
  return e,f
# ------------------------------------------------------------------ CUERVO
def cabeza_cuervo(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='pluma',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.020,-.012),z(.086,.086,.108),RT,k=.03,**c); e.elip(q(0,.030,.060),z(.058,.052,.052),RT,k=.02,**c); e.cono(q(0,-.03,-.03),q(0,-.13,-.02),.088*s,.092*s,k=.03,**c)
  p=e.grupo(); e.gpico=p; P=curva([q(0,.020,.085),q(0,.024,.150),q(0,.004,.215),q(0,-.048,.258)],14); n=len(P)
  for i in range(n-1): t=i/(n-1); d=P[i+1]-P[i]; T=marco(d,Y); e.elip((P[i]+P[i+1])/2,V(.036*(1-t)**.6+.004,np.linalg.norm(d)*.95/s+.004,.040*(1-t)**.7+.004)*s,T,'pico',p,k=.012)
  p2=e.grupo(); P=curva([q(0,-.030,.080),q(0,-.040,.150),q(0,-.052,.212)],10); n=len(P)
  for i in range(n-1): t=i/(n-1); d=P[i+1]-P[i]; e.elip((P[i]+P[i+1])/2,V(.029*(1-t)**.6+.003,np.linalg.norm(d)*.95/s+.004,.016*(1-t)**.6+.003)*s,marco(d,Y),'pico',p2,k=.010)
  e.elip(q(0,-.018,.12),z(.024,.014,.06),RT,'boca',e.grupo())
  for a in(-1,1):
    e.elip(q(.034*a,.056,.078),z(.036,.014,.036),marco(Y+X*a*-.6,Z+X*a*.3),k=.008,**c); ojo(e,q,RT,s,a,(.050,.030,.076),.0165,fuera=.004,ry=1.); l=e.grupo(); e.elip(q(.047*a,.046,.082),z(.030,.0100,.024),marco(Y+X*a*-.55,Z+X*a*.4),'pluma',l)
    e.elip(q(.022*a,.028,.115),z(.008,.004,.012),RT,'nariz',p,k=0)
    for i in range(4): e.cono(q(.030*a,.040-.016*i,.080),q(.034*a,.036-.018*i,.128),.007*s,.0012*s,'pluma',g,k=.006)
  for i in range(7): a_=(i-3)/3; e.elip(q(.040*a_,.088-.006*abs(a_),-.070-.012*abs(a_)),z(.014,.060,.007),marco(Y*.45-Z*.9+X*a_*.5,Y),'pluma',e.grupo())      # cresta
  for f_ in range(2):
    for i in range(7): a_=(i-3)/3+(.12 if f_ else 0); an=a_*1.9; b=q(math.sin(an)*.088,-.082-.052*f_,.012+math.cos(an)*.070); d=u(X*math.sin(an)*.5+Z*math.cos(an)*.4-Y); e.elip(b+d*.036*s,z(.0285,.062,.008),marco(d,X*math.sin(an)+Z*math.cos(an)),'pluma',e.grupo())     # gorguera
  e.flujo[g]=(q(0,.01,.16),(0,-.2,0))
  o=e.grupo(); T=marco(Y-Z*.30,Z); e.cil(q(0,.072,-.004),z(.090,.016,.104),T,'tela',o,red=.008,fold=.002,fq=30); e.cil(q(0,.072,-.004),z(.093,.005,.107),T,'oro',o,red=.003); e.elip(q(0,.070,-.112),z(.022,.022,.022),RT,'tela',o)
  e.gdia=o; e.dia=(q(0,.072,-.004),T[1],T[2]); e.cordones=[]
  for i in(0,1):      # dos cordones trenzados que acaban en borla
    P=curva(liston(e,i,[q(.01,.07,-.118),q(.03+.03*i,.045-.03*i,-.205),q(.05+.04*i,-.06-.06*i,-.290)]),12); gc_=e.grupo(); e.tubo(P,[.0105*s,.0095*s],'tela',gc_,k=.002); suelta(e,e.g,q(.01,.07,-.118),.30*s); e.cordones.append((gc_,P))
    d=u(P[-1]-P[-3]); gb=e.grupo(); T2=marco(d,Z); e.elip(P[-1]+d*.006*s,V(.0165,.0150,.0165)*s,T2,'oro',gb,k=0); gf=e.grupo(); suelta(e,gf,q(.01,.07,-.118),.30*s)
    for k_ in range(9): a_=k_/9*2*math.pi; r_=.010*s; ab=(T2[0]*math.cos(a_)+T2[2]*math.sin(a_)); e.cono(P[-1]+d*.012*s+ab*r_,P[-1]+d*(.098+.012*(k_%3))*s+ab*r_*2.3-V(0,.006*s,0),.0075*s,.0035*s,'tela',gf,k=.001)
    e.elip(P[-1]+d*.034*s,V(.0175,.0060,.0175)*s,T2,'oro',gb,k=0)
def cuervo():
  e=nuevo(pluma=((118,70,46),dict(fur=.7,largo=1.1,brillo=.6)),pico=((62,58,60),dict(brillo=.9)),iris=((40,170,226),dict(brillo=.9)),cicatriz=((130,120,190),dict(linea=0)),tela=((36,26,180),dict(brillo=.1)),oro=((50,155,210),dict(brillo=.6)),short=((48,40,42),dict(brillo=.3)),pata=((70,84,96),dict(brillo=.4)),cuerda=((150,178,196),{}),piel=((120,78,56),dict(fur=.7,largo=.8,brillo=.4)))
  f=armazon(yaw=46,inc=-10,h=.94,alt=.355,ad=.03,m=1.16,ancho=1.08,cab=(-.01,.40,.14),yc=-4,pc=-8,hombro=(.250,.250))
  Ln=[(.105,.90,-.03),(.18,.50,.03),(.17,.11,-.12),(.27,.02,.05)]; Lf=[(-.105,.92,.05),(-.15,.98,.46),(-.14,.62,.38),(-.14,.50,.52)]
  cuerpo(e,f,'piel',[(.42,1.28,.24),(.20,1.42,.36),(.12,1.47,.42)],[(-.34,1.26,.38),(-.22,1.50,.48),(-.18,1.61,.52)],Ln,Lf,ml=1.05,pecho=1.10,cu=1.2,dedos=3,garra='una',matpie='pata')
  cabeza_cuervo(e,f.H,f.Rh,1.377); X,Y,Z=f.Rc.T
  for A,sg in((f.An,1),(f.Af,-1)):
    d=A[1]-A[0]; b=-(A[2]-A[1]); op_=V(0,0,0)
    if hasattr(f,'off'): i_=0 if sg==1 else 1; pf_=lambda f,i=i_:(lambda A:[A[1],A[1]+u(A[1]-A[0])*.10-u(A[2]-A[1])*.08,A[1]+u(A[1]-A[0])*.20-u(A[2]-A[1])*.16])((f.An,f.Af)[i]); op_=f.off('plu.%d'%i_,pf_(f),('fn',pf_))*3.6
    gA=f.gan if sg==1 else f.gaf; Ra=marco(d,V(0,0,1)); e.cil(A[0]+d*.60,V(.12,.019,.12),Ra,'tela',gA,op=2,k=.001,red=.001); e.cil(A[0]+d*.60,V(.12,.005,.12),Ra,'oro',gA,op=2,k=.001,red=.001); plumas(e,A[0]+d*.74,A[1]+d*.02,3,.16,.031,'pluma',u(d)*.9-u(A[2]-A[1])*.7+op_,X,l2=.22); plumas(e,A[1]+(A[2]-A[1])*.05,A[1]+(A[2]-A[1])*.42,3,.20,.029,'pluma',u(d)*.8-u(A[2]-A[1])*.75+op_,X,l2=.13)
    vendas(e,A[1]+(A[2]-A[1])*.50,A[2]+(A[3]-A[2])*.55,.046,.047,'cuerda',11,fold=.003)
  for s in(-1,1):
    for r_ in range(2): plumas(e,f.Ch+X*.05*s+Y*(.200-.03*r_)+Z*(-.03+.03*r_),f.Ch+X*.235*s+Y*(.175-.06*r_)+Z*-.01,4,.135,.035,'pluma',X*s*.6-Y*.7+Z*.12*(r_+1),Y*.6+X*s*.5+Z*.4)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'short',.62,(.116,.122),w=1.06,vuelo=.016,cint='tela',alto=.10)
  for L,o_ in zip((f.Ln,f.Lf),getattr(e,'obajo',[V(0,0,0)]*2)): d=L[1]-L[0]; e.cil(L[0]+d*.62+o_-u(d)*.016,V(.26,.0135,.26),marco(d,V(0,0,1)),'oro',e.gpa,op=2,k=.0008,red=.001)
  for L in(f.Ln,f.Lf): vendas(e,L[1]+(L[2]-L[1])*.62,L[2],.050,.043,'cuerda',6); e.cono(L[2],L[2]-(L[3]-L[2])*.55-V(0,.045,0),.020,.012,'pata'); 
  dc=-f.Rp[:,2]*1.0-f.Rp[:,1]*.8
  if hasattr(f,'heb'): b_=f.Pe-f.Rp[:,2]*.10; q_=f.heb('pcola',[b_,b_+u(dc)*.17,b_+u(dc)*.34],'forma','pel'); dc=q_[2]-q_[0]
  yb=(f.Pe-f.Rp[:,2]*.10)[1]; dc=u(dc); dc=dc if yb+dc[1]*.34>.05 else u(V(dc[0],max(dc[1],(.05-yb)/.34),dc[2])+V(1e-3,0,0)); f.gco=e.g+1; plumas(e,f.Pe-f.Rp[:,2]*.10+f.Rp[:,0]*-.07,f.Pe-f.Rp[:,2]*.10+f.Rp[:,0]*.10,5,.34,.044,'pluma',dc,X,cae=(0,-.3*max(0,f.Rp[1,1]),0)); return e,f
# ------------------------------------------------------------------ PANDA
def cabeza_panda(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='blanco',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.015,-.010),z(.124,.106,.114),RT,k=.03,**c); e.elip(q(0,.055,.050),z(.080,.048,.062),RT,k=.02,**c); e.cono(q(0,-.030,.070),q(0,-.042,.142),.060*s,.044*s,k=.025,**c)
  for a in(-1,1):
    e.elip(q(.096*a,-.036,.012),z(.052,.070,.070),RT,k=.02,**c); e.elip(q(.042*a,.053,.092),z(.042,.017,.027),marco(Y+X*a*-.48,Z),k=.008,**c); e.elip(q(.030*a,-.056,.130),z(.030,.028,.036),RT,k=.010,**c)
    for i in range(4): e.cono(q(.116*a,-.030-.026*i,.0),q(.150*a,-.066-.028*i,-.02),.024*s,.004*s,'blanco',g,k=.015)
    h=e.grupo(); e.gor=h; e.cor=q; C=q(.098*a,.112,-.022); e.elip(C,z(.042,.042,.024),marco(Y+X*a*.5,Z+X*a*.3),'negro',h)
    e.elip(q(.056*a,.012,.092),z(.034,.045,.050),marco(Y+X*a*-.6,Z),'negro',g,op=2,k=.012); ojo(e,q,RT,s,a,(.048,.024,.097),.0145); l=e.grupo(); e.elip(q(.045*a,.045,.100),z(.029,.0110,.020),marco(Y+X*a*-.45,Z),'negro',l); e.elip(q(.047*a,.009,.098),z(.023,.007,.016),RT,'negro',l)
  j=e.grupo(); e.cono(q(0,-.098,.020),q(0,-.104,.105),.052*s,.032*s,'blanco',j,k=.02); b=e.grupo(); e.elip(q(0,-.080,.105),z(.034,.012,.052),RT,'boca',b); d=e.grupo()
  for a in(-1,1): e.cono(q(.024*a,-.070,.150),q(.024*a,-.092,.152),.0068*s,.0015*s,'diente',d); [e.cono(q((.006+.008*i)*a,-.071,.160),q((.006+.008*i)*a,-.081,.160),.0045*s,.004*s,'diente',d) for i in range(2)]
  n=e.grupo(); e.elip(q(0,-.010,.176),z(.027,.017,.016),RT,'nariz',n); e.flujo[g]=(q(0,-.02,.18),(0,-.25,0))
  t=e.grupo(); A,B=q(-.03,-.078,.160),q(.150,-.100,.205); e.cono(A,B,.0085*s,.0075*s,'bambu',t); [e.cono(A+(B-A)*k_-(B-A)*.012,A+(B-A)*k_+(B-A)*.012,.0115*s,.0115*s,'bambu',t,k=.003) for k_ in(.35,.72)]
  for i,(k_,dy) in enumerate(((.8,.5),(.95,-.4),(1.,.2))): D=u((B-A)*3+Y*dy*.6+X*.1); e.elip(A+(B-A)*k_+D*.045*s,z(.013,.050,.003),marco(D,Z),'hoja',e.grupo())
def panda():
  e=nuevo(blanco=((206,210,212),dict(fur=1.2,largo=1.1,brillo=.05)),negro=((82,62,60),dict(fur=1.2,largo=1.,brillo=.3)),iris=((30,100,150),dict(brillo=.9)),cicatriz=((130,130,190),dict(linea=0)),bambu=((70,160,140),dict(brillo=.4)),hoja=((50,140,86),dict(brillo=.2)),tunica=((60,126,62),dict(brillo=.05)),faja=((60,168,206),dict(brillo=.1)),cuenta=((42,66,108),dict(brillo=.9)),negrop=((56,50,52),dict(brillo=.1)),zapato=((44,40,44),dict(brillo=.3)),hoja2=((62,176,96),dict(brillo=.25)),hoja3=((40,112,44),dict(brillo=.25)),nervio=((120,214,176),dict(linea=0)),flor=((236,242,246),dict(brillo=.2)),centro=((60,190,236),dict(brillo=.4)),brazal=((52,132,60),dict(brillo=.2)),cuerda=((84,132,176),dict(brillo=.1)))
  f=armazon(yaw=46,inc=-10,h=.84,alt=.39,ad=.03,m=1.56,ancho=1.46,cab=(-.01,.385,.15),yc=4,pc=-6,hombro=(.262,.262))
  Ln=[(.14,.79,-.05),(.37,.52,.00),(.34,.10,-.24),(.45,.03,-.09)]; Lf=[(-.14,.79,.03),(-.30,.54,.34),(-.26,.10,.36),(-.28,.03,.56)]
  cuerpo(e,f,'negro',[(.54,1.02,.10),(.40,1.02,.38),(.36,1.10,.50)],[(-.48,1.12,.38),(-.38,1.28,.66),(-.36,1.42,.74)],Ln,Lf,ml=1.34,mano=('palma','palma'),garra='una',pie='bota',matpie='zapato',pecho=1.25,panza=1.6,cu=1.9,frn=(.3,.9,-.1),frf=(-.2,.3,-1))
  cabeza_panda(e,f.H,f.Rh,1.368); X,Y,Z=f.Rc.T; w=f.an; e.elip(f.Ch*.4+f.Pe*.6+Z*.10,V(.30,.27,.22),f.Rc.T,'blanco',f.gt,op=2,k=.03)
  g=e.grupo(); q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'tunica',1.42,(.140,.118),w=1.42,vuelo=.014,fold=.012)
  C=f.Pe+f.Rp[:,1]*.10; nudo(e,C,f.Rp,'cuerda',1.45,1.4,.34)
  Pb=curva([q(.155,.170,-.09),q(.150,.205,.00),q(.10,.120,.135),q(.0,-.02,.205),q(-.10,-.14,.205),q(-.17,-.22,.12)],40); fb=lambda p:u(p-(f.Ch-Y*.08-Z*.06)); banda(e,Pb,[.074,.084,.099,.099],.0135,fb,'hoja2',e.grupo(),k=.02,fold=.003,fq=18)
  banda(e,Pb,[.060,.070,.085,.085],.018,fb,'tunica',e.grupo(),k=.02,fold=.007,fq=18); e.gban=e.g
  P=curva([q(-.115,.215,-.03),q(-.105,.150,.10),q(-.055,-.01,.195),q(.01,-.075,.218),q(.065,-.01,.200),q(.105,.150,.12),q(.115,.215,-.03)],26)
  if hasattr(f,'off'): oc=f.off('col',[f.Ch+Y*.16,f.Ch-Y*.02+Z*.2],'pecho'); oc=oc-Z*min(0,np.dot(oc,Z)); P=[p+oc*math.sin(math.pi*i/(len(P)-1)) for i,p in enumerate(P)]
  for p in P: e.elip(p+Z*.022,V(.023,.023,.023),RT_,'cuenta',e.grupo()) if 0 else e.elip(p+Z*.022,V(.022,.022,.022),f.Rc.T,'cuenta',e.grupo())
  for A in(f.An,f.Af): d=A[2]-A[1]; Z10.pinta_tramo(e,A[1]+d*.42,A[2]+(A[3]-A[2])*.10,.068,.050,'brazal')
  for L in(f.Ln,f.Lf): d=L[2]-L[1]; vendas(e,L[1]+d*.46,L[2]-d*.10,.078,.060,'venda',5)
  Z10.corona(e,e.q,f.Rh,e.sh); Z10.hombrera(e,f.An[0],f.An[1],f.m,1,X); Z10.hombrera(e,f.Af[0],f.Af[1],f.m,-1,X)
  return e,f
# ------------------------------------------------------------------ CABALLO
def cabeza_caballo(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='bayo',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.030,-.010),z(.078,.084,.098),RT,k=.03,**c); e.cono(q(0,.018,.046),q(0,-.050,.142),.052*s,.030*s,k=.03,**c); e.cono(q(0,.036,.056),q(0,-.028,.150),.028*s,.019*s,k=.02,**c); e.elip(q(0,-.060,.156),z(.029,.027,.032),RT,'belfo',g,k=.03)
  for a in(-1,1):
    e.elip(q(.043*a,-.022,.018),z(.028,.050,.048),marco(Y+Z*-.3,Z),k=.03,**c); e.cono(q(.040*a,-.004,.084),q(.026*a,-.044,.128),.011*s,.006*s,k=.014,**c)      # quijada fina y cresta facial suave
    ojo_f(e,q,RT,s,a,(.0480,.0225,.0660),pu=(.0085,.0095))
    e.elip(q(.017*a,-.047,.180),z(.0085,.0115,.0095),marco(Y+X*a*.4,Z),'belfo',g,k=.008); e.elip(q(.0185*a,-.048,.1865),z(.0045,.0075,.0075),marco(Y+X*a*.5,Z),'nariz',g,op=1,k=.003)
    o=e.grupo(); e.gor=o; B=q(.046*a,.098,-.020)
    for t in np.linspace(0,1,7): e.elip(B+(X*a*.022+Y*.105-Z*.012)*s*t,z(.024*math.sin(math.pi*(.28+.72*t))**.7+.003,.020,.015*(1-t)+.005),marco(Y+X*a*.2,Z+X*a*.5),'bayo',o,k=.014)
    e.elip(B+(X*a*.018+Y*.050+Z*.014+X*a*.004)*s,z(.012,.042,.008),marco(Y+X*a*.2,Z+X*a*.5),'crin',o,k=.004)
  j=e.grupo(); e.cono(q(0,-.070,.036),q(0,-.094,.130),.027*s,.018*s,'belfo',j,k=.02); b=e.grupo(); e.elip(q(0,-.088,.146),z(.022,.012,.028),RT,'boca',b); d=e.grupo()
  for a in(-1,1):
    for i in range(3): e.caja(q((.006+.0106*i)*a,-.116,.252-.007*i*i),z(.0052,.0075,.005),RT,'diente',d,red=.002*s); e.caja(q((.006+.0104*i)*a,-.133,.226-.007*i*i),z(.0048,.0062,.005),RT,'diente',d,red=.002*s)
  e.cono(q(.058,.076,.055),q(.058,-.020,.100),.0085*s,.006*s,'cicatriz',g,op=2,k=.003)
  # crin al viento, mechón por mechón
  vi_=getattr(e,'sop',lambda t:V(0,0,0)); hasattr(e,'heb') and e.heb('pelo',[q(0,.06,-.06)+(q(0,0,-1)-q(0,0,0))*.05*i-V(0,.055*s*i,0) for i in range(4)],'forma','cabw')
  r=np.random.default_rng(5)
  for i in range(11):
    t=i/10; A=q(r.normal(0,.010),.112-.27*t**1.3,.035-.135*math.sin(min(1,t*1.25)*1.5)); L=.13+.06*r.random(); dv=u(-Z*1.+Y*(.75-1.1*t)+X*r.normal(.12,.16)); e.tubo(curva([A,A+dv*L*.5*s+Y*.018*s+vi_(.30)*.55,A+dv*L*s-Y*.045*s+vi_(.80)*.75],7),[.027*s,.024*s,.003*s],'crin',e.grupo(),k=.012); suelta(e,e.g,A,.22*s,.7)
  for i in range(3): A=q(0,.112,.030); e.tubo(curva([A,q(.012*(i-1),.106,.078),q(.016*(i-1)-.006,.070-.010*i,.104)],7),[.015*s,.011*s,.002*s],'crin',e.grupo(),k=.01)
  e.flujo[g]=(q(0,-.10,.26),(0,-.1,0))
def caballo():
  e=nuevo(bayo=((52,60,112),dict(fur=.55,largo=.6,brillo=.5)),belfo=((56,58,76),dict(fur=.35,largo=.4,brillo=.4,linea=0)),crin=((52,46,62),dict(fur=.0,largo=1.6,brillo=.12)),melena_b=((104,96,128),dict(fur=0,brillo=0.,linea=0)),lucero=((204,208,212),dict(fur=.5,largo=.5,linea=0)),iris=((24,70,120),dict(brillo=.9)),cicatriz=((120,130,200),dict(linea=0)),chaqueta=((38,24,182),dict(brillo=.2,linea=1.8)),ribete=((44,40,44),{}),cinta=((44,40,44),{}),pant=((50,44,46),dict(brillo=.15)),boton=((50,160,214),dict(brillo=.8)),zapato=((40,36,40),dict(brillo=.3)),cuero=((36,58,92),dict(brillo=.5)))
  f=armazon(yaw=44,inc=-8,h=.88,alt=.37,ad=.01,m=1.12,ancho=1.0,cab=(-.01,.405,.11),yc=0,pc=-2,hombro=(.208,.208),fem=True,rol=7,gira=10)
  Ln=[(.12,.83,-.06),(.24,.55,-.30),(.26,.10,-.62),(.36,.03,-.50)]; Lf=[(-.12,.82,.05),(-.18,.60,.42),(-.16,.10,.42),(-.17,.03,.62)]
  e.sincordon=True; cuerpo(e,f,'bayo',[(.36,1.10,-.14),(.24,1.06,.10),(.20,1.09,.20)],[(-.28,1.36,.40),(-.24,1.37,.68),(-.23,1.375,.80)],Ln,Lf,ml=1.33,pie='bota',matpie='zapato',pecho=1.0,cu=1.08,frf=(0,1,0),fem=True)
  cabeza_caballo(e,f.H,f.Rh,1.24); X,Y,Z=f.Rc.T; w=f.an; saco(e,f.Pe,f.Ch,f.Rp,f.Rc,'chaqueta',w*.98,abierto=0,cruz=False,m=.74,gr=1.02,fem=True,falda=.06,colas=.40); q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z
  anillo(e,f.Ch+Y*.205+Z*.02,Y+Z*.35,.080,.028,'ribete',Z); sisa(e,f,e.gs,'ribete'); e.elip(f.Ch-Y*.055,V(.34,.255,.34),f.Rc.T,'chaqueta',f.gt,op=2,k=.001); e.hermanos=getattr(e,'hermanos',[])+[(f.gt,e.gs)]
  for i in range(3): p=q(0,.135-.066*i,(.132,.166,.158,.108,.096)[i]); b=e.grupo(); e.cono(p-X*.052,p+X*.052,.0066,.0066,'boton',b); e.elip(p+Z*.008,V(.013,.012,.012),f.Rc.T,'ribete',b,k=0); [e.elip(p+X*.056*s,V(.0135,.0135,.008),f.Rc.T,'boton',b,k=.003) for s in(-1,1)]
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'pant',.40,(.128,.118),w=1.14,vuelo=.0,fold=.004); f.gp=e.gpa; f.gs=e.gs
  for A in(f.An,f.Af): d=A[2]-A[1]; k_=e.grupo(); e.cono(A[1]+d*.42,A[2]-d*.02,.058,.049,'cuero',k_); [anillo(e,A[1]+d*t,d,.0620-.012*(t-.4),.0062,'boton') for t in(.47,.67,.90)]
  ax,ay,az=f.Rp.T
  for sg,L_ in((1,.46),(-1,.44)):     # paneles de seda delante y detrás, con vivo dorado
    e.paneles=getattr(e,'paneles',[])+[(f.Pe+ay*.075+az*.125*sg,ax,az*sg,L_,sg,dict(w=[.060,.085,.100,.110],mat='chaqueta',borde='boton'))]
  for L,gp_ in((f.Ln,f.gln),(f.Lf,f.glf)): d=L[2]-L[1]; k_=e.grupo(); R2=marco(d,L[1]-L[0]); at=-R2[2]*.012; do=float(np.clip((.35-np.dot(u(d),u(L[1]-L[0])))/1.1,0,1))*.17; at,ra=enbota(e,gp_,L[1]+d*(.25+do),L[2],R2); e.tubo([L[1]+d*(.20+do)+at,L[1]+d*(.42+do*.8)-R2[2]*.016,L[1]+d*.70,L[2]],[ra,max(.101,ra*.97),.078,.059],'zapato',k_,k=.03,fold=.003,fq=24); e.cil(L[1]+d*(.25+do)+at-u(d)*.20,V(.30,.20,.30),R2,None,k_,op=1,k=.002,red=.004); anillo(e,L[1]+d*(.25+do)+at,d,ra+.006,.012,'boton')
  r=np.random.default_rng(2); f.gco=e.g+1; T_=[(.0,.92,-.12),(.02,1.00,-.28),(.06,.84,-.48),(.05,.60,-.58)]
  for i in range(8):
    o=r.normal(0,.024,3); L_=.06*r.random(); Q=f.tw(T_[:3]+[(.05,.60-L_,-.58)]); g_=e.grupo(); P_=[Q[0]+o*.2,Q[1]+o,Q[2]+o*1.7,Q[3]+o*2.7]; e.tubo(curva(P_,18),[.022,.034,.032,.022,.003],'crin',g_,k=.012); suelta(e,g_,P_[0],.62); veta(e,P_,((1.15,.55),(2.05,.35)),.032,g_,V(-.4,.8,.3))
  f.cola=None
  return e,f
# ------------------------------------------------------------------ MONO
def cabeza_mono(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='pelo',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.028,-.014),z(.098,.098,.104),RT,k=.03,**c); e.elip(q(0,.000,.056),z(.074,.074,.050),RT,'cara',g,k=.012); e.elip(q(0,-.052,.090),z(.058,.044,.056),RT,'cara',g,k=.025); e.cono(q(-.052,.046,.088),q(.052,.046,.088),.017*s,.017*s,'cara',g,k=.014)
  for a in(-1,1):
    e.elip(q(.034*a,.045,.098),z(.034,.014,.022),marco(Y+X*a*-.5,Z),'cara',g,k=.008); e.elip(q(.056*a,-.012,.072),z(.026,.024,.028),RT,'cara',g,k=.014)
    h=e.grupo(); e.gor=h; e.cor=q; C=q(.104*a,.008,-.006); e.elip(C,z(.016,.036,.028),marco(Y,Z+X*a*.5),'cara',h); e.elip(C+(X*a*.008+Z*.008)*s,z(.010,.022,.016),marco(Y,Z+X*a*.5),'cara',h,op=1,k=.004); e.cil(q(.110*a,-.040,.0),z(.012,.003,.012),marco(Z,Y),'oro',e.grupo(),red=.002)
    for i in range(5): e.cono(q(.088*a,.010-.028*i,.020),q((.128-.008*i)*a,-.022-.036*i,.000),.024*s,.004*s,'pelo',g,k=.014)
    ojo(e,q,RT,s,a,(.036,.018,.094),.0145,fuera=.003); l=e.grupo(); e.elip(q(.035*a,.038,.098),z(.025,.0095,.018),marco(Y+X*a*-.45,Z),'cara',l); l=e.grupo(); e.elip(q(.036*a,.003,.096),z(.021,.0065,.014),RT,'cara',l); e.hermanos=getattr(e,'hermanos',[])+[(l,g)]
  n=e.grupo(); e.cono(q(0,.015,.108),q(0,-.012,.128),.010*s,.014*s,'cara',n,k=.01); [e.elip(q(.012*a,-.016,.130),z(.011,.008,.010),RT,'cara',n,k=.006) for a in(-1,1)]; [e.elip(q(.009*a,-.020,.141),z(.005,.0035,.006),RT,'nariz',n,op=1,k=.002) for a in(-1,1)]
  j=e.grupo(); e.elip(q(0,-.108,.060),z(.052,.028,.062),marco(Y+Z*.2,Z),'cara',j); b=e.grupo(); e.elip(q(0,-.078,.100),z(.042,.020,.046),RT,'boca',b); d=e.grupo()
  for a in(-1,1):
    for i in range(4): e.caja(q((.0055+.0100*i)*a,-.067,.1435-.0035*i*i),z(.0048,.0075,.004),RT,'diente',d,red=.0018*s); e.caja(q((.0050+.0092*i)*a,-.090,.133-.0035*i*i),z(.0044,.0065,.004),RT,'diente',d,red=.0018*s)
    e.cono(q(.034*a,-.064,.132),q(.034*a,-.094,.131),.0072*s,.0012*s,'diente',d); e.cono(q(.029*a,-.094,.121),q(.030*a,-.070,.126),.0062*s,.0012*s,'diente',d)
  for i in range(11): t=i/10; an=-.5+2.0*t; A=q(0,.028+.092*math.cos(an),-.014-.098*math.sin(an)+.02); D=u(Y*math.cos(an*.8)-Z*math.sin(an*.8)-Z*.25); L=.10-.035*abs(t-.35); [e.cono(A+X*x*s,A+X*x*1.4*s+D*L*s,.019*s,.002*s,'cresta',g,k=.010) for x in(-.012,.012)]
  e.flujo[g]=(q(0,.0,.12),(0,.05,0))
def mono():
  e=nuevo(pelo=((66,72,100),dict(fur=1.1,largo=1.,brillo=.15)),cara=((132,158,204),dict(brillo=.25)),cresta=((48,168,214),dict(fur=1.,largo=1.3,brillo=.3)),iris=((30,110,170),dict(brillo=.9)),cicatriz=((110,110,190),dict(linea=0)),oro=((50,160,214),dict(brillo=1.)),pant=((196,196,192),dict(brillo=.05)),cuerda=((70,180,50),{}),cuerda2=((50,180,220),{}))
  f=armazon(yaw=38,inc=-34,h=.76,alt=.33,ad=.12,m=1.22,ancho=1.10,cab=(-.02,.335,.24),yc=14,pc=-6,gira=34,hombro=(.255,.255),pel=-10,rc=-6)
  Ln=[(.11,.72,-.05),(.22,.40,-.32),(.20,.08,-.74),(.28,.02,-.60)]; Lf=[(-.11,.72,.04),(-.30,.62,.38),(-.26,.10,.34),(-.30,.02,.53)]
  cuerpo(e,f,'pelo',[(.30,.98,.42),(.06,1.12,.56),(-.03,1.19,.60)],[(-.44,.78,.10),(-.60,.56,-.02),(-.68,.46,-.04)],Ln,Lf,ml=1.10,mano=('puno','palma'),pecho=1.12,cu=1.4,garra=None)
  cabeza_mono(e,f.H,f.Rh,1.273); X,Y,Z=f.Rc.T; e.elip(f.Ch+Y*-.03+Z*.13,V(.105,.21,.09),f.Rc.T,'cara',f.gt,op=2,k=.02)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'pant',1.66,(.122,.098),w=1.08,vuelo=.012,fold=.012); C=f.Pe+f.Rp[:,1]*.095; nudo(e,C,f.Rp,'cuerda',1.10,0,.40); nudo(e,C+f.Rp[:,1]*.022,f.Rp,'cuerda2',1.09,0,.30)
  for A in(f.An,f.Af): d=A[2]-A[1]; [anillo(e,A[1]+d*(.86+.055*i),d,.046,.008,m_) for i,m_ in enumerate(('cuerda','cuerda2','cuerda'))]; u_=A[1]-A[0]; e.cil(A[0]+u_*.62,V(.12,.019,.12),marco(u_,V(0,0,1)),'cuerda',f.gan if A is f.An else f.gaf,op=2,k=.001,red=.001)
  for L in(f.Ln,f.Lf): vendas(e,L[2]-(L[2]-L[1])*.12,L[2]+V(0,-.02,0),.048,.046,'venda',3)
  p=e.grupo(); P=curva([f.Ch+X*-.10+Y*.20,f.Ch+X*-.05+Y*.08+Z*.13,f.Ch+Y*.0+Z*.150,f.Ch+X*.05+Y*.08+Z*.13,f.Ch+X*.10+Y*.20],16); P=mece(f,P); e.tubo(P,[.0055]*2,'cuerda2',p); [e.elip(P[len(P)//2]+X*.016*i-Y*.022+Z*.006,V(.007,.024,.006),marco(Y+X*i*.4,Z),'diente',p) for i in(-1,0,1)]
  T_=f.tw([(.0,.74,-.12),(-.02,.86,-.40),(-.04,1.16,-.56),(-.02,1.42,-.44),(.0,1.44,-.24),(.0,1.30,-.22)]); f.cola=curva(T_,22); f.gco=e.g+1; e.tubo(curva(T_,30),[.032,.030,.028,.026,.024,.012],'pelo',e.grupo(),k=.02); suelta(e,e.g,T_[0],1.0); return e,f
# ------------------------------------------------------------------ PULPO
def libra_sombrero(f,s=1.235):
  """Saca de la cabeza y del sombrero los puntos de un tentáculo, y lo vuelve a alisar."""
  R=f.Rh; R0,y0,h_=.268*s,.136*s,.172*s; q_=math.hypot(h_,R0); nr,ny=h_/q_,R0/q_
  def saca(P,r):
    P=np.array(P); m=r+.020
    for vuelta in range(5):
      L=(P-f.H)@R; x,y,z=L.T; z=z+.020*s; ra=np.hypot(x,z)+1e-9; d=(ra-R0)*nr+(y-y0)*ny
      k=(d<m)&(y>y0-.045)&(ra<R0+m); emp=np.where(k,m-d,0); y2=y+emp*ny; r2=ra+emp*nr          # sale por la copa del sombrero
      c=(~k)&(y>-.20*s)&(ra<.115*s+m); r2=np.where(c,.115*s+m,r2)                                    # o por un lado de la cabeza
      L=np.stack([x/ra*r2,y2,z/ra*r2-.020*s],1); N=f.H+L@R.T; N[0]=P[0]; mv=np.linalg.norm(N-P,axis=1)>1e-6
      if not mv.any(): break
      P=N
      if vuelta<4: Q=P.copy(); Q[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; P=Q
    return list(P)
  return saca
def tent(e,P,r0,r1,mat='pulpo',ven=(0,-1,0),n=26,sw=True,g=None,saca=None):
  P=curva(P,n); P=saca(P,r0) if saca else P; g=g or e.grupo(); m=len(P); rs=[r0+(r1-r0)*(i/(m-1))**.8 for i in range(m)]
  P=[V(p[0],max(p[1],r_*.88),p[2]) for p,r_ in zip(P,rs)]      # se recuesta en el piso con todo y ventosas
  for i in range(m-1): e.cono(P[i],P[i+1],rs[i],rs[i+1],mat,g,k=.008)
  if sw:
    L=0.; prox=.0
    for i in range(1,m-1):
      d=P[i+1]-P[i]; L+=np.linalg.norm(d); 
      if L<prox: continue
      prox=L+rs[i]*1.15; T=marco(d,-np.float64(ven)); v=-T[2] if not callable(ven) else ven(P[i]); s_=T[0]
      for a in(-1,1): c=P[i]+u(v+s_*a*.55)*rs[i]*.92; N_=u(v+s_*a*.55); e.cil(c,V(rs[i]*.40,rs[i]*.20,rs[i]*.40),marco(N_,d),'ventosa',g,k=.003,red=rs[i]*.12); e.elip(c+N_*rs[i]*.24,V(rs[i]*.22,rs[i]*.14,rs[i]*.22),marco(N_,d),'ventosa',g,op=1,k=.002)
  return P
def cabeza_pulpo(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='pulpo',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.075,-.050),z(.118,.120,.135),marco(Y-Z*.35,Z),k=.03,**c); e.elip(q(0,.005,.030),z(.092,.074,.074),RT,k=.03,**c); e.elip(q(0,-.045,.050),z(.070,.050,.056),RT,k=.03,**c)
  for a in(-1,1):
    e.elip(q(.056*a,.040,.074),z(.042,.022,.036),marco(Y+X*a*-.50,Z),k=.010,**c); e.elip(q(.066*a,-.020,.060),z(.034,.030,.032),RT,k=.014,**c); ojo(e,q,RT,s,a,(.054,.015,.0865),.0170,pu=(.0088,.0030)); l=e.grupo(); e.elip(q(.053*a,.039,.089),z(.031,.0110,.022),marco(Y+X*a*-.48,Z),'pulpo',l); e.elip(q(.055*a,-.002,.088),z(.026,.0085,.017),marco(Y+X*a*.2,Z),'pulpo',l)
  r=np.random.default_rng(4)
  for i in range(26): an=r.uniform(-1.4,1.4); el=r.uniform(.1,1.3); p=q(.112*math.sin(an)*math.cos(el),.075+.112*math.sin(el),-.045+.128*math.cos(an)*math.cos(el)); e.elip(p,V(1,1,1)*r.uniform(.006,.012)*s,RT,'pulpo',g,k=.006)
  # barba de tentáculos
  for i,(x,L,cx,z_) in enumerate(((-.074,.17,-.07,.058),(-.050,.25,-.05,.072),(-.024,.30,-.02,.082),(.004,.32,.02,.086),(.030,.29,.05,.082),(.054,.24,.08,.072),(.078,.18,.11,.058))): tent(e,(e.heb if hasattr(e,'heb') else (lambda n,P,*a,**k:P))('barba.%d'%i,[q(x,-.052,z_),q(x*1.25,-.060-L*.36,z_+.040),q(x*1.45+cx*.35,-.060-L*.72,z_+.022),q(x*1.4+cx*.9,-.060-L*.98,z_+.044),q(x*1.4+cx*1.25,-.060-L*.90,z_+.066)],'forma','cab'),[.0215,.0200][i%2]*s,.0045*s,n=18,sw=False); suelta(e,e.g,q(x,-.052,z_),L*s,.8)
  # aletas de abismo a los lados de la quijada y manchas en la frente
  for a in(-1,1):
    fa=e.grupo(); R0=q(.080*a,-.010,-.006); Dr=[u(X*a*.75+Y*yy-Z*zz) for yy,zz in((.78,.35),(.34,.62),(-.12,.80),(-.58,.72))]; Lr=(.118,.150,.142,.104)
    for k_ in range(4):
      e.cono(R0,R0+Dr[k_]*Lr[k_]*s,.0085*s,.0016*s,'pulpo',fa,k=.004)
      if k_<3: A_,B_=Dr[k_]*Lr[k_],Dr[k_+1]*Lr[k_+1]; nn=u(np.cross(A_,B_)); [e.elip(R0+(A_*(1-t)+B_*t)*.46*s,V(.0040*s,np.linalg.norm(A_+B_)*.23*s,.021*s),np.array([nn,u(A_*(1-t)+B_*t),np.cross(nn,u(A_*(1-t)+B_*t))]),'aleta',fa,k=.010) for t in(.25,.5,.75)]
  for x_,y_,z_,rr in((.040,.120,.050,.020),(-.030,.140,.040,.024),(.085,.095,.010,.026),(.070,.140,-.040,.030),(-.075,.110,.020,.022),(.100,.050,-.050,.022),(.020,.085,.082,.012),(.110,.010,-.030,.016)): e.elip(q(x_,y_,z_),z(rr,rr*.8,rr),marco(Y+X*.3,Z),'musgo',g,op=2,k=.004)
  # sombrero de paja
  Z10.sombrero(e,q,R,s)
  for a in(-1,1): e.tubo(curva([q(.095*a,.135,.01),q(.086*a,-.02,.045),q(.03*a,-.105,.055)],8),[.0045*s]*2,'cordel',e.grupo())
def pulpo():
  e=nuevo(pulpo=((86,136,54),dict(brillo=.16)),musgo=((70,86,26),dict(brillo=.1,linea=0)),aleta=((92,104,30),dict(brillo=.1)),ojo=((96,214,236),dict(brillo=.8)),ventosa=((158,216,200),dict(brillo=.4,linea=.4)),iris=((24,86,238),dict(brillo=.9)),paja=((96,166,206),dict(brillo=.1)),cordel=((60,100,140),{}),gi=((194,192,188),dict(brillo=.05)),ribete=((120,136,150),{}),cinta=((44,38,42),dict(brillo=.2)),hakama=((104,52,48),dict(brillo=.1)),madera=((40,70,108),dict(brillo=.4)),canto=((60,112,156),dict(brillo=.1)),cinta_r=((40,30,190),dict(brillo=.3)),madera2=((34,66,128),dict(brillo=.7)),cuerno=((120,170,200),dict(brillo=.6)),brasa=((40,120,250),dict(brillo=1.,linea=0)))
  f=armazon(yaw=46,inc=-12,h=.90,alt=.365,ad=.04,m=1.24,ancho=1.14,cab=(-.01,.38,.12),yc=0,pc=-6,hombro=(.255,.255))
  cuerpo(e,f,'pulpo',[(.42,1.10,.02),(.46,1.00,.30),(.46,1.03,.41)],[(-.36,1.16,.34),(-.26,1.30,.56),(-.23,1.41,.62)],[(.115,.85,-.05),(.24,.50,-.06),(.24,.10,-.28),(.33,.02,-.14)],PFd,ml=1.12,mano=('puno','palma'),pecho=1.12,cu=1.3,frn=(1,0,0),frf=(-.2,.3,-1),garra='una')
  cabeza_pulpo(e,f.H,f.Rh,1.235); X,Y,Z=f.Rc.T; saco(e,f.Pe,f.Ch,f.Rp,f.Rc,'gi',f.an*1.0,abierto=.052,m=1.0,falda=.0,colas=.36); f.gs=e.gs; ax,ay,az=f.Rp.T; w_=f.an
  e.paneles=[(f.Pe+ay*.075+az*.118*w_**.6+ax*.066*w_,ax,az+ax*.25,.27,1,dict(w=[.070,.088,.098,.100],mat='gi')),(f.Pe+ay*.075+az*.114*w_**.6-ax*.060*w_,ax,az-ax*.25,.27,1,dict(w=[.070,.086,.094,.096],mat='gi')),(f.Pe+ay*.070-az*.112*w_**.6,ax,-az,.29,-1,dict(w=[.120,.140,.150,.155],mat='gi'))]
  mangas(e,*f.An[:3],.106,.100,'gi',1.28,fold=.011); a_=e.g; mangas(e,*f.Af[:3],.106,.100,'gi',1.28,fold=.011); f.gma=[a_,e.g]; pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'gi',1.60,(.122,.104),w=1.10,vuelo=.014,fold=.012); f.gp=e.gpa
  b=f.Ch-Z*.13; sa=libra_sombrero(f); T_=getattr(f,'tn',lambda k,P:[f.w(*p) for p in P]); f.gten=e.g+1
  rz=lambda k,p,Q:[p]+(T_(k,Q,p) if hasattr(f,'heb') else T_(k,Q)); tent(e,rz(0,b+X*.12+Y*.06,[(.34,1.52,-.34),(.40,1.80,-.46),(.40,1.98,-.22),(.38,1.86,-.10),(.36,1.80,-.20)]),.050,.010,ven=(0,0,1),n=34,saca=sa)
  Q=rz(1,b+X*.10-Y*.02,[(.36,1.22,-.46),(.40,1.06,-.74),(.42,1.24,-.96),(.40,1.46,-.90),(.40,1.44,-.76)])[1:]; tent(e,[b+X*.10-Y*.02]+Q,.050,.012,ven=(0,.6,1),n=34,saca=sa)
  tent(e,rz(2,b-X*.08+Y*.05,[(-.42,1.62,.06),(-.52,1.86,.34),(-.50,1.90,.64),(-.46,1.74,.76),(-.46,1.70,.64)]),.048,.010,ven=(0,-1,.4),n=34,saca=sa)
  R_=rz(3,b+X*.04-Y*.08,[(.30,.92,-.40),(.42,.52,-.62),(.46,.22,-.84),(.44,.20,-1.06),(.42,.36,-1.10)])[1:]; Pg_=tent(e,[b+X*.04-Y*.08]+R_,.050,.016,ven=(0,.5,1),n=34,saca=sa); f.gtenf=e.g
  for p in [p for p in e.p if f.gten<=p[1]<=f.gtenf and p[0]==0 and p[4]==0 and p[3]==e.info['pulpo']][::3]: c_=np.float64(p[8:11]); d_=np.float64(p[11:14])-c_; Tm=marco(d_,V(0,0,1)); rr=p[14]; e.elip(c_+Tm[0]*rr*.55-Tm[2]*0+V(0,0,rr*.55),V(rr*.42,rr*.55,rr*.7),Tm,'musgo',int(p[1]),op=2,k=.003)
  for g_,A_ in((f.gan,f.An),(f.gaf,f.Af)):
    for t_,l_ in((.45,.6),(.62,-.5),(.80,.4)): Tm=marco(A_[2]-A_[1],V(0,0,1)); e.elip(A_[1]+(A_[2]-A_[1])*t_+Tm[0]*.030*l_+V(0,0,.045),V(.015,.020,.03),Tm,'musgo',g_,op=2,k=.004)
  [suelta(e,k_,b,1.25,.55) for k_ in range(f.gten,f.gtenf+1) if k_-f.gten!=1]
  f.garfio=(Pg_[-5],Pg_[-1]); m=e.grupo(); A=Q[3]*.55+Q[2]*.45; d=getattr(f,'dbaston',None); d=u(f.wd(-.10,.95,.30) if d is None else d); my=float(np.clip((A[1]-.022)/.70,0,1)); hz=V(d[0],0,d[2]); hz=u(hz) if np.linalg.norm(hz)>.08 else V(1,0,.1); d=hz*math.sqrt(1-my*my)+V(0,my,0) if d[1]>my else d; f.baston=(A,d); e.tubo([A-d*.70,A,A+d*.44],[.0165,.018,.020],'madera',m,fold=.003,fq=30); Z10.baston_dragon(e,A,u(d)*np.linalg.norm(d)); return e,f

# ================================================================== más rudos
CAM=V(0,0,1)
def pestanas(e,x,y,z,s,n=5,r=.020,mat='negrop',L=.030,lados=(-1,1),fz=0.):
  """Pestañas largas en abanico hacia fuera y delineado que remata en punta."""
  for a in lados:
    for i in range(n): t=i/(n-1); an=math.radians(75-62*t); A=e.q((x+r*math.cos(an)*1.12)*a,y+r*math.sin(an)*1.15+.003,z-.004-.012*t); B=e.q((x+(r+L*(.62+.38*t))*math.cos(an-.10))*a,y+(r+L*(.62+.38*t))*math.sin(an-.10)+.006,z+.006-.026*t); e.cono(A,B,.0036*s,.0007*s,mat,e.gps)
    e.tubo(curva([e.q((x-r*.8)*a,y+r*.95,z+.002),e.q((x+r*.15)*a,y+r*1.22,z+.002),e.q((x+r*1.05)*a,y+r*.60,z-.010),e.q((x+r*1.85)*a,y+r*.95,z-.028)],10),[.0036*s,.0052*s,.0010*s],mat,e.gps,k=.003)
def picos(e,C,d,r,n,mat='hierro',L=.045,base='cuero',alto=.022,rz=None,frente=(0,0,1)):
  R=marco(np.float64(d),np.float64(frente)); rz=rz or r; anillo(e,C,d,r,alto,base,frente,rz=rz)
  for i in range(n): t=i/n*2*math.pi; o=R[0]*math.cos(t)*r+R[2]*math.sin(t)*rz; g=e.grupo(); e.cono(C+o*.98,C+o+u(o)*L,.0125,.0012,mat,g)
def cadena(e,P,r=.022,mat='hierro',w=.0078):
  P=curva(P,60); L=0; sig=0; k=0
  for i in range(len(P)-1):
    d=P[i+1]-P[i]; L+=np.linalg.norm(d)
    if L<sig: continue
    sig=L+r*1.75; R=marco(d,V(0,0,1)); a=R[0] if k%2 else u(R[2]*.75+R[0]*.65); k+=1; g=e.grupo(); Q=[P[i]+R[1]*math.sin(t)*r*1.35+a*math.cos(t)*r*.80 for t in np.linspace(0,2*math.pi,9)]; e.tubo(Q,[w,w],mat,g,k=0)
def limpio_(*a,**k): pass
def sangra(e,g,C,r,nor=CAM,gotas=3,sem=1,hondo=.05):
  q=np.random.default_rng(sem); mancha(e,g,C,r,nor,hondo=hondo)
  for i in range(gotas): o=V(q.normal(0,r*1.1),-abs(q.normal(r*.9,r*.6)),0); mancha(e,g,C+o,r*q.uniform(.15,.35),nor,k=.01,hondo=hondo)
  mancha(e,g,C-V(r*.2,r*1.1,0),r*.22,nor,k=.008,hondo=hondo)
def zarpazo(e,g,C,dir,L,n=3,sep=.026,w=.0065,mat='cicatriz',nor=CAM):
  d=u(np.float64(dir)); l=u(np.cross(d,np.float64(nor)))
  for i in range(n): tajo(e,g,C+l*sep*(i-(n-1)/2)+d*.012*(i%2),d,nor,L*(1-.14*abs(i-(n-1)/2)),w,mat)
def mordida(e,C,r): d=u(C-e.cor(0,0,0) if hasattr(e,'cor') else V(1,1,0)); e.cono(C+d*r*1.6,C-d*r*.75,r*1.05,r*.05,None,e.gor,op=1,k=.001)
def rotos(*a,**k): pass
def _rotos(e,g,H,K,A,r,sem=1,n=3,pie=True):
  """Rasgaduras en el pantalón y bajo deshilachado."""
  q=np.random.default_rng(sem)
  for i in range(n):
    t=q.uniform(.25,.95); C=H+(K-H)*t if i%2==0 else K+(A-K)*q.uniform(.05,.40); d=u(K-H); l=u(np.cross(d,CAM)); C=C+CAM*r*.86+l*q.uniform(-.045,.045); rasga(e,g,C,l+d*q.uniform(-.5,.5),CAM,q.uniform(.07,.12),q.uniform(.007,.013))
def rudo_perro(e,f):
  q=e.q; d=f.N2-f.N1; picos(e,f.N1+d*.35,d+f.Rc[:,1]*.05,.140,13,L=.062,rz=.132); g=f.gt; X,Y,Z=f.Rc.T
  mordida(e,q(.140,.0,.03),.020); tajo(e,e.gc,q(.060,-.012,.165),Y*1.-Z*.5,X,.10,.006,puntos=0); tajo(e,e.gc,q(.052,.085,.08),Y,Z,.05,.0065); tajo(e,g,f.Ch-Y*.10+Z*.10+X*.06,Y+X*.8,Z,.17,.0065,puntos=6)
  for C,s in((f.An[3],1),(f.Af[3],2)): limpio_(e,e.gm[s-1],C+CAM*.05+V(.05,.03,0),.042,sem=s,hondo=.09)
  for L,s in((f.Ln,3),(f.Lf,4)): rotos(e,e.gpa,*L[:3],.125,s,2)
  tajo(e,f.gan,(f.An[0]*.6+f.An[1]*.4)+CAM*.07,f.An[1]-f.An[0]+X*.1,CAM,.12,.006,puntos=5,hondo=.05); limpio_(e,e.gc,q(.03,-.085,.19),.018,sem=5)
def rudo_oso(e,f):
  q=e.q; X,Y,Z=f.Rc.T; mordida(e,q(.128,.140,-.02),.022); zarpazo(e,f.gt,f.Ch+Y*.10+Z*.10+X*.02,Y*-1+X*.55,.20,w=.0085); zarpazo(e,f.gan,f.An[0]*.76+f.An[1]*.24+CAM*.09,f.An[1]-f.An[0]+V(.10,0,0),.14,w=.007)
  limpio_(e,e.gc,q(.03,-.095,.155),.022,sem=2)
  for i,(A,g) in enumerate(((f.An,e.gm[0]),(f.Af,e.gm[1]))): limpio_(e,g,A[3]*.5+A[2]*.5+CAM*.03,.050,sem=i,hondo=.07); d=A[2]-A[1]; anillo(e,A[1]+d*.92,d,.070,.016,'hierro')
  A=f.Af[1]+(f.Af[2]-f.Af[1])*.92; cadena(e,(f.heb if hasattr(f,'heb') else (lambda n,P,*a,**k:P))('cad.0',[A-V(0,.060,-.045),A-V(-.010,.12,-.045),A-V(.01,.20,-.035)],'libre','af',n=5)); g=e.gmalla
  for k,(x,y,l) in enumerate(((.05,-.20,.12),(-.07,-.13,.10),(.10,-.30,.09))): limpio_(e,g,f.Ch+X*x*f.an+Y*y+Z*.25,X+Y*(.5-.4*k),Z,l,.013)
def rudo_tigre(e,f):
  q=e.q; X,Y,Z=f.Rc.T; mordida(e,q(.108,.142,-.01),.019); limpio_(e,e.gc,q(.02,-.10,.13),.024,sem=3); pass
  for i,A in enumerate((f.An,f.Af)): limpio_(e,e.gm[i],A[3]+CAM*.02,.055,sem=i,hondo=.08)
  for L,s in((f.Ln,3),(f.Lf,8)): rotos(e,e.gpa,*L[:3],.125,s,3)
  p=e.grupo(); P=curva([f.Ch+X*-.13+Y*.19,f.Ch+X*-.06+Y*.10+Z*.12,f.Ch+Y*.03+Z*.145,f.Ch+X*.07+Y*.10+Z*.12,f.Ch+X*.14+Y*.19],18); P=mece(f,P); e.tubo(P,[.0085]*2,'cuero',p)
  for i in range(4,len(P)-4,3): e.cono(P[i]+Z*.010,P[i]-Y*.062+Z*.018+X*.004*(i-9),.0135,.0015,'diente',e.grupo())
def rudo_panda(e,f):
  q=e.q; X,Y,Z=f.Rc.T; mordida(e,q(.138,.142,-.02),.022); w=f.an; tajo(e,f.gt,f.Ch-Y*.27+Z*.19+X*.10*w,X+Y*.45,Z,.22,.0075,puntos=6); limpio_(e,e.gc,q(.03,-.075,.15),.015,sem=6)
  for A in(f.An,f.Af): d=A[2]-A[1]; picos(e,A[1]+d*.60,d,.078,9,L=.032,alto=.030)
  for i,A in enumerate((f.An,f.Af)): limpio_(e,e.gm[i],A[3]*.7+A[2]*.3+CAM*.03,.045,sem=i+4,hondo=.07)
  for L,s in((f.Ln,5),(f.Lf,6)): rotos(e,e.gpa,*L[:3],.150,s,3)
def rudo_cuervo(e,f):
  q=e.q; X,Y,Z=f.Rc.T; e.elip(q(.030,.040,.185),V(.05,.010,.010),marco(X,Y+Z*.6),None,e.gpico,op=1,k=.002); tajo(e,e.gpico,q(.03,.020,.14),Y+Z*.3,X,.07,.0035,'cicatriz',hondo=.03)
  for i,A in enumerate((f.An,f.Af)): limpio_(e,e.gv[i],A[2]*.3+A[3]*.7+CAM*.04,.040,sem=i,hondo=.08); limpio_(e,e.gm[i],A[3]+CAM*.03,.035,sem=i+3,hondo=.06)
  for L,s in((f.Ln,2),(f.Lf,9)): rotos(e,e.gpa,L[0],L[1],L[1]+(L[1]-L[0])*.01,.125,s,3)
  d=f.Ln[1]-f.Ln[0]; tajo(e,f.gln,f.Ln[1]*.7+f.Ln[2]*.3+CAM*.05,V(.4,1,0),CAM,.12,.006,puntos=5,hondo=.05)
  A=f.Ch+Y*.10+Z*.15; p=e.grupo(); P=curva([f.Ch+X*-.10+Y*.16+Z*.06,A-Y*.10,f.Ch+X*.10+Y*.16+Z*.06],14); P=mece(f,P); e.tubo(P,[.0075]*2,'cuerda',p); [e.cono(P[i]+Z*.01,P[i]-Y*.058+Z*.02,.0130,.0015,'diente',e.grupo()) for i in range(4,len(P)-3,3)]
def limpia(e,*mats):
  ids=[e.info[m] for m in mats]; e.p=[p for p in e.p if p[3] not in ids]
def labios(e,P1,P2,r,mat='labio'):
  """Labio de arriba con arco y labio de abajo más lleno. Al abrirse, el de abajo baja con la quijada y dentro quedan dientes y lengua, siempre detrás del labio."""
  ab=getattr(e,'abre',0.); s=e.sh; q=e.q; O_=q(0,0,0); X,Y,Z=[u(q(*v)-O_) for v in((1,0,0),(0,1,0),(0,0,1))]; P1=[np.float64(p) for p in P1]; P2=[np.float64(p) for p in P2]; n=22
  so=getattr(e,'cara',{}).get('so',0.)
  if abs(so)>.05:      # comisuras: arriba y anchas al sonreír, abajo al enojarse
    for L in(P1,P2): L[0]=L[0]+V(-.0095*max(0,so),.0150*so,-.0065*max(0,so)); L[-1]=L[-1]+V(.0095*max(0,so),.0150*so,-.0065*max(0,so))
    if so<0: P1[len(P1)//2]=P1[len(P1)//2]+V(0,-.0035*so,0)
  A=[q(*p) for p in curva(P1,n)]; B=[q(*p) for p in curva(P2,n)]; n=min(len(A),len(B))
  if ab>.02:
    Rm,O=e.Jm; J=lambda p:O+Rm@(p-O); t_=np.linspace(0,1,len(B)); w=np.clip(np.sin(math.pi*t_),0,1)**.55; B=[p*(1-k)+(J(p)-Y*.007*ab*s)*k for p,k in zip(B,w)]
    if e.nom_=='caballo':
      import vivos as Vv; R=np.array([X,Y,Z]).T; Vv.boca_(e,'caballo',e.jaw0,e.grupo(),ab,Rm,O,X,Y,Z,s,R)
    fg=e.grupo(); pin=[]
    for i in range(1,n-1):
      a_,b_=A[i],B[i]; d=a_-b_; h=np.linalg.norm(d)/2; dx=np.linalg.norm(A[i+1]-A[i-1])/2+.001; M=marco(d,Z); c=(a_+b_)/2; e.elip(c-Z*.014*s,V(dx*1.4,h+.001*s,.013*s),M,'boca',fg,k=.004); pin.append((c,V(dx*1.3,h,.055*s),M,'boca',i)); 
    W_=np.linalg.norm(A[-1]-A[0])/2; m=n//2; hm=np.linalg.norm(A[m]-B[m])/2
    for i in range(1,n-1):
      t=abs(i/(n-1)-.5)*2; a_,b_=A[i],B[i]; d=a_-b_; h=np.linalg.norm(d)/2; dx=np.linalg.norm(A[i+1]-A[i-1])/2+.001; M=marco(d,Z)
      if t<.74: pin.append((a_-d*.17,V(dx*1.3,min(h*.36,.0105*s),.055*s),M,'diente',i))
    d=A[m]-B[m]; pin.append((B[m]+d*.16,V(W_*.46,hm*.46,.055*s),marco(d,Z),'lengua',m))
    [e.elip(c,r_,M,ma,fg,op=2,k=.0008) for c,r_,M,ma,i in pin]; [e.elip(c,V(r_[0],r_[1],.022*s),M,ma,e.gjaw,op=2,k=.0008) for c,r_,M,ma,i in pin if 3<i<n-4]
    for c,r_,M,ma,i in pin:      # en la cara solo se pinta por debajo del labio
      if ma=='boca' and 5<i<n-6: e.elip(c-(A[i]-B[i])*.16,V(r_[0],r_[1]*.70,.012*s),M,ma,e.gc,op=2,k=.0008)
  g=e.grupo(); pa=lambda L:[L[0],L[len(L)//4],L[len(L)//2],L[3*len(L)//4],L[-1]]
  e.tubo(A,[r*.35,r,r*.35],mat,g,k=.003); e.tubo(B,[r*.3,r*1.25,r*.3],mat,g,k=.003)
  if ab<=.02 and getattr(e,'raya_labio',True):      # boca cerrada: la raya que separa los labios y una luz en el de abajo
    e.trazos=getattr(e,'trazos',[]); M_=[(a_+b_)/2+Z*(r*1.6)+Y*.0004*s for a_,b_ in zip(A,B)]; m_=len(M_); e.trazos.append((M_[1:m_-1],[.0004*s,.0016*s,.0019*s,.0016*s,.0004*s],(.16,.05,.10)))
    K_=[b_+Z*(r*1.9)+Y*(-.0010*s) for b_ in B]; e.trazos.append((K_[int(m_*.44):int(m_*.70)],[.0002*s,.0013*s,.0002*s],(.80,.78,.98)))
def parpado(e,x,y,z,rx,ry,rz,mat='sombra',lados=(-1,1),cae=.98):
  """Párpado caído a media asta, con sombra de ojos."""
  g=e.grupo(); O=e.q(0,0,0); R=np.array([u(e.q(1,0,0)-O),u(e.q(0,1,0)-O),u(e.q(0,0,1)-O)]); s=e.sh
  for a in lados: e.elip(e.q(x*a,y,z),V(rx,ry,rz)*s,R,mat,g)
  for a in lados: e.elip(e.q(x*a,y-ry*cae,z+rz*.55),V(rx*1.05,ry*.80,rz*1.1)*s,R,None,g,op=1,k=.001)
def aros(e,C,r,mat='metal',w=.0036): g=e.grupo(); e.tubo([C+V(math.cos(t),math.sin(t),.25*math.cos(t))*r-V(0,r,0) for t in np.linspace(0,6.28,13)],[w]*2,mat,g,k=0)
def corte_ojo(e):
  """Corte que baja de la ceja al pómulo por encima del ojo cercano."""
  O=e.q(0,0,0); Y=e.q(0,1,0)-O; X=e.q(1,0,0)-O; Z=e.q(0,0,1)-O; P=curva([e.q(.028,.100,.09),e.q(.040,.060,.10),e.q(.049,.020,.10),e.q(.057,-.022,.09),e.q(.066,-.070,.08)],16); g0=[]
  for A,B in zip(P[:-1],P[1:]):
    for g in e.gojos: e.elip((A+B)/2,V(.0040*e.sh*(1-.75*abs(np.linalg.norm(A-P[0])/np.linalg.norm(P[-1]-P[0])*2-1)**2),np.linalg.norm(B-A)*.75,.10),marco(B-A,Z),'corte',g,op=2,k=.0015)
def ojo_f(e,q,RT,s,a,p,iris='iris',pu=(.0072,.0092),rx=.0345,ry=.0315,mira=.004):
  """Ojo grande y almendrado: globo hundido en la cuenca, iris amplio y dos brillos."""
  if 'brillo_' not in e.info: e.mat('brillo_',(255,255,255),brillo=0.,linea=0); e.mat('delin',(20,12,16),brillo=0.,linea=0)
  o=e.grupo(); x,y,z=p; e.elip(q(x*a,y,z),V(rx,ry,.030)*s,RT,'ojo',o); xi=x+mira+(.004 if a>0 else -.002)
  e.elip(q(xi*a,y-.001,z+.028),V(.0205,.0225,.020)*s,RT,iris,o,op=2,k=.0004); e.elip(q((xi+.0008)*a,y-.001,z+.028),V(*pu,.020)*s,RT,'pupila',o,op=2,k=.0004)
  e.elip(q(xi*a-.0075,y+.0085,z+.030),V(.0052,.0062,.010)*s,RT,'brillo_',o,op=2,k=.0004); e.elip(q(xi*a+.0070,y-.0085,z+.030),V(.0026,.0030,.010)*s,RT,'brillo_',o,op=2,k=.0004)
def mirada_f(e,p,piel,sombra='sombra',rx=.0345,ry=.0315,ceja=None,sube=.010,L=.021):
  """Párpado con sombra, delineado que remata en punta, pestañas curvas y ceja fina en arco."""
  q=e.q; s=e.sh; x,y,z=p; ca=getattr(e,'cara',{}); ce=max(-.35,ca.get('ce',0.)); ce=min(.72,ce+.10) if .3<ce<.9 else ce; ct,cy,pi=ca.get('ct',0.),ca.get('cy',0.),ca.get('pi',0.); eo=ca.get('eo',1.); k_eo=0. if e.nom_=='gato' else .42; rx,ry=rx*(1+(eo-1)*k_eo),ry*(1+(eo-1)*k_eo*1.3); asi=ca.get('asi',0.); cer=ce>.95; ds=lambda a:(8. if a>0 else -12.)*asi; dy=lambda a:(.55 if a>0 else -.25)*asi; fz=cer and ca.get('tipo')=='feliz'; ap=cer and ca.get('tipo')=='apretado'; O=q(0,0,0); RT=np.array([u(q(*v)-O) for v in((1,0,0),(0,1,0),(0,0,1))]); e.gps=e.grupo(); e.trazos=getattr(e,'trazos',[])
  if not cer:
    g=e.grupo(); cae=.36-.40*ce
    for a in(-1,1): e.elip(q(x*a,y+.001,z+.001),V(rx+.0022,ry+.0022,.0318)*s,RT,sombra,g)
    for a in(-1,1): e.elip(q((x+.004)*a,y-ry*(.95-cae*.78),z+.018),V(rx*1.20,ry*1.02,.036)*s,marco(RT[1]+RT[0]*a*-.20,RT[2]),None,g,op=1,k=.001)
    if abs(ct)>5 and ce<.6:      # el párpado se inclina con la ceja
      h2=e.grupo(); t=math.radians(np.clip(ct*.62,-18,22))
      for a in(-1,1): up=RT[1]*math.cos(t)-RT[0]*a*math.sin(t); C_=q(x*a,y,z); e.elip(C_+RT[2]*.001,V(rx+.0026,ry+.0026,.0322)*s,RT,sombra,h2)
      for a in(-1,1): up=RT[1]*math.cos(t)-RT[0]*a*math.sin(t); C_=q(x*a,y,z); e.elip(C_-up*ry*(.42+.62*max(0,ce))*s+RT[2]*.018*s,V(rx*1.35,ry*1.26,.040)*s,marco(up,RT[2]),None,h2,op=1,k=.001)
    if pi>.03:
      for a in(-1,1): e.elip(q((x+.002)*a,y-ry*(1.50-.86*pi),z-.004),V(rx*1.02,ry*.62,.0285)*s,RT,'piel' if e.nom_=='ajolote' else piel,e.gc,k=.010)      # el cachete sube y entorna el ojo
  for a in(-1,1):
    if fz: P=[(x-rx*.95,y-.010,z+.020),(x-rx*.25,y+.007,z+.0315),(x+rx*.45,y+.006,z+.028),(x+rx*1.15,y-.012,z+.008)]
    elif ap: P=[(x-rx*.85,y+.012,z+.020),(x+rx*.10,y+.003,z+.031),(x+rx*.75,y-.004,z+.024),(x+rx*1.15,y-.004,z+.008)]
    elif cer: P=[(x-rx*.95,y-.006,z+.018),(x-rx*.2,y-.017,z+.0305),(x+rx*.55,y-.013,z+.026),(x+rx*1.20,y+.003,z+.008)]
    else:
      tt=math.tan(math.radians(np.clip((ct+ds(a))*.62,-18,22))); h=ry*(.74-.60*max(-.3,ce)); P=[(x-rx*1.0,y-.004,z+.014),(x-rx*.35,y+h*.92,z+.0265),(x+rx*.40,y+h+.002,z+.0235),(x+rx*1.02,y+h*.42,z+.004),(x+rx*1.42,y+h*.42+sube,z-.008)]; P=[(a_,b_-(a_-x)*tt*.62,c_) for a_,b_,c_ in P]
    TI=(.075,.045,.070); L3=lambda Pq,n=16:[q(v[0]*a,v[1],v[2]) for v in curva([V(*p_) for p_ in Pq],n)]
    e.trazos.append((L3(P,26),[.0008*s,.0026*s,.0036*s,.0034*s,.0024*s,.0002*s],TI))
    C_=curva([V(*p_) for p_ in P],24); m_=len(C_)-(1 if cer else 7); sg=-1 if cer and not fz else 1
    for t,l_ in((.30,.50),(.46,.66),(.62,.84),(.78,.98),(.95,1.10)):      # pestañas en abanico
      A=C_[int(t*m_)]; d=V(.05+1.10*t,(1.10-.60*t)*sg,.05-.30*t); d=d/np.linalg.norm(d); B=A+d*L*l_; M_=(A+B)/2+V(.0045,-.0022*sg,0); e.trazos.append((L3((A,M_,B),8),[.0019*s,.0013*s,.0001*s],TI))
    if not cer: e.trazos.append((L3([(x-rx*.35,y-ry*.98,z+.0215),(x+rx*.42,y-ry*.94,z+.016),(x+rx*.92,y-ry*.52,z+.004)],10),[.0002*s,.0010*s,.0016*s],TI))
    if ceja:
      t_=math.tan(math.radians(np.clip((ct+ds(a))*.95,-26,34))); su=(cy+dy(a))*.018-max(0,-ct)*.00022; yb=lambda x_,y_:y_+su-(x_-x-rx*.2)*t_; e.trazos.append((L3([(x-rx*.80,yb(x-rx*.80,y+ry+.014),z+.018),(x+rx*.25,yb(x+rx*.25,y+ry+.025),z+.012),(x+rx*1.15,yb(x+rx*1.15,y+ry+.010),z-.012)],14),[.0024*s,.0048*s,.0036*s,.0002*s],ceja))
def veta(e,P,ts,r,g,rad,mat='melena_b'):
  """Brillo del pelo: una pincelada larga por mechón, no puntos sueltos."""
  if mat not in e.info: return
  Q=curva(P,12*(len(P)-1)); n=len(Q)-1
  for t,l in ts: i=int(np.clip(t/(len(P)-1)*n,1,n-1)); d=Q[min(n,i+3)]-Q[max(0,i-3)]; o=u(np.float64(rad)*.4+V(.35,.35,.85)); e.elip(Q[i]+o*r*.95,V(r*.42,r*(1.1+3.2*l),r*.55),marco(d,o),mat,g,op=2,k=.0025)
def pelo_suelto(e,f,mat='melena'):
  """Pelo suelto de Lucy: corto a medio, ondulado, con volumen a la altura de la quijada y puntas que se abren sobre los hombros."""
  q=e.q; s=e.sh; r_=np.random.default_rng(11); W=f.wh; s_=f.sop; hasattr(f,'heb') and f.heb('pelo',[q(0,.05,-.10)-V(0,.32*s*i/4,0) for i in range(5)],'forma','cabw'); O=q(0,0,0); X,Y,Z=[u(q(*a)-O) for a in((1,0,0),(0,1,0),(0,0,1))]; RT=np.array([X,Y,Z])
  g=e.grupo(); e.elip(q(0,.046,-.046),V(.112,.096,.094)*s,RT,mat,g,k=.02); e.elip(q(.012,.090,.004),V(.064,.036,.066)*s,RT,mat,g,k=.02)
  # ocho mechones: cada uno son tres hebras que ondulan juntas y se separan en la punta
  N=24; G_=[e.grupo() for _ in range(8)]; [suelta(e,k_,q(0,.10,-.02),.40*s,.8) for k_ in G_]
  for i in range(N):
    a=-1.62+3.24*i/(N-1); sg=1 if a>0 else -1; ab=abs(a)/1.62; j=i//3; h=i%3-1; L=.275+.045*r_.random()-.055*ab*ab; ph=j*1.9+h*.25
    B=q(.020*sg+.030*a,.114-.010*ab,-.016-.030*(1-ab)); C=q(.120*math.sin(a),.056-.022*ab,-.034-.092*math.cos(a)); rad=W(math.sin(a),0,-math.cos(a)); tan=W(math.cos(a),0,math.sin(a)); P=[B,C]
    for k in range(1,8):
      t=k/7; ola=math.sin(ph+t*9.2); vol=.062*math.sin(math.pi*min(1.,t*.90))**.8; P.append(C-V(0,L*t,0)+rad*(vol*s*.9+.036*ola*(.45+.55*t)+(.040 if k==7 else 0))+tan*(.034*math.cos(ph+t*9.2)*(.35+.65*t)+.012*h*(1+t))+s_(.15+.65*t))
    e.tubo(curva(P,34),[.022*s,.030*s,.029*s,.027*s,.025*s,.022*s,.017*s,.0030*s],mat,G_[j],k=.014); veta(e,P,((1.55,.50),(5.0,.34)),.027*s,G_[j],rad)
  # copete de lado: tres ondas que cruzan la frente y dejan ver los lentes
  for i in range(6):
    t=i/5; B=q(-.050+.040*t,.120-.004*t,.026); M_=q(-.030+.074*t,.120-.014*t,.088-.012*t); T1=q(.012+.082*t,.088-.018*t,.112-.040*t); T=q(.034+.086*t,.060-.040*t+.010*math.sin(i*2.),.106-.062*t); e.tubo(curva([B,M_,T1,T],12),[.018*s,.021*s,.017*s,.0028*s],mat,e.grupo(),k=.012)
  # mechones ondulados que enmarcan la cara
  for sg in(1,-1):
    for k_ in(0,1):
      B=q(.064*sg,.102,.030-.03*k_); C=q((.114+.006*k_)*sg,.030,.048-.04*k_); L=.150+.030*k_; P=[B,C]+[C+W((.030*math.sin(1.2+t*7.4+k_)+.008)*sg,-L*t,.022*math.cos(t*7.4+k_))+s_(.1+.3*t) for t in(.2,.4,.6,.8,1.)]
      e.tubo(curva(P,20),[.013*s,.019*s,.020*s,.018*s,.014*s,.0028*s],mat,e.grupo(),k=.012)
def lentes(e,mat='lente'):
  """Lentes de armazón rojo: dos aros en almendra, puente y patas que se meten en el pelo."""
  q=e.q; s=e.sh; g=e.grupo(); e.glen=g
  for sg in(-1,1):
    P=[]
    for t in np.linspace(0,2*math.pi,25): c,n=math.cos(t),math.sin(t); rx=.0395*abs(c)**.80*(1 if c>0 else -1); ry=.0355*abs(n)**.82*(1 if n>0 else -1); x=.0505+rx; y=.0135+ry+.10*(rx if n>0 else rx*.35); P.append(q(x*sg,y,.1265-.46*max(0,x-.050)-4.2*max(0,x-.066)**1.6))
    e.tubo(P,[.0050*s]*2,mat,g,k=.002); e.tubo(curva([q(.086*sg,.031,.100),q(.106*sg,.034,.058),q(.108*sg,.036,.0)],8),[.0050*s,.0044*s],mat,g,k=.003)
  e.tubo(curva([q(-.013,.022,.1275),q(0,.029,.133),q(.013,.022,.1275)],6),[.0050*s]*2,mat,g,k=.002)
def rudo_gato(e,f):
  e.gojos=sorted({int(p[1]) for p in e.p if e.gc<=p[1]<=e.gc+22 and p[3]==e.info['negro']}); e.mat('lente',(26,20,226),brillo=1.); e.mat('melena',(58,26,34),fur=.9,largo=1.7,brillo=.85) if 0 else None
  limpia(e,'diente','boca','cicatriz'); q=e.q; pelo_suelto(e,f); g_=e.g
  mirada_f(e,(.0455,.010,.0785),'negro',ceja=(.10,.06,.08),rx=.0365,ry=.0335); e.gojos+=list(range(g_+1,e.g+1))
  corte_ojo(e)
  labios(e,[(-.0225,-.0600,.1050),(-.0075,-.0602,.1190),(0,-.0622,.1200),(.0075,-.0602,.1190),(.0235,-.0590,.1040)],[(-.0190,-.0622,.1060),(0,-.0705,.1160),(.0200,-.0612,.1050)],.0044*e.sh); aros(e,q(.105,.020,.012),.024)
  lentes(e)
  for i in range(3): aros(e,q(.112+.012*i,.110+.030*i,.004),.009,w=.0026)
  for A in(f.An,): d=A[1]-A[0]; anillo(e,A[0]+d*.55,d,.060,.009,'metal')
def rudo_caballo(e,f):
  limpia(e,'diente','boca','cicatriz'); q=e.q; X,Y,Z=f.Rc.T; mirada_f(e,(.0480,.0225,.0660),'bayo',ceja=(.13,.09,.10))
  labios(e,[(-.0270,-.0730,.1460),(-.0090,-.0765,.1800),(0,-.0790,.1835),(.0090,-.0765,.1800),(.0285,-.0720,.1440)],[(-.0235,-.0755,.1480),(0,-.0880,.1755),(.0250,-.0745,.1460)],.0055*e.sh)
  sh_=e.sh; tr_=lambda f:(lambda X,Y,Z:[f.H+f.Rh@V(.055,-.02,-.075)*sh_,f.H+f.Rh@V(.115,-.13,-.055)*sh_,f.An[0]+X*-.03+Y*.05+Z*.10,f.Ch+X*.16+Y*.02+Z*.17,f.Ch+X*.145+Y*-.13+Z*.165])(*f.Rc.T); Pt=tr_(f)
  if hasattr(f,'heb'): Pt=f.heb('tren',Pt,'forma',('fn',tr_)); Pt=[p-Z*min(0,np.dot(p-q0,Z)) for p,q0 in zip(Pt,tr_(f))]
  P=curva(Pt,15); n=len(P)
  for i in range(n-1): t=i/n; d=P[i+1]-P[i]; [e.elip((P[i]+P[i+1])/2+marco(d,CAM)[0]*.013*sg,V(.021*(1-.35*t),np.linalg.norm(d)*.80,.021*(1-.35*t)),marco(d+marco(d,CAM)[0]*.018*sg*(1 if i%2 else -1),CAM),'crin',e.grupo()) for sg in(-1,1)]
  for i in(5,n-3): anillo(e,P[i],P[i+1]-P[i-1],.030-.006*(i>6),.010,'metal')
  d=P[-1]-P[-2]; e.tubo([P[-1],P[-1]+u(d)*.05,P[-1]+u(d)*.10],[.017,.020,.002],'crin',e.grupo())
  aros(e,q(.066,.112,.0),.026); d=f.An[1]-f.An[0]; anillo(e,f.An[0]+d*.52,d,.064,.010,'metal'); anillo(e,f.An[0]+d*.60,d,.063,.005,'metal')
  # flor de tela en la crin
  C=q(.078,.085,.030); [e.elip(C+(e.q(math.cos(t)*.0,math.sin(t)*.020,math.cos(t)*.020)-e.q(0,0,0)),V(.013,.017,.008),marco(V(math.cos(t),math.sin(t),.1),CAM),'chaqueta',e.grupo()) for t in np.linspace(0,6.28,6)[:-1]]; e.elip(C+CAM*.008,V(.009,.009,.008),np.eye(3),'boton',e.grupo())
def rudo_ajolote(e,f):
  limpia(e,'diente','boca','cicatriz'); q=e.q; X,Y,Z=f.Rc.T; w=f.an; O=np.array([p for p in e.p])
  ids=e.info['labio']; e.p=[p for p in e.p if p[3]!=ids]
  labios(e,[(-.0320,-.0505,.0955),(-.0095,-.0525,.1165),(0,-.0555,.1185),(.0095,-.0525,.1165),(.0330,-.0490,.0940)],[(-.0275,-.0535,.0990),(0,-.0670,.1130),(.0285,-.0520,.0975)],.0056*e.sh)
  for s in(-1,1): banda(e,curva([f.Ch+X*.078*s*w+Y*.020+Z*.112,f.Ch+X*.082*s*w+Y*.080+Z*.116,f.Ch+X*.085*s*w+Y*.13+Z*.094,f.Ch+X*.090*s*w+Y*.185+Z*.035,f.Ch+X*.090*s*w+Y*.175+Z*-.05],12),.026,.010,Z,'malla',f.gs,k=.012)
  mirada_f(e,(.0500,.0145,.0760),'mascara')
  for A in(f.An,f.Af): d=A[2]-A[1]; anillo(e,A[1]+d*.96,d,.043,.006,'borde')
  C=q(.118,-.030,.020); aros(e,C,.018)
def rudo_mono(e,f):
  q=e.q; X,Y,Z=f.Rc.T; mordida(e,q(.112,.036,.02),.012);  limpio_(e,e.gc,q(.03,-.085,.12),.014,sem=1)
  for i,A in enumerate((f.An,f.Af)):
    d=A[2]-A[1]; C=A[1]+d*.72; anillo(e,C,d,.055,.020,'hierro'); limpio_(e,e.gm[i],A[3]+CAM*.03,.036,sem=i+2,hondo=.06); cadena(e,(f.heb if hasattr(f,'heb') else (lambda n,P,*a,**k:P))('cad.%d'%i,[C+V(0,-.050,.055),C+V(.014,-.11,.06),C+V(-.004,-.18-.03*i,.05)],'libre',('an','af')[i],n=5))
  for L,s in((f.Ln,2),(f.Lf,5)): rotos(e,e.gpa,*L[:3],.118,s,4)
def rudo_pulpo(e,f):
  q=e.q; X,Y,Z=f.Rc.T; pass
  for g,s,C in((f.gs,3,f.Ch-Y*.10+Z*.15+X*.10),(f.gp,5,f.Lf[1]+V(-.03,.12,.12)),(f.gs,6,f.Ch+Y*.02+Z*.16-X*.06)): limpio_(e,g,C,.045,sem=s,hondo=.08)
  for i,A in enumerate((f.An,f.Af)): limpio_(e,e.gm[i],A[3]+CAM*.03,.032,sem=i+1,hondo=.06)
  for L,s in((f.Ln,2),(f.Lf,7)): rotos(e,f.gp,*L[:3],.128,s,4)
  for g,A,s in((f.gma[0],f.An,1),(f.gma[1],f.Af,2)): [limpio_(e,g,A[0]+(A[1]-A[0])*t+CAM*.10,V(1,.4*(-1)**k,0),CAM,.10,.011) for k,t in enumerate((.35,.70))]
  # garfio y grillete en un tentáculo, púas en el bastón
  P=f.garfio; d=u(P[1]-P[0]); C=P[1]; d=u(V(d[0],max(d[1],(.022-C[1])/.115),d[2])); anillo(e,C-d*.02,d,.024,.022,'hierro'); l=u(np.cross(d,CAM)); l=-l if C[1]+d[1]*.095+l[1]*.095<.02 and l[1]<0 else l; g=e.grupo(); e.tubo(curva([C,C+d*.07,C+d*.115+l*.035,C+d*.095+l*.085,C+d*.045+l*.095],16),[.011,.011,.010,.0015],'hierro',g,k=0)
  pass
def mas_rudo(n,e,f):
  """Los hombres llevan pocas cicatrices y siempre las mismas: la sangre la pone la pelea."""
  for a in(-1,1): e.elip(e.q(.050*a,.018,.080),V(.036,.026,.060)*e.sh,np.array([u(e.q(1,0,0)-e.q(0,0,0)),u(e.q(0,1,0)-e.q(0,0,0)),u(e.q(0,0,1)-e.q(0,0,0))]),'ojera',e.gc,op=2,k=.012) if n in('perro',) else None
def _con(n,fn):
  def g(): e,f=fn(); globals()['rudo_'+n](e,f); f.fem or mas_rudo(n,e,f); return e,f
  return g
for _n in 'gato cuervo panda caballo perro oso mono tigre ajolote pulpo'.split(): globals()[_n]=_con(_n,globals()[_n])
