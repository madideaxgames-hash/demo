// How people are drawn: the bones come from a table (motion.js), the colours of the clothes from the copy, the face, folds and stripes from formulas on the standing figure.
import { HEAD, LIGHT } from '../../engine/glsl.js?v=ba7ae564';

// a copy: iA place, turn; iB row and moment of the movement, row and moment of a second one; iC how much of the second, size, seed, how much of the person is there; iD, iE colours, each packed into one number
export const STRIDE = 20, ROWS = [['iA', 4, 0], ['iB', 4, 4], ['iC', 4, 8], ['iD', 4, 12], ['iE', 4, 16]];
export const packColor = c => { const q = c.map(x => Math.round(Math.sqrt(Math.min(Math.max(x, 0), 1)) * 255)); return q[0] * 65536 + q[1] * 256 + q[2]; };

const BONE = `
uniform highp sampler2D uPose; const float FR=32.; const int NB=13;
vec3 unpack(float v){ vec3 c=vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.; return c*c; }
void bone(int row, float f, int b, out vec4 q, out vec3 t){ int i=int(f)%int(FR); ivec2 c=ivec2((i*NB+b)*2,row); q=texelFetch(uPose,c,0); t=texelFetch(uPose,c+ivec2(1,0),0).xyz;
#ifdef FINE
  int j=(i+1)%int(FR); float k=fract(f); c.x=(j*NB+b)*2; vec4 q1=texelFetch(uPose,c,0); q=normalize(mix(q,dot(q,q1)<0.?-q1:q1,k)); t=mix(t,texelFetch(uPose,c+ivec2(1,0),0).xyz,k);
#endif
}
void pose(vec2 rp, ivec3 b, vec3 w, inout vec3 p, inout vec3 n){ int row=int(rp.x+.5); float f=fract(rp.y)*FR; vec4 q; vec3 t, P=vec3(0.), N=vec3(0.); for(int i=0;i<3;i++) if(w[i]>.002){ bone(row,f,b[i],q,t); P+=w[i]*(qrot(q,p)+t); N+=w[i]*qrot(q,n); } p=P; n=N; }
void figure(inout vec3 p, inout vec3 n, vec2 uv, vec4 B, vec4 C){ int c=int(uv.x+.5), d=int(uv.y+.5); ivec3 b=ivec3(c&15,(c>>4)&15,(c>>8)&15); vec3 w=vec3(0.,float(d&255),float(d>>8))/255.; w.x=1.-w.y-w.z; vec3 q=p, m=n; pose(B.xy,b,w,p,n); if(C.x>.002){ pose(B.zw,b,w,q,m); p=mix(p,q,C.x); n=mix(n,m,C.x); } p*=C.y; }`;
const MAIN = `
in vec3 position; in vec4 aN, aC; in vec2 uv; in vec4 iA, iB, iC, iD, iE; ${BONE}
out vec3 vP, vN, vL, vC; out float vO; flat out vec4 vI; flat out vec3 vH; flat out int vK;
void main(){ vec3 p=position, n=aN.xyz/127.; vK=int(aN.w+.5); vL=p; figure(p,n,uv,iB,iC); float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); vP=R*p+iA.xyz; vN=R*n; vO=aC.a; vI=vec4(iC.zw,iC.y,0.); vH=unpack(iD.y);
  vC=(vK<4?unpack(iD[vK]):vK<7?unpack(iE[vK-4]):vK==7?vec3(.62,.61,.58):vK==8?vec3(.10):vec3(.016))*aC.rgb*aC.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const MAN_V = HEAD + '#define FINE\n' + MAIN, MAN_V1 = HEAD + MAIN;
export const MAN_DEPTH_V = HEAD + `in vec3 position; in vec2 uv; in vec4 iA, iB, iC; ${BONE} flat out float vF; void main(){ vec3 p=position, n=vec3(0.,1.,0.); vF=iC.w; figure(p,n,uv,iB,iC); float c=cos(iA.w), s=sin(iA.w); gl_Position=projectionMatrix*viewMatrix*vec4(mat3(c,0,-s,0,1,0,s,0,c)*p+iA.xyz,1.); }`, MAN_DEPTH = HEAD + 'flat in float vF; out vec4 o; void main(){ if(vF<.5) discard; o=vec4(1.); }';

// uHeadAt: middle of the head, its size; uSex: 1 man, 0 woman, 2 child, -1 a thing, -2 an umbrella; uKnit: the top may have stripes
export const MAN_F = HEAD + LIGHT + `
in vec3 vP, vN, vL, vC; in float vO; flat in vec4 vI; flat in vec3 vH; flat in int vK; uniform vec4 uHeadAt; uniform float uSex, uKnit; out vec4 o;
void main(){ if(vI.y<.999&&h1(floor(gl_FragCoord.xy))>vI.y) discard; vec3 N=normalize(vN), c=vC, e=vec3(0.); bool back=!gl_FrontFacing; if(back) N=-N; float r=.88, sp=.12, tr=0., px=length(fwidth(vP)), near=1.-smoothstep(.004,.016,px), sd=vI.x;
  if(vK==0){ r=.55; sp=.30; tr=.06; vec3 q=(vL-uHeadAt.xyz)/uHeadAt.w; float z=abs(q.z);
    if(uSex>=0.&&q.y>-.16&&q.x>-.02){
      if(uSex==1.&&sd>.55){ float b=smoothstep(-.030,-.052,q.y+.10*(.085-q.x)*step(z,.03))*smoothstep(-.02,.03,q.x)*smoothstep(-.128,-.10,q.y); c=mix(c,vH*1.2+c*.12,b*mix(.16,.62,step(.80,sd))); }       // a beard, or a shadow of one
      if(q.x>.045){ float d=length(vec2((z-.0315)/.0125,(q.y-.0085)/.0062)); c=mix(c,vec3(.55,.52,.48),(1.-smoothstep(.8,1.15,d))*near*.55); c=mix(c,vec3(.018,.014,.012),1.-smoothstep(.65,1.,length(vec2((z-.031)/.0068,(q.y-.0085)/.0066)))); c=mix(c,c*.45,(1.-smoothstep(.0,.0030,abs(q.y-.0148+pow((z-.031)*9.,2.)*.10)))*step(abs(z-.0315),.0135)*near);
        c=mix(c,vH*1.1+.004,(1.-smoothstep(.0018,.0045,abs(q.y-.0325-.10*(z-.02)+pow(max(z-.036,0.)*10.,2.)*.35)))*smoothstep(.013,.018,z)*smoothstep(.050,.043,z)*.85);
        float l=length(vec2(z/.0235,(q.y+.0555)/.0082)); c=mix(c,c*mix(vec3(.80,.52,.50),vec3(.78,.36,.36),step(uSex,.5)),(1.-smoothstep(.75,1.1,l))*.8); c*=1.-.5*(1.-smoothstep(.0,.0016,abs(q.y+.0555)))*step(z,.0215)*near; }
      c*=mix(vec3(1.),vec3(1.10,.86,.82),.5*(1.-smoothstep(.0,.022,length(vec2(z-.043,q.y+.024))))*step(.03,q.x)); } }
  else if(vK==1){ r=.42; sp=.45; float s=vn(vec2(atan(vL.z-uHeadAt.z,vL.x-uHeadAt.x+.02)*26.,vL.y*9.+sd*50.)); c*=mix(1.,.62+.76*s,near); N=normalize(N+(s-.5)*.5*near*vec3(N.z,0.,-N.x)); }
  else if(vK==2||vK==3||vK==5){ // folds: slow waves of the cloth, stronger where it hangs
    vec3 q=vL*vec3(13.,7.,13.)+sd*31.; float a=vn(q.xy)-.5, b=vn(q.zy+9.)-.5, d=vn(vec2(q.x+q.z,q.y*2.3)*1.3+4.)-.5; N=normalize(N+(vec3(a,0.,b)*.34+vec3(b,a,a)*.12+d*.16*vec3(N.z,.5,-N.x))*(vK==5?.5:1.)*(uSex<0.?0.:1.)); c*=.97+.08*(d+.5);
    float w=vn(vL.zy*vec2(420.,420.))*near; c*=1.+.22*(w-.5*near); r=.93; sp=.08; if(vK==2&&uKnit>.5&&sd<.20) c=mix(c,c*.25+.36,step(.5,fract(vL.y*19.))*.8); if(vK==3) c*=1.+.10*(vn(vec2(vL.z*900.,vL.y*60.))-.5)*near; if(uSex<0.){ tr=.25; } }
  else if(vK==4){ r=.45; sp=.35; } else if(vK==6){ r=.55; sp=.3; c*=.94+.12*vn(vL.zy*vec2(160.,90.))*near; } else if(vK==8){ r=.3; sp=.9; } else if(vK==9){ r=.6; sp=.3; }
  gSnow=uSex<-1.5?.7:uSex<0.?.05:(vK==1||vK==6||vK==2)?.16:0.; float ao=vO*mix(.72,1.,smoothstep(0.,.35,vL.y)); o=vec4(lit(vP,Surf(c,N,r,sp,ao,tr,e)),1.); }`;

// a soft shade under the feet
export const SPOT_V = HEAD + 'in vec3 position; in vec4 iA; out vec3 vQ; void main(){ vQ=vec3(position.xy,iA.w); vec3 p=vec3(position.x*.42,.012,position.y*.42)+iA.xyz; p.y+=length(p-cameraPosition)*.0005; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', SPOT_F = HEAD + 'in vec3 vQ; out vec4 o; void main(){ float d=length(vQ.xy); o=vec4(0.,0.,0.,1.-.50*vQ.z*pow(max(1.-d,0.),1.5)); }';
// the lead of the dog: from the hand iA to the collar iC, it hangs a little
export const LEAD_V = HEAD + 'in vec3 position; in vec4 iA, iC; void main(){ float t=position.x*.5+.5; vec3 p=mix(iA.xyz,iC.xyz,t); p.y-=iC.w*4.*t*(1.-t); vec3 d=normalize(iC.xyz-iA.xyz), s=normalize(cross(d,cameraPosition-p)); p+=s*position.y*max(.006,length(p-cameraPosition)*.0006); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', LEAD_F = HEAD + 'out vec4 o; void main(){ o=vec4(vec3(.010)*(1.+2.*(1.-uNight)),1.); }';
