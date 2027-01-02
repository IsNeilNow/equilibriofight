from vinetas import *; import cosas as C
ONCE=['gato','perro','cuervo','panda','caballo','oso','mono','tigre','ajolote','rana']
def mar(c0,c1,y,a,b_,hora,sem=3): return lambda b:(plano(c0,c1,hora)(b),agua(b,y,a,b_,sem))
MAE=['isao','grulla','espada','carpa','jabali','abad','oyakata']
V('isla-amanece','G',mar('#c8688a','#ffd8a0',560,'#4a7a9a','#1c3a5a','manana'),dib(lambda p:C.luna(p,1180,470,110,'#ffe0a0')),dib(lambda p:C.isla(p,720,620,1.35)),publico(MAE,330,1120,700,190,['derecha','patada' if 0 else 'acecho','parado'],'serio',osc=.95),dib(lambda p:[p.trazo([(x,300-i*12),(x+26,288-i*12),(x+52,300-i*12)],6,'#3a2a4a',True,.8,borde=0) for i,x in enumerate((980,1060,1120))]))
V('una-noche','A',mar('#14182e','#2e3a5c',700,'#1c3050','#060a16','lluvia'),dib(lambda p:(C.ola(p,520,800,2.0,('#2a4a80','#0a1228')),C.isla(p,1180,760,.72))),clima('lluvia',1.6),vi=.5)
V('llega-tarde','B',mar('#3a4a6a','#9aa0b8',520,'#3a5070','#101a30','manana'),g('pulpito','parado','llora',800,850,520,gira=150,sombra=0,corta=(yy<740).astype(F)),clima('niebla',.5),vi=.45)
def camina(b):
  L=[('dojang','noche',300,'nieve'),('estepa','dia',900,'polvo'),('bosque','lluvia',700,'lluvia'),('calle','neon',500,None)]
  for i,(l,h,x0,cl) in enumerate(L):
    t=np.zeros_like(b); lug(l,x0,1000,h)(t); g('andrejoven' if i<2 else 'pulpo','corre' if 0 else 'parado','serio',800,850,[520,580,640,690][i],gira=60,sil=None)(t)
    if cl: clima(cl)(t)
    a=int(i*400); q=t[:,600:1000]; b[:,a:a+400]=q
  dib(lambda p:[p.trazo([(i*400,-10),(i*400,910)],16,'#14101c',False,borde=0) for i in(1,2,3)])(b)
V('mil-anos','G',camina,vi=.3)
V('todo-escrito','D',lug('tatami',800,1300,'noche',borr=2),dib(lambda p:[(p.forma([(x-58,y-76),(x+58,y-76),(x+58,y+76),(x-58,y+76)],'#d8d0e8',5),[p.raya([(x-40,y-50+j*24),(x+40-(j*17)%30,y-50+j*24)],4,'#4a4460',.8) for j in range(5)]) for x,y in((120,160),(300,120),(480,170),(1120,150),(1300,120),(1480,180),(180,360),(1420,380),(330,340),(1270,330))]),g('pulpo','lee','serio',800,860,690,gira=14),obj('pergamino',800,560,.34),luz(800,520,420,'#ffe0a0',.4),vi=.45)
V('se-pudre','D',plano('#2a1c38','#060309','tinta'),mancha_(800,640,420,9),obj('pergamino',800,330,.8),dib(lambda p:([p.trazo([(560+i*70,500),(556+i*70,600+(i*47)%170)],20,'#0a0610',False,borde=0) for i in range(8)],[p.forma([(560+i*60,690),(590+i*60,690),(575+i*60,736)],'#f0ecf8',4) for i in range(8)],[p.forma([(576+i*60,800),(606+i*60,800),(591+i*60,756)],'#f0ecf8',4) for i in range(7)])),vi=.5)
V('hoja-sola','B',plano('#3a2c50','#0e0a18','noche'),obj('hoja',800,450,.62),luz(800,450,420,'#fff0c0',.55),clima('luciernagas',.7),vi=.5)
V('carta-llega','A',lug('calle',700,1500,'noche'),dib(lambda p:[C.carta(p,260+i*215,280+((i*97)%260),.9,-.35+(i*.31)%.7) for i in range(6)]),g('perro','mira_arriba','sorpresa',560,860,640,gira=20),g('cach1','senala','alegre',1060,860,420,gira=20,izq=True),clima('papel',.4))
V('van-once','G',lug('escalera',700,1700,'noche'),*[g(n,'corre' if 0 else 'parado','serio',x,y,a,gira=150,sombra=.2) for n,x,y,a in(('panda',800,470,150),('rana',700,520,180),('oso',900,540,200),('caballo',640,600,230),('tigre',980,620,240),('mono',780,640,240),('ajolote',520,720,300),('cuervo',1100,730,310),('perro',650,820,400),('gato',940,860,440))],clima('nieve'),luz(800,300,420,'#ffc870',.35),vi=.45)
V('once-pie','G',lug('tatami',700,1700,'manana'),g('pulpo','parado','calma',800,690,520,gira=14),*[g(n,'firme' if 0 else 'parado','serio',x,y,a,gira=20,izq=x>800) for n,x,y,a in(('oso',330,740,500),('rana',1270,740,480),('tigre',560,750,470),('panda',1050,750,460),('cuervo',170,850,500),('caballo',1440,850,500),('mono',420,860,480),('ajolote',1210,860,480),('perro',640,880,520),('gato',960,880,510))],clima('petalos'))
