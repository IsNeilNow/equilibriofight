"""Prendas y objetos que vienen de las hojas originales y se habían perdido: corona y hombreras de hojas, muñequeras, sombrero tejido y bastón de dragón."""
import math,numpy as np
from anat import *
CAM=V(0,0,1)
def hoja(e,B,D,nor,L,w,mat,g,cae=.18,nervio=None):
  """Hoja en dos tramos: se dobla a media punta y lleva nervio pintado."""
  B=np.float64(B); D=u(np.float64(D)); nor=np.float64(nor); nor=u(nor-D*np.dot(nor,D)); D2=u(D-nor*0+V(0,-cae,0)); M=B+D*L*.46; T=M+D2*L*.54
  e.elip(B+D*L*.30,V(w,L*.36,.0045),marco(D,nor),mat,g,k=.006); e.elip(M+D2*L*.20,V(w*.86,L*.34,.0045),marco(D2,nor),mat,g,k=.006); e.cono(M+D2*L*.34,T,w*.40,w*.03,mat,g,k=.008)
  if nervio: e.elip(M-D*L*.10+nor*.003,V(max(.0022,w*.11),L*.42,.006),marco(D,nor),nervio,g,op=2,k=.0008)
def corona(e,q,R,s):
  """Corona de hojas con florecitas, por delante de las orejas."""
  X,Y,Z=R.T; r=np.random.default_rng(12); n=22; g=[e.grupo() for _ in range(3)]; o=q(0,0,0); at=e.grupo()
  P=[]
  for i in range(n+1): a=2*math.pi*i/n; ce=math.cos(a); P.append(q(.112*math.sin(a),.094+.010*ce-(.012 if ce<0 else 0),.118*ce-.020 if ce>0 else .128*ce-.020))
  e.tubo(P,[.0055*s]*2,'cuerda',at,k=.002)
  for i in range(n):
    a=2*math.pi*(i+.5)/n; B=(P[i]+P[i+1])/2; ra=u(X*math.sin(a)+Z*math.cos(a)); tg=u(X*math.cos(a)-Z*math.sin(a)); sg=1 if i%2 else -1
    for k,(up,L,w) in enumerate(((.95,.062,.0170),(.10,.052,.0150),(-.62,.050,.0145))):
      D=u(tg*sg*(.85-.25*k)+Y*up+ra*(.42+.10*k)); hoja(e,B+ra*.003*s,D,ra+Y*.25,L*s*(.88+.24*r.random()),w*s,('hoja','hoja2','hoja3')[(i+k)%3],g[(i+k)%3],.10,'nervio')
  for a in(.62,1.02,-.55): 
    C=q(.112*math.sin(a),.100+.010*math.cos(a),.118*math.cos(a)-.020)+u(X*math.sin(a)+Z*math.cos(a)+Y*.2)*.020*s; ra=u(X*math.sin(a)+Z*math.cos(a)+Y*.3); t1=u(np.cross(ra,Y)); t2=np.cross(ra,t1); f=e.grupo()
    for k in range(5): t=2*math.pi*k/5; d=t1*math.cos(t)+t2*math.sin(t); e.elip(C+d*.0125*s,V(.0085,.0120,.0045)*s,marco(d,ra),'flor',f,k=.001)
    e.elip(C+ra*.004*s,V(.0062,.0062,.0062)*s,np.eye(3),'centro',e.grupo())
def hombrera(e,S,E,m,lado,X):
  """Capa de hojas sobre el hombro: tres hileras que caen sobre el brazo."""
  S,E=np.float64(S),np.float64(E); d=u(E-S); L=np.linalg.norm(E-S); ar=u(V(0,1,0)*.95+np.float64(X)*lado*.35+V(0,0,.30)); ar=ar-d*np.dot(ar,d); ar=u(ar) if np.linalg.norm(ar)>.2 else u(np.cross(d,CAM)); la=np.cross(d,ar); r0=.066*m+.026
  for f,(t,n,Lh,ab) in enumerate(((.46,6,.105,.98),(.27,7,.105,1.10),(.08,6,.100,1.05))):
    g=e.grupo()
    for i in range(n):
      an=(-1+2*i/(n-1))*ab*1.15; ra=u(ar*math.cos(an)+la*math.sin(an)); B=S+d*L*(t-.17)+ra*(r0*(1.0 if f else .96)-.004*f+.012*f); D=u(d*.92+ra*(.24+.05*f)+la*math.sin(an)*.20); hoja(e,B,D,ra,Lh*(1+.10*((i*7+f)%3-1)),.0310,('hoja','hoja2','hoja3')[(i+f*2)%3],g,.04,'nervio')
def munequera(e,A,B,r1,r2,mat,borde):
  """Banda de tela con dos vivos: abraza la muñeca sin apretar la mano."""
  A,B=np.float64(A),np.float64(B); d=u(B-A); g=e.grupo(); e.cono(A,B,r1,r2,mat,g,k=.004); e.gmu=getattr(e,'gmu',[])+[g]
  for P,r in((A,r1),(B,r2)): R=marco(d,CAM); e.cil(P,V(r+.003,.0068,r+.003),R,borde,g,k=.001,red=.004)
  return g
def pinta_tramo(e,A,B,r1,r2,mat):
  """Como las vendas, pero de una sola pieza: brazal pintado sobre el miembro, sin vueltas."""
  n0=len(getattr(e,'vueltas',[])); g0=e.g; vendas(e,A,B,r1,r2,mat,2)
  if hasattr(e,'vueltas'): e.vueltas=e.vueltas[:n0]
def sombrero(e,q,R,s):
  """Sombrero cónico tejido: una sola copa, ala con canto y punta roja."""
  X,Y,Z=R.T; h=e.grupo(); T=marco(Y-Z*.10+X*.04,Z); C=q(0,.136,-.020); up=T[1]; e.gsom=h; e.som=(C,up,T[2]); H=.172*s; c=dict(mat='paja',g=h)
  e.copa(C+up*H*.5,.268*s,H*.5,.016*s,T,k=.0,red=.004*s,**c); e.copa(C+up*H*.36,.226*s,H*.34,.052*s,T,k=.030*s,red=.004*s,**c)      # un poco panzón, como paja tensada
  e.copa(C-up*.012*s,.246*s,.016*s,.236*s,T,None,h,op=1,k=.001)      # el ala queda hueca por debajo
  e.cil(C+up*.001*s,V(.272*s,.0070*s,.272*s),T,'canto',e.grupo(),red=.004*s); e.cil(C-up*.004*s,V(.255*s,.013*s,.255*s),T,None,op=1,k=.001)
  k=e.grupo(); e.copa(C+up*(H-.004*s),.034*s,.020*s,.013*s,T,'cinta_r',k,k=.0,red=.004*s); e.elip(C+up*(H+.018*s),V(.0125,.015,.0125)*s,T,'cinta_r',k,k=.004)
def baston_dragon(e,A,d,cam=CAM):
  """Remate tallado: cuello con escamas, hocico abierto, cuernos y melena."""
  A,d=np.float64(A),u(np.float64(d)); T=A+d*.40; side=np.cross(d,cam); side=u(side) if np.linalg.norm(side)>.2 else V(1,0,0); f=u(side*(1 if side[0]>0 else -1)*.96+d*.10+cam*.12); w=u(np.cross(f,d)); g=e.grupo(); c=dict(mat='madera2',g=g)
  P=[T-d*.02,T+d*.045-f*.012,T+d*.085+f*.004]; e.tubo(curva(P,8),[.024,.027,.030],'madera2',g,k=.008); H=T+d*.112+f*.018
  e.elip(H,V(.030,.030,.040),np.array([w,d,f]),k=.012,**c); e.cono(H+f*.020+d*.004,H+f*.078+d*.004,.024,.017,k=.010,**c); e.elip(H+f*.080+d*.012,V(.018,.012,.014),np.array([w,d,f]),k=.006,**c)      # hocico con nariz levantada
  j=e.grupo(); e.cono(H+f*.010-d*.024,H+f*.066-d*.036,.017,.010,'madera2',j,k=.004); b=e.grupo(); e.cono(H+f*.022-d*.012,H+f*.066-d*.018,.013,.009,'boca',b)
  for sg in(-1,1):
    k=e.grupo(); e.tubo(curva([H+d*.020-f*.004+w*.014*sg,H+d*.056-f*.030+w*.022*sg,H+d*.070-f*.070+w*.026*sg],7),[.0095,.0075,.0012],'cuerno',k,k=.002); e.elip(H+f*.026+d*.014+w*.021*sg,V(.0060,.0060,.0060),np.eye(3),'brasa',e.grupo()); e.cono(H+f*.060-d*.004+w*.010*sg,H+f*.060-d*.024+w*.010*sg,.0042,.0008,'diente',e.grupo())
  m=e.grupo()
  for i in range(6): t=i/5; B=H-f*.022+d*(.022-.090*t); e.cono(B,B-f*(.052-.010*t)+d*(.030-.052*t),.0150,.0012,'madera2',m,k=.003)
  from anat import anillo
  anillo(e,A+d*.385,d,.0265,.010,'metal'); anillo(e,A+d*.300,d,.0225,.030,'cinta')
