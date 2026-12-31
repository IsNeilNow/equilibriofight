// Pelaje mechón por mechón. Cada pelo nace de una celda fija sobre el hueso, así que no hierve de un dibujo a otro:
// se peina a lo largo del cuerpo, se levanta de la piel, cae por su peso y se junta con sus vecinos en la punta.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <algorithm>
#include <vector>
struct Seg{ float a[3],b[3],x[3],g,r,L0,L1,lift,grav,abre,celda,mejilla,grupo,seda,anc,tope; };
struct Pelo{ int px; int s; float u,v; uint32_t h; };
static inline uint32_t mz(uint32_t x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; x^=x>>16; return x; }
static inline uint32_t h3(int a,int b,int c){ return mz((uint32_t)a*374761393u+(uint32_t)b*668265263u+(uint32_t)c*2246822519u+0x9e3779b9u); }
static inline float fr(uint32_t h,int k){ return (float)(mz(h+k*0x51ed270bu)&0xffffff)/16777216.f; }
static inline float dt3(const float*a,const float*b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
static inline void nr(float*a){ float l=1.f/(sqrtf(dt3(a,a))+1e-9f); a[0]*=l;a[1]*=l;a[2]*=l; }
static inline void cr(const float*a,const float*b,float*o){ o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0]; }
struct Lienzo{ int W,H; const float*D; const int*gid; const unsigned char*un; float*img; unsigned char*rol; };
// una pincelada que se afina, con prueba de profundidad punto por punto
static void traza(const Lienzo&L,const float*q0,const float*q1,const float*q2,float w0,const float*c0,const float*c1,float extra,int g,bool tinta,float op,float punta,unsigned char rid){
  float len=hypotf(q2[0]-q0[0],q2[1]-q0[1])+hypotf(q1[0]-(q0[0]+q2[0])*.5f,q1[1]-(q0[1]+q2[1])*.5f); int n=(int)(len*1.15f)+2; if(n>160) n=160;
  for(int i=0;i<=n;i++){ float t=(float)i/n,k=1-t; float x=k*k*q0[0]+2*k*t*q1[0]+t*t*q2[0],y=k*k*q0[1]+2*k*t*q1[1]+t*t*q2[1],z=k*k*q0[2]+2*k*t*q1[2]+t*t*q2[2]; float tx=k*(q1[0]-q0[0])+t*(q2[0]-q1[0]),ty=k*(q1[1]-q0[1])+t*(q2[1]-q1[1]); float l=1.f/(hypotf(tx,ty)+1e-6f); tx*=l;ty*=l;
    float w=w0*(.55f+.45f*fminf(1.f,t*4.f))*powf(fmaxf(0.f,1.f-t),punta)+(extra>0?extra*powf(fmaxf(0.f,1.f-t*t),.62f):0.f); if(w<.16f) w=.16f;/* la tinta también se afina: punta de pincel, no de tijera */ float c[3]; float ct=t*t*(3-2*t); for(int j=0;j<3;j++) c[j]=c0[j]+(c1[j]-c0[j])*ct;
    // si algo queda delante (una pretina, un guante), el pelo se mete debajo y ahí termina
    if(i>0){ int cx=(int)floorf(x),cy=(int)floorf(y); if(cx>=0&&cy>=0&&cx<L.W&&cy<L.H){ size_t oc=(size_t)cy*L.W+cx; if(L.gid[oc]>=0&&L.gid[oc]!=g&&L.D[oc]>z+.004f) break; } }
    // el tramo de esta muestra: una rayita perpendicular al pelo, de medio píxel de paso
    bool vert=fabsf(tx)>fabsf(ty); float hw=w*.5f/(vert?fabsf(tx):fabsf(ty)); if(hw>w*.75f) hw=w*.75f; int m=(int)floorf(vert?x:y); float ce=vert?y:x; int lo=(int)floorf(ce-hw-.5f),hi=(int)ceilf(ce+hw+.5f);
    for(int s=lo;s<=hi;s++){ int X=vert?m:s,Y=vert?s:m; if(X<0||Y<0||X>=L.W||Y>=L.H) continue; float cov=hw+.5f-fabsf((float)s+.5f-ce); if(cov<=0) continue; if(cov>1) cov=1; size_t o=(size_t)Y*L.W+X; int gg=L.gid[o]; float d=L.D[o];
      if(gg==g){ if(d>z+.045f) continue; if(tinta) continue; } else { if(gg>=0&&d>z+.004f) continue; if(tinta&&L.un[o]) continue; }
      float a=cov*op*(i==0||i==n?.7f:1.f); float*p=L.img+o*4; float A=p[3]; float na=a+A*(1-a); if(na<1e-5f) continue; for(int j=0;j<3;j++) p[j]=(c[j]*a+p[j]*A*(1-a))/na; p[3]=na; if(L.rol&&a>.5f) L.rol[o]=rid;/* el mechón que queda encima manda en el color de ese punto */ } } }
extern "C" int pelaje(const float*P,const float*N,const int*gid,const float*D,const unsigned char*fur,const float*lenm,const float*prot,const unsigned char*un,const float*col,const float*tono,const Seg*S,int ns,const float*cam,float sc,int W,int H,const float*hv,const float*par,const float*ink,float*img,const unsigned char*rb,unsigned char*rol){
  const float ANCHO=par[0],TIN=par[1],BRI=par[2],JUNTA=par[3],OPA=par[4],PUNTA=par[5]; const int CAP=1<<19,MSK=CAP-1; std::vector<uint64_t> key(CAP,0); std::vector<float> best(CAP,1e9f); std::vector<Pelo> tab(CAP);
  int gm=0; for(int i=0;i<ns;i++) gm=std::max(gm,(int)S[i].g); std::vector<std::vector<int>> de(gm+1); for(int i=0;i<ns;i++) if(S[i].g>=0) de[(int)S[i].g].push_back(i);
  struct Pre{ float ax[3],x[3],y[3],len; }; std::vector<Pre> R(ns); for(int i=0;i<ns;i++){ Pre&r=R[i]; for(int j=0;j<3;j++) r.ax[j]=S[i].b[j]-S[i].a[j]; r.len=sqrtf(dt3(r.ax,r.ax))+1e-6f; for(int j=0;j<3;j++) r.ax[j]/=r.len; float d=dt3(S[i].x,r.ax); for(int j=0;j<3;j++) r.x[j]=S[i].x[j]-r.ax[j]*d; if(dt3(r.x,r.x)<1e-4f){ float q[3]={.31f,.1f,.9f}; d=dt3(q,r.ax); for(int j=0;j<3;j++) r.x[j]=q[j]-r.ax[j]*d; } nr(r.x); cr(r.ax,r.x,r.y); }
  std::vector<double> sz(gm+1,0),cn(gm+1,0);
  for(int y=0;y<H;y++) for(int x=0;x<W;x++){ size_t o=(size_t)y*W+x; if(!fur[o]) continue; int g=gid[o]; if(g<0||g>gm||de[g].empty()) continue; const float*p=P+o*3; sz[g]+=D[o]; cn[g]+=1;
    int bs=-1; float bd=1e9f,bu=0,ba=0,bq=0; for(int si:de[g]){ const Seg&s=S[si]; const Pre&r=R[si]; float q[3]={p[0]-s.a[0],p[1]-s.a[1],p[2]-s.a[2]}; float u=dt3(q,r.ax); float uc=u<0?0:u>r.len?r.len:u; float e[3]={q[0]-r.ax[0]*uc,q[1]-r.ax[1]*uc,q[2]-r.ax[2]*uc}; float d=sqrtf(dt3(e,e))/s.r; if(d<bd){ bd=d; bs=si; bu=u; float vx=dt3(q,r.x),vy=dt3(q,r.y); ba=atan2f(vy,vx); } } 
    const Seg&s=S[bs]; float ce=s.celda; int nv=std::max(6,(int)(6.2832f*s.r/ce)); float U=bu/ce,Vv=(ba+3.14159265f)/6.2831853f*nv; int iu=(int)floorf(U),iv=(int)floorf(Vv); uint32_t h=h3((int)s.grupo*131+7,iu,iv%nv); float jx=.2f+.6f*fr(h,1),jy=.2f+.6f*fr(h,2); float dx=U-iu-jx,dy=Vv-iv-jy,sco=dx*dx+dy*dy; uint64_t k=((uint64_t)((int)s.grupo&0x3fff)<<44)|((uint64_t)((iu+(1<<20))&0x1fffff)<<22)|(uint64_t)(iv&0x3fffff)|(1ull<<62); uint32_t b=mz((uint32_t)(k^(k>>31)))&MSK; int tr=0; while(key[b]&&key[b]!=k&&tr<64){ b=(b+1)&MSK; tr++; } if(tr>=64) continue; if(!key[b]||sco<best[b]){ key[b]=k; best[b]=sco; tab[b]={(int)o,bs,bu,Vv*ce,h}; } }
  std::vector<std::vector<Pelo>> G(gm+1); for(int i=0;i<CAP;i++) if(key[i]) G[(int)S[tab[i].s].g].push_back(tab[i]);
  std::vector<int> orden; for(int g=0;g<=gm;g++) if(!G[g].empty()) orden.push_back(g); std::sort(orden.begin(),orden.end(),[&](int a,int b){ return sz[a]/cn[a]<sz[b]/cn[b]; });
  Lienzo L={W,H,D,gid,un,img,rol}; int tot=0; struct Tr{ float q0[3],q1[3],q2[3],w,c0[3],c1[3]; bool fuera; float ord; unsigned char rid; }; std::vector<Tr> T;
  for(int g:orden){ T.clear(); for(const Pelo&p:G[g]){ const Seg&s=S[p.s]; const Pre&r=R[p.s]; size_t o=p.px; const float*Q=P+o*3; const float*nc=N+o*3; float n[3]={cam[0]*nc[0]+cam[3]*nc[1]+cam[6]*nc[2],cam[1]*nc[0]+cam[4]*nc[1]+cam[7]*nc[2],cam[2]*nc[0]+cam[5]*nc[1]+cam[8]*nc[2]};
      float t=p.u/r.len; t=t<0?0:t>1?1:t; float lar=lenm[o]*(s.L0+(s.L1-s.L0)*t); float q[3]; for(int j=0;j<3;j++) q[j]=Q[j]-s.a[j]-r.ax[j]*p.u; float rq=sqrtf(dt3(q,q))+1e-6f; if(s.mejilla>0){ float ab=-q[1]/rq*.6f+.4f; float me=t*(1-t)*4; lar*=1+s.mejilla*fmaxf(0.f,ab)*me; }
      float tg[3]; float rd[3]={q[0]/rq,q[1]/rq,q[2]/rq}; cr(r.ax,rd,tg); nr(tg);
      // mechón: grupo de celdas vecinas que comparten punta
      const float km=JUNTA; float ce=s.celda*km; float cu=floorf(p.u/ce),cv=floorf(p.v/ce); uint32_t hm=h3((int)s.grupo*977+3,(int)cu,(int)cv); float uc=(cu+.25f+.5f*fr(hm,1))*ce,vc=(cv+.25f+.5f*fr(hm,2))*ce; float dv=(vc-p.v),du=(uc-p.u);
      float F[3]; for(int j=0;j<3;j++) F[j]=r.ax[j]; if(s.abre!=0){ float sg=dt3(q,r.x)>0?1.f:-1.f; for(int j=0;j<3;j++) F[j]+=r.x[j]*sg*s.abre; }
      F[1]-=s.grav; const float se=1.f-.78f*s.seda; float ja=((fr(p.h,3)-.5f)*.34f+(fr(hm,3)-.5f)*.42f)*se; for(int j=0;j<3;j++) F[j]+=tg[j]*ja; float fn=dt3(F,n); for(int j=0;j<3;j++) F[j]-=n[j]*fn; float fl=sqrtf(dt3(F,F)); if(fl<.12f){ float a[3]={0,-1,0}; float an=dt3(a,n); for(int j=0;j<3;j++) F[j]=a[j]-n[j]*an+tg[j]*.2f; } nr(F);
      lar*=(1.f+(.42f*fr(p.h,4)-.28f)*se)*(1.f+(.44f*fr(hm,4)-.22f)*se); float mxp=prot[o]*.62f/sc; if(lar>mxp) lar=fmaxf(mxp,2.2f/sc); float li=s.lift*(.75f+.5f*fr(hm,5)); float ds=lar>1e-5f?fminf(1.f,ce*.9f/(lar+ce*.4f)):0;
      float e1[3],e2[3]; for(int j=0;j<3;j++){ e1[j]=F[j]*lar*.46f+n[j]*lar*li*.62f+tg[j]*dv*.18f; e2[j]=F[j]*lar*.96f+n[j]*lar*li*.78f+tg[j]*dv*.80f*ds+r.ax[j]*du*.30f*ds; } e2[1]-=lar*s.grav*.28f;
      Tr k; float x0=(float)(o%W)+.5f,y0=(float)(o/W)+.5f,z0=D[o]; k.q0[0]=x0;k.q0[1]=y0;k.q0[2]=z0; k.q1[0]=x0+dt3(cam,e1)*sc;k.q1[1]=y0-dt3(cam+3,e1)*sc;k.q1[2]=z0+dt3(cam+6,e1); k.q2[0]=x0+dt3(cam,e2)*sc;k.q2[1]=y0-dt3(cam+3,e2)*sc;k.q2[2]=z0+dt3(cam+6,e2);
      float px=hypotf(k.q2[0]-x0,k.q2[1]-y0); if(px<1.1f) { k.q2[0]=x0; k.q2[1]=y0+1.1f; } k.w=ANCHO*s.anc*(.78f+.44f*fr(p.h,5)*(1.f-.6f*s.seda));
      float T3[3]={dt3(cam,e2),dt3(cam+3,e2),dt3(cam+6,e2)}; nr(T3); float th=dt3(T3,hv); float sp=powf(fmaxf(0.f,1-th*th),14.f)*BRI*fmaxf(0.f,fminf(1.f,(tono[o]-.30f)/.35f)); float kc=fminf(1.f,fmaxf(.22f,(px-3.f)/16.f)); float va=1.f+((.20f*fr(hm,6)-.10f)+(.16f*fr(p.h,6)-.08f))*(.35f+.65f*kc)*(1.f-.45f*s.seda); float lu=fminf(1.f,fmaxf(0.f,(tono[o]-.22f)/.45f)); const float*c=col+o*3;
      float lm_=.114f*c[0]+.587f*c[1]+.299f*c[2]; float rz=1.f-(1.f-(.62f+.08f*lu+.18f*lm_))*kc*(1.f-.35f*s.seda); for(int j=0;j<3;j++){ k.c0[j]=fminf(1.f,c[j]*va*rz); k.c1[j]=fminf(1.f,c[j]*va*(1.03f+.10f*lu*kc)+.016f*lu*kc+sp*(.30f+.5f*c[j])); }
      int xx=(int)k.q2[0],yy=(int)k.q2[1]; int mx=(int)(k.q1[0]*.5f+k.q2[0]*.5f),my=(int)(k.q1[1]*.5f+k.q2[1]*.5f); auto otro=[&](int X,int Y){ return X<0||Y<0||X>=W||Y>=H||gid[(size_t)Y*W+X]!=g; }; k.fuera=otro(xx,yy)||otro(mx,my); k.ord=p.u+(float)p.s*4.f; k.rid=rb?rb[o]:0; T.push_back(k); }
    std::sort(T.begin(),T.end(),[](const Tr&a,const Tr&b){ return a.ord>b.ord; });
    if(TIN>0) for(const Tr&k:T) if(k.fuera){ float l=hypotf(k.q2[0]-k.q0[0],k.q2[1]-k.q0[1])+1e-3f,ex=TIN*2.3f/l; float q2[3]={k.q2[0]+(k.q2[0]-k.q1[0])*ex,k.q2[1]+(k.q2[1]-k.q1[1])*ex,k.q2[2]}; traza(L,k.q0,k.q1,q2,k.w,ink,ink,TIN*2.f,g,true,1.f,PUNTA,k.rid); }
    for(const Tr&k:T) traza(L,k.q0,k.q1,k.q2,k.w,k.c0,k.c1,0.f,g,false,OPA,PUNTA,k.rid); tot+=(int)T.size(); }
  return tot; }
