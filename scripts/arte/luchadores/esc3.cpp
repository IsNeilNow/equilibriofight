// Escultor por paquetes: 16 rayos a la vez.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <immintrin.h>
typedef float V __attribute__((vector_size(64))); typedef int I_ __attribute__((vector_size(64))); typedef unsigned U_ __attribute__((vector_size(64)));
typedef struct{float ty,g,k,mat,op,fold,fur,fq; float a[3],b[3],r[3],R[9],ctr[3],rad;} P;
#define S(x) (V)_mm512_set1_ps(x)
static inline V sq(V a){return (V)_mm512_sqrt_ps((__m512)a);} static inline V mx(V a,V b){return (V)_mm512_max_ps((__m512)a,(__m512)b);} static inline V mn(V a,V b){return (V)_mm512_min_ps((__m512)a,(__m512)b);} static inline V ab(V a){return (V)_mm512_abs_ps((__m512)a);}
static inline V fl(V a){return (V)_mm512_floor_ps((__m512)a);} static inline __mmask16 lt(V a,V b){return _mm512_cmp_ps_mask((__m512)a,(__m512)b,_CMP_LT_OQ);} static inline V sel(__mmask16 m,V a,V b){return (V)_mm512_mask_blend_ps(m,(__m512)b,(__m512)a);} static inline I_ seli(__mmask16 m,I_ a,I_ b){return (I_)_mm512_mask_blend_epi32(m,(__m512i)b,(__m512i)a);}
static inline V h3(I_ x,I_ y,I_ z){U_ n=(U_)x*374761393u+(U_)y*668265263u+(U_)z*2147483647u; n=(n^(n>>13))*1274126177u; return (V)_mm512_cvtepi32_ps((__m512i)((n^(n>>16))&0xffffu))*S(1/65535.f);}
static V noi(V x,V y,V z){V fx=fl(x),fy=fl(y),fz=fl(z); I_ i=(I_)_mm512_cvtps_epi32((__m512)fx),j=(I_)_mm512_cvtps_epi32((__m512)fy),k=(I_)_mm512_cvtps_epi32((__m512)fz); x-=fx;y-=fy;z-=fz; V t=S(3.f),d=S(2.f); x=x*x*(t-d*x);y=y*y*(t-d*y);z=z*z*(t-d*z);
#define L_(a,b,t) ((a)+((b)-(a))*(t))
 I_ i1=i+1,j1=j+1,k1=k+1; return L_(L_(L_(h3(i,j,k),h3(i1,j,k),x),L_(h3(i,j1,k),h3(i1,j1,k),x),y),L_(L_(h3(i,j,k1),h3(i1,j,k1),x),L_(h3(i,j1,k1),h3(i1,j1,k1),x),y),z);}
static V sd(const P*p,const V*q){ V d; V v0=q[0]-p->a[0],v1=q[1]-p->a[1],v2=q[2]-p->a[2]; const float*R=p->R; V l0=v0*R[0]+v1*R[1]+v2*R[2],l1=v0*R[3]+v1*R[4]+v2*R[5],l2=v0*R[6]+v1*R[7]+v2*R[8]; const V Z=S(0.f);
 if(p->ty==0){ float b0=p->b[0]-p->a[0],b1=p->b[1]-p->a[1],b2=p->b[2]-p->a[2],L2=b0*b0+b1*b1+b2*b2+1e-9f,rr=p->r[0]-p->r[1],a2=L2-rr*rr,il=1/L2; V y=v0*b0+v1*b1+v2*b2,z=y-L2; V w0=v0*L2-b0*y,w1=v1*L2-b1*y,w2=v2*L2-b2*y; V x2=w0*w0+w1*w1+w2*w2,y2=y*y*L2,z2=z*z*L2; float s=rr>0?1.f:-1.f; V k=x2*(s*rr*rr);
  V dA=sq(x2+z2)*il-p->r[1],dB=sq(x2+y2)*il-p->r[0],dC=(sq(x2*(a2*il))+y*rr)*il-p->r[0]; __mmask16 mA=lt(k,sel(lt(Z,z),z2*a2,-z2*a2)),mB=lt(sel(lt(Z,y),y2*a2,-y2*a2),k); d=sel(mA,dA,sel(mB,dB,dC));
 } else if(p->ty==1){ V a=l0*(1/p->r[0]),b=l1*(1/p->r[1]),c=l2*(1/p->r[2]); V k0=sq(a*a+b*b+c*c)+1e-6f; a*=1/p->r[0];b*=1/p->r[1];c*=1/p->r[2]; d=k0*(k0-1.f)/(sq(a*a+b*b+c*c)+1e-6f); d=sel(lt(k0,S(.015f)),S(-fminf(p->r[0],fminf(p->r[1],p->r[2]))),d);
 } else if(p->ty==2){ float r=p->b[0]; V a=ab(l0)-p->r[0]+r,b=ab(l1)-p->r[1]+r,c=ab(l2)-p->r[2]+r; V A=mx(a,Z),B=mx(b,Z),C=mx(c,Z); d=sq(A*A+B*B+C*C)+mn(mx(a,mx(b,c)),Z)-r;
 } else if(p->ty==4){ float r=p->b[0],r0=p->r[0]-r,hh=p->r[1]-r,r2=p->r[2]-r,k2=r2-r0,h2=2*hh,dk=1/(k2*k2+h2*h2); V x=sq(l0*l0+l2*l2)+1e-6f; V ax=x-mn(x,sel(lt(l1,Z),S(r0),S(r2))),ay=ab(l1)-hh; V t=mx(mn(((r2-x)*k2+(hh-l1)*h2)*dk,S(1.f)),Z); V bx=x-r2+t*k2,by=l1-hh+t*h2; __mmask16 de=lt(bx,Z)&lt(ay,Z); V m=sq(mn(ax*ax+ay*ay,bx*bx+by*by)); d=sel(de,-m,m)-r;
 } else { float r=p->b[0]; V a=l0*(1/p->r[0]),c=l2*(1/p->r[2]); V k0=sq(a*a+c*c)+1e-6f; V a_=a*(1/p->r[0]),c_=c*(1/p->r[2]); V e=k0*(k0-1.f)/(sq(a_*a_+c_*c_)+1e-6f)+r; V y=ab(l1)-p->r[1]+r; V E=mx(e,Z),Y=mx(y,Z); d=sq(E*E+Y*Y)+mn(mx(e,y),Z)-r; }
 if(p->fold>0){ __mmask16 m=lt(d,S(.028f)); if(m){ float f=p->fq; V w=noi(q[0]*5.f+3.f,q[1]*5.f,q[2]*5.f)*3.f; V n=noi(l0*(f*.55f)+w*.5f,l1*f+w*.8f,l2*(f*.55f)+7.f); n=1.f-ab(2.f*n-1.f); V n2=noi(l0*(f*1.4f)+9.f,l1*(f*2.1f)+w,l2*(f*1.4f)); d=sel(m,d-p->fold*(n*n*n*1.5f-.45f+.35f*(n2-.5f)),d); } }
 if(p->fur>0){ __mmask16 m=lt(d,S(.0055f)); if(m){ V n=noi(l0*95.f,l1*26.f,l2*95.f)+.5f*noi(l0*190.f,l1*55.f,l2*190.f); d=sel(m,d-p->fur*(n-.75f),d); } }
 return d;}
static const P*G;
typedef struct{int c; int*L;} T_;
static void map(const T_*t,const V*q,__mmask16 act,V*B,I_*M){ V best=S(9.f); I_ bi=(I_)_mm512_set1_epi32(-1); int i=0,c=t->c; const int*L=t->L; const V no=S(1e9f);
 while(i<c){ float g=G[L[i]].g; V d=S(9.f),dm=S(9.f); I_ di=(I_)_mm512_set1_epi32(-1); V d0=S(9.f); int abr=0; for(;i<c&&G[L[i]].g==g;i++){ const P*p=&G[L[i]]; if(p->op==2) continue; V dx=q[0]-p->ctr[0],dy=q[1]-p->ctr[1],dz=q[2]-p->ctr[2]; V l=sq(dx*dx+dy*dy+dz*dz)-p->rad; __mmask16 cerca=lt(l,S(.12f))&act;
   if(p->op==1){ if(!cerca) continue; V e=sel(cerca,sd(p,q),no); float k=p->k; V h=mx(k-ab(-e-d),S(0.f))*(1/k); V r=mx(d,-e)+h*h*(k*.25f); if(p->mat>=0) di=seli(lt(d-k*.2f,-e)&cerca,(I_)_mm512_set1_epi32(L[i]),di); d=sel(cerca,r,d); continue; }
   if(p->op>=3){ if(!abr){ abr=1; d0=d; } const float al=p->op-3; const V tope=d0-al; if(!(lt(mx(l,tope),mn(best,d)+.055f)&act)) continue; V e=l; if(cerca) e=sel(cerca,sd(p,q),l); e=mx(e,tope); __mmask16 me=lt(e,dm); dm=sel(me,e,dm); di=seli(me,(I_)_mm512_set1_epi32(L[i]),di); const float k=.012f; V h=mx(k-ab(e-d),S(0.f))*(1/k); d=mn(d,e)-h*h*(k*.25f); continue; }
   if(!(lt(l,mn(best,d)+.055f)&act)) continue; V e=l; if(cerca) e=sel(cerca,sd(p,q),l);
   __mmask16 me=lt(e,dm); dm=sel(me,e,dm); di=seli(me,(I_)_mm512_set1_epi32(L[i]),di); float k=p->k; if(k>0){ V h=mx(k-ab(e-d),S(0.f))*(1/k); d=mn(d,e)-h*h*(k*.25f); } else d=mn(d,e); }
  __mmask16 mb=lt(d,best); best=sel(mb,d,best); bi=seli(mb,di,bi); } *B=best; if(M)*M=bi; }
static float alcance(const P*p,const float*d){ if(p->ty==0) return fmaxf(p->r[0],p->r[1]); float v[3]; for(int i=0;i<3;i++) v[i]=p->R[i*3]*d[0]+p->R[i*3+1]*d[1]+p->R[i*3+2]*d[2];
 if(p->ty==4) return sqrtf(v[0]*v[0]+v[2]*v[2])*fmaxf(p->r[0],p->r[2])+fabsf(v[1])*p->r[1]; if(p->ty==1) return sqrtf(v[0]*v[0]*p->r[0]*p->r[0]+v[1]*v[1]*p->r[1]*p->r[1]+v[2]*v[2]*p->r[2]*p->r[2]); if(p->ty==2) return fabsf(v[0])*p->r[0]+fabsf(v[1])*p->r[1]+fabsf(v[2])*p->r[2]; return sqrtf(v[0]*v[0]*p->r[0]*p->r[0]+v[2]*v[2]*p->r[2]*p->r[2])+fabsf(v[1])*p->r[1];}
extern "C" void render(const P*pr,int np,const float*cam,float cx,float cy,float sc,int W,int H,float*D,float*Nn,int*I,int*Mt,float*AO,int deep){
 G=pr; const int T=8; int tw=(W+T-1)/T,th=(H+T-1)/T;
 // proyección previa
 float*pj=(float*)malloc(np*9*sizeof(float)); for(int i=0;i<np;i++){const P*p=&pr[i]; float*o=pj+i*9; for(int k=0;k<3;k++){o[k]=cam[k*3]*p->ctr[0]+cam[k*3+1]*p->ctr[1]+cam[k*3+2]*p->ctr[2]; o[3+k]=cam[k*3]*p->a[0]+cam[k*3+1]*p->a[1]+cam[k*3+2]*p->a[2]; o[6+k]=cam[k*3]*p->b[0]+cam[k*3+1]*p->b[1]+cam[k*3+2]*p->b[2];}}
 // la tela que copia al cuerpo llega un poco más allá de su molde: sin este margen el borde salía en escalones
 float*mgn=(float*)calloc(np,sizeof(float)); for(int i=0;i<np;){ int j=i; float al=0; for(;j<np&&pr[j].g==pr[i].g;j++) if(pr[j].op>=3) al=fmaxf(al,pr[j].op-3); for(int k=i;k<j;k++) mgn[k]=al; i=j; }
 #pragma omp parallel for schedule(dynamic,4)
 for(int fy=0;fy<(th+7)/8;fy++){ int*Lg=(int*)malloc(np*2*sizeof(int)),*L=Lg+np;
 for(int fx=0;fx<(tw+7)/8;fx++){ int cg=0; float gx=((fx+.5f)*64-W*.5f)/sc+cx,gy=-((fy+.5f)*64-H*.5f)/sc+cy,gh=64*.7072f/sc+.054f; for(int i=0;i<np;i++){float*o=pj+i*9; if(hypotf(gx-o[0],gy-o[1])<pr[i].rad+gh+mgn[i]) Lg[cg++]=i;} if(!cg){ for(int y=fy*64;y<(fy+1)*64&&y<H;y++)for(int x=fx*64;x<(fx+1)*64&&x<W;x++){D[y*W+x]=-9;I[y*W+x]=-1;} continue; }
 for(int ty=fy*8;ty<(fy+1)*8&&ty<th;ty++)for(int tx=fx*8;tx<(fx+1)*8&&tx<tw;tx++){ int c=0; float ux=((tx+.5f)*T-W*.5f)/sc+cx, uy=-((ty+.5f)*T-H*.5f)/sc+cy, half=T*.7072f/sc+.004f; float zt=-9,zb=9;
  for(int ii=0;ii<cg;ii++){int i=Lg[ii]; const P*p=&pr[i]; float*o=pj+i*9; float dx=ux-o[0],dy=uy-o[1],l=hypotf(dx,dy); if(l>=p->rad+half+.05f+mgn[i]) continue; float ex=p->k*.3f+p->fold*2+p->fur*3+half+.012f+mgn[i]*1.3f;
   if(p->op!=1){ if(p->ty==0){ float vx=o[6]-o[3],vy=o[7]-o[4],h=((ux-o[3])*vx+(uy-o[4])*vy)/(vx*vx+vy*vy+1e-9f); h=h<0?0:h>1?1:h; if(hypotf(ux-o[3]-vx*h,uy-o[4]-vy*h)>fmaxf(p->r[0],p->r[1])+ex) continue; }
    else if(l>1e-5f){ float d[3]; for(int j=0;j<3;j++) d[j]=(cam[j]*dx+cam[3+j]*dy)/l; if(l>alcance(p,d)+ex) continue; } }
   if(p->op==0){ float zr; if(p->ty==0) zr=fmaxf(o[5],o[8])-o[2]+fmaxf(p->r[0],p->r[1]); else zr=alcance(p,cam+6); zr+=p->k*.3f+p->fold*2+p->fur*3+.012f; zt=fmaxf(zt,o[2]+zr);zb=fminf(zb,o[2]-p->rad-.02f);}
   L[c++]=i; }
  T_ t={c,L};
  for(int py=0;py<2;py++)for(int px=0;px<2;px++){ int X0=tx*T+px*4,Y0=ty*T+py*4; float U0[16],V0[16]; __mmask16 act=0; for(int k=0;k<16;k++){int x=X0+(k&3),y=Y0+(k>>2); U0[k]=(x+.5f-W*.5f)/sc+cx; V0[k]=-(y+.5f-H*.5f)/sc+cy; if(x<W&&y<H){act|=1<<k; D[y*W+x]=-9; I[y*W+x]=-1;}} if(!c||zt<-8) continue; __mmask16 todo=act;
   V u=(V)_mm512_loadu_ps(U0),v=(V)_mm512_loadu_ps(V0),z=S(zt); V b0=u*cam[0]+v*cam[3],b1=u*cam[1]+v*cam[4],b2=u*cam[2]+v*cam[5]; I_ m=(I_)_mm512_set1_epi32(-1); __mmask16 hit=0; V q[3];
   for(int s=0;s<220&&act;s++){ q[0]=b0+z*cam[6];q[1]=b1+z*cam[7];q[2]=b2+z*cam[8]; V d; I_ mm; map(&t,q,act,&d,&mm); __mmask16 h=lt(d,S(.0006f))&act; m=seli(h,mm,m); hit|=h; act&=~h; V st=sel(lt(S(.03f),d),d*.90f,mx(d*.72f,S(.0004f))); z=sel(act,z-st,z); act&=lt(S(zb),z); }
   if(!hit) continue; int mi[16]; float zz[16]; _mm512_storeu_si512(mi,(__m512i)m); _mm512_storeu_ps(zz,(__m512)z); for(int k=0;k<16;k++) if(hit>>k&1){int o=(Y0+(k>>2))*W+X0+(k&3); if(mi[k]<0) continue; D[o]=zz[k]; I[o]=mi[k];}
   if(!deep) continue; q[0]=b0+z*cam[6];q[1]=b1+z*cam[7];q[2]=b2+z*cam[8]; static const float K4[4][3]={{1,-1,-1},{-1,-1,1},{-1,1,-1},{1,1,1}}; V g[3]={S(0.f),S(0.f),S(0.f)}; for(int s=0;s<4;s++){V a[3],d; for(int j=0;j<3;j++) a[j]=q[j]+K4[s][j]*.0011f; map(&t,a,hit,&d,0); for(int j=0;j<3;j++) g[j]+=d*K4[s][j];} V l=1.f/(sq(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])+1e-9f); for(int j=0;j<3;j++) g[j]*=l; V NN[3]; for(int k=0;k<3;k++) NN[k]=g[0]*cam[k*3]+g[1]*cam[k*3+1]+g[2]*cam[k*3+2];
   V ao=S(0.f); float we=1; for(int s=1;s<=5;s++){float h=.012f*s; V a[3],d; for(int j=0;j<3;j++) a[j]=q[j]+g[j]*h; map(&t,a,hit,&d,0); ao+=mx(h-d,S(0.f))*(we/h); we*=.8f;} ao=mx(1.f-ao*.42f,S(0.f)); float n0[16],n1[16],n2[16],aa[16]; _mm512_storeu_ps(n0,(__m512)NN[0]);_mm512_storeu_ps(n1,(__m512)NN[1]);_mm512_storeu_ps(n2,(__m512)NN[2]);_mm512_storeu_ps(aa,(__m512)ao);
   int mt[16],gr[16]; for(int k=0;k<16;k++){ mt[k]=-1; gr[k]=-1; if((hit>>k&1)&&mi[k]>=0){mt[k]=(int)pr[mi[k]].mat; gr[k]=(int)pr[mi[k]].g;} }
   for(int i=0;i<c;i++){const P*p=&pr[L[i]]; if(p->op!=2) continue; int si=0; for(int k=0;k<16;k++) si|=gr[k]==(int)p->g; if(!si) continue; V s=sd(p,q)+(noi(q[0]*70.f,q[1]*70.f,q[2]*70.f)-.5f)*p->k; __mmask16 mm=lt(s,S(0.f)); for(int k=0;k<16;k++) if((mm>>k&1)&&gr[k]==(int)p->g) mt[k]=(int)p->mat; }
   for(int k=0;k<16;k++) if((hit>>k&1)&&mi[k]>=0){int o=(Y0+(k>>2))*W+X0+(k&3); Nn[o*3]=n0[k];Nn[o*3+1]=n1[k];Nn[o*3+2]=n2[k]; AO[o]=aa[k]; Mt[o]=mt[k];} } } } free(Lg); } free(pj); free(mgn); }
// Alisado que no cruza de una pieza a otra: cada tono se reparte solo dentro de su región.
extern "C" void suaviza(float*a,const int*reg,const float*sig,int W,int H,int it){
 for(int n=0;n<it;n++){ float k=n==0?1.f:.6f;
  #pragma omp parallel for
  for(int y=0;y<H;y++){ float*r=a+(size_t)y*W; const int*g=reg+(size_t)y*W; const float*s=sig+(size_t)y*W; for(int x=1;x<W;x++) if(g[x]==g[x-1]&&g[x]>=0){ float w=expf(-1.4142f/(s[x]*k+1e-3f)); r[x]+=(r[x-1]-r[x])*w; } for(int x=W-2;x>=0;x--) if(g[x]==g[x+1]&&g[x]>=0){ float w=expf(-1.4142f/(s[x]*k+1e-3f)); r[x]+=(r[x+1]-r[x])*w; } }
  for(int y=1;y<H;y++){ float*r=a+(size_t)y*W,*q=r-W; const int*g=reg+(size_t)y*W,*h=g-W; const float*s=sig+(size_t)y*W; for(int x=0;x<W;x++) if(g[x]==h[x]&&g[x]>=0){ float w=expf(-1.4142f/(s[x]*k+1e-3f)); r[x]+=(q[x]-r[x])*w; } }
  for(int y=H-2;y>=0;y--){ float*r=a+(size_t)y*W,*q=r+W; const int*g=reg+(size_t)y*W,*h=g+W; const float*s=sig+(size_t)y*W; for(int x=0;x<W;x++) if(g[x]==h[x]&&g[x]>=0){ float w=expf(-1.4142f/(s[x]*k+1e-3f)); r[x]+=(q[x]-r[x])*w; } } } }
