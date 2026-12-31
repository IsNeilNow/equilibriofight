"""Escenarios por capas: separa de cada lámina lo que se mueve o está a otra distancia, con el mismo dibujo y la misma tinta.
Se corre desde la raíz del juego: python3 scripts/arte/capas.py [nombre…]
Deja la lámina base en src/assets/escenarios/<lugar>.webp, cada elemento recortado en <lugar>~<capa>.webp y sus sitios en src/features/rendering/fondos/capas.json."""
import sys,os,json,time,glob
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.join(AQUI,'..','..'); sys.path.insert(0,AQUI)
import numpy as np,cv2
import pintor; from pintor import Hojas,cada,Boceto
import entinta_fondos as EF
F=np.float32; SAL=os.environ.get('SALIDA',f'{RAIZ}/src/assets/escenarios'); FICHA=os.environ.get('FICHA',f'{RAIZ}/src/features/rendering/fondos/capas.json')
# Las láminas se pintan a pinceladas solo si hace falta: `save` decide cuáles interesan
class Luego:
  def __init__(s,q,pasos=()): s.q=q; s.pasos=tuple(pasos)
  def con(s,f): return Luego(s.q,s.pasos+(f,))
  def hojas(s): return list(s.q.items()) if isinstance(s.q,Hojas) else [('',s.q)]
  def hecha(s,a):
    for f in s.pasos: a=f(a)
    return a
_g,_gr=pintor.gouache,pintor.grade
def gouache(q,*a,**k): return Luego(q,(lambda x:_g(x,*a,**k),))
def grade(q,*a,**k): return q.con(lambda x:_gr(x,*a,**k)) if isinstance(q,Luego) else _gr(q,*a,**k)
LISTAS={}
class Basta(Exception): pass
PIDE=['']
def save(name,o,*a,**k):
  LISTAS[name]=o
  if name==PIDE[0]: raise Basta      # ya está la lámina; el primer plano desenfocado no cambia
MOD={}
def modulo(n):
  import fondos,fondos_nuevos,fondos_historia,fondos_ronda7
  for m in(fondos,fondos_nuevos,fondos_historia,fondos_ronda7): m.gouache,m.grade,m.save=gouache,grade,save
  fondos_ronda7.listo.__globals__.update(gouache=gouache,grade=grade,save=save)
  for m in(fondos,fondos_nuevos,fondos_historia,fondos_ronda7):
    if hasattr(m,n) and n!='bangkok': return getattr(m,n)
def entinta(n,hoja,o):
  """El mismo entintado que ya tenían las láminas. o: BGRA sin premultiplicar."""
  im,al=o[...,:3].astype(F),o[...,3].astype(F); b=n+(f'-{hoja}' if hoja else ''); sem=len(n)*7+ord(n[0]) if not hoja else len(b)*7+ord(b[0]); im=EF.aviva(im,n,False)
  G=EF.G; im=np.where(al[...,None]>.02,im,G(im*al[...,None],9)/np.maximum(G(al,9),.02)[...,None]); im=EF.afila(im,EF.Q); al=np.clip((cv2.resize(al,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC)-.5)*1.8+.5,0,1)
  bg=np.where(al[...,None]>.02,im,G(im*al[...,None],9)/np.maximum(G(al,9),.02)[...,None]); x=EF.tinta(bg,al,n,sem,lejos=False)
  if not hoja and n!='club': x=EF.suelo_(x,n,sem)
  if not hoja: x=EF.rayos(x,n,sem)
  bo=np.clip(cv2.dilate(al,np.ones((3,3)))-cv2.erode(al,np.ones((7,7))),0,1)*(al.min()<.5); x=x*(1-.80*bo[...,None])+F([.05,.03,.035])*.80*bo[...,None]
  return np.dstack([x,al]) if al.min()<.99 else x
def guarda(o,ruta,q=80): cv2.imwrite(ruta,(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def recorta(o,n,hoja,ficha):
  """Guarda solo el rectángulo que ocupa; el juego lo vuelve a poner en su sitio."""
  k=o.shape[1]/3072; ys,xs=np.nonzero(o[...,3]>.02)
  if not len(ys): return
  m=int(6*k); x0,x1,y0,y1=max(0,xs.min()-m),min(o.shape[1],xs.max()+m),max(0,ys.min()-m),min(o.shape[0],ys.max()+m); p=o[y0:y1,x0:x1]
  guarda(p,f'{SAL}/{n}~{hoja}.webp'); ficha[hoja]=[round(float(v)/k,1) for v in(x0,y0,x1,y1)]
def pinta(f):
  try: f()
  except Basta: pass
def hazlo(n):
  t=time.time(); ficha={}; Boceto.POR_CAPAS=True; LISTAS.clear(); PIDE[0]=n
  if n=='bangkok':
    import bangkok as B; B.gouache,B.grade,B.save=gouache,grade,save; B.listo.__globals__.update(gouache=gouache,grade=grade,save=save); import entinta_bangkok_reglas as R; R.pon(EF); pinta(B.calle_); en=B.encima()
  else: pinta(modulo(n))
  L=LISTAS[n]
  for hoja,q in L.hojas():
    if q[...,3].max()<.02: continue
    o=L.hecha(q); o=np.dstack([o[...,:3],o[...,3]]); x=entinta(n,hoja,o)
    if hoja: recorta(x,n,hoja,ficha)
    else: base=x
    print(' ',n,hoja or 'base',round(time.time()-t),'s',flush=True)
  if n=='bangkok':      # lo que se pintó a tamaño final va encima, ya nítido
    for hoja,q in en.items():
      o=q if q.shape[:2]==base.shape[:2] else cv2.resize(q,(base.shape[1],base.shape[0]),interpolation=cv2.INTER_AREA)
      if hoja: s=o.copy(); s[...,:3]/=np.maximum(s[...,3:],1e-3); recorta(s,n,hoja,ficha)
      else: m=np.dstack([base[...,:3]*base[...,3:],base[...,3]]); m=o+m*(1-o[...,3:]); m[...,:3]/=np.maximum(m[...,3:],1e-3); base=m
  guarda(base,f'{SAL}/{n}.webp'); return ficha
if __name__=='__main__':
  ids=sys.argv[1:] or list(EF.E); os.makedirs(SAL,exist_ok=True)
  for n in ids:
    f=hazlo(n); T=json.load(open(FICHA)) if os.path.exists(FICHA) else {}; T[n]=f; json.dump(T,open(FICHA,'w'),indent=1,ensure_ascii=False); print(n,'listo',list(f),flush=True)
