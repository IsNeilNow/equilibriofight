"""Golpes con peso: parches, maderas y metales grabados encima del efecto sintetizado. python3 scripts/sonido/golpes.py [golpe …]  (después de efectos.py)"""
import sys,os,subprocess; sys.path.insert(0,'scripts/sonido')
from efectos import *
import muestras as M
N={}
def suma(d,*c):
  y=np.zeros(int(d*SR))
  for t,s,g in c: i=int(t*SR); s=np.asarray(s)[:max(0,len(y)-i)]; y[i:i+len(s)]+=s/max(1e-6,np.abs(s).max())*g
  return y
def baja(x,k): n=int(len(x)/k); return np.interp(np.arange(n)*k,np.arange(len(x)),x)   # k<1: más grave y largo
def cae(d,f0,f1,v=1.): t=T(d); f=f1+(f0-f1)*np.exp(-t/.035); return np.sin(TAU*np.cumsum(f)/SR)*np.exp(-t/(d*.32))*v
def pon(n,y,pico=.9,eco=0.,fuerza=1.6,sec=1.1):
  if eco: ir=sala(sec,3800); y=np.pad(y,(0,int(sec*.55*SR))); y=y+fftconvolve(y,ir[0])[:len(y)]*eco
  # las bocinas chicas no dan graves: el cuerpo del golpe también se oye en los medios
  g=lp(y,190); m_=np.abs(y).max(); y=y+hp(np.tanh(g/m_*4.),210)*m_*.42
  y=hp(y,42); y=np.tanh(y/np.abs(y).max()*fuerza); m=int(.05*SR); y[-m:]*=np.linspace(1,0,m); N[n]=y/np.abs(y).max()*pico
P=lambda k,prog=0,cola=.5,v=1.: M.perc(k,prog,cola)(v)
fx=lambda prog,k,ms,cola,v=110: M._toca(M._MS,0,prog,k,v,ms,cola)
r=np.random.default_rng(12); aire=lambda d,a,b,q=1.3: barrido(d,a,b,q)
def crujido(sem,n=9,d=.16):
  q=np.random.default_rng(sem); L=[]
  for i,t in enumerate(np.sort(np.r_[0,q.random(n-1)**1.4*d])): k=[31,75,76,77,85][q.integers(5)]; L.append((t,baja(P(k,0,.12),q.uniform(.55,1.5))[:int(.035*SR)]*np.exp(-T(.035)[:int(.035*SR)]/.009),(1. if i==0 else .35+.5*q.random())))
  return suma(d+.12,*L,(0,bp(noise(int(.05*SR)),1800,6500)*ex(.05,.010),.45))
for i in(1,2,3): pon(f'golpe-{i}',suma(.24,(0,P(62,0,.2),.75),(0,baja(P(39,0,.18),.82+.06*i),.55),(.001,cae(.14,240+20*i,95),.8),(0,bp(noise(int(.05*SR)),900,3800)*ex(.05,.010),.38)),.74,.05,1.5,.5)
for i in(1,2,3): pon(f'fuerte-{i}',suma(.62,(0,baja(P(36,16,.5),.80+.05*i),1.),(0,baja(P(35,48,.8),.95),.8),(.002,cae(.34,230,58),.80),(0,baja(P(39,8,.25),.72),.80),(0,baja(P(62,0,.2),.7),.55),(.004,baja(fx(127,50+i*3,60,.25),.8),.30),(.014,crujido(i,6,.07),.30)),.97,.14,1.9,.8)
for i in(1,2): pon(f'patada-{i}',suma(.62,(0,baja(P(35,48,.9),.86+.08*i),1.),(.001,baja(P(41,16,.5),.8),.75),(0,baja(P(62,0,.2),.62),.7),(.002,cae(.36,210,52),.78),(0,aire(.16,700,2600),.40),(.001,baja(P(39,0,.2),.6),.70)),.97,.14,1.8,.8)
for i in(1,2): pon(f'hueso-{i}',suma(.42,(0,crujido(20+i,12,.19),1.),(0,baja(P(77,0,.2),.6),.6),(.004,cae(.12,210,90),.45),(.05,crujido(30+i,8,.22),.55)),.9,.10,1.5,.6)
for i in(1,2): pon(f'bloqueo-{i}',suma(.26,(0,baja(P(64,0,.25),.9+.1*i),.8),(0,baja(P(77,0,.12),.7),.4),(0,cae(.13,170,85),.75),(0,aire(.07,1100,500),.25)),.70,.06,1.4,.4)
pon('caida',suma(.8,(0,baja(P(35,48,1.),.72),1.),(.004,cae(.42,120,38),1.),(0,baja(P(41,16,.5),.62),.7),(.02,aire(.26,600,220,1.),.35),(.16,baja(P(35,48,.6),.95),.42),(.17,baja(P(39,0,.2),.5),.22)),.97,.16,1.8,.8)
pon('pared',suma(1.2,(0,baja(P(35,48,1.),.66),1.),(0,baja(P(36,16,.5),.6),.9),(.002,cae(.5,130,34),1.),*[(.02+r.random()*.35,crujido(60+k,5,.05),.18+.3*r.random()) for k in range(9)],(.03,aire(.5,900,180,1.),.3)),.98,.22,1.9,1.2)
pon('agarre',suma(.42,(0,aire(.20,500,1700,1.2),.6),(.10,baja(P(64,0,.3),.8),.75),(.10,cae(.18,150,70),.85),(.11,baja(P(39,8,.2),.55),.4),(.02,bp(noise(int(.18*SR)),1600,5200)*np.hanning(int(.18*SR)),.22)),.82,.07,1.5,.5)
pon('aterriza',suma(.24,(0,cae(.16,130,60),1.),(0,baja(P(64,0,.2),.62),.45),(0,aire(.12,700,300),.22)),.45); pon('salto',suma(.26,(0,aire(.20,420,1700),.9),(0,cae(.10,130,70),.5)),.42)
pon('parry',suma(1.1,(0,baja(P(81,0,1.),1.),.55),(0,metal(1240,.9),.6),(.0,metal(1865,.7),.45),(0,baja(P(62,0,.2),.8),.7),(.0,aire(.24,900,6000,1.5),.5),(0,cae(.2,180,60),.6)),.80,.28,1.4,1.3)
pon('perfecto',suma(.8,(0,metal(1480,.7),.55),(.04,metal(2217,.6),.45),(0,baja(P(62,0,.2),.9),.8),(0,cae(.13,190,80),.6),(0,baja(P(81,0,.7),1.3),.3)),.66,.22,1.3,1.)
pon('contra',suma(1.1,(0,baja(P(36,16,.5),.7),1.),(0,fx(55,48,160,.5),.75),(.002,cae(.4,180,40),.9),(0,crujido(77,7,.08),.4),(0,M.taiko(1.),.7)),.95,.18,1.8,1.)
pon('guardia-rota',suma(1.4,(0,baja(P(35,48,1.),.7),.9),(0,baja(P(52,0,1.1),1.1)*np.exp(-T(3)[:len(baja(P(52,0,1.1),1.1))]/.35),.6),*[(.01+k*.03,metal(1500+r.random()*2900,.4,.5,4),.30) for k in range(10)],(.003,cae(.45,170,38),.9),(.02,crujido(80,10,.2),.5)),.96,.22,1.8,1.2)
pon('breaker',suma(1.4,(0,M.odaiko(1.),1.),(0,baja(P(49,0,1.6),1.05),.45),(0,aire(.7,5200,260),.6),(.0,fx(55,41,220,.7),.5)),.95,.25,1.6,1.4)
pon('ruptura',suma(1.4,(0,aire(.12,3600,800,1.),.5),(.02,crujido(90,14,.16),.95),(.03,baja(P(35,48,.8),.8),.8),(.05,chof(3),1.),(.18,chof(5),.75),(.08,crujido(91,9,.25),.5),(.34,chof(8),.45)),.98,.14,1.8,.9)
sube=lambda d: M.subida(d,1.)
pon('carga',suma(.95,(0,sube(.8),.55),(0,aire(.82,220,4200,1.4),.7),(0,np.sin(TAU*np.cumsum(np.geomspace(70,420,int(.82*SR)))/SR)*np.linspace(0,1,int(.82*SR))**1.4,.5),(.80,M.taiko(1.),.85)),.78,.2,1.5,1.)
pon('super',suma(2.6,(0,baja(P(49,0,2.2),.9),.5),(0,M.odaiko(1.),1.),(.0,cae(.9,160,28),1.),(0,fx(55,36,300,1.),.75),(.0,M.coro(hz(50),1.3,1.),.45),(.0,M.metales(hz(38),.7,1.),.55),(.0,M.metales(hz(45),.7,1.),.45),(.62,M.odaiko(1.),.75),(.62,cae(.6,120,30),.6)),.98,.28,1.8,2.)
pon('max',suma(1.7,(0,aire(.5,250,5000,1.3),.6),(.30,M.odaiko(1.),1.),(.30,baja(P(49,0,1.6),1.),.5),(.30,fx(55,43,260,.8),.7),(.31,cae(.6,150,32),.9)),.96,.25,1.7,1.6)
pon('ko',suma(3.4,(0,M.odaiko(1.),1.),(0,cae(1.2,150,26),1.),(0,M.gong(62,1.,3.),.8),(.0,fx(55,31,420,1.4),.75),(.02,crujido(99,10,.2),.35),*[(.7+k*.055,M.timbal(hz(38),.1,.3+k*.045),.12+k*.035) for k in range(16)]),.98,.30,1.8,2.4)
pon('sentencia',suma(3.6,(0,M.odaiko(1.),1.),(0,baja(P(35,48,1.2),.5),.8),(0,cae(1.9,105,23),1.),(0,M.gong(44,1.,3.4),.85),(0,fx(55,24,700,1.8),.8),(.0,M.coro(hz(33),1.8,1.),.42),(.0,M.metales(hz(26),1.2,1.),.40),(.015,crujido(120,8,.12),.22),(.46,M.odaiko(.6),.35)),.98,.34,1.7,2.6)
toque=lambda: suma(1.5,(0,metal(1180,1.4,1.,6),.8),(0,metal(1475,1.1,1.,5),.45),(0,baja(P(56,0,.3),1.5),.35),(0,M.campana(hz(86),1.,1.),.4))
pon('campana',suma(2.1,(0,toque(),1.),(.21,toque(),.9),(.42,toque(),1.)),.80,.22,1.3,1.4); pon('gong',suma(4.2,(0,M.gong(70,1.,4.),1.),(0,M.odaiko(.8),.6)),.85,.25,1.3,2.)
pon('latido',suma(.7,(0,cae(.22,95,42),1.),(.21,cae(.26,85,38),.8),(0,baja(P(35,48,.5),.6),.4),(.21,baja(P(35,48,.5),.55),.35)),.9)
apl=lambda k,d: baja(fx(126,k,int(d*1000),.8),1.)
pon('ovacion',suma(3.6,(0,apl(60,2.6),.9),(.05,apl(66,2.4),.6),(.0,E['ovacion'],.85),(.1,apl(54,2.2),.5)),.75,.18,1.3,1.6); pon('uy',suma(1.5,(0,E['uy'],1.)),.6,.34,1.2,1.6)
pon('desbloquea',suma(2.4,(0,baja(P(36,16,.4),.8),.7),*[(i*.11,M.koto(hz(m),.6,1.),.6) for i,m in enumerate((62,67,69,74,79,81))],(.66,M.metales(hz(62),.9,1.),.5),(.66,M.metales(hz(69),.9,1.),.45),(.66,baja(P(49,0,1.6),1.1),.35),(.66,M.taiko(1.),.7)),.85,.24,1.3,1.6)
pon('sello',suma(1.,(0,M.odaiko(1.),1.),(0,baja(P(77,0,.2),.5),.5),(.002,cae(.5,140,34),.9),(0,baja(P(39,8,.3),.6),.4)),.92,.2,1.7,1.1); pon('luchador',suma(.9,(0,M.taiko(1.),1.),(0,aire(.2,700,4200),.5),(.03,M.shamisen(hz(62),.4,1.),.5),(.03,M.shamisen(hz(69),.4,1.),.4)),.78,.18)
# ── un sello por arte marcial: su aire, su instrumento y su cuerpo ──
S=dict(
 gato=suma(1.1,(0,fuego(.75),.9),(0,aire(.42,500,5200,1.6),.7),(.05,M.janggu(1.),.7),(.17,M.janggu(1.,True),.5),(.26,baja(P(36,16,.4),.85),.6)),
 cuervo=suma(1.1,*[(k*.06,aire(.09,480,1900,1.),.55) for k in range(9)],(.0,M.klong(1.),.7),(.14,M.klong(1.,True),.7),(.28,M.klong(1.),.8),(.1,aire(.5,2600,6400,1.8),.35),(.3,cae(.3,130,48),.6)),
 panda=suma(1.6,(0,M.gong(180,1.,1.4),.7),(0,aire(.8,220,1500,1.),.7),(.04,M.taiko(.9),.8),(.1,M.shaku(hz(74),.7,1.),.35)),
 caballo=suma(1.1,*[(t,M.casco(1.),.85) for t in(0,.09,.20,.36,.45,.56)],(0,aire(.6,300,2200),.6),(.0,M.morin(hz(50),.5,1.),.4),(.55,cae(.3,140,46),.7)),
 perro=suma(.9,(0,toque()[:int(.7*SR)],.45),(0,N['golpe-1'],.7),(.10,N['golpe-2'],.75),(.21,N['fuerte-1'],.95),(0,aire(.2,500,2600),.4)),
 oso=suma(1.4,(0,M.odaiko(1.),1.),(.26,M.odaiko(1.),.9),(0,bp(noise(int(1.2*SR)),60,420)*np.hanning(int(1.2*SR)),.6),(.26,cae(.6,110,30),.9)),
 mono=suma(1.2,*[(i*.085,M.agogo(1.,a),.5) for i,a in enumerate((1,0,0,1,1,0,1))],*[(i*.085,M.conga(1.,a),.6) for i,a in enumerate((0,1,1,0,1,0,1))],(0,aire(.55,380,3200,1.4),.6),(.55,cae(.3,150,50),.7)),
 tigre=suma(1.1,*[(t,x,.8) for t,x in garra(0)],*[(t+.20,x,.7) for t,x in garra(0,.85)],(0,M.bongo(1.),.5),(.10,M.bongo(1.),.4),(.02,rug(.6,77,120,700,.85,30,.6),.55),(.2,cae(.3,140,48),.6)),
 ajolote=suma(1.3,(0,burbuja(.9,26,5,300,1200),.6),(0,aire(.45,400,3400,1.3),.6),(0,M.trompeta(hz(67),.14,1.),.5),(.16,M.trompeta(hz(71),.14,1.),.5),(.32,M.trompeta(hz(74),.34,1.),.6),(.32,M.palma(1.),.4),(.32,cae(.3,150,52),.6)),
 rana=suma(1.3,(0,M.madera(980,1.),.8),(.11,M.madera(980,1.),.8),(.25,M.odaiko(1.),1.),(.25,cae(.6,120,32),.95),(.24,burbuja(.7,14,9,200,700),.45),(.1,aire(.3,250,1200,1.),.4)),
 pulpo=suma(1.5,(0,burbuja(1.2,34,3,160,620),.7),(0,cae(1.1,90,26),.95),(0,M.gong(58,1.,1.4),.45),(.05,bp(noise(int(1.1*SR)),80,600)*np.hanning(int(1.1*SR)),.5)))
for k,y in S.items(): pon(f'sp-{k}',y,.82,.2,1.4,1.1)
# ── comedia ──
def onda(d,f,forma='sin'): ph=TAU*np.cumsum(np.broadcast_to(f,int(d*SR)))/SR; return np.sin(ph) if forma=='sin' else np.sign(np.sin(ph))*.5
def nota(prog,k,d,v=112): return fx(prog,k,int(d*1000),d+.12,v)
t=T(.16); pon('pop',onda(.16,420+900*(t/.16)**.6)*np.exp(-t/.034)+.25*bp(noise(len(t)),1500,5200)*np.exp(-t/.007),.62,.05,1.2,.3)
pon('ting',suma(1.2,(0,nota(9,96,.9),1.),(.07,nota(9,100,.9),.8),(.14,nota(9,103,1.),.9)),.50,.18,1.1,1.)
t=T(.85); pon('boing',onda(.85,(150+260*np.exp(-t/.09))*(1+.30*np.exp(-t/.30)*np.sin(TAU*(17-7*t)*t)))*np.exp(-t/.26)+.5*onda(.85,(300+520*np.exp(-t/.09))*(1+.30*np.exp(-t/.30)*np.sin(TAU*(17-7*t)*t)))*np.exp(-t/.16),.80,.08,1.5,.5)
def raya():
  y=[]; q=np.random.default_rng(5)
  for d,a,b in((.10,700,2600),(.13,2900,900),(.09,800,3400),(.26,3600,300)): n=int(d*SR); u=np.linspace(0,1,n); f=a*(b/a)**u; y.append((onda(d,f)*.35+onda(d,f*1.52)*.25+bp(q.normal(0,1,n),300,5200)*(.35+.65*np.abs(np.sin(TAU*np.cumsum(f*.02)/SR))))*np.hanning(n)**.35)
  return np.concatenate(y)
pon('disco',raya(),.78,.05,1.5,.4)
def canta(sem):
  y=np.zeros(int(2.3*SR)); q=np.random.default_rng(sem)
  for g in(.10,.92,1.62):
    for i in range(4): n=int(.042*SR); a=int((g+i*.062)*SR); tt=np.arange(n)/SR; y[a:a+n]+=np.sin(TAU*(4350+60*i)*tt)*np.hanning(n)*(.7+.3*q.random())
  return y+.004*bp(q.normal(0,1,len(y)),200,1800)
pon('grillo',canta(3),.42,.16,1.0,1.3)
pon('redoble',suma(1.7,(0,P(38,0,.3),.9),(.13,P(38,0,.3),.75),(.36,P(36,0,.4),1.),(.36,P(49,0,1.3),.95)),.80,.10,1.4,.8)
pon('trombon',suma(2.3,*[(i*.40,nota(57,k,.36 if i<3 else .95),1.) for i,k in enumerate((58,57,56,55))],*[(i*.40,nota(56,k+12,.34 if i<3 else .9,80),.35) for i,k in enumerate((58,57,56,55))]),.66,.14,1.3,.9)
pon('tada',suma(1.9,*[(0,nota(56,k,.13),.8) for k in(67,71,74)],*[(.17,nota(56,k,1.0),1.) for k in(72,76,79)],(.17,P(49,0,1.2),.6),(.17,P(36,0,.4),.7)),.72,.16,1.3,1.)
# Estos solo son ingrediente de otros: los golpes de la pelea los hace impactos.py con grabaciones.
INGREDIENTE={f'{n}-{i}' for n,k in(('golpe',3),('fuerte',3),('patada',2),('hueso',2),('bloqueo',2)) for i in range(1,k+1)}|{'caida','pared','agarre','parry','perfecto','contra','guardia-rota','ruptura','ko'}
if __name__=='__main__':
  os.makedirs(OUT,exist_ok=True)
  for n,y in N.items():
    if n in INGREDIENTE or len(sys.argv)>1 and n not in sys.argv[1:]: continue
    i=np.where(np.abs(y)>.004)[0]; y=y[i[0]:i[-1]+1]; y[-200:]*=np.linspace(1,0,200)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k',OUT+n+'.mp3'],input=(np.clip(y,-1,1)*32000).astype('<i2').tobytes(),check=True)
  print(len(N),'golpes'); print(' '.join(f'{k}:{len(y)/SR:.2f}{"!" if not np.isfinite(y).all() else ""}' for k,y in N.items()))
