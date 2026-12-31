"""Pasa la escultura a dibujo: tinta con grosor variable, tramado, pelo trazo a trazo y aguada de color sobre papel."""
import numpy as np, cv2, ctypes, math, cairocffi as cairo
import os; _l=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'esc.so')); F=np.float32
def contorno_(ok,ext,detalle):
  """Contorno exterior grueso; donde la figura es muy delgada (filamentos, púas, puntas) la línea adelgaza para no taparla."""
  E=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,2*n+1)); o=ok.astype(np.uint8); k3=np.ones((3,3)); fino=(o>0)&(cv2.morphologyEx(o,cv2.MORPH_OPEN,E(max(2,int(round(2.6*detalle)))))==0); fino=sin_motas(fino.astype(F),int(4*detalle**2))>.5; cerca=cv2.dilate(fino.astype(np.uint8),E(max(2,int(round(1.8*detalle)))))>0
  bor=(o==0)&(cv2.dilate(o,k3)>0); lej=cv2.distanceTransform((~fino).astype(np.uint8),cv2.DIST_L2,3)>6.5*detalle if fino.any() else np.ones_like(bor); g=cv2.dilate((bor&lej).astype(F),E(int(round(ext*detalle)))); f=cv2.dilate((bor&~lej).astype(F),E(max(1,int(round(.75*detalle))))); zo=~lej; return np.maximum(g*(~cerca),f),zo
def _r(A,cam,cx,cy,sc,W,H,deep):
  D=np.zeros((H,W),F); N=np.zeros((H,W,3),F); I=np.zeros((H,W),np.int32); M=np.full((H,W),-1,np.int32); AO=np.ones((H,W),F); p=lambda a:a.ctypes.data_as(ctypes.c_void_p); A=np.ascontiguousarray(A); cam=np.ascontiguousarray(cam,F)
  _l.render(p(A),len(A),p(cam),ctypes.c_float(cx),ctypes.c_float(cy),ctypes.c_float(sc),W,H,p(D),p(N),p(I),p(M),p(AO),deep); return D,N,I,M,AO
def camara(d,up=(0,1,0)): z=np.float64(d)/np.linalg.norm(d); x=np.cross(up,z); x/=np.linalg.norm(x); return np.array([x,np.cross(z,x),z])
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def alisa(a,reg,sig,it=2): H,W=a.shape; p=lambda q:q.ctypes.data_as(ctypes.c_void_p); _l.suaviza(p(a),p(reg),p(sig),W,H,it); return a
def adelgaza(m,rmax):
  """Ninguna línea interior pasa de cierto grosor: donde se hacía mancha queda su eje, redibujado a pincel."""
  b=(m>.35).astype(np.uint8)
  if not b.any(): return m
  dt=cv2.distanceTransform(b,cv2.DIST_L2,3); eje=(dt>=cv2.dilate(dt,np.ones((3,3)))-.25)&(b>0); gr=eje&(dt>rmax)
  if not gr.any(): return m
  zona=cv2.dilate(gr.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(dt.max())+3,)*2))>0; k=int(round(rmax)); fino=cv2.dilate((eje&zona).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k-1,2*k-1)))>0; return np.where(zona,np.where(fino&(b>0),m,0),m)
def sin_motas(m,area,guarda=None):
  """Quita rayitas y puntos sueltos: solo queda la línea que dice algo."""
  b=(m>.35).astype(np.uint8); n,L,S,_=cv2.connectedComponentsWithStats(b,connectivity=8)
  if n<2: return m
  ch=S[:,cv2.CC_STAT_AREA]<area; ch[0]=False
  if guarda is not None: q=np.unique(L[guarda&(b>0)]); ch[q]=False
  return np.where(ch[L],0,m)
def dibuja(e,W,H,sc,cx,cy,luz=(.48,.62,.82),semilla=1,pelo=1.,trama=1.,detalle=1.,cam=None,fino=(),suave=0.,rims=1.):
  import time; T0=time.time(); A=e.array(); C=camara((0,0.02,1)) if cam is None else cam; D,N,I,M,AO=_r(A,C,cx,cy,sc,W,H,1); ok=I>=0; rng=np.random.default_rng(semilla)
  U_=F((np.arange(W)+.5-W/2)/sc+cx); V_=F(-(np.arange(H)+.5-H/2)/sc+cy); P=np.empty((H,W,3),F); Dk_=np.where(ok,D,F(0))
  for j_ in range(3): np.multiply(Dk_,F(C[2][j_]),out=P[...,j_]); P[...,j_]+=U_*F(C[0][j_]); P[...,j_]+=(V_*F(C[1][j_]))[:,None]
  for g_,mv_,ba_,fo_,up_,mar_ in getattr(e,'vendado',()):      # vendas y muñequeras: nunca manchan el tramo vecino
    m_=(M==mv_)&(I>=0); m_&=A[np.clip(I,0,None),1]==g_
    if not m_.any(): continue
    q_=P[m_]; ds_=lambda S_:np.linalg.norm(q_-(S_[0]+(S_[1]-S_[0])*np.clip(((q_-S_[0])@(S_[1]-S_[0]))/((S_[1]-S_[0])@(S_[1]-S_[0])),0,1)[:,None]),axis=1); v_=M[m_]; v_[ds_(up_)<ds_(fo_)+mar_]=ba_; M[m_]=v_
  T1=time.time()
  # sombra arrojada
  Lw=np.float64(luz); Lw/=np.linalg.norm(Lw); CL=camara(Lw); s2=min(sc*.6,420); K=int(2.7*s2); A2=A.copy(); A2[:,5]=0; A2[:,6]=0; Pk_=P[ok]; ce=Pk_.mean(0); lx,ly=CL[0]@ce,CL[1]@ce; DL=_r(A2,CL,lx,ly,s2,K,K,0)[0]; a=np.rint((Pk_@F(CL[0])-F(lx))*F(s2)+F(K/2)).astype(np.int32); b=np.rint(-(Pk_@F(CL[1])-F(ly))*F(s2)+F(K/2)).astype(np.int32); z=Pk_@F(CL[2]); de_=(a>=0)&(b>=0)&(a<K)&(b<K); som=np.zeros((H,W),F); som[ok]=(np.where(de_,DL[np.clip(b,0,K-1),np.clip(a,0,K-1)],-9.)>z+F(.020)).astype(F); som=G(som,1.6*detalle)
  L=F(C@Lw); mats=e.mats; nom=[m['n'] for m in mats]; en=lambda ns:np.array([q in ns for q in nom]); iy,ix=np.nonzero(ok); Nk=N[iy,ix]; Mk=np.clip(M[iy,ix],0,None); sk=som[iy,ix]; AO=G(AO,1.); Ak=AO[iy,ix]
  dif=np.clip(Nk@L,0,1)*(1-sk); cielo=.5+.5*Nk[:,1]; tk=.20+.29*cielo*Ak+.80*dif*(.45+.55*Ak); fik=en(fino)[Mk]; tk=np.where(fik,.16+tk*.90,tk); ojk=en(('ojo','iris','pupila'))[Mk]; tk=np.where(ojk,np.maximum(tk*.6+.32,.5),tk).astype(F)
  t=np.ones((H,W),F); t[iy,ix]=tk; fi=np.zeros((H,W),bool); fi[iy,ix]=fik; ojos=np.zeros((H,W),F); ojos[iy,ix]=ojk
  gi_=np.where(ok,A[np.clip(I,0,None),1],-1).astype(np.int32); tela_=(A[np.clip(I,0,None),5]>.0015)&ok; fur_=F([m['fur'] for m in mats])[np.clip(M,0,None)]
  dj=np.zeros((H,W),bool); dd_=np.where(ok,D,-9); dj[:,1:]|=np.abs(dd_[:,1:]-dd_[:,:-1])>.018; dj[1:]|=np.abs(dd_[1:]-dd_[:-1])>.018
  reg=np.where(ok,gi_*2+dj,-1).astype(np.int32); sig=np.where(tela_,5.2,np.where(fur_>0,4.2,2.6+1.2*suave)).astype(F)*detalle; sig=np.where(ojos>0,.4,np.where(fi,1.2,sig)).astype(F)
  alisa(t,reg,sig,2); PL=[]
  if getattr(e,'pliegues',None) or getattr(e,'vueltas',None):      # cada pliegue baja un tono de un lado y luego se entinta
    gi2=gi_; msk=np.zeros((H,W),np.uint8)
    for PT,AN,som_,g_ in list(getattr(e,'pliegues',[]))+list(getattr(e,'vueltas',[])):
      Q=np.float32(PT); px=(Q@F(C[0])-cx)*sc+W/2; py=-(Q@F(C[1])-cy)*sc+H/2; xi=np.clip(px.astype(int),0,W-1); yi=np.clip(py.astype(int),0,H-1); v=(gi2[yi,xi]==g_) if not isinstance(g_,tuple) else (gi2[yi,xi]==g_[0])&(M[yi,xi]==g_[1]); n_=len(v); g_i=g_[0] if isinstance(g_,tuple) else g_
      if v.sum()<(n_*.55 if not isinstance(g_,tuple) else 5): continue
      jj=np.where(v)[0]; a0,b0=jj[0],jj[-1]+1; px,py=px[a0:b0],py[a0:b0]; 
      if len(px)<4: continue
      u_=np.linspace(0,1,n_)[a0:b0]; wd=np.interp(u_,np.linspace(0,1,len(AN)),AN)*sc; dx,dy=np.gradient(px),np.gradient(py); l_=np.hypot(dx,dy)+1e-6
      if l_.sum()<(9 if isinstance(g_,tuple) else 22)*detalle: continue
      nx,ny=-dy/l_,dx/l_; sg=1. if (nx*-.48+ny*.62).mean()>0 else -1.; sw=som_*sc*np.sin(np.pi*np.clip(u_*.86+.14,0,1))**.8*sg; po=np.concatenate([np.stack([px,py],1),np.stack([px+nx*sw,py+ny*sw],1)[::-1]]); m1=np.zeros((H,W),np.uint8); cv2.fillPoly(m1,[np.round(po*16).astype(np.int32)],255,cv2.LINE_AA,4); m1[gi2!=g_i]=0; msk=np.maximum(msk,m1); PL.append((px,py,nx*wd,ny*wd))
    mf=msk.astype(F)/255; hay=mf>0; t[hay]-=mf[hay]*np.clip((t[hay]-.20)*.55,0,.20)
  tk=t[iy,ix]
  ck=(F([m['col'] for m in mats])/255)[Mk]; brk=F([m['brillo'] for m in mats])[Mk]; sed=F([m.get('seda',0.) for m in mats])[Mk]
  if getattr(e,'estampas',None): import estampa; ck,brk=estampa.pinta(e,P[iy,ix],gi_[iy,ix],Mk,ck,brk)
  PI=None
  if getattr(e,'paleta',None): ck,pi_,ck_l=e.paleta(e,Mk,ck); PI=np.zeros((H,W),np.uint8); PI[iy,ix]=pi_      # a qué color de su paleta pertenece cada punto; ck_l: lo oscuro, en claro
  else: ck_l=None
  h=L+F([0,0,1]); h/=np.linalg.norm(h); esk=np.clip(Nk@h,0,1); e7=esk**7; e28=e7*e7*e7*e7; esk=(e28*(1-sk)*brk*1.1+e7*(1-sk)*brk*.35)
  T2=time.time()
  # color por valores: sombra fría y profunda, medio limpio, luz cálida; el borde de cada valor es blando en la piel lisa y seco en tela y pelo
  br=(cv2.resize(rng.random((H//7+1,W//7+1)).astype(F),(W,H),interpolation=cv2.INTER_CUBIC)-.5)[iy,ix]; br2=(cv2.resize(rng.random((H//26+1,W//26+1)).astype(F),(W,H),interpolation=cv2.INTER_CUBIC)-.5)[iy,ix]; furk=F([m['fur'] for m in mats])[Mk]>0
  pel_=getattr(e,'pelo',None) is not None
  def color_(ck):      # aguada completa de una paleta: se puede pedir dos veces con la misma escultura
    tt_=tk+(br2*.022)*np.where(furk,1.,.5).astype(F); an_=np.where(furk,.115 if pel_ else .030,.040+.030*suave).astype(F); k=lambda c:np.clip((tt_-c)/an_+.5,0,1)[:,None]; PA=F([.97,.97,.97]); g3=(ck@F([.114,.587,.299]))[:,None]
    c_=np.clip(g3+(ck-g3)*1.24,0,1); os_=np.clip(.62-g3,0,1)      # los colores oscuros necesitan luz propia para no perderse
    cl_=np.clip((g3-.50)/.26,0,1)      # pelo blanco, vendas y tela clara: su sombra es lavanda, nunca mugre
    o=c_*F([.27,.17,.18])+F([.066,.022,.034]); o+=(c_*F([.60,.52,.55])+F([.075,.028,.040])-o)*cl_
    for cc_,um in((c_*(F([.56,.42,.45])+cl_*F([.22,.27,.24]))+F([.055,.018,.026]),.235),(c_*(F([.84,.77,.77])+cl_*F([.08,.12,.12]))+F([.03,.012,.014]),.385),(c_*1.02+os_*F([.02,.02,.02]),.52),(np.clip(c_*F([1.09,1.09,1.09])+F([.070,.070,.070])+os_*F([.05,.05,.045]),0,1),.80)): q_=k(um); o+=(cc_-o)*q_
    if getattr(e,'filo',0):      # negro de cómic: la luz sobre lo muy oscuro es azul acero, en dos escalones
      az_=np.clip((.36-g3)/.16,0,1)*furk[:,None]; fr_z=F(getattr(e,'azul',(.060,.044,.034))); o+=az_*fr_z*(k(.56)*.40+k(.76)*.60)
    o*=(.93+.12*np.clip(tk,0,1))[:,None]
    bl=np.clip((esk**20*(1-sk)-.40)/.08,0,1)*np.clip(brk*1.6-.20,0,1)*(1-np.clip(sed*1.4,0,1)); o+=(PA-o)*(bl*.80)[:,None]
    if sed.any():      # satén: reflejos en gajos que corren a lo largo de la prenda y se cortan en los pliegues
      ej_=getattr(e,'eje_tela',None) or []; me_=np.full(len(iy),9.,F); on_=np.zeros(len(iy),F); f2_=np.zeros(len(iy),F)
      for A_,B_,g_ in ej_:      # cada pierna con su propio eje; manda la más cercana
        lg_=np.linalg.norm(B_-A_); d_=F((B_-A_)/lg_); q_=P[iy,ix]-F(A_); t_=(q_@d_)/F(lg_); r_=q_-(t_*F(lg_))[:,None]*d_; di_=np.linalg.norm(r_,axis=1); x_=np.arctan2(r_[:,0],r_[:,2]+F(1e-6)); m_=(gi_[iy,ix]==g_)&(di_<me_); me_=np.where(m_,di_,me_)
        w_=x_*F(6.4)+t_*F(1.7)+np.sin(t_*F(9.)+x_*F(2.))*F(.55); a_=np.clip(np.sin(w_),0,1)**2.2; b_=np.clip(np.sin(w_*F(1.9)+F(1.3)),0,1)**3.; la_=np.clip(np.sin(np.clip((t_-F(.02))/F(.60),0,1)*F(math.pi)),0,1)**.55; la2_=np.clip(.35+.75*np.sin(t_*F(13.)+x_*F(4.)),0,1)
        on_=np.where(m_,a_*la_,on_); f2_=np.where(m_,b_*la_*la2_,f2_)
      q_=np.clip(Nk@h,0,1); lz_=np.clip((tk-F(.40))/F(.22),0,1)
      def gajo_(v,u,an,mota):      # el reflejo se dibuja como pincelada: orilla lisa, sin motas
        z=np.zeros((H,W),F); z[iy,ix]=v; w_=np.zeros((H,W),F); w_[iy,ix]=sed>0; s_=F(2.1*detalle); z=G(z,s_)/np.maximum(G(w_,s_),F(.25)); z=np.clip((z-F(u))/F(an),0,1)*w_
        ha=sin_motas((z>.5).astype(F),int(mota*detalle**2)); ha=cv2.dilate(ha,np.ones((5,5))); return (z*ha)[iy,ix]*sed
      re_=gajo_(q_**2.2*on_*lz_,.27,.10,190); r3_=gajo_(q_**2.*f2_*np.clip((tk-F(.26))/F(.2),0,1),.32,.09,150)*F(.55); fi_=gajo_(q_**7*on_*lz_,.44,.08,70)
      osc_=np.clip((F(.34)-g3)/F(.20),0,1); cl2_=np.clip(c_*F(1.16)+F([.085,.085,.10])+osc_*F([.060,.030,.0]),0,1); o+=(cl2_-o)*(np.maximum(re_*F(.80),r3_))[:,None]; bri_=PA*(1-osc_)+np.clip(c_*F(1.3)+F([.40,.33,.29]),0,1)*osc_; o+=(bri_-o)*(fi_*F(.52))[:,None]
    # luz de contorno: azul fría por la espalda y filo cálido por arriba, como en las portadas
    bor=np.clip((1-Nk[:,2]-.50)/.20,0,1); izq=np.clip(-Nk[:,0]*.92+Nk[:,1]*.25-.42,0,1)*2.6; rim=np.clip(bor*izq*(.35+.65*Ak)*1.25-.18,0,1)*rims; rim=np.clip(rim*1.7,0,1)*(1-ojk*1.); cal=np.clip((c_[:,2:3]-c_[:,:1]-.18)/.22,0,1); cr=np.clip(c_*.55+F([.52,.36,.24]),0,1)*(1-cal)+np.clip(c_*F([1.10,1.10,1.06])+F([.16,.15,.10]),0,1)*cal; o+=(cr-o)*(rim*(.80-.15*cal[:,0]))[:,None]
    if getattr(e,'filo',0):
      El=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,2*n+1)); d9=np.where(ok,D,F(-.6)); fr_=((d9-cv2.erode(d9,np.ones((3,3))))>.028)&ok; r1_,r2_=int(round(1.9*detalle)),int(round(4.1*detalle)); fr8=fr_.astype(np.uint8); ba_=(cv2.dilate(fr8,El(r2_))>0)&(cv2.dilate(fr8,El(r1_))==0)&ok; dm_=cv2.dilate(np.where(fr_,D,F(-9)),El(r2_)); ba_&=np.abs(D-dm_)<.045
      b_=G(ba_.astype(F),.6*detalle)[iy,ix]*np.clip(-Nk[:,0]*.75+Nk[:,1]*.62+.02,0,1)*np.clip((.40-g3[:,0])/.18,0,1)*e.filo; o+=(np.clip(c_*1.35+F([.44,.33,.26]),0,1)-o)*np.clip(b_*1.5,0,.85)[:,None]
    neg=np.clip((.150-tk)/.03,0,1)*(1-fik*.8); neg*=1-.75*np.clip((g3[:,0]-.42)/.2,0,1); o*=(1-.62*neg)[:,None]
    return o
  o=np.zeros((H,W,3),F); o[iy,ix]=color_(ck)
  # --- líneas
  gid=np.where(ok,A[np.clip(I,0,None),1],-1).astype(F); d=np.where(ok,D,-.6).astype(F); r=max(1,int(round(1.0*detalle))); lin=np.zeros((H,W),F)
  mx=cv2.dilate(d,np.ones((3,3))); dz=mx-d; pend=np.clip(1/np.clip(N[...,2],F(.12),F(1)),F(1),F(8))*F(2.2/sc); borde=np.clip((dz-pend-F(.006))/F(.012),0,1)*ok+(~ok&(cv2.dilate(ok.astype(np.uint8),np.ones((3,3)))>0)).astype(F)
  bg=((cv2.dilate(gid,np.ones((3,3)))-cv2.erode(gid,np.ones((3,3))))>0)&ok; bm=((cv2.dilate(M.astype(F),np.ones((3,3)))-cv2.erode(M.astype(F),np.ones((3,3))))>0)&ok; lineam=F([m.get('linea',1) for m in mats])[np.clip(M,0,None)]
  un=np.zeros((H,W),bool)      # articulaciones: la piel sigue de una pieza a otra, sin línea de muñeco
  for J_,r_,gs in getattr(e,'juntas',[]):
    jx_,jy_=(C[0]@J_-cx)*sc+W/2,-(C[1]@J_-cy)*sc+H/2; q_=r_*sc+3; x0_,x1_,y0_,y1_=int(max(0,jx_-q_)),int(max(0,min(W,jx_+q_))),int(max(0,jy_-q_)),int(max(0,min(H,jy_+q_)))
    if x1_>x0_ and y1_>y0_: v_=P[y0_:y1_,x0_:x1_]-F(J_); un[y0_:y1_,x0_:x1_]|=((v_*v_).sum(2)<F(r_*r_))&np.isin(gid[y0_:y1_,x0_:x1_],gs)
  un=cv2.dilate(un.astype(np.uint8),np.ones((3,3)))>0; bg=bg&~(un&(borde<.6))
  for a_,b_ in getattr(e,'hermanos',()): par=(gid==a_)|(gid==b_); par=cv2.erode(par.astype(np.uint8),np.ones((3,3)))>0; bg=bg&~(par&~bm&(borde<.75))      # dos capas de la misma prenda no se separan con tinta
  Ns=G(N,1.7*detalle); div=cv2.Sobel(Ns[...,0],cv2.CV_32F,1,0)-cv2.Sobel(Ns[...,1],cv2.CV_32F,0,1); fu=F([m['fur'] for m in mats])[np.clip(M,0,None)]; tel=(A[np.clip(I,0,None),5]>.004).astype(F); pli=np.clip((-div*detalle-(.22+.20*fu+.62*tel+.42*suave*(fu==0)*(tel==0)+.26*suave*(fu>0)))/.30,0,1)*ok*(cv2.erode(ok.astype(np.uint8),np.ones((5,5)))>0)
  pli=np.clip((pli-.10)*1.3,0,1); vg_=fi|np.isin(M,[i for i,m in enumerate(mats) if m['n'] in('paja','ventosa','metal','hierro','boton','oro','cordon','diente','iris','pupila','ojo','brillo_')]); vg_=cv2.dilate(vg_.astype(np.uint8),np.ones((3,3)))>0; pli=np.where(vg_,pli,sin_motas(adelgaza(pli,2.1*detalle),int(46*detalle**2))); bo_=np.maximum(borde,bg*F(.95)); bo_=np.where(vg_|(~ok),bo_,sin_motas(bo_.astype(F),int(13*detalle**2))).astype(F); pli=pli.astype(F)
  lin=np.maximum(np.maximum(bo_,bm*F(.5)*lineam*(1-ojos*F(.8))),pli*F(.80)*(1-ojos)*np.where(fi,F(.7),F(1.))).astype(F); gro=np.clip(1.35-t*.8,.45,1.15); l1=cv2.dilate(lin,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))); fg_=np.isin(gid,list(getattr(e,'finos',()))) if getattr(e,'finos',None) else np.zeros((H,W),bool); fg_=(cv2.dilate(fg_.astype(np.uint8),np.ones((3,3)))>0); fk=((cv2.dilate(fi.astype(np.uint8),np.ones((3,3)))>0)|fg_)&ok; l0=cv2.dilate(lin,np.ones((2,2))); l2=cv2.dilate((np.maximum(borde,bg*F(.8))*(bo_>0)*(~fk)).astype(F),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(4*r+3,4*r+3))); ext_=getattr(e,'contorno',0); lx_,cer_=contorno_(ok,ext_,detalle) if ext_ else (None,None); lin=np.maximum(np.where(fk,l0*np.where(fg_,F(.80),F(.92)),l1*np.clip(gro+F(.15),0,1)),l2*np.clip((gro-F(.42))*3,0,1)*(~fk)).astype(F); lin=np.maximum(np.where(cer_,l0*F(.9),lin),lx_*np.clip(F(1.25)-t*F(.45),.72,1.)) if lx_ is not None else lin; lin=np.clip((G(lin,.9)-F(.32))/F(.36),0,1)
  cor=np.isin(M,[i for i,m in enumerate(mats) if m['n']=='corte']); lin=np.where(cor&~(borde>.5),lin*F(.12),lin)
  al=G(cv2.dilate(ok.astype(np.uint8),np.ones((3,3))).astype(F),.7); INK=F([.085,.060,.060])
  def compon_(o,rol=None):      # tinta y pelaje encima de la aguada
    o0=np.clip(o,0,1)*(1-.50*np.clip(G(np.where(fu>0,lin,0).astype(F),1.6*detalle),0,1)[...,None]) if pel_ else None
    img=np.empty((H,W,4),F)
    for j_ in range(3): o[...,j_]+=(INK[j_]-o[...,j_])*lin
    np.clip(o,0,1,out=img[...,:3]); np.clip(np.maximum(al,lin),0,1,out=img[...,3])
    if pel_: import pelaje; img=pelaje.pinta(e,P,N,np.where(ok,gid,-1),np.where(ok,D,-9.),M,ok,un,o0,t,C,sc,W,H,h,INK,img,detalle,rol)
    return img
  img=compon_(o,PI); img_l=None
  if ck_l is not None: o_l=np.zeros((H,W,3),F); o_l[iy,ix]=color_(ck_l); img_l=compon_(o_l)
  T3=time.time()
  # --- trazos: pelo y tramado, con cairo
  S=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(S); c.set_line_cap(cairo.LINE_CAP_ROUND); X=lambda p:((C[0]@p-cx)*sc+W/2,-(C[1]@p-cy)*sc+H/2); flu=getattr(e,'flujo',{})
  if pelo and (fu>0).any() and not pel_:
    seg=(fu>0)&ok&(ojos==0); seg&=cv2.erode(ok.astype(np.uint8),np.ones((3,3)))>0; paso=max(5,int(round(8.6*detalle*(1+.35*suave)))); colf=np.clip(o,0,1); 
    for um,fz in((.385,1.),(.52,.75),(.80,.55)):
      dif_=np.abs(t-um); ca=seg&(dif_<.035); H2,W2=H//paso*paso,W//paso*paso
      if H2<paso or W2<paso: continue
      blo=np.where(ca,dif_,9.)[:H2,:W2].reshape(H2//paso,paso,W2//paso,paso).transpose(0,2,1,3).reshape(H2//paso,W2//paso,-1); k_=blo.argmin(-1); va=blo.min(-1)<9; by,bx=np.nonzero(va); kk=k_[va]; Y_,X_=by*paso+kk//paso,bx*paso+kk%paso
      for y,x in zip(Y_,X_):
        i=I[y,x]; p=A[i]; g=int(p[1]); f=flu.get(g)
        if f is not None: v=P[y,x]-F(f[0]); v=v/(np.linalg.norm(v)+1e-6)+F(f[1])
        else: ax=p[14+0:23].reshape(3,3)[1] if p[0]!=0 else (p[11:14]-p[8:11])/(np.linalg.norm(p[11:14]-p[8:11])+1e-6); v=ax*(1 if ax[1]<.25 else -1)*.8+F([0,-.55,0])
        w=F([C[0]@v,-(C[1]@v)]); m=np.hypot(*w)
        if m<.12: continue
        w/=m; h1=((x*73856093)^(y*19349663))&1023; h1=h1/1023.; m_=mats[M[y,x]]; lg=(.026+.018*h1)*sc*min(1.15,fu[y,x])**.5*min(1.5,m_.get('largo',1))*fz; an=(1.55+.75*h1)*detalle*(.8+.2*fz)
        x0,y0=x-w[0]*lg*.42,y-w[1]*lg*.42; x1,y1=x+w[0]*lg*.62,y+w[1]*lg*.62; ix_,iy_=int(round(x0)),int(round(y0)); jx,jy=int(round(x1)),int(round(y1))
        if not(0<=ix_<W and 0<=iy_<H and 0<=jx<W and 0<=jy<H) or gid[iy_,ix_]!=gid[y,x] or gid[jy,jx]!=gid[y,x] or M[iy_,ix_]!=M[y,x] or M[jy,jx]!=M[y,x]: continue
        cc=colf[iy_,ix_]; 
        if abs(float(t[iy_,ix_])-float(t[jy,jx]))<.012 or lin[iy_,ix_]>.15: continue
        cb=.16*(h1-.5)*lg; nx,ny=-w[1],w[0]; c.set_source_rgba(cc[2],cc[1],cc[0],1.); mx_,my_=(x0+x1)/2+nx*cb,(y0+y1)/2+ny*cb; c.move_to(x0+nx*an,y0+ny*an); c.curve_to(mx_+nx*an*.8,my_+ny*an*.8,mx_,my_,x1,y1); c.curve_to(mx_,my_,mx_-nx*an*.8,my_-ny*an*.8,x0-nx*an,y0-ny*an); c.close_path(); c.fill()
    # unos cuantos mechones a tinta, de dos en dos, donde el cuerpo se dobla
    q_=seg&(t<.33)&(t>.16)&(lin<.05); ty,tx=np.nonzero(q_); pz=int(46*detalle)
    if len(ty):
      ce={}; 
      for y,x in zip(ty[::7],tx[::7]): ce.setdefault((y//pz,x//pz),[]).append((y,x))
      for (a_,b_),L_ in ce.items():
        if (a_*7+b_*13)%3==0 or len(L_)<pz*pz*.018: continue
        y,x=L_[len(L_)//2]; i=I[y,x]; p=A[i]; f=flu.get(int(p[1]))
        if f is not None: v=P[y,x]-F(f[0]); v=v/(np.linalg.norm(v)+1e-6)+F(f[1])
        else: ax=p[14+0:23].reshape(3,3)[1] if p[0]!=0 else (p[11:14]-p[8:11])/(np.linalg.norm(p[11:14]-p[8:11])+1e-6); v=ax*(1 if ax[1]<.25 else -1)*.8+F([0,-.55,0])
        w=F([C[0]@v,-(C[1]@v)]); m=np.hypot(*w)
        if m<.12: continue
        w/=m; nx,ny=-w[1],w[0]
        for s_,l_ in((-1,1.),(1,.72)):
          lg=.030*sc*l_; x0,y0=x+nx*3.1*detalle*s_,y+ny*3.1*detalle*s_; x1,y1=x0+w[0]*lg,y0+w[1]*lg; jx,jy=int(round(x1)),int(round(y1))
          if not(0<=jx<W and 0<=jy<H) or gid[jy,jx]!=gid[y,x] or lin[jy,jx]>.1: continue
          gr=1.15*detalle; c.set_source_rgba(INK[2],INK[1],INK[0],.92); c.move_to(x0+nx*gr*.2,y0+ny*gr*.2); c.curve_to(x0+w[0]*lg*.4+nx*(gr+.10*lg),y0+w[1]*lg*.4+ny*(gr+.10*lg),x0+w[0]*lg*.7+nx*.06*lg,y0+w[1]*lg*.7+ny*.06*lg,x1,y1); c.curve_to(x0+w[0]*lg*.7+nx*.03*lg,y0+w[1]*lg*.7+ny*.03*lg,x0+w[0]*lg*.4-nx*gr*.2+nx*.08*lg,y0+w[1]*lg*.4-ny*gr*.2+ny*.08*lg,x0,y0); c.fill()
  for px,py,nx,ny in PL:
    c.set_source_rgba(INK[2],INK[1],INK[0],1.); c.move_to(px[0]+nx[0],py[0]+ny[0]); [c.line_to(px[k]+nx[k],py[k]+ny[k]) for k in range(1,len(px))]; [c.line_to(px[k]-nx[k],py[k]-ny[k]) for k in range(len(px)-1,-1,-1)]; c.close_path(); c.fill()
  # --- pincel fino: pestañas, delineado y cejas; se tapan con lo que tengan delante
  for PT,AN,co in getattr(e,'trazos',()):
    Q=np.float32(PT); px=(Q@F(C[0])-cx)*sc+W/2; py=-(Q@F(C[1])-cy)*sc+H/2; zq=Q@F(C[2]); xi=np.clip(px.astype(int),0,W-1); yi=np.clip(py.astype(int),0,H-1); Dv=np.where(ok[yi,xi],D[yi,xi],-9.); vis=zq>Dv-.022
    ii=np.where(vis)[0]
    if len(ii)<3: continue
    a0,b0=ii[0],ii[-1]; px,py,wd=px[a0:b0+1],py[a0:b0+1],np.interp(np.linspace(0,1,len(px)),np.linspace(0,1,len(AN)),AN)[a0:b0+1]*sc; dx,dy=np.gradient(px),np.gradient(py); l_=np.hypot(dx,dy)+1e-6; nx,ny=-dy/l_*wd,dx/l_*wd; c.set_source_rgba(co[2],co[1],co[0],1.); c.move_to(px[0]+nx[0],py[0]+ny[0]); [c.line_to(px[k]+nx[k],py[k]+ny[k]) for k in range(1,len(px))]; [c.line_to(px[k]-nx[k],py[k]-ny[k]) for k in range(len(px)-1,-1,-1)]; c.close_path(); c.fill()
  if 0: print('tiempos',[round(b-a,1) for a,b in((T0,T1),(T1,T2),(T2,T3),(T3,time.time()))])
  T=np.frombuffer(S.get_data(),np.uint8).reshape(H,W,4); np.clip(img,0,1,out=img); hy_,hx_=np.nonzero(T[...,3].any(1))[0],np.nonzero(T[...,3].any(0))[0]
  if len(hy_):      # solo donde cayó algún trazo
    y0_,y1_,x0_,x1_=hy_[0],hy_[-1]+1,hx_[0],hx_[-1]+1; T=T[y0_:y1_,x0_:x1_].astype(F)/255; ta=T[...,3:]
    for q_ in(img,img_l):
      if q_ is None: continue
      im_=q_[y0_:y1_,x0_:x1_]; fuera=im_[...,3:].copy(); al2=ta+fuera*(1-ta); im_[...,:3]=np.clip((T[...,:3]+im_[...,:3]*fuera*(1-ta))/np.maximum(al2,F(1e-4)),0,1); im_[...,3:]=al2
  return img,dict(X=X,ok=ok,t=t,I=I,P=P,A=A,C=C,M=M,PI=PI,luz=img_l)
def papel(W,H,sem=3,tono=(214,230,238)):
  r=np.random.default_rng(sem); a=r.normal(0,1,(H,W)).astype(F); g=G(a,.8)*3.2+G(a,3)*7+cv2.resize(G(r.normal(0,1,(H//8+1,W//8+1)).astype(F),6),(W,H))*26; return np.clip(F(tono)+g[...,None],0,255)/255
def compon(p,im,x=0,y=0):
  h,w=im.shape[:2]; y0,x0=max(0,y),max(0,x); y1,x1=min(p.shape[0],y+h),min(p.shape[1],x+w); s=im[y0-y:y1-y,x0-x:x1-x]; a=s[...,3:]; tex=p[y0:y1,x0:x1]; p[y0:y1,x0:x1]=tex*(1-a)+s[...,:3]*a*(.90+.10*tex/F([.84,.90,.93]))
