"""Escoge la mejor toma de cada línea: que suene natural (NISQA-TTS, entrenado con lo que la gente opina de voces sintéticas), que se
entienda (Whisper) y que tenga la entonación que pide la emoción. Todo es opcional: lo que no esté instalado no opina.
  NISQA=<copia de github.com/gabrielmittag/NISQA>   OIDO=<carpeta de whisper-base de sherpa-onnx>"""
import re,os,sys,difflib,unicodedata,contextlib,io,numpy as np, parselmouth
OI=os.environ.get('OIDO',''); NI=os.environ.get('NISQA','')
try:
  import sherpa_onnx as S; W=f'{OI}/base-'; R=S.OfflineRecognizer.from_whisper(encoder=W+'encoder.int8.onnx',decoder=W+'decoder.int8.onnx',tokens=W+'tokens.txt',language='es',task='transcribe',num_threads=1) if OI else None
except Exception as ex: R=None; print('sin oído:',str(ex)[:120])
class Jurado:
  """NISQA-TTS en memoria: de 1 (robot) a 5 (persona), sin pasar por archivos."""
  def __init__(s,p='nisqa_tts.tar'):
    sys.path.insert(0,NI); import torch,librosa,tempfile,pandas as pd,soundfile as sf; from nisqa import NISQA_lib; from nisqa.NISQA_model import nisqaModel
    torch.set_num_threads(1); s.t,s.l,s.n=torch,librosa,NISQA_lib; d=tempfile.mkdtemp(); sf.write(f'{d}/a.wav',np.random.default_rng(0).normal(0,.05,48000).astype(np.float32),48000); pd.DataFrame({'deg':['a.wav']}).to_csv(f'{d}/l.csv',index=False)
    with contextlib.redirect_stdout(io.StringIO()): m=nisqaModel(dict(mode='predict_csv',pretrained_model=f'{NI}/weights/{p}',csv_file=f'{d}/l.csv',csv_deg='deg',data_dir=d,output_dir=None,num_workers=0,bs=1,ms_channel=None,tr_bs_val=1,tr_num_workers=0,deg=None))
    s.m,s.d=m.model.eval(),m.ds_val
  def __call__(s,x,sr=44100):
    d,l=s.d,s.l; f=d.ms_sr or sr; y=l.resample(np.float32(x),orig_sr=sr,target_sr=f) if f!=sr else np.float32(x)
    S_=l.amplitude_to_db(l.feature.melspectrogram(y=y,sr=f,n_fft=d.ms_n_fft,hop_length=int(f*d.ms_hop_length),win_length=int(f*d.ms_win_length),window='hann',center=True,pad_mode='reflect',power=1.,n_mels=d.ms_n_mels,fmin=0.,fmax=d.ms_fmax,htk=False,norm='slaney'),ref=1.,amin=1e-4,top_db=80.)
    if S_.shape[1]<d.seg_length+1: return 1.
    q,n=s.n.segment_specs('',S_,d.seg_length,d.seg_hop_length,None)
    with s.t.no_grad(): return float(s.m(q[None].float(),s.t.tensor([int(n)])).reshape(-1)[0])
try: J=Jurado() if NI else None
except Exception as ex: J=None; print('sin jurado:',str(ex)[:120])
def natural(x,sr=44100): return 3.5 if J is None else J(x/max(1e-6,np.abs(x).max())*.7,sr)
NUM='cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte'.split()
def nor(t):
  """Solo letras, y con el oído mexicano: z, c y s suenan igual; b y v también; la h no suena."""
  t=re.sub(r'\d+',lambda m:NUM[int(m[0])] if int(m[0])<21 else m[0],t); t=''.join(c for c in unicodedata.normalize('NFD',t.lower().replace('ñ','ny')) if not unicodedata.combining(c)); t=re.sub(r'c(?=[eiy])','s',t).replace('z','s').replace('v','b').replace('ll','y').replace('qu','k').replace('c','k').replace('h','').replace('w','gu').replace('x','ks'); return ' '.join(re.findall(r'[a-z0-9]+',t))
def f0(x,sr=16000):
  p=parselmouth.Sound(np.float64(x),sr).to_pitch_ac(time_step=.01,pitch_floor=55,pitch_ceiling=650).selected_array['frequency']; v=p[p>0]
  if len(v)<8: return 0.,0.,0.
  s=12*np.log2(v/np.median(v)); return float(np.median(v)),float(s.std()),float(np.percentile(s,95)-np.percentile(s,5))
def oye(x):
  if R is None: return ''
  s=R.create_stream(); s.accept_waveform(16000,np.float32(x)); R.decode_stream(s); return s.result.text
def canto(x,y,viva=1.):
  """Qué tan bien suena (x, a 44.1 kHz) y cuánto canta (y, a 16 kHz) una toma. `viva`: cuánto se premia que suba y baje (1) o que se quede serena (0)."""
  m,s,r=f0(y/max(1e-6,np.abs(y).max())*.7); q=natural(x); return q+viva*(.026*min(r,15)+.03*min(s,6))-(1-viva)*.025*max(0,r-9),dict(nat=round(q,2),tono=round(m),rango=round(r,1))
def entiende(x,t):
  """De 0 a 1: cuánto de la frase se reconoce."""
  a=nor(t).replace(' ',''); return 1. if R is None or len(a)<4 else difflib.SequenceMatcher(None,a,nor(oye(np.float32(x/max(1e-6,np.abs(x).max())*.7))).replace(' ','')).ratio()
