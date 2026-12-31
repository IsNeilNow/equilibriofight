"""Lugares del modo historia: muelle viejo, bosque sin caminos y fondo del mar. python3 scripts/arte/fondos_historia.py [nombre…]"""
from fondos_nuevos import *
def bote(l,x,y,s,c,seed=1):
  r=np.random.default_rng(seed); q=[(x-210*s,y-44*s),(x-150*s,y+10*s),(x-90*s,y+40*s),(x+110*s,y+40*s),(x+170*s,y+6*s),(x+214*s,y-62*s)]
  l.poly([(x-210*s,y-44*s),(x-60*s,y-20*s),(x+90*s,y-24*s),(x+214*s,y-62*s)]+q[::-1][1:],l.v(y-60*s,y+40*s,mix(c,'#ffffff',.25),c,mix(c,'#1a1028',.5)),soft=False); l.line([(x-210*s,y-44*s),(x-60*s,y-20*s),(x+90*s,y-24*s),(x+214*s,y-62*s)],11*s,'#fff0d2'); l.line([(x-172*s,y-6*s),(x,y+10*s),(x+184*s,y-12*s)],5*s,mix(c,'#1a1028',.6),.8)
  l.line([(x+10*s,y-22*s),(x+4*s,y-330*s)],10*s,'#5a3a30'); l.line([(x+6*s,y-22*s),(x+1*s,y-330*s)],3*s,'#c99a6a'); l.poly([(x+12*s,y-316*s),(x+30*s,y-60*s),(x+168*s,y-72*s),(x+110*s,y-200*s)],l.u(x,x+170*s,'#fff2d8','#e0b89a','#a07a86')); [l.line([(x+14*s+k*5*s,y-(280-k*52)*s),(x+(70+k*26)*s,y-(250-k*44)*s)],3*s,'#a07a72',.6) for k in range(4)]
  l.poly([(x-6*s,y-300*s),(x-14*s,y-58*s),(x-140*s,y-62*s)],l.u(x-140*s,x,'#c98f88','#f6dcc0')); l.line([(x+4*s,y-326*s),(x-206*s,y-46*s)],2.5*s,'#3a2430'); l.line([(x+4*s,y-326*s),(x+212*s,y-62*s)],2.5*s,'#3a2430'); l.poly([(x+4*s,y-330*s),(x+4*s,y-300*s),(x+52*s,y-318*s)],'#d8323c')
def poste(l,x,y0,y1,w,soga=True):
  l.poly([(x-w*.46,y0),(x+w*.46,y0+4),(x+w*.54,y1),(x-w*.54,y1)],l.u(x-w*.5,x+w*.5,'#c09a78','#7a5444','#3a2430')); l.ell(x,y0+2,w*.46,w*.16,'#dcb890'); l.ell(x,y0+2,w*.26,w*.08,'#8a6048'); [l.line([(x+q*w*.2,y0+16),(x+q*w*.22+3,(y0+y1)/2),(x+q*w*.24,y1-6)],3,'#3a2430',.55) for q in(-1.4,-.2,1)]
  if soga: [l.line([(x-w*.56,y0+44+k*13),(x,y0+52+k*13),(x+w*.56,y0+43+k*13)],10,'#e0c088' if k%2 else '#b8905a') for k in range(4)]
def muelle():
  """Muelle viejo de un puerto de pescadores, tarde ventosa."""
  l=Boceto(141); r=l.r; l.rect(0,0,W,H,l.v(0,640,'#5a7fae','#9fb4c8','#e8c8b0','#ffcf9a')); cl=fbm(H,W,420,121,4.2,5); yy=np.mgrid[0:H,0:W][0]; l.stamp(ss(.48,.62,cl)*ss(600,120,yy)*.92,'#fff2e2'); l.stamp(ss(.57,.70,np.roll(cl,-26,0))*ss(600,120,yy)*.6,'#8a8fb0'); l.glow(820,560,900,'#ffd9a0',.75,'screen',.55)
  ridge(l,612,150,131,l.v(470,612,'#7f8fb0','#c8a8a8'),x0=-40,x1=1150); ridge(l,612,90,137,l.v(520,612,'#8a96b4','#d0b0a8'),x0=2050)
  # faro
  fx=2360; l.poly([(fx-150,616),(fx-96,560),(fx-30,540),(fx+64,548),(fx+150,616)],l.v(540,616,'#8a7a7e','#5a4a5a'),soft=True); l.poly([(fx-30,548),(fx-20,300),(fx+20,300),(fx+30,548)],l.u(fx-30,fx+30,'#fff4e0','#e2c4b4','#8a7288')); [l.poly([(fx-28+k*2.2,520-k*56),(fx+28-k*2.2,520-k*56),(fx+26-k*2.2,492-k*56),(fx-26+k*2.2,492-k*56)],l.u(fx-28,fx+28,'#ee5a4a','#c03038','#701c38')) for k in range(4)]; l.rect(fx-28,290,56,10,'#4a3040'); l.rect(fx-17,258,34,34,'#ffe9a0'); l.poly([(fx-24,260),(fx,228),(fx+24,260)],'#b02a34'); l.glow(fx,276,300,'#ffe6a0',.6)
  l.rect(0,606,W,240,l.v(606,800,'#e8b89a','#7f94ac','#3a5a78')); [l.line([(x,y),(x+20+k*120,y+r.normal(0,1.5))],2+k*4,'#ffeacb' if r.random()<.55 else '#4a6684',.55) for _ in range(330) for k in[r.random()**1.6] for x,y in[(r.random()*W,610+k*150)]]; l.glow(820,640,560,'#ffd9a0',.55,'screen',.2)
  for x,s,c_ in((1120,.34,'#3a6a8a'),(1700,.44,'#b8463a'),(2700,.36,'#3f7a5a')): bote(l,x,628+s*30,s,c_,int(x))
  for i in range(17): x,y,s=700+r.random()*1900,130+r.random()*300,6+r.random()*13; l.line([(x-s*2,y-s*.5),(x-s,y-s),(x,y),(x+s,y-s),(x+s*2,y-s*.4)],2.6,'#fff8ee' if i%3 else '#4a4a66')
  save('muelle-lejos',grade(gouache(l.arr(),161,(34,17,9,5),line=.12,tint=(.16,.12,.18)),con=1.06,sat=1.04),82,True)
  l=Boceto(143); r=l.r; hor=704
  # casetas sobre pilotes a los lados
  l.capa('casas')
  def caseta(x,w,h,c,luz=True):
    y=hor-h; l.rect(x,y,w,h+6,l.u(x,x+w,mix(c,'#ffe8c8',.3),c,mix(c,'#1a1028',.45)))
    n=int(w/30); [l.line([(x+k*w/n,y),(x+k*w/n+r.normal(0,2),hor)],3.4,mix(c,'#1a1028',.6),.75,smooth=False) for k in range(n+1)]; [l.line([(x+k*w/n+9,y+10),(x+k*w/n+8,hor-6)],3,mix(c,'#ffe8c8',.55),.35) for k in range(n)]
    l.poly([(x-34,y+8),(x+w+34,y+8),(x+w-8,y-74),(x+12,y-74)],l.v(y-74,y+8,'#8a93a8','#454a66')); [l.line([(x+12+(w-20)*k/14,y-74),(x-34+(w+68)*k/14,y+8)],4,'#2c2c48',.7,smooth=False) for k in range(15)]; [l.line([(x+16+(w-20)*k/14,y-72),(x-27+(w+68)*k/14,y+6)],3,'#c2cad8',.4,smooth=False) for k in range(14)]
    X=x+w*.55; l.rect(X-58,y+48,116,92,'#2a1c30'); l.rect(X-50,y+56,100,76,l.v(y+56,y+132,'#ffe6a4','#ffa94a') if luz else '#35486a'); l.rect(X-4,y+56,8,76,'#2a1c30'); l.rect(X-50,y+90,100,7,'#2a1c30'); (l.glow(X,y+94,210,'#ffb858',.6,'atop') if luz else 0)
  caseta(-30,430,330,'#7a5a54'); caseta(420,300,250,'#8a4a44',False); caseta(2350,330,270,'#4f6a78',False); caseta(2700,420,350,'#84604e')
  # redes colgadas con boyas
  l.capa('redes')
  for x0,x1,y in((700,1010,470),(2090,2360,486)):
    poste(l,x0,y-14,hor+4,24,False); poste(l,x1,y-10,hor+4,24,False); f=lambda t:y+math.sin(t*math.pi)*40; l.line([(x0+(x1-x0)*t,f(t)) for t in np.linspace(0,1,14)],6,'#e0c088')
    for k in range(15): t=k/14; [l.line([(x0+(x1-x0)*np.clip(t+q*.035*(-1)**(q+k),0,1),f(t)+q*30) for q in range(6)],2.2,'#d8c4a4',.75)]; [l.line([(x0+(x1-x0)*np.clip(t+q*.035*(-1)**(q+k+1),0,1),f(t)+q*30) for q in range(6)],2.2,'#d8c4a4',.75)]
    for t,c_ in((.15,'#e8503c'),(.42,'#ffc23c'),(.7,'#3fa7a0'),(.9,'#e8503c')): l.ell(x0+(x1-x0)*t,f(t)+20,15,20,l.u(x0+(x1-x0)*t-15,x0+(x1-x0)*t+15,mix(c_,'#ffffff',.4),c_,mix(c_,'#1a1028',.4)))
  # borda: postes con soga
  l.capa('borda')
  px=[1060,1290,1536,1782,2030]; [poste(l,x,560,hor+22,38) for x in px]; [l.line([(a+18,606),((a+b)/2,652),(b-18,606)],11,'#8a6440') or l.line([(a+18,603),((a+b)/2,649),(b-18,603)],4,'#f0d6a0') for a,b in zip(px,px[1:])]
  # faroles
  l.capa('faroles')
  for x in(1175,1905): l.line([(x,hor+4),(x,350)],10,'#2c2436'); l.line([(x,356),(x+(44 if x<1536 else -44),340)],8,'#2c2436'); X=x+(44 if x<1536 else -44); l.rect(X-17,350,34,46,'#ffe2a0'); l.poly([(X-24,352),(X,330),(X+24,352)],'#2c2436'); l.rect(X-22,394,44,8,'#2c2436'); l.rect(X-2,350,4,46,'#2c2436'); l.glow(X,374,250,'#ffc870',.7,'atop')
  # cajas, barriles, trampas
  l.capa('redes')
  for x,s,q in((820,1.,0),(905,.8,1),(2140,.95,1),(2235,1.1,0),(860,.7,2)):
    y=hor+(4 if q<2 else -82)
    if q%2==0: w=84*s; l.rect(x-w/2,y-w,w,w,l.u(x-w/2,x+w/2,'#d8a86c','#a87444','#6a4238')); [l.line([(x-w/2,y-w*k/4),(x+w/2,y-w*k/4)],3.4,'#4a2c30',smooth=False) for k in range(5)]; [l.line([(x+d*w*.46,y-w),(x+d*w*.46,y)],9*s,'#e8c08a' if d<0 else '#7a5040',smooth=False) for d in(-1,1)]; l.line([(x-w*.4,y-w*.95),(x+w*.4,y-w*.06)],8*s,'#c8965c')
    else: h=104*s; l.poly([(x-30*s,y-h),(x+30*s,y-h),(x+40*s,y-h*.5),(x+30*s,y),(x-30*s,y),(x-40*s,y-h*.5)],l.u(x-40*s,x+40*s,'#c88a54','#8a5438','#42242c'),soft=False); l.ell(x,y-h,30*s,9*s,'#e0b078'); [l.line([(x-(33+5*(k%2))*s,y-h*t),(x,y-h*t+7),(x+(33+5*(k%2))*s,y-h*t)],7*s,'#5a5a72') for k,t in enumerate((.8,.5,.2))]
  l.capa()
  # tablones en perspectiva, húmedos
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#b48a70','#8a6254','#4f3640')); cx=1536
  for i in range(-30,31):
    a,b=cx+i*78,cx+i*78*2.6; c_=mix('#a87c62','#6a4a48',r.random()); l.poly([(a,hor+8),(a+78,hor+8),(b+203,H+10),(b,H+10)],c_,.55); l.line([(a,hor+8),(b,H+10)],3.4,'#2f1f2c',.9,smooth=False); l.line([(a+4,hor+8),(b+9,H+10)],2.4,'#f0cca4',.4,smooth=False)
    for _ in range(5): t=r.random(); u=r.random(); f=lambda t:(a+(b-a)*t+(78+125*t)*u,hor+8+(H-hor)*t); p,q=f(t),f(min(1,t+.12+r.random()*.2)); l.line([p,q],1.6+t*2,'#4a3038' if r.random()<.6 else '#e8c09a',.45)
    for t in(.16,.62): l.ell(a+(b-a)*t+16+20*t,hor+8+(H-hor)*t,3+3*t,2+2*t,'#2a1c28',.8)
  for y,h in((hor,11),(hor+60,3),(hor+168,4)): l.rect(-10,y,W+20,h,'#33222e',.85 if h>5 else .5)
  for i in range(18): x,y=r.random()*W,hor+30+r.random()*280; s=(y-hor)/300; l.ell(x,y,60+130*s,7+12*s,'#ffdcb4',.16,'atop')
  l.line([(330,900),(420,868),(560,884),(600,916),(500,934),(400,922),(430,896),(540,900)],15,'#8a6440'); l.line([(330,896),(420,864),(560,880),(600,912),(500,930),(400,918),(430,892),(540,896)],5,'#f0d6a0')
  l.capa('*')
  l.glow(820,700,900,'#ffcf98',.22,'atop',.5); l.rect(0,0,W,H,l.v(0,H,('#3a3060',.06),('#ffb070',.04),('#2a1838',.24)),op='atop')
  save('muelle',grade(gouache(l.arr(),163,(22,11,6,4),line=.46,keep=.5,tint=(.16,.09,.14)),con=1.11,sat=1.06))
def arbol(l,x,y,w,h,seed,c=('#5a6a72','#2c3848','#141a2c'),raiz=True):
  r=np.random.default_rng(seed); L=[(x-w*.5+math.sin(k*1.1+seed)*w*.07,y-h*k/8) for k in range(9)]; Rr=[(x+w*.5+math.sin(k*.9+seed*2)*w*.07,y-h*k/8) for k in range(9)]
  if raiz: L[0],Rr[0]=(x-w*.8,y+6),(x+w*.82,y+6)
  l.poly(L+Rr[::-1],l.u(x-w*.5,x+w*.55,*c),soft=True)
  if raiz:
    for k in range(7): d=-1.5+k*.5; q=[(x+d*w*.26,y-w*(.7-.1*abs(d))),(x+d*w*.6,y-w*.16),(x+d*w*(.95+r.random()*.25),y+10+r.random()*26)]; l.line(q,w*.15,c[1] if k%2 else mix(c[0],c[1],.5)); l.line([(a-w*.03,b-w*.02) for a,b in q],w*.035,c[0],.7)
  for k in range(int(w/7)): u=(r.random()-.5)*.86; t0=r.random()*.85; l.line([(x+u*w+math.sin((t0+j*.07)*9+k)*5,y-h*(t0+j*.05)) for j in range(4)],2.4+r.random()*3,c[2] if u>-.25 or r.random()<.5 else mix(c[0],'#ffffff',.2),.6)
  for k in range(2): X,Y=x+(r.random()-.5)*w*.4,y-h*(.25+.4*r.random()); l.ell(X,Y,w*.10,w*.17,c[2]); l.ell(X,Y,w*.15,w*.23,c[2],.35)
def bosque():
  """Bosque cerrado de noche: luna entre troncos, luciérnagas y raíces como mapas."""
  l=Boceto(151); r=l.r; l.rect(0,0,W,H,l.v(0,760,'#0e1c38','#1f4460','#4a8a90','#8fc0a8')); l.glow(1660,240,820,'#dff6e0',.85); l.ell(1660,220,92,92,'#fbfff0'); l.ell(1634,206,18,14,'#d4e6d6',.7); l.ell(1690,246,26,18,'#d4e6d6',.6); l.ell(1660,262,12,9,'#d4e6d6',.6); l.fog(330,760,'#a8dcc8',.7,41,320)
  for lay,(n,c,w0,a) in enumerate(((44,'#3f7482',34,'#5a94a0'),(34,'#28536a',52,'#3f7482'),(22,'#17354e',78,'#28536a'))):
    for i in range(n): x=(i+r.random()*.8)*W/n; 
    for i in range(n):
      x=(i+r.random()*.8)*W/n; w=w0*(.6+r.random()*.7)
      if abs(x-1660)<150-lay*20: continue
      l.poly([(x-w*.7,760),(x-w*.42,520),(x-w*.36,-10),(x+w*.36,-10),(x+w*.42,520),(x+w*.7,760)],c,soft=True); l.line([(x-w*.34,700),(x-w*.3,0)],w*.12,a,.6)
      for k in range(4): y=60+r.random()*420; d=(-1)**k; l.line([(x,y),(x+d*w*1.5,y-30),(x+d*w*3,y-24-r.random()*50)],w*.2,c)
    l.fog(420+lay*60,770,'#9fd6c6',.5-lay*.1,43+lay,280)
  for k in range(7): x=1660+(k-3)*150; l.poly([(1640+k*8,220),(1660+k*8,220),(x+150,770),(x-40,770)],'#eafff0',.09,'screen')
  save('bosque-lejos',grade(gouache(l.arr(),171,(36,18,9,5),line=.05,tint=(.06,.12,.18)),con=1.08,sat=1.05),82,True)
  l=Boceto(153); r=l.r; hor=706
  hoja=lambda x,y,s,c_:l.ell(x,y,17*s,7*s,c_,.95,rot=r.random()*3.1)
  # copas que cierran el cielo
  l.capa('copas')
  for i in range(1500): x=r.random()*W; d=abs(x-1600)/1536; lim=90+170*d**1.4; y=r.random()**1.4*lim; hoja(x,y,.7+r.random()*1.1,mix(mix('#0f2230','#2f6a54',r.random()),'#8fd09a',.55*(y/lim)*r.random()))
  for x,w,s in((90,210,3),(430,150,5),(760,120,8),(1010,96,11),(2110,104,14),(2400,140,17),(2730,190,20),(3010,170,23)): l.capa('troncos-cerca' if x in(90,430,2730,3010) else 'troncos'); arbol(l,x,hor+18,w,730,s,('#6f8f8a','#2f4a50','#101a2a'))
  # lianas y ramas
  l.capa('troncos-cerca')
  for x0,x1,y in((90,760,190),(430,1010,250),(2110,2730,220),(2400,3010,150)): l.line([(x0,y),((x0+x1)/2,y+110),(x1,y+20)],9,'#1f3a3a'); [l.line([(x0+(x1-x0)*t,y+math.sin(t*math.pi)*96),(x0+(x1-x0)*t+r.normal(0,8),y+math.sin(t*math.pi)*96+40+r.random()*90)],3,'#3f7058') for t in np.linspace(.08,.92,11)]
  # farol de piedra y estacas con cintas: alguien intentó marcar el camino
  l.capa('medio')
  X=1250; [l.poly(p,l.u(X-60,X+60,'#a8bcb4','#5f7478','#2a3848')) for p in([(X-46,hor+8),(X+46,hor+8),(X+34,hor-22),(X-34,hor-22)],[(X-15,hor-22),(X+15,hor-22),(X+13,hor-122),(X-13,hor-122)],[(X-42,hor-122),(X+42,hor-122),(X+34,hor-140),(X-34,hor-140)],[(X-32,hor-140),(X+32,hor-140),(X+30,hor-194),(X-30,hor-194)],[(X-66,hor-190),(X+66,hor-190),(X+22,hor-230),(X-22,hor-230)])]; l.rect(X-17,hor-184,34,36,'#ffd98a'); l.glow(X,hor-166,230,'#ffc26a',.75,'atop'); l.ell(X,hor-238,12,14,'#8fa49e'); [l.ell(X-50+k*17,hor-190+(k%3)*4,13,6,'#4f8a5a') for k in range(5)]
  for x,t_ in((1880,-8),(1960,10),(2020,-4)): l.line([(x,hor+8),(x+t_,hor-104)],11,'#6a5a50'); l.line([(x-3,hor+6),(x+t_-3,hor-102)],3,'#c0a88a'); l.poly([(x+t_-8,hor-92),(x+t_+8,hor-92),(x+t_+50,hor-70),(x+t_+36,hor-60),(x+t_+58,hor-48),(x+t_+6,hor-76)],'#d8333c')
  l.capa()
  # suelo de musgo, hojas y raíces
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#4a7060','#2f4a48','#141e2a')); l.poly([(1180,hor),(1960,hor),(2560,H+10),(560,H+10)],l.v(hor,H,'#8a9a80','#5a645c','#2a3438'),.6); l.stamp(ss(.45,.7,fbm(H,W,120,155,4))*ss(hor,hor+40,np.mgrid[0:H,0:W][0])*.4,'#7fb07a')
  for i in range(16): x=r.random()*W; y=hor+20+r.random()*200; s=.5+(y-hor)/200; q=[(x+k*70*s,y+math.sin(k*1.3+i)*14*s) for k in range(6)]; l.line(q,20*s,'#22303a'); l.line([(a,b-5*s) for a,b in q],7*s,'#7f9a8c',.75)
  for i in range(900): t=r.random()**.75; y=hor+8+t*300; l.ell(r.random()*W,y,(8+14*t),(3+4*t),mix(['#6a8a5a','#a8763c','#3a5a4a','#c89a4a'][i%4],'#101a28',.15+r.random()*.35),.85,rot=(r.random()-.5)*1.1)
  for i in range(80): t=r.random(); tuft(l,(r.random()*1100 if i%2 else W-r.random()*1100),hor+12+t*290,24+40*t,['#8fc47a','#4f8a5a','#2a5a48'],6,w=2.4+2*t)
  for x,y,s in((640,hor+34,1.),(690,hor+40,.7),(2300,hor+30,.9),(2360,hor+44,1.2),(930,hor+20,.6),(2480,hor+26,.7)): l.poly([(x-7*s,y),(x-5*s,y-34*s),(x+5*s,y-34*s),(x+7*s,y)],'#e8f4e0'); l.poly([(x-32*s,y-30*s),(x-20*s,y-54*s),(x,y-62*s),(x+20*s,y-54*s),(x+32*s,y-30*s)],l.v(y-62*s,y-30*s,'#8ff0e0','#2f9aa8'),soft=True); [l.ell(x+d*12*s,y-44*s,4*s,3*s,'#eafff8') for d in(-1,0.2,1)]; l.glow(x,y-40*s,110*s,'#7ff0e0',.7,'atop')
  for x,y in((452,300),(2388,360),(2742,250)): l.capa('troncos' if x==2388 else 'troncos-cerca'); [l.ell(x+d*12,y,7,5,'#ffe27a') or l.ell(x+d*12,y,2,5,'#101a2a') for d in(-1,1)]
  l.capa()
  for k in range(5): x=1460+k*110; l.poly([(1600+k*20,-10),(1650+k*20,-10),(x+180,H),(x-60,H)],'#dcfff0',.07,'screen')
  l.fog(620,800,'#a8e0d0',.38,51,240); l.capa('*'); l.rect(0,0,W,H,l.u(0,W,('#060c1c',.45),('#060c1c',0),('#060c1c',0),('#060c1c',.45)),op='atop')
  save('bosque',grade(gouache(l.arr(),173,(22,11,6,4),line=.45,keep=.5,tint=(.05,.09,.14)),con=1.12,sat=1.08))
def alga(l,x,y,h,c,seed):
  r=np.random.default_rng(seed); q=[(x+math.sin(k*.8+seed)*22*(k/9),y-h*k/9) for k in range(10)]; l.line(q,9,mix(c,'#0a1430',.35))
  for k in range(1,10):
    for d in(-1,1): X,Y=q[k]; l.poly([(X,Y),(X+d*24,Y-22),(X+d*(54+r.random()*16),Y-30),(X+d*30,Y+4)],mix(c,'#9ff0c8',.35*k/9*r.random()),.95,soft=True)
def abismo():
  """Fondo del mar: la biblioteca hundida del Pulpo."""
  l=Boceto(181); r=l.r; l.rect(0,0,W,H,l.v(0,800,'#3fb0d8','#1f78b4','#14448a','#0e2458')); l.glow(1536,-60,1300,'#c8fbff',.85,'screen',.7)
  for k in range(15): x=300+k*175; w=30+r.random()*70; d=(x-1536)*.55; l.poly([(1536+(x-1536)*.5-w*.4,-10),(1536+(x-1536)*.5+w*.4,-10),(x+d+w*2,820),(x+d-w*2,820)],'#c8fbff',.06+.05*r.random(),'screen')
  ridge(l,760,260,191,l.v(420,760,'#2a72ac','#184a88')); ridge(l,770,170,197,l.v(560,770,'#1f5a98','#123672'),sharp=1.2)
  # barco hundido
  bx,by=2280,640; l.c.save(); l.c.translate(bx,by); l.c.rotate(-.16); [l.poly(p,f) for p,f in(([(-330,-60),(-270,50),(-120,96),(180,96),(290,30),(360,-110),(200,-50),(-80,-30)],l.v(-110,96,'#3f78a4','#1c3f74')),)]; [l.line([(-290+k*20,-30+k*28),(0,20+k*24),(320-k*24,-50+k*30)],5,'#12305e',.8) for k in range(4)]; [l.ell(-190+k*86,24-abs(k-2)*5,14,14,'#0c2148') for k in range(6)]; l.line([(-40,-30),(-70,-330)],15,'#1f4a80'); l.line([(150,-40),(170,-250)],13,'#1f4a80'); l.line([(-160,-230),(40,-270)],10,'#1f4a80'); l.poly([(-150,-226),(30,-262),(0,-150),(-60,-120),(-130,-150)],'#5a94b8',.55); l.c.restore()
  for i in range(60): x,y=560+r.random()*900+math.sin(i)*60,250+r.random()*190; s=5+r.random()*7; l.poly([(x-s*2,y),(x,y-s*.8),(x+s*1.6,y),(x,y+s*.8)],'#dff8ff' if i%4 else '#ffd08a',.75,soft=True); l.poly([(x-s*1.7,y),(x-s*2.9,y-s*.8),(x-s*2.9,y+s*.8)],'#dff8ff' if i%4 else '#ffd08a',.75)
  l.fog(520,820,'#4aa0cc',.4,61,320); save('abismo-lejos',grade(gouache(l.arr(),191,(36,18,9,5),line=.06,tint=(.05,.10,.22)),con=1.07,sat=1.05),82,True)
  l=Boceto(183); r=l.r; hor=708
  # estantes de roca con pergaminos
  l.capa('estantes')
  def roca(x0,x1,top,seed):
    q=np.random.default_rng(seed); n=12; up=[(x0+(x1-x0)*k/n,top+(0 if 0<k<n else 90)+q.normal(0,26)) for k in range(n+1)]; l.poly([(x0-40,hor+30)]+up+[(x1+40,hor+30)],l.v(top,hor,'#4f7fae','#2a4a80','#141f4a'),soft=False)
    for k in range(int((x1-x0)/26)): x=x0+q.random()*(x1-x0); y=top+60+q.random()*(hor-top-60); l.line([(x,y),(x+q.normal(0,24),y+30+q.random()*50)],4,'#0f1a40' if k%2 else '#8fc0dc',.45)
    for fila in range(int((hor-top-70)/92)):
      y=top+118+fila*92; a,b=x0+26,x1-26; l.poly([(a,y-60),(b,y-66),(b,y+6),(a,y+4)],'#0c1438'); l.line([(a-10,y+8),(b+10,y+6)],13,'#7fa8c4'); x=a+16
      while x<b-14:
        w=11+q.random()*7
        if q.random()<.8: c_=['#f6e6c0','#e8cf9c','#d8b88a','#fff4dc'][int(q.random()*4)]; yy=y-14-q.random()*3; l.ell(x,yy,w,w,c_); l.ell(x,yy,w*.6,w*.6,mix(c_,'#5a3a40',.35)); l.ell(x,yy,w*.25,w*.25,'#3a2430'); (l.line([(x-w,yy),(x+w,yy)],4,'#d8333c') if q.random()<.4 else 0)
        x+=w*2+2
  roca(-20,300,170,1); roca(330,610,330,2); roca(2470,2750,300,3); roca(2790,W+20,140,4)
  # arco de piedra con ocho brazos tallados
  l.capa('arco')
  for sd in(-1,1): x=1536+sd*520; l.poly([(x-62,hor+10),(x-50,330),(x+50,330),(x+62,hor+10)],l.u(x-60,x+60,'#8fb8cc','#46709c','#1c2f62')); [l.line([(x-52,y),(x,y+8),(x+52,y)],6,'#1a2a58',.8) for y in range(390,hor,74)]; [l.ell(x+q*27,y+36,10,10,'#1a2a58',.65) or l.ell(x+q*27-2,y+34,5,5,'#a8d4e0',.7) for y in range(390,hor-60,74) for q in(-1,0,1)]
  l.poly([(960,336),(980,250),(1180,180),(1536,150),(1892,180),(2092,250),(2112,336),(1990,336),(1860,270),(1536,238),(1212,270),(1082,336)],l.v(150,336,'#a8d0dc','#4f7ca8','#22386c'),soft=False)
  l.ell(1536,196,62,40,'#1c2f62'); [l.ell(1536+d*24,192,13,10,'#ffd36a') or l.ell(1536+d*24,192,11,3,'#101a40') for d in(-1,1)]; [l.line([(1536+d*(60+k*8),206+k*4),(1536+d*(140+k*60),214+k*14),(1536+d*(200+k*90),200+k*30),(1536+d*(216+k*96),180+k*34)],15-k*2,'#1c2f62') for d in(-1,1) for k in range(4)]
  l.capa()
  # arena, huellas de marea
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#8fc0c8','#5a8cae','#243a72')); l.ell(1536,846,880,104,'#c0ecec',.42)
  for k in range(20): y=hor+14+(k/20)**1.5*290; l.line([(x,y+math.sin(x/(60+k*9)+k*2.1)*(3+k*.9)) for x in range(-20,W+60,46)],2.6+k*.35,'#e4fbf4' if k%2 else '#2f5a8a',.42)
  for sd in(-1,1):
    for k in range(4): l.line([(1536+sd*(180+k*170),846+math.sin(k*2)*26),(1536+sd*(280+k*150),822+k*16),(1536+sd*(400+k*130),850+k*12)],12,'#2a4a86',.35)
  # pergaminos caídos, tinta que se arrastra
  for x,y,s,a in((760,790,1.,-.2),(2200,770,.9,.3),(1010,900,1.3,.15),(2460,900,1.4,-.25),(420,880,1.2,.2)): c=l.c; c.save(); c.translate(x,y); c.rotate(a); l.poly([(-70*s,-20*s),(50*s,-26*s),(58*s,22*s),(-64*s,26*s)],l.v(-26*s,26*s,'#fff2d0','#cfae84')); [l.line([(-44*s+j*22*s,-12*s),(-46*s+j*22*s,12*s)],4*s,'#2a1c3a',.8) for j in range(4)]; l.ell(-68*s,2*s,13*s,28*s,'#e8cc98'); l.ell(56*s,-2*s,13*s,28*s,'#b8946a'); c.restore()
  for i in range(7): x=1180+r.random()*720; y=hor+30+r.random()*60; l.ell(x,y,40+r.random()*50,7+r.random()*6,'#141030',.6)
  # corales y algas
  l.capa('algas')
  for x,y,s,c_ in((660,hor+26,1.,'#ff7a8a'),(2420,hor+24,1.1,'#ffb04a'),(890,hor+12,.7,'#c07aff'),(2210,hor+10,.75,'#ff7a8a'),(150,hor+60,1.4,'#ffb04a'),(2930,hor+60,1.4,'#c07aff')):
    def rama(px,py,a,L,w):
      ex,ey=px+math.cos(a)*L,py+math.sin(a)*L; l.line([(px,py),(ex,ey)],w,mix(c_,'#1a2050',.12)); l.line([(px-w*.2,py),(ex-w*.2,ey)],w*.3,mix(c_,'#ffffff',.5),.7)
      if L>17*s: [rama(ex,ey,a+d*(.35+r.random()*.35),L*.74,w*.74) for d in(-1,1)]
      else: l.ell(ex,ey,w*.8,w*.8,mix(c_,'#ffffff',.45))
    rama(x,y,-1.57,46*s,17*s)
  for i,(x,h) in enumerate(((230,420),(300,300),(700,260),(790,180),(2330,240),(2560,330),(2700,260),(2860,470),(2990,340),(70,520))): alga(l,x,hor+20+(i%3)*14,h,['#2fa88a','#4fc07a','#2f86a8'][i%3],i+3)
  l.capa()
  for x,y,s in((560,hor+60,1.),(2540,hor+70,1.1)): [l.poly([(x+math.cos(a)*34*s,y+math.sin(a)*13*s),(x+math.cos(a+.35)*12*s,y+math.sin(a+.35)*5*s),(x+math.cos(a-.35)*12*s,y+math.sin(a-.35)*5*s)],'#ff9a4a') for a in np.linspace(0,6.28,6)[:-1]]; l.ell(x,y,13*s,6*s,'#ffc27a')
  for k in range(9): x=700+k*210; l.poly([(1300+k*60,-10),(1340+k*60,-10),(x+150,H),(x-60,H)],'#d8ffff',.06,'screen')
  l.capa('*')
  l.glow(1536,760,900,'#a8f4ff',.22,'atop',.4); l.rect(0,0,W,H,l.u(0,W,('#060c34',.45),('#060c34',0),('#060c34',0),('#060c34',.45)),op='atop')
  save('abismo',grade(gouache(l.arr(),193,(22,11,6,4),line=.45,keep=.5,tint=(.05,.07,.18)),con=1.12,sat=1.08))
S3=dict(muelle=muelle,bosque=bosque,abismo=abismo)
if __name__=='__main__':
  for k in sys.argv[1:] or list(S3): S3[k]()
