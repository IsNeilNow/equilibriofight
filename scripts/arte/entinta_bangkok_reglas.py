"""Cómo se entinta el ring de Bangkok: luz de neón y lona limpia."""
import cv2,numpy as np
F=np.float32
def pon(EF):
  EF.E['bangkok']=dict(suelo=.765,luz=[(.50,.34,.26,(255,226,196),.34),(.15,.42,.20,(255,90,170),.42),(.85,.42,.20,(90,206,255),.42)],fr=(24,12,70),ca=(255,232,214),osc=.94); EF.VIVO['bangkok']=([],[])
  EF.suelo_=lambda x,n,sem:suelo_(EF,x); EF.rayos=lambda x,n,sem:x
def suelo_(EF,x):      # lona limpia: unas cuantas manchas viejas y roces, sin grietas
  hh,ww=x.shape[:2]; h,w=EF.H,EF.W; r=np.random.default_rng(5); b=np.zeros((h,w),np.uint8)
  for px,py,s in((1180,850,26),(1910,872,30),(1395,905,20),(2120,820,17),(980,800,16),(1660,812,13)):
    cv2.ellipse(b,(px,py),(s,int(s*.27)),0,0,360,255,-1,cv2.LINE_AA)
    for k in range(9): a=r.uniform(0,6.28); d=s*r.uniform(1.1,2.8); z=s*r.uniform(.06,.22); cv2.ellipse(b,(int(px+np.cos(a)*d),int(py+np.sin(a)*d*.28)),(int(z*1.6)+1,int(z*.5)+1),0,0,360,255,-1,cv2.LINE_AA)
  b=b.astype(F)/255*np.clip(EF.ruido(w,h,18,31)*2.4-.35,0,1); b=np.clip((cv2.resize(b,(ww,hh),interpolation=cv2.INTER_CUBIC)-.5)*2+.5,0,1); sg=F([.10,.03,.36]); return x*(1-.62*b[...,None])+sg*.62*b[...,None]
