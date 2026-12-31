"""Los mismos nombres de `instrumentos`, pero tocados con muestras grabadas (MuseScore General y FluidR3, licencia MIT) mediante FluidSynth.
Se instalan con: apt install fluidsynth musescore-general-soundfont fluid-soundfont-gm && pip install pyfluidsynth"""
from instrumentos import *
import instrumentos as syn, fluidsynth
_S=fluidsynth.Synth(samplerate=float(SR),gain=.6); _MS=_S.sfload('/usr/share/sounds/sf3/MuseScore_General_Full.sf3'); _FR=_S.sfload('/usr/share/sounds/sf2/FluidR3_GM.sf2')
_S.set_reverb(0,0,0,0) if hasattr(_S,'set_reverb') else None
fluidsynth.fluid_settings_setint(_S.settings,b'synth.reverb.active',0) if hasattr(fluidsynth,'fluid_settings_setint') else None
@lru_cache(6000)
def _toca(font,bank,prog,key,vel,ms,cola):
  _S.program_select(0,font,bank,prog); _S.cc(0,91,0); _S.cc(0,93,0); _S.cc(0,64,0); _S.noteon(0,int(key),int(vel)); a=_S.get_samples(int(ms*SR/1000)); _S.noteoff(0,int(key)); b=_S.get_samples(int(cola*SR)); _S.all_sounds_off(0) if hasattr(_S,'all_sounds_off') else None; _S.get_samples(2048); x=np.concatenate([a,b]).reshape(-1,2).astype(np.float64).mean(1)/32768; n=min(len(x),int(.03*SR)); x[-n:]*=np.linspace(1,0,n); return x
def muestra(prog,font=None,bank=0,cola=.35,oct=0,gan=1.,minimo=.0,largo=None):
  font=_MS if font is None else font
  def ins(f,d,v=1,**k):
    m=69+12*np.log2(f/440)+12*oct; key=int(np.clip(round(m),12,115)); d=max(d,minimo); y=_toca(font,bank,prog,key,int(np.clip(58+v*46,20,122)),int((largo or d)*1000),cola); df=m-key; b=k.get('bend',0)
    if abs(df)>.02 or b or k.get('scoop'):
      t=np.arange(len(y))/SR; r=2**((df+b*np.exp(-t/.055)-k.get('scoop',0)*.5*np.exp(-t/.05))/12); y=np.interp(np.minimum(np.cumsum(r),len(y)-1),np.arange(len(y)),y)
    return y*v*gan
  return ins
def junta(*L):
  """Varias voces a la vez: (instrumento, volumen)."""
  def ins(f,d,v=1,**k):
    Y=[i(f,d,v,**k)*g for i,g in L]; n=max(map(len,Y)); o=np.zeros(n)
    for y in Y: o[:len(y)]+=y
    return o
  return ins
# ── melódicos ──
koto=muestra(107,cola=.9,minimo=.5); guzheng=junta((muestra(107,cola=1.4,minimo=.8),1.),(muestra(46,cola=1.2,minimo=.6),.45)); gayageum=junta((muestra(107,_FR,cola=1.,minimo=.5),1.),(muestra(24,cola=.8),.35))
shamisen=junta((muestra(106,cola=.4),1.),(muestra(105,cola=.3),.35)); bouzouki=junta((muestra(25,cola=.6),1.),(muestra(105,cola=.4),.5)); guitarra=muestra(24,cola=.6); surf=muestra(27,cola=.5)
_bE=muestra(34,cola=.10); _bF=muestra(33,cola=.10)
def bajo(f,d,v=1,**k): y=_bE(f,d,v); z=_bF(f,d,v); n=min(len(y),len(z)); x=y[:n]+z[:n]*.7; x/=np.abs(x).max()+1e-9; return np.tanh(x*1.5)*.62*v
contra_=muestra(43,cola=.25)
_dA=muestra(30,cola=.10); _dB=muestra(29,cola=.10); _pm=muestra(28,cola=.05)
def disto(notes,d,v=1,mute=False,**k):
  L=[(_pm if mute else _dA)(f,d,1)+(0 if mute else _dB(f,d,1)*.6) for f in notes]; y=np.zeros(max(map(len,L)))
  for q in L: y[:len(q)]+=q
  y/=np.abs(y).max()+1e-9; y=hp(y,85); y=np.tanh(lp(y,4200)*(8 if mute else 3.2)); s=syn.disto(notes,d,1,mute); n=max(len(y),len(s)); o=np.zeros(n); o[:len(y)]+=y*.62; o[:len(s)]+=s*.55; o=pk(pk(lp(hp(o,95),5200,3),2400,1.1,3),450,1.1,-3); return o*env(len(o),.001,.02)*v*.55
flauta=muestra(73,cola=.25); shaku=junta((muestra(77,cola=.35),1.),(muestra(75,cola=.3),.25)); suling=junta((muestra(75,cola=.3),1.),(muestra(73,cola=.2),.4)); pi=junta((muestra(111,cola=.15),1.),(muestra(68,cola=.15),.35))
trompeta=junta((muestra(56,cola=.18),1.),(muestra(61,cola=.2),.55)); metales=junta((muestra(61,cola=.3),1.),(muestra(57,cola=.3),.7),(muestra(60,cola=.35),.6)); trompa=muestra(60,cola=.4)
acordeon=muestra(21,cola=.10); morin=junta((muestra(110,cola=.2),1.),(muestra(42,cola=.25),.5)); violin=muestra(40,cola=.3); chelo=muestra(42,cola=.4)
cuerdas=junta((muestra(48,cola=.6),1.),(muestra(49,cola=.8),.5)); tremolo=muestra(44,cola=.3); pizz=muestra(45,cola=.3)
def staccato(f,d,v=1,**k): return cuerdas(f,min(d,.11),v)*1.1
coro=junta((muestra(52,cola=.7),1.),(muestra(53,cola=.6),.35)); organo=muestra(19,cola=.4); campana=muestra(14,cola=2.); celesta=muestra(8,cola=1.); arpa=muestra(46,cola=1.2); piano=muestra(0,cola=.7); talempong=junta((muestra(11,cola=.8),.8),(muestra(12,cola=.5),.8)); steel=muestra(114,cola=.7)
def pad(f,d,v=1,**k): y=cuerdas(f,d,v*.9); c=k.get('cut',0); y=y*env(len(y),.12,.3); return lp(y,c) if c else y
# ── percusión: juego estándar (0), de potencia (16) y orquestal (48) ──
def perc(key,prog=0,cola=.6,gan=1.,font=None):
  font=_MS if font is None else font
  return lambda v=1,*a,**k:_toca(font,128,prog,key,int(np.clip(40+v*84,20,127)),60,cola)*gan*(.55+.45*v)
def capas(*L):
  def fn(v=1,*a,**k):
    Y=[f(v)*g for f,g in L]; n=max(map(len,Y)); o=np.zeros(n)
    for y in Y: o[:len(y)]+=y
    return o
  return fn
kick=capas((perc(36,16,.35),1.5),(perc(35,0,.3),.6),(syn.kick,.35)); snare=capas((perc(40,16,.35),1.3),(perc(38,0,.35),.8),(syn.snare,.18))
_hc,_ho=perc(42,0,.15),perc(46,0,.5); hat=lambda v=1,op=False:(_ho if op else _hc)(v)*1.1
crash=capas((perc(49,0,2.4),1.),(perc(57,0,2.4),.6)); ride=perc(51,0,1.2); platillo=perc(52,0,2.)
_tk=muestra(116,cola=1.2); _tf=muestra(116,_FR,cola=1.2)
taiko=capas((lambda v:_tk(hz(45),.3,v)*1.6,1.),(lambda v:_tf(hz(43),.3,v)*1.2,.7),(syn.taiko,.25)); odaiko=capas((lambda v:_tk(hz(36),.5,v)*1.9,1.),(lambda v:_tf(hz(33),.5,v)*1.5,.8),(syn.odaiko,.35)); shime=capas((lambda v:_tk(hz(67),.08,v)*1.2,1.),(perc(65,0,.2),.35))
palma=capas((perc(39,0,.25),1.2),(perc(39,8,.25),.6)); ching=lambda v=1,ap=True:perc(80 if ap else 81,0,.2 if ap else 1.)(v)*.9
_w=muestra(115,cola=.15); madera=lambda f=820,v=1:_w(f/2 if f>1500 else f,.05,min(1,v))*1.4 if f>5 else _w(820,.05,f)*1.4
guiro=lambda d=.12,v=1:perc(73 if d<.1 else 74,0,.3)(v)*1.1; maraca=perc(70,0,.15,1.2); cencerro=perc(56,0,.3); agogo=lambda v=1,alto=True:perc(67 if alto else 68,0,.35)(v); pandero=perc(54,0,.3)
conga=lambda v=1,a=False:perc(63 if a else 64,0,.4)(v)*1.5; klong=lambda v=1,a=False:perc(60 if a else 61,0,.4)(v)*1.4+0; bongo=perc(60,0,.3)
def janggu(v=1,a=False): return shime(v)*.8 if a else _tk(hz(50),.2,v)*1.6
def marco(v=1,a=False): return pandero(v)*.8 if a else _tk(hz(48),.2,v)*1.5
_tom=muestra(117,cola=.6); tom=lambda m:(lambda v=1:_tom(hz(m),.15,v)*1.5); timbal=muestra(47,cola=1.2)
casco=capas((lambda v:_w(hz(62),.04,v),1.),(perc(76,0,.12),.5))
def gong(f=78,v=1,d=4.5): y=syn.gong(f,v,d); z=perc(52,48,d*.8)(v); n=max(len(y),len(z)); o=np.zeros(n); o[:len(y)]+=y*.7; o[:len(z)]+=z*.6; return o
def subida(d,v=1):
  """Platillo suspendido que crece: anuncia el cambio de frase."""
  n=int(d*SR); x=np.zeros(n); i=0; k=0
  while i<n: y=perc(51,0,.5)(.2+.7*(i/n)**2); m=min(len(y),n-i); x[i:i+m]+=y[:m]*(i/n)**1.6; i+=int(.055*SR); k+=1
  return x*v*.5+hp(noise(n),4000)*np.linspace(0,1,n)**3*.12*v

# cada percusión queda al volumen que esperan los temas
def _como(fn,meta,*a):
  k=meta/(np.abs(fn(1.,*a)).max()+1e-9); return lambda v=1,*b,**q:fn(v,*b,**q)*k
kick=_como(kick,1.); snare=_como(snare,.95); hat=_como(hat,.45); crash=_como(crash,.55); ride=_como(ride,.4); taiko=_como(taiko,1.); odaiko=_como(odaiko,1.05); shime=_como(shime,.8); palma=_como(palma,.6); ching=_como(ching,.3); maraca=_como(maraca,.4); cencerro=_como(cencerro,.4)
agogo=_como(agogo,.45); pandero=_como(pandero,.5); conga=_como(conga,.85); klong=_como(klong,.9); bongo=_como(bongo,.7); janggu=_como(janggu,.9); marco=_como(marco,.95); casco=_como(casco,.6); platillo=_como(platillo,.5)
_md=madera; madera=lambda f=820,v=1:_md(f,v)*2.
_tm=tom; tom=lambda m:_como(_tm(m),.95)
