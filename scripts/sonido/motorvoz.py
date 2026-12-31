"""Motor de voz: Supertonic 3 sobre onnxruntime, con voces mezclables, semilla por toma y ritmo por frase."""
import os,json,re,numpy as np,onnxruntime as ort
from unicodedata import normalize
D=os.environ.get('ST3',os.path.join(os.path.dirname(os.path.abspath(__file__)),'st3')); SR=44100; _so=ort.SessionOptions(); _so.intra_op_num_threads=int(os.environ.get('HILOS','1')); _so.inter_op_num_threads=1
S={n:ort.InferenceSession(f'{D}/{f}.int8.onnx',_so,providers=['CPUExecutionProvider']) for n,f in(('dp','duration_predictor'),('te','text_encoder'),('ve','vector_estimator'),('vo','vocoder'))}
IX=np.fromfile(f'{D}/unicode_indexer.bin',np.int32); _b=open(f'{D}/voice.bin','rb').read(); _n,_a,_c,_m,_d,_e=np.frombuffer(_b[:48],np.int64); _v=np.frombuffer(_b[48:],np.float32); TTL=_v[:_n*_a*_c].reshape(_n,_a,_c); DP=_v[_n*_a*_c:].reshape(_m,_d,_e)
CH=512*6; LD=24*6
def voz(*p,lejos=1.):
  """Mezcla de voces: voz((0,.6),(3,.4)). Con lejos>1 la voz se aparta del promedio y gana carácter propio."""
  t=sum(w for _,w in p); g=slice(0,5) if p[0][0]<5 else slice(5,10); a,b=sum(TTL[i]*w for i,w in p)/t,sum(DP[i]*w for i,w in p)/t; m=TTL[g].mean(0); return (m+(a-m)*lejos)[None],b[None]
def ids(t,lang='es'):
  t=normalize('NFKD',t); t=re.sub(r'\s+',' ',t).strip(); t=t if re.search(r'[.!?;:,\'")…]$|>$',t) else t+'.'; t=f'<{lang}>{t}</{lang}>'; a=IX[[min(ord(c),65535) for c in t]].astype(np.int64); return np.maximum(a,0)[None]
def di(t,v,vel=1.05,sem=0,pasos=10,lang='es',calma=1.):
  """Onda a 44.1 kHz. `calma` <1 da tomas más parejas; >1, más sueltas."""
  x=ids(t,lang); m=np.ones((1,1,x.shape[1]),np.float32); d=S['dp'].run(None,dict(text_ids=x,style_dp=v[1].astype(np.float32),text_mask=m))[0]/vel; e=S['te'].run(None,dict(text_ids=x,style_ttl=v[0].astype(np.float32),text_mask=m))[0]
  n=int(d[0]*SR); L=(n+CH-1)//CH; z=(np.random.default_rng(sem).standard_normal((1,LD,L))*calma).astype(np.float32); lm=np.ones((1,1,L),np.float32); T=np.float32([pasos])
  for k in range(pasos): z=S['ve'].run(None,dict(noisy_latent=z,text_emb=e,style_ttl=v[0].astype(np.float32),text_mask=m,latent_mask=lm,current_step=np.float32([k]),total_step=T))[0]
  return S['vo'].run(None,dict(latent=z))[0].reshape(-1)[:n]
