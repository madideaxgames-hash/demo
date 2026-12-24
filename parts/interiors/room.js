// The walk inside a flat. The city is not drawn then: it is photographed from the place of the visitor into a cube, and again when the light or the weather changes. Drawn through core.stage.
// The light is baked in parts (light.py); they are mixed by the hour, the weather and the season with the colours the photograph has on each side. The sun itself, the mirrors and the polished floor are real.
import * as T from '../../vendor/three.module.js?v=aa56b5fa';
import { AIR, DEVELOP, FINISH_GLSL, HEAD, LIGHT, SKIN, SURFACE } from './look.js?v=aa56b5fa';
import { FINISH } from './finish.js?v=aa56b5fa';
import { PARTS } from './data.js?v=aa56b5fa';
import { navigator, WIDTH } from './navigate.js?v=aa56b5fa';

const EYE = 1.58, HC = 3, DAY = 12.5, LAMP = 2.9, v = x => ({ value: x }), V3 = (...a) => new T.Vector3(...a), sat = x => Math.min(Math.max(x, 0), 1), soft = k => { k = sat(k); return k * k * (3 - 2 * k); };
// everything is computed in the frame of the flat: uEyeL, uSunL are the eye and the sun there
const FRAME = `
uniform vec4 uAx; uniform vec3 uAt, uEyeL, uSunL, uRoomLo, uRoomHi, uRoomAt, uTwin3, uTwinH; uniform float uMix, uRoomMix, uOutK, uFloorOn, uLampIn; uniform samplerCube uSphA, uSphB, uRoomA, uRoomB; uniform sampler2DShadow uSunMap; uniform mat4 uSunMat, uFloorM, uGlassM; uniform sampler2D uFloorT, uGlassT; uniform int uGlassNo; uniform vec4 uFloorAt[2]; uniform float uCubeL, uFloorY;
vec3 turn(vec3 q){ return vec3(uAx.x*q.x+uAx.y*q.z,q.y,-uAx.y*q.x+uAx.x*q.z); }
`;
// centroid: at the edge of a fold seen from the side the middle of the pixel lies far beside the cloth, in the dark: a black dot
const VARY = `centroid out vec3 vP, vN; flat out ivec2 vR;
`;
const ROOM_V = HEAD + FRAME + VARY + `invariant gl_Position; in vec3 position; in vec4 aN, aL; in vec2 aS; centroid out vec2 vL, vS; void main(){ vP=position; vN=aN.xyz/127.; vR=ivec2(int(aN.w+.5),int(aL.z+.5)); vL=aL.xy/64.; vS=aS/1000.;
  gl_Position=projectionMatrix*viewMatrix*vec4(uAt+turn(position),1.); }`;
const THING_V = HEAD + FRAME + VARY + AIR + `invariant gl_Position; in vec3 position; in vec4 aN, aC, aS, aR; in vec2 aG; centroid out vec4 vC; centroid out vec3 vG; flat out ivec4 vK; flat out vec2 vB;
#ifdef LITE
centroid out vec3 vE, vF;
#endif
void main(){ int k=int(aN.w+.5); vP=position; vN=aN.xyz/127.; vR=ivec2(int(aR.z+.5),int(aR.x+.5)); vC=vec4(aC.rgb*aC.rgb,aC.a); vG=vec3(aG*1e-4,aS.w/255.); vK=ivec4(k,int(aS.y+.5),int(aS.z+.5),int(aS.x+.5)); vB=vec2(aR.y,aR.w*aR.w/255.)/255.;
#ifdef LITE
  vec3 n=normalize(vN); vE=air(vR.y,vP+n*.06,n).rgb; vF=(vR.x&7)==3||k==9?air(vR.y,vP,-n).rgb:vec3(0.);
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(uAt+turn(position),1.);
#ifdef DEPTH
  if(k==5||k==9) gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
const SEE = AIR + `
vec3 gP; float gR=.1;
vec3 city(vec3 d, float l){ d=turn(d); return mix(textureLod(uSphA,d,l).rgb,textureLod(uSphB,d,l).rgb,uMix); }
// what a smooth surface at p shows in the direction d: a picture of the room, corrected by its box
vec3 seen(vec3 p, vec3 d, float rough){ vec3 q=clamp(p,uRoomLo+.02,uRoomHi-.02); d+=vec3(1e-5); vec3 t=max((uRoomLo-q)/d,(uRoomHi-q)/d); float k=min(t.x,min(t.y,t.z)); vec3 e=turn(q+d*k-uRoomAt); float l=sqrt(rough)*(uCubeL-1.); return mix(textureLod(uRoomA,e,l).rgb,textureLod(uRoomB,e,l).rgb,uRoomMix); }
// the sun (at night the moon, which is nothing beside the lamps): walls, frames, furniture are in the shadow map, the other tower is a box
float sunIn(vec3 P, vec3 N, float wide){ float nl=dot(N,uSunL); vec3 q=(uSunMat*vec4(P+N*(.010+.022*(1.-abs(nl))),1.)).xyz; q.z-=.0004; if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1)))) return 0.;
  vec3 o=P-uTwin3, s=uSunL+vec3(1e-5), a=(-uTwinH-o)/s, b=(uTwinH-o)/s, lo=min(a,b), hi=max(a,b); float t0=max(lo.x,max(lo.y,lo.z)), t1=min(hi.x,min(hi.y,hi.z)), k=t1>max(t0,0.)?1.-smoothstep(0.,2.5,t1-max(t0,0.)):1.; if(k<=0.) return 0.;
  float e=0.;
#ifdef LITE
  const int M=5;
#else
  const int M=16;
#endif
  for(int i=0;i<M;i++){ float r=sqrt((float(i)+.5)/float(M))*wide, f=float(i)*2.39996; e+=texture(uSunMap,vec3(q.xy+vec2(cos(f),sin(f))*r,q.z)); } return e/float(M)*k*cloudShade(uAt+turn(P))*(1.-.93*uNight); }
// e: baked light on the surface, back: on its other side (thin cloth). Cloth with the sun behind it asks for the shadow on the side of the sun, otherwise it stands in its own
vec3 inside(vec3 P, Surf s, vec3 e, vec3 back, vec3 mirrored, float cover){
  vec3 V=normalize(uEyeL-P), N=s.N; float nl=dot(N,uSunL), k=max(mix(nl,(nl+.4)/1.4,s.trans),0.), nv=clamp(dot(N,V),0.,1.); if(s.trans>0.) k=max(k,s.trans*.55*max(-nl,0.)); float sh=k>0.?sunIn(P,s.trans>0.&&nl<0.?-N:N,s.trans>0.?.003:.0014):0.; vec3 c=s.alb*(e*s.ao+back*s.trans*.7+uSunCol*k*sh)+s.emi;
  if(s.spec<.04) return c; float f=(.04+.96*pow(1.-nv,5.))*smoothstep(0.,.06,nv); vec3 r=reflect(-V,N); if(cover<1.) mirrored=mix(seen(P,r,s.rough),mirrored,cover);
  return c+mirrored*f*s.spec*(1.-s.rough*.8)*mix(1.,s.ao,.6)+uSunCol*ggx(N,V,uSunL,max(s.rough,.14),.04)*s.spec*sh; }
// a number that is none must not get into the picture of the room: the room mirrors its own picture, and one such point would eat all of it. The bits are asked, because compilers drop tests for NaN
vec3 good(vec3 c){ return any(greaterThanEqual(floatBitsToUint(c)&0x7fffffffu,uvec3(0x7f800000u)))?vec3(0.):c; }
vec3 frost(vec3 c, vec3 P, vec3 N, float dens){ if(uSnow<.01) return c; float n=fbm3(P.xz*1.3+3.)*.95+.10*vn(P.xz*9.); return mix(c,SNOW,smoothstep(n-.13,n+.13,uSnow*dens*smoothstep(.35,.8,N.y))); }
`;
const EYES = `
#define cameraPosition uEyeL
#define uSunDir uSunL
#define MIRRORED(d) seen(gP,d,gR)
`;
const PRE = HEAD + LIGHT + FRAME + SEE + `float gLamp=0.;\n` + EYES + SURFACE.replaceAll('uLampOn', 'gLamp') + FINISH_GLSL, IN = `centroid in vec3 vP, vN; flat in ivec2 vR; out vec4 o;
`;
const ROOM_F = PRE + SKIN + IN + `centroid in vec2 vL, vS;
void main(){ vec3 N=normalize(vN); float px=max(length(dFdx(vP)),length(dFdy(vP))); int m=vR.x; bool out_=vR.y==uBalcony; Skin k=skin(m,vS,vR.y,px); vec3 e=texture(uMap,vL/uMapSize).rgb*(out_?uOutK:1.); gP=vP; float cover=0.; vec3 seenT=vec3(0.), n=N;
#ifndef LITE
  vec3 n_=bumped(vP,N,k.h); if(k.h!=0.) n=n_;
#endif
  if(out_&&m==14){ k.c=frost(k.c,vP,N,1.1*smoothstep(.2,1.4,max(abs(vP.x)-11.,vP.z-11.))); k.c*=1.-.35*uWet; k.rough=mix(k.rough,.22,uWet); k.spec=mix(k.spec,.9,uWet); }
  if((m==2||m==3)&&uFloorOn>.5){ vec4 q=uFloorM*vec4(uAt+turn(vP),1.); vec2 u=q.xy/q.w+(n.xz-N.xz)*.10; float l=k.rough*6.; seenT=textureLod(uFloorT,clamp(u,.002,.998),l).rgb; cover=1.; }
  o=vec4(good(inside(vP,Surf(k.c,n,k.rough,k.spec,1.,0.,vec3(0.)),e,vec3(0.),seenT,cover)),1.); }`;
const THING_F = PRE + IN + `centroid in vec4 vC; centroid in vec3 vG; flat in ivec4 vK; flat in vec2 vB;
#ifdef LITE
centroid in vec3 vE, vF;
#endif
void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; int r=vR.y, w=vR.x&7, mir=vR.x>>4; bool out_=r==uBalcony; float px=max(length(dFdx(vP)),length(dFdy(vP))); gP=vP; gLamp=noWindow(r)?1.:uLampIn;
  if(mir>0){ vec3 V=normalize(uEyeL-vP); vec3 c; if(mir==uGlassNo){ vec4 q=uGlassM*vec4(uAt+turn(vP),1.); c=textureLod(uGlassT,clamp(q.xy/q.w,.001,.999),0.).rgb; } else c=seen(vP,reflect(-V,N),.002); o=vec4(c*vec3(.90,.93,.92),1.); return; }
#ifdef PAINT
  gDress=w; gFree=clothFree(w);
#endif
  Surf s=furn(vK,dress(w,vC.rgb,vB.y),vC.a,vP,N,vG.xy,vG.z,vB.x,px); if(gA<.02) discard; float K=out_?uOutK:1.; vec3 e, b=vec3(0.);
  if((vR.x&8)!=0){ vec2 u=(vP.xz-uFloorAt[0].xy-uFloorAt[1].x)/(uFloorAt[0].zw-2.*uFloorAt[1].x)*(uFloorAt[1].yz-1.)+.5; e=texture(uMap,(u+vec2(uFloorAt[1].w,uFloorY))/uMapSize).rgb; s.ao=1.; }
  else {
#ifdef LITE
    e=vE; b=vF;
#else
    e=air(r,vP+N*.06,s.N).rgb; if(w==3||s.trans>0.) b=air(r,vP,-N).rgb;
#endif
  }
  if(w==3) s.trans=.55; if(out_) s.alb=frost(s.alb,vP,N,vK.x==8?.7:1.25); o=vec4(good(inside(vP,s,e*K,b,vec3(0.),0.)),gA); }`;
const SKY_V = `in vec3 position; uniform mat4 uUnproject; out vec3 vD; void main(){ vec4 a=uUnproject*vec4(position.xy,1.,1.); vD=a.xyz/a.w; gl_Position=vec4(position.xy,.99999,1.); }`;
const SKY_F = `precision highp float; uniform samplerCube uSphA, uSphB; uniform float uMix; in vec3 vD; out vec4 o; void main(){ vec3 d=normalize(vD); o=vec4(mix(textureLod(uSphA,d,0.).rgb,textureLod(uSphB,d,0.).rgb,uMix),1.); }`;
// the panes: a thin picture of the room, drops in the rain, frost at the edges in winter
const PANE_V = HEAD + FRAME + `in vec3 position, aW; in vec4 aU; out vec3 vP, vN; out vec4 vU; void main(){ vP=position; vN=aW; vU=aU; gl_Position=projectionMatrix*viewMatrix*vec4(uAt+turn(position),1.); }`;
const PANE_F = HEAD + LIGHT + FRAME + SEE + `in vec3 vP, vN; in vec4 vU; out vec4 o;
void main(){ vec3 V=normalize(uEyeL-vP), N=normalize(vN); bool in_=dot(N,V)>0.; if(!in_) N=-N; float nv=clamp(dot(N,V),0.,1.), f=min(.035+.965*pow(1.-nv,5.),.9); vec3 R=reflect(-V,N); vec3 c=in_&&vU.z<.5?seen(vP,R,.004):city(R,1.)*.9; c*=f*1.6; float a=f+.015;
  if(uRain>.02&&uSnow<.4){ vec2 p=vU.xy; for(int j=0;j<2;j++){ vec2 g=p*(j==0?26.:47.), i=floor(g), q=fract(g)-.5; float h=h1(i+float(j)*9.), r=.07+.15*h1(i+3.); q-=(vec2(h1(i+5.),h1(i+7.))-.5)*.5; q.y*=.72; float l=length(q)/r, on=step(1.-(j==0?.10:.22)*uRain,h)*(1.-smoothstep(.75,1.,l))*vU.w; vec3 L=city(normalize(-V+vec3(0.,-q.y/r*.9,0.)+cross(N,vec3(0.,1.,0.))*q.x/r*.9),2.); c=mix(c,L*(.72+.5*max(q.y/r,0.)),on*.75); a=mix(a,.80,on*.75); } }
  o=vec4(c,a); }`;
const DAY_F = `precision highp float; precision highp int; uniform samplerCube uSphA, uSphB; uniform vec4 uAx; uniform float uLevel; out vec4 o; vec3 turn(vec3 q){ return vec3(uAx.x*q.x+uAx.y*q.z,q.y,-uAx.y*q.x+uAx.x*q.z); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float a=p.x==0?3.14159:p.x==1?1.5708:p.x==2?0.:1.5708, w=0.; bool g=p.x==3; vec3 s=vec3(0);        // W S E of the flat, the ground on the free side
  for(int i=0;i<12;i++) for(int j=0;j<5;j++){ float u=(float(i)+.5)/12.-.5, h=a+u*(g?3.6:2.0), e=g?-(.04+float(j)*.19):.03+float(j)*.19, k=cos(e)*cos(u*(g?2.4:1.9)); vec3 d=turn(vec3(cos(e)*cos(h),sin(e),cos(e)*sin(h))), c=p.y==0?textureLod(uSphA,d,uLevel).rgb:textureLod(uSphB,d,uLevel).rgb; s+=min(c,vec3(6.))*k; w+=k; } o=vec4(s/w,1.); }`;
const FULL_V = 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', SHADE = HEAD + 'out vec4 o; void main(){ o=vec4(1.); }';

export function makeRoom(core, load, { towers, cut } = {}) {
  const { renderer: r, u, lite, pipe, cam } = core, two = { side: T.DoubleSide }, SIZE = lite ? 1024 : 2048, SUN = lite ? 1536 : 2560, NEAR = lite ? 128 : 256, black = new T.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
  const s = { uAx: v(new T.Vector4()), uAt: v(V3()), uEyeL: v(V3()), uSunL: v(V3(0, 1, 0)), uRoomLo: v(V3()), uRoomHi: v(V3()), uRoomAt: v(V3()), uTwin3: v(V3()), uTwinH: v(V3()), uMix: v(0), uRoomMix: v(0), uOutK: v(1), uFloorOn: v(0), uLampIn: v(0), uSphA: v(null), uSphB: v(null), uRoomA: v(null), uRoomB: v(null), uSunMap: v(null), uSunMat: v(new T.Matrix4()), uFloorM: v(new T.Matrix4()), uGlassM: v(new T.Matrix4()), uFloorT: v(black), uGlassT: v(black), uGlassNo: v(0), uFloorAt: v([new T.Vector4(), new T.Vector4()]), uCubeL: v(Math.log2(NEAR)), uFloorY: v(0),
    uMap: v(null), uMapSize: v(new T.Vector2()), uAir: v([]), uDark: v(0), uBalcony: v(0), uUnproject: v(new T.Matrix4()), ...FINISH };
  const tri = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), empty = () => { const q = new T.Scene(); q.matrixWorldAutoUpdate = false; return q; }, scene = empty(), far = empty(), cast = empty(), pass = m => { const q = new T.Scene(), o = new T.Mesh(tri, m); o.frustumCulled = false; q.add(o); return q; }, flats = new Map();
  const put = (g, m, to, order = 0) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; to.add(o); return o; }, raw = (f, un) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: FULL_V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
  let rt = null, M = null, flat = null, d = null, nav = null, front = 0, first = true, job = null, view = null, viewAt = -1, key = null, sunKey = V3(), taken = V3(), stale = true, dirty = true, on = false, weather = 0, back = 0, was = null; const m4 = new T.Matrix4(), q4 = new T.Matrix4(), fw = V3();

  function targets() {        // made when somebody enters for the first time
    if (rt) return; const o = { format: T.RGBFormat, type: T.UnsignedInt101111Type }, cube = (n, depth) => new T.WebGLCubeRenderTarget(n, { ...o, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: depth });
    const depth = new T.DepthTexture(SUN, SUN, T.UnsignedIntType); depth.compareFunction = T.LessEqualCompare; depth.minFilter = depth.magFilter = T.LinearFilter;
    rt = { cubes: [cube(SIZE, false), cube(SIZE, false)], near: [cube(NEAR, true), cube(NEAR, true)], tmp: new T.WebGLRenderTarget(SIZE, SIZE, { ...o, samples: 4, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), day: new T.WebGLRenderTarget(4, 2, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), sun: new T.WebGLRenderTarget(SUN, SUN, { depthTexture: depth, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
      floor: lite ? null : new T.WebGLRenderTarget(4, 4, { ...o, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }), glass: new T.WebGLRenderTarget(4, 4, { ...o, samples: 4, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) };
    const eyes = (n, f) => { const c = new T.CubeCamera(n, f, rt.cubes[0]); c.coordinateSystem = T.WebGLCoordinateSystem; c.updateCoordinateSystem(); return c; }; rt.cam = eyes(3, 2400); rt.in = eyes(.12, 60); rt.light = new T.OrthographicCamera(); rt.virtual = new T.PerspectiveCamera();
    s.uSphA.value = rt.cubes[0].texture; s.uSphB.value = rt.cubes[1].texture; s.uRoomA.value = rt.near[0].texture; s.uRoomB.value = rt.near[1].texture; s.uSunMap.value = depth;
    rt.copy = pass(raw(`precision highp float; precision highp int; uniform sampler2D uT; out vec4 o; bool bad(vec3 v){ return any(greaterThanEqual(floatBitsToUint(v)&0x7fffffffu,uvec3(0x7f800000u))); } void main(){ ivec2 p=ivec2(gl_FragCoord.xy), n=textureSize(uT,0)-1; vec3 c=texelFetch(uT,p,0).rgb; for(int i=1;i<4&&bad(c);i++) c=texelFetch(uT,min(p+ivec2(i,i*2),n),0).rgb; if(bad(c)) c=vec3(0.); o=vec4(c,1.); }`, { uT: v(rt.tmp.texture) }));
    rt.sum = pass(raw(DAY_F, { uSphA: s.uSphA, uSphB: s.uSphB, uAx: s.uAx, uLevel: v(Math.log2(SIZE) - 5) }));
    const sky = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float; ' + SKY_V, fragmentShader: SKY_F, uniforms: { uSphA: s.uSphA, uSphB: s.uSphB, uMix: s.uMix, uUnproject: s.uUnproject }, depthWrite: false }); for (const q of [scene, far]) put(tri, sky, q, 5);
    M = { sky, pane: core.mk(PANE_V, PANE_F, s, { ...two, transparent: true, depthWrite: false, premultipliedAlpha: true }) };
    // one set for all flat types: A rooms, B things, C and E their shadows, G and H only their depth
    const mk = (a, b, o, e = {}) => core.def(e, core.mk(a, b, s, o)), Z = { ...two, colorWrite: false }; Object.assign(M, { A: mk(ROOM_V, ROOM_F, two), B: mk(THING_V, THING_F, { ...two, alphaToCoverage: true }), C: mk(HEAD + FRAME + `in vec3 position; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(uAt+turn(position),1.); }`, SHADE, two), E: mk(THING_V, SHADE, two, { DEPTH: 1 }), G: mk(THING_V, SHADE, Z, { DEPTH: 1 }), H: mk(ROOM_V, SHADE, Z) }); }
  // The shaders take the browser some seconds the first time (it keeps them for the next visit): let it work on them while the visitor still looks at the storey. A tablet draws nothing meanwhile (seven at once: a third of a second),
  // so prime() makes one after the other and only while the camera and the towers stand still. warm(): somebody wants to go in, all that is left at once
  let warmed = null, hurry = false; const compiled = list => { const q = new T.Scene(); for (const m of list) q.add(new T.Mesh(tri, m)); const w = r.getRenderTarget(); r.setRenderTarget(rt.tmp); const job = r.compileAsync(q, cam); r.setRenderTarget(w); return job; };
  async function quiet() { const p = V3(); for (let n = 0; n < 5 && !hurry; n++) { if (core.moving || p.distanceToSquared(cam.position) > 1e-6) n = 0; p.copy(cam.position); await new Promise(q => setTimeout(q, 80)); } }
  const prime = () => warmed ??= (async () => { await quiet(); targets(); const left = Object.values(M); while (left.length) { await quiet(); await compiled(left.splice(0, hurry ? left.length : 1)); } })(), warm = () => { hurry = true; return prime(); };

  // glass of the windows and of the balustrade
  function panes(D) {
    const P = [], N = [], U = [], quad = (a, b, y0, y1, n, rail, wet) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [[a, y0, 0], [b, y0, l], [b, y1, l], [a, y1, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [p, y, x] = q[i]; P.push(p[0], y, p[1]); N.push(n[0], 0, n[1]); U.push(x + a[0] * 3.1 + a[1] * 1.7, y, rail, wet); } };
    for (const w of D.panes) { const o = D.plane[w.side], i = w.o; if (w.side === 'S') quad([w.a, o - i], [w.b, o - i], w.y0, w.y1, [0, -1], 0, 1); else if (w.side === 'W') quad([o + i, w.a], [o + i, w.b], w.y0, w.y1, [1, 0], 0, 1); else quad([o - i, w.a], [o - i, w.b], w.y0, w.y1, [-1, 0], 0, 1); }
    for (const l of D.rails) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = [b[1] - a[1], a[0] - b[0]], k = Math.hypot(...n); quad(a, b, .06, 1.09, [n[0] / k, n[1] / k], 1, .6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(U, 4)); return g; }

  // how much of each part of the light there is in the air of each room, at the height of the eyes
  const means = d => d.rooms.map((_, r) => PARTS.map(k => d.D.sheet.mean[k]?.[r] ?? 0));
  // the eye gets used to the light of the room
  const EYES = { want: .66, now: 1, side: null }, grey = c => .25 * c[0] + .6 * c[1] + .15 * c[2];
  function used() { const m = d.own.mean[zone]; if (!m || !EYES.side || zone === d.balcony) return 1; const q = d.own.dev.uniforms; let e = 0; for (let i = 0; i < 4; i++) e += grey(EYES.side[i]) * m[i]; for (let i = 0; i < 3; i++) e += grey(q.uStrip.value[i].toArray()) * m[4 + i]; e = e * DAY + .7 * (m[7] * q.uLampA.value + m[8] * q.uLampB.value); EYES.lit = e * base().exposure; return Math.min(Math.max((EYES.want / Math.max(EYES.lit, .01)) ** .7, .8), 2); }

  // the meshes of a flat type; a type is prepared once
  async function kind(K) {
    if (flats.has(K)) return flats.get(K); targets(); const d = await load(K), [w, h] = d.size, F = d.D.floor, own = { d, nav: navigator(d.ground), floor: [new T.Vector4(F[0], F[1], F[2], F[3]), new T.Vector4(F[4], F[5], F[6], F[7])], air: Array.from({ length: d.air.length / 4 }, (_, i) => new T.Vector4(...d.air.subarray(i * 4, i * 4 + 4))), lit: new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }) };
    own.dev = raw('#define DAYMAP\n' + DEVELOP, { uSheet: v(d.light), uParts: v(Array.from({ length: d.at.length / 4 }, (_, i) => new T.Vector4(...d.at.subarray(i * 4, i * 4 + 4)))), uDay: v(rt.day.texture), uMix: s.uMix, uStrip: v([0, 1, 2].map(() => V3())), uFm: FINISH.uFm, uWc: FINISH.uWc, uAlb: v(new T.Vector2(...d.albedo)), uDayK: v(DAY), uLampA: v(0), uLampB: v(0), uHue: v(core.tuned.hue) }); own.pass = pass(own.dev); own.mean = means(d);
    const { A, B, C, E, G, H } = M; const things = d.things; await core.breath(); const few = d.thingsFar, glass = panes(d.D); await core.breath();
    own.meshes = [put(d.walk, A, scene), put(things, B, scene, 1), put(glass, M.pane, scene, 20), put(d.walk, A, far), put(few, B, far, 1), put(d.block, C, cast), put(few, E, cast)];
    // first only the depth of everything: then the costly colour is computed once for a pixel
    own.meshes.push(put(d.walk, H, scene, -2), put(things, G, scene, -1)); for (const m of own.meshes) m.visible = false; flats.set(K, own); return own; }

  // ------------------------------------------------------------------ the city for another camera than the visitor's
  const towerThings = () => { const own = new Set(Object.values(towers?.materials ?? {})), out = []; for (const o of core.main.children) if (own.has(o.material) && o.visible) { const a = o.geometry.attributes.iA; if (a && o.geometry.instanceCount > 0 && a.getW(0) === flat.t) out.push(o); } return out; };
  // The six cameras of a CubeCamera stand at (0, 0, 0) of their parent and have fov -90 (their pictures are upside down). The parts of the city read position and fov to choose their details, so they get a usual camera
  // at the same place with the same direction. The picture itself and the sky (pipe.onCamera unprojects the pixels of this very picture) keep c.
  const person = new T.PerspectiveCamera(90, 1), size1 = V3(); function usual(c) { c.matrixWorld.decompose(person.position, person.quaternion, size1); person.near = c.near; person.far = c.far; person.updateProjectionMatrix(); person.updateMatrixWorld(); return person; }
  let photographing = false; function shoot(c, target) {
    const e = usual(c); photographing = true; core.frustum.setFromProjectionMatrix(m4.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse)); const undo = towers?.bare?.(flat.t); for (const f of core.steps) f(0, e); for (const f of core.fields) f.step(e, core.frustum); const hide = undo ? [] : towerThings();
    if (cut) for (const k of cut.kinds.values()) for (const g of k.parts) for (const o of g.userData.objs) if (o.visible) hide.push(o);        // the open storey stays on the screen while the visitor flies to it, but not in the photograph
    for (const o of core.main.children) if (o.renderOrder >= 25 && o.visible) hide.push(o);        // rain and snow in the air are not in the photograph, they would hang there
    for (const o of hide) o.visible = false; const w = u.uReflOn.value; u.uReflOn.value = 0; pipe.onCamera(c); r.setRenderTarget(target); r.clear(); r.render(core.main, c); r.setRenderTarget(null); u.uReflOn.value = w; for (const o of hide) o.visible = true; undo?.(); photographing = false; }
  // the seasons, the rain, the shadows and the mirrors of the city go on although it is not seen: its frame without the picture. far: with the shadows of the whole piece
  function unseen(dt, wide) {
    const st = core.stage, held = Object.hasOwn(pipe, 'render') ? pipe.render : null, p = cam.position.clone(), q = cam.quaternion.clone(), t = core.ctl.target.clone(), n = cam.near, F = core.focus; core.stage = null; core.focus = null; pipe.render = () => {}; if (wide) core.ctl.target.copy(p).add(V3(0, -60, 240)); const up = core.ctl.update, drive = core.drive; core.ctl.update = () => {}; core.drive = () => true;
    photographing = true; try { core.frame(dt); } finally { photographing = false; core.ctl.update = up; core.drive = drive; if (held) pipe.render = held; else delete pipe.render; core.stage = st; core.focus = F; core.ctl.target.copy(t); cam.position.copy(p); cam.quaternion.copy(q); cam.updateMatrixWorld(); } }
  function side(i) {
    back = first ? 0 : 1 - front; const cube = rt.cubes[back], c = rt.cam.children[i]; if (!i) { unseen(0, true); rt.cam.position.copy(job.eye); rt.cam.updateMatrixWorld(true); } shoot(c, rt.tmp); cube.texture.generateMipmaps = i === 5; r.setRenderTarget(cube, i); r.render(rt.copy, c); cube.texture.generateMipmaps = false; r.setRenderTarget(null);
    if (i < 5) return; r.setRenderTarget(rt.day); r.render(rt.sum, rt.light); r.setRenderTarget(null); { const b = new Uint16Array(32), k = back; r.readRenderTargetPixelsAsync(rt.day, 0, 0, 4, 2, b).then(() => { EYES.side = [0, 1, 2, 3].map(i => [0, 1, 2].map(c => T.DataUtils.fromHalfFloat(b[(k * 4 + i) * 4 + c]))); }); } taken.copy(job.eye); if (first) { first = false; front = 0; s.uMix.value = 0; } else front = back; job = null; dirty = true; }

  // ------------------------------------------------------------------ light
  const toLocal = (p, w = 1) => { const a = s.uAx.value, o = w ? s.uAt.value : { x: 0, y: 0, z: 0 }, x = p.x - o.x, z = p.z - o.z; return V3(a.x * x - a.y * z, p.y - o.y, a.y * x + a.x * z); }, toWorld = (x, y, z) => { const a = s.uAx.value, o = s.uAt.value; return V3(o.x + a.x * x + a.y * z, o.y + y, o.z - a.y * x + a.x * z); };
  function sunlight() {
    const L = u.uSunDir.value; if (!stale && sunKey.distanceToSquared(L) < 1e-7) return false; stale = false; sunKey.copy(L); s.uSunL.value.copy(toLocal(L, 0)).normalize(); const D = d.D, X = D.full.map(p => p[0]), Z = D.full.map(p => p[1]), lo = [Math.min(...X) - .2, Math.min(...Z) - .2], hi = [Math.max(...X) + .2, Math.max(...Z) + .2], c = rt.light, mid = toWorld((lo[0] + hi[0]) / 2, 1.5, (lo[1] + hi[1]) / 2), b = new T.Box3(), x = V3();
    c.position.copy(L).multiplyScalar(60).add(mid); c.up.set(0, 0, -1); if (Math.abs(L.z) > .95) c.up.set(1, 0, 0); c.lookAt(mid); c.updateMatrixWorld(); for (const i of [lo[0], hi[0]]) for (const j of [lo[1], hi[1]]) for (const y of [-.1, HC + .4]) b.expandByPoint(x.copy(toWorld(i, y, j)).applyMatrix4(c.matrixWorldInverse)); c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = -b.max.z - .5; c.far = -b.min.z + .5; c.updateProjectionMatrix();
    const a = s.uAx.value, o = s.uAt.value, model = m4.set(a.x, 0, a.y, o.x, 0, 1, 0, o.y, -a.y, 0, a.x, o.z, 0, 0, 0, 1); s.uSunMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse).multiply(model); r.setRenderTarget(rt.sun); r.clear(); r.render(cast, c); r.setRenderTarget(null); dirty = true; return true; }
  // how much of the floor along the glass is sunny, for the light it gives back into the room
  function strips(q) {
    const L = s.uSunL.value, e = Math.max(L.y, .02), o = s.uTwin3.value, H = s.uTwinH.value, b = d.D.full, c = [b.reduce((a, p) => a + p[0], 0) / b.length, 1, b.reduce((a, p) => a + p[1], 0) / b.length]; let t0 = 0, t1 = 1e9; ['x', 'y', 'z'].forEach((k, i) => { const D = L[k] || 1e-5, p = (o[k] - H[k] - c[i]) / D, w = (o[k] + H[k] - c[i]) / D; t0 = Math.max(t0, Math.min(p, w)); t1 = Math.min(t1, Math.max(p, w)); });
    const free = t1 > t0 ? .06 : 1, col = u.uSunCol.value, f = FINISH.uFm.value; [-L.x, L.z, L.x].forEach((n, i) => { const k = n > .02 ? Math.min(Math.max(HC * n / e - 1.9, 0) / 1.7, 1.6) * e * free * (1 - .45 * u.uClouds.value) : 0; q.uStrip.value[i].set(col.x * f.x * k, col.y * f.y * k, col.z * f.z * k); }); }
  // the light of this minute; on a rainy day somebody has switched the lamps on
  function develop() { const q = d.own.dev.uniforms, K = LAMP / Math.max(base().base, .2) * core.tuned.rooms; s.uLampIn.value = Math.max(u.uLampOn.value, .62 * soft(u.uRain.value * 1.4)); q.uLampA.value = s.uLampIn.value * K; q.uLampB.value = K * 1.3; strips(q); s.uOutK.value = d.out / DAY; const w = r.getRenderTarget(); r.setRenderTarget(d.own.lit); r.render(d.own.pass, rt.light); r.setRenderTarget(w); }
  const base = () => core.look, look = () => { const l = core.look; return { ...l, exposure: l.exposure * EYES.now, ao: l.ao * .5, contrast: l.contrast + .04, warm: 0 }; };

  // ------------------------------------------------------------------ pictures for the mirrors
  const eye = c => { s.uEyeL.value.copy(toLocal(fw.setFromMatrixPosition(c.matrixWorld))); s.uUnproject.value.copy(c.projectionMatrixInverse).premultiply(q4.extractRotation(c.matrixWorld)); };
  function reflected(p, n, target, to, w, h) {        // p, n: a point and the direction of the mirror in the world
    if (target.width !== w || target.height !== h) target.setSize(w, h); const c = rt.virtual, e = V3().subVectors(p, cam.position); if (e.dot(n) > -.02) return false; e.reflect(n).negate().add(p); const R = q4.extractRotation(cam.matrixWorld), a = V3(0, 0, -1).applyMatrix4(R).add(cam.position), t = V3().subVectors(p, a).reflect(n).negate().add(p); c.position.copy(e); c.up.set(0, 1, 0).applyMatrix4(R).reflect(n); c.lookAt(t); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); eye(c);
    to.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // nothing behind the mirror is drawn: its plane, 4 mm in front of the glass because of the frame, becomes the near plane
    const P = new T.Plane().setFromNormalAndCoplanarPoint(n, V3().copy(p).addScaledVector(n, .004)).applyMatrix4(c.matrixWorldInverse), k = new T.Vector4(P.normal.x, P.normal.y, P.normal.z, P.constant), m = c.projectionMatrix.elements, q = new T.Vector4((Math.sign(k.x) + m[8]) / m[0], (Math.sign(k.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); k.multiplyScalar(2 / k.dot(q)); m[2] = k.x; m[6] = k.y; m[10] = k.z + 1; m[14] = k.w;
    r.setRenderTarget(target); r.clear(); r.render(far, c); r.setRenderTarget(null); return true; }
  function mirrors() {
    const E = toLocal(cam.position), W = pipe.size.x, H = pipe.size.y, fr = new T.Frustum().setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let best = null, near = 1e9; s.uFloorT.value = black; s.uGlassT.value = black; s.uFloorOn.value = 0; s.uGlassNo.value = 0;
    d.mirrors.forEach((q, i) => { const x = E.x - q.at[0], z = E.z - q.at[2], k = x * q.n[0] + z * q.n[1], l = Math.hypot(x, z); if (k < .03 || l > 7 || l > near || q.room !== zone && l > 3.5) return; const c = toWorld(...q.at); if (!fr.intersectsSphere(new T.Sphere(c, Math.hypot(...q.half)))) return; near = l; best = i; });
    const k = lite ? .5 : .75; let g = false; if (best !== null) { const q = d.mirrors[best], a = s.uAx.value, n = V3(a.x * q.n[0] + a.y * q.n[1], 0, -a.y * q.n[0] + a.x * q.n[1]); g = reflected(toWorld(...q.at), n, rt.glass, s.uGlassM.value, Math.ceil(W * k), Math.ceil(H * k)); }
    const f = rt.floor && zone !== d.balcony && reflected(toWorld(0, .001, 0), V3(0, 1, 0), rt.floor, s.uFloorM.value, W >> 1, H >> 1); if (f) { s.uFloorT.value = rt.floor.texture; s.uFloorOn.value = 1; } if (g) { s.uGlassT.value = rt.glass.texture; s.uGlassNo.value = best + 1; } }

  // the room as its glossy things see it, one side a frame
  let zone = -1; const zoneAt = (x, z) => { for (let i = 0; i < d.rooms.length - 1; i++) { const p = d.rooms[i].poly; let c = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > z !== p[b][1] > z && x < (p[b][0] - p[a][0]) * (z - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) c = !c; if (c) return i; } return d.balcony; };
  function around(i) {
    const R = d.rooms[view.zone], to = 1 - viewFront, cube = rt.near[to], c = rt.in.children[i]; if (!i) { rt.in.position.copy(toWorld(R.eye[0], 1.45, R.eye[1])); rt.in.updateMatrixWorld(true); } const f = [s.uFloorT.value, s.uGlassT.value, s.uFloorOn.value, s.uGlassNo.value]; s.uFloorT.value = s.uGlassT.value = black; s.uFloorOn.value = s.uGlassNo.value = 0;
    s.uRoomA.value = s.uRoomB.value = rt.near[viewFront].texture;        // a picture cannot be drawn and looked at in the same moment: the browser drops the walls then
    eye(c); cube.texture.generateMipmaps = i === 5; r.setRenderTarget(cube, i); r.clear(); r.render(far, c); s.uRoomA.value = rt.near[0].texture; s.uRoomB.value = rt.near[1].texture; cube.texture.generateMipmaps = false; r.setRenderTarget(null); [s.uFloorT.value, s.uGlassT.value, s.uFloorOn.value, s.uGlassNo.value] = f; if (i < 5) return;
    viewFront = to; if (view.jump) s.uRoomMix.value = to; box(view.zone); viewAt = view.zone; view = null; }
  let viewFront = 0; const box = z => { const R = d.rooms[z], [x0, z0, x1, z1] = R.box; s.uRoomLo.value.set(x0, 0, z0); s.uRoomHi.value.set(x1, R.top, z1); s.uRoomAt.value.set(R.eye[0], 1.45, R.eye[1]); };

  // ------------------------------------------------------------------ a flat is entered
  const lightKey = () => [u.uSunDir.value.x, u.uSunDir.value.y, u.uSunDir.value.z, u.uSunCol.value.x, u.uNight.value, u.uLampOn.value, u.uRain.value, u.uSnow.value, u.uFall.value, core.tuned.no], nap = () => new Promise(q => requestAnimationFrame(q));
  function set(f, own) {
    flat = f; d = { ...own.d, own }; d.D = own.d.D; nav = own.nav; for (const [, o] of flats) for (const m of o.meshes) m.visible = o === own; s.uAt.value.set(...f.origin); s.uAx.value.set(Math.cos(f.yaw), Math.sin(f.yaw), 0, 0); s.uMap.value = own.lit.texture; s.uMapSize.value.set(own.lit.width, own.lit.height); s.uAir.value = own.air; s.uDark.value = own.d.dark; s.uBalcony.value = own.d.balcony; s.uFloorAt.value = own.floor; s.uFloorY.value = own.d.D.floor[8];
    const o = core.flats.middle(1 - f.t), y = core.plan.towers[1 - f.t].y, top = y[y.length - 1] + 3.5; s.uTwin3.value.copy(toLocal(V3(o[0], top / 2, o[1]))); s.uTwinH.value.set(f.t ? 12.6 : 16, top / 2, 12.6); stale = dirty = true; zone = viewAt = -1; }
  const spots = id => { const f = core.flats.get(id), own = flats.get(f.kind); return (own?.d ?? null)?.D.spots.map(q => ({ name: q.name, room: q.room, at: q.at, to: q.to, dip: q.dip, eye: f.world(q.at[0], EYE, q.at[1]), look: f.world(q.to[0], EYE + q.dip * Math.hypot(q.to[0] - q.at[0], q.to[1] - q.at[1]), q.to[1]) })) ?? []; };
  const stand = q => { cam.position.set(...q.eye); const t = V3(...q.look).sub(cam.position).normalize(); core.ctl.target.copy(cam.position).addScaledVector(t, .62); cam.lookAt(core.ctl.target); cam.updateMatrixWorld(); return q; };
  const stage = { scene, get look() { return look(); }, before: (dt, c) => frame(dt, c) };

  let entering = 0;
  function frame(dt, c) {
    if (entering) return;
    if (weather > 0 || core.season.moving) { weather -= dt; unseen(dt, false); } s.uTime && 0; const k = lightKey(), moved = !key || k.some((x, i) => Math.abs(x - key[i]) > .0012); if (moved && !job) { key = k; job = { eye: cam.position.clone(), i: 0 }; } else if (!lite && !job && taken.distanceToSquared(cam.position) > 1.2) job = { eye: cam.position.clone(), i: 0 };
    if (job && s.uMix.value === front) side(job.i++); const sun = sunlight(); if (s.uMix.value !== front) { s.uMix.value = sat(s.uMix.value + (front ? dt : -dt) / .4); dirty = true; if (s.uMix.value === front) again = true; } if (FINISH_BUSY()) { dirty = true; again = true; } if (sun) again = true;
    if (dirty) { dirty = false; develop(); } const E = toLocal(cam.position); zone = zoneAt(E.x, E.z); if (s.uRoomMix.value !== viewFront) s.uRoomMix.value = sat(s.uRoomMix.value + (viewFront ? dt : -dt) / .35); else if (!view && (viewAt !== zone && zone !== d.balcony || again)) { view = { zone: zone === d.balcony ? viewAt < 0 ? 0 : viewAt : zone, i: 0 }; again = false; } if (view) around(view.i++);
    dazzle(dt); mirrors(); eye(c); }
  const dazzle = dt => { const g = used(); EYES.now += (g - EYES.now) * (dt > .5 ? 1 : 1 - Math.exp(-dt * 2.2)); };
  let again = false, FINISH_BUSY = () => false;

  // Entries wait for each other. One that is under way ends without a change when leave() is called, one that waits for `until` also when another flat is entered
  let turn = Promise.resolve(), frozen = false; const entries = new Set(), release = () => { if (frozen) delete pipe.render; frozen = false; };
  async function go(id, at, me) {
    try {
      const f = core.flats.get(id); if (!f) throw Error('no flat ' + id); const [own] = await Promise.all([kind(f.kind), warm()]); if (me.off) return null;
      entering = 1; if (on) { frozen = true; pipe.render = () => {}; }        // from flat to flat: the last picture stays
      else was = { target: core.ctl.target.clone(), eye: cam.position.clone() };
      const list = spots(id), q = typeof at === 'object' ? at : list.find(x => x.name === at) ?? list[at] ?? list[0]; set(f, own); first = true; job = { eye: V3(...q.eye), i: 0 }; key = lightKey();
      for (let i = 0; i < 6; i++) { if (!i) { const p = cam.position.clone(); cam.position.copy(job.eye); cam.updateMatrixWorld(); side(job.i++); cam.position.copy(p); cam.updateMatrixWorld(); } else side(job.i++); await nap(); if (me.off) return null; }
      sunlight(); dirty = false; develop(); zone = zoneAt(...(typeof at === 'object' ? toLocal(V3(...q.eye)).toArray().filter((_, i) => i !== 1) : q.at)); const z = zone === d.balcony ? 0 : zone; for (let n = 0; n < 2; n++) { view = { zone: z, i: 0, jump: true }; for (let i = 0; i < 6; i++) around(view.i++); await nap(); if (me.off) return null; }
      const w = r.getRenderTarget(); r.setRenderTarget(pipe.main); const ready = r.compileAsync(scene, cam); r.setRenderTarget(w); await ready; if (me.until) await Promise.race([me.until(), me.stopped]); if (me.off) return null;
      // everything is ready: now the flat takes the place of the city
      dazzle(1); if (!on) Object.assign(was, { near: cam.near, far: cam.far, min: core.ctl.minDistance }); if (cut) cut.on = false; on = true; cam.near = .06; cam.far = 200; cam.updateProjectionMatrix(); core.ctl.minDistance = .05; stand(q); core.stage = stage; return q;
    } finally { entries.delete(me); if (me.off) job = view = null; release(); entering = 0; } }

  const MAXT = r.capabilities.maxTextureSize, own = Math.max;
  const self = {
    scene, spots, stand, get on() { return on; }, get flat() { return flat?.id ?? null; }, get busy() { return photographing; }, u: s, WIDTH, EYE,
    async load(id) { await kind(core.flats.get(id).kind); }, warm, prime,
    // the flat id is entered; at: number or name of a spot, or { eye, look }; returns the spot. The city stays on the screen until everything inside is ready. until: called then, once; the flat waits for the promise it gives back (the flight of the camera, which begins only now: the photographs would make it jerk).
    // null: leave() came before, nothing was changed
    enter(id, at = 0, { until } = {}) { for (const e of entries) if (e.until) e.stop(); const me = { until, off: false }; me.stopped = new Promise(q => { me.stop = () => { me.off = true; q(); }; }); entries.add(me); return turn = turn.catch(() => {}).then(() => go(id, at, me)); },
    // keep: the camera stays where the visitor stands, the page flies it out from there
    leave({ keep = false } = {}) { for (const e of entries) e.stop(); if (!on) return; on = false; core.stage = null; release(); job = view = null; cam.near = was.near; cam.far = was.far; cam.updateProjectionMatrix(); core.ctl.minDistance = was.min; if (!keep) { cam.position.copy(was.eye); core.ctl.target.copy(was.target); } if (cut) cut.on = true; core.shadowsChanged(); },
    // places in the frame of the flat <-> the world
    world: (x, z, y = EYE) => toWorld(x, y, z), local: p => { const q = toLocal(p); return [q.x, q.z, q.y]; }, zone: (x, z) => { const i = zoneAt(x, z); return d.rooms[i].key; }, far: (x, z) => nav.far(x, z), near: (x, z) => nav.near(x, z), way: (a, b) => nav.way(a, b), get rooms() { return d?.rooms ?? []; },
    // every spot is free, looks at something and can be reached from every other one; asked for the flat types that are loaded
    check() { const out = []; for (const [K, { d, nav }] of flats) { const S = d.D.spots.filter(q => q.room !== 'balcony'); for (const q of d.D.spots) if (nav.far(...q.at) < WIDTH) out.push(`${K}: the spot ${q.name} is ${nav.far(...q.at).toFixed(2)} m from the next thing`); for (const q of S.slice(1)) if (!nav.way(S[0].at, q.at)) out.push(`${K}: no way from ${S[0].name} to ${q.name}`); const [W, H] = d.size; if (own(W, H) > MAXT) out.push(`${K}: the light needs ${W} x ${H}`); } return out; },
    look, step() {}, follow(f) { FINISH_BUSY = f; }, get rt() { return rt; }, EYES, get state() { return { zone, viewAt, view: view && { ...view }, viewFront, mix: s.uRoomMix.value, job: job && job.i, city: s.uMix.value, front, again }; }, set again(x) { again = x; dirty = x; },
  };
  // inside, the weather changes while the city is out of sight
  const rain = core.rain; core.rain = (a, now) => { rain.call(core, a, now); weather = 8; };
  return self;
}
