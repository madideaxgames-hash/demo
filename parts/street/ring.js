// The surroundings, drawn as cheaply as they can be: ground, streets, houses as boxes with roofs, wooded hills to the horizon, the lamps as spots of light.
import { HEAD, LIGHT, WINDOW } from '../../engine/glsl.js?v=ba7ae564';
import { TURF, SITE, WATER_F } from './look.js?v=ba7ae564';
import { HOUSE_V, HOUSE_F, HAZE } from './houses.js?v=ba7ae564';
import { under } from './index.js?v=ba7ae564';
const v = x => ({ value: x });

const LAND_V = HEAD + `in vec3 position; in vec4 aN, aC; uniform float uLift; out vec3 vP; flat out int vK; out vec2 vT; void main(){ vP=position; vK=int(aN.w+.5); vT=aC.ra; vec4 v=viewMatrix*vec4(position,1.); v.xyz*=1.-uLift; gl_Position=projectionMatrix*v; }`;
const LAND_F = HEAD + LIGHT + SITE + TURF + HAZE + `
uniform sampler2D uCover; in vec3 vP; flat in int vK; out vec4 o;
void main(){ vec2 q=siteUV(vP); float px=max(length(dFdx(q)),length(dFdy(q))), r=1., sp=.05, tr=.3; vec4 m=texture(uCover,vP.xz/2048.+.5); vec3 c;
  if(vK==6){ c=turf(q,max(px,.05),vec3(1)); vec3 e=cell(q/17.), f=cell(q/62.+.22*vn(q*.021)); float open=(1.-smoothstep(.0,.5,m.g))*(1.-m.r), a=f.z*6.28, w=dot(q,vec2(cos(a),sin(a))), id=fract(f.z*13.7);      // small gardens round the houses, fields with hedges between them further out
    vec3 crop=id<.34?vec3(.135,.165,.045):id<.58?vec3(.255,.225,.095):id<.80?vec3(.105,.150,.036):vec3(.185,.195,.060); crop*=1.+.13*sin(w*1.9)*(1.-smoothstep(.25,1.1,px)); c=mix(c,crop*(.86+.28*fbm3(q*.05)),.78*open); float hedge=smoothstep(.055+px*.004,.030,f.y-f.x)*open; c=mix(c,vec3(.034,.056,.016)*(.7+.6*vn(q*.6)),hedge*.9);
    c*=mix(1.,.78+.42*e.z,m.g*.7); c=mix(c,vec3(.040,.060,.018),smoothstep(.05,.025,e.y-e.x)*m.g*.8*(1.-smoothstep(.5,1.5,px))); c=mix(c,vec3(.034,.050,.016),m.r*.85); c*=1.-.25*m.g*smoothstep(.2,.0,abs(m.b-.4));
    if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.9,1.25,.34),(.35+.4*m.r)*uFall); }
  else { tr=0.; float n=fbm3(q*.11); c=vK==0?mix(vec3(.070,.071,.074),vec3(.092,.091,.090),n):vK==1?vec3(.60):vK==5?vec3(.225,.078,.050):vK==7?mix(vec3(.05,.08,.024),vec3(.10,.13,.05),n):vec3(.375,.355,.325)*(.9+.15*n); r=.86; sp=.25; c*=1.-.25*m.r; }
  gSnow=vK==6?1.05:vK==0||vK==1?.40:.55; vec3 l=lit(vP,Surf(c,vec3(0,1,0),r,sp,1.,tr,vec3(0)));
  if(uWet>.004&&vK!=6&&vK!=7&&uReflOn>.5){ vec3 V=normalize(cameraPosition-vP); l=mix(l,mirror(vP,vec2(0),2.5),clamp((.10+.75*pow(1.-max(V.y,0.),4.))*uWet,0.,.65)); }
  o=vec4(haze(l,vP),1.); }`;

// a house: walls with rows of windows, a pitched or a flat roof
const BOX_V = HEAD + `
in vec3 position; in float aW; in vec4 iA, iS, iC; out vec3 vP; flat out vec3 vN; out vec2 vU; flat out vec4 vC; flat out vec4 vD;      // position: x, height 0..1 (2: the ridge), z; aW: 0 wall front and back, 1 wall at the ends, 2 roof
void main(){ float c=cos(iA.z), s=sin(iA.z), up=max(position.y-1.,0.); vec3 p=vec3(position.x*iS.x,(position.y-up)*iS.z+up*iS.w,position.z*iS.y), n=vec3(0.,1.,0.); vec2 u=p.xz; vec4 w=vec4(iS.w,iS.y,iC.w,2.);
  if(aW<.5){ n=vec3(0.,0.,position.z*2.); u=vec2(p.x+iS.x*.5,p.y); w=vec4(iS.x,iS.z,iC.w,0.); } else if(aW<1.5){ n=vec3(position.x*2.,0.,0.); u=vec2(p.z+iS.y*.5,p.y); w=vec4(iS.y,iS.z,iC.w,1.); } else { p.x+=position.x*.5; p.z+=position.z*.7; p.y+=.12-abs(position.z)*1.4*iS.w/iS.y; }
  vP=vec3(iA.x+c*p.x+s*p.z,iA.w+p.y,iA.y-s*p.x+c*p.z); vN=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x); vU=u; vC=vec4(iC.xyz*iC.xyz,iC.w); vD=w; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const BOX_F = HEAD + LIGHT + WINDOW + HAZE + `
in vec3 vP; flat in vec3 vN; in vec2 vU; flat in vec4 vC, vD; out vec4 o;
void main(){ vec3 N=vN, c=vC.rgb, e=vec3(0); float seed=vC.a, r=.85, sp=.2;
  if(vD.w>1.5){ if(vD.x>.05){ N=normalize(cross(dFdx(vP),dFdy(vP))); if(N.y<0.) N=-N; c=mix(vec3(.045,.048,.055),mix(vec3(.10,.09,.085),vec3(.17,.10,.075),step(.8,seed)),step(.5,seed)); r=.6; sp=.5; float solar=step(.55,fract(seed*7.7))*step(abs(vU.x-fract(seed*13.)*3.),2.6)*step(.8,vU.y)*step(vU.y,vD.y*.36); c=mix(c,vec3(.020,.028,.055),solar); } else c=seed<.55?vec3(.10,.12,.045)*(.7+.6*vn(vP.xz*.7)):vec3(.36,.35,.33); }
  else { float n=max(floor(vD.x/3.1+.5),1.), b=vD.x/n; vec2 g=vec2(vU.x/b,(vU.y-.25)/3.12), id=floor(g), f=fract(g), w=fwidth(g); float ha=vD.w>.5?.17:.30+.10*fract(seed*5.), in_=step(vU.y,vD.y-.5); vec2 a=smoothstep(vec2(ha,.30)+w*.5,vec2(ha,.30)-w*.5-.001,abs(f-vec2(.5,.50))); float m=mix(a.x*a.y,ha*2.*.6,smoothstep(.45,1.1,max(w.x,w.y)))*in_*step(0.,g.y);
    vec3 V=normalize(cameraPosition-vP), R=reflect(-V,N); float F=.09+.9*pow(1.-max(dot(N,V),0.),5.); vec3 gl=vec3(.030,.032,.036)*(uSunCol*.2+uZenith)+skyCol(vec3(R.x,abs(R.y)+.12,R.z))*F*.85; if(uLampOn>.001){ float h=h1(id+seed*97.+vD.w*31.); if(h<uLit*1.05) gl+=roomLight(fract(h*91.),fract(seed*7.),fract(h*37.))*uWinGlow*uLampOn*.42; } e=gl*m; c*=(1.-m)*mix(.82,1.,smoothstep(0.,1.2,vU.y)); c=c*(.94+.1*fract(seed*3.)); }
  o=vec4(haze(lit(vP,Surf(c,N,r,sp,1.,0.,e)),vP),1.); }`;

// the hills: a patchwork of woods and meadows
const HILL_V = HEAD + `in vec3 position; out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const HILL_F = HEAD + LIGHT + HAZE + `
in vec3 vP; out vec4 o;
void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))); if(N.y<0.) N=-N; vec2 p=vP.xz; float w=smoothstep(.42,.50,fbm3(p*.0042+2.)+.06*vn(p*.03)), n=fbm3(p*.05); vec3 f=cell(p*.0055+.3*vn(p*.004)); vec3 c=mix(mix(vec3(.090,.120,.032),vec3(.200,.180,.070),f.z)*(.85+.3*n),vec3(.034,.052,.017)*(.6+.9*n),w); if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*mix(vec3(1.9,1.25,.34),vec3(2.7,1.35,.22),w),.8*uFall); gSnow=mix(1.1,.55,w);
  o=vec4(haze(lit(vP,Surf(c,N,1.,0.,1.,.25,vec3(0))),vP),1.); }`;
// the edges of the woods: tree tops, here and there a roof, on round walls one behind another
const WOOD_V = HEAD + `in vec3 position; in vec4 aN, aC; out vec3 vP; out float vT; flat out float vI; void main(){ vP=position; vT=aC.a; vI=aN.w; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const WOOD_F = HEAD + LIGHT + WINDOW + HAZE + `
in vec3 vP; in float vT; flat in float vI; out vec4 o;
float crowns(float s, float w, float k, out float id){ float t=s/w, i=floor(t), f=t-i, best=0.; id=0.; for(int j=-1;j<=1;j++){ float a=i+float(j), h=h1(vec2(a,k)), c=float(j)+.5+(h-.5)*.6, d=(f-c)/(.62+.35*h1(vec2(a,k+3.))); float y=(.55+.45*h)*sqrt(max(1.-d*d,0.)); if(y>best){ best=y; id=h; } } return best; }
void main(){ float R=length(vP.xz), s=atan(vP.z,vP.x)*R, y=vT*20.5-1.5, px=fwidth(vP.y)+.02, id, i2; float open=smoothstep(.36,.46,fbm3(vec2(s*.0045,vI*7.))), a=crowns(s,9.5,vI*3.,id)*(11.+6.*fbm3(vec2(s*.012,vI)))*open, b=crowns(s+4.,6.,vI*5.+1.,i2)*8.5*smoothstep(.30,.40,fbm3(vec2(s*.006,vI*3.+4.))); if(b>a){ a=b; id=i2; }
  float hc=floor(s/34.), hh=h1(vec2(hc,vI*11.)), hx=(fract(s/34.)-.5)*34.+(hh-.9)*60., hw=5.5+4.*fract(hh*37.), roof=5.5+3.*floor(fract(hh*53.)*2.5), top=roof+max(hw-abs(hx),0.)*.75*step(.4,fract(hh*71.)), house=step(.87,hh)*step(abs(hx),hw)*step(y,top)*step(b*.55,y);
  float al=max(clamp((a-y)/px+.5,0.,1.),house); if(al<.5) discard; vec3 F=-vec3(vP.x,0.,vP.z)/R, N=normalize(F*.7+vec3(0.,.35+.6*clamp(y/max(a,1.),0.,1.),0.)), c=mix(vec3(.036,.056,.017),vec3(.082,.112,.030),id)*(.40+.75*clamp(y/max(a,1.),0.,1.)), e=vec3(0);
  if(uFall>.002) c=mix(c,dot(c,vec3(.3,.6,.1))*mix(vec3(2.6,1.45,.20),vec3(3.2,1.1,.14),id),.85*uFall*step(.25,id)); gSnow=.75;
  if(house>.5){ N=normalize(F+vec3(0,.05,0)); c=y>roof?vec3(.07,.07,.075):mix(vec3(.40,.385,.355),vec3(.26,.15,.10),step(.5,fract(hh*17.))); vec2 g=vec2(hx/2.6,(y-.4)/3.); float blur=smoothstep(.5,1.5,px), w=mix(step(abs(fract(g.x)-.5),.28)*step(abs(fract(g.y)-.5),.27),.30,blur)*step(y,roof-.4); c=mix(c,vec3(.05,.055,.06),w*.8); if(uLampOn>.001) e=vec3(1.,.62,.30)*mix(step(h1(floor(g)+hc),uLit),uLit*.35,blur)*w*uWinGlow*uLampOn*.55; }
  o=vec4(haze(lit(vP,Surf(c,N,1.,0.,1.,house>.5?0.:.35,e)),vP),1.); }`;

export async function buildRing(core, pack, { near, far, common, R }) {
  const { T, main, refl, ground, shFar, mk } = core, mip = { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }, [cover, light] = await Promise.all([core.texture('street_cover.webp', mip), core.texture('street_light.webp')]);
  core.setRing(R, light); const land = { ...common, uCover: v(cover) }, lift = x => mk(LAND_V, LAND_F, { ...land, uLift: v(x) });
  core.add(pack.geo('ringland'), lift(0), [main, refl, ground], 2); core.add(pack.geo('ringroad'), lift(.0008), [main, ground], 3); core.add(pack.geo('ringmarks'), lift(.0012), main, 4); core.add(pack.geo('ringwater'), mk(LAND_V, WATER_F, { ...common, uLift: v(0) }), main, 4);
  const sectors = pack.sectors.map((b, i) => { const g = pack.geo('f' + i); core.add(g, far, core.lite ? main : [main, refl]); core.add(g, core.plainDepth, shFar); const x = new T.Box3(new T.Vector3(b[0] - b[3], b[1] - b[4], b[2] - b[5]), new T.Vector3(b[0] + b[3], b[1] + b[4], b[2] + b[5])); return { o: g.userData.objs[0], r: core.lite ? null : g.userData.objs[1], b: x, rb: under(core, x) }; });
  { // boxes with roofs
    const P = [], h = .5, q = (...a) => P.push(...a.flat()); for (const s of [1, -1]) { q([-h * s, 0, h * s, 0], [h * s, 0, h * s, 0], [h * s, 1, h * s, 0], [-h * s, 0, h * s, 0], [h * s, 1, h * s, 0], [-h * s, 1, h * s, 0]); q([h * s, 0, h * s, 1], [h * s, 0, -h * s, 1], [h * s, 1, -h * s, 1], [h * s, 0, h * s, 1], [h * s, 1, -h * s, 1], [h * s, 1, h * s, 1], [h * s, 1, h * s, 1], [h * s, 1, -h * s, 1], [h * s, 2, 0, 1]); q([-h * s, 1, h * s, 2], [h * s, 1, h * s, 2], [h * s, 2, 0, 2], [-h * s, 1, h * s, 2], [h * s, 2, 0, 2], [-h * s, 2, 0, 2]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('aW', new T.Float32BufferAttribute(P.filter((_, i) => i % 4 === 3), 1)); const at = [['iA', 4, 0], ['iS', 4, 4], ['iC', 4, 8]], i = core.inst(g, pack.arr('boxes'), 12, at); core.add(i, mk(BOX_V, BOX_F), main, 1); core.add(i, mk(BOX_V, HEAD + 'out vec4 o; void main(){ o=vec4(1.); }'), shFar); }
  core.add(pack.geo('hills'), mk(HILL_V, HILL_F, {}, { side: T.DoubleSide }), [main, refl], 5); core.add(pack.geo('woods'), mk(WOOD_V, WOOD_F, {}, { side: T.DoubleSide }), [main, refl], 1);
  { const a = pack.arr('glows'), n = a.length / 4, d = new Float32Array(n * 8); for (let i = 0; i < n; i++) d.set([a[i * 4], a[i * 4 + 1] - .1, a[i * 4 + 2], a[i * 4 + 3] ? .7 : .42, 2.4, 1.58, .86, 1], i * 8); core.add(core.inst(core.quad, d, 8, [['iA', 4, 0], ['iC', 4, 4]]), core.mat.glow, main, 20); }
  return (dt, cam) => { for (const s of sectors) { s.o.visible = core.frustum.intersectsBox(s.b); if (s.r) s.r.visible = core.frustum.intersectsBox(s.rb); } };
}
