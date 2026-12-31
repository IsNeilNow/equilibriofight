"""Escenarios: seis lugares, uno por luchador. python3 scripts/arte/fondos.py [nombre ...]"""
import sys, math, numpy as np
sys.path.insert(0,'scripts/arte')
from pintor import *
from multiprocessing import Pool
def ridge(l,y,amp,seed,f,step=24,sharp=1.6,x0=-40,x1=W+40):
  """Perfil de montaña con picos y hombros irregulares."""
  n=noise(1,W+200,330,seed)[0]*.62+noise(1,W+200,120,seed+1)[0]*.26+noise(1,W+200,38,seed+2)[0]*.12; pts=[(x,y-amp*(np.clip(n[int(x)+60],0,1)**sharp)) for x in range(x0,x1,step)]; l.poly(pts+[(x1,H),(x0,H)],f); return pts
def tuft(l,x,y,h,col,n=7,lean=.25,w=3):
  for i in range(n): a=(i/(n-1)-.5)*1.3+lean+(l.r.random()-.5)*.3; k=h*(.6+l.r.random()*.5); l.line([(x+(i-n/2)*w*.8,y),(x+math.sin(a)*k*.45,y-k*.6),(x+math.sin(a)*k,y-math.cos(a)*k)],w*(.6+l.r.random()*.7),col[int(l.r.random()*len(col))])
def estepa():
  # LEJOS: tarde dorada, tormenta que se va, sierra azul
  l=Boceto(3); l.rect(0,0,W,H,l.v(0,690,'#2f4f7d','#5f86a5','#d9b98a','#ffd58c','#ffe9b8'))
  sun=2180; l.glow(sun,560,900,'#ffd27a',.85); l.glow(sun,560,300,'#fff3c9',.9); l.ell(sun,560,58,58,'#fffbe6')
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32); cl=fbm(H,W,420,11,2.6,5); up=fbm(H,W,420,11,2.6,5); up=np.roll(up,-26,0)
  band=ss(.50,.60,cl+ss(560,40,yy)*.10-ss(420,640,yy)*.25); l.stamp(band*.95,'#6d7894'); l.stamp(band*ss(.0,.05,cl-up)*.9,'#ffd9a0'); l.stamp(band*ss(.02,-.05,cl-up)*.55,'#3b4a6d')
  for k in range(9): a=-1.1+k*.17; l.poly([(sun,560),(sun+math.cos(a-1.57)*1500,560+math.sin(a-1.57)*1500),(sun+math.cos(a-1.53)*1500,560+math.sin(a-1.53)*1500)],'#ffe2a0',.05,'screen')
  ridge(l,690,250,21,l.v(430,690,'#7f8fae','#b9a99c')); l.fog(560,720,'#ffe0ac',.7,5); ridge(l,705,150,31,l.v(540,705,'#6d7c93','#a8957f'),sharp=1.2); l.fog(620,730,'#ffd99a',.6,8)
  save('estepa-lejos',grade(gouache(l.arr(),2,(38,20,10,5),line=0,flat=.05),con=1.03),82,True)
  # PLANO MEDIO: pasto a contraluz, yurta, banderas, manada
  l=Boceto(5); hor=668
  ridge(l,hor+14,46,41,l.v(620,700,'#a98a4d','#8b7038'),sharp=1.)
  # manada en el horizonte
  l.capa('manada')
  GALOPE=(((( -21,-22),(-33,-13),(-45,-9)),((-16,-20),(-27,-9),(-38,-2)),((20,-21),(35,-20),(47,-13)),((15,-20),(30,-13),(41,-4))),
    (((-21,-22),(-17,-11),(-5,-5)),((-16,-20),(-8,-10),(3,-3)),((20,-21),(23,-10),(12,-6)),((15,-20),(13,-10),(4,-7))),
    (((-21,-22),(-26,-11),(-24,1)),((-16,-20),(-12,-10),(-17,1)),((20,-21),(33,-19),(30,-9)),((15,-20),(18,-9),(16,1))))
  x=930
  for i in range(9):
    x+=(66,82,128,70,96,60,140,74,88)[i]; k=(1.25,1.0,1.4,1.1,1.3,.8,1.35,1.15,1.0)[i]; y=hor+(6,0,10,2,8,1,11,4,3)[i]; col=('#4a3022','#6d4327','#3a2b28','#8a5a34','#54382a','#7a5238','#c2a27c','#40302a','#6a4630')[i]; os_=mix(col,'#1c1414',.55)
    P=lambda q:[(x+a*k,y+b*k) for a,b in q]
    for pata in GALOPE[i%3][1::2]: l.line(P(pata),4*k,os_)
    for pata in GALOPE[i%3][0::2]: l.line(P(pata),5*k,col)
    l.poly(P(((-26,-31),(-14,-37),(4,-34),(18,-39),(27,-32),(25,-20),(8,-15),(-10,-17),(-24,-18),(-29,-24))),col,soft=True)
    l.poly(P(((13,-37),(27,-54),(35,-57),(38,-50),(29,-25),(20,-20))),col,soft=True); l.poly(P(((31,-58),(38,-57),(53,-44),(51,-38),(45,-38),(34,-46))),col,soft=True); l.poly(P(((31,-55),(33,-64),(37,-56))),col)
    l.poly(P(((34,-59),(24,-59),(14,-50),(2,-47),(12,-42),(6,-38),(17,-36),(28,-50))),os_,soft=True); l.poly(P(((-25,-32),(-40,-37),(-56,-29),(-60,-20),(-47,-25),(-36,-24),(-27,-26))),os_,soft=True)
    l.line(P(((-22,-33),(-10,-37),(6,-34),(18,-39))),2*k,'#ffdf9c',.7); l.ell(x-52*k,y+2,34*k,9*k,'#f0cf94',.35)
  l.capa()
  l.fog(662,712,'#f5cd86',.55,12,160)
  l.rect(-10,hor+16,W+20,H,l.v(hor,H,'#b8994f','#93763a','#6e5a30','#4a3f28'))
  # tierra pisada donde se pelea
  l.poly([(420,H+10),(900,742),(1300,722),(2050,726),(2420,760),(2790,H+10)],l.v(722,H,'#d3aa6c','#b98a55','#8b6440'),soft=True); l.poly([(700,H+20),(1180,790),(1900,784),(2420,H+20)],'#e0b778',.35,soft=True)
  for i in range(26): x=600+l.r.random()*1900; y=752+l.r.random()*190; l.ell(x,y,30+l.r.random()*60,4+l.r.random()*5,'#7a5535',.35)
  for i in range(60): x=560+l.r.random()*2000; y=760+l.r.random()*190; k=(y-680)/120; l.ell(x,y,5*k+l.r.random()*5,3*k,'#6a4c36'); l.ell(x+k,y-1.4*k,4*k,1.5*k,'#eec98e',.8)
  def yurt(x,y,s,seed):
    l.poly([(x-190*s,y),(x-196*s,y-92*s),(x-60*s,y-168*s),(x+60*s,y-168*s),(x+196*s,y-92*s),(x+190*s,y)],l.u(x-190*s,x+190*s,'#6f6457','#a08d72','#ead2a0','#fff0c8')); l.poly([(x-196*s,y-90*s),(x+196*s,y-90*s),(x+194*s,y-74*s),(x-194*s,y-74*s)],'#a03a2a'); l.poly([(x-206*s,y-90*s),(x-64*s,y-176*s),(x+64*s,y-176*s),(x+206*s,y-90*s)],l.u(x-200*s,x+200*s,'#5b534c','#94826b','#dcc08c','#ffe9b4'))
    for k in(-3,-2,-1,0,1,2,3): l.line([(x+k*18*s,y-175*s),(x+k*56*s,y-91*s)],3*s,'#7b3b2a',.8)
    l.rect(x-36*s,y-86*s,72*s,86*s,'#8e2f22'); l.rect(x-29*s,y-79*s,58*s,79*s,l.u(x-29*s,x+29*s,'#c4592f','#ea8b3f')); l.line([(x,y-79*s),(x,y)],3*s,'#6d2418'); [l.ell(x+q*14*s,y-46*s,8*s,8*s,'#f2c14e') for q in(-1,1)]
    l.ell(x,y-178*s,30*s,9*s,'#40342c'); None
  l.capa('yurtas'); yurt(420,752,1.18,1); yurt(850,716,.56,2); l.capa('banderas')
  # estandartes de crin y banderas al viento (viento de izquierda a derecha)
  def flag(x,y,h,col,col2,s=1):
    l.line([(x,y),(x+4,y-h)],10*s,'#4a3324'); l.line([(x+2,y),(x+6,y-h)],3*s,'#e2b878'); w=150*s; top=y-h+8
    pts=[(x+4,top)]+[(x+4+w*t/6,top+math.sin(t*1.25+h)*13*s+t*3*s) for t in range(1,7)]; bot=[(px-8*s,py+62*s-i*4*s) for i,(px,py) in enumerate(pts)]; l.poly(pts+bot[::-1],l.u(x,x+w,col,mix(col,'#fff0c0',.35),col),soft=False)
    l.poly([(pts[4][0],pts[4][1]+16*s),(pts[6][0]+4,pts[6][1]-6),(pts[6][0]+4,bot[6][1]+8),(bot[4][0],bot[4][1]-14*s)],mix(col,'#20161a',.35)); cx_,cy_=(pts[2][0]+bot[2][0])/2,(pts[2][1]+bot[2][1])/2; l.ell(cx_,cy_,20*s,20*s,col2); l.ell(cx_,cy_+3*s,11*s,12*s,col); l.rect(cx_-7*s,cy_+6*s,14*s,16*s,col); l.ell(x+4,y-h-6,9*s,12*s,'#f1c04a'); [l.line([(x+4,y-h+4),(x+30*s+q*5,y-h+16*s+q*3),(x+62*s+q*9,y-h+10*s+q*8)],3.4*s,'#2b211c') for q in range(5)]
  flag(1010,760,360,'#a8382c','#f0d08a',1.1); flag(1130,748,300,'#2c6b6a','#f0dcae',.9); flag(2290,752,330,'#c27a2c','#5a231c',1); flag(2700,790,430,'#7d2a30','#efc255',1.35)
  # armero de wushu: lanzas con borla roja, espadones, bastones
  x0=2420; l.line([(x0,800),(x0+20,640)],16,'#4d3020'); l.line([(x0+250,800),(x0+232,640)],16,'#4d3020'); l.line([(x0-10,672),(x0+262,672)],14,'#7c4f2f'); l.line([(x0-6,770),(x0+258,770)],14,'#6a4128'); l.line([(x0-10,667),(x0+262,667)],3,'#f3c987')
  for i in range(7):
    x=x0+22+i*35; t=488+[10,60,0,84,26,70,16][i]; l.line([(x,790),(x+6,t)],8,'#6d4427'); l.line([(x+2,790),(x+8,t)],2.4,'#f0c58a')
    if i%2==0: l.poly([(x+6,t-62),(x+18,t-14),(x+8,t+2),(x-5,t-14)],l.u(x-6,x+18,'#6e7a86','#f6f1de')); [l.line([(x+6,t+4),(x+18+q*4,t+18),(x+26+q*7,t+40+q*3)],3.4,'#c22f27') for q in range(-2,4)]
    else: l.poly([(x+2,t),(x+16,t-8),(x+30,t-66),(x+14,t-90),(x-2,t-40)],l.u(x-2,x+28,'#59646f','#efe9d6'))
  l.capa()
  # sombras largas hacia la izquierda, sol bajo a la derecha
  for x,w,y in((420,520,752),(1012,330,758),(1132,260,748),(2292,300,752),(2540,420,800),(2702,430,790)): l.poly([(x-10,y),(x+20,y),(x-w,y+58),(x-w-90,y+52)],'#3a2a3a',.34,'mult')
  # pasto por filas, claro a contraluz
  for y in range(684,960,9):
    l.capa('hierba' if y>=768 else '')
    k=(y-650)/170; den=int(120/k) if y<760 else int(70/k)
    for i in range(den):
      x=l.r.random()*W; inside=600<x<2560 and y>738 and not(x<760+ (H-y)*1.2 or x>2480-(H-y)*.9)
      if inside: continue
      tuft(l,x,y,(17+l.r.random()*20)*k,['#8d7a3a','#c9a552','#f1cf7c','#6b6436','#a88b43'],5,.45,2.1*k)
  l.capa('*')
  l.glow(2300,700,900,'#ffc56a',.34,'screen',.5); l.rect(0,0,W,H,l.u(0,W,('#31406a',.34),('#31406a',.06),('#ffb35a',.10)),1,'normal')
  a=cada(lambda a:np.where((a[...,3:]>0)&(np.mgrid[0:H,0:W][0][...,None]<hor-70)&(a[...,3:]<.45),0,a),l.arr())
  save('estepa',grade(gouache(cada(lambda a:a.astype(np.float32),a),4,(26,13,7,4),line=.55,flat=.0,keep=.36,tint=(.10,.13,.20)),con=1.05))
  # FRENTE: matas altas desenfocadas
  l=Boceto(9)
  for x0,x1 in((-20,430),(2690,W+20)):
    for i in range(170): x=x0+l.r.random()*(x1-x0); e=abs(x-(0 if x0<0 else W))/560; tuft(l,x,H+20,(230-150*e)*(.5+l.r.random()*.7),['#2c2a22','#3d3a28','#1f2020','#5a4d2c'],5,.35,7)
  save('estepa-frente',cv2.GaussianBlur(gouache(l.arr(),6,(14,7),line=0),(0,0),2.2),74)

def bird(l,x,y,s,col='#14131c'): l.poly([(x-16*s,y-4*s),(x-4*s,y-13*s),(x+7*s,y-14*s),(x+18*s,y-9*s),(x+8*s,y-6*s),(x+3*s,y+3*s),(x-8*s,y+3*s),(x-26*s,y+6*s)],col,soft=True)
def templo():
  """Panda: patio de piedra entre picos de niebla, bosque de bambú y una cascada."""
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
  l=Boceto(2); l.rect(0,0,W,H,l.v(0,760,'#9fc4c0','#cfe0cf','#f6ecd0','#f3e2bd')); l.glow(860,250,760,'#fff3cc',.8); l.ell(860,250,46,46,'#fffdf0',.9)
  def peak(x,w,h,y,c0,c1,seed):
    r=np.random.default_rng(seed); L_=[(x-w*(.50-.36*t**1.4)+(r.random()-.5)*w*.10,y-h*t) for t in np.linspace(0,1,11)]; R_=[(x+w*(.50-.38*t**1.7)+(r.random()-.5)*w*.10,y-h*t) for t in np.linspace(1,0,11)]
    l.poly(L_+R_,l.u(x-w*.4,x+w*.45,mix(c0,'#fff6da',.35),c0,c1),soft=True)
    for i in range(9): t=r.random()*.8+.12; px=x+(r.random()-.35)*w*.45; l.line([(px,y-h*t),(px+(r.random()-.5)*16,y-h*t+h*.13),(px+(r.random()-.3)*24,y-h*t+h*.26)],w*.022,c1,.5)
    for i in range(16): t=.35+r.random()*.66; e=(.5-.36*t**1.4)*w*(1 if r.random()>.5 else -1)*.9; l.ell(x+e,y-h*t,w*.05+r.random()*w*.04,h*.022+5,mix(c1,'#3f6b4d',.6),.85)
  for q in((300,260,430,.0),(640,200,330,.0),(1420,250,470,1),(1720,190,350,2),(2330,300,520,3),(2720,240,400,4),(1080,170,280,5)): peak(q[0],q[1],q[2],690,'#a9c2b8','#86a5a2',int(q[0]))
  l.fog(430,720,'#f4ecd2',1.0,4,330)
  for q in((90,300,470),(1230,210,360),(1980,330,560),(2950,330,500)): peak(q[0],q[1],q[2],730,'#7ea08d','#4f7468',int(q[0]))
  # cascada en el pico grande
  l.poly([(1962,330),(1992,326),(2004,480),(2030,640),(1950,650),(1968,480)],l.v(320,650,'#ffffff','#e6f2ec','#f4ecd2'),.95,soft=True); l.fog(560,760,'#f8f0da',1.0,9,240); l.glow(1990,650,230,'#ffffff',.6,'normal',.4)
  for i in range(7): x=1500+i*37+l.r.random()*30; y=210+abs(i-3)*18; l.line([(x-13,y-6),(x,y),(x+13,y-7)],3,'#5b7370')
  save('templo-lejos',grade(gouache(l.arr(),12,(36,18,9,5),line=.18,tint=(.38,.42,.33)),con=1.12,sat=1.1),82,True)
  l=Boceto(8); hor=690
  # muro blanco con teja y puerta de luna, fuera de centro
  wx0,wx1=1040,2560; l.poly([(wx0,hor+16),(wx0,452),(wx1,452),(wx1,hor+16)],l.v(452,hor,'#f4ead2','#d9ceb2','#a9a488'))
  for i in range(70): x=wx0+l.r.random()*(wx1-wx0); y=600+l.r.random()*100; l.ell(x,y,14+l.r.random()*46,8+l.r.random()*22,'#7f9a72',.20)
  for i in range(18): x=wx0+l.r.random()*(wx1-wx0); l.line([(x,470),(x+4,520+l.r.random()*50),(x-3,560+l.r.random()*90)],3+l.r.random()*5,'#8d9277',.32)
  gx,gr=1980,168; l.ell(gx,560,gr+20,gr+20,'#6f7d78'); l.ell(gx,560,gr+9,gr+9,'#c8c7b2'); l.ell(gx,560,gr,gr,l.v(392,728,'#f3ecd0','#cfe0cc','#a9c4a4'))
  l.c.save(); l.c.new_path(); l.c.arc(gx,560,gr,0,7); l.c.clip(); l.poly([(gx-170,560),(gx-90,470),(gx-40,500),(gx+30,430),(gx+110,520),(gx+180,580),(gx+180,700),(gx-170,700)],'#8fb39c',.8,soft=True); l.rect(gx-200,640,400,90,l.v(640,730,'#93ab7c','#5f7d54')); [l.poly([(gx-20-i*15,650+i*15),(gx+24+i*15,650+i*15),(gx+30+i*16,664+i*15),(gx-26-i*16,664+i*15)],mix('#f0e6c8','#b9ae8e',i/5)) for i in range(6)]
  for i in range(9): bx=gx-170+i*22+l.r.random()*12; (l.line([(bx,730),(bx+8,380)],7,mix('#7fa35a','#4c7146',l.r.random()),.9) if i not in(3,4) else None)
  l.c.restore(); l.ell(gx,560,gr+2,gr+2,'#000000',0)
  def tiles(x0,x1,y):
    l.poly([(x0-34,y+22),(x0-6,y-34),(x1+6,y-34),(x1+34,y+22)],l.v(y-34,y+22,'#6f8a86','#3f5a5a')); n=int((x1-x0)/24)
    for i in range(n+2): x=x0-26+i*24.3; l.line([(x+8,y-32),(x,y+20)],9,'#58736f'); l.line([(x+6,y-30),(x-2,y+18)],2.6,'#a9c0b0',.8); l.ell(x,y+22,8,7,'#33494a')
    l.line([(x0-14,y-36),((x0+x1)/2,y-40),(x1+14,y-36)],15,'#2f4547'); l.line([(x0-14,y-41),((x0+x1)/2,y-45),(x1+14,y-41)],4,'#93aca2')
    for sd,x in((-1,x0-16),(1,x1+16)): l.line([(x,y-36),(x+sd*26,y-44),(x+sd*44,y-72)],12,'#2f4547')
  tiles(wx0,gx-250,448); tiles(gx+250,wx1,448); tiles(gx-250,gx+250,392); l.rect(gx-240,412,480,42,l.v(412,454,'#efe4c8','#cfc3a4'))
  l.rect(gx-92,350,184,52,'#5a2c22'); l.rect(gx-85,356,170,40,'#1f3b36'); l.text('太極',gx,377,32,'#e9c766','Noto Serif CJK TC')
  l.poly([(wx0,hor+10),(wx1,hor+10),(wx1,hor+26),(wx0,hor+26)],'#59655a')
  # suelo de losas con musgo; el taijitu tallado vive aquí y solo aquí
  l.poly([(-10,hor+4),(W+10,hor+4),(W+10,H+10),(-10,H+10)],l.v(hor,H,'#a8ae97','#b9b79c','#99957c','#6f7060')); vp=(1500,430); ys=[hor+8,712,738,772,816,872,940,1010]
  for i,y in enumerate(ys[:-1]):
    y2=ys[i+1]; x=-1600+l.r.random()*200
    while x<W+1600:
      w=(150+l.r.random()*150); t0=(y-vp[1])/(960-vp[1]); t1=(y2-vp[1])/(960-vp[1]); q=lambda X,t:vp[0]+(X-vp[0])*t; l.poly([(q(x,t0),y),(q(x+w,t0),y),(q(x+w,t1),y2),(q(x,t1),y2)],mix('#bdb99d','#7f826e',l.r.random()),.55); l.line([(q(x+w,t0),y),(q(x+w,t1),y2)],1+3*t1,'#4c5545',.8); x+=w
    l.line([(-10,y2),(W/2,y2+l.r.random()*3),(W+10,y2)],1+i*.6,'#4c5545',.8)
  c=l.c; c.save(); c.translate(1500,852); c.scale(250,50)
  def A_(cx,cy,r,a,b_,col,al=1.): c.new_path(); c.arc(cx,cy,r,a,b_); l.src(col,al); c.fill()
  p=math.pi; A_(0,0,1.16,0,7,'#5d6355'); A_(0,0,1.1,0,7,'#b7b498'); A_(0,0,1,0,7,'#d3cdb0'); A_(0,0,1,p/2,p*1.5,'#5f665a'); A_(0,-.5,.5,0,7,'#5f665a'); A_(0,.5,.5,0,7,'#d3cdb0'); A_(0,-.5,.15,0,7,'#d3cdb0'); A_(0,.5,.15,0,7,'#5f665a'); c.restore()
  for i in range(44): x=l.r.random()*W; y=700+l.r.random()**.7*250; k=(y-600)/200; l.ell(x,y,30*k*l.r.random()+9,7*k,'#5f7f4c',.5)
  # estela tallada y farol de piedra
  l.capa('medio')
  l.poly([(1160,742),(1160,520),(1200,488),(1262,488),(1300,520),(1300,742)],l.u(1160,1300,'#d6d2bb','#a3a591','#6a7265')); l.rect(1140,728,184,30,'#7d8474'); [l.text(ch,1230+dx,560+i*46,38,'#4a5148','Noto Serif CJK TC') for dx,tx in((-26,'以柔'),(28,'克剛')) for i,ch in enumerate(tx)]; [l.ell(1150+l.r.random()*160,720+l.r.random()*22,18,9,'#668a4e',.8) for _ in range(12)]
  fx=2660; l.poly([(fx-46,772),(fx-34,742),(fx+34,742),(fx+46,772)],'#8a8d7c'); l.rect(fx-15,628,30,116,l.u(fx-15,fx+15,'#c9c7b0','#777c6d')); l.rect(fx-44,612,88,20,'#8a8d7c'); l.rect(fx-34,560,68,54,'#9fa08c'); l.rect(fx-20,568,40,40,'#ffcf74'); l.poly([(fx-74,562),(fx-20,518),(fx+20,518),(fx+74,562)],l.u(fx-70,fx+70,'#b9baa3','#626a5e')); l.ell(fx,512,13,16,'#8a8d7c'); l.glow(fx,588,170,'#ffc865',.6,'atop')
  # bambú: denso a la izquierda, un puñado a la derecha
  l.capa()
  def cane(x,w,lean,c0,c1,y0=742,leafs=8):
    top=-30; n=11
    for i in range(n):
      a=y0+(top-y0)*i/n; b_=y0+(top-y0)*(i+1)/n; xa=x+lean*(i/n)**1.6; xb=x+lean*((i+1)/n)**1.6; l.poly([(xa-w/2,a),(xb-w/2,b_+3),(xb+w/2,b_+3),(xa+w/2,a)],l.u(xa-w/2,xa+w/2,mix(c0,'#f7f5c0',.45),c0,c1)); l.line([(xa-w*.62,a),(xa+w*.62,a)],w*.20,c1); l.line([(xa-w*.5,a-w*.18),(xa+w*.4,a-w*.18)],w*.10,'#e9efb8',.7)
    for i in range(leafs):
      t=.35+l.r.random()*.65; px=x+lean*t**1.6; py=y0+(top-y0)*t; sd=1 if l.r.random()>.5 else -1; ex,ey=px+sd*(40+l.r.random()*60),py-18+l.r.random()*50; l.line([(px,py),(ex,ey)],3,c1)
      for k in range(6): a=(.2+l.r.random()*1.1); L_=34+l.r.random()*32; X=px+(ex-px)*(.4+k*.12); Y=py+(ey-py)*(.4+k*.12); l.poly([(X,Y),(X+sd*math.cos(a)*L_*.5+3,Y+math.sin(a)*L_*.5-5),(X+sd*math.cos(a)*L_,Y+math.sin(a)*L_),(X+sd*math.cos(a)*L_*.5-3,Y+math.sin(a)*L_*.5+4)],mix(c0,c1,l.r.random()))
  for i in range(34): x=l.r.random()*980-20; cane(x,15+l.r.random()*8,(l.r.random()-.3)*90,'#a3bb85','#7f9f78',700,5)
  l.fog(380,740,'#e6e8cc',.55,21,300)
  l.capa('bambu')
  for i in range(15): x=(i/15)**1.2*900-20+l.r.random()*30; cane(x,26+l.r.random()*10,(l.r.random()-.2)*120,'#7ea24e','#3f6a3b',752+l.r.random()*24,8)
  for i in range(6): cane(2790+i*52+l.r.random()*20,27,-(l.r.random())*130,'#7ea24e','#3f6a3b',760+l.r.random()*30,9)
  for i in range(120): x=l.r.random()*1000 if l.r.random()<.75 else 2700+l.r.random()*400; tuft(l,x,748+l.r.random()*40,34,['#4f7a3c','#86a850','#2f5a35'],6,0,4)
  l.capa()
  for i in range(130): x=l.r.random()*W; y=705+l.r.random()*245; k=(y-560)/300; a=l.r.random()*6; l.poly([(x,y),(x+math.cos(a)*14*k,y+math.sin(a)*4*k-2),(x+math.cos(a)*26*k,y+math.sin(a)*8*k)],mix('#a7b04a','#6e7f38',l.r.random()))
  # sol de mañana en diagonal entre las cañas
  l.capa('*')
  for x,w in((420,120),(700,70),(980,150),(1420,60)): l.poly([(x,-10),(x+w,-10),(x+w+560,H),(x+390,H)],'#fff1bd',.17,'atop')
  l.rect(0,0,W,H,l.u(0,W,('#1f4a45',.20),('#fff0c0',.03),('#24504f',.24)),1,'normal') if False else None
  l.capa(); l.poly([(-10,H+10),(-10,700),(900,700),(1250,H+10)],'#17402f',.34,'mult',soft=True); a=l.arr(); save('templo',grade(gouache(a,14,(26,13,7,4),line=.55,keep=.42,tint=(.16,.19,.11)),con=1.24,sat=1.16,shadow=(.02,.015,.0)))
  l=Boceto(5)
  for sd,X in((1,-30),(-1,W+30)):
    for i in range(9):
      px=X+sd*l.r.random()*230; py=-20+l.r.random()*330; l.line([(X,py-60),(px+sd*90,py)],9,'#1d2f22')
      for k in range(9): a=.25+l.r.random()*1.0; L_=110+l.r.random()*110; x=px+sd*k*17; y=py-6; l.poly([(x,y),(x+sd*math.cos(a)*L_*.5+7,y+math.sin(a)*L_*.5-12),(x+sd*math.cos(a)*L_,y+math.sin(a)*L_),(x+sd*math.cos(a)*L_*.5-7,y+math.sin(a)*L_*.5+10)],mix('#23402a','#16241c',l.r.random()))
  save('templo-frente',cv2.GaussianBlur(gouache(l.arr(),6,(14,7),line=0),(0,0),2.6),74)
def bangkok():
  """Cuervo: ring levantado en la calle, junto al río, cuando afloja el aguacero."""
  l=Boceto(2); l.rect(0,0,W,H,l.v(0,730,'#1c1c46','#3d2a63','#8a3d6d','#e2705a','#ffb765')); cl=fbm(H,W,360,5,3,5); up=np.roll(cl,-22,0); m=ss(.46,.62,cl); l.stamp(m*.85,'#2f2752'); l.stamp(m*ss(.0,.05,cl-up),'#ff9a72'); l.glow(1330,690,800,'#ffb05e',.75,'screen',.5)
  def prang(x,y,s,c0,c1):
    P=[(-150,0),(-150,-34),(-118,-44),(-112,-104),(-84,-116),(-78,-176),(-52,-196),(-46,-290),(-30,-330),(-24,-430),(-10,-486),(-3,-560),(3,-560)]; R_=[(-a,b) for a,b in P[::-1]]; l.poly([(x+a*s,y+b*s) for a,b in P+R_],l.u(x-120*s,x+120*s,c0,mix(c0,'#ffc987',.35),c1))
    for a,b in P[1:11]: l.line([(x+a*s,y+b*s),(x-a*s,y+b*s)],5*s,c1,.6)
    for sd in(-1,1): X=x+sd*250*s; l.poly([(X-46*s,y),(X-34*s,y-90*s),(X-14*s,y-170*s),(X,y-250*s),(X+14*s,y-170*s),(X+34*s,y-90*s),(X+46*s,y)],l.u(X-40*s,X+40*s,mix(c0,'#ffc987',.2),c1))
  for i in range(46): x=l.r.random()*W; h=50+l.r.random()**2*260; w=40+l.r.random()*70; l.rect(x,706-h,w,h+10,'#5b3358',.75); [l.rect(x+6+q%4*w/5,706-h+12+q//4*18,6,8,'#ffc46b',.8) for q in range(int(h/18)*4) if l.r.random()<.25]
  prang(1330,712,1.02,'#7a4562','#3f2850'); l.rect(0,704,W,H,l.v(704,780,'#e08a62','#5a3560','#2a2146'))
  for i in range(150): x=l.r.random()*W; y=712+l.r.random()*70; l.line([(x,y),(x+30+l.r.random()*90,y+1)],2+l.r.random()*2,['#ffc27a','#8a4a70','#ffd9a0'][i%3],.6)
  l.poly([(940,734),(1010,752),(1190,752),(1230,730),(1180,738),(1010,738)],'#241a38'); l.poly([(1010,738),(1030,712),(1150,712),(1170,738)],'#3c2645'); l.ell(1090,730,8,6,'#ffd27a')
  save('bangkok-lejos',grade(gouache(l.arr(),22,(36,18,9,5),line=.2,tint=(.25,.10,.18)),con=1.05),82,True)
  l=Boceto(7)
  def block(x,w,top,c,seed):
    r=np.random.default_rng(seed); l.rect(x,top,w,730-top,l.v(top,730,mix(c,'#1b1838',.35),c,mix(c,'#ff9a5a',.14)))
    n=max(2,int(w/92)); fl=int((560-top)/88)
    for f_ in range(fl):
      for i in range(n):
        X=x+(i+.5)*w/n; Y=top+34+f_*88; lit=r.random()<.45; l.rect(X-26,Y,52,54,'#1a1630'); l.rect(X-22,Y+4,44,46,l.v(Y,Y+50,'#ffdf94','#f5a04c') if lit else '#2c2a4c')
        if lit and r.random()<.5: l.ell(X-6+r.random()*12,Y+42,10,20,'#7b3a34'); l.ell(X-3,Y+20,7,8,'#7b3a34')
        l.line([(X,Y+4),(X,Y+50)],3,'#1a1630'); l.rect(X-34,Y+54,68,6,'#120f24')
        if r.random()<.5: l.rect(X-20,Y+60,38,22,'#8d8ba0'); l.ell(X-6,Y+71,8,8,'#3b3a52'); l.line([(X+18,Y+78),(X+22,Y+130)],2.4,'#1a1630',.8)
        elif r.random()<.6: l.line([(X-40,Y+62),(X+40,Y+66)],2,'#d8d0d0'); [l.poly([(X-34+q*17,Y+63),(X-21+q*17,Y+64),(X-22+q*17,Y+92),(X-33+q*17,Y+91)],['#c8475a','#e9d8b8','#4a8a9a','#e0a33c'][int(r.random()*4)]) for q in range(4)]
    for i in range(int(w/20)): X=x+r.random()*w; l.line([(X,top+r.random()*60),(X+2,top+90+r.random()*200)],4+r.random()*8,'#17132c',.22)
  block(-20,360,70,'#4a3862',1); block(330,270,190,'#58405f',2); block(590,230,320,'#4b4a6b',3); block(2260,240,300,'#5a3d58',4); block(2480,290,150,'#433a66',5); block(2750,340,40,'#553a5c',6)
  def neon(x,y,w,h,t,col,size,vert=False,font='Loma'):
    l.glow(x+w/2,y+h/2,max(w,h)*1.25,col,.62); l.rect(x,y,w,h,'#120f22'); l.line([(x+7,y+7),(x+w-7,y+7),(x+w-7,y+h-7),(x+7,y+h-7),(x+7,y+7)],5,col,smooth=False); l.line([(x+7,y+7),(x+w-7,y+7),(x+w-7,y+h-7),(x+7,y+h-7),(x+7,y+7)],1.6,'#ffffff',.8,smooth=False)
    T=list(t) if vert else [t]; [(l.text(q,x+w/2,y+h/2+(i-(len(T)-1)/2)*size*1.12,size,col,font),l.text(q,x+w/2,y+h/2+(i-(len(T)-1)/2)*size*1.12,size,'#fff4f0',font,a=.55)) for i,q in enumerate(T)]
  neon(120,250,330,120,'มวยไทย','#ff4f7a',84); neon(640,372,150,64,'ก๋วยเตี๋ยว','#ffc04a',30); neon(2520,214,96,270,'拳場','#4fe0ff',74,True,'Noto Sans CJK TC'); neon(2790,330,250,84,'24 ชม.','#7dff9a',50)
  # maraña de cables con los primos del Cuervo
  for x,h in((830,250),(2190,230)): l.line([(x,740),(x+3,h)],22,'#2a2036'); l.line([(x-7,740),(x-4,h)],4,'#a2657a',.7); [l.line([(x-60,h+30+q*30),(x+62,h+26+q*30)],10,'#241a30') for q in range(3)]; l.rect(x+12,h+110,44,64,'#4a4560'); l.line([(x,h+128),(x+40,h+190),(x-20,h+230),(x+30,h+270)],5,'#15101f')
  for i in range(11): y0=245+i*13; l.line([(-10,y0-90+i*7),(420,y0+18+i*3),(832,y0+30)],2.6+i%3,'#130f1f'); l.line([(832,y0+30),(1500,y0+116+i*9),(2192,y0+12)],2.4+i%3,'#130f1f'); l.line([(2192,y0+12),(2650,y0+44),(W+10,y0-60+i*5)],2.6+i%3,'#130f1f')
  for x,y,s in((1010,337,1.5),(1052,346,1.35),(1120,360,1.6),(1905,346,1.5),(1960,334,1.3),(520,268,1.4),(2420,318,1.5)): bird(l,x,y,s*(1 if x<1500 else 1))
  # puestos y toldos detrás del ring
  for x,w,c in((20,330,'#c8413f'),(400,270,'#2f8f86'),(2300,280,'#d98a2f'),(2640,360,'#3f63ad')):
    l.rect(x,600,w,130,l.v(600,730,'#ffcf7a','#c2643a')); l.glow(x+w/2,640,260,'#ffb14e',.45); [l.ell(x+30+q*(w-60)/5,676,15,20,'#5a2a30') for q in range(6)]; l.rect(x,692,w,44,'#4b2638'); n=int(w/40); [l.poly([(x-14+q*(w+28)/n,560),(x-14+(q+1)*(w+28)/n,560),(x-26+(q+1)*(w+52)/n,614),(x-26+q*(w+52)/n,614)],c if q%2 else '#f3e2c8') for q in range(n)]; l.line([(x-26,614),(x+w+26,614)],5,'#1d1428'); [l.ell(x+18+q*30,690,11,10,['#e8b23c','#c8443a','#7fa53c'][q%3]) for q in range(int(w/30))]
  # el ring
  l.rect(-10,722,W+20,18,'#8f1f2d'); l.rect(-10,726,W+20,4,'#ff8a6a',.7); l.rect(-10,738,W+20,240,l.v(738,H,'#5a5f9a','#4a4f92','#343a78','#22264f'))
  rf=fbm(H,W,90,31,7); l.stamp(ss(.56,.64,rf)*ss(738,752,np.mgrid[0:H,0:W][0])*.55,'#8b8fd0')
  for x,c_,w in((285,'#ff4f7a',300),(715,'#ffc04a',130),(2568,'#4fe0ff',110),(2915,'#7dff9a',220),(1330,'#ff9a5a',520),(180,'#ffb14e',300),(2440,'#ffb14e',260)):
    for i in range(24): y=746+i*9.3; l.line([(x-w/2*(.6+l.r.random()*.5),y),(x+w/2*(.6+l.r.random()*.5),y+1)],4+l.r.random()*3,c_,.42*(1-i/27),'screen')
  l.text('สังเวียน',1540,868,150,'#8f1f2d','Loma',a=.65,sx=1.9); l.line([(1100,812),(1560,798),(2020,812)],5,'#e9e2f2',.35)
  for i in range(80): x=l.r.random()*W; y=752+l.r.random()*200; k=(y-640)/200; l.ell(x,y,22*k+l.r.random()*16,3.6*k,'#cfd2f5',.55); l.ell(x,y,15*k,2*k,'#3c4186')
  for yb,c_ in((694,'#2f5fb8'),(640,'#efe6dc'),(586,'#c92f3c')):
    l.line([(-10,yb-6),(760,yb+5),(1540,yb+9),(2320,yb+4),(W+10,yb-6)],13,mix(c_,'#160f22',.45)); l.line([(-10,yb-9),(760,yb+2),(1540,yb+6),(2320,yb+1),(W+10,yb-9)],8,c_); l.line([(-10,yb-12),(760,yb-1),(1540,yb+3),(2320,yb-2),(W+10,yb-12)],2.4,'#ffe6da',.8)
  for x,c_ in((250,'#b32636'),(2836,'#24509c')):
    l.rect(x-36,560,72,190,l.u(x-36,x+36,mix(c_,'#ffd0b0',.35),c_,mix(c_,'#0d0a18',.5))); l.rect(x-14,530,28,34,'#8d8aa0'); l.text('ชนะ',x,650,40,'#f7ead8','Loma',rot=-1.57)
    for i in range(20): a=i/19*3.14; l.ell(x-44*math.cos(a),570+70*math.sin(a),9,9,['#ffb52e','#fff4e6','#ff7a3c'][i%3])      # guirnalda de la suerte
    [l.ell(x+q*8,650+abs(q)*-3+14,6,9,'#f4557a') for q in(-1,0,1)]
  l.rect(0,0,W,H,l.v(0,H,('#14123a',.18),('#14123a',.0),('#0e0c28',.30)))
  a=l.arr(); a[...,:]=np.where((a[...,3:]<.25),0,a); save('bangkok',grade(gouache(a,24,(24,12,6,4),line=.45,keep=.46,tint=(.14,.05,.08)),con=1.08,sat=1.06))

def publico(name,seed,dark,mid,rim,base,n=27,side=1,centro=.2):
  """Dos filas de animales asomados tras la barrera, en grupos a los lados: se siente la gente y no se roba la pelea."""
  for fila,(dy_,k) in enumerate(((-40,.84),(0,1.0))):
    l=Boceto(seed+fila); r=l.r; xs=np.linspace(-30,W+30,n)+r.normal(0,30,n)+fila*46; o=r.permutation(n)
    for q in o:
      x=float(xs[q])
      if r.random()>(centro if abs(x-1536)<560 else .92): continue
      h=k*(.84+r.random()*.32); hy=base+dy_-74*h; R_=34*h; b=mix(dark,mid,.15+r.random()*.8); up=r.random(); lean=(r.random()-.5)*20; kind=int(r.integers(0,7)); tw=r.random()*.5; ud=1 if r.random()<.5 else -1; wv=r.random()*22; tilt=(r.random()-.5)*.3
      def forma(col,dx=0,dy=0):
        X,Y=x+dx,hy+dy; cx=X+lean; sy=Y+R_*1.25
        l.poly([(X-66*h,base+90),(X-62*h,sy+34*h),(X-46*h,sy+6*h),(cx-15*h,sy-8*h),(cx+15*h,sy-8*h),(X+46*h,sy+6*h),(X+62*h,sy+34*h),(X+66*h,base+90)],col,soft=True); l.ell(cx,Y,R_*1.02,R_*.92,col,rot=tilt); l.ell(cx+side*R_*.42,Y+R_*.28,R_*.62,R_*.46,col)
        if kind==0: [l.poly([(cx+d*R_*.94,Y-R_*.25),(cx+d*R_*.84,Y-R_*1.42),(cx+d*R_*.20,Y-R_*.84)],col) for d in(-1,1)]
        elif kind==1: [l.ell(cx+d*R_*.74,Y-R_*.72,R_*.38,R_*.38,col) for d in(-1,1)]
        elif kind==2: [l.ell(cx+d*R_*(.42+tw*.4)-side*tw*8,Y-R_*1.5,R_*.20,R_*.78,col,rot=d*.16-side*tw*.5) for d in(-1,1)]
        elif kind==3: l.poly([(cx+side*R_*.6,Y-R_*.2),(cx+side*R_*1.75,Y+R_*.2),(cx+side*R_*.6,Y+R_*.45)],col); [l.line([(cx-4+q_*5,Y-R_*.8),(cx-side*10+q_*6-side*6,Y-R_*1.35)],5*h,col) for q_ in range(4)]
        elif kind==4: l.poly([(cx-R_*.95,Y-R_*.40),(cx+side*R_*1.7,Y-R_*.34),(cx+side*R_*.9,Y-R_*.62),(cx+R_*.6,Y-R_*1.06),(cx-R_*.6,Y-R_*1.06)],col,soft=True)
        elif kind==5: [l.ell(cx+d*R_*1.0,Y+R_*.05,R_*.30,R_*.62,col,rot=d*-.35) for d in(-1,1)]
        else: l.poly([(cx-R_*.3,Y-R_*.8),(cx-R_*.1,Y-R_*1.45),(cx+R_*.15,Y-R_*1.0),(cx+R_*.38,Y-R_*1.5),(cx+R_*.6,Y-R_*.7)],col,soft=True)
        for d in(-1,1):
          if up<.16 or (up<.46 and d==ud): l.line([(X+d*50*h,sy+22*h),(X+d*70*h,Y-2*h),(X+d*(56+wv)*h,Y-44*h)],15*h,col); l.ell(X+d*(56+wv)*h,Y-50*h,12*h,12*h,col)
      forma(rim,side*3.2,-3.0); forma(b)
      l.ell(x+lean-side*R_*.5,hy+R_*.3,R_*.6,R_*.7,mix(dark,'#000000',.35),.35); l.poly([(x-side*62*h,base+90),(x-side*50*h,hy+R_*1.5),(x-side*10*h,hy+R_*1.3),(x-side*6*h,base+90)],mix(dark,'#000000',.35),.35,soft=True)
      if kind==5 or up>.8: l.poly([(x+lean-15*h,hy+R_*1.0),(x+lean+15*h,hy+R_*1.0),(x+lean+18*h,hy+R_*1.35),(x+lean-18*h,hy+R_*1.35)],mix(['#b9322d','#d9a23a','#3f7f8f'][q%3],dark,.45),.9)
      if .5<up<.58: l.rect(x+36*h,hy-40*h,20,32,'#e9f4ff'); l.glow(x+46*h,hy-24*h,70,'#cfe6ff',.5,'atop')
    a=l.arr().copy(); a[int(base+4):]=0; save(f'{name}-publico-{"ab"[fila]}',gouache(a,seed+fila,(16,8,4),line=0,keep=.5),80)
def dojang(rota=False):
  """Gato: escuela de barrio en Corea una mañana de nieve. Aquí vive un gato, y se nota."""
  l=Boceto(3); l.rect(0,0,W,H,l.v(0,700,'#8fb4d6','#c8dcea','#fbeedd','#ffe6c4')); l.glow(640,420,800,'#fff0cf',.7)
  for y,a_,sd,c0,c1 in((640,320,5,'#b7c8da','#dfe4ea'),(690,220,15,'#8fa8c2','#cfd8e2'),(730,130,25,'#6f8aa3','#b9c7d3')): ridge(l,y,a_,sd,l.v(y-a_,y,c0,c1)); l.fog(y-90,y+40,'#fdf0dc',.55,sd)
  for i in range(300): x=l.r.random()*W; y=690+l.r.random()*60; k=.6+l.r.random()*.7; l.poly([(x-14*k,y),(x,y-52*k),(x+14*k,y)],'#4e6b72',.8); l.poly([(x-10*k,y-14*k),(x-1,y-52*k),(x+3*k,y-30*k)],'#f4f7f8',.9)
  tx=2360; c_='#3b2f33'; l.line([(tx-8,790),(tx-14,640),(tx+18,520),(tx-4,400),(tx+22,300)],26,c_); fr=[]
  def rama(x,y,a,L_,w):
    if L_<34: fr.append((x,y)); return
    x1,y1=x+math.cos(a)*L_,y+math.sin(a)*L_; m=(l.r.random()-.5)*L_*.35; l.line([(x,y),((x+x1)/2-math.sin(a)*m,(y+y1)/2+math.cos(a)*m),(x1,y1)],w,c_)
    if l.r.random()<.5: fr.append((x1,y1))
    for d in((-1,1) if l.r.random()<.75 else (1,)): rama(x1,y1,a+d*(.25+l.r.random()*.5),L_*(.62+l.r.random()*.16),w*.62)
  for y,a,L_ in((600,-2.6,120),(560,-.5,130),(500,-2.35,120),(460,-.75,120),(400,-2.0,100),(360,-1.0,96),(310,-1.6,84)): rama(tx+(4 if y<520 else -6),y,a,L_,13)
  for x,y in fr: (l.line([(x,y),(x+2,y+12)],2.4,c_),l.ell(x+2,y+22,12.5,11.5,'#d9531f'),l.ell(x-2,y+18,5.5,4,'#ffb070'),l.poly([(x-5,y+12),(x+2,y+8),(x+9,y+12),(x+2,y+15)],'#5a6a3a')) if l.r.random()<.62 else l.ell(x,y-4,10,3,'#f6f8f8')
  save('dojang-lejos',grade(gouache(l.arr(),32,(34,17,9,5),line=.2,tint=(.42,.33,.30)),con=1.06),82,True)
  l=Boceto(13+rota); hor=676; op0,op1=1980,2660          # corredera abierta al jardín nevado
  wall=l.v(120,hor,'#d8b98a','#e9cf9f','#c79f6c'); l.rect(-10,-10,op0+10,hor+20,wall); l.rect(op1,-10,W-op1+20,hor+20,wall); l.rect(op0-4,-10,op1-op0+8,196,wall)
  def hanji(x,y,w,h,pat,torn=False):
    l.rect(x-14,y-14,w+28,h+28,'#4b2e1f'); l.rect(x,y,w,h,l.u(x,x+w,'#fff6de','#fdeac2','#f1d6a0'))
    if torn:
      p=[(x+w*(.5+.42*math.cos(i/15*6.283)*(.6+l.r.random()*.45)),y+h*(.52+.40*math.sin(i/15*6.283)*(.6+l.r.random()*.45))) for i in range(15)]; c=l.c; c.save(); c.new_path(); [c.line_to(*q) for q in p]; c.close_path(); c.set_operator(0); c.fill(); c.restore(); tornp=p
    col='#6b4530'; n=max(3,round(w/44)); m=round(h/44)
    if pat==0: [l.line([(x+i*w/n,y),(x+i*w/n,y+h)],6,col,smooth=False) for i in range(1,n)]; [l.line([(x,y+h*t),(x+w,y+h*t)],6,col,smooth=False) for t in(.12,.17,.47,.52,.82,.87)]
    else:
      for i in range(n):
        for k in range(m): X,Y=x+i*w/n,y+k*h/m; a,b_=w/n,h/m; q=(i+k)%2; l.line([(X,Y+b_*.5),(X+a,Y+b_*.5)] if q else [(X+a*.5,Y),(X+a*.5,Y+b_)],5,col,smooth=False); l.line([(X,Y),(X+a,Y)] if q else [(X,Y),(X,Y+b_)],5,col,smooth=False)
    if torn:
      for i in range(9): a=i/9*6.283; cx,cy=x+w/2,y+h*.52; l.line([(cx+math.cos(a)*w*.44,cy+math.sin(a)*h*.42),(cx+math.cos(a+.1)*w*.30,cy+math.sin(a+.1)*h*.28)],8,'#8a5a3c'); l.poly([(cx+math.cos(a)*w*.44,cy+math.sin(a)*h*.40),(cx+math.cos(a+.22)*w*.42,cy+math.sin(a+.22)*h*.38),(cx+math.cos(a+.1)*w*.27+8,cy+math.sin(a+.1)*h*.24+14)],'#fff3d2')
  for x,p_ in((60,0),(420,1),(1030,0),(1390,1)): hanji(x,232,300,380,p_,rota and x in(60,1390))
  hanji(2790,232,300,380,1,rota); 
  l.capa('columnas')
  # columnas, vigas y dancheong (la pintura de los aleros coreanos)
  for x in(-10,380,985,1348,1745,op0-34,op1,3040): l.rect(x,150,40,hor-130,l.u(x,x+40,'#b06a3a','#7d4526','#4f2a1a')); l.rect(x-7,hor-10,54,26,'#7f7a70')
  for i in range(26): X=390+l.r.random()*22; Y=520+i*5.2; l.line([(X,Y),(X-4,Y+22)],2.6,'#f0cb94',.9)              # arañazos del dueño
  l.rect(-10,120,W+20,58,l.v(120,178,'#96552f','#5a301d')); l.rect(-10,-10,W+20,96,'#38211a'); l.rect(-10,84,W+20,38,l.v(84,122,'#2f7a6a','#1d544d'))
  for i in range(40):
    x=i*79; l.ell(x+20,103,17,15,'#c9402f'); l.ell(x+20,103,11,10,'#f2c04f'); l.ell(x+20,103,5,5,'#1f3b7a'); [l.poly([(x+44,90),(x+76,103),(x+44,116),(x+54,103)],'#e9e2c8'),l.poly([(x+48,95),(x+68,103),(x+48,111)],'#2f58a0')]; l.rect(x+4,20,30,66,l.u(x+4,x+34,'#7a432a','#4a2719')); l.ell(x+19,84,17,9,'#f0d9a8'); l.ell(x+19,84,8,5,'#c9402f')
  l.capa()
  # la pared cuenta la historia
  l.rect(735,300,235,96,'#2b1a14'); l.rect(743,308,219,80,'#f6edd8'); l.text('태권도',852,348,62,'#1b1a22','Noto Serif CJK KR')
  l.capa('cintos')
  l.line([(742,452),(964,452)],8,'#4a2c1c'); [(l.line([(758+i*30,452),(755+i*30+l.r.random()*8,540),(752+i*30+l.r.random()*14,590+l.r.random()*34)],12,c_),l.line([(764+i*30,452),(768+i*30,520),(771+i*30,560+l.r.random()*34)],10,mix(c_,'#1a1420',.25))) for i,c_ in enumerate(('#f4efe2','#f0c13c','#3f8f4e','#2f63b0','#b5342e','#a32a26','#22202a'))]
  l.capa()
  for i,(x,w,h_) in enumerate(((1800,54,70),(1866,54,70),(1800,120,50))): y=300+(i==2)*96; l.rect(x-6,y-6,w+12,h_+12,'#4b2e1f'); l.rect(x,y,w,h_,['#cfd9d0','#d9c9a8','#b9c4d2'][i]); [l.ell(x+12+q*16,y+h_*.55,7,8,'#33303a') for q in range(int(w/18))]; [l.rect(x+6+q*16,y+h_*.55+6,12,h_*.35,'#f4efe2') for q in range(int(w/18))]
  l.rect(1795,470,140,12,'#5a3420'); [(l.rect(1810+i*42,438-i%2*10,20,32+i%2*10,l.u(1810+i*42,1830+i*42,'#ffe9a0','#d99a2c')),l.ell(1820+i*42,432-i%2*10,15,12,'#f2c04f')) for i in range(3)]
  # zapatero con sandalias diminutas, tablas rotas y un plato de leche
  l.capa('medio')
  l.rect(2690,560,330,14,'#5a3420') if False else None; l.rect(1120,612,430,74,'#6b4129'); l.rect(1120,612,430,9,'#c98d56'); [ (l.ell(1160+i*56,660,18,8,['#a8764a','#d9c39a','#4b4550'][i%3]),l.line([(1152+i*56,658),(1160+i*56,650),(1168+i*56,658)],3,'#241c22')) for i in range(7)]
  for i in range(9): x=1590+l.r.random()*120; y=690-i*8; l.poly([(x-46,y),(x+44,y-5),(x+48,y+5),(x-44,y+11)],['#dba869','#c48f55','#edc38a'][i%3]); 
  l.capa()
  # piso de tatamis de espuma, con el encaje gastado
  l.rect(-10,hor,W+20,16,'#4b2e1f'); l.rect(-10,hor+14,W+20,H,'#a77445'); vp=(1500,330)
  q=lambda X,y:vp[0]+(X-vp[0])*(y-vp[1])/(960-vp[1]); ys=[hor+14,708,734,766,806,856,918,990]
  for i in range(len(ys)-1):
    for k in range(-9,17):
      x0,x1=k*250,(k+1)*250; edge=k in(-9,-8,-7,14,15,16) or i==0; col=('#b9322d' if edge else ['#2f5f9e','#2a558f'][(k+i)%2]); col=mix(col,'#f4e2c0' if l.r.random()<.2 else '#1a2440',.10*l.r.random()); l.poly([(q(x0,ys[i]),ys[i]),(q(x1,ys[i]),ys[i]),(q(x1,ys[i+1]),ys[i+1]),(q(x0,ys[i+1]),ys[i+1])],col); l.line([(q(x0,ys[i]),ys[i]),(q(x0,ys[i+1]),ys[i+1])],1.5+i*.4,'#16233f',.7)
    l.line([(-10,ys[i]),(W+10,ys[i])],1.5+i*.4,'#16233f',.7)
  for i in range(50): x=600+l.r.random()*1900; y=720+l.r.random()*220; l.line([(x,y),(x+20+l.r.random()*70,y+(l.r.random()-.5)*8)],2+l.r.random()*3,'#9db7dc',.35)
  l.ell(2720,742,48,12,'#1a2440',.4); l.ell(2716,732,42,14,'#e8e4da'); l.ell(2716,728,34,9,'#ffffff'); [l.ell(2600+i*26,762+(i%2)*9,6,3.4,'#e9f0fa',.8) for i in range(4)]
  if rota:
    for i in range(46): X=[210,1540,2900][i%3]+(l.r.random()-.5)*460; Y=700+l.r.random()*200; a=l.r.random()*3; L_=20+l.r.random()*50; l.line([(X,Y),(X+math.cos(a)*L_,Y+math.sin(a)*L_*.3)],7,'#7a4a2e'); (l.poly([(X,Y),(X+30,Y-7),(X+44,Y+6),(X+12,Y+12)],'#fff3d2') if i%2 else None)
  # sol bajo que entra por el papel y dibuja la celosía en el piso
  l.capa('*')
  for x0 in(60,420,1030,1390):
    for k in range(7): a=x0+k*43; l.poly([(a+150,hor+20),(a+184,hor+20),(a+184+520,H+10),(a+130+440,H+10)],'#ffe3a6',.24,'atop')
  l.poly([(op0,hor+16),(op1,hor+16),(op1+260,H+10),(op0+60,H+10)],'#dfeeff',.26,'atop'); l.rect(-10,86,W+20,120,l.v(86,206,('#1a0f16',.55),('#1a0f16',0)),op='atop'); l.rect(2700,0,400,H,l.u(2700,W,('#1a1230',0),('#1a1230',.42)),op='atop')
  for x0 in(60,420,1030,1390): l.poly([(x0,232),(x0+300,232),(x0+900,H),(x0+420,H)],'#ffe9b8',.10,'atop')
  save('dojang-roto' if rota else 'dojang',grade(gouache(l.arr(),34,(24,12,6,4),line=.5,keep=.46,tint=(.12,.12,.20)),con=1.10,sat=1.06))
def gimnasio():
  """Perro: gimnasio de barrio en una azotea techada de la Ciudad de México, sábado por la tarde."""
  l=Boceto(4); l.rect(0,0,W,H,l.v(0,700,'#35456f','#7d6a8e','#e58d6a','#ffc27a','#ffdf9f')); cl=fbm(H,W,300,8,4,5); l.stamp(ss(.5,.64,cl)*.6,'#ffb088'); l.glow(1660,640,900,'#ffcf86',.8,'screen',.6)
  l.poly([(900,690),(1230,470),(1330,430),(1420,468),(1500,460),(1560,430),(1650,476),(2000,690)],l.v(430,690,'#8f7f9c','#d9a088')); l.poly([(1262,452),(1330,430),(1392,456),(1360,478),(1330,462),(1300,482)],'#fbeee6',.9)
  l.line([(1335,430),(1360,390),(1330,350),(1390,310)],24,'#f3cdb8',.45)
  for i in range(150):
    x=l.r.random()*W; k=l.r.random(); y=640+k*120; h=40+l.r.random()*80; w=60+l.r.random()*110; col=mix(['#c7694f','#d99a5a','#6d8a8f','#b9577a','#e0b77a','#7a6a8f'][i%6],'#5b3f5a',.55-.4*k); l.rect(x,y-h,w,h+90,col); [l.rect(x+10+q*26,y-h+16,13,17,'#ffd27a' if l.r.random()<.5 else '#3c2f4a') for q in range(int(w/28))]
    if l.r.random()<.35: l.rect(x+w*.3,y-h-34,30,32,'#26222e'); l.ell(x+w*.3+15,y-h-34,16,6,'#3b3644')
    if l.r.random()<.3: l.line([(x+w*.8,y-h),(x+w*.8,y-h-46)],3,'#26222e'); l.line([(x+w*.8-14,y-h-40),(x+w*.8+14,y-h-40)],2.4,'#26222e')
  save('gimnasio-lejos',grade(gouache(l.arr(),42,(32,16,8,5),line=.25,tint=(.25,.14,.20)),con=1.06),82,True)
  l=Boceto(6); hor=684; op0,op1=1130,2060                 # hueco abierto a la ciudad
  def muro(x0,x1,c):
    l.rect(x0,-10,x1-x0,hor+20,l.v(0,hor,mix(c,'#1c1420',.5),c,mix(c,'#2a1c22',.25))); l.rect(x0,470,x1-x0,hor-460,l.v(470,hor,'#2f8f86','#1f6560')); l.rect(x0,464,x1-x0,9,'#f0dcae')
    for i in range(int((x1-x0)/26)): x=x0+l.r.random()*(x1-x0); y=60+l.r.random()*600; l.ell(x,y,18+l.r.random()*50,10+l.r.random()*26,mix(c,'#f0dcb4',.5) if l.r.random()<.5 else '#5a3a34',.20)
    for i in range(7): x=x0+l.r.random()*(x1-x0-160); y=90+l.r.random()*330; [l.rect(x+q%3*54+(q//3%2)*24,y+q//3*24,50,20,mix('#a8503a','#6a2f28',l.r.random())) for q in range(9)]
  muro(-10,op0,'#d9a04e'); muro(op1,W+10,'#c9784a'); l.rect(op0-4,600,op1-op0+8,hor-590,l.v(600,hor,'#9c5a44','#5a3430')); [l.rect(op0+q%12*78+(q//12%2)*38,604+q//12*24,72,20,mix('#b9654a','#7a3d33',l.r.random())) for q in range(48)]; l.rect(op0-8,592,op1-op0+16,14,'#d8c3a0')
  for x in(op0-16,op1-14): l.rect(x,120,32,hor-110,l.u(x,x+32,'#8a8f98','#4a4d58'))
  # techo de lámina con focos pelones
  l.rect(-10,-10,W+20,120,'#3a3540'); [l.line([(i*38,-10),(i*38+6,104)],12,['#56505e','#2b2731'][i%2]) for i in range(84)]; l.rect(-10,98,W+20,24,l.v(98,122,'#7a4a34','#43281f'))
  # papel picado: tres tiras de lado a lado
  l.capa('papel')
  for q,(y0,sag) in enumerate(((150,70),(126,120),(172,46))):
    f=lambda x:y0+sag*math.sin(((x+q*420)%1024)/1024*math.pi); xs=list(range(-20,W+40,64)); l.line([(x,f(x)) for x in xs],3,'#e9dcc0')
    for i,x in enumerate(xs[:-1]):
      Y=f(x+28); col=['#e0357a','#f2b52e','#2fa59a','#7a4fb0','#e8622a','#4a9a3e'][(i+q*2)%6]; T=(l.r.random()-.5)*12; l.poly([(x+4,f(x+4)),(x+58,f(x+58)),(x+58+T,Y+62)]+[(x+58+T-k*9,Y+62+(k%2)*11) for k in range(1,6)]+[(x+4+T,Y+62)],col,.96); [l.ell(x+18+k*13+T*.5,Y+24+(k%2)*15,4.6,4.6,mix(col,'#2a1420',.6)) for k in range(3)]; l.ell(x+31+T*.6,Y+47,7,5,mix(col,'#2a1420',.6))
  l.capa()
  # carteles de cartel de verdad: tinta corrida, fecha y precio
  def cartel(x,y,w,h,bg,c1,big,small,foot,rot,ico):
    c=l.c; c.save(); c.translate(x,y); c.rotate(rot); l.rect(-w/2+5,-h/2+7,w,h,'#1a1018',.4); l.rect(-w/2,-h/2,w,h,l.v(-h/2,h/2,bg,mix(bg,c1,.45))); l.text(small,0,-h/2+18,min(17,w*1.42/len(small)),c1,'Noto Sans CJK KR'); l.text(big,0,-h/2+54,38,c1,'Bungee'); 
    if ico=='box': [ (l.ell(d*30,14,26,24,k),l.rect(d*30-15,32,30,17,'#f3ead6'),l.ell(d*30-d*17,20,10,11,k)) for d,k in((-1,'#c22f2c'),(1,'#27509c'))]
    else: l.ell(0,18,34,38,'#c9a23a'); l.poly([(-24,2),(-6,10),(-10,22),(-25,16)],'#1a1420'); l.poly([(24,2),(6,10),(10,22),(25,16)],'#1a1420'); l.ell(0,38,12,6,'#b9322d'); l.poly([(-10,-20),(0,-6),(10,-20),(0,-14)],'#b9322d')
    l.text(foot,0,h/2-18,min(15,w*1.4/len(foot)),c1,'Noto Sans CJK KR'); c.restore()
  cartel(300,300,170,226,'#f2d04a','#a3202a','BOX','SÁBADO 8 PM','ENTRADA $30',-.04,'box'); cartel(492,322,160,214,'#f4e9d0','#1d3f86','LUCHA','MÁSCARA VS CABELLERA','NIÑOS GRATIS',.05,'lucha'); cartel(2560,300,176,230,'#ef7a4a','#fff2d8','K.O.','CAMPEONATO DEL BARRIO','AZOTEA NORTE',.03,'box'); cartel(2310,330,140,190,'#8fd0c0','#7a1f3a','LUCHA','DOMINGO 5 PM','2 X 1',-.06,'lucha')
  l.rect(640,250,330,84,'#f4ead0',.92); l.text('SE PROHÍBE ESCUPIR',805,276,28,'#a3202a'); l.text('EN EL RING',805,310,28,'#a3202a')
  l.text('AQUÍ NADIE NACE CAMPEÓN',2690,440,30,'#f6e6c0',a=.95)
  # altar del campeón retirado: foto, guantes viejos y veladoras
  l.rect(2790,560,220,14,'#5a3322'); l.rect(2842,452,112,102,'#c9962f'); l.rect(2851,461,94,84,'#8fa0a8'); l.ell(2898,512,24,22,'#2a262e'); [l.poly([(2898+d*20,496),(2898+d*36,512),(2898+d*26,532)],'#1c191f') for d in(-1,1)]; l.ell(2898,522,12,8,'#c07a3a'); l.poly([(2866,545),(2874,530),(2922,530),(2930,545)],'#b9322d')
  for x,c_ in((2808,'#e8e0d0'),(2826,'#c93a3a'),(2972,'#e8e0d0'),(2990,'#3f7fb0')): l.rect(x-7,530,14,30,c_); l.ell(x,522,4,8,'#ffe08a'); l.glow(x,522,46,'#ffb44e',.6,'atop')
  # sacos, pera loca, llantas, garrafón, cubeta y banca
  l.capa('sacos')
  for x,y1,c_ in((150,628,'#a32a2a'),(1010,640,'#2c2a33'),(2180,632,'#2f5a96')): [l.line([(x+d*22,250),(x,112)],4,'#a9adb5') for d in(-1,1)]; l.poly([(x-40,250),(x+40,250),(x+44,y1),(x-44,y1)],l.u(x-44,x+44,mix(c_,'#ffd9a0',.42),c_,mix(c_,'#0e0a12',.6)),soft=False); l.ell(x,y1,44,13,mix(c_,'#0e0a12',.6)); l.ell(x,250,40,11,mix(c_,'#ffd9a0',.3)); [l.rect(x-44,y,88,15,'#b9b5ac',.9) for y in(390,408,424)]; l.line([(x-26,450),(x+18,560)],3,'#0e0a12',.4)
  l.capa('medio')
  for i in range(3): l.ell(735,690-i*26,74,24,'#1d1a22'); l.ell(735,684-i*26,72,20,'#3a3642'); l.ell(735,683-i*26,38,9,'#141118')
  l.rect(560,596,58,92,l.u(560,618,'#cfe8f4','#7fb0d0','#4f7fa8')); l.rect(576,572,26,26,'#9cc6de'); l.rect(556,684,66,14,'#8a5a34'); l.poly([(860,694),(850,640),(930,640),(920,694)],l.u(850,930,'#e8632f','#9c3518')); l.ell(890,640,40,10,'#e9f4fa'); 
  l.rect(2380,634,330,16,'#c08a4e'); [l.rect(x,648,16,50,'#6a4327') for x in(2398,2676)]; l.poly([(2430,634),(2424,606),(2470,598),(2500,634)],'#e8e0d0'); l.ell(2590,616,24,20,'#c22f2c'); l.ell(2636,618,24,19,'#b02a28')
  l.capa()
  l.rect(2110,150,66,66,'#222028'); l.ell(2143,183,28,28,'#f4ecd8'); l.line([(2143,183),(2143,162)],4,'#1a1018'); l.line([(2143,183),(2158,190)],4,'#1a1018')
  # piso: lona sobre cemento, manchas y cinta
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#7a6a66','#5f5358','#3f3840')); 
  for i in range(26): x=l.r.random()*W; y=700+l.r.random()*250; l.ell(x,y,40+l.r.random()*120,6+l.r.random()*12,'#2f2830',.3)
  l.poly([(610,728),(2470,728),(2960,H+10),(130,H+10)],l.v(728,H,'#d8cdb4','#c9b998','#a8946f')); l.line([(150,H),(622,734),(2458,734),(2944,H)],9,'#b9322d',.85,smooth=False)
  for i in range(60): x=500+l.r.random()*2100; y=745+l.r.random()*200; l.ell(x,y,14+l.r.random()*60,3+l.r.random()*8,['#8a6a4c','#9c8a6c','#7a3a34'][i%3],.26)
  l.poly([(1290,800),(1420,776),(1436,786),(1310,812)],'#b9b5ac',.8); l.poly([(1310,776),(1330,770),(1430,808),(1412,816)],'#b9b5ac',.8); l.text('EL BARRIO',1540,874,116,'#a3202a','Bungee',a=.62,sx=1.7)
  # luz: focos cálidos arriba, atardecer por el hueco
  for x in(560,1010,2360,2850): l.line([(x,100),(x,206)],3,'#17131a'); l.poly([(x-44,232),(x-16,204),(x+16,204),(x+44,232)],'#2f6f5e'); l.ell(x,236,17,13,'#fff4cf'); l.poly([(x-40,236),(x+40,236),(x+330,H),(x-330,H)],'#ffd98f',.13,'atop'); l.glow(x,240,210,'#ffd07a',.7,'atop')
  l.poly([(op0,606),(op1,606),(op1+520,H+10),(op0-120,H+10)],'#ffb36a',.24,'atop')
  l.capa('*')
  for x,w in((-10,520),(2560,520)): l.rect(x,0,w,H,l.u(x,x+w,('#170d1c',.5 if x<0 else 0),('#170d1c',0 if x<0 else .5)),op='atop')
  save('gimnasio',grade(gouache(l.arr(),44,(22,11,6,4),line=.5,keep=.50,tint=(.12,.07,.12)),con=1.10,sat=1.08))
def gimnasio_frente():
  l=Boceto(3)
  for x,c_ in((60,'#7a1f24'),(3010,'#22324f')):
    [l.line([(x+d*34,120),(x,-20)],8,'#2a2830') for d in(-1,1)]; l.poly([(x-92,120),(x+92,120),(x+100,820),(x-100,820)],l.u(x-100,x+100,mix(c_,'#120a10',.5),c_,mix(c_,'#120a10',.7))); l.ell(x,820,100,26,mix(c_,'#120a10',.75)); [l.rect(x-100,y,200,34,'#8f8a84',.8) for y in(420,466)]
  save('gimnasio-frente',cv2.GaussianBlur(gouache(l.arr(),6,(14,7),line=0),(0,0),2.4),76)
def tatami():
  """Pulpo: la casa de la marea. Un galerón de pescadores vuelto dojo, con el mar entrando de noche."""
  l=Boceto(2); l.rect(0,0,W,H,l.v(0,640,'#0d1b3d','#1c3f66','#3f7f94','#a9cfc0')); mx=1010; l.glow(mx,330,700,'#d6f0e2',.6); l.ell(mx,330,80,80,'#f6f7e2'); [l.ell(mx+dx*.7,330+dy*.7,r_,r_*.8,'#d5dcc6',.6) for dx,dy,r_ in((-34,-20,18),(30,30,24),(10,-52,11),(-46,44,10))]; cl=fbm(H,W,300,8,4,5); l.stamp(ss(.52,.66,cl)*.55,'#274a6a')
  l.rect(0,600,W,H,l.v(600,820,'#4f93a0','#1f5670','#0e2a48'))
  for i in range(420): y=604+l.r.random()**1.3*200; x=mx+(l.r.random()-.5)*(140+(y-600)*3.2) if i%2 else l.r.random()*W; k=(y-590)/110; l.line([(x,y),(x+22*k+10,y-3),(x+48*k+20,y)],2+2*k,'#eaf6e0' if i%2 else '#6fb4b8',.75 if i%2 else .5)
  def ola(x,y,s,f=1):
    X=lambda a:x+a*s*f; P_=[(-360,60),(-250,0),(-130,-90),(-20,-190),(90,-236),(180,-214),(214,-160),(190,-118),(150,-140),(110,-150),(70,-120),(60,-60),(110,0),(230,46),(360,60)]; l.poly([(X(a),y+b*s) for a,b in P_],l.v(y-230*s,y+60*s,'#2f7f98','#1c5678','#123a5c'),soft=True)
    for q in range(6): l.line([(X(-290+q*34),y+(40-q*3)*s),(X(-110+q*30),y+(-60+q*4)*s),(X(20+q*12),y+(-150+q*18)*s),(X(80+q*8),y+(-190+q*20)*s)],7*s,'#8fd0d0',.7)
    for q in range(26): a=q/25; px=60+150*a+l.r.random()*22; py=-236+30*math.sin(a*3)+a*70+l.r.random()*18; l.ell(X(px),y+py*s,(9+l.r.random()*13)*s,(8+l.r.random()*10)*s,'#f4f8ee')
    [l.ell(X(170+l.r.random()*110),y+(-190+l.r.random()*110)*s,(2+l.r.random()*5)*s,(2+l.r.random()*5)*s,'#f4f8ee') for _ in range(26)]
  ola(560,700,.95); ola(1560,720,1.12); ola(2360,712,.8,-1); ola(2850,730,1.05)
  for t,(x,h) in enumerate(((1250,190),(1320,120))): l.line([(x,720),(x-20+t*50,720-h*.5),(x+30-t*40,720-h),(x+80-t*110,720-h*1.12),(x+84-t*110,720-h*.86)],38-t*12,'#0c1f38')      # algo muy grande nada ahí afuera
  save('tatami-lejos',grade(gouache(l.arr(),52,(32,16,8,5),line=.3,tint=(.24,.14,.06)),con=1.10),82,True)
  l=Boceto(11); hor=676; wood=('#6a4630','#8a5f3e','#4a3024'); ab=((560,1250),(1330,2010))         # dos portones abiertos al mar
  xs=[-10]+[v for a in ab for v in a]+[W+10]
  for x0,x1 in((-10,560),(1250,1330),(2010,W+10)):
    l.rect(x0,130,x1-x0,hor-120,l.v(130,hor,'#3a2a2c','#5a3e34','#6f4c3a')); n=int((x1-x0)/58)+1; [ (l.rect(x0+i*58,130,55,hor-120,mix(wood[i%3],'#2a2030',.42+.16*l.r.random()),.8),l.line([(x0+i*58,130),(x0+i*58+2,hor)],3,'#1a1218',.8)) for i in range(n) if x0+i*58<x1-6]
  # mural: la gran ola con un ojo escondido
  mx0,mx1=2120,2860; l.rect(mx0-14,250,mx1-mx0+28,330,'#241a20'); l.rect(mx0,264,mx1-mx0,302,l.v(264,566,'#ead9b0','#f3e6c4','#dcc393')); l.clip([(mx0,264),(mx1,264),(mx1,566),(mx0,566)]); l.ell(2640,360,50,50,'#b8372c')
  ola(2400,590,1.35); ola(2790,600,.8,-1); l.ell(2296,520,22,15,'#f3e6c4'); l.rect(2284,516,24,8,'#141a2c'); l.unclip(); l.text('柔',mx1-44,312,46,'#8e2a22','Noto Serif CJK TC'); l.rect(mx1-66,346,42,42,'#b8372c'); l.text('蛸',mx1-45,366,30,'#f3e6c4','Noto Serif CJK TC')
  # pilares de barco, vigas y cabos
  l.capa('pilares')
  for x in(-8,524,1246,1316,2004,2920): l.rect(x,120,44,hor-104,l.u(x,x+44,'#8a7560','#5f4638','#2e2024')); [l.line([(x-3,y),(x+47,y+6)],8,'#c9a878') for y in(600,610,620)]; [l.ell(x+l.r.random()*44,660+l.r.random()*20,6,4,'#cfd8c8',.8) for _ in range(9)]
  l.rect(-10,-10,W+20,84,'#1e161c'); l.rect(-10,70,W+20,58,l.v(70,128,'#6a4a38','#34231f')); [l.poly([(x,-10),(x+44,-10),(x+44,96),(x+22,110),(x,96)],l.u(x,x+44,'#5f4436','#2c1e1e')) for x in range(40,W,236)]
  # red de pesca con flotadores de vidrio
  l.capa('redes')
  for x0,x1,sg in((20,520,190),(2060,2940,96)):
    f=lambda x,k:122+sg*k*math.sin((x-x0)/(x1-x0)*math.pi); [l.line([(x,f(x,k/5)) for x in np.linspace(x0,x1,16)],2.6,'#b9a27c',.75) for k in range(1,6)]; [l.line([(x,124),(x+10,f(x,.5)),(x+2,f(x,1))],2.2,'#b9a27c',.6) for x in np.linspace(x0+20,x1-20,int((x1-x0)/34))]
    for i in range(6): x=x0+(i+.7)*(x1-x0)/6.4; y=f(x,1)+16; R_=22+l.r.random()*14; c_=['#4fae9c','#8fcf6a','#e2a84a','#5f9fd0'][i%4]; l.ell(x,y,R_,R_,l.v(y-R_,y+R_,mix(c_,'#ffffff',.35),c_,mix(c_,'#0c1830',.55))); l.ell(x-R_*.35,y-R_*.4,R_*.26,R_*.18,'#ffffff',.9); l.line([(x-R_,y),(x,y+R_*.3),(x+R_,y)],2.4,'#d9c39a'); l.glow(x,y,70,c_,.35,'atop')
  # nasas, arpones, barril y ánfora
  l.capa('medio')
  for i in range(3): x=60+i*122; l.rect(x,612-(i==1)*58,108,66,'#4a3326'); [l.line([(x+q*18,612-(i==1)*58),(x+q*18,678-(i==1)*58)],4,'#a98a62') for q in range(7)]; [l.line([(x,622-(i==1)*58+q*22),(x+108,622-(i==1)*58+q*22)],4,'#a98a62') for q in range(3)]
  [ (l.line([(410+i*34,690),(430+i*34,250+i*22)],8,'#6d4a30'),l.poly([(424+i*34,262+i*22),(431+i*34,196+i*22),(440+i*34,262+i*22)],'#c9d2cc')) for i in range(3)]
  l.poly([(2944,690),(2926,630),(2940,570),(3010,570),(3026,630),(3006,690)],l.u(2926,3026,'#d08a5a','#9a5434','#5a2c22'),soft=True); l.ell(2975,570,34,10,'#1a1014'); l.line([(2972,566),(2950,520),(2990,496),(3020,520),(3004,540)],15,'#8e3a4a'); [l.ell(2958+i*13,512-abs(i-2)*3,3.6,3.6,'#f0c0b0') for i in range(5)]
  l.capa()
  # tatamis verdaderos: junco tejido y ribete bordado; el agua se cuela
  l.rect(-10,hor,W+20,24,l.v(hor,hor+24,'#8a5f3e','#3a2620')); l.rect(-10,hor+22,W+20,H,'#8f8a5a'); vp=(1500,360); q=lambda X,y:vp[0]+(X-vp[0])*(y-vp[1])/(960-vp[1]); ys=[hor+22,722,752,792,844,912,1000]
  for i in range(len(ys)-1):
    for k in range(-6,10):
      x0=k*420+(i%2)*210; x1=x0+420; c_=mix('#b9b277','#8d9160',l.r.random()); l.poly([(q(x0,ys[i]),ys[i]),(q(x1,ys[i]),ys[i]),(q(x1,ys[i+1]),ys[i+1]),(q(x0,ys[i+1]),ys[i+1])],l.u(q(x0,ys[i]),q(x1,ys[i]),c_,mix(c_,'#dcd59a',.25),c_))
      for t in np.linspace(ys[i]+3,ys[i+1]-3,3+i*2): l.line([(q(x0,t)+6,t),(q(x1,t)-6,t)],1.2,'#6d6f42',.4,smooth=False)
      b0=8+i*2; l.poly([(q(x0,ys[i]),ys[i]),(q(x0+20,ys[i]),ys[i]),(q(x0+20,ys[i+1]),ys[i+1]),(q(x0,ys[i+1]),ys[i+1])],'#1f3f4f'); 
    l.line([(-10,ys[i]),(W+10,ys[i])],2+i*.5,'#3a3f2c',.8)
  for i in range(16): x=520+l.r.random()*1700; y=712+l.r.random()**1.6*200; w=60+l.r.random()*150; l.ell(x,y,w,w*.11,'#2f6478',.62); l.ell(x-w*.1,y-w*.02,w*.72,w*.06,'#bfe6dc',.5)
  # luna fría por los portones, faroles de barco tibios
  l.capa('*')
  for a,b_ in ab: l.poly([(a+40,hor+10),(b_-10,hor+10),(b_+330,H+10),(a-60,H+10)],'#a9e6dc',.30,'atop')
  l.rect(0,0,W,H,l.v(0,H,('#0b1430',.55),('#0b1430',.10),('#0b1430',.32)),op='atop')
  l.capa('faroles')
  for x,y in((300,330),(1290,300),(2060,262),(2890,330)): l.line([(x,120),(x,y-44)],4,'#17131a'); l.rect(x-26,y-44,52,12,'#a8803a'); l.rect(x-21,y-32,42,56,l.v(y-32,y+24,'#fff3c4','#ffb648')); [l.line([(x+d,y-32),(x+d,y+24)],4,'#7a5a28') for d in(-21,0,21)]; l.rect(x-26,y+22,52,12,'#a8803a'); l.glow(x,y-4,330,'#ffb24e',.62,'atop'); l.glow(x,760,420,'#ffb45a',.30,'atop',.28)
  save('tatami',grade(gouache(l.arr(),54,(22,11,6,4),line=.5,keep=.48,tint=(.16,.09,.07)),con=1.14,sat=1.08))
def gente():
  publico('bangkok',61,'#1a1538','#5a3565','#ff9a6a',722,n=30,side=-1,centro=.5); publico('gimnasio',71,'#2a1a26','#7a4c3c','#ffc27a',704,n=25,centro=.12); publico('tatami',81,'#0e1a30','#2f5262','#ffbe6e',694,n=23,centro=.0)
S=dict(frente=gimnasio_frente,estepa=estepa,templo=templo,bangkok=bangkok,dojang=dojang,roto=lambda:dojang(True),gimnasio=gimnasio,tatami=tatami,gente=gente)
def run(k): S[k]()
if __name__=='__main__':
  for k in (sys.argv[1:] or S): run(k)
