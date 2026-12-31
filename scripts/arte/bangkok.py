"""Ring de Bangkok con perspectiva y luz: escenario de prueba. Corre desde la raíz del juego."""
import sys,os; sys.path.insert(0,'scripts/arte')
import pintor; pintor.OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'originales')+os.sep
from fondos_ronda7 import *
NE=('#ff3f8e','#36d6ff','#ffd23a','#8aff6a','#ff8a2a','#b56aff')
def prang(l,x,b,s,c,luz,som):
  """Torre de templo: escalones, cuerpo acanalado y aguja; luz por la izquierda."""
  P=[(0,150),(.05,150),(.055,132),(.12,130),(.125,112),(.20,108),(.205,92),(.30,84),(.31,66),(.46,56),(.60,44),(.72,30),(.82,17),(.90,8),(1,2)]; h=560*s
  L_=[(x-w*s,b-t*h) for t,w in P]; R_=[(x+w*s,b-t*h) for t,w in P]; l.poly(L_+R_[::-1],l.u(x-150*s,x+150*s,luz,c,som))
  for t,w in P[1:]: l.line([(x-w*s,b-t*h),(x+w*s,b-t*h)],3.2*s,som,.75,smooth=False)
  for k in(-.62,-.25,.25,.62): l.line([(x+w*s*k,b-t*h) for t,w in P[8:]],2.4*s,som,.55)
  for t,w,n in((.085,140,7),(.16,118,6),(.25,96,5)):
    for i in range(n): u_=(i-(n-1)/2)/n*2; X=x+u_*w*s*.86; l.poly([(X-6*s,b-t*h+14*s),(X-6*s,b-t*h-6*s),(X,b-t*h-15*s),(X+6*s,b-t*h-6*s),(X+6*s,b-t*h+14*s)],mix('#ffd88a',luz,.25),.85)
def lejos():
  l=Boceto(1301); cielo(l,('#150d3a','#3c1a72','#8f2f92','#f0588f','#ff9a86','#ffc79a'),720,1302,'#ff9fb0',.9,'#5a2a86'); r=l.r
  l.glow(1500,600,1000,'#ffb08a',.8); l.glow(1500,560,420,'#fff0c8',.5)
  for i in range(60): w=36+r.random()*80; h=60+r.random()*190; x=r.random()*W; l.rect(x,528-h*.35,w,h*.35+160,mix('#a04a96','#c8609a',r.random()),.8)
  l.glow(1487,420,420,'#fff0c0',.9); l.ell(1487,417,112,112,'#fff2cc',.96); [l.ell(1487+dx,417+dy,rx,ry,'#f3d9ae',.5) for dx,dy,rx,ry in((-36,-30,24,17),(28,24,30,20),(48,-42,15,11))]; prang(l,1362,520,.25,'#93408f','#ffa8a6','#6a3088'); prang(l,1556,520,.25,'#93408f','#ffa8a6','#6a3088'); prang(l,1457,524,.43,'#7c3488','#ffab9c','#4c2272')
  for i in range(46): w=44+r.random()*110; x=r.random()*W; h=40+r.random()*(70 if 1180<x<1840 else 220); c=mix('#5a2a78','#74347e',r.random()); y0=552-h*.42; l.rect(x,y0,w,h*.42+160,c); [l.rect(x+6+(q%5)*w/5.4,y0+8+(q//5)*11,w/14,5,'#ffe08a' if r.random()<.6 else '#8ae0ff',.9) for q in range(35) if r.random()<.34 and y0+8+(q//5)*11<548]
  l.fog(440,640,'#ff9ab0',.42,1303); listo(l,'bangkok-lejos',1304,True)
def bulbo(l,x,y,s,c='#ffd98a'): l.glow(x,y+7*s,58*s,c,.50,'normal'); l.line([(x,y-9*s),(x,y)],3.4*s,'#1a0e20'); l.ell(x,y+7*s,9.6*s,11.6*s,'#1a0e20'); l.ell(x,y+7*s,7.6*s,9.6*s,mix(c,'#ffffff',.42)); l.ell(x-2*s,y+4*s,2.6*s,3.4*s,'#ffffff')
def calle_():
  l=Boceto(1311); r=l.r; k=Cam(l,455)
  # calle mojada, un metro abajo del ring
  k.q([(-60,-1.1,3.),(60,-1.1,3.),(60,-1.1,60),(-60,-1.1,60)],l.v(470,960,'#c0528a','#5a2a78','#2a1650'))
  B=[(8.2,12.,11.2,6.6),(12.,17.,10.4,5.4),(17.,24.,9.8,6.2),(24.,38.,9.4,5.0)]
  COL=(('#5a4a86','#3f6a86'),('#7a3f74','#54408a'),('#3f5a8a','#7a4468'),('#6a3f80','#3f6480'),('#54408a','#6a3f74'))
  for i in range(len(B)-1,-1,-1):
    a,b,X,h0=B[i]
    for s in(-1,1):
      h=h0+(.9 if (i+(s>0))%2 else 0); c=COL[i][s>0]; ha=min(.62,i*.15); cer=lambda q:mix(q,'#d0608e',ha); k.pared(X*s,a,b,-1.1,h,cer(mix(c,'#120a2c',.50)),cer(c)); k.li([(X*s,h,a),(X*s,h,b)],13,cer('#160c26'),1,(a+b)/2); k.li([(X*s,-1.1,a),(X*s,h,a)],9,cer('#160c26'),1,a)
      # cara de frente del edificio que sobresale
      k.q([(X*s,-1.1,a),(X*s+4.6*s,-1.1,a),(X*s+4.6*s,h,a),(X*s,h,a)],cer(mix(c,'#140a30',.30))); k.li([(X*s,h,a),(X*s+4.6*s,h,a)],13,cer('#160c26'),1,a); k.li([(X*s,h+.16,a),(X*s+4.6*s,h+.16,a)],7,cer(mix(c,'#ffb0c0',.35)),.9,a)
      n=NE[(i*2+(s>0))%6]; m=(a+b)/2; w=(b-a)*.38
      for y in np.arange(1.7,h-.9,1.35):
        for t in(-.62,-.08,.46): on=(int(y*3)+i*2+int(t*9)+(s>0))%5<2; k.pared(X*s*.995,m+w*t,m+w*(t+.40),y,y+.86,cer('#ffe9a0' if on else '#2a2256'),cer('#ffc25a' if on else '#3a2f6a')); k.li([(X*s*.99,y-.05,m+w*t),(X*s*.99,y-.05,m+w*(t+.40))],7,cer('#160c26'),1,m)
        for q in range(3): xx=X*s+(.55+1.35*q)*s; on=(int(y*2)+q*3+i+(s>0)*2)%5<2; k.frente(min(xx,xx+.85*s),max(xx,xx+.85*s),y,y+.86,a*.999,cer('#ffd98a' if on else '#251d4e')); k.li([(xx-.06*s,y-.06,a*.999),(xx+.93*s,y-.06,a*.999)],8,cer('#160c26'),1,a); (on and q!=1) and k.li([(xx+.425*s,y,a*.999),(xx+.425*s,y+.86,a*.999)],5,cer('#160c26'),1,a)
      for y in np.arange(1.7,h-.9,1.35):      # balcones, ropa tendida y aires sobre el muro que fuga
        for t in(-.62,-.08,.46):
          g=int(y*7+t*13+i*3+(s>0)*5)%4; z0,z1=m+w*t,m+w*(t+.40); xi=X*s
          if g==0: k.q([(xi,y-.05,z0-.1),(xi*.955,y-.05,z0-.1),(xi*.955,y-.05,z1+.1),(xi,y-.05,z1+.1)],cer('#1e1236')); k.q([(xi*.955,y-.05,z0-.1),(xi*.955,y+.34,z0-.1),(xi*.955,y+.34,z1+.1),(xi*.955,y-.05,z1+.1)],cer(mix(c,'#140a30',.35)),.95); k.li([(xi*.955,y+.36,z0-.1),(xi*.955,y+.36,z1+.1)],8,cer(mix(n,'#ffffff',.2)),1,m); [k.li([(xi*.955,y-.05,z0+(z1-z0)*q/5),(xi*.955,y+.34,z0+(z1-z0)*q/5)],4,cer('#120a22'),1,m) for q in range(6)]
          elif g==1: k.q([(xi*.985,y-.46,z0),(xi*.985,y-.08,z0),(xi*.985,y-.08,z0+(z1-z0)*.7),(xi*.985,y-.46,z0+(z1-z0)*.7)],cer('#b8b4cc')); k.li([(xi*.984,y-.27,z0+(z1-z0)*.2),(xi*.984,y-.27,z0+(z1-z0)*.5)],22,cer('#7a7698'),1,m)
          elif g==2: [k.q([(xi*.965,y+.02,z0+(z1-z0)*(q/3+.04)),(xi*.965,y+.02,z0+(z1-z0)*(q/3+.26)),(xi*.965,y-.34,z0+(z1-z0)*(q/3+.24)),(xi*.965,y-.34,z0+(z1-z0)*(q/3+.06))],cer(('#ff6a7a','#f4ecff','#5ad0e8')[q]),.95) for q in range(3)]; k.li([(xi*.965,y+.03,z0),(xi*.965,y+.03,z1)],3.4,cer('#160c26'),1,m)
      for q,(dx,hh) in enumerate(((.5,.9),(1.5,.55),(2.7,1.1))):      # azotea: tinacos y antenas
        xx=X*s+dx*s
        if q==1: k.frente(min(xx,xx+.8*s),max(xx,xx+.8*s),h,h+hh,a,cer(mix(c,'#140a30',.55)))
        else: k.li([(xx,h,a),(xx,h+hh,a)],6,cer('#160c26'),1,a); [k.li([(xx-.22,h+hh-.16*e_,a),(xx+.22,h+hh-.16*e_,a)],5,cer('#160c26'),1,a) for e_ in range(3)]
      for tt in(.12,.88): k.li([(X*s*.996,-1.1,a+(b-a)*tt),(X*s*.996,h,a+(b-a)*tt)],7,cer(mix(c,'#0c0820',.4)),1,m)      # tubos
      p=k.p(X*s*.93,.8,m); l.glow(p[0],p[1],2.6*F0/m,'#ffd08a',.55,'atop')
  # ---------- el ring: lona, orilla y emblema de ocho puntas (las ocho armas)
  ZB=7.96; X=7.35
  k.q([(-X-.55,-.02,2.5),(X+.55,-.02,2.5),(X+.55,-.02,ZB+.35),(-X-.55,-.02,ZB+.35)],l.v(716,960,'#3a1c52','#54206a','#2a1248')); k.q([(-X-.55,-.02,ZB+.35),(X+.55,-.02,ZB+.35),(X+.55,-.62,ZB+.35),(-X-.55,-.62,ZB+.35)],'#20102e')
  k.q([(-X,0,2.5),(X,0,2.5),(X,0,ZB),(-X,0,ZB)],l.v(734,960,'#4a5ccc','#3347b0','#1f2c82')); 
  for x in np.arange(-5.6,5.7,1.4): k.li([(x,0,2.6),(x,0,ZB-.36)],3.2,'#24307e',.55,6); k.li([(x+.03,0,2.6),(x+.03,0,ZB-.36)],1.6,'#8fa2ff',.30,6)
  for z in(6.9,5.75,4.55): k.li([(-X+.65,0,z),(X-.65,0,z)],3.,'#24307e',.40,z)
  CZ=5.25; circ=lambda R,n=70:[k.p(R*math.cos(a),0,CZ+R*math.sin(a)) for a in np.linspace(0,2*math.pi,n)[:-1]]
  l.poly(circ(2.30),'#2a3490',.85); l.poly(circ(2.16),'#c9963c',.88); l.poly(circ(2.02),'#33429e',1.)
  for j in range(2): l.poly([k.p((1.94 if i%2==0 else .92)*math.cos(i*math.pi/8+j*0),0,CZ+(1.94 if i%2==0 else .92)*math.sin(i*math.pi/8)) for i in range(16)],'#c9963c' if j==0 else '#33429e',.86) if j==0 else None
  l.poly(circ(.86),'#33429e'); l.poly(circ(.74),'#cfc8ee'); R=.74; l.poly([k.p(R*math.cos(a),0,CZ+R*math.sin(a)) for a in np.linspace(math.pi/2,math.pi*1.5,30)]+[k.p(R/2*math.cos(a),0,CZ-R/2+R/2*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,16)]+[k.p(-R/2*math.cos(a),0,CZ+R/2+R/2*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,16)],'#1c1242'); 
  for z_,c in((CZ-R/2,'#cfc8ee'),(CZ+R/2,'#1c1242')): l.poly([k.p(.11*math.cos(a),0,z_+.11*math.sin(a)) for a in np.linspace(0,6.283,20)[:-1]],c)
  # agua sobre la lona: reflejos de los focos y charcos
  for x,z,a in((-3.5,4.5,.85),(3.2,6.4,.8),(4.9,4.9,.9),(-5.4,6.5,.7),(1.2,3.6,.7)): charco(k,x,z,a,1.6,'#9fb0ff',.42)
  l.glow(CX,850,900,'#ffe0b0',.26,'atop',.26); listo(l,'bangkok',1312,con=1.08,sat=1.12)
class Fino(Boceto):
  """La misma hoja, pero al tamaño final: aquí todo sale nítido."""
  def __init__(s,seed,q): s.q=q; super().__init__(seed)
  def hoja(s): sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,int(W*s.q),int(H*s.q)); c=cairo.Context(sf); c.scale(s.q,s.q); c.set_line_cap(1); c.set_line_join(1); return sf,c
def borde(l,P,f,w=5,ink='#140a20',a=1.): l.poly(P,f,a); l.line(P+[P[0]],w,ink,1,smooth=False)
def encima(q=5/3):
  l=Fino(1311,q); r=l.r; k=Cam(l,455); B=[(8.2,12.,11.2,6.6),(12.,17.,10.4,5.4),(17.,24.,9.8,6.2),(24.,38.,9.4,5.0)]
  # toldos de los puestos
  l.capa('puestos')
  for i in range(len(B)-1,-1,-1):
    a,b,X,h0=B[i]; ha=min(.55,i*.13); cer=lambda q_:mix(q_,'#d0608e',ha)
    for s in(-1,1):
      n=NE[(i*2+(s>0))%6]; m=(a+b)/2; w=(b-a)*.38; za=m-w*.9; zb=m+w*.9; N=7; e=8/(m/10)
      T=[k.p(X*s,1.62,za),k.p(X*s,1.62,zb),k.p(X*s*.86,1.12,zb),k.p(X*s*.86,1.12,za)]
      for j in range(N): z0,z1=za+(zb-za)*j/N,za+(zb-za)*(j+1)/N; k.q([(X*s,1.62,z0),(X*s,1.62,z1),(X*s*.86,1.12,z1),(X*s*.86,1.12,z0)],cer(mix(n,'#5a1a4a',.12) if j%2==0 else '#fff0e6')); pz=[k.p(X*s*.86,1.12,z0),k.p(X*s*.86,1.12,z1),k.p(X*s*.86,.94,z1),k.p(X*s*.86,.90,(z0+z1)/2),k.p(X*s*.86,.94,z0)]; l.poly(pz,cer(mix(n,'#2a0c2a',.30) if j%2==0 else '#dcc6d4')); l.line(pz[1:]+[pz[0]],e*.42,'#140a20',.95,smooth=False)
      l.line(T+[T[0]],e*.62,'#140a20',1,smooth=False)
  def letrero(x,y,z,w,h,t,c,vert=False,tam=.55):
    q_=k.p(x,y,z); u_=F0/z; e=11./z; X0,Y0,WW,HH=q_[0]-w*u_/2,q_[1]-h*u_/2,w*u_,h*u_; l.glow(q_[0],q_[1],max(WW,HH)*1.05,c,.50,'normal'); l.rect(X0-7*e,Y0-7*e,WW+14*e,HH+14*e,'#120a22'); l.rect(X0,Y0,WW,HH,mix(c,'#170a30',.80)); R_=[(X0+9*e,Y0+9*e),(X0+WW-9*e,Y0+9*e),(X0+WW-9*e,Y0+HH-9*e),(X0+9*e,Y0+HH-9*e),(X0+9*e,Y0+9*e)]; l.line(R_,11*e,c,.35,smooth=False); l.line(R_,5*e,mix(c,'#ffffff',.40),1,smooth=False)
    pin=lambda ch,x_,y_,t_:(l.text(ch,x_,y_+1.5*e,t_*1.04,c,'Loma',a=.55),l.text(ch,x_,y_,t_,mix(c,'#ffffff',.78),'Loma'))
    if vert: [pin(ch,q_[0],Y0+HH*(.09+.82*(j_+.5)/len(t)),tam*u_) for j_,ch in enumerate(t)]
    else: pin(t,q_[0],q_[1],tam*u_)
  letrero(-9.0,3.75,11.4,3.4,1.0,'มวยไทย','#ff3f8e',tam=.72); letrero(9.1,3.9,11.4,.95,2.9,'นวดไทย','#36d6ff',True,.52); letrero(-7.9,4.3,16.4,.95,3.1,'โรงแรม','#ffd23a',True,.56); letrero(7.7,2.9,16.4,2.8,.9,'24 ชม.','#8aff6a',tam=.58); letrero(-7.2,3.0,23.,2.7,.9,'ชาไทย','#ff8a2a',tam=.62); letrero(7.1,4.2,23.,.95,2.8,'มวยไทย','#b56aff',True,.44)
  l.capa('guirnaldas')
  # cables con cuervos y guirnaldas de focos
  for (xa,ya,za_),(xb,yb,zb),c in(((-11.2,5.4,10),(10.6,5.0,11),.55),((-10.4,5.0,14),(10.2,5.3,13),.45),((-11.2,4.5,9.4),(9.8,5.6,18),.5)):
    A,Bb=k.p(xa,ya,za_),k.p(xb,yb,zb); P=[(A[0]+(Bb[0]-A[0])*t,A[1]+(Bb[1]-A[1])*t+c*150*4*t*(1-t)) for t in np.linspace(0,1,40)]; l.line(P,4.2,'#1c0f2c',.9)
    for t in((.18,.24,.30,.71) if c==.55 else (.46,.80)): x,y=P[int(t*39)]; s=1.0; l.poly([(x-24*s,y-2),(x-10*s,y-19*s),(x+6*s,y-26*s),(x+15*s,y-24*s),(x+25*s,y-19*s),(x+14*s,y-14*s),(x+8*s,y),(x-6*s,y+1),(x-30*s,y+10*s)],'#120a1c')
  for (xa,ya,za_),(xb,yb,zb),sg,ban in(((-9.6,4.5,30.),(8.9,4.4,26.),.9,0),((8.9,4.6,24.),(-9.4,4.3,19.),1.0,1),((-9.6,4.7,17.5),(9.8,4.4,14.5),1.0,0),((-10.4,4.55,13.4),(10.2,4.75,11.4),.95,0)):
    P=[]
    for t in np.linspace(0,1,90): z=za_+(zb-za_)*t; q=k.p(xa+(xb-xa)*t,ya+(yb-ya)*t-sg*4*t*(1-t),z); P.append((q[0],q[1],z))
    l.line([p[:2] for p in P],3.2*11/za_+1.2,'#1c0f2c',.95)
    for j in range(4,88,5 if za_<16 else 4):
      x,y,z=P[j]; sc=13./z
      if ban and j%2==0: l.poly([(x-9*sc*1.5,y),(x+9*sc*1.5,y),(x,y+26*sc*1.5)],NE[j%6],.95)
      else: bulbo(l,x,y,1.15*sc,('#ffd98a','#ffc06a','#ff9aa0')[j%3])
  l.capa()
  ZB=7.96; X=7.35
  k.q([(-X,0,ZB-.34),(X,0,ZB-.34),(X,0,ZB),(-X,0,ZB)],'#d8dcf4'); k.q([(-X,0,ZB-.26),(X,0,ZB-.26),(X,0,ZB-.10),(-X,0,ZB-.10)],'#d42a4c')
  for s in(-1,1): k.q([(X*s,0,2.5),((X-.62)*s,0,2.5),((X-.62)*s,0,ZB),(X*s,0,ZB)],'#d8dcf4'); k.q([((X-.14)*s,0,2.5),((X-.46)*s,0,2.5),((X-.46)*s,0,ZB),((X-.14)*s,0,ZB)],'#d42a4c')
  for s in(-1,1):
    for q_ in(X,X-.62): k.li([(q_*s,0,2.5),(q_*s,0,ZB)],4,'#140a20',1,6)
  for z in(ZB,ZB-.34): k.li([(-X,0,z),(X,0,z)],5,'#140a20',1,z)
  for x,c in((-6.1,'#ff4a94'),(-4.6,'#ffd98a'),(-2.4,'#ffb27a'),(0.2,'#ffe2a0'),(2.6,'#ffb27a'),(4.9,'#8ae6ff'),(6.4,'#4ad6ff')):
    for z in np.linspace(3.3,7.5,13): p=k.p(x*(z/7.9)**.12,0,z); u_=F0/z; l.line([(p[0]-(.10+.24*r.random())*u_,p[1]),(p[0]+(.10+.24*r.random())*u_,p[1]+r.uniform(-1,1))],.026*u_,mix(c,'#ffffff',.25),.10+.16*r.random(),'normal',smooth=False)
  return l.arr()
if __name__=='__main__':
  for q in sys.argv[1:] or ('lejos','calle_'): globals()[q]()
  np.save(pintor.OUT+'encima.npy',encima())
