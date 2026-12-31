"""Anatomía por volúmenes: huesos, músculos con nombre, tela y cabeza. Unidades: metros. X derecha, Y arriba, Z hacia quien mira."""
import numpy as np, math
V=lambda *p:np.float64(p); u=lambda v:v/(np.linalg.norm(v)+1e-9)
def marco(y,z):
  """Ejes locales (filas x,y,z): y = a lo largo del hueso, z = hacia delante."""
  y=u(y); z=u(z-y*np.dot(z,y)); return np.array([np.cross(y,z),y,z])
def giro(yaw=0,pit=0,rol=0):
  """yaw 0 mira a la derecha del papel, 90 mira al frente. Columnas: lado cercano (x), arriba (y), delante (z)."""
  a,b,c=np.radians([float(yaw),float(pit),float(rol)]); f=V(math.cos(a)*math.cos(b),math.sin(b),math.sin(a)*math.cos(b)); s=V(-math.sin(a),0,math.cos(a)); y=np.cross(s,f); s2=s*math.cos(c)+y*math.sin(c); y2=-s*math.sin(c)+y*math.cos(c); return np.array([s2,y2,f]).T
class Esc:
  def __init__(s): s.p=[]; s.g=0; s.mats=[]; s.info={}; s.km=1.
  def mat(s,nombre,col,**k):
    s.info[nombre]=len(s.mats); s.mats.append(dict(n=nombre,col=col,fur=0,brillo=.15,**{})|k); return nombre
  def grupo(s): s.g+=1; return s.g
  def _(s,ty,a,b,r,R,mat,g,k,op=0,fold=0,fq=18,fur=None):
    k=k*s.km if k>=.009 and op==0 else k; r=np.float64(r); m=s.mats[s.info[mat]] if mat else dict(fur=0); fu=m['fur'] if fur is None else fur; ex=k*.3+fold*2+fu*.006
    if ty==0: ctr=(a+b)/2; rad=np.linalg.norm(b-a)/2+max(r[0],r[1])+ex
    elif ty==1: ctr=a; rad=max(r)+ex
    else: ctr=a; rad=float(np.linalg.norm(r))+ex
    s.p.append([ty,g or s.g,k,s.info[mat] if mat else -1,op,fold,fu*.0022,fq,*a,*b,*(list(r)+[0]*(3-len(r))),*np.asarray(R).reshape(-1),*ctr,rad])
  def cono(s,a,b,r1,r2,mat,g=None,k=.02,**q): a,b=np.float64(a),np.float64(b); d=b-a; d=d if np.linalg.norm(d)>1e-6 else V(0,1e-4,0); h=V(0,0,1) if abs(u(d)[2])<.9 else V(1,0,0); s._(0,a,b,[r1,r2],marco(d,h),mat,g,k,**q)
  def elip(s,c,r,R,mat,g=None,k=.02,**q): s._(1,np.float64(c),np.zeros(3),r,R,mat,g,k,**q)
  def caja(s,c,r,R,mat,g=None,k=.0,red=.01,**q): s._(2,np.float64(c),V(red,0,0),r,R,mat,g,k,**q)
  def cil(s,c,r,R,mat,g=None,k=.0,red=.008,**q): s._(3,np.float64(c),V(red,0,0),r,R,mat,g,k,**q)
  def copa(s,c,r1,h,r2,R,mat,g=None,k=.0,red=.004,**q): s._(4,np.float64(c),V(red,0,0),V(r1,h,r2),R,mat,g,k,**q)      # cono recto: r1 abajo, r2 arriba, h media altura
  def tubo(s,P,r,mat,g=None,k=.012,**q):
    P=[np.float64(p) for p in P]; n=len(P); rs=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r)
    for i in range(n-1): s.cono(P[i],P[i+1],rs[i],rs[i+1],mat,g,k,**q)
  def array(s): A=np.float32(s.p); return A[np.lexsort((np.arange(len(A)),(A[:,4]==2)*1+(A[:,4]==1)*.5+(A[:,4]>=3)*.25,A[:,1]))]
def curva(P,n=14):
  P=[np.float64(p) for p in P]; Q=[]; m=len(P)
  for i in range(m-1):
    a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(m-1,i+2)]
    for t in np.linspace(0,1,n//(m-1)+1,endpoint=False): Q.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
  return Q+[P[-1]]
# ---------- piezas del cuerpo ----------
def brazo(e,S,E,W,Hd,m,mat,mano=None,lado=1,dedos=4,garra=None,puno=True,frente=None,matmano=None,vena=True):
  """m = masa muscular (1 = atleta). El bíceps queda del lado hacia donde se dobla el codo."""
  S,E,W,Hd=map(np.float64,(S,E,W,Hd)); g=e.grupo(); e.gb=g; ax=E-S; L=np.linalg.norm(ax); bi=(W-E)-u(ax)*np.dot(W-E,u(ax)); bi=bi if np.linalg.norm(bi)>.02 else V(0,0,1); R=marco(ax,bi); q=lambda t,x,z:S+ax*t+R[0]*x*m+R[2]*z*m; c=dict(mat=mat,g=g)
  e.cono(S,E,.034*m,.032*m,k=.012,**c)
  for x,z,t in((-.030,.004,.16),(.030,.004,.16),(0,.026,.15),(0,-.026,.17)): e.elip(q(t,x,z),V(.040,.098,.038)*V(m,1,m),R,k=.012,**c)      # deltoides en haces
  fx=np.clip((1-np.dot(u(ax),u(W-E)))/1.7,0,1); bb=1+.30*(fx-.45); bl=1-.24*(fx-.45); tb=1-.22*(fx-.45)
  e.elip(q(.55-.03*fx,-.013,.026+.006*fx),V(.026*bb,.108*bl,.034*bb)*V(m,1,m),R,k=.010,**c); e.elip(q(.56-.03*fx,.014,.026+.006*fx),V(.026*bb,.104*bl,.034*bb)*V(m,1,m),R,k=.010,**c)     # bíceps, dos cabezas
  e.elip(q(.50,.022,-.024),V(.030*tb,.115,.034*tb)*V(m,1,m),R,k=.010,**c); e.elip(q(.52,-.022,-.024),V(.030*tb,.112,.034*tb)*V(m,1,m),R,k=.010,**c); e.elip(q(.80,0,-.020),V(.030,.07,.024)*V(m,1,m),R,k=.014,**c)   # tríceps
  e.elip(q(.80,.030,.004),V(.018,.07,.022)*V(m,1,m),R,k=.012,**c)                                                                      # braquial
  a2=W-E; R2=marco(a2,-ax if np.linalg.norm(np.cross(u(a2),u(ax)))>.1 else bi); p=lambda t,x,z:E+a2*t+R2[0]*x*m+R2[2]*z*m
  e.elip(E+R2[2]*-.010*m,V(.032,.036,.032)*m,R2,k=.016,**c); e.cono(E,W,.034*m,.027*m,k=.02,**c)
  for t,x,z,r in((.26,.024,.014,(.026,.105,.028)),(.30,-.024,.012,(.026,.105,.028)),(.32,.014,-.022,(.024,.115,.024)),(.34,-.014,-.022,(.024,.12,.024)),(.62,.012,.012,(.018,.09,.018)),(.60,-.014,.006,(.018,.10,.018))): e.elip(p(t,x,z),V(*r)*V(m,1,m),R2,k=.010,**c)
  if vena:
    for x,z,b in((.036,.020,1),(-.010,.040,-1),(.030,-.010,1)):
      e.tubo(curva([p(.10,x,z),p(.30,x*1.22+.004*b,z*1.12),p(.52,x*.95-.006*b,z*1.02),p(.78,x*.66,z*.72)],10),[.0052*m,.0036*m],mat,g,k=.005)
    e.tubo(curva([q(.36,.006,.056),q(.55,-.004,.0635),q(.80,.008,.046)],8),[.0050*m,.0038*m],mat,g,k=.005)
  if mano: globals()[mano](e,W,Hd,R2,m,matmano or mat,lado,dedos,garra,frente)
  return R,R2
def puno(e,W,H,R2,m,mat,lado,dedos,garra,frente,k=1.):
  """Puño: metacarpo, nudillos, falanges dobladas y pulgar cruzado."""
  g=e.grupo(); e.gmano=g; km_,e.km=e.km,1.; d=u(H-W); up=np.float64(frente) if frente is not None else V(0,1,0); R=marco(d,up); s=1.10*k*min(1.20,max(.80,m*.80)); x,y,z=R; q=lambda a,b,c:W+y*a*s+x*b*s+z*c*s; c=dict(mat=mat,g=g)
  e.cono(q(-.01,0,0),q(.045,0,0),.030*s,.036*s,k=.02,**c); e.elip(q(.055,0,.004),V(.046,.050,.030)*s,R,k=.014,**c)
  n=dedos; w=.092/n
  for i in range(n):
    b=(i-(n-1)/2)*w; r=.0135*s*(4/n)**.6*(1-.06*abs(i-1)); a=.098-.006*abs(i-1.2)
    e.elip(q(a-.004,b,.014),V(r*1.08,r*1.2,r*1.15),R,k=.008,**c); e.cono(q(a-.01,b,.012),q(a+.010,b,-.018),r,r,k=.004,**c); e.cono(q(a+.010,b,-.020),q(a-.030,b,-.040),r,r*.95,k=.004,**c)
  e.cono(q(.030,.046*lado,-.010),q(.066,.044*lado,-.034),.017*s,.0155*s,k=.010,**c); e.cono(q(.066,.044*lado,-.036),q(.084,.004*lado,-.052),.0155*s,.0135*s,k=.006,**c)
def _fin(e): pass
def palma(e,W,H,R2,m,mat,lado,dedos,garra,frente):
  """Mano abierta en garra: palma y dedos arqueados con uñas."""
  g=e.grupo(); e.gmano=g; km_,e.km=e.km,1.; d=u(H-W); up=np.float64(frente) if frente is not None else V(0,1,0); R=marco(d,up); x,y,z=R; s=1.15*min(1.18,max(.80,m*.80)); q=lambda a,b,c:W+y*a*s+x*b*s+z*c*s; c=dict(mat=mat,g=g); e.cono(q(-.01,0,0),q(.05,0,0),.030*s,.036*s,k=.02,**c); e.elip(q(.055,0,0),V(.046,.052,.024)*s,R,k=.014,**c)
  for i in range(dedos+1):
    if i<dedos: b=(i-(dedos-1)/2)*.092/dedos; r=.0145*s*(4/dedos)**.5; A,B,C,D=q(.085,b,.006),q(.135,b*1.45,.016),q(.172,b*1.7,.000),q(.190,b*1.75,-.024)
    else: r=.0165*s; A,B,C,D=q(.028,.040*lado,-.006),q(.066,.082*lado,-.004),q(.096,.098*lado,-.016),q(.110,.098*lado,-.034)
    e.cono(A,B,r*1.05,r,k=.008,**c); e.cono(B,C,r,r*.92,k=.004,**c); e.cono(C,D,r*.92,r*.8,k=.004,**c)
    if garra: e.cono(D-(D-C)*.2,D+u(D-C)*.034*s-z*.010,r*.62,.0012,garra,g,.0)
    an_=getattr(e,'anfibio',None)
    if an_:
      e.elip(D,V(r*1.55,r*1.15,r*1.45),marco(u(D-C),z),mat,g,k=.006)
      if 0<i<dedos: M_=(B+Pa_)/2; d_=B-Pa_; e.elip(M_-y*.018*s,V(np.linalg.norm(d_)*.62,.034*s,.0050*s),marco(y,z),mat,g,k=.008)
      Pa_=(B+C)/2
def pierna(e,H,K,A,T,m,mat,desnudo=True,pie=None,garra=None,dedos=4,matpie=None,glu=True):
  """Muslo que nace ancho de la cadera y baja en cuña a la rodilla; gemelos altos, sóleo y tendón de Aquiles hasta el tobillo."""
  H,K,A,T=map(np.float64,(H,K,A,T)); g=e.grupo(); e.gp=g; ax=K-H; f=-((A-K)-u(ax)*np.dot(A-K,u(ax))); fT=u(V(T[0]-A[0],0,T[2]-A[2])+1e-6); f=f if np.linalg.norm(f)>.03 else fT; R=marco(ax,f*.7+fT*.3*np.linalg.norm(f)); q=lambda t,x,z:H+ax*t+R[0]*x*m+R[2]*z*m; c=dict(mat=mat,g=g); M=V(m,1,m)
  af=getattr(e,'afuera',None); o=1. if af is None or np.dot(R[0],af)>=0 else -1.; fem=getattr(e,'fem',False); fl=np.clip((1-np.dot(u(ax),u(A-K)))/1.6,0,1)      # o: lado de afuera; fl: cuánto se dobla
  if fem:
    e.cono(H,K,.070*m,.044*m,k=.03,**c); e.elip(q(.46,0,.040),V(.040,.185,.040)*M,R,k=.012,**c)
    for s in(-1,1): e.elip(q(.50,.044*s,.018),V(.038,.185,.046)*M,R,k=.012,**c); e.elip(q(.80,.036*s,.024),V(.029,.070,.032)*M,R,k=.010,**c); e.elip(q(.46,.026*s,-.040),V(.040,.190,.044)*M,R,k=.014,**c)
    e.elip(q(.04,.0,-.028),V(.076,.10,.082)*M,R,k=.03,**c)
  else:
    e.cono(H,q(.34,0,.002),.078*m,.076*m,k=.04,**c); e.cono(q(.30,0,.002),q(.78,0,.004),.075*m,.053*m,k=.04,**c); e.cono(q(.74,0,.004),K,.053*m,.043*m,k=.03,**c)
    e.elip(q(.02,.006*o,-.030),V(.080,.115,.084)*M,R,k=.04,**c)                                                    # glúteo que baja al muslo
    e.elip(q(.40,.004*o,.046),V(.034,.215,.036)*M,R,k=.016,**c)                                                    # recto femoral
    e.elip(q(.44,.050*o,.014),V(.032,.215,.048)*M,R,k=.016,**c); e.elip(q(.79,.034*o,.026),V(.020,.062,.026)*M,R,k=.014,**c)      # vasto externo hasta la rodilla
    e.elip(q(.72,-.034*o,.028),V(.029,.088,.031)*M,R,k=.013,**c)                                                   # vasto interno, en gota
    e.elip(q(.24,-.046*o,-.004),V(.040,.150,.050)*M,R,k=.020,**c)                                                  # aductores
    for s,l_ in((o,.20),(-o,.19)): e.elip(q(.52,.024*s,-.040-.004*fl),V(.034,l_,.036+.006*fl)*M,R,k=.016,**c)        # isquiotibiales
    for s in(-1,1): e.cono(q(.84,.030*s,-.030),q(1.02,.030*s,-.022),.013*m,.011*m,k=.016,**c)                        # tendones de la corva
  a2=A-K; R2=marco(a2,ax*-.25+f*.6+fT*.4*np.linalg.norm(f)); p=lambda t,x,z:K+a2*t+R2[0]*x*m+R2[2]*z*m; o2=1. if af is None or np.dot(R2[0],af)>=0 else -1.
  if fem:
    e.elip(K+R2[2]*.026*m,V(.031,.038,.026)*m,R2,k=.012,**c); e.cono(K,A,.044*m,.030*m,k=.02,**c); e.cono(p(.08,0,.022),p(.9,0,.012),.018*m,.013*m,k=.014,**c)
    for s in(-1,1): e.elip(p(.30,.024*s,-.032),V(.034,.125,.038)*M,R2,k=.010,**c); e.elip(p(.40,.032*s,.004),V(.022,.15,.024)*M,R2,k=.012,**c)
  else:
    kz=K*.75+(K+(u(R[2])+u(R2[2]))*.5*.034*m)*.25; e.elip(K+u(R[2]*.5+R2[2]*.7)*.026*m,V(.024,.036,.020)*m,marco(ax*.5+a2*.5 if fl<.6 else a2,R2[2]),k=.016,**c); e.elip(kz,V(.045,.044,.040)*m,R2,k=.03,**c)      # rótula y cóndilos
    e.cono(p(.05,0,.026),p(.17,0,.024),.012*m,.012*m,k=.012,**c)                                                    # tendón rotuliano
    e.cono(K,p(.40,0,-.004),.043*m,.041*m,k=.03,**c); e.cono(p(.38,0,-.004),A,.040*m,.027*m,k=.03,**c); e.cono(p(.12,-.008*o2,.026),p(.92,-.004*o2,.014),.014*m,.011*m,k=.016,**c)      # espinilla
    e.elip(p(.29,-.024*o2,-.030),V(.031,.125,.036)*M,R2,k=.013,**c); e.elip(p(.26,.024*o2,-.030),V(.029,.110,.035)*M,R2,k=.013,**c)      # gemelos: el interno baja más
    e.elip(p(.50,.0,-.020),V(.040,.150,.026)*M,R2,k=.018,**c); e.elip(p(.36,.028*o2,.010),V(.018,.160,.022)*M,R2,k=.014,**c)            # sóleo y tibial
  for s in(-1,1): e.elip(p(1.0-.02*(s==o2),.022*s,.0),V(.012,.017,.015)*m,R2,k=.012,**c)                                                    # maléolos
  e.cono(p(.60,0,-.028),p(1.02,0,-.030),.017*m,.011*m,k=.014,**c)                                                  # tendón de Aquiles
  if pie: globals()[pie](e,A,T,R2,m,matpie or mat,garra,dedos)
  return R,R2
def pie_desnudo(e,A,T,R2,m,mat,garra,dedos):
  g=e.grupo(); d=u(T-A-V(0,(T-A)[1],0)); y=V(0,1,0) if abs((T-A)[1])<.13 else u(np.cross(np.cross(d,T-A),T-A)); pu_=getattr(e,'pieup',None); y=y if pu_ is None else u(pu_); d=u(T-A-y*np.dot(T-A,y)); x=np.cross(y,d); R=np.array([x,y,d]); s=m**.5*1.05; h=-np.dot(T-A,y); q=lambda a,b,c:A+x*a*s+y*b+d*c*s; c=dict(mat=mat,g=g); b=-h
  e.elip(q(0,b+.030,-.045),V(.036,.034,.044)*s,R,k=.02,**c); e.cono(A,q(0,b+.045,.05),.036*s,.034*s,k=.03,**c); e.elip(q(0,b+.030,.06),V(.044,.030,.085)*s,R,k=.02,**c)
  for i in range(dedos):
    t=(i-(dedos-1)/2)*.098/dedos; r=.017*s*(4/dedos)**.5; z=.145-.010*abs(i-1.2); e.cono(q(t,b+.026,.10),q(t*1.25,b+.026,z),r,r*1.05,k=.010,**c); e.cono(q(t*1.25,b+.026,z),q(t*1.35,b+.015,z+.026),r,r*.85,k=.006,**c)
    if garra: e.cono(q(t*1.35,b+.020,z+.03),q(t*1.42,b+.006,z+.066),r*.6,.0014,garra,g,.0)
    if getattr(e,'anfibio',None):
      e.cono(q(t*1.35,b+.018,z+.02),q(t*1.95,b+.016,z+.075),r*.85,r*.80,k=.006,**c); e.elip(q(t*1.98,b+.017,z+.082),V(r*1.5,r*.95,r*1.35),R,k=.006,**c)
      if i: t2=t-.049/dedos; e.elip(q(t2*1.55,b+.014,z+.020),V(.030*s*(4/dedos),.0050,.055*s),R,k=.008,**c)
def bota(e,A,T,R2,m,mat,garra,dedos,suela='suela',cana=.17,cordon='cordon'):
  """Bota de pelea: caña, empeine, puntera, suela y cordones."""
  g=e.grupo(); pu_=getattr(e,'pieup',None); d=u(V(T[0]-A[0],0,T[2]-A[2])); up=V(0,1,0) if abs((T-A)[1])<.13 else u(A-T+d*.0); 
  if abs((T-A)[1])>=.13: d=u(T-A); up=u(np.cross(np.cross(d,V(0,1,0)),d))
  if pu_ is not None: up=u(pu_); d=u((T-A)-up*np.dot(T-A,up))
  x=np.cross(up,d); R=np.array([x,up,d]); h=-np.dot(T-A,up); s=m**.5*1.06; q=lambda a,b,c:A+x*a*s+up*b+d*c*s; c=dict(mat=mat,g=g); b=-h
  sh=-R2[1]; e.cono(A+sh*cana,A+sh*.02,.052*m,.045*m,k=.02,fold=.0035,fq=30,**c); e.elip(q(0,b+.045,-.035),V(.044,.046,.055)*s,R,k=.02,**c); e.cono(q(0,b+.075,.0),q(0,b+.048,.09),.046*s,.040*s,k=.03,fold=.002,fq=30,**c); e.elip(q(0,b+.038,.125),V(.049,.034,.062)*s,R,k=.02,**c)
  g2=e.grupo(); e.cil(q(0,b+.013,-.040),V(.049*s,.014,.062*s),R,suela,g2,k=.02,red=.006); e.cil(q(0,b+.013,.095),V(.057*s,.014,.100*s),R,suela,g2,k=.03,red=.006)
  if getattr(e,'sincordon',False): return
  g3=e.grupo()
  for i in range(0): t=(.15,.75)[i]; P=q(0,b+.082-.030*t+.036,.020+.075*t); e.cono(P-x*.030+up*-.004,P+x*.030+up*.004,.0088,.0088,cordon,g3,.0)
  for i in range(3): P=A+sh*(.035+.046*i)+R2[2]*.049*m; e.cono(P-R2[0]*.030,P+R2[0]*.030+sh*.010,.0088,.0088,cordon,g3,.0)
def torso(e,Pe,Ch,Rp,Rc,m,mat,cuello=None,cab=None,pecho=1.,panza=0.,ancho=1.,cu=1.,fem=False):
  """Pe pelvis, Ch centro del pecho; Rp/Rc columnas (lado, arriba, delante)."""
  g=e.grupo(); e.gt=g; c=dict(mat=mat,g=g); w=ancho; X,Y,Z=Rc.T; q=lambda x,y,z:Ch+X*x*w+Y*y+Z*z; RT=Rc.T; PT=Rp.T; ax,ay,az=Rp.T; r=lambda x,y,z:Pe+ax*x*w+ay*y+az*z
  e.elip(Ch+Y*(.02 if fem else 0),V((.138 if fem else .150)*w,.160 if fem else .185,.100 if fem else .112),RT,k=.03,**c); e.elip(Pe+ay*(-.02 if fem else .01),V((.180 if fem else .135)*w,.105,.116 if fem else .098),PT,k=.05 if fem else .03,**c); e.cono(Ch-Y*.08,Pe+ay*.06,.074 if fem else .105,.078 if fem else .100,k=.05 if fem else .04,**c)
  if panza: e.elip((Ch*.35+Pe*.65)+(Z+az)*.5*(.045+.03*panza),V(.150*w+.02*panza,.17,.105+.045*panza),RT,k=.04,**c)
  for s in(-1,1):
    if fem: e.elip(q(.075*s,.095,.066),V(.080,.050,.032),marco(Y+X*s*.15,Z+X*s*.4),k=.02,**c)
    else: e.elip(q(.072*s,.052,.078),V(.088*pecho,.064*pecho,.036*pecho),marco(Y+X*s*-.22+Z*-.12,Z+X*s*.42),k=.006,**c); e.elip(q(.082*s,.104,.062),V(.090*pecho,.040,.036),marco(Y+X*s*.15,Z+X*s*.40),k=.010,**c); e.elip(q(.140*s,.080,.040),V((.040 if fem else .050)*pecho,.050 if fem else .060,.040),marco(Y+X*s*.4,Z+X*s*.8),k=.016,**c)    # pectoral mayor
    e.cono(q(.018*s,.146,.070),q(.158*s,.162,.030),.0125,.0135,k=.014,**c)                                                                   # clavícula
    e.cono(q(.030*s,.235,-.030),q(.165*s,.150,-.018),.052*m,.040*m,k=.03,**c); e.elip(q(.112*s,.015,-.040),V(.048*m,.135,.062*m),marco(Y+X*s*.30,Z),k=.02,**c)   # trapecio y dorsal
    if fem: w=ancho*.84
    if fem: e.elip(q(.066*s,-.13,.030),V(.050*w,.13,.060),marco(Y+X*s*.18,Z),k=.03,**c)      # vientre liso, cintura en curva
    if panza<.6 and not fem:
      az_=.026 if fem else 0
      for i,(y,rr) in enumerate(((-.055,.034),(-.105,.032),(-.155,.031))): t=i/2.6; C_=q(.032*s,y,.098-.005*i-az_)*(1-t*.55)+r(.031*s,.29+y-.10,.094-az_)*(t*.55); e.elip(C_,V(.033,.0275,.0165)*V(w,1,1),RT,k=.005,**c)          # recto abdominal
      e.elip(r(.030*s,.045,.082-az_*.2),V(.032*w,.075,.024),PT,k=.010,**c)
      for i in range(4): e.elip(q((.118-az_*.9)*s,-.020-.038*i,.066-.008*i-az_*.6),V(.036,.0135,.018),marco(Y+X*s*.75,Z+X*s*.8),k=.007,**c)                 # serratos
      e.elip(q((.080 if fem else .098)*s,-.165,.030 if fem else .036),V((.026 if fem else .036)*w,.088,.052),marco(Y+X*s*.25,Z+X*s*.6),k=.012,**c)                                                     # oblicuo
  w=ancho
  if cuello is not None:
    N,H=map(np.float64,cuello); e.cono(q(0,.17,-.01),N,.078*cu,.066*cu,k=.04,**c); e.cono(N,H,.066*cu,.064*cu,k=.03,**c)
    for s in(-1,1): e.cono(q(.020*s,.165,.052),H+X*.052*s*cu-Z*.01,.018*cu,.022*cu,k=.012,**c)                                               # esternocleidomastoideo
  return g

def guante(e,W,H,R2,m,mat,lado,dedos,garra,frente,s=1.18):
  g=e.grupo(); e.gmano=g; d=u(np.float64(H)-W); up=np.float64(frente) if frente is not None else V(0,1,0); R=marco(d,up); x,y,z=R; q=lambda a,b,c:W+(y*a+x*b+z*c)*s; c=dict(mat=mat,g=g)
  e.cono(q(-.075,0,0),q(.0,0,0),.047*s,.043*s,k=.01,fold=.002,fq=30,**c); e.elip(q(.085,0,.012),V(.066,.080,.060)*s,R,k=.03,**c); e.elip(q(.110,0,-.018),V(.062,.050,.050)*s,R,k=.02,**c); e.cono(q(.035,.040*lado,-.022),q(.100,.034*lado,-.052),.027*s,.024*s,k=.007,**c); e.cono(q(.045,-.05,.066),q(.045,.05,.066),.004,.004,mat,g,k=.006,op=1)
  g2=e.grupo(); e.cil(q(-.045,0,0),V(.053,.020,.053)*s,R,'franja',g2,red=.012,fold=.0015,fq=30)
def pantalon(e,Pe,Rp,piernas,mat,largo=.8,r=(.115,.105),baja=.10,w=1.,fold=.009,vuelo=0.,cint=None,alto=.10,fq=20):
  """Tela sobre la cadera y cada pierna hasta `largo` del muslo (más de 1 = baja por la espinilla)."""
  g=e.grupo(); e.gpa=g; c=dict(mat=mat,g=g,fold=fold,fq=fq); ax,ay,az=Rp.T; e.elip(Pe-ay*.015,V(.158*w,.115,.120*w),Rp.T,k=.04,**c); e.cil(Pe+ay*(alto-.045),V(.144*w,.05,.110*w),Rp.T,k=.03,red=.02,**c)
  ob=[V(0,0,0)]*len(piernas)
  if vuelo>0 and hasattr(e,'off'):      # el bajo de la tela llega tarde a la pierna
    ob=[]
    for i in range(len(piernas)): fb=lambda f,i=i:(lambda L:[L[0]*.5+L[1]*.5,L[0]+(L[1]-L[0])*largo] if largo<=1 else [L[1],L[1]+(L[2]-L[1])*(largo-1)])((f.Ln,f.Lf)[i]); ob.append(e.off('bajo.%d'%i,fb(e.f_()),('fn',fb)))
  e.obajo=ob
  for (H,K,A),o_ in zip(piernas,ob):
    H,K,A=map(np.float64,(H,K,A)); fin=H+(K-H)*min(largo+(.10 if largo<=1 else 0),1)+(o_ if largo<=1 else 0); e.cono(H,fin,r[0],r[1]+vuelo+.25*float(np.linalg.norm(o_)),k=.05,**c)
    if largo>1: e.cono(K,K+(A-K)*(largo-1+.10)+o_,r[1]+vuelo,r[1]*.92+vuelo+.25*float(np.linalg.norm(o_)),k=.04,**c)
    # la tela también cubre el glúteo y la parte de atrás del muslo cuando la cadera se dobla
    m=getattr(e,'mlp',1.3); f_=-((A-K)-u(K-H)*np.dot(A-K,u(K-H))); R=marco(K-H,f_ if np.linalg.norm(f_)>.03 else az); at=-R[2]; mx=min(largo+.10,1); e.elip(H+(K-H)*.04+at*.028*m,V(.076*m+.015,.122,.082*m+.016),R,k=.04,**c); e.cono(H+at*.034*m,H+(K-H)*mx+at*.036*m,.068*m,.064*m,k=.04,**c)
  if getattr(e,'fem',False):
    for s in(-1,1): e.elip(Pe+ax*.074*s*e.anp-ay*.052-az*.058,V(.102,.108,.096),Rp.T,k=.04,**c)
  # dobladillo recto: la tela termina en un corte limpio y no en una bola
  for (H,K,A),o_ in zip(piernas,ob):
    H,K,A=map(np.float64,(H,K,A)); p,q_=(H,K) if largo<=1 else (K,A); fin=p+(q_-p)*(largo if largo<=1 else largo-1)+o_; d=u(q_-p); rr=(r[1] if largo<=1 else r[1]*.92)+vuelo; e.cil(fin+d*.150,V(rr*1.45,.150,rr*1.45),marco(d,V(0,0,1)),None,g,op=1,k=.004,red=.004,fold=fold*.35,fq=fq)
  if cint: g2=e.grupo(); e.gcin=g2; e.caja(Pe+ay*(alto+.30),V(.6,.30,.6),Rp.T,None,g,k=.002,op=1); e.cil(Pe+ay*alto,V(.153*w,.027,.119*w),Rp.T,cint,g2,red=.012,fold=.0012,fq=26)
  return g

def vendas(e,A,B,r1,r2,mat,n=7,fold=.0012,ang=.22):
  """La venda se pinta sobre la piel del miembro, vuelta por vuelta, así que sigue al músculo y nunca queda mordida."""
  A,B=np.float64(A),np.float64(B); d=u(B-A); L=np.linalg.norm(B-A); mi=getattr(e,'miem',None)
  if not mi:
    R=marco(d,V(0,.3,1)); g=e.grupo(); e.gv.append(g)
    for i in range(n): t=(i+.5)/n; r=r1+(r2-r1)*t; T=marco(d+R[2]*ang*(1 if i%2 else -.6)+R[0]*.12*(1 if i%3 else -1),R[2]); e.cil(A+(B-A)*t,V(r,L/n*.62,r),T,mat,g,k=.0,red=.003,fold=fold,fq=40)
    return
  M_=(A+B)/2; dis=lambda P:min(np.linalg.norm(M_-(P[i]+(P[i+1]-P[i])*np.clip(np.dot(M_-P[i],P[i+1]-P[i])/np.dot(P[i+1]-P[i],P[i+1]-P[i]),0,1))) for i in(1,2)); P,gs=min(mi,key=lambda q:dis(q[0])); e.gv.append(gs[0])
  S=np.cross(d,V(0,0,1)); S=S/np.linalg.norm(S) if np.linalg.norm(S)>.15 else V(1,0,0); T=marco(d+S*.10,V(0,0,1) if abs(d[2])<.9 else V(1,0,0))
  ra=max(r1,r2)*1.62; [e.cil((A+B)/2,V(ra,L/2,ra),T,mat,g,op=2,k=.0012,red=.002) for g in gs]
  # con el codo muy doblado la muñeca queda junto al brazo: solo se pinta lo que de verdad es antebrazo
  for g in gs:
    ba=next((int(p[3]) for p in e.p if p[1]==g and p[4]==0 and p[3]>=0),None)
    if ba is not None: e.vendado=getattr(e,'vendado',[])+[(g,e.info[mat],ba,np.float32([P[1],P[2]]),np.float32([P[0],P[1]]),.016 if len(gs)>1 else .030)]
  k=max(2,min(6,int(round(n*.62)))); fr=u(np.cross(S,d)); fr=fr if fr[2]>0 else -fr
  for i in range(1,k):
    C=A+(B-A)*i/k; ti=.26 if i%3 else -.20; r=.115; pt=[C+S*r*v+d*r*(ti*v-.10*(1-v*v))+fr*r*.6*max(0,1-v*v)**.5 for v in np.linspace(-1,1,33)]
    for g in gs: e.vueltas=getattr(e,'vueltas',[])+[(pt,[.0026,.0036,.0036,.0016],.0,(g,e.info[mat]))]
def anillo(e,C,d,r,h,mat,frente=(0,0,1),red=.006,rz=None,hueco=0.,**q):
  g=e.grupo(); R=marco(np.float64(d),np.float64(frente)); e.cil(C,V(r,h,rz or r),R,mat,g,red=red,**q)
  if hueco: e.cil(C,V(r-hueco,h*3,(rz or r)-hueco),R,mat,g,op=1,k=.003,red=.004)      # vivo de tela: aro, no tapa
def ojo(e,q,RT,s,a,p,r=.017,fuera=.004,iris='iris',ry=.95,pu=(.0046,.0056)):
  """a = lado (+1 cercano). La pupila mira al rival: al frente."""
  o=e.grupo(); x,y,z=p; r*=1.06; z+=.001; y-=.001; e.elip(q(x*a,y,z),V(r,r*ry,r)*s,RT,'ojo',o); k=r/.017; e.elip(q((x+fuera)*a,y-.001,z+.0128*k),V(.0098,.0106,.0062)*s*k,RT,iris,o,k=0); e.elip(q((x+fuera*1.35)*a,y-.001,z+.0171*k),V(*pu,.0036)*s*k*(1 if pu[0]>.003 else 1),RT,'pupila',o,k=0)
def saco(e,Pe,Ch,Rp,Rc,mat,ancho=1.,cuello='ribete',abierto=.05,cinta='cinta',falda=.16,panza=0.,fold=.008,colas=.30,sisa=True,cruz=True,m=1.,gr=1.,fem=False):
  """Chaqueta de artes marciales sin mangas, con solapas, cinta anudada y faldón."""
  g=e.grupo(); e.gs=g; w=ancho; X,Y,Z=Rc.T; ax,ay,az=Rp.T; RT,PT=Rc.T,Rp.T; q=lambda x,y,z:Ch+X*x*w+Y*y+Z*z; r=lambda x,y,z:Pe+ax*x*w+ay*y+az*z; c=dict(mat=mat,g=g,fold=fold,fq=17)
  e.elip(Ch-Y*.01+Z*.02*(gr-1)*5,V((.158 if fem else .178)*w,(.175 if fem else .205),(.124 if fem else .142)*gr),RT,k=.03,**c); (e.cono(Ch-Y*.06,Pe+ay*.06,(.096 if fem else .140)*w**.6,(.098 if fem else .132)*w**.6,k=.05,**c) if not (fem and getattr(e,'F',None)) else [e.elip(C_+R_[:,2]*.004,V(rx*w,.068,rz),R_.T,k=.045,**c) for t_,rx,rz in((.14,.154,.112),(.30,.122,.096),(.46,.100,.086),(.62,.104,.088),(.78,.122,.098)) for C_,R_ in(e.F(t_),)]); e.elip(Pe+ay*(.0 if fem else .03),V((.190 if fem else .160)*w,.11,.130*w),PT,k=.05,**c)
  if fem: busto(e,Ch,Rc,w,mat,g,z=.092*gr,r=.071,fold=fold*.5,fq=17)
  for s in(-1,1): e.cono(q(.05*s,.175,-.02),q(.165*s,.150,-.005),.060*m,.056*m,k=.03,**c)
  for s in(-1,1): e.cono(q(.105*s,.165,.015),q(.095*s,.070,.085*gr),.062*m,.066*m,k=.03,**c); e.cono(q(.105*s,.160,-.02),q(.095*s,.05,-.08),.062*m,.06*m,k=.03,**c)
  if panza: e.elip((Ch*.35+Pe*.65)+(Z+az)*.5*(.05+.03*panza),V(.165*w+.02*panza,.18,.12+.045*panza),RT,k=.05,**c)
  if abierto: e.elip(q(-.005,.09,.150),V(abierto,.165,.085),RT,mat,g,k=.01,op=1)
  if falda:
    for s,z in((-1,.5),(1,.5)): e.elip(r(.062*s,-falda*.55,.095*w),V(.085*w,falda,.020),marco(ay-az*.35+ax*s*-.12,az),mat,g,k=.02,fold=fold*1.1,fq=15)
    for s in(-1,1): e.elip(r(.125*s,-falda*.5,-.01),V(.030,falda*.95,.115*w),marco(ay-ax*s*.30,az),mat,g,k=.02,fold=fold*1.1,fq=15)
  if cuello:
    h=e.grupo()
    for s in((-1,1) if cruz else ()): 
      P=[q(.060*s,.215,-.04),q(.072*s,.200,.060),q(.058*s,.095,.140*gr),q(-.022*s,-.05,.150*gr+.03*panza),r(-.075*s,.10,.120+.05*panza)]
      banda(e,curva(P,16),.031,.010,Z,cuello,h)
  if cinta: nudo(e,Pe+ay*.085,Rp,cinta,w,panza,colas)
def nudo(e,C,Rp,mat,w,panza=0.,colas=.3,ex=1.):
  ax,ay,az=Rp.T; PT=Rp.T; g=e.grupo(); e.nudos=getattr(e,'nudos',[])+[(g,g+1,np.float64(C),mat)]; rz=(.142*w**.6+.03*panza)*ex; rx=.150*w*ex+.012*panza; e.cil(C,V(rx,.025,rz),PT,mat,g,red=.010,fold=.003,fq=30); g=e.grupo(); K_=C+az*(rz+.004)+ax*.02; e.elip(K_,V(.034,.026,.022),marco(ay+ax*.4,az),mat,g,k=.004,fold=.002,fq=40)
  for s,l,b in((-1,colas,.30),(1,colas*.86,-.12)):
    A=K_+ax*.012*s; B=A-V(0,1,0)*l*.5+ax*b*l*.5+az*.05; D=A-V(0,1,0)*l+ax*b*l*1.25+az*.03; e.colgantes=getattr(e,'colgantes',[])+[(g,[A,(A+B)/2,B,(B+D)/2,D],mat,az)]
def mangas(e,S,E,W,r1,r2,mat,largo=1.35,fold=.010,g=None):
  S,E,W=map(np.float64,(S,E,W)); g=e.grupo(); c=dict(mat=mat,g=g,fold=fold,fq=19); e.cono(S+(E-S)*.05,E if largo>1 else S+(E-S)*largo,r1,r2,k=.03,**c)
  o_=V(0,0,0)
  if hasattr(e,'off'): i=getattr(e,'nman',0); e.nman=i+1; fb=lambda f,i=i:(lambda A:[A[1],A[1]+(A[2]-A[1])*(largo-1)])((f.An,f.Af)[i]); o_=e.off('man.%d'%i,fb(e.f_()),('fn',fb))
  if largo>1: e.cono(E,E+(W-E)*(largo-1)+o_,r2,r2*1.02+.2*float(np.linalg.norm(o_)),k=.03,**c)

def banda(e,P,w,gr,nor,mat,g=None,k=.006,**q):
  """Tira plana (solapa, tirante, faja) que sigue una curva."""
  g=g or e.grupo(); P=[np.float64(p) for p in P]; n=len(P); ws=np.interp(np.linspace(0,1,n-1),np.linspace(0,1,len(w)),w) if hasattr(w,'__len__') else [w]*(n-1)
  for i in range(n-1): d=P[i+1]-P[i]; c=(P[i]+P[i+1])/2; nn=nor(c) if callable(nor) else nor; e.elip(c,V(ws[i],np.linalg.norm(d)*.85+.004,gr),marco(d,nn),mat,g,k=k,**q)
def plumas(e,A,B,n,l,w,mat,dir,nor,sep=1.,k=.0,cae=(0,-1,0),l2=None):
  """Hilera de plumas de A a B, cada una con su quilla."""
  A,B,D,N_=map(np.float64,(A,B,dir,nor))
  for i in range(n):
    t=i/max(1,n-1); g=e.grupo(); L=l+((l2 or l)-l)*t; p=A+(B-A)*t; d=u(D+np.float64(cae)*(.25+.35*t)); e.elip(p+d*L*.45+N_*.003*(i%2),V(w,L*.55,.007),marco(d,N_),mat,g); e.cono(p,p+d*L*.9,.0035,.0012,mat,g,k=.006)

def busto(e,Ch,Rc,w,mat,g,z=.118,r=.066,k=.035,y=.028,**q):
  """Pecho sujeto por la ropa de combate."""
  X,Y,Z=Rc.T
  for s in(-1,1): e.elip(Ch+X*.070*s*w+Y*y+Z*z,V(r*1.04,r*1.0,r*.80),marco(Y+X*s*-.10,Z+X*s*.30),mat,g,k=k,**q)
def top(e,f,mat,borde=None,bajo=-.075):
  """Top de compresión con tirantes anchos."""
  X,Y,Z=f.Rc.T; w=f.an; g=e.grupo(); q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z
  e.elip(f.Ch+Y*.015,V(.147*w,.168,.111),f.Rc.T,mat,g,k=.03,fold=.0018,fq=24); busto(e,f.Ch,f.Rc,w,mat,g,z=.080,r=.070,fold=.0018,fq=24)
  e.caja(q(0,bajo-.20,0),V(.5,.20,.5),f.Rc.T,mat,g,k=.006,op=1); e.elip(q(0,.215,.075),V(.090*w,.110,.10),f.Rc.T,mat,g,k=.012,op=1); e.elip(q(0,.24,-.02),V(.085*w,.10,.2),f.Rc.T,mat,g,k=.012,op=1)
  if 'piel' in e.info and borde:      # sisa limpia: un vivo de color y la piel que sigue, sin bordes rotos entre dos capas
    for s in(-1,1): e.elip(q(.215*s,.12,0),V(.075*w+.011,.179,.2),f.Rc.T,borde,g,k=.0006,op=2); e.elip(q(.215*s,.12,0),V(.075*w,.17,.2),f.Rc.T,'piel',g,k=.0006,op=2)
    e.hermanos=getattr(e,'hermanos',[])+[(f.gt,g)]
  else:
    for s in(-1,1): e.elip(q(.215*s,.12,0),V(.075*w,.17,.2),f.Rc.T,mat,g,k=.012,op=1)
  if borde: b=e.grupo(); e.cil(q(0,bajo+.004,.006),V(.130*w,.012,.103),f.Rc.T,borde,b,red=.006)
  return g
def gi_corto(e,f,mat,borde,bajo=-.052,m=.74):
  """Chaquetilla de taekwondo cortada bajo el pecho, cruzada en V y con el vivo del dan."""
  X,Y,Z=f.Rc.T; w=f.an; g=e.grupo(); e.gs=g; q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z; c=dict(mat=mat,g=g,fold=.0035,fq=19); RT=f.Rc.T
  e.elip(f.Ch+Y*.015,V(.150*w,.170,.114),RT,k=.03,**c); busto(e,f.Ch,f.Rc,w,mat,g,z=.084,r=.074,fold=.0028,fq=19)
  e.caja(q(0,bajo-.20,0),V(.5,.20,.5),RT,mat,g,k=.006,op=1)
  for s in(-1,1): e.cono(q(.050*s,.178,-.018),q(.158*s,.158,-.006),.064*m,.066*m,k=.03,**c); e.cono(q(.100*s,.165,.012),q(.092*s,.070,.080),.066*m,.070*m,k=.03,**c); e.cono(q(.100*s,.160,-.022),q(.092*s,.045,-.072),.066*m,.066*m,k=.03,**c)
  e.elip(q(0,.175,.110),V(.044*w,.120,.075),RT,mat,g,k=.010,op=1); e.elip(q(0,.255,-.01),V(.074*w,.085,.12),RT,mat,g,k=.012,op=1)
  b=e.grupo()
  for s in(-1,1): banda(e,curva([q(.066*s,.205,-.050),q(.076*s,.198,.045),q(.058*s,.120,.125),q(.012*s,.020,.160),q(-.040*s,bajo+.006,.128)],16),.019,.009,Z,borde,b)
  e.cil(q(0,bajo+.004,.010),V(.133*w,.013,.108),RT,borde,b,red=.006)
  return g
def tajo(e,g,C,dir,nor,L,w=.0045,mat='cicatriz',puntos=0,cur=.12,hondo=.06):
  """Corte de una sola línea que nace y muere en punta; con `puntos`, costura pareja."""
  w*=1.15 if g!=getattr(e,'gc',0) else .85; C=np.float64(C); R=marco(dir,nor); n=15; pt=lambda t:C+R[1]*L*t+R[0]*cur*L*(.25-t*t)*2
  for i in range(n): t=(i-(n-1)/2)/(n-1); e.elip(pt(t),V(w*max(.12,1-(2*abs(t))**2.2),L/n*1.1,hondo),marco(R[1]-R[0]*cur*4*t,nor),mat,g,op=2,k=.0012)
  for i in range(puntos): t=(i-(puntos-1)/2)/max(1,puntos-1)*.80; e.elip(pt(t),V(w*2.6,w*.34,hondo),marco(R[1]-R[0]*cur*4*t+R[0]*.10,nor),mat,g,op=2,k=.0008)
def mancha(e,g,C,r,nor,mat='sangre',k=.014,hondo=.05): r*=1.22; e.elip(C,V(r,r*1.1,hondo),marco(V(0,1,0),nor),mat,g,op=2,k=k)
def rasga(e,g,C,dir,nor,L,w=.012,mat=None):
  """Desgarrón: raja en punta con bordes irregulares y dos hilos que todavía aguantan."""
  C=np.float64(C); R=marco(dir,nor); n=9; q=np.random.default_rng(int(abs(C.sum())*1e4)%9999)
  for i in range(n): t=(i-(n-1)/2)/(n-1); e.elip(C+R[1]*L*t+R[0]*q.normal(0,w*.22)-np.float64(nor)*.012,V(w*1.5*max(.10,1-(2*abs(t))**1.7)*q.uniform(.75,1.2),L/n*.95,.062),marco(R[1]+R[0]*q.normal(0,.25),nor),mat,g,op=1,k=.0015)
