"""Física de lo que cuelga: cintas, faldones, colas, pelo, listones, cadenas y dobladillos.

Cada animación se recorre en tiempo real, a 240 pasos por segundo. Lo que cuelga tiene peso, inercia, roce con el aire
y choca con piernas, cadera y torso. Lo que tiene forma propia (una cola, un mechón) además quiere volver a ella.
De cada dibujo sale la postura exacta de cada pieza, así que la tela llega tarde a los golpes, se pasa y regresa."""
import numpy as np, math, os, json, hashlib, pickle, types
from anat import V,u,giro,marco
G=13.; DT=1/240; TAU=2*math.pi
REG={}
# nombre → (rigidez en la raíz, en la punta, amortiguación, roce con el aire, peso, tope del desvío)
FORMA=dict(cola=(30.,8.5,.26,.9,.25,.50),ten=(26.,9.,.24,1.,.22,.45),barba=(24.,10.,.22,1.2,.35,.16),pelo=(24.,8.,.24,2.4,.0,.23),bam=(26.,26.,.15,.0,1.,.035),bajo=(17.,17.,.20,2.4,.55,.048),man=(19.,19.,.20,2.,.5,.040),col=(15.,15.,.17,.8,.8,.055),ore=(30.,24.,.22,1.6,.4,.030),bra=(24.,13.,.17,1.8,.3,.075),pcola=(24.,13.,.22,2.6,.4,.22),plu=(24.,13.,.20,2.6,.35,.16),tren=(20.,9.,.20,1.,.6,.16))
# nombre → (roce con el aire, freno propio, rigidez al doblez, radio de choque)
LIBRE=dict(cinta=(1.6,1.0,40.,.020),panel=(1.8,1.8,20.,.028),liston=(3.0,1.2,24.,.018),cad=(.5,.8,.0,.0),fleco=(1.3,1.4,60.,.016))
# cuánto puede girar el primer tramo y cuánto doblarse cada unión (grados): la tela gruesa no se hace bola
GIRO=dict(cinta=(88.,21.),panel=(58.,24.),liston=(96.,24.),cad=(100.,48.),fleco=(40.,13.))
clase=lambda n:n.rstrip('0123456789_nf') if n not in('col','cola') else n
def tipo_(nom):
  b=nom.split('.')[0]; return b
def marcos(f):
  yw=lambda R:giro(math.degrees(math.atan2(R[2,2],R[0,2]))); I=np.eye(3); return dict(pel=(f.Pe,f.Rp,f.Rp),pecho=(f.Ch,f.Rc,f.Rc),cab=(f.H,f.Rh,f.Rh),cabw=(f.H,f.Rh,yw(f.Rh)),an=(f.An[2],I,I),af=(f.Af[2],I,I))
def molde(n,P):
  """Solo el armazón de la pose: huesos y marcos, sin esculpir nada."""
  import vivos as Vv
  P={k:v for k,v in P.items() if k!='_h'}; mo=Vv.Molde(n,P,46); mo.e=types.SimpleNamespace(p=[]); r=registro(n); f=mo.armazon(*r['arm']); f.mo=mo; return f
def registro(n):
  """Construye el diseño una vez y anota qué cuelga, de dónde y cuánto mide."""
  if n in REG: return REG[n]
  import vivos as Vv
  r=REG[n]=dict(arm=None,h={}); Vv.GRABA=r
  try: e,f=Vv._arma(n,{},'normal',46,None)
  finally: Vv.GRABA=None
  M=marcos(f)
  for i,(g,P,mat,az) in enumerate(getattr(e,'colgantes',[])):
    L=sum(np.linalg.norm(b-a) for a,b in zip(P,P[1:])); o,A,B=M['pel']; D=u(P[-1]-P[0]); r['h'][f'cinta.{i}']=dict(tipo='libre',marc='pel',a=A.T@(P[0]-o),L=L,n=8,d=A.T@u(az*1.+D*.6))
  for i,pa in enumerate(getattr(e,'paneles',[])): C,ax,az,l_=pa[:4]; o,A,B=M['pel']; r['h'][f'panel.{i}']=dict(tipo='libre',marc='pel',a=A.T@(C-o),L=l_,n=8,d=A.T@az,lado=A.T@ax,an=.022)
  return r
def anota(f,nom,P,tipo,marc,k):
  import vivos as Vv
  r=Vv.GRABA; P=np.array(P); n=len(P)
  if isinstance(marc,tuple): r['h'][nom]=dict(tipo=tipo,marc=marc,L=0,n=n+(1 if marc[0]=='tn' else 0) if False else n,**k); return
  o,A,B=marcos(f)[marc]; r['h'][nom]=dict(tipo=tipo,marc=marc,a=A.T@(P[0]-o),q=(P-P[0])@B,L=float(sum(np.linalg.norm(b-a) for a,b in zip(P,P[1:]))),n=n if tipo=='forma' else k.get('n',6),d=A.T@u(P[1]-P[0]),**{a:b for a,b in k.items() if a!='n'})
def reposo(f,nom,h):
  """Dónde estaría la pieza en esa pose si nada se moviera."""
  m=h['marc']
  if isinstance(m,tuple):
    if m[0]=='tw': return np.array(f.tw0(m[1]))
    if m[0]=='tn': o,A,_=marcos(f)['pecho']; return np.array([o+A@m[3]]+f.tn0(m[1],m[2]))
    if m[0]=='fn': return np.array(m[1](f))
  o,A,B=marcos(f)[m]; a=o+A@h['a']
  if h['tipo']=='libre': d=u(A@h['d']); return np.array([a+d*h['L']*i/(h['n']-1)*.35-V(0,1,0)*h['L']*i/(h['n']-1)*.93 for i in range(h['n'])])
  return a+h['q']@B.T
def choques(f,n):
  """Cápsulas del cuerpo: muslos, espinillas, cadera y torso."""
  m=f.m**.5; w=f.an; r=[(f.Ln[0],f.Ln[1],.088*m),(f.Lf[0],f.Lf[1],.088*m),(f.Ln[1],f.Ln[2],.060*m),(f.Lf[1],f.Lf[2],.060*m),(f.Pe-f.Rp[:,0]*.05*w,f.Pe+f.Rp[:,0]*.05*w,.112*w**.5),(f.F(.3)[0],f.Ch,.110*w**.5),(f.N1,f.H,.100*CAB.get(n,1.2))]; return np.array([np.concatenate([a,b,[q]]) for a,b,q in r])
CAB=dict(gato=1.20,cuervo=1.377,panda=1.368,caballo=1.24,perro=1.178,oso=1.349,mono=1.273,tigre=1.235,ajolote=1.17,pulpo=1.235,rana=1.33)
VEL=dict(run=(5.2,0),**{'dash-f':(8.4,0),'dash-b':(-6.6,0)})
DESDE_GUARDIA=('hit-','r-','dash','jump','block','launched','headless','maimed','folded')
def tiempos(nom,c):
  f=c['f']
  if c.get('mov'):
    s,a,r=c['ff']; T=lambda t:t*s if t<=1 else s+(t-1)*a if t<=2 else s+a+(t-2)*r; return [T(float(x[0]))/60 for x in f],sum(c['ff'])/60
  return [float(x[0])*c['dur']/60 for x in f],c['dur']/60
def simula(n,nom,c,walk=.05,guardia=None):
  """Devuelve, para cada dibujo del clip, {pieza: puntos respecto a su raíz, en ejes del peleador}."""
  import vivos as Vv
  R=registro(n)['h']; ks=[k for k in R]; ta=Vv.C[n]['talla']
  if not ks: return [dict() for _ in c['f']]
  ts,T=tiempos(nom,c); cu=[]; lib=[R[k]['tipo']=='libre' for k in ks]; N=max(R[k]['n'] for k in ks); S=len(ks); L_=[(t,x[1],x[3]) for t,x in zip(ts,c['f'])]
  if guardia is not None and not c['loop'] and(c.get('mov') or not c['loop'] and nom not in('down','getup','kneel','intro','victory','taunt','crouch','land','land-b') ) : L_=[(-2.5/60,guardia,np.zeros(3))]+[(max(t,0),P,to) for t,P,to in L_]
  c0=V(0,.95,0)
  for t,P,to in L_:
    f=molde(n,P); a=math.radians(float(to[2])); Z=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); D=V(float(to[0])/ta,float(to[1])/ta,0); W=f.W; X=np.zeros((S,N,3)); lad=np.zeros((S,3))
    mu=lambda p:(np.asarray(p)-c0)@Z.T+c0+D
    for s,k in enumerate(ks):
      h=R[k]; Q=reposo(f,k,h); q=mu(Q)
      if h['marc']=='cabw': q=q[0]+(Q-Q[0])      # el pelo cae hacia el piso de verdad aunque el cuerpo gire
      if h['tipo']=='libre': q=q[0]+(Q-Q[0])
      X[s,:len(q)]=q; X[s,len(q):]=q[-1]
      if 'lado' in h: lad[s]=Z@(f.Rp@h['lado'])*h.get('an',.05)
    K=choques(f,n); K=np.hstack([mu(K[:,:3]),mu(K[:,3:6]),K[:,6:]]); vi=Z@(W@np.float64(P['viento']))*22; cu.append((t,X,K,lad,vi,Z,D,W))
  tk=np.array([q[0] for q in cu]); XX=np.array([q[1] for q in cu]); KK=np.array([q[2] for q in cu]); LA=np.array([q[3] for q in cu]); VI=np.array([q[4] for q in cu]); lp=bool(c['loop'])
  if lp: tk=np.append(tk,tk[0]+T); XX=np.concatenate([XX,XX[:1]]); KK=np.concatenate([KK,KK[:1]]); LA=np.concatenate([LA,LA[:1]]); VI=np.concatenate([VI,VI[:1]])
  def en(t):
    if lp: t=(t-tk[0])%T+tk[0]
    i=int(np.clip(np.searchsorted(tk,t,'right')-1,0,len(tk)-2)); w=float(np.clip((t-tk[i])/max(1e-6,tk[i+1]-tk[i]),0,1)); return tuple(A[i]*(1-w)+A[i+1]*w for A in(XX,KK,LA,VI))
  # datos por pieza
  li=np.array(lib); I_=np.arange(N); np_=np.array([R[k]['n'] for k in ks]); vivo=(I_[None]<np_[:,None]); 
  if len(cu)==1: en=lambda t:(XX[0],KK[0],LA[0],VI[0])
  om=np.zeros((S,N)); ze=np.zeros((S,1,1)); kd=np.zeros((S,1,1)); pe=np.zeros((S,1,1)); fr=np.zeros((S,1,1)); do=np.zeros((S,1,1)); ra=np.zeros((S,1)); Lg=np.zeros((S,N-1))
  for s,k in enumerate(ks):
    b=tipo_(k); h=R[k]; j=int(k.split('.')[1]) if '.' in k and k.split('.')[1].isdigit() else 0
    if lib[s]: kd[s],fr[s],do[s],ra[s]=LIBRE[b]; pe[s]=1.; Lg[s,:h['n']-1]=h['L']/(h['n']-1); kd[s]*=1+.12*(j%3)
    else: r0,r1,ze[s],kd[s],pe[s],_=FORMA[b]; q=np.linspace(0,1,h['n']); om[s,:h['n']]=(r0*(r1/r0)**(q**.7))*(1+.05*((j*3)%5-2))*h.get('duro',1.)
  pan=np.array([tipo_(k)=='panel' for k in ks]); GI=[GIRO.get(tipo_(k),(180,180)) for k in ks]; c1=np.array([[math.cos(math.radians(g[0])),math.sin(math.radians(g[0]))] for g in GI]); c2=np.array([[math.cos(math.radians(g[1])),math.sin(math.radians(g[1]))] for g in GI])
  om=om[...,None]; run=abs(VEL.get(nom,(0,0))[0]); vr=VEL.get(nom,(walk*60/ta if nom=='walk-f' else -walk*60*.85/ta if nom=='walk-b' else 0.,0))[0]; salto=nom.startswith('jump')
  if salto or nom.startswith('land'):
    import saltos; v0,gu,gd=saltos.velocidades(n,nom); sa,su,ba=saltos.fases(n,nom); av=saltos.cifras(n,nom)[4]*60/ta*(1 if nom=='jump-f' else -1 if nom=='jump-b' else 0)
    def sube(t):      # a qué velocidad va el cuerpo hacia arriba, y si ya está en el aire
      f=t*60-sa
      if nom.startswith('land'): return (-gd*ba*60/ta,1.) if t<0 else (0.,0.)
      return (0.,0.) if f<0 else ((v0-gu*f)*60/ta,1.) if f<su else (-gd*(f-su)*60/ta,1.)
  mueve=vivo.copy(); mueve[:,0]=False; mv=mueve[...,None]
  def paso(p,v,t,X,Xv,K,la,vi,brisa):
    vy,vo=sube(t) if salto or nom.startswith('land') else (0.,0.); g=G*(1.-.55*vo); air=V(-vr-(av*vo if salto else 0.),-np.clip(vy*.7,-4.2,4.2),0)+vi+brisa; a=kd*(air-v)+np.array([0,-g,0])*pe*1.
    if (~li).any(): a=a+np.where(li[:,None,None],0,om*om*(X-p)-2*ze*om*(v-Xv))
    a=a-fr*v
    if N>2: d=p[:,1:-1]*2-p[:,:-2]-p[:,2:]; a[:,2:]+=do*d*10*vivo[:,2:,None]
    v=v+a*DT; q=p+v*DT*mv; q[:,0]=X[:,0]
    # largo fijo y choque con el cuerpo
    ii=np.where(li)[0]
    for it in range(4):
      if len(ii):
        for i in range(1,N):
          d=q[ii,i]-q[ii,i-1]; l=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; e=(l-Lg[ii,i-1:i])/l*d
          if i==1: q[ii,i]-=e
          else: q[ii,i]-=e*.62; q[ii,i-1]+=e*.38
        q[ii,0]=X[ii,0]
      if it%2==1:
        sel=ii if len(ii) else []
        if len(sel):
          B=q[sel,1:]; r_=ra[sel][:,None,:]; 
          for lado in ((0,) if not (np.abs(la[sel])>0).any() else (0,-1,1)):
            Bq=B+la[sel][:,None,:]*lado; ab=K[:,3:6]-K[:,:3]; w=np.einsum('snkj,kj->snk',Bq[:,:,None]-K[None,None,:,:3],ab)/((ab*ab).sum(1)+1e-9); w=np.clip(w,0,1); c_=K[:,:3]+w[...,None]*ab; d=Bq[:,:,None]-c_; l=np.linalg.norm(d,axis=-1)+1e-9; h=(K[:,6]+r_)-l; j=h.argmax(-1); hm=np.take_along_axis(h,j[...,None],-1)[...,0]; dm=np.take_along_axis(d,j[...,None,None],2)[:,:,0]/np.take_along_axis(l,j[...,None],-1); B=B+dm*np.maximum(hm,0)[...,None]*(ra[sel][:,None,:]>0)*(.6 if lado else 1.)
          q[sel,1:]=B
    if len(ii):      # tope de giro y de doblez
      nl=np.linalg.norm(la,axis=1,keepdims=True); ll=np.where(nl>1e-6,la/np.maximum(nl,1e-6),0)
      rf=X[ii,1]-X[ii,0]; rf/=np.linalg.norm(rf,axis=1,keepdims=True)+1e-9
      tm=K[:2,3:6]-K[:2,:3]; tm=tm/(np.linalg.norm(tm,axis=1,keepdims=True)+1e-9); hz=rf*[1,0,1]; hz=hz/(np.linalg.norm(hz,axis=1,keepdims=True)+1e-6); mus=np.where(hz@(tm*[1,0,1]).T>.22,tm[None,:,1]+.16,-1.).max(1).clip(-1,.12)      # si la pierna sube, la tela descansa sobre ella
      for i in range(1,N):
        d=q[ii,i]-q[ii,i-1]; d=d-ll[ii]*((d*ll[ii]).sum(1)[:,None])*.80; d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; lim=(c1 if i==1 else c2)[ii]; co=(d*rf).sum(1); m=(co<lim[:,0])&vivo[ii,i]
        if m.any(): pe_=d[m]-rf[m]*co[m][:,None]; pe_/=np.linalg.norm(pe_,axis=1,keepdims=True)+1e-9; d[m]=rf[m]*lim[m,:1]+pe_*lim[m,1:]
        ty=np.maximum(-math.cos(math.radians(36+50*(i-1)/max(1,N-2))),mus); up=pan[ii]&(d[:,1]>ty)&vivo[ii,i]      # un faldón se abre en curva: poco en la cintura, casi tendido en la orilla
        if up.any(): h_y=np.linalg.norm(d[up][:,[0,2]],axis=1,keepdims=True)+1e-6; ty_=ty[up][:,None]; k_=np.sqrt(1-ty_*ty_); d[up]=np.c_[d[up][:,:1]/h_y*k_,ty_,d[up][:,2:]/h_y*k_]
        q[ii,i]=np.where(vivo[ii,i][:,None],q[ii,i-1]+d*Lg[ii,i-1:i],q[ii,i-1]); rf=d
    q[...,1]=np.where(li[:,None]&(q[...,1]<.022),.022,q[...,1]); q[:,0]=X[:,0]; return q,(q-p)/DT*(1-(.0+1.2*li[:,None,None])*DT)
  h_=T/max(1,round(T/DT)) if lp else DT; X,K,la,vi=en(tk[0]); p=X.copy(); v=np.zeros_like(p); br=lambda t:V(-1.05+.55*math.sin(TAU*t/T+.6)+.18*math.sin(2*TAU*t/T),.06*math.sin(TAU*t/T),.18*math.cos(TAU*t/T)) if lp else V(-.45,0,0)
  if len(ts)==1 or not lp:      # empieza en calma
    for i in range(int(.9/DT)): p,v=paso(p,v*.985,-1. if nom.startswith('land') else 0.,X,np.zeros_like(X),K,la,vi*0,br(0))
  O=[None]*len(L_); ini=tk[0]; fin=tk[-1] if not lp else ini+T; pasos=int(round((fin-ini)/DT)); vueltas=max(3,int(math.ceil(2.4/T))) if lp else 1; Xa=X
  graba={int(round((t-ini)/DT))%max(1,pasos) if lp else int(round((t-ini)/DT)):i for i,(t,_,_) in enumerate(L_)}
  if not lp: graba={}; [graba.setdefault(int(round((t-ini)/DT)),[]).append(i) for i,(t,_,_) in enumerate(L_)]
  else: graba={}; [graba.setdefault(int(round((t-ini)/DT))%max(1,pasos),[]).append(i) for i,(t,_,_) in enumerate(L_)]
  for vu in range(vueltas):
    for i in range(pasos+(0 if lp else 1)):
      if vu==vueltas-1:
        for j in graba.get(i,()): O[j]=p.copy()
      t=ini+(i+1)*DT; X,K,la,vi=en(t); p,v=paso(p,v,t,X,(X-Xa)/DT if (vu or i) else np.zeros_like(X),K,la,vi,br(t)); Xa=X
  sal=[]
  for j,(q,cc) in enumerate(zip(O,cu)):
    if q is None: q=p
    t,X,K,la,vi,Z,D,W=cc; o={}
    for s,k in enumerate(ks):
      b=tipo_(k); m=np_[s]; r=(q[s,:m]-q[s,0])@Z      # de vuelta a la hoja sin girar
      if not lib[s]:
        r0=(X[s,:m]-X[s,0])@Z if R[k]['marc']!='cabw' else np.array(X[s,:m]-X[s,0]); d=r-r0; tp=FORMA[b][5]*np.linspace(0,1,m)[:,None]**.8+1e-6; l=np.linalg.norm(d,axis=1,keepdims=True); d=d*np.tanh(l/tp)/np.maximum(l/tp,1e-6)
        if 'marc' in R[k] and R[k]['marc']!='cabw' and b in('cola','ten','tren','barba','pcola','plu'):      # conserva el largo de cada tramo
          r=r0+d
          for i in range(1,m): a_=r[i]-r[i-1]; r[i]=r[i-1]+a_*(np.linalg.norm(r0[i]-r0[i-1])/(np.linalg.norm(a_)+1e-9))
          o[k]=np.float32((r-r0)@W)
        else: o[k]=np.float32(d@W)
      else: o[k]=np.float32(r@W)
    sal.append(o)
  return sal[len(sal)-len(c['f']):]
CACHE=os.environ.get('FISICA',os.path.join(os.path.dirname(os.path.abspath(__file__)),'fisica'))
def corre(n,o,walk=.05):
  """Pone la física de cada dibujo de todos los clips. Se guarda en disco porque la usan varios programas."""
  import coreo as K; g=K.pz(n,'G'); os.makedirs(CACHE,exist_ok=True); R=registro(n); import saltos; firma=hashlib.md5(); firma.update(open(__file__,'rb').read()); firma.update(repr(saltos.FASES[n]).encode()); firma.update(repr(sorted((k,h['tipo'],h['n'],round(h['L'],4)) for k,h in R['h'].items())).encode())
  for nom in o: [firma.update((nom+'%.4f'%float(x[0])+K.huella(x[1],x[2])+str(np.round(x[3],3))+str(o[nom]['dur'])).encode()) for x in o[nom]['f']]
  ar=f'{CACHE}/{n}-{firma.hexdigest()[:12]}.pkl'
  if os.path.exists(ar): S=pickle.load(open(ar,'rb'))
  else:
    S={}; ya={}
    for nom,c in o.items():
      cl=(tuple(K.huella(dict(x[1]),'') for x in c['f']),c['dur'],c['loop'],nom in VEL or nom if nom.startswith('land') else nom.startswith(('walk','jump')))      # idle cansado, cerrado… comparten movimiento
      if cl not in ya: ya[cl]=simula(n,nom,c,walk,g)
      S[nom]=ya[cl]
    pickle.dump(S,open(ar,'wb'))
  for nom,c in o.items(): c['f']=[(t,{**P,'_h':h},e,to) for (t,P,e,to),h in zip(c['f'],S[nom])]
  return o
