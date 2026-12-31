"""Efectos, ambientes y voces de los animales. Todo sintetizado. python3 scripts/sonido/efectos.py"""
import sys, os, subprocess; sys.path.insert(0,'scripts/sonido')
from instrumentos import *
from scipy.ndimage import uniform_filter1d
OUT='src/assets/sonido/efectos/'; E={}
def mez(d,*c):
  y=np.zeros(int(d*SR))
  for t,s in c: i=int(t*SR); s=s[:max(0,len(y)-i)]; y[i:i+len(s)]+=s
  return y
ex=lambda d,q:np.exp(-T(d)/q)
def barrido(d,f0,f1,q=1.2,v=1,forma=None):
  """Ruido con filtro que se mueve: aire, telas, fuego, agua."""
  n=int(d*SR); x=noise(n); y=np.zeros(n); lo=bn=0.; fr=np.geomspace(f0,f1,n)
  m=40; w=np.hanning(n//m*2+2); k=0; st=n//m
  for i in range(m+1): a=max(0,(i-1)*st); b=min(n,(i+1)*st); c=fr[min(n-1,i*st)]; s=bp(x[max(0,a-800):b],c/2**(.5/q),c*2**(.5/q))[a-max(0,a-800):]; W=np.hanning(2*st)[(a-(i-1)*st):(a-(i-1)*st)+b-a]; y[a:b]+=s[:len(W)]*W[:b-a]
  t=np.linspace(0,1,n); return y*(forma(t) if forma else np.sin(np.pi*t**.7)**1.5)*v*1.6
def golpe(f,d,v,carne=.6,seco=.5): return tambor(f*2.6,f,d,v,.0,900,.016)+lp(noise(int(.09*SR)),1400).repeat(1)[:0].sum()+mez(d,(0,bp(noise(int(.07*SR)),300,1500)*ex(.07,.018)*carne),(0,hp(noise(int(.02*SR)),2200)*ex(.02,.004)*seco),(.006,bp(noise(int(.10*SR)),120,520)*ex(.10,.03)*carne*1.3))
def hueso(k): r=np.random.default_rng(k); return mez(.30,*[(t,bp(noise(int(.022*SR)),900+r.random()*900,3800+r.random()*2400)*ex(.022,.004+r.random()*.004)*(1.3 if i==0 else .5+r.random()*.6)) for i,t in enumerate(np.sort(np.r_[0,r.random(7)*.11]))],(0,madera(240+k*30,.5)))
def chof(k,d=.42):
  r=np.random.default_rng(k+9); return mez(d,(0,barrido(.16,1600,380,1,.8,lambda t:np.exp(-t*4))),*[(.03+r.random()*.22,np.sin(TAU*np.cumsum(np.linspace(a:=300+r.random()*700,a*(1.5+r.random()),int(.03*SR)))/SR)*np.hanning(int(.03*SR))*(.12+r.random()*.2)) for _ in range(11)])
def metal(f,d,v=1,n=6): t=T(d); return sum(np.sin(TAU*f*q*t+i)*np.exp(-t/(d*.3/(1+i*.35)))/(1+i*.4) for i,q in enumerate((1,2.32,3.86,5.4,7.1,9.3)[:n]))*.4*v*env(len(t),.001,.02)
def add(n,y,pico=.9,eco=0,cola=.5):
  if eco: ir=sala(1.2,4200); y=np.pad(y,(0,int(cola*SR))); y=y+fftconvolve(y,ir[0])[:len(y)]*eco; y[-int(.1*SR):]*=np.linspace(1,0,int(.1*SR))
  y=hp(y,45); y=np.tanh(y/np.abs(y).max()*1.5); E[n]=y/np.abs(y).max()*pico
for i in(1,2,3):
  add(f'golpe-{i}',golpe(150+i*22,.20,.8,.55,.55),.72); add(f'fuerte-{i}',mez(.5,(0,golpe(78+i*9,.42,1.2,.95,.8)),(0,palma(.35)),(.012,hueso(i)*.32)),.95,.12,.25)
for i in(1,2): add(f'patada-{i}',mez(.5,(0,golpe(62+i*8,.45,1.3,1.1,.35)),(.004,bp(noise(int(.13*SR)),180,900)*ex(.13,.035)*.9)),.95,.12,.25); add(f'hueso-{i}',mez(.35,(0,hueso(i+4)),(0,golpe(120,.15,.3))),.85); add(f'sangre-{i}',chof(i),.7)
for i in(1,2): add(f'aire-{i}',barrido(.17,900+i*250,3000,1.6),.34); add(f'airef-{i}',mez(.3,(0,barrido(.27,380+i*80,2300,1.3)),(.02,barrido(.2,180,700,1.2)*.7)),.5); add(f'bloqueo-{i}',mez(.22,(0,golpe(210+i*30,.13,.6,.7,.2)),(0,barrido(.09,900,420,1,.7,lambda t:np.exp(-t*3)))),.62)
add('perfecto',mez(.7,(0,metal(1240,.6)),(0,golpe(240,.12,.4)),(.03,metal(1860,.6)*.6)),.62,.2); add('parry',mez(.9,(0,metal(880,.8)),(.05,metal(1320,.8)*.8),(.0,barrido(.25,700,5200,1.4)*.7)),.7,.25); add('contra',mez(.8,(0,golpe(90,.3,1)),(0,metal(660,.7)*.7),(.02,barrido(.3,4000,500,1.3)*.6)),.85,.2)
add('guardia-rota',mez(.9,(0,golpe(70,.4,1.2,1,1)),*[(k*.028,metal(1500+R.random()*2600,.35,.5,4)) for k in range(9)],(.0,hueso(3)*.6)),.92,.2); add('breaker',mez(1.,(0,tambor(210,38,.8,1.2,.5,2000,.10)),(0,barrido(.6,5000,300,1.2)*.8),(0,metal(520,.7)*.4)),.95,.25)
add('caida',mez(.6,(0,golpe(56,.42,1.3,1.1,.2)),(.05,barrido(.3,500,240,1,.5)),(.17,golpe(80,.2,.4))),.92,.1,.2); add('aterriza',mez(.2,(0,golpe(85,.14,.6,.5,.1)),(0,barrido(.12,700,300)*.3)),.45); add('salto',mez(.22,(0,barrido(.18,420,1500,1.3)),(0,golpe(120,.08,.25))),.36); add('pared',mez(1.,(0,golpe(48,.6,1.5,1.2,.8)),*[(.03+R.random()*.35,madera(300+R.random()*700,.3+R.random()*.5)) for _ in range(14)],(.02,barrido(.5,1400,300,1,.6))),.97,.2); add('agarre',mez(.3,(0,barrido(.15,1800,700,1.2,.7)),(.09,golpe(130,.15,.7,.8,.1)),(.1,palma(.3))),.6); add('paso',mez(.12,(0,golpe(95,.07,.35,.4,.1)),(0,barrido(.06,900,500)*.3)),.2)
add('ruptura',mez(1.1,(0,barrido(.12,3500,900,1,1,lambda t:np.exp(-t*3))),(.02,hueso(2)),(.05,hueso(6)*.8),(.06,chof(3)*1.1),(.2,chof(5)*.8),(.03,golpe(60,.4,1))),.97,.12); add('carga',mez(.9,(0,barrido(.85,220,3800,1.5,1,lambda t:t**1.6)),(0,np.sin(TAU*np.cumsum(np.geomspace(90,520,int(.85*SR)))/SR)*np.linspace(0,1,int(.85*SR))**2*.5)),.6); add('super',mez(1.8,(0,gong(110,1,1.7)*.7),(0,tambor(160,34,1.1,1.3,.6,2500,.14)),(0,barrido(.9,6000,260,1.1)*.9),(.02,crash(.6))),.97,.25); add('max',mez(1.3,(0,barrido(.35,300,6000,1.3)),(.25,tambor(190,45,.9,1.2,.4,2500,.1)),(.25,metal(440,.9)),(.29,metal(660,.9)*.8),(.33,metal(880,.9)*.7)),.92,.25); add('ko',mez(2.4,(0,tambor(120,28,1.8,1.5,.7,1800,.22)),(0,gong(65,1,2.3)),(0,barrido(1.2,3000,150,1)*.7),(0,golpe(60,.4,1.2,1,1))),.98,.3); add('gong',gong(82,1,3.6),.85,.2); add('campana',mez(1.7,*[(k*.21,metal(1050,1.1,1,5)+metal(2110,.7,.5,4)[:int(1.1*SR)].sum()*0) for k in range(3)]),.7,.12)
# interfaz: papel, madera y tinta
add('mover',mez(.09,(0,madera(1150,.6)),(0,barrido(.05,3200,5200,1.4)*.25)),.26); add('elegir',mez(.6,(0,barrido(.16,900,4200,1.3)*.8),(.09,taiko(.9)),(.09,madera(700,.8)),(.10,metal(1320,.4)*.25)),.66,.12,.2); add('volver',mez(.3,(0,barrido(.18,3600,800,1.3)*.8),(.03,madera(480,.7))),.42); add('sello',mez(.7,(0,barrido(.10,500,2600,1.2)*.6),(.08,golpe(72,.4,1.2,.9,.5)),(.08,palma(.4)),(.1,odaiko(.5))),.85,.15); add('pincel',mez(.5,(0,barrido(.42,700,3400,.9,1,lambda t:np.sin(np.pi*t)*(.6+.4*np.sin(t*60)*np.sin(t*31)))),(.32,golpe(90,.16,.4))),.42); add('error',mez(.26,(0,madera(300,.8)),(.10,madera(240,.8))),.45); add('puerta',mez(.7,(0,barrido(.34,260,520,.9)*.9),(.33,golpe(80,.25,1,.9,.6)),(.33,madera(330,.7))),.7,.12); add('luchador',mez(.8,(0,taiko(1)),(0,barrido(.22,400,3800,1.2)),(.02,shime(.8)),(.13,shime(.6)),(.2,taiko(.8))),.75,.18,.3); add('mapa',mez(.8,(0,barrido(.5,500,2600,1)*.8),(.12,koto(hz(62),.6)*.6),(.18,koto(hz(69),.6)*.6),(.24,koto(hz(74),.6)*.6)),.5,.2,.3); add('desbloquea',mez(1.4,*[(k*.09,koto(hz(m),1.,.8)) for k,m in enumerate((62,65,69,74,77,81))],(.45,metal(1760,.7)*.4)),.6,.3); add('latido',mez(.7,(0,tambor(70,40,.25,1,.05,300,.03)),(.21,tambor(62,36,.25,.8,.05,300,.03))),.8)
# público: muchas gargantas desafinadas
def multitud(d,n,f,forma,abierto=1.,seed=1):
  r=np.random.default_rng(seed); L=int(d*SR); y=np.zeros(L); t=T(d)[:L]
  for _ in range(n): p=f*2**(r.normal(0,.35)); w=TAU*np.cumsum(p*2**((r.random()*3*np.interp(t,[0,d*.3,d],[-.4,.35,-.5])+.2*np.sin(TAU*(3+r.random()*4)*t+r.random()*6))/12))/SR; y+=np.sum([np.sin(w*k+r.random()*6)*g for k,g in enumerate((1,.7,.5,.35,.22,.14),1)],0)*np.clip(np.interp(t,[r.random()*.12*d,.25*d,.6*d,d],[0,1,.8,0]),0,1)
  y=bp(y,350,900*abierto+900)+.5*bp(y,900,2600); y=y/y.std()*.5+bp(noise(L),700,3800)*.55; return y*forma(t/d)
add('ovacion',mez(3.2,(0,multitud(3.1,34,300,lambda u:np.interp(u,[0,.12,.45,1],[0,1,.75,0]))),*[(R.random()*2.6,palma(.10+R.random()*.16)) for _ in range(90)]),.7,.3); add('uy',multitud(1.3,26,240,lambda u:np.interp(u,[0,.10,.35,1],[0,1,.6,0]),.6,2),.5,.3)
# un sello por luchador para sus especiales
burbuja=lambda d,n,s,a=260,b=900:mez(d,*[((q:=np.random.default_rng(s+i)).random()*d*.8,np.sin(TAU*np.cumsum(np.geomspace(z:=a+q.random()*(b-a),z*2.1,m:=int((.03+q.random()*.06)*SR)))/SR)*np.hanning(m)*(.3+q.random()*.6)) for i in range(n)])
fuego=lambda d:mez(d,(0,barrido(d,300,1500,.8,1,lambda t:np.sin(np.pi*t**.5)*(.7+.3*np.sign(np.sin(t*97))*np.sin(t*41)))),*[(R.random()*d*.8,hp(noise(int(.01*SR)),1800)*ex(.01,.002)*R.random()) for _ in range(26)])
garra=lambda t0,s=1:[(t0,barrido(.11,1500*s,6200*s,2.0,1.1)),(t0+.02,barrido(.11,1800*s,7000*s,2.2,.8)),(t0+.04,barrido(.11,1300*s,5600*s,2.,.8))]
SP=dict(gato=mez(.9,(0,fuego(.8)),(0,metal(990,.5)*.35)),cuervo=mez(.9,*[(k*.055,barrido(.07,500,1600,1.,.9)) for k in range(9)],(.1,barrido(.5,2500,6000,1.8)*.5)),panda=mez(1.1,(0,barrido(.8,240,1500,1.)),(.05,campana(hz(69),1.)*.7),(0,taiko(.7))),caballo=mez(.9,*[(k*.21+o,golpe(110,.09,.8,.6,.5)) for k in range(4) for o in(0,.07,.13)],(0,barrido(.8,200,900,1)*.6)),perro=mez(.7,(0,barrido(.25,300,2600,1.2)),(.18,golpe(75,.35,1.2,1,.7)),(.18,palma(.6))),pulpo=mez(1.,(0,burbuja(.9,26,1)),(0,barrido(.6,900,250,1)*.8),(.05,tambor(90,40,.6,.8,.3,500,.1))),oso=mez(1.1,(0,tambor(90,30,1.,1.4,.7,700,.15)),(.03,barrido(.8,160,420,1)*1.2),*[(R.random()*.6,golpe(60+R.random()*50,.14,.5)) for _ in range(9)]),mono=mez(.9,(0,berimbau(hz(50),.7,1)),(.14,berimbau(hz(55),.7,1)),(.05,barrido(.4,500,3200,1.2)),(.28,agogo(.7))),tigre=mez(.8,*garra(.02),*garra(.2,.85),(.0,barrido(.4,250,800,1)*.6)),ajolote=mez(1.1,(0,burbuja(.8,20,7,500,1500)*.7),(.0,barrido(.5,400,3200,.8)),(.22,barrido(.45,3000,700,.8)*.9),(.1,trompeta(hz(76),.12)*.35),(.24,trompeta(hz(81),.3)*.35)))
for k,y in SP.items(): add(f'sp-{k}',y,.72,.18,.3)
# ── gruñido sintetizado: solo color detrás de algún golpe; los gritos de los peleadores son grabaciones reales (gritos.py) ──
def voz(d,f0,F1,F2,ruido=.15,gru=0,gfr=30,trino=0,tfr=9,F3=2800,forma=(0,1,.8,0),seed=0,sub=0):
  """Fuente glotal con temblor + tres formantes que se mueven."""
  r=np.random.default_rng(seed); n=int(d*SR); t=np.linspace(0,1,n); c=lambda q:np.interp(t,np.linspace(0,1,len(q)),q) if hasattr(q,'__len__') else np.full(n,float(q)); jit=np.interp(np.arange(n),np.arange(0,n+400,400),r.normal(0,1,n//400+2)[:len(np.arange(0,n+400,400))]); f=c(f0)*2**((jit*.35+trino*np.sin(TAU*tfr*t*d))/12); ph=np.cumsum(f)/SR; s=2*(ph%1)-1; s=lfilter([1],[1,-.93],s)*.25; s=s/s.std(); am=1-gru*(.5+.5*np.sin(TAU*gfr*t*d+jit*1.5))**2; s=s*am+sub*np.sign(np.sin(np.pi*ph))*.8+noise(n)*ruido*2.4*(.4+.6*am); y=np.zeros(n)
  for Fq,bw,g in((c(F1),.35,1.),(c(F2),.28,.75),(c(F3),.25,.35)):
    st=max(300,n//48); q=np.zeros(n)
    for i in range(0,n+st,st): a=max(0,i-st); b=min(n,i+st); 
    for i in range(0,n+st,st):
      a=max(0,i-st); b=min(n,i+st)
      if b<=a: continue
      p=max(0,a-900); z=bp(s[p:b],Fq[min(n-1,i)]*2**-bw,Fq[min(n-1,i)]*2**bw)[a-p:]; q[a:b]+=z*np.hanning(2*st)[a-(i-st):a-(i-st)+(b-a)]
    y+=q*g
  return y*c(forma)**.8*env(n,.006,.05)
rug=lambda d,s,f,F,g=.85,gf=27,r_=.5:voz(d,(f*.85,f*1.25,f*1.1,f*.7),(F*.8,F*1.15,F,F*.7),(F*2.2,F*2.5,F*1.9),r_,g,gf,0,9,2600,(0,1,1,.7,0),s,.5)
# ── ambientes en bucle (6 s, el final se funde con el principio) ──
def bucle(n,y,g):
  L=6*SR; X=int(1.*SR); y=y[:L+X]; w=np.linspace(0,1,X)**.5; o=y[:L].copy(); o[:X]=o[:X]*w+y[L:L+X]*w[::-1]; o=hp(np.r_[o,o],60)[L:]; o=o/np.abs(o).max(); gu=int(.25*SR); E['amb-'+n]=np.r_[o[-gu:],o,o[:gu]]*g
D=7.2; n7=int(D*SR); len_=lambda a,b,k:np.interp(np.arange(n7),np.linspace(0,n7,k),np.random.default_rng(k).uniform(a,b,k))
bucle('lluvia',hp(noise(n7),1200)*.16+bp(noise(n7),300,1200)*.12+mez(D,*[(R.random()*7,metal(2200+R.random()*3000,.05,.10+R.random()*.3,2)) for _ in range(420)]),.5); bucle('viento',sum(bp(noise(n7),f,f*1.8)*len_(.2,1.,k) for f,k in((160,7),(330,9),(700,12))),.5); bucle('mar',(bp(noise(n7),90,700)*len_(.25,1,5)+hp(noise(n7),1500)*len_(.0,.22,5)),.5)
gr=lambda f:mez(.5,*[(k*.055,np.sin(TAU*f*T(.03))*np.hanning(len(T(.03)))) for k in range(5)]); bucle('grillos',mez(D,*[(k*.62+R.random()*.1,gr(4300)*.4) for k in range(11)],*[(k*.9+.3,gr(3700)*.25) for k in range(7)])+bp(noise(n7),200,900)*.03,.35); bucle('aves',mez(D,*[(R.random()*6.6,np.sin(TAU*np.cumsum(np.interp(np.arange(m:=int(.12*SR)),[0,m/3,m*2/3,m],[a:=2200+R.random()*1800,a*1.35,a*.95,a*1.2]))/SR)*np.hanning(m)*(.2+R.random()*.5)) for _ in range(20)])+bp(noise(n7),300,1800)*.05,.4); bucle('gente',multitud(D,46,190,lambda u:np.ones_like(u),.5,8)[:n7]*np.maximum(.4,len_(.5,1,9))+0,.4)
if __name__=='__main__':
  os.makedirs(OUT,exist_ok=True); [os.remove(OUT+f) for f in os.listdir(OUT)]
  for n,y in E.items():
    if not n.startswith('amb'):
      i=np.where(np.abs(y)>.004)[0]; y=y[i[0]:i[-1]+1]; y[-200:]*=np.linspace(1,0,200)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',OUT+n+'.mp3'],input=(np.clip(y,-1,1)*32000).astype('<i2').tobytes(),check=True)
  print(len(E),'sonidos'); print(' '.join(f'{k}:{len(y)/SR:.2f}' for k,y in E.items() if not np.isfinite(y).all() or len(y)<900))
