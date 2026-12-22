#include <math.h>
#include <stdlib.h>
// how open the skin is at each point: rays over the hemisphere, near hits count more
void ao(int nv,const float*V,const float*N,int nt,const int*T,int nr,const float*D,float mx,float*out){
 #pragma omp parallel for schedule(dynamic,16)
 for(int v=0;v<nv;v++){ const float*p=V+3*v,*n=N+3*v; float o[3]={p[0]+n[0]*.15f,p[1]+n[1]*.15f,p[2]+n[2]*.15f}; float s=0,w=0; int*L=malloc(nt*sizeof(int)); int m=0;
  for(int t=0;t<nt;t++){ const float*a=V+3*T[3*t]; float dx=a[0]-o[0],dy=a[1]-o[1],dz=a[2]-o[2]; if(dx*dx+dy*dy+dz*dz<(mx+4)*(mx+4)) L[m++]=t; }
  for(int r=0;r<nr;r++){ const float*d=D+3*r; float c=d[0]*n[0]+d[1]*n[1]+d[2]*n[2]; if(c<=.05f) continue; float best=mx; for(int q=0;q<m;q++){ int t=L[q]; const float*a=V+3*T[3*t],*b=V+3*T[3*t+1],*e=V+3*T[3*t+2]; float e1x=b[0]-a[0],e1y=b[1]-a[1],e1z=b[2]-a[2],e2x=e[0]-a[0],e2y=e[1]-a[1],e2z=e[2]-a[2]; float px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x; float det=e1x*px+e1y*py+e1z*pz; if(fabsf(det)<1e-9f) continue; float inv=1/det; float sx=o[0]-a[0],sy=o[1]-a[1],sz=o[2]-a[2]; float u=(sx*px+sy*py+sz*pz)*inv; if(u<0||u>1) continue; float qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x; float vv=(d[0]*qx+d[1]*qy+d[2]*qz)*inv; if(vv<0||u+vv>1) continue; float tt=(e2x*qx+e2y*qy+e2z*qz)*inv; if(tt>1e-3f&&tt<best) best=tt; }
   w+=c; s+=c*(best/mx); }
  out[v]=w>0?s/w:1; free(L); } }
