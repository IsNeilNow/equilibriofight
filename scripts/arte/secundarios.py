"""Los que no pelean: maestros, familias, vecinos, cobradores y gente de fondo. Se esculpen con el mismo motor de los once —mismas líneas, misma luz—
pero con su propio cuerpo, sus colores y sus cosas: sombreros, barbas, lentes, mandiles, cuernos, orejas.
python3 scripts/arte/secundarios.py hoja [ids…]   una hoja para verlos        python3 scripts/arte/secundarios.py caras   sus retratos del diálogo"""
import os,sys,math,hashlib,numpy as np,cv2
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,f'{AQUI}/luchadores']
import mundos_figuras as MF, vivos as Vv, coreo as K, extras as X, colores as Co, figuras as Fi
from anat import V,u,marco,curva
CAJON=os.environ.get('SECUNDARIOS','/tmp/mundos/s'); os.makedirs(CAJON,exist_ok=True)
bgr=lambda h:(int(h[5:7],16),int(h[3:5],16),int(h[1:3],16))
# ───────── cosas que se ponen ─────────
class Cab:
  """La cabeza como lugar: x al lado de la cámara, y arriba, z al frente, en tamaños de cabeza."""
  def __init__(s,e,f,n): s.e,s.f,s.n=e,f,n; s.s=Vv.CABEZA[n]; s.R=f.Rh; s.H=f.H
  def __call__(s,x,y,z): return s.H+s.R@V(x,y,z)*s.s
  def mat(s,c,**k):
    nom='x'+c[1:]+str(k.get('fur',0)); 
    if nom not in s.e.info: s.e.mat(nom,bgr(c),**k)
    return nom
def pelo_(c,largo=.8): return dict(fur=1.1,largo=largo,brillo=.18)
def sombrero_paja(c='#d8b060',cinta='#a8382c',ala=.25,alto=.10,y=.125,ang=-8):
  def f(h):
    e=h.e; g=e.grupo(); a=math.radians(ang); up=h.R@V(0,math.cos(a),math.sin(a)); R=marco(up,h.R[:,2]); m=h.mat(c,brillo=.1); C=h(0,y,-.01); e.copa(C,ala*h.s,.012*h.s,ala*.97*h.s,R,m,g,red=.008); e.copa(C+up*alto*.5*h.s,.125*h.s,alto*.55*h.s,.100*h.s,R,m,g,red=.02); g2=e.grupo(); e.copa(C+up*.030*h.s,.130*h.s,.020*h.s,.127*h.s,R,h.mat(cinta),g2)
  return f
def sombrero(c='#2a2630',cinta='#8a2028',ala=.19,alto=.15,y=.12,ang=-6): return sombrero_paja(c,cinta,ala,alto,y,ang)
def gorra(c,y=.105,visera=True):
  def f(h):
    e=h.e; g=e.grupo(); m=h.mat(c); e.elip(h(0,y,-.005),V(.128,.075,.135)*h.s,h.R.T,m,g); 
    if visera: e.elip(h(0,y-.005,.135),V(.095,.012,.075)*h.s,h.R.T,m,g,k=.01)
  return f
def panoleta(c,c2=None,y=.07):
  """Pañoleta amarrada bajo la barbilla."""
  def f(h):
    e=h.e; g=e.grupo(); m=h.mat(c); e.elip(h(0,y+.01,-.035),V(.145,.125,.135)*h.s,h.R.T,m,g); e.tubo([h(-.135,.03,.0),h(-.115,-.075,.045),h(0,-.135,.05),h(.115,-.075,.045),h(.135,.03,.0)],[.028*h.s]*2,m,g,k=.02)
    g=e.grupo(); [e.cono(h(0,-.14,.07),h(.055*s,-.21,.09),.020*h.s,.030*h.s,m,g) for s in(-1,1)]
    if c2: m2=h.mat(c2); g3=e.grupo(); [e.elip(h(math.sin(a)*.118,y+.06+math.cos(a*2)*.02,.03+math.cos(a)*.075),V(.014,.014,.010)*h.s,h.R.T,m2,g3) for a in np.linspace(-1.5,1.5,7)]
  return f
def barba(c,largo=.20,ancho=.055,y=-.085,z=.11):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c)); e.tubo([h(0,y,z),h(0,y-largo*.45,z+.015),h(0,y-largo,z-.01)],[ancho*h.s,ancho*.8*h.s,.008*h.s],m,g,k=.03); [e.cono(h(.045*s,y+.01,z-.02),h(.05*s,y-largo*.5,z-.02),.030*h.s,.008*h.s,m,g,k=.03) for s in(-1,1)]
  return f
def bigote(c,y=-.035,z=.19,l=.10):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c)); [e.tubo([h(.012*s,y,z),h(.055*s,y-.012,z-.015),h(l*s,y-.055,z-.055)],[.018*h.s,.016*h.s,.004*h.s],m,g,k=.01) for s in(-1,1)]
  return f
def cejas(c,y=.075,z=.10,l=.055,grosor=.016,cae=-.02):
  def f(h): e=h.e; m=h.mat(c,**pelo_(c)); [e.tubo([h(.018*s,y,z+.012),h((.018+l*.6)*s,y+.012,z),h((.018+l)*s,y+cae,z-.03)],[grosor*h.s,grosor*h.s,.005*h.s],m,e.grupo(),k=.01) for s in(-1,1)]
  return f
def chongo(c,y=.16,z=-.05,r=.065,palito=None):
  def f(h):
    e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c,.5)); e.elip(h(0,y,z),V(r,r*.9,r)*h.s,h.R.T,m,g); e.elip(h(0,.085,-.03),V(.118,.075,.115)*h.s,h.R.T,m,g,k=.03)
    if palito: e.cono(h(-.13,y-.01,z-.01),h(.13,y+.05,z+.02),.008*h.s,.008*h.s,h.mat(palito),e.grupo())
  return f
def melena(c,r=.19,n=13):
  """Melena de león."""
  def f(h):
    e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c,1.3))
    for a in np.linspace(0,6.283,n,endpoint=False): e.cono(h(math.sin(a)*.10,.01+math.cos(a)*.10,-.04),h(math.sin(a)*r,.0+math.cos(a)*r*1.02,-.085),.062*h.s,.016*h.s,m,g,k=.03)
  return f
def orejas(c,den='#e8a8a8',tipo='punta',y=.12,x=.075,l=.13,an=.045,z=-.01,abre=.25):
  def f(h):
    e=h.e; m=h.mat(c,**pelo_(c,.4)); d=h.mat(den)
    for s in(-1,1):
      g=e.grupo(); b=h(x*s,y,z); p=h((x+abre*l)*s,y+l,z-.01)
      if tipo=='redonda': e.elip((b+p)/2,V(an,an,an*.45)*h.s,h.R.T,m,g); e.elip((b+p)/2+h.R[:,2]*an*.30*h.s,V(an*.68,an*.68,an*.30)*h.s,h.R.T,d,e.grupo())
      elif tipo=='larga': e.tubo([b,h((x+abre*l*.4)*s,y+l*.55,z),p],[an*.8*h.s,an*h.s,an*.25*h.s],m,g,k=.02); e.tubo([b+h.R[:,2]*.02*h.s,h((x+abre*l*.4)*s,y+l*.55,z+.026),p+h.R[:,2]*.008*h.s],[an*.4*h.s,an*.55*h.s,an*.1*h.s],d,e.grupo(),k=.01)
      elif tipo=='caida': e.tubo([b,h((x+.06)*s,y-.01,z),h((x+.075)*s,y-l,z+.02)],[an*h.s,an*1.05*h.s,an*.5*h.s],m,g,k=.02)
      else: e.cono(b,p,an*h.s,.006*h.s,m,g); e.cono(b+h.R[:,2]*.018*h.s,p-(p-b)*.22+h.R[:,2]*.014*h.s,an*.6*h.s,.004*h.s,d,e.grupo())
  return f
def cuernos(c='#e8d8b0',tipo='toro',y=.11,x=.06,l=.16,z=.0):
  def f(h):
    e=h.e; m=h.mat(c,brillo=.4)
    for s in(-1,1):
      P=dict(toro=[(x,y,z),(x+l*.7,y+.02,z+.01),(x+l*.95,y+l*.75,z+.03)],chivo=[(x*.6,y+.01,z),(x*.9,y+l*.8,z-.06),(x*1.6,y+l*1.05,z-.17)],carnero=[(x*.9,y,z),(x+.10,y+.03,z-.08),(x+.14,y-.07,z-.09),(x+.13,y-.10,z+.03),(x+.10,y-.03,z+.07)],venado=[(x*.7,y,z),(x+.05,y+l*.7,z-.03),(x+.03,y+l*1.4,z)])[tipo]
      P=[h(a*s,b,c_) for a,b,c_ in P]; e.tubo(curva(P,12),[.030*h.s,.022*h.s,.006*h.s],m,e.grupo(),k=.01)
      if tipo=='venado': Q=curva(P,12); g=e.g; e.cono(Q[5],Q[5]+h.R@V(.09*s,.06,.04)*h.s,.014*h.s,.004*h.s,m,g); e.cono(Q[9],Q[9]+h.R@V(.07*s,.06,-.03)*h.s,.012*h.s,.004*h.s,m,g)
  return f
def lentes(c='#c8a040',r=.040,x=.046,y=.035,z=.135,vidrio=False):
  def f(h):
    e=h.e; m=h.mat(c,brillo=.9); g=e.grupo()
    for s in(-1,1): e.tubo([h(x*s+math.cos(t)*r,y+math.sin(t)*r,z) for t in np.linspace(0,6.283,15)],[.0045*h.s]*2,m,g,k=0); e.cono(h((x+r)*s,y,z),h(.125*s,y+.01,-.01),.004*h.s,.004*h.s,m,g,k=0)
    e.cono(h(-x+r,y+.005,z),h(x-r,y+.005,z),.0045*h.s,.0045*h.s,m,g,k=0)
  return f
def cresta(c='#d8281c'):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,brillo=.3); [e.elip(h(0,.135+.035*math.sin(i*.8+.4),.075-i*.042),V(.014,.045,.030)*h.s,h.R.T,m,g,k=.02) for i in range(5)]
  return f
def lentes_gata(c='#c8a040',rx=.0405,ry=.0390,x=.0490,y=.0110):
  """Redondos y a la medida de una cara de gato: cada aro rodea su ojo y se curva con la cara, como los de Lucy (figuras.lentes)."""
  hondo=lambda x_:.1265-.46*max(0,x_-.050)-4.2*max(0,x_-.066)**1.6
  def f(h):
    e=h.e; m=h.mat(c,brillo=.9); g=e.grupo(); w=.0046*h.s
    for s in(-1,1):
      e.tubo([h((x+math.cos(t)*rx)*s,y+math.sin(t)*ry,hondo(x+math.cos(t)*rx)) for t in np.linspace(0,6.283,29)],[w]*2,m,g,k=.002)
      e.tubo(curva([h((x+rx-.002)*s,y+.012,hondo(x+rx)),h(.106*s,y+.020,.056),h(.108*s,y+.024,.0)],8),[w,w*.9],m,g,k=.003)
    e.tubo(curva([h(-x+rx,y+.008,.1275),h(0,y+.015,.133),h(x-rx,y+.008,.1275)],6),[w]*2,m,g,k=.002)
  return f
def moño_flor(c='#ff8ab0',cc='#ffe070',x=.10,y=.11,z=.05,r=.030):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c); C=h(x,y,z); [e.elip(C+h.R@V(.3*math.cos(a),math.sin(a),-math.cos(a)*.6)*r*1.1*h.s,V(r*.8,r*.8,r*.5)*h.s,h.R.T,m,g) for a in np.linspace(0,6.283,5,endpoint=False)]; e.elip(C+h.R@V(.5,0,.5)*r*.5*h.s,V(r*.6,r*.6,r*.6)*h.s,h.R.T,h.mat(cc),e.grupo())
  return f
def arrugas(c='#00000000'): return lambda h:None
# ───────── en el cuerpo ─────────
def bufanda(c,c2=None,cola=True):
  def f(h):
    e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; m=h.mat(c); g=e.grupo(); r=.115*f_.an**.6; C=f_.N1+Y*.01; e.tubo([C+X_*math.cos(t)*r+Z*math.sin(t)*r*.95+Y*(.012*math.sin(t*2)) for t in np.linspace(0,6.283,17)],[.042]*2,m,g,k=.02)
    if cola: P=e.off and [C+Z*r+X_*.05,C+Z*(r+.05)+X_*.07-Y*.13,C+Z*(r+.05)+X_*.06-Y*.27]; e.tubo(P,[.036,.044,.050],h.mat(c2 or c),e.grupo(),k=.02)
  return f
def rebozo(c,c2=None):
  """Rebozo o chal sobre los hombros, cruzado al frente."""
  def f(h):
    e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; m=h.mat(c); g=e.grupo(); w=f_.An[0]; z=f_.Af[0]
    e.elip(f_.Ch+Y*.10-Z*.035,V(.19*f_.an,.13,.10),f_.Rc.T,m,g,k=.04)
    for S,s in((w,1),(z,-1)): e.tubo([S+Y*.03-Z*.03,S+Y*.02+Z*.05-X_*.03*s,f_.Ch+Z*.155*f_.an**.5+X_*.03*s-Y*.02,f_.Ch+Z*.16*f_.an**.5-X_*.05*s-Y*.17],[.070,.075,.062,.040],m,g,k=.05)
    if c2: m2=h.mat(c2); g=e.grupo(); [e.tubo([S+Y*.0+Z*.11-X_*.05*s,f_.Ch+Z*.200*f_.an**.5+X_*.03*s-Y*.05],[.009]*2,m2,g,k=0) for S,s in((w,1),(z,-1))]
  return f
def mandil(c='#f0e6d0',borde='#c04030'):
  def f(h):
    e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; ax,ay,az=f_.Rp.T; m=h.mat(c); g=e.grupo(); an=f_.an
    e.elip(f_.Ch-Y*.05+Z*.075*an,V(.105*an,.155,.060),f_.Rc.T,m,g,k=.02); M=(f_.Ln[1]+f_.Lf[1])/2; A=f_.Pe+az*.085*an; d=M-f_.Pe
    e.elip(A+ay*.02,V(.155*an,.12,.060),f_.Rp.T,m,g,k=.04); e.elip(A+d*.55+az*.055,V(.150*an,.20,.040),marco(-d,az),m,g,k=.04)
    g=e.grupo(); e.tubo([f_.Pe+ax*math.cos(t)*.155*an+az*math.sin(t)*.150*an+ay*.075 for t in np.linspace(0,6.283,17)],[.014]*2,h.mat(borde),g,k=0)
  return f
def falda(c,c2=None,largo=.95,w=.10,abajo=.10):
  """Falda o túnica: va de una pierna a la otra a cada altura, así sigue cualquier postura sin que nada se asome. `largo` 1 = hasta el tobillo."""
  def f(h):
    e,f_=h.e,h.f; ax,ay,az=f_.Rp.T; m=h.mat(c); g=e.grupo(); A=[np.float64(p) for p in f_.Ln[:3]]; B=[np.float64(p) for p in f_.Lf[:3]]; an=f_.an
    def en(P,t): t*=2; i=min(1,int(t)); return P[i]+(P[i+1]-P[i])*(t-i)
    e.elip(f_.Pe+ay*.02,V(.165*an,.12,.140*an**.7),f_.Rp.T,m,g,k=.05)
    N=9; u0=None
    for i in range(N):
      t=largo*(i+.4)/(N-.6); a,b=en(A,t),en(B,t); C=(a+b)/2; d=a-b; L=np.linalg.norm(d); x=d/L if L>.03 else ax; dn=en(A,min(1,t+.08))+en(B,min(1,t+.08))-en(A,max(0,t-.08))-en(B,max(0,t-.08)); dn=dn/(np.linalg.norm(dn)+1e-6); y=-(dn-x*(dn@x)); y/=np.linalg.norm(y)+1e-6; z=np.cross(x,y); R=np.stack([x,y,z]); r=(w*an**.5*f_.m**.35)*(1-t/largo)+abajo*t/largo; paso=(np.linalg.norm(A[1]-A[0])+np.linalg.norm(A[2]-A[1]))*largo/N
      e.elip(C,V(L/2+r,paso*1.15,max(.085,r*1.12)),R,m,g,k=.05,fold=.008,fq=15); u0=(C,L/2+r,R,paso,r)
    if c2: C,l,R,paso,r=u0; g=e.grupo(); e.elip(C-R[1]*paso*.62,V(l*1.04,paso*.34,max(.088,r*1.16)*1.03),R,h.mat(c2),g)
  f.tela=c; return f
def saco(c,camisa='#f0e8d8',corbata=None,solapa=None,largo=.16):
  """Saco abierto: cuerpo, mangas y solapas."""
  def f(h):
    e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; m=h.mat(c); g=e.grupo(); an=f_.an
    e.elip(f_.Ch+Y*.03,V(.175*an,.175,.135*an**.6),f_.Rc.T,m,g,k=.03,fold=.006); C,R=f_.F(.35); e.elip(C,V(.155*an,.16,.130*an**.6),R.T,m,g,k=.05,fold=.006); e.elip(f_.Pe-f_.Rp[:,1]*(largo-.10),V(.190*an,.14,.170*an**.6),f_.Rp.T,m,g,k=.05,fold=.008)
    for A in(f_.An,f_.Af): gm=e.grupo(); e.tubo([A[0],A[1],A[2]-(A[2]-A[1])*.10],[.078*f_.m**.6,.064*f_.m**.6,.056*f_.m**.6],m,gm,k=.03,fold=.008,fq=20)
    g=e.grupo(); mc=h.mat(camisa); zz=.135*an**.6; e.elip(f_.Ch+Z*(zz-.012)-Y*.01,V(.060*an,.16,.030),f_.Rc.T,mc,g)
    if corbata: g=e.grupo(); mk=h.mat(corbata); e.cono(f_.Ch+Z*(zz+.022)+Y*.13,f_.Ch+Z*(zz+.026)-Y*.10,.014,.030,mk,g)
    g=e.grupo(); ms=h.mat(solapa or c); [e.tubo([f_.Ch+X_*.075*an*s+Y*.17+Z*(zz-.035),f_.Ch+X_*.060*an*s+Y*.06+Z*(zz+.012),f_.Ch+X_*.030*s-Y*.10+Z*(zz+.022)],[.026,.032,.012],ms,g,k=.01) for s in(-1,1)]
  return f
def moño(c='#c01828',x=.0):
  def f(h): e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; g=e.grupo(); m=h.mat(c); C=f_.Ch+Y*.155+Z*.150*f_.an**.6; [e.cono(C,C+X_*.06*s,.010,.034,m,g) for s in(-1,1)]; e.elip(C+Z*.01,V(.016,.018,.014),f_.Rc.T,m,g)
  return f
def caparazon(c='#5a6a38',c2='#c8b070'):
  def f(h): e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; g=e.grupo(); m=h.mat(c); C=f_.Ch*.62+f_.Pe*.38-Z*.11; e.elip(C,V(.235*f_.an**.6,.30,.15),f_.Rc.T,m,g); [e.elip(C-Z*.125+X_*x+Y*y,V(.062,.068,.030),f_.Rc.T,h.mat('#73854a'),e.grupo()) for x,y in((0,.0),(.10,.08),(-.10,.08),(.10,-.09),(-.10,-.09),(0,.16),(0,-.16))]
  return f
def baston(c='#6a3c22',alto=.92):
  def f(h): e,f_=h.e,h.f; P=f_.An[3]; g=e.grupo(); m=h.mat(c,brillo=.3); e.cono(V(P[0],.01,P[2])+f_.W[:,2]*.03,P+V(0,.05,0),.013,.016,m,g); e.tubo([P+V(0,.05,0),P+V(0,.09,0)+f_.W[:,2]*.03,P+V(0,.08,0)+f_.W[:,2]*.085],[.016]*2,m,g,k=.01)
  return f
def micro(c='#2a2630'):
  def f(h): e,f_=h.e,h.f; P=f_.An[3]; d=u(f_.An[3]-f_.An[2]); up=u(V(0,1,0)+d*.1); g=e.grupo(); e.cono(P-up*.05,P+up*.10,.013,.018,h.mat(c),g); e.elip(P+up*.13,V(.036,.040,.036),np.eye(3),h.mat('#b8bcc8',brillo=.9),e.grupo())
  return f
def casco(c='#5a6448'):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,brillo=.2); e.elip(h(0,.085,-.01),V(.152,.095,.158)*h.s,h.R.T,m,g); e.copa(h(0,.062,.0),.172*h.s,.010*h.s,.158*h.s,marco(h.R[:,1],h.R[:,2]),m,g,k=.01)
  return f
def chaleco(c='#5a6448',bolsas='#46503a'):
  def f(h):
    e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; m=h.mat(c); g=e.grupo(); an=f_.an; e.elip(f_.Ch+Y*.01,V(.158*an,.165,.130*an**.6),f_.Rc.T,m,g,k=.02,fold=.005); C,R=f_.F(.45); e.elip(C,V(.145*an,.14,.125*an**.6),R.T,m,g,k=.04,fold=.005)
    mb=h.mat(bolsas); [e.caja(f_.Ch+X_*x*an-Y*y+Z*.130*an**.6,V(.034,.036,.020),f_.Rc.T,mb,e.grupo()) for x in(-.065,.065) for y in(.02,.13)]
  return f
def kimono(c,c2='#f0e8d8',cinto='#c04030'):
  """Cuerpo y mangas anchas, con el cuello cruzado."""
  def f(h):
    saco(c,camisa=c2,largo=.20)(h); e,f_=h.e,h.f; ax,ay,az=f_.Rp.T; g=e.grupo(); m=h.mat(cinto); e.copa(f_.Pe+ay*.11,.172*f_.an,.040,.168*f_.an,marco(ay,az),m,g,red=.01)
    for A in(f_.An,f_.Af): d=A[2]-A[1]; g=e.grupo(); e.cono(A[1]+d*.1,A[2]-d*.06,.070*f_.m**.5,.100*f_.m**.5,h.mat(c),g,k=.02,fold=.010)
  return f
def hocico(c,l=.055,w=.060,y=-.045,z=.13,nariz='#2a1a20',cerdo=False):
  def f(h):
    e=h.e; g=e.grupo(); m=h.mat(c); e.elip(h(0,y,z),V(w,w*.72,l)*h.s,h.R.T,m,g,k=.03)
    if cerdo: e.elip(h(0,y+.012,z+l*.9),V(w*.72,w*.56,.016)*h.s,h.R.T,h.mat('#d87a7a'),e.grupo()); [e.elip(h(.022*s_,y+.012,z+l*.9+.012),V(.008,.012,.008)*h.s,h.R.T,h.mat('#5a2430'),e.grupo()) for s_ in(-1,1)]
    else: e.elip(h(0,y+.030,z+l*.86),V(.024,.017,.016)*h.s,h.R.T,h.mat(nariz,brillo=.7),e.grupo())
  return f
def lana(c='#f4efe6',n=11):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c,.5)); [e.elip(h(math.cos(a)*.10*(1 if i%2 else .6),.085+.05*math.sin(i*1.7),math.sin(a)*.10-.02),V(.055,.050,.055)*h.s,h.R.T,m,g,k=.01) for i,a in enumerate(np.linspace(0,6.283,n,endpoint=False))]; e.elip(h(0,.15,-.01),V(.07,.05,.07)*h.s,h.R.T,m,g,k=.01)
  return f
def fleco_(c,y=.10):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c,.7)); [e.tubo([h(x,y+.03,.03),h(x*1.15,y,.10),h(x*1.3,y-.045,.115)],[.034*h.s,.028*h.s,.008*h.s],m,g,k=.02) for x in(-.07,-.03,.015,.06)]
  return f
def trenzas(c,lazo='#c8304a',l=.30):
  def f(h):
    e=h.e; m=h.mat(c,**pelo_(c,.5))
    for s_ in(-1,1): g=e.grupo(); [e.elip(h(.115*s_+.01*s_*i,-.02-i*l/6,-.02+.006*i),V(.032-.002*i,.034,.030-.002*i)*h.s,h.R.T,m,g,k=.006) for i in range(6)]; e.elip(h(.175*s_,-.02-l,.01),V(.030,.018,.022)*h.s,h.R.T,h.mat(lazo),e.grupo())
  return f
def cabellera(c,l=.34):
  '''Pelo largo por la espalda.'''
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,**pelo_(c,1.)); e.elip(h(0,.07,-.035),V(.130,.095,.120)*h.s,h.R.T,m,g,k=.03); [e.tubo([h(x,.06,-.09),h(x*1.25,-.08,-.12),h(x*1.3,-.08-l*.6,-.12),h(x*1.1,-.08-l,-.10)],[.05*h.s,.05*h.s,.04*h.s,.01*h.s],m,g,k=.03) for x in(-.09,-.045,0,.045,.09)]
  return f
def branquias(c='#c4227a',l=.15):
  def f(h):
    e=h.e; m=h.mat(c)
    for s_ in(-1,1):
      for i,a in enumerate((.75,.25,-.20)): g=e.grupo(); b0=h(.10*s_,.03+.04*(1-i),-.02); d=h.R@V(s_*math.cos(a),math.sin(a),-.15); e.cono(b0,b0+d*l*h.s,.022*h.s,.010*h.s,m,g); [e.elip(b0+d*l*h.s*t+h.R@V(0,.012*q,0),V(.022,.014,.014)*h.s,h.R.T,h.mat('#f04aaa'),g,k=.01) for t in(.45,.7,.95) for q in(-1,1)]
  return f
def delantal_cuello(c='#f0e8d8'): return lambda h:None
def gorro(c='#c8402c',c2='#f4efe6',oreja=True):
  def f(h): e=h.e; g=e.grupo(); m=h.mat(c,fur=.3,largo=.3); e.elip(h(0,.10,-.01),V(.132,.105,.132)*h.s,h.R.T,m,g); e.copa(h(0,.066,0),.145*h.s,.026*h.s,.140*h.s,marco(h.R[:,1],h.R[:,2]),h.mat(c2,fur=.6,largo=.4),e.grupo(),red=.02); e.elip(h(0,.215,-.01),V(.036,.034,.036)*h.s,h.R.T,h.mat(c2,fur=.9,largo=.6),e.grupo())
  return f
def muleta(c='#8a5a34'):
  def f(h): e,f_=h.e,h.f; P=f_.Af[3]; A=f_.Af[0]-V(0,.06,0)*f_.m**.4; g=e.grupo(); m=h.mat(c,brillo=.3); B=V(A[0]*1.15,.015,A[2]+.05); e.cono(B,A,.014,.014,m,g); e.cono(A-f_.Rc[:,0]*.055,A+f_.Rc[:,0]*.055,.020,.020,m,g)
  return f
def sin_cuernos(): return None
def cinturon(c='#3a2420',hebilla='#e0b040'):
  def f(h): e,f_=h.e,h.f; ax,ay,az=f_.Rp.T; g=e.grupo(); an=f_.an; C=f_.Pe+ay*.045; e.tubo([C+ax*math.cos(t)*.150*an+az*math.sin(t)*.135*an**.8 for t in np.linspace(0,6.283,19)],[.024]*2,h.mat(c,brillo=.3),g,k=.01); hebilla and e.caja(C+az*.160*an**.8,V(.024,.020,.010),f_.Rp.T,h.mat(hebilla,brillo=.9),e.grupo())
  return f
def placa(c='#d8b040'):
  def f(h): e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; e.elip(f_.Ch+X_*.07*f_.an+Y*.05+Z*.150*f_.an**.6,V(.026,.030,.012),f_.Rc.T,h.mat(c,brillo=.9),e.grupo())
  return f
def collar(c='#e0c060',n=13):
  def f(h): e,f_=h.e,h.f; X_,Y,Z=f_.Rc.T; m=h.mat(c,brillo=.6); [e.elip(f_.N1+X_*math.sin(a)*.115*f_.an**.6+Z*(math.cos(a)*.10+.045)*f_.an**.5-Y*(.035+.055*math.cos(a)),V(.019,.019,.019),np.eye(3),m,e.grupo()) for a in np.linspace(-1.7,1.7,n)]
  return f
# ───────── quiénes son ─────────
# base: de qué cuerpo sale · m, an: masa y ancho · q: largo de huesos (niños y viejitos) · pal: colores por parte · quita: qué se le quita
S={}
# lo que lleva puesto cada peleador y no su cuerpo
ROPA=dict(gato='dobok ribete cinta muneq venda melena melena_b corte metal lente pant',caballo='chaqueta cinta ribete boton pant cuero metal',ajolote='malla borde mascara faja metal',
 perro='short franja cuero hierro cicatriz',cuervo='tela oro cuerda short cicatriz',panda='bambu hoja tunica cuerda hoja2 cuenta brazal venda nervio hoja3 flor centro cicatriz cuero hierro',
 oso='casco ribete venda cicatriz hierro',mono='pant cuerda cuerda2 venda hierro oro',tigre='tela negro oro cuero ciego',rana='mono_ soga short_ faja fleco_ papel venda cicatriz',pulpo='musgo paja cinta_r cordel gi ribete cinta madera madera2 cuerno brasa metal hierro canto')
ROPA={k:set(v.split()) for k,v in ROPA.items()}
def quien(id,base,nombre,pal=None,quita=(),deja=(),pon=(),q=1.,man=('palma','palma'),torso=None,manga=None,pierna=None,pie=None,malla=None,gordo=0.,ojos=1.,sinorejas=None,lampino=False,palo=None,**c):
  """torso='#color' · manga=('#color',largo) y pierna=('#color',largo): largo 0 a 1, de la raíz a la punta · pie='#color' del calzado."""
  S[id]=dict(base=base,nombre=nombre,pal=pal or {},quita=(ROPA[base]-set(deja.split() if isinstance(deja,str) else deja))|set(quita),pon=pon,q=q,man=man,torso=torso,manga=manga,pierna=pierna,pie=pie,malla=malla,ojos=ojos,sinorejas=sinorejas,lampino=lampino,palo=palo,c=c)
def paleta(n,pal):
  """{'pelo':'#aabbcc'} → cada tono de esa parte, con la misma diferencia de luz que tenía."""
  o={}
  for k,c in pal.items():
    T=Co.ROLES[n][k]; b=Co.hexa(T[0])+.02; d=Co.hexa(c)
    for t in T: r=float((Co.hexa(t)+.02)@Co.LU/(b@Co.LU)); v=np.clip(d*(.45+.55*min(1.7,r)),0,1); o[t]='#%02x%02x%02x'%tuple(int(round(x*255)) for x in v[::-1])
  return o
def _t(q,P):
  """Dónde cae un punto a lo largo de un miembro: 0 en la raíz, 1 en la punta."""
  L=[np.linalg.norm(P[i+1]-P[i]) for i in range(len(P)-1)]; mejor=(9,0); a=0
  for i,l in enumerate(L): d=(P[i+1]-P[i])/l; t=float(np.clip((q-P[i])@d,0,l)); dist=np.linalg.norm(q-P[i]-d*t); mejor=min(mejor,(dist,(a+t)/sum(L))); a+=l
  return mejor[1]
def viste(e,f,h,s):
  """La ropa sale del propio cuerpo: lo cubre justo por donde va, sin que nada se le salga."""
  def pasa(p,m,aire): p[3]=e.info[m]; p[6]=0.; p[5]=max(p[5],.0045); p[7]=22; n_=2 if p[0]==0 else 3; p[14:14+n_]=[r+aire for r in p[14:14+n_]]; p[29]+=aire
  for nm,ks in(('raya','torso manga'),('mancha_','torso manga'),('raya_','torso manga'),('raya','pierna'),('mancha_','pierna')):
    gs={'torso':(f.gt,),'manga':(f.gan,f.gaf),'pierna':(f.gln,f.glf)}; q_={g_ for k_ in ks.split() if s[k_] for g_ in gs[k_]}; I=e.info.get(nm); e.p=[p for p in e.p if not(p[3]==I and p[1] in q_)]
  cab=range(f.gcab[0],f.gcab[1]+1); piel_=lambda p:p[4]==0 and p[3]>=0
  for p in s['pon']:
    if getattr(p,'tela',None) and not s['pierna']: s['pierna']=(p.tela,.9)
  if s['torso']:
    m=h.mat(s['torso']); cue=f.N1+(f.H-f.N1)*.05; otros={*cab,f.gt,f.gan,f.gaf,f.gln,f.glf,f.ganm,f.gafm}; suyo={e.info[m_] for m_ in('blanco','crema','claro','negro','pardo','piel','verde','naranja','pelo','cara','fuego') if m_ in e.info}
    for p in e.p:
      if p[1] not in otros and p[3] in suyo and p[4]<2 and (np.float64(p[26:29])-cue)@f.Rc[:,1]<-.02 and min(np.linalg.norm(np.float64(p[26:29])-q_) for q_ in(f.Ch,(f.Ch+f.Pe)/2,f.Pe))<.34*f.an: pasa(p,m,.006)
      if p[1]==f.gt and p[3]>=0 and p[4]<2 and (np.float64(p[26:29])-cue)@f.Rc[:,1]<.012: pasa(p,m,.008 if p[4]==0 else 0.)
  for k,(gs,L) in dict(manga=((f.gan,f.gaf),(f.An,f.Af)),pierna=((f.gln,f.glf),(f.Ln,f.Lf))).items():
    if not s[k]: continue
    c,lg=s[k]; m=h.mat(c)
    for g_,P in zip(gs,L):
      P=[np.float64(x) for x in P[:3]]; mios=[p for p in e.p if p[1]==g_ and piel_(p)]
      for p in mios:
        if _t(np.float64(p[26:29]),P)<=lg: pasa(p,m,.009)
      # el puño: una vuelta de tela que remata
      tot=[np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[2]-P[1])]; d=lg*sum(tot); i=0 if d<tot[0] else 1; a=P[i]; dr=(P[i+1]-P[i])/tot[i]; C=a+dr*(d-(tot[0] if i else 0)); rr=(.062 if k=='manga' else .088)*(f.m**.55)*(1-.30*lg if k=='manga' else 1-.34*lg)
      if lg<1.2: e.cono(C-dr*.05,C+dr*.012,rr*1.02,rr*1.10,m,g_,k=.02,fold=.006,fq=22)
  if f.n=='tigre' and sum(p[3]==e.info['iris'] for p in e.p)==1:      # Ryder tiene un ojo ciego; los demás, no
    p=next(p for p in e.p if p[3]==e.info['iris']); q=list(p); v=f.Rh.T@(np.float64(p[8:11])-f.H); v[0]*=-1; w=f.H+f.Rh@v; q[8:11]=list(w); q[26:29]=list(w); R=np.float64(p[17:26]).reshape(3,3); R=R@f.Rh@np.diag([-1,1,1])@f.Rh.T; q[17:26]=list(R.reshape(-1)); e.p.append(q)
  if s['pie']:
    for m in('bota','zapato'):
      if m in e.info: e.mats[e.info[m]]['col']=bgr(s['pie'])
  if s['malla'] and 'malla' in e.info: e.mats[e.info['malla']]['col']=bgr(s['malla'])
  if s['ojos']!=1.:
    for m in('ojo','iris','pupila'):
      if m in e.info:
        for p in e.p:
          if p[3]==e.info[m]: p[14:17]=[r*s['ojos'] for r in p[14:17]]; p[29]*=s['ojos']
ESCALA=('pn','pf','mn','mf')
import detalles as Dt
def crea(id,P,ex,man=None):
  s=dict(S[id]); n=s['base']; c0=dict(Vv.C[n]); q=s['q']; P=dict(P)
  if q!=1:
    P['h']=P.get('h',.97)*q+.012*(1-q)
    for k in ESCALA:
      if k in P: v=np.float64(P[k]); P[k]=tuple(v*q) if k[0]=='m' else (v[0]*q,.09+(v[1]-.09)*q,v[2]*q)
  Vv.C[n]={**c0,**{k:c0[k]*q for k in('tronco','brazo','ante','muslo','pierna')},**{k:c0[k]*q**.6 for k in('hom','cad','cuello')},**s['c']}; cic=Dt.CIC.pop(n,None)
  try:
    A=K.pz(n,P); A['man']=man or s['man']; e,f=Vv.crea(n,A,ex,manos=A['man'],desgaste=False)
    ix={e.info[m] for m in s['quita'] if m in e.info}
    if n=='pulpo' and 'madera' in s['quita']:
      bac={p[1] for p in e.p if p[3]==e.info['madera']}
      bra={f.gan,f.gaf,f.ganm,f.gafm,*f.gma}; cu={e.info[m] for m in('pulpo','ventosa','musgo','aleta') if m in e.info}; eje=(f.Ch+f.Pe)/2
      e.p=[p for p in e.p if p[1] not in bac and (p[3] in cu or p[1] in bra or np.linalg.norm((np.float64(p[26:29])-eje)[[0,2]])<.40*q)]      # el báculo se va entero, con sus vueltas de cinta
    e.p=[p for p in e.p if p[3] not in ix]
    h=Cab(e,f,n)
    if s['sinorejas'] is not None:      # fuera las orejas de su base: todo lo de la cabeza que pasa de esa altura y va a los lados
      y0,x0=s['sinorejas']; g0,g1=f.gcab; q_=lambda p:f.Rh.T@(np.float64(p[26:29])-f.H)/h.s; e.p=[p for p in e.p if not(g0<=p[1]<=g1 and (lambda v:v[1]>y0 and abs(v[0])>x0)(q_(p)))]
    if s['lampino']:
      for m_ in e.mats: m_['fur']=0
      for p in e.p: p[6]=0.
    if s['palo']:                        # pata de palo de la rodilla para abajo
      P_=[np.float64(x) for x in f.Ln[:3]]; pies={f.gln}; e.p=[p for p in e.p if not(p[1] in pies and _t(np.float64(p[26:29]),P_)>.50)]; g_=e.grupo(); K_=P_[1]; A_=P_[2]; mp=h.mat(s['palo'],brillo=.3); e.cono(K_+(P_[0]-K_)*.10,K_+(A_-K_)*.25,.060*f.m**.4,.046*f.m**.4,mp,g_); e.cono(K_+(A_-K_)*.2,V(A_[0],.012,A_[2]),.030,.022,mp,g_); e.cil(V(A_[0],.014,A_[2]),V(.034,.014,.034),np.eye(3),h.mat('#2a2028'),e.grupo())
    viste(e,f,h,s)
    if s['torso'] and s['pierna'] and not any(getattr(p,'tela',None) for p in s['pon']): cinturon()(h)
    for p in s['pon']: p(h)
    return e,f,dict(Vv.C[n])
  finally:
    Vv.C[n]=c0
    if cic: Dt.CIC[n]=cic
def venda_ojo(h):
  """Venda que le tapa un ojo a Lucy, recién herida."""
  e=h.e; g=e.grupo(); m=h.mat('#f4efe4'); e.tubo([h(.118,-.055,-.01),h(.095,-.030,.070),h(.047,.008,.110),h(-.005,.058,.108),h(-.065,.100,.070),h(-.110,.125,-.01)],[.019*h.s]*2,m,g,k=.008); e.elip(h(.047,.006,.108),V(.045,.043,.013)*h.s,h.R.T,m,g,k=.01)
EXTRAS=dict(venda=venda_ojo)
class Con:
  """Un peleador con algo encima que no lleva en el ring: figuras con nombre `gato+venda`."""
def con(id):
  n,*x=id.split('+'); return n,x
def fig(id,p,ex='normal',alto=600,vuelta=None,man=None,**k):
  """Como mundos_figuras.fig, pero sirve también para los secundarios."""
  n_,x_=con(id)
  if x_:
    hace=MF.Vv.crea; cj=MF.CAJON; MF.CAJON=f'{CAJON}/con-'+'-'.join(x_); os.makedirs(MF.CAJON,exist_ok=True)
    def cr(n,A,ex_,manos=None):
      e,f=hace(n,A,ex_,manos=manos); h=Cab(e,f,n); [EXTRAS[q](h) for q in x_]; return e,f
    MF.Vv.crea=cr
    try: return MF.fig(n_,p,ex,alto,vuelta,man,**k)
    finally: MF.Vv.crea=hace; MF.CAJON=cj
  if id not in S: return MF.fig(id,p,ex,alto,vuelta,man,**k)
  s=S[id]; n=s['base']; q=dict(MF.P[p]) if p in MF.P else dict(MF.Z[p]); q.update(k)
  if vuelta is not None: q['vuelta']=vuelta
  llave=hashlib.md5(repr((id,VER.get(id,3 if S[id]['base']=='pulpo' else 0),p,ex,alto,man,sorted((a,str(b)) for a,b in q.items()))).encode()).hexdigest()[:16]; ruta=f'{CAJON}/{id}-{llave}.npz'
  if os.path.exists(ruta): z=np.load(ruta); return z['im'],tuple(z['a']),tuple(z['h'])
  e,f,c=crea(id,q,ex,man); sc=alto/2.12*c['talla']; cam=paleta(n,s['pal']); P0=X.colores.Paleta; X.colores.Paleta=lambda n_,*a,**kk:P0(n_,cam)
  try: im,b=X.pinta(e,sc,fem=c['fem'],det=max(.8,1.9*alto/1080),n=n)
  finally: X.colores.Paleta=P0
  a=X.px(np.zeros(3),b,sc); h=X.px(f.H,b,sc); im=np.clip(im*255+.5,0,255).astype(np.uint8); np.savez_compressed(ruta,im=im,a=a,h=h); return im,a,h
VER={}
exec(open(f'{AQUI}/gente.py').read())
def hoja(ids,sal='/tmp/sec/hoja.jpg',pose='parado',ex='calma',alto=560,col=7):
  C=[]
  for i in ids:
    im,a,h=fig(i,pose,ex,alto,vuelta=18); t=np.full((640,430,3),150,np.float32); al=im[...,3:]/255.; H_,W_=im.shape[:2]; k=min(1,600/H_,420/W_); im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); al=im[...,3:]/255.; H_,W_=im.shape[:2]; y=620-H_; x=(430-W_)//2; t[y:y+H_,x:x+W_]=t[y:y+H_,x:x+W_]*(1-al)+im[...,:3]; t=np.clip(t,0,255).astype(np.uint8).copy(); cv2.putText(t,i,(10,30),0,.9,(255,255,255),2); C.append(t)
  while len(C)%col: C.append(np.full((640,430,3),150,np.uint8))
  cv2.imwrite(sal,np.vstack([np.hstack(C[i:i+col]) for i in range(0,len(C),col)]),[1,86])
def _una_(t): return globals()['una_'](t)
if __name__=='__main__':
  if sys.argv[1]=='hoja': hoja(sys.argv[2:] or list(S))
  if sys.argv[1]=='caras':
    import json; R=f'{AQUI}/../../src'; D=f'{R}/assets/vinetas/gente'; os.makedirs(D,exist_ok=True); json.dump(HABLAN,open(f'{R}/features/story/gente.json','w'),ensure_ascii=False,indent=1)
    def una(t):
      i,c,b=t; sal=f'{D}/{i}-{c}-{b}.webp'
      if os.path.exists(sal) and not (len(sys.argv)>2 and i in sys.argv[2:]): return
      if i=='cangrejo':
        import mundos as M_, cosas as Co_; p_=M_.Pluma(3); pa,ce,bo,ab=dict(calma=(.5,0,-1,.0),alegre=(.3,0,1,.3),enojo=(.45,1.3,-1,.4),triste=(.4,-1.3,-1,.1),susto=(0,0,0,.9))[c]; Co_.cangrejo(p_,800,470,1.22,parpado=pa,ceja=ce,boca=bo,abre=ab+.5 if b else 0.); a=p_.arr(); a=a[120:590,580:1020].copy(); rgb=a[...,:3]; al=a[...,3:]; cv2.imwrite(sal,np.clip(np.dstack([rgb,al])*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); return
      s=S[i]; n=s['base']; q=dict(MF.P['cerca_'] if 'cerca_' in MF.P else MF.P['parado']); q['vuelta']=14; q['cab']=(0,0,0); ex={'calma':'calma','alegre':'alegre','enojo':'enojo','triste':'triste','susto':'sorpresa'}[c]+('@0' if not b else '@62'); e,f,cc=crea(i,q,ex); sc=560/2.12*2.6*cc['talla']/max(.82,s['q']**.25); cam=paleta(n,s['pal']); P0=X.colores.Paleta; X.colores.Paleta=lambda n_,*a,**kk:P0(n_,cam)
      w,h=440,470; cx=float(X.CAM[0]@f.H); cy=float(X.CAM[1]@f.H)-62/sc
      try: im,_=X.pinta(e,sc,fem=cc['fem'],det=1.5,n=n,caja=(w,h,cx,cy))
      finally: X.colores.Paleta=P0
      a=im[...,3:]; im=np.dstack([np.where(a>0,im[...,:3]/np.maximum(a,1e-3),0) if im[...,:3].max()<=1.001 and False else im[...,:3],a]); cv2.imwrite(sal,np.clip(im*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
    from concurrent.futures import ProcessPoolExecutor
    T=[(i,c,b) for i in sorted(set(HABLAN.values())) for c in('calma','alegre','enojo','triste','susto') for b in(0,1)]
    import multiprocessing as mp; mp.set_start_method('fork',force=True)
    globals()['una_']=una
    with ProcessPoolExecutor(2) as p: list(p.map(_una_,T))
