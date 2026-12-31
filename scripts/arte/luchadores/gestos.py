"""Control de la cara: cejas, párpados, mirada, boca, comisuras y rubor. Un gesto se escribe 'alegre' o 'alegre@60' (boca abierta al 60 %)."""
import numpy as np, math
from anat import V,u,marco,curva
import ropa
# ab boca · ce párpado de arriba (0 abierto, 1 cerrado, <0 más abierto) · pi párpado de abajo · ct ceja (grados: + triste, − enojada) · cy ceja arriba (en ojos)
# eo tamaño del ojo · ir tamaño del iris · mx,my mirada · so comisuras (+ sonrisa) · tipo de ojo cerrado · ru rubor · asi ceja del lado cercano distinta
B=dict(ab=0.,ce=0.,pi=0.,ct=0.,cy=0.,eo=1.,ir=1.,mx=0.,my=0.,so=0.,tipo='',ru=0.,asi=0.)
def _(**k): return {**B,**k}
CARAS=dict(
 normal=_(),grito=_(ab=1.,ct=-10,pi=.25,eo=1.06,ir=.86,so=-.5),fuerza=_(ab=.35,ct=-12,pi=.38,so=-.7),dolor=_(ab=.75,ce=1.,ct=14,tipo='apretado',so=-.8),susto=_(ab=.6,ce=-.25,ct=30,cy=.75,eo=1.24,ir=.58),cansado=_(ab=.35,ce=.45,ct=24,cy=.10,so=-.5),
 ko=_(ab=.45,ce=.72,ct=26),cerrado=_(ce=1.),serio=_(ab=-.6,ce=.14,ct=-6,so=-.35),feliz=_(ab=.25,ce=0.,pi=.42,ct=18,cy=.35,so=1.),muerto=_(ab=.55,ce=.55,ct=20),
 # los de hablar
 calma=_(ce=.10,ct=14,cy=.18,so=.15),alegre=_(pi=.46,ct=20,cy=.42,so=1.),risa=_(ab=.9,ce=1.,ct=22,cy=.50,so=1.,tipo='feliz'),enojo=_(ce=.10,pi=.34,ct=-16,cy=-.20,ir=.90,so=-.9),triste=_(ce=.34,ct=38,cy=.25,my=-.28,so=-.8),llora=_(ab=.55,ce=1.,ct=42,cy=.35,so=-1.,tipo='cerrado'),
 sorpresa=_(ab=.55,ce=-.3,ct=24,cy=.95,eo=1.30,ir=.60),miedo=_(ab=.30,ce=-.2,ct=44,cy=.62,eo=1.20,ir=.42,so=-1.),picaro=_(ce=.32,pi=.30,ct=2,cy=.10,so=.9,mx=.34,asi=1.),duda=_(ce=.06,ct=16,cy=.25,mx=-.30,my=.26,so=-.35,asi=1.),
 pena=_(ce=.30,pi=.15,ct=36,cy=.30,mx=-.38,my=-.22,so=-.25,ru=1.),amor=_(pi=.35,ct=34,cy=.62,eo=1.14,ir=1.26,so=.9,ru=.8),harto=_(ce=.52,ct=6,cy=.05,so=-.6,my=.18),orgullo=_(ce=1.,ct=10,cy=.40,so=.7,tipo='feliz'),tonto=_(ce=0.,ct=30,cy=.80,eo=1.22,ir=.34,so=-.2))
def cara(exp):
  t=str(exp); guino=t.endswith('!'); n,_s,a=t.rstrip('!').partition('@'); c=dict(CARAS.get(n,CARAS['normal'])); c['n']=n
  if guino: c['ce']=1.; c['tipo']='' if c['tipo']!='feliz' else 'feliz'
  if a: c['ab']=float(a)/100
  return c
def base(exp): return str(exp).rstrip('!').partition('@')[0]
SIN_CEJA={'gato','caballo','ajolote'}
# trazo de ceja (color BGR oscuro de su pelo) y grosor
CEJA=dict(perro=((.16,.36,.66),.36),oso=((.05,.07,.14),.33),tigre=((.04,.04,.07),.34),panda=((.05,.04,.05),.34),mono=((.05,.07,.14),.33),cuervo=((.10,.05,.03),.26),rana=((.05,.05,.24),.10),pulpo=((.16,.03,.12),.26))
def superficie(A,P,D,n=34):
  """Avanza desde P en dirección D hasta tocar el volumen A."""
  P=np.array(P,np.float64); D=u(np.float64(D))
  for _ in range(n): P=P+D*np.clip(ropa.cerca(A,P),-.02,.03)[:,None]
  return P
def gira(p,O,ej,ang):
  """Gira un volumen alrededor de O sobre el eje ej (rad)."""
  k=u(np.float64(ej)); c,s=math.cos(ang),math.sin(ang); K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); R=np.eye(3)*c+s*K+(1-c)*np.outer(k,k)
  for i in((8,11,26) if p[0]==0 else(8,26)): p[i:i+3]=list(O+R@(np.float64(p[i:i+3])-O))
  p[17:26]=list((np.float64(p[17:26]).reshape(3,3)@R.T).reshape(-1))
def mueve(p,d):
  for i in((8,11,26) if p[0]==0 else(8,26)): p[i:i+3]=list(np.float64(p[i:i+3])+d)
def aplica(e,n,H,R,fem,mat):
  """Mueve cejas, ojos y párpados. Corre al final de la cabeza."""
  c=e.cara; s=e.sh; X,Y,Z=R.T; I=e.info; g0,g1=e.gcab; hd=[p for p in e.p if g0<=p[1]<=g1]; inv=lambda p:R.T@(np.float64(p)-H)/s
  ojos=[p for p in hd if p[3]==I['ojo'] and p[0]==1]; e.ojo3=[]; e.trazos=getattr(e,'trazos',[]); irisk={I.get(k,-9) for k in('iris','pupila','ciego')}; bri={I.get('brillo_',-9)}
  for p in ojos:
    C=np.float64(p[8:11]); r=max(p[14:17]); a=1. if inv(C)[0]>0 else -1.; lado=X*a; ce,pi,ct,cy=c['ce'],c['pi'],c['ct'],c['cy']
    if c['asi']:      # una ceja arriba y la otra baja: duda y picardía
      if a>0: cy+=.62; ct+=8; ce=max(0,ce-.16)
      else: cy-=.30; ct-=16; ce=min(.8,ce+.10)
    e.ojo3.append((C+Z*r,r,a))
    # tamaño del ojo, del iris y hacia dónde mira
    mira=(X*c['mx']+Y*c['my'])*r*(.62 if not fem else .55)
    for q in hd:
      if q[3] in irisk|bri and np.linalg.norm(np.float64(q[8:11])-C)<r*2.1:
        k=(c['ir'] if not fem else 1+(c['ir']-1)*.62) if q[3] in irisk else 1.; q[14:17]=[v*(k if j<2 else 1.) for j,v in enumerate(q[14:17])]; d=np.float64(q[8:11])-C; pl=d-Z*np.dot(d,Z); mueve(q,mira+Z*r*.02-(pl*(1-k)*.4 if q[3] in irisk else 0))
        if not fem: mueve(q,Z*r*(c['eo']-1)*.95)
    ef=c['eo'] if not fem else 1+(c['eo']-1)*(0 if n=='gato' else .45)
    if ef!=1.: p[14:17]=[v*ef for v in p[14:17]]; p[29]*=1.4
    if n=='ajolote':      # las cejas doradas de la máscara también actúan
      for q in hd:
        if q[4]!=0 or q[3]!=I['borde']: continue
        d=np.float64(q[26:29])-C; dx,dy=np.dot(d,lado)/r,np.dot(d,Y)/r
        if -1.3<dx<1.9 and .7<dy<3.0: mueve(q,Y*r*(cy*.42-math.tan(math.radians(np.clip(ct,-20,38)))*(dx-.2)*.62))
    if fem: continue
    # ceja: el hueso y el pelo giran y suben juntos
    for q in hd:
      if q[4]!=0 or q[3]<0 or q[0]!=1 or e.mats[int(q[3])]['n'] in('ojo','iris','pupila','nariz','diente'): continue
      d=np.float64(q[8:11])-C; dx,dy,dz=np.dot(d,lado)/r,np.dot(d,Y)/r,np.dot(d,Z)/r; mr=max(q[14:17])/r
      if -.4<dx<.65 and .3<dy<2.3 and abs(dz)<1.1 and 1.2<mr<3.0:
        gira(q,C+lado*r*.2+Y*r*1.3 if n!='rana' else C,Z,math.radians(ct*(1.15 if n!='rana' else .55))*a); mueve(q,Y*r*cy*((.55 if q[1]==e.gc else .85) if n!='rana' else .12)+(Y*r*(c['eo']-1)*.9 if n=='rana' else 0))
    re=r*c['eo']; bajo=1-2.05*ce
    if .02<ce<.95 or(ct<-4 and ce>=0):      # párpado de arriba, inclinado con la ceja
      g=e.grupo(); t=math.radians(np.clip(ct*.75,-20,26)); up=Y*math.cos(t)-lado*math.sin(t); h=re*(bajo if ce>.02 else .82); e.elip(C+Z*re*.03,V(re*1.09,re*1.05,re*1.09),R.T,mat,g); e.caja(C+up*(h-re*3)+Z*re,V(re*3,re*3,re*3),marco(up,Z),None,g,op=1,k=.001)
    if pi>.03 and ce<.95: g=e.grupo(); h=-re+2*re*pi*.62; e.elip(C+Y*(h-re*.86)+Z*re*.34,V(re*1.32,re*.90,re*.98),marco(Y-lado*.16,Z),mat,g); e.hermanos=getattr(e,'hermanos',[])+[(g,e.gc)]      # el cachete empuja el párpado de abajo
    if ce>.95: g=e.grupo(); e.elip(C+Z*(re*.05),V(re*1.10,re*1.0,re*1.08),R.T,mat,g,k=.02)
def trazos(e,n,H,R,fem):
  """Líneas de tinta de la cara: cejas, ojos cerrados, comisuras y rubor. Corre cuando la cabeza ya está completa."""
  c=e.cara; s=e.sh; X,Y,Z=R.T; I=e.info; g0,g1=e.gcab; hd=np.array([p for p in e.p if g0<=p[1]<=g1 and p[4]==0],np.float64); TI=(.055,.035,.05); inv=lambda p:R.T@(np.float64(p)-H)/s; q=e.q
  gc=np.array([p for p in e.p if p[4]==0 and p[1]==e.gc],np.float64)
  for C_,r,a in e.ojo3:
    C=C_-Z*r; lado=X*a; re=r*c['eo']; ct,cy,ce=c['ct'],c['cy'],c['ce']
    if c['asi']: ct,cy=(ct+8,cy+.62) if a>0 else(ct-16,cy-.30)
    if ce>.95 and not fem:
      f_=[C+lado*x+Y*y+Z*re*3 for x,y in {'feliz':[(-.95,-.38),(-.45,.18),(.05,.34),(.55,.14),(1.05,-.42)],'apretado':[(-.95,.46),(-.2,.20),(.55,-.02),(-.2,-.24),(-.95,-.46)]}.get(c['tipo'],[(-.95,.10),(-.45,-.20),(.05,-.30),(.55,-.18),(1.05,.16)]) for x,y in((x*re,y*re),)]
      if c['tipo']=='apretado': f_=[C+(lado*(-1)*0+lado*x+Y*y)+Z*re*3 for x,y in((-.85*re,.50*re),(-.1*re,.22*re),(.62*re,.0),(-.1*re,-.22*re),(-.85*re,-.50*re))]
      P=superficie(hd,curva(f_,18) if c['tipo']!='apretado' else [f_[0]*(1-t)+f_[2]*t for t in np.linspace(0,1,8)]+[f_[2]*(1-t)+f_[4]*t for t in np.linspace(0,1,8)][1:],-Z); w=.19 if n!='rana' else .10; n!='rana' and e.trazos.append(([p+Z*.0015 for p in P],[re*.34,re*.46,re*.46,re*.34],TI)); e.trazos.append(([p+Z*.0018 for p in P],[re*w*.5,re*w*1.1,re*w*1.15,re*w*.45],TI if n=='rana' else(.72,.86,.94)))
    if not fem and n in CEJA:
      co,w=CEJA[n]; t=math.radians(np.clip(ct*1.05-19,-34,30)); y0=1.55 if n!='rana' else 1.02; ro=lambda x,y:C+(lado*x*math.cos(t)+Y*(y0+cy*.80+y-x*math.sin(t)))*r+Z*r*4
      P=superficie(hd,curva([ro(-1.05,-.10),ro(-.40,.12),ro(.35,.14),ro(1.28,-.18)],16),-Z); P=[p for p,d_ in zip(P,ropa.cerca(hd,P)) if abs(d_)<.006]; len(P)>4 and e.trazos.append(([p+Z*.002 for p in P],[r*w*.75,r*w*1.12,r*w,r*w*.55,r*w*.06],co))
  # comisuras: el pliegue que dice si sonríe o aprieta
  so=c['so']; boca=dict(perro=(-.066,.075),oso=(-.070,.075),tigre=(-.066,.066),mono=(-.084,.066),rana=(-.052,.030)).get(n)
  if boca and abs(so)>.05:
    y0,z0=boca; ab=max(0,c['ab']); y0-=.022*ab
    for a in(1,-1):
      P=[]
      for t in np.linspace(0,{'tigre':.50,'oso':.50,'perro':.42,'panda':.50}.get(n,1.),9): P.append(q((.30)*a,y0+so*(.036*t*t+.006*t)-(.004 if so<0 else 0),z0+.024-.034*t))
      P=superficie(hd,P,-X*a); k=.0052*s*(.8+.4*abs(so)); e.trazos.append(([p+X*a*.0012+Z*.0008 for p in P],[k*.5,k*1.15,k,k*.12],TI))
      if so>.4 and n not in('tigre','oso','perro','panda'):
        M=P[-1]; P2=superficie(hd,[M+Y*(.014-.028*t)*s-Z*(.006*math.sin(t*3.14))*s+X*a*.05 for t in np.linspace(0,1,6)],-X*a); e.trazos.append(([p+X*a*.0012 for p in P2],[k*.1,k*.8,k*.1],TI))
  if c['ru']:      # rubor de historieta: rayitas en el cachete
    for C_,r,a in e.ojo3:
      ro=max(r,.022*s); 
      for i in range(4):
        x=(-.55+.42*i)*ro*1.2; A_=C_+X*a*(x+ro*.45)-Y*ro*(1.75)+Z*.05; P=superficie(gc,[A_+(X*.30-Y*.75)*ro*.62*t for t in np.linspace(-.5,.5,6)],-Z); P=[p for p,d_ in zip(P,ropa.cerca(gc,P)) if abs(d_)<.006]; len(P)>3 and e.trazos.append(([p+Z*.0012 for p in P],[.0006*s,.0030*s*(.6+.5*c['ru']),.0006*s],(.30,.18,.88)))
