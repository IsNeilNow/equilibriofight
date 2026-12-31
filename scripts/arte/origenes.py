"""Láminas de la historia: el momento que marcó a cada quien (origen) y el que se lo quitó de encima (verdad). Casi todas se responden entre sí.
python3 scripts/arte/origenes.py [gato-origen gato-verdad …]   (usa los mismos pinceles que mundos.py)"""
import contextlib,math,os,sys,numpy as np
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import mundos as M; from mundos import *
import mundos_figuras as MF; from repertorio import K as K_
M.SAL=os.environ.get('SALIDA',f'{RAIZ}/src/assets/laminas')
b0=MF.pie; ba=MF.baja
MF.P.update(
 aguanta=K_({**b0,**ba},h=.70,pel=(0,-10,0),pecho=(0,-34,0),cab=(0,20,0),pn=(.24,.09,.16),pf=(-.24,.09,-.22),mn=(.40,.16,-.04),cn=(1.,-.3,-.4),dn=(.1,1.,-.2),mf=(-.40,.16,-.04),cf=(-1.,-.3,-.4),df=(-.1,1.,-.2)),
 rodillas=K_({**b0,**ba},h=.46,pecho=(0,-16,0),cab=(0,-18,0),pn=(.14,.08,-.34),pf=(-.14,.08,-.34),rn=(.2,.0,1.),rf=(-.2,.0,1.),mn=(.10,-.34,.26),mf=(-.10,-.34,.26)),
 palmas=K_({**b0,**ba},h=.22,pecho=(0,-10,0),cab=(0,-22,0),pn=(-.10,.08,.36),rn=(1.,.25,.4),tn=(-60,0),pf=(.10,.08,.42),rf=(-1.,.25,.4),tf=(60,0),mn=(.16,-.16,.42),cn=(1.,-.6,-.2),dn=(0,.2,1.),fn=(0,1.,0),mf=(-.16,-.16,.42),cf=(-1.,-.6,-.2),df=(0,.2,1.),ff=(0,1.,0)),
 jala=K_({**b0,**ba},h=.80,pel=(0,16,0),pecho=(0,12,0),cab=(0,-6,0),pn=(.18,.09,.34),pf=(-.16,.09,-.12),mn=(.06,.02,.52),cn=(1.,-.5,-.2),dn=(-.2,.1,1.),mf=(-.06,-.10,.36),cf=(-1.,-.5,-.2),df=(.2,.1,1.)),
 saluda=K_({**b0,**ba},pecho=(4,2,0),cab=(-6,6,4),mf=(-.30,.56,.14),cf=(-1.,.0,-.2),df=(-.1,1.,.1),ff=(0,.1,1.)),
 saludan=K_({**b0,**ba},pecho=(-4,2,0),cab=(6,6,-4),mn=(.30,.56,.14),cn=(1.,.0,-.2),dn=(.1,1.,.1),fn=(0,.1,1.)),
 sirve=K_({**b0,**ba},pecho=(0,-14,0),cab=(0,-14,0),mn=(.10,-.04,.52),cn=(1.,-.6,-.2),dn=(-.1,-.1,1.),mf=(-.22,-.18,.40),cf=(-1.,-.6,-.2),df=(.2,.1,1.)),
 silla=K_({**b0,**ba},h=.56,pel=(0,8,0),pecho=(0,4,0),cab=(0,-8,0),pn=(.14,.09,.44),rn=(.2,.8,1.),pf=(-.14,.09,.46),rf=(-.2,.8,1.),mn=(.16,-.30,.30),cn=(1.,-.3,-.6),dn=(-.2,-.2,1.),mf=(-.16,-.30,.30),cf=(-1.,-.3,-.6),df=(.2,-.2,1.)),
 brazos=K_({**b0,**ba},pel=(0,0,-6),pecho=(-8,6,6),cab=(10,8,0),pn=(.18,.09,.10),pf=(-.13,.09,-.02),rf=(-.7,0,1.),mn=(.24,-.06,.02),cn=(1.,-.1,-.5),dn=(-.6,-.2,.5),mf=(-.46,.36,.16),cf=(-1.,-.4,-.2),df=(-.2,1.,.2),ff=(0,.1,1.)),
 corre=K_({**b0,**ba},h=.90,pel=(0,-12,0),pecho=(10,-12,0),cab=(-4,8,0),pn=(.10,.30,.40),pf=(-.10,.34,-.44),tf=(-10,-50),mn=(.20,-.10,-.24),mf=(-.10,.02,.38),cf=(-1.,-.4,0),df=(0,.8,.6)),
)
@contextlib.contextmanager
def sin_sombrero():
  """Maestro Andre se lo quita una sola vez."""
  import piezas10; hace=MF.Vv.crea; pone=piezas10.sombrero; piezas10.sombrero=lambda *a:None
  def crea(n,A,ex,manos): e,f=hace(n,A,ex,manos=manos[:2]); fuera={e.info[m] for m in('cordel',) if m in e.info}; e.p=[q for q in e.p if q[3] not in fuera]; return e,f
  MF.Vv.crea=crea
  try: yield
  finally: MF.Vv.crea=hace; piezas10.sombrero=pone
sil=lambda c:(lambda im:np.ones_like(im)*hx(c))
def tinte(g,s=1.): return lambda im:tono(im,g,s)
def luzde(b,x,y,r,col,k,sy=1.): halo(b,x,y,r,col,k,sy); halo(b,x,y,r*.34,'#fff6d8',k*.6,sy)
def cono(b,x,y,x0,x1,y1,col,k):
  """Luz de reflector: nace en (x,y) y se abre hasta el piso."""
  t=np.clip((yy-y)/(y1-y),0,1); c=x+((x0+x1)/2-x)*t; w=18+((x1-x0)/2)*t; a=ss(1.,.55,np.abs(xx-c)/w)*(yy>y)*(yy<y1+30); b+=hx(col)*(a*k*(1-.45*t))[...,None]
def nevada(b,sem,n=420,k=.9): cae(b,n,.35,7,'#ffffff',k,sem,3.); cae(b,n//4,.35,12,'#ffffff',k,sem+1,6.)
def piso(b,y,cols,sem=3,raya='#1c1118'):
  p=Pluma(sem); p.forma([(-10,y),(W+10,y),(W+10,H+10),(-10,H+10)],((0,y,0,H),cols),6)
  for i in range(-8,18): p.raya([(W/2+(i-4.5)*150,y+4),(W/2+(i-4.5)*330,H)],4,raya,.7)
  sobre(b,p.arr())
def silla(p,x,y,k,c=('#c88a52','#7a4a2c'),nombre=None):
  g=((x-60*k,0,x+60*k,0),c)
  for d in(-46,46): p.trazo([(x+d*k,y-250*k),(x+d*k,y)],14*k,c[1],False,borde=4*k)
  for d in(-30,64): p.trazo([(x+d*k,y-112*k),(x+d*k+6*k,y+16*k)],13*k,c[1],False,borde=4*k)
  p.forma([(x-58*k,y-250*k),(x+58*k,y-250*k),(x+52*k,y-208*k),(x-52*k,y-208*k)],g,5*k); p.forma([(x-54*k,y-190*k),(x+54*k,y-190*k),(x+52*k,y-160*k),(x-52*k,y-160*k)],g,5*k); p.forma([(x-62*k,y-126*k),(x+58*k,y-126*k),(x+82*k,y-98*k),(x-42*k,y-98*k)],g,6*k)
  if nombre: p.letra(nombre,x+16*k,y-85*k,17*k,'#2a1712')
def barra(b,c0,c1): b[:c0]=0; b[H-c1:]=0
# ───────── Lucy ─────────
def gato_origen():
  b=tono(fondo('dojang',1180,1650),(.42,.52,.86),.7,1.05); b*=(.62+.38*ss(0,700,yy))[...,None]
  # el techo que se queja: un hoyo por donde entra la noche
  p=Pluma(3); p.forma([(-20,-20),(W+20,-20),(W+20,150),(1230,176),(1050,120),(820,168),(640,112),(430,164),(-20,150)],((0,0,0,170),('#241a2c','#3d2a34')),8)
  p.forma([(620,-20),(1090,-20),(1130,60),(1060,132),(960,104),(850,150),(740,96),(660,116),(600,50)],((0,0,0,150),('#7a92d8','#aebcf0')),7); [p.raya([(60+i*150,-6),(90+i*150,150)],7,'#130e17') for i in range(4)]; [p.raya([(1180+i*120,-6),(1160+i*120,150)],7,'#130e17') for i in range(4)]
  sobre(b,p.arr()); cono(b,860,40,560,1180,820,'#a8c0ff',.34); nevada(b,5,300)
  # la viga
  p=Pluma(6); p.forma([(-30,150),(1630,300),(1630,430),(-30,262)],((0,200,0,450),('#c08850','#7a4a30','#4a2a22')),10); [p.raya([(-20+i*330,190+i*30),(300+i*330,214+i*30),(620+i*330,250+i*30)],5,'#3a1f18',.8) for i in range(5)]; [p.raya([(60+i*400,222+i*36),(330+i*400,246+i*36)],4,'#e8b478',.6) for i in range(4)]; p.elipse(1330,380,28,18,'#5a3222',5); p.elipse(320,268,22,14,'#5a3222',5); sobre(b,p.arr())
  figura(b,'gato','aguanta','dolor',800,842,820,gira=14,luz=(.92,.96,1.12),borde=('#c8d8ff',.1,-1,1.),sombra=.6)
  motas(b,60,['#d8c0a0','#8a6a50'],6,7,.8)
  # el libro se quedó abierto
  p=Pluma(8); x,y=1230,822; p.forma([(x-120,y-14),(x-6,y+10),(x-6,y+44),(x-124,y+18)],'#fff4d8',6,True); p.forma([(x+126,y-20),(x+6,y+10),(x+6,y+44),(x+130,y+12)],'#f4e2ba',6,True); [p.raya([(x-108,y+k*7-2),(x-20,y+k*7+17)],2.6,'#8a7a6a',.8) for k in range(3)]; [p.raya([(x+20,y+k*7+16),(x+112,y+k*7-8)],2.6,'#8a7a6a',.8) for k in range(3)]; p.trazo([(x-128,y+22),(x,y+52),(x+134,y+16)],7,'#a81c2c',True,borde=3); sobre(b,p.arr())
  nevada(b,9,90); cierra(b,'gato-origen',.36)
def gato_verdad():
  b=tono(fondo('dojang',1180,1650),(1.08,1.02,.92),.95,1.); p=Pluma(3)
  p.forma([(-20,-20),(W+20,-20),(W+20,120),(-20,130)],((0,0,0,130),('#5a3a30','#8a5a40')),8); p.forma([(-30,96),(1630,190),(1630,262),(-30,160)],((0,100,0,260),('#d89a5c','#8a5634')),9); [p.raya([(-20+i*400,122+i*24),(380+i*400,146+i*24)],5,'#5a3222',.8) for i in range(4)]
  p.trazo([(980,150),(1010,214),(1052,160),(1090,228),(1130,170)],7,'#c8ccd8',False,borde=2.6)   # el alambre que aguanta
  sobre(b,p.arr()); cono(b,250,40,420,1050,880,'#ffe8b0',.30); halo(b,740,560,460,'#fff0c0',.22); nevada(b,5,60,.5)
  p=Pluma(5); p.forma([(330,900),(330,770),(1270,770),(1270,900)],((0,770,0,900),('#c8926a','#8a5a40')),7); [p.raya([(350,800+i*34),(1250,804+i*34)],4,'#5a3426',.6) for i in range(3)]
  # libros por todas partes
  L=['#c8403c','#3f8a7a','#e8b84a','#7a4a9a','#4a6ab8']; x=370
  for i in range(13): w=20+(i*7)%16; h=84+(i*31)%46; p.caja(x,768-h,w,h,L[i%5],4); p.raya([(x+4,768-h+16),(x+w-4,768-h+16)],4,'#fff0c8',.9); x+=w+3
  for i in range(5): p.caja(1070+(i%2)*10,748-i*22,150,21,L[(i+2)%5],4)
  sobre(b,p.arr())
  figura(b,'gato','mesa','amor',760,846,830,gira=-6,borde=('#fff0c0',-1,-.6,.7),sombra=.4); figura(b,'perro','mesa','sorpresa',1000,858,430,gira=-20,izq=True,tinte=tinte((1.12,1.02,.86)),borde=('#fff0c0',-1,-.6,.6),sombra=.4,man=('palma','palma'))
  p=Pluma(8); x,y=788,700; p.forma([(x-104,y-30),(x-4,y),(x-4,y+30),(x-110,y+4)],'#fff8e4',6,True); p.forma([(x+104,y-30),(x+4,y),(x+4,y+30),(x+110,y+4)],'#fff0cc',6,True); [p.raya([(x-92,y+k*7-16),(x-16,y+k*7+7)],2.6,'#8a7a6a',.8) for k in range(3)]; [p.raya([(x+16,y+k*7+7),(x+92,y+k*7-16)],2.6,'#8a7a6a',.8) for k in range(3)]; sobre(b,p.arr()); cierra(b,'gato-verdad',.22)
# ───────── Zac ─────────
PULGAS=[(1.16,1.0,.78),(.82,.86,1.02),(1.24,1.16,1.04),(.92,.76,.66),(1.05,.92,.98)]
def perro_origen():
  b=tono(fondo('calle',1300,1250,y0=250),(.40,.50,.88),.75,1.05); piso_=ss(700,730,yy); b=b*(1-(piso_*.45)[...,None])+hx('#28304c')*(piso_*.45)[...,None]
  luzde(b,1120,110,420,'#ffb850',.62); cono(b,1120,120,800,1500,860,'#ffc878',.30); p=Pluma(3); p.trazo([(1390,900),(1390,70),(1330,44),(1130,60)],17,'#2a2838',True,borde=6); p.forma([(1060,64),(1180,64),(1206,112),(1034,112)],'#3a384c',6); p.elipse(1120,116,56,14,'#fff0b0',4)
  # la banqueta y un cartón
  p.forma([(-10,792),(W+10,792),(W+10,836),(-10,836)],((0,792,0,836),('#8a90a8','#4a5068')),6); p.forma([(-10,836),(W+10,836),(W+10,H+10),(-10,H+10)],'#262a3e',5); p.forma([(560,772),(1290,766),(1330,802),(520,806)],((0,766,0,806),('#c89a6a','#8a6444')),6); sobre(b,p.arr())
  X=[(700,0),(800,1),(905,2),(1010,3),(1110,4)]
  for x,i in X: figura(b,'perro','mesa','calma',x,796,286 if i!=4 else 222,gira=20 if x<900 else 40,izq=x>=900,tinte=tinte(PULGAS[i]),luz=(.96,.92,.98),borde=('#ffd088',.3,-1,.9),sombra=.4,man=('palma','palma'))
  p=Pluma(6); p.forma([(620,744),(760,700),(960,692),(1150,712),(1230,770),(1200,806),(640,806)],((620,0,1230,0),('#a83a3c','#7a2a44','#a83a3c')),7,True); [p.caja(690+i*108,724+(i%2)*26,44,38,['#e8b84a','#4a8a8a','#e8e0d0','#d8743c','#5a6ab8'][i],3.6) for i in range(5)]; p.elipse(1118,690,11,11,'#ffd23c',4); sobre(b,p.arr()); halo(b,1118,690,34,'#ffe890',.7)
  figura(b,'perro','silla','serio',430,812,400,gira=-6,luz=(.82,.88,1.1),borde=('#ffd088',1,-.4,1.),sombra=.5,man=('palma','palma'))
  nevada(b,7,520); cierra(b,'perro-origen',.4)
def perro_verdad():
  b=tono(fondo('gimnasio',900,1400),(1.10,.94,.86),1.,1.02); halo(b,820,260,620,'#ffb86a',.34); G_=[(150,'rana',1),(300,'mono',2),(1290,'panda',0),(1440,'tigre',1)]
  for x,n,i in G_: figura(b,n,'arriba','alegre',x,800,340,gira=30 if x<800 else 44,izq=x>800,luz=(1.02,.94,.9),borde=('#ffc070',-.4,-.8,.6),sombra=.4)
  figura(b,'perro','abrazo','llora',930,872,760,gira=22,izq=True,luz=(1.06,1.,.94),borde=('#ffd890',-.6,-.8,.8),sombra=.5,man=('palma','palma')); figura(b,'perro','abrazo','llora',726,872,730,gira=22,tinte=tinte((1.16,1.0,.78)),borde=('#ffd890',-.6,-.8,.8),sombra=.4,man=('palma','palma'))
  p=Pluma(4); x,y=1130,200; p.trazo([(x,-10),(x,y-34)],7,'#a81c2c',False,borde=3); p.elipse(x,y+10,54,52,((x-54,0,x+54,0),('#fff4a0','#ffc83a','#a86a18')),8); p.trazo([(x-52,y+16),(x+52,y+16)],8,'#7a4a14',False); p.elipse(x,y+36,11,11,'#3a1c14',0); p.trazo([(x,y+36),(x,y+60)],7,'#3a1c14',False); [p.raya([(x+math.cos(a)*78,y+10+math.sin(a)*78),(x+math.cos(a)*122,y+10+math.sin(a)*122)],9,'#fff0a0') for a in np.linspace(.3,5.98,9)]; sobre(b,p.arr()); halo(b,x,y,170,'#ffe890',.5)
  motas(b,70,['#ffd23c','#fff0b0'],6,5,.9,True); cierra(b,'perro-verdad',.26)
# ───────── Kure ─────────
def cuervo_origen():
  b=tono(fondo('bangkok',300,1500,gente=False),(.34,.30,.62),.7,1.05); halo(b,980,430,640,'#ff5a1c',.72); hm=ss(.40,.74,ruido(W,H,190,8,5,.8))*ss(620,40,yy); b=b*(1-(hm*.7)[...,None])+hx('#1c1220')*(hm*.7)[...,None]
  p=Pluma(5); hoguera(p,600,1400,700,560,7,11,10); p.forma([(560,300),(980,190),(1420,300),(1450,340),(980,236),(530,340)],((0,190,0,340),('#4a2420','#180c14')),8); [p.trazo([(620+i*180,300-abs(i-2)*-14),(620+i*180,720)],26,'#22101a',False,borde=5) for i in range(5)]; p.trazo([(600,520),(1400,520)],20,'#22101a',False,borde=5); hoguera(p,640,1360,740,280,9,8,8); sobre(b,p.arr(.1)); q=p.arr(0); b+=G(q[...,:3]*(q[...,2:3]>.8),30)*.5
  for i,x in enumerate((760,870,985,1100,1210)): figura(b,'cuervo','corre','grito',x,716,[350,320,340,330,215][i],gira=40,tinte=sil('#240a12'),sombra=0,alfa=.94)
  p=Pluma(9); p.forma([(-10,750),(W+10,750),(W+10,H+10),(-10,H+10)],((0,750,0,H),('#3a1c2c','#160d1c')),6); sobre(b,p.arr()); b+=hx('#ff7a30')*(np.exp(-((xx-980)/420)**2)*ss(750,800,yy)*(.55+.45*np.sin(yy/6+xx/90))*.30)[...,None]
  figura(b,'cuervo','rodillas','llora',400,876,640,gira=-4,luz=(.66,.60,.84),borde=('#ff8a3c',1,-.3,1.2),sombra=.6)
  p=Pluma(11); x,y=470,770; p.forma([(x-60,y-36),(x+52,y-50),(x+66,y+30),(x-48,y+42)],((x-60,0,x+60,0),('#2a3a6a','#4a5a9a')),6); p.forma([(x-44,y-26),(x+42,y-36),(x+52,y+20),(x-36,y+30)],'#fff0d0',4); [p.raya([(x-32,y-12+k*13),(x+34,y-20+k*13)],3.4,'#5a3a3a') for k in range(4)]; sobre(b,p.arr())
  motas(b,130,['#ffb040','#ff6a28','#ffe890'],5,4,1.,True,(420,0,1600,700)); cae(b,420,.16,60,'#b8c8ff',.6,3,1.8); cierra(b,'cuervo-origen',.42)
def cuervo_verdad():
  b=tono(fondo('bangkok',150,1500,gente=False),(.78,.66,.92),.9,1.); halo(b,800,170,560,'#ffc060',.6); p=Pluma(3); p.trazo([(800,-10),(800,96)],6,'#130e17'); p.forma([(716,128),(760,92),(840,92),(884,128)],'#3a5a4a',6); p.elipse(800,142,30,32,'#fff6c0',4); sobre(b,p.arr()); luzde(b,800,150,210,'#ffe08a',.8)
  G_=[('perro',300,.80,(1.12,1.,.86)),('rana',470,.72,(1.,1.,1.)),('mono',1130,.76,(1.,1.,1.)),('panda',1300,.80,(1.,1.,1.))]
  for n,x,k,t in G_: figura(b,n,'mesa','risa',x,742,560*k,gira=14 if x<800 else 8,izq=x>800,tinte=tinte(t),luz=(1.06,.96,.86),borde=('#ffd890',.6 if x<800 else .6,-.9,.7),sombra=0)
  figura(b,'cuervo','sirve','amor',800,850,800,gira=6,luz=(1.06,.96,.9),borde=('#ffd890',0,-1,.9),sombra=.3)
  p=Pluma(6); p.forma([(120,700),(1480,700),(1590,846),(10,846)],((0,700,0,846),('#c8743c','#7a3c28')),8); p.forma([(10,846),(1590,846),(1590,H+10),(10,H+10)],((0,846,0,H),('#6a3222','#3a1a18')),7)
  p.elipse(800,714,120,30,'#2c2a3a',6); p.forma([(680,714),(920,714),(896,796),(704,796)],((680,0,920,0),('#8a8aa4','#3a384e')),7); p.elipse(800,712,104,22,'#fff0c8',4)
  for x in(300,470,1130,1300): p.elipse(x,752,56,17,'#fff6e4',5); p.elipse(x,744,38,13,'#ffffff',3.4)
  for x in(210,390,590,1010,1210): p.elipse(x,812,60,18,'#fff6e4',5); p.elipse(x,804,40,13,'#fff0c8',3.4)   # los cinco de más
  [p.trazo([(210+i*200-14,792),(210+i*200+20,772)],5,'#c8262c',False) for i in()]; sobre(b,p.arr())
  for x in(210,390,590,1010,1210): b+=hx('#ffffff')*(np.exp(-((xx-x-8*np.sin(yy/18))/11)**2)*ss(800,760,yy)*ss(660,760,yy)*.34)[...,None]
  p=Pluma(8)
  for i,x in enumerate((1420,1446,1472,1498,1524)): p.trazo([(x,40),(x+10,130),(x-8,210+i*12),(x+12,270+i*14)],12,'#d02a34',True,borde=4)
  p.trazo([(1390,40),(1560,40)],14,'#5a3426',False,borde=5); sobre(b,p.arr()); motas(b,40,['#ffd890'],4,4,.8,True); cierra(b,'cuervo-verdad',.3)
# ───────── Pam Pam ─────────
def ventana(b,p,x0,y0,x1,y1):
  p.caja(x0-30,y0-30,x1-x0+60,30,'#6a3e28',6); p.caja(x0-30,y1,x1-x0+60,34,((0,y1,0,y1+34),('#8a5634','#5a3222')),6); p.caja(x0-30,y0-4,30,y1-y0+8,'#6a3e28',6); p.caja(x1,y0-4,30,y1-y0+8,'#6a3e28',6)
  for i in(1,2): p.trazo([(x0+(x1-x0)*i/3,y0),(x0+(x1-x0)*i/3,y1)],10,'#6a3e28',False,borde=4)
  p.trazo([(x0,(y0+y1)/2),(x1,(y0+y1)/2)],10,'#6a3e28',False,borde=4)
def panda_origen():
  b=np.zeros((H,W,3),F); b[:]=hx('#4a3438')*(1.02-.35*ss(200,900,yy))[...,None]; p=Pluma(2); [p.raya([(p.r.random()*1600,p.r.random()*700),(p.r.random()*1600,p.r.random()*700)],3,'#2a1c22',.25) for _ in range(7)]
  X0,Y0,X1,Y1=880,110,1470,640; q=tono(fondo('templo',1500,980,y0=330),(.42,.54,.82),.6,1.02); figura(q,'perro','cabizbajo','triste',1180,652,350,gira=14,luz=(.66,.76,1.),borde=('#c8dcff',0,-1,.5),sombra=.4,man=('palma','palma')); cae(q,900,.12,54,'#c8dcff',.9,4,2.)
  d=((xx>X0)&(xx<X1)&(yy>Y0)&(yy<Y1)).astype(F)[...,None]; b=b*(1-d)+q*d; ventana(b,p,X0,Y0,X1,Y1); p.forma([(-10,742),(W+10,742),(W+10,H+10),(-10,H+10)],((0,742,0,H),('#7a4a34','#3a2024')),7); [p.raya([(-10+i*260,760),(-140+i*330,H)],4,'#2a161c',.7) for i in range(9)]; sobre(b,p.arr())
  luzde(b,300,250,380,'#ffb85a',.46); figura(b,'panda','palmas','triste',470,866,980,gira=-10,luz=(.96,.90,.88),borde=('#bcd0ff',1,-.4,.8),sombra=.5)
  p=Pluma(5); p.forma([(730,812),(1060,806),(1090,838),(710,846)],((0,806,0,846),('#a86a40','#5a3020')),6)
  for x in(810,980): p.forma([(x-48,748),(x+48,748),(x+36,808),(x-36,808)],((x-48,0,x+48,0),('#f4fbf4','#8abfb4')),6); p.elipse(x,748,48,13,'#8a9a3a',5)
  p.forma([(596,800),(640,792),(650,820),(610,830)],((596,0,650,0),('#f4fbf4','#8abfb4')),5); p.forma([(668,834),(700,822),(706,846),(676,852)],((668,0,706,0),('#f4fbf4','#8abfb4')),5); sobre(b,p.arr())
  for x in(810,980): b+=hx('#ffffff')*(np.exp(-((xx-x-12*np.sin(yy/20))/13)**2)*ss(746,700,yy)*ss(610,720,yy)*.3)[...,None]
  cierra(b,'panda-origen',.4)
def panda_verdad():
  b=tono(fondo('arrozal',700,1700),(1.12,1.02,.86),1.,1.); halo(b,1240,240,420,'#fff0b0',.5); p=Pluma(3)
  # la ladera del té
  p.forma([(-20,470),(420,380),(900,430),(1300,360),(W+20,410),(W+20,H+20),(-20,H+20)],((0,380,0,H),('#8ac05a','#4a8a3c','#2c5a30')),7,True)
  for f_ in range(6): y=470+f_*66; [p.elipse(-30+i*(92+f_*9)+(f_%2)*40,y+10*math.sin(i*1.3),44+f_*5,20+f_*2.4,['#5aa03c','#6ab04a','#4a9038'][(i+f_)%3],4) for i in range(19)]
  sobre(b,p.arr()); figura(b,'panda','mesa','alegre',560,858,860,gira=-8,borde=('#fff0b0',1,-.7,.8),sombra=.5); figura(b,'tigre','mesa','risa',1040,858,800,gira=8,izq=True,tinte=tinte((.96,.92,.88),.55),borde=('#fff0b0',1,-.7,.8),sombra=.5)
  p=Pluma(5); p.forma([(640,790),(960,790),(1000,850),(600,850)],((0,790,0,850),('#c88a52','#7a4a2c')),7)
  for x in(720,880): p.forma([(x-42,752),(x+42,752),(x+32,802),(x-32,802)],((x-42,0,x+42,0),('#fffff4','#9fcfb4')),6); p.elipse(x,752,42,12,'#a8a83a',5)
  sobre(b,p.arr()); [np.add(b,hx('#ffffff')*(np.exp(-((xx-x-12*np.sin(yy/20))/13)**2)*ss(750,704,yy)*ss(610,720,yy)*.4)[...,None],out=b) for x in(720,880)]; petalos(b,12,30,1.1,((0,20,1600,700),)); cierra(b,'panda-verdad',.2)
# ───────── Tatti ─────────
def caballo_origen():
  b=tono(fondo('palestra',690),(.36,.30,.54),.6,1.05); b*=(.5+.5*ss(1300,500,xx))[...,None]; cono(b,560,-60,300,860,860,'#fff0b8',.62); halo(b,560,420,420,'#ffe08a',.3)
  # allá en el fondo, la que saluda al revés
  figura(b,'caballo','saluda','alegre',1330,690,360,gira=34,izq=False,tinte=tinte((1.0,1.12,.86)),luz=(.56,.54,.82),borde=('#b8b0ff',-.4,-1,.6),sombra=.3)
  figura(b,'caballo','brazos','orgullo',560,862,690,gira=26,luz=(1.12,1.04,.92),borde=('#fff6c8',0,-1,1.),sombra=.6)
  p=Pluma(4)
  for x,y,k in((80,880,1.),(250,900,1.1),(900,900,1.1),(1070,884,1.)): p.forma([(x-70*k,y+30),(x-60*k,y-70*k),(x-30*k,y-110*k),(x+30*k,y-110*k),(x+60*k,y-70*k),(x+70*k,y+30)],'#140e1e',5,True); p.caja(x-42*k,y-170*k,84*k,56*k,'#241c30',5); p.elipse(x,y-142*k,20*k,20*k,'#4a4468',4); p.caja(x-14*k,y-190*k,28*k,20*k,'#fff6d8',4)
  sobre(b,p.arr())
  for x,y,k in((80,880,1.),(250,900,1.1),(900,900,1.1),(1070,884,1.)):
    halo(b,x,y-184*k,120,'#ffffff',.8)
  p=Pluma(8)
  for x,y,k in((80,690,1.),(900,692,1.1)): [p.raya([(x+math.cos(a)*26,y+math.sin(a)*26),(x+math.cos(a)*120*k,y+math.sin(a)*120*k)],9,'#ffffff',.9) for a in np.linspace(.2,6.1,9)]
  sobre(b,p.arr(0)); motas(b,60,['#ffd23c','#ff5a8a','#ffffff'],6,5,.9); cierra(b,'caballo-origen',.42)
def caballo_verdad():
  b=tono(fondo('estepa',700,1700),(1.04,.86,.80),1.,1.); halo(b,900,300,620,'#ffb870',.42); cono(b,1000,-60,740,1300,860,'#fff0b8',.5)
  p=Pluma(3); p.forma([(560,740),(1440,740),(1520,812),(480,812)],((0,740,0,812),('#d89a5c','#8a5230')),8); [p.elipse(80+i*122,60+22*math.sin(i*.9),13,17,['#ffd23c','#ff7a5a','#fff0b0'][i%3],4) for i in range(13)]; p.trazo([(20+i*122,34+22*math.sin(i*.9-.4)) for i in range(14)],4,'#130e17'); sobre(b,p.arr()); [halo(b,80+i*122,60+22*math.sin(i*.9),44,'#ffd060',.4) for i in range(13)]
  figura(b,'caballo','saluda','risa',1010,790,590,gira=30,tinte=tinte((1.0,1.12,.86)),luz=(1.14,1.06,.94),borde=('#fff6c8',0,-1,1.),sombra=.5)
  figura(b,'caballo','saluda','amor',330,886,680,gira=44,luz=(.78,.70,.86),borde=('#ffd8a0',1,-.4,.9),sombra=.5)
  for n,x,k in(('perro',90,.8),('rana',1420,.86),('mono',1530,.8)): figura(b,n,'arriba','risa',x,890,420*k,gira=30 if x<800 else 40,izq=x>800,luz=(.62,.56,.76),borde=('#ffd8a0',.4,-1,.8),sombra=.3)
  motas(b,120,['#ffd23c','#ff5a8a','#fff0b0','#5ad0c0'],7,5,.95); cierra(b,'caballo-verdad',.28)
# ───────── Adán ─────────
def cuarto(b,sem,c=('#7a5034','#4a2c24'),suelo=('#8a5a3a','#4a2a22')):
  """Una cabaña de troncos."""
  p=Pluma(sem); [p.forma([(-20,i*92-12),(W+20,i*92-12),(W+20,i*92+82),(-20,i*92+82)],((0,i*92-12,0,i*92+82),(c[0],c[1])),6) for i in range(8)]; [p.raya([(p.r.random()*1500,i*92+20+p.r.random()*40),(p.r.random()*1500+90,i*92+22+p.r.random()*40)],4,'#2e1814',.5) for i in range(8) for _ in range(3)]
  p.forma([(-10,720),(W+10,720),(W+10,H+10),(-10,H+10)],((0,720,0,H),suelo),7); [p.raya([(-100+i*230,730),(-260+i*300,H)],4,'#2e1814',.7) for i in range(9)]; sobre(b,p.arr())
def fogon(b,x,y,k,sem=4):
  p=Pluma(sem); p.forma([(x-170*k,y),(x-190*k,y-300*k),(x-120*k,y-380*k),(x-110*k,-20),(x+110*k,-20),(x+120*k,y-380*k),(x+190*k,y-300*k),(x+170*k,y)],((x-190*k,0,x+190*k,0),('#8a8494','#5a5466')),8); [p.elipse(x+(-130+(i*83)%260)*k,y-(330+(i*61)%300)*k,34*k,22*k,['#a09aaa','#76707f','#8a8494'][i%3],4) for i in range(9)]
  p.forma([(x-104*k,y),(x-104*k,y-150*k),(x-60*k,y-220*k),(x+60*k,y-220*k),(x+104*k,y-150*k),(x+104*k,y)],'#1c1014',7); hoguera(p,x-86*k,x+86*k,y-8,180*k,sem,4,7); p.trazo([(x-80*k,y-12),(x+70*k,y-26)],20*k,'#5a3222',False,borde=5); p.trazo([(x+80*k,y-10),(x-60*k,y-30)],20*k,'#6a3c28',False,borde=5); sobre(b,p.arr()); halo(b,x,y-90*k,520*k,'#ff9a3c',.46); halo(b,x,y-90*k,200*k,'#ffe08a',.4)
def oso_origen():
  b=np.zeros((H,W,3),F); cuarto(b,3); b*=.62; fogon(b,1330,742,1.); p=Pluma(6); silla(p,1010,836,1.25,nombre='Elías'); sobre(b,p.arr()); s_=np.exp(-(((xx-960)/190)**2+((yy-846)/26)**2)); b*=(1-s_*.5)[...,None]
  figura(b,'oso','cabizbajo','pena',430,880,680,gira=12,luz=(.80,.70,.72),borde=('#ffa850',1,-.3,1.),sombra=.6); figura(b,'oso','cede','duda',770,868,350,gira=0,tinte=tinte((1.14,1.02,.82)),luz=(.96,.84,.76),borde=('#ffb860',1,-.3,1.),sombra=.5)
  p=Pluma(8); p.caja(90,470,250,24,((0,470,0,494),('#a86a40','#6a3c28')),6); [p.elipse(140+i*74,452,34,22,'#e8b46a',5) for i in range(3)]; sobre(b,p.arr()); motas(b,46,['#ffb040','#ffe08a'],4,5,.9,True,(900,200,1600,700)); cierra(b,'oso-origen',.44)
def oso_verdad():
  b=np.zeros((H,W,3),F); cuarto(b,3,('#a86e46','#7a4a32'),('#b8794a','#7a4a30')); fogon(b,1390,742,.94,5); halo(b,700,380,640,'#ffc880',.26)
  p=Pluma(4); p.forma([(60,130),(270,130),(270,730),(60,730)],((60,0,270,0),('#8a5634','#6a3c28')),8); [p.trazo([(284,690-i*42),(322,690-i*42)],6,'#fff0d0',False,borde=2) for i in range(10)]   # las rayitas
  p.caja(346,96,250,184,'#5a3222',7); p.caja(364,114,214,148,((0,114,0,262),('#ffd8a0','#e89a5a')),4); [p.elipse(406+i*44,190+(12 if i in(1,2) else 0),20 if i in(0,3) else 14,22 if i in(0,3) else 16,['#8a5a3a','#b8864a','#a87440','#9a6a48'][i],4) for i in range(4)]; sobre(b,p.arr())
  figura(b,'oso','abrazo','llora',850,878,690,gira=52,luz=(1.06,1.,.92),borde=('#ffc070',.6,-.7,.8),sombra=.5); figura(b,'oso','abrazo','amor',650,886,540,gira=30,tinte=tinte((1.14,1.02,.82)),borde=('#ffc070',.6,-.7,.8),sombra=.5); figura(b,'oso','abrazo','alegre',1050,886,470,gira=30,izq=True,tinte=tinte((.94,.86,.82)),borde=('#ffc070',-.6,-.7,.8),sombra=.5)
  p=Pluma(8); silla(p,1210,880,1.05,('#d89a5c','#8a5230')); sobre(b,p.arr()); cierra(b,'oso-verdad',.28)
# ───────── Marc ─────────
def berimbau(p,x,y,k,rot=0.):
  g=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.trazo([g(0,0),g(46,-150),g(66,-330),g(44,-500),g(-16,-640)],13*k,'#8a5a34',True,borde=4.5*k); p.trazo([g(0,0),g(-16,-640)],3*k,'#f4ead0',False); q=g(44,-210); p.elipse(q[0],q[1],50*k,54*k,((q[0]-50*k,0,q[0]+50*k,0),('#f0b04a','#8a4a20')),6*k); p.elipse(q[0]-14*k,q[1],22*k,27*k,'#3a1c14',4*k)
def mono_origen():
  b=tono(fondo('roda',900,1560),(1.10,.84,.80),.86,1.); halo(b,1230,300,560,'#ffd890',.6); p=Pluma(3); silla(p,470,840,1.5); sobre(b,p.arr()); s_=np.exp(-(((xx-470)/230)**2+((yy-852)/28)**2)); b*=(1-s_*.5)[...,None]
  figura(b,'mono','silla','calma',500,846,700,gira=-8,tinte=tinte((.92,.90,.96),.4),luz=(1.,.92,.96),borde=('#ffe0a0',1,-.4,1.),sombra=.3,cab=(0,-26,0))
  p=Pluma(5); berimbau(p,250,850,.98,.16); sobre(b,p.arr()); figura(b,'mono','corre','risa',1290,744,330,gira=20,izq=True,luz=(.86,.70,.72),borde=('#ffe0a0',0,-1,1.),sombra=.5)
  p=Pluma(7); p.elipse(1236,610,34,17,'#f0c070',5,rot=-.3); [p.raya([(1222+i*13,602),(1230+i*13,616)],4,'#8a4a20') for i in range(3)]; sobre(b,p.arr()); b*=1-(np.exp(-(((xx-1060)/300)**2+((yy-752)/14)**2))*.34)[...,None]; petalos(b,12,26,1.1,((0,20,1600,820),)); cierra(b,'mono-origen',.36)
def mono_verdad():
  b=tono(fondo('roda',900,1560),(1.12,1.,.88),1.05,1.); halo(b,1230,260,560,'#fff0b0',.45); p=Pluma(3); silla(p,470,840,1.5); sobre(b,p.arr()); s_=np.exp(-(((xx-470)/230)**2+((yy-852)/28)**2)); b*=(1-s_*.5)[...,None]
  figura(b,'mono','silla','amor',500,846,760,gira=-4,borde=('#fff0b0',1,-.5,.9),sombra=.3,cab=(0,6,0)); p=Pluma(5); berimbau(p,250,850,.98,.16); sobre(b,p.arr()); figura(b,'mono','corre','risa',1180,820,440,gira=20,izq=True,tinte=tinte((1.14,1.04,.84)),borde=('#fff0b0',0,-1,.9),sombra=.5); petalos(b,12,46,1.2,((0,20,1600,820),)); cierra(b,'mono-verdad',.22)
# ───────── Ryder ─────────
def tigre_origen():
  b=tono(fondo('bosque',760,1560,gente=False),(.34,.46,.66),.55,1.08); b*=(.60+.40*ss(900,200,yy))[...,None]; n=ss(.36,.70,ruido(W,H,340,9,5,2.4)); b=b*(1-(n*.62)[...,None])+hx('#8aa0b8')*(n*.62)[...,None]*.8
  X=[(150,.70),(300,.80),(440,.72),(560,.86),(690,.74),(820,.90),(950,.76),(1080,.86),(1210,.72),(1340,.80),(1470,.70)]
  for i,(x,k) in enumerate(sorted(X,key=lambda q:q[1])): figura(b,'tigre',['firme','parado','cabizbajo'][i%3],'calma',x,560+k*150,430*k,gira=30 if x<800 else 40,izq=x>800,tinte=sil('#223246'),niebla=('#6a8098',.34-.2*(k-.7)),sombra=0,alfa=.92)
  b+=0; n=ss(.40,.74,ruido(W,H,300,19,5,2.8))*ss(520,740,yy); b=b*(1-(n*.6)[...,None])+hx('#7a90a8')*(n*.6)[...,None]*.86
  for i,(x,k) in enumerate(X): [halo(b,x+d*9*k,560+k*150-430*k*.90,7,'#fff0b0',.85) for d in(-1,1)]
  halo(b,800,980,520,'#ffb850',.34); figura(b,'tigre','rodillas','llora',800,884,760,gira=38,luz=(.92,.86,.88),borde=('#ffd890',0,1,.7),sombra=.6); cae(b,620,.14,60,'#d0e0f4',.75,4,1.9); cae(b,120,.14,96,'#ecf4ff',.7,6,2.8); cierra(b,'tigre-origen',.44)
def tigre_verdad():
  b=tono(fondo('calle',1300,1500),(.66,.56,.86),1.,1.02); halo(b,800,330,620,'#ffb45a',.5); p=Pluma(3)
  p.forma([(180,180),(1420,180),(1500,290),(100,290)],((0,180,0,290),('#e8503c','#a8242c')),9); [p.forma([(100+i*200,290),(300+i*200,290),(290+i*200,336),(200+i*200,350),(110+i*200,336)],['#fff0d0','#c8302c'][i%2],6) for i in range(7)]; [p.trazo([(x,300),(x,760)],17,'#6a3c28',False,borde=5) for x in(150,1450)]
  [p.trazo([(x,120),(x,190)],10,'#6a3c28',False,borde=4) for x in(470,1130)]; p.caja(400,46,800,92,'#3a1c1c',7); p.letra('COMPAÑÍA HARIMAU',800,94,66,'#ffe8b0'); sobre(b,p.arr())
  figura(b,'tigre','sirve','orgullo',800,770,540,gira=20,borde=('#ffd890',0,-1,.9),sombra=0)
  p=Pluma(5); p.forma([(120,640),(1480,640),(1500,700),(100,700)],((0,640,0,700),('#e8a868','#a8643c')),7); p.forma([(120,700),(1480,700),(1470,860),(130,860)],((0,700,0,860),('#8a4a30','#5a2c22')),7); [p.raya([(180+i*180,716),(180+i*180,846)],5,'#3a1a18') for i in range(8)]
  p.forma([(690,586),(910,586),(890,650),(710,650)],((690,0,910,0),('#9a9ab0','#4a485e')),6); p.elipse(800,586,110,22,'#f0a850',5)
  X=[180+i*124 for i in range(11)]; [p.elipse(x,630,34,13,'#fff6e4',4.4) for x in X]
  for x,y,k in((60,150,1.),(1540,150,1.)): p.trazo([(x,-10),(x,y-60)],6,'#130e17'); p.forma([(x-42,y-50),(x+42,y-50),(x+54,y+20),(x+36,y+76),(x-36,y+76),(x-54,y+20)],((x-54,0,x+54,0),('#ffb84a','#fff0b0','#ff8a2a')),6,True); p.caja(x-34,y-64,68,14,'#5a2a22',5); p.caja(x-30,y+74,60,14,'#5a2a22',5)
  sobre(b,p.arr()); [luzde(b,x,165,200,'#ffb040',.5) for x in(60,1540)]
  for i,x in enumerate(X):
    p=Pluma(20+i); p.trazo([(x,790),(x,890)],10,'#4a2820',False,borde=4); p.elipse(x,790,38,12,'#c8743c',5); sobre(b,p.arr())
    n=['tigre','tigre','cuervo','tigre','tigre','perro','tigre','tigre','tigre','oso','tigre'][i]; figura(b,n,'trono','alegre',x,868,300,gira=150,tinte=tinte([(1.,1.,1.),(1.12,1.02,.86),(.92,.9,1.)][i%3]),luz=(.72,.62,.72),borde=('#ffd08a',0,-1,1.),sombra=0)
  for x in X: b+=hx('#ffffff')*(np.exp(-((xx-x-8*np.sin(yy/16))/9)**2)*ss(624,590,yy)*ss(520,600,yy)*.3)[...,None]
  cierra(b,'tigre-verdad',.34)
# ───────── La Muerte Rosa ─────────
def flor(p,x,y,k,c='#ff9a2a'):
  [p.elipse(x+math.cos(a)*15*k,y+math.sin(a)*12*k,11*k,10*k,c,3*k) for a in np.linspace(0,6.28,8)[:-1]]; p.elipse(x,y,11*k,9*k,'#ffd23c',3*k)
def trajinera(p,x,y,k,c,vela=True):
  p.forma([(x-150*k,y-34*k),(x+150*k,y-34*k),(x+112*k,y+24*k),(x-112*k,y+24*k)],((0,y-34*k,0,y+24*k),(c,'#3a1830')),5*k+1); [p.trazo([(x+d*96*k,y-34*k),(x+d*96*k,y-150*k)],7*k,'#8a5a34',False,borde=2.6*k) for d in(-1,1)]; p.forma([(x-124*k,y-140*k),(x-70*k,y-196*k),(x+70*k,y-196*k),(x+124*k,y-140*k)],((x-124*k,0,x+124*k,0),(c,'#ffd23c',c)),5*k+1,True); [flor(p,x+i*36*k,y-168*k-abs(2-abs(i))*4*k,.72*k,['#ff9a2a','#ff5a9a'][i%2]) for i in range(-2,3)]
  if vela: p.caja(x-7*k,y-72*k,14*k,38*k,'#fff6e0',2.6); p.forma([(x-7*k,y-74*k),(x,y-104*k),(x+7*k,y-74*k)],'#ffb030',2.2,True)
def agua(b,y0,arriba,abajo,sem=3):
  m=ss(-2,2,yy-y0-5*np.sin(xx/70)); q=hx(arriba)*(1-ss(y0,H,yy))[...,None]+hx(abajo)*ss(y0,H,yy)[...,None]; q=q*(.86+.28*ruido(W,H,60,sem,4,6.))[...,None]; b[:]=b*(1-m[...,None])+q*m[...,None]
def reflejo(b,x,y0,col,k,w=26): b+=hx(col)*(np.exp(-((xx-x-7*np.sin(yy/9))/w)**2)*ss(y0,y0+20,yy)*(.45+.55*(np.sin(yy/5.5)>-.2))*k*(1-.6*ss(y0,H,yy)))[...,None]
def ajolote_origen():
  b=tono(fondo('muelle',800,1560),(.30,.34,.62),.6,1.05); b*=(.7+.3*ss(900,100,yy))[...,None]; agua(b,560,'#243056','#0a0a18',4); halo(b,1180,150,190,'#dfe6ff',.7); reflejo(b,1180,566,'#c8d4ff',.5,60)
  p=Pluma(3); p.forma([(1000,560),(1330,520),(1390,566),(1320,640),(1060,650)],((0,520,0,650),('#a83a6a','#4a1838')),8); p.raya([(1040,600),(1330,560)],7,'#ff8ab8',.7); [flor(p,x,y,1.,c) for x,y,c in((960,690,'#ff9a2a'),(1090,730,'#ff5a9a'),(1420,700,'#ff9a2a'),(1250,760,'#fff0b0'),(880,780,'#ff5a9a'))]; sobre(b,p.arr())
  figura(b,'ajolote','jala','llora',330,872,820,gira=6,luz=(.74,.76,1.02),borde=('#dfe6ff',1,-.5,1.),sombra=.5)
  p=Pluma(5); p.trazo([(400,410),(478,340),(600,470),(740,640),(930,756)],15,'#d8b078',True,borde=5); [p.raya([(520+i*38,392+i*37),(536+i*38,388+i*37)],4,'#7a5a34') for i in range(10)]; sobre(b,p.arr())
  # la máscara volvió sola
  im=cv2.imread(f'{RAIZ}/src/assets/objetos/mascara.webp',-1).astype(F); q=cv2.warpAffine(im,cv2.getRotationMatrix2D((im.shape[1]/2,im.shape[0]/2),64,.40)+np.array([[0,0,1010-im.shape[1]/2],[0,0,792-im.shape[0]/2]]),(W,H),flags=cv2.INTER_AREA)/255; a=q[...,3:]*(1-ss(800,850,yy)[...,None]*.9); b[:]=b*(1-a)+q[...,:3]*F([1.1,.86,.86])*a; halo(b,1010,790,150,'#ffb8dc',.34)
  p=Pluma(6); [p.trazo([(1010-r_,838+i*7),(1010,848+i*8),(1010+r_,838+i*7)],4,'#a8c0f0',True,.8) for i,r_ in enumerate((110,170,230))]; sobre(b,p.arr()); cae(b,460,.18,54,'#b8c8f0',.65,4,1.7); cierra(b,'ajolote-origen',.44)
def ajolote_verdad():
  b=tono(fondo('muelle',800,1560),(.52,.34,.66),.9,1.05); agua(b,520,'#5a2c6a','#1c1030',4); halo(b,800,420,760,'#ff9a50',.30); p=Pluma(3); L=[]
  for i in range(12):
    f_=0 if i<5 else 1 if i<9 else 2; j=i if i<5 else i-5 if i<9 else i-9; n=(5,4,3)[f_]; k=(.62,.84,1.08)[f_]; x=(j+.5)*W/n+(f_*26-20); y=(560,650,770)[f_]
    if f_==2: x=(210,1390,1180)[j]; y=(800,800,700)[j]
    L.append((x,y,k)); trajinera(p,x,y,k,['#e83a7a','#3a9ac8','#e8a02a','#8a4ac8'][i%4])
  sobre(b,p.arr())
  for x,y,k in L: luzde(b,x,y-88*k,120*k,'#ffb040',.7); reflejo(b,x,y+26*k,'#ffb850',.6,20*k)
  p=Pluma(7); p.forma([(440,846),(1160,846),(1210,H+20),(390,H+20)],((0,846,0,H),('#c8743c','#6a3424')),8); r=p.r; [flor(p,420+i*40+r.normal(0,8),852+r.normal(0,8),.9+.3*r.random(),['#ff9a2a','#ffb83c','#ff7a1c'][i%3]) for i in range(20)]; sobre(b,p.arr())
  figura(b,'ajolote','suelta','amor',800,872,720,gira=50,luz=(1.06,.94,.98),borde=('#ffc070',0,-1,1.),sombra=.4); motas(b,90,['#ff9a2a','#ffd23c'],7,5,.95); motas(b,60,['#ffe08a'],4,8,1.,True); cierra(b,'ajolote-verdad',.34)
# ───────── Neil ─────────
def plato(p,x,y,k,lleno=True,vapor=False):
  p.elipse(x,y,86*k,26*k,((x-86*k,0,x+86*k,0),('#ffffff','#b8c8d8')),6*k); 
  if lleno: p.forma([(x-64*k,y-6*k),(x-46*k,y-46*k),(x,y-70*k),(x+46*k,y-46*k),(x+64*k,y-6*k)],((0,y-70*k,0,y),('#ffffff','#e8dcc8')),5*k,True); [p.raya([(x+(-40+i*16)*k,y-(20+(i*13)%28)*k),(x+(-34+i*16)*k,y-(24+(i*13)%28)*k)],4*k,'#a89a88',.8) for i in range(6)]
VERDE=lambda im:tono(im[...,[0,2,1]]*F([.9,.92,.80]),(1.06,.98,.78),.66)
def rana_origen():
  b=np.zeros((H,W,3),F); cuarto(b,4,('#5a6a54','#34443c'),('#6a5a40','#33291f')); b*=.66; luzde(b,800,120,520,'#ffb85a',.62); p=Pluma(3); p.trazo([(800,-10),(800,70)],5,'#130e17'); p.forma([(748,80),(852,80),(870,150),(730,150)],((730,0,870,0),('#ffd27a','#fff6c8','#ff9a3a')),6); p.caja(1220,150,270,250,'#1c2a3a',9); sobre(b,p.arr()); d=((xx>1222)&(xx<1488)&(yy>152)&(yy<398)).astype(F); cae(b,900,.14,44,'#a8c8e8',.9,5,2.,d)
  figura(b,'rana','palmas','triste',430,850,900,gira=-8,luz=(.92,.84,.80),borde=('#ffd08a',.6,-.8,.8),sombra=.4); figura(b,'rana','mesa','alegre',1170,850,560,gira=6,izq=True,tinte=VERDE,luz=(1.,.94,.86),borde=('#ffd08a',.6,-.8,.8),sombra=.4)
  p=Pluma(6); p.forma([(520,770),(1090,770),(1150,858),(460,858)],((0,770,0,858),('#c8864c','#7a4a30')),8); p.forma([(460,858),(1150,858),(1140,886),(470,886)],'#5a3222',6); plato(p,650,802,.92); plato(p,960,802,.92); [p.elipse(760+i*44,838-(i%2)*6,19,12,((741+i*44,0,779+i*44,0),('#fff0a0','#c8862a')),4.4) for i in range(3)]; sobre(b,p.arr())
  for x in(650,960): b+=hx('#ffffff')*(np.exp(-((xx-x-14*np.sin(yy/22))/16)**2)*ss(744,700,yy)*ss(560,690,yy)*.34)[...,None]
  cierra(b,'rana-origen',.46)
def rana_verdad():
  b=tono(fondo('pantano',690,gente=True),(1.18,.96,.74),1.,1.); luzde(b,800,300,520,'#ffd060',.55); p=Pluma(3); p.elipse(800,300,190,190,((0,110,0,490),('#fff0a0','#ffb83c','#ff7a3c')),9); [p.raya([(800+math.cos(a)*220,300+math.sin(a)*220),(800+math.cos(a)*340,300+math.sin(a)*340)],16,'#ffe08a',.9) for a in np.linspace(3.2,6.2,11)]; p.forma([(330,650),(1270,650),(1360,712),(1270,770),(330,770),(240,712)],((0,650,0,770),('#f0c070','#a86a3c')),8); p.trazo([(360,656),(1240,656)],20,'#f8e4a8',False,borde=5); sobre(b,p.arr())
  figura(b,'rana','arriba','alegre',800,716,500,gira=40,tinte=VERDE,borde=('#fff6c0',0,-1,1.),sombra=.5)
  figura(b,'rana','abrazo','llora',240,884,680,gira=26,luz=(.80,.70,.72),borde=('#ffe08a',1,-.6,1.),sombra=.5); p=Pluma(7); p.forma([(246,452),(398,446),(408,556),(254,564)],((246,0,408,0),('#8a8aa4','#34324a')),7,True); p.elipse(322,449,76,18,'#4a485e',6); p.raya([(268,482),(274,540)],8,'#ffffff',.7); sobre(b,p.arr())
  for n,x,k in(('panda',1330,.9),('oso',1460,1.),('tigre',1560,.86)): figura(b,n,'arriba','risa',x,896,430*k,gira=44,izq=True,luz=(.72,.62,.68),borde=('#ffe08a',.8,-.8,1.),sombra=.3)
  petalos(b,12,46,1.2,((0,20,1600,640),)); cierra(b,'rana-verdad',.28)
# ───────── Maestro Andre ─────────
def sombrero(p,x,y,k,rot=0.):
  g=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.forma([g(-170,54),g(-92,8),g(0,-92),g(92,8),g(170,54),g(88,78),g(0,86),g(-88,78)],((0,y-92*k,0,y+86*k),('#ffe9b0','#d8a85c','#8a5a34')),6*k); [p.raya([g(0,-88),g(u,62)],3*k,'#8a5a34',.7) for u in range(-150,151,30)]; [p.trazo([g(-u,v),g(0,v+14),g(u,v)],3.4*k,'#9a6a3c',True,.7) for u,v in((44,-36),(90,8),(136,46))]
def pulpo_origen():
  b=np.zeros((H,W,3),F); t=ss(0,560,yy)[...,None]; b[:]=hx('#1c1e3c')*(1-t)+hx('#5a4a7a')*t; n=ss(.42,.72,ruido(W,H,320,7,5,2.2))*ss(520,60,yy); b=b*(1-(n*.6)[...,None])+hx('#0f1024')*(n*.6)[...,None]; agua(b,560,'#34406a','#10142c',4)
  # la isla, con sus cuarenta luces, y lo que venía detrás
  p=Pluma(3); p.forma([(620,564),(700,300),(860,120),(1080,70),(1330,60),(1520,130),(W+30,210),(W+30,564)],((0,60,0,564),('#2a3a6e','#46609a','#22305c')),9,True); [p.raya([(700+i*105,540),(790+i*100,300-i*14),(940+i*92,130-i*3)],10,'#8ab0e0',.5) for i in range(7)]; p.trazo([(700,300),(860,122),(1080,72),(1330,62),(1520,132)],20,'#dfeaff',True,.9,borde=5); cr=lambda t:(700+t*820,300-230*math.sin(min(1.57,t*2.5))+max(0,t-.75)*240); [p.elipse(cr(t)[0]+p.r.normal(0,6),cr(t)[1]+30+p.r.random()*26,24+p.r.random()*20,16+p.r.random()*12,'#eef5ff',0) for t in np.linspace(0,1,34)]; [p.trazo([(cr(t)[0]-22,cr(t)[1]+52),(cr(t)[0],cr(t)[1]+70+p.r.random()*30),(cr(t)[0]+26,cr(t)[1]+56)],7,'#dfeaff',True,.95,borde=0) for t in np.linspace(.03,.97,15)]; [p.elipse(cr(t)[0]-40+p.r.normal(0,26),cr(t)[1]+p.r.normal(-34,20),4+p.r.random()*5,4+p.r.random()*5,'#ffffff',0) for t in np.linspace(0,.9,30)]
  p.forma([(860,574),(930,500),(1010,470),(1090,440),(1180,462),(1270,500),(1350,574)],((0,440,0,574),('#3a4a44','#1c2628')),7); [p.forma([(x-34,y),(x-26,y-22),(x+26,y-22),(x+34,y),(x+22,y+2),(x+22,y+30),(x-22,y+30),(x-22,y+2)],'#4a2c30',4) for x,y in((960,520),(1050,488),(1140,476),(1220,506),(1280,534))]; r=p.r; X=[(880+r.random()*440,0) for _ in range(40)]; X=[(x,566-(1-abs((x-1105)/250)**1.6)*104*(.15+.8*r.random())) for x,_ in X]; [p.elipse(x,y,4.4,5.4,'#ffd060',1.6) for x,y in X]; sobre(b,p.arr()); [halo(b,x,y,15,'#ffb840',.8) for x,y in X]; halo(b,1105,520,260,'#ffb040',.20)
  p=Pluma(6); p.forma([(-20,770),(200,742),(420,752),(560,800),(640,H+20),(-20,H+20)],((0,742,0,H),('#4a5064','#20242e')),8,True); p.trazo([(520,800),(520,560)],16,'#6a4a34',False,borde=5); sobre(b,p.arr())
  figura(b,'pulpo','rodillas','llora',300,850,680,gira=30,luz=(.66,.72,.96),borde=('#ffd08a',1,-.2,.8),sombra=.5); cae(b,480,.3,58,'#b8c8f0',.6,4,1.7); cierra(b,'pulpo-origen',.44)
def pulpo_verdad():
  b=tono(fondo('tatami',690),(.92,.94,1.02),.86,1.); p=Pluma(3); X0,X1,Y0,Y1=470,1130,40,740; q=tono(fondo('templo',900,1300),(.86,1.,1.02),.8,1.); halo(q,800,250,460,'#fff6d8',.4); cae(q,760,.1,56,'#ffffff',.8,4,1.8); d=((xx>X0)&(xx<X1)&(yy>Y0)&(yy<Y1)).astype(F)[...,None]; b=b*(1-d)*.66+q*d; p.caja(X0-40,0,40,Y1+6,((X0-40,0,X0,0),('#8a5634','#5a3222')),7); p.caja(X1,0,40,Y1+6,((X1,0,X1+40,0),('#8a5634','#5a3222')),7); p.caja(X0-60,-10,X1-X0+120,50,((0,0,0,40),('#9a6040','#5a3222')),7); sobre(b,p.arr())
  t=np.clip((yy-Y1)/(H-Y1),0,1); a=ss(1.,.6,np.abs(xx-800)/(330+260*t))*(yy>Y1); b+=hx('#fff0c8')*(a*.34)[...,None]
  with sin_sombrero(): figura(b,'pulpo','suelta','risa',800,856,690,gira=48,borde=('#ffffff',0,-1,.8),sombra=.5,man=('palma','palma','sin'))
  p=Pluma(5); p.trazo([(1290,250),(1290,300)],9,'#5a4a4a',False,borde=3); p.elipse(1290,250,9,9,'#c8c8d4',3); sombrero(p,1290,350,.86,.06); sobre(b,p.arr()); luzde(b,1290,330,170,'#ffe08a',.32); cae(b,160,.1,70,'#ffffff',.6,9,2.4,d[...,0]); cierra(b,'pulpo-verdad',.3)
if __name__=='__main__':
  F_={k.replace('_','-'):v for k,v in globals().items() if k.endswith(('_origen','_verdad')) and callable(v)}
  for n in sys.argv[1:] or F_: F_[n]()
