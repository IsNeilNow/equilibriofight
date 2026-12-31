"""Pasa los escenarios a tinta: contorno de pincel, sombras profundas, luz dramática, mugre y desgaste, para que vivan en el mismo mundo que los luchadores."""
import os,sys,cv2,numpy as np,math
F=np.float32; RA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); ORI=os.environ.get('FONDOS',os.path.join(os.path.dirname(os.path.abspath(__file__)),'originales')); SAL=os.environ.get('SALIDA',f'{RA}/src/assets/escenarios'); W,H=3072,960
Q=float(os.environ.get('ESCALA','1.6667')) # las láminas se entintan más grandes que el original para que la línea salga nítida
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
# suelo: línea donde empieza (fracción del alto); luz: (x, y, radio, color rgb, fuerza); frío/cálido de sombras y luces
E={
 'dojang':dict(suelo=.725,luz=[(.30,.45,.42,(255,214,150),.55),(.72,.35,.26,(190,220,255),.5)],fr=(28,30,74),ca=(255,226,176),osc=.80),
 'bangkok':dict(suelo=.765,luz=[(.42,.42,.30,(255,120,60),.45),(.10,.30,.22,(255,60,160),.5),(.90,.34,.24,(60,200,255),.5)],fr=(22,14,66),ca=(255,190,140),osc=.92),
 'templo':dict(suelo=.71,luz=[(.60,.30,.40,(230,255,190),.5)],fr=(12,46,58),ca=(236,255,190),osc=.78),
 'estepa':dict(suelo=.67,luz=[(.86,.55,.44,(255,170,60),.65)],fr=(30,40,74),ca=(255,206,120),osc=.80),
 'gimnasio':dict(suelo=.755,luz=[(.32,.10,.30,(255,220,130),.6),(.64,.10,.30,(255,220,130),.6),(.5,.42,.22,(255,140,80),.35)],fr=(26,18,62),ca=(255,214,140),osc=.84),
 'tatami':dict(suelo=.73,luz=[(.33,.22,.30,(170,210,255),.6),(.42,.24,.12,(255,190,90),.35),(.67,.22,.12,(255,190,90),.35)],fr=(8,18,58),ca=(255,214,150),osc=.86),
 'palestra':dict(suelo=.725,luz=[(.50,.24,.46,(255,236,180),.5)],fr=(46,34,84),ca=(255,232,170),osc=.76),
 'roda':dict(suelo=.735,luz=[(.52,.30,.44,(255,240,180),.5)],fr=(36,24,88),ca=(255,226,160),osc=.78),
 'arrozal':dict(suelo=.72,luz=[(.48,.62,.34,(255,170,90),.6),(.80,.50,.10,(255,190,70),.6)],fr=(34,14,70),ca=(255,190,130),osc=.88),
 'arena':dict(suelo=.745,luz=[(.28,.08,.24,(255,120,220),.5),(.50,.08,.26,(255,240,190),.7),(.72,.08,.24,(90,190,255),.5)],fr=(26,10,64),ca=(255,210,180),osc=.90),
 'abismo':dict(suelo=.735,luz=[(.50,.10,.44,(150,230,255),.55)],fr=(4,14,66),ca=(190,244,255),osc=.90),
 'bosque':dict(suelo=.735,luz=[(.54,.28,.30,(190,240,255),.6),(.30,.62,.10,(255,190,90),.45)],fr=(4,20,44),ca=(210,240,220),osc=.92),
 'muelle':dict(suelo=.735,luz=[(.50,.52,.40,(255,190,130),.55),(.07,.48,.08,(255,200,90),.5),(.95,.47,.08,(255,200,90),.5)],fr=(36,24,70),ca=(255,220,170),osc=.82),
 'pasillo':dict(suelo=.56,luz=[(.50,.34,.22,(255,226,150),.55),(.18,.40,.20,(140,210,255),.4),(.90,.40,.20,(140,210,255),.4)],fr=(8,16,54),ca=(214,236,255),osc=.90),
 'calle':dict(suelo=.55,luz=[(.50,.56,.26,(255,130,200),.45),(.14,.55,.20,(255,120,190),.4),(.86,.55,.20,(110,220,255),.4)],fr=(20,12,64),ca=(255,214,240),osc=.96),
 'escalera':dict(suelo=.70,luz=[(.50,.20,.40,(255,240,214),.5)],fr=(36,46,104),ca=(255,246,232),osc=.80),
 'barco':dict(suelo=.66,luz=[(.50,.58,.40,(255,226,160),.55)],fr=(40,26,74),ca=(255,232,186),osc=.82),
 'compuerta':dict(suelo=.66,luz=[(.50,.40,.30,(170,226,240),.5),(.14,.05,.14,(255,90,80),.4),(.86,.05,.14,(255,90,80),.4)],fr=(12,18,54),ca=(220,240,246),osc=.92),
 'boveda':dict(suelo=.60,luz=[(.50,.44,.30,(210,150,255),.6),(.50,.76,.22,(230,190,255),.4)],fr=(16,6,50),ca=(236,214,255),osc=1.),
 'pantano':dict(suelo=.785,luz=[(.67,.26,.30,(240,255,190),.5),(.33,.50,.10,(255,200,100),.4),(.67,.50,.10,(255,200,100),.4)],fr=(8,34,60),ca=(240,255,206),osc=.84),
 'club':dict(suelo=.68,luz=[(.50,.30,.44,(255,246,220),.45)],fr=(40,34,92),ca=(255,246,226),osc=.76)}
# menos naranja, más color: (tono, ancho, giro, saturación) en el plano lejano y en el cercano
VIVO={'dojang':([],[(30,20,-4,.62)]),'bangkok':([(22,26,-34,1.05)],[(25,22,-8,.85)]),'templo':([],[(60,30,30,.9)]),'estepa':([(46,30,158,.62)],[(44,26,34,.70)]),'gimnasio':([(26,26,-62,.72)],[(34,16,10,.92),(16,10,-8,1.)]),'tatami':([],[(30,24,-6,.72)]),
 'palestra':([(48,24,20,.6)],[(40,24,2,.66)]),'roda':([(50,22,130,.4)],[(38,20,4,.85)]),'arrozal':([(26,28,-40,1.05)],[(28,22,-12,.75)]),'arena':([],[(32,20,-10,.9)]),'abismo':([],[]),'bosque':([],[(40,20,6,.85)]),'muelle':([(38,30,-52,.80)],[(26,20,-6,.66)]),
 'pasillo':([],[]),'calle':([],[]),'escalera':([],[]),'barco':([],[]),'compuerta':([],[]),'boveda':([],[]),'pantano':([],[]),'club':([],[])}
def aviva(im,n,lejos):
  """Gira los naranjas hacia tonos limpios y sube la viveza de lo demás."""
  h=cv2.cvtColor(np.clip(im,0,1).astype(F),cv2.COLOR_BGR2HSV); H0=h[...,0].copy(); s_=h[...,1].copy(); dt=0
  for c,an,g,k in VIVO[n][0 if lejos else 1]: d=np.abs((H0-c+180)%360-180); w=np.clip(1.6-d/an,0,1); w=w*w*(3-2*w); dt=dt+g*(w if abs(g)<70 else (w>.5)*1.); s_=s_*(1-w+k*w)
  h[...,0]=(H0+dt)%360; s_=s_*(1+.26*(1-s_)*np.clip(s_*5,0,1)); h[...,1]=np.clip(s_,0,1); return cv2.cvtColor(h,cv2.COLOR_HSV2BGR)
def limpia(c,k): return tuple(int(v*(1-k)+255*k) for v in c)
for _e in E.values(): _e['ca']=limpia(_e['ca'],.62); _e['luz']=[(a,b,r,limpia(co,.42) if co[0]>co[2]+30 and co[1]>90 else co,f) for a,b,r,co,f in _e['luz']]
def ruido(w,h,e,sem,oct=4):
  if w>W: return cv2.resize(ruido(W,H,e,sem,oct),(w,h),interpolation=cv2.INTER_LINEAR)
  r=np.random.default_rng(sem); o=np.zeros((h,w),F); a=1.; t=0
  for i in range(oct): k=max(2,int(e/2**i)); o+=a*cv2.resize(r.random((h//k+2,w//k+2)).astype(F),(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=.55
  return o/t
def xdog(l,s=1.5,k=1.6,p=26.,t=.05,phi=9.):
  """Línea sólo donde hay borde: las zonas planas quedan limpias."""
  d=p*(G(l,s)-G(l,s*k)); return np.where(d>=-t,1.,np.clip(1+np.tanh(phi*(d+t)),0,1)).astype(F)
def afila(im,q):
  """Agranda sin dejarlo borroso: empuja cada orilla hacia el lado al que pertenece."""
  h,w=im.shape[:2]; im=cv2.resize(im,(int(w*q/2)*2,int(h*q/2)*2),interpolation=cv2.INTER_CUBIC); im=np.clip(im,0,1); k=np.ones((3,3),np.uint8)
  for i in range(3):
    im=cv2.bilateralFilter(im,7,.065,3); l=cv2.Laplacian(G(im@F([.114,.587,.299]),1.5),cv2.CV_32F); im=im+(np.where(l[...,None]<0,cv2.dilate(im,k),cv2.erode(im,k))-im)*np.clip(np.abs(l)*60,0,.62)[...,None]
  return im
def tinta(im,al,n,sem,linea=1.,lejos=False):
  """im: BGR 0..1. Devuelve el mismo plano entintado."""
  c=E[n]; h,w=im.shape[:2]; l=im@F([.114,.587,.299]); yy,xx=np.mgrid[0:h,0:w].astype(F); xx/=w; yy/=h
  # quita el grano de papel y deja planos limpios
  im=cv2.bilateralFilter(im,7,.10 if w<=W else .06,5); im=im if w>W else cv2.bilateralFilter(im,7,.07,4); l=im@F([.114,.587,.299])
  # contorno: por luz y por color
  lab=cv2.cvtColor(im,cv2.COLOR_BGR2Lab); L=lab[...,0]/100; e=np.minimum(xdog(L,1.25*(w/W)**.45 if not lejos else 1.0),xdog(lab[...,1]/150,1.5*(w/W)**.45,t=.09,phi=7.)); e=np.minimum(e,xdog(-lab[...,2]/160,1.5*(w/W)**.45,t=.10,phi=7.)); gr=np.clip(ruido(w,h,60,sem)*2.2-.45,.25,1.) ; tz=1-(1-e)*gr*linea*(.50 if lejos else .86)
  # valores: curva con más negro, sombras frías, luces cálidas
  g=l[...,None]; x=np.clip(g+(im-g)*1.36,0,1); t=np.clip(l,0,1); cu=np.clip((t**1.30)*1.02,0,1); x=x*(cu/np.maximum(t,.04))[...,None]; fr,ca=[F(c[k])[::-1]/255 for k in('fr','ca')]; so=np.clip(1-t*2.6,0,1)[...,None]; lu=np.clip(t*1.9-1.0,0,1)[...,None]; x=x*(1-so*.42)+(fr*.42+x*fr*1.6)*so*.42; x=x*(1-lu*.22)+x*ca*lu*.22+ca*lu*.03
  # luz del lugar
  ilu=np.full((h,w,3),c['osc']*1.08,F)
  for lx,ly,r,co,f in c['luz']: d=np.sqrt((xx-lx)**2*(w/h)**2*.42+(yy-ly)**2)/r; q=np.exp(-(d**2)*1.15); ilu+=(F(co)[::-1]/255*q[...,None])*f
  vi=1-.24*np.clip(np.abs(xx-.5)*2-.35,0,1)**1.5; vi*=1-.26*np.clip((.16-yy)/.16,0,1); vi*=1-.40*np.clip((yy-.86)/.14,0,1)**1.2; x=x*ilu*vi[...,None]
  # sombra tramada a pincel
  tt=(x@F([.114,.587,.299])); an=ruido(w,h,120,sem+3)*.7; tr=np.sin((xx*W*.62+yy*H*(.80+an*.25))*.62+ruido(w,h,26,sem+5)*5); tm=np.clip((.20-tt)/.16,0,1)*(tr>.30)*np.clip(ruido(w,h,44,sem+9)*3-1.1,0,1); x=x*(1-.42*tm[...,None]*(.4 if lejos else 1))
  # mugre: salpicado y aguadas
  mg=np.clip(ruido(w,h,260,sem+11,5)*2.6-1.25,0,1); x=x*(1-.11*mg[...,None]); 
  tk=F([.055,.030,.035]); x=x*tz[...,None]+tk*(1-tz)[...,None]; return np.clip(x,0,1)
def suelo_(x,n,sem):
  """Grietas, rozaduras y sangre vieja, aplastadas por la perspectiva."""
  c=E[n]; hh,ww=x.shape[:2]; h,w=H,W; y0=int(h*c['suelo']); r=np.random.default_rng(sem+77); m=np.zeros((h,w),np.uint8); b=np.zeros((h,w),np.uint8)
  if n not in('arrozal','abismo','estepa','bosque'):
    for _ in range(9):
      px,py=r.uniform(.12,.88)*w,r.uniform(y0+18,h*.94); a=r.uniform(-.5,.5)+(math.pi if r.random()<.5 else 0)
      for k in range(int(r.integers(6,14))): q=(px+math.cos(a)*r.uniform(16,46),py+math.sin(a)*r.uniform(5,13)); cv2.line(m,(int(px),int(py)),(int(q[0]),int(q[1])),255,int(max(1,4-k*.3)),cv2.LINE_AA); px,py=q; a+=r.normal(0,.55)
  for _ in range(11 if n not in('abismo',) else 4):
    px,py=r.uniform(.16,.84)*w,r.uniform(y0+26,h*.93); s=r.uniform(12,40)*(.6+.8*(py-y0)/(h-y0)); cv2.ellipse(b,(int(px),int(py)),(int(s),int(s*.27)),0,0,360,255,-1,cv2.LINE_AA)
    for k in range(int(r.integers(6,16))): a=r.uniform(0,6.28); d=s*r.uniform(1.,2.8); z=s*r.uniform(.05,.24); cv2.ellipse(b,(int(px+math.cos(a)*d),int(py+math.sin(a)*d*.28)),(int(z*1.6)+1,int(z*.5)+1),0,0,360,255,-1,cv2.LINE_AA)
  m=m.astype(F)/255; b=b.astype(F)/255*np.clip(ruido(w,h,18,sem+31)*2.4-.35,0,1); m,b=[np.clip((cv2.resize(t,(ww,hh),interpolation=cv2.INTER_CUBIC)-.5)*2+.5,0,1) if ww>w else t for t in(m,b)]; x=x*(1-.70*m[...,None]); luz=np.roll(m,2,0)*(1-m); x=x+luz[...,None]*.10; sg=F([.045,.030,.26])*(.55+.9*(x@F([.114,.587,.299]))[...,None]); x=x*(1-.72*b[...,None])+sg*.72*b[...,None]; return x
def rayos(x,n,sem):
  """Haces de luz con polvo."""
  c=E[n]; hh,ww=x.shape[:2]; h,w=H,W; r=np.random.default_rng(sem+5); a=np.zeros((h,w),F)
  for lx,ly,rd,co,f in c['luz'][:2]:
    for _ in range(4): x0=(lx+r.uniform(-.05,.05))*w; an=r.uniform(-.55,.55); L=h*1.3; w0,w1=r.uniform(8,22),r.uniform(60,170); p=np.array([(x0-w0,ly*h-60),(x0+w0,ly*h-60),(x0+math.tan(an)*L+w1,ly*h+L),(x0+math.tan(an)*L-w1,ly*h+L)],np.int32); t=np.zeros((h,w),np.uint8); cv2.fillPoly(t,[p],255); a+=t.astype(F)/255*r.uniform(.03,.075)
  a=G(a,5)*np.linspace(1.,.35,h)[:,None].astype(F); a=cv2.resize(a,(ww,hh)); co=F(c['luz'][0][3])[::-1]/255; return np.clip(x+(1-x)*co*a[...,None],0,1)
def lee(f): a=cv2.imread(f,-1); a=a.astype(F)/255; return (a[...,:3],a[...,3]) if a.shape[2]==4 else (a,np.ones(a.shape[:2],F))
def hazlo(n,solo=None):
  import glob
  for f in sorted(glob.glob(f'{ORI}/{n}*.webp')):
    b=os.path.basename(f)[:-5]; suf=b[len(n):]; 
    if suf.startswith('-publico') : continue
    im,al=lee(f); sem=len(b)*7+ord(b[0]); lejos=suf=='-lejos'
    im=aviva(im,n,lejos)
    if not lejos: im=np.where(al[...,None]>.02,im,G(im*al[...,None],9)/np.maximum(G(al,9),.02)[...,None]); im=afila(im,Q); al=np.clip((cv2.resize(al,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC)-.5)*1.8+.5,0,1)
    bg=np.where(al[...,None]>.02,im,G(im*al[...,None],9)/np.maximum(G(al,9),.02)[...,None]); x=tinta(bg,al,n,sem,lejos=lejos)
    if suf in('','-roto') and n!='club': x=suelo_(x,n,sem)   # el club está limpio
    if suf in('','-roto','-lejos'): x=rayos(x,n,sem)
    if suf=='-frente': x=x*.55
    # el borde de cada recorte lleva su propia tinta
    bo=np.clip(cv2.dilate(al,np.ones((3,3)))-cv2.erode(al,np.ones((7,7))),0,1)*(al.min()<.5); x=x*(1-.80*bo[...,None])+F([.05,.03,.035])*.80*bo[...,None]
    o=np.dstack([x,al]) if al.min()<.99 else x; cv2.imwrite(f'{SAL}/{b}.webp',(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
if __name__=='__main__':
  for n in (sys.argv[1].split(',') if len(sys.argv)>1 else E): hazlo(n); print(n)
