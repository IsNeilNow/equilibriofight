"""Los gritos de la pelea: garganta de personas de verdad y, detrás, su animal de verdad. Nada sintetizado.
Cada luchador tiene sus actores, su tamaño de garganta (la cinta se frena o se acelera hasta su tono) y su bestia, que sigue la fuerza de la
voz humana. De cada grito se arman varias mezclas y gana la que un reconocedor de sonidos (CED) oye más como grito, rugido o quejido.
  FUENTES=<carpeta con los repositorios de sonidos> CED=<sherpa-onnx-ced-small> python3 scripts/sonido/gritos.py <salida> [luchador…]
Quién grabó cada fuente y con qué licencia: CREDITOS.md, aquí al lado."""
import sys,os,glob,itertools,json,subprocess,hashlib,numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import butter,sosfilt,fftconvolve
import librosa
SR=44100; FU=os.environ.get('FUENTES','/home/claude'); CED=os.environ.get('CED','')
A=f'{FU}/anyrpg/anyrpgcore/Assets/AnyRPG/Core/Content/Audio/Sounds/SoundEffects/Voice'; W=f'{FU}/lavenderdotpet/cc0-public-domain-sounds/warfork-cc0/sounds/players'; Z=f'{FU}/arianne/stendhal/data/sounds'; L=f'{Z}/lossless_sources'; N=f'{FU}/antummt/mod-sounds/sounds'; H=f'{FU}/lavenderdotpet/cc0-public-domain-sounds'
bp=lambda x,a,b,o=2:sosfilt(butter(o,[a,min(b,SR*.49)],'bandpass',fs=SR,output='sos'),x); lp=lambda x,f,o=2:sosfilt(butter(o,f,'lowpass',fs=SR,output='sos'),x); hp=lambda x,f,o=2:sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x); pico=lambda x:x/max(1e-6,np.abs(x).max())
MEM={}
def lee(f,a=0.,b=None):
  """Un trozo de una grabación, sin silencio en las orillas."""
  k=(f,a,b)
  if k not in MEM:
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True); assert p.returncode==0,(f,p.stderr[:200]); x=np.frombuffer(p.stdout,np.float32).astype(np.float64); x=x[int(a*SR):None if b is None else int(b*SR)]; x=hp(x,60); e=np.sqrt(np.maximum(lp(x**2,40,1),0)); i=np.nonzero(e>e.max()*.02)[0]; x=x[max(0,i[0]-400):i[-1]+2600]; m=min(len(x)//4,900); x[:200]*=np.linspace(0,1,200); x[-m:]*=np.linspace(1,0,m); MEM[k]=pico(x)
  return MEM[k].copy()
cinta=lambda x,r:librosa.resample(np.float32(x),orig_sr=SR,target_sr=SR/r,res_type='soxr_hq').astype(np.float64) if abs(r-1)>.003 else x
def tono(x):
  p=parselmouth.Sound(x,SR).to_pitch_ac(time_step=.01,pitch_floor=70,pitch_ceiling=1100).selected_array['frequency']; v=p[p>0]; return float(np.median(v)) if len(v)>5 else 0.
def a_tono(x,hz,lim=(.60,1.45)):
  """La misma persona con otra garganta: hasta el tono del personaje."""
  f=tono(x); return cinta(x,float(np.clip(hz/f,*lim)) if f else 1.)
def alarga(x,k,hz):
  if abs(k-1)<.04: return x
  s=parselmouth.Sound(x,SR); return call(s,'Lengthen (overlap-add)',max(60,hz*.5),min(1200,hz*2.6),float(k)).values[0]
def curva(x,pts):
  """Dibuja a mano el tirón de la garganta: pts=[(momento 0–1, semitonos)…]."""
  s=parselmouth.Sound(x,SR); m=call(s,'To Manipulation',.01,70,1100); p=call(m,'Extract pitch tier'); n=int(call(p,'Get number of points'))
  if n<3: return x
  T=[call(p,'Get time from index',i+1) for i in range(n)]; V=[call(p,'Get value at index',i+1) for i in range(n)]; q=call('Create PitchTier','q',0,s.duration); a,b=T[0],T[-1]; k=np.array(pts,float); [call(q,'Add point',t,float(np.clip(v*2**(np.interp((t-a)/max(b-a,1e-3),k[:,0],k[:,1])/12),70,1090))) for t,v in zip(T,V)]; call([m,q],'Replace pitch tier'); return call(m,'Get resynthesis (overlap-add)').values[0]
env=lambda x,f=22:np.sqrt(np.maximum(lp(x**2,f,1),0))
def sigue(b,x,w):
  """La bestia ruge con la fuerza de la voz: aparece con ella y se va un poco después."""
  n=len(x)+int(.12*SR); b=b[:n] if len(b)>=n else np.pad(b,(0,n-len(b))); e=env(np.pad(x,(0,n-len(x))),9); e/=max(e.max(),1e-6); b=b/max(1e-6,np.sqrt((b[np.abs(b)>.05]**2).mean() if (np.abs(b)>.05).any() else 1))*.30; m=int(.10*SR); b=b*(e**.6); b[-m:]*=np.linspace(1,0,m); return np.pad(x,(0,n-len(x)))+b*w
def sala(x,seg,mez):
  r=np.random.default_rng(5); n=int(seg*SR); t=np.arange(n)/SR; c=lp(r.normal(0,1,n),4200)*np.exp(-t*6.9/seg); c[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR)); c/=np.sqrt((c**2).sum()); x=np.pad(x,(0,int(seg*.6*SR))); return x+fftconvolve(x,c)[:len(x)]*mez
def fuerza(x,q=1.):
  """Garganta abierta y micrófono cerca: presencia y un apretón."""
  x=pico(x); x=pico(x+q*.35*bp(x,1200,3800)); return np.tanh(x*(1+.7*q))/np.tanh(1+.7*q)
def pecho(x,q): return x+q*lp(x,240)
def sale(x,f,rms):
  x=np.asarray(x,float); e=np.abs(x)>np.abs(x).max()*.08; x=x*rms/max(1e-5,np.sqrt((x[e]**2).mean())); x=np.tanh(x*1.05)/1.05; m=min(len(x)//3,int(.07*SR)); x[-m:]*=np.linspace(1,0,m)**1.3; x[:120]*=np.linspace(0,1,120); os.makedirs(os.path.dirname(f),exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k',f],input=np.float32(x).tobytes(),check=True); return len(x)/SR
# ================================================================= EL JURADO
BIEN=dict(Shout=1.4,Yell=1.4,Screaming=1.1,Roar=1.,Growling=1.,Grunt=.8,Groan=.8,Gasp=.4,Howl=.7,Bark=.5,Caw=.6,Crow=.5,Neigh=.6,Frog=.5,Croak=.5,Animal=.25,Laughter=.5,Snicker=.4,Whoop=.4,Sigh=.2); MAL=dict(Music=1.,Synthesizer=1.2,Theremin=1.2,Vehicle=1.,Car=.8,Engine=1.,Burping=.8,Fart=1.2,Didgeridoo=1.,Echo=.4,Oink=.9,Quack=.9,Duck=.8,Beatboxing=.8,Mosquito=1.,Cough=.6,Speech=.5,Snoring=.5,Chainsaw=1.,Zipper=.8)
MAL['Speech synthesizer']=1.2; MAL['Effects unit']=1.; MAL['Sound effect']=.35
OI=None
def oye(x):
  global OI
  if OI is None:
    import sherpa_onnx as S; OI=S.AudioTagging(S.AudioTaggingConfig(model=S.AudioTaggingModelConfig(ced=f'{CED}/model.int8.onnx',num_threads=1),labels=f'{CED}/class_labels_indices.csv',top_k=12)) if CED else False
  if not OI: return 0.,[]
  y=librosa.resample(np.float32(pico(x))*.8,orig_sr=SR,target_sr=16000); y=np.pad(y,(0,max(0,16000-len(y)))); s=OI.create_stream(); s.accept_waveform(16000,y); q=[(e.name,float(e.prob)) for e in OI.compute(s)]
  peso=lambda T,n:max([w for k,w in T.items() if n==k or n.split(',')[0]==k or n.split(' ')[0]==k] or [0.]); return sum(p*peso(BIEN,n)-p*peso(MAL,n) for n,p in q),q
USOS={}
def gana(mezclas,quien,manda=.16):
  """`mezclas` = [(claves de lo que lleva, onda)…]: la que mejor grita y menos se parece a lo que ya usó alguien más."""
  mejor=None
  for claves,x in mezclas:
    p,q=oye(x); p-=manda*sum(USOS.get(k,0) for k in claves)
    if mejor is None or p>mejor[0]: mejor=(p,claves,x,q)
  for k in mejor[1]: USOS[k]=USOS.get(k,0)+1
  return mejor
# ================================================================= EL REPARTO
M=lambda *n:[f'{A}/Male/Male{k}.wav' for k in n]; Fe=lambda *n:[f'{A}/Female/Female{k}.wav' for k in n]; Wm=lambda *n:[f'{W}/male/{k}.ogg' for k in n]; Wf=lambda *n:[f'{W}/female/{k}.ogg' for k in n]
# personas: golpe corto, quejido, grito largo, caída. Un «¡nooo!» es de quien pierde, no de quien ataca; y nada con palabras en inglés (lo revisa Whisper)
HOMBRE=dict(golpe=M(*[f'DefaultAttack{i}' for i in range(1,8)],'HeroAttack02','HeroAttack03','KnightAttack02','DefaultJump1','DefaultJump2','WizardAggro01','DefaultDamage3','DefaultDamage4')+Wm('jump_1','jump_2','dash_1','dash_2')+[f'{L}/cyclops-yell-01.flac',f'{L}/cyclops-grunt-01.flac'],
 dolor=M(*[f'DefaultDamage{i}' for i in(1,2,5,6)],'DefaultDamageOuch','DefaultDeath4','TownspersonAggro02','TownspersonDeath01','WizardAggro01')+Wm('pain25','pain50','pain75','pain100','death'),
 grito=M('DefaultDeath3','DefaultDeath2','WizardVictory01','HeroAttack02','KnightAttack02','DefaultDeath5','TownspersonAggro02')+Wm('falldeath')+[f'{L}/cyclops-scream-01.flac',f'{L}/ogre-yell-01.flac'],
 caida=M('DefaultDeath2','DefaultDeath3','DefaultDeath5','PikemanDeath01','GuardDeath01','TownspersonDeath01','DefaultDamage1')+Wm('falldeath','death'),
 risa=[f'{L}/cyclops-laugh-01.flac',f'{L}/laugh-evil-04.flac',f'{Z}/laugh-evil-02.ogg',f'{A}/Male/MaleKnightVictory01.wav'])
MUJER=dict(golpe=Fe(*[f'{v}Attack{i}' for v in('High','Medium','Low') for i in(1,2,3)],*[f'{v}Jump{i}' for v in('High','Medium','Low') for i in(1,2,3)])+Wf('jump_1','jump_2','dash_1','dash_2','pain75'),
 dolor=Fe(*[f'{v}Damaged{i}' for v in('High','Medium','Low') for i in(1,2,3)])+Wf('pain25','pain50','pain75','pain100','fall_2','death'),
 grito=Wf('falldeath')+[(f'{Z}/scream-fem-2.ogg',0.,1.35),(f'{Z}/scream-fem-2.ogg',.5,2.0)]+Fe('LowAttack3','HighAttack3','MediumAttack2')+Wf('pain100'),
 caida=Wf('falldeath','death','pain100')+Fe('MediumDamaged3','LowDamaged3')+[(f'{Z}/scream-fem-2.ogg',.3,2.4),(f'{Z}/scream-fem-2.ogg',.9,2.5)],
 risa=[f'{Z}/giggle-female-01.ogg',f'{Z}/giggle-female-02.ogg'])
# quién es: gente, tono en Hz al gritar, cuánto pesa su bestia, pecho; bestia corta (golpe y mirada) y bestia larga (rugido), con la velocidad a la que se oye
R=dict(
 gato=dict(g=MUJER,hz=455,w=.55,p=.1,corta=[(f'{N}/sounds_leopard_snarl_02.ogg',1.35),(f'{N}/sounds_leopard_roar_02.ogg',1.4),(f'{L}/vampirette_hiss-01.flac',.8)],larga=[(f'{N}/sounds_leopard_roar_01.ogg',1.4),(f'{N}/sounds_leopard_roar_03.ogg',1.45),(f'{L}/tiger-snarl-02.flac',1.5)]),
 caballo=dict(g=MUJER,hz=425,w=.55,p=.15,corta=[(f'{L}/horse-snort-01.flac',1.),(f'{N}/sounds_horse_snort_01.ogg',1.),(f'{N}/sounds_horse_snort_02.ogg',1.)],larga=[(f'{L}/horse-whinny-01.flac',1.),(f'{N}/sounds_horse_neigh_02.ogg',1.05),(f'{N}/sounds_horse_neigh_01.ogg',.95)]),
 ajolote=dict(g=MUJER,hz=520,w=.32,p=.05,corta=[(f'{L}/naga_hiss-01.flac',.7),(f'{N}/sounds_sea_lion_02.ogg',1.5)],larga=[(f'{N}/sounds_sea_lion_01.ogg',1.6),(f'{N}/sounds_whale.ogg',1.5),(f'{L}/lion-roar-02.flac',1.6)]),
 perro=dict(g=HOMBRE,hz=300,w=.65,p=.15,corta=[(f'{Z}/dog-snarl-1.ogg',1.),(f'{Z}/dog-angry-low-1.ogg',1.),(f'{L}/werewolf_growl-02.flac',1.)],larga=[(f'{Z}/dog-angry-low-1.ogg',1.05),(f'{L}/werewolf_snarl-01.flac',1.),(f'{L}/wolf-growl-01.flac',.9),((f'{L}/wolf-howl-02.flac',.2,2.6),1.)]),
 cuervo=dict(g=HOMBRE,hz=245,w=.60,p=.1,corta=[((f'{L}/bird-raven-01.flac',0.,1.2),.72),((f'{L}/bird-crow-02.flac',0.,1.2),.66)],larga=[(f'{L}/bird-raven-01.flac',.85),(f'{L}/bird-crow-01.flac',.80),(f'{L}/bird-crow-02.flac',.9),(f'{N}/sounds_vulture.ogg',.8)]),
 panda=dict(g=HOMBRE,hz=205,w=.75,p=.35,corta=[(f'{L}/bear-02.flac',.8),(f'{L}/grunt-large-1.flac',.95)],larga=[(f'{L}/bear-01.flac',.78),(f'{L}/bear-02.flac',.72),(f'{L}/lion-roar-02.flac',.9)]),
 oso=dict(g=HOMBRE,hz=185,w=.95,p=.45,corta=[(f'{L}/bear-02.flac',.9),(f'{L}/growl-large-3.flac',.85),(f'{L}/bear-03.flac',1.)],larga=[(f'{L}/roar-large-1.flac',.8),(f'{L}/bear-01.flac',.88),(f'{Z}/lion-roar-01.ogg',.8),(f'{L}/roar-dragon-2.flac',1.)]),
 mono=dict(g=HOMBRE,hz=390,w=.60,p=.05,corta=[(f'{N}/sounds_gorilla_grunt.ogg',1.2),(f'{L}/monkey-1.flac',1.)],larga=[(f'{N}/sounds_gorilla_roar.ogg',1.2),(f'{L}/monkey-1.flac',.9),(f'{L}/monkey-3.flac',1.)]),
 tigre=dict(g=HOMBRE,hz=235,w=.90,p=.2,corta=[(f'{L}/tiger-snarl-04.flac',1.),(f'{L}/tiger-snarl-02.flac',1.)],larga=[(f'{L}/tiger-snarl-02.flac',1.05),(f'{L}/tiger-roar-02.flac',1.),(f'{Z}/lion-roar-01.ogg',1.05)]),
 rana=dict(g=HOMBRE,hz=180,w=.60,p=.45,corta=[(f'{Z}/mutant-frog-1.ogg',.8),(f'{N}/sounds_frog.ogg',.55)],larga=[(f'{L}/troll-growl-01.flac',.75),(f'{L}/ogre-yell-01.flac',.85),(f'{N}/sounds_sea_lion_03.ogg',.9)]),
 pulpo=dict(g=HOMBRE,hz=150,w=.85,p=.5,corta=[(f'{Z}/alligator-1.ogg',.9),(f'{L}/ogre-groan-01.flac',1.)],larga=[(f'{L}/lion-roar-02.flac',.7),(f'{N}/sounds_whale.ogg',.75),(f'{Z}/alligator-1.ogg',.8),(f'{L}/roar-dragon-1.flac',.7)]))
abre=lambda q:lee(*q) if isinstance(q,tuple) else lee(q)
clave=lambda q:os.path.basename(q[0] if isinstance(q,tuple) else q)
def revuelve(L,n,sem): r=np.random.default_rng(sem); return [L[i] for i in r.permutation(len(L))[:n]]
def luchador(n,d):
  c=R[n]; G=c['g']; hz,w=c['hz'],c['w']; sem=int(hashlib.md5(n.encode()).hexdigest()[:6],16); tot=0; INF=[]
  def hecho(nombre,mez,rms,cola=.05,manda=.16):
    nonlocal tot; p,k,x,q=gana(mez,n,manda); s=sale(sala(x,.38,cola),f'{d}/{n}-{nombre}.mp3',rms); tot+=s; INF.append(f"{nombre} {p:.2f} {s:.1f}s {'+'.join(k)[:60]} {' '.join(f'{a[:12]}:{b:.2f}' for a,b in q[:3])}"); print(n,INF[-1],flush=True)
  bestia=lambda L_:[(clave(q),cinta(abre(q),v)) for q,v in L_]
  corta,larga=bestia(c['corta']),bestia(c['larga'])
  # golpes: solo la persona, con un soplo de su animal en los fuertes
  P=[(clave(q),pecho(a_tono(abre(q),hz*1.02),c['p'])) for q in G['golpe']]; P=[(k,x[:int(.72*SR)]) for k,x in P if .14<len(x)/SR<1.2]
  usadas=set()
  for i in range(1,5):
    op=[(k,x) for k,x in revuelve(P,len(P),sem+i) if k not in usadas][:7]; antes=dict(USOS); hecho(f'ataque-{i+5}',[((k,),fuerza(sigue(corta[(i+j)%len(corta)][1],x,w*.30) if i%2 else x,.7)) for j,(k,x) in enumerate(op)],.17,.035); usadas|={k for k in USOS if USOS[k]!=antes.get(k,0)}
  # quejidos
  D=[(clave(q),pecho(a_tono(abre(q),hz*1.06),c['p']*.8)) for q in G['dolor']]; usadas=set()
  for i in range(1,5):
    op=[(k,x) for k,x in revuelve(D,len(D),sem+20+i) if k not in usadas][:6]; antes=dict(USOS); hecho(f'dolor-{i}',[((k,),fuerza(curva(x,[(0,1.2),(.3,.4),(1,-2.2)]),.5)) for k,x in op],.16,.04); usadas|={k for k in USOS if USOS[k]!=antes.get(k,0)}
  # el grito largo: quién, cuánto dura y qué bestia, según por qué grita
  Y=[(clave(q),a_tono(abre(q),hz*1.12)) for q in G['grito']]
  def rugido(dur,peso,pts,cual,sube=0.):
    o=[]
    for j,(k,x) in enumerate(revuelve(Y,8,sem+cual)*2):
      # la segunda vuelta grita distinto: más corto, más arriba y con otra bestia
      v=j>=8; f=tono(x) or hz; pt=[(a,b*(1.35 if v else 1.)+(.8 if v else 0.)) for a,b in pts]; y=curva(alarga(x[:int(2.1*SR)],float(np.clip(dur*(.82 if v else 1.)*SR/min(len(x),2.1*SR),.7,2.1)),f),pt); y=y[:int(dur*1.25*SR)]; m=int(.12*SR); y[-m:]*=np.linspace(1,0,m); y=pecho(y,c['p']); b=larga[(j+j//8+cual)%len(larga)]; bb=b[1] if len(b[1])>=len(y)*.8 else alarga(b[1],float(np.clip(len(y)/len(b[1]),1.,1.9)),160); o.append(((k,b[0]),fuerza(sigue(bb,y,w*peso))))
    return o
  hecho('cara-grito-super',rugido(1.05,.9,[(0,-2.),(.12,1.5),(.55,1.),(1,-3.)],1),.20,.06,.05)
  hecho('cara-grito-ult',rugido(1.85,1.35,[(0,-3.),(.18,.8),(.6,2.2),(1,-2.)],2),.215,.10,.05)
  # el oculto empieza por lo bajo, con un gruñido o una risa, y revienta
  o=[]
  for j,(k,x) in enumerate(rugido(1.15,1.15,[(0,-1.),(.10,2.6),(.7,2.),(1,-4.)],3)):
    r=G['risa'][j%len(G['risa'])]; pre=a_tono(abre(r),hz*.80)[:int(.60*SR)] if j%2 else sigue(corta[j%len(corta)][1],np.concatenate([np.linspace(.2,1,int(.52*SR))*.02]),w*1.2); pre=pico(pre)*np.linspace(.35,.75,len(pre)); m=int(.06*SR); y=np.zeros(len(pre)+len(x)-m); y[:len(pre)]+=pre; y[len(pre)-m:]+=x; o.append((k+(clave(r),) if j%2 else k,y))
  hecho('cara-grito-oculto',o,.205,.12,.05)
  hecho('cara-grito-fatality',rugido(1.35,1.2,[(0,1.),(.15,2.),(.5,-.5),(1,-5.)],4),.21,.08,.05)
  # la mirada: respiración y gruñido entre dientes, todavía sin abrir la boca
  ya=''
  for i in(1,2):
    o=[]
    for j,(k,b) in enumerate(q for q in corta+larga if q[0]!=ya):
      t=np.linspace(0,1,int(.95*SR)); g=(np.minimum(t/.35,1)**1.4)*np.clip((1-t)/.25,0,1); bb=b if len(b)>=len(t) else alarga(b,min(1.9,len(t)/len(b)),150); bb=bb[:len(t)]; bb=np.pad(bb,(0,len(t)-len(bb))); y=lp(pico(cinta(bb,.86)[:len(t)] if len(cinta(bb,.86))>=len(t) else bb),2600 if n not in('gato','ajolote') else 5200)*g; o.append(((k,),y))
    antes=dict(USOS); hecho(f'cara-mirada-{i}',o,.12,.05); ya=next(k for k in USOS if USOS[k]!=antes.get(k,0))
  # a quien le toca
  C_=[(clave(q),a_tono(abre(q),hz*1.18)) for q in G['caida']]+[(clave(q),a_tono(abre(q),hz*1.15)) for q in G['dolor'] if len(abre(q))>SR*.45]
  for i in range(1,4): hecho(f'cara-dolor-{i}',[((k,),fuerza(curva(alarga(x[:int(1.6*SR)],float(np.clip((.80+.16*i)*SR/min(len(x),1.6*SR),.7,1.9)),tono(x) or hz),[(0,2.4),(.25,1.),(.6,-1.5),(1,-4.5)]),.6)) for k,x in revuelve(C_,7,sem+40+i)],.18,.07)
  hecho('ko',[((k,),fuerza(curva(alarga(x[:int(1.9*SR)],float(np.clip(1.55*SR/min(len(x),1.9*SR),.8,1.8)),tono(x) or hz)[:int(2.*SR)],[(0,2.),(.2,2.6),(.55,0.),(1,-7.)]),.6)) for k,x in revuelve(C_,8,sem+60)],.19,.12)
  return tot,INF
if __name__=='__main__':
  d=f'{sys.argv[1]}/voces/pelea'; t=0
  for n in sys.argv[2:] or list(R): s,_=luchador(n,d); t+=s
  print('gritos:',round(t),'s'); json.dump(USOS,open('/tmp/usos.json','w'))
