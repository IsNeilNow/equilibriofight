"""Retratos que hablan, primeros planos de las cinemáticas y siluetas de la portada: bustos.py caras|primeros|siluetas [ids]"""
import sys,os,json,math,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta, vivos as Vv, coreo as K, exporta as X, extras, colores
from anat import *
from PIL import Image
SAL=X.SAL; F=np.float32
EMO=dict(calma=('habla',3),alegre=('habla-f',2),risa=('rie',2),enojo=('habla-e',2),grito=('habla-e',4),triste=('habla-t',2),llora=('llora',2),sorpresa=('sorpresa',7),miedo=('amor',0),picaro=('presume',3),duda=('piensa',2),pena=('pena',2),amor=('amor',2),harto=('harto',1),orgullo=('presume',1),serio=('habla-t',0))
BOCAS=(0,35,75,100,'!'); LADO=440; UNI=.62      # unidades de alto que caben en el retrato
_cl={}
def clips(n):
  if n not in _cl: D={d['id']:d for d in json.load(open(os.environ.get('GOLPES',os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json'))))}; _cl[n]=K.clips(n,D[n])
  return _cl[n]
def pinta(e,C,cx,cy,sc,W,H,q=2,det=1.25,suave=0.):
  im,inf=tinta.dibuja(e,W*q,H*q,sc*q,cx,cy,detalle=det*q/2,suave=suave,semilla=7,cam=C); return X.reduce_(im,q),inf
def recorta(e,cx,cy,sc,W,H,C):
  """Deja solo lo que cae en el cuadro: así no se calcula el resto del cuerpo."""
  w,h=W/2/sc+.06,H/2/sc+.06; A=np.array(e.p); c=A[:,26:29]; r=A[:,29]+.03; x=c@C[0]-cx; y=c@C[1]-cy; e.p=[p for p,ok in zip(e.p,(np.abs(x)<w+r)&(np.abs(y)<h+r)) if ok]
def cara(a):
  n,em,b=a; cl,i=EMO[em]; f_=clips(n)[cl]['f']; t,P,_,to=f_[i%len(f_)]; ex=em+('!' if b=='!' else f'@{b}'); d=f'{SAL}/{n}/caras'
  if em=='grito': ex={0:'enojo@10',35:'grito@45',75:'grito@80',100:'grito@120','!':'enojo!'}[b]
  if em in('risa','llora') and b==0: ex=em+'@25'
  if em=='serio' and b==0: ex='serio@0'
  P=dict(P); P['cab']=np.float64(P['cab'])+np.float64((8,0,0)); e,f=Vv.crea(n,P,ex,manos=P.get('man')); C=X.CAM; s=Vv.CABEZA[n]; k=dict(pulpo=1.16,ajolote=1.16,caballo=1.10,rana=1.10,gato=1.0).get(n,1.); sc=LADO/(UNI*k*(s/1.2)**.7); c=f.H+f.Rh[:,1]*.01
  cx,cy=C[0]@c+(.02 if n!='pulpo' else 0),C[1]@c-(.060 if n not in('ajolote','caballo','gato') else .036)*k; recorta(e,cx,cy,sc,LADO,LADO,C); im,_=pinta(e,C,cx,cy,sc,LADO,LADO,suave=float(Vv.C[n]['fem'])); os.makedirs(d,exist_ok=True); X.guarda(im,f'{d}/{em}-{BOCAS.index(b)}.webp',80)
  o=[[round(float((C[0]@p-cx)*sc+LADO/2)),round(float(LADO/2-(C[1]@p-cy)*sc))] for p,r,a in sorted(e.ojo3,key=lambda z:-z[2])]; q=e.q(0,-.075,.13); return n,em,BOCAS.index(b),dict(o=o,b=[round(float((C[0]@q-cx)*sc+LADO/2)),round(float(LADO/2-(C[1]@q-cy)*sc))],h=[round(float((C[0]@f.H-cx)*sc+LADO/2)),round(float(LADO/2-(C[1]@f.H-cy)*sc))])
def filo(im,sem):
  """Si el hombro se sale del cuadro, el corte se ve como un tajo de pincel y no como una orilla recta."""
  H,W=im.shape[:2]; r=np.random.default_rng(sem); xx=np.arange(W,dtype=F)[None]; o=im.copy()
  for lado in(0,1):
    on=cv2.resize(r.random((14,1)).astype(F),(1,H),interpolation=cv2.INTER_CUBIC)*34+cv2.resize(r.random((90,1)).astype(F),(1,H),interpolation=cv2.INTER_LINEAR)*9+8; d=(xx if lado==0 else W-1-xx)-on; o[...,3]*=np.clip(d/2+.5,0,1); o[...,:3]*=np.clip((d-3)/5,.06,1)[...,None]
  return o
def primero(a):
  """Acercamientos para el súper: mirada (de lado a lado), grito (desde abajo) y dolor (quien recibe)."""
  n,k=a; W,H=(1500,620) if k=='mirada' else (1150,1000); cl,i=dict(mirada=('habla',3),grito=('habla-e',2),dolor=('hit-high',3))[k]; f_=clips(n)[cl]['f']; t,P,_,to=f_[min(i,len(f_)-1)]; P=dict(P)
  if k!='dolor': P['cab']=np.float64((4,-6,-4) if k=='mirada' else (4,6,6)); P['pecho']=np.float64((0,P['pecho'][1],0))
  else: P['cab']=np.float64((10,16,-13))
  e,f=Vv.crea(n,P,dict(mirada='enojo@5',grito='grito@125',dolor='miedo@75' if n in('gato','ajolote','caballo') else 'dolor@85')[k],manos=P.get('man')); s=Vv.CABEZA[n]/1.2
  C=tinta.camara(dict(mirada=(-.06,.02,1),grito=(-.22,-.30,1),dolor=(.10,-.16,1))[k]); oj=np.mean([p for p,r,a_ in e.ojo3],0); c=oj*.86+f.H*.14 if k=='mirada' else f.H+f.Rh[:,2]*.05-f.Rh[:,1]*.03
  ap=(.68 if n=='rana' else .56 if n=='oso' else .50) if k=='dolor' else .60; sc=W/(.37*s*(1.35 if n in('rana','pulpo') else 1.12 if n in('gato','ajolote') else 1)) if k=='mirada' else H/(ap*s*(1.15 if n in('pulpo','ajolote','caballo') else 1)); cx,cy=C[0]@c,C[1]@c; recorta(e,cx,cy,sc,W,H,C)
  e.paleta=colores.Paleta(n); im,inf=pinta(e,C,cx,cy,sc,W,H,2,2.1 if k=='mirada' else 1.9,float(Vv.C[n]['fem'])); im=im if k=='mirada' else filo(im,len(n)*7+len(k)); d=f'{SAL}/{n}/primeros'; os.makedirs(d,exist_ok=True); X.guarda(im,f'{d}/{k}.webp',82)
  t=extras.ULT['t']=inf['PI'][1::2,1::2]; extras.ULT['l']=None if inf['luz'] is None else X.luz_(X.reduce_(inf['luz'],2),t,e.paleta.osc); extras.guarda_tonos(f'{d}/{k}'); return n,k
POSE=dict(gato=('lentes',2),caballo=('presume',2),oso=('victory',1),panda=('sp1',6),cuervo=('cubre',0),perro=('idle',0),mono=('taunt',2),tigre=('idle',2),ajolote=('victory',5),rana=('shiko',2),pulpo=('idle',1))
def silueta(n):
  """Figura a contraluz: negro puro, filo de luz a los dos lados y los ojos encendidos."""
  c=clips(n); cl,i=POSE[n]; cl=cl if cl in c else 'idle'; f_=c[cl]['f']; t,P,ex,to=f_[min(i,len(f_)-1)]; e,f=Vv.crea(n,P,'enojo@30',manos=P.get('man')); al=1100; C=tinta.camara((0,-.06,1)); A=np.array([p for p in e.p if p[4]==0]); x,y,r=A[:,26:29]@C[0],A[:,26:29]@C[1],A[:,29]; x0,x1,y0,y1=(x-r).min(),(x+r).max(),(y-r).min(),(y+r).max(); sc=al/(y1-y0); W=int((x1-x0)*sc)+40; H=al+40; cx,cy=(x0+x1)/2,(y0+y1)/2; im,inf=pinta(e,C,cx,cy,sc,W,H,2,1.5)
  B=e.array(); D,N,I,_,_=tinta._r(B,C,cx,cy,sc,W,H,1); ok=(I>=0).astype(F); a=im[...,3]; nx,ny,nz=N[...,0],N[...,1],N[...,2]; bor=np.clip((1-nz-.42)/.3,0,1)*ok; G=lambda q,s:cv2.GaussianBlur(q.astype(F),(0,0),s)
  izq=np.clip(-nx*1.1+ny*.35-.25,0,1)*bor; der=np.clip(nx*1.1+ny*.35-.25,0,1)*bor; det=np.clip(ny*.6+.1,0,1)*(1-bor)*ok*.10; L=lambda h:F([int(h[i:i+2],16) for i in(5,3,1)])/255; p_=L(PAL[n]); o=np.zeros((H,W,3),F)+L('#06030c'); z=lambda q:np.clip(q*2.1,0,1)[...,None]
  o+=(p_*.55)[None,None]*G(det,1.2)[...,None]; o=o*(1-z(G(izq,.8)))+L('#fff2c8')*z(G(izq,.8)); o=o*(1-z(G(der,.8)))+(p_*.8+.2)*z(G(der,.8))
  nom=[m['n'] for m in e.mats]; oj=np.isin(B[np.clip(I,0,None),3].astype(int),[nom.index(m) for m in('ojo','iris') if m in nom])&(I>=0)&np.isin(B[np.clip(I,0,None),1].astype(int),range(f.gcab[0],f.gcab[1]+1)); br=G(oj*1.,1.); hal=G(oj*1.,9)*3.; o=np.clip(o+(p_*.6+.4)*np.clip(hal,0,.8)[...,None]*a[...,None],0,1); o=o*(1-np.clip(br,0,1)[...,None])+L('#fffdf0')*np.clip(br,0,1)[...,None]
  d=f'{SAL}/siluetas'; os.makedirs(d,exist_ok=True); X.guarda(np.dstack([o,a]),f'{d}/{n}.webp',86); X.guarda(im,f'{d}/{n}-color.webp',84); return n,dict(w=W,h=H,pie=round(float(H/2+cy*sc)),x=round(float((C[0]@f.Pe-cx)*sc+W/2)),cab=[round(float((C[0]@f.H-cx)*sc+W/2)),round(float(H/2-(C[1]@f.H-cy)*sc))])
PAL=dict(gato='#ff5a7a',cuervo='#7a8cff',panda='#6adf7a',caballo='#ff7a4a',perro='#ffb43a',oso='#4aa8ff',mono='#ffe04a',tigre='#ff9a2a',ajolote='#ff6ad0',rana='#ff6a3a',pulpo='#a47aff')
def corre(fn,W,al):
  from concurrent.futures import ProcessPoolExecutor
  for v in range(4):
    if not W: return
    hecho=set()
    try:
      with ProcessPoolExecutor(int(os.environ.get("NUCLEOS","2"))) as p:
        for w,r in zip(W,p.map(fn,W)): al(r); hecho.add(str(w))
    except Exception as z: print('reintento',type(z).__name__,z,flush=True)
    W=[w for w in W if str(w) not in hecho]
if __name__=='__main__':
  q=sys.argv[1]; ids=sys.argv[2].split(',') if len(sys.argv)>2 else Vv.IDS
  if q=='caras':
    for n in ids:
      M={}; corre(cara,[(n,em,b) for em in EMO for b in BOCAS],lambda r:M.setdefault(r[1],{}).__setitem__(r[2],r[3])); json.dump({k:[v[i] for i in range(len(BOCAS))] for k,v in M.items()},open(f'{SAL}/{n}/caras.json','w')); print(n,'caras',flush=True)
  if q=='primeros': corre(primero,[(n,k) for n in ids for k in('mirada','grito','dolor')],lambda r:print(*r,flush=True))
  if q=='siluetas': M={}; corre(silueta,ids,lambda r:(M.__setitem__(r[0],r[1]),print(r[0],flush=True))); json.dump(M,open(f'{SAL}/siluetas/medidas.json','w'))
