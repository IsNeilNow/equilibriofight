"""Los cuatro tiempos de cada golpe (carga, contacto, seguimiento y regreso) para los nueve que faltaban, y el contraataque y la derrota de los once.
Cada quien parte de sus propias posturas: la cadera sale primero, después el hombro y al final la mano o el pie, con el carácter de su arte marcial."""
import numpy as np, math
from movimiento import mezcla
from vivos import BACULO
V3=np.float64
# atras: cuánto se echa hacia atrás de más · cadera: cuánto se adelanta al hombro · pasa: cuánto se sigue de largo · hunde: cuánto se sienta al volver · tarda: cuándo recoge
ESTILO=dict(
 gato=dict(atras=.12,cadera=.80,pasa=.13,hunde=.016,tarda=2.16),        # taekwondo: sale y regresa como resorte
 caballo=dict(atras=.15,cadera=.72,pasa=.09,hunde=.020,tarda=2.34),     # puño largo: líneas largas, se queda en la postura
 ajolote=dict(atras=.22,cadera=.74,pasa=.26,hunde=.022,tarda=2.28),     # lucha libre: lo exagera para la gente
 panda=dict(atras=.16,cadera=.86,pasa=.16,hunde=.026,tarda=2.38),       # tai chi: todo nace de la cintura, sin prisa
 oso=dict(atras=.16,cadera=.68,pasa=.22,hunde=.040,tarda=2.34),         # grecorromana: su peso lo arrastra
 mono=dict(atras=.18,cadera=.76,pasa=.28,hunde=.024,tarda=2.24),        # capoeira: el golpe se vuelve balanceo
 tigre=dict(atras=.12,cadera=.70,pasa=.24,hunde=.026,tarda=2.18),       # silat: zarpazo que baja al piso
 rana=dict(atras=.10,cadera=.62,pasa=.10,hunde=.034,tarda=2.26),        # sumo: empuja con todo el cuerpo y clava los pies
 pulpo=dict(atras=.08,cadera=.66,pasa=.12,hunde=.014,tarda=2.36))       # jiu-jitsu: el cuerpo quieto, los tentáculos después
PEGA=('lp','hp','lk','hk','fhp','bhp','fhk','bhk','dlp','dhp','dlk','dhk','ap','ak','end1','end2','end3')
def instala(K,Z,R,S,k_,G,EST,PALMAS,PUNOS,B):
  P=lambda a,b,**k: Z.__setitem__(a,K(Z[b] if isinstance(b,str) else b,**k))
  comp=lambda p:{**B,**{k:v for k,v in p.items()}}
  def cruda(n,p):
    """Postura sin ajustar todavía al cuerpo de nadie; la guardia se escribe de modo que el ajuste la deje igual."""
    v=None
    if isinstance(p,tuple): p,v=p
    if p[0]=='G' and (len(p)==1 or p[1] in '-0123456789'):
      q=comp(G[n]); dh,dp=EST[n]; q['h']=float(q['h'])-dh; a=V3(q['pecho']); q['pecho']=(a[0],a[1]-dp,a[2]); 
      if len(p)>1: v=float(p[1:])+float(q.get('vuelta',0))
    else: q=comp(Z[p])
    if n=='pulpo': q={**BACULO,**q}
    if v is not None: q['vuelta']=v
    return q
  def mz(a,b,por,t):
    """Mezcla dos posturas, cada parte del cuerpo a su propio paso."""
    ks=set(a)|set(b); a={**{k:b[k] for k in ks if k not in a},**a}; b={**{k:a[k] for k in ks if k not in b},**b}; hechas={}; o={}
    for k in ks:
      q=por.get(k,t); m=hechas.setdefault(q,None) or mezcla(a,b,q); hechas[q]=m; o[k]=m[k]
    return o
  # ================================================================= BÁCULO del Maestre: lo blande el tentáculo que lo carga; en los demás golpes se queda atrás
  def puno_en(A,d,s):      # dónde va la mano para empuñar el báculo a s de su agarre (la talla de sus brazos ya descontada)
    d=V3(d)/np.linalg.norm(d); q=V3(A)+d*s; return (q[0]/.915,q[1]/1.018,q[2]/1.018)
  P('a_bac0','a_bac0',bac=1.,pbas=(.54,.14,-.36),dbas=(-.06,.26,-.96)); P('a_bac','a_bac',lanza=0.,bac=1.,pbas=(.44,.28,.60),dbas=(-.18,.02,1.)); P('a_bac1','a_bac',lanza=0.,bac=1.,pbas=(.14,.30,.72),dbas=(-.85,.0,.62),pecho=(84,-8,4))
  a0,d0=(.50,.40,-.10),(.02,.80,-.60); a1,d1=(.42,-.02,.74),(-.10,-.30,.95)      # descendente: la mano y el tentáculo lo empuñan juntos
  P('a_des0','latigo0',bac=1.,pbas=a0,dbas=d0,h=.89,z=-.07,pel=(24,2,0),pecho=(44,8,-4),mn=puno_en(a0,d0,-.34),cn=(1.,-.7,-.3),dn=(-.1,.9,.3),fn=(-1.,0,0),mf=(-.20,.10,.52),cf=(-.8,-.8,.2),df=(.1,.6,.9))
  P('a_des','latigo3',lanza=0.,bac=1.,pbas=a1,dbas=d1,h=.80,mn=puno_en(a1,d1,-.30),cn=(1.,-.3,-.4),dn=(-.1,.35,1.),fn=(-1.,0,0),mf=(-.26,-.12,.40),cf=(-1.,-.4,-.2),df=(.2,.3,1.))
  P('a_pic','a_pic',lanza=0.,bac=1.,pbas=(.50,-.04,.50),dbas=(-.10,-.66,.74))
  P('a_ola0','a_ola0',mn=(.62,.48,.10),mf=(-.60,.50,.14)); P('a_gei','a_gei',mn=(.30,.42,.50),mf=(-.30,.44,.52),lanza=.6)
  for q in('a_coz','a_dra'): P(q,q,lanza=0.)
  R['pulpo']['fhp']=[k_(.6,'a_des0','fuerza'),k_(1,'a_des','grito'),k_(2,'a_des','fuerza')]
  R['pulpo']['bhp']=[k_(.6,'a_bac0','fuerza'),k_(1,'a_bac','grito'),k_(1.6,'a_bac1','grito')]
  for a,b in(('a_bac1','a_bac'),('a_des0','mazo0'),('a_des','mazo0')): [q.add(a) for q in(PALMAS,PUNOS) if b in q]
  mas=lambda q,**k:{**q,**{c:(V3(q[c])+V3(v) if np.ndim(v) else float(q[c])+v) for c,v in k.items()}}
  def nombre(n,m,s,origen):
    x=f'{n}.{m}.{s}'; o=origen[0] if isinstance(origen,tuple) else origen
    if o in PALMAS: PALMAS.add(x)
    elif o in PUNOS: PUNOS.add(x)
    return x
  def fases(n,m,ks):
    E=ESTILO[n]; c=[i for i,k in enumerate(ks) if abs(k[0]-1)<.02]
    if not c or c[0]==0: return ks
    c=c[0]; k0,k1=ks[c-1],ks[c]; nd=lambda p:p if isinstance(p,str) else p[0]
    if not isinstance(nd(k0[1]),str) or not isinstance(nd(k1[1]),str) or '#' in nd(k0[1])+nd(k1[1]): return ks
    A,C=cruda(n,k0[1]),cruda(n,k1[1])
    if abs(float(A['vuelta'])-float(C['vuelta']))>70 or k1[3].get('rot') or abs(k1[3].get('y',0)-k0[3].get('y',0))>.18: return ks      # giros y saltos ya traen su propio impulso
    aire=m in('ap','ak'); bajo=m[0]=='d' and m!='dhp'
    base=cruda(n,'agachado' if m[0]=='d' else 'caidaaire' if aire else 'G')
    # qué miembro pega
    mov=lambda k:np.linalg.norm(V3(C[k])-V3(A[k])); pies={k:float(C[k][1]) for k in('pn','pf')}; pat=max(pies,key=lambda k:mov(k)+pies[k]*.6); patada=m[-1]=='k' and pies[pat]>.24 and mov(pat)>.22
    if patada: g=pat; o_='pf' if pat=='pn' else 'pn'; mio={g,'t'+g[1],'r'+g[1]}
    else: g='mn' if mov('mn')>=mov('mf') else 'mf'; o_='mf' if g=='mn' else 'mn'; mio={g,'c'+g[1],'d'+g[1],'f'+g[1]}
    o=list(ks[:c-1]); t0=k0[0]; e0=k0[2] if k0[2]!='normal' else 'serio'; e1=k1[2]; to0,to1=k0[3],k1[3]; dife=lambda k,a,b:V3(b[k])-V3(a[k])
    bac=n=='pulpo' and float(C.get('bac',0))>0      # el báculo y la mano que lo lleva van a un mismo paso
    # 1. carga: llega, y se echa un poco más atrás antes de soltar
    at=E['atras']*(.7 if m in('lp','lk','dlp','dlk') else 1.); A2=dict(A); 
    for k in('pel','pecho'): A2[k]=V3(A[k])-np.clip(dife(k,A,C)*at,-9,9)
    if not patada and not bac: A2[g]=V3(A[g])-np.clip(dife(g,A,C)*at*.55,-.07,.07)
    A2['z']=float(A['z'])-.016*(1 if not aire else 0); A2['h']=float(A['h'])-(.012 if not aire else 0)
    Z[nombre(n,m,'a',k0[1])]=A2
    ant=ks[c-2][0] if c>=2 else 0.; largo=t0-ant; justo=t0>.70      # si antes de la carga ya había otra postura, se respeta su turno
    if justo: o.append(k0)
    else: o.append(k_(ant+largo*.58 if largo>=.34 else t0,k0[1],e0,**to0)); o.append(k_(min(.66,max(t0+.03,o[-1][0]+.10)),nombre(n,m,'a',k0[1]),e0,**to0))
    # 2. la cadera ya va en camino y la mano todavía no
    ca=E['cadera']; po={'pel':ca,'z':.62,'h':.55,'x':.6,'pecho':ca*.46,'cab':.62,'cabo':.5,'vuelta':.55,o_:.42,'lanza':.10,'onda':.4,'bac':.6,'pbas':.40,'dbas':.24}
    if patada: po.update({g:.40,'t'+g[1]:.35,'r'+g[1]:.6,o_:.85,'t'+o_[1]:.85,'r'+o_[1]:.85,'mn':.45,'mf':.45,'pecho':ca*.62})
    else: po.update({g:.17,'c'+g[1]:.35,'d'+g[1]:.35,'f'+g[1]:.4,'pn':.72,'pf':.72,'tn':.8,'tf':.8,'rn':.7,'rf':.7})
    if bac: po.update({k:.30 for k in('mn','cn','dn','fn','pbas','dbas')},bac=1.)
    pre=mz(A2,C,po,.45); pre['h']=float(pre['h'])-(.010 if not aire else 0)
    if patada: pre[g]=V3(pre[g])+V3((0,.05 if float(C[g][1])>.5 else .02,0))
    Z[nombre(n,m,'b',k1[1])]=pre; o.append(k_(.81 if not justo else (t0+1)/2,nombre(n,m,'b',k1[1]),e1,**{k:(to0.get(k,0)*.4+to1.get(k,0)*.6) for k in set(to0)|set(to1)}))
    # 3. contacto
    o.append(k1); sig=ks[c+1:]; propio=[k for k in sig if 1.02<k[0]<1.99 and nd(k[1])!=nd(k1[1])]
    # 4. se pasa de largo con el peso del golpe
    pa=E['pasa']*(.55 if m in('lp','lk','dlp','dlk') else 1.)
    if propio: o+=[k for k in sig if k[0]<=2.02]; fin=o[-1]; F_=cruda(n,fin[1]); fe=fin
    else:
      F_=dict(C); d=lambda k,l:np.clip(dife(k,pre,C)*pa*1.5,-l,l)
      F_['pecho']=V3(C['pecho'])+d('pecho',16); F_['pel']=V3(C['pel'])+d('pel',10); F_['vuelta']=float(C['vuelta'])+float(np.clip((float(C['vuelta'])-float(pre['vuelta']))*pa,-8,8))
      if patada: q=dife(g,pre,C); q[2]*=.25; F_[g]=V3(C[g])+np.clip(q*pa*1.15,-.16,.16)
      else:
        q=dife(g,pre,C); q[2]*=-.10; q[1]=q[1]*.8-.05; q=np.clip(q*pa*1.6,-.20,.20); F_[g]=V3(C[g])+q
        if bac: F_['pbas']=V3(C['pbas'])+q*(.915,1.018,1.018); F_['dbas']=V3(C['dbas'])+V3((0,-.10,0))
      if not aire: F_['z']=float(C['z'])+.018; F_['h']=float(C['h'])-.013
      nf=nombre(n,m,'c',k1[1]); Z[nf]=F_; fe=k_(1.72,nf,'fuerza' if e1!='grito' else 'grito',**to1); o.append(fe)
    # 5. recoge: la cadera regresa antes que los hombros
    ta=E['tarda']+(.06 if patada else 0); cola=[k for k in sig if k[0]>2.05]
    if aire: o+=cola or [k_(3,'caidaaire')]; return o
    if patada and float(C[g][1])>.5 and not any(nd(k[1]) in('camara',) for k in cola):
      rec=mz(F_,base,{'pel':.45,'pecho':.50,'h':.25,'z':.30,g:.46,o_:.30,'t'+o_[1]:.4,'mn':.5,'mf':.5,'vuelta':.5},.45); rec[g]=V3(rec[g])+V3((0,.16,-.06)); nr=nombre(n,m,'d',k1[1]); Z[nr]=rec; o.append(k_(ta,nr,'fuerza'))
    elif cola and cola[0][0]<2.62 and nd(cola[0][1])[0]!='G' and nd(cola[0][1])!='agachado': o.append(cola[0]); cola=cola[1:]
    else: rec=mz(F_,base,{'pel':.60,'pecho':.42,'h':.34,'z':.42,g:.52,o_:.55,'pn':.35,'pf':.35,'tn':.4,'tf':.4,'vuelta':.55,'lanza':.7,'lengua':.8},.5); rec['h']=float(rec['h'])-E['hunde']*.6; (bac and rec.update(bac=.8,pbas=(.50,-.40,-.10),dbas=(-.04,.22,.9))); nr=nombre(n,m,'d',k1[1]); Z[nr]=rec; o.append(k_(ta,nr,'fuerza'))
    # 6. cae en guardia con peso y se acomoda
    if not(m[0]=='d' and any(nd(k[1])=='agachado' for k in cola)) and not any(isinstance(k[1],str) and k[1][0]=='G' and len(k[1])>1 for k in cola):
      f_=dict(base); f_['h']=float(base['h'])-E['hunde']; f_['pecho']=V3(base['pecho'])+V3((-np.sign(float(dife('pecho',A,C)[0]))*5,-4,0)); f_['cab']=V3(base['cab'])+V3((0,-2,0)); ns=nombre(n,m,'e','jab0' if nd(k1[1]) in PUNOS else nd(k1[1])); Z[ns]=f_; o+=[k for k in cola if k[0]<2.6]; o.append(k_(max(2.62,ta+.26),ns,'serio'))
    else: o+=cola
    return sorted(o,key=lambda k:k[0])
  hechas={}
  for n in ESTILO:
    for m in PEGA:
      s=R[n].get(m)
      if s is None: continue
      ks=S[s] if isinstance(s,str) else s; q=fases(n,m,ks); hechas[(n,m)]=q is not ks; R[n][m]=q
  instala.hechas=hechas
  # ================================================================= TORNILLO de La Muerte Rosa: gira sobre su propio eje, como barrena, siempre de cara al rival
  from anat import giro
  W0=giro(0); gl=lambda t:W0.T@giro(*t)      # en el marco del cuerpo: x a su lado, y arriba, z al frente
  def angulos(R):      # gl(y,p,r) → y,p,r
    R=W0@R; s2,f_=R[:,0],R[:,2]; a_=math.atan2(f_[2],f_[0]); b_=math.asin(float(np.clip(f_[1],-1,1))); s_=V3((-math.sin(a_),0,math.cos(a_))); y_=np.cross(s_,f_); return tuple(math.degrees(v) for v in(a_,b_,math.atan2(float(s2@y_),float(s2@s_))))
  assert np.allclose(gl(angulos(gl((20,-60,30)))),gl((20,-60,30)),atol=1e-6)
  def barrena(p,th,cad=.98):
    """La misma postura girada th grados alrededor del espinazo, con brazos y piernas incluidos."""
    q={k:(V3(v) if np.ndim(v) else v) for k,v in p.items()}; Rp=gl(q['pel']); ej=Rp[:,1]; c,s_=math.cos(math.radians(th)),math.sin(math.radians(th)); K_=np.array([[0,-ej[2],ej[1]],[ej[2],0,-ej[0]],[-ej[1],ej[0],0]]); Q=np.eye(3)*c+s_*K_+(1-c)*np.outer(ej,ej); o=dict(q)
    for k in('pel','pecho','cab'): o[k]=angulos(Q@gl(q[k]))
    for k in('mn','mf','cn','cf','dn','df','fn','ff','rn','rf'):
      if k in q: o[k]=tuple(Q@V3(q[k]))
    C_=V3((q.get('x',0.),q['h'],q.get('z',0.)))
    for k,t in(('pn','tn'),('pf','tf')):
      o[k]=tuple(C_+Q@(V3(q[k])-C_)); y,pi=np.radians(q[t]); d=Q@V3((math.sin(y)*math.cos(pi),math.sin(pi),math.cos(y)*math.cos(pi))); o[t]=(math.degrees(math.atan2(d[0],d[2])),math.degrees(math.asin(float(np.clip(d[1],-1,1)))))
    return o
  tb=comp(Z['tope']); tb.update(pel=(0,-80,0),pecho=(0,-84,0),cab=(2,-70,0),mn=(.24,-.02,-.30),mf=(-.24,.0,-.28),dn=(.05,0,-1.),df=(-.05,0,-1.),pn=(.09,1.0,-.84),pf=(-.08,.98,-.86),rn=(.2,-1.,0),rf=(-.2,-1.,0),vuelta=0.)
  for i in range(8): Z['barrena%d'%i]=barrena(tb,45*i)
  P('barrenacae',comp(Z['levanta']),h=.56,z=.02,pel=(4,-50,0),pecho=(10,-66,0),cab=(4,-24,0),mn=(.28,-.40,.30),cn=(1.,.3,-.4),dn=(.1,-.3,1.),fn=(0,-1.,.1),mf=(-.28,-.38,.32),cf=(-1.,.3,-.4),df=(-.1,-.3,1.),ff=(0,-1.,.1),pn=(.17,.16,-.74),rn=(.3,-1.,.3),tn=(4,-62),pf=(-.18,.15,-.68),rf=(-.3,-1.,.3),tf=(-4,-60),vuelta=0.); PALMAS.add('barrenacae')
  S['tornillo']=[k_(.5,'rodillaaire0','fuerza')]+[k_(1+i/8,'barrena%d'%(i%8),'grito',y=.52-.02*i) for i in range(9)]+[k_(2.22,'barrenacae','fuerza'),k_(2.6,'levanta')]; R['ajolote']['end3']='tornillo'
  # la coz que termina el giro: la pierna vuelve por el costado, rodeando la cadera, no a través de ella
  for n in('gato','ajolote'):
    ks=R[n]['bhk']; c=next(k for k in ks if k[1]==f'{n}.bhk.c'); F_=Z[c[1]]; g='pn' if float(F_['pn'][1])>float(F_['pf'][1]) else 'pf'; la=1 if g=='pn' else -1; cam=comp(Z['camara']); cam['vuelta']=-300.; me=mz(F_,cam,{},.50); me[g]=V3((la*.46,.60,-.12)); me['r'+g[1]]=V3((la*1.,.30,.35)); me['t'+g[1]]=V3((la*52,-24)); Z[f'{n}.bhk.m']=me
    i=ks.index(c); R[n]['bhk']=ks[:i+1]+[k_(2.12,f'{n}.bhk.m','fuerza')]+ks[i+1:]
  for m,x in list(R['ajolote'].items()):      # los clips que lo usan por nombre
    if x=='tornillo': R['ajolote'][m]=S['tornillo']
  # ================================================================= CONTRAATAQUE: leer, desviar y castigar
  MU=dict(mn=(.26,-.20,.06),cn=(1.,-.2,-.8),dn=(-.3,-.1,.9))
  P('x_tat1','t_arc0',h=.72,pel=(24,-4,0),pecho=(56,-6,0),cab=(4,-8,0),mf=(-.05,.34,.46),cf=(-1.,-.4,.1),df=(-.5,1.,.1),ff=(0,.2,-1.),**MU); P('x_tat2','rodilla',h=.93,z=.20,pecho=(20,6,4),mf=(-.02,.36,.62),cf=(-.8,-.8,0),df=(0,1.,.5),ff=(0,.3,-1.),**MU)
  P('x_ros1','esquiva',h=.56,x=-.05,pel=(-14,-20,12),pecho=(-26,-52,20),mn=(.26,.02,.30),mf=(-.26,.06,.34)); P('x_ros2','cabeza',h=.84,z=.24,cabo=(0,.0,.09)); P('x_ros3','x_ros2',h=.86,z=.18,pel=(-6,8,0),pecho=(-6,8,0),cab=(4,4,0),mn=(.46,.24,-.02),mf=(-.44,.26,.06),dn=(.4,.8,.2),df=(-.4,.8,.2),cn=(1.,-.2,-.3),cf=(-1.,-.2,-.3))
  P('x_kur1','clinch',h=.84,z=.02,pel=(18,-6,0),pecho=(44,-16,4),mn=(.24,-.18,.36),mf=(-.06,-.10,.50),dn=(-.6,.1,.8),df=(.6,.1,.8),pf=(-.20,.12,.30))
  P('x_adn1','o_mur',h=.76,pel=(22,2,0),pecho=(48,-4,0),mf=(-.10,.26,.46),cf=(-1.,-.4,.2),df=(.2,1.,.2),mn=(.40,-.20,-.04),dn=(.2,-.2,.8)); P('x_adn2','garraarriba',h=.93,z=.22,pel=(-30,2,6),pecho=(-58,0,8),mn=(-.10,.42,.54),dn=(-.5,.8,.5),mf=(-.32,-.10,.06))
  P('x_ryd1','t4_sik0',h=.50,x=-.05,pel=(20,-30,10),pecho=(46,-58,16),mf=(-.10,.22,.44),df=(.2,1.,.3),ff=(0,.3,-1.))
  P('x_nei1','p_nub0',h=.58,x=.05,pel=(16,-12,0),pecho=(40,-20,0),cab=(4,0,0),mf=(-.06,.30,.50),df=(-.3,1.,.2),mn=(.40,.30,.02),dn=(.2,.9,.3),pn=(.44,.10,-.24),pf=(-.36,.10,.34),rn=(1.,.2,.7),rf=(-.8,.4,1.),tn=(46,0),tf=(-18,0)); P('x_nei2','t4_des',h=.54,z=.20,pecho=(-26,-52,0),mn=(-.02,-.02,.68),dn=(-.2,-.7,.8),mf=(-.36,.10,.16),pn=(.44,.10,-.30),pf=(-.36,.10,.46),rn=(1.,.2,.7),rf=(-.8,.4,1.),tn=(46,0),tf=(-18,0)); P('x_nei3','x_nei2',h=.50,pecho=(-34,-66,0),mn=(-.06,-.40,.50),dn=(-.2,-1.,.4))
  P('x_and1','manga1',lanza=.42,onda=.25); P('x_and2','manga2',lanza=.70,onda=.60,h=.78); P('x_and3','a_kra',h=.76,pecho=(-14,-18,0),onda=.45)
  PALMAS.update({'x_tat1','x_tat2','x_adn1','x_adn2','x_ryd1','x_nei1','x_nei2','x_nei3','x_and1','x_and2','x_and3','x_ros1'})
  CONTRA=dict(
   gato=[k_(0,'cubre','serio'),k_(.32,'g_vib0','serio'),k_(.56,'g_vib1','grito'),k_(.80,'g_cie0','fuerza'),k_(1,'g_cie','grito'),k_(1.6,'g_cie2','grito',y=.06),k_(2.1,'g_cie2','fuerza',y=.02),k_(2.55,'camara')],
   caballo=[k_(0,'cubre','serio'),k_(.36,'x_tat1','serio'),k_(.72,'t_arc0','fuerza'),k_(1,'x_tat2','grito'),k_(1.7,'x_tat2','fuerza'),k_(2.4,'t_cho0','fuerza')],
   ajolote=[k_(0,'cubre','serio'),k_(.36,'x_ros1','serio'),k_(.74,'cabeza0','fuerza'),k_(1,'x_ros2','grito'),k_(1.5,'x_ros2','fuerza'),k_(2.15,'x_ros3','feliz'),k_(2.6,'x_ros3','feliz')],
   perro=[k_(0,'cubre','serio'),k_(.30,'z_wv1','serio'),k_(.56,'z_wv2','serio'),k_(.80,'carga','fuerza'),k_(1,'upper','grito'),k_(1.6,'upper2','grito'),k_(2.3,'cz6','fuerza')],
   cuervo=[k_(0,'cubre','serio'),k_(.36,'x_kur1','fuerza'),k_(.74,'codoarriba0','fuerza'),k_(1,'codocae','grito'),k_(1.7,'codocae','fuerza'),k_(2.4,'cd6','fuerza')],
   panda=[k_(0,'cubre','serio'),k_(.32,'manga1','serio'),k_(.58,'manga2','serio'),k_(.80,'p_tao1','fuerza'),k_(1,'p_tao','grito'),k_(1.8,'p_tao','fuerza'),k_(2.45,'manga2','serio')],
   oso=[k_(0,'cubre','serio'),k_(.40,'x_adn1','serio'),k_(.76,'garraarriba0','fuerza'),k_(1,'x_adn2','grito'),k_(1.8,'x_adn2','fuerza')],
   mono=[k_(0,'cubre','serio'),k_(.36,'m_esq','serio'),k_(.70,('compas0',-80),'fuerza'),k_(1,'compas','grito'),k_(1.6,'compas2','grito'),k_(2.3,('compas0',-300)),k_(3,'G-360')],
   tigre=[k_(0,'cubre','serio'),k_(.36,'x_ryd1','serio'),k_(.72,'t4_des0','fuerza'),k_(1,'t4_tri2','grito'),k_(1.5,'t4_des','grito'),k_(2.1,'t4_des','fuerza'),k_(2.55,'acecho','serio')],
   rana=[k_(0,'cubre','serio'),k_(.38,'x_nei1','serio'),k_(.72,'x_nei1','fuerza'),k_(1,'x_nei2','grito'),k_(1.6,'x_nei3','grito'),k_(2.2,'x_nei3','fuerza')],
   pulpo=[k_(0,'cubre','serio'),k_(.32,'x_and1','serio'),k_(.62,'x_and2','serio'),k_(.82,'a_kra0','fuerza'),k_(1,'a_kra','grito'),k_(1.7,'x_and3','fuerza'),k_(2.4,'x_and2','serio')])
  # ================================================================= DERROTA: cada quien se rinde a su manera (tiempo 0 a 3)
  HI=Z['hincado']; UNA=dict(pn=(.20,.10,-.40),rn=(.2,-.7,.9),tn=(4,-80),pf=(-.20,.10,.34),rf=(-.3,.8,1.),tf=(-6,0))      # una rodilla en el piso
  P('y_cae',HI,h=.70,z=-.04,pel=(6,-10,0),pecho=(14,-34,0),cab=(8,-22,6),mn=(.26,-.34,.14),mf=(-.26,-.30,.20),pn=(.24,.10,-.30),rn=(.3,-.2,1.),tn=(20,-30),pf=(-.20,.10,.26),rf=(-.3,.4,1.),tf=(-6,0))
  # Lucy: hinca una rodilla, puño al piso; aprieta y baja la mirada
  P('y_gat1',HI,h=.52,z=.02,**UNA,pel=(2,-16,0),pecho=(8,-44,0),cab=(6,-34,4),mn=(.10,-.52,.34),cn=(1.,.2,-.3),dn=(-.1,-1.,.2),mf=(-.10,-.20,.40),cf=(-1.,-.2,0),df=(.6,-.3,.7)); P('y_gat2','y_gat1',h=.50,pecho=(8,-56,0),cab=(2,-52,2)); P('y_gat3','y_gat2',cab=(16,-30,8),pecho=(12,-50,0))
  # Tatti: saluda con el puño en la palma y se hinca con la espalda recta
  P('y_cab1','G' if 'G' in Z else HI,**{**G['caballo'],'h':.90,'pel':(4,-4,0),'pecho':(12,-24,0),'cab':(4,-24,0),'mn':(.05,.02,.36),'cn':(1.,-.1,.2),'dn':(-1.,.5,.1),'mf':(-.06,.02,.38),'cf':(-1.,-.1,.2),'df':(.7,1.,.1),'ff':(0,.1,-1.),'pn':(.12,.10,-.10),'pf':(-.11,.10,.12),'tn':(26,0),'tf':(-8,0)}); P('y_cab2',HI,h=.54,**UNA,pel=(4,-4,0),pecho=(12,-26,0),cab=(4,-34,0),mn=(.05,.0,.36),cn=(1.,-.1,.2),dn=(-1.,.5,.1),mf=(-.06,.0,.38),cf=(-1.,-.1,.2),df=(.7,1.,.1),ff=(0,.1,-1.)); P('y_cab3','y_cab2',h=.53,pecho=(12,-38,0),cab=(4,-48,0),mn=(.05,-.06,.36),mf=(-.06,-.06,.38))
  # La Muerte Rosa: cae de rodillas y se tapa la máscara
  P('y_ajo1',HI,h=.50,pecho=(18,-12,0),cab=(10,6,4),mn=(.34,.30,.24),cn=(1.,-.3,-.2),dn=(-.2,1.,.2),fn=(0,.2,-1.),mf=(-.32,.32,.28),cf=(-1.,-.3,-.2),df=(.2,1.,.2),ff=(0,.2,-1.)); P('y_ajo2',HI,h=.47,pecho=(16,-34,0),cab=(8,-32,0),mn=(.09,.20,.30),cn=(1.,-.7,.1),dn=(-.5,1.,-.1),fn=(-.1,-.2,-1.),mf=(-.11,.20,.32),cf=(-1.,-.7,.1),df=(.5,1.,-.1),ff=(.1,-.2,-1.)); P('y_ajo3','y_ajo2',h=.46,pecho=(20,-42,5),cab=(12,-40,7))
  # Zac: se sienta sobre los talones, golpea el piso con el guante
  P('y_per1',HI,h=.50,**UNA,pecho=(6,-30,0),cab=(8,-22,4),mn=(.36,.10,.10),cn=(1.,-.2,-.5),dn=(.2,.6,.5),mf=(-.22,-.30,.30)); P('y_per2','y_per1',h=.48,pecho=(-8,-52,0),cab=(4,-44,2),mn=(.12,-.50,.40),cn=(1.,.2,-.3),dn=(-.1,-1.,.3)); P('y_per3','y_per2',h=.48,pecho=(-2,-46,0),cab=(14,-34,8))
  # Kure: se cubre con las alas
  P('y_cue1',HI,h=.52,**UNA,pecho=(14,-20,0),cab=(8,-20,0),mn=(.46,.20,.10),cn=(1.,-.3,-.4),dn=(.6,.5,.3),mf=(-.44,.24,.16),cf=(-1.,-.3,-.4),df=(-.6,.5,.3)); P('y_cue2',HI,h=.47,**UNA,pecho=(8,-54,0),cab=(4,-58,0),mn=(-.06,.12,.34),cn=(1.,.3,.4),dn=(-1.,.4,-.1),mf=(.04,.06,.38),cf=(-1.,.3,.4),df=(1.,.4,-.1)); P('y_cue3','y_cue2',h=.46,pecho=(8,-60,0))
  # Pam Pam: se sienta de golpe y suspira
  P('y_pan1','p_rio0',h=.40,pecho=(10,-8,0),cab=(8,10,0),mn=(.42,.10,.14),dn=(.6,.6,.4),cn=(1.,-.2,-.4),mf=(-.40,.14,.20),df=(-.6,.6,.4),cf=(-1.,-.2,-.4),pn=(.26,.24,.62),pf=(-.26,.28,.64)); P('y_pan2','p_rio0',h=.30,z=-.06,pel=(4,8,0),pecho=(12,-20,0),cab=(8,-24,6),pn=(.30,.16,.62),pf=(-.30,.18,.64),rn=(.8,1.,.2),rf=(-.8,1.,.2),tn=(20,40),tf=(-20,40),mn=(.24,-.26,.36),cn=(1.,-.3,0),dn=(.0,-.6,.8),mf=(-.24,-.22,.40),cf=(-1.,-.3,0),df=(0,-.6,.8)); P('y_pan3','y_pan2',pecho=(12,-28,-4),cab=(10,-36,-4),h=.295)
  # Adán: manos en los muslos, respira hondo y agacha la cabeza
  P('y_oso1',HI,h=.56,**UNA,pecho=(12,-24,0),cab=(8,-12,4),mn=(.28,-.30,.18),mf=(-.26,-.24,.34),df=(0,-.8,.6)); P('y_oso2',HI,h=.53,pel=(6,-8,0),pecho=(12,-40,0),cab=(6,-46,2),mn=(.28,-.38,.22),cn=(1.,.2,-.2),dn=(-.2,-1.,.3),mf=(-.28,-.36,.26),cf=(-1.,.2,-.2),df=(.2,-1.,.3)); P('y_oso3','y_oso2',h=.545,pecho=(12,-32,0),cab=(8,-36,2))
  # Marc: en cuclillas, manotazo al piso y mano a la cabeza
  P('y_mon1','agachado',h=.44,pel=(6,-20,0),pecho=(10,-52,0),cab=(8,-20,6),mn=(.24,-.36,.36),cn=(1.,0,-.3),dn=(0,-1.,.3),mf=(-.30,.24,.20),cf=(-1.,-.1,-.3),df=(.2,1.,.2),pn=(.28,.10,-.04),pf=(-.28,.10,.18),rn=(1.,.6,.6),rf=(-1.,.6,.6),tn=(40,0),tf=(-30,0)); P('y_mon2','y_mon1',h=.42,pecho=(12,-60,0),cab=(8,-34,8),mn=(.24,-.40,.34),mf=(-.16,-.40,.42),df=(0,-1.,.3)); P('y_mon3','y_mon2',cab=(14,-28,-6),mf=(-.16,.25,.16),cf=(-1.,-.2,0),df=(.5,.6,-.3),ff=(0,-1.,-.2))
  # Ryder: en cuatro patas, las garras clavadas; todavía gruñe
  P('y_tig1','o_cua1',h=.44,pecho=(10,-72,0),cab=(6,-14,0)); P('y_tig2','o_cua1',h=.38,z=-.04,pel=(4,-66,0),pecho=(6,-88,0),cab=(4,-40,4),mn=(.24,-.46,.36),mf=(-.24,-.44,.40),dn=(0,-.4,1.),df=(0,-.4,1.),pn=(.22,.10,-.40),pf=(-.22,.10,-.36),rn=(.4,-.4,1.),rf=(-.4,-.4,1.),tn=(6,-80),tf=(-6,-80)); P('y_tig3','y_tig2',cab=(10,-14,6),pecho=(8,-82,0),h=.40)
  # Neil: reverencia de sumo, en cuclillas y con las manos en las rodillas
  P('y_ran1','agachado',**{**{k:v for k,v in G['rana'].items()},'h':.52,'pecho':(12,-26,0),'cab':(2,2,0),'mn':(.36,-.24,.30),'cn':(1.,-.1,-.4),'dn':(-.2,-.8,.4),'mf':(-.32,-.22,.36),'cf':(-1.,-.1,-.4),'df':(.2,-.8,.4)}); P('y_ran2','y_ran1',h=.46,pecho=(12,-52,0),cab=(4,-34,0),papada=0.); P('y_ran3','y_ran2',h=.465,pecho=(12,-46,0),cab=(4,-26,0),papada=1.)
  # Maestre Andre: se hinca en seiza y hace la reverencia del tatami
  P('y_pul1',HI,h=.50,pecho=(12,-14,0),cab=(6,-12,0),mn=(.18,-.28,.28),mf=(-.18,-.26,.32),dn=(-.2,-.6,.8),df=(.2,-.6,.8)); P('y_pul2',HI,h=.40,z=-.10,pel=(4,-24,0),pecho=(8,-70,0),cab=(6,-52,0),mn=(.14,-.50,.46),cn=(1.,.2,-.3),dn=(-.3,-.5,1.),mf=(-.14,-.48,.50),cf=(-1.,.2,-.3),df=(.3,-.5,1.),pn=(.20,.10,-.44),pf=(-.18,.10,-.36)); P('y_pul3','y_pul2',h=.41,pecho=(8,-62,0),cab=(6,-42,0))
  PALMAS.update({'y_cab1','y_cab2','y_cab3','y_ajo1','y_ajo2','y_ajo3','y_pan1','y_pan2','y_pan3','y_oso1','y_oso2','y_oso3','y_mon1','y_mon2','y_mon3','y_tig1','y_tig2','y_tig3','y_ran1','y_ran2','y_ran3','y_pul1','y_pul2','y_pul3','y_cae'})
  D=lambda a,b,c,e1,e2,e3:[k_(0,'G'),k_(.35,'y_cae','cansado'),k_(.9,a,e1),k_(1.45,b,e2),k_(2.2,c,e3),k_(3,b,e2)]
  DERROTA=dict(gato=D('y_gat1','y_gat2','y_gat3','fuerza','dolor','triste'),caballo=[k_(0,'G'),k_(.5,'y_cab1','serio'),k_(1.0,'y_cab1','cerrado'),k_(1.7,'y_cab2','cerrado'),k_(2.3,'y_cab3','triste'),k_(3,'y_cab3','cerrado')],ajolote=D('y_ajo1','y_ajo2','y_ajo3','dolor','llora','llora'),
   perro=D('y_per1','y_per2','y_per3','dolor','dolor','cansado'),cuervo=D('y_cue1','y_cue2','y_cue3','cansado','cerrado','cerrado'),panda=[k_(0,'G'),k_(.35,'y_cae','cansado'),k_(.8,'y_pan1','susto'),k_(1.3,'y_pan2','cansado'),k_(2.2,'y_pan3','harto'),k_(3,'y_pan2','harto')],oso=D('y_oso1','y_oso2','y_oso3','fuerza','cansado','cerrado'),
   mono=D('y_mon1','y_mon2','y_mon3','grito','dolor','pena'),tigre=D('y_tig1','y_tig2','y_tig3','grito','cansado','fuerza'),rana=D('y_ran1','y_ran2','y_ran3','serio','cerrado','cerrado'),pulpo=D('y_pul1','y_pul2','y_pul3','serio','cerrado','cerrado'))
  return CONTRA,DERROTA
