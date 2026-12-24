// The open storey seen from above: every flat of it with walls cut at 1.5 m, floors, furniture. One flat type is one pair of meshes (rooms, things), copied to where core.flats says.
// The two public storeys at the top are drawn the same way, each as one more type with one copy (halls.py).
import * as T from '../../vendor/three.module.js?v=aa56b5fa';
import { AIR, DEVELOP, EVE, FINISH_GLSL, HEAD, LAMPS, LIGHT, SKIN, SURFACE } from './look.js?v=aa56b5fa';
import { FINISH } from './finish.js?v=aa56b5fa';
import { OUTDOOR } from './data.js?v=aa56b5fa';
import { MELT } from '../towers/shaders.js?v=aa56b5fa';

const HALLS = ['T1L', 'T2L'], hallsOf = ({ plan, site }) => plan.towers.flatMap((q, t) => q.storeys.flatMap((s, n) => { if (!HALLS.includes(s)) return []; const [x, z] = site.world(...q.at); return [{ id: s, kind: s, t, n, origin: [x, q.y[n], z], yaw: site.yaw }]; }));
const LIFT = .014, MAX = 6, V3 = (...a) => new T.Vector3(...a), v = x => ({ value: x });        // over the screed of the towers; copies of a flat type at once
const PLACE = `in vec4 iA, iB; centroid out vec3 vP, vN; flat out vec4 vI; mat3 yaw(){ float c=cos(iA.w), s=sin(iA.w); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); }
`;
const ROOM_V = HEAD + PLACE + `invariant gl_Position; in vec3 position; in vec4 aN, aL; in vec2 aS; centroid out vec2 vL, vS; flat out ivec2 vK;
void main(){ int m=int(aN.w+.5); vec3 n=aN.xyz/127., q=position; if(m!=13) q+=n*.004; q.y+=${LIFT}; mat3 R=yaw(); vP=R*q+iA.xyz; vN=R*n; vL=aL.xy/64.; vS=aS/1000.; vK=ivec2(m,int(aL.z+.5)); vI=iB; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const THING_V = HEAD + PLACE + AIR + `invariant gl_Position; in vec3 position; in vec4 aN, aC, aS, aR; in vec2 aG; centroid out vec4 vC, vE; centroid out vec3 vG; flat out ivec4 vK; flat out ivec2 vW; flat out vec2 vB;
void main(){ int k=int(aN.w+.5), r=int(aR.x+.5); vec3 n=aN.xyz/127., q=position; mat3 R=yaw(); vE=air(r,q+n*.05,n); q.y+=${LIFT}; vP=R*q+iA.xyz; vN=R*n; vC=vec4(aC.rgb*aC.rgb,aC.a); vG=vec3(aG*1e-4,aS.w/255.); vK=ivec4(k,int(aS.y+.5),int(aS.z+.5),int(aS.x+.5)); vW=ivec2(int(aR.z+.5),r); vB=vec2(aR.y,aR.w*aR.w/255.)/255.; vI=iB; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
#ifdef DEPTH
  if(k==5||k==9) gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
// e: what the baking says, rgb light of the lamps, a how open the place is
const LIT = `
centroid in vec3 vP, vN; flat in vec4 vI; out vec4 o;       // vI: tower, how far the storey has melted away, the level it is cut at, how grey
${MELT}void cutAway(){ if(vP.y>vI.z||vI.y>0.&&melt()<vI.y) discard; }
vec3 open(vec3 P, Surf s, vec4 e){ vec3 V=normalize(cameraPosition-P), N=s.N; float sh=sunShadow(P,N), nl=max(dot(N,uSunDir),0.), a=e.a*s.ao; vec3 sky=mix(hzn(N),uZenith,.42+.22*N.y), sun=uSunCol*sh;
  vec3 c=s.alb*(sun*nl+sky*uAmb.x*a+(uSunCol*max(uSunDir.y,0.)*.30+sky*.22)*vec3(1.,.90,.76)*(1.-e.a)*s.ao+e.rgb*mix(1.,s.ao,.5)); float f=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.);
  if(s.spec>.05) c+=(sun*ggx(N,V,uSunDir,max(s.rough,.12),.04)+skyCol(reflect(-V,N))*f*(1.-s.rough)*a)*s.spec; c+=s.emi;
  // the chosen flat stands out, the others step back
  float l=dot(c,vec3(.25,.6,.15)); return mix(c,mix(vec3(l),c,.45)*mix(vec3(.60,.62,.66),vec3(.42,.44,.50),uNight),vI.w); }
`;
const ROOM_F = HEAD + LIGHT + SURFACE + FINISH_GLSL + SKIN + AIR + LIT + `centroid in vec2 vL, vS; flat in ivec2 vK;
void main(){ cutAway(); vec3 N=normalize(vN); float px=max(length(dFdx(vP)),length(dFdy(vP))); Skin k=skin(vK.x,vS,vK.y,px); vec4 e=vK.x==13?vec4(0.,0.,0.,1.):texture(uMap,vL/uMapSize); if(vK.x==11) k.c*=0.;
#ifndef LITE
  vec3 n_=bumped(vP,N,k.h); if(k.h!=0.) N=n_;
#endif
  o=vec4(open(vP,Surf(k.c,N,k.rough,k.spec,1.,0.,vec3(0.)),e),1.); }`;
const THING_F = HEAD + LIGHT + `float gLamp=0.;\n` + SURFACE.replaceAll('uLampOn', 'gLamp') + FINISH_GLSL + LIT + `centroid in vec4 vC, vE; centroid in vec3 vG; flat in ivec4 vK; flat in ivec2 vW; flat in vec2 vB;
void main(){ cutAway(); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; gLamp=uLampOn; float px=max(length(dFdx(vP)),length(dFdy(vP))); vec3 c=dress(vW.x&7,vC.rgb,vB.y);
#ifdef PAINT
  gDress=vW.x&7; gFree=clothFree(vW.x&7);
#endif
  Surf s=furn(vK,c,vC.a,vP,N,vG.xy,vG.z,vB.x,px); if(gA<.02) discard; o=vec4(open(vP,s,vE),gA); }`;
const SHADE = HEAD + 'out vec4 o; void main(){ o=vec4(1.); }';
// first only the depth of the storey: then the costly colour is computed once for a pixel, also for what the towers draw under it. While the storey opens the plane still cuts through it and it melts: then this one, which leaves the same points out
const SHADE_CUT = HEAD + `centroid in vec3 vP; flat in vec4 vI; out vec4 o; ${MELT}void main(){ if(vP.y>vI.z||vI.y>0.&&melt()<vI.y) discard; o=vec4(1.); }`;

export function makeCut(core, load, { towers } = {}) {
  const { renderer: r, u, lite, main, shSt } = core, tri = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), kinds = new Map(), theirs = (towers?.planting ?? []).filter(q => q.t < 2 && OUTDOOR.test(q.kind)), taken = new Map(), fade = new Map();
  const halls = hallsOf(core), rooms = (t, n) => [...core.flats.on(t, n), ...halls.filter(h => h.t === t && h.n === n)];
  let every = false, now = null, chosen = null, key = '', lightKey = '', on = true;

  // a flat type: its two or three meshes and its picture of the light
  const making = new Map(), kind = K => making.get(K) ?? (making.set(K, make(K).catch(e => { making.delete(K); throw e; })), making.get(K));
  async function make(K) {
    const d = await load(K), [w, h] = d.size, lit = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const own = { uMap: v(lit.texture), uMapSize: v(new T.Vector2(w, h)), uAir: v(Array.from({ length: d.air.length / 4 }, (_, i) => new T.Vector4(...d.air.subarray(i * 4, i * 4 + 4)))), uDark: v(d.dark), uBalcony: v(d.balcony), ...FINISH }, two = { side: T.DoubleSide };
    const dev = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: DEVELOP, depthTest: false, depthWrite: false, uniforms: { uSheet: v(d.light), uParts: v(Array.from({ length: d.at.length / 4 }, (_, i) => new T.Vector4(...d.at.subarray(i * 4, i * 4 + 4)))), uSide: v([0, 1, 2, 3].map(() => V3())), uStrip: v([0, 1, 2].map(() => V3())), uFm: FINISH.uFm, uWc: FINISH.uWc, uAlb: v(new T.Vector2(...d.albedo)), uDayK: v(0), uLampA: v(0), uLampB: v(0), uHue: v(core.tuned.hue) } }), scene = new T.Scene(), q = new T.Mesh(tri, dev); q.frustumCulled = false; scene.add(q);
    const mR = core.mk(ROOM_V, ROOM_F, own), mT = core.mk(THING_V, THING_F, own, { ...two, alphaToCoverage: true }), dR = core.mk(ROOM_V, SHADE, own, two), dT = core.def({ DEPTH: 1 }, core.mk(THING_V, SHADE, own, two)), zR = core.mk(ROOM_V, SHADE, own, { colorWrite: false }), zT = core.def({ DEPTH: 1 }, core.mk(THING_V, SHADE, own, { ...two, colorWrite: false })), cR = core.mk(ROOM_V, SHADE_CUT, own, { colorWrite: false }), cT = core.def({ DEPTH: 1 }, core.mk(THING_V, SHADE_CUT, own, { ...two, colorWrite: false })), data = new Float32Array(MAX * 8), row = [['iA', 4, 0], ['iB', 4, 4]];
    const put = (g, m, s, z) => { const G = core.inst(g, data.slice(), 8, row, true); G.instanceCount = 0; core.add(G, z, main, -5); core.add(G, m, main, 2); core.add(G, s, shSt); for (const o of G.userData.objs) o.visible = false; return G; }, parts = [put(d.cut, mR, dR, zR), put(d.cutThings, mT, dT, zT)]; await core.breath(); if (d.cutOut) parts.push(put(d.cutOut, mT, dT, zT));
    parts.forEach((g, i) => { g.userData.first = i ? [zT, cT] : [zR, cR]; });
    const o = { K, d, lit, dev, scene, parts, n: 0, show(list) { if (!list.length && !this.n) return; this.n = list.length; parts.forEach((g, i) => { const l = i === 2 ? list.filter(q => !q.taken) : list; g.userData.b.array.set(l.flat()); core.upload(g, l.length); for (const m of g.userData.objs) m.visible = l.length > 0; }); } };
    // the first time a mesh is drawn it goes to the card: do it now, not when somebody opens the storey
    const t = core.pipe.main.clone(), s = new T.Scene(), cam = new T.PerspectiveCamera(); t.setSize(8, 8); for (const g of parts) for (const q of g === parts[0] ? [zR, cR, mR] : [zT, cT, mT]) { const m = new T.Mesh(g, q); m.frustumCulled = false; s.add(m); g.instanceCount = 1; } develop(o); r.setRenderTarget(t); await r.compileAsync(s, cam); r.setRenderTarget(t); r.render(s, cam); r.setRenderTarget(null); t.depthTexture?.dispose(); t.dispose(); for (const g of parts) g.instanceCount = 0; kinds.set(K, o); return o; }

  function develop(o) { const q = o.dev.uniforms, l = u.uLampOn.value * core.tuned.rooms; q.uLampA.value = q.uLampB.value = l * 2.1; const was = r.getRenderTarget(); r.setRenderTarget(o.lit); r.render(o.scene, core.cam); r.setRenderTarget(was); }

  // the towers furnish a share of the balconies (planting); there ours stay away
  function furnished(f) { if (!taken.has(f.id)) { const d = kinds.get(f.kind)?.d; if (!d?.cutOut) return false; const P = theirs.filter(q => q.t === f.t && q.n === f.n), mine = d.D.rows.filter(q => q.r === d.balcony).map(q => f.world(...q.p)); taken.set(f.id, P.some(q => mine.some(m => Math.hypot(m[0] - q.p[0], m[2] - q.p[2]) < 2.2))); } return taken.get(f.id); }

  // a row of the towers' planting that stands on the balcony of a flat, where the flat has furniture of its own: a piece or a tree in a pot. What grows in built planters, the public terrace and the roof gardens stay theirs
  function takes({ kind, p, t, n, s = 1 }) {
    if (t > 1 || !(OUTDOOR.test(kind) || kind === 'tree' && s < .3)) return false;
    return core.flats.on(t, n).some(f => { const o = kinds.get(f.kind)?.d.D.full; if (!o) return false; const c = Math.cos(f.yaw), w = Math.sin(f.yaw), X = p[0] - f.origin[0], Z = p[2] - f.origin[2], x = c * X - w * Z, z = w * X + c * Z; let odd = false;
      o.forEach(([a, b], i) => { const [d, e] = o[(i + 1) % o.length]; if (b > z !== e > z && x < a + (z - b) * (d - a) / (e - b)) odd = !odd; }); return odd; }); }

  // which storeys are drawn: all one can look into at the moment (towers: cut.open); without the towers the one that was asked for
  function write() {
    const rows = {}; if (now && on) for (const c of now.open ?? [{ ...now, up: 0, gone: 0, top: now.y ?? 1e5 }]) for (const f of rooms(c.t, c.n)) { const k = fade.get(f.id) ?? (chosen && c.t === chosen.t && c.n === chosen.n && f.id !== chosen.id ? 1 : 0); const row = [f.origin[0], f.origin[1] + c.up, f.origin[2], f.yaw, c.t, c.gone, c.top, k]; row.taken = !every && furnished(f); (rows[f.kind] ??= []).push(row); }
    // a flat that only turns grey throws the same shadow
    const k = JSON.stringify(rows); if (k === key) return; const bare = x => x.replace(/,[^,\]]*\]/g, ''), same = bare(key) === bare(k); key = k; for (const [K, o] of kinds) o.show((rows[K] ?? []).slice(0, MAX)); if (!same && !towers?.moving) core.shadowsChanged(); }

  return {
    ready: Promise.resolve(), // a type that does not come leaves the others alone; the error is told at the end
    async load(list) { let bad = null; for (const K of list) { if (!kinds.has(K)) try { await kind(K); key = ''; } catch (e) { bad = e; } await core.breath(); } write(); if (bad) throw bad; }, kinds, halls, types: (t, n) => [...new Set(rooms(t, n).map(f => f.kind))],
    takes,
    // true: ours stand on every balcony; for a page that hides those of the towers on the open storey (index.js: outdoors)
    set outdoor(x) { every = !!x; key = ''; write(); },
    show(c) { now = c; write(); }, get chosen() { return chosen?.id ?? null; }, set on(x) { on = x; write(); },
    choose(id) { const was = chosen; chosen = id ? core.flats.get(id) : null; if (was !== chosen) for (const f of [...was ? core.flats.on(was.t, was.n) : [], ...chosen ? core.flats.on(chosen.t, chosen.n) : []]) if (!fade.has(f.id)) fade.set(f.id, was && was.t === f.t && was.n === f.n && was.id !== f.id ? 1 : 0); },
    step(dt, dressed) {
      const still = !now?.old && (now?.k ?? 1) > .999; for (const o of kinds.values()) for (const g of o.parts) { const q = g.userData.objs[0]; q.visible = g.instanceCount > 0; q.material = g.userData.first[still ? 0 : 1]; }
      for (const [id, k] of fade) { const f = core.flats.get(id), g = chosen && chosen.t === f.t && chosen.n === f.n && id !== chosen.id ? 1 : 0, x = k + Math.sign(g - k) * Math.min(Math.abs(g - k), dt / .28); if (x === g) fade.delete(id); else fade.set(id, x); if (x === g || x !== k) key += ' '; } if (key.endsWith(' ') || now) write();
      const l = `${u.uLampOn.value.toFixed(3)} ${core.tuned.rooms.toFixed(2)} ${core.tuned.hue.x.toFixed(2)} ${core.tuned.hue.z.toFixed(2)}`; if (now && (l !== lightKey || dressed)) { lightKey = l; for (const o of kinds.values()) develop(o); } },
  };
}
