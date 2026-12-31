"""La voz del narrador: grave, lenta y con sala grande, como quien abre un torneo. Voz sintética propia (Supertonic 3), no la de una persona real.
  ST3=… OIDO=… NISQA=… python3 scripts/sonido/narrador.py [carpeta de salida] [frase …]
Por omisión deja los archivos en public/sounds/announcer/. Los que ya existen no se repiten: para cambiar una frase, borra su mp3."""
import os,sys,json,time,subprocess,numpy as np
from scipy.signal import resample_poly
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ); _a=sys.argv; sys.argv=['x','x']; import voces as V, motorvoz as MV, oido; sys.argv=_a
SR=V.SR; SAL=sys.argv[1] if len(sys.argv)>1 else f'{AQ}/../../public/sounds/announcer'; SOLO=set(sys.argv[2:])
R=json.load(open(f'{AQ}/nombres.json'))
FRASES={'combate-1':'¡Combate uno!','combate-2':'¡Combate dos!','combate-3':'¡Combate tres!','combate-final':'¡Combate final!','inicien':'¡Inicien!','ejecutalo':'¡Ejecútalo!','sentencia':'¡Sentencia!',
 'fuera-de-combate':'¡Fuera de combate!','doble-caida':'¡Cayeron los dos!','tiempo':'¡Se acabó el tiempo!','aguantaste':'¡Aguantaste!','victoria':'¡Victoria!','nuevo-peleador':'¡Nuevo peleador!','titulo':'¡Equilibrio, fáit!','elige':'Elige a tu peleador.',
 **{f'nombre-{c["id"]}':f'¡{c["name"]}!' for c in R},**{f'gana-{c["id"]}':f'¡Gana {c["name"]}!' for c in R}}
# las que se saborean: más despacio y más graves
PESO={'sentencia':(.80,-.9),'ejecutalo':(.86,-.5),'fuera-de-combate':(.88,-.4),'titulo':(.86,-.5),'combate-final':(.86,-.5),'victoria':(.86,-.5)}
VOZ=MV.voz((6,.55),(9,.45),lejos=1.25); BAJA=2**(-2.6/12)
def cuerpo(x):
  """Pecho, presencia y una segunda garganta una quinta abajo que solo se siente."""
  x=V.pico(V.hp(x,48)); g=V.pico(V.lp(V.talla(x,.86,-6.,1.),760)); g=np.pad(g,(0,max(0,len(x)-len(g))))[:len(x)]
  y=x+.34*V.lp(x,210)+.13*V.bp(x,1600,4200)+.26*g; return np.tanh(V.pico(y)*1.55)/np.tanh(1.55)
def nave(x,seg=2.1,mez=.17):
  """Una nave de piedra: la voz va primero y seca; 55 ms después contestan las paredes."""
  n=int(seg*SR); r=np.random.default_rng(8); t=np.arange(n)/SR; c=V.lp(r.normal(0,1,n),2600)*np.exp(-t*6.9/seg); c[:int(.04*SR)]*=np.linspace(0,1,int(.04*SR)); c/=np.sqrt((c**2).sum()); ir=np.concatenate([np.zeros(int(.055*SR)),c]); x=np.pad(x,(0,int(seg*.62*SR))); w=V.fftconvolve(x,ir)[:len(x)]; return x+w*mez/max(1e-6,np.sqrt((w**2).mean()))*np.sqrt((x**2).mean())
def frase(n,t):
  f=f'{SAL}/{n}.mp3'
  if os.path.exists(f): return
  vel,st=PESO.get(n,(.94,0.)); r=BAJA*2**(st/12); d=V.limpia(t); T=[]
  for i in range(12):
    x=V.cinta(V.recorta(MV.di(V.seseo(d),VOZ,vel=vel*(1+.03*(i%3-1))/r,sem=1000+i*97+len(n)*13,pasos=12,calma=1.12)),r); y=resample_poly(x,160,441); m,sd,ra=oido.f0(y)
    p=np.abs(np.fft.rfft(y))**2; w=np.fft.rfftfreq(len(y),1/16000); fz=float(p[(w>900)&(w<4000)].sum()/p.sum()); T.append((oido.natural(x)+.05*min(ra,12)+2.2*fz-abs(m-80)/70,x,y,m,ra))
  T.sort(key=lambda q:-q[0]); ok=[(q,oido.entiende(q[2],t)) for q in T[:7]]; bien=[q for q,e in ok if e>=.86] or [max(ok,key=lambda q:q[1])[0]]; q=bien[0]; e=dict((id(a),b) for a,b in ok)[id(q)]
  z=nave(cuerpo(V.recorta(q[1]))); e_=np.sqrt((z[:int(len(q[1])*.95)]**2).mean()); z=z*.21/e_; pk=np.abs(z).max(); z=np.tanh(z*1.05)/1.05 if pk>.86 else z; m=int(.25*SR); z[-m:]*=np.linspace(1,0,m); z[:120]*=np.linspace(0,1,120)
  os.makedirs(SAL,exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','alimiter=limit=0.95:level=disabled','-c:a','libmp3lame','-b:a','112k','-f','mp3',f+'.tmp'],input=np.float32(z).tobytes(),check=True); os.replace(f+'.tmp',f)
  print(f'{n:18s} {len(q[1])/SR:.2f} s  tono {q[3]:.0f} Hz  canto {q[4]:.0f}  natural {oido.natural(q[1]):.2f}  se entiende {e:.2f}',flush=True)
if __name__=='__main__':
  t0=time.time()
  for n,t in FRASES.items():
    if not SOLO or n in SOLO: frase(n,t)
  print('listo',round(time.time()-t0),'s')
