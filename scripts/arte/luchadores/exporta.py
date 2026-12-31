"""Dibuja todos los fotogramas de un luchador y anota sus medidas, zonas del cuerpo y cortes."""
import sys,os,json,time,math,shutil,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta, vivos as Vv, coreo as K, interior as I_, movimiento as M, colores, volumen as Vo, hashlib, io, pickle
from anat import *
from PIL import Image
PPU=290; Q=2; PAD=20; SAL=os.environ.get('JUEGO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'juego'))
PIEZAS=['cabeza','torso','brazo-a','antebrazo-a','mano-a','brazo-b','antebrazo-b','mano-b','muslo-a','pierna-a','pie-a','muslo-b','pierna-b','pie-b','cola']
CORTES=['cabeza','brazo-a','brazo-b','antebrazo-a','antebrazo-b','muslo-a','muslo-b','pierna-a','pierna-b']
CAM=tinta.camara((0,.02,1))
def limites(e,s,extra=0):
  A=np.array([p for p in e.p if p[4]==0]); c=A[:,26:29]; r=A[:,29]; n=len(A); x=c@CAM[0]; y=c@CAM[1]; ext=[]
  # extensión real de cada volumen en la hoja
  Rm=A[:,17:26].reshape(-1,3,3); rr=A[:,14:17].copy(); cono=A[:,0]==0
  def sop(d):
    v=np.einsum('nij,j->ni',Rm,d); el=np.sqrt(((v*rr)**2).sum(1)); ca=np.abs(v*rr).sum(1); o=np.where(A[:,0]==1,el,ca); a=A[:,8:11]@d; b=A[:,11:14]@d; hi=np.where(cono,np.maximum(a+A[:,14],b+A[:,15]),(A[:,8:11]@d)+o); lo=np.where(cono,np.minimum(a-A[:,14],b-A[:,15]),(A[:,8:11]@d)-o); return lo.min(),hi.max()
  x0,x1=sop(CAM[0]); y0,y1=sop(CAM[1]); m=.012+extra; return x0-m,x1+m,y0-m,y1+m
def reduce_(im,q):
  a=im[...,3:]; p=np.dstack([im[...,:3]*a,a]); h,w=im.shape[0]//q,im.shape[1]//q; p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA); return np.dstack([p[...,:3]/np.maximum(p[...,3:],1e-4),p[...,3]])
def guarda(im,ruta,q=82):
  o=(np.clip(im,0,1)*255+.5).astype(np.uint8); al=o[...,3]; rgb=o[...,2::-1].copy(); m=cv2.dilate((al>0).astype(np.uint8),np.ones((3,3)))==0; rgb[m]=0; Image.fromarray(np.dstack([rgb,al])).save(ruta,'WEBP',quality=q,alpha_quality=70,method=6,exact=False)
def segmentos(f):
  """Huesos con su grosor, para saber de qué pieza es cada punto."""
  m=f.m; s=f.s; L=[('cabeza',f.N2+(f.H-f.N2)*.3,f.H+f.Rh[:,1]*.03*s+f.Rh[:,2]*.05*s,.125*s),('torso',f.Pe,f.Ch,.165*f.an/1.2),('torso',f.Ch,f.N2,.11*f.an/1.2)]
  for A,l in((f.An,'a'),(f.Af,'b')): L+=[('brazo-'+l,A[0],A[1],.070*m**.5),('antebrazo-'+l,A[1],A[2],.056*m**.5),('mano-'+l,A[2]+(A[3]-A[2])*.25,A[3]+(A[3]-A[2])*.8,.060*m**.5)]
  for A,l in((f.Ln,'a'),(f.Lf,'b')): L+=[('muslo-'+l,A[0]+(A[1]-A[0])*.12,A[1],.105*m**.4),('pierna-'+l,A[1],A[2],.066*m**.4),('pie-'+l,A[2],A[3],.056*m**.4)]
  return L
def dist(P,a,b): d=b-a; t=np.clip(((P-a)@d)/(d@d+1e-9),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)
def mapa_grupos(e,f):
  """Qué piezas puede ser cada grupo."""
  g={}; br=lambda l:['brazo-'+l,'antebrazo-'+l,'mano-'+l]; pi=lambda l:['muslo-'+l,'pierna-'+l,'pie-'+l]
  g[f.gt]=['torso']; g[f.gan]=br('a'); g[f.gaf]=br('b'); g[f.gln]=pi('a'); g[f.glf]=pi('b')
  for k,l in((f.ganm,'a'),(f.gafm,'b')): g[k]=['mano-'+l]; 
  if f.n=='perro': g[f.ganm+1]=['mano-a']; g[f.gafm+1]=['mano-b']
  for i in range(f.gcab[0],f.gcab[1]+1): g[i]=['cabeza']
  c0=getattr(f,'gco',0)
  if c0: n=11 if f.n=='caballo' else 6 if f.n=='cuervo' else 1; [g.__setitem__(c0+i,['cola']) for i in range(n)]
  if f.n=='rana':
    if hasattr(e,'glengua'): g[e.glengua]=['cabeza']
    for i in range(e.gmaw,e.gmaw2+1): g.setdefault(i,['torso'])
  if f.n=='pulpo': [g.__setitem__(i,['cola']) for i in range(f.gten,f.gtenf+2)]
  return g
def etiqueta(P,gid,f,g):
  """Pieza de cada punto (índice en PIEZAS)."""
  S=segmentos(f); idx=np.array([PIEZAS.index(n) for n,*_ in S]); o=np.full(P.shape[:-1],-1,int); hay=np.nonzero(gid>=0); gf=gid[hay]; Pf=P[hay]; of=np.full(len(gf),-1,int)
  for k in np.unique(gf):
    m=gf==k; per=g.get(int(k))
    if per and len(per)==1: of[m]=PIEZAS.index(per[0]); continue
    usa=np.nonzero(np.isin(idx,[PIEZAS.index(p) for p in per]))[0] if per else np.arange(len(S)); usa=usa if len(usa) else np.arange(len(S)); q=Pf[m]
    of[m]=idx[usa][np.argmin(np.stack([dist(q,*S[j][1:3])/S[j][3] for j in usa],-1),-1)]
  o[hay]=of; return o
def por_volumen(e,f,g):
  """Pieza de cada volumen, por su centro."""
  A=np.array(e.p); return etiqueta(A[:,26:29],A[:,1].astype(int),f,g)
def cortes(f,X):
  o=[]
  def pon(C_,d,r): x,y=X(C_); q=X(C_+u(d)*.1); a=math.degrees(math.atan2(-(q[1]-y),q[0]-x))-90; a=(a+90)%180-90; o.extend([round(x,1),round(y,1),round(r*100),round(a)])
  m=f.m**.5; pon(f.N1+(f.N2-f.N1)*.35,f.N2-f.N1,.105*f.an**.4*(.72 if f.fem else 1))
  A,B=f.An,f.Af; L,R=f.Ln,f.Lf; ba=.082*m*(.74 if f.fem else 1); pa=.105*f.m**.4*(.92 if f.fem else 1)
  pon(A[0]+(A[1]-A[0])*.16,A[1]-A[0],ba*1.12); pon(B[0]+(B[1]-B[0])*.16,B[1]-B[0],ba*1.12); pon(A[1],A[2]-A[1],ba*.86); pon(B[1],B[2]-B[1],ba*.86)
  pon(L[0]+(L[1]-L[0])*.16,L[1]-L[0],pa*1.16); pon(R[0]+(R[1]-R[0])*.16,R[1]-R[0],pa*1.16); pon(L[1],L[2]-L[1],pa*.78); pon(R[1],R[2]-R[1],pa*.78); return o
def luz_(img,rol,osc):
  """La luz de lo oscuro, dibujada como si fuera claro: con ella cualquier color queda con todo su volumen."""
  g=np.clip(img[...,:3]@colores.LU,0,1); m=cv2.dilate(np.isin(rol,list(osc)).astype(np.uint8),np.ones((7,7))); 
  if not m.any(): return None
  lx=np.where(m>0,g,0).astype(np.float32); ba=cv2.blur(lx,(31,31))/np.maximum(cv2.blur(m.astype(np.float32),(31,31)),1e-3); return (np.where(m>0,lx,np.where(cv2.dilate(m,np.ones((15,15)))>0,ba,0))*255+.5).clip(0,255).astype(np.uint8)
def cuadro(n,P,exp,man,sale,hueso=False,bajo=True):
  """Un dibujo con todo lo suyo. `sale(tipo)` da la ruta de cada archivo: cuadros, zonas, bajo, huesos, rotos, tonos (qué color es cada punto) y luz."""
  c=Vv.C[n]; ta=c['talla']; sc=PPU*ta; e,f=Vv.crea(n,P,exp,manos=man); pal=e.paleta=colores.Paleta(n); x0,x1,y0,y1=limites(e,sc); pad=PAD/sc; x0-=pad;x1+=pad;y0-=pad;y1+=pad
  W=int(math.ceil((x1-x0)*sc)); H=int(math.ceil((y1-y0)*sc)); W+=W%2; H+=H%2; cx=x0+W/2/sc; cy=y0+H/2/sc; su=float(c['fem'])
  im,inf=tinta.dibuja(e,W*Q,H*Q,sc*Q,cx,cy,detalle=1.25*Q/2,suave=su,semilla=7); guarda(reduce_(im,Q),sale('cuadros')); PI=inf['PI'][Q//2::Q,Q//2::Q]
  Image.fromarray(np.dstack([PI*16,np.zeros_like(PI),np.zeros_like(PI)])).save(sale('tonos'),'WEBP',lossless=True,method=5)
  if inf['luz'] is not None:
    l=luz_(reduce_(inf['luz'],Q),PI,pal.osc)
    if l is not None: Image.fromarray(l).save(sale('luz'),'WEBP',quality=45,method=5)
  X=lambda q:((CAM[0]@q-cx)*sc+W/2,-(CAM[1]@q-cy)*sc+H/2); g=mapa_grupos(e,f); k=2*Q; I=inf['I'][k//2::k,k//2::k]; Pp=inf['P'][k//2::k,k//2::k]; gid=np.where(I>=0,inf['A'][np.clip(I,0,None),1].astype(int),-1); z=etiqueta(Pp,gid,f,g); zc=[]; hh,ww=z.shape
  for p in range(15):
    m=z==p; q=m.sum()
    if q<18: zc+=[999,999]
    else: yy,xx=np.nonzero(m); zc+=[round((xx.mean()+.5)*2-X(np.zeros(3))[0]),round(X(np.zeros(3))[1]-(yy.mean()+.5)*2)]
  # qué tan suelto va cada punto (0 a 15): el juego sigue moviendo tela, pelo y colas entre dibujo y dibujo
  S_=np.zeros((hh,ww),np.float32)
  for b in getattr(e,'blando',[]):
    m=gid==b[0]
    if m.any(): S_[m]=np.maximum(S_[m],np.clip(np.linalg.norm(Pp[m]-np.float32(b[1]),axis=1)/b[2],0,1)**1.35*(b[3] if len(b)>3 else 1.))
  if S_.any():
    aire=gid<0; k5=np.ones((3,3))
    for v in range(8):
      d=cv2.dilate(S_,k5)*.955; S_=np.where((aire if v>1 else True)&(S_<d)&((S_<=0)|aire),d,S_)
    S_=cv2.GaussianBlur(S_,(0,0),1.1)
  # los bordes de tinta caen fuera del volumen: heredan la pieza vecina
  def crece(z):
    z=z.astype(np.float32)+1
    for _ in range(3): d=cv2.dilate(z,np.ones((3,3))); z=np.where(z>0,z,d)
    return z.astype(np.uint8)
  Z=np.zeros((hh,ww,3),np.uint8); Z[...,0]=crece(z)*16+np.clip(np.round(S_*15),0,15).astype(np.uint8)
  if bajo:      # lo que queda detrás de brazos y pierna cercana, por si los pierde
    v=por_volumen(e,f,g); quita={PIEZAS.index(p) for p in('brazo-a','antebrazo-a','mano-a','brazo-b','antebrazo-b','mano-b','muslo-a','pierna-a','pie-a')}; e.p=[p for p,k_ in zip(e.p,v) if k_ not in quita or p[4]==1 and p[1]==f.gt]; e.paleta=colores.Paleta(n,luz=False); j2,inf2=tinta.dibuja(e,W,H,sc,cx,cy,detalle=.62,suave=su,semilla=7,pelo=.8); j=reduce_(j2,2)
    I2=inf2['I'][1::2,1::2]; P2=inf2['P'][1::2,1::2]; g2=np.where(I2>=0,inf2['A'][np.clip(I2,0,None),1].astype(int),-1); z2=etiqueta(P2,g2,f,g); Z[...,1]=crece(z2)*16; Z[...,2]=inf2['PI'][1::2,1::2]*16; j[...,3]*=cv2.dilate(np.isin(z,list(quita)).astype(np.float32),np.ones((7,7))); guarda(j,sale('bajo'),66)
  Image.fromarray(Z).save(sale('zonas'),'WEBP',lossless=True,method=4)
  if hueso: x=I_.nuevo(); f.F and None; I_.esqueleto(x,f,n,f.s,cola=getattr(f,'cola',None)); I_.organos(x,f,n,f.s); b=tinta.dibuja(x,W*Q,H*Q,sc*Q,cx,cy,detalle=1.25*Q/2,fino=I_.FINO,semilla=7)[0]; guarda(reduce_(b,Q),sale('huesos'),70)
  if hueso:      # el mismo esqueleto con los huesos quebrados y los órganos reventados
    I_.ROTO=True
    try: x=I_.nuevo(); I_.esqueleto(x,f,n,f.s,cola=getattr(f,'cola',None)); g0=x.g+1; I_.organos(x,f,n,f.s); I_.heridas(x,g0,f,f.s)
    finally: I_.ROTO=False
    b=tinta.dibuja(x,W*Q,H*Q,sc*Q,cx,cy,detalle=1.25*Q/2,fino=I_.FINO,semilla=7)[0]; guarda(reduce_(b,Q),sale('rotos'),68)
  o=X(np.zeros(3)); h=X(f.H); return dict(m=[W,H,round(o[0],1),round(H-o[1],1),round(h[0],1),round(h[1],1)],z=zc,c=cortes(f,lambda q:(X(q)[0]-o[0],o[1]-X(q)[1])))
RADIO={'hit-belly','hit-low','kneel','hit-high','hit-mid','launched','held','folded','dizzy','whirl','hit-arm','hit-leg','r-arriba','r-abajo','r-lado','r-barrida','v-abrazo','v-brazo','v-codo'}
def plan(n,datos):
  o=K.clips(n,datos); L=[]; ix={}; C_={}; hu=set()
  for nom,c in o.items():
    fr=[]
    for t,P,e,to in c['f']:
      k=K.huella(P,e)
      if k not in ix: ix[k]=len(L); L.append((P,e))
      fr.append([round(float(t),3),ix[k],round(float(to[0]),3),round(float(to[1]),3),round(float(to[2]),1)])
      if nom in RADIO: hu.add(ix[k])
    C_[nom]=dict(d=c['dur'],l=c['loop'],m=c.get('mov',0),f=fr)
  return L,C_,hu
GESTOS_={'habla','habla-e','habla-t','habla-f','rie','sorpresa','piensa','pena','amor','harto','llora','presume','zukon'}
# ---------- cada dibujo se guarda por su huella: si la coreografía cambia, lo que ya estaba dibujado sirve igual
CACHE=os.environ.get('CACHE',os.path.join(os.path.dirname(os.path.abspath(__file__)),'cuadros')); TIPOS=dict(cuadros='c',zonas='z',bajo='b',huesos='h',rotos='r',tonos='t',luz='l',volumen='v')
clave=lambda P,e:hashlib.md5(K.huella(P,e).encode()).hexdigest()[:18]
def pedidos(n,datos):
  """Lista de dibujos que pide la coreografía: (huella, postura, gesto, con huesos, con lo de abajo) y sus animaciones."""
  L,C_,hu=plan(n,datos)
  if 'whirl' in C_: v=C_['whirl']['f']; v[:]=[[t,*v[-i%len(v)][1:4],v[-i%len(v)][4]%360] for i,(t,*_) in enumerate(v)]      # sale despedido de espaldas: los pies suben primero
  pel={f[1] for c,v in C_.items() if c not in GESTOS_ for f in v['f']}; return [(clave(P,e),P,e,i in hu,i in pel) for i,(P,e) in enumerate(L)],C_,sorted(hu)
def uno(a):
  n,k,P,e,h,b=a; base=f'{CACHE}/{n}/{k}'
  try:
    r=cuadro(n,P,e,P['man'],lambda t:f'{base}-{TIPOS[t]}.webp',h,b); da_volumen((n,k,P,e)); r['h']=int(h); r['b']=int(b); g=open(base+'.tmp','w'); json.dump(r,g,default=float); g.close(); os.replace(base+'.tmp',base+'.json'); return n,k,True
  except Exception as ex: import traceback; print('FALLO',n,k,traceback.format_exc()[-500:],flush=True); return n,k,False
def da_volumen(a):
  n,k,P,e=a; f=f'{CACHE}/{n}/{k}-{TIPOS["volumen"]}.webp'
  if os.path.exists(f): return True
  try: Vo.volumen(n,P,e,P['man'],f+'.tmp',limites,PPU,PAD,CAM); os.replace(f+'.tmp',f); return True
  except Exception: import traceback; print('FALLO volumen',n,k,traceback.format_exc()[-400:],flush=True); return False
def volumenes(archivo,ids=None):
  """El mapa de volumen de los dibujos que todavía no lo tienen."""
  from concurrent.futures import ProcessPoolExecutor
  D=archivo if isinstance(archivo,dict) else pickle.load(open(archivo,'rb')); t0=time.time(); W=[(n,q[0],q[1],q[2]) for n,L in D.items() if ids is None or n in ids for q in L if not os.path.exists(f'{CACHE}/{n}/{q[0]}-{TIPOS["volumen"]}.webp')]; print('volumen: faltan',len(W),flush=True)
  with ProcessPoolExecutor(int(os.environ.get('MANOS','2'))) as p: mal=sum(not r for r in p.map(da_volumen,W,chunksize=8))
  print('volumen: listo',round(time.time()-t0),'s, con falla',mal,flush=True)
def _aligera(f):
  g=f[:-7]+'-m.webp'
  if not os.path.exists(g): im=Image.open(f).convert('L'); im.resize((round(im.width*.75),round(im.height*.75)),Image.LANCZOS).save(g+'.tmp','WEBP',quality=40,method=5); os.replace(g+'.tmp',g)
  return 1
def aligera(archivo,ids=None):
  """La luz de lo oscuro solo se usa al cambiar de color: a tres cuartos de tamaño pesa la mitad y no se nota."""
  from concurrent.futures import ProcessPoolExecutor
  D=archivo if isinstance(archivo,dict) else pickle.load(open(archivo,'rb')); W=[f for n,L in D.items() if ids is None or n in ids for q in L for f in[f'{CACHE}/{n}/{q[0]}-l.webp'] if os.path.exists(f) and not os.path.exists(f[:-7]+'-m.webp')]
  with ProcessPoolExecutor(int(os.environ.get('MANOS','2'))) as p: print('luz aligerada',sum(p.map(_aligera,W,chunksize=16)),flush=True)
def hecho(n,k,h,b):
  f=f'{CACHE}/{n}/{k}.json'
  if not os.path.exists(f): return False
  try: r=json.load(open(f))
  except Exception: return False
  return (r['h'] or not h) and (r['b'] or not b)
def dibuja_todo(archivo):
  """Dibuja lo que falte de unos pedidos ({luchador: [pedidos]}, o el archivo donde están). Se puede cortar y seguir."""
  from concurrent.futures import ProcessPoolExecutor,wait,FIRST_COMPLETED
  D=archivo if isinstance(archivo,dict) else pickle.load(open(archivo,'rb')); t0=time.time()
  for n in D: os.makedirs(f'{CACHE}/{n}',exist_ok=True)
  W=[(n,*q) for n,L in D.items() for q in L if not hecho(n,q[0],q[3],q[4])]; print('faltan',len(W),flush=True); hechos=0
  with ProcessPoolExecutor(int(os.environ.get('MANOS','2'))) as p:
    it=iter(W); viva={p.submit(uno,w) for w in [x for _,x in zip(range(6),it)]}
    while viva:
      ya,viva=wait(viva,return_when=FIRST_COMPLETED); hechos+=len(ya)
      for _ in ya:
        w=next(it,None)
        if w: viva.add(p.submit(uno,w))
      if hechos%50<len(ya): print(hechos,'de',len(W),round(time.time()-t0),'s',flush=True)
  print('listo',round(time.time()-t0),'s',flush=True)
EN_EL_AIRE=('v-','r-','jump','whirl','launched','folded')
def apoya(d,R,C_):
  """Parado de manos o a media voltereta, lo más bajo del dibujo queda tocando el piso: nada se hunde."""
  borde={}
  def orilla(i):
    if i not in borde:
      al=cv2.imread(f'{d}/cuadros/{i}.webp',cv2.IMREAD_UNCHANGED)[...,3]>90; H,W=al.shape; m=R[i]['m']; k=m[0]/W; p=[]
      for x in range(0,W,5):
        c=np.nonzero(al[:,x])[0]
        if len(c): p+=[(x,c[0]),(x,c[-1])]
      for y in range(0,H,5):
        c=np.nonzero(al[y])[0]
        if len(c): p+=[(c[0],y),(c[-1],y)]
      p=np.float32(p)*k; borde[i]=((p[:,0]-m[2])/PPU,((m[1]-p[:,1])-m[3])/PPU-.98)
    return borde[i]
  for nom,c in C_.items():
    if nom.startswith(EN_EL_AIRE): continue
    for f in c['f']:
      if abs((f[4]+180)%360-180)<=12 or R[f[1]] is None: continue
      x,y=orilla(f[1]); a=math.radians(f[4]); bajo=float((x*math.sin(a)+y*math.cos(a)).min())+.98+f[3]
      if bajo<-.03: f[3]=round(f[3]-bajo-.02,3)
def arma(n,datos,destino=None):
  """Pone en orden los dibujos de un luchador para llevarlos al juego."""
  d=f'{destino or SAL}/{n}'; L,C_,hu=pedidos(n,datos); R=[]; falta=0
  for t in TIPOS: shutil.rmtree(f'{d}/{t}',ignore_errors=True); os.makedirs(f'{d}/{t}')
  for i,(k,P,e,h,b) in enumerate(L):
    if not hecho(n,k,h,b): falta+=1; R.append(None); continue
    r=json.load(open(f'{CACHE}/{n}/{k}.json')); R.append({q:r[q] for q in('m','z','c')})
    for t,s_ in TIPOS.items():
      a=f'{CACHE}/{n}/{k}-{s_}.webp'
      if t=='luz' and os.path.exists(a[:-7]+'-m.webp'): a=a[:-7]+'-m.webp'
      if os.path.exists(a) and not (t in('huesos','rotos') and not h) and not (t=='bajo' and not b): os.link(a,f'{d}/{t}/{i}.webp')
  apoya(d,R,C_); json.dump(dict(imgs=R,clips=C_,huesos=hu),open(f'{d}/datos.json','w'),default=float); print(n,len(L),'dibujos',falta,'faltan',flush=True); return falta
if __name__=='__main__':
  # python3 exporta.py oso,gato: pide, dibuja lo que falte y lo pone en orden. Por pasos: pide salida.pkl [luchadores] · dibuja salida.pkl · volumen salida.pkl [luchadores] · arma [luchadores]
  D={d['id']:d for d in json.load(open(os.environ.get('GOLPES',os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json'))))}; q=sys.argv[1]
  if q=='dibuja': dibuja_todo(sys.argv[2])
  elif q=='pide': ids=sys.argv[3].split(',') if len(sys.argv)>3 else Vv.IDS; pickle.dump({n:pedidos(n,D[n])[0] for n in ids},open(sys.argv[2],'wb'))
  elif q=='volumen': volumenes(sys.argv[2],sys.argv[3].split(',') if len(sys.argv)>3 else None)
  elif q=='aligera': aligera(sys.argv[2],sys.argv[3].split(',') if len(sys.argv)>3 else None)
  elif q=='arma': [arma(n,D[n]) for n in (sys.argv[2].split(',') if len(sys.argv)>2 else Vv.IDS)]
  else: ids=q.split(','); T_={n:pedidos(n,D[n])[0] for n in ids}; dibuja_todo(T_); volumenes(T_); aligera(T_); [arma(n,D[n]) for n in ids]
