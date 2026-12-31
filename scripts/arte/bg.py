import cairocffi as cairo, numpy as np, cv2, math, sys, os
from multiprocessing import Pool
W,H,G=3072,960,825
OUT='src/assets/escenarios/'
def hx(c,a=1.0):
  c=c.lstrip('#'); return tuple(int(c[i:i+2],16)/255 for i in(0,2,4))+(a,)
def mix(a,b,t): A,B=hx(a),hx(b); return '#%02x%02x%02x'%tuple(int(255*(A[i]*(1-t)+B[i]*t)) for i in range(3))
INK='#14161c'
class L:
  def __init__(s,seed=1):
    s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); s.c=cairo.Context(s.sf); s.r=np.random.default_rng(seed); s.c.set_line_join(cairo.LINE_JOIN_ROUND); s.c.set_line_cap(cairo.LINE_CAP_ROUND)
  def src(s,f,a=1.0):
    if isinstance(f,str): s.c.set_source_rgba(*hx(f,a))
    else:
      (x0,y0,x1,y1),stops=f[:2]
      g=cairo.LinearGradient(x0,y0,x1,y1) if len(f)==2 else cairo.RadialGradient(x0,y0,0,x0,y0,x1)
      for t,c,*al in stops: g.add_color_stop_rgba(t,*hx(c,al[0] if al else 1))
      s.c.set_source(g)
  def fin(s,fill,lw,a=1.0,ink=INK):
    c=s.c
    if fill is not None: s.src(fill,a); c.fill_preserve()
    if lw>0:
      p=c.copy_path(); s.src(ink); c.set_line_width(lw); c.stroke()
      c.save(); c.translate(*(s.r.random(2)*lw*1.3-lw*.65)); c.append_path(p); s.src(ink,.5); c.set_line_width(lw*.45); c.stroke(); c.restore()
    else: c.new_path()
  def poly(s,pts,fill,lw=4,a=1.0,close=True,ink=INK):
    s.c.new_path()
    for x,y in pts: s.c.line_to(x,y)
    if close: s.c.close_path()
    s.fin(fill,lw,a,ink)
  def rect(s,x,y,w,h,fill,lw=4,a=1.0,r=0,ink=INK):
    c=s.c; c.new_path()
    if r:
      for (cx,cy,t) in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)): c.arc(cx,cy,r,math.radians(t),math.radians(t+90))
      c.close_path()
    else: c.rectangle(x,y,w,h)
    s.fin(fill,lw,a,ink)
  def ell(s,x,y,rx,ry,fill,lw=4,a=1.0,rot=0,ink=INK):
    c=s.c; c.new_path(); c.save(); c.translate(x,y); c.rotate(rot); c.scale(max(rx,.1),max(ry,.1)); c.arc(0,0,1,0,7); c.restore(); s.fin(fill,lw,a,ink)
  def curve(s,pts,lw,col=INK,a=1.0):
    c=s.c; c.new_path(); c.move_to(*pts[0])
    for i in range(1,len(pts)):
      x0,y0=pts[i-1]; x1,y1=pts[i]; p=pts[i-2] if i>1 else pts[0]; n=pts[i+1] if i+1<len(pts) else pts[i]
      c.curve_to(x0+(x1-p[0])/6,y0+(y1-p[1])/6,x1-(n[0]-x0)/6,y1-(n[1]-y0)/6,x1,y1)
    s.src(col,a); c.set_line_width(lw); c.stroke()
  def rope(s,pts,lw,col): s.curve(pts,lw+7); s.curve(pts,lw,col); s.curve([(x,y-lw*.22) for x,y in pts],lw*.25,'#ffffff',.45)
  def text(s,t,x,y,size,fill,font='Bungee',lw=0,bold=False,rot=0,a=1.0):
    c=s.c; c.save(); c.translate(x,y); c.rotate(rot); c.select_font_face(font,0,1 if bold else 0); c.set_font_size(size); e=c.text_extents(t); c.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); c.text_path(t)
    if lw: p=c.copy_path(); c.new_path(); c.append_path(p); s.src(INK); c.set_line_width(lw); c.stroke(); c.append_path(p)
    s.src(fill,a); c.fill(); c.restore()
  def clip(s,pts):
    s.c.save(); s.c.new_path()
    for p in pts: s.c.line_to(*p)
    s.c.close_path(); s.c.clip()
  def hatch(s,x,y,w,h,step=11,lw=2.2,a=.4,ang=45,col=INK):
    c=s.c; c.save(); c.rectangle(x,y,w,h); c.clip(); s.src(col,a); c.set_line_width(lw); d=math.radians(ang); R=math.hypot(w,h); cx,cy=x+w/2,y+h/2
    for i in np.arange(-R/2,R/2,step):
      o=s.r.random()*R*.18; px,py=cx+math.cos(d+1.5708)*i,cy+math.sin(d+1.5708)*i
      c.move_to(px-math.cos(d)*(R/2-o),py-math.sin(d)*(R/2-o)); c.line_to(px+math.cos(d)*(R/2-o),py+math.sin(d)*(R/2-o)); c.stroke()
    c.restore()
  def yin(s,x,y,rx,ry,light,dark,lw=5):
    c=s.c; c.save(); c.translate(x,y); c.scale(rx,ry)
    def arc(cx,cy,r,a0,a1,f): c.new_path(); c.arc(cx,cy,r,a0,a1); s.src(f); c.fill()
    p=math.pi; arc(0,0,1,0,7,light); arc(0,0,1,p/2,p*1.5,dark); arc(0,-.5,.5,0,7,dark); arc(0,.5,.5,0,7,light); arc(0,-.5,.14,0,7,light); arc(0,.5,.14,0,7,dark); c.restore(); s.ell(x,y,rx,ry,None,lw)
  def glow(s,x,y,r,col,a=.5): s.c.save(); s.c.set_operator(cairo.OPERATOR_SCREEN if False else cairo.OPERATOR_OVER); s.ell(x,y,r,r,((x,y,r,0),[(0,col,a),(.4,col,a*.45),(1,col,0)],1),0); s.c.restore()
  def arr(s): return np.frombuffer(s.sf.get_data(),np.uint8).reshape(H,W,4).astype(np.float32)/255
  def save(s,name,tone=True,vig=False,q=84,wobble=3.2):
    a=s.arr().copy(); al=a[...,3:]; rgb=a[...,:3]/np.maximum(al,1e-3)
    r=np.random.default_rng(7); n=lambda sc:cv2.resize(r.random((int(H/sc)+3,int(W/sc)+3)).astype(np.float32),(W,H),interpolation=2)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); dx=(n(26)-.5)*wobble*2+(n(9)-.5)*wobble*.8; dy=(n(26)-.5)*wobble*2+(n(9)-.5)*wobble*.8
    a=cv2.remap(np.dstack([rgb*al,al]),xx+dx,yy+dy,1,borderMode=cv2.BORDER_REPLICATE); al=a[...,3:]; rgb=a[...,:3]/np.maximum(al,1e-3)
    wash=(n(60)*.6+n(17)*.4)[...,None]; rgb=rgb*(.90+.2*wash)
    if tone:
      t=cv2.GaussianBlur(rgb.mean(2),(0,0),3); P=8.; u=(xx+yy)*.707/P; v=(xx-yy)*.707/P; rr=np.hypot(u-np.round(u),v-np.round(v)); d=np.clip((np.clip((.42-t)*1.2,0,.40)-rr)/.1+.5,0,1)*(t<.42)*(t>.09); rgb=rgb*(1-d[...,None]*.26)
    if vig:
      e=np.clip(np.hypot((xx/W-.5)*1.7,(yy/H-.5)*.9)-.42,0,1)[...,None]; rgb=rgb*(1-e*.55)
    rgb=np.clip(rgb+(r.random((H,W,1))-.5)*.022,0,1); o=(np.dstack([rgb,al])*255).astype(np.uint8)
    if al.min()>.995: o=o[...,:3]
    cv2.imwrite(OUT+name+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q])
# ───────── público
KINDS=['gato','oso','conejo','zorro','rana','pajaro','raton']
def fan(l,x,y,s,seed,dim=0.0,arms=None):
  r=np.random.default_rng(seed); k=KINDS[r.integers(len(KINDS))]; D=lambda c:mix(c,'#262c3e',dim); lw=3.4*s**.5
  fur=D({'gato':['#c9a27a','#8a8f9a','#e8dcc4'],'oso':['#8a5f3c','#b98a5c','#5b4a44'],'conejo':['#efe6da','#c9b8a8','#d9cfe0'],'zorro':['#d9803c','#c96a2e','#e09a55'],'rana':['#7fb35a','#5f9a6a','#9cc46a'],'pajaro':['#5c86b8','#d9b648','#c96a5a'],'raton':['#a8a4a8','#cbbfb4','#8f949c']}[k][r.integers(3)]); sh=D(['#3f6f9c','#d9a23c','#4f8f6a','#b9564c','#e8e2d2','#6f5f9c','#2f4a66'][r.integers(7)])
  up=arms if arms is not None else r.random()<.55; l.c.save(); l.c.translate(x,y); l.c.scale(s,s); l.c.rotate((r.random()-.5)*.14)
  for sd in(-1,1):
    if up: l.curve([(sd*34,-46),(sd*58,-82),(sd*(50+r.random()*20),-126-r.random()*16)],19+7); l.curve([(sd*34,-46),(sd*58,-82),(sd*52,-128)],19,sh); l.ell(sd*53,-138,13,14,fur,lw)
    else: l.curve([(sd*36,-46),(sd*52,-20),(sd*36,4)],19+7); l.curve([(sd*36,-46),(sd*52,-20),(sd*36,4)],19,sh)
  l.poly([(-38,44),(-42,-34),(-26,-58),(26,-58),(42,-34),(38,44)],sh,lw)
  if r.random()<.4: l.rect(-41,-22,82,13,D('#f3ecd9'),0)
  hy=-96
  if k in('gato','zorro'):
    for sd in(-1,1): l.poly([(sd*14,hy-34),(sd*36,hy-68),(sd*44,hy-18)],fur,lw); l.poly([(sd*24,hy-36),(sd*35,hy-56),(sd*38,hy-28)],D('#e0a0a0'),0)
  if k in('oso','raton'):
    R=16 if k=='oso' else 23
    for sd in(-1,1): l.ell(sd*35,hy-34,R,R,fur,lw); l.ell(sd*35,hy-33,R*.55,R*.55,D('#dba8a0'),0)
  if k=='conejo':
    for sd in(-1,1): l.ell(sd*19,hy-68,12,36,fur,lw,rot=sd*.2); l.ell(sd*19,hy-66,5,25,D('#e8b0b0'),0,rot=sd*.2)
  l.ell(0,hy,46,40,fur,lw)
  if k=='rana':
    for sd in(-1,1): l.ell(sd*24,hy-34,16,16,fur,lw)
  if k=='pajaro':
    for i in(-1,0,1): l.poly([(i*9-6,hy-34),(i*17,hy-62),(i*9+7,hy-35)],fur,lw)
  ey=hy-34 if k=='rana' else hy-5; look=(r.random()-.5)*6
  for sd in(-1,1): l.ell(sd*(24 if k=='rana' else 17),ey,11,12,D('#fbf7ec'),lw*.7); l.ell(sd*(24 if k=='rana' else 17)+look,ey+2,5,6,INK,0); l.ell(sd*(24 if k=='rana' else 17)+look-2,ey-1,1.8,2,'#ffffff',0)
  if k=='pajaro': l.poly([(-12,hy+9),(12,hy+9),(0,hy+27)],D('#e8a83c'),lw*.8)
  elif r.random()<.7: l.ell(0,hy+18,13,10,D('#7a2f35'),lw*.8); l.rect(-8,hy+9,16,4,D('#fffaf0'),0); l.ell(0,hy+8,5,3.6,INK,0)
  else: l.curve([(-11,hy+14),(-4,hy+20),(0,hy+15),(4,hy+20),(11,hy+14)],3); l.ell(0,hy+8,5,3.6,INK,0)
  if r.random()<.2: l.rect(-48,hy-26,96,14,D('#f3ecd9'),lw*.7); l.ell(0,hy-19,6,6,D('#c9423a'),0)
  l.c.restore()
def crowd(name,rows,seed,dim):
  for part in(0,1):
    l=L(seed+part)
    for ri,(y,s,step,x0,x1,dm) in enumerate(rows):
      n=0; x=x0+(ri%2)*step*.5
      while x<x1:
        if n%2==part: fan(l,x+(l.r.random()-.5)*step*.25,y,s,seed*97+ri*131+n,dm)
        x+=step; n+=1
    l.save(name+('-publico-a' if part==0 else '-publico-b'),tone=False,q=80,wobble=1.6)
def planks(l,y0,y1,vx,vy,n,cols,lw=2.6):
  xs=np.linspace(-1.9*W,2.9*W,n+1); P=lambda x,y:(vx+(x-vx)*(y-vy)/(H-vy),y)
  for i in range(n):
    l.poly([P(xs[i],y0),P(xs[i+1],y0),P(xs[i+1],y1),P(xs[i],y1)],cols[(i*7+i//3)%len(cols)],lw)
    for k in range(3): t=l.r.random(); X=xs[i]+(xs[i+1]-xs[i])*l.r.random(); yy=y0+(y1-y0)*t; a,b=P(X,yy),P(X,min(y1,yy+20+60*t)); l.curve([a,b],1.8,INK,.35)
    if l.r.random()<.8: yy=y0+(y1-y0)*l.r.random()**.7; l.curve([P(xs[i],yy),P(xs[i+1],yy)],lw*.9,INK,.8)
def lantern(l,x,y,s,col='#d9483a',glow='#ffd98a',txt=None,cord=None):
  l.curve([(x,cord if cord is not None else 0),(x,y-46*s)],4); l.glow(x,y,150*s,glow,.55); l.ell(x,y,44*s,52*s,((x-10*s,y-10*s,60*s,0),[(0,mix(col,'#fff2c0',.55)),(1,col)],1),4.5)
  for i in(-2,-1,0,1,2): l.curve([(x-44*s*math.cos(i*.42),y+i*19*s),(x,y+i*19*s+6*s),(x+44*s*math.cos(i*.42),y+i*19*s)],2,INK,.55)
  for yy in(-53,45): l.rect(x-19*s,y+yy*s,38*s,10*s,'#3a2a22',3)
  for i in(-1,0,1): l.curve([(x+i*5*s,y+56*s),(x+i*7*s,y+92*s)],3,'#e0b040')
  if txt: l.text(txt,x,y,46*s,INK,'Noto Serif CJK JP',bold=True)
def scroll(l,x,y,w,h,draw):
  l.rect(x+7,y+9,w,h,INK,0,.35); l.rect(x,y,w,h,'#7d3f34',4); l.rect(x+w*.1,y+h*.08,w*.8,h*.84,'#f3e8cf',3); l.rect(x-12,y-12,w+24,16,'#5a3a26',4,r=6); l.rect(x-14,y+h-4,w+28,18,'#5a3a26',4,r=7); draw(x+w/2,y+h/2)
# ───────── DOJANG
def dojang(broken=False):
  if not broken:
    f=L(3); f.rect(0,0,W,H,((0,0,0,H),[(0,'#1d3357'),(.55,'#6f8fb8'),(1,'#c9d3d6')]),0); f.glow(1250,210,300,'#fff6d8',.7); f.ell(1250,210,92,92,'#fff8e2',4)
    for i in range(7): f.ell(1190+i*22,185+(i*37)%50,8+i%3*4,7+i%3*3,'#e8dcc0',0,.6)
    for (yb,col,am) in((560,'#5f7d9c',150),(640,'#46657f',120)):
      pts=[(0,H)]+[(x,yb-abs(math.sin(x*.0023+yb))*am-abs(math.sin(x*.0071))*40) for x in range(0,W+1,24)]+[(W,H)]; f.poly(pts,col,4)
    for i in range(70):
      x=i*46+f.r.random()*30; h=330+f.r.random()*260; c=['#5f9a4f','#4b8545','#79b05c'][i%3]
      for k in range(int(h/52)): f.rect(x,H-160-k*52-52,13,49,c,2.6,r=3)
      for k in range(7):
        a=-.3-f.r.random()*2.5; y=H-160-h*(.35+.65*f.r.random()); f.poly([(x+6,y),(x+6+math.cos(a)*24-6,y+math.sin(a)*16),(x+6+math.cos(a)*56,y+math.sin(a)*34)],mix(c,'#a8d070',.4),1.8)
    f.save('dojang-lejos',vig=False)
  l=L(5); top=95; fl=640
  wall=(110,2962)
  # muro con huecos: ventana circular y paneles laterales abiertos
  c=l.c; c.push_group()
  l.rect(0,0,W,fl,((0,0,0,fl),[(0,'#a98a66'),(1,'#cbb08a')]),0)
  l.hatch(0,0,W,120,13,2,.25,-50)
  # paneles shoji
  for i in range(-1,13):
    x=60+i*250
    if i in(5,6): continue
    l.rect(x,190,236,fl-190,((x,190,x+120,fl),[(0,'#fff6de'),(.6,'#f7e6c0'),(1,'#e6cfa2')]),5)
    if i%3==1:
      for k in range(4): bx=x+40+k*50; l.curve([(bx,fl),(bx+14,430),(bx+4,230)],9,'#8aa07a',.33); [l.poly([(bx+8,300+j*70),(bx+44,280+j*70),(bx+70,296+j*70)],'#8aa07a',0,.33) for j in range(3)]
    for k in range(1,4): l.rect(x+k*59-3,190,7,fl-190,'#4a2f20',1.6)
    for k in range(1,7): l.rect(x,190+k*64-3,236,7,'#4a2f20',1.6)
    l.rect(x,190,236,fl-190,None,8,ink='#3a2418'); l.rect(x+6,fl-70,224,66,'#7d5434',4); l.hatch(x+8,fl-68,220,62,10,1.6,.28,0)
    l.ell(x+218,430,6,15,'#2a1a12',2)
  # nicho central (tokonoma)
  l.rect(1296,120,480,fl-120,((0,120,0,fl),[(0,'#6f5138'),(1,'#8e6b48')]),7); l.hatch(1300,124,470,fl-130,14,2,.3,60)
  c.save(); c.new_path(); c.arc(1536,345,165,0,7); c.set_operator(cairo.OPERATOR_CLEAR); c.fill(); c.restore()
  for a in range(0,180,45): r_=math.radians(a); l.curve([(1536-math.cos(r_)*165,345-math.sin(r_)*165),(1536+math.cos(r_)*165,345+math.sin(r_)*165)],9,'#3a2418')
  l.ell(1536,345,165,165,None,20,ink='#3a2418'); l.ell(1536,345,152,152,None,3)
  for sd,tx in((-1,'均'),(1,'衡')): scroll(l,1536+sd*205-34,190,68,270,lambda x,y,tx=tx:l.text(tx,x,y,50,INK,'Noto Serif CJK JP',bold=True))
  l.rect(1330,fl-120,412,30,'#5a3a26',5); l.rect(1350,fl-90,372,90,'#6b4630',5); [l.rect(1362+i*118,fl-80,112,70,'#7d5434',4) for i in range(3)]; [l.ell(1418+i*118,fl-45,8,8,'#d9b048',3) for i in range(3)]
  # trofeos, bonsai, vela
  for x,s in((1390,1),(1455,.8),(1680,1)): l.poly([(x-20*s,fl-190*1),(x+20*s,fl-190),(x+12*s,fl-150),(x-12*s,fl-150)],'#e6bd4a',4); l.rect(x-4,fl-150,8,16,'#c99a30',3); l.rect(x-17*s,fl-136,34*s,16,'#3a2a22',3)
  l.poly([(1530,fl-138),(1602,fl-138),(1592,fl-120),(1540,fl-120)],'#4f7f8f',4); l.curve([(1566,fl-138),(1558,fl-165),(1580,fl-182)],10,'#5a3a26')
  for i in range(6): l.ell(1548+i*12,fl-186-(i%3)*12,17,12,['#4f8a45','#6fa857'][i%2],3)
  # estante de armas
  for x0 in(420,2420):
    l.rect(x0,300,230,18,'#5a3a26',5); l.rect(x0,430,230,18,'#5a3a26',5); l.rect(x0+4,250,16,330,'#6b4630',5); l.rect(x0+210,250,16,330,'#6b4630',5)
    for i in range(4): x=x0+44+i*46; l.rect(x,222-(i%2)*26,9,380+(i%2)*26,['#c99a5a','#8a5a34','#d9b87a','#7a3a2a'][i],3.4,r=4); (l.poly([(x-7,222),(x+16,222),(x+5,150)],'#c9d3dc',3.6) if i%2==0 else l.ell(x+4,196,12,12,'#b0402f',3))
  # cinturones colgados y guantes
  for x0 in(900,2010):
    l.rect(x0,262,210,14,'#5a3a26',4,r=5)
    for i,cc in enumerate(['#f2efe6','#e8c545','#4f9a55','#3f6fae','#b93a34','#23242c']):
      x=x0+14+i*33; l.poly([(x,270),(x+18,270),(x+20,400+(i%3)*16),(x+3,410+(i%3)*16)],cc,3.4); l.poly([(x+6,270),(x+24,272),(x+30,370),(x+14,376)],mix(cc,'#000000',.12),3)
  # columnas y vigas
  for x in(20,790,1240,1790,2250,3010): l.rect(x,60,44,fl-40,((x,0,x+44,0),[(0,'#7a4a2c'),(.4,'#9c6640'),(1,'#5a3420')]),6); l.hatch(x+22,60,20,fl-60,9,1.8,.4,80); l.rect(x-8,fl-14,60,30,'#8d8a80',5)
  l.rect(0,150,W,40,((0,150,0,190),[(0,'#8a5636'),(1,'#5f3a24')]),6); l.rect(0,40,W,60,((0,40,0,100),[(0,'#6b4028'),(1,'#4a2a1a')]),7)
  for i in range(26): l.poly([(i*124,0),(i*124+44,0),(i*124+34,104),(i*124+10,104)],'#5a3622',4)
  l.rect(1286,96,500,82,'#2a1c16',6,r=6); l.rect(1298,106,476,62,'#d9b45a',3,r=4); l.text('EQUILIBRIO',1536,137,50,'#2a1c16')
  for x,t in((640,'武'),(1090,None),(1985,None),(2420,'道')): lantern(l,x,232,.95,txt=t,cord=100)
  # sacos y colchonetas
  for x in(250,2750): l.curve([(x,60),(x,300)],7); l.rect(x-42,300,84,240,((x-42,0,x+42,0),[(0,'#4a6a8f'),(.4,'#6f93b8'),(1,'#33506f')]),6,r=22); l.rect(x-42,350,84,18,'#f2ead6',3); l.rect(x-42,470,84,18,'#f2ead6',3); l.hatch(x+8,310,32,220,9,2,.4)
  pl=['#c48a55','#b87d49','#cd9660','#ad7341','#c08650']
  planks(l,fl,H,1536,330,64,pl); l.rect(0,fl-6,W,16,'#6b4630',5)
  # tapete
  T=lambda u,v:(1536+(u)*(900+v*520),fl+48+v*250); l.poly([T(-1,0),T(1,0),T(1,1),T(-1,1)],'#7f2f2c',7); l.poly([T(-.96,.05),T(.96,.05),T(.96,.94),T(-.96,.94)],'#2f5f86',5)
  for i in range(-7,8): l.curve([T(i/7.4,.05),T(i/7.4,.94)],2.2,INK,.45)
  for v in(.3,.58): l.curve([T(-.96,v),T(.96,v)],2.2,INK,.45)
  l.yin(1536,G-20,250,62,'#efe4c8','#1b2430')
  for i in range(9): x=300+i*310; l.poly([(x,fl+14),(x+190,fl+14),(x+80,H),(x-170,H)],'#fff0c0',0,.10)
  for i in range(26): x,y=l.r.random()*W,fl+30+l.r.random()*270; l.curve([(x,y),(x+30+l.r.random()*50,y+3)],2.4,'#ffffff',.22)
  if broken:
    r=np.random.default_rng(4)
    for x0 in(60,310,2310,2560,2810):
      c.save(); c.new_path()
      for k in range(16): a=k/16*6.283; q=(1 if k%2 else .68)*(.8+r.random()*.3); c.line_to(x0+118+math.cos(a)*118*q,440+math.sin(a)*205*q)
      c.close_path(); p=c.copy_path(); c.set_operator(cairo.OPERATOR_CLEAR); c.fill(); c.restore(); c.new_path(); c.append_path(p); l.src(INK); c.set_line_width(6); c.stroke()
      for k in range(9): x,y=x0+r.random()*260-20,fl+10+r.random()*170; s_=14+r.random()*34; l.poly([(x,y),(x+s_,y-s_*.4),(x+s_*1.3,y+s_*.3),(x+s_*.4,y+s_*.5)],['#fff2d2','#e6cfa2','#5a3a26'][k%3],3.4)
      for k in range(4): a=r.random()*6.28; l.curve([(x0+118+math.cos(a)*90,440+math.sin(a)*150),(x0+118+math.cos(a)*150,440+math.sin(a)*230)],7,'#4a2f20')
  c.pop_group_to_source(); c.paint(); l.save('dojang-roto' if broken else 'dojang',vig=True)
# ───────── BANGKOK
def neon(l,x,y,w,h,t,col,size,vert=False,fnt='Bungee'):
  l.glow(x+w/2,y+h/2,max(w,h)*.85,col,.42); l.rect(x+6,y+8,w,h,INK,0,.5); l.rect(x,y,w,h,'#171b28',6,r=10); l.rect(x+9,y+9,w-18,h-18,None,5,r=7,ink=col)
  if vert: [l.text(ch,x+w/2,y+size*.8+i*(h-size*.9)/len(t),size,mix(col,'#ffffff',.55),fnt) for i,ch in enumerate(t)]
  else: l.text(t,x+w/2,y+h/2,size,mix(col,'#ffffff',.6),fnt)
def bangkok():
  f=L(11); f.rect(0,0,W,H,((0,0,0,H),[(0,'#141d3a'),(.5,'#2f3f6e'),(.8,'#7a6a8c'),(1,'#a8848a')]),0); f.glow(2150,170,260,'#e6ecff',.6); f.ell(2150,170,72,72,'#f3f1e2',4); f.ell(2130,150,14,12,'#d9d3bd',0); f.ell(2172,190,20,15,'#d9d3bd',0)
  for i in range(16): x,y=f.r.random()*W,60+f.r.random()*260; [f.ell(x+k*42,y-abs(k%3-1)*14,46,20,'#5a628c',0,.45) for k in range(5)]
  for layer,(col,base,wd) in enumerate((('#3a4672',520,110),('#2b3560',600,150))):
    x=-40
    while x<W:
      w=wd*(.7+f.r.random()*.8); h=180+f.r.random()*330; y=base-h+120; f.rect(x,y,w,H,col,3.6); 
      if f.r.random()<.4: f.rect(x+w*.4,y-70,6,70,INK,0); f.ell(x+w*.4+3,y-72,6,6,'#e0564a',0)
      for yy in np.arange(y+18,H-240,30):
        for xx in np.arange(x+12,x+w-18,26):
          if f.r.random()<.42: f.rect(xx,yy,13,17,['#ffd98a','#9ad4e8','#f2b58a'][f.r.integers(3)],0,.85)
      x+=w+4
  def stupa(x,b,s): 
    f.glow(x,b-240*s,300*s,'#ffd98a',.3)
    for i,(w,h) in enumerate(((210,40),(170,36),(132,34),(98,34))): f.rect(x-w*s/2,b-(i+1)*37*s,w*s,37*s,mix('#e0b45a','#8a6a3a',i%2*.35),3.6)
    f.poly([(x-46*s,b-148*s),(x-34*s,b-230*s),(x-12*s,b-290*s),(x,b-440*s),(x+12*s,b-290*s),(x+34*s,b-230*s),(x+46*s,b-148*s)],'#e6bd62',4)
    for i in range(6): f.curve([(x-(38-i*5)*s,b-(170+i*30)*s),(x+(38-i*5)*s,b-(170+i*30)*s)],2.6)
  stupa(860,640,1.05); stupa(700,640,.6); stupa(1010,640,.6); f.save('bangkok-lejos')
  l=L(13); fl=655
  # edificios de calle a los lados
  for (x,w,top,col) in((-40,430,60,'#6d6a78'),(390,340,170,'#8a7a6e'),(730,250,300,'#5f7382'),(2100,300,250,'#7f7482'),(2400,340,130,'#6a7a72'),(2740,400,40,'#7d6c66')):
    l.rect(x,top,w,H,((x,0,x+w,0),[(0,col),(1,mix(col,'#20263c',.45))]),6); l.hatch(x+w*.6,top,w*.4,fl-top,13,2,.3)
    for r_,yy in enumerate(range(top+40,fl-150,118)):
      for k,xx in enumerate(range(x+28,x+w-80,104)):
        on=l.r.random()<.55; l.rect(xx,yy,66,74,('#ffdf9a' if on else '#2a3350'),4); l.curve([(xx+33,yy),(xx+33,yy+74)],3); l.curve([(xx,yy+34),(xx+66,yy+34)],3)
        if on and l.r.random()<.4: l.ell(xx+22,yy+52,12,14,'#3a3040',0); l.rect(xx+8,yy+62,28,12,'#3a3040',0)
        z=l.r.random()
        if z<.3: l.rect(xx-4,yy+80,58,34,'#c9ccd0',3.4,r=4); l.ell(xx+18,yy+97,12,12,'#8a9098',2.6); l.curve([(xx+40,yy+114),(xx+42,yy+150)],3)
        elif z<.6: l.rect(xx-10,yy+78,86,9,'#4a4a58',3); [l.curve([(xx-6+q*13,yy+60),(xx-6+q*13,yy+78)],2.6) for q in range(7)]; l.curve([(xx-10,yy+58),(xx+76,yy+58)],3.4); [l.poly([(xx+4+q*24,yy+60),(xx+22+q*24,yy+60),(xx+20+q*24,yy+90),(xx+6+q*24,yy+88)],['#d9604a','#e8e2d2','#5a90b0'][q],2.6) for q in range(3)]
  for x,w,c1,c2 in((0,360,'#c9483c','#f2ead6'),(410,300,'#3f8f7a','#f2ead6'),(2130,250,'#e0a53a','#f2ead6'),(2420,320,'#3f6fae','#f2ead6'),(2780,300,'#c9483c','#f2ead6')):
    n=int(w/36)
    for i in range(n): l.poly([(x+i*w/n,470),(x+(i+1)*w/n,470),(x+(i+1)*w/n+10,535),(x+i*w/n+10,535)],c1 if i%2 else c2,3.2)
    l.rect(x+12,540,w-10,120,'#3a2c30',4); l.glow(x+w/2,590,180,'#ffcf80',.5); [l.ell(x+40+i*46,612,15,12,['#e0903a','#8fb04a','#c9483c','#ead27a'][i%4],3) for i in range(int(w/52))]; l.rect(x+8,625,w-4,40,'#7a5236',4)
    for i in range(3): l.curve([(x+60+i*70,600),(x+50+i*70,560),(x+68+i*70,520),(x+56+i*70,480)],7,'#ffffff',.25)
  neon(l,70,250,320,96,'MUAY THAI','#ff5a7a',44); neon(l,520,90,92,330,'FIGHT','#ffc845',54,True); neon(l,2130,120,270,84,'BANGKOK','#4fd0e8',42); neon(l,2640,190,92,310,'NOCHE','#b08aff',46,True); neon(l,2480,330,140,70,'24 H','#7fe08a',40); neon(l,760,340,190,66,'NOODLES','#ff9a4a',30)
  for a,b,s in(((390,180),(2110,250),90),((620,120),(2400,150),120),((980,320),(2100,270),60),((0,140),(800,330),50)): l.curve([a,((a[0]+b[0])/2,(a[1]+b[1])/2+s),b],4)
  a,b=(700,350),(2380,320)
  for i in range(17): t=(i+.5)/17; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t+math.sin(t*3.14)*70; lantern(l,x,y+30,.42,['#d9483a','#e8b84a','#4f9ab8'][i%3],cord=y-16)
  l.curve([a,((a[0]+b[0])/2,405),b],4)
  # ring
  l.rect(0,fl,W,H-fl,((0,fl,0,H),[(0,'#4b6f94'),(.5,'#5d86ab'),(1,'#42628a')]),0); l.poly([(0,fl-4),(W,fl-4),(W,fl+20),(0,fl+20)],'#b93a34',6)
  for i in range(-10,34): l.curve([(1536+(i-12)*150,fl+20),(1536+(i-12)*330,H)],2.2,INK,.22)
  for i in range(22): x,y=l.r.random()*W,fl+40+l.r.random()*250; l.ell(x,y,30+l.r.random()*100,6+l.r.random()*12,'#28405f',0,.35)
  l.yin(1536,G-10,300,74,'#dfe8ee','#1c2a44'); 
  for x,cc in((170,'#ff5a7a'),(566,'#ffc845'),(2265,'#4fd0e8'),(2686,'#b08aff'),(980,'#ffd98a'),(1960,'#ffd98a')):
    for k in range(9): l.curve([(x-60+l.r.random()*30,fl+34+k*28),(x+50+l.r.random()*50,fl+34+k*28)],9,cc,.34-k*.03)
  for i in range(46): x,y=l.r.random()*W,fl+30+l.r.random()*260; l.ell(x,y,16+l.r.random()*22,3+l.r.random()*4,None,2.4,ink='#cfe4f2')
  for i,cc in enumerate(('#d9483a','#f2ead6','#3f6fae')): y=430+i*78; l.rope([(-10,y+4),(760,y+10),(1536,y+14),(2310,y+10),(W+10,y+4)],15,cc)
  for x,cc in((230,'#c9423a'),(2842,'#3a68ae')):
    l.rect(x-26,385,52,fl-375,'#8d939c',6,r=6); l.rect(x-44,412,88,212,((x-44,0,x+44,0),[(0,mix(cc,'#ffffff',.25)),(1,mix(cc,'#101828',.35))]),6,r=16); l.text('EQ',x,515,34,'#f6efdc'); l.hatch(x+10,420,32,196,9,2,.35)
  l.save('bangkok',vig=True); crowd('bangkok',[(546,.86,96,980,2110,.58),(606,1.0,112,300,2800,.40)],41,0)
# ───────── TEMPLO
def pine(l,x,y,s,c='#4b7d55'):
  l.curve([(x,y),(x-14*s,y-130*s),(x+16*s,y-260*s)],22*s+6); l.curve([(x,y),(x-14*s,y-130*s),(x+16*s,y-260*s)],22*s,'#6b4a34')
  for (dx,dy,w) in((-90,-150,110),(80,-190,100),(-40,-250,110),(30,-310,90)):
    for k in range(6): l.ell(x+(dx-w*.4+k*w*.18)*s,y+(dy-abs(k-2.5)*-7)*s,30*s,19*s,mix(c,'#9cc46a',k%2*.3),3.2)
    l.hatch(x+(dx-w*.6)*s,y+(dy+4)*s,w*1.3*s,16*s,8,1.8,.4)
def templo():
  f=L(21); f.rect(0,0,W,H,((0,0,0,H),[(0,'#6fa3c9'),(.45,'#b9d6dd'),(.75,'#f2e6c4'),(1,'#f6e9c8')]),0); f.glow(2060,250,420,'#fff2c0',.8); f.ell(2060,250,84,84,'#fff6d6',3.4)
  for i in range(12): 
    x,y=f.r.random()*W,70+f.r.random()*230
    for k in range(6): f.ell(x+k*46-110,y-math.sin(k/5*3.14)*28,52,26,'#ffffff',0,.75)
    f.curve([(x-150,y+18),(x+150,y+16)],2.6,INK,.4)
  for (yb,col,am,fr) in((520,'#9db8c4',210,.0041),(600,'#7f9fa8',190,.0057),(690,'#5f8588',150,.0079)):
    pts=[(x,yb-abs(math.sin(x*fr+yb))**1.6*am-abs(math.sin(x*fr*2.7))*32) for x in range(0,W+1,16)]; f.poly([(0,H)]+pts+[(W,H)],col,4)
    for k in range(0,len(pts)-6,7): x,y=pts[k]; f.curve([(x,y+6),(x+16,y+44),(x+8,y+90)],2.4,INK,.28)
    for k in range(4): f.rect(0,yb-10+k*22,W,34,'#ffffff',0,.10)
  for x in(620,2480): f.poly([(x-20,350),(x+16,350),(x+30,760),(x-36,760)],'#eef6f6',3); [f.curve([(x-12+q*9,360),(x-16+q*13,740)],2.4,'#8fb4c0') for q in range(4)]
  f.save('templo-lejos')
  l=L(23); fl=640
  # pagodas
  def pagoda(x,b,s,n):
    for i in range(n):
      w=(250-i*34)*s; h=92*s; y=b-i*122*s; l.rect(x-w/2,y-h,w,h,'#b9482f',4.5)
      for k in range(5): l.rect(x-w/2+6*s+k*(w-16*s)/5,y-h+22*s,(w-16*s)/5-7*s,h-28*s,'#f2dfae' if k%2==0 else '#7d2f22',3)
      l.rect(x-w/2-6,y-12*s,w+12,12*s,'#6b2a1e',3.4); rw=w*.5+74*s
      l.poly([(x-rw-16*s,y-h-4*s),(x-rw*.7,y-h-18*s),(x-w*.34,y-h-52*s),(x+w*.34,y-h-52*s),(x+rw*.7,y-h-18*s),(x+rw+16*s,y-h-4*s),(x+rw*.8,y-h+8*s),(x-rw*.8,y-h+8*s)],'#45675f',5)
      for k in range(13): t=k/12*2-1; l.curve([(x+t*w*.33,y-h-50*s),(x+t*rw*.86,y-h+4*s)],2.4,INK,.6)
      for sd in(-1,1): l.curve([(x+sd*(rw+10*s),y-h),(x+sd*(rw+10*s),y-h+24*s)],2.4); l.ell(x+sd*(rw+10*s),y-h+30*s,7*s,9*s,'#e0b040',2.6)
    t=b-n*122*s; l.rect(x-5*s,t-96*s,10*s,96*s,'#d9a83a',3); [l.ell(x,t-26*s-q*18*s,(17-q*3)*s,6*s,'#e6bd4a',2.6) for q in range(4)]
  pagoda(560,fl,1.0,4); pagoda(2560,fl,.82,4)
  for x,s in((160,1.2),(880,.95),(2190,.95),(2920,1.25)): pine(l,x,fl+4,s)
  # escalinata y portón
  for i in range(8): l.rect(1536-330-i*18,fl-120+i*16,660+i*36,18,mix('#c9c2ae','#9a9484',i/8),4)
  for sd in(-1,1):
    x=1536+sd*300; l.rect(x-30,190,60,fl-190,((x-30,0,x+30,0),[(0,'#d95a3c'),(.4,'#e67a55'),(1,'#9c3222')]),6); l.rect(x-42,fl-60,84,62,'#8d8a80',5); l.hatch(x+8,200,20,fl-270,9,2,.35); l.rect(x-36,300,72,20,'#e0b040',4)
  l.rect(1536-390,250,780,40,'#c9482f',6); l.rect(1536-54,170,108,120,'#2a3a52',6); l.rect(1536-44,180,88,100,'#e0b84a',3); l.text('道',1536,230,70,INK,'Noto Serif CJK JP',bold=True)
  l.poly([(1536-500,172),(1536-440,150),(1536-330,140),(1536+330,140),(1536+440,150),(1536+500,172),(1536+470,120),(1536+340,84),(1536-340,84),(1536-470,120)],'#3f5f58',7); [l.curve([(1536-330+i*44,88),(1536-350+i*47,140)],2.8,INK,.6) for i in range(16)]
  for sd in(-1,1): l.curve([(1536+sd*400,100),(1536+sd*470,84),(1536+sd*520,96),(1536+sd*508,62)],13+7); l.curve([(1536+sd*400,100),(1536+sd*470,84),(1536+sd*520,96),(1536+sd*508,62)],13,'#e0b040')
  l.curve([(1246,300),(1390,345),(1536,356),(1682,345),(1826,300)],20+7); l.curve([(1246,300),(1390,345),(1536,356),(1682,345),(1826,300)],20,'#e6d9b0'); [l.poly([(x,340),(x+18,340),(x+10,362),(x+22,364),(x+4,398),(x+10,370),(x-4,368)],'#fffaf0',2.6) for x in(1340,1440,1610,1720)]
  # baranda, faroles de piedra, leones
  l.rect(0,fl-58,1130,16,'#c9482f',4); l.rect(1942,fl-58,1130,16,'#c9482f',4)
  for x in list(range(20,1130,86))+list(range(1960,3060,86)): l.rect(x,fl-84,20,88,'#b53f2a',4); l.ell(x+10,fl-90,13,11,'#e0b040',3)
  for x in(350,1080,1992,2740): 
    l.rect(x-16,fl-108,32,110,'#a8a496',5); l.rect(x-36,fl-124,72,20,'#b9b4a4',5); l.rect(x-27,fl-180,54,56,'#b9b4a4',5); l.rect(x-14,fl-170,28,36,'#ffdf8a',3); l.glow(x,fl-152,90,'#ffe08a',.5); l.poly([(x-54,fl-180),(x-30,fl-214),(x+30,fl-214),(x+54,fl-180)],'#8d8a80',5); l.ell(x,fl-222,12,12,'#a8a496',4); l.ell(x-20,fl-116,16,6,'#7fa35a',0)
  # suelo de losas
  l.rect(0,fl,W,H-fl,((0,fl,0,H),[(0,'#b9b29c'),(1,'#9c967f')]),0)
  P=lambda x,y:(1536+(x-1536)*(y-330)/(H-330),y); ys=[fl,672,712,764,836,H]
  for j in range(5):
    for i in range(-12,14):
      x0=1536+(i+(j%2)*.5)*430; q=[P(x0,ys[j]),P(x0+430,ys[j]),P(x0+430,ys[j+1]),P(x0,ys[j+1])]; l.poly(q,['#bdb69f','#aea791','#c6bfa8','#a49d87'][l.r.integers(4)],3.4)
      if l.r.random()<.4: a=q[0]; b=q[2]; m=((a[0]+b[0])/2+l.r.random()*30,(a[1]+b[1])/2); l.curve([((a[0]*2+b[0])/3,a[1]+3),m,(m[0]+30,m[1]+14)],2.4)
      if l.r.random()<.3: l.ell(q[3][0]+8,q[3][1]-3,30,6,'#7fa35a',0,.8)
  l.yin(1536,G-14,300,72,'#e8e0c8','#3a3f42')
  for i in range(130): x,y=l.r.random()*W,fl+8+l.r.random()*300; l.ell(x,y,8,4,['#f2b8c8','#f7d3dc','#e89ab0'][i%3],1.6,rot=l.r.random()*3)
  l.save('templo',vig=True)
  # rama de cerezo en primer plano
  g=L(29)
  for sd in(-1,1):
    X=lambda x:1536+sd*(1536-x); br=[(X(-20),150),(X(180),118),(X(360),160),(X(560),120),(X(720),150)]; g.curve(br,30); g.curve(br,21,'#5a3f34')
    for (a,b) in(((180,118),(250,40)),((360,160),(430,240)),((560,120),(620,50)),((90,135),(120,240))): g.curve([(X(a[0]),a[1]),(X(b[0]),b[1])],17); g.curve([(X(a[0]),a[1]),(X(b[0]),b[1])],10,'#6b4a3c')
    for i in range(240):
      t=g.r.random(); k=int(t*4); u=t*4-k; p,q=br[k],br[min(4,k+1)]; x=p[0]+(q[0]-p[0])*u+(g.r.random()-.5)*150; y=p[1]+(q[1]-p[1])*u+(g.r.random()-.5)*150-10; s=9+g.r.random()*9; col=['#f7c6d4','#f2a9bf','#fde3ea'][i%3]
      for a in range(5): g.ell(x+math.cos(a*1.257)*s*.7,y+math.sin(a*1.257)*s*.7,s*.62,s*.5,col,1.8,rot=a*1.257)
      g.ell(x,y,s*.25,s*.25,'#e0b040',0)
  g.save('templo-frente',tone=False,q=80)
# ───────── GIMNASIO
def gimnasio():
  f=L(31); f.rect(0,0,W,H,((0,0,0,H),[(0,'#4a6a88'),(1,'#c9d0c8')]),0)
  for i in range(30): x=i*110-20; h=160+f.r.random()*330; f.rect(x,560-h,104,H,mix('#5f7388','#8fa0a8',f.r.random()),3.4); [f.rect(x+12+(k%4)*22,575-h+(k//4)*30,12,17,'#f2dfa0' if f.r.random()<.4 else '#46586c',0) for k in range(28)]
  f.save('gimnasio-lejos')
  l=L(33); fl=650; c=l.c; c.push_group(); l.rect(0,0,W,fl,'#7d5a4c',0)
  for r_ in range(21):
    for k in range(-1,40): x=k*80+(r_%2)*40; l.rect(x+2,r_*32+2,76,28,['#a8664c','#9a5a44','#b5745a','#8f5442','#a05f49'][l.r.integers(5)],2.4)
  for i in range(60): x,y=l.r.random()*W,l.r.random()*fl; l.ell(x,y,40+l.r.random()*90,24+l.r.random()*50,'#5a4038',0,.12)
  for x0 in(690,1290,2050): 
    c.save(); c.rectangle(x0,70,270,230) ; c.set_operator(cairo.OPERATOR_CLEAR); c.fill(); c.restore(); l.rect(x0,70,270,230,None,14,ink='#3a3a42'); l.rect(x0,70,270,230,'#cfe4ea',0,.22)
    for i in range(1,5): l.rect(x0+i*54-3,70,7,230,'#3a3a42',2)
    for i in range(1,4): l.rect(x0,70+i*58-3,270,7,'#3a3a42',2)
    l.poly([(x0+20,90),(x0+48,82),(x0+40,120)],'#e8f4f6',2.6,.7); l.rect(x0-14,296,298,20,'#8d8a80',5)
  # tuberías
  l.rope([(-10,40),(W+10,40)],22,'#8d939c'); l.rope([(-10,336),(560,336),(590,366),(590,660)],16,'#a8704a'); l.rope([(2470,-10),(2470,660)],20,'#8d939c'); [l.rect(x,26,16,30,'#5f656e',4) for x in range(100,W,330)]; [l.rect(2456,y,30,14,'#5f656e',4) for y in(150,340,520)]
  # carteles
  def poster(x,y,w,h,bg,t1,t2,rot,kind):
    c.save(); c.translate(x,y); c.rotate(rot); l.rect(6,8,w,h,INK,0,.35); l.rect(0,0,w,h,bg,4.5); l.text(t1,w/2,30,w*.15,'#1c2026'); c.translate(w/2,h*.55)
    if kind: l.ell(-w*.2,0,w*.17,w*.19,'#c9423a',4); l.ell(w*.2,0,w*.17,w*.19,'#3a68ae',4); l.rect(-w*.32,w*.16,w*.2,w*.1,'#f2ead6',3); l.rect(w*.12,w*.16,w*.2,w*.1,'#f2ead6',3); [l.poly([(math.cos(a)*w*.1,math.sin(a)*w*.1),(math.cos(a+.2)*w*.24,math.sin(a+.2)*w*.24),(math.cos(a+.4)*w*.1,math.sin(a+.4)*w*.1)],'#ffd23c',2.6) for a in np.arange(0,6.28,.78)]
    else: l.yin(0,0,w*.27,w*.27,'#fffaf0','#1c2026',4)
    l.text(t2,0,h*.36,w*.13,'#1c2026'); c.restore()
  poster(330,120,150,205,'#e8c96a','KO!','VIERNES',-.05,1); poster(500,150,128,170,'#d9d3bd','BOX','12 ROUNDS',.04,1); poster(1010,120,140,190,'#8fb4b8','TORNEO','EQUILIBRIO',.03,0); poster(1620,110,150,200,'#e8dcc0','GRAN','PELEA',-.03,1); poster(1810,140,128,170,'#d98a5a','GYM','24 H',.05,0); poster(2540,150,140,190,'#c9d0b0','RETO','ABIERTO',-.04,1)
  for (t,x,y,s,col,rt) in(('BARRIO',890,430,92,'#f2c84a',-.06),('SIN MIEDO',2220,420,74,'#7fd0d8',.04),('PEGA!',160,440,80,'#f2f2ea',-.08)): l.text(t,x+6,y+7,s,INK,rot=rt); l.text(t,x,y,s,col,lw=12,rot=rt); [l.curve([(x-120+k*70,y+s*.4),(x-120+k*70,y+s*.4+20+l.r.random()*46)],5,col) for k in range(4)]
  # casilleros, espejo, bancas
  for i in range(5): x=2560+i*98; l.rect(x,380,92,276,((x,0,x+92,0),[(0,'#6f93a8'),(1,'#4a6a80')]),5); [l.curve([(x+22,408+k*11),(x+70,408+k*11)],3) for k in range(4)]; l.rect(x+72,500,8,30,'#d9d3bd',3)
  l.rect(2590,350,120,34,'#b9864f',4); l.ell(2780,366,28,18,'#c9423a',4); l.ell(2826,366,28,18,'#c9423a',4)
  l.rect(30,470,300,16,'#b9864f',5); [l.rect(x,486,14,170,'#4a4a52',4) for x in(50,296)]; [l.ell(70+i*62,448,26,22,['#c9423a','#3a68ae','#23242c','#d9a23c'][i],4) for i in range(4)]; l.rect(110,520,60,136,'#e8e2d2',4,r=6); l.rect(118,540,44,24,'#6fb0c9',3)
  l.rect(20,fl-26,250,28,'#3f6f8f',5,r=8); l.rect(30,fl-50,230,26,'#c9803a',5,r=8)
  # pesas
  for i in range(3): x=2160+i*120; l.rect(x-44,fl-22,88,10,'#8d939c',3); [l.ell(x+sd*42,fl-18,11,26,'#2c3038',4) for sd in(-1,1)]
  c.pop_group_to_source(); c.paint()
  # focos y conos de luz
  for x in(960,1536,2112): l.curve([(x,0),(x,70)],6); l.poly([(x-58,122),(x-22,68),(x+22,68),(x+58,122)],'#2f5a50',5); l.ell(x,124,42,10,'#fff6d0',3); l.poly([(x-50,126),(x+50,126),(x+430,H),(x-430,H)],((x,126,x,H),[(0,'#fff0b8',.34),(1,'#fff0b8',.02)]),0)
  # piso de concreto con lona
  l.rect(0,fl,W,H-fl,((0,fl,0,H),[(0,'#8a8680'),(1,'#6f6b68')]),0); l.rect(0,fl-6,W,12,'#4a4442',4)
  for i in range(30): 
    x,y=l.r.random()*W,fl+16+l.r.random()*280; pts=[(x,y)]
    for k in range(5): x+=(l.r.random()-.4)*60; y+=l.r.random()*13; pts.append((x,y))
    l.curve(pts,2.8,INK,.55)
  for i in range(24): l.ell(l.r.random()*W,fl+20+l.r.random()*280,40+l.r.random()*110,6+l.r.random()*14,'#5a5654',0,.4)
  T=lambda u,v:(1536+u*(880+v*560),fl+42+v*262); l.poly([T(-1,0),T(1,0),T(1,1),T(-1,1)],'#c9bfa4',7); l.poly([T(-.95,.06),T(.95,.06),T(.95,.93),T(-.95,.93)],'#d9d0b6',4,ink='#b93a34')
  for i in range(16): p=T(l.r.random()*1.8-.9,l.r.random()*.8+.1); l.ell(p[0],p[1],20+l.r.random()*60,4+l.r.random()*9,'#a89c80',0,.6)
  l.yin(1536,G-16,270,66,'#f3ead2','#2c2f38'); [l.curve([T(sd*.4,.55),T(sd*.4+.05*sd,.8)],10,'#b93a34',.8) for sd in(-1,1)]
  for x,y in((420,900),(2600,880),(240,760)): l.poly([(x,y),(x+26,y-16),(x+44,y+4),(x+16,y+14)],'#e8e2d2',3)
  l.save('gimnasio',vig=True); crowd('gimnasio',[(556,.88,98,640,2440,.52),(606,1.02,120,430,2560,.34)],57,0)
  g=L(35)
  for x,n,bag in((330,15,1),(2742,15,1),(90,26,0),(2990,24,0)):
    for i in range(n): g.ell(x,i*21,8 if i%2 else 4,13,None,5.5,ink='#14161c'); g.ell(x,i*21,8 if i%2 else 4,13,None,2.4,ink='#a8b0bc')
    if bag: y=n*21; g.poly([(x-60,y+40),(x,y-6),(x+60,y+40)],None,6); g.rect(x-74,y+34,148,400,((x-74,0,x+74,0),[(0,'#7a2c2a'),(.35,'#b54a40'),(1,'#4f1c20')]),7,r=30); g.rect(x-74,y+120,148,26,'#e8e2d2',4); g.rect(x-74,y+330,148,26,'#e8e2d2',4); g.text('EQ',x,y+235,54,'#f2e6c8'); g.hatch(x+14,y+44,56,380,10,2.4,.45); g.curve([(x-40,y+60),(x-44,y+390)],7,'#ffffff',.25)
  g.save('gimnasio-frente',tone=False,q=80)
# ───────── TATAMI
def tatami():
  f=L(51); f.rect(0,0,W,H,((0,0,0,H),[(0,'#18243c'),(.6,'#3a5272'),(1,'#4a6484')]),0)
  for i in range(5): y=330+i*66; f.rect(0,y,W,H,mix('#4a6484','#2c3f5c',i/5),4); [f.rect(x,y-20,44,22,['#5f86a8','#54789a'][k%2],2.6,r=5) for k,x in enumerate(range(6,W,56))]
  for i in range(260): f.ell(f.r.random()*W,330+f.r.random()*300,13,15,mix(['#c9a27a','#8a8f9a','#e8dcc4','#d9803c','#7fb35a'][i%5],'#2c3f5c',.55),2.4)
  f.save('tatami-lejos')
  l=L(53); fl=648
  # cerchas y focos
  for y in(38,112): l.rect(0,y,W,13,'#8d99a8',4)
  for i in range(40): x=i*80; l.curve([(x,50),(x+40,112),(x+80,50)],6.5); l.curve([(x,50),(x+40,112),(x+80,50)],2.6,'#a8b4c0')
  for i,x in enumerate((260,640,1020,2052,2432,2812)):
    l.rect(x-20,122,40,20,'#3a4454',4); l.rect(x-32,140,64,54,'#2c3442',5,r=8); l.ell(x,194,29,10,'#fffbe6',3.4); d=(1536-x)*.32; l.poly([(x-26,196),(x+26,196),(x+d+300,H),(x+d-300,H)],((x,196,x+d,H),[(0,'#fff6d0',.30),(1,'#fff6d0',.0)]),0)
  # pantalla gigante y estandartes
  l.rect(1196,130,680,270,'#2a3240',8,r=12); l.rect(1216,148,640,232,((1216,148,1216,380),[(0,'#ffe39a'),(1,'#e8a94a')]),4)
  for k in range(34): a=k/34*6.283; l.poly([(1536+math.cos(a)*120,264+math.sin(a)*70),(1536+math.cos(a-.03)*420,264+math.sin(a-.03)*240),(1536+math.cos(a+.03)*420,264+math.sin(a+.03)*240)],INK,0,.0)
  l.text('GRAN TORNEO',1536,205,56,'#fffaf0',lw=14); l.yin(1536,310,54,54,'#fffaf0','#1c2430',5); l.text('GATO',1340,312,40,'#1c2430'); l.text('PULPO',1736,312,40,'#1c2430')
  for (x,t,col,ch) in((180,'GATO','#3f6fae','猫'),(470,'CUERVO','#6f5f9c','鴉'),(760,'PANDA','#4f8f55','熊'),(2230,'CABALLO','#c9803a','馬'),(2520,'PERRO','#b9483c','犬'),(2810,'PULPO','#3f8f9a','蛸')):
    l.rect(x-86,176,172,12,'#d9b048',4,r=5); l.poly([(x-76,186),(x+76,186),(x+76,500),(x,540),(x-76,500)],col,6); l.poly([(x-62,200),(x+62,200),(x+62,492),(x,524),(x-62,492)],None,3,ink='#f2e6c8'); l.ell(x,290,48,48,'#f6efdc',5); l.text(ch,x,290,62,INK,'Noto Serif CJK JP',bold=True); l.text(t,x,398,26,'#fffaf0',lw=7); l.hatch(x+20,190,54,300,10,2,.28); [l.curve([(x-62+k*25,506),(x-62+k*25,548)],4,'#d9b048') for k in range(6)]
  # valla con patrocinios y mesa de jueces
  l.rect(0,556,W,96,((0,556,0,652),[(0,'#33506f'),(1,'#223752')]),6)
  for i,t in enumerate(['EQUILIBRIO','DOJO LIBRE','HONOR','PERGAMINO','EQUILIBRIO','DISCIPLINA','HONOR','DOJO LIBRE']): l.rect(20+i*386,570,360,68,['#f2ead6','#d9a23c','#5f93b0','#f2ead6'][i%4],4,r=6); l.text(t,200+i*386,604,38,INK)
  # tatami en perspectiva
  l.rect(0,fl,W,H-fl,'#33475f',0); P=lambda x,y:(1536+(x-1536)*(y-330)/(H-330),y); ys=[fl+8,684,734,804,H]; cols=['#e6cf84','#dcc274']
  for j in range(4):
    for i in range(-7,7):
      x0=1536+i*470+(j%2)*235; bd=abs(x0+235-1536)>2250 or j==0; q=[P(x0,ys[j]),P(x0+470,ys[j]),P(x0+470,ys[j+1]),P(x0,ys[j+1])]; col=('#b9483c' if bd else cols[(i+j)%2]); l.poly(q,col,4.5)
      l.clip(q); [l.curve([P(x0,y),P(x0+470,y)],1.5,INK,.16) for y in np.arange(ys[j],ys[j+1],6)]; l.c.restore(); l.poly([q[0],q[1],(q[1][0],q[1][1]+6),(q[0][0],q[0][1]+6)],mix(col,'#ffffff',.3),0,.7)
  l.yin(1536,G-10,300,72,'#fbf4dc','#23303f')
  for i in range(30): x,y=l.r.random()*W,fl+30+l.r.random()*270; l.curve([(x,y),(x+40+l.r.random()*70,y+4)],2.6,'#ffffff',.25)
  l.save('tatami',vig=True); crowd('tatami',[(424,.74,86,60,3020,.62),(476,.84,98,60,3020,.5),(526,.96,114,60,3020,.36)],71,0)
S=dict(dojang=dojang,roto=lambda:dojang(True),bangkok=bangkok,templo=templo,gimnasio=gimnasio,tatami=tatami)
def run(k): S[k](); return k
if __name__=='__main__':
  ks=sys.argv[1:] or list(S)
  with Pool(2) as p: print(p.map(run,ks,1))
