"""Láminas grandes, retratos por nivel de daño, y los pedazos que saltan en los remates."""
import sys,os,json,math,time,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta,vivos as Vv,coreo as K,interior as I_,figuras as F,exporta as X,colores
from PIL import Image
from repertorio import Z,K as K_
from anat import *
SAL=X.SAL; CAM=X.CAM; PL=520
def caja_(e,sc,pad=14): x0,x1,y0,y1=X.limites(e,sc); p=pad/sc; x0-=p;x1+=p;y0-=p;y1+=p; W=int((x1-x0)*sc)//2*2+2; H=int((y1-y0)*sc)//2*2+2; return W,H,x0+W/2/sc,y0+H/2/sc
ULT={}
def pinta(e,sc,Q=2,pad=14,fino=(),fem=0.,det=1.25,caja=None,n=None):
  W,H,cx,cy=caja or caja_(e,sc,pad); e.paleta=colores.Paleta(n) if n else None; im,inf=tinta.dibuja(e,W*Q,H*Q,sc*Q,cx,cy,detalle=det*Q/2,suave=float(fem),fino=fino,semilla=7)
  if n: ULT['t']=inf['PI'][Q//2::Q,Q//2::Q]; ULT['l']=None if inf['luz'] is None else X.luz_(X.reduce_(inf['luz'],Q),ULT['t'],e.paleta.osc)
  return X.reduce_(im,Q),(W,H,cx,cy)
def guarda_tonos(ruta):
  """Junto a una imagen suelta, de qué color es cada punto (~t) y la luz de lo oscuro (~l): con eso el juego la cambia de color."""
  t=ULT['t']; Image.fromarray(np.dstack([t*16,t*0,t*0])).save(ruta+'~t.webp','WEBP',lossless=True,method=6)
  if ULT['l'] is not None: Image.fromarray(ULT['l']).save(ruta+'~l.webp','WEBP',quality=50,method=6)
def px(q,b,sc): W,H,cx,cy=b; return ((CAM[0]@q-cx)*sc+W/2,-(CAM[1]@q-cy)*sc+H/2)
LAM=dict(guardia=('G','normal'),herido=('cara1','dolor'),caido=('caido','ko'),bloqueo=('cubre','serio'))
FIRMA=dict(gato='alta',caballo='lateral',ajolote='tope',perro='derecha',cuervo='codoarriba',panda='doble',oso='carga_alto',mono='compas',tigre='garra',pulpo='latigo',rana='tsu1')
AIRE=dict(gato='volada',caballo='volada',ajolote='picada',perro='aireP',cuervo='rodillaaire',panda='sentado',oso='picada',mono='volada',tigre='garraaire',pulpo='garraaire',rana='ranasalto'); GIRO=dict(cuervo='circular',perro='circular',oso='antebrazo',tigre='circular',panda='palma',rana='tsu2')
def laminas(n):
  o={}; fem=C_(n)['fem']; sc=PL*C_(n)['talla']; os.makedirs(f'{SAL}/{n}/laminas',exist_ok=True)
  for nom in('guardia','especial','victoria','herido','caido','aereo','patada-giro','bloqueo'):
    p,ex=LAM.get(nom,(None,None)); 
    if nom=='especial': p,ex=FIRMA[n],'grito' if n!='rana' else 'grito'
    if nom=='victoria': p,ex=K.Q[n]['vic'][0 if n not in('caballo','mono') else 1] if n!='gato' else 'lentes','feliz' if fem or n in('panda','pulpo','mono') else 'grito'
    if nom=='aereo': p,ex=AIRE[n],'grito'
    if nom=='patada-giro': p,ex=GIRO.get(n,'alta'),'grito'
    P=K.pz(n,p); e,f=Vv.crea(n,P,ex,manos=P['man']); im,b=pinta(e,sc,fem=fem,det=1.9,n=n); X.guarda(im,f'{SAL}/{n}/laminas/{nom}.webp',82); guarda_tonos(f'{SAL}/{n}/laminas/{nom}'); h=px(f.H,b,sc); a=px(np.zeros(3),b,sc); o[nom]=dict(w=b[0],h=b[1],ax=round(a[0],1),head=[round(h[0],1),round(h[1],1)])
  return o
C_=lambda n:Vv.C[n]
def suelto(n='rana'):
  """El delantal de ceremonia de Neil, recortado de su propio dibujo: al terminar su entrada sale volando."""
  P={**K.pz(n,K.Q[n]['bur'][1] if len(K.Q[n].get('bur',()))>1 else 'G'),'delantal':np.float64(1.)}; ta=C_(n)['talla']; sc=PL*ta; e,f=Vv.crea(n,P,'serio',manos=P['man']); q=2; x0,x1,y0,y1=X.limites(e,sc); W=int((x1-x0)*sc)+40; H=int((y1-y0)*sc)+40; W+=W%2; H+=H%2
  im,inf=tinta.dibuja(e,W*q,H*q,sc*q,(x0+x1)/2,(y0+y1)/2,detalle=1.9,semilla=7); nom=[m['n'] for m in e.mats]; I=inf['I']; m=((I>=0)&(inf['A'][np.clip(I,0,None),3].astype(int)==nom.index('manto'))).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); m=cv2.dilate(m,np.ones((9,9),np.uint8)).astype(np.float32); im=im.copy(); im[...,3]*=cv2.GaussianBlur(m,(0,0),1.2); r=X.reduce_(im,q); ys,xs=np.nonzero(r[...,3]>.02); r=r[ys.min():ys.max()+1,xs.min():xs.max()+1]; r=r[:r.shape[0]//2*2,:r.shape[1]//2*2]; X.guarda(r,f'{SAL}/{n}/delantal.webp',86); return r.shape[1]/PL,r.shape[0]/PL
# ---------- retratos: el castigo se pinta sobre la cara
def castiga(n,e,f,nivel):
  q=e.q; X_,Y,Zz=f.Rh.T; g=e.gc; r=np.random.default_rng(len(n)*7+ord(n[0])); fem=C_(n)['fem']; e.mat('morado',(92,40,96),linea=0) if 'morado' not in e.info else 0; k=.75 if fem else 1.
  gs=[int(p[1]) for p in e.p if f.gcab[0]<=p[1]<=f.gcab[1]]; piel=sorted(set(gs))
  def san(x,y,z,t,go=5,s=1): [F.sangra(e,g_,q(x,y,z),t*(1.55 if not fem else 1.0),CAM[2],go,s,hondo=.05) for g_ in piel[:1]]
  if nivel>=1: san(.05,.045,.09,.012,4,2); 
  if nivel>=2: san(.02,-.06,.12,.017,6,3); F.tajo(e,g,q(.06,.03,.09),Y+X_*.5,CAM[2],.07,.0055,'carne')
  if nivel>=2: e.elip(q(.075,-.02,.06),V(.032,.024,.05)*f.s*k,f.Rh.T,'morado',g,op=2,k=.02)
  if nivel>=3: san(.08,.02,.06,.022,7,5); san(-.03,.04,.10,.014,5,6); F.tajo(e,g,q(.03,.07,.08),X_+Y*.3,CAM[2],.08,.006,'carne'); 
  if nivel>=4: san(.0,-.04,.13,.026,9,8); san(.07,.07,.04,.028,8,9); san(.10,-.05,.0,.020,6,11); F.tajo(e,g,q(.085,-.01,.05),Y-X_*.4,CAM[2],.10,.007,'carne')
def fondo(a,b,W,sem):
  """Fondo de retrato: energía en brochazos de tinta."""
  r=np.random.default_rng(sem); yy,xx=np.mgrid[0:W,0:W].astype(np.float32)/W; an=np.arctan2(yy-.45,xx-.5); d=np.hypot(yy-.45,xx-.5); ru=cv2.resize(r.random((3,64)).astype(np.float32),(720,1),interpolation=cv2.INTER_LINEAR)[0]; ra=ru[((an+math.pi)/6.2832*719).astype(int)]; v=np.clip((d-.10-.32*ra)/.05,0,1); w=np.clip((d-.30-.34*ra[:,::-1])/.04,0,1); a,b=np.float32(a),np.float32(b); im=a*(1-v[...,None])+b*v[...,None]; im=im*(1-w[...,None]*.72); return im
def hexa(h): return np.float32([int(h[i:i+2],16) for i in(5,3,1)])/255
PAL=dict(gato=('#ff4a78','#5a0a3c'),cuervo=('#ffe84a','#c01f4a'),panda=('#9cf04a','#12704a'),caballo=('#4af0dc','#0f4a8a'),perro=('#fff04a','#b81430'),oso=('#7accff','#1c3fb0'),mono=('#d4ff4a','#14803a'),tigre=('#d07aff','#3a1a9a'),ajolote=('#fff27a','#2a7ae0'),pulpo=('#c88aff','#2a0f5a'),rana=('#c8ff7a','#0f6a5a'))
def retratos(n):
  fem=C_(n)['fem']; P=K.pz(n,K_(K.G[n],cab=(0,-2,0),mn=(.26,-.34,.0),mf=(-.26,-.32,.06),pecho=(8,-4,0),h=.9,vuelta=0)); W=256; Q=3
  for i,(t,ex) in enumerate((('ileso','normal'),('bajo','normal'),('medio','fuerza'),('alto','cansado'),('critico','dolor'))):
    e,f=Vv.crea(n,P,ex,manos=P['man']); castiga(n,e,f,i); n=='rana' and 'sangre' in e.info and e.mats[e.info['sangre']].update(col=(26,4,84)); H=f.H; alto=.60*f.s/1.2*(1.18 if n in('pulpo','ajolote','caballo','rana') else 1.); sc=W/alto; c=(W,W,H@CAM[0]+(.05 if n=='caballo' else .02),H@CAM[1]+(.05 if n in('pulpo','gato','caballo') else .01)-.02); im,_=pinta(e,sc,Q=Q,fem=fem,det=1.5,caja=c,n=n); guarda_tonos(f'{SAL}/{n}/retrato-{t}'); a,b=map(hexa,PAL[n]); bg=fondo(a,b,W,ord(n[0])+len(n)) if i<3 else fondo(a*.6+.1,b*.55,W,ord(n[0])+len(n)); al=im[...,3:]; o=bg*(1-al)+im[...,:3]*al; cv2.imwrite(f'{SAL}/{n}/retrato-{t}.webp',(np.clip(o,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
  P2=K.pz(n,'G'); e,f=Vv.crea(n,P2,'serio' if not fem else 'normal',manos=P2['man']); H=f.H; alto=.78*f.s/1.2*(1.15 if n in('pulpo','ajolote','caballo','rana') else 1.); sc=W/alto; im,_=pinta(e,sc,Q=Q,fem=fem,det=1.5,caja=(W,W,H@CAM[0]+.04,H@CAM[1]-.07),n=n); guarda_tonos(f'{SAL}/{n}/icono'); a,b=map(hexa,PAL[n]); bg=fondo(a,b,W,5+len(n)); al=im[...,3:]; cv2.imwrite(f'{SAL}/{n}/icono.webp',(np.clip(bg*(1-al)+im[...,:3]*al,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
# ---------- pedazos
def carne(e,C,d,r,hueso=.0,mat='carne',lejos=.05,ancho=.30):
  """Corta la pieza en `C` y remata con carne, tendones y hueso astillado."""
  d=u(np.float64(d)); R=marco(d,V(.2,.1,1))
  for g0 in sorted({int(p[1]) for p in e.p if p[4]==0 and not getattr(e,'_rem',set())&{int(p[1])}}): e.caja(C+d*.40,V(ancho,.40,ancho),R,mat,g0,k=.004,op=1,red=.004,fold=.008,fq=34)
  n0=e.g; g=e.grupo(); e.elip(C,V(r*1.02,.030,r*1.02),R,mat,g,k=.01,fold=.012,fq=34); g2=e.grupo(); [e.elip(C+d*.012+R[0]*math.cos(t)*r*.62+R[2]*math.sin(t)*r*.62,V(r*.34,.022,r*.34),R,'grasa' if i%3==0 else 'carne2',g2,k=.006,fold=.006,fq=50) for i,t in enumerate(np.linspace(0,6.28,8)[:-1])]
  if hueso: h=e.grupo(); e.cono(C-d*.02,C+d*lejos,hueso,hueso*.92,'hueso',h); e.cono(C+d*lejos*.96+R[0]*hueso*.4,C+d*(lejos+.028)+R[0]*hueso*.6,hueso*.55,.002,'hueso',h,k=.004); e.cono(C+d*lejos*.96-R[2]*hueso*.3,C+d*(lejos+.014)-R[2]*hueso*.6,hueso*.5,.002,'hueso',h,k=.004); e.elip(C+d*(lejos+.004),V(hueso*.45,.006,hueso*.45),R,'tuetano',h,k=0)
  q=np.random.default_rng(int(abs(C.sum()*1e3))%999)
  for i in range(4): t=q.uniform(0,6.28); o=(R[0]*math.cos(t)+R[2]*math.sin(t))*r*.7; e.tubo(curva([C+o*.8,C+o+d*.03,C+o*1.1+d*.05-V(0,.03+.03*q.random(),0)],6),[.0075,.0022],['carne2','arteria','vena','carne2'][i],e.grupo(),k=.003)
  e._rem=getattr(e,'_rem',set())|set(range(n0+1,e.g+1))
def mats(e):
  for m,(c,p) in dict(hueso=((168,204,220),dict(brillo=.4)),carne2=((58,40,176),dict(brillo=.8,linea=.5)),grasa=((120,176,226),dict(brillo=.6,linea=.5)),tuetano=((44,30,110),{}),arteria=((30,22,180),dict(brillo=.6)),vena=((120,60,60),dict(brillo=.6)),disco=((150,150,196),dict(brillo=.3))).items():
    if m not in e.info: e.mat(m,c,**p)
def pedazos(n):
  c=C_(n); ta=c['talla']; sc=X.PPU*ta; fem=c['fem']; os.makedirs(f'{SAL}/{n}/pedazos',exist_ok=True); o={}
  std=K.pz(n,'mareo1'); fs=Vv.crea(n,std,'muerto',manos=std['man'])[1]; segs={s[0]:(s[1]+s[2])/2 for s in X.segmentos(fs)}; segs['torso']=(fs.Pe+fs.Ch)/2; segs['cola']=fs.Pe-fs.Rp[:,2]*.3
  T=K_(h=.93,pel=(0,0,0),pecho=(0,0,0),cab=(0,4,0),mn=(.70,.10,.05),cn=(0,-.2,-1.),dn=(1.,-.1,.1),fn=(0,0,1.),mf=(-.70,.10,.05),cf=(0,-.2,-1.),df=(-1.,-.1,.1),ff=(0,0,1.),pn=(.17,.10,.0),pf=(-.17,.10,.0),tn=(36,0),tf=(-36,0))
  def haz(nom,partes,yaw,extra,rotar=0,exp='muerto'):
    P=K.pz(n,T); e,f=Vv.crea(n,P,exp,yaw=yaw,manos=P['man']); mats(e); g=X.mapa_grupos(e,f); v=X.por_volumen(e,f,g); ok={X.PIEZAS.index(p) for p in partes}; e.p=[p for p,k in zip(e.p,v) if k in ok]; e.trazos=getattr(e,'trazos',[]) if 'cabeza' in partes else []; r=extra(e,f); im,b=pinta(e,sc,fem=fem,fino=('hueso','disco','tuetano','arteria','vena'),n=n); X.guarda(im,f'{SAL}/{n}/pedazos/{nom}.webp',80); guarda_tonos(f'{SAL}/{n}/pedazos/{nom}'); p0=segs[nom.replace('-1','')]; o[nom]=dict(w=round(b[0]/X.PPU,3),h=round(b[1]/X.PPU,3),x=round(float(CAM[0]@p0)*ta,3),y=round(float(CAM[1]@p0)*ta,3))
  m=c['m']**.5*(.74 if fem else 1); hb=.0155*(.9+.12*(c['m']-1))
  for l,A in(('a','An'),('b','Af')):
    yw=90 if l=='a' else 90
    def br(e,f,A=A): a=getattr(f,A); carne(e,a[0]+(a[1]-a[0])*.10,a[0]-a[1],.075*m,hb); carne(e,a[1]-(a[1]-a[0])*.04,a[1]-a[0],.052*m,hb*.9)
    def an(e,f,A=A): a=getattr(f,A); carne(e,a[1]+(a[2]-a[1])*.06,a[1]-a[2],.056*m,hb*.8); carne(e,a[2],a[2]-a[1],.036*m,hb*.6,lejos=.03)
    def ma(e,f,A=A): a=getattr(f,A); carne(e,a[2]+(a[3]-a[2])*.05,a[1]-a[2],.038*m,hb*.6,lejos=.04)
    haz('brazo-'+l,['brazo-'+l],yw,br); haz('antebrazo-'+l,['antebrazo-'+l],yw,an); haz('mano-'+l,['mano-'+l],yw,ma)
  pm=c['m']**.4*(.95 if fem else 1)
  for l,A in(('a','Ln'),('b','Lf')):
    yw=52 if l=='a' else 40
    def mu(e,f,A=A): a=getattr(f,A); carne(e,a[0]+(a[1]-a[0])*.10,a[0]-a[1],.110*pm,hb*1.3); carne(e,a[1]-(a[1]-a[0])*.03,a[1]-a[0],.068*pm,hb*1.2)
    def pi(e,f,A=A): a=getattr(f,A); carne(e,a[1]+(a[2]-a[1])*.06,a[1]-a[2],.066*pm,hb*1.1); carne(e,a[2]-(a[2]-a[1])*.05,a[2]-a[1],.040*pm,hb*.7,lejos=.03)
    def pe(e,f,A=A): a=getattr(f,A); carne(e,a[2]+(a[1]-a[2])*.08,a[1]-a[2],.044*pm,hb*.8)
    haz('muslo-'+l,['muslo-'+l],yw,mu); haz('pierna-'+l,['pierna-'+l],yw,pi); haz('pie-'+l,['pie-'+l],yw,pe)
  def ca(e,f):
    N=f.N1+(f.N2-f.N1)*.55; d=f.N1-f.N2; carne(e,N,d,.088*c['an']**.4*(.72 if fem else 1),ancho=.12); Pn=curva([f.H-V(0,.05,.02),N-V(0,.03,0),N-V(.035,.15,0),N-V(.00,.29,0),N-V(.06,.41,0)],13); s_=f.s
    for i in range(3,len(Pn)-1): dd=u(Pn[i-1]-Pn[i+1]); R=marco(dd,V(.3,0,1)); g=e.grupo(); k=1-.35*i/len(Pn); e.cil(Pn[i],V(.029,.0135,.025)*k,R,'hueso',g,red=.005); e.cono(Pn[i],Pn[i]+R[0]*.062*k,.0115,.004,'hueso',g,k=.008); e.cono(Pn[i],Pn[i]-R[0]*.062*k,.0115,.004,'hueso',g,k=.008); e.cono(Pn[i],Pn[i]+R[2]*.045*k-dd*.012,.010,.004,'hueso',g,k=.006); e.cil(Pn[i]-dd*.0175,V(.024,.0045,.021)*k,R,'disco',e.grupo(),red=.002)
  haz('cabeza',['cabeza'],54,ca)
  def to(e,f):
    X_,Y,Zz=f.Rc.T
    for a in(f.An,f.Af): carne(e,a[0]+(a[1]-a[0])*.08,a[1]-a[0],.078*m,hb)
    for a in(f.Ln,f.Lf): carne(e,a[0]+(a[1]-a[0])*.06,a[1]-a[0],.108*pm,hb*1.3,ancho=.16)
    carne(e,f.N1+(f.N2-f.N1)*.05,f.N2-f.N1,.085*c['an']**.4*(.72 if fem else 1),.02,ancho=.16)
  haz('torso',['torso'],62,to)
  if getattr(fs,'gco',0) and n!='cuervo': haz('cola',['cola'],10,lambda e,f:carne(e,f.Pe-f.Rp[:,2]*.13,f.Rp[:,2],.034,.012,lejos=.02))
  return o
def visceras():
  """Órganos sueltos, comunes a todos."""
  os.makedirs(f'{SAL}/visceras/pedazos',exist_ok=True); P=K.pz('perro','mareo1'); f=Vv.crea('perro',P,'normal',manos=P['man'],yaw=60)[1]; o={}; sc=X.PPU*1.18
  def saca(nom,mk,k=1.,yaw=None):
    x=I_.nuevo(); mk(x); im,b=pinta(x,sc*k,fino=I_.FINO); X.guarda(im,f'{SAL}/visceras/pedazos/{nom}.webp',80); o[nom]=dict(w=round(b[0]/X.PPU,3),h=round(b[1]/X.PPU,3),x=0,y=1.1)
  def filtra(x,ms,fn): fn(x); ids={x.info[m] for m in ms}; x.p=[p for p in x.p if p[3] in ids]
  def cor(x):
    g=x.grupo(); T=marco(V(-.45,-1,.2),V(0,0,1)); c=V(0,0,0); x.elip(c,V(.046,.066,.044),T,'corazon',g,k=.016); x.elip(c+V(.020,.040,.004),V(.036,.034,.034),T,'corazon',g,k=.014); x.elip(c+V(-.022,.034,.010),V(.028,.028,.028),T,'corazon',g,k=.012)
    x.tubo(curva([c+V(0,.045,0),c+V(.004,.110,0),c+V(-.030,.130,-.01),c+V(-.062,.105,-.02)],12),[.020,.018,.014],'arteria',x.grupo()); x.tubo(curva([c+V(.030,.050,0),c+V(.040,.125,0)],6),[.015,.013],'vena',x.grupo()); x.tubo(curva([c+V(.018,.055,.02),c+V(.0,.085,.03),c+V(.062,.092,.02)],8),[.013,.010],'vena',x.grupo())
    for a,m in((0,'arteria'),(1,'vena'),(2,'arteria')): x.tubo(curva([c+V(.022-.02*a,.030,.044),c+V(.010-.016*a,.0,.050),c+V(-.010-.008*a,-.034,.040)],9),[.0052,.0018],m,x.grupo(),k=0)
  saca('corazon',cor,1.05)
  saca('higado',lambda x:filtra(x,('higado',),lambda x:I_.organos(x,f,'perro',1.178,sin=('cabeza','gan','gaf','gln','glf'))),1.1)
  saca('pulmon',lambda x:filtra(x,('pulmon','traquea','cartilago'),lambda x:I_.organos(x,f,'perro',1.178,sin=('cabeza','gan','gaf','gln','glf'))),1.05)
  def tripa(x):
    r=np.random.default_rng(6); Q=[V(.26*math.sin(i*1.9)*(1-i/30)+r.normal(0,.02),.05+.05*math.cos(i*2.3)+.012*i,.05*math.cos(i*1.3)) for i in range(15)]+[V(.30,.05,.02),V(.40,.02,.0)]; x.tubo(curva(Q,130),[.022]*2,'intestino',x.grupo(),k=.002); x.tubo(curva([V(-.2,.10,.06),V(-.05,.16,.07),V(.12,.12,.08)],12),[.006,.003],'arteria',x.grupo())
  saca('tripa',tripa)
  def cost(x): filtra(x,('hueso','cartilago','disco'),lambda x:I_.esqueleto(x,f,'perro',1.178,sin=('cabeza','gan','gaf','gln','glf'))); cy=float(f.Pe[1]+.18); x.p=[p for p in x.p if p[27]>cy]; g=x.grupo(); [x.elip(f.Ch+f.Rc@V(a*.09,-.06+.05*i,.05),V(.03,.045,.02),f.Rc.T,'carne',g,k=.02,fold=.012,fq=40) for i in range(3) for a in(-1,1)]
  saca('costillar',cost)
  def cra(x): I_.craneo(x,'perro',V(0,0,0),giro(40,-6),1.2)
  saca('craneo',cra,1.1)
  def oj(x): g=x.grupo(); x.elip(V(0,0,0),V(.030,.030,.030),np.eye(3),'ojo',g); x.elip(V(.018,.006,.022),V(.014,.014,.010),np.eye(3),'iris',g,k=0); x.elip(V(.023,.008,.030),V(.006,.006,.005),np.eye(3),'negrop',g,k=0); x.tubo(curva([V(-.026,0,-.01),V(-.07,.012,-.01),V(-.11,-.02,0)],8),[.009,.004],'arteria',x.grupo())
  saca('ojo',oj,1.2)
  def hue(x): I_.largo(x,V(-.17,0,0),V(.17,.03,0),.020,.034,.030,V(0,0,1)); g=x.grupo(); [x.elip(V(-.02+.05*i,.012,.01),V(.03,.022,.018),np.eye(3),'carne',g,k=.02,fold=.010,fq=40) for i in(-2,0,1)]
  saca('hueso',hue); return o
def tarea(a):
  n,k=a
  try: r=dict(laminas=laminas,retratos=retratos,pedazos=pedazos).get(k,lambda n:visceras())(n); return n,k,r
  except Exception as ex: import traceback; print('FALLO',n,k,traceback.format_exc()[-500:]); return n,k,'fallo'
if __name__=='__main__':
  from multiprocessing import Pool
  ids=sys.argv[1].split(',') if len(sys.argv)>1 else Vv.IDS; que=sys.argv[2].split(',') if len(sys.argv)>2 else ['laminas','retratos','pedazos','visceras']; t=time.time(); W=[(n,k) for k in que if k!='visceras' for n in ids]+([('visceras','visceras')] if 'visceras' in que else []); med={}
  fm=f'{SAL}/medidas.json'; med=json.load(open(fm)) if os.path.exists(fm) else {}
  hecho=lambda w:f'{SAL}/{w[0]}/{w[1]}.listo'; W=[w for w in W if not os.path.exists(hecho(w))]
  def apunta(n,k,r):
    if r=='fallo': return
    if r is not None: med.setdefault(k,{})[n]=r; json.dump(med,open(fm,'w'),default=float)
    open(hecho((n,k)),'w').close(); print(n,k,flush=True)
  from concurrent.futures import ProcessPoolExecutor,as_completed
  for _ in range(6): # si un proceso se cae, se repite solo lo que faltó
    falta=[w for w in W if not os.path.exists(hecho(w))]
    if not falta: break
    try:
      with ProcessPoolExecutor(2) as p:
        for f in as_completed([p.submit(tarea,w) for w in falta]): apunta(*f.result())
    except Exception as ex: print('reintento',type(ex).__name__,flush=True)
  json.dump(med,open(fm,'w'),default=float); print('extras',round(time.time()-t))
