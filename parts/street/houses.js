// The houses: one shader for walls, roofs and panes. What a face is made of comes with the vertex (build.py, KIND); 30 and more: a pane, whose frames, room, curtains and reflections are drawn here.
import { HEAD, LIGHT, WINDOW, HAZE } from '../../engine/glsl.js?v=5942df53';
import { SURFACES } from '../../engine/solid.js?v=5942df53';
import { HOME } from './night.js?v=5942df53';

export const HOUSE_V = HEAD + `
in vec3 position; in vec4 aN, aC; in vec2 uv; out vec3 vP; out vec2 vU; flat out vec3 vN; flat out vec4 vC; flat out vec2 vH; flat out int vK;
#ifdef FAR
uniform vec2 uChurch[2]; flat out float vG;
#endif
void main(){ vP=position; vN=aN.xyz/127.; vC=aC; vU=uv/256.; vH=abs(vU); vK=int(aN.w+.5); vec4 v=viewMatrix*vec4(position,1.);
#ifdef FAR
  if(vK>=30) v.xyz*=.9992;      // far away the panes lie on the walls
  vG=min(distance(position.xz,uChurch[0]),distance(position.xz,uChurch[1]))<19.?1.:0.;
#endif
  gl_Position=projectionMatrix*v; }`;

// a pane. p: metres from its middle, h: half its size; D: the look in its frame (along, up, out)
export const PANES = HOME + `
float line(float d, float w, float px){ return clamp((w-d)/px+.5,0.,1.); }
float every(float x, float step, float w, float px){ float t=x/step, d=abs(t-floor(t+.5))*step; return mix(line(d,w,px),2.*w/step,smoothstep(step*.35,step*.9,px)); }
vec3 frameOf(int i){ return i==0?vec3(.018,.018,.020):i==1?vec3(.085,.060,.040):i==2?vec3(.60,.60,.58):i==3?vec3(.16,.165,.17):vec3(.29,.165,.088); }
// what the glass shows of the street opposite: trees and houses up to a wavy line, the sky above it
vec3 across(vec3 R, vec3 P){ float a=atan(R.z,R.x), line=.05+.16*fbm3(vec2(a*5.+P.x*.02,P.z*.02))+.05*fbm3(vec2(a*19.,3.)); vec3 s=skyCol(vec3(R.x,max(R.y,.01),R.z)); vec3 t=mix(vec3(.060,.075,.040),vec3(.15,.14,.13),smoothstep(.45,.6,fbm3(vec2(a*7.,9.))))*(uSunCol*.30+mix(uHorizon,uZenith,.5)*.8); t=mix(t,vec3(.5,.53,.58)*(uSunCol*.3+uZenith),.5*uSnow); return mix(t,s,smoothstep(line-.02,line+.03,R.y))*mix(1.25,1.,uNight); }
vec3 paneOf(int k, vec2 p, vec2 h, vec4 C, vec3 P, vec3 N, float px, out float solid, out vec3 paint){
  vec3 ray=normalize(P-cameraPosition), T=normalize(vec3(N.z,0.,-N.x)); if(k==8){ T=normalize(cross(vec3(0.,1.,0.),N)+1e-4); } vec3 B=cross(N,T); vec3 D=vec3(dot(ray,T),dot(ray,B),dot(ray,N)); float s1=C.a, s2=fract(s1*17.31), s3=fract(s1*43.7), s4=fract(s1*91.3); paint=frameOf(int(C.r*15.+.5));
  float e=min(h.x-abs(p.x),h.y-abs(p.y)), fw=k==5?.03:k==9?0.:.055, m=k==9?0.:line(e,fw,px), w=2.*h.x, n=k==0||k==8?1.:k==1?2.:k==3?(w>1.15?2.:1.):k==2?max(floor(w/1.45+.5),1.):1., near=1.-smoothstep(.05,.16,px);
  if(n>1.5){ float st=w/n, t=(p.x+h.x)/st, d=abs(t-floor(t+.5))*st; m=max(m,line(d,k==1||k==3?.055:.036,px)); }
  if(k==3) m=max(m,line(abs(p.y+h.y-.95),.02,px)*.8); if(k==5) m=max(m,max(every(p.x+h.x+.05,1.5,.028,px),line(abs(p.y-h.y+.75),.02,px))); if(k==6) m=max(m,max(every(p.x+h.x,max(w/max(floor(w/2.3+.5),1.),1.),.035,px),line(abs(p.y-h.y+.9),.03,px))); if(k==9) m=max(every(p.x,1.15,.032,px),line(abs(p.y-2.35),.03,px));
  if(k==4||k==7){ solid=1.; float g=k==4?every(p.x+h.x,.11,.004,px):every(p.y+h.y,.32,.010,px); paint=mix(paint*mix(1.,.86+.28*vn(vec2(p.x*31.,p.y*2.)),near),paint*.35,g); if(k==4){ float slot=line(abs(p.x-h.x*.62),.06,px)*step(abs(p.y),h.y*.72); paint=mix(paint,vec3(.03),slot); return homeLight(s2,.5,.7)*slot*uLampOn*1.2; } return vec3(0); }
  solid=m; if(m>.995) return vec3(0);
  // behind the glass: a room by day dim, some windows with curtains or a blind, in the evening lit rooms of many kinds
  float hall=C.b, sill=k==1?.9:k==0?1.2:.05, sx=min(1.,1.85/h.x), lit=hall>.5?1.:step(fract(s1*7.77+.13),uLit*1.05), on=lit*uLampOn; vec2 q=vec2(p.x*sx,p.y+h.y+sill); vec3 dr=vec3(D.x*sx,D.y,min(D.z,-.02)); vec3 inside=vec3(.42,.38,.33)*(.35+2.6*s4*s4*s4);
  if(px<.09){ vec3 r=room(vec2(q.x,min(q.y,2.94)),dr,s3); if(k==5||hall>.5){ float cy=fract((p.y+h.y)/3.75); r=mix(r,vec3(1.25,1.22,1.12)*(.35+.65*cy),.45); } inside=mix(r*.55,inside,smoothstep(.05,.09,px)); }
  float cur=0., cw=h.x*(.14+.34*s2); if(hall<.5&&k!=5&&k!=8){ if(s4<.62) cur=line(h.x-abs(p.x),cw,px+.02)*(.75+.25*s2); if(s3<.26) cur=max(cur,line(h.y-p.y,h.y*(.3+1.5*s2),px)); } vec3 cloth=mix(vec3(.62,.59,.53),vec3(.40,.38,.36),step(.75,s2))*mix(1.,.74+.36*sin(p.x*41.+2.*sin(p.y*1.3+s1*9.)),near);
  vec3 sky=mix(uHorizon,uZenith,.5)*uAmb.x; float sh=sunShadow(P+N*.35,N), dn=max(dot(N,uSunDir),0.); vec3 day=mix(inside*(sky*.13+uSunCol*dn*sh*.045),cloth*(sky*.34+uSunCol*dn*sh*.42),cur); vec3 lamp=homeLight(s2,s3,s4); if(hall>.5) lamp=mix(vec3(1.,.70,.40),lamp,.25); vec3 eve=lamp*mix(inside*1.25,cloth*.95,cur)*uWinGlow*(hall>.5?.75:.62)*on;
  float nv=max(-dot(ray,N),0.), F=MIRR(.09+.10*fract(s1*57.)+.83*pow(1.-nv,5.)); vec3 R=reflect(ray,normalize(N+T*.006*sin(p.y*2.1+s1*40.)*near+vec3(0,.004*sin(p.x*3.+s2*30.),0)*near)); float down=smoothstep(.0,.25,-ray.y); R.y=mix(R.y,.02+.13*fract(s1*71.),down*step(.40,fract(s1*23.7)));      // seen from above a pane would only mirror the ground; many hang a little askew and show the houses opposite or the pale sky over them
  vec3 V=-ray, seen=across(R,P); seen=mix(seen,vec3(dot(seen,vec3(.3,.6,.1))),.6*down);
  vec3 c=(day+eve)*(1.-F)+seen*F*(1.-.25*uNight)+uSunCol*ggx(N,V,uSunDir,.09,.05)*sh*1.4; solid=m; return c*(1.-m); }
`;
// only its helpers: lines that fade with the distance, the street that glass mirrors
export const LINES = PANES.split('vec3 paneOf')[0];

export const HOUSE_F = HEAD + LIGHT + WINDOW + SURFACES + PANES + HAZE + `
#ifdef FAR
flat in float vG;
// the church is lit from its foot, the tower up to the bells, the spire hardly
vec3 flood(vec3 c, vec3 N, vec3 P){ return vG<.5||uLampOn<.004?vec3(0):c*vec3(.76,.40,.18)*uOwn*uLampOn*(N.y>.2?.10:1.)*(.10+.62*exp(-max(P.y,0.)*.09)+.22*smoothstep(8.,0.,abs(P.y-19.))+.12*step(24.,P.y)); }
#define AIR(c) haze(c,vP)
#else
#define AIR(c) c
#define flood(c,N,P) vec3(0)
#endif
in vec3 vP; in vec2 vU; flat in vec3 vN; flat in vec4 vC; flat in vec2 vH; flat in int vK; out vec4 o;
// stones in two sizes, 20 and 50 cm; each size goes before it is thinner than a point of the screen
float grain(vec2 p, float px, float k){ return 1.+k*((vn(p*2.3)-.5)*.42*(1.-smoothstep(.30,.80,px))+(vn(p*5.7+7.)-.5)*1.05*(1.-smoothstep(.14,.36,px))); }
void main(){ vec3 N=normalize(vN); float px=max(length(dFdx(vP)),length(dFdy(vP))); THING(vK>=30?T_PANE:vK==26?T_SHRUB:vK==17||vK==24||vK==25?T_ROOF:vK==9||vK==23?-1:T_HOUSE) vec2 q=vU; vec3 c=vC.rgb*vC.rgb; float ao=vC.a, near=1.-smoothstep(.02,.12,px);
  if(vK>=30){ float m; vec3 paint; vec3 e=paneOf(vK-30,q,vH,vC,vP,N,px,m,paint)*HUE*BRIGHT; gSnow=N.y>.3?.35:0.; o=vec4(lit(vP,Surf(paint*m,N,mix(.9,.5,m),m*.4,mix(1.,.9,m),0.,e)),1.); o.rgb=AIR(o.rgb); return; }
  q*=SIZE; px*=SIZE; float ground=mix(.80,1.,smoothstep(.05,.9,vP.y)), r=.85, sp=.25, tr=0.; vec3 e=vec3(0);
  if(vK<20){ Surf s=made(vK,c,ao,vP,vec3(q,0.),vec3(0.,0.,1.),N,fract(vC.r*7.3+vC.g*3.1),px); PIC(s.alb,q) DYE(s.alb) GLOSS(s.rough,s.spec) if(vK!=9) s.alb*=mix(ground,1.,step(.5,N.y)); o=vec4(AIR(lit(vP,s)),1.); return; }
  if(vK==20){ c*=.92+.13*fbm3(q*.40+c.r*9.)+.030*(vn(q*31.)-.5)*near; c*=1.-vec3(.10,.115,.135)*smoothstep(.48,.78,fbm3(vec2(q.x*1.7,q.y*.16)+5.)); r=.92; sp=.10; }      // plaster: clouds of a slightly other tone, pale streaks of rain
  else if(vK==21){ float t=q.x/.52, d=abs(t-floor(t+.5))*.52, rib=mix(line(d,.022,px),.085,smoothstep(.2,.45,px)), side=near*line(abs(d-.030),.012,px); c*=.93+.12*h1(vec2(floor(t+.5),3.)); c*=mix(1.,1.45,rib); c*=1.-.35*side; r=.42; sp=.75; }
  else if(vK==22){ float t=q.x/.12, i=floor(t), d=min(fract(t),1.-fract(t))*.12; c*=mix(1.,(.80+.40*h1(vec2(i,floor(q.y/2.9+h1(vec2(i,5.))))))*(1.+.18*(fbm3(vec2(q.x*24.,q.y*1.1+i))-.5)),1.-smoothstep(.04,.16,px)); c*=1.-.62*mix(line(d,.006,px),.10,smoothstep(.05,.12,px)); r=.78; sp=.2; }
  else if(vK==23){ vec2 g=vec2(every(q.x,.172,.0018,px),every(q.y,.172,.0018,px)); float f=max(every(q.x,1.08,.022,px),every(q.y,1.72,.022,px)); c=mix(vec3(.012,.017,.040),vec3(.20,.21,.23),max(g.x,g.y)*.5); c=mix(c,vec3(.30),f); r=.10; sp=1.; }
  else if(vK==24){ float n=fbm3(vP.xz*.7), k=vn(vP.xz*9.); c=mix(c*(.75+.7*n),vec3(.27,.175,.070),smoothstep(.36,.66,fbm3(vP.xz*.33+7.))*.75); c=mix(c,vec3(.17,.085,.045),smoothstep(.58,.74,fbm3(vP.xz*.9+17.))*.4); c*=grain(vP.xz,px,.7)*mix(1.,.7+.6*k,near); c=mix(c,vec3(.21,.15,.06),uFall*.45); r=1.; sp=.05; tr=.2; }
  else if(vK==25){ c*=vec3(.97,.875,.80)*(.80+.34*fbm3(vP.xz*.35))*grain(vP.xz,px,.30); c*=1.-.16*smoothstep(.52,.70,fbm3(vP.xz*.13+3.)); c*=mix(1.,.62+.42*vn(vP.xz*38.)+.34*vn(vP.xz*91.),near); r=.95; sp=.06; }      // gravel: warm grey, darker where water stood
  else if(vK==26){ if(N.y>.5) q=vP.xz; float fine=1.-smoothstep(.006,.030,px); vec3 l=cell(q*19.+N.xz*3.); float n=fbm3(q*1.6+3.); c*=.70+.65*n; c*=mix(1.,.60+.80*vn(q*6.5),near); c*=mix(1.,.50+1.0*l.z*smoothstep(.75,.15,l.x)+.12,fine); float side=step(N.y,.9); N=normalize(N+(1.-.85*uSnow)*(near*.45*(vec3(vn(q*8.),vn(q*7.+3.),vn(q*9.+7.))-.5)+fine*.5*(vec3(l.z,fract(l.z*3.),fract(l.z*7.))-.5))); ao*=mix(.55,1.,smoothstep(.1,.9,vP.y))*mix(.8,1.,n); c=mix(c,vec3(.13,.095,.040)*(.7+.6*n),uFall*.24); c=mix(c,SNOW*.8,.30*uSnow*side*smoothstep(.40,.80,n)*smoothstep(.2,1.,vP.y)); r=.75; sp=.12; tr=.45; ground=1.; }
  PIC(c,q) DYE(c) GLOSS(r,sp) if(N.y<.5) c*=ground; e+=flood(c,N,vP); o=vec4(AIR(lit(vP,Surf(c,N,r,sp,ao,tr,e))),1.); }`;

// railings: clear glass or upright bars, and the light of the shops on the pavement, blended (colour already multiplied by its share)
export const CLEAR_F = HEAD + LIGHT + LINES + `
in vec3 vP; in vec2 vU; flat in vec3 vN; flat in vec4 vC; flat in int vK; out vec4 o;
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; float px=max(length(dFdx(vP)),length(dFdy(vP)));
  if(vK==2){ if(uLampOn<.004) discard; float w=vC.r*16., y=vU.y, a=smoothstep(0.,1.3,w-abs(vU.x))*exp(-y*.62)*(1.-smoothstep(2.4,4.1,y)); o=vec4(vec3(1.,.70,.40)*a*uLampOn*.17*(uWinGlow/1.9),0.); return; }      // the light of a shop on the pavement
  if(vK==1){ float a=every(vU.x,.11,.008,px); a=max(a,line(abs(vU.y-.08),.012,px)); if(a<.01) discard; vec3 c=lit(vP,Surf(vec3(.022),N,.5,.4,1.,0.,vec3(0))); o=vec4(c*a,a); return; }
  float F=.06+.80*pow(1.-max(dot(N,V),0.),5.), edge=every(vU.x,1.4,.006,px); vec3 c=across(reflect(-V,N),vP)*F+uSunCol*ggx(N,V,uSunDir,.08,.05)*sunShadow(vP,N)*.8; vec3 tint=lit(vP,Surf(vec3(.42,.52,.50),N,.9,0.,1.,.6,vec3(0)))*.07; o=vec4(c+tint+vec3(.2)*edge*uHorizon*.3,min(F+.10+edge*.4,1.)); }`;
