// The part "street": everything outside the complex: ground, roads, the avenue, lamps, signals, houses, the lake, the surroundings up to the haze.
// Data: street.py -> assets/street.json, .bin. Heights: carriageways 0, walks and lawns 0.12, the lake -0.55.
import { GROUND_V, GROUND_F, WATER_F } from './look.js?v=52d64ef6';
import { BULB_V, BULB_F } from './look.js?v=52d64ef6';
import { HOUSE_V, HOUSE_F, CLEAR_F } from './houses.js?v=52d64ef6';
import { buildRing } from './ring.js?v=52d64ef6';
import { goods } from './goods.js?v=52d64ef6';
import { SHOP_F } from './shops.js?v=52d64ef6';
import { standIns } from './standin.js?v=52d64ef6';
import { HEAD } from '../../engine/glsl.js?v=52d64ef6';
import { SHINES } from './night.js?v=52d64ef6';
const v = x => ({ value: x });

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
  const [a, b, d, e] = pack.place.bounds; let n = 0; for (let i = 0; i < t.length; i += 8) { const q = site.local(t[i], t[i + 2]); n += q[0] > a && q[0] < d && q[1] > b && q[1] < e; } say(n, 'trees stand inside site.bounds'); say(pack.sun.length > 110 && pack.sun.length, 'lights, more than 110'); return bad; }

// the trees of the surroundings come as whole numbers (x, z in 1/30 m, species * 1000 + scale * 100) and leave as the same rows as the others: x, y, z, turn, scale, random, species, 0
function ringRows(a) { const n = a.length / 3, r = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const x = Math.sin(i * 12.9898) * 43758.5453, y = Math.sin(i * 78.233) * 24634.6345; r.set([a[i * 3] / 30, 0, a[i * 3 + 1] / 30, (x - Math.floor(x)) * 2 * Math.PI, a[i * 3 + 2] % 1000 / 100, y - Math.floor(y), Math.floor(a[i * 3 + 2] / 1000), 0], i * 8); } return r; }

// which lamps the lake mirrors: the strongest near its bank, of all parts; looked up again when a part has brought new ones
function shines({ lights }, { uShineP, uShineC, uShines }, water) {
  let seen = -1; return () => { if (seen === lights.length) return; seen = lights.length; const far = l => { let m = 1e9; for (let i = 0; i < water.length; i += 3) m = Math.min(m, Math.hypot(water[i] - l.p[0], water[i + 2] - l.p[2])); return m; };
    const best = lights.slice(0, 250).filter(l => l.glow && l.p[1] < 14).map(l => ({ l, d: far(l) })).filter(q => q.d < 40).map(q => ({ ...q, w: Math.max(...q.l.c) ** .5 / (4 + q.d) ** 2 })).sort((a, b) => b.w - a.w).slice(0, SHINES);
    best.forEach(({ l }, i) => { const m = Math.max(...l.c), k = 230 * Math.max(m / 20, .5) ** .3; uShineP.value[i].set(l.p[0], Math.max(l.p[1], 1.9), l.p[2], 260); uShineC.value[i].set(l.c[0] / m * k, l.c[1] / m * k * .84, l.c[2] / m * k * .62); }); uShines.value = best.length; }; }

// the files this part asks for at the start; the page fetches those of all parts side by side ('*': a picture)
export const files = lite => ['assets/street.json', 'assets/street.bin', 'assets/street_mask.webp*', 'assets/street_cover.webp*', 'assets/street_light.webp*', 'assets/street_country.webp*', `assets/street_asphalt${lite ? '_s' : ''}.webp*`, `assets/street_wear${lite ? '_s' : ''}.webp*`];

export async function build(core, { studio = false } = {}) {
  const { T, main, refl, ground, shSt, u, mk, site } = core, sheets = core.lite ? 256 : 512, data = core.load('street'), wares = v(await goods(core, sheets)), pack = await data, R = pack.roads, steps = [], ring = ringRows(pack.arr('ringTrees'));
  const y = site.yaw, ax = v(new T.Vector4(Math.cos(y), -Math.sin(y), Math.sin(y), Math.cos(y))), P = pack.place, common = { uAx: ax, uRoad: v(new T.Vector4(...P.road)), uAve: v(new T.Vector2(...P.avenue)), uBend: v(P.bend), uShineP: v(Array.from({ length: SHINES }, () => new T.Vector4())), uShineC: v(Array.from({ length: SHINES }, () => new T.Vector3())), uShines: v(0) }, church = { uChurch: v(P.church.map(q => new T.Vector2(...q))) };
  { const t = core.lite ? '_s' : '', o = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: core.lite ? 4 : 8 }, [a, b] = await Promise.all([`street_asphalt${t}.webp`, `street_wear${t}.webp`].map(f => core.texture(f, o))); common.uStone = v(a); common.uWear = v(b); }
  u.uMask.value = await core.texture('street_mask.webp', { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true });

  const lake = new T.Box3().setFromBufferAttribute(pack.geo('water').attributes.position);

  // the ground: one mesh, one material; paint on top of it. The place of the basketball court is read from its own points
  const land = pack.geo('ground'), box = [1e5, 1e5, -1e5, -1e5]; { const p = land.attributes.position.array, k = land.attributes.aN.array, [c, d, e, f] = ax.value.toArray(); for (let i = 0; i < p.length / 3; i++) if (k[i * 4 + 3] === 13) { const a = p[i * 3] * c + p[i * 3 + 2] * d, b = p[i * 3] * e + p[i * 3 + 2] * f; box[0] = Math.min(box[0], a); box[1] = Math.min(box[1], b); box[2] = Math.max(box[2], a); box[3] = Math.max(box[3], b); } }
  const gm = mk(GROUND_V, GROUND_F, { ...common, uCourt: v(new T.Vector4((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, (box[2] - box[0]) / 2, (box[3] - box[1]) / 2)) }); core.add(land, gm, [main, ground], 2); core.add(pack.geo('marks'), gm, main, 3); core.add(pack.geo('water'), mk(GROUND_V, WATER_F, common), main, 4);

  // the houses: blocks of about 100 m, each drawn fine near the camera and simply further away; shadows and mirrors take the simple ones
  const near = mk(HOUSE_V, HOUSE_F), far = core.def({ FAR: 1 }, mk(HOUSE_V, HOUSE_F, church)), reach = core.lite ? 60 : 190, mesh = (g, m) => { core.add(g, m, main); return g.userData.objs.at(-1); };
  const blocks = pack.blocks.map((b, i) => { const g = [0, 1].map(l => pack.geo(`h${i}.${l}`)), o = [mesh(g[0], near), mesh(g[1], far)]; core.add(g[1], core.plainDepth, shSt); core.add(g[1], far, [refl, ground]); const box = new T.Box3(new T.Vector3(b[0] - b[3], b[1] - b[4], b[2] - b[5]), new T.Vector3(b[0] + b[3], b[1] + b[4], b[2] + b[5])); return { o, tb: null, b: box, r: g[1].userData.objs[2], rb: under(core, box), fine: null, t: null }; });
  core.add(pack.geo('shops'), core.def({ GOODS: sheets + '.' }, mk(HOUSE_V, SHOP_F, { uGoods: wares })), [main, refl, ground], -1);      // first: they close the holes in the walls, nothing behind them is drawn in vain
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
  for (let k = 0; k < 4; k++) { const rows = pack.lamps.filter(l => l[3] === k).flatMap((l, i) => core.row(l[0], .12, l[1], l[2], l[5] ?? 1, (i * .618) % 1)); if (rows.length) core.field({ geos: [pack.geo(`lamp${k}.0`), pack.geo(`lamp${k}.1`)], data: rows, reach: [core.lite ? 30 : 70, k === 3 ? 150 : 1e4], r: 2, h: 8.3, cast: 1, mirror: -1 }); }

  const lights = pack.sun.map(([x, z, h, k]) => ({ p: [x, h, z], r: [15, 30, 30, 7, 42, 17, 6.5][k], c: [[20, 13.2, 7.2], [124, 80, 42], [124, 80, 42], [2.2, 1.4, .75], [290, 186, 98], [18, 11.6, 6.2], [4.6, 2.9, 1.45]][k], cone: k === 3 || k === 6 ? 0 : 1, glow: [.42, .7, .7, .16, .8, .5, .40][k] }));
  steps.push(shines(core, common, pack.geo('water').attributes.position.array));
  if (studio) { const [a, b, c, d] = P.bounds, w = (p, q) => site.world(p, q), g = core.box(c - a, .2, d - b, 0, 0, 0, core.KIND.paving, [.44, .42, .39]), m = w((a + c) / 2, (b + d) / 2); if (!core.Q.get('part').includes('green')) core.add(core.inst(g, core.row(m[0], .02, m[1], y)), core.solid, [main, ground]);
    if (!core.Q.get('part').includes('green') && core.Q.get('trees') !== '0') standIns(core, pack.arr('trees'), ring); }
  return { roads: { ...R, phase }, trees: pack.arr('trees'), ringTrees: ring, lights, ground: false, view: { at: [-22, 12, -20], from: [-66, 30, 128] }, step(dt, cam) { for (const f of steps) f(dt, cam); }, 
    // the lake or wet streets need the picture of the mirror; the page may spare it otherwise
    wantsMirror: () => u.uWet.value > .004 || core.frustum.intersectsBox(lake), check: () => check(pack, R, site, u.uMask.value.image, u) };
}
