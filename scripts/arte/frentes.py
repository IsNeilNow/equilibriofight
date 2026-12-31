"""Primer plano desenfocado de cada escenario: siluetas oscuras por las orillas y el borde de abajo, que pasan delante de los luchadores sin taparlos.
Desde la raíz del juego: python3 scripts/arte/frentes.py [nombre…]"""
import sys,os; sys.path.insert(0,'scripts/arte')
from fondos_historia import *
import cv2
SAL=os.environ.get('SALIDA','src/assets/escenarios')
L_=W; mi=lambda x:L_-x      # espejo
def cabezas(l,y,c,sem,x0=-40,x1=W+40,manos=True):
  """Primera fila del público, de espaldas: cabezas de animales y puños en alto solo por las orillas."""
  r=np.random.default_rng(sem); x=x0
  while x<x1:
    R=r.uniform(40,56); cy=y+r.uniform(0,16); k=int(r.integers(7)); col=mix(c,'#000000',r.uniform(0,.35)); l.poly([(x-R*1.7,H+20),(x-R*1.5,cy+R*1.5),(x-R*.7,cy+R*.9),(x+R*.7,cy+R*.9),(x+R*1.5,cy+R*1.5),(x+R*1.7,H+20)],col,soft=True); l.ell(x,cy+R*.35,R,R*.95,col)
    if k==0: [l.poly([(x+d*R*.92,cy+R*.1),(x+d*R*.74,cy-R*.95),(x+d*R*.12,cy-R*.45)],col) for d in(-1,1)]            # gata
    elif k==1: [l.ell(x+d*R*.72,cy-R*.40,R*.36,R*.36,col) for d in(-1,1)]                                                 # oso
    elif k==2: [l.poly([(x+d*R*.30,cy-R*.4),(x+d*R*.42,cy-R*1.35),(x+d*R*.78,cy-R*.25)],col) for d in(-1,1)]             # yegua
    elif k==3: [l.ell(x+d*R*.62,cy-R*.52,R*.27,R*.30,col) for d in(-1,1)]                                                 # rana
    elif k==4: [l.line([(x+d*R*.6,cy),(x+d*R*1.35,cy-R*.5-q*R*.28)],R*.17,col) for d in(-1,1) for q in range(3)]         # ajolote
    elif k==5: l.poly([(x-R*.28,cy-R*.4),(x-R*.05,cy-R*1.25),(x+R*.12,cy-R*.75),(x+R*.34,cy-R*1.12),(x+R*.36,cy-R*.35)],col)      # cresta
    else: l.poly([(x-R*1.25,cy-R*.10),(x,cy-R*1.05),(x+R*1.25,cy-R*.10)],col)                                             # sombrero
    if manos and abs(x-W/2)>930 and r.random()<.5: s=r.choice((-1,1)); hx_,hy=x+s*R*1.3,cy-r.uniform(60,130); l.line([(x+s*R*1.1,cy+R*1.6),(x+s*R*1.5,cy+R*.2),(hx_,hy)],R*.44,col); l.ell(hx_,hy-R*.2,R*.34,R*.38,col)
    x+=R*r.uniform(2.5,3.2)
def fronda(l,x,y,sd,L,c,n=7,ab=(.05,1.1)):
  for i in range(n):
    a=ab[0]+(ab[1]-ab[0])*i/max(1,n-1); ex,ey=x+sd*math.cos(a)*L,y+math.sin(a)*L; mx,my=x+sd*math.cos(a)*L*.5,y+math.sin(a)*L*.5-L*.13
    l.line([(x,y),(mx,my),(ex,ey)],9,c)
    for t in np.linspace(.12,1,17): px=(1-t)**2*x+2*t*(1-t)*mx+t*t*ex; py=(1-t)**2*y+2*t*(1-t)*my+t*t*ey; l.line([(px,py),(px+sd*14,py+(74-40*t))],8,c)
def hojas(l,x,y,sd,c,sem,n=9,L=150):
  r=np.random.default_rng(sem)
  for i in range(n):
    px,py=x+sd*r.random()*260,y+r.random()*240; l.line([(x,y-40),(px,py)],8,c)
    for k in range(8): a=.15+r.random()*1.1; q=L*(.6+r.random()*.6); X=px+sd*k*16; l.poly([(X,py),(X+sd*math.cos(a)*q*.5+6,py+math.sin(a)*q*.5-12),(X+sd*math.cos(a)*q,py+math.sin(a)*q),(X+sd*math.cos(a)*q*.45-4,py+math.sin(a)*q*.5+8)],c)
def matas(l,c,sem,x0,x1,h,n=90,ab=.3):
  r=np.random.default_rng(sem)
  for i in range(n): x=x0+(x1-x0)*r.random(); tuft(l,x,H+16,h*(.45+r.random()*.7),[c,mix(c,'#000000',.4)],5,ab,8)
def tronco(l,x,w,y0,y1,c): l.poly([(x-w*.5,y0),(x+w*.5,y0),(x+w*.56,y1),(x-w*.56,y1)],l.u(x-w*.5,x+w*.5,mix(c,'#000000',.45),c,mix(c,'#000000',.6)))
def farolito(l,x,y,s,c,luz): l.line([(x,-10),(x,y-60*s)],6*s,c); l.ell(x,y,46*s,60*s,luz); [l.line([(x-44*s,y+q*20*s),(x,y+q*20*s+7*s),(x+44*s,y+q*20*s)],5*s,mix(luz,'#000000',.5)) for q in(-2,-1,0,1,2)]; l.rect(x-18*s,y-70*s,36*s,13*s,c); l.rect(x-18*s,y+56*s,36*s,12*s,c)
def soga_(l,P,w,c):
  for (a,b),(d,e) in zip(P,P[1:]):
    q=[(a+(d-a)*t,b+(e-b)*t+math.sin(math.pi*t)*46) for t in np.linspace(0,1,24)]; l.line(q,w,mix(c,'#000000',.55)); l.line([(x,y-w*.18) for x,y in q],w*.5,c); [l.line([(x-w*.35,y+w*.4),(x+w*.35,y-w*.4)],w*.16,mix(c,'#000000',.6)) for x,y in q[1:-1]]
def dojang(l):
  for x in(20,mi(20)): tronco(l,x,120,-10,H+10,'#5a2c1a')
  for x,s in((250,1.),(mi(270),1.1)):
    l.poly([(x-90*s,H+10),(x-100*s,H-84*s),(x+100*s,H-84*s),(x+90*s,H+10)],'#2a3a44'); l.line([(x,H-80*s),(x-26*s,H-170*s),(x+24*s,H-240*s),(x-10*s,H-300*s)],24*s,'#3a2418'); [l.ell(x+dx*s,H-dy*s,rx*s,ry*s,c) for dx,dy,rx,ry,c in((-70,246,84,36,'#244a34'),(60,296,92,40,'#2c5a3c'),(-20,350,88,38,'#204430'),(96,214,64,28,'#244a34'))]
  farolito(l,120,330,1.4,'#1a1014','#e8a84a'); farolito(l,mi(130),300,1.3,'#1a1014','#e8a84a')
def bangkok(l): cabezas(l,884,'#2a1440',5); [ (tronco(l,x,86,300,H+10,'#8a1c3a' if x<900 else '#1c3a8a'),l.ell(x,300,50,24,'#d8a83a')) for x in(-6,mi(-6))]
def palestra(l):
  hojas(l,-30,40,1,'#3a4a22',3,10,120); hojas(l,W+30,40,-1,'#3a4a22',4,10,120); matas(l,'#5a5a2a',6,-40,420,150,70); matas(l,'#5a5a2a',7,2680,W+40,150,70)
  for x,s in((70,1.25),(mi(60),1.35)): l.poly([(x-110*s,H+20),(x-120*s,H-140*s),(x-70*s,H-176*s),(x+80*s,H-160*s),(x+122*s,H-120*s),(x+108*s,H+20)],'#8a7a66',soft=True); [l.line([(x-90*s+q*36*s,H-150*s),(x-92*s+q*37*s,H+10)],9*s,'#5a4c44') for q in range(6)]
def roda(l):
  fronda(l,-60,60,1,560,'#1a4a2a',7,(.0,1.15)); fronda(l,W+60,40,-1,600,'#1a4a2a',7,(.0,1.15)); cabezas(l,890,'#3a1c3a',8)
def arrozal(l):
  matas(l,'#2a4a24',9,-40,620,250,120,.5); matas(l,'#2a4a24',10,2440,W+40,250,120,-.2); hojas(l,-30,0,1,'#1c3a24',11,9,170); hojas(l,W+30,0,-1,'#1c3a24',12,9,170)
def arena(l): cabezas(l,882,'#3a1240',11); [ (tronco(l,x,86,300,H+10,'#3a3a52'),l.rect(x-60,400,120,190,c)) for x,c in((-4,'#1c4aa8'),(mi(-4),'#a81c2c'))]
def tatami(l):
  for x0,sd in((-40,1),(W+40,-1)):
    for i in range(9): l.line([(x0+sd*i*52,-10),(x0+sd*(i*58+20),70+i*4),(x0+sd*(i*60+50),260-i*18)],6,'#6a5a40')
    for j in range(5): l.line([(x0,40+j*52),(x0+sd*240,70+j*44),(x0+sd*(500-j*30),20+j*34)],6,'#6a5a40')
    for dx,dy,R,c in((90,300,58,'#2f6a5a'),(250,220,44,'#7a5a24'),(390,150,50,'#2a4a6a')): l.ell(x0+sd*dx,dy,R,R,c); l.ell(x0+sd*dx-R*.3,dy-R*.35,R*.26,R*.2,'#c8e0d8')
  for x,s in((120,1.2),(mi(140),1.3)): l.poly([(x-86*s,H+10),(x-104*s,H-90*s),(x-84*s,H-200*s),(x+84*s,H-200*s),(x+104*s,H-90*s),(x+86*s,H+10)],l.u(x-100*s,x+100*s,'#5a3420','#7a4a2c','#2a160e')); [l.line([(x-98*s,H-y*s),(x,H-y*s+14*s),(x+98*s,H-y*s)],13*s,'#1c1216') for y in(60,170)]
def muelle(l):
  P=[(-60,900),(640,892),(1536,908),(2432,892),(W+60,900)]; soga_(l,P,24,'#a07a4c')
  for x,s in((60,1.),(mi(60),1.)): tronco(l,x,120,560,H+10,'#5a3c2c'); [l.line([(x-66,640+k*22),(x,650+k*22),(x+66,638+k*22)],17,'#a07a4c') for k in range(4)]
  for x in(640,1536,2432): tronco(l,x,54,882,H+10,'#5a3c2c'); l.ell(x,882,28,10,'#7a5640')
def bosque(l):
  for x,w in((-30,260),(mi(-30),280)): tronco(l,x,w,-10,H+10,'#16262e')
  hojas(l,60,0,1,'#12302a',21,11,150); hojas(l,W-60,0,-1,'#12302a',22,11,150)
  for sd,x in((1,150),(-1,mi(150))): [l.line([(x,H+10),(x+sd*(60+k*46),H-150+k*14),(x+sd*(150+k*70),H-60+k*6)],13,'#1c4034') for k in range(5)]
  for sd,x in((1,330),(-1,mi(330))):
    for a in np.linspace(-1.2,1.2,9): ex,ey=x+math.sin(a)*170,H-math.cos(a)*170; l.line([(x,H+10),(ex,ey)],8,'#1c4a38'); [l.line([(x+(ex-x)*t,H+(ey-H)*t),(x+(ex-x)*t+math.cos(a)*26*(1-t*.5)*d,H+(ey-H)*t-20*(1-t*.5))],7,'#1c4a38') for t in np.linspace(.25,.95,8) for d in(-1,1)]
def abismo(l):
  for i,(x,h) in enumerate(((30,760),(150,560),(270,400),(mi(30),800),(mi(160),600),(mi(290),380))):
    q=[(x+math.sin(k*.8+i)*40*(k/9),H+20-h*k/9) for k in range(10)]; l.line(q,18,'#0c2a4a'); [l.poly([(q[k][0],q[k][1]),(q[k][0]+d*50,q[k][1]-44),(q[k][0]+d*118,q[k][1]-52),(q[k][0]+d*58,q[k][1]+8)],'#0e3450',soft=True) for k in range(1,10) for d in(-1,1)]
  for x,s in((420,1.),(mi(450),1.1)): l.poly([(x-190*s,H+20),(x-120*s,H-70*s),(x-20*s,H-96*s),(x+90*s,H-60*s),(x+190*s,H+20)],'#0c2244',soft=True)
def barco(l):
  for x,s in((70,1.3),(mi(80),1.35)): l.poly([(x-86*s,H+10),(x-108*s,H-100*s),(x-86*s,H-220*s),(x+86*s,H-220*s),(x+108*s,H-100*s),(x+86*s,H+10)],l.u(x-100*s,x+100*s,'#4a2c1c','#7a4c2c','#24120c')); [l.line([(x-102*s,H-y*s),(x,H-y*s+16*s),(x+102*s,H-y*s)],14*s,'#1a1418') for y in(60,186)]
  soga_(l,[(-60,880),(70,894),(720,926)],22,'#a8865a'); soga_(l,[(W+60,880),(mi(70),894),(mi(720),926)],22,'#a8865a'); [l.line([(x,-10),(x+sd*250,H*.62)],9,'#2a1c18') for x,sd in((330,-1),(430,-1),(mi(330),1),(mi(430),1))]
def calle(l):
  r=np.random.default_rng(6); x=120      # paraguas que pasan
  while x<W-80:
    R=r.uniform(92,120); y=r.uniform(892,918); c=('#5a1a4a','#1a3a6a','#6a4a1a','#2a1a4a','#1a4a4a')[int(r.integers(5))]; l.poly([(x-R,y+R*.36)]+[(x-R*math.cos(a),y+R*.36-R*.62*math.sin(a)) for a in np.linspace(0,math.pi,16)]+[(x+R,y+R*.36)]+[(x+R-R*2*t,y+R*.36+(10 if int(t*8)%2 else 0)) for t in np.linspace(0,1,9)],c); [l.line([(x,y-R*.26),(x+q*R,y+R*.36)],4,mix(c,'#000000',.5)) for q in(-.6,-.2,.2,.6)]; l.line([(x,y-R*.26),(x,y-R*.38)],7,'#0c0814'); x+=R*r.uniform(3.2,6.4)
def pasillo(l):
  for x,sd in((-10,1),(mi(-10),-1)): tronco(l,x,120,-10,H+10,'#2a3a4a'); l.line([(x+sd*130,-10),(x+sd*130,H+10)],34,'#5a3a28'); l.line([(x+sd*122,-10),(x+sd*122,H+10)],8,'#a07a54'); l.ell(x+sd*130,560,64,64,'#7a1c24'); l.ell(x+sd*130,560,40,40,'#1a1a24'); [l.line([(x+sd*130,560),(x+sd*130+math.cos(a)*56,560+math.sin(a)*56)],11,'#7a1c24') for a in np.arange(0,6.2,1.257)]; [l.rect(x+sd*130-26,y,52,20,'#3a4a5a') for y in(150,420,760)]
def compuerta(l):
  for x,sd in((-20,1),(mi(-20),-1)): l.line([(x,H-60),(x+sd*220,H-60),(x+sd*300,H-10),(x+sd*300,H+20)],78,'#24344a'); l.line([(x,H-78),(x+sd*220,H-78)],16,'#5a7a94'); [l.rect(x+sd*q-12,H-106,24,92,'#3a5068') for q in(70,190)]; l.line([(x+sd*40,-10),(x+sd*40,H)],56,'#24344a'); l.line([(x+sd*30,-10),(x+sd*30,H)],12,'#5a7a94'); [l.rect(x+sd*40-38,y,76,24,'#3a5068') for y in(120,380,640)]
  for x in(150,mi(150)): l.ell(x,520,92,92,'#a87a24'); l.ell(x,520,68,68,'#0c1424'); [l.line([(x,520),(x+math.cos(a)*84,520+math.sin(a)*84)],15,'#a87a24') for a in np.arange(.3,6.5,1.047)]; l.ell(x,520,22,22,'#d8a83a')
def boveda(l):
  for x,sd in((60,1),(190,1),(mi(60),-1),(mi(190),-1)):
    for k in range(13): y=-20+k*62+(sd*x)%30; l.ell(x+math.sin(k*.6)*6,y,(20 if k%2 else 9),36,'#3a2a5a'); l.ell(x+math.sin(k*.6)*6,y,(9 if k%2 else 2),22,'#0a0418')
  for x,h,c in((40,330,'#4a1c7a'),(150,210,'#6a2ca8'),(270,130,'#4a1c7a'),(mi(40),350,'#4a1c7a'),(mi(160),220,'#6a2ca8'),(mi(280),120,'#4a1c7a')): l.poly([(x-60,H+20),(x-40,H-h*.7),(x+6,H-h),(x+46,H-h*.6),(x+66,H+20)],l.u(x-60,x+66,mix(c,'#ffffff',.25),c,mix(c,'#000000',.6))); l.line([(x+6,H-h),(x-4,H+10)],6,mix(c,'#ffffff',.5),.7)
def club(l):
  for x,s in((110,1.),(mi(110),1.05)): l.poly([(x-86*s,H+10),(x-98*s,H-110*s),(x+98*s,H-110*s),(x+86*s,H+10)],'#7a3a2c'); [l.poly([(x,H-110*s),(x+math.sin(a)*150*s*.6,H-(110+math.cos(a)*210)*s),(x+math.sin(a)*230*s,H-(110+math.cos(a)*190)*s),(x+math.sin(a)*150*s*.8,H-(100+math.cos(a)*150)*s)],('#1f5a3a','#2a6a44')[i%2],soft=True) for i,a in enumerate(np.linspace(-1.25,1.25,8))]
  for x,c in((330,'#a82430'),(mi(330),'#2450a8')): l.poly([(x-70,H+10),(x-74,H-86),(x-54,H-104),(x+54,H-104),(x+74,H-86),(x+70,H+10)],c); l.ell(x,H-46,34,34,'#e8dcc8')
TODO=dict(dojang=dojang,bangkok=bangkok,palestra=palestra,roda=roda,arrozal=arrozal,arena=arena,tatami=tatami,muelle=muelle,bosque=bosque,abismo=abismo,barco=barco,calle=calle,pasillo=pasillo,compuerta=compuerta,boveda=boveda,club=club)
OSC=dict(calle=.72,boveda=.8,compuerta=.62,abismo=.8,pasillo=.6,arena=.62,bangkok=.62)
def hazlo(n):
  l=Boceto(3); TODO[n](l); q=l.arr(); al=q[...,3:]; c=q[...,:3]/np.maximum(al,1e-3); k=OSC.get(n,.55)
  # filo de tinta, sombra general y desenfoque de lente
  bo=np.clip(cv2.dilate(al,np.ones((3,3)))-cv2.erode(al,np.ones((9,9)))[...,None] if al.ndim==2 else cv2.dilate(al[...,0],np.ones((3,3)))-cv2.erode(al[...,0],np.ones((9,9))),0,1); bo=bo if bo.ndim==3 else bo[...,None]
  c=c*k; c=c*(1-.8*bo)+np.float32([.05,.03,.035])*.8*bo; p=np.dstack([c*al,al]).astype(np.float32); p=cv2.GaussianBlur(p,(0,0),2.6); p=cv2.resize(p,(2560,800),interpolation=cv2.INTER_AREA); a=p[...,3:]; o=np.dstack([p[...,:3]/np.maximum(a,1e-3),a]); cv2.imwrite(f'{SAL}/{n}-frente.webp',(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74]); print(n)
if __name__=='__main__':
  for n in sys.argv[1:] or TODO: hazlo(n)
