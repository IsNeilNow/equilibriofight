"""Las canciones del juego. Las de pelea salen en tres capas sincronizadas: `tema`, `tema-ritmo` (entra cuando se calienta el intercambio) y `tema-furia` (con la vida en rojo o el round final). python3 scripts/sonido/musica.py [tema…]"""
import sys, os, subprocess, json, numpy as np
sys.path.insert(0,'scripts/sonido')
from scipy.ndimage import uniform_filter1d
from instrumentos import *
from muestras import *
OUT='src/assets/sonido/'; GUARDA=.25
MENOR=[0,2,3,5,7,8,10]; DORICO=[0,2,3,5,7,9,10]; MAYOR=[0,2,4,5,7,9,11]; MIXO=[0,2,4,5,7,9,10]; PM=[0,3,5,7,10]; PJ=[0,2,5,7,9]; PC=[0,2,4,7,9]; HIRA=[0,2,3,7,8]; FRIGD=[0,1,4,5,7,8,10]; ARM=[0,2,3,5,7,8,11]
def balance(z,meta):
  """Ecualización de conjunto: acerca el reparto de graves, medios y agudos a un objetivo (±9 dB)."""
  if np.abs(z).max()<1e-6: return z
  cor=[42,120,300,800,2500,7000,16000]; F=np.fft.rfft(z,axis=1); f=np.fft.rfftfreq(z.shape[1],1/SR); P=(np.abs(F)**2).sum(0); G=np.zeros(6)
  for _ in range(3):
    g=np.interp(np.log(np.maximum(f,20)),[np.log((a*b)**.5) for a,b in zip(cor,cor[1:])],G); Q=P*10**(g/10); e=np.array([Q[(f>=a)&(f<b)].sum() for a,b in zip(cor,cor[1:])]); G=np.clip(G+10*np.log10(np.array(meta)/(e/e.sum()+1e-9))*.8,-9,9)
  g=np.interp(np.log(np.maximum(f,20)),[np.log((a*b)**.5) for a,b in zip(cor,cor[1:])],G); F*=10**(g/20)*np.clip((f-25)/20,0,1); return np.fft.irfft(F,z.shape[1],axis=1)
class Tema:
  def __init__(s,bpm,root,esc,bars=16,spb=16,por=4,swing=0,sala_=(1.5,5200),mezcla=(1,1)):
    s.bpm,s.root,s.esc,s.bars,s.spb,s.swing,s.sala,s.mz=bpm,root,esc,bars,spb,swing,sala_,mezcla; s.st=60/bpm/por; s.L=int(round(bars*spb*s.st*SR)); s.b=[np.zeros((2,s.L+SR*6)) for _ in 'bfr']; s.w=[np.zeros((2,s.L+SR*6)) for _ in 'bfr']; s.duck=[]
  def f(s,g,o=0): n=len(s.esc); return hz(s.root+s.esc[g%n]+12*(g//n)+12*o)
  def on(s,y,step,g=1,pan=0,send=.18,c=0,hum=.004):
    t=(step+(s.swing if int(step)%2 else 0))*s.st+R.uniform(-hum,hum)*(step>0); i=max(0,int(t*SR)); l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414; y=y[:s.b[c].shape[1]-i]*g; s.b[c][0,i:i+len(y)]+=y*l; s.b[c][1,i:i+len(y)]+=y*r; s.w[c][0,i:i+len(y)]+=y*l*send; s.w[c][1,i:i+len(y)]+=y*r*send
  def mel(s,ins,txt,bars=(0,),o=0,g=.5,pan=0,send=.25,c=0,leg=.98,**k):
    """'grado:pasos' separados por espacio; '.' silencio, '/' acorde, '~' resbala, '!' acento, '|' es solo visual."""
    g0,g=g,1.; antes=s.b[c],s.w[c]; s.b[c]=np.zeros_like(antes[0]); s.w[c]=np.zeros_like(antes[1])
    for b in bars:
      p=b*s.spb
      for q in txt.replace('|',' ').split():
        a,_,d=q.partition(':'); d=float(d or 1)
        if a!='.':
          kk=dict(k); v=1.
          if a[0]=='~': kk['bend']=-1.; a=a[1:]
          if a[0]=='!': v=1.25; a=a[1:]
          for j,z in enumerate(a.split('/')): s.on(ins(s.f(int(z),o),d*s.st*leg,v*R.uniform(.88,1.05),**kk),p+j*.12,g,pan,send,c)
        p+=d
      assert abs((p-b*s.spb)%s.spb)<1e-6,(txt,p-b*s.spb)
    s.nivela(antes,c,g0*.36)
  def nivela(s,antes,c,meta):
    """Iguala la sonoridad de la pista: las cuerdas pulsadas suben, los vientos bajan."""
    x=s.b[c]; e=np.sqrt((x[:,:x.shape[1]//2205*2205].reshape(2,-1,2205)**2).mean((0,2))); e=np.sqrt(np.maximum(uniform_filter1d(e**2,4),0)); k=meta/(np.percentile(e[e>1e-4],80)+1e-9); x=x*k; q=np.abs(x); x=np.where(q>meta*3.2,np.sign(x)*(meta*3.2+(q-meta*3.2)*.35),x); s.b[c]=antes[0]+x; s.w[c]=antes[1]+s.w[c]*k
  def rit(s,fn,pat,bars=None,g=.5,pan=0,send=.12,c=0,alt=None):
    pat=pat.replace(' ',''); m=len(pat)
    for b in (range(s.bars) if bars is None else bars):
      for i in range(s.spb):
        h=pat[(b*s.spb+i)%m] if m>s.spb else pat[i%m]
        if h=='.': continue
        y=(alt or fn)(.8) if h in'oO' else fn({'X':1.,'x':.72,'-':.4}[h]); s.on((y if fn not in(kick,taiko,odaiko) else hp(y,55)*.72+hp(y,140)*.5)*R.uniform(.9,1.04),b*s.spb+i,g,pan,send,c)
  def bajo(s,prog,pat,o=-2,g=.55,c=0,ins=None):
    """prog: grado raíz por compás. pat: 0 raíz, 5 quinta, 8 octava, . silencio, - prolonga."""
    for b in range(s.bars):
      r=prog[b%len(prog)]; i=0; P_=pat[b%len(pat)] if isinstance(pat,(list,tuple)) else pat; P_=P_.replace(' ','')
      while i<s.spb:
        h=P_[i]
        if h in'.-': i+=1; continue
        j=i+1
        while j<s.spb and P_[j]=='-': j+=1
        base=s.root+s.esc[r%len(s.esc)]+12*(r//len(s.esc))+12*o; semi={'0':0,'5':7,'8':12,'3':3,'7':10,'2':2,'1':-1}[h]; s.on((ins or bajo)(hz(base+semi),(j-i)*s.st*.95,R.uniform(.9,1.02)),b*s.spb+i,g*.42,0,.04,c,.002); i=j
  def riff(s,prog,pat,o=-1,g=.24,c=1):
    """Guitarra distorsionada doblada a los lados: x apagada, X abierta (se prolonga con -)."""
    antes=s.b[c],s.w[c]; s.b[c]=np.zeros_like(antes[0]); s.w[c]=np.zeros_like(antes[1])
    for b in range(s.bars):
      r=prog[b%len(prog)]; P_=pat[b%len(pat)] if isinstance(pat,(list,tuple)) else pat; P_=P_.replace(' ',''); i=0
      while i<s.spb:
        h=P_[i]; j=i+1
        while j<s.spb and P_[j]=='-': j+=1
        if h in'xX':
          m=s.root+s.esc[r%len(s.esc)]+12*(r//len(s.esc))+12*o
          for sd in(-1,1): s.on(disto([hz(m+.04*sd),hz(m+7+.03*sd),hz(m+12-.05*sd)][:3 if h=='X' else 2],(j-i)*s.st*.96,1,mute=h=='x'),b*s.spb+i,(1 if h=='X' else 1.25),.72*sd,.06,c,.006)
        i=j
    s.nivela(antes,c,g*.62)
  def cierra(s,name):
    ir=sala(*s.sala); O=[]
    for k in(0,1,2):
      wet=np.stack([fftconvolve(s.w[k][z],ir[z])[:s.w[k].shape[1]] for z in(0,1)]); x=s.b[k]+wet*1.0; y=x[:,:s.L].copy(); tail=x[:,s.L:]; m=min(tail.shape[1],s.L); y[:,:m]+=tail[:,:m]; O.append(np.stack([hp(np.concatenate([q,q]),32)[s.L:] for q in y]))
    O=[balance(z,q) for z,q in zip(O,((.25,.26,.25,.17,.06,.01),(.17,.25,.29,.20,.075,.015),(.24,.26,.24,.18,.07,.01)))]; base,furia,ritmo=O; rms=lambda z:np.sqrt((z**2).mean()); base*=.125/rms(base)*s.mz[0]; hay=rms(furia)>1e-5; hr=rms(ritmo)>1e-5
    if hay: furia*=.115/rms(furia)*s.mz[1]
    if hr: ritmo*=.085/rms(ritmo)
    # el limitador se calcula con la suma, para que las capas juntas no se pasen
    tot=base+(furia if hay else 0)+(ritmo if hr else 0); e=np.abs(np.concatenate([tot]*2,1)).max(0); w=int(.006*SR); from_=np.lib.stride_tricks.sliding_window_view(np.pad(e,(w,w)),2*w+1).max(1); gan=np.minimum(1,.80/np.maximum(from_,1e-6)); gan=np.convolve(gan,np.hanning(2*w+1)/np.hanning(2*w+1).sum(),'same')[s.L:]; gu=int(GUARDA*SR)
    for z,n in((base,name),)+(((furia,name+'-furia'),) if hay else ())+(((ritmo,name+'-ritmo'),) if hr else ()):
      z=np.tanh(z*gan*1.05)/1.0; z=np.concatenate([z[:,-gu:],z,z[:,:gu]],1); pcm=(np.clip(z,-1,1)*32000).astype('<i2').T.tobytes(); os.makedirs(OUT+'musica',exist_ok=True); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','80k',OUT+f'musica/{n}.mp3'],input=pcm,check=True)
    print(name,f'{s.L/SR:.2f}s pico {np.abs(tot*gan).max():.2f} furia {hay}',flush=True); return s.L/SR
def bateria(s,c=1,doble=False,g=1.,bars=None):
  s.rit(kick,'X.....x.x.....x.' if not doble else 'X.xxX.xxX.xxX.xx',bars,.62*g,0,.05,c); s.rit(snare,'....X.......X...',bars,.40*g,.05,.14,c); s.rit(hat,'x.x.x.x.x.x.x.x.',bars,.30*g,.35,.05,c); [s.on(crash(),b*s.spb,.30*g,-.3,.2,c) for b in(bars or range(s.bars)) if b%4==0]
ALL=range(16); A=(0,8); B_=(4,12)
def menu():
  s=Tema(116,50,MENOR); pr=[0,5,2,6,0,5,3,4, 5,6,0,0,5,6,4,4]
  s.rit(taiko,'X..x..x.X..x.xx.',None,.62,-.15,.25); s.rit(odaiko,'X...............',None,.55,0,.35); s.rit(shime,'..x...x...x.x.x.',None,.26,.4,.2); s.rit(hat,'..x...x...x...x.',None,.16,.3)
  s.bajo(pr,'0--0--0-0--05-8-'); [s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.13,0,.4) for b,r in enumerate(pr)]
  s.mel(koto,'7:3 9:3 11:2 9:2 7:2 8:4|12:3 11:3 9:2 7:4 .:4|9:3 8:3 9:2 11:2 13:2 11:4|10:6 8:2 6:4 8:4',(0,),0,.42,.2,.35); s.mel(koto,'7:3 9:3 11:2 9:2 7:2 14:4|12:3 11:3 9:2 11:4 12:4|10:3 9:3 7:2 10:4 12:4|11:8 8:4 11:4',(4,),0,.42,.2,.35)
  s.mel(trompeta,'12:6 13:2 14:4 12:4|13:6 12:2 10:4 8:4|11:6 9:2 7:4 9:4|11:12 .:4|12:6 13:2 14:4 16:4|15:6 13:2 12:4 10:4|11:8 13:4 12:4|11:12 .:4',(8,),0,.17,-.15,.4)
  s.riff(pr,['x.xx.xX---x.xx..','x.xx.xX-----X---']); bateria(s); return s
def seleccion():
  s=Tema(106,52,PM,8,swing=.18); pr=[0]*8
  s.bajo(pr,['0..0..8.0..70.7.','0..0..8.5-..7.8.','0..0..8.0..70.7.','3-..5-..7-..8.7.'],g=.62); s.rit(kick,'X.....x..xX.....',None,.6); s.rit(palma,'....X.......X...',None,.42,.1,.2); s.rit(hat,'x.xxx.xxx.xxx.xx',None,.22,.3); s.rit(cencerro,'..x...x...x...x.',(3,7),.18,-.4)
  s.mel(shamisen,'5:2 .:1 5:1 7:2 5:2 3:2 5:2 .:4|.:4 8:2 7:2 5:2 7:2 5:4|5:2 .:1 5:1 7:2 8:2 10:2 8:2 .:4|7:2 5:2 3:2 2:2 3:4 .:4',(0,4),0,.46,.25,.3)
  s.mel(organo,'.:6 5/7/9:2 .:8|.:6 5/7/9:2 .:2 5/7/9:2 .:4',(0,2,4,6),0,.13,-.4,.25); return s
def dojang():
  s=Tema(112,57,PJ,16,12,3); pr=[0,0,3,3,0,0,2,3, 4,4,2,2,3,3,0,0]
  s.rit(janggu,'X..x.oX.ox.o',None,.62,-.12,.2,alt=lambda v:janggu(v,True)); s.rit(janggu,'..o..oo.o..o',None,.30,.3,.2,alt=lambda v:janggu(v,True)); s.rit(taiko,'X.....x.....',None,.35,0,.25); s.rit(madera,'...x.....x..',range(8,16),.25,.5)
  s.bajo(pr,'0--0-05--8-5',g=.5)
  s.mel(gayageum,'5:3 7:2 8:1 7:3 5:3|8:2 7:1 5:3 3:2 4:1 5:3|6:3 8:2 9:1 8:3 6:3|8:6 .:3 8:2 9:1',(0,),0,.5,.22,.32); s.mel(gayageum,'10:3 9:2 8:1 9:3 7:3|8:2 7:1 5:2 4:1 5:6|7:2 8:1 9:2 8:1 7:2 5:1 7:3|8:9 .:3',(4,),0,.5,.22,.32); s.mel(gayageum,'~9:4 10:2 12:3 10:3|9:3 7:3 9:6|7:3 8:2 7:1 5:3 7:3|5:9 .:3|8:3 9:2 10:1 12:3 13:3|12:3 10:2 9:1 10:6|8:2 7:1 5:2 7:1 8:2 7:1 5:3|5:12',(8,),0,.5,.22,.32)
  s.mel(flauta,'10:12|8:6 9:6|7:12|8:9 .:3|10:12|13:6 12:6|10:6 8:6|10:12',(8,),0,.13,-.3,.5)
  s.riff(pr,'X--x.xX--x.x',-1); s.rit(kick,'X..x.xX..x.x',None,.55,0,.05,1); s.rit(snare,'...X.....X..',None,.4,0,.14,1); s.rit(hat,'x.xx.xx.xx.x',None,.26,.35,.05,1); [s.on(crash(),b*12,.28,-.3,.2,1) for b in(0,4,8,12)]; return s
def bangkok():
  s=Tema(138,50,DORICO); pr=[0,0,3,0,0,0,4,4,3,3,0,0,6,6,4,4]
  s.rit(klong,'X.o.x.ooX..ox.oo',None,.6,-.2,.2,alt=lambda v:klong(v,True)); s.rit(ching,'x.......X.......',None,.5,.4,.3,alt=None); s.rit(lambda v:ching(v,False),'....x.......x...',None,.42,.4,.3); s.rit(maraca,'x.x.x.x.x.x.x.x.',None,.14,-.4)
  s.bajo(pr,'0---..0-5-..0-8-',g=.52)
  s.mel(pi,'~7:3 8:1 9:2 8:2 7:2 6:2 7:4|~11:3 10:1 9:2 10:2 11:6 .:2|~12:3 11:1 10:2 9:2 10:2 11:2 10:2 9:2|~7:10 .:2 6:2 8:2',(0,),0,.36,.1,.35); s.mel(pi,'~7:3 8:1 9:2 11:2 13:2 12:2 11:4|~14:3 13:1 12:2 11:2 12:6 .:2|~11:3 12:1 11:2 10:2 9:2 8:2 9:2 8:2|~8:12 .:4',(4,),0,.36,.1,.35); s.mel(pi,'~14:4 13:2 12:2 14:4 12:4|~13:2 12:2 11:2 10:2 11:8|~11:3 12:1 11:2 9:2 7:2 9:2 11:4|~14:12 .:4|~13:3 14:1 13:2 12:2 11:4 13:4|~12:2 11:2 12:2 13:2 15:8|~14:2 13:2 11:2 10:2 11:2 10:2 8:2 6:2|~8:12 .:4',(8,),0,.36,.1,.35)
  s.riff(pr,['x.xxx.xxx.xxx.xx','X---x.xxX---X---']); bateria(s,doble=True,g=.95); return s
def templo():
  s=Tema(94,55,PC,sala_=(2.4,5200)); pr=[0,0,4,4,2,2,3,3,4,4,2,2,3,3,0,0]
  for b,r in enumerate(pr): s.mel(guzheng,f'{r}:2 {r+2}:2 {r+4}:2 {r+5}:2 {r+7}:2 {r+5}:2 {r+4}:2 {r+2}:2',(b,),0,.27,-.3,.35); s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),-1,.12,0,.4)
  s.rit(madera,'x.....x.....x...',None,.26,.45,.4); s.rit(taiko,'X.........x.....',None,.42,0,.3); s.rit(shime,'............x.xx',(3,7,11,15),.2,.3,.3)
  s.bajo(pr,'0-------5---8---',g=.45)
  s.mel(shaku,'7:6 8:2 9:8|10:4 9:2 8:2 7:8|9:6 7:2 5:4 7:4|6:12 .:4|7:6 8:2 9:4 11:4|12:4 11:2 9:2 11:8|10:6 9:2 8:4 6:4|8:12 .:4',(0,),0,.30,.12,.5); s.mel(shaku,'14:8 12:4 11:4|12:6 11:2 9:8|11:6 12:2 14:4 12:4|11:12 .:4|13:6 11:2 10:4 8:4|10:4 11:4 13:8|12:4 11:2 9:2 8:2 7:2 5:4|7:12 .:4',(8,),0,.30,.12,.5)
  s.riff(pr,['X-----x.X---x.x.','X-------x.xxX---'],-1,.22); s.rit(kick,'X.......x.x.....',None,.6,0,.05,1); s.rit(snare,'........X.......',None,.45,0,.2,1); s.rit(taiko,'X..x..x.X..x.xxx',None,.5,-.3,.2,1); s.rit(hat,'x...x...x...x...',None,.28,.3,.05,1); [s.on(crash(),b*16,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def gimnasio():
  s=Tema(98,57,ARM,swing=.05,sala_=(1.1,5600)); pr=[0,0,4,4,4,4,0,0,3,3,0,0,4,4,0,0]
  s.rit(guiro_:=lambda v:guiro(.13 if v>.7 else .06,v),'X.-xX.-xX.-xX.-x',None,.34,.42,.08); s.rit(conga,'x.o.x.oox.o.xooo',None,.48,-.3,.12,alt=lambda v:conga(v,True)); s.rit(cencerro,'X...X...X...X...',None,.20,.2,.08); s.rit(kick,'X...x...X...x...',None,.5); s.rit(palma,'....x.......x...',range(8,16),.2,.1,.2)
  s.bajo(pr,'0-----5-8---5---',g=.66)
  for b,r in enumerate(pr): s.mel(acordeon,f'.:2 {r+7}/{r+9}/{r+11}:2 .:2 {r+7}/{r+9}/{r+11}:2 .:2 {r+7}/{r+9}/{r+11}:2 .:2 {r+7}/{r+9}/{r+11}:2',(b,),-1,.12,-.35,.12,leg=.6)
  s.mel(acordeon,'7:2 9:2 11:3 9:1 11:2 12:2 11:4|9:2 11:2 9:2 8:2 7:4 .:4|6:2 8:2 11:3 8:1 11:2 13:2 11:4|12:2 11:2 10:2 9:2 8:4 .:4|8:2 9:2 10:3 8:1 10:2 11:2 13:4|12:2 11:2 10:2 11:2 8:4 6:4|7:2 9:2 11:3 9:1 14:4 11:4|9:2 8:2 7:2 6:2 7:4 .:4',(0,),0,.27,.18,.18)
  s.mel(trompeta,'10:3 10:1 10:2 12:2 14:4 12:4|10:2 12:2 10:2 9:2 10:8|9:3 9:1 9:2 11:2 14:4 11:4|9:2 11:2 9:2 8:2 7:8|8:3 8:1 8:2 10:2 13:4 11:4|13:2 14:2 15:2 13:2 11:8|14:2 13:2 11:2 9:2 11:2 9:2 7:2 6:2|7:8 !7:2 .:6',(8,),0,.20,-.12,.28)
  s.riff(pr,['X-..x.xxX-..x.xx','X-..x.xxX---X---'],-1,.2); s.rit(snare,'....X.......X..x',None,.42,0,.12,1); s.rit(hat,'x.xxx.xxx.xxx.xx',None,.24,.35,.05,1); s.rit(kick,'X..x..x.X..x..x.',None,.5,0,.05,1); s.mel(trompeta,'.:8 14/16:2 .:2 14/16:2 .:2|.:16',(1,5,9,13),-1,.2,.4,.3,1); [s.on(crash(),b*16,.24,-.3,.2,1) for b in(0,4,8,12)]; return s
def estepa():
  s=Tema(142,57,PM,sala_=(2.0,4800)); pr=[0,0,1,1,0,0,4,4,3,3,2,2,4,4,0,0]
  s.rit(casco,'X.xxX.xxX.xxX.xx',None,.34,-.3,.12); s.rit(marco,'X.xxx.xxX.xxx.xo',None,.5,.12,.18,alt=lambda v:marco(v,True)); s.rit(odaiko,'X...............',None,.5,0,.3)
  s.bajo(pr,'0-005-000-005-8-',o=-2,g=.42)
  for b,r in enumerate(pr): s.mel(morin,f'{r}/{r+2}:2 {r}:1 {r}:1 '*4,(b,),-1,.12,.35,.15,leg=.9,scoop=0)
  for b in(0,4,8,12): s.on(khoomei(hz(45),64*s.st*.97,[8,8,9,10,12,10,9,8,8,6,8,9]),b*16,.24,-.2,.45)
  s.mel(morin,'5:6 7:2 8:4 7:4|5:8 3:4 4:4|6:6 8:2 9:4 8:4|6:12 .:4|5:6 7:2 8:4 10:4|12:8 10:4 8:4|9:6 8:2 7:4 6:4|7:12 .:4|13:6 12:2 10:4 8:4|10:12 8:4|12:6 10:2 9:4 7:4|9:12 7:4|9:6 10:2 12:4 10:4|9:4 8:4 7:4 6:4|5:12 7:4|5:12 .:4',(0,),0,.42,.08,.4)
  s.riff(pr,'x.xxx.xxx.xxx.xx'); s.rit(kick,'X.xxX.xxX.xxX.xx',None,.55,0,.05,1); s.rit(snare,'....X.......X...',None,.42,0,.15,1); s.rit(taiko,'X.....x.X.....xx',None,.45,-.3,.2,1); [s.on(crash(),b*16,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def tatami():
  s=Tema(112,52,HIRA,sala_=(2.6,4600)); pr=[0,0,4,4,0,0,1,1,3,3,4,4,2,2,1,1]
  s.rit(odaiko,'X.......x.....x.',None,.7,0,.35); s.rit(taiko,'..x..xx...x.xxxx',None,.4,-.35,.25); s.rit(shime,'x.xxx.xxx.xxx.xx',None,.20,.4,.2); [s.on(gong(65,1),b*16,.4,0,.4) for b in(0,8)]
  s.bajo(pr,'0-----0-0-0-1-0-',g=.55)
  for b,r in enumerate(pr): s.mel(coro,f'{r+5}/{r+7}:16',(b,),0,.17,0,.5); s.mel(organo,f'{r}/{r+5}:16',(b,),-1,.11,0,.35)
  s.mel(shamisen,'5:2 5:1 5:1 7:2 8:2 9:2 8:2 7:4|10:2 9:1 8:1 7:2 8:2 5:6 .:2|9:2 9:1 9:1 10:2 12:2 13:2 12:2 10:4|9:2 8:2 7:2 6:2 7:6 .:2|5:2 5:1 5:1 7:2 8:2 10:2 12:2 13:4|15:2 13:1 12:1 10:2 12:2 10:6 .:2|11:2 9:2 8:2 6:2 8:2 9:2 11:4|10:2 9:2 8:2 7:2 6:6 .:2',(0,),0,.50,.18,.3)
  s.mel(shamisen,'13:2 12:1 13:1 12:2 10:2 8:2 10:2 8:4|13:2 15:2 13:2 12:2 13:6 .:2|14:2 13:1 14:1 13:2 12:2 9:2 12:2 9:4|14:2 13:2 12:2 10:2 9:6 .:2|12:2 10:1 12:1 10:2 8:2 7:2 8:2 7:4|12:2 13:2 15:2 17:2 15:6 .:2|16:2 13:2 11:2 9:2 8:2 6:2 8:2 9:2|11:2 9:2 8:2 6:2 !6:4 .:4',(8,),0,.50,.18,.3)
  s.riff(pr,['X---x.xxX---x.x.','x.xxx.xxX-------']); bateria(s,doble=True); return s
def palestra():
  s=Tema(132,50,FRIGD,16,14); pr=[0,0,1,0,3,3,1,0,6,6,0,0,1,1,0,0]
  s.rit(marco,'X...o.X.o.X.oo',None,.62,-.12,.2,alt=lambda v:marco(v,True)); s.rit(palma,'....x.....x...',range(8,16),.28,.3,.25); s.rit(ching,'x.....x...x...',None,.22,.45,.2)
  s.bajo(pr,'0-----0---5-8-',g=.55); [s.mel(coro,'0/4:14',(b,),0,.10,0,.45) for b in range(16)]
  s.mel(bouzouki,'7:2 8:1 9:1 8:2 9:2 10:2 11:4|10:1 11:1 10:2 9:2 8:2 9:2 7:4|8:2 9:1 10:1 11:2 12:2 11:2 10:4|9:1 10:1 9:2 8:2 7:6 .:2|10:2 11:1 12:1 11:2 12:2 13:2 14:4|13:1 14:1 13:2 12:2 11:2 12:2 10:4|8:2 10:2 12:2 11:2 10:2 9:2 8:2|9:2 8:2 6:2 7:6 .:2',(0,),0,.5,.2,.25)
  s.mel(bouzouki,'13:2 14:1 15:1 14:2 13:2 12:2 13:4|11:1 12:1 13:2 12:2 10:2 11:2 9:4|14:2 13:1 14:1 15:2 14:2 12:2 11:4|9:1 11:1 12:2 11:2 9:6 .:2|12:2 13:1 12:1 11:2 10:2 11:2 12:4|10:1 11:1 12:2 11:2 10:2 9:2 8:4|7:1 8:1 9:1 10:1 11:2 12:2 11:2 9:2 8:2|7:6 !7:4 .:4',(8,),0,.5,.2,.25)
  s.mel(trompeta,'14:6 13:4 12:4|11:10 .:4|13:6 12:4 10:4|11:10 .:4',(8,12),-1,.15,-.3,.35)
  s.riff(pr,['X-----x.x.X-x.','X-----X---X---']); s.rit(kick,'X..x..X...X.x.',None,.6,0,.05,1); s.rit(snare,'....X.....X...',None,.42,0,.14,1); s.rit(hat,'x.x.x.x.x.x.x.',None,.26,.35,.05,1); [s.on(crash(),b*14,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def roda():
  s=Tema(112,48,MIXO,swing=.08,sala_=(1.3,5600)); pr=[0,0,6,6,0,0,3,4,0,0,6,6,3,4,0,0]
  for b in range(16):
    for i,k in((0,'z'),(1.5,'z'),(4,'a'),(6,'b'),(8,'z'),(9.5,'z'),(12,'b'),(14,'a') if b%4==3 else (14,'.')):
      if k!='.': s.on(berimbau(hz(48 if k!='a' else 50),.5,.6 if k=='z' else 1,zumba=k=='z'),b*16+i,.40,-.25,.2)
  s.rit(conga,'X..xx.o.X..xx.oo',None,.55,.05,.15,alt=lambda v:conga(v,True)); s.rit(agogo,'x..o..x.o..x.o..',None,.24,.45,.15,alt=lambda v:agogo(v,False)); s.rit(maraca,'X.xxX.xxX.xxX.xx',None,.22,-.4,.08); s.rit(palma,'X...X...X.X.X...',range(8,16),.30,.15,.25)
  s.bajo(pr,'0--0--5-0--08-5-',g=.55)
  s.mel(flauta,'9:3 9:1 8:2 7:2 9:4 11:4|11:3 9:1 8:2 9:2 7:8|8:3 8:1 6:2 8:2 10:4 8:4|10:2 9:2 8:2 6:2 8:8|9:3 9:1 11:2 9:2 12:4 11:4|14:3 12:1 11:2 9:2 11:8|10:2 12:2 10:2 9:2 10:4 12:4|11:2 10:2 9:2 8:2 11:8',(0,),0,.27,.2,.3)
  for b,q in((8,'14:2 14:2 13:2 11:2 13:4 .:4'),(10,'13:2 13:2 11:2 10:2 13:4 .:4'),(12,'10:2 12:2 10:2 9:2 10:4 .:4'),(14,'14:2 13:2 11:2 9:2 11:4 .:4')): s.mel(trompeta,q,(b,),-1,.24,-.1,.3)
  for b,q in((9,'7/9/11:3 7/9/11:3 8/10/12:2 7/9/11:8'),(11,'6/8/10:3 6/8/10:3 8/10/13:2 6/8/10:8'),(13,'8/11/13:3 8/11/13:3 9/11/13:2 8/11/13:8'),(15,'7/9/11:3 7/9/11:3 6/8/11:2 7/9/14:8')): s.mel(coro,q,(b,),0,.22,0,.35,leg=1.05)
  s.riff(pr,['X--x..x.X--x.xx.','X--x..x.X---X---'],-1,.2); bateria(s,g=.9); return s
def arrozal():
  s=Tema(128,50,ARM,sala_=(1.9,5200)); pr=[0,0,3,3,0,0,4,4,5,5,3,3,4,4,0,0]
  s.mel(talempong,'0:2 2:2 4:2 2:2 3:2 4:2 2:2 1:2',ALL,1,.24,-.4,.25); s.mel(talempong,'.:1 4:2 7:2 4:2 5:2 7:2 4:2 2:2 4:1',ALL,1,.19,.4,.25)
  s.rit(klong,'X..o..x.X.oo..x.',None,.58,.05,.2,alt=lambda v:klong(v,True)); s.rit(ching,'....x.......x...',None,.3,.3,.3); [s.on(gong(73,1,3),b*16,.30,0,.35) for b in range(0,16,2)]; s.rit(maraca,'..x...x...x...x.',None,.18,-.3)
  s.bajo(pr,'0---..0-5---..8-',g=.52)
  s.mel(suling,'~7:6 8:1 9:1 11:8|~12:3 11:1 9:4 8:2 9:2 7:4|~10:6 9:1 8:1 10:4 12:4|~11:12 .:4|~14:6 13:1 12:1 11:8|~12:2 11:2 9:2 8:2 9:8|~11:3 12:1 13:4 12:2 11:2 10:2 8:2|~11:12 .:4',(0,),0,.30,.12,.45); s.mel(suling,'~12:4 14:4 16:8|~15:3 14:1 12:4 14:8|~10:4 12:4 14:4 12:4|~13:2 12:2 11:2 10:2 12:8|~11:3 13:1 15:4 13:4 11:4|~12:2 11:2 10:2 11:2 8:8|~9:2 8:2 7:2 6:2 7:2 9:2 8:2 6:2|~7:12 .:4',(8,),0,.30,.12,.45)
  s.riff(pr,['x.xxX---x.xxx.x.','x.xxX-----X-X---']); bateria(s,doble=True,g=.9); s.rit(taiko,'X..x..x.X..x..xx',None,.4,-.3,.2,1); return s
def arena():
  s=Tema(156,52,FRIGD,sala_=(1.7,5600)); pr=[0,0,1,1,0,0,6,6,3,3,0,0,1,6,0,0]
  s.rit(kick,'X.....x.X.x.....',None,.58); s.rit(snare,'....X..x....X.x.',None,.34,.05,.16); s.rit(maraca,'x.x.x.x.x.x.x.x.',None,.2,.4); s.rit(palma,'....x.......x...',range(8,16),.28,-.2,.25)
  s.bajo(pr,'0-0-0-0-5-5-8-5-',g=.55)
  tre=lambda t:' '.join(' '.join([f"{a}:1"]*int(d)) if a!='.' else q for q in t.replace('|',' ').split() for a,_,d in[q.partition(':')])
  s.mel(surf,tre('7:6 8:2 9:6 8:2|7:4 6:4 7:8|8:6 9:2 10:6 9:2|8:4 7:4 8:8|11:6 10:2 9:6 8:2|9:4 8:4 7:8|6:4 8:4 10:4 8:4|9:4 8:4 6:8'),(0,),0,.34,.25,.35)
  s.mel(trompeta,'14:3 14:1 14:2 13:2 14:4 16:4|15:2 14:2 13:2 11:2 13:8|11:3 11:1 11:2 12:2 14:4 12:4|11:2 9:2 8:2 9:2 11:8|15:3 15:1 15:2 14:2 15:4 12:4|13:2 12:2 11:2 10:2 13:8|14:2 13:2 11:2 9:2 8:2 9:2 8:2 6:2|7:8 !14:2 .:6',(8,),-1,.24,-.1,.32); s.mel(trompeta,'9:3 9:1 9:2 8:2 9:4 11:4|10:2 9:2 8:2 6:2 8:8|9:3 9:1 9:2 10:2 11:4 10:4|9:2 7:2 6:2 7:2 9:8|10:3 10:1 10:2 9:2 10:4 8:4|10:2 8:2 6:2 8:2 10:8|11:2 9:2 8:2 7:2 6:2 7:2 6:2 4:2|4:8 !11:2 .:6',(8,),-1,.16,.25,.32)
  for b,r in enumerate(pr): s.mel(guitarra,f'.:4 {r+7}/{r+9}/{r+11}:4 .:4 {r+7}/{r+9}/{r+11}:4',(b,),-1,.22,-.4,.2,leg=.5)
  s.riff(pr,['x.xxx.xxX---x.x.','x.xxx.xxX---X---']); bateria(s,doble=True,g=.9); return s
def victoria():
  s=Tema(108,50,MAYOR,8); pr=[0,3,4,0,5,3,4,0]
  s.rit(taiko,'X..x..x.X..x.xx.',None,.5,-.2,.25); s.rit(snare,'....X.......X.xx',None,.25,.1,.2); s.rit(kick,'X.....x.X.......',None,.5); s.rit(hat,'x.x.x.x.x.x.x.x.',None,.16,.3); s.bajo(pr,'0--0--5-8--0--5-',g=.55); [s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.16,0,.4) for b,r in enumerate(pr)]
  s.mel(trompeta,'7:3 7:1 7:2 9:2 11:8|10:3 9:1 10:2 12:2 14:8|13:3 11:1 8:2 11:2 13:4 11:4|14:12 .:4|12:3 12:1 12:2 11:2 9:4 12:4|10:3 12:1 14:2 12:2 10:8|11:3 10:1 9:2 8:2 11:4 13:4|14:12 .:4',(0,),0,.24,.05,.35); s.mel(koto,'7:2 9:2 11:2 14:2 11:2 9:2 7:2 9:2|10:2 12:2 14:2 17:2 14:2 12:2 10:2 12:2|11:2 13:2 15:2 18:2 15:2 13:2 11:2 13:2|7:2 9:2 11:2 14:2 16:4 14:4',(0,4),0,.24,-.35,.35); return s
def acabalo():
  s=Tema(76,45,MENOR,4,sala_=(3.,3000)); s.rit(odaiko,'X..x........X..x',None,.8,0,.3); s.rit(taiko,'..............x.',None,.3,.3,.3)
  [s.mel(coro,q,(b,),0,.2,0,.6) for b,q in enumerate(('0/1:16','0/3:16','1/5:16','0/4:16'))]; s.mel(shamisen,'.:8 7:2 8:6|.:8 7:2 5:6|.:8 8:2 9:6|.:12 8:2 7:2',(0,),0,.3,.2,.5); s.mel(pad,'0/7:16',range(4),-1,.3,0,.4,cut=500); return s
def bosque():
  s=Tema(96,50,HIRA,sala_=(2.8,4200)); pr=[0,0,3,3,1,1,0,0,4,4,3,3,2,1,0,0]
  s.rit(odaiko,'X.........x.....',None,.55,0,.4); s.rit(madera,'...x.......x..x.',None,.22,.5,.45); s.rit(shime,'......x.....x.xx',(3,7,11,15),.2,-.4,.35); s.rit(marco,'X..x..x.X..x..x.',range(8,16),.34,-.2,.25)
  s.bajo(pr,'0-------0---5---',g=.42)
  for b,r in enumerate(pr): s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.14,0,.45); s.mel(koto,f'{r+5}:3 {r+7}:3 {r+9}:2 {r+7}:4 {r+4}:4',(b,),0,.24,-.35,.45)
  s.mel(suling,'~9:8 8:4 7:4|~5:12 .:4|~8:6 7:2 5:4 3:4|~5:12 .:4|~6:6 7:2 8:4 9:4|~8:12 .:4|~7:4 5:4 4:4 3:4|~5:12 .:4',(0,),0,.28,.15,.55)
  s.mel(suling,'~12:8 10:4 9:4|~8:6 9:2 10:8|~10:6 9:2 8:4 7:4|~8:12 .:4|~7:4 8:4 9:4 10:4|~8:6 7:2 6:8|~7:4 5:4 4:4 5:4|~5:12 .:4',(8,),0,.28,.15,.55)
  s.riff(pr,['X-----x.X---x.x.','X---x.xxX-------'],-1,.22); s.rit(kick,'X..x..x.X.x..x..',None,.58,0,.05,1); s.rit(snare,'....X.......X...',None,.42,0,.2,1); s.rit(taiko,'X..x..x.X..x.xxx',None,.45,-.3,.25,1); s.rit(hat,'x.x.x.x.x.x.x.x.',None,.24,.35,.05,1); [s.on(crash(),b*16,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def muelle():
  s=Tema(104,50,DORICO,16,12,3,sala_=(2.0,4800)); pr=[0,0,3,3,6,6,0,0,2,2,3,3,6,4,0,0]
  s.rit(marco,'X..x..x..x..',None,.42,-.1,.25,alt=lambda v:marco(v,True)); s.rit(madera,'......x....x',None,.18,.4,.35); s.rit(cencerro,'...........x',(3,11),.12,-.5,.5)
  s.bajo(pr,'0-----5--8--',g=.5)
  for b,r in enumerate(pr): s.mel(acordeon,f'{r+2}/{r+4}/{r+7}:3 .:3 {r+2}/{r+4}/{r+7}:3 .:3',(b,),0,.10,-.35,.25,leg=.85); s.mel(pad,f'{r}/{r+4}:12',(b,),0,.09,0,.4)
  s.mel(morin,'7:3 9:3 11:6|10:3 9:3 7:6|10:3 12:3 13:6|12:9 .:3|13:3 12:3 10:6|8:3 10:3 13:6|11:3 9:3 8:3 6:3|7:9 .:3',(0,),0,.36,.12,.42)
  s.mel(acordeon,'14:6 13:3 11:3|9:9 .:3|10:3 12:3 14:6|12:9 .:3|13:6 12:3 10:3|11:6 8:6|11:3 9:3 8:3 6:3|7:9 .:3',(8,),0,.20,.15,.35); s.mel(morin,'9:12|11:12|10:12|10:12|8:12|8:12|7:12|7:9 .:3',(8,),0,.16,-.3,.4)
  s.riff(pr,'X--x.xX--x.x',-1,.2); s.rit(kick,'X..x.xX..x.x',None,.55,0,.05,1); s.rit(snare,'...X.....X..',None,.4,0,.16,1); s.rit(hat,'x.xx.xx.xx.x',None,.24,.35,.05,1); [s.on(crash(),b*12,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def abismo():
  s=Tema(126,46,FRIGD,sala_=(3.2,3800)); pr=[0,0,1,1,0,0,6,6,3,3,1,1,5,6,0,0]
  s.rit(odaiko,'X.....x...x.....',None,.7,0,.4); s.rit(taiko,'....x...X..x..xx',None,.4,-.3,.35); [s.on(gong(58,1,5),b*16,.42,0,.5) for b in(0,4,8,12)]
  s.bajo(pr,'0---0-0-0---1-0-',g=.55)
  for b,r in enumerate(pr): s.mel(coro,f'{r}/{r+4}/{r+7}:16',(b,),0,.20,0,.6); s.mel(organo,f'{r}/{r+2}/{r+4}:16',(b,),-1,.12,0,.45); s.mel(campana,f'.:4 {r+9}:4 .:2 {r+7}:6',(b,),1,.10,.4,.6)
  s.mel(coro,'7:12 8:4|9:12 8:4|8:8 10:8|9:12 .:4|11:12 9:4|8:8 7:8|6:8 8:8|7:12 .:4',(0,),1,.17,.1,.6)
  s.mel(trompeta,'14:8 12:4 11:4|11:12 .:4|13:8 12:4 10:4|12:12 .:4|12:8 13:4 14:4|15:8 13:8|13:4 11:4 9:4 8:4|7:12 .:4',(8,),-1,.22,-.12,.5); s.mel(coro,'9:16|7:16|8:16|8:16|7:16|8:16|8:16|7:12 .:4',(8,),0,.16,.25,.6)
  s.riff(pr,['x.xxX---x.xxx.x.','x.xxx.xxX---X---']); bateria(s,doble=True); return s
def recuerdo():
  s=Tema(72,57,MAYOR,8,sala_=(2.8,4200)); pr=[0,4,5,3,0,4,3,0]
  for b,r in enumerate(pr): s.mel(guzheng,f'{r}:2 {r+4}:2 {r+7}:2 {r+9}:2 {r+7}:2 {r+4}:2 {r+2}:2 {r+4}:2',(b,),-1,.26,-.25,.45); s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),-1,.12,0,.45)
  s.mel(flauta,'9:6 8:2 7:4 4:4|6:6 7:2 8:8|7:6 6:2 5:4 4:4|3:12 .:4|9:6 10:2 11:4 9:4|8:6 7:2 6:8|5:4 6:4 7:4 5:4|7:12 .:4',(0,),0,.22,.15,.55); s.mel(campana,'14:8 11:8|.:16|12:8 9:8|.:16',(0,4),0,.10,.4,.6); s.bajo(pr,'0-------5-------',g=.32); return s
def combate(s,pr,fuerte=1.):
  """Capa que entra con los golpes: tambores graves, cuerdas en ráfaga y metales al cambio de frase."""
  q=s.spb; c=2; P=dict(((16,('X..x..X.x..X..x.','x.x.X.x.x.x.X.xx','xxxxXxxxXxXxXXXX')),(12,('X..x.xX..x.x','x.xX.xx.xX.x','xxxXxxXxXXXX')),(14,('X...x.X...x.x.','x.x.X.x.x.X.xx','xxxxXxxxXxXXXX'))))[q]
  n4=[b for b in range(s.bars) if b%4==3]; s.rit(taiko,P[0],[b for b in range(s.bars) if b not in n4],.62*fuerte,-.1,.22,c); s.rit(taiko,P[2],n4,.52*fuerte,-.1,.22,c); s.rit(pandero,P[1],None,.30,.35,.12,c); s.rit(tom(43),P[2],n4,.45,.3,.2,c); s.rit(odaiko,'X'+'.'*(q-1),None,.7*fuerte,0,.3,c)
  for b in range(s.bars):
    r=pr[b%len(pr)]; g=[r,r,r+4,r,r+2,r,r+4,r+5,r,r,r+4,r,r+7,r+5,r+4,r+2][:q]; s.mel(staccato,' '.join(f"{'!' if k%4==0 else ''}{z}:1" for k,z in enumerate(g)),(b,),0,.20,.25,.25,c)
    if b%4==0: s.mel(metales,f'!{r}/{r+4}/{r+7}:2 .:{q-2}',(b,),0,.24,-.2,.4,c); s.on(crash(),b*q,.24,.3,.25,c)
  for b in n4: s.on(subida(q*s.st*.98),b*q,.35,0,.2,c)
def portada():
  s=Tema(132,50,MENOR,sala_=(2.6,4800)); pr=[0,0,5,5,6,6,4,4,0,0,5,5,3,6,4,4]
  s.rit(odaiko,'X.....X...X.....',None,.8,0,.4); s.rit(taiko,'X..x..x.X..x.xxx',None,.55,-.3,.3); s.rit(shime,'x.xxx.xxx.xxx.xx',range(8,16),.22,.35,.2); [s.on(crash(),b*16,.3,.2,.3) for b in(0,4,8,12)]; [s.on(gong(65,1),b*16,.35,0,.4) for b in(0,8)]
  s.bajo(pr,'0---0---0-0-5-8-',g=.5)
  for b,r in enumerate(pr): s.mel(staccato,' '.join(f'{r+k}:1' for k in(0,0,4,0,2,0,4,0,7,0,4,0,2,4,2,0)),(b,),0,.20,.2,.25); s.mel(coro,f'{r}/{r+4}/{r+7}:16',(b,),0,.15,0,.5)
  s.mel(metales,'7:6 9:2 11:8|9:4 8:4 7:8|12:6 11:2 9:4 12:4|14:12 .:4|13:6 12:2 10:4 13:4|15:8 13:8|11:4 13:4 15:4 13:4|11:12 .:4',(0,),0,.26,-.05,.4); s.mel(metales,'14:6 16:2 18:8|16:4 15:4 14:8|12:4 14:4 16:4 19:4|18:12 .:4|17:6 16:2 14:4 17:4|19:8 17:4 15:4|18:8 15:4 13:4|!18:12 .:4',(8,),0,.28,-.05,.4); s.mel(shaku,'~14:12 12:4|~11:16|~12:8 14:8|~16:12 .:4',(4,),1,.13,.35,.5)
  s.riff(pr,['X--x.xX---x.xx..','x.xx.xX-----X---'],-1,.22); bateria(s,doble=True,g=.9); return s
def pantano():
  s=Tema(100,50,HIRA,sala_=(2.4,4600)); pr=[0,0,3,3,0,0,4,4,2,2,3,3,1,1,0,0]
  s.rit(odaiko,'X.....x.X.......',None,.75,0,.35); s.rit(taiko,'x.xxX.x.x.xxX.xx',(3,7,11,15),.42,-.3,.25); s.rit(lambda v:guiro(.13,v),'....x.......x..x',None,.26,.45,.35); s.rit(lambda v:guiro(.06,v),'..x...xx..x.....',(1,3,5,9,13),.2,-.5,.4); s.rit(madera,'X.x.X.x.X.xxXxxx',(7,15),.30,.2,.35)
  s.bajo(pr,'0-----0---5---0-',g=.5)
  for b,r in enumerate(pr): s.mel(koto,f'{r+5}:2 {r+7}:2 {r+9}:2 {r+7}:2 {r+10}:2 {r+9}:2 {r+7}:2 {r+4}:2',(b,),0,.26,-.32,.35); s.mel(pad,f'{r}/{r+4}:16',(b,),0,.10,0,.4)
  s.mel(shaku,'~9:8 8:4 7:4|~5:12 .:4|~8:6 9:2 10:8|~8:12 .:4|~12:8 10:4 9:4|~10:12 .:4|~9:4 8:4 6:4 4:4|~5:12 .:4',(0,),0,.34,.12,.5); s.mel(shamisen,'12:2 12:1 13:1 14:2 12:2 10:2 9:2 10:4|9:2 8:2 7:2 5:2 7:6 .:2|10:2 10:1 12:1 13:2 12:2 10:2 9:2 8:4|10:2 9:2 8:2 6:2 8:6 .:2|13:2 12:2 11:2 9:2 8:2 9:2 11:4|10:2 9:2 8:2 6:2 5:6 .:2|9:2 8:2 6:2 4:2 6:2 8:2 9:4|7:2 8:2 7:2 5:2 !5:6 .:2',(8,),0,.42,.15,.3)
  s.riff(pr,['X-----x.X---x.xx','X---x.xxX-------'],-1,.22); s.rit(kick,'X.....x.X.x.....',None,.62,0,.05,1); s.rit(snare,'....X.......X..x',None,.42,0,.16,1); s.rit(hat,'x.x.x.x.x.x.x.x.',None,.26,.35,.05,1); s.rit(taiko,'X..x..x.X..x.xxx',None,.42,-.3,.2,1); [s.on(crash(),b*16,.26,-.3,.2,1) for b in(0,4,8,12)]; return s
def ultima():
  s=Tema(164,48,ARM,sala_=(2.6,4600)); pr=[0,0,5,5,3,3,4,4,0,0,5,5,1,1,4,4]
  s.rit(kick,'X...X...X...X.x.',None,.6); s.rit(snare,'....X.......X...',None,.38,.05,.16); s.rit(odaiko,'X.......X.......',None,.6,0,.35); [s.on(gong(58,1,5),b*16,.35,0,.45) for b in(0,8)]; s.bajo(pr,'0-0-0-0-0-0-5-8-',g=.55)
  for b,r in enumerate(pr): s.mel(coro,f'{r}/{r+2}/{r+4}:16',(b,),0,.22,0,.55); s.mel(organo,f'{r}/{r+4}:16',(b,),-1,.11,0,.4); s.mel(staccato,' '.join(f'{r+k}:1' for k in(0,2,4,7,4,2,0,2,4,7,9,7,4,2,4,2)),(b,),0,.24,.25,.25)
  s.mel(metales,'7:8 6:4 7:4|9:12 8:4|12:8 11:4 9:4|8:12 .:4|10:8 9:4 8:4|10:8 12:8|11:8 13:4 11:4|13:12 .:4|14:6 13:2 14:4 16:4|18:12 16:4|19:6 18:2 16:4 14:4|16:12 .:4|15:8 14:4 12:4|15:4 16:4 17:4 15:4|18:8 16:4 13:4|!18:12 .:4',(0,),0,.27,-.1,.42); s.mel(coro,'14:16|14:16|12:16|12:16|10:16|12:16|11:16|11:12 .:4',(0,8),0,.15,.2,.6)
  s.riff(pr,['x.xxx.xxX--xx.xx','x.xxx.xxX---X-X-']); s.rit(kick,'XxxxXxxxXxxxXxxx',None,.5,0,.04,1); s.rit(snare,'....X.......X.xx',None,.4,0,.14,1); s.rit(hat,'x.x.x.x.x.x.x.x.',None,.28,.35,.05,1); [s.on(crash(),b*16,.32,-.3,.22,1) for b in range(0,16,2)]; return s
def tension():
  s=Tema(92,48,ARM,8,sala_=(2.8,4200)); pr=[0,0,1,1,0,0,4,4]
  s.rit(lambda v:timbal(hz(36),.3,v)*2.2,'X.....x.X.......',None,.5,0,.4); s.rit(odaiko,'X...............',(0,4),.6,0,.4); s.rit(madera,'....x.......x.x.',(1,3,5,7),.18,.5,.4)
  for b,r in enumerate(pr): s.mel(tremolo,f'{r+7}/{r+9}:16',(b,),0,.20,.2,.45); s.mel(chelo,f'{r}:16',(b,),-1,.24,-.2,.35); s.mel(pizz,f'{r}:2 .:2 {r+4}:2 .:2 {r+2}:2 .:2 {r+6}:2 .:2',(b,),0,.24,.3,.35)
  s.mel(violin,'~11:12 10:4|~9:16|~12:10 11:2 9:4|~8:12 .:4|~11:8 13:8|~14:16|~13:8 11:4 10:4|~11:12 .:4',(0,),0,.13,.1,.5); return s
def tristeza():
  s=Tema(66,50,MENOR,8,sala_=(3.,4000)); pr=[0,5,2,6,0,5,3,4]
  for b,r in enumerate(pr): s.mel(piano,f'{r}:2 {r+4}:2 {r+7}:2 {r+9}:2 {r+11}:2 {r+9}:2 {r+7}:2 {r+4}:2',(b,),0,.34,-.15,.4); s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.13,.1,.45); s.mel(chelo,f'{r}:16',(b,),-1,.18,.2,.35)
  s.mel(violin,'~9:6 8:2 7:8|~9:4 10:4 12:8|~11:6 9:2 7:4 9:4|~8:12 .:4|~14:6 13:2 11:4 9:4|~12:8 9:8|~10:4 9:4 7:4 8:4|~7:12 .:4',(0,),0,.26,.12,.5); return s
def traicion():
  s=Tema(104,47,FRIGD,8,sala_=(2.4,4400)); pr=[0,0,1,1,5,5,1,1]
  s.rit(odaiko,'X..X..X...X.X...',None,.75,0,.35); s.rit(taiko,'xxxxxxxxxxxxxxxx',(3,7),.4,-.2,.25); s.rit(kick,'X.......X.......',None,.5); [s.on(gong(62,1,5),b*16,.4,0,.45) for b in(0,4)]; s.bajo(pr,'0-----0-1-----0-',g=.55)
  for b,r in enumerate(pr): s.mel(tremolo,f'{r}/{r+1}/{r+4}:16',(b,),1,.18,.2,.45); s.mel(coro,f'{r}/{r+4}:16',(b,),0,.15,0,.55)
  s.mel(metales,'!7:3 !7:3 8:10|.:16|!8:3 !8:3 10:10|.:16|!12:3 !12:3 11:10|.:8 9:8|!8:4 7:4 6:8|7:12 .:4',(0,),-1,.32,-.1,.4); s.mel(piano,'.:8 14:2 15:2 14:2 12:2|14:12 .:4|.:8 15:2 16:2 15:2 13:2|15:12 .:4',(0,4),0,.24,.3,.45); return s
def alianza():
  s=Tema(116,50,MIXO,8,sala_=(2.2,5000)); pr=[0,0,6,3,0,4,6,0]
  s.rit(snare,'X..xX.xxX..xX.xx',None,.24,.1,.25); s.rit(taiko,'X.....x.X.....xx',None,.55,-.2,.25); s.rit(kick,'X.......X.......',None,.5); [s.on(crash(),b*16,.28,.3,.3) for b in(0,4)]; s.bajo(pr,'0--0--5-8--0--5-',g=.5)
  for b,r in enumerate(pr): s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.15,0,.4); s.mel(staccato,' '.join(f'{r+k}:2' for k in(0,4,7,4,2,4,7,4)),(b,),0,.18,.25,.25)
  s.mel(trompa,'7:4 9:4 11:8|14:6 13:2 11:8|13:6 12:2 10:4 9:4|10:12 .:4|11:4 13:4 14:8|15:6 14:2 11:8|13:4 12:4 10:4 13:4|14:12 .:4',(0,),0,.34,-.1,.4); s.mel(trompeta,'14:12 .:4|18:12 .:4|17:8 16:8|17:12 .:4|18:16|18:8 15:8|17:8 20:8|21:12 .:4',(0,),-1,.12,.2,.4); return s
def esperanza():
  s=Tema(84,53,MAYOR,8,sala_=(2.8,4600)); pr=[0,4,5,3,0,4,3,0]
  for b,r in enumerate(pr): s.mel(arpa,f'{r}:2 {r+4}:2 {r+7}:2 {r+9}:2 {r+11}:2 {r+9}:2 {r+7}:2 {r+4}:2',(b,),0,.30,-.3,.4); s.mel(pad,f'{r}/{r+2}/{r+4}:16',(b,),0,.18,.05,.45); s.mel(chelo,f'{r}:12 {r+4}:4',(b,),-1,.18,.2,.35)
  s.mel(flauta,'9:6 11:2 14:8|13:6 11:2 8:8|12:4 14:4 16:4 14:4|12:12 .:4|11:4 14:4 16:8|15:6 13:2 11:8|10:4 12:4 14:4 13:4|14:12 .:4',(0,),0,.24,.15,.5); s.mel(violin,'14:16|13:16|14:16|15:16|16:16|15:16|15:8 13:8|14:12 .:4',(0,),0,.11,-.1,.5); s.rit(ride,'x...x...x...x...',range(4,8),.14,.3,.3); s.rit(timb_:=(lambda v:timbal(hz(41),.4,v)*2.),'X...............',(4,6),.4,0,.4); return s
TEMAS=dict(portada=portada,pantano=pantano,ultima=ultima,tension=tension,tristeza=tristeza,traicion=traicion,alianza=alianza,esperanza=esperanza,bosque=bosque,muelle=muelle,abismo=abismo,recuerdo=recuerdo,menu=menu,seleccion=seleccion,dojang=dojang,bangkok=bangkok,templo=templo,gimnasio=gimnasio,estepa=estepa,tatami=tatami,palestra=palestra,roda=roda,arrozal=arrozal,arena=arena,victoria=victoria,acabalo=acabalo)
# acordes por compás de los temas de pelea, para la capa de ritmo
PELEA=dict(dojang=[0,0,3,3,0,0,2,3,4,4,2,2,3,3,0,0],bangkok=[0,0,3,0,0,0,4,4,3,3,0,0,6,6,4,4],templo=[0,0,4,4,2,2,3,3,4,4,2,2,3,3,0,0],gimnasio=[0,0,4,4,4,4,0,0,3,3,0,0,4,4,0,0],estepa=[0,0,1,1,0,0,4,4,3,3,2,2,4,4,0,0],tatami=[0,0,4,4,0,0,1,1,3,3,4,4,2,2,1,1],palestra=[0,0,1,0,3,3,1,0,6,6,0,0,1,1,0,0],roda=[0,0,6,6,0,0,3,4,0,0,6,6,3,4,0,0],arrozal=[0,0,3,3,0,0,4,4,5,5,3,3,4,4,0,0],arena=[0,0,1,1,0,0,6,6,3,3,0,0,1,6,0,0],bosque=[0,0,3,3,1,1,0,0,4,4,3,3,2,1,0,0],muelle=[0,0,3,3,6,6,0,0,2,2,3,3,6,4,0,0],abismo=[0,0,1,1,0,0,6,6,3,3,1,1,5,6,0,0],pantano=[0,0,3,3,0,0,4,4,2,2,3,3,1,1,0,0],ultima=[0,0,5,5,3,3,4,4,0,0,5,5,1,1,4,4])
TEMPO={}
if __name__=='__main__':
  p='scripts/sonido/duraciones.json'; D=json.load(open(p)) if os.path.exists(p) else {}
  for n in sys.argv[1:] or TEMAS:
    s=TEMAS[n]()
    if n in PELEA: combate(s,PELEA[n])
    D[n]=round(s.cierra(n),5)
  json.dump(D,open(p,'w'))
  # las duraciones exactas del bucle y las capas que tiene cada tema, para el motor de audio
  capas_={n:''.join(k[0] for k in('ritmo','furia') if os.path.exists(OUT+f'musica/{n}-{k}.mp3')) for n in D}
  open('src/features/audio/temas.json','w').write(json.dumps({n:[D[n],capas_[n],TEMPO.get(n,0)] for n in D},indent=1))
