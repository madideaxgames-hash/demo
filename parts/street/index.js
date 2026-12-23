// The part "street": everything outside the complex: ground, roads, the avenue, lamps, signals, houses, the lake, the surroundings up to the haze.
// Data: street.py -> assets/street.json, .bin. Heights: carriageways 0, walks and lawns 0.12, the lake -0.55.
import { GROUND_V, GROUND_F, WATER_F } from './look.js?v=ba7ae564';
import { BULB_V, BULB_F } from './look.js?v=ba7ae564';
import { HOUSE_V, HOUSE_F, CLEAR_F } from './houses.js?v=ba7ae564';
import { buildRing } from './ring.js?v=ba7ae564';
import { standIns } from './standin.js?v=ba7ae564';
import { HEAD } from '../../engine/glsl.js?v=ba7ae564';
const v = x => ({ value: x });

// The picture of the clouds holds four grey pictures one under another; the engine reads it as one picture (see README, "asked of the engine"). Until that is repaired there the right texture is put in here.
async function rightClouds({ T, main, base }) {
  const m = main.children.map(o => o.material).find(q => q.uniforms?.uSkyPic), t = m?.uniforms.uSkyPic.value, i = t?.image; if (!i || i.data || i.width !== i.height) return;
  const c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const p = x.getImageData(0, 0, i.width, i.height).data, w = i.width, h = i.height / 4, d = new Uint8Array(w * h * 4); for (let k = 0; k < 4; k++) for (let j = 0, o = k * w * h; j < w * h; j++) d[j * 4 + k] = p[(o + j) * 4];
  const n = new T.DataTexture(d, w, h); n.wrapS = T.RepeatWrapping; n.magFilter = n.minFilter = T.LinearFilter; n.needsUpdate = true; m.uniforms.uSkyPic.value = n; }

// the box of what the mirror of the water shows of a box: the same one upside down below the water
export const under = ({ T, waterY = -.55 }, b) => new T.Box3(new T.Vector3(b.min.x, 2 * waterY - b.max.y, b.min.z), new T.Vector3(b.max.x, 2 * waterY - b.min.y, b.max.z));

// copies of models as one geometry. rows: model, x, y, z, turn, scale, block
function join({ T }, models, rows, list) {
  let n = 0, m = 0; for (const i of list) { const g = models[rows[i]]; n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), I = new Uint32Array(m); n = m = 0;
  for (const i of list) { const g = models[rows[i]], p = g.attributes.position.array, q = g.attributes.aN.array, x = g.index.array, k = p.length / 3, c = Math.cos(rows[i + 4]), s = Math.sin(rows[i + 4]), f = rows[i + 5]; C.set(g.attributes.aC.array, n * 4);
    for (let j = 0; j < k; j++) { const a = p[j * 3] * f, b = p[j * 3 + 2] * f, u = q[j * 4], w = q[j * 4 + 2]; P[(n + j) * 3] = rows[i + 1] + a * c + b * s; P[(n + j) * 3 + 1] = rows[i + 2] + p[j * 3 + 1] * f; P[(n + j) * 3 + 2] = rows[i + 3] - a * s + b * c; N[(n + j) * 4] = u * c + w * s; N[(n + j) * 4 + 1] = q[j * 4 + 1]; N[(n + j) * 4 + 2] = -u * s + w * c; N[(n + j) * 4 + 3] = q[j * 4 + 3]; }
    for (let j = 0; j < x.length; j++) I[m + j] = x[j] + n; n += k; m += x.length; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aN', new T.BufferAttribute(N, 4)); g.setAttribute('aC', new T.BufferAttribute(C, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); return g; }

// what must hold for the parts that build on this data: every lane goes on, nothing stands on a road or in a house. The same is asked by street.py while it builds; here it proves the files the page has loaded.
function check(pack, R, site, image, tile) {
  const bad = [], say = (n, t) => n && bad.push(`${n} ${t}`), has = new Set(R.lanes.map(l => l.id)), js = new Set(R.junctions.map(j => j.id)), O = tile.uTile.value, X = tile.uTileAxis.value, place = (a, b) => [((a - O.x) * X.x + (b - O.y) * X.y) / O.z, ((a - O.x) * X.z + (b - O.y) * X.w) / O.w], inside = (a, b, m) => place(a, b).every((q, i) => Math.abs(q - .5) * (i ? O.w : O.z) < (i ? O.w : O.z) / 2 - m);
  const c = new OffscreenCanvas(image.width, image.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data, roof = (a, b) => { const q = place(a, b), i = (q[0] * c.width) | 0, j = (q[1] * c.height) | 0; return i >= 0 && j >= 0 && i < c.width && j < c.height && px[(j * c.width + i) * 4] > 200; };
  say(R.lanes.filter(l => l.next.some(n => !has.has(n))).length, 'lanes lead to lanes that do not exist'); say(R.lanes.filter(l => l.j >= 0 && !js.has(l.j)).length, 'lanes belong to junctions that do not exist'); const by = new Map(R.lanes.map(l => [l.id, l])); let gap = 0, end = 0; for (const l of R.lanes) { const q = l.p.at(-1); if (!l.next.length && inside(q[0], q[1], 2)) end++; for (const n of l.next) { const p = by.get(n)?.p[0]; if (p && Math.hypot(p[0] - q[0], p[1] - q[1]) > .6) gap++; } } say(gap, 'lanes do not touch the next one'); say(end, 'lanes end inside the piece');
  const seg = R.lanes.flatMap(l => l.p.slice(1).map((q, i) => [l.p[i], q])), dist = (a, b) => { let m = 1e9; for (const [p, q] of seg) { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((a - p[0]) * dx + (b - p[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p[0] + dx * t - a, p[1] + dy * t - b)); } return m; };
  const t = pack.arr('trees'); let r = 0, h = 0; for (let i = 0; i < t.length; i += 8) { r += dist(t[i], t[i + 2]) < 1.3; h += roof(t[i], t[i + 2]); } say(r, 'trees stand on a road'); say(h, 'trees stand in a house'); say(pack.lamps.filter(l => dist(l[0], l[1]) < 1.2).length, 'lamps stand on a road'); { const q = pack.lamps.filter(l => roof(l[0], l[1])); say(q.length, 'lamps stand in a house: ' + q.map(l => site.local(l[0], l[1]).map(x => x.toFixed(1))).join('; ')); }
  const [a, b, d, e] = pack.place.bounds; let n = 0; for (let i = 0; i < t.length; i += 8) { const q = site.local(t[i], t[i + 2]); n += q[0] > a && q[0] < d && q[1] > b && q[1] < e; } say(n, 'trees stand inside site.bounds'); say(pack.sun.length > 90 && pack.sun.length, 'lights, more than 90'); return bad; }

export async function build(core, { studio = false } = {}) {
  const { T, main, refl, ground, shSt, u, mk, site } = core, pack = await core.load('street'), R = pack.roads, steps = [];
  const y = site.yaw, ax = v(new T.Vector4(Math.cos(y), -Math.sin(y), Math.sin(y), Math.cos(y))), P = pack.place, common = { uAx: ax, uRoad: v(new T.Vector4(...P.road)), uAve: v(new T.Vector3(...P.avenue)) };
  u.uMask.value = await core.texture('street_mask.webp', { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true });

  await rightClouds(core); const lake = new T.Box3().setFromBufferAttribute(pack.geo('water').attributes.position);

  // the ground: one mesh, one material; paint on top of it
  const gm = mk(GROUND_V, GROUND_F, common); core.add(pack.geo('ground'), gm, [main, ground], 2); core.add(pack.geo('marks'), gm, main, 3); core.add(pack.geo('water'), mk(GROUND_V, WATER_F, common), main, 4);

  // the houses: blocks of about 100 m, each drawn fine near the camera and simply further away; shadows and mirrors take the simple ones
  const near = mk(HOUSE_V, HOUSE_F), far = core.def({ FAR: 1 }, mk(HOUSE_V, HOUSE_F)), reach = core.lite ? 60 : 190, mesh = (g, m) => { core.add(g, m, main); return g.userData.objs.at(-1); };
  const blocks = pack.blocks.map((b, i) => { const g = [0, 1].map(l => pack.geo(`h${i}.${l}`)), o = [mesh(g[0], near), mesh(g[1], far)]; core.add(g[1], core.plainDepth, shSt); core.add(g[1], far, [refl, ground]); const box = new T.Box3(new T.Vector3(b[0] - b[3], b[1] - b[4], b[2] - b[5]), new T.Vector3(b[0] + b[3], b[1] + b[4], b[2] + b[5])); return { o, tb: null, b: box, r: g[1].userData.objs[2], rb: under(core, box), fine: null, t: null }; });
  core.add(pack.geo('glass'), mk(HOUSE_V, CLEAR_F, {}, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), main, 12);
  steps.push((dt, cam) => { for (const k of blocks) { const on = core.frustum.intersectsBox(k.b), d = k.b.distanceToPoint(cam.position), fine = d < reach * (k.fine ? 1.08 : 1); k.fine = fine; k.o[0].visible = on && fine; k.r.visible = core.frustum.intersectsBox(k.rb); k.o[1].visible = on && !fine; if (k.t) k.t.visible = core.frustum.intersectsBox(k.tb) && k.tb.distanceToPoint(cam.position) < (core.lite ? 45 : 130); } });
  steps.push(await buildRing(core, pack, { near, far, common, R: 1000 })); for (const k of blocks) core.add(k.o[1].geometry, core.plainDepth, core.shFar);

  // benches, tables, bicycles ...: stored once each, put in their places here and joined to one mesh a block
  const models = Array.from({ length: pack.models }, (_, i) => pack.geo('m' + i)), things = pack.arr('things'), sets = new Map(); for (let i = 0; i < things.length; i += 7) { const k = things[i + 6]; sets.has(k) || sets.set(k, []); sets.get(k).push(i); }
  for (const [k, list] of sets) { const g = join(core, models, things, list); core.add(g, core.plainDepth, shSt); if (k < 0) core.add(g, core.plain, core.lite ? main : [main, refl]); else { blocks[k].t = mesh(g, core.plain); blocks[k].tb = new T.Box3().setFromBufferAttribute(g.attributes.position); } await core.breath(); }

  // signals: 0 red, 1 amber, 2 green; the clock is uTime, so everybody who asks sees the same light
  const J = new Map(R.junctions.map((j, i) => [j.id, { ...j, i }])), phase = (id, g) => { const j = J.get(id); if (!j?.signal) return 2; const S = R.signal, one = S.green_s + S.amber_s + S.all_red_s, n = Math.max(j.groups.length, 1), t = (((u.uTime.value + j.i * 7) % (one * n)) - g * one + one * n) % (one * n); return t >= S.green_s + S.amber_s ? 0 : t < S.green_s ? 2 : 1; };

  { // the lamps of the heads: a round spot each, the shader asks the same clock
    const i = pack.bulbs.map(b => [b[0], b[1 + 1], b[1], b[3], b[4], b[5], b[6], 0]), S = R.signal, one = S.green_s + S.amber_s + S.all_red_s;
    core.add(core.inst(core.quad, new Float32Array(i.flat()), 8, [['iA', 4, 0], ['iB', 4, 4]]), mk(HEAD + BULB_V, HEAD + BULB_F, { uSig: v(new T.Vector4(S.green_s, S.amber_s, one, Math.max(...R.junctions.filter(j => j.signal).map(j => j.groups.length), 1))) }), main, 6); }
  // lamp posts
  for (let k = 0; k < 4; k++) { const rows = pack.lamps.filter(l => l[3] === k).flatMap((l, i) => core.row(l[0], .12, l[1], l[2], 1, (i * .618) % 1)); if (rows.length) core.field({ geos: [pack.geo(`lamp${k}.0`), pack.geo(`lamp${k}.1`)], data: rows, reach: [core.lite ? 30 : 70, k === 3 ? 150 : 1e4], r: 2, h: 8.3, cast: 1, mirror: -1 }); }

  const lights = pack.sun.map(([x, z, h, k]) => ({ p: [x, h, z], r: [15, 30, 30, 7, 42][k], c: [[20, 13.2, 7.2], [92, 60, 33], [92, 60, 33], [2.2, 1.4, .75], [190, 124, 68]][k], cone: k === 3 ? 0 : 1, glow: [.42, .7, .7, .16, .8][k] }));
  if (studio) { const [a, b, c, d] = P.bounds, w = (p, q) => site.world(p, q), g = core.box(c - a, .2, d - b, 0, 0, 0, core.KIND.paving, [.44, .42, .39]), m = w((a + c) / 2, (b + d) / 2); if (!core.Q.get('part').includes('green')) core.add(core.inst(g, core.row(m[0], .02, m[1], y)), core.solid, [main, ground]);
    if (!core.Q.get('part').includes('green') && core.Q.get('trees') !== '0') standIns(core, pack.arr('trees'), pack.arr('ringTrees')); }
  return { roads: { ...R, phase }, trees: pack.arr('trees'), ringTrees: pack.arr('ringTrees'), lights, ground: false, view: { at: [-22, 12, -20], from: [-66, 30, 128] }, step(dt, cam) { for (const f of steps) f(dt, cam); }, 
    // the lake or wet streets need the picture of the mirror; the page may spare it otherwise
    wantsMirror: () => u.uWet.value > .004 || core.frustum.intersectsBox(lake), check: () => check(pack, R, site, u.uMask.value.image, u) };
}
