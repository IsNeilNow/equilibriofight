"""Qué animal lleva pelo, cuánto y hacia dónde se peina cada parte del cuerpo."""
import numpy as np, math, ctypes, os
from anat import V,u
_l=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pelo.so')); F=np.float32
# por material: largo (m). Por animal: grosor del pelo (px a doble tamaño), borde de tinta, brillo, vecinos por mechón, opacidad, punta, tamaño de celda (m), cuánto se levanta, peso
PELO=dict(
 oso=dict(mat=dict(pardo=.058,claro=.022,oscuro=.018),ancho=3.0,tinta=2.5,brillo=.16,junta=5.,punta=.55,celda=.0052,alza=.55,peso=.55),
 panda=dict(mat=dict(blanco=.050,negro=.050),ancho=3.0,tinta=2.5,brillo=.12,junta=5.,punta=.55,celda=.0052,alza=.52,peso=.50),
 mono=dict(mat=dict(pelo=.040,cresta=.034),ancho=2.5,tinta=2.4,brillo=.16,junta=4.5,punta=.60,celda=.0048,alza=.45,peso=.60),
 tigre=dict(mat=dict(naranja=.030,blanco=.036,raya=.030),ancho=2.4,tinta=2.4,brillo=.16,junta=4.2,punta=.60,celda=.0046,alza=.40,peso=.45),
 gato=dict(mat=dict(negro=.022,melena=.050,melena_b=.050),ancho=2.0,tinta=2.2,brillo=.30,junta=3.6,punta=.65,celda=.0042,alza=.30,peso=.35),
 perro=dict(mat=dict(negro=.017,fuego=.018),ancho=2.0,tinta=2.2,brillo=.26,junta=3.2,punta=.60,celda=.0042,alza=.28,peso=.30),
 caballo=dict(mat=dict(bayo=.012,belfo=.009,lucero=.012,crin=.060,melena_b=.060),ancho=1.9,tinta=2.1,brillo=.34,junta=3.,punta=.60,celda=.0040,alza=.22,peso=.25),
 cuervo=dict(mat=dict(piel=.040,pluma=.040),ancho=8.4,tinta=2.2,brillo=.40,junta=1.,punta=.42,celda=.0125,alza=.14,peso=.25))
ADORNO={'cuerda','cuerda2','hierro','oro','metal','cuenta','cuero','boton','aro'}
PROTEGE={'ojo','iris','pupila','ciego','brillo_','nariz','boca','diente','lengua','lente','sombra','labio','delin','metal','oreja','ojera'}
CABELLO={'melena','crin','melena_b'}
def prepara(e,f,n):
  """Traza por dónde corre el pelo: una línea por hueso, del nacimiento a la punta."""
  c=PELO.get(n)
  if not c: return
  S=[]; ce=c['celda']; al,pe=c['alza'],c['peso']; m=f.m**.5; X,Y,Z=f.Rc.T; ax,ay,az=f.Rp.T; s=f.s
  def seg(g,a,b,x,r,L0,L1,idn,alza=al,peso=pe,abre=0.,celda=ce,mej=0.,seda=0.,anc=1.): S.append([*a,*b,*x,float(g),r,L0,L1,alza,peso,abre,celda,mej,float(idn),seda,anc,0.])
  # tronco: del cuello a la cadera, por delante y por detrás
  C1=f.F(.46)[0]; w=f.an; seg(f.gt,f.N2+(f.N2-f.N1)*.2,f.Ch+Y*.02,X,.13*w**.5,1.15,1.05,1); seg(f.gt,f.Ch+Y*.02,C1,X,.15*w**.6,1.0,.95,2); seg(f.gt,C1,f.Pe-ay*.16,X,.15*w**.6,1.05,1.05,3)
  for s_,A in((1,f.An),(-1,f.Af)): seg(f.gt,f.Ch+X*.06*s_+Y*.15,A[0]*.75+A[1]*.25,Z,.085*m,1.0,1.1,3+(s_>0)+1)
  for i,(A,g,gm) in enumerate(((f.An,f.gan,f.ganm),(f.Af,f.gaf,f.gafm))): x=Z; seg(g,A[0]-(A[1]-A[0])*.12,A[1],x,.070*m,1.05,1.0,10+i); seg(g,A[1],A[2]+(A[2]-A[1])*.04,x,.055*m,1.15,.85,12+i); seg(gm,A[2],A[3]+(A[3]-A[2])*.9,x,.045*m,.50,.16,14+i,al*.6)
  for i,(L,g) in enumerate(((f.Ln,f.gln),(f.Lf,f.glf))): seg(g,L[0]-(L[1]-L[0])*.10,L[1],az,.090*m**.8,1.0,.95,16+i); seg(g,L[1],L[2]+(L[2]-L[1])*.05,az,.064*m**.8,1.0,.90,18+i)
  # cabeza: de la nariz hacia atrás, con mejillas pobladas
  R=f.Rh; q=lambda x,y,z:f.H+R@V(x,y,z)*s; hoc=dict(oso=.185,panda=.15,mono=.10,tigre=.155,gato=.10,perro=.18,caballo=.17,cuervo=.09)[n]; me=dict(cuervo=0.,oso=1.0,panda=1.0,mono=1.2,tigre=1.3,gato=.9,perro=.35,caballo=0.)[n]; g0,g1=e.gcab
  por={}; [por.setdefault(int(p[1]),[]).append(p) for p in e.p if p[4]==0]; fur={i for i,m_ in enumerate(e.mats) if m_['n'] in c['mat'] and c['mat'][m_['n']]>0}; cab={i for i,m_ in enumerate(e.mats) if m_['n'] in CABELLO}
  h0=dict(oso=.46,panda=.30,tigre=.30).get(n,.16)      # hocicos: pelo corto pero encimado, sin cuadrícula
  cabeza=[(q(0,-.030,hoc),q(0,.010,.055),.055*s,h0,max(.42,h0),20),(q(0,.010,.055),q(0,.012,-.115),.10*s,.42,1.0,21)]
  usados={int(z[9]) for z in S}
  for g in range(g0,g1+1):
    ps=por.get(g)
    if not ps or not any(int(p[3]) in fur for p in ps): continue
    if any(int(p[3]) in cab for p in ps) and g!=e.gc: continue
    ce_=np.mean([p[26:29] for p in ps],0); loc=R.T@(ce_-f.H)/s; pts=np.array([p[26:29] for p in ps]); d=np.linalg.norm(pts-(f.H+R@V(0,0,-.02)*s),axis=1)
    if g!=e.gc and loc[1]>.075 and abs(loc[0])>.035:      # oreja: del cráneo a la punta
      a,b=pts[d.argmin()],pts[d.argmax()]; b=b if np.linalg.norm(b-a)>.01 else a+R[:,1]*.05*s; seg(g,a-u(b-a)*.02,b+u(b-a)*.015,R[:,0],.030*s,.55,.40,40+(loc[0]>0),al*.7); usados.add(g); continue
    for a,b,r,l0,l1,i in cabeza: seg(g,a,b,R[:,0],r,l0*(.8 if g!=e.gc else 1.),l1*(.6 if g!=e.gc else 1.),i+(0 if g==e.gc else 2),al*(.55 if i==20 else .85),pe*.8,mej=me if g==e.gc and i==21 else 0.)
    usados.add(g)
  if n=='mono':      # la cresta es cabello: cada púa se peina hacia arriba
    ic=e.info['cresta']; h_=R[:,0]
    for i,p in enumerate([p for p in e.p if int(p[3])==ic and p[0]==0 and p[4]==0]): a,b=np.float64(p[8:11]),np.float64(p[11:14]); seg(p[1],a-(b-a)*.1,b,h_,.021*s,1.05,.95,70+i,.05,-.10,celda=.0042,seda=.55)
  if n=='cuervo':      # cada pluma suelta: barbas en espiga desde la quilla
    for g,ps in por.items():
      if g in(f.gt,f.gan,f.gaf,f.gln,f.glf,f.ganm,f.gafm,e.gc) or not all(int(p[3])==e.info['pluma'] for p in ps): continue
      el=[p for p in ps if p[0]==1]
      if not el or len(ps)>3: usados.add(g); continue
      p=el[0]; Rm=np.array(p[17:26]).reshape(3,3); ce_=np.array(p[8:11]); a,b=ce_-Rm[1]*p[15],ce_+Rm[1]*p[15]; S[:]=[z for z in S if int(z[9])!=g]; seg(g,a,b,Rm[0],max(.012,p[14]),.0+p[14]/.040*1.15,p[14]/.040*.8,60,.03,.0,abre=.85,celda=.0052,seda=.8,anc=.26); usados.add(g)
  # colas, crin y cabello: cada tubo se peina a lo largo
  k=100
  for g,ps in por.items():
    if g in usados or not any(int(p[3]) in fur for p in ps): continue
    esc=any(int(p[3]) in cab for p in ps); con=[p for p in ps if p[0]==0]
    if esc:
      L=con if len(con)<44 else con[::max(1,len(con)//40)]
      for p in con: seg(g,p[8:11],p[11:14],Z,max(.016,float(p[14])),max(.22,min(1.,float(p[14])/.016)),max(.22,min(1.,float(p[15])/.016)),k,.06,.06,celda=.0040,seda=1.); 
      k+=1; continue
    if len(con)>6 and g>=getattr(f,'gco',1<<30):      # cola
      co=con[::2]
      for i,p in enumerate(co): t=i/len(co); b=co[i+1][8:11] if i+1<len(co) else con[-1][11:14]; seg(g,p[8:11],b,ax,max(.020,float(p[14])),dict(oso=1.,panda=1.,mono=.62,tigre=.75,gato=1.25,perro=.8,caballo=1.).get(n,1.),dict(gato=1.45,tigre=.9,mono=.7).get(n,1.),50,al*.8,pe*.5)
      continue
    ce_=np.mean([p[26:29] for p in ps],0); cand=[(np.linalg.norm(ce_-(L[2]*.4+L[3]*.6)),L[2]-V(0,.0,0),L[3]+(L[3]-L[2])*.6,30+i) for i,L in enumerate((f.Ln,f.Lf))]; d,a,b,i=min(cand,key=lambda z:z[0])
    if d<.22: seg(g,a,b,V(0,1,0),.050*m,.55,.18,i,al*.6)
    else: cs=np.array([p[26:29] for p in ps]); a=cs[np.linalg.norm(cs-f.Pe,axis=1).argmin()]; b=cs[np.linalg.norm(cs-f.Pe,axis=1).argmax()]; b=b if np.linalg.norm(b-a)>.01 else a-V(0,.05,0); seg(g,a,b,Z,.05,.6,.6,k); k+=1
  e.pelo=dict(S=F(S),c=(c|dict(tinta=c['tinta']*1.55) if getattr(e,'contorno',0) else c))
def pinta(e,P,N,gid,D,M,ok,un,colr,t,C,sc,W,H,hv,ink,img,detalle,rol=None):
  """Encima del dibujo base, el pelaje completo."""
  c=e.pelo['c']; S=np.ascontiguousarray(e.pelo['S']); mats=e.mats; base_=next(iter(c['mat'].values()))*.85; lar=F([c['mat'].get(m['n'],base_ if m['n'] in('sangre','morado') else 0.) for m in mats]); lm=np.where(ok,lar[np.clip(M,0,None)],F(0)); fur=(lm>0).astype(np.uint8)
  import cv2
  pr=np.isin(M,[i for i,m in enumerate(mats) if m['n'] in PROTEGE])&ok; pd=cv2.distanceTransform((~pr).astype(np.uint8),cv2.DIST_L2,3).astype(F) if pr.any() else np.full((H,W),999.,F)
  ad=np.isin(M,[i for i,m in enumerate(mats) if m['n'] in ADORNO])&ok
  if ad.any(): da=cv2.distanceTransform((~ad).astype(np.uint8),cv2.DIST_L2,3).astype(F); pd=np.minimum(pd,da*1.35+3.)
  rb=None if rol is None else rol.copy(); im=np.ascontiguousarray(img,F); p=lambda a:a.ctypes.data_as(ctypes.c_void_p); k=detalle/1.25; par=F([c['ancho']*k,c['tinta']*k,c['brillo'],c['junta'],.96,c['punta']]); G_=np.ascontiguousarray(gid.astype(np.int32)); un_=np.ascontiguousarray(un.astype(np.uint8)); arr=[np.ascontiguousarray(a,F) for a in(P,N,D,lm,pd,colr,t)]; Cf=np.ascontiguousarray(F(C)); hv=np.ascontiguousarray(F(hv)); ink=np.ascontiguousarray(F(ink))
  _l.pelaje(p(arr[0]),p(arr[1]),p(G_),p(arr[2]),p(fur),p(arr[3]),p(arr[4]),p(un_),p(arr[5]),p(arr[6]),p(S),len(S),p(Cf),ctypes.c_float(sc),W,H,p(hv),p(par),p(ink),p(im),p(rb) if rol is not None else None,p(rol) if rol is not None else None); return im
