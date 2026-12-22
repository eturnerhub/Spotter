// one step of the soft tissue: for every point inside every cell, the nearest shape that is neither stretched nor squeezed
#include <math.h>
#include <string.h>
#include <omp.h>
static void svd3(const double F[9],double U[9],double S[3],double V[9]){ double A[9]; for(int i=0;i<3;i++)for(int j=0;j<3;j++){ double s=0; for(int k=0;k<3;k++) s+=F[k*3+i]*F[k*3+j]; A[i*3+j]=s; }
  for(int i=0;i<9;i++) V[i]=(i%4==0);
  for(int it=0;it<12;it++){ double off=A[1]*A[1]+A[2]*A[2]+A[5]*A[5]; if(off<1e-22) break; for(int p=0;p<2;p++)for(int q=p+1;q<3;q++){ double apq=A[p*3+q]; if(fabs(apq)<1e-14) continue; double th=(A[q*3+q]-A[p*3+p])/(2*apq), t=(th>=0?1:-1)/(fabs(th)+sqrt(th*th+1)), c=1/sqrt(t*t+1), s=t*c;
      for(int k=0;k<3;k++){ double a=A[k*3+p], b=A[k*3+q]; A[k*3+p]=c*a-s*b; A[k*3+q]=s*a+c*b; } for(int k=0;k<3;k++){ double a=A[p*3+k], b=A[q*3+k]; A[p*3+k]=c*a-s*b; A[q*3+k]=s*a+c*b; } for(int k=0;k<3;k++){ double a=V[k*3+p], b=V[k*3+q]; V[k*3+p]=c*a-s*b; V[k*3+q]=s*a+c*b; } } }
  int o[3]={0,1,2}; double d[3]={A[0],A[4],A[8]}; for(int i=0;i<2;i++)for(int j=i+1;j<3;j++) if(d[o[j]]>d[o[i]]){ int t=o[i]; o[i]=o[j]; o[j]=t; } double W[9]; for(int k=0;k<3;k++)for(int c=0;c<3;c++) W[k*3+c]=V[k*3+o[c]];
  double dt=W[0]*(W[4]*W[8]-W[5]*W[7])-W[1]*(W[3]*W[8]-W[5]*W[6])+W[2]*(W[3]*W[7]-W[4]*W[6]); if(dt<0) for(int k=0;k<3;k++) W[k*3+2]=-W[k*3+2]; memcpy(V,W,sizeof W);
  double B[9]; for(int i=0;i<3;i++)for(int j=0;j<3;j++){ double s=0; for(int k=0;k<3;k++) s+=F[i*3+k]*V[k*3+j]; B[i*3+j]=s; }
  double n=sqrt(B[0]*B[0]+B[3]*B[3]+B[6]*B[6])+1e-30; S[0]=n; for(int k=0;k<3;k++) U[k*3]=B[k*3]/n; double e=U[0]*B[1]+U[3]*B[4]+U[6]*B[7]; double u[3]={B[1]-e*U[0],B[4]-e*U[3],B[7]-e*U[6]}; n=sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]);
  if(n<1e-12){ u[0]=-U[3]; u[1]=U[0]; u[2]=0; if(fabs(U[0])+fabs(U[3])<1e-6){ u[0]=1; u[1]=0; } double m=sqrt(u[0]*u[0]+u[1]*u[1]); u[0]/=m; u[1]/=m; S[1]=0; } else { S[1]=n; for(int k=0;k<3;k++) u[k]/=n; } for(int k=0;k<3;k++) U[k*3+1]=u[k];
  U[2]=U[3]*U[7]-U[6]*U[4]; U[5]=U[6]*U[1]-U[0]*U[7]; U[8]=U[0]*U[4]-U[3]*U[1]; S[2]=U[2]*B[2]+U[5]*B[5]+U[8]*B[8]; }
// cells of 8 corners; G: 8 points x 8 corners x 3 slopes; fib: per cell a direction and how much it's drawn together (1: not)
void step(int nc,const int*C,const double*w,const double*G,const double*X,double ws,double wv,const double*fib,int n,double*R,double*vol){ memset(R,0,sizeof(double)*3*n); int nt=omp_get_max_threads(); if(nt>8) nt=8; static double buf[8][3*400000];
  #pragma omp parallel num_threads(nt)
  { double*r=buf[omp_get_thread_num()]; memset(r,0,sizeof(double)*3*n);
    #pragma omp for schedule(static)
    for(int c=0;c<nc;c++){ const int*q=C+c*8; double vv=0; const double*f=fib+c*4; int act=fabs(f[3]-1)>1e-4;
      for(int g=0;g<8;g++){ const double*D=G+g*24; double F[9]={0}; for(int a=0;a<8;a++){ const double*x=X+3*q[a]; for(int i=0;i<3;i++)for(int j=0;j<3;j++) F[i*3+j]+=x[i]*D[a*3+j]; }
        double K[9]; if(act){ double k=f[3], m=1/sqrt(k); for(int i=0;i<3;i++)for(int j=0;j<3;j++) K[i*3+j]=(i==j?m:0)+(k-m)*f[i]*f[j]; double Fi[9]; double ki=1/k, mi=1/m; for(int i=0;i<3;i++){ double d=F[i*3]*f[0]+F[i*3+1]*f[1]+F[i*3+2]*f[2]; for(int j=0;j<3;j++) Fi[i*3+j]=F[i*3+j]*mi+d*(ki-mi)*f[j]; } memcpy(F,Fi,sizeof F); }
        double U[9],S[3],V[9]; svd3(F,U,S,V); vv+=S[0]*S[1]*S[2]; double d[3]={0,0,0}; for(int it=0;it<12;it++){ double a=S[0]+d[0], b=S[1]+d[1], e=S[2]+d[2], co=a*b*e-1, g0=b*e, g1=a*e, g2=a*b, gg=g0*g0+g1*g1+g2*g2+1e-9, l=(g0*d[0]+g1*d[1]+g2*d[2]-co)/gg; d[0]=l*g0; d[1]=l*g1; d[2]=l*g2; }
        double T[3]={ws+wv*(S[0]+d[0]),ws+wv*(S[1]+d[1]),ws+wv*(S[2]+d[2])}, P[9]; for(int i=0;i<3;i++)for(int j=0;j<3;j++) P[i*3+j]=U[i*3]*T[0]*V[j*3]+U[i*3+1]*T[1]*V[j*3+1]+U[i*3+2]*T[2]*V[j*3+2];
        if(act){ double Pk[9]; for(int i=0;i<3;i++)for(int j=0;j<3;j++){ double s=0; for(int k=0;k<3;k++) s+=P[i*3+k]*K[k*3+j]; Pk[i*3+j]=s; } memcpy(P,Pk,sizeof P); }
        for(int a=0;a<8;a++){ double*o=r+3*q[a]; const double*da=D+a*3; for(int i=0;i<3;i++) o[i]+=w[c]*(P[i*3]*da[0]+P[i*3+1]*da[1]+P[i*3+2]*da[2]); } }
      vol[c]=vv/8; }
    #pragma omp critical
    for(int i=0;i<3*n;i++) R[i]+=r[i]; } }
