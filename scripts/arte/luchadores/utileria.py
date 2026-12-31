"""Utilería y público de los escenarios, esculpidos y entintados con el mismo motor que los luchadores."""
import sys,os,math,json,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta,exporta as X,vivos as Vv,coreo as K; from anat import *; from repertorio import Z,K as K_
SAL=X.SAL+'/fondos'; os.makedirs(SAL,exist_ok=True); I3=np.eye(3); PX=150
M=dict(piedra=((120,140,150),dict(brillo=.1)),musgo=((60,120,80),dict(fur=.8,linea=0)),madera=((52,88,132),dict(brillo=.15)),madera2=((34,58,96),dict(brillo=.15)),laton=((60,150,205),dict(brillo=.9)),hierro=((92,86,84),dict(brillo=.8)),rojo=((36,28,170),dict(brillo=.35)),azul=((140,62,24),dict(brillo=.35)),blanco=((196,212,220),dict(brillo=.2)),verde=((60,120,60),dict(brillo=.3)),cuero=((40,58,100),dict(brillo=.5)),soga=((120,164,190),{}),hueso=((168,204,220),dict(brillo=.35)),negro=((48,42,44),dict(brillo=.3)),luz=((150,230,255),dict(brillo=.2,linea=0)),papel=((150,206,232),dict(brillo=.05)),coral=((110,90,220),dict(brillo=.3)),oro=((50,160,214),dict(brillo=1.)),sangre=((24,16,128),dict(brillo=.7,linea=0)),pasto=((50,110,120),dict(fur=1.,linea=0)),arcilla=((60,96,176),dict(brillo=.3)),ojo=((90,240,255),dict(brillo=1.)),boca=((30,20,60),{}),rosa=((170,90,220),dict(brillo=.3)))
def N():
  e=Esc()
  for k,(c,p) in M.items(): e.mat(k,c,**p)
  e.flujo={}; return e
def viga(e,a,b,w,d,mat,g=None,fold=.004): a,b=np.float64(a),np.float64(b); L=np.linalg.norm(b-a); e.caja((a+b)/2,V(w,L/2,d),marco(b-a,V(.25,.05,1)),mat,g or e.grupo(),red=.008,fold=fold,fq=26)
R45=giro(62).T
def poste(e,col='rojo'):      # esquina de ring
  g=e.grupo(); e.cil(V(0,.80,0),V(.085,.80,.085),I3,'hierro',g,red=.02); e.cil(V(0,1.62,0),V(.10,.03,.10),I3,'laton',e.grupo(),red=.01); e.elip(V(0,1.70,0),V(.07,.06,.07),I3,'laton',e.grupo())
  for y in(.55,.90,1.25): c=e.grupo(); e.caja(V(.02,y,.10),V(.13,.10,.07),R45,col,c,red=.045,fold=.004,fq=24); e.tubo(curva([V(.09,y,.05),V(.34,y-.012,-.10),V(.75,y-.02,-.30)],8),[.026]*2,'blanco' if y!=.90 else col,e.grupo()); e.tubo(curva([V(-.09,y,.05),V(-.34,y-.012,-.06),V(-.75,y-.02,-.16)],8),[.026]*2,'blanco' if y!=.90 else col,e.grupo())
  b=e.grupo(); e.cil(V(.42,.16,.20),V(.15,.16,.15),I3,'hierro',b,red=.02,fold=.004,fq=20); e.elip(V(.42,.34,.20),V(.13,.05,.13),I3,'blanco',e.grupo(),fold=.012,fq=20); e.elip(V(.50,.31,.32),V(.06,.10,.02),I3,'blanco',e.grupo(),fold=.012,fq=20)
def costal(e):
  g=e.grupo(); e.cil(V(0,1.05,0),V(.21,.52,.21),I3,'cuero',g,red=.06,fold=.006,fq=14); [e.cil(V(0,y,0),V(.216,.035,.216),I3,'negro',e.grupo(),red=.01,fold=.002,fq=30) for y in(.78,1.12,1.42)]; [e.tubo([V(math.cos(a)*.17,1.57,math.sin(a)*.17),V(0,1.95,0)],[.011]*2,'hierro',e.grupo()) for a in(.3,2.4,4.5)]; e.tubo([V(0,1.95,0),V(0,2.7,0)],[.014]*2,'hierro',e.grupo())
  for i,(x,y) in enumerate(((.06,1.22),(-.05,1.0),(.10,.92))): e.elip(V(x,y,.20),V(.05,.04,.05),I3,'sangre',g,op=2,k=.02)
def leon(e):
  g=e.grupo(); e.caja(V(0,.16,0),V(.38,.16,.27),R45,'piedra',g,red=.02,fold=.008,fq=14); b=e.grupo(); e.elip(V(-.04,.56,-.02),V(.20,.26,.18),I3,'piedra',b,k=.06,fold=.006,fq=18); e.elip(V(.08,.78,.08),V(.19,.17,.18),I3,'piedra',b,k=.05,fold=.006,fq=18); c=V(.13,1.0,.14); e.elip(c,V(.17,.16,.16),I3,'piedra',b,k=.04); e.elip(c+V(.09,-.04,.10),V(.10,.075,.09),I3,'piedra',b,k=.03)
  for i in range(13): a=i/13*6.28; p=c+V(-.05+math.cos(a)*.17,math.sin(a)*.17,-.02-.03*math.sin(a*2)); e.elip(p,V(.055,.055,.055),I3,'piedra',b,k=.012); e.elip(p+V(.02,0,.03),V(.02,.02,.03),I3,'piedra',b,op=1,k=.008)
  for s in(-1,1): e.elip(c+V(.10+.05*s,.04,.13-.03*s),V(.03,.028,.02),I3,'negro',e.grupo()); e.cono(V(.16+.12*s,.66,.18-.06*s),V(.20+.12*s,.34,.20-.06*s),.075,.07,'piedra',b,k=.04); e.elip(V(.23+.12*s,.33,.25-.06*s),V(.075,.045,.085),I3,'piedra',b,k=.02)
  e.elip(c+V(.12,-.085,.15),V(.06,.022,.05),I3,'boca',e.grupo()); e.elip(V(-.10,.80,.02),V(.10,.03,.10),I3,'musgo',e.grupo(),fold=.02,fq=20); e.elip(V(.2,.32,.24),V(.16,.02,.05),I3,'musgo',e.grupo(),fold=.02,fq=20)
def barriles(e):
  for x,y,z,r,h in((0,.34,0,.24,.34),(.46,.30,-.06,.22,.30),(.20,.96,-.04,.21,.28)):
    g=e.grupo(); [e.cil(V(x,y+h*t,z),V(r*(1-.20*t*t),h*.13,r*(1-.20*t*t)),I3,'madera',g,k=.03,red=.01,fold=.004,fq=40) for t in np.linspace(-.92,.92,9)]; [e.cil(V(x,y+h*t,z),V(r*(1.02-.20*t*t),.018,r*(1.02-.20*t*t)),I3,'hierro',e.grupo(),red=.006) for t in(-.7,-.25,.25,.7)]
  c=e.grupo(); e.caja(V(-.48,.22,.06),V(.22,.22,.22),giro(70).T,'madera2',c,red=.01,fold=.005,fq=26); [viga(e,V(-.70,y,.20),V(-.30,y,.31),.03,.012,'madera') for y in(.06,.38)]
def linterna(e,k=1.):
  g=e.grupo(); e.cil(V(0,.07,0),V(.25,.07,.25),I3,'piedra',g,red=.02,fold=.006,fq=16); e.cil(V(0,.52,0),V(.09,.42,.09),I3,'piedra',g,k=.05,red=.02,fold=.006,fq=16); e.caja(V(0,.96,0),V(.21,.04,.21),R45,'piedra',e.grupo(),red=.015); e.caja(V(0,1.13,0),V(.15,.13,.15),R45,'piedra',e.grupo(),red=.01); e.caja(V(.07,1.13,.12),V(.075,.085,.05),R45,'luz',e.grupo(),red=.01); e.caja(V(-.10,1.13,.10),V(.05,.085,.075),R45,'luz',e.grupo(),red=.01)
  h=e.grupo(); [e.caja(V(0,1.29+.055*i,0),V(.31-.085*i,.034,.31-.085*i),R45,'piedra',h,k=.03,red=.02) for i in range(4)]; e.elip(V(0,1.53,0),V(.045,.065,.045),I3,'piedra',e.grupo()); e.elip(V(-.08,1.36,.10),V(.14,.03,.10),I3,'musgo',e.grupo(),fold=.02,fq=20)
def tambores(e):
  for x,z,h,r in((0,0,1.0,.19),(.44,.04,.82,.16),(-.40,.06,.70,.15)):
    g=e.grupo(); n=9; [e.cil(V(x,h*(t+.5)/n,z),V(r*(.72+.42*math.sin(math.pi*(.18+.70*(t+.5)/n))),h/n*.62,r*(.72+.42*math.sin(math.pi*(.18+.70*(t+.5)/n)))),I3,'madera',g,k=.03,red=.01,fold=.004,fq=36) for t in range(n)]; e.cil(V(x,h+.012,z),V(r*1.0,.022,r*1.0),I3,'hueso',e.grupo(),red=.012); [e.tubo([V(x+math.cos(a)*r*1.02,h-.02,z+math.sin(a)*r*1.02),V(x+math.cos(a+.25)*r*1.12,h*.62,z+math.sin(a+.25)*r*1.12)],[.009]*2,'soga',e.grupo()) for a in np.linspace(-.2,3.3,8)]; e.cil(V(x,h*.62,z),V(r*1.13,.014,r*1.13),I3,'hierro',e.grupo(),red=.005)
def columna(e):
  g=e.grupo(); e.caja(V(0,.08,0),V(.36,.08,.36),R45,'blanco',g,red=.015,fold=.006,fq=14); e.cil(V(0,.20,0),V(.31,.05,.31),I3,'blanco',e.grupo(),red=.03); c=e.grupo(); e.cil(V(0,.80,0),V(.25,.58,.25),I3,'blanco',c,red=.01); [e.cono(V(math.cos(a)*.262,.2,math.sin(a)*.262),V(math.cos(a)*.262,1.6,math.sin(a)*.262),.030,.030,'blanco',c,k=.012,op=1) for a in np.linspace(0,6.283,15)[:-1]]; e.caja(V(.10,1.52,0),V(.5,.20,.5),marco(V(.45,1,.1),V(0,0,1)),'piedra',c,op=1,k=.01,red=.01,fold=.05,fq=9)
  for x,y,z,r in((.52,.13,.16,.15),(-.50,.10,.12,.11),(.74,.07,.24,.08)): e.elip(V(x,y,z),V(r*1.2,r,r),marco(V(.3,1,.2),V(0,0,1)),'blanco',e.grupo(),fold=.05,fq=9)
  e.tubo(curva([V(-.26,.2,.12),V(-.20,.6,.20),V(-.08,.9,.27),V(.06,1.2,.26)],10),[.014,.006],'verde',e.grupo()); [e.elip(V(-.24+.06*i,.3+.17*i,.17+.02*i),V(.045,.03,.012),marco(V(.6,1,0),V(0,0,1)),'verde',e.grupo()) for i in range(6)]
def totem(e):
  viga(e,V(0,0,0),V(0,1.75,0),.06,.06,'madera2'); viga(e,V(-.32,1.42,0),V(.32,1.46,0),.035,.035,'madera'); import interior as I_; f=N(); I_.craneo; x=I_.nuevo(); I_.craneo(x,'caballo',V(.02,1.78,.07),giro(48,-12),1.5); I_.une(e,x)
  for s,l in((-1,.62),(1,.52)): b=e.grupo(); [e.elip(V(.28*s+.02*math.sin(i*1.3)*s,1.38-.085*i,.03+.015*i),V(.10-.006*i,.062,.012),marco(V(.1*s,1,.1),V(0,0,1)),'rojo' if s<0 else 'azul',b,k=.03,fold=.008,fq=14) for i in range(int(l/.085))]
  [e.cono(V(.05*i,1.40,.06),V(.05*i+.01,1.16-.03*abs(i),.10),.012,.003,'hueso',e.grupo()) for i in(-3,-2,-1,1,2,3)]; [e.elip(V(x,.06,z),V(.13,.09,.11),I3,'piedra',e.grupo(),fold=.02,fq=10) for x,z in((-.16,.10),(.14,.14),(.0,.2),(.26,.02))]
def idolo(e):
  g=e.grupo(); e.caja(V(0,.14,0),V(.32,.14,.26),R45,'piedra',g,red=.03,fold=.01,fq=12); b=e.grupo(); e.elip(V(0,.58,0),V(.25,.34,.22),I3,'piedra',b,k=.05,fold=.01,fq=14); c=V(.03,1.08,.05); e.elip(c,V(.25,.24,.23),I3,'piedra',b,k=.05,fold=.008,fq=14)
  for s in(-1,1): p=c+V(.06+.10*s,.05,.20-.05*s); e.elip(p,V(.065,.055,.05),I3,'piedra',b,k=.02); e.elip(p+V(.02,0,.035),V(.035,.028,.025),I3,'ojo',e.grupo()); e.cono(c+V(.10*s-.02,.20,.0),c+V(.17*s-.03,.40,-.02),.07,.012,'piedra',b,k=.03); e.cono(V(.24*s,.70,.06),V(.12*s+.06,.42,.24),.065,.055,'piedra',b,k=.03); [e.cono(c+V(.06+.035*s*i,-.09,.215-.01*i*i),c+V(.06+.035*s*i,-.145-.02*(i==2),.225-.01*i*i),.016,.003,'hueso',e.grupo()) for i in(1,2)]
  e.elip(c+V(.07,-.09,.17),V(.11,.035,.07),I3,'boca',e.grupo()); [e.elip(V(x,y,z),V(r,.03,r*.8),I3,'musgo',e.grupo(),fold=.02,fq=20) for x,y,z,r in((-.14,1.28,.02,.12),(.14,.30,.2,.14),(-.18,.74,.12,.08))]; [e.tubo(curva([V(-.42+.05*i,0,.1),V(-.44+.06*i,.22,.12),V(-.50+.09*i,.38+.03*(i%3),.10)],6),[.010,.002],'verde',e.grupo()) for i in range(7)]; [e.tubo(curva([V(.40+.04*i,0,.1),V(.42+.05*i,.2,.12),V(.40+.09*i,.34+.03*(i%2),.10)],6),[.010,.002],'verde',e.grupo()) for i in range(6)]
def ancla(e):
  g=e.grupo(); D=u(V(.34,1,.05)); O=V(-.12,.12,0); e.cono(O,O+D*1.35,.050,.042,'hierro',g); R=marco(D,V(0,0,1)); P=[O+D*(.34-.36*math.cos(t))+R[0]*.46*math.sin(t) for t in np.linspace(-1.75,1.75,15)]; e.tubo(P,[.026,.060,.026],'hierro',g,k=.02); [e.elip(P[i],V(.10,.13,.035),marco(P[i]-P[j],V(0,0,1)),'hierro',g,k=.02) for i,j in((0,2),(-1,-3))]; e.cono(O+D*1.12-R[0]*.28,O+D*1.12+R[0]*.28,.032,.032,'madera',e.grupo()); T=O+D*1.44; e.tubo([T+R[0]*math.cos(t)*.09+D*math.sin(t)*.09 for t in np.linspace(0,6.28,14)],[.018]*2,'hierro',e.grupo(),k=0)
  s=e.grupo(); e.tubo(curva([T,T+V(.10,-.35,.12),V(.42,.62,.18),V(.30,.22,.24),V(.56,.05,.28),V(.92,.04,.20)],30),[.022]*2,'soga',s,fold=.003,fq=60)
def cofre(e):
  c=e.grupo(); T=giro(66).T; e.caja(V(0,.20,0),V(.24,.20,.38),T,'madera',c,red=.02,fold=.006,fq=20); t=e.grupo(); e.cil(V(0,.46,-.12),V(.22,.37,.20),marco(T[2],V(0,1,-.5)),'madera2',t,red=.02,fold=.006,fq=20); [e.caja(V(0,.20,0)+T[2]*z,V(.25,.21,.03),T,'laton',e.grupo(),red=.01) for z in(-.24,.24)]; o=e.grupo(); r=np.random.default_rng(3); [e.cil(V(r.uniform(-.22,.24),.40+r.uniform(0,.07),r.uniform(-.02,.16)),V(.045,.010,.045),marco(V(r.normal(0,.5),1,r.normal(0,.5)),V(0,0,1)),'oro',e.grupo(),red=.004) for _ in range(20)]
  [e.tubo(curva([V(.55+.02*i,0,.0),V(.55+.08*(i-1),.25,.05),V(.52+.17*(i-1),.52+.06*(i%2),.02)],8),[.04,.022,.018],'coral',e.grupo(),k=.02) for i in range(4)]; [e.tubo(curva([V(-.52-.05*i,0,.05),V(-.60-.04*i,.3,.08),V(-.50-.08*i,.62+.05*i,.04),V(-.62-.07*i,.92,.02)],10),[.026,.016,.004],'verde',e.grupo()) for i in range(4)]
def tablas(e):
  for i in range(6): T=giro(60+(i%3)*9-8).T; e.caja(V(.01*(i%2),.035+.066*i,0),V(.22,.026,.34),T,'madera' if i%2 else 'soga',e.grupo(),red=.006,fold=.004,fq=26)
  for s in(-1,1): e.caja(V(.62+.05*s,.10+.08*(s>0),.16),V(.15,.024,.20),marco(V(.45*s,1,.25),V(.5,0,1)),'soga',e.grupo(),red=.006,fold=.012,fq=22)
  viga(e,V(-.60,0,-.05),V(-.60,1.35,-.05),.045,.045,'madera2'); viga(e,V(-.88,1.20,-.05),V(-.32,1.20,-.05),.03,.03,'madera2'); [e.tubo(curva([V(-.80+.12*i,1.20,.0),V(-.79+.12*i,.90,.04),V(-.82+.13*i,.56-.05*(i%2),.03)],8),[.026,.022,.020],m,e.grupo(),fold=.003,fq=30) for i,m in enumerate(('blanco','oro','verde','rojo','negro'))]; b=e.grupo(); e.cil(V(-.30,.13,.22),V(.13,.13,.13),I3,'arcilla',b,red=.03); e.cil(V(-.30,.27,.22),V(.09,.03,.09),I3,'arcilla',b,k=.03,red=.02)
def cajas(e):
  for x,y,z,s,a in((0,.27,0,.27,66),(.58,.21,.04,.21,52),(.12,.74,-.02,.20,74)):
    T=giro(a).T; e.caja(V(x,y,z),V(s,s,s),T,'madera',e.grupo(),red=.01,fold=.004,fq=26); 
    for ax in(0,2):
      n=T[ax]*(1 if T[ax][2]>0 else -1); l=T[2-ax]; [e.caja(V(x,y,z)+n*s*1.02+V(0,s*.86*q,0),V(s*1.0,.028,.016) if ax==2 else V(.016,.028,s*1.0),T,'madera2',e.grupo(),red=.005) for q in(-1,1)]; [e.caja(V(x,y,z)+n*s*1.02+l*s*.88*q,V(.028,s,.016) if ax==2 else V(.016,s,.028),T,'madera2',e.grupo(),red=.005) for q in(-1,1)]
  e.tubo(curva([V(-.62+.17*math.cos(t),.04+.018*t,.18+.13*math.sin(t)) for t in np.linspace(0,14,30)],90),[.026]*2,'soga',e.grupo(),k=.004,fold=.003,fq=60)
def calavera(e):
  import interior as I_; viga(e,V(0,0,0),V(.05,1.35,0),.045,.045,'madera2'); x=I_.nuevo(); I_.craneo(x,'tigre',V(.06,1.42,.08),giro(56,-8),1.45); I_.une(e,x); [e.tubo(curva([V(.02,1.18-.09*i,.05),V(.12,1.10-.09*i,.09),V(.03,1.04-.09*i,.05)],6),[.012]*2,'soga',e.grupo()) for i in range(4)]; [e.elip(V(-.12+.05*i,.86-.10*i,.08),V(.035,.13,.010),marco(V(-.3+.15*i,1,0),V(0,0,1)),'rojo' if i%2 else 'blanco',e.grupo()) for i in range(4)]
  [e.elip(V(x,.08,z),V(r,r*.7,r),I3,'piedra',e.grupo(),fold=.02,fq=10) for x,z,r in((-.22,.10,.16),(.20,.16,.18),(.0,.22,.12),(.42,.05,.10))]; [(e.cil(V(x,.12,.26),V(.018,.10,.018),I3,'blanco',e.grupo(),red=.005),e.elip(V(x,.23,.26),V(r,.04,r),I3,'luz',e.grupo())) for x,r in((-.34,.07),(-.46,.05),(.52,.08))]
def estatua(n,pose,alto=.62,ojos=None,vuelta=0):
  """Un peleador antiguo tallado en piedra, con musgo y pedestal."""
  def fn(_):
    P=K.pz(n,Z[pose] if isinstance(pose,str) else pose); P['vuelta']=np.float64(vuelta); e,f=Vv.crea(n,P,'serio',manos=P['man'],desgaste=False)
    for m in e.mats: b=float(np.dot(m['col'],(.114,.587,.299)))/255; q=.62+.52*b; m['col']=tuple(float(c*q) for c in(120,140,150)); m['fur']=0; m['brillo']=.10
    for k,(c,p) in M.items():
      if k not in e.info: e.mat(k,c,**p)
    if ojos: [e.mats[e.info[o]].update(col=(90,240,255),brillo=1.) for o in('ojo','iris') if o in e.info]
    y0=min(p[11] if False else min(float(p[9]),float(p[12])) for p in e.p); x=np.mean([float(p[8]) for p in e.p]); g=e.grupo(); e.caja(V(x,y0-alto*.5+.02,0),V(.46,alto*.5,.34),R45,'piedra',g,red=.03,fold=.010,fq=12); e.caja(V(x,y0+.0,0),V(.50,.045,.38),R45,'piedra',e.grupo(),red=.02,fold=.006,fq=14); e.caja(V(x,y0-alto+.05,0),V(.54,.06,.42),R45,'piedra',e.grupo(),red=.02,fold=.006,fq=14)
    r=np.random.default_rng(len(n)*3)
    for _i in range(5): e.elip(V(x+r.uniform(-.45,.45),y0+.05-(_i%2)*alto*.5,.30+r.uniform(0,.12)),V(r.uniform(.06,.15),.028,.09),I3,'musgo',e.grupo(),fold=.02,fq=20)
    return e
  return fn
U=dict(dojang=(tablas,estatua('tigre','victoria')),bangkok=(lambda e:poste(e,'azul'),lambda e:poste(e,'rojo')),templo=(estatua('panda','especial' if 'especial' in Z else 'victoria'),linterna),estepa=(totem,totem),gimnasio=(costal,cajas),tatami=(barriles,linterna),palestra=(columna,columna),roda=(tambores,barriles),arrozal=(estatua('mono','victoria',ojos=True),linterna),arena=(lambda e:poste(e,'azul'),lambda e:poste(e,'rojo')),abismo=(ancla,cofre),bosque=(calavera,linterna),muelle=(ancla,cajas))
LUZ={'bosque':(.2,.7,.6),'tatami':(-.2,.8,.6),'bangkok':(.3,.6,.8)}
def utiles(n):
  o=[]
  for i,fn in enumerate(U[n]):
    e=N(); e=fn(e) or e; x0,x1,y0,y1=X.limites(e,PX); p=.05; x0-=p;x1+=p;y0-=p;y1+=p; W,H=int((x1-x0)*PX*2)//2*2,int((y1-y0)*PX*2)//2*2; im,_=tinta.dibuja(e,W*2,H*2,PX*4,(x0+x1)/2,(y0+y1)/2,detalle=1.35,luz=LUZ.get(n,(.48,.62,.82)),semilla=5+i); im=X.reduce_(im,2)
    if i==1: im=im[:,::-1]
    cv2.imwrite(f'{SAL}/util-{n}-{i}.png',(np.clip(im,0,1)*255).astype(np.uint8)); o.append((W,H,round(float(-y0*PX*2))))
  return o
def valla(tipo):
  """Tramo de barrera de 2.4 unidades que se repite delante del público."""
  e=N(); r=np.random.default_rng(len(tipo))
  if tipo=='piedra':
    for f in range(3):
      x=-1.2-(.22 if f%2 else 0)
      while x<1.25: a=r.uniform(.36,.50); e.caja(V(x+a/2,.075+.145*f,r.uniform(-.01,.01)),V(a/2-.006,.068,.10),I3,'piedra',e.grupo(),red=.02,fold=.012,fq=12); x+=a
    e.caja(V(0,.475,0),V(1.3,.03,.13),I3,'blanco',e.grupo(),red=.012,fold=.008,fq=12)
  else:
    for i in range(12): x=-1.1+.2*i; e.caja(V(x,.25+r.uniform(-.012,.012),0),V(.092,.25,.02),marco(V(r.normal(0,.012),1,0),V(0,0,1)),'madera' if tipo=='madera' else ('azul','oro','rojo','verde')[i%4],e.grupo(),red=.008,fold=.006,fq=24)
    for y in(.13,.40): e.caja(V(0,y,.035),V(1.3,.032,.016),I3,'madera2',e.grupo(),red=.006,fold=.004,fq=26); [e.elip(V(-1.1+.2*i,y,.055),V(.012,.012,.01),I3,'hierro',e.grupo()) for i in range(12)]
  im,_=tinta.dibuja(e,int(2.4*PX*4),int(.62*PX*4),PX*4,0.,.25,detalle=1.2,semilla=3); cv2.imwrite(f'{SAL}/valla-{tipo}.png',(np.clip(X.reduce_(im,2),0,1)*255).astype(np.uint8))
FEST=[K_(Z['victoria']),K_(h=.95,pecho=(0,8,4),cab=(0,10,0),mn=(.34,.58,.05),cn=(1.,.1,.1),dn=(0,1.,0),mf=(-.34,.56,.05),cf=(-1.,.1,.1),df=(0,1.,0),pn=(.15,.1,-.05),pf=(-.15,.1,.05)),K_(h=.95,pecho=(0,4,-4),cab=(20,6,6),mn=(.22,.16,.20),cn=(1.,-.5,0),dn=(0,1.,.2),mf=(-.36,.60,.0),cf=(-1.,.1,.1),df=(0,1.,0),pn=(.15,.1,-.05),pf=(-.15,.1,.05)),K_(h=.95,pecho=(0,-6,0),cab=(-24,0,0),mn=(.10,.22,.26),cn=(1.,-.4,0),dn=(-.3,1.,.2),mf=(-.10,.24,.28),cf=(-1.,-.4,0),df=(.3,1.,.2),pn=(.15,.1,-.05),pf=(-.15,.1,.05))]
def gente():
  """Aficionados de espaldas, de medio cuerpo."""
  k=0
  for i,n in enumerate(Vv.IDS):
    if n=='pulpo': continue
    for j in range(3):
      P=K.pz(n,FEST[(i+j)%4]); P['vuelta']=np.float64(-136+[-26,10,34][j]); e,f=Vv.crea(n,P,'normal',manos=P['man']); H=int(276*1.6)//2*2; sc=230*1.6/1.22; cy=float(f.Ch[1])+.35; W=int(310*1.6)//2*2; im,_=tinta.dibuja(e,W*2,H*2,sc*2,float(f.Ch[0]),cy,detalle=1.2,suave=0.,semilla=j); cv2.imwrite(f'{SAL}/gente-{k:02d}.png',(np.clip(X.reduce_(im,2),0,1)*255).astype(np.uint8)); k+=1
  return k
if __name__=='__main__':
  if 'gente' in sys.argv[1:] or len(sys.argv)<2: print('gente',gente())
  [valla(t) for t in('piedra','madera','color') if 'valla' in sys.argv[1:] or len(sys.argv)<2]
  m={n:utiles(n) for n in U if len(sys.argv)<2 or n in sys.argv[1:]}; _f=SAL+'/util.json'; m={**(json.load(open(_f)) if os.path.exists(_f) else {}),**m}; json.dump(m,open(SAL+'/util.json','w')); print(m)
