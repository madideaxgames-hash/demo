// The common material of everything that is modelled: a vertex says WHAT it is made of (aN.w, KIND) and its colour (aC); the pattern, gloss and light come from here.
// Colours are written as square roots of linear light (tools/pack.py does it). A part that needs more writes its own shader with core.mk(HEAD + ..., HEAD + LIGHT + ...).
import { HEAD, LIGHT } from './glsl.js?v=52d64ef6';

export const KIND = { paint: 0, concrete: 1, wood: 2, bronze: 3, metal: 4, glass: 5, paving: 6, fabric: 7, leaf: 8, lamp: 9, asphalt: 10, soil: 11, chrome: 12, rubber: 13, gloss: 14, marble: 15, brick: 16, slate: 17, grass: 18, skin: 19 };

// copies: iA place and turn round y, iS scale and a random number 0..1, iC colour that multiplies the vertex colour, and a free number
export const SOLID_V = HEAD + `
in vec3 position; in vec4 aN, aC;
#ifdef INST
in vec4 iA, iS, iC;
#else
const vec4 iA=vec4(0), iS=vec4(1,1,1,.5), iC=vec4(1);
#endif
#ifdef UV
in vec2 uv; out vec2 vU;
#endif
out vec3 vP, vN, vL, vM; out vec4 vC; flat out ivec2 vK; flat out vec4 vI;
void main(){ float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); vec3 q=position*iS.xyz; vL=q; vM=aN.xyz/127.; vec3 p=R*q+iA.xyz; int k=int(aN.w+.5);
#ifdef SWAY
  if(k==8||k==18){ float w=max(q.y,0.); p.xz+=vec2(sin(uTime*1.7+p.x*.35+p.z*.2),cos(uTime*1.3+p.z*.4))*.012*w*(1.+uRain); }
#endif
  vP=p; vN=normalize(R*(vM/iS.xyz)); vC=vec4(aC.rgb*aC.rgb*iC.rgb,aC.a); vK=ivec2(k,0); vI=vec4(iS.w,iC.a,iA.xz);
#ifdef UV
  vU=uv;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

// fills the Surf for a kind. q: place on the surface in metres, seed: of the copy, px: size of a pixel in metres
export const SURFACES = `
Surf made(int k, vec3 c, float ao, vec3 P, vec3 L, vec3 M, vec3 N, float seed, float px){
  vec3 a=abs(M); vec2 q=a.y>.6?L.xz:a.x>a.z?L.zy:L.xy; float r=.78, sp=.25, tr=0.; vec3 e=vec3(0); float fine=1.-smoothstep(.004,.02,px), mid=1.-smoothstep(.02,.12,px);
  if(k==1){ c*=.93+.11*fbm3(q*.35+seed*7.)+.03*(vn(q*9.)-.5)*mid; r=.82; }
  else if(k==2){ float b=q.x/.14, i=floor(b), f=fract(b); c*=(.86+.26*h1(vec2(i,seed*31.+floor(q.y/2.4+h1(vec2(i,3.))))))*(1.+.16*(fbm3(vec2(q.x*26.,q.y*1.3+i))-.5)*mid)*mix(1.,.62+.38*smoothstep(0.,.09,min(f,1.-f)),mid); r=.62; sp=.35; }
  else if(k==3){ r=.34; sp=.9; vec3 V=normalize(cameraPosition-P); e=c*skyCol(reflect(-V,N))*.42*ao; c*=.55*(.94+.12*fbm3(vec2(q.x*5.,q.y*.6))); }
  else if(k==4){ r=.45; sp=.6; }
  else if(k==5){ r=.05; sp=1.; }
  else if(k==6){ vec2 t=q/vec2(.6,.6); t.x+=.5*mod(floor(t.y),2.); vec2 i=floor(t), f=abs(fract(t)-.5); float j=smoothstep(.485,.497,max(f.x,f.y))*(1.-smoothstep(.01,.06,px)); c*=(.88+.20*h1(i+seed))*(.95+.10*vn(q*7.)*mid)*(1.-.38*j); r=.72; }
  else if(k==7){ c*=.90+.20*vn(q*190.)*fine+.10*(fbm3(q*3.)-.5)+.05*(1.-fine); r=.95; sp=.10; }
  else if(k==8){ tr=.75; r=.6; sp=.30; c*=.86+.28*seed; c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(2.1,1.05,.22),uFall*(.55+.45*fract(seed*7.3))); }
  else if(k==9){ e=c*uLampOn*4.; c*=.8; r=.4; sp=.5; }
  else if(k==10){ c*=.88+.22*fbm(q*.8)+.12*(vn(q*40.)-.5)*fine; r=.88; }
  else if(k==11){ c*=.75+.5*vn(q*11.)*mid+.2*fbm3(q); r=1.; sp=0.; }
  else if(k==12){ r=.08; sp=1.; vec3 V=normalize(cameraPosition-P); e=c*skyCol(reflect(-V,N))*.75*ao; c*=.12; }
  else if(k==13){ r=.85; sp=.15; }
  else if(k==14){ r=.12; sp=1.; }
  else if(k==15){ vec2 w=q+vec2(fbm3(q*1.1+seed*9.),fbm3(q*1.1+5.+seed*3.))*1.1; float v=abs(fbm(w*vec2(.9,.45)+seed*4.)-.47); c*=mix(.62,1.,smoothstep(0.,.045+px,v))*(.95+.08*fbm3(q*2.)); r=.16; sp=.9; }
  else if(k==16){ vec2 t=q/vec2(.25,.075); t.x+=.5*mod(floor(t.y),2.); vec2 f=abs(fract(t)-.5); float j=max(smoothstep(.45,.49,f.x),smoothstep(.36,.46,f.y))*(1.-smoothstep(.006,.03,px)); c*=mix(.80+.40*h1(floor(t)+seed),1.,1.-mid); c=mix(c,vec3(.55,.53,.50),j*.7); r=.9; }
  else if(k==17){ vec2 t=q/vec2(.30,.22); t.x+=.5*mod(floor(t.y),2.); c*=mix(1.,(.75+.5*h1(floor(t)))*mix(.65,1.,smoothstep(0.,.12,fract(t.y))),1.-smoothstep(.02,.10,px)); r=.7; sp=.35; }
  else if(k==18){ tr=.5; c*=.75+.5*vn(P.xz*1.7); c=mix(c,vec3(.32,.23,.07),uFall*.6); r=.95; sp=.05; }
  else if(k==19){ r=.6; sp=.3; tr=.15; }
  return Surf(c,N,r,sp,ao,tr,e); }
`;
export const SOLID_F = HEAD + LIGHT + SURFACES + `
in vec3 vP, vN, vL, vM; in vec4 vC; flat in ivec2 vK; flat in vec4 vI; out vec4 o;
void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float px=max(length(dFdx(vP)),length(dFdy(vP))); THING(vK.x==8||vK.x==18?T_SHRUB:vK.x==9?-1:T_PROP) Surf s=made(vK.x,vC.rgb,vC.a,vP,vL*SIZE,normalize(vM),N,vI.x,px*SIZE); DYE(s.alb) GLOSS(s.rough,s.spec) o=vec4(lit(vP,s),1.); }`;
export const DEPTH = HEAD + 'out vec4 o; void main(){ o=vec4(1.); }';
