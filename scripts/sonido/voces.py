"""Graba todas las voces del juego con Supertonic 3 (voz neuronal abierta, sin conexión), dirigidas como en un doblaje: cada línea se
dice entera varias veces y se queda la toma más natural según el jurado de oido.py. La voz no se deforma: la garganta más grande o más
chica se logra como en una cinta, grabando a otra velocidad. Sin eco falso ni raspado: lo medido es lo que se oye.
  ST3=<carpeta del modelo> OIDO=<whisper-base de sherpa-onnx> NISQA=<repositorio NISQA> python3 scripts/sonido/voces.py <salida> [pelea|gato|alianza|…]
Las líneas ya grabadas no se repiten. Después: python3 scripts/sonido/empaca.py <salida>"""
import sys,os,re,glob,json,subprocess,time,hashlib,numpy as np, parselmouth, pyworld as pw
from parselmouth.praat import call
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
import librosa
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ); import motorvoz as MV, oido
SR=MV.SR; RA=os.path.join(AQ,'..','..'); GUI=f'{RA}/src/features/story/guiones'; PASOS=int(os.environ.get('PASOS','8')); TOMAS=int(os.environ.get('TOMAS','4'))
# ================================================================= REPARTO: mezcla de voces (0–4 de mujer, 5–9 de hombre), garganta (<1 más grande), tono en semitonos, ritmo, trato y cuánto canta al hablar
C=dict(
 gato=(((4,.70),(0,.30)),1.0,-.2,1.03,'',.85), caballo=(((0,.7),(2,.3)),.97,-.4,1.11,'',1.05), ajolote=(((3,.62),(2,.38)),1.04,.4,1.11,'',1.35),
 perro=(((5,.75),(8,.25)),.99,.1,1.15,'ronco',1.25), oso=(((9,.62),(6,.38)),.90,-.9,.95,'pecho',.95), rana=(((9,.80),(7,.20)),.885,-.8,.97,'pecho',.9),
 mono=(((5,.8),(9,.2)),1.08,1.6,1.17,'',1.4), cuervo=(((7,.5),(5,.5)),.97,-.3,.98,'aire',.8), panda=(((8,.55),(9,.45)),.92,-1.0,.94,'pecho',1.05),
 tigre=(((5,.5),(9,.5)),.96,.2,.98,'',1.1), pulpo=(((6,.62),(9,.38)),.86,-1.7,.91,'abismo',.9),
 narra=(((9,.75),(5,.25)),.96,-.3,1.0,'cuenta',1.0), anuncio=(((5,.6),(7,.4)),.94,-.6,1.0,'ring',1.3), soo=(((4,.75),(0,.25)),.95,-1.3,.93,'lejos',.9),
 nina=(((3,.65),(2,.35)),1.16,3.0,1.06,'',1.3), ninaeco=(((3,.6),(2,.4)),1.14,2.6,.94,'tinta',.9), mali=(((3,.75),(0,.25)),1.11,1.8,1.06,'',1.25), nino=(((3,.8),(2,.2)),1.19,2.2,1.08,'',1.3),
 abuela=(((4,.8),(2,.2)),.94,-1.9,.88,'vieja',1.1), senor=(((8,.6),(9,.4)),.95,-1.2,.98,'lejos',1.05), juez=(((8,.6),(5,.4)),.98,0.,1.04,'lejos',1.0), sinojos=(((6,.7),(9,.3)),.89,-1.5,.92,'tinta',.8),
 publico=(((5,.6),(8,.4)),1.0,.6,1.12,'gente',1.3), madre=(((0,.6),(4,.4)),.975,-.4,1.0,'lejos',1.05), cangrejo=(((8,.75),(5,.25)),1.22,4.5,1.10,'',1.4), eco=(((6,.5),(5,.5)),.95,-.8,1.0,'tinta',1.0), radio=(((7,.6),(8,.4)),1.0,-.2,1.06,'radio',.8), vieja=(((4,.6),(1,.4)),.96,-1.2,.95,'lejos',1.1), ume=(((0,.5),(3,.5)),1.03,.7,1.05,'',1.2), maliad=(((3,.55),(0,.45)),1.02,.5,1.06,'',1.25), brunag=(((2,.5),(4,.5)),1.0,-.2,1.0,'',1.1), rata=(((5,.6),(8,.4)),1.10,2.2,1.20,'',1.4), mama=(((2,.6),(4,.4)),.97,-.9,1.04,'',1.25), naran=(((1,.6),(3,.4)),1.03,.4,1.05,'',1.1), kla=(((8,.5),(7,.5)),1.0,.2,.93,'aire',.95), jefe=(((9,.5),(6,.5)),1.03,-.4,1.02,'ronco',1.1), cobra=(((5,.5),(6,.5)),.91,-1.1,.98,'ronco',1.0), nilo=(((8,.6),(5,.4)),1.02,.6,1.04,'',1.1), pulgav=(((5,.55),(7,.45)),1.06,1.2,1.13,'',1.25), cabo=(((7,.6),(5,.4)),1.03,.8,1.06,'',1.15), grande=(((9,.6),(5,.4)),.94,-.4,1.02,'pecho',1.2), alumna=(((1,.6),(2,.4)),1.06,1.0,1.05,'',1.2), viejo=(((8,.7),(6,.3)),.99,-.6,.88,'vieja',1.1), hwan=(((9,.5),(8,.5)),1.02,.2,.90,'vieja',1.15), joven=(((5,.5),(7,.5)),1.05,1.0,1.08,'lejos',1.2))
LEJOS=1.28      # cuánto se aparta cada voz del promedio: así no se parecen entre sí
FUERA={'Maestra Soo':'soo','Xóchitl':'nina','Ume':'ume','Mali':'maliad','Voz de Mali':'ninaeco','Voz del fondo':'sinojos','Nadie':'sinojos','Voz entre la hierba':'tigre','Mestre Tainha':'senor','Juez':'juez','Hombre sin ojos':'sinojos','Público':'publico','La madre':'madre','El abuelo':'senor','Una niña en el barco':'nina','Un chamaco':'nino','Primera academia':'juez','Segunda academia':'madre','Tercera academia':'senor','Su hermanito':'nino','La abuela':'abuela','Anunciador':'anuncio','Un cangrejo':'cangrejo',
 # versión 3: orígenes, finales y torres
 'Bruna':'brunag','Eva':'madre','Don Elías':'senor','El oyakata':'viejo','El abad':'hwan','El maestro Isao':'viejo','Un maestro de la isla':'senor','Kla':'cuervo','Pulga':'nino','Maestro Andre':'pulpo','Radio':'radio','La número doce':'madre','Quien se quedó':'eco',
 'Un libro':'soo','El vestido':'madre','El espejo':'eco','La tetera':'vieja','Un reloj':'cangrejo','Un letrero':'anuncio','La puerta':'eco','Voz de la torre':'eco','Voz de la escalera':'eco','La nieve':'eco','Una nube':'nina','El encargado':'senor','Una Lucy de la escalera':'gato','Un abuelo cuervo':'senor','Una tía cuervo':'vieja',
 'Una vocecita':'nino','Una niña de la calle':'nina','Un acomodador':'joven','La vendedora':'vieja','Doña Lucha':'vieja','La señora':'vieja','Una señora':'vieja','Alguien':'joven','Alguien más':'madre','Un deudor':'joven','El panadero tigre':'senor','La maestra tigre':'madre','El de las sandías':'joven','El grandulón':'oso','Uno de lentes':'joven','El cangrejo':'cangrejo',
 # versión 3.1: vecinos con voz propia
 'Don Hwan':'hwan','Doña Bori':'vieja','El de las apuestas':'rata','El primero que salió':'viejo','La madre de Bayu':'madre','Las hermanas Prado':'vieja','El panadero':'joven'}
# ================================================================= DIRECCIÓN: ritmo, semitonos, cuánto exagera la entonación, fuerza, pausa entre frases, aire, temblor, grito, y qué tan viva se busca la toma
A=dict(normal=(1.,0.,1.12,1.,.24,0.,0.,0.,.7), grita=(1.06,2.2,1.22,1.35,.14,0.,0.,1.,1.), triste=(.88,-.5,.92,.74,.52,.30,.20,0.,.5), rie=(1.05,.9,1.32,1.05,.18,.05,0.,0.,1.), enojo=(1.07,.5,1.22,1.22,.18,0.,0.,.55,1.),
 risa=(1.05,1.1,1.35,1.08,.20,.06,0.,0.,1.), alegre=(1.07,.9,1.34,1.08,.17,0.,0.,.1,1.), llora=(.84,.5,1.12,.72,.55,.42,.62,0.,.8), sorpresa=(1.10,1.5,1.42,1.10,.16,.10,0.,.15,1.), miedo=(1.12,1.1,1.18,.86,.20,.40,.42,0.,.9),
 picaro=(.96,.2,1.32,.96,.40,.06,0.,0.,1.), duda=(.95,.3,1.22,.94,.38,.05,0.,0.,.9), pena=(.91,.1,1.02,.78,.42,.24,.12,0.,.6), amor=(.87,-.3,1.06,.80,.44,.34,.05,0.,.7), harto=(.93,-.5,1.02,.94,.46,.12,0.,0.,.5),
 orgullo=(.95,-.2,1.24,1.12,.34,0.,0.,.18,1.), serio=(.95,-.5,.94,1.,.36,0.,0.,0.,.4), calma=(.93,-.3,.98,.92,.42,.08,0.,0.,.5)); A['grito']=A['grita']
# cómo se dice lo que el sintetizador leería mal; z y c suaves suenan a s, como en México
DI=[(r'\bNeil\b','Nil'),(r'\bRyder\b','Ráider'),(r'\bZac\b','Sak'),(r'\bMarc\b','Mark'),(r'\bTatti\b','Tati'),(r'\bLucy\b','Lusi'),(r'\bXóchitl\b','Sóchitl'),(r'\bXochimilco\b','Sochimilco'),(r'\bVIPER\b|\bViper\b','Váiper'),(r'\bHakkeyoi\b','Jakeyói'),(r'\bhakkeyoi\b','jakeyói'),(r'\bdojang\b','doyáng'),(r'\bDojang\b','Doyáng'),(r'\bNarabam\b','Narabám'),(r'\bHarimau\b','Jarimáo'),(r'\bgang-in-ham\b','gan in jam'),(r'\bshiko\b','shíko'),(r'\bK\.O\.','nocáut'),(r'[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]+',''),(r'[«»"“”]',''),(r'\s*\([^)]*\)','')]
def limpia(t):
  t=re.sub(r'\b[A-ZÁÉÍÓÚÑÜ]{2,}(?:-[A-ZÁÉÍÓÚÑÜ]+)*\b',lambda m:m[0] if m[0]=='VIPER' else m[0].lower(),t); t=re.sub(r'^([¡¿]*)([a-záéíóúñ])',lambda m:m[1]+m[2].upper(),t)
  for a,b in DI: t=re.sub(a,b,t)
  t=re.sub(r'^[\s.…]+','',t); return re.sub(r'\s+',' ',t).strip()
def seseo(t):
  for a,b in((r'c(?=[eéií])','s'),(r'C(?=[eéií])','S'),(r'z','s'),(r'Z','S')): t=re.sub(a,b,t)
  return t
# ================================================================= TRATAMIENTO
bp=lambda x,a,b,o=2:sosfilt(butter(o,[a,min(b,SR*.49)],'bandpass',fs=SR,output='sos'),x); lp=lambda x,f,o=2:sosfilt(butter(o,f,'lowpass',fs=SR,output='sos'),x); hp=lambda x,f,o=2:sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x)
pico=lambda x:x/max(1e-6,np.abs(x).max())
def cinta(x,r):
  """La misma toma más grave (r<1) o más aguda (r>1), como una cinta a otra velocidad: cambian juntos el tono y el tamaño de la garganta."""
  return librosa.resample(np.float32(x),orig_sr=SR,target_sr=SR/r,res_type='soxr_hq') if abs(r-1)>.002 else x
def garganta(voz,semi=0.):
  """Cuánto se frena o se acelera la cinta para ese personaje."""
  _,g,s,*_=C[voz]; return g**.6*2**((s*.4+semi)/12)
def sala(x,seg,mez,brillo=4200,sem=1):
  """Un cuarto de verdad: primero los rebotes de las paredes, después la cola, cada vez más opaca."""
  r=np.random.default_rng(sem); n=int(seg*SR); t=np.arange(n)/SR; c=lp(r.normal(0,1,n),brillo)*np.exp(-t*6.9/seg); c[:int(.03*SR)]*=np.linspace(0,1,int(.03*SR))**2; c/=np.sqrt((c**2).sum()); e=np.zeros(n)
  for i in range(7): e[int((.006+.034*r.random())*SR)%n]+=(.75**i)*r.choice([-1,1])
  ir=c*.8+lp(e,brillo*1.3)*.6; x=np.pad(x,(0,int(seg*.6*SR))); return x+fftconvolve(x,ir)[:len(x)]*mez
def talla(x,garg,semi,canto):
  """Solo para voces que no son de este mundo: cambia por separado garganta, tono y entonación."""
  s=parselmouth.Sound(np.float64(x),SR); p=s.to_pitch_ac(time_step=.01,pitch_floor=55,pitch_ceiling=650).selected_array['frequency']; v=p[p>0]
  if len(v)<6: return x
  m=float(np.median(v)); return call(s,'Change gender',max(50,m*.45),min(700,m*3.2),garg,m*2**(semi/12),canto,1.).values[0]
def tiembla(x,q,sem):
  """Voz quebrada: el tono y la fuerza vibran sin regularidad."""
  r=np.random.default_rng(sem); n=len(x); t=np.arange(n)/SR; f=5.4+r.normal(0,.5); w=np.interp(t,np.linspace(0,n/SR,max(4,int(n/SR*9))),r.normal(0,1,max(4,int(n/SR*9)))); d=.0011*q*(np.sin(2*np.pi*f*t)+.7*w); y=np.interp(t+d,t,x); return y*(1-.30*q*(.5+.5*np.sin(2*np.pi*f*t+.8)))
def aire(x,q):
  """Voz con soplo: se le mezcla su propio susurro."""
  y=np.float64(x); f,t=pw.dio(y,SR,f0_floor=60,f0_ceil=600,frame_period=8.); f=pw.stonemask(y,f,t,SR); sp=pw.cheaptrick(y,f,t,SR); n=pw.synthesize(np.zeros_like(f),sp,np.ones_like(sp),SR,8.)[:len(y)]; n=np.pad(n,(0,len(y)-len(n))); n=hp(n,900)*2.2; return y*(1-.35*q)+n*q
def grito(x,q):
  """Garganta abierta: sube la presencia y se aprieta apenas."""
  x=pico(x); x=pico(x+q*(.30*bp(x,1100,3600)+.10*hp(x,4200))); return np.tanh(x*(1+.45*q))/np.tanh(1+.45*q)
def pausas(x,k):
  """Alarga o acorta los silencios de la línea sin tocar lo dicho."""
  e=np.sqrt(np.maximum(lp(x**2,30,1),0)); q=e<e.max()*.012; o=[]; i=0; n=len(x); lim=int(.13*SR)
  while i<n:
    j=i
    while j<n and q[j]==q[i]: j+=1
    if q[i] and j-i>lim and i>0 and j<n: m=(i+j)//2; d=int((j-i)*(k-1)); o+=[x[i:m],np.zeros(d),x[m:j]] if d>0 else [x[i:m+d//2],x[m-d//2:j]]
    else: o.append(x[i:j])
    i=j
  return np.concatenate(o)
def parejo(x,q=.45):
  """Compresor suave: acerca los susurros sin aplastar los gritos."""
  e=np.sqrt(np.maximum(lp(x**2,14,1),1e-7)); g=(np.median(e[e>e.max()*.08])/np.maximum(e,e.max()*.05))**q; return x*np.clip(g,.45,2.2)
def trata(x,t):
  """De cerca y en seco; solo suena a otro sitio quien está en otro sitio."""
  x=hp(x,60)
  if t in('pecho','cuenta','ronco'): x=x+dict(pecho=.42,cuenta=.25,ronco=.15)[t]*lp(x,230)
  elif t=='abismo': n=int(.017*SR); z=np.pad(lp(talla(x,.92,-2.4,1.),1100),(n,0))[:len(x)]; x=sala(x+.42*lp(x,220)+.07*z,.5,.03,3600)
  elif t=='lejos': x=sala(bp(x,120,8000),.5,.07)
  elif t=='ring': x=x+.24*lp(x,260)+.10*hp(x,2400); x=np.tanh(pico(x)*1.15); d=int(.12*SR); x=np.pad(x,(0,d*2)); x=x+.09*lp(np.pad(x,(d,0))[:len(x)],3800); x=sala(x,.9,.05,5200)
  elif t=='radio': x=bp(x,420,2900,3); r=np.random.default_rng(5); x=np.tanh(pico(x)*2.2)*.6+bp(r.normal(0,1,len(x)),700,2600)*.012
  elif t=='tinta': z=lp(talla(x,.86,-5.,.8),1400); z=np.pad(z,(0,max(0,len(x)-len(z))))[:len(x)]; x=sala(x+z*.20,.9,.08,3200)
  elif t=='gente':
    n=len(x)+int(.12*SR); y=np.zeros(n+SR); r=np.random.default_rng(3)
    for _ in range(7): w=cinta(x,r.uniform(.88,1.14)); o=int(r.uniform(0,.10)*SR); y[o:o+len(w)][:len(y)-o]+=w[:len(y)-o]*.6
    x=sala(y[:n],1.2,.22,3800)
  return x
def nivel(x,obj): e=np.abs(x)>np.abs(x).max()*.06; r=np.sqrt((x[e]**2).mean()) if e.any() else 1; x=x*obj/max(r,1e-4); return np.tanh(x*1.12)/1.12 if np.abs(x).max()>.82 else x
def recorta(x,um=.012):
  """Quita el silencio de las orillas."""
  e=np.sqrt(np.maximum(lp(x**2,40,1),0)); i=np.nonzero(e>e.max()*um)[0]; return x[max(0,i[0]-int(.018*SR)):min(len(x),i[-1]+int(.06*SR))] if len(i) else x
def guarda(x,f):
  n=int(.004*SR); x[:n]*=np.linspace(0,1,n); m=min(len(x)//3,int(.04*SR)); x[-m:]*=np.linspace(1,0,m); os.makedirs(os.path.dirname(f),exist_ok=True)
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k','-f','mp3',f+'.tmp'],input=np.float32(x).tobytes()); os.replace(f+'.tmp',f); return len(x)/SR
# ================================================================= UNA LÍNEA
VO={}; INF=[]
def actua(d,animo):
  """La puntuación es la partitura del sintetizador: con ella se le pide que grite, dude o se quiebre."""
  if animo in('grita','grito') and not d.endswith(('!','?')): d=d.rstrip('.')+'!'
  if animo in('triste','pena','llora','miedo','harto'): d=re.sub(r'(?<=[a-záéíóúñ])\. (?=[A-ZÁÉÍÓÚ¿¡])','... ',d)
  if animo in('sorpresa','alegre','risa') and d.endswith('.') and not d.endswith('..') and len(d)<46: d=d[:-1]+'!'
  return d
def tomas_de(txt,voz,vel,viva,sem,n,r):
  """Dice la línea n veces y ordena las tomas: primero las que suenan más a persona y se entienden; si ninguna se entiende, la repite más despacio."""
  VO.setdefault(voz,MV.voz(*C[voz][0],lejos=LEJOS)); T=[]
  def una(i): x=cinta(recorta(MV.di(seseo(txt),VO[voz],vel=max(.72,vel*(1.+.03*((sem+i*7)%3-1))*(1. if i<n else .92))/r,sem=sem+i*101,pasos=PASOS,calma=1.+.12*viva)),r); y=resample_poly(x,160,441); q,d=oido.canto(x,y,viva); return [q,x,d,y]
  T=sorted((una(i) for i in range(n)),key=lambda q:-q[0]); bien=[]
  for i in range(n+2):
    if i>=len(T): T.append(una(i))
    q,x,d,y=T[i]; d['ig']=round(oido.entiende(y,txt),2)
    if d['ig']>=.80: bien.append((x,d))
    if len(bien)==2 or(bien and i>=n-1): return bien
  return [max(((x,d) for q,x,d,y in T),key=lambda q:q[1]['ig'])]
PAUSA=dict(triste=1.35,pena=1.3,llora=1.4,harto=1.35,amor=1.25,picaro=1.2,duda=1.25,orgullo=1.15,serio=1.15,calma=1.2,grita=.8,enojo=.85,miedo=.8,sorpresa=.85,alegre=.9)
def graba(txt,voz,f,animo='normal',grave=0.,trato=None,vel=1.,pi=.115,tomas=None):
  if os.path.exists(f): return 0
  t0=C[voz][4]; t=trato or t0; r_,ds,ex,fu,pa,ai,te,gr,vi=A.get(animo,A['normal']); ai=min(.26,max(ai*.8,.14 if t0=='aire' else 0)); d=limpia(txt)
  if not re.search(r'\w',d): return 0
  h=int(hashlib.md5(f'{voz}|{txt}'.encode()).hexdigest()[:8],16); R=np.random.default_rng(h); r=garganta(voz,ds*.45+grave*.8+R.normal(0,.12)); n=tomas or TOMAS+(len(d)<24)
  def acaba(x):
    x=pico(x)
    if animo in PAUSA: x=pausas(x,PAUSA[animo])
    if gr>.3: x=grito(x,gr*.6)
    if ai: x=pico(aire(x,ai))
    if te: x=tiembla(x,te*.8,h)
    return np.concatenate([nivel(trata(x,t),pi*fu),np.zeros(int(.03*SR))])
  # el jurado también oye el final: a veces la mejor toma pierde con el tratamiento
  P=[(acaba(x),d) for x,d in tomas_de(actua(d,animo),voz,C[voz][3]*vel*r_,vi,h%99991,n,r)]
  for x,d in P: d['fin']=round(oido.natural(x),2) if len(P)>1 else d['nat']
  x,nota=max(P,key=lambda q:q[1]['fin']+.4*q[1]['nat']); L=guarda(x,f); INF.append((os.path.relpath(f,SAL),voz,animo,nota['ig'],nota['fin'],nota['rango'],txt[:60])); return L
def alarido(txt,voz,f,tipo='golpe',pi=.13):
  """Gritos con palabras: de varias tomas gana la que sale con más garganta."""
  if os.path.exists(f): return 0
  d=limpia(txt); h=int(hashlib.md5(f'{voz}|{txt}'.encode()).hexdigest()[:8],16); VO.setdefault(voz,MV.voz(*C[voz][0],lejos=LEJOS)); mejor=None; r=garganta(voz,1.1 if tipo=='golpe' else .7)
  for i in range(8):
    x=cinta(recorta(MV.di(seseo(d),VO[voz],vel=1.16*C[voz][3]**.5/r,sem=h%99991+i*77,pasos=PASOS,calma=1.12),.03),r); y=resample_poly(x,160,441); m,sd,ra=oido.f0(y); p=np.abs(np.fft.rfft(y))**2; w=np.fft.rfftfreq(len(y),1/16000); fuerza=p[(w>1000)&(w<4000)].sum()/max(1e-9,p.sum()); q=oido.natural(x)*.5+3.2*fuerza+.05*min(ra,14)+1.2*np.sqrt((y**2).mean())/max(1e-5,np.abs(y).max())
    if mejor is None or q>mejor[1]: mejor=(x,q)
  x=grito(mejor[0],1.); e=np.linspace(0,1,len(x)); x=x*(1.12-.35*e**2); t=C[voz][4]; return guarda(nivel(trata(x,t if t in('pecho','abismo','ronco') else ''),pi*1.2),f)
def huella(quien,txt):
  h=0x811c9dc5; b=f'{quien}|{txt}'.encode('utf-16-le')
  for i in range(0,len(b),2): h=((h^(b[i]|b[i+1]<<8))*0x01000193)&0xffffffff
  return f'{h:08x}'
DICHO=dict(gato='serio',cuervo='serio',panda='calma',caballo='orgullo',perro='alegre',oso='calma',mono='alegre',tigre='serio',ajolote='alegre',rana='serio',pulpo='calma')
def dichos():
  """Lo que se dicen antes de pelear: guiones/dichos/encuentros.txt."""
  par=()
  for l in open(f'{GUI}/dichos/encuentros.txt',encoding='utf-8'):
    l=l.strip()
    if l.startswith('=='): par=l[2:].split(); continue
    if not l or l[0]=='#' or l=='--': continue
    q,t=l.split(':',1); q=par[0] if q=='otro' else q; t=t.strip(); yield t,q,f'{SAL}/voces/dichos/{huella(q,t)}.mp3','duda' if t.endswith('?') and q!='perro' else DICHO[q],0.,None
def guion(n):
  """Lo que se dice en una crónica, una torre, el Infierno o los encuentros: (texto, voz, archivo, emoción, semitonos, trato)."""
  if n=='dichos': yield from dichos(); return
  cast={}; arch=f'{GUI}/torres/{n[6:]}.txt' if n.startswith('torre-') else f'{GUI}/torres/infierno.txt' if n=='infierno' else f'{GUI}/{n}.txt'
  for l in open(arch,encoding='utf-8'):
    l=l.strip()
    if l.startswith('[motivo'):
      for t in re.findall(r'"([^"]+)"',l): yield t,'narra',f'{SAL}/voces/{n}/{huella("narra",t)}.mp3','normal',0.,None
      continue
    if l.startswith(('===','---','[lugar')): cast={}; continue
    m=re.match(r'\[(?:pon|entra|corre|viaja) (\w+)(?:=(\w+))?(.*?)\]',l)
    if m: r=m[3]; d=(m[2] or m[1],'sombra' in r,' chico' in r,'grande' in r,int((re.search(r'tono:(-?\d+)',r) or [0,0])[1]),'Bruna' in r); cast[m[1]]=d if m[2] else cast.get(m[1],d)
    if l.startswith('>'): t=l[1:].strip(); yield t,'narra',f'{SAL}/voces/{n}/{huella("narra",t)}.mp3','normal',0.,None; continue
    if not l or l[0] in'[#': continue
    m=re.match(r'^(@)?([^:(]+?)(?:\((\w+)\))?:\s*(.+)$',l)
    if not m: print('?',n,l); continue
    off,q,an,t=m[1],m[2],m[3] or 'normal',m[4]; f=f'{SAL}/voces/{n}/{huella(("@" if off else "")+q,t)}.mp3'
    if off: yield t,FUERA[q],f,an,0.,None; continue
    id_,ink,ch,gr,hu,ella=cast.get(q,(q,False,False,False,0,False))
    if ch and q=='mali': yield t,'mali',f,an,0.,None; continue
    if ch: yield t,'nina' if ella or(id_=='panda' and q=='chica') else 'nino',f,an,-.8 if hu else 0.,'tinta' if ink else None; continue
    V2={'abuela':'abuela','abuelo':'senor','madre':'vieja','mama':'mama','hermana':'naran','kla':'kla','jefe':'jefe','cobra':'cobra','nilo':'nilo','patron':'rata','pulga':'pulgav','cabo':'cabo','grande':'grande','chica':'alumna'}
    if q in V2: yield t,V2[q],f,an,0.,'tinta' if ink else None; continue
    v=id_; yield t,v,f,an,(-1.4 if ink else 0.)+(-1.8 if gr else 0.)+(-1.0 if hu and not ink else 0.),'tinta' if ink else None
PAQUETES=lambda:sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{GUI}/*.txt'))+[f'torre-{os.path.basename(f)[:-4]}' for f in sorted(glob.glob(f'{GUI}/torres/*.txt')) if 'infierno' not in f]+['infierno','dichos']
def historia(n,parte=(0,1)):
  t0=time.time(); G=[g for i,g in enumerate(guion(n)) if i%parte[1]==parte[0]]; tot=0
  for t,v,f,an,gv,tr in G: tot+=graba(t,v,f,an,gv,tr,pi=.115 if v!='narra' else .105)
  print(n,len(G),'líneas',round(tot),'s de voz en',round(time.time()-t0),'s, naturalidad',round(float(np.mean([q[4] for q in INF[-len(G):]] or [0])),2),time.strftime('%H:%M'),flush=True)
# ================================================================= LA PELEA
FRASES=dict(
 gato=('Un paso. Con uno me alcanza.','No hacía falta verte venir.','¿Cenaste? Vamos.'),cuervo=('Dime tu nombre. Lo voy a recordar.','Cinco nombres. Ninguno es el tuyo.','Levántate. Hay arroz.'),panda=('Primero el té. Luego la caída.','Te caíste solo. Yo nada más estaba aquí.','Paciencia, muchacho. Paciencia.'),
 caballo=('No parpadees. Es una orden.','Nueve punto ocho. Y porque ando de buenas.','O sea, ¿alguien tomó foto?'),perro=('¡Suena la campana!','Izquierda, derecha, izquierda. Esa es mi filosofía.','¡Siete puertas cerradas, y mírame ahora!'),oso=('Ven. Un abrazo.','¿Muy fuerte? Perdón.','Así se cargan los troncos.'),
 mono=('¡Escucha el tambor!','¡El tercer golpe siempre es mío!','¡Qué buen ritmo tienes para caerte!'),tigre=('Última oportunidad. Baja las manos.','Misión cumplida. Descansa.','No fue personal. Nunca lo es.'),ajolote=('¡Buenas noches, respetable público!','¡Uno, dos, tres! ¡Y que pase el que sigue!','La rosa también tiene espinas, corazón.'),
 rana=('Este rojo no es adorno. Es aviso.','Del círculo solo sales tú.','Respira. El agua siempre baja.'),pulpo=('Mil años soñé esta pelea. Ya sé cómo termina.','Esa ya la tenía escrita.','Lección terminada.'))
TONOS=dict(gato=('serio','picaro','picaro'),cuervo=('serio','orgullo','calma'),panda=('calma','picaro','rie'),caballo=('serio','picaro','orgullo'),perro=('grita','orgullo','grita'),oso=('amor','pena','orgullo'),mono=('alegre','alegre','rie'),tigre=('serio','calma','triste'),ajolote=('grita','grita','picaro'),rana=('serio','orgullo','calma'),pulpo=('calma','harto','serio'))
BURLAS=dict(gato=('¿Eso fue todo?','Ni me despeinaste.'),cuervo=('Sigo aquí.','Te oí venir desde ayer.'),panda=('Ándale. Sin prisa.','¿Ya te cansaste, mijo?'),caballo=('¡Ay, por favor! ¡Alcánzame!','¿Así te vestiste para esto?'),perro=('¡Pégame, que no muerdo! Bueno, sí.','¡Esa ni me dolió!'),oso=('Ven acá, chiquito.','¿Te ayudo a levantarte?'),
 mono=('¡Baila, baila!','¿Cuál es la prisa?'),tigre=('Otra vez. Desde el principio.','He peleado con lluvias más bravas.'),ajolote=('¡El público pide más!','¡Un beso, y a dormir!'),rana=('Párate bien.','El piso te está llamando.'),pulpo=('Qué aburrido. Ya lo sabía.','Piensa antes de pegar.'))
B_TONO=dict(gato='picaro',cuervo='serio',panda='rie',caballo='alegre',perro='orgullo',oso='picaro',mono='alegre',tigre='serio',ajolote='alegre',rana='harto',pulpo='harto')
# Lo que dice quien pierde si no le dictan sentencia: nadie se rinde. Es el mismo texto de src/features/characters/caidos.json
CAIDOS=json.load(open(f'{RA}/src/features/characters/caidos.json',encoding='utf-8'))
GRITOS=dict(gato=('¡Ja!','¡Iáa!','¡Toma!','¡Ahí te va!','¡Órale!'),cuervo=('¡Oí!','¡Ché!','¡Cae!','¡Abajo!','¡Aah!'),panda=('¡Jum!','¡Joo!','¡Fluye!','¡Ahí te voy!','¡Jaa!'),caballo=('¡Ja!','¡Jiá!','¡Corre!','¡Quítate!','¡Ándale!'),perro=('¡Pum!','¡Eso!','¡Toma!','¡Éntrale!','¡Otra!'),
 oso=('¡Jaa!','¡Arriba!','¡Ven acá!','¡Aguanta!','¡Aargh!'),mono=('¡Epa!','¡Ajá!','¡Olé!','¡Ópale!','¡Jop!'),tigre=('¡Ja!','¡Al suelo!','¡Jaah!','¡Quieto!','¡Avanza!'),ajolote=('¡Vámonos!','¡Eso, eso!','¡Ja!','¡Ahí les va!','¡Zas!'),rana=('¡Dosukói!','¡Jaa!','¡Fuera!','¡Firme!','¡Nokotá!'),pulpo=('¡Jum!','¡Abajo!','¡Ríndete!','¡Duerme!','¡Jaa!'))
DOLOR=('¡Ah!','¡Agh!','¡Uf!','¡Ugh!'); DOLOR_F=('¡Ay!','¡Ah!','¡Ugh!','¡Auh!')
def pelea():
  R=json.load(open(os.environ.get('NOMBRES',f'{AQ}/nombres.json'))); d=f'{SAL}/voces/pelea'; tot=0; t0=time.time()
  # El narrador va aparte, en archivos sueltos: scripts/sonido/narrador.py
  for c in R:
    n=c['id']; fem=n in('gato','caballo','ajolote')
    for i,t in enumerate(GRITOS[n],1): tot+=alarido(t,n,f'{d}/{n}-ataque-{i}.mp3','golpe')
    for i,t in enumerate(DOLOR_F if fem else DOLOR,1): tot+=alarido(t,n,f'{d}/{n}-dolor-{i}.mp3','dolor')
    tot+=alarido('¡Aaah! ¡No!' if fem else '¡Aaagh! ¡No!',n,f'{d}/{n}-ko.mp3','ko')
    for q,t,a in zip(('intro','gana-1','gana-2'),FRASES[n],TONOS[n]): tot+=graba(t,n,f'{d}/{n}-{q}.mp3',a,pi=.125,tomas=6)
    for i,q in enumerate(CAIDOS[n]['cae'],1): tot+=graba(q['dice'],n,f'{d}/{n}-cae-{i}.mp3',q['tono'],pi=.125,tomas=6)
    if 'mano' in CAIDOS[n]: tot+=graba(CAIDOS[n]['mano']['dice'],n,f'{d}/{n}-mano.mp3',CAIDOS[n]['mano']['tono'],pi=.125,tomas=6)
    for i,t in enumerate(BURLAS[n],1): tot+=graba(t,n,f'{d}/{n}-burla-{i}.mp3',B_TONO[n],pi=.125,tomas=6)
    for i,kind,t in c['moves']:
      if kind in('especial','super','definitivo','oculto'): tot+=graba('¡'+t.strip('¡!').replace(':',',')+'!',n,f'{d}/{n}-m-{i}.mp3','grita',vel=1.06 if kind=='especial' else .97,pi=.13,tomas=5)
  print('pelea',round(tot),'s de voz en',round(time.time()-t0),'s',flush=True)
if __name__=='__main__':
  SAL=sys.argv[1]; SOLO=sys.argv[2:]; a,_,b=os.environ.get('PARTE','0/1').partition('/')
  for n in SOLO or ['pelea']+PAQUETES(): (pelea() if a=='0' else None) if n=='pelea' else historia(n,(int(a),int(b)))
  if INF: v=np.array([[q[3],q[4],q[5]] for q in INF]); print('media: se entiende',v[:,0].mean().round(3),'naturalidad',v[:,1].mean().round(2),'canto',v[:,2].mean().round(1)); print('las que peor se entienden:',*sorted(INF,key=lambda q:q[3])[:6],sep='\n  ')
