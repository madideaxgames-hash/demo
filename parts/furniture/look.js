// How the furniture looks from near: weave, loops, leather, grain of the wood, stone, pictures, screens, leaves, seams.
// A vertex says what it is: aN.w kind (tools/pack.py), aS = slot, detail (pack.detail), number of the part, seam; aG place on the surface in 0.1 mm (u along the grain) or 0..1 over a picture, a leaf, the back of a book.
// The rooms may use SURFACE with a light of their own: Surf furn(ivec4 K, vec3 c, float ao, vec3 P, vec3 N, vec2 g, float seam, float seed, float px); gA: how much of it covers the picture (glass)
import { HEAD, LIGHT } from '../../engine/glsl.js?v=aa56b5fa';

// iC.rgb: factor of the main colour (slot 1), iC.a: packed factor of the second one (slot 2), 0 = as it is; furniture.paint() makes the four numbers
export const VERTEX = HEAD + `
in vec3 position; in vec4 aN, aC, aS; in vec2 aG;
#ifdef INST
in vec4 iA, iS, iC;
#else
const vec4 iA=vec4(0), iS=vec4(1,1,1,.5), iC=vec4(1,1,1,0);
#endif
out vec3 vP, vN; out vec4 vC; out vec3 vG; flat out ivec4 vK; flat out float vSeed;
vec3 slotColor(vec3 c, float s, vec4 k){ if(s==1.) return c*k.rgb; if(s==2.&&k.a>.5){ float a=k.a-1.; vec3 q=vec3(floor(a/65536.),mod(floor(a/256.),256.),mod(a,256.))/255.; return c*q*q*8.; } return c; }
void main(){ float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); vec3 p=R*(position*iS.xyz)+iA.xyz; int k=int(aN.w+.5);
  vP=p; vN=normalize(R*(aN.xyz/127./iS.xyz)); vC=vec4(slotColor(aC.rgb*aC.rgb,aS.x,iC),aC.a); vG=vec3(aG*1e-4,aS.w/255.); vK=ivec4(k,int(aS.y+.5),int(aS.z+.5),int(aS.x+.5)); vSeed=iS.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
#ifdef DEPTH
  if(k==5) gl_Position=vec4(2.,2.,2.,1.);      // glass throws no shadow
#endif
}`;

export const SURFACE = `
#ifndef MIRRORED
#define MIRRORED(d) skyCol(d)
#endif
float gA=1.;
// a height on the surface, metres -> the normal. dFdx() must never stand inside an if() that differs from point to point: there it is undefined, Windows forgives it, Vulkan (Android, Linux) gives 0 and the normal is no number. So bumped() and along() are asked for every point and used where needed
vec3 bumped(vec3 P, vec3 N, float h){ vec3 a=dFdx(P), b=dFdy(P), r=cross(b,N), s=cross(N,a); float d=dot(a,r); vec3 v=abs(d)*N-sign(d)*(dFdx(h)*r+dFdy(h)*s); d=dot(v,v); return d>1e-30?v*inversesqrt(d):N; }
float hash1(float x){ return fract(sin(x*127.1+3.7)*43758.5453); }
// loops, stitches, cords: their height in metres. rough cloth is lit from this, smooth cloth only from its colour
float relief(int d, vec2 g){
  if(d==1){ vec2 w=g+vec2(vn(g*170.),vn(g*170.+9.))*.0045; vec3 q=cell(w*118.), s=cell(w*150.+3.); return max(smoothstep(.20,.02,abs(q.x-.27))*(.55+.45*q.z),smoothstep(.20,.02,abs(s.x-.27))*(.40+.45*s.z))*.0021+vn(g*60.)*.0009;      // loops of yarn: rings that lie over each other
  }
  if(d==4){ float f=abs(fract(g.y/.013)-.5)*2., k=fract(g.x/.0105-f*.75); return pow(max(sin(k*3.1416),0.),.7)*smoothstep(1.,.72,f)*smoothstep(-.02,.22,f)*.0030; }
  if(d==5) return abs(sin((g.x/.013+g.y/.017)*3.1416))*.0016;
  if(d==6) return vn(g*620.)*.0008+vn(g*300.+3.)*.0010;
  if(d==7){ vec3 q=cell(g*vec2(150.,118.)); return (1.-smoothstep(.1,.8,q.x))*.0032; }
  if(d==9){ vec2 q=g/.0075; return (1.-max(abs(fract(q.x+floor(q.y)*.5)-.5)*1.6,abs(fract(q.y)-.5)*2.))*.0012; }
  return 0.; }
void along(vec3 P, vec3 N, vec2 g, out vec3 T, out vec3 B){ vec3 a=cross(dFdy(P),N), b=cross(N,dFdx(P)); vec2 u=dFdx(g), v=dFdy(g); T=a*u.x+b*v.x; B=a*u.y+b*v.y; T/=max(length(T),1e-9); B/=max(length(B),1e-9); }
vec3 raised(vec3 N, vec3 T, vec3 B, int d, vec2 g, float h, float k){ const float e=.0009; return normalize(N-k*(T*(relief(d,g+vec2(e,0.))-h)+B*(relief(d,g+vec2(0.,e))-h))/e); }
vec3 weave(int d, vec2 g, vec3 c, float px, float nv, float z, inout float h, inout float r, inout float sp){      // z: relief / its greatest height
  float fine=1.-smoothstep(.0006,.0026,px), mid=1.-smoothstep(.0016,.0060,px), far=1.-smoothstep(.008,.05,px), even=1.-smoothstep(d==9?.0008:.0010,d==9?.0024:.0030,px); r=.93;      // even: patterns that repeat are gone before they shimmer
  sp=.12;
  if(d==0){ float a=vn(g*vec2(38.,820.)), b=vn(g*vec2(820.,38.)+7.), s=vn(g*vec2(9.,240.))+vn(g*vec2(240.,9.)+3.); h=(a+b)*.00022*fine; return c*(1.+.24*(a*b*1.6-.42)*fine+.12*(s-1.)*mid+.06*(fbm3(g*5.)-.45)*far); }
  if(d==1) return c*mix(1.,.70+.44*z,mid)*(1.+.10*(fbm3(g*26.)-.45)*(1.-smoothstep(.004,.014,px)));
  if(d==2){ float e=pow(max(1.-nv,0.),2.2), m=fbm3(g*vec2(7.,4.)); r=.8; sp=.25; h=vn(g*700.)*.0001*fine; return c*(.74+.30*m)*(1.+1.3*e); }
  if(d==3){ vec3 q=cell(g*330.); float w=smoothstep(.0,.35,q.y-q.x), m=fbm3(g*4.); r=.46; sp=.50; h=(w*.00018+vn(g*34.)*.0004)*fine; return c*(.80+.36*m)*mix(1.,.82+.18*w,fine); }
  if(d==4) return c*mix(.90,.55+.56*z,even)*(1.+.08*(vn(g*900.)-.5)*fine);
  if(d==5){ r=.85; return c*mix(.88,.58+.54*z,even); }
  if(d==6) return c*mix(1.,.74+.44*z,mid);
  if(d==7){ float t=fbm(g*2.3+4.), u=g.y+.10*sin(g.x*2.1+1.)+.16*(fbm3(g*1.3)-.5), v=g.x+.12*sin(g.y*2.6);      // a quiet drawing: worn lines and fields
    float line=(1.-smoothstep(.006,.012+px,abs(abs(fract(u/.42)-.5)*.42-.10)))*smoothstep(.25,.55,vn(g*vec2(9.,30.))); c*=.92+.20*(t-.45); c=mix(c,c*vec3(.60,.52,.45),line*.62); c*=mix(1.,.80,smoothstep(.47,.53,fbm3(vec2(u*1.6,v*1.6)+9.))*.75); return c*mix(1.,.66+.46*z,mid); }
  if(d==8){ float w=fbm3(g*vec2(9.,11.)+2.); h=(w*.0040+vn(g*vec2(38.,21.)+5.)*.0006)*fine; r=.86; return c*(1.+.08*(w-.45)*far)*(1.+.08*(vn(g*1100.)-.5)*fine); }
  r=.7; return c*mix(.92,.60+.60*z,even); }

vec3 timber(int d, vec2 g, vec3 c, float id, float px, inout float h, inout float r, inout float sp){
  float fine=1.-smoothstep(.0007,.0028,px); if(d==2) return c; vec2 q=g+vec2(hash1(id)*3.,hash1(id+9.)*3.); float wave=fbm3(vec2(q.x*.55,q.y*2.2)); q.y+=.050*(wave-.45);
  float b=floor(q.y/.19), dy=q.y-(b+.5)*.19+.05*(hash1(b+id)-.5), x=q.x+hash1(b*3.1+id)*4.;      // a veneer of sheets 19 cm wide, each cut through the middle of its rings
  float t=(dy*dy*(40.+26.*hash1(b+7.))+x*.20+.42*fbm3(vec2(x*.8,q.y*7.)))*10., w=max(fwidth(t),.02), k=fract(t), ring=smoothstep(0.,.62,k)*smoothstep(1.,1.-max(.16,w),k)*(1.-smoothstep(.22,.75,w));
  float str=vn(vec2(x*1.1,q.y*95.))*.6+vn(vec2(x*2.7,q.y*330.))*.4*(1.-smoothstep(.0012,.005,px)), pore=smoothstep(.66,.95,vn(vec2(x*26.,q.y*1100.)))*fine; float deep=d==1?1.:.62;
  c*=1.+deep*(.34*(wave-.46)+.16*(str-.5)*(1.-smoothstep(.004,.016,px))); c=mix(c,c*(d==1?vec3(.71,.67,.64):vec3(.82,.77,.71)),ring*(.45+.5*vn(vec2(x*.9,b)))); c*=1.-.26*pore; r=.50+.10*pore; sp=.42; h=-pore*.00014; return c*(.95+.10*hash1(id*1.7+b*.37)); }

vec3 stone(int d, vec2 g, vec3 c, float id, float px, inout float h, inout float r, inout float sp){
  float fine=1.-smoothstep(.001,.006,px), mid=1.-smoothstep(.006,.03,px); g+=vec2(hash1(id)*2.,hash1(id+5.)*2.); r=.18; sp=.85;
  if(d==1){ float b=fbm(vec2(g.x*1.6+.5*vn(g*3.),g.y*15.)), f=fbm3(vec2(g.x*5.,g.y*70.)), p; vec3 q=cell(vec2(g.x*42.,g.y*150.)+vn(g*90.)*.35); p=smoothstep(.36,.16,q.x)*step(.58,q.z)*smoothstep(.42,.62,fbm3(vec2(g.x*3.,g.y*22.)+4.)); c*=.80+.30*b+.16*(f-.45)*mid; c=mix(c,c*vec3(1.02,.93,.82),smoothstep(.45,.62,b)*.6); c*=1.-.20*p*mid; h=-p*.0003*fine; r=.42; sp=.55; return c; }
  if(d==3){ vec3 q=cell(g*70.), s=cell(g*150.+7.); float a=smoothstep(.40,.34,q.x)*step(.35,q.z), b=smoothstep(.36,.30,s.x)*step(.5,s.z); vec3 k=q.z<.55?vec3(.30,.24,.19):q.z<.78?vec3(.66,.44,.30):vec3(.95,.92,.86); c=mix(c,k,a*mid*.85); c=mix(c,vec3(.42,.36,.30),b*mid*.6); r=.35; return c; }
  vec2 w=g+vec2(fbm3(g*1.6),fbm3(g*1.6+5.))*.85; float v=abs(fbm(w*vec2(1.7,1.1))-.47), u=abs(fbm(w*vec2(4.2,3.1)+8.)-.48), a=1.-smoothstep(0.,.030+px,v), b=1.-smoothstep(0.,.016+px,u); if(d==2){ c*=.75+.5*fbm3(g*4.); return mix(c,vec3(.52,.42,.32),a*.55+b*.14); }
  c*=.94+.10*fbm3(g*3.); c=mix(c,vec3(.40,.37,.34),a*.50); return mix(c,vec3(.56,.46,.34),b*.24+.10*a); }

vec3 abstract1(vec2 u){ vec2 p=(u-.5)*vec2(.75,1.05); float n=fbm3(p*9.), e=.004+.006*n; vec3 c=vec3(.80,.73,.62)*(.92+.14*n);
  c=mix(c,vec3(.62,.27,.13)*(.86+.3*fbm3(p*14.)),smoothstep(e,-e,length(p-vec2(.10,.20))-.155)); vec2 q=p-vec2(-.10,-.20); float ar=max(abs(q.x)-.17,q.y>.05?length(q-vec2(0.,.05))-.17:-1.); c=mix(c,vec3(.19,.20,.13)*(.8+.5*fbm3(p*18.)),smoothstep(e,-e,max(ar,-q.y-.33))); vec2 s=p-vec2(.13,-.30); c=mix(c,vec3(.78,.55,.28)*(.9+.2*n),smoothstep(e,-e,max(length(s)-.17,s.y)*1.)); 
  float l=abs(p.x*.55+p.y-.02-.05*sin(p.x*7.))-.0035; c=mix(c,vec3(.08,.07,.06),smoothstep(.002,-.001,l)*.9); return c; }
vec3 abstract2(vec2 u){ vec2 p=vec2(u.x*1.55,u.y); vec3 c=mix(vec3(.78,.70,.58),vec3(.86,.80,.71),u.y); c=mix(c,vec3(.80,.42,.20),smoothstep(.085,.075,length(p-vec2(1.08,.66)))*.85);
  for(int i=0;i<5;i++){ float f=float(i), y=.62-.115*f+.20*(fbm(vec2(p.x*(1.1+.5*f)+f*7.3,f*3.1))-.5)+.02*vn(vec2(p.x*22.,f)); vec3 k=mix(vec3(.60,.56,.48),vec3(.085,.105,.105),(f+.4)/4.6); k=mix(k,vec3(.62,.36,.16),i==2?.55:0.); c=mix(c,k*(.86+.30*fbm3(p*vec2(7.,16.)+f)),smoothstep(-.004,.006,y-u.y)*mix(.72,.96,f/4.)); } return c*(.93+.14*vn(u*vec2(700.,520.))); }
vec3 evening(vec2 u, float t){ float y=u.y; vec3 c=mix(vec3(1.05,.46,.20),vec3(.10,.16,.36),smoothstep(.42,1.,y)); c+=vec3(1.6,.8,.3)*exp(-pow(length((u-vec2(.62,.47))*vec2(1.7,1.))*7.,2.)); float a=.45+.06*fbm(vec2(u.x*3.,1.)), b=.41+.07*fbm(vec2(u.x*5.,7.)); c=mix(c,vec3(.16,.10,.16),smoothstep(-.002,.002,a-y)); c=mix(c,vec3(.06,.05,.09),smoothstep(-.002,.002,b-y)*step(.40,y)); if(y<.40){ float w=vn(vec2(u.x*20.+t*.2,y*190.-t*.5)); c=mix(vec3(.20,.13,.17),vec3(1.1,.55,.25),w*exp(-abs(u.x-.62)*(5.-6.*y))); } return c; }

Surf furn(ivec4 K, vec3 c, float ao, vec3 P, vec3 N, vec2 g, float seam, float seed, float px){
  int k=K.x, d=K.y; THING(k==7?gDress==3||d==10?T_CURTAIN:gDress==1?T_SOFA:gDress==2?T_CHAIR:T_CLOTH:k==2?T_TIMBER:k==15||k==1?T_TOP:k==3||k==4||k==12?T_METAL:k==0&&(d<10||d>12)?T_ENAMEL:k==8?T_POT:-1) PIC(c,g) DYE(c) if(k==7||k==2||k==15||k==1){ g*=SIZE; px*=SIZE; } float id=float(K.z)+seed*17., h=0., r=.6, sp=.3, tr=0.; vec3 e=vec3(0), V=normalize(cameraPosition-P); float nv=max(dot(N,V),0.);
  if(k==7){ if(d==10){ d=0; tr=.55; }      // thin cloth lets the light through
    const float TOP[10]=float[10](1.,.0026,1.,1.,.0028,.0016,.0016,.0032,1.,.0012); float z=px<.007?relief(d,g):0.;
#ifndef LITE
    vec3 T_,B_; along(P,N,g,T_,B_); if(z>0.&&px<.0035) N=raised(N,T_,B_,d,g,z,.85-.85*smoothstep(.0008,.0030,px));
#endif
    c=weave(d,g,c,px,nv,z/TOP[d],h,r,sp); float w=length(vec2(dFdx(seam),dFdy(seam))); if(seam>.4){ float t=(1.-seam)/max(w,1e-5)*px, on=(1.-smoothstep(.003,.010,px))*step(1e-6,w), q=1.-smoothstep(.0016,.0045+px,t); c*=1.-.38*q*on; h-=.0022*(1.-smoothstep(0.,.006,t))*on; } }
  else if(k==2) c=timber(d,g,c,id,px,h,r,sp);
  else if(k==15) c=stone(d,g,c,id,px,h,r,sp);
  else if(k==3){ r=.36; sp=.9; float b=fbm3(vec2(g.x*6.,g.y*380.)); vec3 R=reflect(-V,normalize(N+(b-.45)*.05)); e=c*mix(MIRRORED(R),mix(uHorizon,uZenith,.5)*(.55+.45*R.y),.35)*.85*ao; c*=.24*(.92+.16*b); }
  else if(k==4){ r=.50; sp=.6; c*=.94+.12*vn(g*160.); }
  else if(k==12){ r=.05; sp=1.; if(d==1) ao=1.; e=c*MIRRORED(reflect(-V,N))*.86; c*=.03; }
  else if(k==5){ float f=.04+.96*pow(max(1.-nv,0.),5.); r=.04; sp=1.; gA=clamp(.16+f*1.1,0.,.85); e=MIRRORED(reflect(-V,N))*f*.8/gA; c*=.35; }
  else if(k==9){ vec2 u=g; if(d==0){ float w=vn(g*vec2(900.,160.))*.10+.95, b=.55+.75*exp(-pow((u.y-.38)*2.1,2.)); e=c*c*vec3(1.25,.88,.50)*uLampOn*1.35*b*w; c*=.86*w; tr=.5; } else if(d==1){ e=c*uLampOn*7.; c*=.9; } else if(d==3){ e=c*uLampOn*5.; c*=.8; }
    else { float t=uTime*1.6+id; float s=u.x+.22*vn(vec2(u.x*3.-t*1.7,id))*u.x; gA=smoothstep(1.02,.45,s+.35*vn(vec2(u.y*4.+id,u.x*3.-t*2.4)))*smoothstep(0.,.14,min(u.y,1.-u.y)+.10*(1.-u.x)); e=mix(vec3(.9,.45,.95),mix(vec3(1.9,1.05,.34),vec3(1.5,.42,.07),clamp(s,0.,1.)),smoothstep(0.,.16,s))*(1.2+.8*uLampOn); c*=.05; if(gA<.05) gA=0.; } }
  else if(k==8){ vec2 u=g; float a=abs(u.y-.5)*2., f=1.-smoothstep(.0008,.006,px); if(d<4){ float s=d==3?26.:d==2?9.:12., v=abs(fract(u.x*s-a*(d==3?.6:2.2))-.5)*2., m=1.-smoothstep(.02,.05+px*8.,a); c*=1.-.16*smoothstep(.72,1.,v)*f; c=mix(c,c*1.7+vec3(.03,.05,.0),m*.65); h=-(smoothstep(.70,1.,v)*.0007+m*.001)*f; } c*=.86+.26*vn(vec2(id,u.x*3.)); tr=d==5?.4:.62; r=d==1?.45:d==4||d==5?.75:.38; sp=d==4||d==5?.15:.5; }
  else if(k==14){ r=.10; sp=1.; if(d==1||d==2){ r=.07; vec3 q=evening(d==2?vec2(g.x,g.y*.8+.12):g,uTime*.3); e=q*.85*smoothstep(.02,.5,uLampOn)*(d==2?.8:1.); }
    else if(d==3){ vec2 u=(g-.5)*vec2(.55,.49); float o=9.; o=min(o,abs(length(u-vec2(-.135,.10))-.088)); o=min(o,abs(length(u-vec2(-.135,-.115))-.070)); o=min(o,abs(length(u-vec2(.135,.105))-.070)); o=min(o,abs(length(u-vec2(.135,-.095))-.098)); vec2 t=u-vec2(0.,-.222); o=min(o,abs(max(abs(t.x)-.085,abs(t.y)-.008))); c=mix(c,vec3(.42),(1.-smoothstep(.0006,.0018+px,o))*.8*(1.-smoothstep(.002,.012,px))); }
    else if(d==4){ vec2 u=(g-.5)*vec2(.57,.565); vec2 q=abs(u-vec2(0.,-.052))-vec2(.215,.150); float w=max(q.x,q.y); c=mix(c,vec3(.030,.026,.022),smoothstep(.001,-.001,w)); c=mix(c,vec3(.16,.13,.10),(1.-smoothstep(.0008,.002+px,abs(w)))*.6); vec2 m=u-vec2(0.,.248); float s=step(abs(m.y),.0085)*step(abs(m.x),.021)*step(.35,fract(m.x*118.+.5))*step(.25,fract(m.y*110.+.5)); e=vec3(1.,.62,.30)*s*(.7+1.2*uLampOn); vec2 n=abs(m)-vec2(.17,0.); c=mix(c,vec3(.55,.50,.44),smoothstep(.017,.0155,length(n))); if(uLampOn>.01) e+=vec3(.9,.42,.14)*.10*uLampOn*smoothstep(.01,-.12,w); } }
  else if(k==0){ r=.55; sp=.35;
    if(d==10) { c=abstract1(g)*.92; r=.9; sp=.1; } else if(d==11){ c=abstract2(g)*.9; r=.85; sp=.1; }
    else if(d==12){ r=.62; sp=.25; if(g.y<1.4){ float a=hash1(id), b=hash1(id+3.), t=g.x, on=1.-smoothstep(.0012,.006,px), f=dot(c,vec3(.3,.6,.1))>.25?.25:1.; vec3 ink=mix(c*.25,vec3(.80,.66,.40),f); float band=smoothstep(.006,.0,abs(t-.10)-.008)+smoothstep(.006,.0,abs(t-.90)-.008), ttl=step(abs(t-(.45+.2*a)),.12+.10*b)*step(abs(g.y-.5),.20)*step(.30,vn(vec2(t*150.,floor(g.y*5.)+id*3.))); c=mix(c,ink,clamp(band*step(.4,b)+ttl,0.,1.)*on*.85); c*=.90+.10*sin(clamp(g.y,0.,1.)*3.1416); } }
    else if(d==13){ r=.9; sp=.05; c*=.95+.10*vn(g*vec2(60.,900.)); } else if(d==14){ r=.88; sp=.12; float a=fbm3(g*24.), b=vn(g*260.); c*=.82+.26*a+.10*b; h=(a*.0012+b*.00025)*(1.-smoothstep(.002,.01,px)); }
    else if(d==1){ r=.28; sp=.8; vec3 q=cell(g*190.); c*=.93+.12*fbm3(g*9.); c=mix(c,vec3(.24,.16,.10),step(q.x,.16+.10*q.z)*step(.62,q.z)*(1.-smoothstep(.001,.006,px))*.75); h=fbm3(g*16.)*.0009; }
    else { r=.46; sp=.45; c*=.985+.03*vn(g*700.); } }
  else if(k==11){ c*=.6+.7*vn(g*130.)*vn(g*60.+4.)+.3; r=1.; sp=0.; h=vn(g*140.)*.003; }
  else if(k==1){ float a=fbm3(g*3.), b=vn(g*90.); c*=.86+.22*a+.06*b; vec3 q=cell(g*42.); c*=1.-.35*step(q.x,.10)*step(.7,q.z)*(1.-smoothstep(.001,.006,px)); r=.78; sp=.25; }
  else if(k==13){ r=.8; sp=.2; }
  GLOSS(r,sp)
#ifndef LITE
  vec3 n_=bumped(P,N,h); if(h!=0.) N=n_;
#endif
  return Surf(c,N,r,sp,ao,tr,e); }
`;

export const FRAGMENT = HEAD + LIGHT + SURFACE + `
in vec3 vP, vN; in vec4 vC; in vec3 vG; flat in ivec4 vK; flat in float vSeed; out vec4 o;
void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float px=max(length(dFdx(vP)),length(dFdy(vP))); Surf s=furn(vK,vC.rgb,vC.a,vP,N,vG.xy,vG.z,vSeed,px); if(gA<.02) discard; o=vec4(lit(vP,s),gA); }`;
export const SHADE = HEAD + 'out vec4 o; void main(){ o=vec4(1.); }';

// the materials for copies placed with core.row(): { material, depth }; plain: for one thing without copies
export function materials(core) {
  const { T, mk, def } = core, o = { side: T.DoubleSide, alphaToCoverage: true }, d = { side: T.DoubleSide };
  return { material: def({ INST: 1 }, mk(VERTEX, FRAGMENT, {}, o)), depth: def({ INST: 1, DEPTH: 1 }, mk(VERTEX, SHADE, {}, d)), plain: mk(VERTEX, FRAGMENT, {}, o), plainDepth: def({ DEPTH: 1 }, mk(VERTEX, SHADE, {}, d)) };
}
