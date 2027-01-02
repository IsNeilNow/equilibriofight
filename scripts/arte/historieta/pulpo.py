from vinetas import *; import cosas as C
casa_=lambda hora='noche',x=800,w=1400,borr=0,**k:lug('tatami',x,w,hora,borr=borr,**k)
fondo_=lambda hora='noche',x=800,w=1500,borr=0:lug('abismo',x,w,hora,borr=borr)
MAE=['isao','grulla','espada','carpa','jabali','abad','oyakata','espada','grulla','isao','jabali','carpa']
def mar(c0='#2a3a6a',c1='#7a6a9a',y=520,a='#2a4a7a',b_='#0c1834',hora='noche',sem=3):
  return lambda b:(plano(c0,c1,hora)(b),agua(b,y,a,b_,sem))
def islita(x=800,y=560,k=1.,**q): return dib(lambda p:C.isla(p,x,y,k,**q))
def notas(n,sem=1,c='#f4e8c8',tx='#6a5a4a'):
  """Hojas escritas por todos lados."""
  def d(p):
    r=np.random.default_rng(sem)
    for i in range(n):
      x,y,a=r.uniform(60,1540),r.uniform(40,860),r.uniform(-.4,.4); f=lambda u,v:(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)); p.forma([f(-58,-76),f(58,-76),f(58,76),f(-58,76)],c,5); [p.raya([f(-40,-50+j*24),f(40-(j*17)%30,-50+j*24)],4,tx,.8) for j in range(5)]
  return dib(d)
# ── origen
V('cuarenta-uno','A',mar('#f0d8a8','#ffe8c8',470,'#7ab0a8','#4a7a80','recuerdo'),islita(800,520,1.5),publico(MAE,60,1540,720,340,'parado','calma',osc=1.,filas=2,var=.05),g('pulpito','parado','alegre',800,880,470,gira=20))
V('pregunta-espada','B',lug('dojang',600,1000,'recuerdo'),g('espada','derecha','grito',900,850,640,gira=20),g('pulpito','lee','duda',560,870,440,gira=40),dib(lambda p:[p.letra('¿?',470+i*90,300-(i%2)*70,64,'#8a5a2c') for i in range(3)]))
V('dato-raro','D',casa_('recuerdo',borr=2),g('isao','cede','amor',1080,850,620,gira=20,izq=True),g('pulpito','lee','serio',600,860,500,gira=20),dib(lambda p:(C.tazon(p,860,600,.9),C.vapor(p,860,530,.8))),dib(lambda p:(p.caja(300,140,330,150,'#fff4dc',6),p.letra('Dato raro: me',465,200,30,'#3a2a24'),p.letra('guardó la sopa.',465,246,30,'#3a2a24'))))
V('miran-mar','G',mar('#5a3a6a','#e8905a',500,'#6a4a7a','#1c1434','tarde'),dib(lambda p:p.forma([(-20,660),(1620,640),(1620,920),(-20,920)],'#4a3444',9)),dib(lambda p:[p.trazo([(x,500),(x+60,488),(x+130,500)],6,'#2a1c40',True,.7,borde=0) for x in(700,900,1060)]),publico(MAE,120,1480,860,430,'mira_arriba','triste',osc=.42,filas=1,var=.05),vi=.4)
V('no-corras','D',casa_('tarde'),g('isao','parado','triste',1060,850,620,gira=20,izq=True),g('pulpito','mira_arriba','duda',580,860,480,gira=20),luz(1060,380,360,'#ffc890',.35))
V('nada-noche','D',mar('#1a2240','#2e3a5c',330,'#1c2c50','#080e1e','lluvia',6),g('pulpito','corre','fuerza',820,640,420,gira=40,sombra=0,corta=(yy<520).astype(F)),dib(lambda p:[C.ola(p,x,y,k,('#2c4474','#101a34')) for x,y,k in((260,700,.6),(1360,780,.8))]),clima('lluvia',1.5),vi=.5)
V('sombrero-clavo','B',plano('#4a3a30','#1c1410','lluvia'),dib(lambda p:[p.raya([(i*130,0),(i*130+10,900)],7,'#2a1c14',.8) for i in range(13)]),dib(lambda p:p.elipse(800,300,16,16,'#9a9aa8',5)),obj('sombrero',800,450,.95,-4),clima('lluvia',.5),vi=.45)
V('no-hay-isla','G',mar('#3a4a6a','#8a90a8',420,'#3a5070','#141e34','manana',9),g('andrejoven' if 0 else 'pulpito','parado','susto',800,800,400,gira=150,sombra=0,corta=(yy<640).astype(F)),dib(lambda p:[p.elipse(800,648+i*8,120+i*70,10+i*3,'#c8d8f0',0,.25) for i in range(3)]),dib(lambda p:C.ola and None),clima('niebla',.5),vi=.4)
V('llegue-tarde','D',plano('#22304e','#0a1020','lluvia'),c('pulpito','llora',800,430,900,gira=14,pose='tapa'),obj('sombrero',800,210,.55,0),clima('lluvia',1.),vi=.5)
# ── cap 1
V('escribe-isla','D',casa_('recuerdo',borr=2),notas(9,4),g('andrejoven','lee','triste',760,850,620,gira=20),dib(lambda p:C.vela(p,1120,860,1.4)),luz(1120,720,340,'#ffc060',.5))
V('copia-maestros','A',plano('#e8d8b0','#a89060','recuerdo'),notas(16,7),publico(['espada','grulla','jabali','carpa'],160,760,800,430,'derecha','serio',osc=1.),g('andrejoven','lee','serio',1120,860,620,gira=20,izq=True))
V('mil-hojas','G',casa_('noche',700,1700),notas(26,3,'#d8d0e8','#4a4460'),g('pulpo','mesa','calma',800,860,640,gira=20),mancha_(800,880,420,5),vi=.5)
V('tinta-gotea','B',plano('#2a2038','#0a0712','noche'),obj('pergamino',800,300,.62),dib(lambda p:[(p.trazo([(620+i*60,410),(624+i*60,470+(i*37)%150)],15,'#0c0812',False,borde=0),p.elipse(624+i*60,480+(i*37)%150,11,16,'#0c0812',0)) for i in range(7)]),mancha_(800,800,300,3),vi=.5)
V('carta-vuela','A',mar('#3a2a5a','#a86a7a',560,'#3a3a6a','#141430','tarde'),dib(lambda p:[C.carta(p,200+i*150,470-i*42+(i%2)*50,.62-.02*i,-.3+(i%3)*.22) for i in range(9)]),g('pulpo','suelta','calma',330,870,600,gira=30))
V('oso-temprano','D',casa_('noche'),g('oso','brazos','alegre',1020,860,690,gira=20,izq=True),g('pulpo','parado','harto',500,850,690,gira=20),dib(lambda p:C.valija(p,1300,870,1.1)))
V('guarda-pincel','D',casa_('manana',borr=2),g('pulpo','cabizbajo','sorpresa',640,850,690,gira=20),dib(lambda p:(C.cofre(p,1100,860,1.3),p.trazo([(1040,700),(1180,640)],15,'#a8643c',False,borde=5),p.forma([(1180,660),(1230,610),(1190,628)],'#1c1418',4))),luz(1100,740,260,'#ffe0a0',.4))
# ── cap 2
V('jefe-verde','D',lug('arena',800,1300,'noche',gente=True),g('ajolote','senala','risa',1080,860,640,gira=20,izq=True),g('pulpo','parado','harto',520,860,690,gira=20),clima('papel',.8))
V('rios-manantial','D',plano('#ffe8c0','#c89a6a','tarde'),dib(lambda p:([p.trazo([(x,0),(x+30,260),(x-20,520),(x+20,900)],26,'#6aa8c8',True,borde=7) for x in(160,300,440,580)],[p.caja(x-50,360,100,120,'#e8f0f4',6,a=.7) for x in(170,310,450,590)])),dib(lambda p:[p.trazo([(1120,330),(1120+math.cos(a)*200,300-math.sin(a)*230),(1120+math.cos(a)*330,640-math.sin(a)*60)],13,'#6ac8e8',True,borde=4) for a in(.5,1.1,1.6,2.1,2.7)]),g('ajolote','suelta','risa',1120,840,620,gira=20,izq=True,sombra=0))
V('muchisimo','B',lug('arena',900,900,'noche',gente=True,borr=3),c('pulpo','feliz',800,380,1000,gira=14),clima('papel',.6))
# ── cap 3
V('pagina-cuarenta','D',lug('estepa',800,1300,'dia',borr=1),dib(lambda p:C.libro_grande(p,1060,520,1.1,'#2a6a4a','40')),g('caballo','derecha','orgullo',480,850,640,gira=20))
V('diez-sombras','A',lug('estepa',700,1500,'tarde'),*[g('caballo','derecha','serio',260+i*150,800+(i%2)*10,520,gira=20,alfa=.16+.07*i,sil='#3a1c34',sombra=0) for i in range(6)],g('caballo','derecha','serio',1200,850,640,gira=20),clima('polvo',.7))
V('sin-costillas','D',lug('estepa',900,1300,'tarde'),g('pulpo','tapa','risa',540,850,690,gira=20),g('caballo','cruzados','duda',1100,850,640,gira=20,izq=True))
# ── cap 4
V('abuelo-risa','D',lug('roda',900,1300,'recuerdo',borr=1),g('tainha','silla','risa',640,830,600,gira=20,sombra=0),dib(lambda p:berimbau(p,760,820,1.1) if 0 else None),g('pulpo','parado','duda',1120,850,690,gira=20,izq=True,tono=(1.,.94,.8)))
V('palmas-tarde','D',lug('roda',800,1400,'noche',gente=True),g('pulpo','palmas','alegre',800,860,690,gira=14),g('mono','baila','risa',330,860,600,gira=20),dib(lambda p:[p.letra('clap',x,y,54,'#ffe070') for x,y in((1080,250),(1180,340),(1060,460),(560,240))]),sfx('clAp',1290,520,84,'#ff9a5a',.12),clima('luciernagas',.5))
V('silba-mal','B',lug('roda',1000,900,'noche'),g('pulpo','parado','feliz',800,860,690,gira=150),dib(lambda p:[(p.elipse(980+i*60,300-i*60+(i%2)*20,20,15,'#ffe070',5),p.trazo([(998+i*60,296-i*60+(i%2)*20),(998+i*60,226-i*60+(i%2)*20)],7,'#ffe070',False,borde=3)) for i in range(3)]),clima('petalos',.5))
# ── cap 5
V('ocho-mangas','D',lug('bangkok',700,1400,'lluvia'),g('perro','senala','risa',1080,860,660,gira=20,izq=True),g('pulpo','parado','duda',520,850,690,gira=20),dib(lambda p:[p.trazo([(1200+(i%4)*70,300+(i//4)*120),(1190+(i%4)*70,390+(i//4)*120)],30,['#3a7ac8','#e8a02a'][i%2],False,borde=5) for i in range(8)]),clima('lluvia'))
V('cinco-nombres','D',plano('#2a1c40','#0c0816','tinta'),*[g(n,'parado','calma',260+i*270,840,a,gira=20,sil=None,alfa=.72,sombra=0,sat=.5) for i,(n,a) in enumerate((('kla',520),('sorn',540),('nok',500),('pichai',540),('mali',380)))],clima('luciernagas',.8),vi=.5)
V('apunta-no','D',lug('bangkok',900,1300,'manana'),g('pulpo','hinca','llora',560,860,680,gira=20),g('cuervo','cruzados','triste',1080,850,660,gira=20,izq=True),clima('lluvia',.5))
# ── cap 6
V('dos-tazas','D',lug('templo',800,1300,'noche'),dib(lambda p:C.mesa(p,800,860,520,150)),g('panda','mesa','alegre',1080,830,620,gira=20,izq=True,sombra=0),g('pulpo','mesa','pena',520,830,650,gira=20,sombra=0),dib(lambda p:[(C.tazon(p,x,722,.66),C.vapor(p,x,672,.6)) for x in(720,880)]),clima('petalos',.6))
V('cartas-monton','B',casa_('noche',1000,900,2),dib(lambda p:[C.carta(p,560+(i%4)*150,860-(i//4)*70-(i%2)*14,.8,-.3+(i*.37)%.6) for i in range(20)]),g('pulpo','cabizbajo','triste',800,700,560,gira=20,sombra=0),vi=.5)
V('levanta-viejo','D',lug('templo',800,1300,'noche'),g('panda','jala','enojo',560,860,660,gira=20),g('pulpo','silla','susto',1100,820,640,gira=20,izq=True,sombra=0),rayas(800,420,'#ffe0a0',40,420,.5),clima('petalos'))
V('bebe-te','B',lug('templo',1000,900,'manana',borr=2),c('pulpo','calma',800,350,950,gira=14,pose='lee'),dib(lambda p:(C.tazon(p,800,760,1.4,'#3a7a5a'),C.vapor(p,800,660,1.3))),clima('petalos',.5))
# ── cap 7
V('marea-crece','G',fondo_('tinta',700,1700),g('pulpo','parado','grito',1000,880,1150 if 0 else 690,gira=20,izq=True,sil='#050208',sombra=0),dib(lambda p:[p.trazo([(1000,760),(1000+math.cos(a)*420,700-math.sin(a)*360),(1000+math.cos(a+.3)*700,640-math.sin(a+.2)*520)],58-i*3,'#07030c',True,borde=0) for i,a in enumerate((.1,.5,1.,1.5,2.,2.5,2.9))]),puro(lambda p:[p.elipse(x,y,r_,r_*1.2,'#ffffff',0,.9) for x,y,r_ in((970,330,9),(1014,330,9),(620,330,4),(660,250,3),(1380,300,4),(1290,180,3),(820,160,4),(1150,140,3))]),g('pulpo','parado','serio',360,870,520,gira=40),vi=.5)
V('mil-voces','G',fondo_('manana',700,1700),dib(lambda p:[(p.elipse(800+math.cos(i*2.4)*(60+i*8.5),470+math.sin(i*2.4)*(40+i*4.6),9+(i*7)%15,9+(i*7)%15,'#fff0b0',3,a=.9)) for i in range(84)]),g('pulpo','suelta','llora',800,880,660,gira=20),luz(800,420,760,'#ffe090',.45),clima('burbujas'),vi=.3)
V('cangrejo-cuatro','D',fondo_('manana',900,1300),rayo(620,0,420,520,880,'#fff0b0',.35),g('pulpo','saluda','alegre',560,860,690,gira=20),dib(lambda p:C.cangrejo(p,1120,800,1.35)),clima('burbujas',.6))
# ── cap 8
V('gato-tarde','D',casa_('manana'),dib(lambda p:C.puerta(p,1180,800,330,640,abierta=.95)),luz(1180,500,320,'#ffe8c0',.5),g('gato','parado','picaro',1120,850,640,gira=20,izq=True),g('pulpo','parado','harto',500,850,690,gira=20))
V('vio-caer','A',lug('dojang',600,1500,'nieve' if 0 else 'noche'),dib(lambda p:[p.letra('|||||'[:1+i%5],240+(i%8)*150,180+(i//8)*70,44,'#8a8ab0') for i in range(16)]),g('gato','caido','cansado',560,850,520,gira=10),g('pulpo','parado','pena',1290,800,560,gira=20,izq=True,sil='#0c0a18',sombra=0),clima('nieve',1.3),vi=.5)
V('se-sento','B',casa_('tinta',1000,900),g('andrejoven','ovillo','triste',800,860,620,gira=20),clima('burbujas',.4),vi=.55)
V('los-dos-piso','D',casa_('dia'),g('gato','caido','risa',1080,860,520,gira=10),g('pulpo','acostado','risa',500,830,640,gira=10,sombra=0),clima('petalos',.5))
V('hoja-usada','D',plano('#e8dcc0','#a89470','manana'),obj('hoja',800,450,1.05,0),dib(lambda p:p.letra('Que no se pierda nada',800,450,44,'#1c1418')),vi=.35)
# ── finales
V('dedos-hoja','B',casa_('noche',900,900,4),c('pulpo','miedo',800,300,940,gira=14,pose='lee'),obj('hoja',800,720,.5),dib(lambda p:[p.elipse(700+i*60,620+(i%2)*20,8,13,'#8ad0f0',3) for i in range(4)]),vi=.5)
V('cierra-cortinas','A',casa_('perfecto',700,1500),g('pulpo','silla','calma',800,830,660,gira=20,sombra=0,sat=.45),dib(lambda p:[(p.forma([(x0,0),(x0+w,0),(x0+w*(.8 if x0<800 else 1),900),(x0+w*(0 if x0<800 else .2),900)],'#5a4a5a',9),[p.raya([(x0+w*(.2+.2*i),0),(x0+w*(.2+.2*i),900)],7,'#3a2e3c',.8) for i in range(4)]) for x0,w in((-20,420),(1200,420))]),vi=.3)
V('luz-fondo','G',mar('#0c1430','#1c2a50',260,'#12244a','#02040c','noche'),dib(lambda p:(C.luna(p,1240,130,62),C.casa(p,800,800,.62,'#3a4a5a','#2a2c40',True))),luz(800,760,200,'#ffc060',.8),clima('burbujas',.4),vi=.55)
V('borra-ocho','D',plano('#f0e6cc','#b8a47c','manana'),dib(lambda p:([p.trazo([(x,920),(x+40*s,760),(x-20*s,600),(800+(x-800)*.45,480)],44-abs(x-800)*.02,'#328c50',True,borde=9) for x,s in((120,1),(330,1),(540,1),(720,1),(900,-1),(1090,-1),(1290,-1),(1490,-1))],p.forma([(420,400),(1180,380),(1160,470),(440,490)],'#1c1418',0,a=.4))),vi=.3)
V('abre-ventanas','A',casa_('dia',700,1500),dib(lambda p:[C.ventana(p,x,300,260,300,('#8ad0f0','#ffe8c0')) for x in(360,800,1240)]),g('perro','jala','fuerza',380,860,600,gira=30),g('mono','trepa','risa',830,800,560,gira=30,sombra=0),g('oso','jala','fuerza',1250,860,660,gira=30),dib(lambda p:[p.forma([(300+i*90,560+(i*71)%200),(330+i*90,550+(i*71)%200),(322+i*90,586+(i*71)%200)],'#c8b89a',4) for i in range(12)]),clima('petalos'))
V('once-pisos','D',casa_('dia',800,1400),g('perro','caido','risa',360,850,480,gira=10),g('mono','caido','risa',780,870,480,gira=10),mancha_(1200,860,190,7,'#3a2a2a') if 0 else dib(lambda p:p.forma([(1060,830),(1120,800),(1200,824),(1290,796),(1350,836),(1280,880),(1160,890)],'#1c1018',8)),g('oso','ovillo','pena',1200,830,560,gira=20,izq=True,sombra=0),dib(lambda p:[p.letra(t,x,y,90,'#ffe070') for t,x,y in(('10',380,360),('10',790,340),('11',1200,200))]))
V('pincel-polvo','B',casa_('dia',900,900,4),dib(lambda p:([p.trazo([(560,300),(1040,300)],20,'#6a4430',False,borde=6)],p.trazo([(800,300),(800,620)],22,'#a8643c',False,borde=6),p.forma([(776,620),(824,620),(812,720),(800,750),(788,720)],'#3a3440',6),[p.elipse(700+(i*53)%220,420+(i*71)%300,5,5,'#e8e0d0',0,.8) for i in range(14)])))
V('once-burbujas','G',fondo_('noche',700,1700),g('pulpo','silla','miedo',420,840,620,gira=20,sombra=0),dib(lambda p:[(p.elipse(740+i*74,780-i*56-(i%2)*40,30+(i%3)*6,30+(i%3)*6,'#0a0610',6),p.elipse(730+i*74,768-i*56-(i%2)*40,8,6,'#8a7ab8',0)) for i in range(11)]),vi=.55)
V('quita-sombrero','D',casa_('manana',borr=3),c('andresin','miedo',720,420,980,gira=14,pose='lee'),obj('sombrero',1090,480,.72,20),vi=.35)
V('nota-forro','B',plano('#c8a060','#7a5a30','manana'),dib(lambda p:([p.elipse(800,450,330-i*26,330-i*26,'#d8b070' if i%2 else '#c09850',5) for i in range(11)],p.forma([(620,330),(990,310),(1010,590),(630,610)],'#fff6e0',7),[p.trazo([(620+i*36,326-i*1.8),(634+i*36,344-i*1.8)],5,'#a82c3a',False,borde=0) for i in range(11)],p.letra('Andre:',800,390,46,'#2a1c24'),p.letra('te mandamos',812,460,42,'#2a1c24'),p.letra('a tiempo.',812,522,42,'#2a1c24'))),vi=.35)
V('votan-maestros','A',casa_('recuerdo',700,1600),publico(MAE,90,1510,850,450,'parado','amor',osc=1.,filas=2,var=.05),dib(lambda p:[C.vela(p,x,880,.9) for x in(300,800,1300)]),luz(800,500,700,'#ffd890',.35))
V('ola-isla','G',mar('#1c2a4a','#5a6a90',640,'#26406a','#0a1428','lluvia'),dib(lambda p:C.ola(p,420,760,2.1,('#2a4a80','#0c1630'))),islita(1180,700,.9),publico(['isao','grulla','espada','carpa'],1080,1300,610,110,'parado','calma',osc=1.),clima('lluvia',1.4),vi=.5)
V('se-moja','D',lug('muelle',800,1300,'lluvia'),g('andresin','suelta','feliz',620,860,690,gira=20),g('gato','parado','picaro',1120,850,640,gira=20,izq=True),clima('lluvia',1.5))
V('cuartito','D',lug('club',500,1200,'dia'),dib(lambda p:C.puerta(p,1260,800,300,600,abierta=.95)),g('andresin','mesa','calma',540,850,640,gira=20,sombra=.2),g('vecino1','mesa','llora',900,850,540,gira=20,izq=True),g('monito','parado','duda',1260,850,440,gira=20,izq=True))
V('pan-tierra','D',lug('muelle',800,1300,'tarde'),g('andresin','toca','amor',560,850,690,gira=20),g('monito','corre','alegre',1060,850,460,gira=30),dib(lambda p:[p.trazo([(900-i*40,700+i*40),(860-i*40,702+i*40)],8,'#fff0d0',False,.8,borde=0) for i in range(3)]))
