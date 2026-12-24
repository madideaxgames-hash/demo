// The heart of every page: the drawing card, the uniforms all materials share, the scenes, sky, sun, lamps, seasons, rain, shadows and the frame.
// It knows nothing about a project. The parts of a scene (parts/<name>/index.js) are built with it: build(core, options).
import * as T from '../vendor/three.module.js?v=aa56b5fa';
import { OrbitControls } from '../vendor/OrbitControls.js?v=aa56b5fa';
import { makeMaterials } from './materials.js?v=aa56b5fa';
import { Pipeline } from './pipeline.js?v=aa56b5fa';
import { clockOf, setTime, sunOf } from './light.js?v=aa56b5fa';
import { unpack } from './knobs.js?v=aa56b5fa';
import { makeTune } from './tune.js?v=aa56b5fa';
import { makePaint, makePicker } from './paint.js?v=aa56b5fa';
import { known, put } from './pictures.js?v=aa56b5fa';
import { bakeSky } from './skylight.js?v=aa56b5fa';
import { isLite, bakeNoise, breath } from './lite.js?v=aa56b5fa';
import { Season, NAMES, makeAir } from './season.js?v=aa56b5fa';
import { Around } from './around.js?v=aa56b5fa';
import { bytes, early, json, loadPack, picture } from './pack.js?v=aa56b5fa';
import { makeFlats } from './flats.js?v=aa56b5fa';
import { honest } from './honest.js?v=aa56b5fa';
import { Field, ROW, ROWS, row } from './field.js?v=aa56b5fa';
import { SOLID_V, SOLID_F, DEPTH, KIND } from './solid.js?v=aa56b5fa';
export { T, Field, ROW, ROWS, row, KIND };

// a box as geometry for solid.js: size, middle, kind, linear colour
export function box(w, h, d, x, y, z, kind, c) {
  const g = new T.BoxGeometry(w, h, d).toNonIndexed(), n = g.attributes.normal, N = new Int8Array(n.count * 4), C = new Uint8Array(n.count * 4); for (let i = 0; i < n.count; i++) { N.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, kind], i * 4); C.set([...c.map(q => Math.sqrt(q) * 255), 255], i * 4); }
  g.translate(x, y, z); const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('aN', new T.BufferAttribute(N, 4)); o.setAttribute('aC', new T.BufferAttribute(C, 4, true)); return o; }

const v = x => ({ value: x }), V3 = (...a) => new T.Vector3(...a);
// the piece of the city that gets the fine light: middle, axes and size, metres (the same for all projects on this piece)
const TILE = { size: [391.95, 300.36], east: [.9973343, .0729676], south: [-.0729789, .9973335] };

// first(lite): the files the page wants at the start, all asked for at once; told(x): how many of them are here, 0..1
export async function makeCore({ canvas, project = 'aphelion', tile = TILE, ring = 0, first = null, told = () => {} }) {
  const Q = new URLSearchParams(location.search), base = new URL(`../projects/${project}/`, import.meta.url), at = file => new URL(file, base).href, planned = json(at('plan.json')), mine = () => json(at('look.json')), looks = Q.has('look') ? unpack(Q.get('look')) : mine().then(q => unpack(q.look)).catch(e => { console.warn('the usual light:', e.message); return {}; }); planned.catch(() => {}); known(async () => Object.fromEntries(Object.entries((await mine()).pics ?? {}).map(([n, f]) => [n, at(f)])));
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); renderer.autoClear = false; renderer.info.autoReset = false; renderer.setClearColor(0, 0); renderer.sortObjects = true;
  // The browser took the card away and gave it back (the driver fell, a phone needed the memory): everything the page had drawn on it is gone, the trees far away, the light of the rooms. It begins anew at the same hour and season,
  // the flat stands in the address. Not more than twice in a minute: a card that keeps falling must not turn the page into a wheel
  let state = null; { const S = 'card-back', got = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, now = got(S + '-now'); try { sessionStorage.removeItem(S + '-now'); } catch { /* nothing was kept */ } for (const [k, x] of Object.entries(now ?? {})) Q.set(k, x);
    canvas.addEventListener('webglcontextrestored', () => { renderer.setClearColor(0, 0); const times = (got(S) ?? []).filter(x => Date.now() - x < 6e4); if (times.length > 1) return; try { sessionStorage.setItem(S, JSON.stringify([...times, Date.now()])); if (state) sessionStorage.setItem(S + '-now', JSON.stringify(state())); } catch { return; } location.reload(); }); }
  const dim = honest(renderer.getContext()); if (dim < 1) { document.documentElement.classList.add('dim'); document.documentElement.style.setProperty('--undim', (1 / dim).toFixed(3)); }       // a dark theme that darkens pictures
  const lite = isLite(renderer), [W, H] = tile.size, E = tile.east, S = tile.south, nw = [-(E[0] * W + S[0] * H) / 2, -(E[1] * W + S[1] * H) / 2]; document.documentElement.classList.toggle('lite', lite);
  const soon = (list, told) => early(list.map(at), told), begun = first ? Promise.resolve(first(lite)).then(l => soon(l, told)) : Promise.resolve(); begun.catch(() => {}); const plan = await planned, usual = await looks;
  const blank = (r, g, b, a) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
  const u = { uTime: v(0), uNight: v(0), uLampOn: v(0), uOrigin: v(V3(-201.625, 0, 0)), uSunDir: v(V3(0, 1, 0)), uSunCol: v(V3()), uZenith: v(V3()), uHorizon: v(V3()), uBounce: v(V3()), uAway: v(V3()), uSunAt: v(V3(0, 1, 0)), uClouds: v(0), uVoid: v(V3()), uClear: v(new T.Vector4(1, 1, 1, 5)), uGlow: v(V3()),
    uTile: v(new T.Vector4(nw[0], nw[1], W, H)), uTileAxis: v(new T.Vector4(E[0], E[1], S[0], S[1])), uShadow: v(null), uShadowDyn: v(null), uShadowMat: v(new T.Matrix4()), uShadowPx: v(new T.Vector2()),
    uMask: v(blank(0, 0, 0, 0)), uLampGrid: v(null), uLampData: v(null), uGrid: v(V3()), uFog: v(.0005), uHaze: v(2400), uWinGlow: v(V3(1.9, 1.9, 1.9)), uLamp: v(V3(1, 1, 1)), uOwn: v(V3(1, 1, 1)), uCover: v(1), uLit: v(.42), uWind: v(1), uMoonDir: v(V3(-.52, .60, .48).normalize()), uDisc: v(1), uInvVP: v(new T.Matrix4()),
    uSkyA: v(null), uSkyB: v(null), uAmb: v(V3(1.42, 1.05, .65)), uRefl: v(null), uReflMat: v(null), uReflOn: v(1), uRain: v(0), uWet: v(0), uSnow: v(0), uFall: v(0), uBare: v(0), uPile: v(0), uCarOn: v(0), uNoise: v(null), uFbm: v(null), uShadowFar: v(null), uFarMat: v(new T.Matrix4()), uPool: v(blank(0, 0, 0, 0)), uRing: v(ring), uLampTop: v(100), uSiteAx: v(new T.Vector4(1, 0, 0, 1)), uSiteR: v([new T.Vector4(0, 1e5, 0, 0), new T.Vector4(0, 1e5, 0, 0)]) };
  const pipe = new Pipeline(renderer, u, lite), paint = makePaint(Q.has('tune'), usual.things, lite, () => { tune.touch(); }); Object.assign(u, paint.uniforms); const mat = makeMaterials(u, lite, paint), look = {}, tune = makeTune(u, look); tune.take(usual); if (lite) bakeNoise(renderer, u); u.uRefl.value = pipe.refl.texture; u.uReflMat.value = pipe.reflMat; const mk = mat.mk;
  const scenes = Object.fromEntries(['main', 'refl', 'ground', 'twin', 'shSt', 'shDy', 'shFar'].map(k => { const s = new T.Scene(); s.matrixWorldAutoUpdate = false; return [k, s]; })), { main, refl, shSt, shDy, shFar } = scenes;
  for (const t of [pipe.shadow, pipe.shadowDyn, pipe.shadowFar]) { renderer.setRenderTarget(t); renderer.clear(); }
  const texture = async (file, o = {}) => { const t = new T.Texture(await picture(at('assets/' + file))); Object.assign(t, { flipY: false, colorSpace: T.NoColorSpace, ...o }); t.needsUpdate = true; return t; };

  // one interleaved buffer for the copies; attributes by [name, size, offset]
  const inst = (geo, data, stride = ROW, attrs = ROWS, dynamic = false) => {
    const g = new T.InstancedBufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a); if (geo.index) g.setIndex(geo.index); const b = new T.InstancedInterleavedBuffer(data instanceof Float32Array ? data : new Float32Array(data), stride, 1); if (dynamic) b.setUsage(T.DynamicDrawUsage);
    for (const [n, s, o] of attrs) g.setAttribute(n, new T.InterleavedBufferAttribute(b, s, o)); g.instanceCount = data.length / stride; g.userData.b = b; return g; };
  const upload = (g, n) => { const b = g.userData.b; g.instanceCount = n; b.clearUpdateRanges(); if (n) { b.addUpdateRange(0, n * b.stride); b.needsUpdate = true; } };
  // tree: a thing whose crown lets light through (for the light of the sky under it)
  const add = (g, m, to, order = 0, tree = false) => { for (const s of [to].flat()) { if (!s) continue; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = false; o.userData.tree = tree; s.add(o); (g.userData.objs ??= []).push(o); } return g; };
  const two = { side: T.DoubleSide }, def = (d, m) => { Object.assign(m.defines, d); return m; }, solid = def({ INST: 1, SWAY: 1 }, mk(SOLID_V, SOLID_F, {}, two)), solidDepth = def({ INST: 1, SWAY: 1 }, mk(SOLID_V, DEPTH, {}, two)), plain = mk(SOLID_V, SOLID_F, {}, two), plainDepth = mk(SOLID_V, DEPTH, {}, two);
  const rand = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const A = plan.site.angle, U = [Math.cos(A), Math.sin(A)], site = { yaw: -A, world: (a, b) => [a * U[0] - b * U[1], a * U[1] + b * U[0]], local: (x, z) => [x * U[0] + z * U[1], -x * U[1] + z * U[0]] };

  // street lamps and other lights that shine on things: { p: [x, y, z], r: reach, c: [r, g, b], cone: 1 shines down, glow: size of the halo }; not more than 250
  const lights = [], quad = new T.BufferGeometry(); quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  function shine() {
    const l = lights.slice(0, 250), n = Math.max(l.length, 1), a = new Float32Array(n * 8), gd = new Float32Array(n * 8); if (lights.length > 250) console.warn('more than 250 lights:', lights.length); l.forEach((q, i) => { a.set([...q.p, q.r], i * 4); a.set([q.c[0] * .66, q.c[1] * .53, q.c[2] * .42, q.cone ?? 0], (n + i) * 4); const m = Math.max(...q.c); gd.set([...q.p, q.glow ?? 0, ...q.c.map((x, j) => x / m * [1, .82, .62][j] * (q.cone ? 2.2 : 1.5)), 1], i * 8); });
    const t = new T.DataTexture(a, n, 2, T.RGBAFormat, T.FloatType); t.needsUpdate = true; u.uLampData.value = t; u.uLampTop.value = l.reduce((m, q) => Math.max(m, q.p[1] + q.r * (q.cone ? .053 : 1)), 0);
    const cs = 4, gx = Math.ceil(W / cs), gy = Math.ceil(H / cs), b = new Uint8Array(gx * 2 * gy * 4).fill(255); u.uGrid.value.set(gx, gy, 0);
    for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { const px = nw[0] + E[0] * (x + .5) * W / gx + S[0] * (y + .5) * H / gy, pz = nw[1] + E[1] * (x + .5) * W / gx + S[1] * (y + .5) * H / gy, near = [];
      l.forEach((q, i) => { const d = Math.hypot(q.p[0] - px, q.p[2] - pz); if (d < q.r + cs * .75) near.push([Math.max(...q.c) * (1 - d / (q.r + cs)) ** 2 / (d * d + 9), i]); }); near.sort((p, q) => q[0] - p[0]); near.slice(0, 8).forEach((q, k) => { b[((y * gx * 2) + x * 2 + (k >> 2)) * 4 + (k & 3)] = q[1]; }); }
    const g = new T.DataTexture(b, gx * 2, gy, T.RGBAFormat, T.UnsignedByteType); g.needsUpdate = true; u.uLampGrid.value = g; if (l.some(q => q.glow)) add(inst(quad, gd, 8, [['iA', 4, 0], ['iC', 4, 4]]), mat.glow, [main, refl], 20);
  }

  // rain, snow, falling leaves
  const card = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.instanceCount = 0; return g; }, ru = { uBoxR: v(new T.Vector4(0, 0, 0, 30)), uPxl: v(.001) }, su = { uBoxR: v(new T.Vector4(0, 0, 0, 30)), uPxl: ru.uPxl };
  const drops = add(card(), mat.rain(ru), main, 30), splash = add(card(), mat.splash(su), main, 25), season = new Season(u, 0), air = makeAir({ mat, card, add, main, lite }), fwd = V3(); let rainOn = Q.has('rain'), rainK = rainOn ? 1 : 0, wetK = rainK, time = +(Q.get('t') ?? 14.72), play = false;
  const applyTime = t => { time = ((t % 24) + 24) % 24; tune.apply(setTime(time, u, look, u.uRain.value, season.light)); };
  function rainStep(dt, d) {
    const a = rainK; rainK = Math.min(Math.max(rainK + (rainOn ? dt : -dt) / 2.5, 0), 1); wetK = Math.min(Math.max(wetK + (rainOn ? dt / 5 : rainK > 0 ? 0 : -dt / 22), 0), 1); u.uRain.value = rainK * rainK * (3 - 2 * rainK); const cold = season.light.snow, w = wetK * wetK * (3 - 2 * wetK), warm = Math.min(Math.max(1 - cold * 1.6, 0), 1); u.uWet.value = w * warm; u.uPile.value = w * cold; if (a !== rainK) applyTime(time);
    const f = cam.getWorldDirection(fwd), px = 2 * Math.tan(cam.fov * Math.PI / 360) / pipe.size.y; air(season, rainK * Math.min(Math.max(cold * 1.6 - .6, 0), 1), cam, f, d, px); drops.instanceCount = rainK > 0 ? Math.round((lite ? 7000 : 12000) * rainK * warm) : 0; splash.instanceCount = 0; if (!drops.instanceCount) return;
    const z = Math.min(Math.max(d * .75, 26), 190); ru.uBoxR.value.set(cam.position.x + f.x * z * .5, Math.max(cam.position.y + f.y * z * .5, z * .42), cam.position.z + f.z * z * .5, z); ru.uPxl.value = px;
    if (cam.position.y < 30 && warm > .9) { splash.instanceCount = 2600; const t = Math.min(f.y < -.05 ? cam.position.y / -f.y : 22, 22), l = Math.hypot(f.x, f.z) || 1, k = Math.min(t * l, 22); su.uBoxR.value.set(cam.position.x + f.x / l * k, 0, cam.position.z + f.z / l * k, 34); }
  }

  // the clouds: four grey pictures one under another -> the four numbers of a point
  const clouds = async file => { const i = (await texture(file)).image, c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const p = x.getImageData(0, 0, i.width, i.height).data, w = i.width, h = i.height / 4, d = new Uint8Array(w * h * 4); for (let k = 0; k < 4; k++) for (let j = 0, o = k * w * h; j < w * h; j++) d[j * 4 + k] = p[(o + j) * 4];
    const t = new T.DataTexture(d, w, h); Object.assign(t, { wrapS: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true }); return t; };
  const skyM = mat.sky({ uSkyPic: v(await clouds('sky.webp')) }); add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), skyM, [main, refl], 10); pipe.onCamera = c => { u.uInvVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).invert(); skyM.uniformsNeedUpdate = true; };
  const cam = new T.PerspectiveCamera(32, 1, .3, 8000), ctl = new OrbitControls(cam, canvas); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: .6, maxDistance: 900, maxPolarAngle: 1.56, zoomToCursor: true, rotateSpeed: .55 });

  // the surroundings outside the piece: r metres to their edge; pool: a picture of the light of their lamps (2048 m wide). Things of the scene shFar throw a coarse shadow over everything
  let disc = null; const farKey = V3(); const setRing = (r, pool) => { u.uRing.value = r; if (pool) u.uPool.value = pool; disc = Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * r, Math.sin(i / 12 * Math.PI) * r]); };
  // what glass mirrors: towers [{ x, z, top }] (two), hide: objects that are not in the pictures taken from the middle; objects of the scene twin are what one tower sees of the other. Returns the uniforms for the glass (uEnv, uEnv2, uTwin ..., engine/around.js)
  let around = null; const glass = (towers, hide) => { around = new Around(renderer, lite); around.scene = scenes.twin; around.ground = scenes.ground; around.place(towers); around.bind({ refl, u, movers: core.movers, towers: hide, onCamera: c => pipe.onCamera(c) }); return around.u; };
  const lightKey = () => [u.uSunDir.value.x, u.uSunDir.value.y, u.uSunDir.value.z, u.uNight.value, u.uLampOn.value, u.uRain.value * .3, u.uSnow.value * .3, u.uFall.value * .3, tune.no]; let busy = false, was = false;

  // shadows: the still things again when the sun or the region moved, the moving ones every frame
  const sunKey = V3(); let region = null, dirty = true, farOld = true, top = 98, tops = [], tick = 0, mirrored = null;
  function shadows() {
    const F = core.focus, t = F ?? ctl.target, d = core.wide ? 1e3 : F ? F.d : cam.position.distanceTo(ctl.target), h = d > 230 ? 0 : Math.max(d * 1.35, 9), w = { x: h ? t.x : 0, z: h ? t.z : 0, h }, moved = !region || (w.h > 0) !== (region.h > 0) || w.h > 0 && (Math.hypot(w.x - region.x, w.z - region.z) > region.h * .22 || w.h > region.h * 1.15 || w.h < region.h * .6);
    const same = sunKey.dot(u.uSunDir.value), late = farOld && !busy && !F, near = dirty || moved || !(same > .9999985);        // late: the coarse map of the surroundings waits until the parts and the camera stand still
    if (!near && !late || lite && !dirty && !moved && !late && tick & 1 && same > .9999) return; dirty = false; sunKey.copy(u.uSunDir.value).normalize(); if (moved) region = { ...w, h: w.h * 1.15 };
    if (disc && (late || !farOld && farKey.dot(sunKey) < .9999985 && (!lite || tick % 3 === 0 || farKey.dot(sunKey) < .999))) { farOld = false; farKey.copy(sunKey); pipe.fitLight(farKey, disc, Math.max(top, 92), pipe.farCam, u.uFarMat.value); pipe.drawShadow(shFar, pipe.shadowFar, pipe.farCam); }
    if (!near) return;
    const c = region.h ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [region.x + a * region.h, region.z + b * region.h]) : [[0, 0], [W, 0], [W, H], [0, H]].map(([a, b]) => [nw[0] + E[0] * a + S[0] * b, nw[1] + E[1] * a + S[1] * b]); pipe.fitLight(sunKey, c, top, undefined, undefined, tops, core.anchor); pipe.drawShadow(shSt, pipe.shadow);
  }

  let scale = Math.min(devicePixelRatio, +(Q.get('dpr') ?? 1.5)); const sized = [], mirrors = [], fr = new T.Frustum(), pm = new T.Matrix4(), steps = [], fields = [];
  const size = () => { const w = Math.max(innerWidth, 2), h = Math.max(innerHeight, 2); renderer.setPixelRatio(scale); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pipe.resize(Math.floor(w * scale), Math.floor(h * scale)); for (const f of sized) f(); };
  let inner = false;
  const core = { T, Q, lite, dim, u, mat, mk, plan, site, box, flats: makeFlats(plan, site), stage: null, takes: null, base, renderer, pipe, look, ...scenes, scenes, add, inst, upload, fields, solid, solidDepth, plain, plainDepth, def, rand, lights, quad, cam, ctl, season, steps, movers: [], setRing, glass, get tune() { return tune.set; }, set tune(s) { tune.take(s); paint.take(tune.set.things); applyTime(time); }, get tuned() { return tune; }, get around() { return around; }, tile: { W, H, E, S, nw }, texture, breath: () => breath(renderer), ROW, ROWS, row, KIND, wide: false, drive: null, wantsMirror: () => !mirrors.length || mirrors.some(f => f(cam)), waterY: plan.site.water_y,
    // files of the project, asked for again when they do not come; early: they are wanted soon, begun: all files of the start are here. later: a promise of the page, what does not belong to the first picture waits for it
    load: name => loadPack(at('assets/' + name)), json: file => json(at(file)), bytes: file => bytes(at(file)), early: list => soon(list), begun, later: null, field: o => new Field(core, o), get frustum() { return fr; }, get time() { return time; }, setTime: applyTime, get clock() { return clockOf(time, season.light); }, set clock(c) { applyTime(sunOf(c, season.light)); }, set play(x) { play = x; }, get play() { return play; }, rain(on, now) { rainOn = !!on; if (now) rainK = wetK = on ? .999 : .001; }, setSeason(i, now) { season.go(i, now ? 1 : 0); if (now) season.busy = 9; },
    // the still things have changed or are on their way
    shadowsChanged() { dirty = true; farOld = true; },
    // focus: null, or { x, z, d }: the place with the fine shadows and how far away one looks at it, while a flight goes on (else what the camera looks at). anchor: a point of what one watches: the points of the map move with it, so its shadows do not tremble while it rises
    focus: null, anchor: V3(), // moving: true while parts move that the glass mirrors
    set moving(x) { busy = x; }, get moving() { return busy; }, tall(t, points = []) { top = t; tops = points.map(p => V3(...p)); }, view(at, from) { cam.position.set(...from); ctl.target.set(...at); ctl.update(); }, size, onSize(f) { sized.push(f); }, get scale() { return scale; }, set scale(x) { scale = x; size(); }, get raining() { return rainOn; },
    // a part that has been built: its lights, its step and its word about the mirror of the water
    use(part) { if (!part) return part; for (const l of part.lights ?? []) lights.push(l); if (part.step) steps.push(part.step); if (part.wantsMirror) mirrors.push(part.wantsMirror); return part; },
    // when all parts stand: the light of the sky for them, the lamps, the shaders. told(x): the part of the shaders that is ready
    async ready(picture, told = () => {}) { shine(); u.uReflOn.value = 1; bakeSky(renderer, { scene: shSt, isTree: o => o.userData.tree, nw, E, S, W, H, picture, u }); const jobs = []; for (const [s, rt] of [[main, pipe.main], [refl, pipe.refl], [shSt, pipe.shadow], [shDy, pipe.shadowDyn], [shFar, pipe.shadowFar], ...around ? [[scenes.twin, around.twin], [scenes.ground, around.tmp]] : []]) { renderer.setRenderTarget(rt); jobs.push(renderer.compileAsync(s, cam)); } renderer.setRenderTarget(null); const watch = setInterval(() => { const l = renderer.info.programs; told(l.filter(p => p.isReady()).length / Math.max(l.length, 1)); }, 200); try { await Promise.all(jobs); } finally { clearInterval(watch); } told(1); },
    // The first frame would send all shapes and pictures to the card at once, and the screen would stand still. So the main scene goes there before it, object by object, drawn into a picture of 8 x 8 points
    // Also what is hidden or has no copy yet (the houses near by, a storey that is closed): a tablet stands still for a third of a second when it draws a shader for the first time
    async warm(told = () => {}) {
      const rt = pipe.main.clone(), all = []; rt.setSize(8, 8); main.traverse(o => { if (o !== main && o.geometry) all.push(o); }); const were = all.map(o => [o, o.visible, o.frustumCulled, o.geometry.instanceCount]); for (const o of all) o.visible = false; cam.updateMatrixWorld(); pipe.onCamera(cam); let i = 0;
      try { for (const [o, , , n] of were) { o.visible = true; o.frustumCulled = false; if (n === 0) o.geometry.instanceCount = 1; renderer.setRenderTarget(rt); renderer.render(main, cam); o.visible = false; if (n === 0) o.geometry.instanceCount = 0; told(++i / all.length); await breath(renderer); } } finally { for (const [o, on, culled] of were) { o.visible = on; o.frustumCulled = culled; } rt.depthTexture?.dispose(); rt.dispose(); renderer.setRenderTarget(null); } },
    // core.stage = { scene, look?, before? }: another scene is drawn in place of the city (a walk through a flat); before(dt, cam) is called first
    // a stage may ask for a frame of the city it hides (its shadows, mirrors, seasons): then the clock and the camera have already moved
    frame(dt) {
      if (core.stage) { u.uTime.value += dt; if (play) applyTime(time + dt * .55); if (!core.drive?.(dt)) ctl.update(dt); cam.updateMatrixWorld(); renderer.info.reset(); inner = true; try { for (const f of steps) f(dt, cam); core.stage.before?.(dt, cam); } finally { inner = false; } pipe.render(core.stage.scene, cam, core.stage.look ?? look); return; }
      if (!inner) { u.uTime.value += dt; if (play) applyTime(time + dt * .55); if (!core.drive?.(dt)) ctl.update(dt); } tick++; if (cam.position.y < .25) cam.position.y = .25; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); renderer.info.reset(); rainStep(dt, cam.position.distanceTo(ctl.target)); if (season.step(dt)) { applyTime(time); if (!lite || tick % 3 === 0) dirty = true; }
      for (const f of steps) f(dt, cam); for (const f of fields) f.step(cam, fr); shadows(); was ||= busy; if (around && !busy && !core.focus) { around.step(lightKey(), was, 2 * Math.tan(cam.fov * Math.PI / 360) / pipe.size.y); was = false; } if (!lite || tick & 1) pipe.drawShadow(shDy, pipe.shadowDyn);      // tablets: the moving shadows and the mirror take turns
      const wet = u.uWet.value > .004, on = wet || core.wantsMirror(cam); u.uReflOn.value = on ? 1 : 0; if (!on) mirrored = null; else if (!lite || mirrored !== wet || !(tick & 1)) { mirrored = wet; pipe.drawReflection(refl, cam, wet ? 0 : core.waterY); } pipe.render(main, cam, look);
    } };
  if (paint.live) { core.things = makePicker(core, paint); core.things.picture = put; steps.push(dt => core.things.step(dt)); }        // only with ?tune: which thing is seen at a point
  addEventListener('resize', size); size(); applyTime(time); { const i = NAMES.indexOf(Q.get('season')); if (i > 0) core.setSeason(i, true); } state = () => ({ t: core.time.toFixed(2), season: NAMES[season.to] ?? '', ...rainOn && { rain: '' } }); return core;
}
