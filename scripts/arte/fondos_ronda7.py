"""Lugares con perspectiva de un punto: pantano de Neil, barco, pasillo, compuerta, escalera, calle, bóveda y el Club Equilibrio. python3 scripts/arte/fondos_ronda7.py [nombre…]"""
import json,os
from fondos_historia import *
CX,F0=1536,900.
class Cam:
  """Punto de fuga y altura del ojo. z=6 es el plano donde se pelea (150 px por unidad, pies en y=825)."""
  def __init__(s,l,hor=455,vx=CX): s.l=l; s.h=hor; s.vx=vx; s.ojo=(825-hor)/150.
  def p(s,x,y,z): z=max(z,.35); return (s.vx+(x*F0+(CX-s.vx)*6)/z,s.h-F0*(y-s.ojo)/z)
  def q(s,P,f,a=1.,**k): s.l.poly([s.p(*v) for v in P],f,a,**k)
  def li(s,P,w,c,a=1.,z=None): z=z or sum(v[2] for v in P)/len(P); s.l.line([s.p(*v) for v in P],max(1.,w*6/max(z,1.)),c,a,smooth=False)
  def piso(s,za,zb,xa,xb,c1,c2,f): s.q([(xa,0,za),(xb,0,za),(xb,0,zb),(xa,0,zb)],s.l.v(s.p(0,0,zb)[1],s.p(0,0,za)[1],c2,c1)); f and f()
  def pared(s,x,za,zb,y0,y1,c1,c2): a,b=s.p(x,0,za)[0],s.p(x,0,zb)[0]; s.q([(x,y0,za),(x,y0,zb),(x,y1,zb),(x,y1,za)],s.l.u(a,b,c1,c2))
  def frente(s,xa,xb,y0,y1,z,f,a=1.): s.q([(xa,y0,z),(xb,y0,z),(xb,y1,z),(xa,y1,z)],f,a)
  def caja(s,xa,xb,y0,y1,za,zb,c):      # za cerca, zb lejos
    """Cajón de tablas con marco, clavos y sombra en el suelo."""
    osc=mix(c,'#0c0818',.62); luz=mix(c,'#ffffff',.4); lx=xb if (xa+xb)/2<0 else xa
    if y0<.02: s.q([(xa-.25,0,za-.10),(xb+.25,0,za-.10),(xb+.35,0,zb),(xa-.35,0,zb)],'#080614',.45)
    s.q([(lx,y0,za),(lx,y0,zb),(lx,y1,zb),(lx,y1,za)],mix(c,'#0c0818',.45)); [s.li([(lx,y0+(y1-y0)*t,za),(lx,y0+(y1-y0)*t,zb)],4,osc) for t in(.33,.66)]
    if s.ojo>y1: s.q([(xa,y1,za),(xb,y1,za),(xb,y1,zb),(xa,y1,zb)],mix(c,'#ffffff',.25)); [s.li([(xa+(xb-xa)*t,y1,za),(xa+(xb-xa)*t,y1,zb)],4,osc) for t in(.33,.66)]
    a,b=s.p(xa,0,za)[0],s.p(xb,0,za)[0]; s.frente(xa,xb,y0,y1,za,s.l.u(a,b,mix(c,'#ffffff',.18),c,mix(c,'#0c0818',.22))); h=y1-y0; w=xb-xa
    [s.li([(xa,y0+h*t,za),(xb,y0+h*t,za)],4,osc,.9) for t in(.33,.66)]; s.li([(xa+w*.16,y0+h*.14,za),(xb-w*.16,y1-h*.14,za)],20,osc); s.li([(xa+w*.16,y0+h*.14,za),(xb-w*.16,y1-h*.14,za)],13,mix(c,'#ffffff',.12))
    for P in([(xa+w*.07,y0,za),(xa+w*.07,y1,za)],[(xb-w*.07,y0,za),(xb-w*.07,y1,za)],[(xa,y0+h*.07,za),(xb,y0+h*.07,za)],[(xa,y1-h*.07,za),(xb,y1-h*.07,za)]): s.li(P,24,osc); s.li(P,17,mix(c,'#ffffff',.10))
    for x in(xa+w*.07,xb-w*.07):
      for y in(y0+h*.07,y1-h*.07): p=s.p(x,y,za); s.l.ell(p[0],p[1],4*6/za,4*6/za,'#141020')
    s.li([(xa,y1,za),(xb,y1,za)],4,luz,.9)
def tablas_(k,za,zb,xa,xb,paso,cols,junta='#1d1420',luz=None):
  """Tablones que corren hacia el punto de fuga, con vetas y clavos."""
  l=k.l; r=l.r; n=int((xb-xa)/paso)
  for i in range(n): x=xa+i*paso; k.q([(x,0,za),(x+paso,0,za),(x+paso,0,zb),(x,0,zb)],cols[int(r.integers(len(cols)))],.85); k.li([(x,0,za),(x,0,zb)],4,junta,.9,6); luz and k.li([(x+.04,0,za),(x+.04,0,zb)],2,luz,.35,6)
  for i in range(n):
    x=xa+i*paso
    for _ in range(4): z=za+(zb-za)*r.random()**1.7; d=.3+r.random()*z*.25; u=x+paso*(.15+.7*r.random()); k.li([(u,0,z),(u+.02,0,z+d)],1.6,junta if r.random()<.6 else(luz or '#c89a78'),.5)
    z=za+(i*37%11)*.35
    while z<zb: k.li([(x,0,z),(x+paso,0,z)],3,junta,.85); z+=2.2+z*.25
def baldosas(k,za,zb,xa,xb,p,c1,c2,junta):
  r=k.l.r; z=za
  while z<zb:
    d=p*(1 if z<14 else 2.5)
    for i in range(int((xb-xa)/p)): x=xa+i*p; k.q([(x,0,z),(x+p,0,z),(x+p,0,z+d),(x,0,z+d)],mix(c1,c2,r.random()),.9)
    k.li([(xa,0,z),(xb,0,z)],3,junta,.8); z+=d
  for i in range(int((xb-xa)/p)+1): k.li([(xa+i*p,0,za),(xa+i*p,0,zb)],3,junta,.8,6)
def charco(k,x,z,rx,rz,c,a=.5):
  """Charco: borde irregular, reflejo a tiras y brillo en la orilla."""
  l=k.l; P=k.p(x,0,z); u=F0/z; w=rx*u; h=w*.15; q=np.random.default_rng(int(abs(x*97+z*31))); f=[1+.16*q.normal() for _ in range(14)]; B=lambda e:[(P[0]+w*e*f[i%14]*math.cos(t),P[1]+h*e*f[(i*3)%14]*math.sin(t)) for i,t in enumerate(np.linspace(0,6.283,15)[:-1])]
  l.poly(B(1.03),mix(c,'#0c1024',.7),a*.9,soft=True); l.poly(B(.95),mix(c,'#1a2040',.35),a,soft=True)
  for i in range(7): t=q.uniform(-.75,.75); m=(1-t*t)**.5; X=P[0]+q.uniform(-.45,.35)*w*m; l.line([(X,P[1]+h*t),(X+w*m*q.uniform(.18,.5),P[1]+h*t)],max(1.5,.035*u),mix(c,'#ffffff',.5),a*q.uniform(.5,1.1),smooth=False)
def listo(l,n,sem,lejos=False,brochas=None,con=1.1,sat=1.08,line=.5,keep=.55): save(n,grade(gouache(l.arr(),sem,brochas or ((34,17,9,5) if lejos else (18,9,5,3)),line=.15 if lejos else line,keep=keep if not lejos else .35,tint=(.14,.08,.14)),con=con,sat=sat),82 if lejos else 84,lejos)
def cielo(l,cols,yb,sem,nube='#fff2e2',fuerza=.8,sombra='#8a8fb0'): l.rect(0,0,W,H,l.v(0,yb,*cols)); cl=fbm(H,W,420,sem,4.2,5); yy=np.mgrid[0:H,0:W][0]; l.stamp(ss(.48,.62,cl)*ss(yb,yb*.2,yy)*fuerza,nube); l.stamp(ss(.57,.70,np.roll(cl,-26,0))*ss(yb,yb*.2,yy)*fuerza*.6,sombra)
# ------------------------------------------------------------------ PASILLO
def pasillo():
  l=Boceto(701); l.rect(0,0,W,H,'#0a1020'); l.glow(CX,430,900,'#6ac0ff',.7); listo(l,'pasillo-lejos',711,True)
  l=Boceto(702); r=l.r; k=Cam(l,430); X,Y1=7.2,5.6; Z=[3.6,6,9,13,19,28,42]
  k.q([(-X,Y1,3.),(X,Y1,3.),(X,Y1,60),(-X,Y1,60)],l.v(0,430,'#10182c','#2a4a68')); k.piso(3.,60,-X,X,'#3a4a5c','#7fa8c0',None); tablas_(k,3.4,44,-X,X,1.2,('#46566a','#3a485c','#52647a'),'#101624','#b8dcea')
  for s in(-1,1):
    k.pared(X*s,3.,60,0,Y1,'#26384e','#5a88a4'); k.pared(X*s,3.,60,0,1.15,'#3a2a34','#5a5060'); k.li([(X*s,1.15,3.),(X*s,1.15,60)],7,'#c8a86a',.9,6)
    for y in(4.6,4.95): k.li([(X*s*.97,y,3.),(X*s*.97,y,60)],22,'#141c2c',1,6); k.li([(X*s*.97,y+.03,3.),(X*s*.97,y+.03,60)],12,'#8a5a3a' if y<4.8 else '#4a7a8a',1,6); k.li([(X*s*.97,y+.07,3.),(X*s*.97,y+.07,60)],3,'#f0d0a0',.7,6)
    for i,(a,b) in enumerate(zip(Z,Z[1:])):
      m=(a+b)/2; w=(b-a)*.27; puerta=(i+(s>0))%2==0
      if puerta:
        k.pared(X*s,m-w,m+w,0,3.4,'#141020','#2a2c40'); k.pared(X*s*.995,m-w*.86,m+w*.86,0,3.24,'#7a3038','#a85a58'); [k.pared(X*s*.99,m-w*.6,m+w*.6,y,y+1.0,'#5a2030','#8a4448') for y in(.35,1.75)]; c=k.p(X*s*.985,1.6,m-w*.6); l.ell(c[0],c[1],9*6/m,9*6/m,'#ffd070')
      else:
        k.pared(X*s,m-w,m+w,1.5,3.9,'#0c1428','#1c3450'); k.pared(X*s*.995,m-w*.88,m+w*.88,1.62,3.78,'#3a7ab8','#a8e4ff'); k.li([(X*s*.99,1.6,m),(X*s*.99,3.8,m)],9,'#0c1428'); k.li([(X*s*.99,2.7,m-w),(X*s*.99,2.7,m+w)],9,'#0c1428',1,m); p=k.p(X*s*.98,2.7,m); l.glow(p[0],p[1],420*6/m,'#7ac8ff',.45,'atop')
        k.q([(X*s*.95,0.01,m-w*.8),(X*s*.95,0.01,m+w*.8),(X*s*.2,0.01,m+w*.5),(X*s*.2,0.01,m-w*1.1)],'#a8e4ff',.20,op='atop')
      for y in(0,): k.li([(X*s,0,a),(X*s,Y1,a)],16,'#0e1626',1,a); k.li([(X*s*.985,0,a),(X*s*.985,Y1,a)],6,'#6a9ab8',.8,a)
  for z in Z[1:]: k.li([(-X,Y1,z),(X,Y1,z)],20,'#0c1424',1,z); k.li([(-X,Y1-.12,z),(X,Y1-.12,z)],5,'#7ab0cc',.6,z)
  for z in(5.2,8,12,18,27,40): p=k.p(0,Y1,z); q=k.p(0,4.35,z); s=6/z; l.line([p,q],5*s+1,'#0a0e1a'); l.poly([(q[0]-46*s,q[1]+22*s),(q[0]+46*s,q[1]+22*s),(q[0]+20*s,q[1]-20*s),(q[0]-20*s,q[1]-20*s)],'#22283a'); l.ell(q[0],q[1]+24*s,40*s,12*s,'#fff2b8'); l.glow(q[0],q[1]+30*s,420*s,'#ffd880',.55,'atop'); P=k.p(0,0,z); l.glow(P[0],P[1],330*s,'#ffd880',.30,'atop',.22)
  p=k.p(0,1.8,44); l.rect(p[0]-52,p[1]-52,104,130,'#0a1424'); l.rect(p[0]-42,p[1]-42,84,118,'#d8f6ff'); l.glow(p[0],p[1],560,'#a8ecff',.8,'atop')
  for x,z,a in((-2.4,5.4,1.1),(3.1,6.6,.8),(.6,9,1.3)): charco(k,x,z,a,1.6,'#8ad0ee',.5)
  l.capa('cajas')
  for x,s_ in((-6.0,1),(5.7,-1)): k.caja(x-.55,x+.55,0,1.0,5.6,6.5,'#8a5a3a'); k.caja(x-.35,x+.4,1.0,1.7,5.7,6.3,'#4a6a7a')
  listo(l,'pasillo',712)
# ------------------------------------------------------------------ CALLE
def calle():
  l=Boceto(721); cielo(l,('#141036','#2c2466','#7a3a8a','#ff7a9a'),640,722,'#5a4a9a',.7,'#1a1444'); r=l.r
  for i in range(46): w=40+r.random()*110; h=90+r.random()*330; x=r.random()*W; l.rect(x,640-h,w,h+20,mix('#1c1a48','#3a2a6a',r.random()),.95); [l.rect(x+8+(q%4)*w/4.6,640-h+12+(q//4)*22,w/9,9,'#ffd880' if r.random()<.5 else '#7ad8ff',.8) for q in range(int(h/22)*4-4) if r.random()<.34]
  l.glow(CX,620,900,'#ff8ab0',.7); listo(l,'calle-lejos',731,True)
  l=Boceto(723); r=l.r; k=Cam(l,470); X=8.4; NEON=('#ff4a8a','#4ad8ff','#ffe04a','#7aff8a','#ff8a3a','#b86aff')
  k.piso(2.6,90,-X,X,'#2a2a46','#7a5a8a',None); baldosas(k,3.,60,-X,X,1.4,'#34344e','#4a4666','#15142a')
  for s in(-1,1): k.q([(X*s,0.18,2.6),(X*s*.74,0.18,2.6),(X*s*.74,0.18,90),(X*s,0.18,90)],'#565272'); k.q([(X*s*.74,0,2.6),(X*s*.74,.18,2.6),(X*s*.74,.18,90),(X*s*.74,0,90)],'#201e36'); k.li([(X*s*.74,.18,3.),(X*s*.74,.18,90)],5,'#a8a0c8',.8,6)
  z=2.7; i=0; B=[]
  while z<70: d=2.6+z*.34; B.append((z,z+d,i)); z+=d; i+=1
  for a,b,i in reversed(B):
    for s in(-1,1):
      h=6.4+((i*5+(s>0)*3)%5)*1.1; c=('#5a3a5e','#3a4a70','#6a4448','#40566a','#54406e')[(i+(s>0)*2)%5]; k.pared(X*s,a,b,0,h,mix(c,'#0c0820',.45),c); k.li([(X*s,h,a),(X*s,h,b)],12,'#0e0a1e',1,(a+b)/2); k.li([(X*s,0,a),(X*s,h,a)],9,'#0e0a1e',1,a); n=NEON[(i*2+(s>0))%6]; m=(a+b)/2; w=(b-a)*.36
      k.pared(X*s*.995,m-w,m+w,.18,2.5,'#120e24','#2a2040'); k.pared(X*s*.99,m-w*.92,m+w*.92,.6,2.36,mix(n,'#ffffff',.55),mix(n,'#ffffff',.25)); [k.li([(X*s*.985,.6,m+w*t),(X*s*.985,2.36,m+w*t)],6,'#120e24',1,m) for t in(-.5,0,.5)]
      k.q([(X*s,2.9,m-w),(X*s,2.9,m+w),(X*s*.84,2.45,m+w),(X*s*.84,2.45,m-w)],n); [k.q([(X*s,2.9,m-w+2*w*t/8),(X*s,2.9,m-w+2*w*(t+1)/8),(X*s*.84,2.45,m-w+2*w*(t+1)/8),(X*s*.84,2.45,m-w+2*w*t/8)],'#fff4ea',.9) for t in range(0,8,2)]
      for y in np.arange(3.5,h-1.2,1.6):
        for t in(-.55,.05,.6): on=(int(y*3)+i+int(t*9))%3!=0; k.pared(X*s*.995,m+w*t,m+w*(t+.40),y,y+.95,'#fff0b0' if on else '#26284a','#ffc86a' if on else '#34365e')
      # letrero vertical
      zz=a+(b-a)*.12; q0=k.p(X*s*.99,3.2,zz); u_=F0/zz; wd=.75*u_; x0=q0[0]-(wd if s>0 else 0); y0=q0[1]-2.3*u_; l.rect(x0,y0,wd,2.3*u_,'#100c20'); l.rect(x0+wd*.1,y0+.08*u_,wd*.8,2.14*u_,mix(n,'#1a1030',.35)); [l.text(t,x0+wd/2,y0+(.45+.68*j)*u_,.56*u_,'#ffffff' if j%2==0 else mix(n,'#ffffff',.6)) for j,t in enumerate(('拳鬥場','麵飯店','茶酒館','夜市街','武道館','金龍樓')[(i+(s>0)*3)%6])]; l.glow(x0+wd/2,y0+1.15*u_,2.2*u_,n,.40,'atop')
      p=k.p(X*s*.5,0,m); l.glow(p[0],p[1],3.0*F0/m,n,.34,'atop',.30)
  l.capa('farolillos')
  for z,y in((4.6,5.4),(7.5,5.8),(12,6.2),(20,6.6)):
    A,Bb=k.p(-X,y,z),k.p(X,y-.3,z); l.line([A,((A[0]+Bb[0])/2,(A[1]+Bb[1])/2+90*6/z),Bb],5*6/z+1,'#0c0818')
    for t in np.linspace(.08,.92,9): x=A[0]+(Bb[0]-A[0])*t; yy=A[1]+(Bb[1]-A[1])*t+90*6/z*4*t*(1-t)*.92; s=6/z; c=NEON[int(t*20)%6]; l.ell(x,yy+26*s,19*s,24*s,mix(c,'#ffffff',.25)); l.ell(x-5*s,yy+20*s,7*s,10*s,'#ffffff',.6); l.glow(x,yy+26*s,120*s,c,.45,'atop')
  l.capa()
  for x,z,a in((-2.6,5.,1.4),(2.4,6.2,1.1),(-.3,8,1.6),(4.2,4.6,.9),(-5,7,1.)): charco(k,x,z,a,1.8,'#c8a8f0',.45)
  l.capa('cajas')
  k.caja(-6.2,-4.9,0,1.5,6.6,7.6,'#b8463a'); k.q([(-6.5,2.9,6.4),(-4.6,2.9,6.4),(-4.6,2.5,5.9),(-6.5,2.5,5.9)],'#ffd84a'); k.li([(-6.3,1.5,6.6),(-6.3,2.9,6.4)],7,'#2a1a2c'); k.li([(-4.8,1.5,6.6),(-4.8,2.9,6.4)],7,'#2a1a2c'); p=k.p(-5.5,2.2,6.5); l.glow(p[0],p[1],260,'#ffd070',.6,'atop')
  [k.caja(5.0+.7*j,5.6+.7*j,0,.9+.2*(j%2),6.4+.1*j,7.,('#4a7a6a','#3a5a7a')[j%2]) for j in range(3)]; listo(l,'calle',732)
# ------------------------------------------------------------------ ESCALERA
def pino(l,x,y,h,c='#2f5a5e',nieve=True,sem=1):
  r=np.random.default_rng(sem); l.line([(x,y),(x,y-h*.9)],h*.045,'#3a2430')
  for i in range(7): t=i/7; w=h*.30*(1-t*.85); yy=y-h*(.12+.80*t); P=[(x-w,yy),(x-w*.4,yy-h*.05),(x,yy-h*.24),(x+w*.4,yy-h*.05),(x+w,yy),(x+w*.45,yy-h*.018),(x,yy+h*.012),(x-w*.45,yy-h*.018)]; l.poly(P,l.u(x-w,x+w,mix(c,'#ffffff',.16),c,mix(c,'#0c1024',.5))); nieve and l.poly([(x-w*.92,yy-h*.006),(x-w*.4,yy-h*.058),(x,yy-h*.236),(x+w*.12,yy-h*.14),(x-w*.2,yy-h*.055),(x-w*.5,yy-h*.02)],'#f4faff',.92)
def escalera():
  l=Boceto(741); cielo(l,('#24406e','#4a7aa8','#a8c8dc','#ffd8c8'),660,742,'#ffffff',.8,'#8aa0c4'); ridge(l,640,330,743,l.v(300,640,'#5a7aa4','#b8cce0'),sharp=1.3); ridge(l,650,190,747,l.v(440,650,'#7a94b8','#d0dcea')); l.glow(CX,230,760,'#fff0d8',.7); listo(l,'escalera-lejos',751,True)
  l=Boceto(743); r=l.r; k=Cam(l,560); N=30
  # ladera nevada
  for s in(-1,1): l.poly([(CX+s*190,250),(CX+s*560,330),(CX+s*1700,470),(CX+s*1700,970),(CX+s*640,970)],l.v(250,960,'#dce8f4','#b0c4dc','#7a90b4'))
  for i in range(26): s=1 if i%2 else -1; t=(i/26)**1.2; x=CX+s*(250+1350*t+r.random()*120); y=300+430*t+r.random()*30; pino(l,x,y,120+330*t,sem=i)
  # peldaños: de lejos a cerca, cada uno con su frente y su huella
  for i in range(N): 
    t=i/(N-1); f=lambda t:(t**1.9); y0,y1=230+600*f(t),230+600*f(min(1.05,t+1/(N-1))); w0,w1=95+800*f(t),95+800*f(min(1.05,t+1/(N-1))); m=y0+(y1-y0)*.46
    l.poly([(CX-w0,y0),(CX+w0,y0),(CX+w0*1.01,m),(CX-w0*1.01,m)],mix('#e8f0fa','#c4d2e6',t)); l.poly([(CX-w0*1.01,m),(CX+w0*1.01,m),(CX+w1,y1),(CX-w1,y1)],l.v(m,y1,'#8a94ae','#565e7e')); l.line([(CX-w0*1.01,m),(CX+w0*1.01,m)],1.5+4*t,'#ffffff',.9); [l.line([(CX+w0*q,m+2),(CX+w1*q,y1)],1+2.4*t,'#3a3f5c',.7,smooth=False) for q in(np.linspace(-.8,.8,7)+((i%2)*.12))]
  l.poly([(-10,836),(CX-880,828),(CX+880,828),(W+10,836),(W+10,H+10),(-10,H+10)],l.v(828,H,'#d8e2f0','#9aa8c6','#5a6488')); [l.line([(x,834),(CX+(x-CX)*1.35,H)],4,'#4a5274',.7,smooth=False) for x in range(-300,3400,190)]; [l.line([(0,y),(W,y)],4,'#4a5274',.6,smooth=False) for y in(866,914)]
  # puertas rojas que suben
  for t in(.10,.24,.42,.66,.98):
    l.capa('puerta-cerca' if t==.98 else 'puerta' if t==.66 else '')
    f=t**1.9; y=230+600*f; w=(95+800*f)*1.12; h=w*1.05; g=w*.085; c='#d8343c'
    for s in(-1,1): l.poly([(CX+s*w-g,y),(CX+s*w+g,y),(CX+s*w*.95+g*.8,y-h),(CX+s*w*.95-g*.8,y-h)],l.u(CX+s*w-g,CX+s*w+g,mix(c,'#ffffff',.25),c,mix(c,'#200818',.5))); l.rect(CX+s*w-g*1.25,y-g*1.4,g*2.5,g*1.5,'#2a1c30')
    l.poly([(CX-w*1.22,y-h*1.05),(CX+w*1.22,y-h*1.05),(CX+w*1.34,y-h*1.19),(CX-w*1.34,y-h*1.19)],l.v(y-h*1.19,y-h*1.05,'#3a2438','#7a1c30')); l.poly([(CX-w*1.34,y-h*1.19),(CX+w*1.34,y-h*1.19),(CX+w*1.30,y-h*1.235),(CX-w*1.30,y-h*1.235)],'#f4faff'); l.rect(CX-w*1.08,y-h*.88,w*2.16,g*1.3,c); l.rect(CX-g*1.3,y-h*1.05,g*2.6,h*.17,'#2a1c30'); l.rect(CX-g,y-h*1.03,g*2,h*.13,'#ffd070')
    l.line([(CX-w*.95,y-h*.80),(CX,y-h*.74),(CX+w*.95,y-h*.80)],g*.55,'#f0e2c0'); [l.poly([(CX+w*q-g*.3,y-h*.76),(CX+w*q+g*.3,y-h*.76),(CX+w*q+g*.05,y-h*.60),(CX+w*q+g*.5,y-h*.60),(CX+w*q,y-h*.44)],'#ffffff') for q in(-.5,0,.5)]
  l.capa()
  for t in(.17,.33,.54,.82):
    f=t**1.9; y=230+600*f; w=(95+800*f)*1.02; s=.10+.62*f
    for q in(-1,1): x=CX+q*w*1.22; l.rect(x-30*s,y-190*s,60*s,190*s,l.u(x-30*s,x+30*s,'#c4cad8','#7a8098')); l.rect(x-60*s,y-290*s,120*s,100*s,'#8a90a8'); l.rect(x-36*s,y-276*s,72*s,72*s,'#ffd880'); l.poly([(x-92*s,y-288*s),(x+92*s,y-288*s),(x,y-368*s)],'#f4faff'); l.glow(x,y-240*s,340*s,'#ffcf70',.6,'atop')
  listo(l,'escalera',752,con=1.06)
  l=Boceto(745); 
  for x,h,s in((150,760,1),(2930,820,2),(430,480,3)): pino(l,x,H+60,h,'#1c3a44',True,s)
  listo(l,'escalera-frente',753)
# ------------------------------------------------------------------ BARCO
def barco():
  l=Boceto(761); cielo(l,('#3a5a9a','#7a9ac8','#ffc8b0','#ffe0a8'),610,762,'#fff4ea',.85,'#9a8ab8'); l.glow(CX,560,900,'#ffe2a0',.9,'screen',.6); l.ell(CX,556,64,64,'#fffbe0'); l.rect(0,600,W,360,l.v(600,900,'#ffd8a8','#6a9ab8','#1f4a7a')); r=l.r
  [l.line([(x,y),(x+30+q*160,y+r.normal(0,2))],2+q*5,'#fff4d0' if abs(x-CX)<400*(1+q*2) and r.random()<.7 else('#9ac8dc' if r.random()<.5 else '#24507e'),.6) for _ in range(620) for q in[r.random()**1.5] for x,y in[(r.random()*W,604+q*300)]]
  ridge(l,606,80,763,l.v(520,606,'#8a90b8','#d8b8b0'),x0=-40,x1=900); listo(l,'barco-lejos',771,True)
  l=Boceto(763); r=l.r; k=Cam(l,560)
  # cubierta que se cierra hacia la proa
  proa=(CX,612); L=[(-120,H+10),(120,820),(560,716),(1080,650),proa]; Rr=[(W-x,y) for x,y in L[::-1][1:]]
  l.poly(L+Rr,l.v(612,H,'#d8a878','#a8744c','#6a4234'))
  for i in range(-20,21): a=(CX+i*15,620+abs(i)*2.0); b=(CX+i*130,H+10); l.line([a,b],4.5,'#3a2028',.9,smooth=False); l.line([(a[0]+3,a[1]),(b[0]+12,b[1])],2.6,'#f4cf9c',.45,smooth=False)
  for i in range(80): q=r.integers(-20,20)+.5; t=r.random()**.6; f=lambda t:(CX+q*(15+115*t),620+abs(q)*2*(1-t)+(H-610)*t); l.line([f(t),f(min(1,t+.10))],2+2*t,'#4a2a30' if r.random()<.6 else '#ffdca8',.5)
  # borda con balaustres
  for s in(1,-1):
    P=[(-160,700),(60,640),(470,576),(1010,548),(CX-20,540)]; P=[(x if s>0 else W-x,y) for x,y in P]; Q=[(-160,900),(110,800),(550,700),(1075,640),(CX-6,606)]; Q=[(x if s>0 else W-x,y) for x,y in Q]
    for t in np.linspace(0,1,27)**.72: 
      u=t*(len(P)-1); i=min(int(u),len(P)-2); d=u-i; a=[P[i][j]+(P[i+1][j]-P[i][j])*d for j in(0,1)]; b=[Q[i][j]+(Q[i+1][j]-Q[i][j])*d for j in(0,1)]; w=30*(1-t)**1.1+5; l.poly([(a[0]-w*.4,a[1]),(a[0]+w*.4,a[1]),(b[0]+w*.5,b[1]),(b[0]-w*.5,b[1])],l.u(a[0]-w*.5,a[0]+w*.5,'#f0c898','#a8704c','#4a2830'))
    for j,(dy,w,c) in enumerate(((0,30,'#4a2830'),(-4,20,'#c88a5a'),(-11,6,'#ffe2b0'))): 
      for a,b,t in zip(P,P[1:],(1.,.78,.5,.28)): l.line([(a[0],a[1]+dy*t),(b[0],b[1]+dy*t)],w*t,c,smooth=False)
  # mástiles, velas y jarcia
  def mastil(x,y,h,w): l.poly([(x-w*.5,y),(x+w*.5,y),(x+w*.34,y-h),(x-w*.34,y-h)],l.u(x-w*.5,x+w*.5,'#f0c490','#a06a48','#42242e')); [l.rect(x-w*.62,y-h*t,w*1.24,w*.28,'#3a2a3a') for t in(.06,.30,.58,.84)]
  def vela(x,y,w,h,c): l.poly([(x-w*.5,y),(x+w*.5,y),(x+w*.60,y+h*.55),(x+w*.55,y+h),(x,y+h*.86),(x-w*.55,y+h),(x-w*.60,y+h*.55)],l.v(y,y+h,mix(c,'#ffffff',.35),c,mix(c,'#4a2040',.35)),soft=False); [l.line([(x-w*.5+w*t,y+4),(x-w*.52+w*1.04*t,y+h*(.9 if abs(t-.5)<.3 else .96))],3.4,mix(c,'#4a2040',.5),.6) for t in np.linspace(.12,.88,6)]; l.line([(x-w*.60,y-2),(x+w*.60,y-2)],16,'#6a4030'); l.line([(x-w*.60,y-6),(x+w*.60,y-6)],5,'#f0c490')
  l.capa('vela-mayor')
  mastil(CX,628,560,30); vela(CX,110,560,260,'#f4e2c8'); vela(CX,392,420,130,'#f0d4bc'); l.ell(CX,236,74,74,'#c8323c'); l.ell(CX,236,52,52,'#f4e2c8'); l.poly([(CX+34*math.cos(a)*(1 if i%2 else .44),236+34*math.sin(a)*(1 if i%2 else .44)) for i,a in enumerate(np.linspace(0,6.283,17)[:-1])],'#c8323c')
  l.capa('mastiles')
  for x,s in((560,1),(2512,-1)): mastil(x,790,820,52); [l.line([(x,790-760),(x+s*d,700-abs(d)*.10)],5,'#3a2430',.95) for d in(-430,-300,-180)]; [l.line([(x-s*(430-26*j),660+0*j-62*j),(x-s*(180-11*j),682-62*j)],3.4,'#3a2430',.8) for j in range(9)]; l.line([(x-320,120),(x+320,120)],22,'#6a4030'); l.line([(x-320,114),(x+320,114)],7,'#f0c490'); l.poly([(x-300,130),(x+300,130),(x+250,206),(x+120,176),(x,212),(x-120,176),(x-250,206)],l.v(130,212,'#fff2da','#c8a49a'))
  l.capa()
  for x,y,s in((930,640,.7),(2142,640,.7),(250,800,1.15),(2822,800,1.15)): l.rect(x-20*s,y-150*s,40*s,54*s,'#ffe2a0'); l.poly([(x-30*s,y-148*s),(x,y-178*s),(x+30*s,y-148*s)],'#2c2436'); l.rect(x-27*s,y-98*s,54*s,10*s,'#2c2436'); l.rect(x-3*s,y-150*s,6*s,54*s,'#2c2436'); l.line([(x,y-90*s),(x,y)],9*s,'#2c2436'); l.glow(x,y-122*s,280*s,'#ffc870',.65,'atop')
  l.capa('carga')
  for x,s in((760,1),(2310,1)): [l.ell(x,742-q*13,(74-q*9)*s,20*s-q*2,'#c89a62' if q%2 else '#e8c48c') for q in range(5)]; l.ell(x,684,26,9,'#5a3a30')
  k.caja(-4.9,-4.0,0,.95,7.0,7.9,'#a8703c'); k.caja(3.9,5.0,0,1.05,7.0,7.9,'#8a5a3a'); k.caja(4.1,4.7,1.05,1.6,7.1,7.6,'#c08a4a')
  listo(l,'barco',772)
# ------------------------------------------------------------------ COMPUERTA
def compuerta():
  l=Boceto(781); cielo(l,('#182848','#34507a','#6a8aa4','#a8c4c8'),640,782,'#8aa0b8',.8,'#1c2c4c'); l.glow(CX,420,900,'#a8e0f0',.6); listo(l,'compuerta-lejos',791,True)
  l=Boceto(783); r=l.r; k=Cam(l,500); X=8.6
  k.piso(3.,16,-X,X,'#4a5468','#8a9cb0',None); baldosas(k,3.,16,-X,X,1.7,'#5a6478','#6e7a8e','#20283a')
  for s in(-1,1):
    k.pared(X*s,3.,16,0,9.,'#38445a','#7a8ca4'); [k.li([(X*s,y,3.),(X*s,y,16)],5,'#20283a',.8,6) for y in(1.6,3.2,4.8,6.4)]; [k.li([(X*s,0,z),(X*s,9,z)],6,'#20283a',.8,z) for z in(4.4,6.,8.,10.5,13)]
    for y0,z in((3.4,5.2),(4.9,8.6)): p=k.p(X*s*.98,y0,z); u_=F0/z; l.ell(p[0],p[1],.24*u_,.42*u_,'#101828'); w=.5*u_; q=[(p[0],p[1]-.2*u_),(p[0]-s*1.5*u_,p[1]+.3*u_),(p[0]-s*2.3*u_,k.p(0,0,z)[1])]; l.line([(a,b) for a,b in q],w,'#4a90b8'); l.line(q,w*.6,'#a8e4f4'); l.line([(a+4,b-6) for a,b in q],w*.2,'#ffffff'); l.ell(q[2][0],q[2][1],1.1*u_,.24*u_,'#dcf6ff',.9)
  # la puerta: tres hojas de acero con remaches
  z=16; k.frente(-X,X,0,9,z,l.v(k.p(0,9,z)[1],k.p(0,0,z)[1],'#5a6a80','#3a4860','#28344a'))
  for a,b in((-8.4,-2.9),(-2.7,2.7),(2.9,8.4)):
    pa,pb=k.p(a,7.8,z),k.p(b,.1,z); l.rect(pa[0],pa[1],pb[0]-pa[0],pb[1]-pa[1],l.v(pa[1],pb[1],'#a85a4a','#7a3a44','#4a2438')); 
    for t in np.linspace(0,1,6): y=pa[1]+(pb[1]-pa[1])*t; l.rect(pa[0],y-7,pb[0]-pa[0],14,'#c88a6a' if 0<t<1 else '#2a2034'); l.rect(pa[0],y+5,pb[0]-pa[0],5,'#2a1428'); [l.ell(x,y-1,4.4,4.4,'#f0c4a0') for x in np.arange(pa[0]+12,pb[0]-4,26)]
    [l.rect(x-7,pa[1],14,pb[1]-pa[1],'#8a4a4a') or l.rect(x+7,pa[1],4,pb[1]-pa[1],'#2a1428') for x in np.linspace(pa[0]+40,pb[0]-40,3)]
  for x in(-2.8,2.8): p=k.p(x,3.8,z); q=[(p[0]+r.normal(0,8),p[1]),(p[0]+30*np.sign(-x),p[1]+90),(p[0]+70*np.sign(-x),k.p(0,0,z)[1]+36)]; l.line(q,46,'#5aa0c4'); l.line(q,26,'#c8f0fa'); l.line(q,9,'#ffffff')
  # volantes
  l.capa('volantes')
  for x,R in((-5.6,1.5),(5.6,1.5),(0,2.1)):
    p=k.p(x,4.6,14.6); u_=F0/14.6; l.c.set_line_width(.26*u_*1.0); 
    for w,c in((.34,'#1a1c2c'),(.24,'#d8a83a'),(.08,'#fff0b0')): l.line([(p[0]+math.cos(a)*R*u_,p[1]+math.sin(a)*R*u_) for a in np.linspace(0,6.4,40)],w*u_,c)
    [l.line([p,(p[0]+math.cos(a)*R*u_,p[1]+math.sin(a)*R*u_)],.20*u_,c_) or 0 for a in np.arange(.3,6.28,1.047) for c_ in('#1a1c2c',)]; [l.line([p,(p[0]+math.cos(a)*R*u_,p[1]+math.sin(a)*R*u_)],.11*u_,'#d8a83a') for a in np.arange(.3,6.28,1.047)]; l.ell(p[0],p[1],.36*u_,.36*u_,'#1a1c2c'); l.ell(p[0],p[1],.24*u_,.24*u_,'#ffe28a')
  l.capa()
  # pasarela y luces de alarma
  for y in(7.9,): k.li([(-X,y,13.8),(X,y,13.8)],60,'#1c2234',1,13.8); k.li([(-X,y+.2,13.8),(X,y+.2,13.8)],16,'#7a8ca8',1,13.8); [k.li([(x,y,13.8),(x,y+1.2,13.8)],14,'#5a6a88',1,13.8) for x in np.arange(-8,8.1,1.)]; k.li([(-X,y+1.2,13.8),(X,y+1.2,13.8)],16,'#a8bcd4',1,13.8)
  for x,z_ in((-7.9,6.4),(7.9,6.4),(-7.9,11),(7.9,11)): p=k.p(x,5.6,z_); s=6/z_; l.rect(p[0]-24*s,p[1]-14*s,48*s,60*s,'#1a1c2c'); l.ell(p[0],p[1]+10*s,20*s,26*s,'#ff5a4a'); l.ell(p[0]-5*s,p[1],7*s,10*s,'#ffe0d0'); l.glow(p[0],p[1]+10*s,430*s,'#ff4a3a',.55,'atop')
  for x,z_,a in((-3,5,1.8),(2.6,5.8,1.5),(0,8,2.2),(-5.4,7,1.4),(5.6,8.4,1.6)): charco(k,x,z_,a,2.2,'#8ad0e4',.55)
  l.capa('cajas')
  k.caja(-6.6,-5.4,0,1.2,7.2,8.4,'#c8923a'); k.caja(5.3,6.7,0,1.3,7.4,8.6,'#4a7a8a'); listo(l,'compuerta',792)
# ------------------------------------------------------------------ BÓVEDA
def boveda():
  l=Boceto(801); l.rect(0,0,W,H,l.v(0,H,'#0a0620','#2a1050','#4a1c6a')); l.glow(CX,420,1100,'#b46aff',.8); listo(l,'boveda-lejos',811,True)
  l=Boceto(803); r=l.r; k=Cam(l,480); 
  l.rect(-10,-10,W+20,H+20,l.v(0,H,'#120a2c','#241448','#140a28'))
  k.piso(3.,24,-14,14,'#2a2048','#6a4a9a',None)
  # losas en anillo alrededor del sello
  for R in(1.6,3.1,4.8,6.8,9.2,12): 
    P=[k.p(R*math.cos(a),0,9+R*math.sin(a)*.98) for a in np.linspace(0,6.283,80) if 9+R*math.sin(a)*.98>3.]; l.line(P,5,'#0e0820',.9)
  for a in np.linspace(0,6.283,25)[:-1]: k.li([(1.6*math.cos(a),0,9+1.6*math.sin(a)),(12*math.cos(a),0,max(3.,9+12*math.sin(a)))],4,'#0e0820',.8,8)
  def disco(R,c,cx=0,cz=9.): l.poly([k.p(cx+R*math.cos(a),0,cz+R*math.sin(a)) for a in np.linspace(0,6.283,60)[:-1]],c)
  disco(3.1,'#e8c04a'); disco(2.9,'#f4eefc')
  l.poly([k.p(2.9*math.cos(a),0,9+2.9*math.sin(a)) for a in np.linspace(math.pi/2,math.pi*1.5,30)]+[k.p(1.45*math.cos(a),0,9-1.45+1.45*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,20)]+[k.p(-1.45*math.cos(a),0,9+1.45+1.45*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,20)],'#160a2c'); disco(.42,'#f4eefc',0,7.55); disco(.42,'#160a2c',0,10.45); p=k.p(0,0,9); l.glow(p[0],p[1],760,'#c88aff',.5,'atop',.34)
  # columnas en dos filas y arcos
  for z in(21,17,13.4,10.2,7.4,5.):
    u_=F0/z; l.capa('columnas-cerca' if z==5. else 'columnas' if z==7.4 else '')
    for s in(-1,1):
      x=s*(6.6 if z>5.5 else 8.4); P=k.p(x,0,z); T=k.p(x,7.4,z); w=.62*u_; l.rect(P[0]-w*1.35,P[1]-.5*u_,w*2.7,.55*u_,'#4a3a72'); l.rect(P[0]-w,T[1],w*2,P[1]-T[1]-.4*u_,l.u(P[0]-w,P[0]+w,'#9a86c8','#5a4688','#1c1238') if s<0 else l.u(P[0]-w,P[0]+w,'#1c1238','#5a4688','#9a86c8')); [l.line([(P[0]+w*t,T[1]),(P[0]+w*t,P[1]-.5*u_)],.05*u_,'#1c1238',.8,smooth=False) for t in(-.6,-.2,.2,.6)]
      l.rect(P[0]-w*1.4,T[1]-.4*u_,w*2.8,.5*u_,'#6a589c'); y=k.p(x,3.4,z)[1]; l.rect(P[0]-.10*u_-s*w*1.1,y,.2*u_,.7*u_,'#2a1c30'); X_=P[0]-s*w*1.1; l.poly([(X_-.26*u_,y),(X_-.10*u_,y-.5*u_),(X_,y-1.0*u_),(X_+.12*u_,y-.46*u_),(X_+.26*u_,y)],'#b45aff'); l.poly([(X_-.14*u_,y),(X_,y-.62*u_),(X_+.14*u_,y)],'#f4d8ff'); l.glow(X_,y-.3*u_,2.6*u_,'#b45aff',.6,'atop')
    A=[k.p(-6.6+13.2*t,7.4+2.2*math.sin(math.pi*t),z) for t in np.linspace(0,1,24)] if z>5.5 else None
    if A: l.line(A,.62*u_,'#4a3a72'); l.line([(a,b-.18*u_) for a,b in A],.12*u_,'#a890d8',.8)
  # puerta redonda al fondo
  l.capa('sello')
  p=k.p(0,3.6,22.); u_=F0/22.; [l.ell(p[0],p[1],R*u_,R*u_,c) for R,c in((4.0,'#1c1238'),(3.7,'#c89a3a'),(3.4,'#3a2a5c'),(2.7,'#1c1238'),(2.5,'#5a4688'))]; [l.ell(p[0]+3.05*u_*math.cos(a),p[1]+3.05*u_*math.sin(a),.2*u_,.2*u_,'#ffe28a') for a in np.linspace(0,6.283,17)[:-1]]
  l.poly([(p[0]+2.2*u_*math.cos(a)*(1 if i%2 else .55),p[1]+2.2*u_*math.sin(a)*(1 if i%2 else .55)) for i,a in enumerate(np.linspace(0,6.283,17)[:-1])],'#c89aff'); l.ell(p[0],p[1],.8*u_,.8*u_,'#120826'); l.ell(p[0],p[1],.42*u_,.42*u_,'#f4d8ff'); l.glow(p[0],p[1],620,'#c88aff',.7,'atop')
  l.capa()
  for x,z,a in((-3.6,5.2,1.5),(4,6,1.3),(-5.4,8,1.2),(5.6,9.6,1.6)): P=k.p(x,0,z); l.poly([(P[0]+math.cos(t)*a*F0/z*(1+.24*math.sin(t*5+x)),P[1]+math.sin(t)*a*.26*F0/z*(1+.24*math.cos(t*4))) for t in np.linspace(0,6.28,26)[:-1]],'#0a0418',soft=True); l.line([(P[0]-a*.5*F0/z,P[1]-a*.10*F0/z),(P[0]+a*.1*F0/z,P[1]-a*.15*F0/z)],6,'#c89aff',.7)
  listo(l,'boveda',812)
# ------------------------------------------------------------------ PANTANO (dohyo de Neil)
def loto(l,x,y,w,c):
  """Loto abierto: tres coronas de pétalos con punta."""
  for j,(R,n,ab) in enumerate(((1.,7,1.35),(.82,5,.95),(.62,3,.45))):
    for a in np.linspace(-ab,ab,n)[np.argsort(-np.abs(np.linspace(-ab,ab,n)))]:
      ux,uy=math.sin(a),-math.cos(a)*.82-.06; px,py=-uy,ux; T=(x+ux*w*R,y+uy*w*R); g=.20*w*(1.1-j*.1); m=(x+ux*w*R*.52,y+uy*w*R*.52); col=mix(c,'#ffffff',.18+.22*j)
      l.poly([(x,y),(m[0]+px*g,m[1]+py*g),T,(m[0]-px*g,m[1]-py*g)],l.v(y-w,y,mix(col,'#ff5a9a',.28),col),soft=True); l.line([(x+ux*w*.2,y+uy*w*.2),(x+ux*w*R*.85,y+uy*w*R*.85)],max(1.5,w*.02),mix(c,'#b02a6a',.45),.5); l.line([(m[0]+px*g*.9,m[1]+py*g*.9),T],max(1.5,w*.022),mix(c,'#8a1c50',.5),.7); l.line([(m[0]-px*g*.9,m[1]-py*g*.9),T],max(1.5,w*.022),mix(c,'#8a1c50',.5),.7)
  l.ell(x,y-w*.10,w*.14,w*.08,'#ffd84a')
def pantano():
  l=Boceto(821); cielo(l,('#0e3a5c','#1f6a7a','#5aa88a','#e8e8a0'),640,822,'#bfe8c8',.7,'#1c4a5c'); l.glow(2060,250,760,'#f4ffd0',.8); l.ell(2060,250,96,96,'#fffff0'); ridge(l,628,190,823,l.v(420,628,'#2a6a70','#7ab898'),sharp=1.2)
  for i in range(34): r=l.r; x=r.random()*W; h=120+r.random()*230; l.line([(x,640),(x+r.normal(0,8),640-h)],7+r.random()*10,'#1c4a50'); l.ell(x+r.normal(0,10),640-h,70+r.random()*70,34+r.random()*30,'#24605c'); l.ell(x-20,630-h,44,18,'#4a9a7a',.8)
  l.rect(0,626,W,340,l.v(626,940,'#a8d8a8','#2f7a7a','#0e3a4a')); [l.line([(x,y),(x+30+q*140,y)],2+q*4,'#eaffd8' if r.random()<.5 else '#1c5a64',.5) for _ in range(300) for q in[r.random()**1.5] for x,y in[(r.random()*W,634+q*200)]]; l.fog(560,720,'#d8f8d8',.6,9); listo(l,'pantano-lejos',831,True)
  l=Boceto(823); r=l.r; k=Cam(l,540)
  def mangle(x,y,h,w,sem):
    q=np.random.default_rng(sem); c=('#6a7a5a','#3c5248','#16282c'); l.poly([(x-w*.3,y-h),(x+w*.3,y-h),(x+w*.42,y-h*.34),(x+w*.30,y-h*.22),(x-w*.30,y-h*.22),(x-w*.42,y-h*.34)],l.u(x-w*.5,x+w*.5,*c)); 
    for t in np.linspace(-1,1,9): l.line([(x+t*w*.2,y-h*.30),(x+t*w*.75,y-h*.16),(x+t*w*1.25,y+6)],w*.14,c[1]); l.line([(x+t*w*.2-3,y-h*.30),(x+t*w*.75-4,y-h*.16),(x+t*w*1.25-4,y+4)],w*.035,'#a8bc8a',.7)
    for i in range(16): a=q.uniform(-1,1); X=x+a*w*2.6; Y=y-h+q.uniform(-90,40); l.ell(X,Y,w*.62,w*.30,mix('#1f5a3a','#4a9a4a',q.random())); l.ell(X-w*.12,Y-w*.10,w*.36,w*.12,'#a8dc6a',.7)
    for i in range(12): X=x+q.uniform(-2.4,2.4)*w; L=q.uniform(.12,.34)*h; Y=y-h+30; l.line([(X,Y),(X+q.normal(0,6),Y+L*.6),(X+q.normal(0,9),Y+L)],4,'#3f7a44',.9)
  l.rect(-10,690,W+20,H,l.v(690,H,'#3a8a80','#1c5560','#0c2c3a')); [l.line([(x,y),(x+50+q*200,y+r.normal(0,1))],2+q*5,'#c8f4d0' if r.random()<.5 else '#0e3a48',.5) for _ in range(260) for q in[r.random()] for x,y in[(r.random()*W,694+q*250)]]
  l.capa('mangles-lejos'); mangle(760,700,420,84,3); mangle(2400,700,440,88,4); l.capa('mangles'); mangle(240,716,640,150,1); mangle(2850,716,690,165,2); l.capa()
  def hoja(x,y,w,c='#4aa84a',flor=None): l.ell(x,y+w*.05,w*1.02,w*.24,'#0c2c30'); l.poly([(x+w*math.cos(a),y+w*.22*math.sin(a)) for a in np.linspace(-.25,5.85,34)]+[(x,y)],l.u(x-w,x+w,mix(c,'#eaff9a',.5),c,mix(c,'#0c2c30',.45))); [l.line([(x,y),(x+w*.9*math.cos(a),y+w*.2*math.sin(a))],2.6,mix(c,'#0c2c30',.45),.7) for a in np.linspace(0,5.6,9)]; flor and loto(l,x,y-w*.04,w*.42,flor)
  for x,y,w,f in((980,742,120,None),(1210,722,84,'#ff8ac0'),(2080,730,110,'#fff0f8'),(1870,716,70,None),(560,760,150,'#ff8ac0'),(2560,764,160,None),(2300,744,96,None)): hoja(x,y,w,'#4aa84a',f)
  # dohyo de arcilla con balas de paja
  l.poly([(330,H+10),(640,772),(2432,772),(2742,H+10)],l.v(772,H,'#e0b888','#b08a62','#6a4c40')); l.poly([(640,772),(700,748),(2372,748),(2432,772)],'#f4d8a8'); l.line([(640,772),(2432,772)],7,'#5a3a38'); [l.line([(2*x-CX,H),(x,776)],2.4,'#7a5a4a',.35,smooth=False) for x in range(760,2400,150)]
  E_=[(CX+920*math.cos(a),858+76*math.sin(a)) for a in np.linspace(0,6.283,46)]
  for (a,b),(c_,d) in zip(E_,E_[1:]): l.line([(a,b+7),(c_,d+7)],30,'#5a3a38'); l.line([(a,b),(c_,d)],24,'#e8c472'); l.line([(a,b-6),(c_,d-6)],6,'#fff0b8',.8)
  for i in range(0,46,2): a,b=E_[i%45]; l.line([(a-7,b-13),(a+7,b+13)],5,'#8a5a3a',.9)
  [l.line([(CX+d*120,834),(CX+d*120,884)],13,'#ffffff') for d in(-1,1)]
  # techo colgante de santuario y cuerda gruesa
  l.capa('techo')
  l.poly([(860,150),(2212,150),(2330,236),(742,236)],l.v(150,236,'#5a4a3a','#2a2230')); [l.line([(880+i*47,152),(770+i*54.5,234)],5,'#8a7450',.8,smooth=False) for i in range(29)]; l.poly([(1010,60),(2062,60),(2212,154),(860,154)],l.v(60,154,'#7a6448','#4a3c34')); [l.line([(1020+i*37,62),(880+i*47,152)],5,'#a88c5a',.8,smooth=False) for i in range(29)]; l.rect(742,232,1588,20,'#c83a3c'); l.rect(742,230,1588,5,'#ffd070')
  P=[(790+i*(1492/40),276+52*math.sin(math.pi*i/40)) for i in range(41)]; [l.ell(x,y,28,21,'#e8d8a8' if i%2 else '#c8b078',rot=.6) or l.line([(x-15,y+10),(x+13,y-12)],4,'#7a5a3a',.8) for i,(x,y) in enumerate(P)]; [l.poly([(x-15,y),(x+15,y),(x+3,y+38),(x+24,y+38),(x-8,y+92),(x,y+48),(x-19,y+48)],'#ffffff') for x,y in((1080,318),(1385,336),(1690,336),(1990,318))]
  l.capa('colgantes')
  for x,c in((770,'#6a4ae0'),(2302,'#e04a5a')): l.line([(x,250),(x,420)],11,c); [l.line([(x+d*8,420),(x+d*16,560)],9,mix(c,'#ffffff',.12*abs(d))) for d in range(-3,4)]; l.ell(x,420,26,17,'#ffd070')
  for x,y in((1000,470),(2072,470),(420,520),(2650,520)): l.line([(x,y-120),(x,y-56)],4,'#2a2030'); l.ell(x,y,44,56,l.u(x-44,x+44,'#fff4c0','#ffb84a','#c8562a')); [l.line([(x-42,y+q*18),(x,y+q*18+7),(x+42,y+q*18)],3,'#a8442a',.6) for q in(-2,-1,0,1,2)]; l.rect(x-17,y-64,34,11,'#2a2030'); l.rect(x-17,y+52,34,10,'#2a2030'); l.glow(x,y,330,'#ffc85a',.6,'atop')
  listo(l,'pantano',832)
  l=Boceto(825); r=l.r
  for i in range(46): x=(r.random()*620-60) if i%2 else W-(r.random()*620-60); h=170+r.random()*330; b=r.normal(0,30); l.line([(x,H+10),(x+b*.4,H-h*.6),(x+b,H-h)],7+r.random()*6,mix('#1c4a30','#3f8a44',r.random())); i%3==0 and (l.ell(x+b,H-h-26,12,40,'#7a4a30'),l.line([(x+b,H-h-64),(x+b+2,H-h-92)],3,'#7a4a30'))
  hoja(300,930,210,'#3a8a3e','#ff8ac0'); hoja(2790,940,230,'#3a8a3e'); listo(l,'pantano-frente',833)
# ------------------------------------------------------------------ CLUB EQUILIBRIO
def cobra(l,x,y,s,c='#2f9a5a'):
  """Cobra erguida: la del sistema de agarrar y golpear."""
  P=[(x-90*s,y+150*s),(x+70*s,y+158*s),(x+96*s,y+112*s),(x-30*s,y+104*s),(x-70*s,y+66*s),(x+34*s,y+40*s),(x+30*s,y-10*s),(x,y-60*s)]
  l.line(P,44*s,'#10281c'); l.line(P,32*s,c); l.line([(a-4*s,b-5*s) for a,b in P],8*s,mix(c,'#ffffff',.45),.8)
  l.poly([(x,y-168*s),(x+40*s,y-150*s),(x+82*s,y-96*s),(x+66*s,y-30*s),(x+16*s,y+4*s),(x-16*s,y+4*s),(x-66*s,y-30*s),(x-82*s,y-96*s),(x-40*s,y-150*s)],'#10281c',soft=True); l.poly([(x,y-158*s),(x+34*s,y-142*s),(x+70*s,y-94*s),(x+56*s,y-36*s),(x+13*s,y-4*s),(x-13*s,y-4*s),(x-56*s,y-36*s),(x-70*s,y-94*s),(x-34*s,y-142*s)],l.v(y-160*s,y,mix(c,'#ffffff',.2),c),soft=True)
  [l.line([(x-(26-q*2)*s,y-(92-q*17)*s),(x+(26-q*2)*s,y-(92-q*17)*s)],8*s,'#f4e6a0') for q in range(6)]; l.ell(x,y-128*s,30*s,26*s,mix(c,'#ffffff',.12)); [l.ell(x+d*14*s,y-132*s,7*s,5*s,'#ffd23a') or l.ell(x+d*14*s,y-132*s,2.4*s,5*s,'#101010') for d in(-1,1)]; l.line([(x,y-108*s),(x,y-84*s)],5*s,'#e0304a'); [l.line([(x,y-86*s),(x+d*10*s,y-70*s)],4*s,'#e0304a') for d in(-1,1)]
def rosa(l,x,y,s):
  l.line([(x,y+150*s),(x-10*s,y+60*s),(x,y)],15*s,'#1f6a3a'); [l.poly([(x-8*s+d*2*s,y+t*s),(x+d*70*s,y+(t-34)*s),(x+d*92*s,y+(t+4)*s),(x+d*44*s,y+(t+22)*s)],'#3a9a4a',soft=True) for d,t in((1,86),(-1,112))]; [l.poly([(x-14*s,y+t*s),(x-34*s,y+(t-9)*s),(x-13*s,y+(t+13)*s)],'#1f6a3a') for t in(60,96,128)]
  for R,n,c in((84,7,'#a81c4a'),(64,6,'#d8305e'),(44,5,'#f0588a'),(24,4,'#ffa0c0')): [l.ell(x+R*.55*s*math.cos(a),y-20*s+R*.5*s*math.sin(a),R*.52*s,R*.46*s,c) or l.line([(x+R*.55*s*math.cos(a)+R*.44*s*math.cos(q),y-20*s+R*.5*s*math.sin(a)+R*.40*s*math.sin(q)) for q in np.linspace(a-1.1,a+1.1,8)],3.4*s,mix(c,'#ffffff',.4),.8) for a in np.linspace(R*.1,6.283+R*.1,n+1)[:-1]]
def yin(l,x,y,s):
  """El emblema: yin y yang con las astas girando alrededor, sobre un disco claro."""
  e=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'emblema.json'))); R=168*s; l.ell(x,y,R*.97,R*.97,'#fff4d8')
  for q in e['contornos']: l.poly([(x+a*R,y+b*R) for a,b in q],'#14101c')
  a,b,r=e['ojo_claro']; l.ell(x+a*R,y+b*R,r*R*1.1,r*R*1.1,'#fff4d8'); a,b,r=e['ojo_oscuro']; l.ell(x+a*R,y+b*R,r*R*1.1,r*R*1.1,'#14101c')
def club():
  l=Boceto(841); cielo(l,('#4a8ad0','#8ac0ea','#d8ecf4','#fff0d8'),640,842,'#ffffff',.9,'#a8c0dc'); ridge(l,640,250,843,l.v(380,640,'#4a8a7a','#a8ccb0'),sharp=1.2); ridge(l,660,120,847,l.v(540,660,'#3a7a5a','#7ab88a')); r=l.r
  for i in range(420): x=r.random()*W; y=520+r.random()*170; s=(y-470)/220*22; c=('#d8785a','#e8b48a','#c85a4a','#f0dcc0','#b86a5a')[i%5]; l.rect(x,y,s*1.3,s,c); l.rect(x,y-s*.3,s*1.4,s*.36,mix(c,'#5a2030',.5)); r.random()<.4 and l.rect(x+s*.3,y+s*.3,s*.3,s*.35,'#4a5a7a')
  listo(l,'club-lejos',851,True)
  l=Boceto(843); r=l.r; k=Cam(l,440); X,Y1,Zf=8.2,6.0,11.5
  k.q([(-X,Y1,3.),(X,Y1,3.),(X,Y1,Zf),(-X,Y1,Zf)],l.v(0,300,'#6a5a5a','#c8b4a0')); [k.li([(-X,Y1,z),(X,Y1,z)],26,'#5a3a30',1,z) for z in(4,5.4,7,9)]; k.li([(0,Y1,3.),(0,Y1,Zf)],20,'#5a3a30',1,6)
  # tatami azul y rojo
  z=3.
  while z<Zf-.1:
    for i in range(12): x=-X-.2+i*1.4; c=('#2a6ad8','#d8343c')[(i+int(round(z/1.42)))%2]; k.q([(x,0,z),(x+1.4,0,z),(x+1.4,0,min(Zf,z+1.42)),(x,0,min(Zf,z+1.42))],mix(c,'#ffffff',.06+.1*r.random())); k.li([(x+.1,0,z+.1),(x+1.3,0,z+.1)],3,mix(c,'#ffffff',.4),.6)
    k.li([(-X,0,z),(X,0,z)],5,'#141a34',.9); z+=1.42
  [k.li([(-X-.2+i*1.4,0,3.),(-X-.2+i*1.4,0,Zf)],5,'#141a34',.9,6) for i in range(13)]
  for s in(-1,1):
    k.pared(X*s,3.,Zf,0,Y1,'#d8c8b0','#f4ead8'); k.pared(X*s*.998,3.,Zf,0,1.0,'#8a2f38','#b84a4a'); k.li([(X*s,1.0,3.),(X*s,1.0,Zf)],8,'#e8b83a',1,6)
    for a,b in((3.6,5.2),(6.0,7.8),(8.6,10.6)):
      k.pared(X*s*.995,a,b,1.7,4.6,'#4a3030','#6a4440'); xa,xb=k.p(X*s*.99,0,a+.12)[0],k.p(X*s*.99,0,b-.12)[0]; l.c.save(); P=[k.p(X*s*.99,1.86,a+.12),k.p(X*s*.99,1.86,b-.12),k.p(X*s*.99,4.44,b-.12),k.p(X*s*.99,4.44,a+.12)]; l.c.new_path(); [l.c.line_to(*p) for p in P]; l.c.close_path(); l.op('normal'); l.c.set_operator(0); l.c.fill(); l.c.restore(); l.op('normal'); k.li([(X*s*.985,1.8,(a+b)/2),(X*s*.985,4.5,(a+b)/2)],11,'#4a3030',1,(a+b)/2); k.li([(X*s*.985,3.2,a),(X*s*.985,3.2,b)],11,'#4a3030',1,(a+b)/2); k.q([(X*s*.93,.01,a),(X*s*.93,.01,b),(X*s*.40,.01,b+.6),(X*s*.40,.01,a-.2)],'#fff8d8',.22,op='atop')
  # muro del fondo: mural con los símbolos y la pirámide
  A,B=k.p(-X,Y1,Zf),k.p(X,0,Zf); l.rect(A[0],A[1],B[0]-A[0],B[1]-A[1],l.v(A[1],B[1],'#fff6e6','#e8d8c0')); u_=F0/Zf; l.rect(A[0],B[1]-1.0*u_,B[0]-A[0],1.0*u_,'#a83a42'); l.rect(A[0],B[1]-1.04*u_,B[0]-A[0],6,'#e8b83a')
  Y=lambda y:k.p(0,y,Zf)[1]; XX=lambda x:k.p(x,0,Zf)[0]
  l.rect(XX(-3.9),Y(5.7),XX(3.9)-XX(-3.9),Y(1.35)-Y(5.7),'#2a1a28'); l.rect(XX(-3.8),Y(5.6),XX(3.8)-XX(-3.8),Y(1.45)-Y(5.6),l.v(Y(5.6),Y(1.45),'#fffaf0','#f0e2cc'))
  yin(l,XX(0),Y(3.42),.68); cobra(l,XX(-2.55),Y(3.78),.66); rosa(l,XX(2.55),Y(3.95),.80); l.text('EQUILIBRIO',XX(0),Y(5.17),54,'#a81c2c','Pincel'); l.text('DEL DÉBIL, FUERTE · DEL FUERTE, NOBLE',XX(0),Y(1.74),30,'#2a1a28','Pincel')
  for x,t,c in((-6.2,'용기','#2f9a5a'),(6.8,'조화','#2a6ad8')): l.rect(XX(x)-38,Y(5.3),76,Y(1.5)-Y(5.3),'#2a1a28'); l.rect(XX(x)-32,Y(5.22),64,Y(1.58)-Y(5.22),c); [l.text(ch,XX(x),Y(4.4-1.3*j),50,'#ffffff') for j,ch in enumerate(t)]
  # pirámide de cinco niveles
  px,py=XX(-5.0)+6,Y(1.5); 
  for x0 in(XX(4.95)-4,):
    for j,(c,w) in enumerate((('#e8505a',1.),('#f0983a',.82),('#f0d03a',.64),('#4ab86a',.46),('#3a8ae0',.28))): y0=Y(1.55)-j*34; l.poly([(x0-82*w,y0),(x0+82*w,y0),(x0+82*(w-.18),y0-32),(x0-82*(w-.18),y0-32)],l.u(x0-82*w,x0+82*w,mix(c,'#ffffff',.3),c,mix(c,'#2a1a28',.3))); l.line([(x0-82*w,y0),(x0+82*w,y0)],3,'#2a1a28')
  # repisa con cintas y trofeos
  for i,c in enumerate(('#ffffff','#ffe04a','#4ab86a','#3a8ae0','#e8505a','#1a1a22')): x=XX(-5.4)+i*17; l.line([(x,Y(3.6)),(x,Y(2.2))],11,c); l.line([(x-3,Y(3.6)),(x-3,Y(2.2))],3,mix(c,'#ffffff',.5),.7)
  l.rect(XX(-5.5),Y(3.72),118,9,'#5a3a30')
  l.capa('sacos')
  for x,s_ in((-6.9,1),(6.9,-1)):
    p=k.p(x,Y1,6.6); q=k.p(x,3.3,6.6); g=k.p(x,1.1,6.6); l.line([p,q],6,'#3a3a4a'); l.poly([(q[0]-46,q[1]),(q[0]+46,q[1]),(g[0]+50,g[1]),(g[0]-50,g[1])],l.u(q[0]-50,q[0]+50,'#ff6a5a','#c8303a','#5a1428')); [l.rect(q[0]-49,q[1]+(g[1]-q[1])*t,98,12,'#f4ead8') for t in(.2,.72)]
  l.capa()
  for z in(4.8,8.): 
    for x in(-3.4,3.4): p=k.p(x,Y1-.2,z); s=6/z; l.rect(p[0]-150*s,p[1],300*s,20*s,'#fffce8'); l.glow(p[0],p[1]+20*s,560*s,'#fff4c8',.45,'atop',.5)
  l.capa('bancas')
  k.caja(-7.6,-6.5,0,.55,4.9,6.0,'#5a3a30'); k.caja(6.4,7.6,0,.5,4.9,6.0,'#5a3a30'); listo(l,'club',852,con=1.05)
TODO=dict(pasillo=pasillo,calle=calle,escalera=escalera,barco=barco,compuerta=compuerta,boveda=boveda,pantano=pantano,club=club)
if __name__=='__main__':
  for n in(sys.argv[1:] or TODO): TODO[n]()
