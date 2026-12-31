"""Qué tan cerca de la cámara está cada punto de un dibujo. Sale de la misma escultura con la que se entintó: con esto la cámara de las
sentencias puede girar alrededor de los luchadores sin cambiarles el arte. Viaja en la transparencia del mapa de volumen: 96 = 0.9 unidades
hacia el fondo, 255 = 0.9 hacia la cámara; nunca menos de 96, para que los navegadores no estropeen los otros canales.
  python3 profundidad.py lista.json [luchadores]     lista.json = {luchador: [números de dibujo]}; escribe en CACHE/<luchador>/<huella>-p.webp"""
import sys,os,json,math,time,pickle,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta, vivos as Vv
from PIL import Image
F=np.float32; HONDO=.9; BAJO=96
def llena(z,ok):
  """Prolonga hacia afuera lo de la orilla: la línea de tinta y la malla de alrededor siguen al cuerpo."""
  v=np.where(ok,z,0).astype(F); k=ok.astype(F); o=v.copy(); hay=ok.copy()
  for r in(3,5,9,15,31,61,121):
    b=cv2.blur(v,(r,r)); w=cv2.blur(k,(r,r)); m=~hay&(w>1e-3); o[m]=b[m]/w[m]; hay|=m
  return o
def profundidad(n,P,exp,man,limites,PPU,PAD,CAM,tam=None):
  """Mapa de un dibujo, en unidades del escenario, del tamaño de su mapa de volumen."""
  ta=Vv.C[n]['talla']; sc=PPU*ta; e,f=Vv.crea(n,P,exp,manos=man); x0,x1,y0,y1=limites(e,sc); pad=PAD/sc; x0-=pad;x1+=pad;y0-=pad;y1+=pad
  W=int(math.ceil((x1-x0)*sc)); H=int(math.ceil((y1-y0)*sc)); W+=W%2; H+=H%2; cx=x0+W/2/sc; cy=y0+H/2/sc; w,h=W//3,H//3
  D,N,I,M,AO=tinta._r(e.array(),CAM,cx,cy,sc/3,w,h,0); z=llena(D*F(ta),I>=0); z=cv2.GaussianBlur(z,(0,0),1.5)
  return z if tam is None or (w,h)==tuple(tam) else cv2.resize(z,tuple(tam),interpolation=cv2.INTER_LINEAR)
def junta(vol,z,ruta):
  """El mapa de volumen de siempre, con la profundidad en su transparencia."""
  a=np.clip((z+HONDO)/(2*HONDO),0,1)*(255-BAJO)+BAJO; Image.fromarray(np.dstack([np.array(vol.convert('RGB')),(a+.5).astype(np.uint8)])).save(ruta,'WEBP',quality=72,alpha_quality=42,method=6,exact=True)
def uno(a):
  import exporta as X
  n,k,P,e=a; b=f'{X.CACHE}/{n}/{k}'
  if os.path.exists(b+'-p.webp'): return True
  try: v=Image.open(b+'-v.webp'); junta(v,profundidad(n,P,e,P['man'],X.limites,X.PPU,X.PAD,X.CAM,v.size),b+'-p.webp.tmp'); os.replace(b+'-p.webp.tmp',b+'-p.webp'); return True
  except Exception: import traceback; print('FALLO',n,k,traceback.format_exc()[-400:],flush=True); return False
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor
  L=json.load(open(sys.argv[1])); ids=sys.argv[2].split(',') if len(sys.argv)>2 else list(L); D=pickle.load(open(os.environ.get('TODO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'todo.pkl')),'rb')); W=[(n,*D[n][i][:3]) for n in ids for i in sorted(set(L[n]))]; t=time.time(); print(len(W),flush=True)
  with ProcessPoolExecutor(int(os.environ.get('MANOS','2'))) as p:
    mal=0
    for i,r in enumerate(p.map(uno,W,chunksize=6)):
      mal+=not r
      if i%300==299: print(i+1,round(time.time()-t),'s',flush=True)
  print('listo',round(time.time()-t),'s, con falla',mal,flush=True)
