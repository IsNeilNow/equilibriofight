"""Lo que hay debajo de la piel: esqueleto completo y órganos, colgados de las mismas articulaciones que el cuerpo."""
from anat import *; import figuras as F
MAT=dict(hemo=((26,14,156),dict(brillo=.9)),grieta=((30,22,30),dict(brillo=0.)),hueso=((160,196,212),dict(brillo=.3)),diente=((206,230,238),dict(brillo=.6)),cartilago=((190,200,206),dict(brillo=.4)),disco=((150,150,196),dict(brillo=.3)),negrop=((40,34,38),{}),
 pulmon=((132,126,206),dict(brillo=.45)),corazon=((40,30,158),dict(brillo=.9)),arteria=((34,26,190),dict(brillo=.6)),vena=((150,74,54),dict(brillo=.6)),higado=((36,34,104),dict(brillo=.8)),estomago=((120,150,216),dict(brillo=.6)),intestino=((126,138,222),dict(brillo=.7)),colon=((96,104,186),dict(brillo=.6)),rinon=((44,36,120),dict(brillo=.8)),bazo=((78,36,96),dict(brillo=.7)),vejiga=((110,190,220),dict(brillo=.6)),traquea=((190,204,220),dict(brillo=.4)),cerebro=((150,156,220),dict(brillo=.6)),ojo=((206,222,230),dict(brillo=.9)),iris=((20,110,190),dict(brillo=.9)),carne=((60,44,158),dict(brillo=.6)),sangre=((24,16,132),dict(brillo=.7,linea=0)),lengua=((96,84,190),dict(brillo=.6)),pico=((62,58,60),dict(brillo=.9)),branquia=((96,40,150),dict(brillo=.3)))
def curvas(f):
  """Curva de la columna para figuras que no la traen."""
  if hasattr(f,'F'): return f
  X,Y,Z=f.Rc.T; ay,az=f.Rp[:,1],f.Rp[:,2]; f.L=L=np.linalg.norm(f.Ch-f.Pe); p0,p1,p2,p3=f.Pe,f.Pe+ay*L*.38,f.Ch-Y*L*.38,f.Ch
  def F_(t): c=p0*(1-t)**3+3*p1*t*(1-t)**2+3*p2*t*t*(1-t)+p3*t**3; y=u(3*(p1-p0)*(1-t)**2+6*(p2-p1)*t*(1-t)+3*(p3-p2)*t*t); x=f.Rp[:,0]*(1-t)+f.Rc[:,0]*t; z=u(np.cross(x,y)); z=z if np.dot(z,Z+az)>0 else -z; x=np.cross(y,z); x=x if np.dot(x,X)>0 else -x; return c,np.array([x,y,z]).T
  f.F=F_; return f
ROTO=False
def _astillas(e,P,d,r,g,sem,n=5):
  q=np.random.default_rng(sem); x=marco(d,V(0,0,1))
  for i in range(n): a=6.283*i/n+q.uniform(-.3,.3); o=x[0]*math.cos(a)*r*.62+x[2]*math.sin(a)*r*.62; e.cono(P+o-u(d)*r*.4,P+o*.9+u(d)*r*q.uniform(.9,2.6),r*.42,r*.04,'hueso',g,k=.002)
def _quebrado(e,A,B,r,ra,rb,ref,mat):
  """Fractura desplazada: las dos mitades se montan, con astillas, médula y sangre."""
  sem=int(r*1e5+ra*3e4)%9973; q=np.random.default_rng(sem); d=u(B-A); L=np.linalg.norm(B-A); lado=u(np.cross(d,V(0,0,1))+1e-6)*q.choice([-1,1]); t=q.uniform(.42,.58); m=A+(B-A)*t; de=r*q.uniform(2.2,3.0); R=marco(B-A,ref)
  M1=m+lado*de*.55+d*L*.035; M2=m-lado*de*.75-d*L*.02
  g=e.grupo(); c=dict(mat=mat,g=g); e.elip(A,V(ra,ra,ra),R,k=.010,**c); e.cono(A,M1,r*1.12,r*.95,k=.006,**c); _astillas(e,M1,M1-A,r,g,sem)
  g2=e.grupo(); c=dict(mat=mat,g=g2); e.cono(M2,B,r*.95,r*1.10,k=.006,**c); [e.elip(B+R[0]*rb*.52*s-R[1]*rb*.1,V(rb*.62,rb*.78,rb*.86),R,k=.010,**c) for s in(-1,1)]; _astillas(e,M2,M2-B,r,g2,sem+1)
  for i in range(3): P_=m+lado*q.uniform(-2.6,2.6)*r+d*q.uniform(-.10,.10)*L+V(0,0,r*1.2); h=u(q.normal(0,1,3)); e.cono(P_,P_+h*r*q.uniform(.9,1.8),r*.34,r*.06,'hueso',e.grupo())
  gs=e.grupo(); [e.elip(m+V(q.uniform(-1,1)*r*2.2,-i*r*1.5,r*1.1),V(1,1.3,.8)*r*q.uniform(.35,.75),R,'hemo',gs,k=.006) for i in range(4)]
  return R
def _costilla(e,P,rr,i,a):
  if not ROTO or (i*7+(a>0)*3)%5 in(1,4): e.tubo(P,rr,'hueso',e.grupo()); return
  n=len(P); c=int(n*(.42+.05*((i*3)%4))); g=e.grupo(); o=V(.004*a,-.012-.004*(i%3),.010); e.tubo(P[:c],rr[:3],'hueso',g); _astillas(e,P[c-1],P[c-1]-P[c-2],.0072,g,i*11+c,3); g=e.grupo(); Q=[p_+o*(1-j/(n-c)) for j,p_ in enumerate(P[c+1:])]; e.tubo(Q,rr[2:],'hueso',g); _astillas(e,Q[0],Q[0]-Q[1],.0066,g,i*13+c,3); e.elip(P[c]+V(0,-.010,.006),V(.010,.015,.008),np.eye(3),'hemo',e.grupo())
def heridas(e,g0,f,s):
  """Órganos castigados: se amoratan, se abren y sangran; el cráneo queda hundido con grietas en estrella."""
  I=e.info; ORG=[m for m in('pulmon','corazon','higado','estomago','intestino','colon','rinon','bazo','vejiga') if m in I]; ids={I[m] for m in ORG}
  for m in ORG: c=e.mats[I[m]]['col']; e.mats[I[m]]['col']=tuple(int(a*.56+b*.44) for a,b in zip(c,(44,24,104)))
  q=np.random.default_rng(7); por={}
  for p in list(e.p):
    if p[1]>=g0 and p[4]==0 and p[3] in ids: por.setdefault(int(p[1]),[]).append(p)
  gs=e.grupo()
  for g,L in por.items():
    for j in range(min(3,1+len(L)//5)):
      p=L[q.integers(len(L))]; C_=np.float64(p[26:29]); r=float(max(.010,min(max(p[14:17]) if p[0]==1 else max(p[14:16]),.05))); T=C_+V(q.uniform(-.4,.4)*r,q.uniform(-.4,.4)*r,r*.8); d=u(V(q.uniform(-1,1),q.uniform(-1,1),0)); M=marco(d,V(0,0,1))
      e.elip(T,V(r*.16,r*.62,r*.7),M,'grieta',g,op=1,k=.002); e.elip(T,V(r*.40,r*.86,r*.9),M,'hemo',g,op=2,k=.006); [e.elip(T-V(0,r*k_,0),V(.0055,.012,.0055)*(1+r*8)*(1.6-k_*.6),np.eye(3),'hemo',gs,k=.006) for k_ in(.8,1.3)]
  if CR.get(f.n):
    c=CR[f.n]; X,Y,Z=f.Rh.T; Q=f.H+(Y*(c['cy']+c['c'][1]*.45)+Z*.05+X*c['c'][0]*.55)*s; gc=min(int(p[1]) for p in e.p if p[3]==I['hueso']); e.elip(Q,V(.020,.016,.020)*s,f.Rh.T,'grieta',gc,op=1,k=.004); e.elip(Q,V(.030,.026,.030)*s,f.Rh.T,'hemo',gc,op=2,k=.010)
    for i in range(7):
      a=.9*i; P_=Q
      for k in range(3): a+=q.uniform(-.7,.7); N_=P_+(X*math.cos(a)*.35+Z*math.cos(a)*.6+Y*math.sin(a))*.024*s; e.cono(P_,N_,.0032*s*(1-k*.25),.0022*s*(1-k*.25),'grieta',gc,op=2,k=.001); P_=N_
def largo(e,A,B,r,ra,rb,ref=V(0,0,1),mat='hueso',doble=False):
  """Hueso largo: caña con ligera curva y dos extremos con cóndilos."""
  if ROTO: return _quebrado(e,np.float64(A),np.float64(B),r,ra,rb,ref,mat)
  g=e.grupo(); A,B=np.float64(A),np.float64(B); R=marco(B-A,ref); m=(A+B)/2+R[2]*r*.6; c=dict(mat=mat,g=g); e.cono(A,m,r*1.12,r*.88,k=.006,**c); e.cono(m,B,r*.88,r*1.10,k=.006,**c)
  for s in(-1,1): e.elip(B+R[0]*rb*.52*s-R[1]*rb*.1,V(rb*.62,rb*.78,rb*.86),R,k=.010,**c)
  if doble: [e.elip(A+R[0]*ra*.5*s,V(ra*.62,ra*.7,ra*.8),R,k=.010,**c) for s in(-1,1)]
  else: e.elip(A,V(ra,ra,ra),R,k=.010,**c)
  return R
CR=dict(  # cráneo, hocico (inicio, fin, radios), órbita, mandíbula, colmillo
 perro=dict(c=(.074,.066,.092),cy=.024,h=((0,-.014,.055),(0,-.034,.182),.044,.031),o=(.046,.028,.074,.0225),mj=(.056,-.040,.004,-.094,.170),col=.034,cresta=1),
 oso=dict(c=(.086,.076,.098),cy=.026,h=((0,-.016,.060),(0,-.038,.176),.050,.036),o=(.048,.026,.080,.019),mj=(.066,-.046,.0,-.112,.160),col=.038,cresta=1),
 panda=dict(c=(.092,.080,.094),cy=.022,h=((0,-.018,.060),(0,-.040,.148),.050,.037),o=(.048,.024,.080,.019),mj=(.070,-.050,.0,-.098,.134),col=.024,cresta=1),
 tigre=dict(c=(.082,.072,.092),cy=.026,h=((0,-.004,.058),(0,-.026,.150),.045,.036),o=(.048,.024,.078,.024),mj=(.062,-.046,.0,-.116,.140),col=.050,cresta=1),
 gato=dict(c=(.078,.074,.084),cy=.022,h=((0,-.012,.060),(0,-.032,.120),.036,.026),o=(.043,.020,.072,.0290),mj=(.050,-.042,.004,-.078,.104),col=.022,cresta=0),
 caballo=dict(c=(.058,.062,.078),cy=.034,h=((0,.012,.045),(0,-.082,.236),.047,.029),o=(.050,.030,.066,.0225),mj=(.046,-.040,.0,-.122,.212),col=.0,cresta=0),
 mono=dict(c=(.082,.082,.090),cy=.032,h=((0,-.030,.050),(0,-.058,.112),.044,.036),o=(.034,.016,.080,.0205),mj=(.058,-.044,.004,-.104,.092),col=.030,cresta=0),
 cuervo=dict(c=(.066,.066,.082),cy=.022,h=((0,.018,.055),(0,.016,.110),.036,.032),o=(.046,.028,.054,.0255),mj=None,col=0,cresta=0),
 ajolote=dict(c=(.094,.058,.088),cy=.016,h=((0,-.026,.045),(0,-.044,.110),.066,.050),o=(.055,.018,.070,.0235),mj=(.070,-.048,.0,-.080,.098),col=0,cresta=0),
 rana=dict(c=(.108,.050,.092),cy=.006,h=((0,-.006,.040),(0,-.016,.112),.078,.058),o=(.074,.052,.044,.0330),mj=(.104,-.040,.0,-.070,.104),col=.018,cresta=0),
 pulpo=None)
def craneo(e,n,H,Rh,s):
  C=CR[n]; X,Y,Z=Rh.T; RT=Rh.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; e.q=q
  if C is None:      # el pulpo no tiene cráneo: sólo pico
    g=e.grupo(); e.tubo(curva([q(0,-.040,.060),q(0,-.050,.090),q(0,-.070,.098)],8),[.022*s,.014*s,.002*s],'pico',g); g=e.grupo(); e.tubo(curva([q(0,-.075,.055),q(0,-.080,.080),q(0,-.066,.092)],8),[.018*s,.012*s,.002*s],'pico',g); return
  g=e.grupo(); c=dict(mat='hueso',g=g); z=lambda *r:V(*r)*s; a0,a1,r0,r1=C['h']; e.elip(q(0,C['cy'],-.010),z(*C['c']),RT,k=.02,**c); e.cono(q(*a0),q(*a1),r0*s,r1*s,k=.02,**c)
  if C['cresta']: e.tubo(curva([q(0,C['cy']+C['c'][1]*.95,.03),q(0,C['cy']+C['c'][1]*1.10,-.03),q(0,C['cy']+C['c'][1]*.55,-.095)],8),[.007*s,.011*s,.008*s],'hueso',g,k=.012)
  ox,oy,oz,or_=C['o']
  for a in(-1,1):
    e.elip(q(ox*a,oy+or_*.95,oz-.002),z(or_*1.3,.010,.018),marco(Y+X*a*-.3,Z),k=.010,**c); e.tubo(curva([q((ox+.004)*a,oy-or_*1.05,oz),q((C['c'][0]+.012)*a,oy-.030,oz-.045),q((C['c'][0]*.92)*a,oy-.030,-.020)],8),[.011*s,.0085*s,.010*s],'hueso',g,k=.008)      # ceja y arco cigomático
  for a in(-1,1):
    e.elip(q((ox+.006)*a,oy,oz+.014),z(or_,or_*.92,or_*1.7),marco(Y,Z+X*a*.55),'negrop',g,k=.004,op=1); e.elip(q((C['c'][0]+.002)*a,oy-.008,oz-.050),z(.020,.022,.030),RT,'negrop',g,k=.006,op=1)
    ng=q(r1*.34*a,a1[1]+r1*.55,a1[2]+r1*.72); e.elip(ng,z(r1*.30,r1*.42,r1*.6),RT,'negrop',g,k=.003,op=1)
  d=e.grupo()
  if n=='cuervo':
    P=curva([q(0,.024,.090),q(0,.026,.150),q(0,.006,.212),q(0,-.045,.250)],14); e.tubo(P,[.032*s,.026*s,.017*s,.002*s],'pico',d); m=e.grupo(); [e.tubo(curva([q(.050*a,-.024,.010),q(.030*a,-.040,.090),q(0,-.052,.200)],10),[.012*s,.013*s,.003*s],'pico' ,m) for a in(-1,1)]; return
  jx,jy,jz,by,bz=C['mj']; m=e.grupo()
  for a in(-1,1):
    e.tubo(curva([q(jx*a,jy+.030,jz-.004),q(jx*a,jy-.030,jz),q(jx*.80*a,by+.004,jz+.045),q(r1*.62*a,by,bz)],12),[.013*s,.019*s,.017*s,.013*s],'hueso',m,k=.012)
    n_=6; L=bz-jz-.045
    for i in range(n_): t=i/(n_-1); zt=a1[2]*.98-(a1[2]-.075)*t*.80; xr=(r1*.72+(r0-r1)*t*.75)*a; yt=a1[1]+(a0[1]-a1[1])*t*.75-(r1+(r0-r1)*t)*.70; e.cono(q(xr,yt,zt),q(xr,yt-.017,zt),.0062*s,.0030*s,'diente',d); zb=bz-.004-L*t*.80; xb=(r1*.62+(jx*.80-r1*.62)*t*.75)*a; e.cono(q(xb,by+.008,zb),q(xb,by+.026,zb),.0056*s,.0028*s,'diente',d)
    if C['col']: xr=r1*.80*a; yt=a1[1]-r1*.60; e.cono(q(xr,yt,a1[2]+r1*.30),q(xr,yt-C['col'],a1[2]+r1*.42),.0088*s,.0012*s,'diente',d); e.cono(q(r1*.60*a,by+.006,bz+.006),q(r1*.66*a,by+.006+C['col']*.85,bz+.004),.0080*s,.0012*s,'diente',d)
    for i in range(3): x=(.0045+.0082*i)*a; e.cono(q(x,a1[1]-r1*.72,a1[2]+r1*.62-.0012*i*i),q(x,a1[1]-r1*.72-.014,a1[2]+r1*.64-.0012*i*i),.0045*s,.0036*s,'diente',d); e.cono(q(x,by+.008,bz+.012),q(x,by+.022,bz+.013),.0042*s,.0034*s,'diente',d)
def esqueleto(e,f,n,s,cola=None,sin=(),torso=True):
  curvas(f); X,Y,Z=f.Rc.T; w=f.an; q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z; b=.9+.12*(f.m-1)
  if 'cabeza' not in sin: craneo(e,n,f.H,f.Rh,s)
  # cuello y columna
  def vert(C,R,r,esp=.032,al=.014):
    g=e.grupo(); y,z,x=R[:,1],R[:,2],R[:,0]; e.cil(C,V(r,al,r*.82),R.T,'hueso',g,red=.004,k=.004); e.cono(C-z*r*.7,C-z*(r+esp)-y*.012,r*.34,.0045,'hueso',g,k=.006); [e.cono(C-z*r*.5,C+x*(r+.018)*a-z*r*.7,r*.30,.004,'hueso',g,k=.006) for a in(-1,1)]; e.cil(C-y*(al+.003),V(r*.92,.004,r*.76),R.T,'disco',e.grupo(),red=.002)
  if torso:
    for i in range(7): t=(i+.4)/7; C,R=f.F(t*.92); vert(C-R[:,2]*.055,R,.0235-.004*t,.030,f.L*.92/7*.36)
    for i in range(8): y=-.045+.031*i; vert(q(0,y,-.074-.010*math.sin(i/7*3.14)),f.Rc,.0190-.0006*i,.036,.0108)
    top_=q(0,.205,-.055); P=curva([top_,f.N1-Z*.030,f.H-f.Rh[:,1]*.050*s-f.Rh[:,2]*.055*s],9)
    for i in range(1,len(P)-1): d=u(P[i+1]-P[i-1]); R=np.array([np.cross(d,Z),d,Z-d*np.dot(Z,d)]); R[2]=u(R[2]); R[0]=np.cross(R[1],R[2]); vert(P[i],R.T,.0170,.020,.0100)
    # costillas: once pares que cuelgan de la espalda y vuelven al esternón
    for i in range(10):
      t=i/9; y=.165-.030*i; an=.079*w*(.52+.95*math.sin(.35+t*1.75))/1.15; an*=1-.045*max(0,i-4); pr=.100*(.60+.55*math.sin(.4+t*1.7)); cae=.030+.055*t
      for a in(-1,1):
        fl=i>7; fin=[q(.020*a,y-cae*.55+.010,.100+.012*t)] if i<6 else [q((.030+.012*(i-6))*a,y-cae*1.05+.012*(i-6),.094-.014*(i-6))]
        P=[q(.016*a,y+.012,-.076),q(an/w*.62*a,y+.010,-.085),q(an/w*1.03*a,y-cae*.35,-.030),q(an/w*1.00*a,y-cae*.80,.040),q(an/w*.62*a,y-cae,.086+.010*t)]+([] if fl else fin); _costilla(e,curva(P,22),[.0072,.0080,.0080,.0072,.0062],i,a)
        if not fl and i<8: e.cono(P[-2]*.35+P[-1]*.65,P[-1] if i<6 else q(.024*a,-.012-.006*i,.108),.0066,.0060,'cartilago',e.grupo())
    g=e.grupo(); e.elip(q(0,.128,.098),V(.026,.034,.009),marco(Y-Z*.12,Z),'hueso',g,k=.01); e.elip(q(0,.050,.112),V(.019,.070,.008),marco(Y-Z*.08,Z),'hueso',g,k=.01); e.cono(q(0,-.015,.116),q(0,-.050,.114),.009,.003,'cartilago',g,k=.006)
    # pelvis
    R=f.Rp; ax,ay,az=R.T; g=e.grupo(); r=lambda x,y,z:f.Pe+ax*x*w+ay*y+az*z; e.elip(r(0,.028,-.060),V(.036,.056,.020),marco(ay+az*.35,az),'hueso',g,k=.012)
    for a in(-1,1):
      e.elip(r(.066*a,.048,-.022),V(.052,.062,.013),marco(ay+ax*a*.45,az*.75-ax*a*.75),'hueso',g,k=.014); e.tubo(curva([r(.030*a,.085,-.060),r(.082*a,.108,-.020),r(.104*a,.070,.036)],10),[.010,.012,.010],'hueso',g,k=.008); e.cono(r(.086*a,.040,.010),r(.080*a,-.045,.0),.022,.026,'hueso',g,k=.016); e.cono(r(.078*a,-.040,.012),r(.010*a,-.052,.062),.013,.013,'hueso',g,k=.010); e.tubo(curva([r(.074*a,-.050,-.012),r(.056*a,-.108,-.016),r(.020*a,-.082,.040),r(.008*a,-.058,.060)],10),[.015,.016,.011,.011],'hueso',g,k=.008)
  for nn,A,a in(('gan',f.An,1),('gaf',f.Af,-1)):
    if torso: S=A[0]; g=e.grupo(); e.tubo(curva([q(.020*a,.150,.092),q(.085*a,.158,.056),S*.75+q(.14*a,.17,-.01)*.25+Y*.012],10),[.0110,.0085,.0105],'hueso',g); sc=e.grupo(); T=marco(Y+X*a*.22,Z+X*a*.4); C=q(.092*a,.065,-.098); e.elip(C,V(.046*w**.5,.082,.0065),T,'hueso',sc,k=.008); e.cono(C+Y*.040-X*.035*a,S+Y*.022-Z*.012,.0085,.0125,'hueso',sc,k=.010); e.elip(S-X*a*.026-Z*.010,V(.016,.024,.020),T,'hueso',sc,k=.010)
    if nn in sin: continue
    S,E,W_,Hd=A; R=largo(e,S,E,.0155*b,.0270*b,.0230*b,W_-E); d=W_-E; R2=marco(d,S-E); x=R2[0]; largo(e,E+x*.010+R2[1]*.012,W_+x*.013,.0098*b,.0125*b,.0140*b,R2[2]); g=e.grupo(); e.cono(E-x*.010-R2[1]*.010+R2[2]*.004,W_-x*.011-R2[1]*.010,.0125*b,.0076*b,'hueso',g); e.elip(E-R2[1]*.012+R2[2]*.010*0-marco(E-S,d)[2]*.012,V(.014,.018,.015)*b,R2,'hueso',g,k=.010)
    # mano
    dd=u(Hd-W_); up=V(0,1,0) if abs(dd[1])<.75 else V(0,0,1)*1.; RM=marco(dd,up); xh,yh,zh=RM; p=lambda a_,b_,c_:W_+yh*a_*1.15+xh*b_*1.15+zh*c_*1.15
    for i in range(6): e.elip(p(.010+.014*(i//3),(i%3-1)*.015,.0),V(.0095,.0085,.0090),RM,'hueso',e.grupo())
    for i in range(4):
      bb=(i-1.5)*.0185; g=e.grupo(); e.cono(p(.034,bb*.75,.003),p(.080,bb,.008),.0062,.0068,'hueso',g); e.elip(p(.082,bb,.008),V(.0085,.0085,.0085),RM,'hueso',g,k=.004); g=e.grupo(); e.cono(p(.090,bb,.004),p(.100,bb,-.026),.0060,.0054,'hueso',g); g=e.grupo(); e.cono(p(.095,bb,-.034),p(.066,bb,-.044),.0052,.0040,'hueso',g)
    g=e.grupo(); e.cono(p(.022,.030*a,-.008),p(.056,.036*a,-.030),.0070,.0064,'hueso',g); g=e.grupo(); e.cono(p(.062,.034*a,-.036),p(.080,.010*a,-.050),.0060,.0046,'hueso',g)
  for nn,L,up in(('gln',f.Ln,getattr(f,'un',V(0,1,0))),('glf',f.Lf,getattr(f,'uf',V(0,1,0)))):
    if nn in sin: continue
    H,K,A,T=L; a=1 if nn=='gln' else -1; ax=f.Rp[:,0]; fw=f.Rp[:,2]; sh=A-K; R=marco(K-H,-(sh)+fw*.2); g=e.grupo(); cab=H-ax*a*.018+f.Rp[:,1]*.010; tr=H+ax*a*.022; e.elip(cab,V(.0245,.0245,.0245)*b,R,'hueso',g,k=.006); e.cono(cab,tr,.015*b,.018*b,'hueso',g,k=.010); e.elip(tr,V(.019,.026,.021)*b,R,'hueso',g,k=.010); m=(tr+K)/2+R[2]*.014; ROTO and _quebrado(e,tr,K,.0165*b,.020*b,.020*b,R[2],'hueso'); ROTO or e.cono(tr,m,.0180*b,.0145*b,'hueso',g,k=.008); ROTO or e.cono(m,K,.0145*b,.0180*b,'hueso',g,k=.008); [e.elip(K+R[0]*.0175*sg-R[1]*.004-R[2]*.006,V(.0185,.025,.029)*b,R,'hueso',g,k=.008) for sg in(-1,1)]
    R2=marco(sh,K-H+R[2]*1.2); ro=u(u(K-H)-u(sh)+R[2]*.9); e.elip(K+ro*.040*b,V(.0185,.022,.011)*b,marco(R2[1]+R[1],ro),'hueso',e.grupo()); g=e.grupo(); K2=K+u(sh)*.030; e.elip(K2,V(.037,.013,.027)*b,R2,'hueso',g,k=.010); (_quebrado(e,K2,A,.0155*b,.017*b,.0125*b,R2[2],'hueso') if ROTO else e.cono(K2,A,.0190*b,.0115*b,'hueso',g,k=.014)); e.elip(A+R2[0]*-.012*a,V(.014,.020,.016)*b,R2,'hueso',g,k=.008); g=e.grupo(); ROTO or e.cono(K2+R2[0]*.036*a*b-R2[2]*.012+u(sh)*.022,A+R2[0]*.026*a+u(sh)*.012,.0078*b,.0092*b,'hueso',g)
    dT=u(T-A-up*np.dot(T-A,up)); x=np.cross(up,dT); hh=-np.dot(T-A,up); p=lambda x_,y_,z_:A+x*x_+up*(y_-hh)+dT*z_; RF=np.array([x,up,dT]); g=e.grupo(); e.elip(p(0,.034,-.050),V(.021,.024,.034),RF,'hueso',g); e.elip(p(0,.058,.002),V(.021,.018,.028),RF,'hueso',e.grupo())
    for i in range(3): e.elip(p((i-1)*.020,.050,.046),V(.0115,.0120,.017),RF,'hueso',e.grupo())
    for i in range(5): xx=(i-2)*.0150; zf=.122-.006*abs(i-1.5)+.0; g=e.grupo(); e.cono(p(xx*.9,.044,.066),p(xx*1.25,.020,zf),.0066,.0070,'hueso',g); e.elip(p(xx*1.25,.019,zf+.002),V(.0085,.0085,.0085),RF,'hueso',g,k=.004); e.cono(p(xx*1.28,.017,zf+.014),p(xx*1.34,.012,zf+.034),.0060,.0046,'hueso',e.grupo())
  if cola is not None:
    P=[np.float64(p) for p in cola]; m=len(P)
    for i in range(m-1): t=i/m; d=u(P[i+1]-P[i]); R=marco(d,V(0,1,.2)); g=e.grupo(); e.cono(P[i]+(P[i+1]-P[i])*.10,P[i+1]-(P[i+1]-P[i])*.10,.0125*(1-.6*t),.0110*(1-.6*t),'hueso',g); t<.6 and e.cono(P[i]*.5+P[i+1]*.5,P[i]*.5+P[i+1]*.5+R[2]*.022*(1-t),.0055,.0025,'hueso',g,k=.004)
def organos(e,f,n,s,sin=(),torso=True):
  curvas(f); X,Y,Z=f.Rc.T; w=f.an; q=lambda x,y,z:f.Ch+X*x*w+Y*y+Z*z; RT=f.Rc.T; h=np.random.default_rng(1)
  if 'cabeza' not in sin:
    C=CR[n] or dict(c=(.10,.10,.115),cy=.070,o=(.054,.015,.080,.020)); qh=lambda x,y,z:f.H+(f.Rh[:,0]*x+f.Rh[:,1]*y+f.Rh[:,2]*z)*s; RH=f.Rh.T
    for a in(-1,1): e.elip(qh(C['c'][0]*.42*a,C['cy']+.006,-.014),V(C['c'][0]*.50,C['c'][1]*.78,C['c'][2]*.80)*s,RH,'cerebro',e.grupo(),fold=.0085,fq=52)
    e.elip(qh(0,C['cy']-C['c'][1]*.60,-.055),V(.030,.022,.026)*s,RH,'cerebro',e.grupo(),fold=.004,fq=90)
    for a in(-1,1): o=e.grupo(); ox,oy,oz,r=C['o']; e.elip(qh(ox*a,oy,oz+.010),V(r,r,r)*.86*s,RH,'ojo',o); e.elip(qh((ox+.003)*a,oy,oz+.010+r*.62),V(r*.46,r*.46,r*.30)*s,RH,'iris',o,k=0); e.elip(qh((ox+.004)*a,oy,oz+.010+r*.80),V(r*.2,r*.2,r*.16)*s,RH,'negrop',o,k=0); e.tubo(curva([qh(ox*a,oy,oz),qh(ox*.5*a,oy,.03),qh(.012*a,oy-.01,-.01)],7),[.005*s,.004*s],'vena',e.grupo())
  if not torso: return
  A=f.N1*.3+f.N2*.7+f.Rh[:,2]*.03; P=curva([A,f.N1+Z*.016,q(0,.135,.012)],12); e.tubo(P,[.0150]*2,'traquea',e.grupo()); [e.cil(P[i],V(.0170,.0032,.0170),marco(P[min(i+1,len(P)-1)]-P[i-1],Z),'cartilago',e.grupo(),red=.002) for i in range(1,len(P))]
  for a in(-1,1):
    e.tubo(curva([q(0,.135,.012),q(.030*a,.095,.004),q(.055*a,.050,.0)],7),[.012,.008],'traquea',e.grupo()); g=e.grupo(); T=marco(Y+X*a*.10,Z)
    e.elip(q(.068*a,.075,.006),V(.045*w**.5,.075,.062),T,'pulmon',g,k=.012,fold=.0025,fq=40); g=e.grupo(); e.elip(q(.076*a,-.018,.010),V(.054*w**.5,.075,.078),T,'pulmon',g,k=.012,fold=.0025,fq=40)
  # corazón con grandes vasos
  g=e.grupo(); c=q(-.012,.018,.062); T=marco(-Y+X*-.55+Z*.25,Z); e.elip(c,V(.036,.050,.034),T,'corazon',g,k=.012); e.elip(c+Y*.026+X*.016,V(.026,.026,.025),T,'corazon',g,k=.012); g=e.grupo(); e.tubo(curva([c+Y*.030,c+Y*.080+X*.006,c+Y*.094-X*.022-Z*.02,c+Y*.050-X*.026-Z*.075,f.F(.8)[0]-f.F(.8)[1][:,2]*.020,f.F(.3)[0]-f.F(.3)[1][:,2]*.018],22),[.0135,.0135,.012,.0115,.0105,.0095],'arteria',g); e.tubo(curva([c+Y*.026+X*.026,c+Y*.10+X*.030,q(.022,.175,.02)],9),[.0115,.010],'vena',e.grupo()); e.tubo(curva([c+X*.012+Y*.02,c+Y*.060-X*.012+Z*.012,c+Y*.055-X*.050],8),[.010,.008],'vena',e.grupo()); [e.tubo(curva([c+Y*.020+Z*.034+X*.02*a,c-Y*.004+Z*.037+X*.004*a,c-Y*.034+Z*.028-X*.012],7),[.0035,.0016],'arteria' if a>0 else 'vena',e.grupo(),k=0) for a in(-1,1)]
  D=lambda t,x,z:f.F(t)[0]+f.F(t)[1][:,0]*x*w+f.F(t)[1][:,2]*z; B=lambda t:f.F(t)[1].T; pz=.02*max(0,w-1.2)
  g=e.grupo(); R=B(.74); e.elip(D(.78,.046,.036+pz),V(.076*w**.5,.044,.058),marco(R[1]+R[0]*.30,R[2]),'higado',g,k=.02); e.elip(D(.80,-.030,.052+pz),V(.052,.026,.036),marco(R[1]+R[0]*.45,R[2]),'higado',g,k=.02); e.elip(D(.66,.060,.066+pz),V(.012,.022,.012),R,'vejiga',e.grupo())
  g=e.grupo(); e.tubo(curva([D(.86,-.012,.020),D(.78,-.060,.040+pz),D(.62,-.062,.052+pz),D(.55,-.018,.062+pz),D(.56,.020,.056+pz)],14),[.013,.036,.034,.023,.013],'estomago',g,k=.012); e.elip(D(.72,-.096,-.005),V(.018,.036,.026),marco(R[1]+R[0]*.4,R[2]),'bazo',e.grupo())
  for a in(-1,1): e.elip(D(.58,.056*a,-.034),V(.020,.038,.020),marco(B(.58)[1]+B(.58)[0]*a*.25,B(.58)[2]),'rinon',e.grupo(),k=0)
  # colon que enmarca y yeyuno en asas
  P=[D(.06,.070,.045),D(.24,.080,.050),D(.44,.074,.056+pz),D(.49,.030,.074+pz),D(.46,-.030,.076+pz),D(.46,-.074,.054+pz),D(.22,-.080,.046),D(.05,-.060,.040),D(-.02,-.010,.02)]; Q=curva(P,46); [e.elip(p,V(.0185,.0175,.0185),np.eye(3),'colon',e.g if i else e.grupo(),k=.005) for i,p in enumerate(Q[::1])]
  P=[]; fil=5
  for i in range(fil):
    t=.39-.092*i; xs=np.linspace(-.050,.050,4)*(1 if i%2 else -1); P+=[D(t+.012*math.sin(j*2.4+i),x,.070+pz+.014*math.sin(j*1.9+i*1.3)) for j,x in enumerate(xs)]
  e.tubo(curva(P,120),[.0148]*2,'intestino',e.grupo(),k=.002); P=[p-f.F(.2)[1][:,2]*.030+f.F(.2)[1][:,1]*.014 for p in P]; e.tubo(curva(P,90),[.0148]*2,'intestino',e.grupo(),k=.002); e.elip(D(-.10,0,.050),V(.026,.024,.022),B(0),'vejiga',e.grupo())
  # arterias a brazos y piernas
  for A_,a in((f.An,1),(f.Af,-1)):
    k='gan' if a>0 else 'gaf'
    if k in sin: continue
    e.tubo(curva([q(.02*a,.150,.03),A_[0]+Z*.012-Y*.01,(A_[0]+A_[1])/2+Z*.018,A_[1]+Z*.014,(A_[1]+A_[2])/2+Z*.012,A_[2]],24),[.0068,.0050,.0032],'arteria',e.grupo()); e.tubo(curva([q(.03*a,.165,.02),A_[0]-Y*.022,(A_[0]+A_[1])/2+Z*.012+X*.010*a,A_[1]+X*.012,A_[2]+X*.006],20),[.0064,.0045,.0030],'vena',e.grupo())
  for L,k in((f.Ln,'gln'),(f.Lf,'glf')):
    if k in sin: continue
    v=f.Rp[:,2]; e.tubo(curva([D(.05,0,-.01),L[0]+v*.026,(L[0]+L[1])/2+v*.030,L[1]-v*.028,(L[1]+L[2])/2-v*.020,L[2]+v*.02],26),[.0078,.0056,.0034],'arteria',e.grupo()); e.tubo(curva([D(.06,.01,-.012),L[0]+v*.014,(L[0]+L[1])/2+v*.016,L[1]-v*.036,L[2]-v*.012],22),[.0074,.0052,.0034],'vena',e.grupo())
def nuevo(): 
  e=Esc()
  for k,(c,p) in MAT.items(): e.mat(k,c,**p)
  e.flujo={}; return e

FINO=tuple(k for k in MAT if k not in('carne','sangre'))
def une(e,e2):
  """Mete el interior dentro del cuerpo, conservando materiales y grupos."""
  mp={}
  for k,i in e2.info.items():
    if k not in e.info: m=e2.mats[i]; e.info[k]=len(e.mats); e.mats.append(m)
    mp[i]=e.info[k]
  o=e.g+5
  for p in e2.p: q=list(p); q[1]+=o; q[3]=mp[q[3]] if q[3]>=0 else -1; e.p.append(q)
  e.g=o+e2.g; return e
def interior(e,f,n,s,cola=None,sin=(),torso=True,org=True):
  x=nuevo(); esqueleto(x,f,n,s,cola,sin,torso); org and organos(x,f,n,s,sin,torso); return une(e,x)
def salpica(im,X,Y,ang,ab,n,L,sem=1,r=9):
  """Sangre en tinta: gotas alargadas en la dirección del golpe."""
  import cv2; q=np.random.default_rng(sem); H,W=im.shape[:2]; m=np.zeros((H,W),np.uint8)
  for i in range(n):
    a=math.radians(ang+q.normal(0,ab)); d=abs(q.normal(0,.5))*L; x,y=X+math.cos(a)*d,Y-math.sin(a)*d+(d/L)**2*L*.18; R=r*(1.15-min(1,d/L))*q.uniform(.35,1.3)+1.2; cv2.ellipse(m,(int(x*8),int(y*8)),(int(R*8*(1+d/L*1.6)),int(R*8*.72)),-math.degrees(a)+d/L*20,0,360,255,-1,cv2.LINE_AA,3)
  a=cv2.GaussianBlur(m,(0,0),1.1).astype(np.float32)/255; a=np.clip((a-.45)/.12,0,1); d=cv2.dilate(a,np.ones((4,4))); br=np.clip((np.roll(np.roll(a,3,0),3,1)-a)*-1,0,1); o=np.zeros((H,W,4),np.float32); o[...,:3]=np.float32([.085,.06,.07])*(1-a[...,None])+(np.float32([.09,.06,.56])+br[...,None]*np.float32([.18,.16,.26]))*a[...,None]; o[...,3]=d; return o
