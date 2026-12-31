"""La ropa envuelve al cuerpo y nada la atraviesa: cada prenda se abre lo que haga falta sobre lo que cubre, y las cintas y la cola cuelgan por fuera."""
import numpy as np
from anat import V,u,marco,curva
BASE=dict(gato='dobok negrop',caballo='chaqueta pant',ajolote='malla',perro='short',cuervo='short',panda='tunica',oso='malla',mono='pant',tigre='negro',rana='short_',pulpo='gi')
ENCIMA=dict(gato='ribete cinta',caballo='ribete cinta cuero zapato',ajolote='faja borde bota',perro='franja cuero',cuervo='tela oro',panda='faja',oso='ribete',mono='cuerda cuerda2',tigre='tela',rana='faja soga',pulpo='ribete cinta')
def sdf(A,P):
  """Distancia de cada punto a cada volumen (sin arrugas)."""
  P=np.atleast_2d(P); d=P[:,None,:]-A[None,:,8:11]; R=A[:,17:26].reshape(-1,3,3); l=np.einsum('nij,pnj->pni',R,d); r=A[:,14:17]; o=np.full(l.shape[:2],9.); t=A[:,0].astype(int)
  m=t==0
  if m.any(): ab=A[m,11:14]-A[m,8:11]; h=np.clip((d[:,m]*ab).sum(-1)/((ab*ab).sum(-1)+1e-9),0,1); o[:,m]=np.linalg.norm(d[:,m]-h[...,None]*ab,axis=-1)-(r[m,0]*(1-h)+r[m,1]*h)
  m=t==1
  if m.any(): q=l[:,m]/r[m]; k0=np.linalg.norm(q,axis=-1)+1e-6; k1=np.linalg.norm(q/r[m],axis=-1)+1e-6; o[:,m]=np.where(k0<.02,-r[m].min(-1),k0*(k0-1)/k1)
  m=t>=2
  if m.any(): q=np.abs(l[:,m])-r[m]; o[:,m]=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)
  return o
def cerca(A,P): return sdf(A,P).min(1) if len(A) else np.full(len(np.atleast_2d(P)),9.)
def fuera(A,P,r,fijo=1,hacia=None,vueltas=10,tope=.30):
  """Saca los puntos de P (menos los `fijo` primeros) del cuerpo A, dejando `r` de aire."""
  P=np.array(P,np.float64); O=P.copy(); h=.006; E=np.eye(3)*h
  for _ in range(vueltas):
    d=cerca(A,P[fijo:]); m=d<r
    if not m.any(): break
    q=P[fijo:][m]; g=np.stack([cerca(A,q+E[i])-cerca(A,q-E[i]) for i in range(3)],-1); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
    if hacia is not None: g=g+np.float64(hacia)*.35; g/=np.linalg.norm(g,axis=1,keepdims=True)
    q=q+g*np.minimum(r-d[m]+.002,.05)[:,None]; P[fijo:][m]=q; D=P-O; l=np.linalg.norm(D,axis=1,keepdims=True); P=O+D*np.minimum(1,tope/np.maximum(l,1e-6))
    P[:,1]=np.maximum(P[:,1],.02)
  return P
def principal(e,ps): c=[int(p[3]) for p in ps if p[3]>=0]; return e.mats[max(set(c),key=c.count)]['n'] if c else ''
def grupos(e,f,n):
  """Prendas por capa: (base, encima)."""
  G={}; [G.setdefault(int(p[1]),[]).append(p) for p in e.p if p[4]==0]; cu={f.gt,f.gan,f.gaf,f.gln,f.glf,f.ganm,f.gafm}; b,c=BASE[n].split(),ENCIMA[n].split(); B,C=[],[]; g0,g1=e.gcab
  for k,ps in G.items():
    if k in cu or g0<=k<=g1 or k in getattr(e,'telas',[]): continue
    m=principal(e,ps)
    if m in b: B.append(k)
    elif m in c: C.append(k)
  return G,B,C
def abriga(e,f,n,capas=(.030,.010),aire=(.005,.007)):
  """Copia dentro de cada prenda los volúmenes que cubre, un poco más gruesos: la tela cede y el cuerpo nunca asoma."""
  G,B,C=grupos(e,f,n); piel={k:np.array(G[k],np.float64) for k in(f.gt,f.gan,f.gaf,f.gln,f.glf) if k in G}; brazos={f.gan,f.gaf}; nuevo=[]
  cola_=set(range(getattr(f,'gco',0),getattr(f,'gco',0)+(1 if getattr(f,'gco',0) else 0)))
  def copia(k,fuentes,al,ai):
    T=np.array(G[k],np.float64); mt=max(set(T[:,3].astype(int)),key=list(T[:,3].astype(int)).count); fo=float(np.median(T[:,5])); fq=float(np.median(T[:,7]))
    ce=T[:,26:29].mean(0); ds=[(np.linalg.norm(ce-(L[1]*.6+L[2]*.4)),L[1],L[2]) for L in(f.Ln,f.Lf)]; q0=min(ds,key=lambda z:z[0]); can=(q0[1],q0[2]) if q0[0]<.16 else None
    for q,A in fuentes:
      c=A[:,26:29]; d=cerca(T,c); dentro=d<.004
      if q in brazos and dentro.sum()<6: continue
      if not dentro.any(): continue
      # solo hace falta copiar lo que está al alcance de la tela
      sel=d<al+A[:,29]*.9
      if can is not None and q in(f.gln,f.glf): K_,An_=can; t=((c-K_)@(An_-K_))/((An_-K_)@(An_-K_)); sel&=t>.10      # la caña solo abraza la pierna, no el muslo
      for p in A[sel]:
        p=p.copy(); r=p[14:17]; r[:2 if p[0]==0 else 3]+=ai; p[14:17]=r; p[1]=k; p[3]=mt; p[4]=3+al; p[5]=fo*.5; p[6]=0; p[7]=fq; p[29]+=ai+.004; nuevo.append(list(p))
  for k in B: copia(k,piel.items(),capas[0],aire[0])
  sobre={**piel,**{k:np.array(G[k],np.float64) for k in B}}
  ext=[p for p in nuevo]      # la cinta también abraza lo que la prenda cedió
  for k in B: x=[p for p in ext if p[1]==k]; sobre[k]=np.vstack([sobre[k],np.array(x,np.float64)]) if x and False else sobre[k]
  for k in C: copia(k,sobre.items(),capas[1],aire[1]+(aire[0] if B else 0))
  e.p+=nuevo; return len(nuevo)
def cae(A,C,L,r,hacia,n=9,lado=None,ancho=0.,viento=(0,0,0),vueltas=46):
  """Tela que cuelga de C: empieza estirada hacia fuera, cae por su peso y se acuesta sobre lo que encuentra."""
  h=u(np.float64(hacia)); g=V(0,-.020,0)+np.float64(viento)*.10; l=L/(n-1); P=np.array([C+h*l*i+V(0,.004*i,0) for i in range(n)]); E=np.eye(3)*.006; c=A[:,26:29]-C; A=A[np.linalg.norm(c,axis=1)<L+A[:,29]+.05]
  cols=(0,) if not ancho else(0,-1,1)
  for v in range(vueltas):
    P[1:]+=g*(1 if v<vueltas*.7 else .4)
    for _ in range(2):
      for i in range(1,n): d=P[i]-P[i-1]; P[i]=P[i-1]+d*(l/max(1e-6,np.linalg.norm(d)))
      if len(A):
        for s in cols:
          q=P[1:]+(0 if not s else lado*ancho*s); d=cerca(A,q); m=d<r
          if m.any():
            z=q[m]; G=np.stack([cerca(A,z+E[k])-cerca(A,z-E[k]) for k in range(3)],-1); G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9; G=G+h*.25; G/=np.linalg.norm(G,axis=1,keepdims=True); P[1:][m]+=G*np.minimum(r-d[m],.04)[:,None]
      P[:,1]=np.maximum(P[:,1],.022)
  return P
def cuelga(e,f,n):
  """Faldones y puntas de cinta: caen por su peso, siempre por fuera de muslos, tela y rodillas."""
  L=getattr(e,'colgantes',[]); Q=getattr(e,'paneles',[]); vi=f.W@np.float64(f.P['viento'])
  if not L and not Q: return
  def cuerpo():
    G,B,C=grupos(e,f,n); ks={f.gt,f.gln,f.glf,*B,*getattr(e,'telas',[])}; return np.array([p for k in ks if k in G for p in G[k]],np.float64)
  H_=f.P.get('_h') or {}; W=f.W
  def asienta(A,P,r,l,lado=None,ancho=0.,hacia=None):
    """La cadena simulada se acomoda sobre la tela esculpida: ni se mete ni se estira."""
    P=np.array(P); E=np.eye(3)*.006; c=A[:,26:29]-P[0]; A=A[np.linalg.norm(c,axis=1)<l*len(P)+A[:,29]+.08]
    for v in range(9):
      peor=0.
      for s in((0,) if not ancho else(0,-1,1)):
        q=P[1:]+(0 if not s else lado*ancho*s); d=cerca(A,q); m=d<r
        if m.any():
          z=q[m]; g=np.stack([cerca(A,z+E[k])-cerca(A,z-E[k]) for k in range(3)],-1); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
          if hacia is not None: g=g+hacia*.25; g/=np.linalg.norm(g,axis=1,keepdims=True)
          P[1:][m]+=g*np.minimum(r-d[m],.05)[:,None]*(1. if not s else .7); peor=max(peor,float((r-d[m]).max()))
      if ancho:
        for i in range(1,len(P)): d=P[i]-P[i-1]; P[i]=P[i-1]+d-lado*np.dot(d,lado)*.6
      if v<7 and len(P)>3: P[1:-1]=P[1:-1]*.70+(P[:-2]+P[2:])*.15      # la tela gruesa no hace esquinas
      for i in range(1,len(P)): d=P[i]-P[i-1]; P[i]=P[i-1]+d*(l/max(1e-6,np.linalg.norm(d)))
      P[:,1]=np.maximum(P[:,1],.022)
      if peor<.003 and v>1: break
    return P
  for j,pa in enumerate(Q):
    C,ax,az,l_,sg=pa[:5]; op=pa[5] if len(pa)>5 else dict(w=[.060,.085,.100,.110],mat='chaqueta',borde='boton'); h=H_.get(f'panel.{j}'); an=op['w'][1]*.26; A=cuerpo()
    P=cae(A,C,l_,.024,az,9,ax,an,vi) if h is None else asienta(A,np.array([C+W@np.float64(q) for q in h]),.022,l_/(len(h)-1),ax,an,az)
    P=curva(P,24); g=e.grupo(); e.telas=getattr(e,'telas',[])+[g]; m=len(P); w=np.interp(np.linspace(0,1,m-1),np.linspace(0,1,len(op['w'])),op['w']); N=[]; e.blando=getattr(e,'blando',[])+[(g,P[0],l_,1.)]
    for i in range(m-1): d=u(P[min(m-1,i+2)]-P[max(0,i-1)]); nn=np.cross(d,ax)*sg; nn=nn if np.linalg.norm(nn)>.25 else (N[-1] if N else az); nn=nn-d*np.dot(nn,d); N.append(u(nn))
    N=[u(sum(N[max(0,i-2):i+3])) for i in range(m-1)]
    for i in range(m-1): d=P[i+1]-P[i]; e.caja((P[i]+P[i+1])/2,V(w[i],np.linalg.norm(d)*.80+.003,.0075),marco(d,N[i]),op['mat'],g,k=.014,red=.006)
    if op.get('estampa'): import estampa; estampa.tira(e,g,P,w,ax,*op['estampa'])
    elif op.get('borde'):
      for i in range(m-1):
        d=P[i+1]-P[i]; [e.caja((P[i]+P[i+1])/2+u(np.cross(d,N[i]))*w[i]*.90*s_,V(w[i]*.10+.003,np.linalg.norm(d)*.95,.0100),marco(d,N[i]),op['borde'],g,op=2,k=.0008,red=.001) for s_ in(-1,1)]
      d=P[-1]-P[-3]; e.caja(P[-1]-u(d)*.008,V(w[-1]*1.1,.012,.012),marco(d,N[-1]),op['borde'],g,op=2,k=.0008,red=.001)
  if L:
    A=cuerpo()
    for j,(g,P,mat,az) in enumerate(L):
      l_=sum(np.linalg.norm(b-a) for a,b in zip(P,P[1:])); D=u(P[-1]-P[0]); sg=np.sign(np.dot(D,f.Rp[:,0])) or 1; h=H_.get(f'cinta.{j}')
      if h is None: R_=cae(A,P[0],l_,.015,az+f.Rp[:,0]*.35*sg,8,viento=vi); R_=[p+f.Rp[:,0]*sg*.022*i/7 for i,p in enumerate(R_)]
      else:
        R_=np.array([P[0]+W@np.float64(q) for q in h]); de=[pa for pa in Q if pa[4]>0]
        if de: R_=R_+az*.050*np.clip(np.arange(len(R_))*.6,0,1)[:,None]      # la cinta va por delante del faldón
        R_=asienta(A,R_,.016,l_/(len(h)-1),hacia=az*(3. if de else 1.))
      e.blando=getattr(e,'blando',[])+[(g,P[0],l_,1.)]; R_=curva(R_,30); x_=f.Rp[:,0]; m=len(R_)
      if mat in getattr(e,'puntas_est',{}): import estampa; estampa.tira(e,g,R_,[.0205]*(m-1),x_,*e.puntas_est[mat])
      for i,(a,b) in enumerate(zip(R_,R_[1:])): d=u(R_[min(m-1,i+2)]-R_[max(0,i-1)]); nn=np.cross(d,x_); nn=nn if np.linalg.norm(nn)>.25 else az; nn=u(nn-d*np.dot(nn,d)); e.caja((a+b)/2,V(.0205,np.linalg.norm(b-a)*.85+.003,.0065),marco(d,nn),mat,g,k=.012,red=.005)
  e.colgantes=[]; e.paneles=[]
def empujes(e,f,n):
  """Cuánto hay que correr cada mano y cada pie para que nada quede metido en otra parte. Devuelve {'mn':v,'mf':v,'pn':v,'pf':v} en mundo y la peor hondura."""
  G,B,C=grupos(e,f,n); arr=lambda ks:np.array([p for k in ks if k in G for p in G[k]],np.float64).reshape(-1,30)
  E1=np.eye(3)*.006; W=f.W; fr=W[:,2]; m=f.m; ra=.030*m**.8; rm=.040*m**.62*(1.35 if n=='perro' else 1); S=lambda A:(A[1],A[2],A[3])
  # tela del cuerpo, sin mangas ni muñequeras
  tela=[]
  for k in [*B,*C]:
    c=np.mean([p[26:29] for p in G[k]],0); da=min(np.linalg.norm(c-(A_[1]*.5+A_[2]*.5)) for A_ in(f.An,f.Af)); dt=np.linalg.norm(c-(f.Ch+f.Pe)/2)
    if dt<da: tela.append(k)
  tor=arr([f.gt,*tela]); pier=arr([f.gln,f.glf]); cab=arr([e.gc]); bra=dict(n=arr([f.gan,f.ganm]),f=arr([f.gaf,f.gafm])); O={}; peor=0.
  def saca(P,r,A,deja,sesgo):
    if not len(A): return 0.,None
    P=np.array(P); d=cerca(A,P); h=r-d; j=int(np.argmax(h/r)); q=h[j]/r
    if q<=deja: return q,None
    p=P[j:j+1]; g=np.array([cerca(A,p+E1[i])[0]-cerca(A,p-E1[i])[0] for i in range(3)]); g=u(u(g)+sesgo*(.35+.5*(q>1.4))); return q,g*(h[j]-deja*.5*r)
  for l,A_,ot,sg in(('n',f.An,'f',1),('f',f.Af,'n',-1)):
    E,Wr,Hd=S(A_); an=[E*.55+Wr*.45,E*.35+Wr*.65,E*.15+Wr*.85]; ma=[Wr*.45+Hd*.55,Hd,Hd+(Hd-Wr)*.35]; ses=fr*.8+f.Rc[:,0]*sg*.7; tot=np.zeros(3)
    for pts,r,A,de in((an,ra,tor,.30),(ma,rm,tor,.26),(an,ra,cab,.15),(ma,rm,cab,.22),(an,ra,pier,.30),(ma,rm,pier,.30),(ma,rm,bra[ot],.42),(an,ra,bra[ot],.42)):
      q,v=saca(pts,r,A,de,ses); 
      if v is not None:
        peor=max(peor,q); v=v*(.6 if A is bra[ot] else 1.); tot=v if np.linalg.norm(v)>np.linalg.norm(tot) else tot
    if np.linalg.norm(tot)>.002: O['m'+l]=tot
  rp=.048*m**.4
  for l,L,ot,sg in(('n',f.Ln,f.glf,1),('f',f.Lf,f.gln,-1)):
    K_,An_,T_=S(L); q,v=saca([K_*.6+An_*.4,K_*.3+An_*.7,An_,T_],rp,arr([ot]),.50,f.Rp[:,0]*sg)
    if v is not None: peor=max(peor,q); O['p'+l]=v*.6
  return O,peor
