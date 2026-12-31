"""Estampados y materiales: bordados, franjas, trenzas y parches pintados sobre la escultura.
Cada estampa vive en coordenadas del cuerpo (a lo largo y alrededor de un miembro), así sigue la pose y no resbala entre dibujos."""
import numpy as np, math
from anat import V,u,marco
F=np.float32
hexa=lambda h:F([int(h[i:i+2],16) for i in(5,3,1)])/255      # '#rrggbb' -> BGR 0..1
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- motivos: reciben x (a lo largo de la banda, en periodos) e y (0 abajo, 1 arriba) y devuelven cuánto cubre el hilo ----------
def llama(x,y):
  """Flama tailandesa: una gota que se enrosca y se afina hacia arriba, con su contra-gota."""
  f=x-np.floor(x); ce=.40+.26*np.sin(y*math.pi*.95); an=.30*np.clip(1-y,0,1)**.62*(.72+.28*np.sin(y*7.5+.6)); a=np.abs(f-ce)<an
  g=(x+.5)-np.floor(x+.5); b=np.hypot((g-.5)*1.0,(y-.20)*.62)<.105; return (a|b).astype(F)
def ola(x,y):
  f=x-np.floor(x); return (np.abs(y-(.5+.30*np.sin(f*2*math.pi)))<.17).astype(F)
def trenza(x,y):
  """Cordón de dos cabos: 1 = cabo claro, 0 = cabo oscuro, -1 = surco."""
  s=x+.42*np.abs(y-.5)*2; f=s-np.floor(s); k=np.floor(s).astype(int)%2; return np.where(f<.17,-1,k).astype(F)
liso=lambda x,y:np.ones_like(x,F)
def elastico(x,y):
  """Pretina de boxeo: canales finos a lo largo. 0 = canal."""
  f=y*4.-np.floor(y*4.); return np.where((f<.20)&(y>.12)&(y<.95),0,1).astype(F)
def escama(x,y):
  """Placas de pata de ave: 0 = la junta entre placa y placa."""
  f=y*11.-np.floor(y*11.); return np.where(f<.16,0,1).astype(F)
def mongkol(x,y):
  """Diadema tailandesa: trenza roja con anillos de oro. 2 = oro, 3 = filo del oro."""
  a=trenza(x,y); f=(x/3.)-np.floor(x/3.); d=np.abs(f-.5); return np.where(d<.13,np.where(d>.096,3,2),a).astype(F)
def yinyang(x,y):
  """Disco de radio 1: 1 blanco, 0 negro, -1 fuera."""
  r=np.hypot(x,y); a=np.hypot(x,y-.5); b=np.hypot(x,y+.5); w=((x>0)|(a<.5))&~(b<.5); w=np.where(a<.17,False,np.where(b<.17,True,w)); return np.where(r>1,-1,w.astype(F))
def puntada(x,y):
  """Pespunte: hilo cortito que entra y sale."""
  f=x-np.floor(x); return np.where((f<.62)&(np.abs(y-.5)<.42),1,-2).astype(F)
def follaje(filas=3):
  """Hojas encimadas como tejas, con nervio al centro. 0/1/2 = tono de cada hoja, 3 = nervio, -1 = orilla."""
  def m(x,y):
    Y=y*filas; o=np.full(x.shape,9.,F); r=np.zeros(x.shape,F)
    for k in range(-1,filas+2):      # de abajo hacia arriba: la hoja de arriba tapa a la de abajo
      xx=x+.5*(k%2); c=np.floor(xx); fx=(xx-c-.5)*2; fy=(Y-(k-1))/1.75; an=np.clip(np.maximum(np.sin(np.clip(fy,0,1)*math.pi),0)**.72*1.06,0,2); d=np.abs(fx)/np.maximum(an,1e-3); a=(fy>=0)&(fy<=1)&(d<1)
      t=np.mod(np.floor(np.abs(np.sin(c*12.9898+k*78.233))*43758.5453),3); v=np.where(d>.80,-1,np.where((np.abs(fx)<.085)&(fy<.86),3,t)); r=np.where(a,v,r); o=np.where(a,0,o)
    return np.where(o>1,-1,r).astype(F)
  return m
_GR=np.array([[int(c) for c in r] for r in('11111110','10000010','10111010','10101010','10100010','10111110','10000000','11111111')])
def greca(x,y):
  """Meandro griego: 1 = hilo de oro."""
  f=x-np.floor(x); return _GR[np.clip((y*8).astype(int),0,7),np.clip((f*8).astype(int),0,7)].astype(F)
def kawung(filas=3):
  """Batik de cuatro óvalos cruzados. 1 = óvalo, 2 = corte del óvalo, 3 = punto del cruce, 0 = fondo."""
  def m(x,y):
    fx=(x-np.floor(x)-.5)*2; Y=y*filas; fy=(Y-np.floor(Y)-.5)*2; r=np.zeros(x.shape,F)
    for sx,sy in((1,1),(1,-1),(-1,1),(-1,-1)):
      a=(fx*sx+fy*sy)/1.414; b=(fx*sx-fy*sy)/1.414; e_=((a-.70)/.56)**2+(b/.30)**2; r=np.where(e_<1,1,r); r=np.where((np.abs(b)<.055)&(a>.40)&(a<1.02),2,r)
    return np.where(np.hypot(fx,fy)<.11,3,r).astype(F)
  return m
def tumpal(x,y):
  """Remate de triángulos del batik. 1 = triángulo, 2 = su corazón."""
  f=np.abs((x-np.floor(x))-.5)*2; return np.where(f<(1-y)*.98,np.where(f<(1-y)*.52-.12,2,1),0).astype(F)
def parang(x,y):
  """Franjas en diagonal con gota al centro."""
  s=x+y*.9; f=s-np.floor(s); return np.where(f<.16,2,np.where((np.abs(f-.58)<.17)&(np.abs(y-.5)<.34),1,0)).astype(F)
def seigaiha(filas=2,gr=.062):
  """Olas en abanico. 1 = hilo."""
  def m(x,y):
    r=np.full(x.shape,-1.,F); Y=y*filas*2
    for k in range(-1,filas*2+2):
      xx=x+.5*(k%2); f=(xx-np.floor(xx)-.5)*2; d=np.hypot(f,(Y-k)*.52); a=(d<1)&(Y>=k); r=np.where(a,np.where((np.abs(d-.91)<gr)|(np.abs(d-.58)<gr*.9)|(np.abs(d-.27)<gr*.8),1,0),r)
    return np.where(r<0,0,r).astype(F)
  return m
def encaje(filas=2):
  """Encaje: flor de cinco pétalos dentro de una red de arcos. 1 = hilo."""
  def m(x,y):
    r=np.zeros(x.shape,F); Y=y*filas; k=np.floor(Y); xx=x+.5*np.mod(k,2); fx=(xx-np.floor(xx)-.5)*2; fy=(Y-k-.5)*2; d=np.hypot(fx,fy); t=np.arctan2(fy,fx); r=np.where(d<.52*(.62+.38*np.abs(np.cos(t*2.5))),1,r); r=np.where(d<.13,0,r); return np.where(np.abs(d-.84)<.085,1,r).astype(F)
  return m
def lentejuela(filas=6):
  """Lentejuela: escamitas en hileras; 1 = la que agarra luz, 2 = orilla."""
  def m(x,y):
    Y=y*filas; k=np.floor(Y); xx=x+.5*np.mod(k,2); c=np.floor(xx); fx=(xx-c-.5)*2; fy=Y-k; d=np.hypot(fx,fy*1.0); s=np.mod(np.floor(np.abs(np.sin(c*17.31+k*41.7))*9371.),5); return np.where(np.abs(d-.98)<.10,2,np.where((s<2)&(np.abs(d-.66)<.105)&(fy>.12),1,0)).astype(F)
  return m
def paja(filas=11):
  """Sombrero tejido: hebras que pasan por arriba y por abajo. 0/1 = hebra, -1 = hueco."""
  def m(x,y):
    Y=y*filas; k=np.floor(Y); fy=Y-k; c=np.floor(x); f=x-c; v=np.mod(c+k,2); return np.where((fy<.13)|(f<.10),-1,v).astype(F)
  return m
def flor(filas=5):
  """Brocado tono sobre tono: flor de cuatro pétalos con aro. 1 = hilo."""
  def m(x,y):
    Y=y*filas; k=np.floor(Y); xx=x+.5*np.mod(k,2); fx=(xx-np.floor(xx)-.5)*2; fy=(Y-k-.5)*2; d=np.hypot(fx,fy); t=np.arctan2(fy,fx); return np.where((d<.44*(.55+.45*np.abs(np.cos(2*t))))&(d>.10)|(np.abs(d-.66)<.075),1,0).astype(F)
  return m
def cordel(n=3):
  """Cordón torcido de n cabos. El número es el cabo; -1 = surco."""
  def m(x,y): s=x+y*.9; f=s-np.floor(s); return np.where(f<.18,-1,np.mod(np.floor(s),n)).astype(F)
  return m
def soga(x,y):
  """Soga de fibra torcida: 1 = lomo claro, 0 = sombra, 2 = fibra suelta, -1 = surco."""
  k=x+y*1.05; f=k-np.floor(k); h=(k*5.+y*2.)-np.floor(k*5.+y*2.); return np.where(f<.20,-1,np.where((f>.34)&(f<.76),np.where((h<.16)&(f>.48)&(f<.66),2,1),0)).astype(F)
def delantal(u_,v,L,w=.175):
  """Delantal de entrada de sumo: sol rojo sobre un mar de olas en abanico, filo de oro y flecos."""
  x=u_*w; o=np.zeros(u_.shape,F); vb=L-.072; cx,cy,ra=.030,L*.33,.070; d=np.hypot(x-cx,v-cy); o=np.where(d<ra,3,o); o=np.where(np.abs(d-ra-.006)<.0035,1,o)
  for k,(y0,am,n_,fa) in enumerate(((.50,.030,2.2,.4),(.62,.026,2.8,1.3),(.75,.022,3.3,2.4))):      # tres olas que rompen, cada una con su espuma
    f_=(x/w*n_*.5+fa)%1.; cr=y0*L-am*(np.sin(f_*math.pi)**1.6)-am*.55*np.clip(1-np.abs(f_-.62)/.16,0,1); de=v>cr; o=np.where(de&(v<vb),(4,2,5)[k] if k!=1 else 4,o); o=np.where(de&(v<cr+.011)&(v<vb),2,o); o=np.where((np.abs(v-cr-.022)<.0022)&(v<vb),2,o); o=np.where((np.abs(v-cr-.034)<.0018)&(v<vb)&(f_>.2)&(f_<.9),2,o)
    if k==2: g_=seigaiha(1,.075)(x/.052,np.clip((v-cr-.012)/.052,0,1)); o=np.where(de&(v>cr+.040)&(v<vb)&(g_>0),1,o)
  o=np.where((np.abs(u_)>.93)|(v<.014)|((v>vb)&(v<vb+.012)),1,o); fl=v>=vb+.012; o=np.where(fl,np.where(np.mod((u_+1)*8.5,1)<.24,6,1),o); return o
_DR=None
def _dragon():
  """Dragón propio, de una sola pieza: cuerpo en ese, crin de púas, garras y bigotes."""
  global _DR
  if _DR is not None: return _DR
  import cv2
  N=640; M=np.zeros((N,N),np.uint8); t=np.linspace(0,1,150); cx=320+148*np.sin(t*math.pi*2.55+.35)*(1-.12*t); cy=142+430*t; an=np.interp(t,[0,.12,.45,.8,1],[27,33,31,17,3]); P=np.stack([cx,cy],1); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); Nn=np.stack([-T[:,1],T[:,0]],1)
  pol=lambda q,v=255: cv2.fillPoly(M,[np.int32(np.round(q))],v,cv2.LINE_AA)
  for i in range(8,146,7):      # púas del lomo
    a=an[i]; pol([P[i]+Nn[i]*a*.8-T[i]*7,P[i]+Nn[i]*(a+19*(1-.5*t[i]))+T[i]*13,P[i]+Nn[i]*a*.8+T[i]*7])
  pol(np.vstack([P+Nn*an[:,None],(P-Nn*an[:,None])[::-1]]))
  for i in range(10,140,6): a=an[i]; cv2.polylines(M,[np.int32([P[i]-Nn[i]*a*.96,P[i]-Nn[i]*a*.45+T[i]*6,P[i]-Nn[i]*a*.05])],False,0,3,cv2.LINE_AA)      # placas de la panza
  for i,s in((44,-1),(92,1)):      # patas con tres garras
    A=P[i]-Nn[i]*an[i]*.6*s*-1 if s>0 else P[i]-Nn[i]*an[i]*.6; d=(Nn[i]*(1 if s>0 else -1)); B=A+d*62+T[i]*22; C=B+d*26-T[i]*30; cv2.polylines(M,[np.int32([A,B,C])],False,255,17,cv2.LINE_AA)
    for k in(-1,0,1): v=(C-B)/np.linalg.norm(C-B); w=np.array([-v[1],v[0]]); pol([C-w*5+w*k*9,C+v*30+w*k*21,C+w*5+w*k*9])
  # cabeza: frente, hocico, quijada, cuernos, crin y bigotes
  H=P[3]+np.array([-6,-26]); f=np.array([-1.,-.05]) if T[3][0]>0 else np.array([1.,-.05]); f/=np.linalg.norm(f); w=np.array([0,1.])
  pol([H-f*44-w*30,H+f*8-w*40,H+f*50-w*22,H+f*96-w*20,H+f*106-w*4,H+f*92+w*8,H+f*44+w*6,H+f*74+w*30,H+f*62+w*42,H+f*14+w*36,H-f*40+w*34])
  for y0,l in((-34,78),(-24,60)): pol([H-f*2+w*y0,H-f*l+w*(y0-46),H-f*20+w*(y0+10)])
  for k in range(5): pol([H-f*(34+4*k)+w*(-20+15*k),H-f*(84+8*(k%2))+w*(-34+19*k),H-f*34+w*(-8+15*k)])
  for s,l in((-1,1.),(1,.8)): q=np.array([H+f*96+w*(-8+10*s)+f*(x*70*l)+w*s*(26*math.sin(x*3.0)) for x in np.linspace(0,1,14)]); cv2.polylines(M,[np.int32(q)],False,255,5,cv2.LINE_AA)
  cv2.circle(M,tuple(np.int32(H+f*34-w*17)),7,0,-1,cv2.LINE_AA); cv2.line(M,tuple(np.int32(H+f*92-w*12)),tuple(np.int32(H+f*84-w*14)),0,4,cv2.LINE_AA)
  _DR=M.astype(F)/255; return _DR
def dragon(espejo=1):
  def m(x,y):
    M=_dragon(); n=M.shape[0]; i=np.clip(((1-y)*.5*n).astype(int),0,n-1); j=np.clip(((x*espejo+1)*.5*n).astype(int),0,n-1); return np.where((np.abs(x)<=1)&(np.abs(y)<=1)&(M[i,j]>.5),1,-1).astype(F)
  return m
def berimbau(x,y):
  """Emblema de roda: disco verde con arco, cuerda y calabaza. 1 = claro, 0 = fondo, -1 = fuera."""
  r=np.hypot(x,y); a=np.abs(np.hypot(x+.95,y)-1.18)<.075; c=(np.abs(x+.255+.0*y)<.035)&(np.abs(y)<.70); a&=(x>-.42)&(np.abs(y)<.78); g=np.hypot(x-.02,y+.36)<.23; h=np.hypot(x-.08,y+.36)<.09; v=(a|c|g)&~h; return np.where(r>1,-1,np.where((r>.86)&(r<.94),1,np.where(r>.94,0,v))).astype(F)
# ---------- registro ----------
def nueva(e,**k): e.estampas=getattr(e,'estampas',[])+[k]
def faja(e,g,A,B,t0,t1,motivo,cols,n=12,mats=None,orilla=0.,frente=V(0,0,1),otro=None,brillo=None,radio=None):
  """Banda alrededor de un miembro, entre t0 y t1 del tramo A-B. n = periodos por vuelta. cols: color de cada número que devuelve el motivo (None deja la tela)."""
  nueva(e,tipo='faja',g=g,A=np.float64(A),B=np.float64(B),t0=t0,t1=t1,m=motivo,cols={k:None if c is None else hexa(c) for k,c in cols.items()},n=n,mats=mats,orilla=orilla,z=frente,otro=otro,brillo=brillo,radio=radio)
def franja(e,g,A,B,lado,an,col,mats=None,t0=-9,t1=9,otro=None,centro=0.):
  """Franja a lo largo del miembro, del lado que se pida; an = medio ancho en radianes."""
  nueva(e,tipo='franja',g=g,A=np.float64(A),B=np.float64(B),lado=np.float64(lado),an=an,hilo=hexa(col),mats=mats,t0=t0,t1=t1,otro=otro,centro=centro)
def parche(e,g,C,Ux,Uy,r,figura,claro,oscuro,mats=None,hondo=.06):
  nueva(e,tipo='parche',g=g,C=np.float64(C),Ux=u(np.float64(Ux)),Uy=u(np.float64(Uy)),r=r,m=figura,claro=hexa(claro),oscuro=hexa(oscuro),mats=mats,hondo=hondo)
def tira(e,g,P,w,ax,motivo,cols,mats=None,brillo=None):
  """Dibujo sobre una tela que cuelga (faldón, punta de cinta): u va de orilla a orilla (-1 a 1) y v baja midiendo largo."""
  P=np.float64(P); w=np.float64(w); w=np.interp(np.linspace(0,1,len(P)-1),np.linspace(0,1,len(w)),w) if len(w)!=len(P)-1 else w; nueva(e,tipo='tira',g=g,P=P,w=w,ax=u(np.float64(ax)),m=motivo,cols={k:None if c is None else hexa(c) for k,c in cols.items()},mats=mats,brillo=brillo)
def _tramo(P,A,B): d=B-A; L=np.linalg.norm(d); d=d/L; q=P-F(A); t=(q@F(d))/L; r=q-(t*L)[:,None]*F(d); return t,r,F(d)
def pinta(e,P,g,mk,ck,brk):
  """Cambia el color y el brillo base de los píxeles que caen dentro de cada estampa (antes de sombrear)."""
  I=e.info; dm=None
  for s in getattr(e,'estampas',()):
    ok=np.isin(g,s['g'] if isinstance(s['g'],(list,tuple)) else [s['g']])
    if s['mats']: ok&=np.isin(mk,[I[m] for m in s['mats'] if m in I])
    j=np.nonzero(ok)[0]
    if not len(j): continue
    p=P[j]
    if s['tipo']=='parche':
      q=p-F(s['C']); x=(q@F(s['Ux']))/s['r']; y=(q@F(s['Uy']))/s['r']; h=np.abs(q@F(np.cross(s['Ux'],s['Uy']))); v=s['m'](x,y); v=np.where(h>s['hondo'],-1,v); a=v>=0; ck[j[a]]=np.where((v[a]>.5)[:,None],s['claro'],s['oscuro']); continue
    if s['tipo']=='tira':
      Q=s['P']; me=np.full(len(j),9.,F); U_=np.zeros(len(j),F); V_=np.zeros(len(j),F); L_=0.; Lt=float(np.linalg.norm(np.diff(Q,axis=0),axis=1).sum())
      for i in range(len(Q)-1):
        A_,B_=Q[i],Q[i+1]; l_=float(np.linalg.norm(B_-A_))+1e-9; d_=(B_-A_)/l_; q=p-F(A_); t=q@F(d_); tc=np.clip(t,0 if i else -.03,l_ if i<len(Q)-2 else l_+.03); re=q-tc[:,None]*F(d_); di=np.linalg.norm(re,axis=1); a_=s['ax']-d_*np.dot(s['ax'],d_); a_=u(a_); x_=re@F(a_); m_=di<me; me=np.where(m_,di,me); U_=np.where(m_,x_/F(s['w'][i]),U_); V_=np.where(m_,F(L_)+tc,V_); L_+=l_
      if dm is None: dm=np.full(len(g),9.,F); ck_b,brk_b=ck.copy(),brk.copy()
      ga=me<dm[j]; j=j[ga]; dm[j]=me[ga]; ck[j]=ck_b[j]; brk[j]=brk_b[j]; v=s['m'](U_[ga],V_[ga],Lt)      # cada punta del cinto se pinta con su propio largo
      for co,cl in s['cols'].items():
        if cl is not None: ck[j[v==co]]=cl
      if s['brillo'] is not None: brk[j]=s['brillo']
      continue
    t,r,d=_tramo(p,s['A'],s['B'])
    if s.get('otro') is not None:      # hay dos piernas en la misma prenda: cada píxel es de la más cercana
      t2,r2,_=_tramo(p,*[np.float64(z) for z in s['otro']]); d1=np.linalg.norm(r,axis=1)+np.maximum(0,-t)*.1; d2=np.linalg.norm(r2,axis=1)+np.maximum(0,-t2)*.1; mia=d1<=d2
    else: mia=np.ones(len(j),bool)
    if s['tipo']=='franja':
      X=s['lado']-np.float64(d)*np.dot(s['lado'],np.float64(d)); X=u(X); Y=np.cross(np.float64(d),X); an=np.arctan2(r@F(Y),r@F(X))-s['centro']; a=mia&(np.abs(an)<s['an'])&(t>s['t0'])&(t<s['t1']); ck[j[a]]=s['hilo']; continue
    R=marco(np.float64(d),s['z']); an=np.arctan2(r@F(R[0]),r@F(R[2])); y=(t-s['t0'])/(s['t1']-s['t0']); a=mia&(y>=0)&(y<=1)
    if s.get('radio'): a&=np.linalg.norm(r,axis=1)<s['radio']      # la caña de la bota, nunca la punta
    if not a.any(): continue
    k=j[a]; x=an[a]/(2*math.pi)*s['n']; y=1-y[a]; v=s['m'](x,(y-s['orilla'])/max(1e-6,1-2*s['orilla'])) if s['orilla'] else s['m'](x,y)
    for co,cl in s['cols'].items():
      if cl is not None and co!='orilla': ck[k[v==co]]=cl
    if s['orilla']: b=(y<s['orilla'])|(y>1-s['orilla']); ck[k[b]]=s['cols']['orilla']
    if s['brillo'] is not None: brk[k]=s['brillo']
  return ck,brk
