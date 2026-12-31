"""La mecánica de un golpe de verdad, para los once: la fuerza sube del piso a la cadera, de la cadera al pecho y del pecho a la mano o al pie;
el pie que carga no patina: se queda plantado o da un paso; el talón de atrás se levanta cuando la cadera entra, y la mano que no pega jala para atrás."""
import math,json,os,numpy as np
import vivos as Vv
from anat import giro
C=Vv.C; RAIZ=46.
CAD=('pel','h','x','z','vuelta'); PIERNA=dict(pn=('pn','rn','tn'),pf=('pf','rf','tf')); BRAZO=dict(mn=('mn','cn','dn','fn'),mf=('mf','cf','df','ff'))
# cómo se mueve cada arte: cuánto manda la cadera, cuánto se despega el talón, cuánto se mete el peso al pegar y si la otra mano jala
ARTE=dict(gato=(1.,.9,.045,.05),cuervo=(1.15,1.,.05,.09),panda=(1.25,.0,.06,.03),caballo=(1.,.7,.06,.06),perro=(1.2,1.,.055,.0),oso=(1.1,.5,.06,.03),mono=(.9,.7,.04,.04),tigre=(1.,.6,.05,.05),ajolote=(1.,.7,.05,.05),rana=(1.1,.0,.07,.05),pulpo=(.9,.4,.04,.03))
def _imp(): 
  p='/tmp/dr.json'; return {n:{m:float(v['drive'][0]) for m,v in d.items()} for n,d in json.load(open(p)).items()} if os.path.exists(p) else {}
IMP=_imp()
def quien(a,b,ta=1.):
  """Con qué pega: lo que más se mueve hacia el rival de una llave a la otra."""
  Wa,Wb=giro(RAIZ+float(a['vuelta'])),giro(RAIZ+float(b['vuelta'])); r={}
  for k in('mn','mf'): r[k]=float((Wb@b[k])[0]-(Wa@a[k])[0])*.9+.35*np.linalg.norm(b[k]-a[k])
  for k in('pn','pf'): r[k]=float((Wb@b[k])[0]-(Wa@a[k])[0])+.55*max(0,b[k][1]-.2) if b[k][1]>.24 else -9
  k=max(r,key=r.get); return k if r[k]>.12 else None
def cadena(n,a,b,s,golpe,recoge,con,mez):
  """De una llave a la siguiente, cada parte del cuerpo a su tiempo."""
  if golpe: c=1-(1-s)**1.75; p=s**1.12; l=s**(2.5 if con in('mn','mf') else 2.05); o=s**1.25; v=1-(1-s)**2.3
  elif recoge: c=s**1.25*(1.+.25*(1-s)); p=s*s*(3-2*s); l=1-(1-s)**1.9; o=p; v=1-(1-s)**2
  else: c=1-(1-s)**1.9; p=1-(1-s)**1.6; l=o=s*s*(3-2*s) if s<1 else 1.; v=1-(1-s)**2
  c,p,l,o,v=[max(0.,min(1.,q)) for q in(c,p,l,o,v)]; q={}
  def pon(ks,t):
    for k in ks:
      if k in a and k in b: q[k]=np.float64(a[k])*(1-t)+np.float64(b[k])*t
  q=dict(mez(a,b,p)); pon(CAD,c); pon(('pecho',),p); pon(('cab','cabo'),v)
  for m,ks in BRAZO.items(): pon(ks,l if m==con or con is None or not golpe else o)
  for m,ks in PIERNA.items():
    t=l if m==con else c if golpe else p; pon(ks,t)
  return q
def adorna(n,P,t,con,hombro,doble):
  """Lo que hace el cuerpo alrededor del golpe: carga, entra con el peso, levanta el talón de atrás y jala con la otra mano."""
  cad,tal,peso,jala=ARTE[n]; car=math.sin(math.pi*min(1.,t/.92)) if t<.92 else 0.; ent=0. if t<.72 else min(1.,(t-.72)/.28) if t<1 else 1. if t<1.5 else max(0.,1-(t-1.5)/.9); ent=ent*ent*(3-2*ent); P=dict(P)
  alto=min(float(P['pn'][1]),float(P['pf'][1])); piso=float(P['h'])>.40 and alto<.19
  if not piso: return P
  puno=con in('mn','mf'); P['h']=P['h']-.020*car*cad
  if puno:
    P['z']=P['z']+peso*ent-.35*peso*car; P['pel']=P['pel']+np.float64((hombro*7*cad*ent-hombro*5*cad*car,0,0)); P['pecho']=P['pecho']+np.float64((hombro*6*ent-hombro*7*cad*car,-2.5*ent,0))
    if not doble: ot='mf' if con=='mn' else 'mn'; P[ot]=P[ot]+np.float64((0,.01,-jala))*ent
    at='pn' if P['pn'][2]<P['pf'][2] else 'pf'; tt='t'+at[1]
    if tal and P[at][1]<.17: P[at]=P[at]+np.float64((0,.045*tal*ent,0)); P[tt]=P[tt]+np.float64(((-1 if at=='pn' else 1)*16*ent*tal,-26*tal*ent))
  else:
    ap='pf' if con=='pn' else 'pn'; tt='t'+ap[1]      # patada: el pie de apoyo gira sobre la punta y abre la cadera
    if P[ap][1]<.17: P[ap]=P[ap]+np.float64((0,.030*tal*ent,0)); P[tt]=P[tt]+np.float64(((1 if ap=='pn' else -1)*26*ent,-15*tal*ent))
    P['mn']=P['mn']+np.float64((.02,-.05,-.08))*ent*(1. if con=='pn' else .5); P['mf']=P['mf']+np.float64((-.02,-.05,-.08))*ent*(1. if con=='pf' else .5)      # el brazo del mismo lado barre hacia atrás
  return P
def vive(P,t,con,hombro):
  """Nadie se queda congelado con el golpe puesto: entra un poco más, y empieza a recoger antes de que acabe."""
  if not 1<t<=2.001: return P
  s=t-1; hunde=math.sin(math.pi*min(1.,s/.55)) if s<.55 else 0.; jala=max(0.,(s-.45)/.55)**1.6; P=dict(P); W=giro(RAIZ+float(P['vuelta']))
  if con in('mn','mf'): P[con]=P[con]+W.T@np.float64((.030*hunde-.075*jala,-.012*jala,0)); P['pecho']=P['pecho']+np.float64((hombro*(3*hunde-5*jala),-1.5*hunde+2*jala,0)); P['pel']=P['pel']+np.float64((hombro*(2*hunde-3*jala),0,0))
  elif con in('pn','pf') and P[con][1]>.24: tt='t'+con[1]; P[con]=P[con]+W.T@np.float64((.022*hunde-.10*jala,.012*hunde-.035*jala,0)); P['pecho']=P['pecho']+np.float64((0,1.5*hunde-3*jala,0)); P['h']=P['h']-.012*jala
  return P
def vuela(o,T):
  """Lo que salta sube y baja en parábola: despega de puntas, los brazos se quedan atrás y al caer las piernas amortiguan."""
  y=[float(q[3][1]) for q in o]; tt=[T(q[0]) for q in o]; i=0; o=list(o)
  while i<len(o):
    if y[i]<=.025: i+=1; continue
    j=i
    while j<len(o) and y[j]>.025: j+=1
    H=max(y[i:j]); gira_=max(abs(float(q[3][2])) for q in o[i:j])>20; a=tt[i-1] if i>0 else tt[0]-1.; b=tt[j] if j<len(o) else tt[-1]+1.
    if H>=.05 and not gira_ and b-a>3:
      for k in range(i,j):
        s=(tt[k]-a)/(b-a); p=.44; h=H*(1-((p-s)/p)**2) if s<p else H*(1-((s-p)/(1-p))**2); v=1-s/p if s<p else -(s-p)/(1-p); t,P,e,to=o[k]; P=dict(P); to=np.float64(to).copy(); to[1]=h; w=min(1.,H/.2)
        P['mn']=P['mn']+np.float64((-.01*v,-.045*v,0))*w; P['mf']=P['mf']+np.float64((.01*v,-.05*v,0))*w; P['pecho']=P['pecho']+np.float64((0,-3*v,0))*w
        for f in('n','f'):
          if P['p'+f][1]<.45: P['t'+f]=P['t'+f]+np.float64((0,-20*max(0,v)))*w
          if v<-.5 and P['p'+f][1]<.4: P['p'+f]=P['p'+f]+np.float64((0,-.05*(-v-.5)*2,0))*w
        o[k]=(t,P,e,to)
      for k,am in((j,.055),(j+1,.030)):
        if k<len(o) and o[k][1]['h']>.5: t,P,e,to=o[k]; P=dict(P); P['h']=P['h']-am*min(1.,H/.3); P['pecho']=P['pecho']+np.float64((0,-5*am/.055,0)); o[k]=(t,P,e,to)
    i=j
  return o
def avance(ff,E,fr=.86):
  v=[.6*E]*ff[0]+[E]*ff[1]; x=E
  for _ in range(ff[2]+1): x*=fr; v.append(x)
  c=np.concatenate([[0],np.cumsum(v)]); return lambda t:float(np.interp(t,range(len(c)),c))
def planta(n,F,ff,E):
  """F: [cuadro, postura, gesto, (x,y,giro)]. Cada pie en el piso se queda donde pisó; si el cuerpo se le va, da un paso."""
  ta=C[n]['talla']; X=avance(ff,E); fin=sum(ff); N=int(round(fin)); ts=[q[0] for q in F]; pata=C[n]['muslo']+C[n]['pierna']
  def en(t):
    i=max(0,min(len(ts)-2,int(np.searchsorted(ts,t,'right'))-1)) if len(ts)>1 else 0; j=min(i+1,len(ts)-1); d=ts[j]-ts[i]; s=0 if d<=0 else max(0.,min(1.,(t-ts[i])/d)); return F[i],F[j],s
  R={}
  for k in('pn','pf'):
    D=[];L=[]
    for t in range(N+1):
      a,b,s=en(t); p=np.float64(a[1][k])*(1-s)+np.float64(b[1][k])*s; v=float(a[1]['vuelta'])*(1-s)+float(b[1]['vuelta'])*s; to=np.float64(a[3])*(1-s)+np.float64(b[3])*s
      w=giro(RAIZ+v)@p*ta; w[0]+=X(t)+to[0]; D.append(w); L.append(p[1]<.185 and to[1]<.035 and abs(to[2])<14)
    R[k]=[np.array(D),L,[None]*(N+1),[0.]*(N+1)]
  st={k:dict(p=None,paso=None) for k in R}
  for t in range(N+1):
    for k in('pf','pn'):
      D,L,O,Z=R[k]; o=st['pn' if k=='pf' else 'pf']; s=st[k]; libre=R['pn' if k=='pf' else 'pf'][1][t]
      if not L[t]: s['p']=None; s['paso']=None; O[t]=D[t]; continue
      if s['p'] is None: s['p']=D[t].copy()
      if s['paso']:
        t0,d,de=s['paso']; u=(t-t0)/d; a=D[min(N,t0+d)]
        if u>=1 or not L[min(N,t0+d)]: s['paso']=None; s['p']=D[t].copy(); O[t]=D[t]; continue
        q=u*u*(3-2*u); O[t]=de*(1-q)+a*q; O[t][1]=D[t][1]; Z[t]=math.sin(math.pi*u); continue
      e=D[t]-s['p']; lejos=math.hypot(e[0],e[2]*.7); fal=N-t; lim=.17 if fal>14 else .045
      if lejos>lim and libre and not o['paso'] and fal>1:
        s['paso']=(t,max(4,min(8,int(3+lejos*13)),),s['p'].copy()); s['paso']=(t,min(s['paso'][1],max(2,fal)),s['paso'][2]); O[t]=s['p'].copy(); O[t][1]=D[t][1]; continue
      if lejos>.42: s['p']=D[t]-e*(.42/lejos)      # ya no le da la pierna: arrastra la punta
      if fal<=2: s['p']=s['p']+(D[t]-s['p'])*.6
      O[t]=s['p'].copy(); O[t][1]=D[t][1]
  r=[]
  for t,P,e,to in F:
    P=dict(P); i=int(min(N,max(0,round(t)))); v=float(P['vuelta']); W=giro(RAIZ+v)
    for k in('pn','pf'):
      D,L,O,Z=R[k]
      if not L[i] or O[i] is None: continue
      d=(O[i]-D[i]); d[1]=0
      if np.abs(d).max()<.004 and Z[i]<.02: continue
      p=np.float64(P[k])+W.T@(d/ta); p[1]=float(P[k][1])+.085*Z[i]
      s=1 if k=='pn' else -1; cad=np.float64((float(P['x'])+.12*s,float(P['h'])-.05,float(P['z']))); g=p-cad; lar=np.linalg.norm(g); tt='t'+k[1]
      P[tt]=np.float64(P[tt])+np.float64((0,-20.*Z[i]))
      if lar>pata*.985:      # estirada: primero sube el talón y luego jala el pie
        fal=lar-pata*.985; sube=min(.10,fal*1.3); p[1]+=sube; P[tt]=P[tt]+np.float64((0,-230.*sube)); g=p-cad; lar=np.linalg.norm(g)
        if lar>pata*.99: h=math.sqrt(max(1e-6,(pata*.99)**2-g[1]**2)); m=math.hypot(g[0],g[2]); p[0]=cad[0]+g[0]*h/m; p[2]=cad[2]+g[2]*h/m
      P[k]=p
    r.append((t,P,e,to))
  return r
def serie(n,m,keys,ff,pz,mix,T_,base):
  """Las mismas llaves y los mismos momentos que coreo.serie (`base`), pero con cadena, peso y pies plantados."""
  K_=[(t,pz(n,p),e,to) for t,p,e,to in keys]
  if K_[0][0]>0: K_.insert(0,(0,pz(n,'G'),'normal',{}))
  fin=base[-1][0]
  if K_[-1][0]<fin-1e-6: K_.append((3,pz(n,'G'),'normal',{}))
  tk=[k[0] for k in K_]; ig=next((i for i in range(len(tk)-1) if abs(tk[i+1]-1)<.02),None); con=None; hombro=1; doble=False
  if ig is not None:
    j=max(0,ig-1); con=quien(K_[j][1],K_[ig+1][1]) or quien(K_[0][1],K_[ig+1][1]); hi=K_[ig+1][1]
    if con in('mn','mf'):
      zn,zf=float((giro(RAIZ+float(hi['vuelta']))@hi['mn'])[0]),float((giro(RAIZ+float(hi['vuelta']))@hi['mf'])[0]); doble=abs(zn-zf)<.12
      # hacia dónde gira el tronco para que entre ese hombro
      x=1. if con=='mn' else -1.; hombro=max((1,-1),key=lambda s:float((giro(RAIZ+float(hi['vuelta'])+s*20)@np.float64((x,0,0)))[0]))*(0 if doble else 1)
  o=[]
  for t,P0,e,to in base:
    i=max(0,min(len(tk)-2,int(np.searchsorted(tk,t+1e-6,'right'))-1)); a,b=K_[i],K_[i+1]; s=max(0.,min(1.,(t-a[0])/(b[0]-a[0]) if b[0]>a[0] else 1.))
    if abs(t-a[0])<1e-4: P=dict(a[1])
    elif abs(t-b[0])<1e-4: P=dict(b[1])
    else: P=cadena(n,a[1],b[1],s,abs(b[0]-1)<.02,a[0]>=1.95,con,mix)
    P['man']=P0['man']; o.append((t,P,e,to))
  if con: o=[(t,adorna(n,P,t,con,hombro,doble) if abs(float(to[2]))<14 and float(to[1])<.035 and 0<t<2.6 else P,e,to) for t,P,e,to in o]
  if con: o=[(t,vive(P,t,con,hombro or 1) if abs(float(to[2]))<14 else P,e,to) for t,P,e,to in o]
  o=vuela(o,lambda t:T_(t,ff))
  E=IMP.get(n,{}).get(m,0.); F=planta(n,[(T_(t,ff),P,e,to) for t,P,e,to in o],ff,E); return [(q[0],p[1],q[2],np.float64(q[3])) for q,p in zip(o,F)]
# ---------- andar, cada quien como en su arte. sep: cuánto conserva la guardia abierta · largo: zancada · alza · bote · cadera (gira, ladea) · pecho (gira, ladea) · manos · talon: 1 pisa de talón, −1 de puntas, 0 plano · baja
ANDAR=dict(
 gato=dict(sep=.55,largo=.60,alza=.085,bote=.026,cad=(7,6),pec=(5,3),mano=(.012,.020),talon=-1,baja=.0),        # taekwondo: rebota en las puntas
 cuervo=dict(sep=.60,largo=.58,alza=.165,bote=.016,cad=(8,3),pec=(9,3),mano=(.022,.030),talon=-1,baja=.0),      # muay thai: marca el paso con la rodilla
 panda=dict(sep=.60,largo=.62,alza=.10,bote=.0,cad=(10,2),pec=(12,2),mano=(.050,.045),talon=1,baja=-.035),       # tai chi: paso de gato, talón primero y sin subir ni bajar
 caballo=dict(sep=.42,largo=.66,alza=.12,bote=.018,cad=(9,6),pec=(8,3),mano=(.018,.045),talon=1,baja=.0),
 perro=dict(sep=.86,largo=.44,alza=.045,bote=.014,cad=(5,2),pec=(7,5),mano=(.020,.022),talon=-1,baja=-.012),     # boxeo: un pie abre y el otro lo sigue, nunca se cruzan
 oso=dict(sep=.80,largo=.50,alza=.075,bote=.006,cad=(6,6),pec=(8,5),mano=(.035,.050),talon=0,baja=-.045),        # lucha: agachado, tanteando con las manos
 tigre=dict(sep=.34,largo=.62,alza=.11,bote=.0,cad=(12,4),pec=(12,5),mano=(.055,.060),talon=0,baja=-.02),        # silat: cruza el paso y las garras se turnan
 ajolote=dict(sep=.50,largo=.60,alza=.115,bote=.022,cad=(8,7),pec=(7,4),mano=(.024,.040),talon=-1,baja=.0),
 rana=dict(sep=.92,largo=.46,alza=.014,bote=.0,cad=(5,9),pec=(6,7),mano=(.020,.055),talon=0,baja=-.02),          # sumo: suri-ashi, los pies no se despegan del dohyo
 pulpo=dict(sep=.70,largo=.50,alza=.06,bote=.0,cad=(5,2),pec=(4,1),mano=(.012,.016),talon=1,baja=-.01))
PISA=.54
def ritmo(n,v):
  """Cuadros por vuelta y zancada para que el pie que pisa vaya exactamente a la velocidad del motor."""
  ta=C[n]['talla']; cl=(C[n]['muslo']+C[n]['pierna'])/.855; q=ta*math.cos(math.radians(RAIZ-10)); L=ANDAR[n]['largo']*cl; dur=int(round(max(15,min(32,L*q/(PISA*v))))); return dur,v*dur*PISA/q
def anda(n,g,p,d,Dz):
  a=ANDAR[n]; tau=2*math.pi; sin,cos=math.sin,math.cos; P={k:np.float64(v).copy() if k!='man' else v for k,v in g.items()}; P['vuelta']=P['vuelta']-10
  def pie(t):
    t%=1.
    if t<PISA:      # apoyado: se va quedando atrás; al final sube el talón
      s=t/PISA; z=Dz*(.5-s); fin=max(0,(s-.72)/.28); return z,.045*fin*(a['talon']!=0),-24*fin*(a['talon']!=0)+(12*max(0,1-s/.16) if a['talon']>0 else -9 if a['talon']<0 else 0)
    s=(t-PISA)/(1-PISA); q=s*s*(3-2*s); return Dz*(-.5+q),.045*(1-s)*(a['talon']!=0)+a['alza']*math.sin(math.pi*s**.85),(-24*(1-s)*(a['talon']!=0))+(14*s if a['talon']>0 else -11*s if a['talon']<0 else 0)-10*math.sin(math.pi*s)
  f=pie(p) if d>0 else pie(-p); c=pie(p+.5) if d>0 else pie(-p+.5)
  if d<0: f,c=[(v[0],v[1],v[2]*.7) for v in(f,c)]
  sp=a['sep']; medio=(P['pf'][2]+P['pn'][2])*.5
  for k,v in(('pf',f),('pn',c)): P[k][2]=medio+(P[k][2]-medio)*sp+v[0]; P[k][1]=.10*(C[n]['muslo']+C[n]['pierna'])/.855*0+max(.10,min(float(P[k][1]),.115))+v[1]; P['t'+k[1]]=np.float64((P['t'+k[1]][0]*.7,v[2]))
  s=sin(p*tau)*(1 if d>0 else -1); s2=sin(p*tau-.7)*(1 if d>0 else -1); b=abs(sin(p*tau))      # la cadera va con la pierna que adelanta; el pecho, al contrario y un poco después
  P['h']=P['h']+a['baja']+a['bote']*(b-.5); P['pel']=P['pel']+np.float64((-a['cad'][0]*cos(p*tau),0,a['cad'][1]*s)); P['pecho']=P['pecho']+np.float64((a['pec'][0]*cos(p*tau-.5),(-3 if d>0 else 4),-a['pec'][1]*s2)); P['cab']=P['cab']+np.float64((-a['pec'][0]*.5*cos(p*tau-.5),1.5*sin(2*p*tau),a['pec'][1]*.5*s2))
  m=a['mano']; P['mn']=P['mn']+np.float64((0,m[0]*sin(p*tau+.6),m[1]*cos(p*tau-.6))); P['mf']=P['mf']+np.float64((0,-m[0]*sin(p*tau+.6),-m[1]*cos(p*tau-.6)))
  # la cadera baja lo justo para que la pierna de atrás alcance el piso
  L=(C[n]['muslo']+C[n]['pierna'])*.988
  for k,sg in(('pn',1),('pf',-1)):
    hx=float(P['x'])+.12*sg; dx=math.hypot(float(P[k][0])-hx,float(P[k][2])-float(P['z'])); top=float(P[k][1])+math.sqrt(max(.01,L*L-dx*dx))+.05; P['h']=np.float64(min(float(P['h']),top))
  P['cola']=np.float64((18*s,8*cos(p*tau))); P['viento']=np.float64((.02*s,.01,-.05*(1 if d>0 else -1))); P['onda']=np.float64(p); return P
