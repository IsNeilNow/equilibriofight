"""Casas de los cuatro luchadores nuevos: palestra (Oso), ladera de Bahía (Mono), terrazas de arroz (Tigre) y Arena Canal (Ajolote). python3 scripts/arte/fondos_nuevos.py [nombre…]"""
from fondos import *
def suelo(l,y0,f,horizonte=1536,n=26,col='#5a4632',a=.35,filas=9):
  """Piso en perspectiva: juntas que huyen al centro."""
  l.rect(-10,y0,W+20,H-y0+10,f)
  for i in range(-n,n+1): x=horizonte+i*150; l.line([(horizonte+(x-horizonte)*.62,y0),(horizonte+(x-horizonte)*2.0,H+10)],3,col,a,smooth=False)
  for i in range(1,filas): y=y0+(H-y0)*(i/filas)**1.7; l.line([(-10,y+l.r.normal(0,1)),(W/2,y+l.r.normal(0,1)),(W+10,y)],2.4+i*.4,col,a,smooth=False)
def olivo(l,x,y,s,seed=1):
  r=np.random.default_rng(seed); tr='#4a3a34'; l.poly([(x-34*s,y),(x-20*s,y-90*s),(x-44*s,y-170*s),(x-10*s,y-150*s),(x+4*s,y-230*s),(x+22*s,y-140*s),(x+60*s,y-190*s),(x+26*s,y-84*s),(x+40*s,y)],tr,soft=True); [l.line([(x+d*s,y-6),(x+(d+6)*s,y-80*s),(x+(d-6)*s,y-140*s)],4*s,'#76614f',.8) for d in(-16,2,18)]
  for i in range(330): a=r.random()*6.28; q=r.random()**.5; X,Y=x+math.cos(a)*q*190*s,y-260*s+math.sin(a)*q*105*s; k=.5+.5*math.sin(a); l.ell(X,Y,15*s,5*s,mix('#8a9a68','#3f5138',np.clip(k*.8+r.random()*.3,0,1)),.95,rot=r.random()*3)
  for i in range(80): a=3.4+r.random()*1.9; q=.6+r.random()*.4; l.ell(x+math.cos(a)*q*185*s,y-262*s+math.sin(a)*q*104*s,12*s,4*s,'#cfd6a0',.9,rot=r.random()*3)
def columna(l,x,y0,y1,w,rota=False,seed=1):
  r=np.random.default_rng(seed); c1,c2,c3='#fff0cf','#dcb98a','#8a6a62'; top=y0+(60 if rota else 0)
  l.poly([(x-w*.44,top),(x+w*.44,top),(x+w*.52,y1-34),(x-w*.52,y1-34)],l.u(x-w*.5,x+w*.5,c1,c2,c3))
  for i in range(7): t=(i+.5)/7-.5; l.line([(x+t*w*.86,top+4),(x+t*w*1.0,y1-38)],w*.045,mix(c3,'#5a3f48',.4),.55,smooth=False); l.line([(x+t*w*.86-w*.035,top+4),(x+t*w*1.0-w*.035,y1-38)],w*.022,'#fff8e4',.5,smooth=False)
  for y in np.linspace(top,y1-40,4)[1:-1]: l.line([(x-w*.5,y),(x-w*.1,y+r.normal(0,4)),(x+w*.5,y+3)],3,'#6a4c4a',.7)
  if rota: l.poly([(x-w*.46,top+6),(x-w*.30,top-34),(x-w*.12,top-8),(x+w*.06,top-46),(x+w*.24,top-14),(x+w*.46,top+8)],l.u(x-w*.5,x+w*.5,c1,c2,c3))
  else: l.poly([(x-w*.46,y0+30),(x-w*.66,y0+6),(x+w*.66,y0+6),(x+w*.46,y0+30)],l.u(x-w*.6,x+w*.6,c1,c2,c3),soft=True); l.rect(x-w*.72,y0-22,w*1.44,28,l.u(x-w*.7,x+w*.7,'#fff6dc','#e0c298','#8a6a62'))
  l.poly([(x-w*.62,y1-36),(x+w*.62,y1-36),(x+w*.72,y1-14),(x+w*.70,y1),(x-w*.70,y1),(x-w*.72,y1-14)],l.u(x-w*.7,x+w*.7,c1,c2,c3),soft=True)
def palestra():
  """Oso: patio de lucha de la vieja Olimpia, media tarde, polvo dorado."""
  l=Boceto(31); l.rect(0,0,W,H,l.v(0,700,'#2f7fc4','#79b6de','#cfe3dc','#ffe9bc')); cl=fbm(H,W,330,21,3.2,5); yy=np.mgrid[0:H,0:W][0]; l.stamp(ss(.54,.66,cl)*ss(560,200,yy)*.95,'#fff8ea'); l.stamp(ss(.60,.72,np.roll(cl,-18,0))*ss(560,200,yy)*.4,'#a9b8d6'); l.glow(700,180,900,'#fff0c0',.55)
  ridge(l,690,330,45,l.v(380,690,'#8fa3c4','#d8c9b8')); l.fog(540,720,'#ffeecb',.6,5); ridge(l,700,190,52,l.v(520,700,'#7f9277','#b9ae7c'),sharp=1.1)
  # templo sobre la colina
  bx,by=2210,560; l.poly([(bx-420,by+140),(bx-230,by+16),(bx+240,by+10),(bx+470,by+140)],'#a39a68',soft=True); l.rect(bx-214,by-6,428,18,'#e9d3a6'); l.rect(bx-200,by-18,400,14,'#fbeac4')
  for i in range(8): x=bx-184+i*52.6; l.rect(x-9,by-132,18,116,l.u(x-9,x+9,'#fff3d2','#b98f78'))
  l.rect(bx-206,by-150,412,20,'#f3dcb0'); l.poly([(bx-216,by-150),(bx,by-216),(bx+216,by-150)],l.u(bx-216,bx+216,'#fff0ca','#c49a80')); l.poly([(bx-160,by-157),(bx,by-203),(bx+160,by-157)],'#a5705c',.55)
  r=l.r
  for i in range(60): x=r.random()*W; y=640+r.random()*60; s=.5+r.random()*.7; (l.poly([(x-11*s,y+20),(x-13*s,y-50*s),(x,y-118*s),(x+13*s,y-50*s),(x+11*s,y+20)],mix('#3f5a44','#7a8a5c',r.random()),soft=True) if i%3 else [l.ell(x+q*17*s,y-12*s-abs(q)*3,20*s,15*s,mix('#7f9060','#4e6446',r.random())) for q in range(-2,3)])
  save('palestra-lejos',grade(gouache(l.arr(),71,(34,17,9,5),line=.12,tint=(.2,.15,.14)),con=1.05),82,True)
  l=Boceto(33); hor=694
  # graderío de piedra a los lados, con hierba en las juntas
  for sd,x0,x1 in((-1,-10,1010),(1,2090,W+10)):
    for k in range(5):
      y=hor-34-k*42; a,b=(x0,x1-k*66-20) if sd<0 else (x0+k*66+20,x1); l.rect(a,y,b-a,46,l.v(y,y+46,'#f6dfb0','#a8805e')); l.rect(a,y,b-a,9,'#fff3d4')
      q=a
      while q<b: q+=70+r.random()*90; l.line([(q,y+9),(q+r.normal(0,3),y+44)],3.2,'#6d4f42',.7) if q<b else None; (tuft(l,q,y+4,16+r.random()*14,['#8a9a4a','#5e7438'],5) if r.random()<.22 and q<b else None)
  for x,y0,w,rt,s in((1120,150,96,False,1),(1960,150,96,False,2),(560,250,84,True,3),(2520,190,84,False,4),(2860,340,84,True,5),(170,200,84,False,6)): (l.capa('portal' if x in(1120,1960) else ''),columna(l,x,y0,hor+4,w,rt,s))
  l.capa('portal')
  l.rect(1060,100,970,40,l.v(100,140,'#fff0cc','#c49a78')); l.rect(1040,82,1010,22,l.v(82,104,'#fffae6','#dcbb90')); [l.rect(1074+i*53,108,28,24,'#9a6a58',.7) for i in range(18)]; l.line([(1500,100),(1512,122),(1498,140)],4,'#5a3f3c',.8)
  l.capa(); l.poly([(2440,150),(2600,150),(2610,176),(2434,176)],'#efd3a2'); l.capa('olivos'); olivo(l,860,hor+6,1.15,3); olivo(l,2290,hor+6,.95,8)
  # ánforas, coronas y disco colgado
  l.capa('portal')
  for x,s,c_ in((1240,1.,'#b8532f'),(1300,.72,'#8f3f28'),(1860,.9,'#c0623a')): y=hor; l.poly([(x-14*s,y),(x-36*s,y-50*s),(x-30*s,y-86*s),(x-11*s,y-104*s),(x-14*s,y-122*s),(x+14*s,y-122*s),(x+11*s,y-104*s),(x+30*s,y-86*s),(x+36*s,y-50*s),(x+14*s,y)],l.u(x-36*s,x+36*s,mix(c_,'#ffd9a8',.45),c_,mix(c_,'#2a1420',.6)),soft=True); [l.line([(x+d*12*s,y-112*s),(x+d*34*s,y-104*s),(x+d*30*s,y-78*s)],6*s,mix(c_,'#2a1420',.4)) for d in(-1,1)]; l.line([(x-35*s,y-58*s),(x,y-50*s),(x+35*s,y-58*s)],6*s,'#2a1a20'); [l.line([(x-30*s+q*12*s,y-72*s),(x-24*s+q*12*s,y-66*s),(x-18*s+q*12*s,y-72*s)],2.6*s,'#2a1a20') for q in range(5)]
  l.capa('coronas')
  for x in(1120,1960): [l.ell(x+math.cos(a)*32,330+math.sin(a)*32,11,5,mix('#7f9a4a','#4a6a34',.5+.5*math.sin(a*3)),rot=a+1.57) for a in np.linspace(0,6.1,17)]; l.poly([(x-7,364),(x+7,364),(x+16,408),(x+2,396),(x-14,410)],'#c4232b')
  l.capa()
  # arena rastrillada, círculo de lucha
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#f0cf92','#dcae6c','#b07c4a')); l.ell(1536,850,900,118,'#f8dda2',.75)
  for k,(w_,c_) in enumerate(((13,'#b0522e'),(6,'#fff0cc'))): q=[(1536+math.cos(a)*900,850+math.sin(a)*118) for a in np.linspace(0,6.283,60)]; l.line(q,w_,c_,.85)
  for i in range(150): x,y=r.random()*W,hor+12+r.random()**.7*(H-hor); s=(y-hor)/300; l.line([(x,y),(x+50+90*s,y+r.normal(0,3)),(x+110+160*s,y+2)],2+2.5*s,'#a87444' if i%3 else '#ffeab8',.4)
  for i in range(26): x,y=r.random()*W,hor+20+r.random()*300; l.ell(x,y,5+r.random()*9,3+r.random()*4,'#8a6044'); l.ell(x-1,y-2,4,2,'#ffeec4',.8)
  for x,s in((190,1.),(2830,1.2)): l.poly([(x-60*s,980),(x-70*s,930),(x-20*s,900),(x+60*s,912),(x+76*s,960),(x+50*s,990)],l.u(x-70*s,x+76*s,'#ffeec6','#9a7058'),soft=True); [l.line([(x-50*s+q*26*s,914),(x-54*s+q*28*s,974)],4,'#7a5548',.7) for q in range(5)]; tuft(l,x+70*s,985,60,['#8a9a4a','#5e7438'],9)
  l.capa('*')
  for x0,x1 in((300,760),(1240,1700),(2300,2700)): l.poly([(x0,-10),(x1,-10),(x1-420,H),(x0-520,H)],'#fff2c4',.11,'atop')
  l.rect(0,0,W,H,l.v(0,H,('#fff0c0',.0),('#5a2f3a',.16)),op='atop')
  save('palestra',grade(gouache(l.arr(),73,(22,11,6,4),line=.5,keep=.46,tint=(.20,.12,.10)),con=1.10,sat=1.06))
def roda():
  """Mono: mirador en una ladera de Salvador de Bahía, tarde de calor."""
  l=Boceto(41); l.rect(0,0,W,H,l.v(0,600,'#1f9ad0','#5fc4dc','#bfe8dc','#ffe6b0')); cl=fbm(H,W,300,27,2.6,5); yy=np.mgrid[0:H,0:W][0]; l.stamp(ss(.52,.64,cl)*ss(520,160,yy)*.95,'#fffaf0'); l.stamp(ss(.60,.7,np.roll(cl,-16,0))*ss(520,160,yy)*.35,'#8fb4d0'); l.glow(2300,250,800,'#fff2c0',.6); r=l.r
  l.rect(0,520,W,260,l.v(520,700,'#1f8fb0','#37b4b8','#86d8c4')); [l.line([(x,y),(x+30+r.random()*90,y)],2+r.random()*2,'#e8fff4',.55) for _ in range(170) for x,y in[(r.random()*W,526+r.random()**1.4*170)]]
  ridge(l,526,110,63,l.v(430,526,'#6f9fae','#9cc4b4'),x0=-40,x1=900); ridge(l,526,70,66,l.v(470,526,'#7fb0b4','#a9ccb6'),x0=2300)
  for x,s,c_ in((1240,1.,'#fff4dc'),(1700,.7,'#ffd36a'),(1960,.85,'#ff8f6a')): l.poly([(x-40*s,560),(x+44*s,560),(x+30*s,576),(x-28*s,576)],'#7a3d2c'); l.poly([(x,556),(x+2*s,470),(x+40*s,548)],c_); l.poly([(x-4*s,552),(x-3*s,486),(x-30*s,548)],mix(c_,'#6a5a7a',.25))
  save('roda-lejos',grade(gouache(l.arr(),81,(32,16,8,5),line=.1,tint=(.2,.14,.12)),con=1.05,sat=1.08),82,True)
  l=Boceto(43); hor=700; r=l.r; PAL=['#f2b632','#e8604a','#3fa7a0','#f08fa0','#5b8fd0','#f7e2b4','#8fc46a','#c65a8a']
  def casa(x,w,h,c,tejas=True,adornos=True):
    y=hor-h; l.rect(x,y,w,h+6,l.u(x,x+w,mix(c,'#ffffff',.28),c,mix(c,'#4a2a50',.38))); l.rect(x,y,w,16,'#fff6e0'); l.rect(x-6,y+14,w+12,7,'#d8c0a0'); l.rect(x,hor-46,w,52,mix(c,'#3a2440',.45),.7)
    if tejas: [l.poly([(x-16+i*22,y+2),(x+6+i*22,y+2),(x+8+i*22*1.0-(i/(w/22)-.5)*20,y-34),(x-10+i*22-(i/(w/22)-.5)*20,y-34)],['#c4583a','#a8442c','#d8704a'][i%3]) for i in range(int(w/22)+1)]
    n=max(1,int(w/96)); 
    for fl in range(max(1,int(h/170))):
      for i in range(n):
        X=x+(i+.5)*w/n; Y=y+50+fl*165; mk=PAL[(int(x)+i*3+fl)%8]; l.poly([(X-27,Y+96),(X-27,Y+20)]+[(X-27+k*9,Y+20-22*math.sin(k/6*math.pi)) for k in range(1,6)]+[(X+27,Y+20),(X+27,Y+96)],'#fff6e0'); l.rect(X-20,Y+18,40,78,'#2a2f4a'); l.rect(X-20,Y+18,18,78,mix(mk,'#2a2040',.2)); l.rect(X+7,Y+18,13,78,mk); [l.line([(X-19,Y+28+q*9),(X-3,Y+28+q*9)],2,'#241a34',.6) for q in range(7)]
        if fl==0 and h>240: l.rect(X-34,Y+92,68,7,'#2c2232'); [l.line([(X-32+q*8,Y+68),(X-32+q*8,Y+94)],2.4,'#2c2232') for q in range(9)]; l.line([(X-34,Y+68),(X+34,Y+68)],4,'#2c2232')
    for _ in range(int(w/20)): l.ell(x+r.random()*w,y+30+r.random()*(h-40),10+r.random()*34,6+r.random()*20,mix(c,'#fff6e0',.5) if r.random()<.5 else mix(c,'#5a3a40',.4),.22)
  # calle de casas que baja hacia el mar: a los lados, el centro queda abierto
  for x,w,h,c in((-40,250,560,'#3fa7a0'),(205,190,470,'#f2b632'),(390,240,520,'#e8604a'),(625,170,400,'#f08fa0'),(790,150,330,'#5b8fd0'),(935,120,260,'#f7e2b4'),(2060,130,280,'#8fc46a'),(2185,180,370,'#f2b632'),(2360,170,440,'#c65a8a'),(2525,250,540,'#5b8fd0'),(2770,330,600,'#e8604a')): casa(x,w,h,c)
  # iglesia
  l.rect(1050,612,1016,92,l.v(612,704,'#fff2d4','#c49a80')); l.rect(1040,602,1036,14,'#fffaf0'); [l.poly([(1080+i*62,690),(1080+i*62,650)]+[(1080+i*62+k*8,650-18*math.sin(k/5*math.pi)) for k in range(1,5)]+[(1120+i*62,650),(1120+i*62,690)],'#3a9ab4',.85) for i in range(16)]
  # banderines y cables
  l.capa('banderines')
  for q,(y0,sag,x0,x1) in enumerate(((170,150,180,1650),(120,190,1330,2900),(250,120,420,2640))):
    f=lambda t:y0+sag*math.sin(t*math.pi); xs=np.linspace(0,1,34 if q<2 else 46); l.line([(x0+(x1-x0)*t,f(t)) for t in xs],3,'#fff6e0')
    for i,t in enumerate(xs[:-1]): X=x0+(x1-x0)*t; d=(x1-x0)/len(xs)*.8; l.poly([(X,f(t)),(X+d,f(t+.02)),(X+d*.5+(r.random()-.5)*10,f(t)+40)],PAL[(i*3+q)%8])
  # palmeras
  l.capa('palmas')
  for x,h,s in((1010,430,1.),(2110,480,1.1)):
    tr=[(x,hor),(x+14*s,hor-h*.4),(x-10*s,hor-h*.8),(x-26*s,hor-h)]; l.line(tr,24*s,'#7a5238'); l.line([(a-5,b) for a,b in tr],9*s,'#c08f5c',.8); [l.line([(x+14*s*math.sin(t*2)-11,hor-h*t),(x+14*s*math.sin(t*2)+12,hor-h*t+4)],3,'#4a3024',.8) for t in np.linspace(.05,.9,14)]
    for k in range(11):
      a=-3.3+k*.36; L=170*s*(.85+r.random()*.3); ex,ey=x-26*s+math.cos(a)*L,hor-h+math.sin(a)*L*.55+L*.28; mx,my=x-26*s+math.cos(a)*L*.5,hor-h+math.sin(a)*L*.62-20*s; c_=mix('#5fae4a','#1f5a3c',.2+.6*r.random()); l.line([(x-26*s,hor-h),(mx,my),(ex,ey)],5*s,c_)
      for t in np.linspace(.15,1,15): px=(1-t)**2*(x-26*s)+2*t*(1-t)*mx+t*t*ex; py=(1-t)**2*(hor-h)+2*t*(1-t)*my+t*t*ey; l.line([(px,py),(px+math.cos(a)*16*s-6*s,py+(34-12*t)*s)],5*s,c_)
    [l.ell(x-26*s+d*16*s,hor-h+16*s+abs(d)*4,12*s,13*s,'#6e4526') for d in(-1,0,1)]
  l.capa()
  # suelo de piedra portuguesa: olas en blanco y negro
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#f6e6c8','#e6cda4','#b99470'))
  for k in range(7):
    y=hor+16+(k/7)**1.5*330; h=9+k*7; q=[(x,y+math.sin(x/(70+k*22)+k*1.9)*(5+k*4.4)) for x in range(-20,W+40,22)]; l.poly(q+[(a,b+h) for a,b in q[::-1]],'#3a3038',.88)
  for i in range(1500): x,y=r.random()*W,hor+(r.random()**.8)*(H-hor); s=(y-hor)/330; l.line([(x,y),(x+6+14*s,y+1)],1.6+2*s,'#fff8e8' if i%2 else '#8a6a58',.35)
  # instrumentos recargados y bancas
  l.capa('medio')
  for x,s,c_ in((1180,1.,'#b8602c'),(1246,.8,'#8f4424'),(1866,.95,'#c98a34')): l.poly([(x-22*s,hor-120*s),(x+22*s,hor-120*s),(x+30*s,hor-70*s),(x+18*s,hor+2),(x-18*s,hor+2),(x-30*s,hor-70*s)],l.u(x-30*s,x+30*s,mix(c_,'#ffe0a8',.5),c_,mix(c_,'#2a1420',.5)),soft=True); l.ell(x,hor-120*s,23*s,8*s,'#fbeed2'); [l.line([(x-26*s+q*17*s,hor-104*s),(x-20*s+q*17*s,hor-66*s)],2.6,'#fff0cc') for q in range(4)]; l.line([(x-29*s,hor-72*s),(x,hor-66*s),(x+29*s,hor-72*s)],5,'#2f8f4e')
  l.line([(1930,hor-4),(1900,hor-150),(1936,hor-290)],8,'#b9762f'); l.line([(1930,hor-4),(1936,hor-290)],2.6,'#fff0c0'); l.ell(1920,hor-74,22,20,'#d8842c')
  l.capa()
  for x0,x1 in((-10,980),(2100,W+10)): l.poly([(x0,hor),(x1,hor),(x1+(120 if x0<0 else -120),hor+120),(x0,hor+190)],'#4a3560',.28,'atop')
  l.glow(1536,720,700,'#fff0b8',.28,'atop',.5)
  save('roda',grade(gouache(l.arr(),83,(22,11,6,4),line=.45,keep=.48,tint=(.20,.11,.12)),con=1.10,sat=1.10))
def arrozal():
  """Tigre: terrazas inundadas de Sumatra antes de que salga el sol."""
  l=Boceto(51); l.rect(0,0,W,H,l.v(0,680,'#1d2b56','#4a4a86','#c4708a','#ffb47a','#ffe2a4')); r=l.r; l.glow(980,600,900,'#ffb86a',.8,'screen',.6); [l.ell(r.random()*W,r.random()*230,1.6+r.random()*1.6,1.6+r.random()*1.6,'#fff6d8',.8*r.random()) for _ in range(120)]
  cl=fbm(H,W,380,33,4.,5); yy=np.mgrid[0:H,0:W][0]; l.stamp(ss(.52,.66,cl)*ss(620,260,yy)*.7,'#f08f8a'); l.stamp(ss(.6,.74,np.roll(cl,-20,0))*ss(620,260,yy)*.5,'#5a4a86')
  l.poly([(1500,640),(1880,330),(2020,236),(2080,250),(2130,232),(2230,322),(2640,640)],l.v(232,640,'#4f4a80','#b77a92'),soft=False); l.poly([(2020,236),(2080,250),(2130,232),(2160,262),(2100,300),(2070,276),(2010,312)],'#ffb89a',.55); l.line([(2085,236),(2060,190),(2110,150),(2070,96)],26,'#e8a0a4',.35)
  l.fog(500,700,'#ffcf9c',.6,5); ridge(l,690,230,71,l.v(480,690,'#4f5a86','#a8808c')); l.fog(590,710,'#ffd0a0',.7,8); ridge(l,700,120,77,l.v(590,700,'#3a5468','#6f7a78'),sharp=1.1)
  save('arrozal-lejos',grade(gouache(l.arr(),91,(36,18,9,5),line=.06,tint=(.16,.10,.16)),con=1.06),82,True)
  l=Boceto(53); r=l.r; hor=700
  # terrazas a los lados: escalones de agua que reflejan el cielo
  for sd in(-1,1):
    for k in range(6,-1,-1):
      y=hor-20-k*46; ex=1060-k*120 if sd<0 else W-1060+k*120; q=np.linspace(0,1,16); edge=[((ex*t if sd<0 else W-(W-ex)*t),y+math.sin(t*5+k*1.3)*9-(1-t)*24) for t in q]; pts=edge+[(ex,y+60),(0 if sd<0 else W,y+60)]
      l.poly(pts,l.v(y-20,y+56,'#5f8a3e','#27452f')); w_=[(a,b+4) for a,b in edge]; l.line(w_,15,'#ffc79a',.9); l.line([(a,b+9) for a,b in edge],7,'#8f8fc4',.7)
      for t in np.linspace(.02,.98,46): a=(ex*t if sd<0 else W-(W-ex)*t); b=y+math.sin(t*5+k*1.3)*9-(1-t)*24; tuft(l,a+r.normal(0,5),b+18,20+r.random()*12,['#a9c65a','#6f9a42','#3f6a38'],4,w=2.4)
  # casa minangkabau: techo de cuernos
  l.capa('casa')
  bx,by=2440,560; l.rect(bx-190,by-70,380,104,l.v(by-70,by+34,'#8a3f26','#4a2320')); [l.rect(bx-176+i*44,by-58,34,60,'#e0a03a' if i%2 else '#3a1c1c') for i in range(8)]; [l.poly([(bx-172+i*44,by-28),(bx-159+i*44,by-46),(bx-146+i*44,by-28),(bx-159+i*44,by-10)],'#c4232b' if i%2 else '#f0b437') for i in range(8)]
  [l.rect(bx-180+i*60,by+34,14,72,'#3a2420') for i in range(7)]; l.poly([(bx-290,by-226),(bx-236,by-128),(bx-120,by-88),(bx,by-80),(bx+120,by-88),(bx+236,by-128),(bx+290,by-226),(bx+206,by-168),(bx+100,by-150),(bx,by-146),(bx-100,by-150),(bx-206,by-168)],l.v(by-226,by-70,'#5a4a4a','#2c2430'),soft=True); l.poly([(bx-150,by-214),(bx-110,by-150),(bx,by-134),(bx+110,by-150),(bx+150,by-214),(bx+90,by-178),(bx,by-168),(bx-90,by-178)],l.v(by-214,by-130,'#6e5a52','#352a34'),soft=True)
  l.glow(bx-50,by-26,150,'#ffb648',.75,'atop'); l.glow(bx+90,by-26,120,'#ffb648',.6,'atop')
  # bambúes y lámpara encendida
  l.capa('bambu')
  for x in(120,168,226,2890,2946,3010): t_=r.normal(0,16); h=560+r.random()*120; [l.line([(x+t_*k/9,hor-h*k/9),(x+t_*(k+1)/9,hor-h*(k+1)/9+4)],17,l.u(x-9,x+9,'#9ab45a','#34543a'),smooth=False) for k in range(9)]; [l.line([(x+t_*k/9-10,hor-h*k/9),(x+t_*k/9+10,hor-h*k/9)],4,'#22382c') for k in range(9)]; [l.poly([(x+t_*k,hor-h*k),(x+t_*k+d*46,hor-h*k-12),(x+t_*k+d*92,hor-h*k+26),(x+t_*k+d*40,hor-h*k+4)],mix('#7fa04a','#24482f',r.random()),soft=True) for k in np.linspace(.35,1,8) for d in(-1,1)]
  l.line([(1240,hor+4),(1236,hor-150)],9,'#3a2622'); l.line([(1236,hor-148),(1290,hor-156)],7,'#3a2622'); l.rect(1276,hor-150,30,38,l.v(hor-150,hor-112,'#fff3b0','#ff9a2e')); l.poly([(1266,hor-150),(1291,hor-172),(1316,hor-150)],'#2c2026'); l.rect(1272,hor-114,38,7,'#2c2026'); l.glow(1291,hor-130,260,'#ffb040',.8,'atop')
  l.capa()
  # explanada de tierra húmeda entre dos espejos de agua
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#7a5a4c','#5c4038','#35262c')); l.poly([(-10,hor+6),(1130,hor+6),(700,H+10),(-10,H+10)],l.v(hor,H,'#ffb98a','#a87a9a','#3f4a7a')); l.poly([(W+10,hor+6),(1960,hor+6),(2390,H+10),(W+10,H+10)],l.v(hor,H,'#ffb98a','#a87a9a','#3f4a7a'))
  for i in range(150): sd=i%2; t=r.random()**.7; y=hor+16+t*310; lim=(1130-430*(y-hor)/324); x=r.random()*(lim-60) if sd else W-r.random()*(lim-60); l.line([(x,y),(x+30+70*t,y)],2+2.4*t,'#ffe6b8' if r.random()<.5 else '#5a5a94',.5)
  for i in range(74): sd=i%2; t=r.random(); y=hor+20+t*300; lim=(1130-430*(y-hor)/324)-20; x=lim-r.random()**2*lim*.9 if sd else W-lim+r.random()**2*lim*.9; tuft(l,x,y,(26+40*t),['#b4d060','#7fa84a','#456e3c'],6,w=2.6+2*t)
  l.poly([(1130,hor),(1960,hor),(2390,H+10),(700,H+10)],l.v(hor,H,'#a07a58','#7d5a44','#4a3436')); 
  for i in range(170): t=r.random()**.8; y=hor+10+t*310; a=1130-430*(y-hor)/324; x=a+r.random()*(W-2*a); l.line([(x,y),(x+20+60*t,y+r.normal(0,2))],2+3*t,'#c9a074' if i%2 else '#523a36',.5)
  for i in range(9): t=.15+i*.09; y=hor+t*310; x=1500+math.sin(i*2.1)*130+i*8; s=.6+t; [l.ell(x+d*8*s,y-7*s,4.4*s,3.4*s,'#3f2c2e',.8) for d in(-1,0,1)]; l.ell(x,y+2*s,10*s,6*s,'#3f2c2e',.8)   # huellas de tigre
  for sd in(-1,1): [tuft(l,(1130 if sd<0 else 1960)+sd*430*t+r.normal(0,9),hor+8+t*316,30+30*t,['#a9c65a','#6f9a42','#3f6a38'],7,w=3) for t in np.linspace(0,1,34)]
  l.fog(640,760,'#ffd9b0',.42,12,220); l.capa('*'); l.rect(0,0,W,H,l.v(0,H,('#2a2050',.24),('#ffb070',.05),('#2a1c40',.26)),op='atop')
  save('arrozal',grade(gouache(l.arr(),93,(22,11,6,4),line=.42,keep=.48,tint=(.15,.09,.13)),con=1.12,sat=1.08))
def arena():
  """Ajolote: Arena Canal, un ring sobre los canales de Xochimilco, función de noche."""
  l=Boceto(61); l.rect(0,0,W,H,l.v(0,680,'#0d0f2c','#2b1d4e','#6a2c62','#c4506a')); r=l.r; [l.ell(r.random()*W,r.random()*360,1.4+r.random()*1.8,1.4+r.random()*1.8,'#fff6e0',.9*r.random()) for _ in range(190)]; l.glow(1536,640,900,'#ff7a6a',.5,'screen',.5)
  for i in range(46):   # ahuejotes: árboles delgados del canal
    x=i*70+r.random()*40; h=170+r.random()*190; c_=mix('#14182e','#3a2a4c',r.random()); l.poly([(x-10,700),(x-24,700-h*.5),(x-9,700-h),(x+7,700-h*1.02),(x+22,700-h*.5),(x+10,700)],c_,soft=True); [l.line([(x,700-h*q),(x+(-1)**k*(18+r.random()*10),700-h*q-24)],4,c_) for k,q in enumerate(np.linspace(.2,.95,10))]
  for x,c_ in((420,'#ff5a8a'),(980,'#ffd23c'),(2050,'#4ad0c0'),(2660,'#ff9a3c')): l.glow(x,610,170,c_,.35); l.poly([(x-120,610)]+[(x-120+k*30,560-26*math.sin(k/8*math.pi)) for k in range(9)]+[(x+120,610)],c_); [l.ell(x-104+k*30,578-20*math.sin((k+.5)/8*math.pi),11,11,mix(['#ff5a8a','#ffd23c','#ffffff','#4ad0c0'][k%4],c_,.2)) for k in range(8)]; l.rect(x-104,606,8,44,'#3a1c30'); l.rect(x+96,606,8,44,'#3a1c30'); l.poly([(x-150,646),(x+150,646),(x+128,674),(x-128,674)],mix(c_,'#3a1030',.45))
  l.rect(0,668,W,120,l.v(668,780,'#5a2a5c','#1c1a40')); [l.line([(x,y),(x+20+r.random()*70,y)],2.4,['#ff9a7a','#ffd23c','#4ad0c0','#ff5a8a'][int(r.random()*4)],.5) for _ in range(150) for x,y in[(r.random()*W,672+r.random()*50)]]
  save('arena-lejos',grade(gouache(l.arr(),101,(30,15,8,5),line=.1,tint=(.14,.06,.13)),con=1.08,sat=1.05),82,True)
  l=Boceto(63); r=l.r; hor=716
  # estructura de luces
  l.capa('luces')
  for y in(48,92): l.rect(-10,y,W+20,9,'#4a4a62'); 
  [l.line([(i*44,52),(i*44+22,96),(i*44+44,52)],5,'#6d6d88',smooth=False) for i in range(72)]
  for i in range(13):
    x=130+i*235; c_=['#ffe9b0','#ff7aa8','#7fe6e0'][i%3]; l.poly([(x-20,96),(x+20,96),(x+30,138),(x-30,138)],'#1c1a2a'); l.ell(x,138,29,9,'#fffbe8'); l.glow(x,140,110,c_,.75,'screen'); a=(1536-x)*.42; l.poly([(x-22,140),(x+22,140),(x+a+230,H),(x+a-230,H)],c_,.075,'screen')
  # letrero de focos
  l.rect(1086,150,900,136,'#8a1230'); l.rect(1098,162,876,112,l.v(162,274,'#d92a4a','#8a1238')); l.text('ARENA CANAL',1536,216,84,'#ffe28a','Bungee'); [l.ell(x,y,7,7,'#fff6c8') for x in np.linspace(1092,1980,34) for y in(155,281)]; [l.ell(x,y,7,7,'#fff6c8') for y in np.linspace(176,262,5) for x in(1092,1980)]; l.glow(1536,216,620,'#ffb04a',.35,'screen',.4); [l.line([(x,96),(x,150)],5,'#4a4a62') for x in(1180,1536,1890)]
  # mantas con máscaras
  l.capa('mantas')
  def manta(x,y,c,d,k):
    l.rect(x-78,y,156,250,l.v(y,y+250,mix(c,'#ffffff',.12),mix(c,'#1a0a20',.35))); l.rect(x-78,y,156,12,'#ffe28a'); l.poly([(x-78,y+250),(x-39,y+226),(x,y+250),(x+39,y+226),(x+78,y+250)],'#120c1e'); l.ell(x,y+116,52,62,d); [l.poly([(x+s*8,y+112),(x+s*30,y+90),(x+s*46,y+102),(x+s*38,y+124),(x+s*16,y+126)],'#fff3d0',soft=True) for s in(-1,1)]; [l.poly([(x+s*14,y+111),(x+s*30,y+98),(x+s*40,y+106),(x+s*32,y+119),(x+s*18,y+120)],'#140e1c',soft=True) for s in(-1,1)]; l.ell(x,y+152,22,10,'#fff3d0'); l.ell(x,y+152,15,5.4,'#140e1c')
    if k==0: l.poly([(x-10,y+54),(x+10,y+54),(x+4,y+100),(x,y+110),(x-4,y+100)],'#ffd23c')
    elif k==1: [l.poly([(x+s*20,y+66),(x+s*62,y+40),(x+s*46,y+84)],d) for s in(-1,1)]
    else: [l.line([(x+s*10,y+66),(x+s*26,y+82),(x+s*50,y+84)],7,'#ffffff') for s in(-1,1)]
  for x,y,c,d,k in((330,250,'#c42a4a','#1f8f8a',0),(600,290,'#24489a','#e0a52a',1),(870,310,'#2f8f4e','#7a2f9a',2),(2210,310,'#7a2f9a','#d93a3a',1),(2480,290,'#e0852a','#24489a',0),(2750,250,'#1f8f8a','#c42a6a',2)): manta(x,y,c,d,k)
  l.capa()
  # gradas oscuras y barandal
  for k in range(4): y=560+k*38; [l.rect(a,y,b-a,40,l.v(y,y+40,'#3a2850','#1c1430')) or l.rect(a,y,b-a,6,'#6a4a7c') for a,b in((-10,1130-k*20),(1942+k*20,W+10))]
  # ring: lona, cuerdas y esquineros
  l.rect(-10,hor,W+20,H,l.v(hor,H,'#f4e2d0','#dcbfae','#8f6d80')); l.poly([(-10,hor),(W+10,hor),(W+10,hor+12),(-10,hor+12)],'#c42a4a'); suelo_=[(x,hor+14) for x in(0,)]
  for i in range(-9,10): l.line([(1536+i*170,hor+12),(1536+i*330,H+10)],2.6,'#a88a90',.45,smooth=False)
  l.c.save(); l.c.translate(1536,860); l.c.scale(1,.30); l.ell(0,0,330,330,'#0f9c98',.85); l.ell(0,0,300,300,'#f4e2d0',.95); l.ell(0,0,250,290,'#c42a5a',.8); [l.poly([(s*36,-20),(s*140,-130),(s*214,-60),(s*180,50),(s*80,60)],'#f4e2d0',.95,soft=True) for s in(-1,1)]; [l.poly([(s*66,-20),(s*140,-88),(s*186,-46),(s*158,26),(s*90,34)],'#2a1830',.9,soft=True) for s in(-1,1)]; l.ell(0,170,110,44,'#f4e2d0',.95); l.c.restore()
  for i in range(210): x,y=r.random()*W,hor+18+r.random()**.8*300; s=(y-hor)/300; l.line([(x,y),(x+30+80*s,y+r.normal(0,2))],2+2*s,'#fff6ea' if i%2 else '#9a7a88',.35)
  l.capa('cuerdas')
  for x,c_ in((1030,'#0f9c98'),(2042,'#c42a4a')): l.rect(x-13,470,26,hor-452,l.u(x-13,x+13,'#a8a8bc','#3a3a50')); [l.rect(x-22,y-15,44,32,l.v(y-15,y+17,mix(c_,'#ffffff',.3),mix(c_,'#1a0a20',.3))) for y in(510,580,650)]
  for y,c_ in((512,'#e8354f'),(582,'#fff6ea'),(652,'#2fb4c4')): l.line([(-10,y-30),(1030,y),(2042,y),(W+10,y-30)],10,mix(c_,'#1a0a20',.35),smooth=False); l.line([(-10,y-32),(1030,y-2),(2042,y-2),(W+10,y-32)],5,c_,smooth=False)
  l.capa('*')
  l.glow(1536,840,1000,'#ffe6b8',.30,'atop',.34); l.rect(0,0,W,H,l.u(0,W,('#0a0620',.42),('#0a0620',.0),('#0a0620',.0),('#0a0620',.42)),op='atop')
  save('arena',grade(gouache(l.arr(),103,(22,11,6,4),line=.45,keep=.52,tint=(.13,.06,.11)),con=1.12,sat=1.08))
def gente2(): publico('palestra',64,'#7a4a3a','#c08a5c','#fff0c0',690,n=30,centro=.10); publico('roda',74,'#5a2f4a','#b0605a','#ffe0a0',704,n=26,side=-1,centro=.10); publico('arena',84,'#1a1030','#54305e','#ff9ab0',716,n=34,centro=.55)
S2=dict(palestra=palestra,roda=roda,arrozal=arrozal,arena=arena,gente=gente2)
if __name__=='__main__':
  ks=sys.argv[1:] or list(S2)
  for k in ks: S2[k]()
