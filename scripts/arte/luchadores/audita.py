"""Mide, en cada dibujo, lo que atraviesa: piel que asoma por la tela, y manos, brazos, piernas, cola o cintas metidas en otra parte del cuerpo."""
import sys,os,json,math,numpy as np
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta,vivos as Vv,coreo as K,exporta as X
from anat import *
CAM=X.CAM
ROPA=dict(gato='dobok ribete cinta negrop',caballo='chaqueta cinta ribete pant',ajolote='malla faja borde',perro='short franja cuero',cuervo='short tela oro',panda='tunica faja',oso='malla ribete',mono='pant cuerda cuerda2',tigre='negro tela',rana='short_ faja soga',pulpo='gi ribete cinta')
VENDA={'venda'}
def sdf(A,P):
  """Distancia de cada punto a cada volumen (sin arrugas). A: volúmenes; P: puntos."""
  d=P[:,None,:]-A[None,:,8:11]; R=A[:,17:26].reshape(-1,3,3); l=np.einsum('nij,pnj->pni',R,d); r=A[:,14:17]; o=np.full(l.shape[:2],9.); t=A[:,0].astype(int)
  m=t==0
  if m.any(): ab=A[m,11:14]-A[m,8:11]; h=np.clip((d[:,m]*ab).sum(-1)/((ab*ab).sum(-1)+1e-9),0,1); o[:,m]=np.linalg.norm(d[:,m]-h[...,None]*ab,axis=-1)-(r[m,0]*(1-h)+r[m,1]*h)
  m=t==1
  if m.any(): q=l[:,m]/r[m]; k0=np.linalg.norm(q,axis=-1)+1e-6; k1=np.linalg.norm(q/r[m],axis=-1)+1e-6; o[:,m]=np.where(k0<.02,-r[m].min(-1),k0*(k0-1)/k1)
  m=t>=2
  if m.any(): q=np.abs(l[:,m])-r[m]; o[:,m]=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)
  return o
def grupo_sdf(A,P): return sdf(A,P).min(1) if len(A) else np.full(len(P),9.)
def mira(n,P,ex,sc=170,man=None):
  e,f=Vv.crea(n,P,ex,manos=man); A=e.array(); nom=[m['n'] for m in e.mats]; tela={nom.index(m) for m in ROPA[n].split() if m in nom}
  g=A[:,1].astype(int); mt=A[:,3].astype(int); f_=f; cuerpo={f.gt:'torso',f.gan:'a',f.gaf:'b',f.gln:'pa',f.glf:'pb'}
  # grupos de tela: los que fuera de la cabeza tienen tela como material principal
  gt=set()
  for k in np.unique(g):
    if k in cuerpo or f.gcab[0]<=k<=f.gcab[1] or k in(f.ganm,f.gafm): continue
    q=mt[(g==k)&(A[:,4]==0)]
    if len(q) and np.isin(q,list(tela)).mean()>.6: gt.add(int(k))
  x0,x1,y0,y1=X.limites(e,sc); W=int((x1-x0)*sc)+2; H=int((y1-y0)*sc)+2; cx=x0+W/2/sc; cy=y0+H/2/sc
  D,_,I,M,_=tinta._r(A,CAM,cx,cy,sc,W,H,0); Dc,_,Ic,_,_=tinta._r(A[np.isin(g,list(gt))],CAM,cx,cy,sc,W,H,0); Ac=A[np.isin(g,list(gt))]
  gi=np.where(I>=0,g[np.clip(I,0,None)],-1); piel=np.isin(gi,list(cuerpo)); dz=D-Dc; m=piel&(Ic>=0)&(dz>.0006)&(dz<.030)
  yy,xx=np.nonzero(m); area=0.; det={}
  if len(yy):
    U_=(xx+.5-W/2)/sc+cx; V_=-(yy+.5-H/2)/sc+cy; Pc=U_[:,None]*CAM[0]+V_[:,None]*CAM[1]+Dc[yy,xx][:,None]*CAM[2]; S=X.segmentos(f); Dg=np.stack([X.dist(Pc,a,b)/r for _,a,b,r in S],-1); et=np.array([s[0] for s in S])[np.argmin(Dg,-1)]
    for k,l in cuerpo.items():
      q=gi[yy,xx]==k; ok=np.isin(et,dict(torso=['torso','muslo-a','muslo-b'],a=['brazo-a','antebrazo-a'],b=['brazo-b','antebrazo-b'],pa=['muslo-a','pierna-a','torso'],pb=['muslo-b','pierna-b','torso'])[l])&q
      if ok.sum(): det[l]=round(ok.sum()/sc/sc*1e4,1); area+=det[l]
  # miembros metidos en otra parte
  U=A[A[:,4]==0]; gu=U[:,1].astype(int); hon={}; bz=[(q[1]+q[2])/2 for q in(f.An,f.Af)]; ce_=(f.Ch+f.Pe)/2; gt={k for k in gt if np.linalg.norm(U[gu==k,26:29].mean(0)-ce_)<min(np.linalg.norm(U[gu==k,26:29].mean(0)-b) for b in bz)}
  m_=f.m; ra=.030*m_**.8; tz=set(gt)|{f.gt}; cab=set(range(f.gcab[0],f.gcab[0]+1))
  def cala(nombre,pts,r,grupos):
    B=U[np.isin(gu,list(grupos))]; d=grupo_sdf(B,np.array(pts)); h=(r-d)/r; j=np.argmax(h)
    if h[j]>.55: hon[nombre]=round(float(h[j]),2)
  for l,A_,gb,gm,ot,otm in(('a',f.An,f.gan,f.ganm,f.gaf,f.gafm),('b',f.Af,f.gaf,f.gafm,f.gan,f.ganm)):
    E,Wr,Hd=A_[1],A_[2],A_[3]; an=[E*.4+Wr*.6,E*.2+Wr*.8,Wr]; ma=[Wr*.4+Hd*.6,Hd]
    cala(f'ante-{l}>torso',an,ra,tz); cala(f'mano-{l}>torso',ma,.040*m_**.6,tz); cala(f'ante-{l}>cabeza',an,ra,cab); cala(f'mano-{l}>cabeza',ma,.040*m_**.6,cab); cala(f'mano-{l}>brazo',ma,.036*m_**.6,{ot}); cala(f'mano-{l}>piernas',ma,.040*m_**.6,{f.gln,f.glf}); cala(f'ante-{l}>piernas',an,ra,{f.gln,f.glf})
  for l,L,ot in(('a',f.Ln,f.glf),('b',f.Lf,f.gln)):
    K_,An_,T_=L[1],L[2],L[3]; cala(f'pierna-{l}>pierna',[K_*.6+An_*.4,K_*.3+An_*.7,An_],.045*m_**.4,{ot}); cala(f'pierna-{l}>torso',[K_,K_*.6+An_*.4,An_],.045*m_**.4,{f.gt}); cala(f'pierna-{l}>cabeza',[K_,K_*.6+An_*.4,An_,T_],.045*m_**.4,cab)
  return round(area,1),det,hon
def tarea(a):
  n,i,P,ex=a
  try: return (n,i)+mira(n,P,ex,man=P.get('man'))
  except Exception as z: return n,i,-1,str(z),{}
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor
  D={d['id']:d for d in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json')))}; ids=sys.argv[1].split(',') if len(sys.argv)>1 else Vv.IDS; paso=int(sys.argv[2]) if len(sys.argv)>2 else 1; out=sys.argv[3] if len(sys.argv)>3 else 'audita.json'; R={}
  with ProcessPoolExecutor(2) as p:
    for n in ids:
      L,C_,_=X.plan(n,D[n]); q=list(p.map(tarea,[(n,i,*L[i]) for i in range(0,len(L),paso)],chunksize=4)); du={}
      for c,v in C_.items():
        for j,fr in enumerate(v['f']): du.setdefault(fr[1],f'{c}:{j}')
      R[n]=[dict(i=i,clip=du.get(i,'?'),area=a,det=d,hon=h) for _,i,a,d,h in q]; mal=[r for r in R[n] if r['area']>8]; ho=[r for r in R[n] if r['hon']]
      cu={}
      for r in ho:
        for k in r['hon']: cu[k]=cu.get(k,0)+1
      print(n,len(q),'tela rota >8cm2:',len(mal),'area media',round(np.mean([r['area'] for r in R[n]]),1),'| metidos:',len(ho),dict(sorted(cu.items(),key=lambda t:-t[1])),flush=True); json.dump(R,open(out,'w'))
