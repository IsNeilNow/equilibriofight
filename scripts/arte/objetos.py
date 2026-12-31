"""Objetos pintados que aparecen en la historia. Tres por lámina, con contorno de tinta. python3 scripts/arte/objetos.py [libreta papel …]"""
from fondos import *
import os
def carta(l):
  l.poly([(-330,-150),(310,-196),(352,170),(-300,214)],l.v(-190,210,'#fff4d6','#e8cfa2')); l.poly([(-330,-150),(20,60),(310,-196),(10,-172)],l.v(-190,60,'#fffaf0','#dcc092')); l.line([(-326,-148),(20,58),(306,-192)],6,'#9a7452',smooth=False); l.line([(-300,212),(-20,34)],4,'#b8946a',.7,smooth=False); l.line([(350,168),(70,28)],4,'#b8946a',.7,smooth=False)
  l.ell(16,50,66,62,l.u(-50,80,'#f0504a','#c4232b','#7a1026')); l.ell(16,50,44,41,'#a81a2a'); l.ell(16,40,20,17,'#f4d8b0'); [l.line([(16+d*8,52),(16+d*(16+k*5),66+k*3),(16+d*(28+k*4),62-k*7)],5,'#f4d8b0') for d in(-1,1) for k in range(2)]; [l.ell(16+d*8,40,3,4,'#7a1026') for d in(-1,1)]
def cinta(l):
  for q,w in(([(-330,60),(-220,-90),(-60,-120),(80,-20),(40,110),(-90,120),(-120,10),(20,-90),(190,-110),(340,-10)],64),): l.line(q,w+12,'#5a0c1c'); l.line(q,w,'#d02a34'); l.line([(a,b-14) for a,b in q],12,'#ff8a7a',.75); l.line([(a,b+18) for a,b in q],9,'#7a1024',.7); [l.line([(q[0][0]+k*9,q[0][1]-26),(q[0][0]+k*9+20,q[0][1]+26)],3,'#7a1024',.5) for k in range(5)]
  for x,y,d in((340,-10,1),(-330,60,-1)): [l.line([(x,y-26+k*11),(x+d*(40+k%3*20),y-30+k*13+8)],5,'#d02a34') for k in range(6)]
  l.text('KLA',182,-108,52,'#fff0d0','Permanent Marker',False,.06)
def tinta(l):
  r=l.r; q=[(math.cos(a)*(250+r.random()*70)*(1.25 if abs(math.cos(a))>.5 else 1),math.sin(a)*(130+r.random()*50)+30) for a in np.linspace(0,6.1,22)]; l.poly(q,l.v(-160,200,'#3a2a6a','#17103a','#07040f'),soft=True)
  for a in np.linspace(.2,6.2,9): x,y=math.cos(a)*300,math.sin(a)*150+30; l.line([(x*.8,y*.8),(x*1.15+20,y*1.1-10),(x*1.35,y*1.35-40)],26,'#17103a'); l.ell(x*1.42,y*1.42-46,17,14,'#17103a')
  l.line([(-190,-30),(-60,-84),(110,-80)],16,'#9a7aff',.6); l.line([(170,-50),(210,-20)],12,'#9a7aff',.5); [l.ell(d*74,30,46,26,'#e9d4ff') or l.ell(d*74,30,30,24,'#b04cff') or l.ell(d*74,30,24,7,'#0c0620') for d in(-1,1)]
def lampara(l):
  l.glow(0,40,420,'#ffb648',.55,'normal'); l.line([(-6,-330),(0,-238)],8,'#4a3030'); l.poly([(-120,-196),(0,-262),(120,-196),(96,-176),(-96,-176)],l.v(-262,-176,'#8a4a34','#3a1c24')); l.poly([(-92,-176),(92,-176),(136,30),(92,216),(-92,216),(-136,30)],l.u(-136,136,'#ffd27a','#fff6c8','#ff9a3a'),soft=False); [l.line([(x*.68,-176),(x,30),(x*.68,216)],9,'#7a3424') for x in(-136,-66,0,66,136)]; [l.line([(-w,y),(0,y+8),(w,y)],7,'#7a3424') for y,w in((-90,112),(30,135),(140,112))]
  l.poly([(-22,130),(-34,60),(0,-40),(34,60),(22,130)],'#ffffff',soft=True); l.poly([(-13,126),(-18,70),(0,14),(18,70),(13,126)],'#ffb02e',soft=True); l.poly([(-104,212),(104,212),(84,250),(-84,250)],l.v(212,250,'#8a4a34','#3a1c24')); [l.line([(k*10,250),(k*12,250+66-abs(k)*6)],5,'#d8333c') for k in range(-4,5)]
def te(l):
  for x,s,v in((-150,1.,1),(170,.86,0)):
    y=70; l.poly([(x-128*s,y-90*s),(x+128*s,y-90*s),(x+104*s,y+46*s),(x+52*s,y+96*s),(x-52*s,y+96*s),(x-104*s,y+46*s)],l.u(x-128*s,x+128*s,'#f4fbf4','#9fcfc0','#3f7a80'),soft=False); l.ell(x,y-90*s,128*s,34*s,'#f7fff6'); l.ell(x,y-86*s,108*s,25*s,l.v(y-110*s,y-60*s,'#6a7a2c','#c8c860')); l.ell(x-30*s,y-92*s,34*s,6*s,'#f4f4b0',.7)
    [l.line([(x-84*s+k*34*s,y+30*s),(x-74*s+k*34*s,y-26*s),(x-60*s+k*34*s,y-44*s)],6*s,'#2f5a68',.75) for k in range(5)]; [l.poly([(x-74*s+k*34*s,y-20*s),(x-52*s+k*34*s,y-32*s),(x-44*s+k*34*s,y-16*s)],'#2f5a68',.75,soft=True) for k in range(4)]
    if v: [l.line([(x+d*46,y-110),(x+d*46-24,y-180),(x+d*46+22,y-240),(x+d*46-6,y-310)],15-abs(d)*3,'#ffffff',.36) for d in(-1,0,1)]
  l.poly([(-340,186),(350,170),(320,226),(-310,240)],l.v(170,240,'#a86a40','#4a2628'))
def pergamino(l,vacio=False):
  l.poly([(-250,-190),(250,-206),(262,176),(-240,196)],l.v(-200,190,'#fff0cc','#e4c48c','#c49a64')); vacio or [l.line([(x+l.r.normal(0,3),-150),(x+l.r.normal(0,5),-150+110+l.r.random()*150)],13,'#2a1a30') or [l.line([(x-26,y),(x+26,y-8)],9,'#2a1a30') for y in range(-130,60,46)] for x in(130,46,-38)]; vacio or l.ell(-140,60,58,50,'#c4232b') or [l.line([(-140,66),(-140+d*(40+k*14),90+k*6),(-140+d*(66+k*10),66-k*20)],9,'#c4232b') for d in(-1,1) for k in range(3)] and [l.ell(-140+d*18,54,7,9,'#ffe9c8') for d in(-1,1)]
  for x,h in((-262,440),(262,440)): l.poly([(x-34,-h/2),(x+34,-h/2),(x+34,h/2),(x-34,h/2)],l.u(x-34,x+34,'#fff0c8','#c99a60','#7a4a34')); [l.poly([(x-22,s*h/2),(x+22,s*h/2),(x+30,s*(h/2+22)),(x+12,s*(h/2+58)),(x-12,s*(h/2+58)),(x-30,s*(h/2+22))],l.u(x-30,x+30,'#f04a40','#a81a2a','#4a0c1c'),soft=False) for s in(-1,1)]
def hoja(l): pergamino(l,True)
def corona(l):
  r=l.r
  for a in np.linspace(-1.15,4.28,34):
    x,y=math.cos(a)*230,math.sin(a)*200
    for d in(-1,1): L=86; b=a+1.57+d*.75; ex,ey=x+math.cos(b)*L,y+math.sin(b)*L*.95; nx,ny=-math.sin(b)*20,math.cos(b)*20; c=mix('#a8c46a','#4a7038',r.random()); l.poly([(x,y),((x+ex)/2+nx,(y+ey)/2+ny),(ex,ey),((x+ex)/2-nx,(y+ey)/2-ny)],c,soft=True); l.line([(x,y),(ex,ey)],3.4,'#e4f0b0',.7)
  l.line([(math.cos(a)*230,math.sin(a)*200) for a in np.linspace(-1.15,4.28,40)],11,'#6a4a30'); [l.ell(math.cos(a)*250,math.sin(a)*216,15,18,'#4a3a5a') or l.ell(math.cos(a)*250-4,math.sin(a)*216-6,4,5,'#d8c8f0') for a in np.linspace(-.9,4,9)]
def medalla(l):
  for s in(-1,1): l.poly([(s*30,-20),(s*150,-330),(s*50,-330),(-s*26,-60)],l.v(-330,-20,'#e8404a','#8a1230')); l.line([(s*96,-326),(s*4,-44)],15,'#fff0d0')
  l.ell(0,110,176,172,l.u(-176,176,'#fff0a0','#e0a02a','#7a4a14')); l.ell(0,110,142,138,l.u(-142,142,'#c8862a','#f4c850','#a8681c')); [l.line([(math.cos(a)*158,110+math.sin(a)*154),(math.cos(a)*166,110+math.sin(a)*162)],8,'#7a4a14') for a in np.linspace(0,6.28,40)]; l.text('9.8',0,112,132,'#6a3a10','Bangers',False); l.text('9.8',-5,106,132,'#fff2b0','Bangers',False)
def guante(l):
  for x,s,m in((130,.94,-1),(-120,1.,1)):
    q=[(x-m*70*s,170*s),(x-m*112*s,20*s),(x-m*130*s,-110*s),(x-m*60*s,-210*s),(x+m*60*s,-206*s),(x+m*122*s,-120*s),(x+m*112*s,0),(x+m*70*s,170*s)]; l.poly(q,l.u(x-130*s,x+130*s,'#f4604a','#c4232b','#5a0c20'),soft=True); l.poly([(x+m*70*s,-60*s),(x+m*150*s,-90*s),(x+m*172*s,-10*s),(x+m*130*s,70*s),(x+m*80*s,60*s)],l.u(x,x+m*170*s,'#e8463c','#9a1828'),soft=True); l.poly([(x-m*74*s,150*s),(x+m*74*s,150*s),(x+m*82*s,250*s),(x-m*82*s,250*s)],l.v(150*s,250*s,'#fff0d8','#c8a890'))
    l.line([(x-m*80*s,-150*s),(x-m*20*s,-180*s),(x+m*40*s,-170*s)],15*s,'#ffb0a0',.7); [l.line([(x-m*40*s+k*20*s,60*s+k*3),(x-m*24*s+k*20*s,90*s+k*3)],6,'#ff5a4a' if k%2 else '#ffd0b0') for k in range(5)]; [l.line([(x-40*s,178*s+k*22),(x+40*s,190*s+k*22)],7,'#7a5a5a') for k in range(3)]
def nota(l):
  l.line([(-40,330),(-150,60),(-120,-180),(40,-330)],24,'#5a3420'); l.line([(-44,326),(-154,56),(-124,-180),(36,-330)],9,'#c8864a'); l.line([(-40,326),(40,-326)],5,'#f4e4b8',smooth=False); l.ell(-62,150,104,94,l.u(-166,42,'#ffc25a','#d8762a','#6a2c18')); l.ell(-62,120,54,22,'#4a2018'); l.line([(-130,120),(-108,100)],12,'#ffeab0',.8); l.line([(80,-120),(250,170)],15,'#8a5a34',smooth=False); l.line([(78,-122),(246,166)],5,'#e8b87a',smooth=False)
  for x,y,s,c in((150,-230,1.,'#f2b632'),(270,-130,.8,'#3fa7a0'),(210,-20,.65,'#e8604a')): l.ell(x,y,30*s,22*s,c,rot=-.4); l.line([(x+26*s,y-6*s),(x+26*s,y-110*s),(x+66*s,y-80*s)],10*s,c,smooth=False)
def moneda(l):
  l.ell(0,20,200,196,l.u(-200,200,'#fff2a8','#e8ac34','#7a4a18')); l.poly([(-196,30),(0,62),(196,30),(196,58),(0,92),(-196,58)],l.u(-200,200,'#c88a2a','#f8d870','#8a5a1c'),soft=False); l.ell(0,128,32,32,'#3a1c14'); l.poly([(-10,128),(10,128),(17,212),(-17,212)],'#3a1c14'); l.ell(0,-196,46,40,l.u(-46,46,'#fff2a8','#c88a2a')); l.ell(0,-198,24,20,'#4a2a30'); l.line([(-130,-60),(-90,-112),(-30,-140)],20,'#ffffff',.85); l.ell(96,-54,36,24,'#b8781f',.7,rot=.5); l.line([(66,-66),(124,-40)],6,'#7a4a18',.8)
  l.line([(-250,-250),(-90,-228),(0,-212),(100,-236),(260,-270)],26,'#c4232b'); l.line([(-250,-256),(-90,-234),(0,-218),(100,-242),(260,-276)],8,'#ff8a7a')
def sombrero(l):
  l.poly([(-350,110),(-190,20),(0,-190),(190,20),(350,110),(180,162),(0,176),(-180,162)],l.v(-190,176,'#ffe9b0','#d8a85c','#8a5a34'),soft=False); [l.line([(0,-186),(x*.5,-20),(x,112+40*(1-(x/340)**2))],3.6,'#8a5a34',.65) for x in range(-320,321,40)]; [l.line([(-w,y),(-w*.5,y+h),(0,y+h*1.3),(w*.5,y+h),(w,y)],6,'#9a6a3c',.7) for w,y,h in((70,-104,14),(140,-30,22),(220,46,30),(290,86,36))]; l.line([(-120,-40),(-60,-108)],14,'#fffbe0',.7)
  [l.line([(x,168),(x*.6,250),(x*.2,320)],10,'#c4232b') for x in(-110,110)]; l.line([(230,-250),(300,-60)],15,'#8a4a30',smooth=False); l.poly([(290,-70),(322,-78),(330,10),(312,46),(292,4)],'#20182c',soft=True); l.line([(284,-76),(326,-88)],13,'#e0b04a',smooth=False)
def mascara(l):
  l.poly([(-190,-120),(-150,-240),(0,-290),(150,-240),(190,-120),(176,60),(110,220),(0,280),(-110,220),(-176,60)],l.u(-190,190,'#ff9ac0','#e8447a','#7a1448'),soft=True)
  for s in(-1,1): l.poly([(s*20,-60),(s*90,-130),(s*160,-110),(s*150,-20),(s*80,20),(s*30,0)],'#fff4e0',soft=True); l.poly([(s*40,-46),(s*92,-96),(s*138,-84),(s*126,-26),(s*78,0)],'#1c1026',soft=True); [l.line([(s*160,-150+k*70),(s*(250+k*8),-210+k*78),(s*(300-k*6),-190+k*70)],24,'#c42a62') or [l.line([(s*(190+j*26),-172+k*72-j*8),(s*(196+j*28),-214+k*76-j*4)],7,'#ff9ac0') for j in range(4)] for k in range(3)]; l.line([(s*30,-250),(s*70,-190),(s*150,-190)],15,'#ffd23c')
  l.ell(0,140,86,44,'#fff4e0'); l.ell(0,140,62,27,'#1c1026'); l.poly([(0,-260),(26,-150),(0,-70),(-26,-150)],'#ffd23c'); [l.line([(-24,236+k*0),(24,250)],6,'#fff4e0') for k in(0,)]; l.line([(-130,-200),(-70,-250)],14,'#ffe0ec',.8)
def foto(l):
  c=l.c; c.save(); c.rotate(-.06); l.rect(-330,-250,660,520,l.v(-250,270,'#fffdf4','#e8dcc8')); l.rect(-292,-214,584,380,l.v(-214,166,'#ff9a6a','#ffd08a','#6a86b0')); l.rect(-292,60,584,106,'#7a5a54'); l.glow(120,-60,240,'#fff2c0',.8,'atop'); COL=['#e8944a','#2c2c44','#f4f4f4','#a86a40','#c88a4a','#7a4a34','#8a5a40','#ff9a3a','#ff9ac0','#8a5ab0']
  for i,k in enumerate(COL): x=-250+i*55; h=[92,118,112,136,96,152,90,118,84,126][i]; y=112+(i%2)*14; b=26 if i in(2,5) else 19; l.poly([(x-b,y),(x-b*1.05,y-h*.55),(x,y-h*.7),(x+b*1.05,y-h*.55),(x+b,y)],mix(k,'#2a1a30',.25),soft=True); l.ell(x,y-h*.8,b*.95,b*.95,k); [(l.ell(x+d*b*.75,y-h*.8-b*.7,b*.42,b*.42,'#2c2438' if i==2 else mix(k,'#2a1a30',.2)) if i in(2,5,6) else l.poly([(x-4,y-h*.8+2),(x+4,y-h*.8+2),(x+26,y-h*.8+9)],'#e0a03a') if i==1 else [l.line([(x+d*b*.7,y-h*.8-9+j*9),(x+d*b*1.6,y-h*.8-17+j*12)],6,'#c42a62') for j in range(3)] if i==8 else l.ell(x,y-h*.8-9,b*1.15,b*1.3,k) if i==9 else l.poly([(x+d*b*.3,y-h*.8-b*.7),(x+d*b*.85,y-h*.8-b*1.5),(x+d*b*.95,y-h*.8-b*.3)],k)) for d in(-1,1)]; [l.ell(x+d*6,y-h*.8,2.6,3.4,'#1c1026') for d in(-1,1)]
  l.line([(8,-20),(40,-60),(60,-20)],16,'#7a4a34',.4); l.text('los diez',0,218,54,'#4a3040','Permanent Marker',False,-.02); c.restore()
def libreta(l,lista=False):
  c=l.c; c.save(); c.rotate(-.05); l.poly([(-322,-196),(0,-168),(322,-196),(332,214),(0,244),(-332,214)],l.v(-196,240,'#3a4a7a','#1c2444'))
  for s in(-1,1): l.poly([(s*6,-162),(s*150,-196),(s*300,-184),(s*306,190),(s*150,186),(s*6,218)],l.u(min(0,s*306),max(0,s*306),*(('#fffaf0','#e4d2ae') if s>0 else ('#f4e8cc','#e8dcc0'))))
  l.line([(0,-160),(0,216)],7,'#8a6a4a',.8); [l.line([(s*30,-120+k*46+6),(s*150,-138+k*46),(s*280,-130+k*46)],2.6,'#7aa0c8',.6) for s in(-1,1) for k in range(7)]
  if lista:
    l.text('Kure',-166,-112,60,'#2a1a30','Permanent Marker',False,-.03); [l.line([(-256,-108+j*9),(-166,-120+j*8),(-76,-106+j*9)],7,'#c4232b') for j in(0,1)]; l.text('Kure',-160,-30,60,'#2a1a30','Permanent Marker',False,-.03); [l.line([(-250+(k%2)*8,52+k*46),(-200,38+k*46),(-150,56+k*46),(-90,40+k*46)],6,'#2a1a30') or l.line([(-262,50+k*46),(-78,44+k*46)],6,'#c4232b') for k in range(3)]
    for k,w in enumerate(('Kla','Sorn','Nok','Pichai','Mali')): l.text(w,166,-116+k*58,50,'#2a1a30','Permanent Marker',False,.03)
  l.poly([(240,96),(262,84),(352,238),(344,262),(318,252)],l.u(240,352,'#f2b632','#b8781f')); l.poly([(240,96),(262,84),(236,66)],'#f4e4c8'); l.poly([(236,66),(244,82),(250,76)],'#20182c'); c.restore()
def lista(l): libreta(l,True)
def papel(l):
  c=l.c; c.save(); c.rotate(.05); l.poly([(-240,-256),(180,-262),(246,-196),(252,262),(-236,250)],l.v(-262,262,'#fffaf0','#f0dcb4','#d8b884')); l.poly([(180,-262),(246,-196),(184,-190)],l.u(180,246,'#e8cfa2','#c8a474')); l.line([(-238,-6),(0,-2),(250,-8)],4,'#b8946a',.6); r=l.r
  for k in range(7):
    y=-178+k*56; x=-194; E=(150,180,170,186,120,176,60)[k]
    while x<E: w=26+r.random()*46; l.line([(x,y+r.normal(0,3)),(x+w*.3,y-13+r.normal(0,4)),(x+w*.6,y+9),(x+w,y-4+r.normal(0,3))],6.5,'#2a2038'); x+=w+17
  l.ell(150,196,40,34,'#c8a474',.35); [l.line([(-206,-236+j*0),(-120,-240)],5,'#ffffff',.7) for j in(0,)]; c.restore()
def cascabel(l):
  l.glow(0,20,330,'#ffd060',.35,'normal'); l.line([(-300,-214),(-120,-186),(0,-172),(120,-190),(300,-232)],50,'#7a1024'); l.line([(-300,-218),(-120,-190),(0,-176),(120,-194),(300,-236)],38,'#d02a34'); l.line([(-296,-230),(-120,-202),(0,-188),(120,-206),(296,-248)],8,'#ff8a7a',.8); [l.ell(x,y,9,9,'#ffe08a') for x,y in((-210,-204),(-110,-190),(110,-194),(210,-214))]
  l.ell(0,-138,34,36,l.u(-34,34,'#fff2a8','#c88a2a')); l.ell(0,-138,15,17,'#4a2a30'); l.ell(0,60,182,178,l.u(-182,182,'#fff6b8','#f4bc38','#8a5214')); l.line([(-180,58),(-90,86),(0,94),(90,86),(180,58)],16,'#8a5214'); l.line([(-176,46),(-90,74),(0,82),(90,74),(176,46)],8,'#fff2a8',.8); [l.ell(s*92,146,19,17,'#3a1c14') for s in(-1,1)]; l.line([(-92,150),(0,178),(92,150)],15,'#3a1c14'); l.line([(-126,-20),(-86,-70),(-24,-94)],20,'#ffffff',.9)
  [l.line([(s*226,-20+k*62),(s*(270+k%2*22),-26+k*66)],13,'#fff0b0') for s in(-1,1) for k in range(3)]
def familia(l):
  c=l.c; c.save(); c.rotate(-.05); l.rect(-330,-250,660,520,l.v(-250,270,'#fffdf4','#e0ccaa')); l.rect(-292,-214,584,400,l.v(-214,186,'#bfe0f0','#f4e8d0','#c8d8e4')); l.poly([(-290,-20),(-210,-84),(-140,-110),(-60,-78),(0,-40),(80,-104),(150,-134),(220,-96),(290,-30),(290,184),(-290,184)],l.v(-150,186,'#f4f8ff','#a8c0d8'))
  l.poly([(-240,60),(-240,-60),(-150,-130),(-60,-60),(-60,60)],'#a86a40'); l.poly([(-262,-52),(-150,-146),(-38,-52),(-56,-32),(-150,-108),(-244,-32)],'#f4f8ff'); l.rect(-176,-20,50,80,'#5a3222')
  for x,h,b,k,ro in((60,286,70,'#7a4a30','#2a62c8'),(178,226,52,'#a86c42','#c8404a'),(-28,128,32,'#8a5a3a','#e8a83a'),(246,108,29,'#96643e','#3f9a7a')):
    y=184; l.poly([(x-b,y),(x-b*1.12,y-h*.40),(x-b*.7,y-h*.66),(x+b*.7,y-h*.66),(x+b*1.12,y-h*.40),(x+b,y)],l.u(x-b,x+b,ro,mix(ro,'#1a1430',.35)),soft=True); [l.line([(x+d*b*.9,y-h*.55),(x+d*b*1.25,y-h*.3),(x+d*b*1.1,y-h*.12)],b*.42,k) for d in(-1,1)]
    [l.ell(x+d*b*.62,y-h*.98,b*.26,b*.26,k) for d in(-1,1)]; l.ell(x,y-h*.82,b*.80,b*.74,l.v(y-h,y-h*.6,mix(k,'#ffffff',.14),k)); l.ell(x,y-h*.82+b*.26,b*.40,b*.30,'#e8c89a'); l.ell(x,y-h*.82+b*.12,b*.14,b*.10,'#1c1026'); [l.ell(x+d*b*.30,y-h*.82-b*.10,b*.08,b*.10,'#1c1026') for d in(-1,1)]; l.line([(x-b*.16,y-h*.82+b*.34),(x,y-h*.82+b*.42),(x+b*.16,y-h*.82+b*.34)],max(3,b*.07),'#1c1026')
  l.line([(-292,150),(292,140)],3,'#ffffff',.5); [l.line([(sx,sy),(sx+dx,sy+dy)],5,'#c8ae88',.8) for sx,sy,dx,dy in((-330,-160,22,6),(330,60,-26,9),(-200,270,6,-18),(210,-250,-5,20))]; l.poly([(330,270),(330,214),(276,270)],'#c8ae88'); c.restore()
def reloj(l):
  [l.poly([(-62,s*150),(62,s*150),(50,s*330),(-50,s*330)],l.u(-62,62,'#fff0a0','#d89a2a','#7a4a14')) for s in(-1,1)]; [l.line([(-56,s*(178+k*34)),(56,s*(178+k*34))],6,'#7a4a14') for s in(-1,1) for k in range(5)]
  l.ell(198,0,24,26,'#c8862a'); l.ell(0,0,188,186,l.u(-188,188,'#fff6b8','#e8b03a','#7a4a14')); l.ell(0,0,146,144,l.v(-144,144,'#fffdf0','#e8dcc0')); [l.line([(math.cos(a)*(118 if i%3 else 104),math.sin(a)*(116 if i%3 else 102)),(math.cos(a)*132,math.sin(a)*130)],11 if i%3==0 else 6,'#2a1a30') for i,a in enumerate(np.linspace(0,6.2832,13)[:-1])]
  l.line([(0,0),(92,0)],15,'#2a1a30'); l.line([(0,0),(0,-104)],10,'#2a1a30'); l.line([(0,18),(0,0),(-62,76)],5,'#c4232b'); l.ell(0,0,14,14,'#c8862a'); l.line([(-104,-60),(-60,-104)],15,'#ffffff',.9)
def silla(l):
  g=lambda a,b:l.v(a,b,'#d89a5c','#8a5230'); [l.poly([(x-16,y0),(x+16,y0),(x+16+d,y1),(x-14+d,y1)],l.u(x-16,x+16,'#b8743c','#6a3a22')) for x,y0,y1,d in((-108,40,300,-18),(138,30,276,20))]
  [l.poly([(x-17,-318),(x+17,-318),(x+17,60),(x-17,60)],l.u(x-17,x+17,'#d89a5c','#7a4628')) for x in(-124,104)]; [l.poly([(-116,y),(96,y-8),(96,y+38),(-116,y+46)],g(y,y+46)) for y in(-300,-214,-128)]
  l.poly([(-150,34),(128,20),(190,92),(-116,112)],g(20,112)); l.poly([(-116,112),(190,92),(190,122),(-116,144)],'#7a4628'); [l.poly([(x-17,y),(x+17,y),(x+15,y+214),(x-13,y+214)],l.u(x-17,x+17,'#d89a5c','#7a4628')) for x,y in((-98,138),(172,116))]; l.line([(-84,250),(160,226)],19,'#8a5230'); [l.line([(-96,y+12),(70,y+4)],6,'#ffd8a0',.7) for y in(-300,-214,-128)]; l.line([(-120,44),(116,32)],7,'#ffe0b0',.8); l.text('Elías',40,128,30,'#2a1610','Permanent Marker',False,-.07)
def arroz(l):
  for x,y,s in((-168,26,.86),(140,70,1.)):
    l.poly([(x-150*s,y),(x+150*s,y),(x+104*s,y+112*s),(x+60*s,y+136*s),(x-60*s,y+136*s),(x-104*s,y+112*s)],l.u(x-150*s,x+150*s,'#e85a44','#b8242c','#5a0c20')); l.poly([(x-138*s,y),(x-108*s,y-70*s),(x-50*s,y-126*s),(x+20*s,y-136*s),(x+86*s,y-96*s),(x+138*s,y)],l.v(y-136*s,y,'#ffffff','#efe4cc'),soft=True); r=l.r
    for _ in range(46): a=r.random()*2-1; h=r.random(); X=x+a*118*s; Y=y-8*s-h*110*s*(1-abs(a)**1.7); l.line([(X-7*s,Y),(X+7*s,Y-5*s+r.normal(0,4))],5*s,'#b8a888',.55)
    l.ell(x,y,150*s,20*s,l.u(x-150*s,x+150*s,'#ff9a7a','#c8303a'),.0); l.line([(x-150*s,y+2),(x-70*s,y+17*s),(x,y+21*s),(x+70*s,y+17*s),(x+150*s,y+2)],13*s,'#ffd0a0'); l.line([(x-112*s,y+44*s),(x-92*s,y+84*s)],11*s,'#ffb8a0',.8)
    [l.line([(x+d*46*s,y-150*s),(x+d*46*s-20,y-204*s),(x+d*46*s+18,y-250*s),(x+d*46*s-4,y-304*s)],13-abs(d)*3,'#ffffff',.66) for d in(-1,0,1)]
def libro(l):
  c=l.c; c.save(); c.rotate(.04); l.poly([(-346,-120),(0,-76),(346,-120),(358,184),(0,232),(-358,184)],l.v(-120,232,'#c4232b','#6a1024'))
  for s in(-1,1): l.poly([(0,-84),(s*110,-150),(s*230,-158),(s*326,-134),(s*334,152),(s*230,134),(s*110,146),(0,204)],l.u(min(0,s*334),max(0,s*334),*(('#e8d4ac','#fffaf0','#f4e6c8') if s>0 else ('#f4e6c8','#fffaf0','#dcc69a'))),soft=True); [l.line([(s*40,-66+k*42),(s*120,-104+k*42),(s*220,-112+k*42),(s*296,-94+k*42)],6,'#5a4a50',.55) for k in range(5)]
  l.line([(0,-80),(0,204)],9,'#8a6a4a',.8); l.poly([(18,-92),(52,-108),(66,252),(42,226),(22,262)],l.v(-108,262,'#b04cff','#5a1c9a')); l.line([(-300,-116),(-220,-138),(-120,-130)],9,'#ffffff',.8); c.restore()
def rosa(l):
  l.line([(-40,320),(10,170),(-14,20),(20,-90)],22,'#3a3a24'); l.line([(-44,316),(6,168),(-18,20),(16,-90)],10,'#8a8a4a')
  for x,y,d in((-6,240,-1),(6,150,1),(-8,70,-1),(4,-10,1)): l.poly([(x,y-14),(x+d*44,y-28),(x+d*4,y+14)],'#6a5a34')
  for d,y in((-1,120),(1,190)): l.poly([(0,y),(d*70,y-70),(d*190,y-84),(d*150,y-10),(d*60,y+24)],l.u(min(0,d*190),max(0,d*190),'#8a8a4a','#5a5a30'),soft=True); l.line([(d*10,y-2),(d*90,y-42),(d*170,y-74)],5,'#3a3a24',.7)
  for a,R,c1 in((0,1.,'#7a1c30'),(.5,.84,'#94243a'),(1.,.66,'#ac3048'),(1.5,.46,'#c23e56')): [l.poly([(20+math.cos(b-.6)*34*R,-190+math.sin(b-.6)*30*R),(20+math.cos(b-.42)*150*R,-190+math.sin(b-.42)*132*R),(20+math.cos(b)*172*R,-190+math.sin(b)*150*R),(20+math.cos(b+.42)*150*R,-190+math.sin(b+.42)*132*R),(20+math.cos(b+.6)*34*R,-190+math.sin(b+.6)*30*R)],c1,soft=True) for b in np.linspace(a,a+6.2832,6)[:-1]]
  l.line([(0,-190),(20,-216),(46,-196),(30,-170),(4,-174)],9,'#5a1020'); l.poly([(-120,250),(-226,232),(-196,196),(-146,206)],'#94243a',soft=True); l.poly([(150,300),(230,284),(222,320),(172,328)],'#7a1c30',soft=True)
OBJ=dict(carta=carta,cinta=cinta,tinta=tinta,lampara=lampara,te=te,pergamino=pergamino,corona=corona,medalla=medalla,guante=guante,nota=nota,moneda=moneda,sombrero=sombrero,mascara=mascara,foto=foto,libreta=libreta,lista=lista,papel=papel,cascabel=cascabel,familia=familia,reloj=reloj,silla=silla,arroz=arroz,libro=libro,rosa=rosa,hoja=hoja)
if __name__=='__main__':
  import sys; os.makedirs('src/assets/objetos',exist_ok=True); ks=sys.argv[1:] or list(OBJ)
  for b in range(0,len(ks),3):
    l=Boceto(200+b)
    for i,k in enumerate(ks[b:b+3]): l.c.save(); l.c.translate(512+1024*i,480); OBJ[k](l); l.c.restore()
    o=gouache(l.arr(),201+b,(14,7,4),line=.55,keep=.55,tint=(.14,.08,.12)); o=grade(o,con=1.08,sat=1.05)
    for i,k in enumerate(ks[b:b+3]):
      q=o[:,1024*i:1024*(i+1)].copy(); a=q[...,3]; dura=(a>.5).astype(np.float32)
      # contorno de tinta de grosor vivo
      n=noise(960,1024,60,7+i); d=cv2.distanceTransform((1-dura).astype(np.uint8),cv2.DIST_L2,5); ln=np.clip(6.5+n*6-d,0,1)*(1-dura); 
      if k=='lampara': ln*=0
      al=np.maximum(a,ln); rgb=np.where((dura>0)[...,None]|(k=='lampara'),q[...,:3],np.float32([.13,.06,.09])); s=(np.dstack([rgb,al])*255).clip(0,255).astype(np.uint8); ys,xs=np.where(s[...,3]>6); s=s[ys.min():ys.max()+1,xs.min():xs.max()+1]; f=560/max(s.shape[:2]); s=cv2.resize(s,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); cv2.imwrite(f'src/assets/objetos/{k}.webp',s,[cv2.IMWRITE_WEBP_QUALITY,88])
