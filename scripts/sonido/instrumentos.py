"""Instrumentos sintetizados (cuerda pulsada, arco, viento, percusión). Nada de muestras ajenas: todo sale de estas funciones."""
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from functools import lru_cache
SR=44100; R=np.random.default_rng(7); TAU=2*np.pi
hz=lambda m:440*2**((m-69)/12)
T=lambda d:np.arange(int(d*SR))/SR
def env(n,a=.005,r=.05,d=None,s=1.):
  e=np.ones(n); A=max(1,int(a*SR)); Rl=min(n,max(1,int(r*SR)))
  if d: t=np.arange(n)/SR; e=s+(1-s)*np.exp(-t/d)
  e[:min(A,n)]*=np.linspace(0,1,min(A,n)); e[-Rl:]*=np.linspace(1,0,Rl)**1.3; return e
def bp(x,lo,hi,o=2): lo=max(20,lo); return sosfilt(butter(o,[lo,min(hi,SR*.48)],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.48),fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def pk(x,f,q,g):
  """Realce tipo campana (dB)."""
  A=10**(g/40); w=TAU*f/SR; al=np.sin(w)/(2*q); return lfilter([1+al*A,-2*np.cos(w),1-al*A],[1+al/A,-2*np.cos(w),1-al/A],x)
noise=lambda n:R.standard_normal(n)
@lru_cache(4096)
def _ks(f,n,br,sus,pick,var):
  per=SR/f; N=int(per-1); s=per-1-N
  if s<.1: N-=1; s+=1
  r=np.random.default_rng(int(f*7)+var); ex=r.uniform(-1,1,N+2); ex=lfilter([1-br],[1,-br],ex) if br>0 else ex; k=max(1,int(N*pick)); ex=ex-np.roll(ex,k)*.9; ex/=np.abs(ex).max()+1e-9
  b=.10; g=10**(-3/(sus*f)); h=np.convolve([b,1-2*b,b],[1-s,s])*g; a=np.zeros(N+5); a[0]=1; a[N:N+4]-=h; x=np.zeros(n); x[:len(ex)]=ex[:n]; return lfilter([1],a,x)
def cuerda(f,d,v=1,br=.35,sus=2.2,pick=.18,bend=0,vib=0,var=0):
  """Karplus-Strong afinado. bend: semitonos desde los que resbala."""
  n=int(d*SR); m=int(n*1.12)+400; y=_ks(round(f,3),m,br,sus,pick,var%4)
  if bend or vib: t=np.arange(n)/SR; r=2**((bend*np.exp(-t/.045)+vib*np.sin(TAU*5.6*t)*np.clip((t-.12)/.2,0,1))/12); p=np.cumsum(r); y=np.interp(np.minimum(p,m-1),np.arange(m),y)
  else: y=y[:n]
  return y*env(n,.001,.03)*v
def arm(f,d,amps,vib=.0,vr=5.4,scoop=0,det=0,inh=0,vd=.15):
  t=T(d); n=len(t); ph=TAU*np.cumsum(f*2**((vib*np.sin(TAU*vr*t+1)*np.clip((t-vd)/.25,0,1)-scoop*np.exp(-t/.05)+det)/12))/SR; y=np.zeros(n)
  for i,a in enumerate(amps):
    k=(i+1)*np.sqrt(1+inh*(i+1)**2)
    if a and f*k<SR*.45: y+=(a if np.isscalar(a) else a)*np.sin(ph*k+i*1.7)
  return y
def formantes(f,F,n=30,tilt=1.):
  k=np.arange(1,n+1)*f; return [sum(g*np.exp(-((x-c)/w)**2/2) for c,w,g in F)/(i+1)**(tilt*.5)+.02/(i+1) for i,x in enumerate(k)]
# ── melódicos ──
koto=lambda f,d,v=1,**k:pk(cuerda(f,max(d,.9),v,br=.12,sus=2.6,pick=.12,vib=k.get('vib',.12),bend=k.get('bend',0)),1900,1.2,5)
guzheng=lambda f,d,v=1,**k:pk(cuerda(f,max(d,1.1),v,br=.05,sus=3.2,pick=.09,vib=.22,bend=k.get('bend',0)),2600,1.,6)
gayageum=lambda f,d,v=1,**k:pk(cuerda(f,max(d,.8),v,br=.4,sus=1.8,pick=.22,vib=.35,bend=k.get('bend',-.7)),700,1.1,6)
def shamisen(f,d,v=1,**k): y=cuerda(f,max(d,.35),v,br=.0,sus=.75,pick=.06,bend=k.get('bend',0)); n=min(len(y),900); y[:n]+=bp(noise(n),900,5000)*np.exp(-np.arange(n)/160)*.5*v; return pk(hp(y,180),1500,1.2,8)
def bouzouki(f,d,v=1,**k): return (cuerda(f*1.002,max(d,.4),v,br=.08,sus=1.5,pick=.1)+cuerda(f*.998*(2 if f<330 else 1),max(d,.4),v*.8,br=.08,sus=1.4,pick=.13,var=1))*.8
guitarra=lambda f,d,v=1,**k:lp(cuerda(f,max(d,.5),v,br=.3,sus=2.,pick=.2,bend=k.get('bend',0)),5200)
def surf(f,d,v=1,**k): y=cuerda(f,max(d,.4),v,br=.05,sus=1.6,pick=.07,bend=k.get('bend',0)); t=np.arange(len(y))/SR; return pk(hp(y,140),2800,1.2,7)*(1-.35*(.5+.5*np.sin(TAU*7.5*t)))
def bajo(f,d,v=1,**k): y=cuerda(f,d,1,br=.55,sus=1.6,pick=.24); t=T(d)[:len(y)]; return np.tanh((lp(y,1500)*1.5+np.sin(TAU*f*t)*.75*env(len(y),.004,.04))*1.3)*.75*v
def disto(notes,d,v=1,mute=False,**k):
  y=sum(cuerda(f,d,1,br=.25,sus=(.16 if mute else 5.),pick=.17,var=i,vib=k.get('vib',0),bend=k.get('bend',0)) for i,f in enumerate(notes)); y=hp(y,90 if mute else 70); y=np.tanh(lp(y,3800)*(9 if mute else 7)); y=pk(pk(lp(hp(y,95),4600,4),2300,1.1,4),480,1.2,-4); return y*env(len(y),.002,.03)*v*.5
def flauta(f,d,v=1,air=.10,**k):
  y=arm(f,d,[1,.38,.16,.06,.03],vib=.26,scoop=k.get('scoop',.7)); n=len(y); return (y*.7+bp(noise(n),f*.9,f*3.2)*air*2.2)*env(n,.045,.09)*v
def suling(f,d,v=1,**k): return flauta(f,d,v,air=.05,scoop=k.get('scoop',1.6))
def pi(f,d,v=1,**k): y=arm(f,d,formantes(f,[(1150,320,1.),(2700,600,.55),(420,200,.4)],26,.4),vib=.5,vr=6.2,scoop=1.6,vd=.05); y/=np.abs(y).max()+1e-9; return np.tanh(y*1.6)*env(len(y),.018,.05)*v*.7
def trompeta(f,d,v=1,**k):
  t=T(d); b=np.clip(t/.05,0,1)*(.65+.35*np.exp(-t/.25)); y=np.zeros(len(t)); ph=TAU*np.cumsum(f*2**((.18*np.sin(TAU*5.5*t)*np.clip((t-.2)/.2,0,1)-.4*np.exp(-t/.02))/12))/SR
  for i in range(1,18):
    if f*i<SR*.45: y+=np.sin(ph*i+i*.3)*np.exp(-((i-1)*(.42-.24*b)))*(1/(1+.02*i))
  return pk(y*.42,1300,1.,3)*env(len(t),.012,.05)*v
def acordeon(f,d,v=1,**k): a=[1,.62,.55,.34,.36,.2,.2,.12,.1,.06]; y=arm(f,d,a,det=.09)+arm(f,d,a,det=-.08)*.9; t=T(d); return y*.27*env(len(t),.02,.04)*(1-.08*np.sin(TAU*5*t))*v
def morin(f,d,v=1,**k):
  y=arm(f,d,formantes(f,[(310,130,1.),(720,190,.8),(1500,380,.45),(2900,600,.22)],34,.5),vib=.30,vr=5.6,scoop=k.get('scoop',.9)); y/=np.abs(y).max()+1e-9; n=len(y); return (y+bp(noise(n),1200,4200)*.045)*env(n,.035,.07)*v*.75
def khoomei(f,d,seq,v=1):
  t=T(d); y=np.zeros(len(t)); tgt=np.interp(t,np.linspace(0,d,len(seq)),seq)
  for i in range(1,26): y+=np.sin(TAU*f*i*t+i)*(np.exp(-((i-tgt)/.55)**2)*1.1+.55/(i**.9)*np.exp(-((f*i-480)/420)**2)+.10/i)
  return y*.5*env(len(t),.25,.35)*v
def coro(f,d,v=1,**k):
  y=sum(arm(f,d,formantes(f,[(650,130,1.),(1080,160,.6),(2650,300,.2)],22,.3),vib=.22,vr=4.8+i*.35,det=(i-1.5)*.09) for i in range(4)); return y/(np.abs(y).max()+1e-9)*env(len(y),.18,.3)*v*.7
def organo(f,d,v=1,**k): y=sum(np.sin(TAU*f*m*T(d))*a for m,a in((.5,.6),(1,1),(2,.6),(3,.35),(4,.3),(6,.12),(8,.1))); return np.tanh(y*.5)*env(len(y),.012,.05)*v*.6
def pad(f,d,v=1,**k): y=arm(f,d,[1/(i+1) for i in range(12)],det=.07)+arm(f,d,[1/(i+1) for i in range(12)],det=-.07); return lp(y,k.get('cut',1100))*.35*env(len(y),.35,.5)*v
def berimbau(f,d,v=1,**k): y=arm(f,max(d,.5),[1,.7,.55,.45,.3,.25,.18,.12],inh=.0012); n=len(y); t=np.arange(n)/SR; return (y*np.exp(-t/.42)*(1+.25*np.sin(TAU*3*t))*.4+bp(noise(n),2500,8000)*np.exp(-t/.02)*.3+(np.sign(np.sin(TAU*f*t))*np.exp(-t/.08)*.12 if k.get('zumba') else 0))*env(n,.001,.05)*v
def talempong(f,d,v=1,**k): d=max(d,.7); t=T(d); return sum(a*np.sin(TAU*f*r*t)*np.exp(-t/q) for r,a,q in((1,1,.45),(2.02,.5,.3),(2.74,.38,.16),(4.1,.22,.09),(5.6,.12,.05)))*.5*env(len(t),.001,.05)*v
def campana(f,d,v=1,**k): d=max(d,1.6); t=T(d); return sum(a*np.sin(TAU*f*r*t)*np.exp(-t/q) for r,a,q in((.5,.5,1.4),(1,1,1.),(1.19,.6,.8),(1.56,.4,.6),(2,.5,.5),(2.66,.3,.3),(3.8,.2,.2)))*.35*env(len(t),.001,.1)*v
# ── percusión ──
def tambor(f0,f1,d,v=1,skin=.25,cut=1800,dr=.045,click=.0): t=T(d); ph=TAU*np.cumsum(f1+(f0-f1)*np.exp(-t/dr))/SR; n=len(t); y=np.sin(ph)*np.exp(-t/(d*.30))+.35*np.sin(ph*1.59)*np.exp(-t/(d*.13))+lp(noise(n),cut)*skin*np.exp(-t/.022)+(hp(noise(n),2500)*click*np.exp(-t/.005)); return np.tanh(y*1.25)*env(n,.0008,.03)*v
kick=lambda v=1:tambor(165,46,.34,v,.18,3000,.022,.35)
taiko=lambda v=1:tambor(118,58,.95,v,.5,900,.05,.12); odaiko=lambda v=1:tambor(84,41,1.5,v,.55,620,.07,.08); shime=lambda v=1:tambor(520,390,.13,v,.8,6000,.01,.5)*.8
def snare(v=1): t=T(.24); return (np.sin(TAU*(185+80*np.exp(-t/.01))*t)*np.exp(-t/.06)*.6+bp(noise(len(t)),1400,9000)*np.exp(-t/.07)*.75)*env(len(t),.0006,.03)*v
def hat(v=1,op=False): d=.28 if op else .055; t=T(d); return hp(noise(len(t))+np.sign(np.sin(TAU*8123*t))*.4,7000,3)*np.exp(-t/(d*.35))*.45*v
def crash(v=1): t=T(2.2); return (hp(noise(len(t)),3800)*np.exp(-t/.55)+bp(noise(len(t)),1500,6000)*np.exp(-t/.16))*.42*env(len(t),.001,.2)*v
def palma(v=1): t=T(.16); e=sum(np.exp(-np.abs(t-o)/.004)*(t>=o-.001) for o in(.0,.011,.022))+np.exp(-np.maximum(t-.022,0)/.05)*(t>.022); return bp(noise(len(t)),900,4200)*e*.6*env(len(t),.0005,.02)*v
def ching(v=1,ap=True): d=.75 if not ap else .10; t=T(d); return sum(np.sin(TAU*f*t+i) for i,f in enumerate((3140,4210,5870,7420,8930)))*np.exp(-t/(d*.4))*.16*env(len(t),.0008,.02)*v
def madera(f=820,v=1): t=T(.10); return (np.sin(TAU*f*t)+.5*np.sin(TAU*f*2.42*t))*np.exp(-t/.018)*.7*env(len(t),.0005,.01)*v
def guiro(d=.12,v=1): t=T(d); return bp(noise(len(t)),2800,8500)*(.3+.7*(np.sin(TAU*85*t)>.2))*.42*env(len(t),.008,.03)*v
def maraca(v=1): t=T(.07); return hp(noise(len(t)),5000)*np.sin(np.pi*np.clip(t/.07,0,1))**2*.42*v
def cencerro(v=1,f=560): t=T(.26); return bp(np.sign(np.sin(TAU*f*t))+np.sign(np.sin(TAU*f*1.48*t)),500,3600)*np.exp(-t/.06)*.4*env(len(t),.001,.02)*v
def agogo(v=1,alto=True): t=T(.3); f=1180 if alto else 790; return (np.sin(TAU*f*t)+.5*np.sin(TAU*f*2.7*t)+.3*np.sin(TAU*f*4.2*t))*np.exp(-t/.07)*.42*env(len(t),.0008,.02)*v
conga=lambda v=1,a=False:tambor(330 if a else 215,300 if a else 188,.28,v,.35,4200,.012,.25)*.85
klong=lambda v=1,a=False:tambor(410 if a else 180,350 if a else 128,.22 if a else .4,v,.4,3600,.014,.25)*.85
janggu=lambda v=1,a=False:(tambor(640,540,.11,v,.9,7500,.008,.7)*.7 if a else tambor(150,92,.5,v,.35,1500,.03,.1))
marco=lambda v=1,a=False:(tambor(460,420,.12,v,.8,6500,.01,.6)*.6 if a else tambor(120,76,.55,v,.4,1300,.03,.1))
casco=lambda v=1:(madera(410,v*.7)+0)[:4000]
def gong(f=78,v=1,d=4.5): t=T(d); w=1+.012*np.exp(-t/.5); return sum(a*np.sin(TAU*np.cumsum(f*r*w)/SR+i)*np.exp(-t/q)*(1-np.exp(-t/(.004+i*.02))) for i,(r,a,q) in enumerate(((1,1,2.2),(1.48,.7,1.8),(2.03,.6,1.5),(2.71,.55,1.2),(3.42,.4,.9),(4.9,.35,.6),(6.7,.25,.4))))*.42*env(len(t),.001,.4)*v
def soplo(d,f0,f1,v=1): t=T(d); n=len(t); x=noise(n); k=6; o=np.zeros(n); fr=np.geomspace(f0,f1,k); c=np.linspace(0,1,k)
@lru_cache(8)
def sala(seg=1.6,bright=5200,seed=3):
  r=np.random.default_rng(seed); n=int(seg*SR); t=np.arange(n)/SR; ir=np.stack([lp(r.standard_normal(n),bright)*np.exp(-t*6.9/seg) for _ in range(2)]); pre=int(.018*SR); ir=np.pad(ir,((0,0),(pre,0)))
  for i,(d_,g) in enumerate(((.011,.5),(.017,-.4),(.023,.35),(.031,.3),(.043,-.22))): ir[i%2,int(d_*SR)]+=g*18
  return ir/np.sqrt((ir**2).sum(1,keepdims=True))
