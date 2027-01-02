"""Utilería de las viñetas: cada cosa es una función que recibe la pluma y dónde va."""
import math,numpy as np
T_='#130e17'
def libro(p,x,y,k=1.,lomo='#a81c2c'):
  p.forma([(x-104*k,y-30*k),(x-4*k,y),(x-4*k,y+30*k),(x-110*k,y+4*k)],'#fff8e4',6*k,True); p.forma([(x+104*k,y-30*k),(x+4*k,y),(x+4*k,y+30*k),(x+110*k,y+4*k)],'#fff0cc',6*k,True); [p.raya([(x-92*k,y+i*7*k-16*k),(x-16*k,y+i*7*k+7*k)],2.6*k,'#8a7a6a',.8) for i in range(3)]; [p.raya([(x+16*k,y+i*7*k+7*k),(x+92*k,y+i*7*k-16*k)],2.6*k,'#8a7a6a',.8) for i in range(3)]; p.trazo([(x-112*k,y+8*k),(x,y+38*k),(x+112*k,y+8*k)],6*k,lomo,True,borde=2.6*k)
def libro_grande(p,x,y,k=1.,lomo='#a81c2c',t=''):
  """Libro abierto visto de arriba, para verlo de cerca: las hojas se curvan hacia el lomo."""
  p.forma([(x-330*k,y-196*k),(x+330*k,y-196*k),(x+356*k,y+214*k),(x-356*k,y+214*k)],lomo,10*k)
  for d in(-1,1):
    for i in(2,1,0): p.forma([(x+d*6*k,y-176*k-i*3*k),(x+d*90*k,y-214*k-i*4*k),(x+d*314*k,y-186*k-i*3*k),(x+d*(338+i*5)*k,y+190*k+i*5*k),(x+d*100*k,y+164*k+i*6*k),(x+d*6*k,y+204*k)],((x+d*340*k,0,x,0),('#fff8e6','#f4e4c0','#c8ac80')),5*k)
    for i in range(9): q=(y-140*k+i*34*k); p.trazo([(x+d*46*k,q+6*k),(x+d*110*k,q-10*k),(x+d*(290-(i*37%60 if d>0 else 0))*k,q+2*k)],4.5*k,'#8a7a70',True,.75)
  p.raya([(x,y-170*k),(x+3*k,y+200*k)],14*k,'#6a4a3a',.9)
  if t: p.letra(t,x+300*k,y+172*k,26*k,'#3a2a2a')
def libro_cerrado(p,x,y,k=1.,c='#a81c2c',rot=0.):
  f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.forma([f(-60,-44),f(60,-44),f(60,44),f(-60,44)],c,6*k); p.forma([f(-50,34),f(62,34),f(62,48),f(-50,48)],'#fff4d8',4*k); p.raya([f(-46,-40),f(-46,40)],5*k,'#ffd890',.9); p.forma([f(-20,-22),f(36,-22),f(36,-4),f(-20,-4)],'#ffe8b0',3*k)
def pila(p,x,y,n,k=1.,sem=1):
  L=['#c8403c','#3f8a7a','#e8b84a','#7a4a9a','#4a6ab8']; [p.caja(x-75*k+((i*37)%17-8)*k,y-(i+1)*23*k,150*k,22*k,L[(i+sem)%5],4*k) for i in range(n)]
def librero(p,x,y,w,h,filas=4,sem=1,c=('#8a5a3c','#5a3426')):
  L=['#c8403c','#3f8a7a','#e8b84a','#7a4a9a','#4a6ab8','#d87a3c','#5a8a4a']; p.caja(x,y,w,h,((x,0,x+w,0),c),8); r=np.random.default_rng(sem); fh=h/filas
  for f in range(filas):
    p.caja(x+12,y+12+f*fh,w-24,fh-20,'#2a1814',4); q=x+18
    while q<x+w-46: a=12+r.random()*18; al=(fh-30)*(.66+.32*r.random()); p.caja(q,y+f*fh+fh-10-al,a,al,L[int(r.integers(7))],3); q+=a+1.5+(18 if r.random()<.06 else 0)
def viga(p,x0,y0,x1,y1,g=64,c=('#c08850','#7a4a30','#4a2a22')):
  d=math.hypot(x1-x0,y1-y0); nx,ny=-(y1-y0)/d*g,(x1-x0)/d*g; p.forma([(x0-nx,y0-ny),(x1-nx,y1-ny),(x1+nx,y1+ny),(x0+nx,y0+ny)],((0,min(y0,y1)-g,0,max(y0,y1)+g),c),9)
  for i in range(5): t=.05+i*.19; a=(x0+(x1-x0)*t-nx*(.4-.2*i%1),y0+(y1-y0)*t-ny*.4); p.raya([a,(a[0]+(x1-x0)*.2,a[1]+(y1-y0)*.2+ny*.2)],5,'#3a1f18',.8)
def puerta(p,x,y,w=230,h=480,c=('#a8643c','#6a3a28'),abierta=0.,marco='#5a3222'):
  p.caja(x-w/2-22,y-h-22,w+44,h+22,marco,7); p.caja(x-w/2,y-h,w,h,'#120d16',4); q=w*(1-abierta); p.forma([(x-w/2,y-h),(x-w/2+q,y-h+h*.06*abierta),(x-w/2+q,y-h*.06*abierta*0),(x-w/2,y)],((x-w/2,0,x+w/2,0),c),6)
  if q>60: [p.forma([(x-w/2+q*.16,y-h+h*a),(x-w/2+q*.84,y-h+h*a),(x-w/2+q*.84,y-h+h*b_),(x-w/2+q*.16,y-h+h*b_)],((0,y-h,0,y),(c[1],c[0])),4) for a,b_ in((.08,.44),(.54,.92))]; p.elipse(x-w/2+q*.9,y-h*.47,9,9,'#f0c050',4)
def ventana(p,x,y,w,h,cielo=('#1c2a4a','#4a5a8a'),marco='#5a3222',cruz=True):
  p.caja(x-14,y-14,w+28,h+28,marco,7); p.caja(x,y,w,h,((0,y,0,y+h),cielo),5)
  if cruz: p.trazo([(x+w/2,y),(x+w/2,y+h)],9,marco,False,borde=3); p.trazo([(x,y+h/2),(x+w,y+h/2)],9,marco,False,borde=3)
def mesa(p,x,y,w=520,h=230,c=('#c8864c','#7a4a30')):
  """Mesa vista de frente; `y` es el piso."""
  [p.trazo([(x+d*(w/2-34),y-h+20),(x+d*(w/2-26),y)],22,c[1],False,borde=6) for d in(-1,1)]; p.forma([(x-w/2+40,y-h-26),(x+w/2-40,y-h-26),(x+w/2,y-h+14),(x-w/2,y-h+14)],((0,y-h-26,0,y-h+14),c),7); p.forma([(x-w/2,y-h+14),(x+w/2,y-h+14),(x+w/2-6,y-h+44),(x-w/2+6,y-h+44)],c[1],6)
def cama(p,x,y,w=620,c='#4a6ab8',c2='#e8e0d0'):
  p.trazo([(x-w/2,y-240),(x-w/2,y)],24,'#6a3c28',False,borde=6); p.trazo([(x+w/2,y-150),(x+w/2,y)],24,'#6a3c28',False,borde=6); p.forma([(x-w/2,y-120),(x+w/2,y-110),(x+w/2,y-40),(x-w/2,y-40)],c2,7); p.forma([(x-w/2+20,y-170),(x-w/2+170,y-176),(x-w/2+186,y-112),(x-w/2+14,y-108)],'#fff8ec',6,True)
def cobija(p,x,y,w=430,h=120,c='#4a6ab8',c2='#f0c868'):
  p.forma([(x-w/2,y-h*.7),(x-w*.2,y-h*1.15),(x+w*.2,y-h*1.05),(x+w/2,y-h*.8),(x+w/2+8,y),(x-w/2-8,y)],((0,y-h,0,y),(c,'#2a3458')),7,True); [p.raya([(x-w*.4+i*w*.2,y-h*.9),(x-w*.44+i*w*.22,y-8)],5,c2,.7) for i in range(5)]
def vela(p,x,y,k=1.): p.caja(x-10*k,y-60*k,20*k,60*k,'#fff6e0',4*k); p.forma([(x-9*k,y-64*k),(x,y-104*k),(x+9*k,y-64*k)],'#ffb030',3*k,True); p.elipse(x,y+2*k,26*k,8*k,'#c8a040',4*k)
def lampara(p,x,y,k=1.,cuerda=True):
  if cuerda: p.trazo([(x,-10),(x,y-60*k)],5*k,T_)
  p.forma([(x-44*k,y-52*k),(x+44*k,y-52*k),(x+56*k,y+20*k),(x+38*k,y+78*k),(x-38*k,y+78*k),(x-56*k,y+20*k)],((x-56*k,0,x+56*k,0),('#ffb84a','#fff0b0','#ff8a2a')),6*k,True); p.caja(x-36*k,y-66*k,72*k,14*k,'#5a2a22',5*k); p.caja(x-32*k,y+76*k,64*k,14*k,'#5a2a22',5*k)
def foco_techo(p,x,y,k=1.): p.trazo([(x,-10),(x,y-44*k)],5*k,T_); p.forma([(x-52*k,y),(x-24*k,y-44*k),(x+24*k,y-44*k),(x+52*k,y)],'#4a5a5a',6*k); p.elipse(x,y+8*k,20*k,18*k,'#fff6c0',4*k)
def cazuela(p,x,y,k=1.,c=('#9a9ab0','#4a485e')): p.forma([(x-110*k,y-70*k),(x+110*k,y-70*k),(x+92*k,y),(x-92*k,y)],((x-110*k,0,x+110*k,0),c),7*k); p.elipse(x,y-70*k,110*k,22*k,'#f0a850',6*k); [p.trazo([(x+d*108*k,y-52*k),(x+d*136*k,y-50*k),(x+d*132*k,y-28*k),(x+d*104*k,y-30*k)],9*k,'#3a3444',True,borde=3*k) for d in(-1,1)]
def tazon(p,x,y,k=1.,c='#c8403c',adentro='#fff6e4'): p.forma([(x-62*k,y-46*k),(x+62*k,y-46*k),(x+34*k,y),(x-34*k,y)],((x-62*k,0,x+62*k,0),(c,'#5a1c2a')),6*k,True); p.elipse(x,y-46*k,62*k,15*k,adentro,5*k)
def vapor(p,x,y,k=1.,n=2): [p.raya([(x+(i-.5)*30*k,y),(x+(i-.5)*30*k+14*k,y-40*k),(x+(i-.5)*30*k-10*k,y-80*k),(x+(i-.5)*30*k+8*k,y-120*k)],9*k,'#ffffff',.55) for i in range(n)]
def carta(p,x,y,k=1.,rot=0.,c='#fff4dc',lineas=5,sello='#c02030'):
  f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.forma([f(-90,-120),f(90,-120),f(90,120),f(-90,120)],c,6*k); [p.raya([f(-66,-86+i*30),f(66-(i%3)*18,-86+i*30)],6*k,'#4a3a4a',.9) for i in range(lineas)]
  if sello: q=f(56,92); p.elipse(q[0],q[1],20*k,20*k,sello,4*k)
def moneda(p,x,y,r,cara=True,rot=0.,aplasta=1.):
  """Moneda de veras: canto con rayitas, aro y una cara acuñada."""
  p.elipse(x+r*.05,y+r*.10,r,r*aplasta,'#9a6a1c',r*.06,rot=rot); p.elipse(x,y,r,r*aplasta,((x-r,y-r,x+r,y+r),('#fff0a8','#f0b838','#b87a1c')),r*.06,rot=rot); p.elipse(x,y,r*.78,r*.78*aplasta,((x-r,y-r,x+r,y+r),('#e8a830','#ffdc70')),r*.035,rot=rot)
  if cara and aplasta>.5: p.forma([(x-r*.30,y+r*.42),(x-r*.38,y+r*.02),(x-r*.50,y-r*.30),(x-r*.22,y-r*.44),(x+r*.10,y-r*.40),(x+r*.34,y-r*.14),(x+r*.42,y+r*.06),(x+r*.20,y+r*.20),(x+r*.06,y+r*.44)],'#b87a1c',r*.03,True); p.elipse(x+r*.06,y-r*.12,r*.05,r*.05,'#5a3210',0)
  p.raya([(x-r*.62,y-r*.42*aplasta),(x-r*.30,y-r*.70*aplasta),(x+r*.1,y-r*.78*aplasta)],r*.10,'#fffbe0',.9)
def reja(p,n=9,x0=0,x1=1600,g=26,c='#3a3a4a'): [p.trazo([(x0+(i+.5)*(x1-x0)/n,-20),(x0+(i+.5)*(x1-x0)/n,920)],g,c,False,borde=6) for i in range(n)]; [p.trazo([(x0-20,y),(x1+20,y)],g*.8,c,False,borde=6) for y in(70,850)]
def letrero(p,t,x,y,w,h,c='#3a1c1c',ct='#ffe8b0',tam=None,rot=0.,palo=True):
  if palo: p.trazo([(x,y+h/2),(x,y+h/2+260)],20,'#6a3c28',False,borde=6)
  f=lambda u,v:(x+u*math.cos(rot)-v*math.sin(rot),y+u*math.sin(rot)+v*math.cos(rot)); p.forma([f(-w/2,-h/2),f(w/2,-h/2),f(w/2,h/2),f(-w/2,h/2)],c,8); L=t.split('|'); tam=tam or h*.56/len(L); [p.letra(s,*f(0,(i-(len(L)-1)/2)*tam*1.25),tam,ct,rot=rot) for i,s in enumerate(L)]
def cartel(p,x,y,w,h,t1,t2='',c='#f0d8a0',ct='#8a1c24',rot=0.): letrero(p,t1+('|'+t2 if t2 else ''),x,y,w,h,c,ct,h*.24,rot,False)
def tumba(p,x,y,k=1.,c='#8a8a9a',n='',flores=True):
  p.forma([(x-70*k,y),(x-70*k,y-130*k),(x-40*k,y-170*k),(x,y-184*k),(x+40*k,y-170*k),(x+70*k,y-130*k),(x+70*k,y)],((x-70*k,0,x+70*k,0),(c,'#4a4a5a')),7*k); 
  if n: p.letra(n,x,y-96*k,30*k,'#2a2634')
def luna(p,x,y,r,c='#fff6d8'): p.elipse(x,y,r,r,((x-r,y-r,x+r,y+r),('#ffffff',c)),0)
def tambor(p,x,y,k=1.,c='#a84a2c'): p.forma([(x-60*k,y-170*k),(x+60*k,y-170*k),(x+46*k,y),(x-46*k,y)],((x-60*k,0,x+60*k,0),(c,'#5a2418')),7*k); p.elipse(x,y-170*k,60*k,16*k,'#f4e4c0',6*k); [p.raya([(x-52*k+i*26*k,y-160*k),(x-40*k+i*20*k,y-10*k)],4*k,'#f0c868',.9) for i in range(5)]
def saco(p,x,y,k=1.,c='#8a2c2c',rot=0.): p.trazo([(x-rot*300*k,y-430*k),(x,y-250*k)],6*k,'#8a8a9a',False,borde=3*k); p.forma([(x-58*k,y-250*k),(x+58*k,y-250*k),(x+62*k+rot*120*k,y),(x-62*k+rot*120*k,y)],((x-60*k,0,x+60*k,0),(c,'#3a1018')),8*k,True); p.raya([(x-56*k,y-150*k),(x+58*k,y-148*k)],9*k,'#f0e0c0',.8)
def cancha(p,y,w0=520,w1=1300,c='#c8a878',x=800): p.forma([(x-w0/2,y),(x+w0/2,y),(x+w1/2,900),(x-w1/2,900)],c,7); [p.trazo([(x-w0*.6,y-60-i*50),(x+w0*.6,y-60-i*50)],7,['#e8e0d0','#c8302c','#3a5ac8'][i],False,borde=2.6) for i in range(3)]; [p.trazo([(x+d*w0*.6,y-180),(x+d*w0*.6,y+10)],20,'#3a3a4a',False,borde=5) for d in(-1,1)]
def casa(p,x,y,k=1.,pared='#c8a878',techo='#8a3c2c',luz=True,nieve=False):
  p.caja(x-120*k,y-150*k,240*k,150*k,((0,y-150*k,0,y),(pared,'#6a4a3a')),6*k); p.forma([(x-160*k,y-146*k),(x,y-262*k),(x+160*k,y-146*k)],techo,7*k); 
  if nieve: p.forma([(x-166*k,y-150*k),(x,y-276*k),(x+166*k,y-150*k),(x+120*k,y-160*k),(x+60*k,y-196*k),(x,y-230*k),(x-60*k,y-190*k),(x-116*k,y-158*k)],'#f4f8ff',5*k,True)
  p.caja(x-30*k,y-90*k,60*k,90*k,'#4a2a22',5*k); [p.caja(x+d*78*k-24*k,y-112*k,48*k,44*k,'#ffd870' if luz else '#2a2c3a',5*k) for d in(-1,1)]
def arbol(p,x,y,k=1.,c='#3a6a3a',tronco='#5a3a2a'): p.trazo([(x,y),(x+6*k,y-150*k)],26*k,tronco,False,borde=6*k); [p.elipse(x+dx*k,y-dy*k,r*k,r*.86*k,c,6*k) for dx,dy,r in((-60,200,70),(60,210,74),(0,270,82))]
def pino(p,x,y,k=1.,nieve=True): p.trazo([(x,y),(x,y-60*k)],20*k,'#4a3026',False,borde=5*k); [p.forma([(x-(110-i*26)*k,y-(40+i*74)*k),(x,y-(170+i*78)*k),(x+(110-i*26)*k,y-(40+i*74)*k)],'#2a5048',6*k) for i in range(3)]; nieve and [p.forma([(x-(70-i*16)*k,y-(92+i*74)*k),(x,y-(172+i*78)*k),(x+(70-i*16)*k,y-(92+i*74)*k),(x+20*k,y-(108+i*74)*k),(x-20*k,y-(100+i*74)*k)],'#f0f6ff',4*k,True) for i in range(3)]
def cofre(p,x,y,k=1.): p.caja(x-90*k,y-90*k,180*k,90*k,((0,y-90*k,0,y),('#a8643c','#5a3222')),7*k); p.forma([(x-94*k,y-90*k),(x-80*k,y-140*k),(x+80*k,y-140*k),(x+94*k,y-90*k)],'#8a5030',7*k,True); p.caja(x-14*k,y-104*k,28*k,34*k,'#f0c050',5*k)
def billetes(p,x,y,n=5,k=1.): [p.caja(x-50*k+(i%2)*5*k,y-(i+1)*12*k,100*k,13*k,['#6aa870','#8ac88a'][i%2],3.4*k) for i in range(n)]
def naipes(p,x,y,k=1.,ab=.5):
  for i in range(5):
    a=(i-2)*ab*.5; f=lambda u,v:(x+(u*math.cos(a)-v*math.sin(a))*k,y+(u*math.sin(a)+v*math.cos(a))*k); p.forma([f(-34,-150),f(34,-150),f(34,-50),f(-34,-50)],'#fff8ec',5*k); q=f(-18,-126); p.letra('AKQJ9'[i],q[0],q[1],30*k,'#c02030' if i%2 else '#1c1822',rot=a)
def foto(p,x,y,w=260,h=190,rot=0.,fondo_='#ffd8a0'):
  f=lambda u,v:(x+u*math.cos(rot)-v*math.sin(rot),y+u*math.sin(rot)+v*math.cos(rot)); p.forma([f(-w/2-16,-h/2-16),f(w/2+16,-h/2-16),f(w/2+16,h/2+40),f(-w/2-16,h/2+40)],'#fffaf0',7); p.forma([f(-w/2,-h/2),f(w/2,-h/2),f(w/2,h/2),f(-w/2,h/2)],fondo_,4); return f
def trofeo(p,x,y,k=1.): p.forma([(x-46*k,y-150*k),(x+46*k,y-150*k),(x+28*k,y-70*k),(x-28*k,y-70*k)],((x-46*k,0,x+46*k,0),('#fff4b0','#ffc93a','#9a6018')),6*k,True); [p.trazo([(x+d*44*k,y-140*k),(x+d*78*k,y-130*k),(x+d*64*k,y-96*k),(x+d*34*k,y-92*k)],9*k,'#ffc93a',True,borde=3.4*k) for d in(-1,1)]; p.trazo([(x,y-70*k),(x,y-30*k)],16*k,'#e0a030',False,borde=5*k); p.caja(x-40*k,y-32*k,80*k,32*k,'#5a3222',6*k)
def valija(p,x,y,k=1.,c='#8a4a30'): p.trazo([(x-34*k,y-110*k),(x-30*k,y-140*k),(x+30*k,y-140*k),(x+34*k,y-110*k)],11*k,'#3a2018',True,borde=3*k); p.caja(x-100*k,y-112*k,200*k,112*k,((0,y-112*k,0,y),(c,'#4a2418')),7*k); [p.raya([(x+d*60*k,y-110*k),(x+d*60*k,y-2*k)],10*k,'#e8b860',.9) for d in(-1,1)]
def cadena(p,P,g=14,c='#8a8a9a'):
  P=np.float64(P); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(L[-1]/(g*1.5)); [p.elipse(float(np.interp(i/n*L[-1],L,P[:,0])),float(np.interp(i/n*L[-1],L,P[:,1])),g,g*.55,c,4,rot=.5*(i%2)) for i in range(n+1)]
def ola(p,x,y,k=1.,c=('#3a6ab8','#16284a')): p.forma([(x-420*k,y),(x-300*k,y-170*k),(x-90*k,y-330*k),(x+130*k,y-360*k),(x+260*k,y-270*k),(x+250*k,y-180*k),(x+160*k,y-230*k),(x+60*k,y-200*k),(x+40*k,y-90*k),(x+140*k,y)],((0,y-360*k,0,y),c),9*k,True); [p.raya([(x-(330-i*80)*k,y-20*k),(x-(200-i*70)*k,y-200*k),(x+(20+i*40)*k,y-(320-i*14)*k)],9*k,'#a8d0f0',.7) for i in range(4)]; [p.elipse(x+(130+i*26)*k,y-(350-i*i*6)*k,(30-i*2)*k,(22-i)*k,'#f4faff',5*k) for i in range(6)]
def barquito(p,x,y,k=1.,vela_='#f4e8d0'): p.forma([(x-120*k,y-36*k),(x+130*k,y-44*k),(x+84*k,y+16*k),(x-84*k,y+16*k)],((0,y-40*k,0,y+16*k),('#a8643c','#4a2418')),6*k,True); p.trazo([(x,y-36*k),(x+4*k,y-230*k)],9*k,'#6a3c28',False,borde=3*k); p.forma([(x+10*k,y-222*k),(x+104*k,y-70*k),(x+10*k,y-60*k)],vela_,5*k,True); p.forma([(x-6*k,y-210*k),(x-70*k,y-70*k),(x-6*k,y-60*k)],vela_,5*k,True)
def espejo(p,x,y,w=300,h=520,c='#e8b84a',grieta=True):
  p.elipse(x,y,w/2+24,h/2+24,((x-w/2,0,x+w/2,0),(c,'#8a5a1c')),8); p.elipse(x,y,w/2,h/2,((x-w/2,y-h/2,x+w/2,y+h/2),('#c8dcec','#7a94b0')),5)
  if grieta: [p.trazo([(x+20,y-60),(x+math.cos(a)*w*.28,y-60+math.sin(a)*h*.2),(x+math.cos(a+.1)*w*.5*.94,y-60+math.sin(a+.1)*h*.36)],3.4,'#1c1822',False) for a in(.4,1.5,2.6,3.9,5.2)]
def telefono(p,x,y,k=1.,rot=-.3): 
  f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.forma([f(-34,-66),f(34,-66),f(34,66),f(-34,66)],'#1c1a26',6*k); p.forma([f(-28,-54),f(28,-54),f(28,54),f(-28,54)],'#a8e0ff',3*k)
def radio(p,x,y,k=1.,c='#5a6448'): p.trazo([(x+50*k,y-90*k),(x+84*k,y-230*k)],6*k,'#3a3a44',False,borde=2*k); p.caja(x-70*k,y-94*k,140*k,94*k,((0,y-94*k,0,y),(c,'#2c3424')),7*k); p.elipse(x-26*k,y-46*k,30*k,30*k,'#2a2e26',4*k); [p.raya([(x-46*k,y-58*k+i*12*k),(x-8*k,y-58*k+i*12*k)],4*k,'#8a947a') for i in range(3)]; p.elipse(x+40*k,y-62*k,10*k,10*k,'#ff5a3c',3*k); p.caja(x+20*k,y-38*k,40*k,20*k,'#c8d870',3*k)
def casco_(p,x,y,k=1.,c='#5a6448',rot=0.): f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); p.forma([f(-84,0),f(-72,-60),f(-30,-96),f(30,-96),f(72,-60),f(84,0)],((x-84*k,0,x+84*k,0),(c,'#2c3424')),7*k,True); p.forma([f(-100,-2),f(100,-2),f(92,14),f(-92,14)],c,6*k)
def multitud(p,y,n=26,sem=3,c='#1c1426',k=1.,alto=60):
  """Cabezas de espaldas, con orejas de todo tipo."""
  r=np.random.default_rng(sem)
  for i in range(n):
    x=(i+.5)*1600/n+r.normal(0,12); a=alto*k*(.8+.5*r.random()); t=int(r.integers(4)); h=y-a*r.random()*.5
    if t==0: [p.forma([(x+d*a*.42,h-a*.3),(x+d*a*.50,h-a*1.05),(x+d*a*.06,h-a*.62)],c,0) for d in(-1,1)]
    elif t==1: [p.elipse(x+d*a*.44,h-a*.62,a*.22,a*.22,c,0) for d in(-1,1)]
    elif t==2: [p.elipse(x+d*a*.2,h-a*1.0,a*.11,a*.48,c,0,rot=d*.16) for d in(-1,1)]
    p.elipse(x,h,a*.56,a*.72,c,0); p.forma([(x-a*1.1,y+a*3),(x-a*.9,h+a*.9),(x-a*.3,h+a*.6),(x+a*.3,h+a*.6),(x+a*.9,h+a*.9),(x+a*1.1,y+a*3)],c,0,True)
def pez(p,x,y,k=1.,rot=0.,c=('#ffd84a','#e88a1c')):
  f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k)
  p.forma([f(80,0),f(170,-60),f(150,0),f(170,60)],c[1],6*k,True); p.forma([f(-20,-60),f(20,-110),f(60,-50)],c[1],5*k,True); p.forma([f(-120,0),f(-60,-58),f(30,-62),f(96,-10),f(96,10),f(30,62),f(-60,58)],((0,y-60*k,0,y+60*k),c),7*k,True); [p.raya([f(-20+i*34,-30),f(-4+i*34,0),f(-20+i*34,30)],5*k,c[1],.9) for i in range(3)]; p.elipse(*f(-76,-14),13*k,13*k,'#ffffff',4*k); p.elipse(*f(-78,-14),5*k,6*k,'#1c1420',0); p.raya([f(-112,14),f(-92,24)],4*k,'#8a3a10',.9)
def olla(p,x,y,k=1.,c=('#5a5868','#26242e'),arroz=True):
  if arroz: p.elipse(x,y-112*k,92*k,44*k,'#fffaf0',5*k); [p.elipse(x+(i*37%150-75)*k,y-(118+i*13%26)*k,7*k,4*k,'#e8dcc8',0) for i in range(12)]
  p.forma([(x-112*k,y-104*k),(x+112*k,y-104*k),(x+104*k,y-20*k),(x+60*k,y),(x-60*k,y),(x-104*k,y-20*k)],((x-110*k,0,x+110*k,0),c),7*k,True); p.raya([(x-76*k,y-88*k),(x-70*k,y-30*k)],9*k,'#a8a4bc',.8); [p.trazo([(x+d*108*k,y-86*k),(x+d*140*k,y-76*k),(x+d*104*k,y-58*k)],11*k,c[1],True,borde=3.4*k) for d in(-1,1)]
def palma(p,x,y,k=1.,c='#e8502c',rot=0.):
  """Cuatro dedos y membranas: la mano de Neil."""
  f=lambda u,v:(x+(u*math.cos(rot)-v*math.sin(rot))*k,y+(u*math.sin(rot)+v*math.cos(rot))*k); D=[(-.95,150),(-.34,190),(.26,190),(.86,150)]; P=[(math.sin(a)*r_,-math.cos(a)*r_) for a,r_ in D]
  p.forma([f(-74,70)]+[q for i,(u,v) in enumerate(P) for q in((f(u*.92,v*.92),) if i==3 else (f(u*.92,v*.92),f((u+P[i+1][0])*.36,(v+P[i+1][1])*.36)))]+[f(74,70),f(0,104)],c,8*k); [(p.trazo([f(0,10),f(u,v)],46*k,c,False,borde=0),p.elipse(*f(u,v),36*k,36*k,c,6*k),p.elipse(*f(u,v),20*k,20*k,'#ffe0c0',0,.5)) for u,v in P]; p.elipse(*f(0,24),64*k,60*k,c,0); p.elipse(*f(0,26),36*k,32*k,'#ffe0c0',0,.45)
def cangrejo(p,x,y,k=1.,c=('#ff7a4a','#a82c1c'),parpado=.5,ceja=0.,boca=-1.,abre=0.):
  """El vecino del fondo, recién despertado."""
  for d in(-1,1):
    for i in range(3): p.trazo([(x+d*70*k,y-(20-i*16)*k),(x+d*(126+i*6)*k,y-(40-i*26)*k),(x+d*(140-i*4)*k,y+(8+i*16)*k)],11*k,c[1],True,borde=4*k)
    p.trazo([(x+d*70*k,y-40*k),(x+d*128*k,y-80*k),(x+d*122*k,y-120*k)],17*k,c[0],True,borde=5*k); p.forma([(x+d*100*k,y-116*k),(x+d*84*k,y-176*k),(x+d*112*k,y-160*k),(x+d*126*k,y-196*k),(x+d*160*k,y-150*k),(x+d*140*k,y-112*k)],c[0],6*k,True)
  p.elipse(x,y-26*k,92*k,56*k,((0,y-80*k,0,y+30*k),c),7*k)
  for d in(-1,1): p.trazo([(x+d*26*k,y-72*k),(x+d*30*k,y-108*k)],7*k,c[1],False,borde=3*k); p.elipse(x+d*30*k,y-118*k,19*k,19*k,'#fff8e8',5*k); p.elipse(x+d*30*k,y-(117-4*parpado)*k,(5+2*(1-parpado))*k,(6+3*(1-parpado))*k,'#1c1420',0); parpado>0 and p.forma([(x+d*30*k-20*k,y-(138-36*parpado+ceja*d*6)*k),(x+d*30*k-18*k,y-138*k),(x+d*30*k+18*k,y-138*k),(x+d*30*k+20*k,y-(138-36*parpado-ceja*d*6)*k)],c[0],4*k)
  p.forma([(x-26*k,y-1*k),(x,y-(1-boca*9)*k),(x+26*k,y-1*k),(x,y+(8+18*abre+boca*6)*k)],'#3a1010',4*k,True) if abre else p.trazo([(x-26*k,y-boca*5*k),(x,y+boca*6*k),(x+26*k,y-boca*5*k)],6*k,'#3a1010',True,borde=0)
def isla(p,x,y,k=1.,casas=True,pared='#e8d0a0',techo='#8a3c2c'):
  p.forma([(x-460*k,y),(x-330*k,y-70*k),(x-150*k,y-150*k),(x+60*k,y-190*k),(x+250*k,y-110*k),(x+460*k,y)],((0,y-190*k,0,y),('#6a9a5a','#3a5a48')),8*k,True)
  if casas: [casa(p,x+u*k,y-v*k,s*k,pared,techo) for u,v,s in((-250,76,.50),(-110,118,.62),(50,158,.80),(210,100,.56))]
  p.trazo([(x-360*k,y-40*k),(x-350*k,y-170*k)],14*k,'#6a4a34',True,borde=4*k); [p.forma([(x-350*k,y-170*k),(x+(-350+math.cos(a)*90)*k,y+(-170-math.sin(a)*40)*k),(x+(-350+math.cos(a)*120)*k,y+(-150+math.sin(a)*10)*k)],'#4a8a4a',4*k,True) for a in(.2,1.1,2.1,2.9)]
