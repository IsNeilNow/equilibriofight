"""Los golpes de la pelea, hechos por capas con grabaciones de verdad: puñetazos, un melón que se cachetea, se martilla y se desgarra, madera que truena,
lodo y placas de metal, más un bajo sintetizado que cae. Todas las grabaciones son CC0 (ver CREDITOS.md).
  python3 scripts/sonido/impactos.py [golpe …]      deja public/sounds/sfx/<golpe>.mp3 y el paquete public/sonido/golpes.js
CC0= carpeta con CC0-Public-Domain-Sounds, de lavenderdotpet (github)."""
import os,subprocess,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve
SR=44100; R=os.environ.get('CC0','/home/claude/lavenderdotpet/cc0-public-domain-sounds')+'/'; RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); SAL=f'{RAIZ}/public/sounds/sfx'; SOLO=set(sys.argv[1:]); HECHO={}; G={}
def lee(f):
  if f not in G:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',R+f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).astype(float); G[f]=x/np.abs(x).max()
  return G[f]
lp=lambda x,f,o=2:sosfilt(butter(o,f,'low',fs=SR,output='sos'),x); hp=lambda x,f,o=2:sosfilt(butter(o,f,'high',fs=SR,output='sos'),x); bp=lambda x,a,b,o=2:sosfilt(butter(o,(a,b),'band',fs=SR,output='sos'),x)
T=lambda d:np.arange(int(d*SR))/SR
def alma(x,um=.18,antes=.0015):
  """Desde donde de verdad empieza el golpe."""
  e=np.abs(x); i=int(np.argmax(e>e.max()*um)); return x[max(0,i-int(antes*SR)):]
def toma(f,tono=1.,dura=None,desde=None,cola=.03,um=.18):
  """Un pedazo de grabación: afinado (más de 1 = más agudo y corto), recortado y con la cola suave."""
  x=lee(f); x=alma(x,um) if desde is None else x[int(desde*SR):]
  if tono!=1.: n=int(len(x)/tono); x=np.interp(np.arange(n)*tono,np.arange(len(x)),x)
  if dura: x=x[:int(dura*SR)]
  x=x.copy(); m=min(len(x)//2,int(cola*SR)); x[-m:]*=np.linspace(1,0,m)**2; return x/np.abs(x).max()
def cae(d,f0,f1,q=.035,v=.32): t=T(d); return np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/q))/SR)*np.exp(-t/(d*v))*np.minimum(1,t/.0012)
def junta(d,*capas):
  """(cuándo entra, sonido, cuánto)"""
  y=np.zeros(int(d*SR))
  for t,s,g in capas: i=int(t*SR); s=s[:max(0,len(y)-i)]; y[i:i+len(s)]+=s*g
  return y
_ir={}
def sala(seg,apaga):
  if (seg,apaga) not in _ir: r=np.random.default_rng(5); t=T(seg); x=r.normal(0,1,len(t))*np.exp(-t*6.5/seg); x[:int(.008*SR)]=0; x=lp(x,apaga); _ir[seg,apaga]=x/np.sqrt((x**2).sum())
  return _ir[seg,apaga]
def eco(x,mez,seg=.5,apaga=3500): y=np.pad(x,(0,int(seg*.8*SR))); return y+fftconvolve(y,sala(seg,apaga))[:len(y)]*mez
BRILLO={'hit-light':.20,'hit-medium':.11,'hit-heavy':.075,'kick-light':.13,'kick-heavy':.065,'crit':.085,'counter':.09,'block':.07,'block-heavy':.07,'fall':.02,'sentence-hit':.075,'ko-impact':.05,'guard-break':.12,'wall':.08,'parry':.16,'perfect-block':.22,'grab':.10,'gore':.24}
def chasquido(n,d=.011):
  """El latigazo del primer instante: ruido filtrado que se cierra en un parpadeo."""
  r=np.random.default_rng(sum(map(ord,n))); x=r.normal(0,1,int(.05*SR)); t=T(.05); return bp(x,1700,7800)*np.exp(-t/d)*np.minimum(1,t/.0006)
def pon(n,y,pico=.9,fuerza=1.5,piso=38):
  """Aprieta los graves, les pone el chasquido que les toca, deja que también se oigan en bocinas chicas y guarda."""
  if SOLO and n not in SOLO and n.rsplit('-',1)[0] not in SOLO: return
  base=n if n in BRILLO else n.rsplit('-',1)[0]; y=hp(y,piso); g=lp(y,170); m=np.abs(y).max(); y=y+hp(np.tanh(g/m*4.5),190)*m*.34; y=np.tanh(y/np.abs(y).max()*fuerza)
  if base in BRILLO:
    # lo grave y lo agudo se aprietan por separado: si no, el bajo se come el golpe seco
    bajo=lp(y,1500,4); alto=hp(y,1500,4); c=chasquido(n)[:len(y)]; alto[:len(c)]+=c/np.abs(c).max()*max(np.abs(alto).max(),.05)*.9; E=lambda q:(q**2).sum(); quiero=BRILLO[base]; k=np.sqrt(quiero/(1-quiero)*E(bajo)/E(alto)); alto=np.tanh(alto*k*1.1)/1.1; y=bajo+alto; y=np.tanh(y/np.abs(y).max()*1.25)
  e=np.convolve(np.abs(y),np.ones(441)/441,'same'); fin=np.where(e>e.max()*.004)[0][-1]; y=y[:fin+1]; m=min(len(y)//3,int(.03*SR)); y[-m:]*=np.linspace(1,0,m); y=y/np.abs(y).max()*pico
  os.makedirs(SAL,exist_ok=True); f=f'{SAL}/{n}.mp3'; subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k','-f','mp3',f],input=np.float32(y).tobytes(),check=True); HECHO[n]=y
nom=lambda b,i:b if i==0 else f'{b}-{i+1}'
K='kenney_impactsounds/Audio/impact'; M='Micro Pack - CaptSubtle - Melon/'; W='100-CC0-wood-metal-SFX/'; B='75-cc0-breaking-falling-hit-sfx/bfh1_'; O='Micro Pack - Organic Wooshes/'
cach=[(M+'Slap the Melon 3.wav',1.),(M+'Hammer Strike.wav',1.35),(M+'Slap the Melon 2.wav',1.3),(M+'Slap the Melon 1.wav',1.25),(M+'Slap the Melon 3.wav',1.22)]; seco=[B+'hit_04.ogg',B+'hit_05.ogg',B+'hit_09.ogg',B+'hit_11.ogg',B+'hit_13.ogg']; truena=[W+'wood_cracking_04.ogg',W+'wood_cracking_02.ogg',W+'wood_breaking_01.ogg',B+'wood_breaking_04.ogg',W+'wood_cracking_01.ogg',B+'breaking_02.ogg']
lodo=[f'25-CC0-mud-sfx/mud_{i:02d}.ogg' for i in range(1,26)]; baba=[f'40-cc0-water-splash-slime-sfx/slime_{i:02d}.ogg' for i in range(1,17)]; salpica=[f'40-cc0-water-splash-slime-sfx/splash_{i:02d}.ogg' for i in range(1,16)]
def carne(i,tono=1.): f,k=cach[i%5]; return toma(f,k*tono,.16,cola=.05)
def crac(i,tono=1.): return hp(toma(truena[i%6],tono,.22,cola=.08),700)
def mojado(i,d=.3,tono=1.): return hp(toma(lodo[(i*7+3)%25],tono,d,cola=d*.5),160)*.8+0. if i%2 else hp(toma(baba[(i*5+2)%16],tono,d,cola=d*.5),160)
def golpe_ligero(i): return junta(.17,(0,toma(f'{K}Punch_medium_{i:03d}.ogg',1.42,.13,cola=.06),.62),(0,hp(carne(i,1.12),420),.95),(.001,hp(toma(seco[i],1.05,.05,cola=.03),1800),.26),(0,cae(.07,300,150,.016),.42))
def golpe_medio(i): return eco(junta(.30,(0,toma(f'{K}Punch_medium_{(i+2)%5:03d}.ogg',1.04,.26,cola=.12),1.),(0,hp(carne(i+1,.95),240),.86),(.001,cae(.15,210,74,.026),.78),(.002,hp(toma(seco[(i+1)%5],.9,.05,cola=.03),1500),.20)),.08,.3)
def golpe_fuerte(i): return eco(junta(.52,(0,toma(f'{K}Punch_heavy_{i:03d}.ogg',.92,.46,cola=.2),1.),(0,toma(f'{K}Soft_heavy_{i:03d}.ogg',1.1,.4,cola=.2),.72),(0,hp(carne(i,.78),200),.96),(.001,cae(.34,185,46,.034),1.02),(.004,crac(i,.9),.30),(.010,mojado(i,.18),.16)),.14,.42)
def critico(i):
  x=junta(.62,(0,golpe_fuerte(i),.95),(0,toma(f'{K}Punch_heavy_{(i+2)%5:03d}.ogg',.7,.55,cola=.25),.72),(.002,crac(i+2,.82),.62),(.012,crac(i,1.1),.42),(.003,cae(.55,150,34,.05),1.1),(.02,mojado(i+3,.3),.30)); y=np.pad(x,(0,int(.42*SR)))
  for t,g,f in ((.115,.30,1500),(.235,.15,900)): k=int(t*SR); y[k:k+len(x)]+=lp(x,f)[:len(y)-k]*g
  return eco(y,.2,.9,2600)
T_={}
for i in range(5): pon(nom('hit-light',i),golpe_ligero(i),.74,1.35); pon(nom('hit-medium',i),golpe_medio(i),.86,1.5); pon(nom('hit-heavy',i),golpe_fuerte(i),.95,1.75)
for i in range(4):
  pon(nom('kick-light',i),junta(.2,(0,toma(f'{K}Punch_medium_{(i+1)%5:03d}.ogg',1.18,.17,cola=.08),.8),(0,hp(toma(M+f'Slap the Melon {1+i%2}.wav',1.15,.12,cola=.05),300),.75),(0,cae(.1,240,105,.02),.6)),.78,1.4)
  pon(nom('kick-heavy',i),eco(junta(.56,(0,toma(f'{K}Punch_heavy_{(i+1)%5:03d}.ogg',.78,.5,cola=.22),1.),(0,toma(f'{K}Plank_medium_{i:03d}.ogg',.7,.2,cola=.1),.34),(0,hp(toma(M+f'Slap the Melon {1+i%2}.wav',.82,.2,cola=.08),180),.85),(.001,cae(.4,165,40,.04),1.1),(.006,crac(i+1,.8),.22)),.14,.45),.95,1.75)
  pon(nom('bone',i),junta(.34,(0,crac(i,1.),1.),(.018,crac(i+2,1.3),.62),(.045,crac(i+4,.9),.5),(0,cae(.1,230,95,.02),.4)),.84,1.3,90)
  pon(nom('block',i),junta(.24,(0,toma(f'{K}Soft_medium_{i:03d}.ogg',1.35,.14,cola=.06),.9),(0,lp(toma(f'{K}Plate_light_{i:03d}.ogg',1.15,.12,cola=.07),3200),.62),(0,lp(toma(f'{K}Wood_medium_{i:03d}.ogg',.85,.12,cola=.06),1500),.5),(0,cae(.11,205,98,.02),.55),(0,hp(carne(i+2,1.3),900),.20)),.72,1.4)
  pon(nom('swing-light',i),hp(toma(O+['Swish 1.wav','Slash.wav','Swish 4.wav','Classic Swish 2.wav'][i],1.18,.15,cola=.05,um=.06),260),.34,1.)
  pon(nom('swing-heavy',i),junta(.32,(0,toma(O+['Classic Swish 1.wav','Swish 2.wav','Classic Swish 3.wav','Swish 6.wav'][i],.74,.28,cola=.09,um=.06),1.),(.015,lp(toma(O+'Classic Swish 1.wav',.42,.28,cola=.12,um=.06),900),.7)),.5,1.1,60)
for i in range(3):
  pon(nom('crit',i),critico(i),.98,1.95)
  pon(nom('block-heavy',i),eco(junta(.42,(0,toma(f'{K}Plate_heavy_{i:03d}.ogg',.95,.34,cola=.16),.85),(0,toma(f'{K}Soft_heavy_{i:03d}.ogg',1.3,.3,cola=.14),.8),(0,lp(toma(f'{K}Metal_medium_{i:03d}.ogg',.8,.2,cola=.12),2600),.26),(0,cae(.2,170,72,.03),.7)),.10,.35),.84,1.5)
  pon(nom('fall',i),eco(junta(.62,(0,toma(f'{K}Soft_heavy_{i:03d}.ogg',.8,.5,cola=.2),1.),(0,toma(f'{K}Punch_heavy_{(i+3)%5:03d}.ogg',.66,.4,cola=.2),.7),(.004,cae(.42,115,36,.05),.9),(.012,lp(toma(f'{K}Plank_medium_{(i+2)%5:03d}.ogg',.62,.25,cola=.1),1600),.3),(.15,toma(f'{K}Soft_medium_{i:03d}.ogg',.9,.14,cola=.06),.34)),.14,.5),.95,1.6)
for i in range(5): pon(nom('blood',i),junta(.34,(0,mojado(i,.3,1.1),1.),(.015,hp(toma(salpica[i*3%15],1.5,.2,cola=.12),500),.42)),.6,1.2,130)
for i in range(3): pon(nom('gore',i),junta(.95,(0,hp(toma(M+f'Rip and Tear {1+i%2}.wav',[1.,1.15,.85][i],.6,desde=[.0,.45,.08][i],cola=.25),110),1.),(.02,mojado(i,.5,.8),.85),(.03,crac(i+1,.75),.55),(.09,hp(toma(salpica[(i*4+1)%15],.9,.6,cola=.3),220),.55),(.16,mojado(i+4,.4,.9),.45),(0,cae(.25,140,50,.04),.6)),.92,1.5,60)
for i in range(3):
  s=critico(i); pon(nom('sentence-hit',i),eco(junta(1.5,(0,s,1.),(.006,mojado(i*2,.5,.75),.42),(.02,hp(toma(salpica[(i*5+2)%15],.8,.7,cola=.35),200),.34),(0,cae(1.1,110,27,.08,.36),1.05)),.24,1.5,2200),.98,2.)
anillo=lambda n,k,d:toma(n,k,d,cola=d*.7)
for i in range(2):
  pon(nom('perfect-block',i),eco(junta(.9,(0,anillo(f'{K}Bell_heavy_{i:03d}.ogg',2.1,.8),.62),(0,anillo(f'{K}Metal_light_{i:03d}.ogg',1.4,.3),.45),(0,toma(f'{K}Soft_medium_{i:03d}.ogg',1.2,.12,cola=.06),.8),(0,cae(.12,210,95,.02),.5)),.16,.8,6000),.70,1.3)
  pon(nom('parry',i),eco(junta(1.05,(0,anillo(f'{K}Bell_heavy_{i+2:03d}.ogg',1.55,.95),.7),(.002,anillo(f'{K}Metal_medium_{i+1:03d}.ogg',1.2,.4),.5),(0,hp(toma(O+'Slash.wav',.9,.15,cola=.05,um=.06),700),.5),(0,cae(.2,190,66,.03),.72),(0,carne(i,1.),.35)),.2,1.,5200),.82,1.4)
  pon(nom('grab',i),junta(.32,(0,lp(toma(M+f'Slap the Melon {1+i}.wav',.7,.2,cola=.08),2400),.8),(.03,toma(f'{K}Soft_medium_{i+2:03d}.ogg',1.1,.14,cola=.06),.7),(.0,hp(toma(O+'Swish 4.wav',.8,.2,cola=.08,um=.06),400),.4)),.74,1.3)
pon('guard-break',eco(junta(1.2,(0,toma(K+'Plate_heavy_002.ogg',.8,.5,cola=.25),.9),(.0,toma(B+'breaking_02.ogg',.8,.5,cola=.25),.8),(.02,anillo(K+'Glass_heavy_001.ogg',.7,.6),.34),(0,golpe_fuerte(3),.8),(.0,cae(.6,150,34,.05),1.)),.22,1.2,3500),.96,1.8)
pon('wall',eco(junta(1.4,(0,golpe_fuerte(1),.9),(0,toma(B+'rock_breaking_01.ogg',.75,1.1,cola=.5),.75),(0,cae(.7,120,30,.06),1.05),(.05,toma(B+'rock_falling_03.ogg',.9,.9,cola=.4),.35)),.2,1.3,3000),.98,1.8)
pon('counter',eco(junta(.7,(0,golpe_fuerte(2),1.),(0,crac(0,1.1),.6),(0,anillo(K+'Metal_heavy_001.ogg',.9,.4),.22),(0,cae(.5,165,38,.04),1.)),.16,.7),.97,1.85)
b=critico(1); pon('ko-impact',eco(junta(2.6,(0,b,1.),(0,toma('25-CC0-bang-sfx/cannon_03.ogg',.62,1.6,cola=.8),.62),(0,cae(2.,95,24,.12,.34),1.25),(.03,crac(2,.7),.4),(.05,mojado(5,.5,.7),.3)),.34,2.4,1800),.98,2.1)
if __name__=='__main__':
  subprocess.run(['node',f'{RAIZ}/scripts/golpes.mjs'],check=True); print(len(HECHO),'hechos')
  for n,y in HECHO.items():
    p=np.abs(np.fft.rfft(y))**2; w=np.fft.rfftfreq(len(y),1/SR); e=np.sqrt(np.convolve(y**2,np.ones(882)/882,'same')); print(f'{n:16s} {len(y)/SR:.2f}s fuerza {20*np.log10(e.max()):6.1f} dB  centro {(p*w).sum()/p.sum():5.0f} Hz  <120Hz {p[w<120].sum()/p.sum()*100:3.0f}%  >2k {p[w>2000].sum()/p.sum()*100:3.0f}%')
