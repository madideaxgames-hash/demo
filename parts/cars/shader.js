// How a car looks: lacquer with a clear coat that mirrors the sky and the town, glass one sees through, lamps, wheels that roll and steer, the shade and the light on the road.
import { HEAD, LIGHT } from '../../engine/glsl.js?v=d5f84a43';

// a copy: iA place and turn round y; iC colour of the paint, how much of the car is there (it fades in at the edge of the town); iD angle of the wheels, steering, lean along the car, signs: 1 brake, 2 left, 4 right, 8 driver, 16 lamps stay off
export const STRIDE = 12, ROWS = [['iA', 4, 0], ['iC', 4, 4], ['iD', 4, 8]];

// uWheel: x of the front and of the rear axle, radius, distance of the wheel's middle from the middle of the car
const VERT = `
in vec3 position; in vec4 aN, aC; in vec2 uv; in vec4 iA, iC, iD; uniform vec4 uWheel;
out vec3 vP, vN, vL; out vec4 vC, vO; flat out ivec2 vK;
vec3 unoct(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
void main(){ int k=int(aN.w+.5), sg=int(iD.w+.5); vec3 p=position, n=unoct(uv); vL=p;
  if(k==5||k==6||k==7||k==16||k==21||(k==4&&abs(p.z)>uWheel.w-.16&&length(p.xy-vec2(p.x>0.?uWheel.x:uWheel.y,uWheel.z))<uWheel.z*.86)){ bool f=p.x>0.; vec3 m=vec3(f?uWheel.x:uWheel.y,uWheel.z,uWheel.w*sign(p.z)); vec3 q=p-m; if(k!=16){ float a=-iD.x, c=cos(a), s=sin(a); q.xy=mat2(c,s,-s,c)*q.xy; n.xy=mat2(c,s,-s,c)*n.xy; }
    if(f){ float c=cos(iD.y), s=sin(iD.y); mat3 S=mat3(c,0,-s,0,1,0,s,0,c); q=S*q; n=S*n; } p=q+m; }
  else { float a=iD.z, c=cos(a), s=sin(a); p.y-=.3; p.xy=mat2(c,s,-s,c)*p.xy; n.xy=mat2(c,s,-s,c)*n.xy; p.y+=.3; if(k==17&&(sg&8)==0) p=vec3(0.,.3,0.); }
  float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); vP=R*p+iA.xyz; vN=R*n; vC=vec4(aC.rgb*aC.rgb,aC.a); vO=iC; vK=ivec2(k,sg); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const CAR_V = HEAD + VERT, CAR_DEPTH = HEAD + 'in vec4 vO; out vec4 o; void main(){ if(vO.w<.5) discard; o=vec4(1.); }';

// what the lacquer sees. Above: the town photographed for the glass of the towers (engine/around.js), without it the sky over a dark line of houses and trees. Below: the road, darker close to the car
const SEES = `
in vec3 vP, vN, vL; in vec4 vC, vO; flat in ivec2 vK; uniform vec4 uBox; out vec4 o;   // uBox: half length, half width, height
#ifdef CITY
uniform samplerCube uEnv; uniform vec4 uEnvC;
#endif
vec3 world(vec3 R, float lod){
#ifdef CITY
  vec3 d=vec3(R.x,max(R.y,0.)*1.05-.12*(1.-smoothstep(0.,.55,R.y)),R.z)*70.+vec3(vP.x-uEnvC.x,0.,vP.z-uEnvC.y)*.55; return textureLod(uEnv,d,clamp(log2(length(fwidth(R))*float(textureSize(uEnv,0).x)*.64),1.,5.)+lod).rgb;
#else
  vec3 h=normalize(vec3(R.x,max(R.y,.0),R.z)); float a=atan(R.z,R.x), line=.10+.05*sin(a*3.+1.)+.035*sin(a*7.+2.)+.02*sin(a*17.), w=.012+.05*lod; vec3 far=mix(uBounce*1.5+hzn(h)*.10,hzn(h)*.35,.35)+vec3(.30,.19,.09)*uLampOn*.35*step(.5,fract(a*9.))*step(.6,fract(a*23.+R.y*40.)); return mix(far,skyCol(h),smoothstep(line-w,line+w,R.y));
#endif
}

vec3 road(vec3 R, float sh){ float t=vP.y/max(-R.y,.02), near=smoothstep(0.,1.5,length(R.xz)*t+vP.y*.2-.12);      // t: how far the mirrored look goes to the ground
  vec3 g=vec3(.085,.084,.082)*(uSunCol*max(uSunDir.y,0.)*(.30+.70*sh)+mix(uHorizon,uZenith,.45)*.85)+vec3(.030,.022,.012)*uLampOn; g=mix(g,g*5.,uSnow*.7); g*=mix(.10,1.,near); return mix(g,hzn(R)*.55+g*.4,smoothstep(12.,90.,t)); }
vec3 sees(vec3 R, float sh, float lod){ return mix(road(R,sh),world(R,lod),smoothstep(-.035-.1*lod,.025+.1*lod,R.y)); }
`;

export const CAR_F = HEAD + LIGHT + SEES + `
void main(){ if(vO.w<.999&&h1(floor(gl_FragCoord.xy))>vO.w) discard; int k=vK.x, sg=vK.y; THING(k==1||k==2?T_CARGLASS:T_CAR) vec3 V=normalize(cameraPosition-vP), N=normalize(vN), c=vC.rgb, e=vec3(0.); bool back=!gl_FrontFacing; float ao=vC.a, r=.6, sp=.3, coat=0., F0=.04, on=(sg&16)!=0?0.:1.;
  if(back&&k<=3||back&&k>=8&&k!=17&&k!=13){ gSnow=0.; o=vec4(lit(vP,Surf(vec3(.030,.028,.026),-N,.9,.1,.35,0.,vec3(0.))),1.); return; }     // the lining: the body seen from within
  if(back) N=-N; float px=length(fwidth(vP)); vec3 fl=vec3(0.);
  if(k==0){ c=vO.rgb; DYE(c) float nv=clamp(dot(N,V),0.,1.); float lum=dot(c,vec3(.3,.6,.1)), metal=smoothstep(.95,.5,lum)*smoothstep(.006,.05,lum);
    c*=mix(1.,mix(.40,1.25,nv*nv),metal);                      // metallic paint: bright where one looks straight at it, deep at the edges
    r=.38; sp=.0; coat=1.; F0=MIRR(.055); fl=c*metal; }
  else if(k==2||k==1){ r=.1; sp=0.; coat=.9; F0=MIRR(.05); c*=.6*HUE*BRIGHT; }
  else if(k==3){ r=.62; sp=.35; }
  else if(k==4){ r=.2; sp=0.; coat=1.; F0=.62; c*=.25; }
  else if(k==5){ r=.3; sp=.2; coat=.55; F0=.10; }
  else if(k==6){ float q=length(vL.xy-vec2(vL.x>0.?1.:-1.,0.)); r=.85; sp=.18; }
  else if(k==7){ r=.35; sp=.9; coat=.5; F0=.25; }
  else if(k==21){ r=.35; sp=.6; coat=.9; F0=.42; }
  else if(k==8){ sp=0.; coat=1.; F0=.06; r=.1; c=c*.5+vec3(.05,.055,.06)*smoothstep(.55,1.,sin(vL.y*420.)*.5+.5)*(1.-smoothstep(.001,.006,px)); }
  else if(k==9){ sp=0.; coat=.7; r=.2; float l=mix(1.6,5.5,uCarOn)*on; bool left=vL.z<0.; if((sg&(left?2:4))!=0&&fract(uTime*1.45)<.55) e=vec3(1.,.42,.02)*5.; else e=vec3(.93,.97,1.)*l; c=vec3(.6); }
  else if(k==18){ sp=0.; coat=.8; r=.1; c=vec3(.05,.055,.065); e=vec3(1.,.96,.88)*uCarOn*9.*on; }
  else if(k==10||k==11){ sp=0.; coat=1.; r=.15; float br=(sg&1)!=0?1.:0.; float fine=1.-smoothstep(.003,.012,px); e=vec3(1.,.022,.012)*((.10+uCarOn*(k==11?3.2:.55))*on+br*(k==11?6.:2.2))*mix(1.,.72+.56*step(.35,fract(vL.z*26.)),fine); bool left=vL.z<0.; if((sg&(left?2:4))!=0&&abs(vL.z)>uBox.y*.62&&fract(uTime*1.45)<.55) e=vec3(1.,.36,.02)*4.5; }
  else if(k==13){ r=.8; sp=.15; }
  else if(k==14){ r=1.; sp=0.; }
  else if(k==15){ r=.4; sp=.4; vec2 q=vec2(abs(vL.z),fract(vL.y*99.)); c*=.96; }
  else if(k==16){ r=.35; sp=.6; }
  else if(k==17){ r=.9; sp=.1; }
  else if(k==19){ float b=fract(vL.y/.030); c=mix(c,vec3(.03),smoothstep(.55,.75,b)*(1.-smoothstep(.006,.02,px))); r=.5; sp=.4; ao*=.6; }
  else if(k==20){ vec2 q=floor(vec2(vL.z,vL.y)/.028); e=vec3(1.,.55,.10)*3.*step(.45,h1(vec2(floor(q.x/5.)*7.+mod(q.x,5.),q.y)))*step(1.,mod(q.x,5.)); c=vec3(.01); }
  // dust and drops low on the body; snow stays on the bonnet and the roof, never on glass, less on a car that drives
  gSnow=k==0?((sg&8)!=0?.42:.80):k==2&&vL.y>uBox.z*.8?.35:0.; gSky=coat>0.?0.:1.; vec3 l=lit(vP,Surf(c,N,r,sp,ao,0.,e));
  if(coat>0.){ float sh=gSun, sn=uSnow>.002?snowOn(vP,N):0.; coat*=1.-.9*sn; vec3 M=N;
    if(uRain>.01&&px<.012&&N.y>-.2){ vec2 g=(N.y>.5?vL.xz:vec2(vL.x+vL.z,vL.y))*85.; vec2 ip=floor(g), f=fract(g)-.5; float h=h1(ip); M=normalize(N+vec3(f.x,f.y*.5,-f.x)*1.1*step(h,.32*uRain)*smoothstep(.42,.25,length(f))*(1.-smoothstep(.004,.012,px))); }        // beads of water
    vec3 R=reflect(-V,M); float nv=clamp(dot(M,V),0.,1.), F=F0+(1.-F0)*pow(1.-nv,5.), occ=mix(.45,1.,smoothstep(.25,.75,ao)); vec3 S=sees(R,sh,k==21||k==7?2.:0.);
    float g=max(dot(R,uSunDir),0.); vec3 sun=uSunCol*sh*(1.-uRain)*(pow(g,1400.)*22.+pow(g,60.)*.10*step(k==0?0.:1.,.5));
    if(k==0){ vec3 H=normalize(V+uSunDir); sun+=fl*uSunCol*sh*pow(max(dot(N,H),0.),26.)*.75; S=mix(S,S*1.15,.5); F=min(F*mix(2.2,1.35,smoothstep(.03,.12,max(c.r,max(c.g,c.b)))),1.); }              // the flakes under the clear coat; a little more mirror than in nature, as in photographs of cars
    if(k==4){ l=l*.4+S*vec3(.86,.87,.90)*occ*.9; F=0.; } else l=l*(1.-F*coat)+S*F*coat*occ; l+=sun*coat*mix(F0*4.,1.,step(.5,F0));
#ifndef LITE
    if(uLampOn>.004&&vP.y<uLampTop){ vec2 uv=tileUV(vP); if(all(greaterThan(uv,vec2(0)))&&all(lessThan(uv,vec2(.9999)))){ ivec2 cc=ivec2(uv*uGrid.xy); vec4 id=texelFetch(uLampGrid,ivec2(cc.x*2,cc.y),0)*255.; for(int j=0;j<4;j++){ int i=int(id[j]+.5); if(i==255) break; vec4 A=texelFetch(uLampData,ivec2(i,0),0),B=texelFetch(uLampData,ivec2(i,1),0); vec3 L=A.xyz-vP; float d=length(L), w=clamp(1.-d*d/(A.w*A.w),0.,1.), q=max(dot(R,L/d),0.); l+=B.rgb*w*w*uLampOn*coat*(pow(q,900.)*5.+pow(q,120.)*.22)*(F+.08)*occ; } } }     // the street lamps as bright points in the lacquer
#endif
  }
  o=vec4(l,1.); }`;

// the glass one looks through: what it mirrors and a dark tint, laid over the seats. o.a: how much of what is behind is left (blend: ONE, SRC_ALPHA)
export const PANE_F = HEAD + LIGHT + SEES + `
void main(){ if(vO.w<.999&&h1(floor(gl_FragCoord.xy))>vO.w) discard; THING(T_CARGLASS) vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(!gl_FrontFacing){ o=vec4(0.,0.,0.,.55); return; } float sh=sunShadow(vP,N); vec3 M=N; float px=length(fwidth(vP));
  if(uRain>.01&&px<.012){ vec2 g=(N.y>.8?vL.xz:vec2(vL.x+vL.z,vL.y))*70.; vec2 ip=floor(g), f=fract(g)-.5; M=normalize(N+vec3(f.x,f.y*.5,-f.x)*1.2*step(h1(ip),.34*uRain)*smoothstep(.42,.25,length(f))*(1.-smoothstep(.004,.012,px))); }
  vec3 R=reflect(-V,M); float nv=clamp(dot(M,V),0.,1.), F=MIRR(.075+.925*pow(1.-nv,5.)), g=max(dot(R,uSunDir),0.); bool tint=vL.x<uBox.w; vec3 S=sees(R,sh,0.)*HUE*BRIGHT*F+uSunCol*sh*(1.-uRain)*pow(g,1400.)*8.;
  float frost=uSnow*.10*(1.-smoothstep(.0,.4,abs(N.y))); float d=length(cameraPosition-vP), fg=1.-exp(-d*uFog); o=vec4(mix(S,mix(hzn(-V),uVoid,.35),fg)+hzn(N)*frost,(tint?.30:.62)*(1.-F)*(1.-fg)*(1.-frost)); }`;

// under and before every car: rgb is added to the picture, the picture itself is multiplied by a: below 1 the shade under the car, above 1 the light of the lamps on the road
// iA place and turn; iC: half length, half width, light, brake. At night the light reaches farther and stays readable from the air; on a wet road the lamps stand in it as long streaks towards the eye
export const SHADE_V = HEAD + `in vec3 position; in vec4 iA, iC; out vec2 vQ; flat out vec4 vF; flat out vec2 vE; out float vD;
void main(){ float c=cos(iA.w), s=sin(iA.w); mat3 R=mat3(c,0,-s,0,1,0,s,0,c); bool lit=iC.z>.01; vec2 q=vec2(mix(-iC.x-(lit?7.5:1.2),iC.x+(lit?mix(17.,24.,uLampOn):1.2),position.x*.5+.5),position.y*(lit?5.2:iC.y+1.2)); vec3 p=R*vec3(q.x,.014,q.y)+iA.xyz;
  vQ=q; vF=iC; vE=((cameraPosition-iA.xyz)*R).xz; vD=length(p-cameraPosition); p.y+=vD*.00045; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;      // vE: the eye as the car sees it
export const SHADE_F = HEAD + `uniform float uFog; in vec2 vQ; flat in vec4 vF; flat in vec2 vE; in float vD; out vec4 o;
float streak(vec2 L){ vec2 q=vQ-L, e=normalize(vE-L); float a=dot(q,e), w=abs(q.x*e.y-q.y*e.x)/(.13+.05*max(a,0.)); return exp(-w*w)*smoothstep(-.1,.5,a)*exp(-max(a,0.)*.42); }
void main(){ vec2 d=abs(vQ)-vF.xy*vec2(.97,.93)+.35; float h=length(max(d,0.))+min(max(d.x,d.y),0.)-.35; float sh=1.-.80*(1.-smoothstep(-.42,.42,h))-.12*(1.-smoothstep(0.,1.1,h)); float on=uCarOn*vF.z, n=uLampOn; vec3 add=vec3(0.); float mul=0.;
  if(on>.01){ float side=smoothstep(5.2,3.6,abs(vQ.y)), m=vQ.x-vF.x; if(m>0.){ float x=m/mix(16.,23.,n), b=0.; for(int i=-1;i<=1;i+=2){ float y=vQ.y-float(i)*vF.y*.68, w=.55+m*.19; b+=smoothstep(w,w*.15,abs(y))*pow(max(1.-x,0.),1.7)*smoothstep(0.,1.6,m); }
      mul=b*on*mix(1.2,1.5,uNight); add=vec3(1.,.90,.74)*b*on*(.022*(1.+uWet)+n*.034*(1.-.35*uWet)*exp(-m*.12)); }
    float t=-vQ.x-vF.x; if(t>-.2){ float r=smoothstep(mix(3.4,6.5,n),0.,length(vec2(max(t,0.),vQ.y*mix(.9,1.5,n))))*smoothstep(-.2,mix(.15,1.3,n),t); add+=vec3(1.,.03,.015)*r*r*on*(.030+.13*vF.w+n*(.062+.07*vF.w))*(1.-.45*uWet*n); }
    if(uWet*n>.01){ float f=max(vE.x-vF.x,0.), b=max(-vE.x-vF.x,0.); vec2 l=vec2(vF.x,vF.y*.70); if(m>0.&&f>0.) add+=vec3(1.,.93,.80)*(streak(l)+streak(l*vec2(1.,-1.)))*side*smoothstep(0.,6.,f)*uWet*n*vF.z*.9; if(t>0.&&b>0.) add+=vec3(1.,.035,.02)*(streak(-l)+streak(l*vec2(-1.,1.)))*side*smoothstep(7.4,4.5,t)*smoothstep(0.,6.,b)*uWet*n*vF.z*(.45+.9*vF.w); } }
  o=vec4(add*exp(-vD*uFog),sh*(1.+mul)); }`;

// the shine round every lamp that looks at the eye, by dusk and night only: a small bright core that never gets smaller than a few points of the picture, so a car is still read from half a kilometre
// iA: the place, size (1 = a head lamp); iC: colour times strength
export const SHINE_V = HEAD + `uniform float uFog; in vec3 position; in vec4 iA, iC; out vec2 vQ; out vec3 vC; void main(){ vec4 v=viewMatrix*vec4(iA.xyz,1.); float d=length(v.xyz), s=iA.w*(.24+.0050*d/projectionMatrix[1][1]*2.36)*(1.+.5*uRain); v.xy+=position.xy*s; v.z+=min(.5,d*.2); vQ=position.xy; vC=iC.rgb*uLampOn*exp(-d*uFog); gl_Position=projectionMatrix*v; }`;
export const SHINE_F = HEAD + `in vec2 vQ; in vec3 vC; out vec4 o; void main(){ float d=length(vQ), h=max(1.-d,0.); o=vec4(vC*(exp(-d*d*22.)*2.+h*h*h*.10*(1.+.6*uRain)),1.); }`;
