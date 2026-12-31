"""Entinta el ring de Bangkok con perspectiva: python3 scripts/arte/bangkok.py y después este."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import entinta_fondos as EF, cv2, numpy as np, glob
F=np.float32
EF.E['bangkok']=dict(suelo=.765,luz=[(.50,.34,.26,(255,226,196),.34),(.15,.42,.20,(255,90,170),.42),(.85,.42,.20,(90,206,255),.42)],fr=(24,12,70),ca=(255,232,214),osc=.94); EF.VIVO['bangkok']=([],[])
def suelo_(x,n,sem):      # lona limpia: unas cuantas manchas viejas y roces, sin grietas
  hh,ww=x.shape[:2]; h,w=EF.H,EF.W; r=np.random.default_rng(5); b=np.zeros((h,w),np.uint8)
  for px,py,s in((1180,850,26),(1910,872,30),(1395,905,20),(2120,820,17),(980,800,16),(1660,812,13)):
    cv2.ellipse(b,(px,py),(s,int(s*.27)),0,0,360,255,-1,cv2.LINE_AA)
    for k in range(9): a=r.uniform(0,6.28); d=s*r.uniform(1.1,2.8); z=s*r.uniform(.06,.22); cv2.ellipse(b,(int(px+np.cos(a)*d),int(py+np.sin(a)*d*.28)),(int(z*1.6)+1,int(z*.5)+1),0,0,360,255,-1,cv2.LINE_AA)
  b=b.astype(F)/255*np.clip(EF.ruido(w,h,18,31)*2.4-.35,0,1); b=np.clip((cv2.resize(b,(ww,hh),interpolation=cv2.INTER_CUBIC)-.5)*2+.5,0,1); sg=F([.10,.03,.36]); return x*(1-.62*b[...,None])+sg*.62*b[...,None]
EF.suelo_=suelo_; EF.rayos=lambda x,n,sem:x
EF.hazlo('bangkok')
p=EF.SAL+'/bangkok.webp'; m=cv2.imread(p,-1).astype(F)/255; o=np.load(EF.ORI+'/encima.npy'); o=cv2.resize(o,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_AREA) if o.shape[:2]!=m.shape[:2] else o
q=np.dstack([m[...,:3]*m[...,3:],m[...,3]]); q=o+q*(1-o[...,3:]); q[...,:3]/=np.maximum(q[...,3:],1e-3); cv2.imwrite(p,(np.clip(q,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
