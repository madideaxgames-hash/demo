// The built things of the yard (yard.py): floors, planters, benches, steps, the deck, the pool, railings. One material paints them all, the vertex says with what.
import { HEAD, LIGHT, WATER } from '../../engine/glsl.js?v=d5f84a43';
import { SURFACES, DEPTH } from '../../engine/solid.js?v=d5f84a43';

// models stand in the frame of the site: x = u, z = v; uSite: cos, sin of its turn
const V = HEAD + `uniform vec2 uSite; in vec3 position; in vec4 aN, aC; out vec3 vP, vN, vL, vM; out vec4 vC; flat out int vK;
#ifdef UV
in vec2 uv; out vec2 vU;
#endif
void main(){ vL=position; vM=aN.xyz/127.; vP=vec3(position.x*uSite.x-position.z*uSite.y,position.y,position.x*uSite.y+position.z*uSite.x); vN=vec3(vM.x*uSite.x-vM.z*uSite.y,vM.y,vM.x*uSite.y+vM.z*uSite.x); vC=vec4(aC.rgb*aC.rgb,aC.a); vK=int(aN.w+.5);
#ifdef UV
  vU=uv;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;

// floors, kinds 40..50 of shapes.py. q: metres on the surface, px: size of a pixel in metres. rough, spec, hard: 1 stone, 0 plants
const FLOOR = `uniform sampler2D uYard, uLeaf; uniform vec4 uView[4], uTiles[2], uGreen[4];
vec3 soft(vec3 L){ int i=L.y>3.?2:0; vec2 q=(L.xz-uView[i].xy)/uView[i].zw; return texture(uYard,vec2(clamp(q.x,.001,.999),uView[i+1].x+clamp(q.y,.002,.998)*uView[i+1].y)).rgb; }
// a joint of w metres; it stays as dark on the average when it is thinner than a pixel
float joint(vec2 d, float w, float px){ float a=max(w,px*1.1); return (1.-smoothstep(a*.35,a*.65,min(d.x,d.y)))*min(w/a*1.25,1.); }
vec4 leaves(int t, vec2 q, float size){ vec2 u=q/size, dx=dFdx(u), dy=dFdy(u); u=abs(mod(u,2.)-1.)*.94+.03; vec4 T=uTiles[t]; vec2 s=vec2(.125,.25); return textureGrad(uLeaf,(T.xy+vec2(u.x,1.-u.y))*s,dx*s*.94,dy*s*.94); }
vec3 paved(int k, vec3 c, vec2 q, float px, inout float r, inout float sp, out float hard){
  hard=1.; float fine=1.-smoothstep(.002,.012,px), mid=1.-smoothstep(.02,.10,px);
  if(k==40){ // large pale slabs in rows, every row its own length
    float row=floor(q.y/.6), l=mix(.9,1.5,h1(vec2(row,3.))), x=q.x/l+h1(vec2(row,7.)); vec2 i=vec2(floor(x),row), f=vec2(fract(x)*l,fract(q.y/.6)*.6), e=min(f,vec2(l,.6)-f); float id=h1(i);
    c*=mix(.885+.20*id,.985,smoothstep(.25,.9,px)); c*=mix(vec3(1),vec3(1.03,1.,.95),h1(i+5.)*mid); c*=.94+.12*fbm3(q*vec2(1.1,2.2)+id*9.); c*=1.+(.10*(vn(q*85.)-.5)+.09*(vn(q*31.)-.5))*fine; c*=1.-.09*smoothstep(.72,.80,vn(q*46.))*fine; c*=1.-.50*joint(e,.007,px); r=.70; sp=.30; }
  else if(k==41){ // small dark setts laid in arcs of a herringbone: two directions in squares of 40 cm
    vec2 b=floor(q/.4); vec2 p=mod(b.x+b.y,2.)<.5?q:q.yx; vec2 t=p/vec2(.2,.1), i=floor(t), f=(fract(t))*vec2(.2,.1), e=min(f,vec2(.2,.1)-f); float id=mix(h1(i+b*.37),.5,smoothstep(.04,.2,px)); c*=(.78+.44*id)*(.92+.14*fbm3(q*.6)); c*=1.-.55*joint(e,.009,px); r=.66; sp=.35; }
  else if(k==42){ hard=0.; vec4 t=leaves(0,q,.42); float g=smoothstep(.20,.42,fbm3(q*.9)+.10*(vn(q*5.)-.5)); vec3 l=mix(uGreen[0].rgb,uGreen[1].rgb,t.g)*pow(max(t.r*2.,.02),1.25), s=vec3(.060,.040,.026)*(.6+.8*vn(q*38.)*fine+.4*(1.-fine)); if(uFall>.002) l=mix(l,mix(vec3(.15,.12,.03),vec3(.24,.13,.04),t.g)*(t.r*2.),uFall*.55); if(uSnow>.002) l=mix(l,l*vec3(.8,.72,.6),uSnow); c=mix(s,l,g); r=.95; sp=.06; }
  else if(k==43){ hard=0.; float n=fbm3(q*.8), h=vn(q*vec2(60.,60.)), w=vn(q*vec2(17.,17.)); c=mix(uGreen[2].rgb,uGreen[3].rgb,.30+.45*n+.16*(w-.5)*mid)*(1.+.55*(h-.5)*fine)*(.95+.08*sin(q.x*6.2832/1.1)*mid); if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.6,1.25,.42),.42*uFall); r=1.; sp=.03; }
  else if(k==44||k==45){ vec2 p=k==44?q.yx:q; float b=p.x/.138, i=floor(b), f=fract(b)*.138, l=p.y/2.7+h1(vec2(i,2.)); vec2 e=vec2(min(f,.138-f),fract(l)*2.7); e.y=min(e.y,2.7-e.y); float id=h1(vec2(i,floor(l))); c*=mix(.80+.40*id,1.,smoothstep(.10,.5,px)); c*=1.+(.34*(fbm3(vec2(p.x*42.+id*31.,p.y*1.6))-.45)+.10*(vn(vec2(p.x*190.,p.y*6.))-.5)*fine)*mid; c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.12,1.02,.92),.18*fbm3(p*.7)); c*=1.-.80*joint(e,.008,px); r=.60; sp=.32; }
  else if(k==46){ hard=.4; vec3 e=cell(q*vec2(30.,52.)); c*=mix(1.,.55+.9*e.z,mid)*mix(1.,smoothstep(.0,.25,e.y-e.x)*.5+.6,fine)*(.85+.3*fbm3(q*1.3)); r=1.; sp=.03; }
  else if(k==48){ // planks of travertine, their layers run along them
    float row=floor(q.y/.45), l=1.35, x=q.x/l+h1(vec2(row,4.)); vec2 i=vec2(floor(x),row), f=vec2(fract(x)*l,fract(q.y/.45)*.45), e=min(f,vec2(l,.45)-f); float id=h1(i); c*=mix(.86+.24*id,.98,smoothstep(.25,.9,px))*mix(vec3(1),vec3(1.04,1.,.93),h1(i+2.)*mid); vec2 w=vec2(q.x*.8,q.y*17.+1.6*fbm3(q*vec2(.9,2.))+id*13.); c*=.90+.20*fbm3(w)*mid+.10*(1.-mid); c*=1.-.28*smoothstep(.70,.80,vn(vec2(q.x*14.,q.y*70.)))*fine; c*=1.-.45*joint(e,.006,px); r=.62; sp=.34; }
  else if(k>50){ float al=k==51?vL.x:k==52?vL.z:vL.y; vec2 w=k==51?vL.zy:k==52?vL.xy:vL.xz; float id=h1(floor(w*7.)+.5); c*=.88+.20*id+(.42*(fbm3(vec2((w.x+w.y)*34.+id*17.,al*1.5))-.45)+.12*(vn(vec2((w.x-w.y)*170.,al*7.))-.5)*fine)*mid; r=.62; sp=.32; hard=.6; }
  else if(k==49){ c*=.92+.12*vn(q*9.); r=.7; }
  else if(k==50){ vec3 e=cell(q*34.); c*=mix(1.,.6+.7*e.z,mid); r=.95; }
  else { c*=(.95+.09*fbm3(q*1.3))*(1.+(.13*(vn(q*70.)-.5)+.08*(vn(q*24.)-.5))*fine); c*=1.-.10*smoothstep(.74,.82,vn(q*52.))*fine; float x=fract(q.x/1.5)*1.5; c*=1.-.40*joint(vec2(min(x,1.5-x),9.),.005,px); r=.68; sp=.30; }
  return c; }`;

const F = HEAD + LIGHT + SURFACES + `in vec3 vP, vN, vL, vM; in vec4 vC; flat in int vK; out vec4 o;` + FLOOR + `
void main(){ THING(vK==9?-1:vK<40?T_PLANTER:vK==42?T_SHRUB:vK==43?T_LAWN:vK==44||vK==45||vK>50?T_BOARDS:vK==46||vK==50?T_GRAVEL:T_YARD) vec3 V=normalize(cameraPosition-vP), N=normalize(vN), M=normalize(vM); if(dot(N,V)<0.&&vK<40){ N=-N; M=-M; } vec3 a=abs(M); vec2 q=a.y>.6?vL.xz:a.x>a.z?vL.zy:vL.xy; vec2 dq=fwidth(q); float px=max(length(dFdx(vP)),length(dFdy(vP))), up=smoothstep(.6,.9,N.y), hard=1.;
  vec3 s=soft(vL+M*.14*(1.-up)), c=vC.rgb; float ao=vC.a*mix(mix(1.,s.r,.35),s.r,up); Surf S;
  if(vK<40){ S=made(vK,c,ao,vP,vL*SIZE,M,N,.37,px*SIZE); DYE(S.alb) GLOSS(S.rough,S.spec) if(vK==9){ S.emi*=.62; S.alb*=.6; } }
  else { float r=.7, sp=.3; c=paved(vK,c,q*SIZE,(max(dq.x,dq.y)*.75+.25*px)*SIZE,r,sp,hard); PIC(c,a.y>.6?FLOOR(q):q) DYE(c) GLOSS(r,sp) S=Surf(c,N,r,sp,ao,0.,vec3(0)); }
  if(uLampOn>.002&&vK!=9){ float g=s.b*s.b; S.emi+=S.alb*vec3(1.,.56,.24)*uOwn*g*uLampOn*mix(1.5*exp(-max(vL.y-(vL.y>3.?6.:.12),0.)*1.4),3.1,up); }
  bool roof=vL.y>3.; float px2=max(px,.001);
  if(vK>=40&&up>.5){ if(!roof) s.g*=mix(1.,.25,smoothstep(-16.4,-14.,vL.z+1.8*(fbm3(vL.xz*.7)-.5)));      // where the pavement of the town begins nobody has swept so well
    if(uFall>.002) S.alb=litter(S.alb,vP.xz,vK==42?.55:vK==43?.42:clamp((1.-s.g)*.30+(1.-s.r)*1.1+.05,0.,.9),px2); gSnow=hard<.5?1.05:mix(.92,.13,s.g)+.9*(1.-s.r)*.5; if(vK==41) gSnow=.14; gSnow+=.26*uPile*(1.-min(gSnow,1.)); S.alb*=mix(1.,.80,uSnow*hard*.7); }
  else if(vK==9) gSnow=0.;
  else gSnow=.95;
  vec3 l=lit(vP,S);
#ifndef MIRROR
  if(uWet>.004&&vK>=40&&up>.5){ float n=fbm3(vP.xz*.21+3.)+.15*(vn(vP.xz*2.1)-.5)+.10*(1.-s.r); if(!roof){ if(uReflOn>.5) l=wetMirror(l,vP,smoothstep(.60,.645,n)*uWet*hard*(vK==44||vK==45?0.:1.),uWet*mix(.06,.85,hard),px); } else { vec3 W=vec3(vn(vP.xz*3.)-.5,0.,vn(vP.xz*3.+5.)-.5)*.03; vec3 R=reflect(-V,normalize(vec3(0,1,0)+W)); float f=.03+.9*pow(1.-max(V.y,0.),5.), pud=smoothstep(.56,.62,n); l=mix(l,skyCol(R),clamp(f*uWet*hard*mix(.55,1.1,pud),0.,.8)); } }
#endif
  o=vec4(l,1.); }`;

// kind 0: the pool, 1: a thin film of water over dark stone with rings
const WATER_F = HEAD + LIGHT + WATER + `uniform vec2 uSite; uniform vec4 uPoolAt; in vec3 vP, vN, vL, vM; in vec4 vC; flat in int vK; out vec4 o;
void main(){ THING(T_POOL) vec3 V=normalize(cameraPosition-vP); float px=max(length(dFdx(vP)),length(dFdy(vP))); vec3 w; vec4 ax=vec4(uSite,-uSite.y,uSite.x);
  if(vK==0) w=pool(vL.xz-uPoolAt.xy,uPoolAt.zw,vP,ax);
  else { vec2 g=.012*vec2(cos(vL.x*3.1+vL.z*1.7+uTime*1.1),cos(vL.z*3.7-vL.x*1.9+uTime*1.3))+.022*(vec2(vn(vL.xz*4.+vec2(uTime*.7,0.)),vn(vL.xz*4.+vec2(9.,-uTime*.6)))-.5)*(1.-smoothstep(.02,.15,px))+drops(vP.xz,px)*.6;
    for(int i=0;i<3;i++){ vec2 d=vL.xz-vec2(-60.6+2.4*float(i),-17.25); float r=length(d); g+=d/max(r,.05)*sin(r*26.-uTime*7.)*.10*exp(-r*2.6)*(1.-uSnow)*(1.-smoothstep(.02,.10,px)); }
    vec3 N=normalize(vec3(-g.x,1.,-g.y)), R=reflect(-V,N); R.y=abs(R.y); vec3 m=skyCol(R); if(uReflOn>.5&&uRain<2.){ vec4 u=uReflMat*vec4(vP+R*26.,1.); vec2 e=u.xy/u.w; if(u.w>0.&&all(greaterThan(e,vec2(.003)))&&all(lessThan(e,vec2(.997)))) m=min(textureLod(uRefl,e,0.).rgb,vec3(30.)); }
    float f=.045+.955*pow(1.-max(dot(N,V),0.),5.); vec3 b=lit(vP,Surf(vec3(.050,.055,.055)*(.8+.4*vn(vL.xz*7.)),vec3(0,1,0),.5,.0,1.,0.,vec3(0))); w=mix(b,m,clamp(f*1.7,0.,.95)); }
  DYE(w)
  if(uSnow>.002){ float n=fbm(vP.xz*.6+3.), k=smoothstep(.38,.52,n); vec3 ice=mix(vec3(.20,.33,.38),SNOW,k); gSnow=0.; w=mix(w,lit(vP,Surf(ice,vec3(0,1,0),.4,.3,1.,0.,vec3(.30,.60,.75)*uLampOn*.35*(1.-k)*(vK==0?1.:0.))),smoothstep(.25,.7,uSnow)); }
  o=vec4(w,1.); }`;

// kind 0: thin cables, 1: glass. Both are only a coverage, so nothing flickers far away
const PANE_F = HEAD + LIGHT + `in vec3 vP, vN, vL, vM; in vec4 vC; flat in int vK; in vec2 vU; out vec4 o;
void main(){ vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; gSnow=0.;
  THING(vK==0?T_FRAME:T_RAIL) if(vK==0){ float s=.112, y=vU.y/s, w=fwidth(vU.y), r=.0036, d=abs(fract(y)-.5)*s, R=max(r,w*.55), a=(1.-smoothstep(R*.6,R*1.25,d))*r/R*1.15; a=mix(a,2.*r/s*1.2,smoothstep(s*.25,s*.6,w)); if(a<.01) discard; vec3 c=vec3(.34,.32,.30); DYE(c) o=vec4(lit(vP,Surf(c,N,.5,.6,1.,0.,vec3(0))),a); return; }
  vec3 R=reflect(-V,N); float f=MIRR(.05+.95*pow(1.-max(dot(N,V),0.),5.)); vec3 c=skyCol(R)*HUE*BRIGHT; if(uLampOn>.002) c+=lampLight(vP,N,V,Surf(vec3(.05),N,.2,.6,1.,.6,vec3(0))); o=vec4(mix(c,vec3(.10,.14,.13)*c,.15),clamp(f*.9+.06,0.,.9)); }`;

export async function makeYard(core, picture, tiles, KINDS) {
  const { T, mk, lite, add, main, refl, ground, shSt, site } = core, v = x => ({ value: x }), pack = await core.load('green_yard'), k4 = (n, i) => new T.Vector4(...KINDS.find(k => k.name === n).v[i]);
  const tex = await core.texture('green_yard.webp', { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping, minFilter: T.LinearMipmapLinearFilter, anisotropy: lite ? 1 : 4 });
  const u = { uSite: v(new T.Vector2(Math.cos(-site.yaw), Math.sin(-site.yaw))), uYard: v(tex), uLeaf: v(picture), uView: v(pack.picture.flatMap(p => [new T.Vector4(...p.at, ...p.size), new T.Vector4(...p.row, 0, 0)])), uTiles: v(['cover', 'mass'].map(n => new T.Vector4(tiles[n][0], tiles[n][1], 0, 0))), uGreen: v([k4('cover', 0), k4('cover', 1), k4('lawn', 0), k4('lawn', 1)]), uPoolAt: v(new T.Vector4(...pack.pool.at, ...pack.pool.half)) };
  const two = { side: T.DoubleSide }, solid = mk(V, F, u, two), back = core.def({ MIRROR: 1 }, mk(V, F, u, two)), depth = mk(V, DEPTH, u, two), wet = mk(V, WATER_F, u), pane = core.def({ UV: 1 }, mk(V, PANE_F, u, { ...two, transparent: true, depthWrite: false }));
  const g = Object.fromEntries(['floor', 'fine', 'coarse', 'water', 'pane'].map(n => [n, pack.geo(n)]));
  add(g.floor, solid, main, 1); add(g.fine, solid, main, 0); add(g.floor, back, ground, 1); add(g.coarse, back, [refl, ground]); add(g.coarse, depth, shSt); add(g.water, wet, [main], 1); add(g.pane, pane, main, 6);
  const rows = (n, k) => { const a = pack.arr(n), r = []; for (let i = 0; i < a.length; i += k) r.push(Array.from(a.subarray(i, i + k))); return r; }, W = (x, y, z) => { const p = site.world(x, z); return [p[0], y, p[1]]; };
  return { pack, u, rows, world: W, plants: Object.fromEntries(pack.plants.map(n => [n, rows('pl.' + n, 8)])), trees: rows('trees', 8), lights: rows('lights', 9).map(([x, y, z, r, a, b, c, cone, glow]) => ({ p: W(x, y, z), r, c: [a, b, c], cone, glow })), parking: rows('parking', 3).map(([x, z, yaw]) => [...site.world(x, z), yaw + site.yaw]),
    paths: pack.paths.map(p => ({ p: p.p.map(q => site.world(...q)), y: p.y, n: p.n })), seats: pack.seats.map(s => ({ p: W(...s.p), yaw: s.yaw + site.yaw, kind: s.kind })) };
}
