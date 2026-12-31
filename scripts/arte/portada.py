"""Cielo de la portada: tormenta, mar e islas. El sello lo pinta sello.py y las siluetas el motor de arte. python3 scripts/arte/portada.py"""
import os,sys,math,cv2,numpy as np,cairocffi as cairo
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
F=np.float32; W,H=2816,1584; RA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); OUT=f'{RA}/src/assets/portada'; SOL=(1408,640)
hx=lambda h:F([int(h[i:i+2],16) for i in(5,3,1)])/255; G=lambda a,s:cv2.GaussianBlur(a,(0,0),s); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ruido(w,h,e,sem,oc=4):
  r=np.random.default_rng(sem); o=np.zeros((h,w),F); a=1.; t=0
  for i in range(oc): k=max(2,int(e/2**i)); o+=a*cv2.resize(r.random((h//k+2,w//k+2)).astype(F),(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=.55
  return o/t
yy,xx=np.mgrid[0:H,0:W].astype(F)
def dibujo(fn):
  sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(sf); fn(c); a=np.frombuffer(sf.get_data(),np.uint8).reshape(H,W,4).astype(F)/255; o=a.copy(); o[...,:3]/=np.maximum(o[...,3:],1e-3); return o
def sobre(b,p,k=1.): a=p[...,3:]*k; return b*(1-a)+p[...,:3]*a
def grad(t,*par):
  o=np.zeros(t.shape+(3,),F); 
  for i in range(3): o[...,i]=np.interp(t,[p[0] for p in par],[hx(p[1])[i] for p in par])
  return o
rgb=lambda h:[int(h[i:i+2],16)/255 for i in(1,3,5)]
def cielo():
  d=np.hypot(xx-SOL[0],(yy-SOL[1])*1.05); an=np.arctan2(yy-SOL[1],xx-SOL[0]); im=grad(yy/H,(0,'#050826'),(.28,'#16309a'),(.52,'#6a2ac8'),(.68,'#ff4a94'),(.76,'#ffc2d8'),(1,'#ffe8f0'))
  nb=ruido(W,H,420,3,5); im=im*(1-.55*ss(.50,.66,nb)*ss(.8,.2,yy/H))[...,None]+hx('#2a1a78')*(.40*ss(.50,.66,nb)*ss(.8,.2,yy/H))[...,None]
  im+=hx('#ff7ac0')*(np.exp(-(d/760)**2)*.75)[...,None]+hx('#fff0d0')*(np.exp(-(d/420)**2)*.6)[...,None]
  # brochazos que salen del sello
  r=np.random.default_rng(5); n=96; ang=((an+math.pi)/(2*math.pi)*n); k=np.floor(ang).astype(int)%n; fr=ang-np.floor(ang); a0=r.random(n); a1=r.random(n); t0=r.random(n); borde=np.abs(fr-.5)*2+(ruido(W,H,46,8,3)-.5)*.7; raya=ss(1.0,.72,borde/(.35+.6*a0[k]))*ss(430+260*a1[k],620+420*a1[k],d)*(a0[k]>.36); c=np.where((t0[k]<.42)[...,None],hx('#04061c'),np.where((t0[k]<.74)[...,None],hx('#3f7cff'),hx('#ffe2f2'))); im=im*(1-raya[...,None]*.82)+c*(raya[...,None]*.82)
  # trama de cartel hacia las orillas
  px=(xx*.94+yy*.34)/17; py=(yy*.94-xx*.34)/17; pt=np.hypot(px-np.floor(px)-.5,py-np.floor(py)-.5); im*=1-.42*(pt<.50*ss(.35,1.05,d/1700))[...,None]
  def sello(c):
    c.translate(*SOL)
    for i in range(14):
      c.save(); c.rotate(i*2*math.pi/14); c.move_to(-46,-452); c.curve_to(-10,-590,86,-640,190,-618); c.curve_to(150,-540,96,-480,66,-440); c.close_path(); c.set_source_rgb(*rgb('#e9e6f6' if i%2 else '#5a5a86')); c.fill_preserve(); c.set_source_rgb(*rgb('#0b0820')); c.set_line_width(15); c.set_line_join(1); c.stroke(); c.restore()
    for R,q in((470,'#0b0820'),(452,'#ffd23c'),(428,'#0b0820'),(416,'#fffaf0')): c.arc(0,0,R,0,7); c.set_source_rgb(*rgb(q)); c.fill()
    c.rotate(.42); c.arc_negative(0,0,416,-math.pi/2,math.pi/2); c.arc(0,208,208,math.pi/2,math.pi*1.5) if False else None; c.new_path(); c.arc_negative(0,0,416,-math.pi/2,math.pi/2); c.arc_negative(0,208,208,math.pi/2,-math.pi/2); c.arc(0,-208,208,math.pi/2,-math.pi/2+2*math.pi*0) ; c.close_path(); c.set_source_rgb(*rgb('#141030')); c.fill()
    c.arc(0,-208,62,0,7); c.set_source_rgb(*rgb('#fffaf0')); c.fill(); c.arc(0,208,62,0,7); c.set_source_rgb(*rgb('#141030')); c.fill()
  # el sello va aparte (sello.py) para que pueda girar; aquí solo queda su resplandor
  im+=hx('#ffd0e8')*(np.exp(-((d-440)/90)**2)*.35)[...,None]
  # islas y mar
  def isla(c):
    for y0,al,q,s in((1130,190,'#4a2a9a',4),(1180,150,'#241a5c',9)):
      rr=np.random.default_rng(s); c.move_to(-10,H); x=-10; 
      while x<W+60: b=abs(x-SOL[0])/1408; c.line_to(x,y0-al*(.18+b*b*1.1)*(.6+.7*rr.random())); x+=60+rr.random()*70
      c.line_to(W+10,H); c.close_path(); c.set_source_rgb(*rgb(q)); c.fill()
  im=sobre(im,dibujo(isla)); m=ss(1196,1206,yy)[...,None]; mar=grad((yy-1200)/384,(0,'#ff9ac4'),(.25,'#5a3ac0'),(1,'#0a0e3a')); ol=ruido(W,H,60,21,3); mar=mar*(1-.5*(np.sin(yy*.16*(1+(yy-1200)/300)+ol*9)>.55)[...,None]*.8)+hx('#fff0f8')*((np.sin(yy*.20*(1+(yy-1200)/300)+ol*11+xx*.002)>.9)*np.exp(-((xx-SOL[0])/(260+yy*.3))**2))[...,None]; im=im*(1-m)+mar*m
  # relámpagos
  def rayo(c):
    for sem,x0,y0,x1,y1 in((1,250,-10,520,760),(4,2590,-10,2300,820),(7,900,-10,760,330),(9,1960,-10,2090,360)):
      r=np.random.default_rng(sem); P=[(x0+(x1-x0)*t+r.normal(0,44)*(0<t<1),y0+(y1-y0)*t) for t in np.linspace(0,1,11)]; ram=[(P[i],(P[i][0]+r.normal(0,150),P[i][1]+130+r.random()*90)) for i in(3,5,7)]
      for w,q in((30,'#2a50ff'),(16,'#7ac0ff'),(8,'#ffffff')):
        c.set_source_rgba(*rgb(q),.45 if w==30 else 1); c.set_line_join(0); c.set_miter_limit(20)
        for i,(a,b) in enumerate(zip(P,P[1:])): c.set_line_width(w*(1-i*.075)); c.move_to(*a); c.line_to(*b); c.stroke()
        for a,b in ram: c.set_line_width(w*.4); c.move_to(*a); c.line_to((a[0]+b[0])/2+24,(a[1]+b[1])/2-14); c.line_to(*b); c.stroke()
  z=dibujo(rayo); im=np.clip(im+G(z[...,:3]*z[...,3:],16)*.8,0,1.4); im=sobre(im,z)
  im=np.clip(im,0,1).astype(F); im=cv2.bilateralFilter(im,9,.10,6); l=im@F([.114,.587,.299]); e=np.clip((G(l,1.2)-G(l,2.4))*26+1.3,0,1); im*=(.25+.75*e)[...,None]; g=np.random.default_rng(2).normal(0,.018,(H,W,1)).astype(F); return np.clip(im+g,0,1)
def guarda(L,n):
  if L.shape[2]==4: o=L.copy(); o[...,:3]/=np.maximum(o[...,3:],1e-3)
  else: o=L
  cv2.imwrite(f'{OUT}/{n}.webp',(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
if __name__=='__main__':
  os.makedirs(OUT,exist_ok=True); guarda(cielo(),'cielo')
