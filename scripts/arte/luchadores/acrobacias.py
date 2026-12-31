"""Acrobacias con apoyo de verdad: la mano o el pie que toca el piso se queda clavado y el cuerpo gira alrededor de él.
Cada llave dice qué apoya; el lugar del cuerpo sale de ahí, no al revés. En el aire, el centro va en parábola."""
import math,numpy as np,hashlib,pickle,os
import vivos as Vv
from repertorio import Z,K
from movimiento import mezcla
C=Vv.C; CENTRO=.98
_pt={}; CAJA='/tmp/puntos.pkl'
if os.path.exists(CAJA):
  try: _pt=pickle.load(open(CAJA,'rb'))
  except Exception: _pt={}
def guarda(): pickle.dump(_pt,open(f'{CAJA}.{os.getpid()}','wb')); os.replace(f'{CAJA}.{os.getpid()}',CAJA)
def puntos(n,P):
  """Dónde quedan manos y pies de esa postura, desde los pies y sin girar."""
  k=n+'|'+','.join('%.3f'%x for q in sorted(P) if q!='man' and q[0]!='_' for x in np.atleast_1d(P[q]))
  if k not in _pt:
    e,f=Vv._arma(n,P,'normal',46,P.get('man'),True); ta=C[n]['talla']; g=lambda L,a:[(float(p[0])*ta,float(p[1])*ta) for p in L[a:]]
    _pt[k]=dict(mn=g(f.An,-1),mf=g(f.Af,-1),pn=g(f.Ln,-2),pf=g(f.Lf,-2),cad=[(float(f.Pe[0])*ta,float(f.Pe[1])*ta)],cab=[(float(f.H[0])*ta,float(f.H[1])*ta)],W=np.array(f.W,float))
  return _pt[k]
R_=dict(mn=.055,mf=.055,pn=.045,pf=.045,cab=.16,cad=.15)
def gira(p,rot): a=math.radians(rot); x,y=p[0],p[1]-CENTRO; return x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a)+CENTRO
def bajo(pt,q,rot): v=min((gira(p,rot) for p in pt[q]),key=lambda v:v[1]); return v[0],v[1]-R_[q]
def suave(t,ts,V):
  """Curva que pasa por las llaves sin frenarse en ninguna ni pasarse de ninguna."""
  i=max(0,min(len(ts)-2,int(np.searchsorted(ts,t,'right'))-1)); d=ts[i+1]-ts[i]; s=(t-ts[i])/d
  def tan(j):
    if j in(0,len(ts)-1): return np.zeros_like(V[j])
    a,b=(V[j]-V[j-1])/(ts[j]-ts[j-1]),(V[j+1]-V[j])/(ts[j+1]-ts[j]); return np.where(a*b<=0,0,2*a*b/np.where(np.abs(a+b)<1e-9,1,a+b))
  return (2*s**3-3*s*s+1)*V[i]+(s**3-2*s*s+s)*d*tan(i)+(3*s*s-2*s**3)*V[i+1]+(s**3-s*s)*d*tan(i+1),i,s
def rueda(nom,g,v=None): return lambda n,pz:(lambda P:{**P,**{k:np.float64(P[k])+np.float64((0,0,g)) for k in('pel','pecho','cab')}})(pz(n,(nom,v) if v is not None else nom))
def acro(n,pz,keys,ff,paso=2.2,alto=.0,sigue=None,cierra=True,junta=1.,rueda_=1.,**_):
  """keys: (momento 0–3, postura, gesto, giro, apoyos). ff: cuadros de preparar, pegar y recoger. Devuelve dibujos y cuánto avanza."""
  T=lambda t:t*ff[0] if t<=1 else ff[0]+(t-1)*ff[1] if t<=2 else ff[0]+ff[1]+(t-2)*ff[2]
  keys=[(0,'G','normal',0,'pn pf')]*(keys[0][0]>0)+list(keys); keys=[(*k,{}) if len(k)==5 else k for k in keys]; fin=keys[-1][3]
  if keys[-1][0]<3 and cierra: keys.append((3,'G','normal',round(fin/360)*360,'pn pf',{}))
  tk=[T(k[0]) for k in keys]; Ps=[k[1](n,pz) if callable(k[1]) else pz(n,k[1]) for k in keys]; cl=[c for c in Ps[0] if c!='man' and all(c in P for P in Ps)]
  V=[np.concatenate([np.atleast_1d(P[c]).astype(float).ravel() for c in cl]+[np.float64([k[3]])]) for P,k in zip(Ps,keys)]; forma=[(c,np.shape(Ps[0][c])) for c in cl]
  # momentos: uno por llave que toca el piso y los demás repartidos
  ts=[tk[0]]
  for a,b in zip(tk[:-1],tk[1:]): m=max(1,round((b-a)/paso)); ts+=[a+(b-a)*(j+1)/m for j in range(m)]
  o=[]; ant=None; X=0.
  for t in ts:
    v,i,s=suave(t,tk,V); P={}; j=0
    for c,f in forma: q=int(np.prod(f)) if f else 1; P[c]=np.float64(v[j:j+q]).reshape(f) if f else np.float64(v[j]); j+=q
    rot=float(v[-1]); P['man']=Ps[i if s<.5 else i+1]['man'] if 'man' in Ps[i] else ('palma','palma'); a_,b_=set(keys[i][4].split()),set(keys[min(i+1,len(keys)-1)][4].split())
    ap=(a_&b_) if s<.999 and s>.001 else (b_ if s>=.999 else a_)
    if not ap and a_ and b_: ap={'_'}      # de un apoyo a otro sin soltar el piso
    if not ap and a_ and s<.06: ap=a_
    o.append(dict(t=t,P=P,e=keys[i][2] if s<.5 else keys[min(i+1,len(keys)-1)][2],rot=rot,ap={a for a in ap if a in('mn','mf','pn','pf')},flojo={a for a in ap if a in '~_'},i=i,s=s,pt=puntos(n,P)))
  # el que ya estaba apoyado manda; el que llega, llega a donde cae
  piso=None
  for q in o:
    if (q['ap'] or q['flojo']) and ant is not None and ant['x'] is None: aire=piso['x']+(sigue or 0.)
    else: aire=None
    if q['ap']:
      q['y']=max(-min(bajo(q['pt'],a,q['rot'])[1] for a in q['ap']),-.05-min(bajo(q['pt'],a,q['rot'])[1] for a in('mn','mf','pn','pf','cab','cad')))
      com=[a for a in q['ap'] if ant and ant['ap'] and a in ant['ap']] or (['cad'] if ant and ant['flojo'] and ant['x'] is not None else [])
      if aire is not None: q['x']=aire
      elif ant is None: q['x']=0.
      elif com:
        # con las dos manos o los dos pies plantados se reparte el error entre los dos
        q['x']=float(np.mean([ant['x']+bajo(ant['pt'],a,ant['rot'])[0]-bajo(q['pt'],a,q['rot'])[0] for a in com]))
      else: q['x']=None
    elif q['flojo']:
      # gira sobre las manos, rueda o se queda tendido: lo más bajo toca el piso
      qs=('mn','mf') if '~' in q['flojo'] else('mn','mf','pn','pf','cab','cad'); q['y']=-min(bajo(q['pt'],a,q['rot'])[1] for a in qs); ca=lambda z:gira(z['pt']['cad'][0],z['rot'])[0]; dx=keys[min(q['i']+1,len(keys)-1)][5].get('dx',0.)*rueda_*(q['s']-(ant['s'] if ant and ant['i']==q['i'] else 0.)) if q['s']>.001 else 0.
      q['x']=aire if aire is not None else (ant['x']+ca(ant)-ca(q)+dx) if ant else 0.
    else: q['x']=q['y']=None
    if q['x'] is not None: piso=q
    ant=q
  # vuelos: de donde despegó a donde cae
  i=0
  while i<len(o):
    if o[i]['x'] is None:
      j=i
      while j<len(o) and o[j]['x'] is None and not(o[j]['ap'] and j>i and False): 
        if o[j]['ap'] or o[j]['flojo']: break
        j+=1
      a=o[i-1]; j=min(j,len(o)-1); b=o[j]; dur=b['t']-a['t']
      if b['y'] is None: b['y']=0.
      
      if b['x'] is None: b['x']=a['x']+(sigue or 0.)
      ca=lambda q:gira(q['pt']['cad'][0],q['rot'])
      xa,ya=ca(a); xb,yb=ca(b); xa+=a['x']; ya+=a['y']; xb+=b['x']; yb+=b['y']; H=max(ya,yb)+alto
      # parábola que pasa por los dos y sube hasta H
      ua,ub=math.sqrt(max(H-ya,0)),math.sqrt(max(H-yb,0)); top=ua/(ua+ub) if ua+ub>1e-6 else .5
      for q in o[i:j]:
        s=(q['t']-a['t'])/dur; h=H-(H-ya)*((s-top)/top)**2 if s<top and top>1e-6 else H-(H-yb)*((s-top)/(1-top))**2 if top<1 else H; cx,cy=ca(q); q['x']=xa+(xb-xa)*s-cx; q['y']=h-cy
      ys=[(tk[m],keys[m][5]['y']) for m in range(len(keys)) if 'y' in keys[m][5] and a['t']<=tk[m]<=b['t']]
      if ys:      # va colgada de alguien: la altura la dicen las llaves
        ys=[(a['t'],a['y'])]+ys+[(b['t'],b['y'])]
        for q in o[i:j]: q['y']=float(suave(q['t'],[z[0] for z in ys],[np.float64([z[1]]) for z in ys])[0][0])
      i=j
    i+=1
  return o
def clava(n,o,vueltas=3,junta=1.,**_):
  """Quien apoya no patina: mientras una mano o un pie toca el piso, su punto es uno solo; el brazo o la pierna se acomoda para alcanzarlo."""
  ta=C[n]['talla']
  if junta!=1.:      # más recogido: cada apoyo cae más cerca del anterior y codos y rodillas lo absorben
    for q in o: q['x']*=junta
  # el cuerpo va parejo aunque cambie de apoyo
  for k in('x','y'):
    v=np.float64([q[k] for q in o]); w=v.copy()
    for i in range(1,len(o)-1):
      if o[i]['ap'] and o[i-1]['ap'] and o[i+1]['ap']: w[i]=.25*v[i-1]+.5*v[i]+.25*v[i+1]
    for q,z in zip(o,w): q[k]=float(z)
  for m in('mn','mf','pn','pf'):
    i=0
    while i<len(o):
      if m not in o[i]['ap']: i+=1; continue
      j=i
      while j<len(o) and m in o[j]['ap']: j+=1
      xs=[q['x']+bajo(q['pt'],m,q['rot'])[0] for q in o[i:j]]; X=float(np.median(xs))
      if i==0: X=xs[0]
      if j==len(o): X=xs[-1]
      for q in o[i:j]: q.setdefault('meta',{})[m]=X
      i=j
  for q in o:
    if not q.get('meta'): continue
    for _ in range(vueltas):
      P=dict(q['P']); mal=0.
      for m,X in q['meta'].items():
        x,y=bajo(q['pt'],m,q['rot']); dx,dy=X-x-q['x'],-y-q['y']; dx,dy=[max(-.20,min(.20,v)) for v in(dx,dy)]; mal=max(mal,abs(dx),abs(dy)); a=math.radians(-q['rot']); lx,ly=(dx*math.cos(a)-dy*math.sin(a))/ta,(dx*math.sin(a)+dy*math.cos(a))/ta; P[m]=np.float64(P[m])+q['pt']['W'].T@np.float64((lx,ly,0))
      if mal<.012: break
      q['P']=P; q['pt']=puntos(n,P)
  return o
def baja_(o,perfil,ff):
  """Pasa a coordenadas del luchador: le quita lo que el motor ya lo mueve."""
  L=o[-1]['x']; tot=sum(ff); r=[]
  for q in o: r.append((q['t'],q['P'],q['e'],np.float64((q['x']-L*perfil(q['t']),q['y'],q['rot']))))
  return r,L
def perfil(ff,fr=.86):
  """Cómo reparte el motor el avance: al 60 % preparando, entero pegando y se frena al recoger."""
  v=[.6]*ff[0]+[1.]*ff[1]; x=1.
  for _ in range(ff[2]): x*=fr; v.append(x)
  c=np.concatenate([[0],np.cumsum(v)])/sum(v); return lambda t:float(np.interp(t,range(len(c)),c))
P_=lambda a,b,**k: Z.__setitem__(a,K(Z[b] if isinstance(b,str) else b,**k))
# ---------- MARC · capoeira. De frente a quien mira: el aú va por el costado, no por la nariz
ABRE=dict(cn=(1.,.2,-.1),dn=(.2,1.,0),cf=(-1.,.2,-.1),df=(-.2,1.,0),fn=(0,0,-1.),ff=(0,0,-1.))
P_('au0','agachado',h=.70,z=0,pel=(20,-6,-4),pecho=(22,-16,-10),cab=(-20,-6,6),mn=(.34,.30,.20),cn=(1.,-.3,-.2),dn=(.1,1.,.3),mf=(-.38,.10,.26),cf=(-1.,-.4,-.2),df=(-.5,.7,.5),fn=(0,0,-1.),ff=(0,-.2,-1.),pn=(.34,.12,-.16),rn=(.9,.2,.6),tn=(50,-20),pf=(-.34,.10,.16),rf=(-.9,.4,.7),tf=(-50,0),vuelta=26)
P_('au1','estrella',h=.80,pel=(0,0,16),pecho=(0,0,40),cab=(0,-6,-10),mn=(.36,.46,.08),mf=(-.30,.52,.12),pn=(.62,.18,-.06),rn=(.8,.1,.7),tn=(66,-20),pf=(-.30,.10,.10),rf=(-1.,.5,.5),tf=(-60,0),vuelta=42,**ABRE)
P_('au2','au1',h=.84,pel=(0,0,30),pecho=(0,0,72),cab=(0,-14,10),mn=(.30,.56,.08),mf=(-.28,.52,.06),pn=(.80,.52,.0),tn=(70,-40),pf=(-.30,.16,.06),tf=(-62,-10),vuelta=50)
P_('au3','estrella',h=.94,pel=(0,2,10),pecho=(0,4,24),cab=(0,-22,0),mn=(.30,.56,.06),mf=(-.30,.56,.06),pn=(.76,.62,.02),rn=(.9,.3,.6),tn=(64,-40),pf=(-.52,.46,.02),rf=(-.9,.3,.6),tf=(-60,-40),vuelta=50,**ABRE)
P_('au4','au3',pel=(0,2,0),pecho=(0,4,0),pn=(.72,.52,.02),pf=(-.74,.60,.02))
P_('au5','au3',h=.90,pel=(0,2,-22),pecho=(0,2,-52),cab=(0,-14,10),mn=(.30,.52,.06),mf=(-.34,.50,.06),pn=(.34,.22,.06),rn=(1.,.5,.5),tn=(60,-14),pf=(-.80,.66,.0),tf=(-68,-40))
P_('au6','au3',h=.78,pel=(0,-2,-12),pecho=(0,-6,-30),cab=(0,-6,14),mn=(.44,.22,.16),cn=(1.,-.2,-.2),dn=(.4,.7,.5),mf=(-.38,.36,.10),pn=(.30,.10,.06),rn=(1.,.5,.5),tn=(56,0),pf=(-.66,.28,-.02),tf=(-66,-24),vuelta=44)
P_('au7','agachado',h=.68,z=0,pel=(14,-10,0),pecho=(14,-26,-4),cab=(-10,-6,-2),mn=(.30,.10,.30),mf=(-.36,.16,.30),pn=(.32,.12,-.18),rn=(.8,.2,.8),tn=(44,-10),pf=(-.32,.10,.20),rf=(-.8,.4,.8),tf=(-40,0),vuelta=20)
P_('pi1','au3',h=.95,pel=(0,2,0),pecho=(0,4,0),cab=(0,-24,0),pn=(.82,.78,.02),tn=(66,-50),pf=(-.72,.66,.02),tf=(-62,-46),mn=(.22,.60,.04),mf=(-.22,.60,.04)); P_('pi2','pi1',pel=(0,2,8),pn=(.66,.52,.10),pf=(-.84,.86,.0))
P_('ba1','au3',h=.95,pel=(0,2,10),pecho=(0,4,4),pn=(.80,.90,.04),rn=(.9,.6,.3),tn=(70,30),pf=(-.16,.14,.02),rf=(-.9,.2,.6),tf=(-50,-60)); P_('ba2','ba1',pn=(.70,.58,.06),pf=(-.34,.30,.02))
P_('fo1','ms1',h=1.02,pel=(-10,8,6),pecho=(4,12,-4),cab=(4,2,2),mn=(.26,.60,.10),mf=(-.28,.60,.16),df=(-.1,1.,.2),pn=(.13,.18,-.10),pf=(-.12,.74,.30),rf=(-.2,1.,.9),tf=(0,-46),vuelta=-14)
P_('fo2','fo1',h=1.02,pel=(-10,26,0),pecho=(4,26,0),cab=(4,-6,0),mn=(.40,.40,-.10),dn=(.5,.8,-.3),mf=(-.38,.44,.04),df=(-.4,.8,-.1),pn=(.13,.26,-.06),rn=(.2,.2,1.),tn=(4,-60),pf=(-.08,1.34,.72),rf=(-.1,1.,.3),tf=(0,-10))
P_('fo3','fo2',pel=(-10,34,0),pecho=(4,30,0),cab=(4,20,0),mn=(.44,.30,.0),mf=(-.42,.32,.10),pn=(.12,.98,.72),rn=(.1,1.,.6),tn=(0,-20),pf=(-.10,.42,.40),rf=(-.3,.7,1.),tf=(0,-50))
P_('fo4','bola',h=1.0,pel=(-6,-14,0),pecho=(4,-44,0),cab=(4,-30,0),pn=(.20,.60,.12),pf=(-.20,.66,.20),vuelta=-14)
P_('fo5','ms3',h=.98,pel=(-6,4,0),pecho=(6,-10,0),cab=(4,-30,0),pn=(.22,.36,.10),tn=(16,-50),pf=(-.20,.30,.24),tf=(-8,-50),vuelta=-14)
# aú sem mão: en el salto las manos van al pecho y las piernas pasan de tijera
P_('sa1','au3',h=.98,pel=(0,4,8),pecho=(0,-10,22),cab=(0,-6,6),mn=(.12,.10,.24),cn=(1.,-.4,-.1),dn=(-.8,.5,.3),fn=(0,1.,0),mf=(-.16,.02,.26),cf=(-1.,-.4,-.1),df=(.8,.4,.3),ff=(0,1.,0)); P_('sa2','sa1',pel=(0,4,0),pecho=(0,-12,0),pn=(.70,.54,.02),pf=(-.76,.62,.02)); P_('sa3','sa1',h=.96,pel=(0,4,-14),pecho=(0,-10,-26),cab=(0,-6,6),pn=(.40,.30,.04),pf=(-.80,.62,.0)); P_('sa4','sa1',h=.94,pel=(0,2,-8),pecho=(0,-14,-14),mn=(.42,.26,.10),dn=(.4,.8,.3),mf=(-.40,.20,.16),df=(-.5,.7,.3),pn=(.28,.18,.06),tn=(40,-30),pf=(-.52,.34,.06),tf=(-40,-34),vuelta=34)
# martelo rodado: despega de un pie, da la vuelta en el aire y pega bajando
P_('mr1','ms1',h=1.0,pel=(0,-4,0),pecho=(10,-10,0),mn=(.24,.24,.20),mf=(-.26,.30,.20),pn=(.13,.18,-.08),pf=(-.14,.62,.22),rf=(-.4,.9,.8),tf=(-4,-40)); P_('mr2','ms3',h=.98,mn=(.34,.16,.16),mf=(-.34,.20,.22),pn=(.20,.24,-.10),pf=(-.22,.30,.18))
# ---------- LA MUERTE ROSA · lucha libre: se avienta de verdad, mete las manos y rueda para levantarse
P_('to1','as1',h=.98,z=.06,pel=(-4,-22,2),pecho=(4,-30,0),cab=(4,16,0),mn=(.24,.44,.34),dn=(.0,.8,.9),mf=(-.22,.48,.38),df=(.0,.8,.9),pn=(.13,.18,-.30),rn=(.2,-.3,1.),tn=(4,-74),pf=(-.12,.42,-.02),rf=(-.2,.4,1.),tf=(0,-70),vuelta=-18)
P_('to2','tope',vuelta=-18)
P_('to3','tope',h=.96,pel=(0,-58,0),pecho=(0,-66,0),cab=(2,22,0),mn=(.24,-.14,.62),cn=(1.,.2,0),dn=(0,-.5,1.),fn=(0,-.6,-.6),mf=(-.22,-.10,.66),cf=(-1.,.2,0),df=(0,-.5,1.),ff=(0,-.6,-.6),pn=(.13,.82,-.66),rn=(.2,-.6,.6),tn=(4,-60),pf=(-.12,.92,-.50),rf=(-.2,-.4,.8),tf=(0,-60),vuelta=-18)
P_('to4','bola',h=.98,pel=(0,-24,0),pecho=(6,-74,0),cab=(4,-56,0),mn=(.20,-.30,.30),mf=(-.20,-.28,.36),pn=(.14,.64,.10),pf=(-.14,.70,.20),vuelta=-18)
P_('to5','as4',h=.44,pecho=(8,-34,-2),cab=(-6,6,0),mn=(.36,-.30,.26),dn=(.3,-.5,.8),fn=(0,-1.,.2),mf=(-.34,.10,.30),df=(-.3,.8,.6),vuelta=-8)
P_('dr1','as1',h=1.0,pel=(-6,10,2),pecho=(4,16,0),cab=(2,-10,0),mn=(.44,.30,-.06),mf=(-.42,.34,.04),pn=(.14,.24,-.02),tn=(6,-60),pf=(-.13,.66,.26),rf=(-.2,1.,.9),tf=(0,-36),vuelta=-16)
P_('hu1','as1',h=1.0,pel=(-10,24,0),pecho=(-6,22,0),cab=(2,-14,0),mn=(.42,.34,-.06),dn=(.5,.8,-.2),mf=(-.40,.38,.04),df=(-.5,.8,-.1),pn=(.16,.66,.40),rn=(.5,1.,.6),tn=(-10,-10),pf=(-.16,.72,.46),rf=(-.5,1.,.6),tf=(10,-10),vuelta=-20)
P_('hu3','huraca',h=.98,pel=(-8,40,0),pecho=(-6,54,0),cab=(2,40,0),mn=(.24,.58,-.10),cn=(1.,.3,.1),dn=(.1,1.,-.3),fn=(0,-.3,-1.),mf=(-.24,.56,-.04),cf=(-1.,.3,.1),df=(-.1,1.,-.3),ff=(0,-.3,-1.),pn=(.15,.72,.50),rn=(.3,.8,.8),tn=(0,-30),pf=(-.14,.62,.58),rf=(-.3,.8,.8),tf=(0,-30),vuelta=-18)
P_('hu4','hu3',h=.92,pel=(-8,20,0),pecho=(-4,30,0),cab=(2,20,0),pn=(.18,.24,.30),rn=(.3,.6,1.),tn=(6,-40),pf=(-.16,.20,.42),rf=(-.3,.6,1.),tf=(0,-40))
P_('mo1','as1',h=1.04,pel=(-6,10,0),pecho=(4,14,0),cab=(2,-12,0),mn=(.28,.60,.12),dn=(.1,1.,.1),mf=(-.26,.62,.18),df=(-.1,1.,.1),pn=(.13,.18,-.06),tn=(6,-72),pf=(-.12,.18,.08),rf=(-.2,.0,1.),tf=(-2,-72)); P_('mo2','as7',h=1.02,pel=(-8,24,0),pecho=(0,34,0),cab=(2,-24,0),mn=(.42,.50,.0),mf=(-.40,.52,.08),pn=(.14,.36,.18),tn=(4,-56),pf=(-.13,.52,.26),tf=(0,-52),vuelta=0)
P_('mo3','mo2',pel=(-8,34,0),pecho=(0,46,0),cab=(2,34,0),mn=(.56,.26,-.04),dn=(.9,.4,-.1),mf=(-.54,.30,.04),df=(-.9,.4,-.1),pn=(.15,.26,.30),pf=(-.14,.34,.38)); P_('mo4','as6',h=1.0,pel=(0,6,0),pecho=(4,10,0),cab=(2,24,0),mn=(.60,.18,.10),mf=(-.58,.22,.16),pn=(.18,.22,-.22),rn=(.3,-.2,1.),tn=(8,-70),pf=(-.16,.26,-.10),rf=(-.3,-.1,1.),tf=(-4,-70),vuelta=0); P_('mo5','mo4',pel=(0,10,0),pecho=(4,16,0),cab=(2,30,0),mn=(.52,.20,.26),dn=(.6,.6,.8),fn=(0,0,1.),mf=(-.50,.24,.30),df=(-.6,.6,.8),ff=(0,0,1.),pn=(.20,.26,-.30),pf=(-.18,.20,-.24))
P_('mo6','levanta',vuelta=0) if 'levanta' in Z else None
import coreo as _c
_c.PALMAS|={f'au{i}' for i in range(8)}|{'pi1','pi2','ba1','ba2','fo1','fo2','fo3','fo4','fo5','sa4','to1','to2','to3','to4','to5','dr1','hu1','hu3','hu4','mo1','mo2','mo3','mo4','mo5'}
AU=lambda a,b,v=0:[(a,'au1','fuerza',-14+v,'pf'),(a+(b-a)*.55,'au2','grito',-50+v,'pf mf'),(b,'au3','grito',-114+v,'mf mn')]
def SALE(a,b,g=0):      # del parado de manos a los pies: pierna, mano, pierna
  d=b-a; q=lambda p,v:(p,v+g) if g else p; return [(a,q('au4',50),'fuerza',-192,'mf mn'),(a+d*.27,q('au5',50),'fuerza',-262,'mn mf'),(a+d*.45,q('au5',50),'fuerza',-300,'mn pn'),(a+d*.72,q('au6',44),'normal',-342,'pn'),(b,q('au7',20),'normal',-360,'pn pf')]
BAJA=lambda a,b:[(a,'au4','fuerza',-150,'mf mn'),(a+(b-a)*.35,'au3','fuerza',-108,'mn mf'),(a+(b-a)*.68,'au2','fuerza',-50,'pf mf'),(b,'au1','normal',-12,'pf')]
RUEDA=[(2.12,'to3','fuerza',-36,'mn mf'),(2.32,'to4','serio',-128,'_',dict(dx=.34)),(2.52,'to4','serio',-236,'_',dict(dx=.40)),(2.72,'to5','orgullo',-360,'pn pf _',dict(dx=.24))]
ACRO={
 ('mono','fhk'):([(.4,'au0','serio',0,'pn pf')]+AU(.70,1.08)+[(1.6,'au4','grito',-176,'mf mn')]+SALE(2.,2.78)[1:],dict(junta=.60)),
 ('mono','sp2'):([(.38,'au0','serio',0,'pn pf')]+AU(.70,1.05)+[(1.35,'au4','grito',-180,'mf mn')]+SALE(1.4,2.36),dict(junta=.66)),
 ('mono','sp3'):([(.38,'au0','serio',0,'pn pf')]+AU(.68,1.0)+[(1.10,'pi1','grito',-180,'mf mn ~'),(1.30,('pi2',-130),'grito',-180,'~',dict(dx=.35)),(1.50,('pi1',-310),'grito',-180,'~',dict(dx=.35)),(1.70,('pi2',-490),'grito',-180,'~',dict(dx=.35)),(1.90,('pi1',-670),'grito',-180,'mf mn ~',dict(dx=.35))]+SALE(2.02,2.86,-720)+[(3,'G-720','normal',-360,'pn pf')],dict(junta=.60,paso=2.4,rueda_=1.)),
 ('mono','sp5'):([(.35,'agachado','serio',0,'_'),(.68,'m_cha0','fuerza',0,'_'),(1,'m_cha','grito',0,'_'),(1.14,'m_cha','fuerza',0,'_'),(1.28,'au0','serio',0,'pn pf _')]+AU(1.36,1.50)+[(1.64,'ba1','grito',-172,'mf mn'),(1.80,'ba2','fuerza',-182,'mf mn'),(1.95,'ba1','grito',-178,'mf mn')]+SALE(2.08,2.84),dict(junta=.55)),
 ('mono','dhp'):([(0,'agachado','serio',0,'pn pf'),(.40,'au1','fuerza',-20,'pf'),(.68,'au2','grito',-62,'pf mf'),(1,'ba1','grito',-150,'mf mn'),(1.7,'ba1','grito',-172,'mf mn'),(2.06,'ba2','fuerza',-170,'mf mn')]+BAJA(2.2,2.8)+[(3,'agachado','normal',0,'pn pf')],dict(junta=.36,cierra=False)),
 ('mono','sp6'):([(.42,'ms0','fuerza',0,'pn pf'),(.78,'fo1','fuerza',8,'pn'),(1.02,'fo2','grito',44,''),(1.28,'fo3','grito',122,''),(1.52,'fo4','fuerza',208,''),(1.76,'fo5','normal',292,''),(2.0,'ms3','normal',348,'pn'),(2.26,'ms4','feliz',360,'pn pf')],dict(alto=.62,sigue=.55)),
 ('mono','end3'):([(.40,('au0',-50),'serio',0,'pn pf'),(.76,('mr1',-170),'fuerza',0,'pf'),(1,('m_mar',-374),'grito',0,''),(1.9,('m_mar',-406),'fuerza',0,''),(2.18,('mr2',-400),'normal',0,'pn'),(2.42,('ms4',-376),'normal',0,'pn pf'),(3,'G-360','normal',0,'pn pf')],dict(alto=.30,sigue=.30)),
 ('mono','ult'):([(.40,('au0',-50),'serio',0,'pn pf'),(.76,('mr1',-180),'fuerza',0,'pf'),(1,('m_mar',-360),'grito',0,''),(1.9,('m_mar',-560),'grito',0,''),(2.2,('mr2',-716),'normal',0,'pn'),(2.45,('ms4',-732),'normal',0,'pn pf'),(3,'G-720','normal',0,'pn pf')],dict(alto=.52,sigue=.40)),
 ('ajolote','sp3'):([(.36,'as0','fuerza',0,'pn pf'),(.76,'to1','fuerza',-8,'pn'),(1,'to2','grito',-6,''),(1.45,rueda('to2',330,-18),'grito',-8,''),(1.92,rueda('to2',720,-18),'grito',-18,'')]+[(a,(lambda nm:rueda(nm,720))(b) if i<4 else b,c,d,*e) for i,(a,b,c,d,*e) in enumerate(RUEDA)]+[(3,rueda('G',720),'normal',-360,'pn pf')],dict(alto=.42,sigue=1.7,gira720=True)),
 ('ajolote','sp2'):([(.36,'as0','fuerza',0,'pn pf'),(.76,'to1','fuerza',-8,'pn'),(1.02,'to2','grito',-6,''),(1.92,'to2','grito',-20,'')]+RUEDA,dict(alto=.36,sigue=1.9)),
 ('ajolote','end1'):([(.36,'as0','fuerza',0,'pn pf'),(.76,'to1','fuerza',-8,'pn'),(1.02,'to2','grito',-6,''),(1.92,'to2','grito',-18,'')]+RUEDA,dict(alto=.30,sigue=.9)),
 ('ajolote','hk'):([(.36,'as0','fuerza',0,'pn pf'),(.74,'dr1','fuerza',6,'pn'),(1,'dropkick','grito',0,''),(1.9,'dropkick','fuerza',0,''),(2.24,'caido','normal',0,'_'),(2.56,'levanta1','normal',0,'_')],dict(alto=.34,sigue=.35)),
 ('ajolote','sp4'):([(.30,'as0','fuerza',0,'pn pf'),(.62,'as1','fuerza',4,'pf'),(1,'hu1','grito',6,'',dict(y=.36)),(1.10,'huraca','grito',4,'',dict(y=.54)),(1.3,'huraca','fuerza',40,'',dict(y=.60)),(1.6,'huraca','grito',150,'',dict(y=.60)),(1.86,'hu3','fuerza',232,'_'),(2.06,'hu4','fuerza',292,'_'),(2.36,'as4','orgullo',360,'pn pf _')],dict(sigue=.10)),
 ('ajolote','sp5'):([(.22,('as0',-60),'serio',0,'pn pf'),(.48,('as0',-176),'fuerza',0,'pn pf'),(.78,('mo1',-186),'fuerza',-6,'pn pf'),(1,('mo2',-186),'grito',-56,''),(1.34,('mo3',-186),'grito',-142,''),(1.70,('mo4',-186),'grito',-226,''),(1.98,('mo5',-186),'grito',-266,'_'),(2.24,('mo5',-186),'fuerza',-270,'_'),(2.50,('to5',-250),'fuerza',-330,'pn pf _'),(2.74,('as5',-330),'orgullo',-360,'pn pf'),(3,'G-360','normal',-360,'pn pf')],dict(alto=1.02,sigue=1.2)),
}
ACRO[('ajolote','throw-b')]=ACRO[('ajolote','sp4')]
TORN=lambda g,m:[(.36,'as0','fuerza',0,'pn pf'),(.76,'to1','fuerza',-8,'pn'),(1,'to2','grito',-6,''),(1.45,rueda('to2',g*m,-18),'grito',-8,''),(1.92,rueda('to2',g,-18),'grito',-18,'')]+[(a,rueda(b,g),c,d,*e) for a,b,c,d,*e in RUEDA]+[(3,rueda('G',g),'normal',-360,'pn pf')]
ACRO[('ajolote','end3')]=(TORN(360,.5),dict(alto=.38,sigue=1.)); ACRO[('ajolote','oculto')]=(TORN(720,.45),dict(alto=.46,sigue=1.7))
CAE_A=lambda s:[(2.02,'as3','normal',s*330,''),(2.2,'as3','normal',s*352,'pn'),(2.45,'as4','feliz',s*360,'pn pf')]
ACRO.update({
 ('mono','oculto'):([(.5,'m_esq','serio',0,'pn pf'),(1,'compas','grito',0,'_',dict(dx=.60)),(1.42,'m_ras','grito',0,'_',dict(dx=.85))]+AU(1.78,2.05)+[(2.16,'ba1','grito',-172,'mf mn'),(2.30,'ba2','fuerza',-183,'mf mn')]+SALE(2.40,2.86),dict(junta=.5)),
 ('mono','fat2'):([(.38,'au0','serio',0,'pn pf')]+AU(.66,.96)+[(1.1,'ba1','grito',-170,'mf mn'),(1.5,'ba2','grito',-184,'mf mn'),(1.9,'ba1','grito',-174,'mf mn')]+SALE(2.1,2.86),dict(junta=.5,paso=2.6)),
 ('ajolote','fat1'):([(.36,'as0','fuerza',0,'pn pf'),(.76,'dr1','fuerza',6,'pn'),(1,'dropkick','grito',0,''),(1.8,'dropkick','fuerza',0,''),(2.16,'caido','normal',0,'_'),(2.56,'levanta1','normal',0,'_')],dict(alto=.36,sigue=.30,paso=2.6)),
 ('ajolote','ult'):([(.36,'as0','fuerza',0,'pn pf'),(.74,'dr1','fuerza',6,'pn'),(1,'dropkick','grito',0,''),(1.5,'dropkick','grito',10,''),(1.95,'mo2','fuerza',96,''),(2.12,'bola','fuerza',196,''),(2.28,'bola','fuerza',282,''),(2.42,'as3','normal',342,'pn'),(2.62,'as4','orgullo',360,'pn pf')],dict(alto=.70,sigue=-.45)),
 ('ajolote','end2'):([(.40,'as0','fuerza',0,'pn pf'),(.78,'dr1','fuerza',10,'pn'),(1,'fo2','grito',38,''),(1.4,'r_moo1','grito',136,''),(1.75,'bola','fuerza',246,'')]+CAE_A(1),dict(alto=.50,sigue=-.20)),
 ('gato','sp4'):([(.40,'gs0','fuerza',0,'pn pf'),(.78,'fo1','fuerza',10,'pn'),(1,'alta','grito',46,''),(1.32,'fo2','grito',132,''),(1.68,'bola','fuerza',234,''),(2,'gs3','fuerza',326,''),(2.16,'gs3','normal',352,'pn'),(2.40,'gs4','normal',360,'pn pf')],dict(alto=.92,sigue=-.30)),
 ('caballo','sp4'):([(.50,('t_mul0',126),'fuerza',0,'_'),(1,('t_mul',134),'grito',0,'_'),(1.16,('t_mul',134),'grito',26,'mn mf'),(1.34,('bola',110),'grito',104,''),(1.62,('bola',50),'fuerza',214,''),(2,'t_dob','fuerza',330,''),(2.18,'hs3','normal',354,'pn'),(2.44,'hs4','normal',360,'pn pf')],dict(alto=.75,sigue=.30)),
 ('panda','sp4'):([(.45,'ps0','fuerza',0,'pn pf'),(.80,'hombro0','fuerza',-16,'pn'),(1,'bola','grito',-74,'_',dict(dx=.39)),(1.25,'bola','grito',-180,'_',dict(dx=.71)),(1.5,'bola','grito',-300,'_',dict(dx=.80)),(1.75,'bola','grito',-420,'_',dict(dx=.80)),(2,'bola','fuerza',-540,'_',dict(dx=.80)),(2.24,'bola','fuerza',-640,'_',dict(dx=.60)),(2.5,'levanta1','fuerza',-720,'_',dict(dx=.30)),(2.78,'ps4','normal',-720,'pn pf _')],dict(rueda_=1.)),
})

# ---------- TATTI · wushu. Barrida por detrás: las dos manos al piso, el pie de adelante gira en su lugar y la otra pierna corta al ras
P_('bs0','agachado',h=.46,z=.06,pel=(0,-28,0),pecho=(-6,-52,0),cab=(2,26,0),mn=(.30,-.22,.40),cn=(1.,.1,-.2),dn=(.1,-.8,.6),fn=(0,-1.,0),mf=(-.26,-.18,.44),cf=(-1.,.1,-.2),df=(-.1,-.8,.6),ff=(0,-1.,0),pf=(-.14,.10,.20),rf=(-.5,.4,1.),tf=(-10,0),pn=(.22,.12,-.44),rn=(.3,.6,.6),tn=(20,-20))
P_('bs1','bs0',h=.38,z=.02,pel=(0,-46,0),pecho=(0,-74,0),cab=(0,50,0),mn=(.24,-.36,.36),dn=(.2,-.6,.8),mf=(-.20,-.36,.38),df=(-.2,-.6,.8),pf=(-.10,.12,.12),rf=(-.5,.3,1.),tf=(-10,-14),pn=(.14,.085,-.92),rn=(.2,1.,-.1),tn=(14,-20))
P_('bs2','bs1',h=.44,pecho=(0,-60,0),cab=(0,40,0),pn=(.20,.11,-.66))
# patada mariposa (xuan zi): el pecho queda horizontal y las piernas pasan una tras otra, como aspas
P_('xz0','agachado',h=.68,z=.04,pel=(10,-30,0),pecho=(26,-66,10),cab=(-6,40,0),mn=(.62,.02,-.10),cn=(1.,.2,-.3),dn=(1.,.0,-.2),mf=(-.50,.06,.34),cf=(-1.,.2,.1),df=(-.7,.1,.7),pf=(-.20,.10,.32),rf=(-.4,.5,1.),tf=(-10,0),pn=(.28,.13,-.46),rn=(.4,.4,1.),tn=(26,-26))
P_('xz1','xz0',h=.98,z=0,pel=(0,-74,0),pecho=(0,-80,0),cab=(0,54,0),mn=(.64,.06,.10),dn=(1.,.1,.2),mf=(-.62,.08,.12),df=(-1.,.1,.2),pn=(.40,1.30,-.72),rn=(.4,.6,.2),tn=(10,-60),pf=(-.34,.86,-.86),rf=(-.4,.6,.2),tf=(-8,-60))
P_('xz2','xz1',pel=(0,-66,0),pn=(.42,.92,-.80),pf=(-.42,1.26,-.70))
P_('xz3','xz0',h=.92,z=.02,pel=(0,-34,0),pecho=(0,-46,0),cab=(0,24,0),pn=(.30,.24,-.34),pf=(-.22,.62,-.42),rf=(-.3,.2,1.),tf=(-6,-50))
_c.PALMAS|={'bs0','bs1','bs2','xz0','xz1','xz2','xz3'}
ACRO.update({
 ('caballo','dhk'):([(0,'agachado','serio',0,'pn pf'),(.36,('bs0',-46),'fuerza',0,'pf'),(.68,('bs1',-104),'fuerza',0,'pf'),(1,('bs1',-176),'grito',0,'pf'),(1.9,('bs1',-250),'grito',0,'pf'),(2.2,('bs1',-306),'fuerza',0,'pf'),(2.5,('bs2',-344),'normal',0,'pf'),(3,('agachado',-360),'normal',0,'pn pf')],dict(cierra=False)),
 ('caballo','sp5'):([(.34,('bs0',-46),'fuerza',0,'pf'),(.66,('bs1',-100),'fuerza',0,'pf'),(1,('bs1',-176),'grito',0,'pf'),(1.16,('bs1',-280),'fuerza',0,'pf'),(1.32,('xz0',-376),'fuerza',0,'pf'),(1.44,('xz3',-440),'fuerza',0,''),(1.62,('xz1',-540),'grito',0,''),(1.80,('xz2',-640),'grito',0,''),(1.96,('xz3',-720),'fuerza',0,''),(2.14,('xz3',-760),'normal',0,'pn'),(2.40,('agachado',-752),'normal',0,'pn pf'),(3,'G-720','normal',0,'pn pf')],dict(alto=.44,sigue=.6)),
})
IMPULSO={('mono','fhk'):.09,('mono','dhp'):0,('mono','sp2'):.085,('mono','sp3'):.05,('mono','sp5'):.045,('mono','sp6'):.04,('mono','end3'):.045,('mono','ult'):.09,('mono','oculto'):.08,
 ('ajolote','sp2'):.115,('ajolote','sp3'):.06,('ajolote','sp5'):.055,('ajolote','hk'):0,('ajolote','end1'):.06,('ajolote','end2'):0,('ajolote','end3'):.06,('ajolote','oculto'):.13,('ajolote','ult'):.09,('ajolote','sp4'):0,('ajolote','throw-b'):0,('gato','sp4'):0,('caballo','sp4'):0,('caballo','sp5'):.03,('panda','sp4'):.12}      # lo mismo que `drive` en roster/*.ts
AVANZA={}
def hace(n,m,pz,ff):
  """El movimiento ya armado para coreo: [momento 0–3, postura, gesto, colocación]. El avance de los apoyos se iguala al del motor: así no patina."""
  k=ACRO[(n,m)]; ks,kw=(k,{}) if isinstance(k,list) else k; kw=dict(kw); a,b,c=ff; mide=lambda:acro(n,pz,list(ks),ff,**kw)
  if (n,m) in IMPULSO:
    E=IMPULSO[(n,m)]*(.6*a+b+.86*(1-.86**c)/.14); o=mide(); L=o[-1]['x']*kw.get('junta',1.)
    if 'rueda_' in kw: kw['rueda_']=0.; L0=mide()[-1]['x']*kw.get('junta',1.); kw['rueda_']=(E-L0)/max(.1,L-L0)
    elif 'sigue' in kw: kw['sigue']+=(E-L)/kw.get('junta',1.)
    elif L>.4 and E>.4: kw['junta']=max(.36,min(1.,kw.get('junta',1.)*E/L))
  r,L=baja_(clava(n,mide(),**kw),perfil(ff),ff); inv=lambda t:t/a if t<=a else 1+(t-a)/b if t<=a+b else 2+(t-a-b)/c
  AVANZA[(n,m)]=('desfase %.2f'%max(abs(float(q[3][0])) for q in r),round(L,2),round(E,2) if (n,m) in IMPULSO else None,round(kw.get('junta',1.),2),kw.get('sigue')); return [(inv(t),P,e,to) for t,P,e,to in r]
