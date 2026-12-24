// How a shader lets its things be changed (things.js). The words it uses stand in every HEAD (glsl.js, NO_THINGS) and mean nothing there: a page without such settings runs exactly the shaders it always had.
//   THING(t)      what the point belongs to (T_NAME; -1: nothing that can be changed). Before all others.
//   DYE(c)        its colour: brightness, colour, saturation, warmth, strength of the pattern. Before light and lamps are counted with it.
//   GLOSS(r,s)    its roughness and shine;   MIRR(x) how much it mirrors, for shaders that do that themselves;   HUE, BRIGHT, STRONG: for glass and water, which have no paint
//   gDress        whose cloth it is: 1 a sofa, 2 a chair, 3 a curtain (interiors/finish.js)
//   gFree         0: a visitor has chosen another colour here, theirs stays (interiors/finish.js)
//   PIC(c,q)      an own picture (pictures.js) in place of the colour; q: the place on the surface in metres, on a wall upwards; FLOOR(q): seen from above, from x and z. Before DYE. PICKED: there is one
//   SIZE          multiplies the place on the surface and the size of a pixel, so that the pattern gets larger or smaller
// With settings (look.json or the address) the materials that carry one of these things get it as numbers in their text. With ?tune, the page inside the panel, all of them read a small picture that can change at any time,
// and they can say which thing a point belongs to (pick) and let one thing light up (hot).
import * as T from '../vendor/three.module.js?v=aa56b5fa';
import { NO_THINGS } from './glsl.js?v=aa56b5fa';
import { THINGS, WIDE, cleanThings } from './things.js?v=aa56b5fa';
import { facts, makeLayers } from './pictures.js?v=aa56b5fa';

const NAMES = Object.keys(THINGS), linear = x => [x >> 16 & 255, x >> 8 & 255, x & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
// light that comes through leaves makes their colour stronger: they get a paler one, so that it looks as it was chosen
const THIN = ['leaf', 'needle', 'shrub', 'grass', 'lawn'], paler = (c, l = lum(c)) => c.map(x => l + (x - l) * .7);
// the five rows of a thing: colour and 1 if one is set; brightness, saturation, strength of the pattern, gloss; warmth, mirror; usual colour, size; number of its picture + 1, its size
function rows(name, q, pics) { const at = pics.indexOf(q.picture) + 1, pic = at ? facts(q.picture) : null, wide = 100 / (q.wide ?? WIDE[name] ?? 100); const w = (q.warm ?? 0) / 100, h = w > 0 ? [1 + .42 * w, 1 + .02 * w, 1 - .50 * w] : [1 + .34 * w, 1 + .05 * w, 1 - .42 * w], l = lum(h), n = k => (q[k] ?? 100) / 100;
  return [...(THIN.includes(name) ? paler : x => x)(linear(q.colour ?? 0)).map(x => Math.min(Math.max(x, .012), .88)), q.colour === undefined ? 0 : 1, n('bright'), n('vivid'), n('pattern'), (q.gloss ?? 0) / 100, ...h.map(x => x / l), n('mirror'), ...linear(pic ? Math.max(pic.mean, 0x010101) : THINGS[name][1]), pic ? 1 : 100 / (q.size ?? 100), at, wide, pic ? wide / pic.tall : wide, 0]; }
const MATHS = `
#define PAINT
${NAMES.map((n, i) => `#define T_${n.toUpperCase()} ${i}`).join('\n')}
int gThing=-1; bool gOn=false; int gDress=0; float gFree=1.; vec4 gDa=vec4(0.), gDb=vec4(1.,1.,1.,0.), gDc=vec4(1.), gDd=vec4(1.), gDe=vec4(0.); vec3 gRaw=vec3(0.);
#define PICKED (gDe.x*gFree>.5)
#define PICTURES
#define ROWS
void dye(inout vec3 c){ gRaw=c; if(!gOn) return; const vec3 L=vec3(.2126,.7152,.0722); float m=dot(gDd.rgb,L), l=max(dot(c,L),1e-4); if(gDb.z!=1.){ float k=pow(clamp(l/m,.02,50.),gDb.z-1.); c*=k; l*=k; } if(gDa.a>0.) c=mix(c,gDa.rgb*(l/m),gDa.a*gFree); if(gDb.y!=1.){ l=dot(c,L); c=max(l+(c-l)*gDb.y,0.); } c=min(c*gDb.x*gDc.rgb,vec3(.97)); }
// how smooth a thing can become: polished in the rooms and on the towers; the ground outside mirrors only the sky, smoother than this it would turn blue
void gloss(inout float r, inout float s){ if(!gOn) return; float least=gThing<=T_DECK?.10:gThing<T_FLOOR?.42:.06; r=gDb.w>0.?mix(r,min(r,least),gDb.w):mix(r,1.,-gDb.w); if(gDc.a!=1.) s=gDc.a<1.?s*gDc.a:max(s,min(s*gDc.a+(gDc.a-1.)*.2,1.)); }
vec3 hue(){ return gOn?gDc.rgb*mix(vec3(1.),clamp(gDa.rgb/gDd.rgb,0.,5.),gDa.a):vec3(1.); }
#define THING(t) thing(t);
#define DYE(c) dye(c);
#define GLOSS(r,s) gloss(r,s);
#define MIRR(x) min((x)*gDc.a,.98)
#define HUE hue()
#define BRIGHT gDb.x
#define STRONG gDb.z
#define SIZE gDd.a
`, f = x => { const s = String(+x.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
// only with ?tune: which thing (uPick 1), its paint without settings (2), a thing lights up; uSkip: things that are looked through
// the rows of a picture go downwards
const PICTURES = `uniform sampler2DArray uPics; void pic(inout vec3 c, vec2 q){ if(PICKED) c=texture(uPics,vec3(q.x*gDe.y,-q.y*gDe.z,gDe.x-1.)).rgb; }
#define PIC(c,q) pic(c,q);
#define FLOOR(q) vec2((q).x,-(q).y)`;
// SEE_PAST: a material one looks through; only through such a thing one can reach for what is behind it
const ASK = `
#ifdef SEE_PAST
#define SEEN_PAST 1.
#else
#define SEEN_PAST 0.
#endif
uniform int uPick, uHot; uniform float uHotK; uniform highp ivec2 uSkip;
void main(){ main0(); if(uPick>0){
#ifdef SEE_PAST
  if(gThing<0) discard;
#else
  if(o.a<.4) discard;
#endif
  if(SEEN_PAST>0.&&gThing>=0&&((gThing<32?uSkip.x>>gThing:uSkip.y>>(gThing-32))&1)==1) discard; o=uPick==1?vec4(float(gThing+1)/255.,SEEN_PAST,0.,1.):vec4(sqrt(clamp(gRaw,0.,1.)),1.); }
  else if(uHotK>.001&&gThing>=0&&gThing==uHot) o.rgb=mix(o.rgb,vec3(1.,.42,.06)*(.25+dot(o.rgb,vec3(.3,.6,.1))*1.2),uHotK*.8); }
`;

// told: called when a picture has come
export function makePaint(live, set, lite, told) {
  let now = cleanThings(set) ?? {}; const u = {}, data = new Float32Array(NAMES.length * 20), layers = makeLayers(T, lite, told), tex = live ? new T.DataTexture(data, 5, NAMES.length, T.RGBAFormat, T.FloatType) : null; if (live) Object.assign(u, { uThings: { value: tex }, uPick: { value: 0 }, uHot: { value: -1 }, uHotK: { value: 0 }, uSkip: { value: new T.Vector2() } });
  Object.assign(u, { uPics: layers.u }); const pics = () => layers.take([...new Set(Object.values(now).map(q => q.picture).filter(Boolean))]), fill = () => { const l = pics(); NAMES.forEach((n, i) => data.set(rows(n, now[n] ?? {}, l), i * 20)); if (tex) tex.needsUpdate = true; }; fill();
  const READ = 'uniform highp sampler2D uThings; void thing(int t){ gThing=t; gOn=t>=0; if(gOn){ gDa=texelFetch(uThings,ivec2(0,t),0); gDb=texelFetch(uThings,ivec2(1,t),0); gDc=texelFetch(uThings,ivec2(2,t),0); gDd=texelFetch(uThings,ivec2(3,t),0); gDe=texelFetch(uThings,ivec2(4,t),0); } else { gDe=vec4(0.); gDb=vec4(1.,1.,1.,0.); gDc=vec4(1.); gDd=vec4(1.); gDa=vec4(0.); } }';
  // the numbers in the text of the shader, only for the things it can meet
  const FIXED = names => `void thing(int t){ gThing=t; gOn=false; gDa=vec4(0.); gDb=vec4(1.,1.,1.,0.); gDc=vec4(1.); gDd=vec4(1.); gDe=vec4(0.); ${names.map(n => { const v = Array.from(rows(n, now[n], pics()), f), four = i => `vec4(${v.slice(i * 4, i * 4 + 4).join()})`; return `if(t==${NAMES.indexOf(n)}){ gOn=true; gDa=${four(0)}; gDb=${four(1)}; gDc=${four(2)}; gDd=${four(3)}; gDe=${four(4)}; }`; }).join(' else ')} }`;
  return {
    live, uniforms: u, names: NAMES, get now() { return now; }, take(s) { now = cleanThings(s) ?? {}; fill(); },
    // the text of a fragment shader as this page needs it; see: a material one looks through
    shader(text, see) {
      if (!text.includes(NO_THINGS)) return text; const has = NAMES.filter(n => new RegExp(`\\bT_${n.toUpperCase()}\\b`).test(text));
      if (!live) { const mine = has.filter(n => now[n]); return mine.length ? text.replace(NO_THINGS, () => MATHS.replace('#define ROWS', FIXED(mine)).replace('#define PICTURES', mine.some(n => now[n].picture) ? PICTURES : '#define PIC(c,q)')) : text; }
      if (!/\bout vec4 o;/.test(text) || text.split('void main()').length !== 2) return text;
      return (see ? '#define SEE_PAST\n' : '') + text.replace(NO_THINGS, () => MATHS.replace('#define ROWS', READ).replace('#define PICTURES', /\bPIC\(/.test(text.replace(NO_THINGS, '')) ? PICTURES : '#define PIC(c,q)')).replace('void main()', 'void main0()') + ASK; },
    // can one ask the points of this material what they are?
    knows: m => live && /\bmain0\b/.test(m.fragmentShader), things: m => m.fragmentShader.split('THING(').length > 2 };
}

// Asks the picture what is seen at a point: the scene is drawn once more into a few points, every thing in its number. Only with ?tune
export function makePicker(core, paint) {
  const { renderer, cam } = core, u = paint.uniforms, N = 9, rt = new T.WebGLRenderTarget(N, N, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), px = new Uint8Array(N * N * 4); let beat = 9;
  // things one looks through hide what is behind them, everything else of that kind (rain, halos, shades) is left out
  function draw(target, what) {
    const scene = core.stage?.scene ?? core.main, back = []; scene.traverse(o => { const m = o.material; if (!m || !o.visible) return; const see = m.transparent || m.blending !== T.NormalBlending; if (!paint.knows(m) || see && !paint.things(m)) { back.push([o, m, m.blending, m.depthWrite]); o.visible = false; } else if (see && m.blending !== T.NoBlending) { back.push([o, m, m.blending, m.depthWrite]); m.blending = T.NoBlending; m.depthWrite = true; } });
    u.uPick.value = what; const a = renderer.getRenderTarget(); try { renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); } finally { u.uPick.value = 0; for (const [o, m, b, d] of back) { o.visible = true; m.blending = b; m.depthWrite = d; } renderer.setRenderTarget(a); } }
  return { names: NAMES,
    // x, y: css pixels of the page; skip: names that are looked through. { name, through: one can see what is behind it }, or null
    at(x, y, skip = []) {
      const s = renderer.domElement.getBoundingClientRect(), k = core.scale, w = Math.round(s.width * k), h = Math.round(s.height * k); u.uSkip.value.set(0, 0); for (const n of skip) { const i = NAMES.indexOf(n); if (i < 32) u.uSkip.value.x |= 1 << i; else u.uSkip.value.y |= 1 << i - 32; }
      const v = cam.view?.enabled ? { ...cam.view } : null, by = v ? [v.offsetX * w / v.fullWidth, v.offsetY * h / v.fullHeight] : [0, 0]; cam.setViewOffset(w, h, by[0] + Math.round((x - s.left) * k) - (N >> 1), by[1] + Math.round((y - s.top) * k) - (N >> 1), N, N);
      try { draw(rt, 1); } finally { if (v) cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); else cam.clearViewOffset(); } renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); u.uSkip.value.set(0, 0);
      const mid = px[((N * N) >> 1) * 4], many = new Map(); const say = i => ({ name: NAMES[px[i * 4] - 1], through: px[i * 4 + 1] > 127 }); if (mid) return say((N * N) >> 1); for (let i = 0; i < N * N; i++) if (px[i * 4]) many.set(px[i * 4], [(many.get(px[i * 4])?.[0] ?? 0) + 1, i]); const best = [...many.values()].sort((a, b) => b[0] - a[0])[0]; return best ? say(best[1]) : null; },
    // a thing lights up twice, so that one sees what belongs to it; its colours are left alone afterwards
    show(name) { u.uHot.value = NAMES.indexOf(name); beat = 0; }, hold(name) { u.uHot.value = name ? NAMES.indexOf(name) : -1; beat = name ? -1 : 9; },
    step(dt) { if (beat < 0) { u.uHotK.value = .6; return; } if (beat >= 9) { u.uHotK.value = 0; return; } beat += dt; const t = beat / .55; u.uHotK.value = t < 2 ? Math.sin(t * Math.PI) ** 2 : 0; if (t >= 2) beat = 9; },
    // which thing every point of a small picture of the view shows (its number + 1, in the first of four bytes); is there anything of this thing in view?
    ids(w, h) { const t = new T.WebGLRenderTarget(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), a = new Uint8Array(w * h * 4); draw(t, 1); renderer.readRenderTargetPixels(t, 0, 0, w, h, a); t.dispose(); return a; }, sees(name) { const a = this.ids(320, 180), id = NAMES.indexOf(name) + 1; for (let i = 0; i < a.length; i += 4) if (a[i] === id) return true; return false; },
    // for test/colours.js: the mean paint of every thing in this view, without settings
    colours(w = 960, h = 540) {
      const t = new T.WebGLRenderTarget(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), a = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4); draw(t, 1); renderer.readRenderTargetPixels(t, 0, 0, w, h, a); draw(t, 2); renderer.readRenderTargetPixels(t, 0, 0, w, h, b); t.dispose();
      const sum = {}; for (let i = 0; i < w * h; i++) { const n = NAMES[a[i * 4] - 1]; if (!n) continue; const q = sum[n] ??= [0, 0, 0, 0]; for (let j = 0; j < 3; j++) q[j] += (b[i * 4 + j] / 255) ** 2; q[3]++; } return sum; } };
}
