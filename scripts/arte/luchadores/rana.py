"""Neil, la rana luchadora de sumo: cabeza ancha, ojos saltones, papada, mawashi y cuerda de gran campeón."""
import figuras as F
from anat import *
CAM=V(0,0,1)
def cabeza_rana(e,H,R,s=1.):
  X,Y,Z=R.T; RT=R.T; q=lambda x,y,z:H+(X*x+Y*y+Z*z)*s; g=e.grupo(); e.gc=g; e.sh=s; e.q=q; c=dict(mat='verde',g=g); z=lambda *r:V(*r)*s
  e.elip(q(0,.012,-.022),z(.132,.074,.108),RT,k=.03,**c); e.elip(q(0,-.004,.062),z(.122,.050,.088),RT,k=.03,**c); e.elip(q(0,-.016,.118),z(.070,.032,.050),RT,k=.03,**c)      # cráneo aplastado y hocico ancho
  for a in(-1,1):
    e.elip(q(.106*a,-.020,.014),z(.044,.040,.076),RT,k=.03,**c); e.elip(q(.078*a,.062,.034),z(.050,.044,.050),RT,k=.018,**c)      # mejilla y cuenca del ojo
    e.cono(q(.112*a,.018,-.010),q(.122*a,-.060,-.092),.018*s,.012*s,'verde',g,k=.014); e.elip(q(.124*a,-.006,-.040),z(.010,.026,.026),RT,'claro',g,op=2,k=.004); e.elip(q(.126*a,-.006,-.040),z(.008,.018,.018),RT,'oscuro',g,op=2,k=.003)      # pliegue y tímpano
    F.ojo(e,q,RT,s,a,(.078,.078,.058),.0345,fuera=.004,ry=1.,pu=(.0100,.0040)); l=e.grupo(); e.elip(q(.076*a,.1085,.062),z(.047,.0135,.034),marco(Y+X*a*-.42,Z),'verde',l); e.elip(q(.079*a,.045,.066),z(.038,.0085,.026),marco(Y+X*a*.16,Z),'verde',l)      # párpado pesado
    e.elip(q(.026*a,.016,.158),z(.0070,.0050,.010),RT,'oscuro',g,op=2,k=.002)
  for i in range(3): e.cono(q(-.022,.044-.012*i,.064+.016*i),q(.022,.044-.012*i,.064+.016*i),.0060*s,.0060*s,'verde',g,k=.010)      # ceño
  j=e.grupo(); e.elip(q(0,-.080,.048),z(.124,.034,.104),marco(Y+Z*.10,Z),'crema',j,k=.03); pa_=getattr(e,'papada',0.); e.elip(q(0,-.112-.030*pa_,.016+.030*pa_),z(.104+.022*pa_,.060+.034*pa_,.084+.030*pa_),RT,'crema',j,k=.04); [e.elip(q(.096*a,-.074,.010),z(.040,.036,.066),RT,'crema',j,k=.03) for a in(-1,1)]      # quijada y papada
  b=e.grupo(); e.elip(q(0,-.052,.066),z(.116,.016,.098),RT,'boca',b); e.elip(q(0,-.060,.070),z(.050,.006,.050),RT,'lengua',b,k=0)
  lb=e.grupo()
  for y0,dz,ma in((-.040,.0,'labioV'),(-.060,-.006,'crema')): e.tubo(curva([q(.128*math.sin(t_*1.45),y0+.010*abs(t_)**3,.062+.104*math.cos(t_*1.45)*(1 if abs(t_)<1.1 else .9)+dz) for t_ in np.linspace(-1,1,9)],18),[.006*s,.0110*s,.0125*s,.0110*s,.006*s],ma,g if ma=='labioV' else j,k=.006)
  d=e.grupo()
  for a in(-1,1): e.cono(q(.062*a,-.066,.138),q(.066*a,-.024,.146),.0100*s,.0014*s,'diente',d)      # colmillos de abajo
  r=np.random.default_rng(6)
  for i in range(9): an=r.uniform(-1.5,1.5); el=r.uniform(.25,1.2); p=q(.126*math.sin(an)*math.cos(el),.012+.076*math.sin(el),-.030+.10*math.cos(an)*math.cos(el)*-1); e.elip(p,z(1,.8,1)*r.uniform(.010,.020),RT,'verde',g,k=.008)
  for x_,y_,z_,rr in((.0,.082,-.050,.034),(.062,.066,-.082,.026),(-.060,.070,-.076,.024),(.112,.030,-.052,.018),(.036,.056,.018,.014),(-.030,.052,.026,.012)): e.elip(q(x_,y_,z_),z(rr,rr,rr),RT,'mancha_',g,op=2,k=.004)
  for a in(-1,1):
    Pr=curva([q(.098*a,.060,.010),q(.128*a,.030,-.030),q(.136*a,-.004,-.070),q(.126*a,-.040,-.110)],14)
    for i in range(len(Pr)-1): d_=Pr[i+1]-Pr[i]; e.elip((Pr[i]+Pr[i+1])/2,V(.0165*s*(1-.5*abs(i/len(Pr)-.55)),np.linalg.norm(d_)*1.1,.060*s),marco(d_,X*a),'raya_',g,op=2,k=.003)
  e.flujo[g]=(q(0,.0,.15),(0,.05,0))
  # moño de luchador: base ceñida y abanico hacia delante
  o=e.grupo(); e.elip(q(0,.086,-.036),z(.050,.022,.054),RT,'mono_',o,k=.02); e.cono(q(0,.094,-.060),q(0,.134,-.070),.024*s,.017*s,'mono_',o,k=.012); h=e.grupo(); e.cil(q(0,.120,-.067),z(.022,.0085,.022),marco(Y,Z),'soga',h,red=.004*s)
  o=e.grupo(); e.tubo(curva([q(0,.132,-.070),q(0,.158,-.052),q(0,.150,-.006),q(0,.128,.022)],10),[.018*s,.023*s,.024*s,.020*s],'mono_',o,k=.012)
def mawashi(e,f):
  """Faja gruesa de sumo con tira entre las piernas, flecos tiesos y la cuerda blanca trenzada de gran campeón."""
  ax,ay,az=f.Rp.T; w=f.an; Pe=f.Pe; g=e.grupo(); e.gmaw=g; C=Pe+ay*.055; rx,rz=.166*w,.150*w**.62+.045
  for i,(dy,k_) in enumerate(((-.034,1.0),(.0,1.015),(.034,1.0))): e.cil(C+ay*dy,V(rx*k_,.021,rz*k_),f.Rp.T,'faja',g,red=.010,fold=.002,fq=22)
  P=curva([C+az*rz*.99-ay*.01,Pe+az*(rz*.90)-ay*.085,Pe+az*.055-ay*.165,Pe-az*.075-ay*.160,Pe-az*(rz*.86)-ay*.04,C-az*rz*.98],18); banda(e,P,[.068,.062,.050,.052,.062,.066],.020,lambda p:u(p-Pe),'faja',e.grupo(),k=.02,fold=.004,fq=20); e.pmaw=(e.g,P,[.068,.062,.050,.052,.062,.066],C+az*(rz*1.05+.078)-ay*.012)
  # flecos
  of=np.array(f.heb('fleco',[C+az*(rz+.016)-ay*.050-V(0,.05*i,0)+az*.012*i for i in range(4)],'libre','pel',n=6))-(C+az*(rz+.016)-ay*.050) if hasattr(f,'heb') else np.array([V(0,-.2*i/5,0)+az*.045*i/5 for i in range(6)]); of=np.stack([np.interp(np.linspace(0,1,6),np.linspace(0,1,len(of)),of[:,z_]) for z_ in range(3)],-1); of=of*(.20/max(.05,np.linalg.norm(of[-1])))
  for i in range(7): t=(i-3)/3; A=C+ax*rx*.66*t+az*(rz*math.sqrt(1-.36*t*t)+.016)-ay*.050; k_=1+.05*((i*3)%5-2); e.tubo(curva([A,A+of[2]*k_+ax*.010*t,A+of[4]*k_+ax*.022*t,A+of[5]*k_+ax*.030*t],9),[.0105,.0115,.0095],'fleco_',e.grupo(),k=.004); e.elip(A+of[5]*k_+ax*.030*t,V(.022,.026,.022),np.eye(3),'soga',e.g,op=2,k=.0004); F.suelta(e,e.g,A,.22,.8)
  # cuerda: cordón de lóbulos torcidos, más gruesa al frente, con rayos de papel
  h=e.grupo(); n=26; S=C+ay*.062
  for i in range(n):
    a=2*math.pi*i/n; fr=(1+math.cos(a))/2; rr=.026+.020*fr; p=S+ax*math.sin(a)*(rx*1.03+rr*.4)+az*math.cos(a)*(rz*1.05+rr*.45)-ay*.028*fr; tg=u(ax*math.cos(a)*rx-az*math.sin(a)*rz); up=u(ay+tg*.95); e.elip(p,V(rr*.72,rr*1.22,rr*1.02),marco(up,u(p-S)),'soga',h,k=.004)
  for t in(-.62,-.21,.21,.62):
    A=S+ax*rx*.95*t+az*(rz*1.05*math.sqrt(1-.8*t*t)+.048)-ay*.052; g3=e.grupo(); y=0; x=0
    for j,(dx,dy) in enumerate(((.0,-.030),(.026,-.030),(-.026,-.030),(.026,-.028))): c_=A+ax*dx*.6+np.array([np.interp(.5+1.0*j,range(6),of[:,z_]) for z_ in range(3)])*.92+az*.006*j; e.caja(c_,V(.021,.024,.0028),marco(V(0,1,0)+ax*(.35 if j%2 else -.35),az),'papel',g3,red=.0015); F.suelta(e,g3,A,.24,.8)
  e.elip(S-az*(rz*1.07+.02),V(.050,.040,.034),f.Rp.T,'soga',e.grupo()); [e.tubo(curva([S-az*(rz*1.07+.02),S-az*(rz*1.1+.05)+ax*.07*sg+ay*.08,S-az*(rz*1.1+.02)+ax*.13*sg+ay*.02],8),[.020,.026,.018],'soga',e.grupo(),k=.01) for sg in(-1,1)]
def lengua_(e,f,L):
  """Lengua pegajosa: sale de la boca, ondula y termina en una bola."""
  if L<=.02: return
  q=e.q; W=f.W; A=q(0,-.056,.120); d=u(W@V(0,0,1)*.85+f.Rh[:,2]*.35); up=V(0,1,0); n=8; P=[A+d*L*i/n+up*(.05*math.sin(i*1.1)*(i/n)*(1-i/n)*3.2) for i in range(n+1)]; g=e.grupo(); e.glengua=g; e.tubo(curva(P,26),[.040,.030,.024,.022,.026],'lengua',g,k=.012); e.elip(P[-1],V(.050,.044,.052),marco(up,d),'lengua',g,k=.02)
def rana():
  e=F.nuevo(verde=((34,56,226),dict(brillo=.75)),crema=((164,222,246),dict(brillo=.45)),claro=((60,110,242),dict(linea=0,brillo=.6)),oscuro=((22,18,52),dict(linea=0)),raya_=((26,20,74),dict(linea=0,brillo=.3)),mancha_=((26,34,176),dict(linea=0,brillo=.6)),labioV=((28,40,178),dict(brillo=.15)),iris=((40,196,226),dict(brillo=.9)),faja=((74,92,28),dict(brillo=.35)),fleco_=((84,122,40),dict(brillo=.3)),soga=((214,226,230),dict(brillo=.1)),papel=((236,242,244),dict(brillo=.05)),mono_=((38,28,30),dict(fur=.6,largo=1.,brillo=.8)),short_=((52,64,18),dict(brillo=.2)),almohadilla=((96,120,244),dict(brillo=.6)),cicatriz=((150,170,240),dict(linea=0)))
  f=F.armazon(yaw=46,inc=-30,h=.62,alt=.36,ad=.12,m=1.7,ancho=1.55,cab=(-.01,.30,.20),yc=2,hombro=(.30,.30)); e.anfibio='almohadilla'
  F.cuerpo(e,f,'verde',[(.46,.9,.26),(.38,.8,.54),(.36,.8,.68)],[(-.40,.9,.5),(-.32,1.0,.76),(-.30,1.1,.84)],F.PN,F.PF,mano=('palma','palma'),dedos=3,matmano=None,pecho=1.30,panza=1.5,cu=2.0)
  F.cabeza_rana(e,f.H,f.Rh,1.33); X,Y,Z=f.Rc.T; w=f.an
  # vientre crema y lomo con verrugas y manchas
  C=f.Ch*.45+f.Pe*.55; e.elip(C+Z*.17,V(.155*w,.31,.15),f.Rc.T,'crema',f.gt,op=2,k=.012); e.elip(f.Ch+Y*.10+Z*.12,V(.125*w,.13,.10),f.Rc.T,'crema',f.gt,op=2,k=.012)
  r=np.random.default_rng(3)
  for i in range(13): a=r.uniform(-1.,1.); y=r.uniform(-.20,.19); e.elip(f.Ch+X*.165*a*w+Y*y-Z*.105*math.sqrt(max(.1,1-a*a*.8)),V(1,.9,.7)*r.uniform(.016,.032),f.Rc.T,'verde',f.gt,k=.010)
  for i in range(4): a=r.uniform(-1.,1.); y=r.uniform(-.24,.20); rr=r.uniform(.026,.050); e.elip(f.Ch+X*.18*a*w+Y*y-Z*.10*math.sqrt(max(.1,1-a*a*.8)),V(rr,rr,.05),f.Rc.T,'mancha_',f.gt,op=2,k=.004)
  for sg in(-1,1):
    F_=getattr(f,'F',None)
    if F_ is None: break
    Pr=[]
    for t in np.linspace(.12,1.02,9): C_,R_=F_(min(t,1.)); Pr.append(C_+R_[:,0]*sg*w*(.158+.024*math.sin(math.pi*t))+R_[:,2]*.022+R_[:,1]*max(0,t-1)*.4)
    Pr=curva(Pr,26)
    for i in range(len(Pr)-1): d_=Pr[i+1]-Pr[i]; e.elip((Pr[i]+Pr[i+1])/2,V(.017+.013*math.sin(math.pi*i/len(Pr)),np.linalg.norm(d_)*1.1,.12),marco(d_,X*sg),'raya_',f.gt,op=2,k=.004)
  for g,A,n_ in((f.gan,f.An,1),(f.gaf,f.Af,2),(f.gln,f.Ln,3),(f.glf,f.Lf,4)):
    r=np.random.default_rng(n_)
    for i in range(3): k_=i%2; t=r.uniform(.12,.80); P=A[k_]+(A[k_+1]-A[k_])*t; rr=r.uniform(.020,.040); M_=marco(A[k_+1]-A[k_],CAM); e.elip(P+M_[0]*r.choice([-.055,.055])*(1.2 if n_>2 else .9)+CAM*.045,V(rr,rr*1.2,.05),M_,'mancha_',g,op=2,k=.004)
  pantalon(e,f.Pe,f.Rp,[f.Ln[:3],f.Lf[:3]],'short_',.20,(.150,.140),w=1.34,vuelo=.0,fold=.003); f.gp=e.gpa
  mawashi(e,f); e.gmaw2=e.g
  for A in(f.An,f.Af): d=A[2]-A[1]; vendas(e,A[1]+d*.60,A[2]+d*.04,.064,.052,'venda',5)
  lengua_(e,f,float(getattr(f,'P',{}).get('lengua',0.))); f.cola=None; return e,f
def rudo_rana(e,f):
  q=e.q; X,Y,Z=f.Rc.T; w=f.an; pass
  tajo(e,f.gt,f.Ch*.5+f.Pe*.5+Z*.22-X*.05,X+Y*.4,Z,.20,.0075,'cicatriz',puntos=6)
F.cabeza_rana=cabeza_rana; F.rana=rana; F.rudo_rana=rudo_rana; F.rana=F._con('rana',rana)
