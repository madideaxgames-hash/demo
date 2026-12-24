// The shops on the ground floors: their windows and boards. One mesh for the whole district (street.py, "shops") with a shader of its own: inside the shader of the houses it made every wall slower.
import { HEAD, LIGHT, HAZE } from '../../engine/glsl.js?v=aa56b5fa';
import { LINES } from './houses.js?v=aa56b5fa';

// Scenery one behind another, as on a stage. The pictures come from goods.js; GOODS: points across a sheet of 4 m
const STAGE = `
#define DAY vec3(.72,.65,.55)      // the lamps in the shops by day
#define EVE vec3(1.05,.78,.49)      // and in the evening
uniform mediump sampler2DArray uGoods;
vec4 sheet(vec2 q, float k, float low, float px){ float y=clamp(q.y*.5,.0,1.); vec4 c=textureLod(uGoods,vec3(q.x*.25,(1.-y+low)*.5,k*2.+1.),log2(max(px*GOODS*.25,.5))); c.rgb*=c.rgb/max(c.a,.004); return c*step(q.y,1.985); }
// p: metres from the middle of the shop and over its floor, D: the look in the frame of the window, W: half the width, H: height; gap: where the door is, nothing stands behind it; far: metres to the camera. a: how much of it is a lamp
vec4 shopOf(vec2 p, vec3 D, float W, float H, float kind, float seed, float gap, float px, float far){
  vec3 d=vec3(D.xy,min(D.z,-.03)), o=vec3(p,-.02), iv=1./(d+vec3(1e-5)), t=max((vec3(-W,0.,-5.)-o)*iv,(vec3(W,H,0.)-o)*iv); float k=min(min(t.x,t.y),t.z), wide=px*(1.+k/far), shift=seed*4.; vec3 q=o+d*k, c; float lamp=0.;
  if(k==t.y){ if(d.y>0.){ vec2 g=(fract(q.xz/vec2(1.3,1.25))-.5)*vec2(1.3,1.25); lamp=clamp((.085-length(g))/wide+.5,0.,1.)*min(1.,.03/(wide*wide)); c=vec3(.52,.50,.47); }
    else { float n=fract(seed*5.3), b=q.x/(n<.5?.18:.9), m=1.-smoothstep(.04,.25,wide); c=(n<.5?vec3(.30,.185,.105):vec3(.40,.375,.335))*(.88+.24*mix(.5,h1(vec2(floor(b),floor(q.z/(n<.5?2.1:.9)))),m)); c*=1.-.55*exp(-abs(q.z+2.3)*3.)-.35*exp(-abs(q.z+.55)*4.); } }
  else { float a=k==t.z?q.x:q.z*sign(d.x)+W; c=textureLod(uGoods,vec3((a+shift)*.25,1.-min(q.y/3.,.995),kind*2.),log2(max(wide*GOODS*.25,.5))).rgb; c*=c*(k==t.z?1.:.72)*mix(1.,.55,smoothstep(2.6,3.9,q.y)); }
  c*=mix(.60,1.12,smoothstep(0.,2.6,q.y))*(.86+.28*pow(.5+.5*cos((k==t.x?q.z:q.x)*5.03),2.))*mix(1.,.80,smoothstep(-1.5,-5.,q.z));
#ifndef LITE
  { float s=3.5/-d.z; vec3 e=o+d*s; if(s<k&&abs(e.x)<W-.3){ vec4 m=sheet(vec2(e.x+shift*1.7+1.3,e.y),kind,0.,px*(1.+s/far)); c=c*(1.-m.a)+m.rgb*.74; lamp*=1.-m.a; } }
#endif
  { float s=2.1/-d.z; vec3 e=o+d*s; if(s<k&&abs(e.x)<W-.2){ vec4 m=sheet(vec2(e.x+shift,e.y),kind,0.,px*(1.+s/far)); c=c*(1.-m.a)+m.rgb*.92; lamp*=1.-m.a; } }
  { float s=.50/-d.z; vec3 e=o+d*s; if(s<k&&abs(e.x)<W&&abs(e.x-gap)>1.05){ vec4 m=sheet(vec2(e.x+shift*.6,e.y),kind,1.,px*(1.+s/far)); c=c*(1.-m.a)+m.rgb*1.08; lamp*=1.-m.a; } }
  return vec4(c,lamp); }
// the board over the window: letters that glow in the evening, dark ones with a halo on a pale board. q: metres from its middle, h: half its size
vec3 signOf(int w, bool icon, vec2 q, vec2 h, vec3 board, float px, out vec3 e){
  float s=icon?.25/(2.*h.x):.125/(2.*h.y), l=log2(max(px*GOODS*s,.02)); vec2 g=icon?vec2(float(w&3)+.5,float(w>>2)+.5)*.25:vec2(.5,(float(w)+.5)*.125); vec2 t=g+vec2(q.x,-q.y)*s; float on=step(abs(t.x-.5),.5), z=icon?17.:16.;
  float a=textureLod(uGoods,vec3(t,z),l).a*on, soft=clamp(px*GOODS*s*.8,.10,.5); a=mix(a,smoothstep(.5-soft,.5+soft,a),step(l,.6)); float halo=max(textureLod(uGoods,vec3(t,z),max(l,3.2)).a*on-a*.5,0.); bool pale=dot(board,vec3(1))>1.; vec3 warm=vec3(1.,.74,.46);
  e=uLampOn*warm*(pale?board*(.40+halo*1.1)*(1.-a):vec3(a*1.55)+(board+.05)*halo*1.5); return mix(board,pale?vec3(.035,.032,.030):vec3(.80,.77,.70),a); }
`;

export const SHOP_F = HEAD + LIGHT + LINES + STAGE + HAZE + `
in vec3 vP; in vec2 vU; flat in vec3 vN; flat in vec4 vC; flat in vec2 vH; flat in int vK; out vec4 o;
void main(){ THING(T_SHOP) vec3 N=normalize(vN), ray=vP-cameraPosition, c=vC.rgb*vC.rgb, e=vec3(0); float dist=length(ray), px=max(length(dFdx(vP)),length(dFdy(vP))), solid=1., r=.55, sp=.35; ray/=dist;
  if(vK>=40){ c=signOf(vK&7,vK>=48,vU,vH,c,px,e); c*=HUE*BRIGHT; e*=HUE*BRIGHT; }
  else if(vK>=30){      // a window. build.py, pane: frame and half the width of the shop, where in it this pane is, what is sold, the tone (odd: with a door)
    vec2 p=vU, h=vH; int code=int(vC.r*255.+.5), tone=int(vC.a*255.+.5); float near=1.-smoothstep(.05,.16,px), w=2.*h.x, off=vC.g*25.5-12.7, x=abs(p.x), y=vP.y-.16; bool door=(tone&1)==1; vec3 T=normalize(vec3(N.z,0.,-N.x)); c=frameOf(code%5)*mix(1.,.62,near);
    float m=max(line(min(h.x-x,h.y-abs(p.y)),.055,px),max(every(p.x+h.x,max(w/max(floor(w/2.3+.5),1.),1.),.035,px),line(abs(p.y-h.y+.9),.03,px))); if(door){ m=max(m,step(y,2.42)*max(max(line(abs(x-.98),.035,px),line(x,.030,px)),step(x,1.)*max(line(abs(y-2.40),.035,px),line(y,.12,px)))); m=max(m,line(abs(x-.10),.012,px)*step(abs(y-1.12),.30)*near); }
    solid=m; if(m<.995){ float nl=dot(N,uSunDir), sh=nl>0.?sunShadow(vP+N*.35,N):0., F=.045+.80*pow(1.-max(-dot(ray,N),0.),5.); vec4 s=shopOf(vec2(p.x+off,y),vec3(dot(ray,T),ray.y,dot(ray,N)),float(code/5)*.25,vP.y-p.y+h.y+.05,vC.b*255.-100.,float(tone/2)/127.,door?off:99.,px,dist);
      vec3 in_=s.rgb*(mix(uHorizon,uZenith,.5)*uAmb.x*.10+uSunCol*max(nl,0.)*sh*.03+mix(DAY,EVE*uWinGlow*.53,uLampOn))+s.a*vec3(1.,.86,.66)*mix(2.2,3.6,uLampOn); vec3 R=reflect(ray,normalize(N+T*.006*sin(p.y*2.1+float(tone))*near));
      e=(in_*(1.-F)+across(R,vP)*F+uSunCol*ggx(N,-ray,uSunDir,.09,.05)*sh*1.4)*(1.-m)*HUE*BRIGHT; } r=.5; sp=.4; c*=m; }
  if(solid>.004) c=lit(vP,Surf(c,N,r,sp,1.,0.,e)); else { float f=1.-exp(-dist*uFog*exp(-max(vP.y,0.)*.012)); c=mix(e,mix(hzn(ray),uVoid,.35),f); }      // clear glass needs no light of its own
  o=vec4(haze(c,vP),1.); }`;
