"""Objetos de fatalities y proyectiles, esculpidos y entintados como los luchadores."""
import sys,os,math,json,numpy as np,cv2
os.environ.setdefault('OMP_NUM_THREADS','1')
import tinta,exporta as X; from anat import *; from utileria import N,I3,R45,viga; import utileria
SAL=X.SAL+'/efectos'; os.makedirs(SAL,exist_ok=True)
FR=marco(V(0,1,0),V(0,0,1)); LAT=V(1,0,0); RX=marco(V(1,0,0),V(0,0,1))     # RX: eje largo hacia la derecha
def EM():
  e=N()
  for k,c,p in(('bronce',(48,140,206),dict(brillo=1.)),('acero',(214,204,196),dict(brillo=1.)),('pluma',(118,70,46),dict(brillo=.7,fur=.4)),('ojo2',(70,240,255),dict(brillo=1.)),('bambu',(74,190,120),dict(brillo=.6)),('hoja',(56,150,70),dict(brillo=.3)),('teal',(158,150,22),dict(brillo=.6)),('magenta',(132,38,172),dict(brillo=.6)),('oro2',(48,176,236),dict(brillo=1.)),('coco',(56,80,120),dict(fur=1.4,largo=1.3)),('tent',(74,128,44),dict(brillo=.22)),('vent',(158,216,200),dict(brillo=.4)),('jade',(130,190,70),dict(brillo=.8)),('agua',(190,120,30),dict(brillo=.9)),('agua2',(224,190,90),dict(brillo=.9)),('espuma',(250,250,246),dict(brillo=.4)),('dorso',(64,170,60),dict(brillo=.7)),('negro2',(40,34,36),dict(brillo=.5)),('coco2',(66,132,170),dict(brillo=.6)),('guan',(36,24,184),dict(brillo=.8)),('franja',(214,212,210),{}),('roca',(118,128,138),dict(brillo=.1))): e.mat(k,c,**p)
  return e
def cuervo(up):
  e=EM(); g=e.grupo(); e.elip(V(0,0,0),V(.30,.13,.13),I3,'pluma',g,k=.04); e.elip(V(.30,.08,0),V(.12,.10,.10),I3,'pluma',g,k=.05); e.cono(V(.38,.08,0),V(.56,.045,0),.045,.008,'negro2',e.grupo()); e.elip(V(.35,.11,.085),V(.022,.022,.015),I3,'ojo2',e.grupo())
  for i in range(5): a=(i-2)*.13; h=e.grupo(); e.elip(V(-.40-.05*abs(i-2)*-1*0,-.03+.02*(i-2),.02*i),V(.17,.035,.012),marco(V(.3*math.sin(a),1,0),V(0,0,1)),'pluma',h)
  for z,cap in((-.10,0),(.12,1)):
    b=e.grupo(); S=V(.10,.07,z); M_=S+V(-.02,.26*up,z*1.6); T=S+V(-.26,.44*up,z*2.6); e.cono(S,M_,.050,.036,'pluma',b,k=.02); e.cono(M_,T,.036,.014,'pluma',b,k=.02)
    for i in range(9): t=i/8; A=S+(M_-S)*min(1,t*2)+(T-M_)*max(0,t*2-1); D=u(V(-1,-.25*up+.55*up*t,0)); l=.17+.10*t; e.elip(A+D*l*.8,V(.034,l,.010),marco(D,V(0,0,1)),'pluma',e.grupo())
  return e
def bambu():
  e=EM(); r=np.random.default_rng(2)
  for i in range(7): g=e.grupo(); y=.19+.37*i; e.cil(V(0,y,0),V(.085-.003*i,.175,.085-.003*i),I3,'bambu',g,red=.03); e.cil(V(0,y+.182,0),V(.098-.003*i,.016,.098-.003*i),I3,'hoja',e.grupo(),red=.012)
  p=e.grupo(); e.cono(V(0,2.58,0),V(.0,3.05,0),.068,.004,'hueso',p); e.caja(V(.12,2.9,0),V(.10,.28,.2),marco(V(.32,1,0),V(0,0,1)),'hueso',p,op=1,k=.004)
  for y,s in((1.12,1),(1.86,-1),(.75,-1)): [e.elip(V(s*(.10+.12*j),y+.05+.07*j-.02*j*j,.05),V(.030,.17,.008),marco(V(s*1.,.55-.45*j,0),V(0,0,1)),'hoja',e.grupo()) for j in range(3)]
  return e
def torno(e,mat,P,g=None):
  g=g or e.grupo(); n=len(P)
  for i in range(n-1): (r0,y0),(r1,y1)=P[i],P[i+1]; m=6; [e.cil(V(0,y0+(y1-y0)*(j+.5)/m,0),V(r0+(r1-r0)*(j+.5)/m,abs(y1-y0)/m*.62+.004,r0+(r1-r0)*(j+.5)/m),I3,mat,g,k=.02,red=.006) for j in range(m)]
  return g
def campana():
  e=EM(); b_=e.grupo(); e.cono(V(0,1.22,0),V(0,.62,0),.40,.62,'bronce',b_,k=.06); e.cono(V(0,.62,0),V(0,.10,0),.62,.78,'bronce',b_,k=.10); e.cil(V(0,.05,0),V(.97,.07,.97),I3,'bronce',b_,k=.16,red=.03); e.caja(V(0,-1.02,0),V(2,1.,2),I3,'bronce',b_,op=1,k=.01)
  for y,r_ in((1.22,.475),(.66,.665),(.02,1.0)): e.cil(V(0,y,0),V(r_,.032,r_),I3,'oro2',e.grupo(),red=.02)
  for j in range(2):
    for i in range(9): a=i/8*math.pi; R_=.535+.055*j; e.elip(V(math.cos(a)*R_,1.05-.18*j,math.sin(a)*R_),V(.045,.045,.045),I3,'oro2',e.grupo())
  c=e.grupo(); [e.caja(V(math.cos(a)*.735,.38,math.sin(a)*.735),V(.13,.13,.03),marco(V(0,1,0),V(math.cos(a),0,math.sin(a))),'bronce',e.grupo(),red=.02) for a in(.6,1.57,2.54)]
  e.cil(V(0,-.10,0),V(.14,.16,.14),I3,'hierro',e.grupo(),red=.06); a=e.grupo(); e.tubo([V(.20*math.cos(t),1.66+.20*math.sin(t),0) for t in np.linspace(0,math.pi,12)],[.06]*2,'hierro',a); e.tubo([V(0,1.84,0),V(0,2.9,0)],[.055]*2,'soga',e.grupo(),fold=.006,fq=60)
  return e
def lanza():
  e=EM(); e.cono(V(-1.6,0,0),V(1.0,0,0),.040,.040,'madera',e.grupo()); [e.cil(V(x,0,0),V(.054,.05,.054),RX,'oro2',e.grupo(),red=.01) for x in(-1.55,-.8,0,.78,.98)]; h=e.grupo(); e.elip(V(1.36,0,0),V(.12,.40,.022),RX,'acero',h); e.elip(V(1.16,.10,0),V(.05,.12,.018),marco(V(-.6,1,0),V(0,0,1)),'acero',h,k=.02); e.cono(V(1.0,0,0),V(1.62,0,.024),.010,.004,'acero',h,k=.012)
  r=np.random.default_rng(4)
  for i in range(16): a=i/16*6.28; o=V(-.30-.12*r.random(),.17*math.sin(a),.17*math.cos(a)); e.tubo(curva([V(1.02,0,0)+o*.05,V(.92,0,0)+o*V(.3,1,1),V(1.0,0,0)+o*V(1.5,1.25,1)],8),[.022,.026,.006],'guan',e.grupo())
  return e
def berimbau(b):
  e=EM(); P=[V(.50*math.sin(t*math.pi)*-1,-1.9+3.8*t,0) for t in np.linspace(0,1,22)]; e.tubo(P,[.045,.050,.040],'madera',e.grupo(),fold=.002,fq=30); e.tubo([V(b*math.sin(t*math.pi),-1.86+3.72*t,.03) for t in np.linspace(0,1,18)],[.013]*2,'acero',e.grupo())
  c=e.grupo(); C_=V(-.26,-1.05,.02); e.elip(C_,V(.30,.28,.28),I3,'coco2',c); e.elip(C_-V(.26,0,0),V(.10,.20,.20),I3,'negro2',c,op=1,k=.01); e.tubo([V(-.18,-1.05+.06*math.cos(t),.05+.05*math.sin(t)) for t in np.linspace(0,6.28,9)],[.012]*2,'soga',e.grupo())
  for i,(m,y) in enumerate((('hoja',.62),('oro2',.72),('azul',.82),('hoja',1.18),('oro2',1.28))): t=(y+1.9)/3.8; A=V(-.50*math.sin(t*math.pi),y,0); e.cil(A,V(.062,.045,.062),marco(V(-.5*math.pi*math.cos(t*math.pi),3.8,0),V(0,0,1)),m,e.grupo(),red=.01)
  return e
def columna():
  e=EM(); c=e.grupo(); n=9
  for i in range(n): y=.30+4.3*(i+.5)/n; r_=.46-.05*i/n; e.cil(V(0,y,0),V(r_,4.3/n*.505,r_),I3,'blanco',c,k=.004,red=.006,fold=.006,fq=9)
  for a in np.linspace(0,6.283,19)[:-1]: e.cono(V(math.cos(a)*.475,.3,math.sin(a)*.475),V(math.cos(a)*.425,4.6,math.sin(a)*.425),.048,.042,'blanco',c,k=.012,op=1)
  e.caja(V(0,.08,0),V(.62,.09,.62),R45,'blanco',e.grupo(),red=.02,fold=.006,fq=12); e.cil(V(0,.22,0),V(.55,.06,.55),I3,'blanco',e.grupo(),red=.05); torno(e,'blanco',[(.44,4.58),(.50,4.70),(.64,4.84)]); e.caja(V(0,4.95,0),V(.66,.10,.66),R45,'blanco',e.grupo(),red=.02,fold=.006,fq=12)
  g=e.grupo(); [e.tubo(curva([V(-.44,1.4+.3*i,.18),V(-.2,1.6+.3*i,.42),V(.1,1.45+.35*i,.46),V(.38,1.75+.3*i,.24)],12),[.008,.003],'negro2',e.grupo()) for i in(0,5)]; e.tubo(curva([V(.44,.4,.12),V(.38,1.1,.28),V(.44,1.8,.14),V(.34,2.5,.26)],16),[.022,.008],'hoja',e.grupo()); [e.elip(V(.44-.03*(i%3),.6+.26*i,.26),V(.07,.045,.015),marco(V(1,.6*(-1)**i,0),V(0,0,1)),'hoja',e.grupo()) for i in range(7)]
  return e
def mascara():
  e=EM(); g=e.grupo(); e.elip(V(0,0,0),V(.98,1.08,.80),I3,'teal',g); e.elip(V(0,-.56,.18),V(.66,.50,.58),I3,'teal',g,k=.12); [e.elip(V(.42*s,.33,.62),V(.38,.10,.20),marco(V(-.45*s,1,0),V(0,0,1)),'teal',g,k=.06) for s in(-1,1)]
  f=e.grupo(); [e.elip(V(0,y_,.80*math.sqrt(max(.03,1-(y_/1.10)**2))+.0),V(.20*(1-.10*i_),.12,.09),marco(V(0,.8,-.75*y_),V(0,.75*y_,.8)),'magenta',f,k=.06) for i_,y_ in enumerate(np.linspace(1.02,.16,8))]; [e.elip(V(.20*s_*(1-.1*i_),y_-.03,.80*math.sqrt(max(.03,1-(y_/1.10)**2-.06))),V(.10,.035,.05),marco(V(-.7*s_,1,0),V(0,.3,1)),'magenta',f,k=.03) for s_ in(-1,1) for i_,y_ in enumerate((.86,.62,.40))]
  for s in(-1,1):
    C_=V(.40*s,.02,.66); Rn=marco(V(-.40*s,1,0),V(.42*s,0,1)); P=[C_+Rn.T@V(.31*math.cos(t)*1.0,.17*math.sin(t),.0) for t in np.linspace(0,6.283,22)]; P=[V(p[0],p[1],.80*math.sqrt(max(.02,1-(p[0]/1.0)**2-(p[1]/1.10)**2))+.03) for p in P]; e.elip(C_+V(0,0,.0),V(.28,.145,.26),Rn,'negro2',e.grupo()); e.tubo(P,[.050]*2,'oro2',e.grupo()); e.elip(C_+V(.02*s,.0,.19),V(.075,.075,.06),I3,'ojo2',e.grupo())
    P=curva([V(.88*s,.62,.20),V(.68*s,.56,.50),V(.42*s,.38,.72),V(.20*s,.24,.80)],14); e.tubo(P,[.012,.050,.075,.030],'magenta',e.grupo()); P=curva([V(.90*s,-.25,.30),V(.70*s,-.34,.55),V(.52*s,-.28,.70)],10); e.tubo(P,[.02,.05,.02],'oro2',e.grupo())
  m=e.grupo(); e.elip(V(0,-.60,.64),V(.34,.155,.16),I3,'negro2',m); P=[V(.37*math.cos(t),-.60+.18*math.sin(t),.80*math.sqrt(max(.05,1-(.37*math.cos(t)/1.0)**2-((-.60+.18*math.sin(t))/1.12)**2))+.12) for t in np.linspace(0,6.283,24)]; e.tubo(P,[.052]*2,'oro2',e.grupo()); [e.cono(V(x,-.50 if u_ else -.70,.80),V(x,-.58 if u_ else -.63,.82),.035,.006,'hueso',e.grupo()) for u_ in(0,1) for x in(-.22,-.11,0,.11,.22)]
  return e
def roca(s):
  e=EM(); r=np.random.default_rng(s); g=e.grupo(); e.elip(V(0,0,0),V(.34,.28,.28),marco(V(.3,1,.2),V(0,0,1)),'roca',g,fold=.05,fq=8); [e.caja(V(*(r.normal(0,1,3)))*.32,V(.3,.12,.3),marco(V(*r.normal(0,1,3)),V(0,.2,1)),'roca',g,op=1,k=.01) for _ in range(5)]; return e
def guantep():
  e=EM(); W_=V(-.02,0,0); H_=V(.20,0,0); e.mats[e.info['franja']].update(col=(214,212,210)); guante(e,W_,H_,I3,1.6,'guan',1,4,None,V(0,0,1),s=3.); e.cil(V(-.235,0,0),V(.150,.085,.150),RX,'franja',e.grupo(),red=.03); [e.cil(V(x,0,0),V(.156,.012,.156),RX,'guan',e.grupo(),red=.01) for x in(-.27,-.19)]; return e
def disco():
  e=EM(); T=marco(V(.25,1,.55),V(0,0,1)); e.cil(V(0,0,0),V(.46,.045,.46),T,'bronce',e.grupo(),red=.03); e.cil(V(0,0,0),V(.49,.022,.49),T,'oro2',e.grupo(),red=.018); [e.cil(T[1]*.05,V(r_,.012,r_),T,m,e.grupo(),red=.01) for r_,m in((.32,'oro2'),(.27,'bronce'),(.10,'oro2'))]; [e.elip(T[1]*.055+T.T@V(.40*math.cos(a),0,.40*math.sin(a)),V(.025,.015,.025),T,'oro2',e.grupo()) for a in np.linspace(0,6.28,17)[:-1]]; return e
def cocop():
  e=EM(); g=e.grupo(); e.elip(V(0,0,0),V(.34,.32,.32),I3,'coco',g); e.flujo[g]=(V(.3,0,0),(0,0,0)); [e.elip(V(.20+.09*dx,.04+dy,.24),V(.040,.040,.03),I3,'negro2',e.grupo()) for dx,dy in((0,.09),(.9,.02),(.1,-.07))]; e.pelo=dict(S=np.float32([[-.36,0,0,.36,0,0,0,0,1,g,.32,1.,.8,.16,.10,.0,.0125,0,90,.15,1.,0]]),c=dict(mat=dict(coco=.085),ancho=2.6,tinta=2.2,brillo=.10,junta=3.,punta=.55,celda=.0125,alza=.16,peso=.1)); c=e.grupo(); e.tubo(curva([V(-.2,.25,.2),V(-.08,.12,.31),V(-.14,-.02,.32),V(-.04,-.18,.27)],10),[.012,.004],'hueso',c); return e
def dragon():
  e=EM(); g=e.grupo(); S='dorso'; e.elip(V(-.10,.10,0),V(.26,.20,.18),I3,S,g); e.cono(V(.0,.08,0),V(.46,.02,0),.155,.095,S,g,k=.06); e.elip(V(.50,.07,0),V(.095,.075,.105),I3,S,g,k=.03); [e.elip(V(.54,.13,.055*s),V(.040,.032,.030),I3,S,g,k=.015) for s in(-1,1)]; e.elip(V(.565,.125,.075),V(.016,.012,.016),I3,'negro2',e.grupo())
  j=e.grupo(); e.cono(V(-.06,-.10,0),V(.40,-.22,0),.105,.055,S,j,k=.04); e.elip(V(.20,-.10,.0),V(.22,.05,.07),marco(V(.2,1,0),V(0,0,1)),'boca',e.grupo()); e.elip(V(.26,-.135,.02),V(.16,.022,.045),marco(V(.25,1,0),V(0,0,1)),'guan',e.grupo()); d=e.grupo(); [e.cono(V(.18+.075*i,-.045+.0*i,.095),V(.19+.075*i,-.125-.03*(i==4),.10),.018+.006*(i==4),.002,'hueso',d) for i in range(5)]; [e.cono(V(.14+.07*i,-.175-.01*i,.075),V(.14+.07*i,-.105-.01*i,.08),.015,.002,'hueso',d) for i in range(4)]
  o=e.grupo(); e.elip(V(.10,.20,.135),V(.055,.045,.035),I3,'ojo2',o); e.elip(V(.118,.198,.165),V(.014,.030,.012),I3,'negro2',e.grupo()); e.tubo(curva([V(-.02,.24,.14),V(.10,.285,.16),V(.22,.22,.13)],8),[.03,.045,.02],'oro2',e.grupo())
  for z in(-.09,.10): e.tubo(curva([V(-.12,.24,z),V(-.24,.40,z*1.4),V(-.42,.48,z*1.7),V(-.52,.62,z*1.8)],14),[.045,.032,.008],'hueso',e.grupo(),fold=.003,fq=40); e.tubo(curva([V(-.24,.40,z*1.4),V(-.24,.50,z*1.6),V(-.32,.58,z*1.7)],8),[.026,.006],'hueso',e.grupo())
  for z in(-.10,.12): e.tubo(curva([V(.50,.03,z),V(.62,-.10,z*1.5),V(.44,-.26,z*2),V(.24,-.30,z*2.2),V(.02,-.42,z*2)],22),[.018,.014,.003],'oro2',e.grupo())
  r=np.random.default_rng(3)
  for i in range(17): a=-1.0+2.35*i/16; A=V(-.20,.08,0)+V(-math.cos(a)*.18,math.sin(a)*.20,.10*(-1)**i); D=u(V(-1,.75*math.sin(a),.25*(-1)**i)); L=.26+.12*r.random(); e.tubo(curva([A,A+D*L*.5+V(0,.05,0),A+D*L],7),[.045,.036,.004],('guan','oro2','guan')[i%3],e.grupo())
  return e
def plumasp():
  e=EM()
  for i in range(5):
    y=(i-2)*.155; x=-abs(i-2)*.10; T=marco(V(1,.03*(i-2),0),V(0,.25,1)); g=e.grupo(); e.elip(V(x,y,0),V(.075,.33,.012),T,'pluma',g); e.elip(V(x+.20,y+.006*(i-2),0),V(.040,.17,.012),T,'acero',g,op=2,k=.004); e.cono(V(x-.36,y,.012),V(x+.30,y+.01*(i-2),.014),.012,.004,'hueso',e.grupo()); [e.caja(V(x-.18+.13*j,y+.075*(-1)**j,0),V(.012,.045,.05),marco(V(.8,(-1)**j,0),V(0,0,1)),'pluma',g,op=1,k=.002) for j in range(4)]
  return e
def tentaculo():
  e=EM(); g=e.grupo(); [e.elip(V(-1.6+.10*i,.0,0),V(.10,.155,.14),I3,'tent',g,k=.05,fold=.002,fq=20) for i in range(33)]; [(e.cil(V(-1.52+.16*i,-.075,.125),V(.050,.018,.050),marco(V(0,-.55,1),V(1,0,0)),'vent',e.grupo(),red=.014),e.cil(V(-1.52+.16*i,-.083,.142),V(.022,.014,.022),marco(V(0,-.55,1),V(1,0,0)),'tent',e.grupo(),red=.008)) for i in range(20)]; return e
def yinyang():
  e=EM(); e.mats[e.info['negro2']]['col']=(16,13,18); Z_=marco(V(0,0,1),V(0,1,0)); g=e.grupo(); R_=1.; e.cil(V(0,0,0),V(R_,.05,R_),Z_,'negro2',g,red=.02); e.caja(V(-.5,0,.0),V(.5,1.1,.2),I3,'espuma',g,op=2,k=.002); e.cil(V(0,.5,0),V(.5,.2,.5),Z_,'espuma',g,op=2,k=.002); e.cil(V(0,-.5,0),V(.5,.2,.5),Z_,'negro2',g,op=2,k=.002); e.cil(V(0,.5,0),V(.14,.2,.14),Z_,'negro2',g,op=2,k=.002); e.cil(V(0,-.5,0),V(.14,.2,.14),Z_,'espuma',g,op=2,k=.002); e.tubo([V(math.cos(t)*1.03,math.sin(t)*1.03,.02) for t in np.linspace(0,6.284,60)],[.060]*2,'oro2',e.grupo()); [e.elip(V(math.cos(a)*1.03,math.sin(a)*1.03,.06),V(.045,.045,.03),I3,'guan',e.grupo()) for a in np.linspace(0,6.283,9)[:-1]]; return e
def _brillo(n,pose,exp,mapa,px=1.):
  """Un luchador entero convertido en espíritu: mismos volúmenes, otra paleta."""
  import vivos as Vv,coreo as K
  P=K.pz(n,pose if pose in K.Z else K.Q[n][pose[:3]][int(pose[3])]); e,f=Vv.crea(n,P,exp,manos=P['man'],yaw=62)
  for m,c in mapa.items():
    if m in e.info: e.mats[e.info[m]]['col']=c
  return e,f
def sapo():
  """La Gran Rana Tomate: espíritu rojo y oro que asoma del pantano."""
  e,f=_brillo('rana','vic0','grito',dict(verde=(30,66,244),crema=(150,226,255),claro=(64,140,255),raya_=(20,26,110),mancha_=(20,34,196),labioV=(22,40,190),faja=(40,176,240),fleco_=(70,200,250),short_=(30,120,190),iris=(60,240,255),mono_=(30,20,40)))
  quita={e.info[m] for m in('sangre','carne','cicatriz','venda') if m in e.info}; e.p=[p for p in e.p if p[3] not in quita]; return e
def primigenio():
  """El que espera soñando: Andre como lo ve el fondo del mar. Sin sombrero, enorme y con los ojos prendidos."""
  e,f=_brillo('pulpo','vic0','enojo',dict(pulpo=(132,200,72),musgo=(98,134,40),aleta=(160,220,80),ventosa=(196,252,206),gi=(88,118,38),ribete=(120,160,60),cinta=(60,64,20),ojo=(150,255,250),iris=(60,240,255),una=(170,230,210)))
  quita={e.info[m] for m in('paja','cordel','madera','hierro','cicatriz','sangre') if m in e.info}; e.p=[p for p in e.p if p[3] not in quita]; e.trazos=[]; return e
def sal():
  """Puñado de sal en pleno vuelo: granos y nube corta."""
  e=EM(); r=np.random.default_rng(5); e.mat('sal_',(238,244,246),brillo=.4); e.mat('nube_',(214,206,196),brillo=.0)
  g=e.grupo(); [e.elip(V(-.20-.10*i+r.normal(0,.03),r.normal(0,.07),r.normal(0,.05)),V(1,.85,.8)*(.15-.018*i),I3,'nube_',g,k=.05) for i in range(6)]
  for i in range(46): t=r.random(); a=r.normal(0,.42); x=.05+.50*t-.32*abs(a); y=a*(.42+.25*t); e.caja(V(x,y,r.normal(0,.08)+.05),V(1,.8,.9)*r.uniform(.014,.036),marco(V(*r.normal(0,1,3)),V(0,.2,1)),'sal_',e.grupo(),red=.004)
  return e
L=dict(sapo=(sapo,170,.05),primigenio=(primigenio,230,.05),sal=(sal,280,.05),cuervo0=(lambda:cuervo(1),190,.05),cuervo1=(lambda:cuervo(-.7),190,.05),bambu=(bambu,190,.04),campana=(campana,150,.04),lanza=(lanza,150,.04),berimbau0=(lambda:berimbau(0.),150,.05),berimbau1=(lambda:berimbau(.09),150,.05),berimbau2=(lambda:berimbau(-.09),150,.05),columna=(columna,150,.04),mascara=(mascara,220,.05),roca0=(lambda:roca(3),200,.03),roca1=(lambda:roca(8),200,.03),guante=(guantep,280,.04),disco=(disco,280,.04),coco=(cocop,280,.05),dragon=(dragon,280,.05),plumas=(plumasp,280,.05),tentaculo=(tentaculo,200,0),yinyang=(yinyang,200,.03))
if __name__=='__main__':
  f=SAL+'/medidas.json'; med=json.load(open(f)) if os.path.exists(f) else {}
  for k in(sys.argv[1:] or L):
    fn,px,p=L[k]; e=fn(); x0,x1,y0,y1=X.limites(e,px)
    if k=='tentaculo': x0,x1,y0,y1=-1.5,1.5,-.19,.19
    if k[:-1]=='berimbau': x0,x1,y0,y1=-.72,.32,-2.0,2.0
    if k[:-1]=='cuervo': x0,x1,y0,y1=-.66,.62,-.66,.66
    x0-=p;x1+=p;y0-=p;y1+=p; W,H=[int(v*px)//2*2 for v in(x1-x0,y1-y0)]; im,_=tinta.dibuja(e,W*2,H*2,px*2,(x0+x1)/2,(y0+y1)/2,detalle=1.45,semilla=4); im=X.reduce_(im,2); X.guarda(im,f'{SAL}/{k}.webp',84); med[k]=[round(float(v),3) for v in(x0,x1,y0,y1)]
  json.dump(med,open(f,'w')); print(len(med))
