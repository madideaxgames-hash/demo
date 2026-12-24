// The two towers with their podium. The storeys are copies of two modules (T1, T2), everything that exists once lies in u0, u1 (towers.py says what is where).
// A tower is opened by lifting everything over the chosen storey: it rises as one block and melts away on the way. The chosen storey is cut 2.7 m over its floor: the shaders clamp every vertex of a block to its level planes (shaders.js, PLACE).
import { SOLID_V, SOLID_F, GLASS_V, PANE_F, RAIL_V, RAIL_F, DEPTH_V, LOOK } from './shaders.js?v=8f9bd671';
import { DEPTH } from '../../engine/solid.js?v=8f9bd671';

const OFF = 1e5, BAND = .60, UP = 16, EASE = 8, FADE = .35, BLOCKS = 4;        // no plane; how far the ribbon hangs under its floor; how high a block rises, m; how quickly (1/s); seconds in which a tower in the way melts; blocks of a tower the shaders know
const ROWS = [['iA', 4, 0], ['iB', 4, 4]], S = 8, sat = x => Math.min(Math.max(x, 0), 1), soft = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const POOLS = { C1: .78, C2: .78, A: 1.25, R1: .85, R2: .8, R3: .85, P: 1.2, C3: .78 };      // groups of lamps in the soffits in the order the shader knows them; how wide their light falls

// the light of the small lamps as pictures: red on the floor under them, green on the soffit round them
function pools(T, lamps, n) {
  const names = Object.keys(POOLS), px = new Uint8Array(n * n * 2 * names.length), at = names.map((name, l) => {
    const P = lamps[name] ?? [[0, 0]], w = POOLS[name], m = w * 3, xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, z0 = Math.min(...zs) - m, z1 = Math.max(...zs) + m, sx = (x1 - x0) / n, sz = (z1 - z0) / n, a = new Float32Array(n * n), b = new Float32Array(n * n), cw = Math.max(sx, sz) * .8;
    for (const [x, z] of P) for (let j = Math.max(Math.floor((z - m - z0) / sz), 0); j < Math.min((z + m - z0) / sz, n); j++) for (let i = Math.max(Math.floor((x - m - x0) / sx), 0); i < Math.min((x + m - x0) / sx, n); i++) {
      const d2 = (x0 + (i + .5) * sx - x) ** 2 + (z0 + (j + .5) * sz - z) ** 2, d = Math.sqrt(d2), r = .17 + cw; a[j * n + i] += .56 * Math.exp(-d2 / (w * w * 1.1)); b[j * n + i] += .55 * (.17 * .17 + .03) / (r * r + .03) * Math.exp(-d2 / (r * r)) + .20 * Math.exp(-d / .42); }
    for (let i = 0; i < n * n; i++) { px[(l * n * n + i) * 2] = Math.min(a[i], 1) * 255; px[(l * n * n + i) * 2 + 1] = Math.min(b[i], 1) * 255; }
    return new T.Vector4((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0); });
  const t = new T.DataArrayTexture(px, n, n, names.length); Object.assign(t, { format: T.RGFormat, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, unpackAlignment: 1, anisotropy: 4 }); t.needsUpdate = true; return { t, at };
}

// the files this part asks for at the start; the page fetches those of all parts side by side ('*': a picture)
export const files = lite => ['assets/towers.json', 'assets/towers.bin', 'assets/rooms.json', `assets/rooms_colour${lite ? '_s' : ''}.webp*`, `assets/rooms_light${lite ? '_s' : ''}.webp*`];
export async function build(core, o = {}) {
  const { T, plan, site, lite, u, main, refl, shSt, shFar, twin } = core, pack = await core.load('towers'), v = x => ({ value: x }), P = pack.towers, H = plan.storey, ax = [Math.cos(plan.site.angle), Math.sin(plan.site.angle)];
  const towers = plan.towers.map((q, t) => { const [x, z] = site.world(...q.at), last = P[t].y.length - 1, end = t ? 69.2 : 86.6; return { t, x, z, top: end, y: P[t].y, last, names: P[t].storeys, k: new Float64Array(last + 2), s: new Float64Array(last + 2), blocks: [], open: [], gone: 0, bare: 0, blocked: false }; });        // k: 0 in its place .. 1 lifted and gone, for each storey and the crown; s: its speed; drawn: k when the shadow map was drawn

  // ---------------------------------------------------------------- shaders
  const mirrored = [], glassU = core.glass(towers.map(q => ({ x: q.x, z: q.z, top: q.top })), mirrored), lamp = pools(T, pack.lamps, lite ? 256 : 512), tail = lite ? '_s' : '', still = { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 1 }, [photo, colour, light] = await Promise.all([core.json('assets/rooms.json'), core.texture(`rooms_colour${tail}.webp`, still), core.texture(`rooms_light${tail}.webp`, still)]),
    rooms = pack.rooms.flatMap((r, i) => { const [a, b] = photo.rooms[i] ?? [-1, -1]; return [new T.Vector4(...r.slice(0, 4)), new T.Vector4(r[4] + 16 * (a + 1) + 1024 * (b + 1), r[5], r[6], r[7])]; });        // which pictures of furnished rooms stand behind the glass (tools/rooms.py)
  const four = (a, b, c, d) => Array.from({ length: 2 * BLOCKS }, () => new T.Vector4(a, b, c, d)), block = four(-OFF, OFF, 0, 0), edge = four(0, 99, 0, 0), uni = { uAx: v(new T.Vector4(ax[0], ax[1], -ax[1], ax[0])), uBlock: v(block), uEdge: v(edge), uFloor: v(new T.Vector4(plan.first, H, 0, 0)), uGone: v(new T.Vector2()), uOnly: core.around.only, uLitK: v(1), uRoom: v(rooms), uRoomC: v(colour), uRoomL: v(light), uRoomG: v(new T.Vector2(photo.cols, photo.rows)), uCell: v(photo.cells.map(c => new T.Vector4(...c))), uCoat: v(new T.Vector4(.36, .6, .24, .40)), uOver: v(new T.Vector4()), uOverC: v(new T.Vector2()), uPools: v(lamp.t), uPoolAt: v(lamp.at), ...glassU };
  const def = { ROOMS2: rooms.length, CELLS: photo.cells.length }, mk = (a, b, d, o) => core.def({ ...def, ...d }, core.mk(a, b, uni, o)), clear = { side: T.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true };
  const M = { solid: mk(SOLID_V, SOLID_F), solidFade: mk(SOLID_V, SOLID_F, { FADE: 1 }), pane: mk(GLASS_V, PANE_F), paneFade: mk(GLASS_V, PANE_F, { FADE: 1 }), paneAlone: mk(GLASS_V, PANE_F, { ALONE: 1 }), rail: mk(RAIL_V, RAIL_F, {}, clear), clear: mk(GLASS_V, RAIL_F, { CLEAR: 1 }, clear), depth: mk(DEPTH_V, DEPTH, {}, { side: T.DoubleSide }), depthPane: mk(DEPTH_V, DEPTH, { GLASS: 1 }, { side: T.DoubleSide }) };

  // ---------------------------------------------------------------- what is drawn
  const rowOf = (t, n) => [towers[t].x, towers[t].y[n], towers[t].z, t, n, P[t].hide[n], P[t].zones[n], 0], once = t => t < 2 ? Array.from({ length: BLOCKS }, (_, i) => [towers[t].x, 0, towers[t].z, t, 0, 0, 0, i + 1]).flat() : [...((c) => [c[0], 0, c[1]])(site.world(0, 0)), 2, 0, 0, 0, 1];
  const plainStoreys = [0, 1].map(t => towers[t].names.map((s, n) => [s, n]).filter(q => q[0] === ['T1', 'T2'][t]).map(q => q[1])), KINDS = [['', 'solid'], ['pane.', 'pane'], ['rail.', 'rail']];
  const put = (name, data, mat, to, order = 0, dynamic = false) => { const g = core.inst(typeof name === 'string' ? pack.geo(name) : name, data, S, ROWS, dynamic); core.add(g, mat, to, order); if (/u[01]\.\d$/.test(name)) { g.instanceCount = 1; whole[data[3]].push(g); } return g; }, whole = [[], []];        // whole: the meshes that exist once, a copy for each block of the tower
  const near = [], single = [];            // near: the storeys by level of detail; single: the things that exist once, a mesh for each level
  for (const t of [0, 1]) for (const lod of lite ? [0, 1, 2] : [0, 1, 2]) { const data = new Float32Array(plainStoreys[t].length * S); near.push({ t, lod, data, geos: KINDS.map(([a, m]) => { const g = put(`${a}T${t + 1}.${lod}`, new Float32Array(data.length), M[m], main, m === 'rail' ? 32 : m === 'pane' ? 3 : 1, true); g.instanceCount = 0; return g; }) }); }
  for (const t of [0, 1, 2]) for (const lod of [0, 1, 2]) single.push({ t, lod, geos: KINDS.map(([a, m]) => put(`${a}${['u0', 'u1', 'pod'][t]}.${lod}`, once(t), M[m], main, m === 'rail' ? 32 : m === 'pane' ? 3 : 1)) });
  // the mirror of the lake, the look from tower to tower and the shadows: always the whole towers, coarse
  const far = lod => [0, 1].flatMap(t => [[`T${t + 1}.${lod}`, plainStoreys[t].flatMap(n => rowOf(t, n))], [`u${t}.${lod}`, once(t)]]);
  for (const [name, data] of far(2)) for (const a of ['', 'pane.']) mirrored.push(...put(a + name, data, a ? M.paneAlone : M.solid, [refl, twin]).userData.objs.filter(o => o.parent === refl));
  for (const a of ['', 'pane.']) put(a + 'pod.2', once(2), a ? M.paneAlone : M.solid, refl);
  // the blades as thin things only when the shadow map is fine enough for them (the camera is near), else they would make a pattern
  const shade = [2, 1].map(lod => [...far(lod), ['pod.' + lod, once(2)]].flatMap(([name, data]) => ['', 'pane.'].map(a => put(a + name, data, a ? M.depthPane : M.depth, lod === 2 ? [shSt, shFar] : shSt)))); let fine = null;
  // an opened storey: its inside, for both towers (one may close while the other opens), and its glass, thin and clear
  const TYPES = ['T1', 'T1T', 'T1L', 'T2', 'T2P', 'T2L'], SPARE = 6, fill = (g, l) => { const n = Math.min(l.length, SPARE); if (n || g.instanceCount) { g.userData.b.array.set(l.slice(0, n).flat()); core.upload(g, n); } show(g, n > 0); }, inner = Object.fromEntries(TYPES.map(s => [s, (g => (core.add(g, M.depth, shSt), g))(put('open.' + s, new Float32Array(SPARE * S), M.solidFade, main, 0, true))]));
  // the underside of a block that rises
  const under = Object.fromEntries(TYPES.map(s => { const [cx, cz] = plan.storeys[s]?.centre ?? [0, 0], [hx, hz] = plan.storeys[s]?.half ?? [11, 11], g = new T.BufferGeometry(), at = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; g.setAttribute('position', new T.BufferAttribute(new Float32Array(at.flatMap(([a, b]) => [cx + a * hx, -.40, cz + b * hz])), 3)); g.setAttribute('aN', new T.BufferAttribute(new Int8Array(at.flatMap(() => [0, -127, 0, 1])), 4)); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(at.flatMap(() => [0, 160, 0, 200])), 4, true)); return [s, put(g, new Float32Array(SPARE * S), M.solidFade, main, 1, true)]; }));
  const wide = [0, 1].map(t => { return put(`pane.T${t + 1}.1`, new Float32Array(SPARE * S), M.clear, main, 31, true); }), wideOnce = [0, 1].map(t => put(`pane.u${t}.1`, once(t), M.clear, main, 31)), show = (g, on) => { for (const o of g.userData.objs) o.visible = on; }; for (const g of [...Object.values(inner), ...Object.values(under), ...wide]) fill(g, []); wideOnce.forEach(g => show(g, false));
  { const g = put('T1.2', rowOf(0, 1), M.solidFade, main); core.add(g, M.paneFade, main); show(g, false); }      // never seen: so that these two shaders are made at the start, too

  // ---------------------------------------------------------------- level of detail
  const reach = lite ? [13, 66] : [50, 170], reach1 = lite ? [0, 70] : [42, 170], sphere = new T.Sphere(new T.Vector3(), 23), level = new Map(); let faded = null, drawn = '';
  const pickLod = (key, d, r) => { const was = level.get(key) ?? 2, m = 1.06; let l = d < r[0] * (was < 1 ? m : 1) ? 0 : d < r[1] * (was < 2 ? m : 1) ? 1 : 2; level.set(key, l); return l; };
  const away = q => q.bare ? 1 : q.gone, melted = k => soft(.42, .96, k), stands = q => { let n = q.last; while (n > 0 && q.k[n] >= 1) n--; return n; };        // stands: the last storey that is not gone
  function lods(cam) {
    const e = cam.position, fr = core.frustum; let key = '';
    const lists = near.map(() => []);
    for (const q of towers) { if (away(q) >= 1) { key += '-'; continue; } const h = Math.max(Math.hypot(e.x - q.x, e.z - q.z) - 15, 0), last = stands(q); for (const n of plainStoreys[q.t]) { if (n > last) continue; sphere.center.set(q.x, q.y[n] + 1.4 + UP * q.k[n], q.z); if (!fr.intersectsSphere(sphere)) continue; const l = pickLod(q.t * 40 + n, Math.hypot(h, Math.max(Math.abs(e.y - q.y[n] - 1.4) - 2, 0)), reach); lists[q.t * 3 + l].push(n); } }
    key += lists.map(l => l.join()).join('|'); if (key !== drawn) { drawn = key; near.forEach((q, i) => { q.data.set(lists[i].flatMap(n => rowOf(q.t, n))); for (const g of q.geos) { g.userData.b.array.set(q.data); core.upload(g, lists[i].length); show(g, lists[i].length > 0); } }); }
    const [a, b] = plan.site.podium.u, [c, d] = plan.site.podium.v, l = site.local(e.x, e.z);
    for (let t = 0; t < 3; t++) { const q = towers[t], dist = t < 2 ? Math.hypot(Math.max(Math.hypot(e.x - q.x, e.z - q.z) - 14, 0), Math.max(e.y - (stands(q) < q.last ? q.y[stands(q)] + 3 : q.top), 10 - e.y, 0)) : Math.hypot(Math.max(a - l[0], l[0] - b, 0), Math.max(c - l[1], l[1] - d, 0), Math.max(e.y - 6, 0)), k = pickLod(100 + t, dist, t < 2 ? reach1 : lite ? [12, 90] : [55, 220]); for (const s of single) if (s.t === t) for (const g of s.geos) show(g, s.lod === k && !(q && away(q) >= 1)); }
    const h = e.distanceTo(core.ctl.target) < (fine ? 74 : 66); if (h !== fine) { fine = h; shade.forEach((l, i) => l.forEach(g => { for (const o of g.userData.objs) o.visible = o.parent === shFar || (i === 1) === h; })); core.shadowsChanged(); }
    const f = towers.some(q => moves(q) || q.gone > 0 && q.gone < 1) ? 1 : 0; if (f !== faded) { faded = f; for (const q of [...near, ...single]) { for (const o of q.geos[0].userData.objs) o.material = f ? M.solidFade : M.solid; for (const o of q.geos[1].userData.objs) o.material = f ? M.paneFade : M.pane; } }
  }

  // ---------------------------------------------------------------- opening a tower
  let pick = null, state = null, moving = false, tick = 0, version = 0, seen = ''; const heard = [], tell = () => { for (const f of heard) f(state); };
  const want = (q, n) => pick?.t === q.t && n > pick.n ? 1 : 0, moves = q => q.k.some((k, n) => k !== want(q, n));
  function set(p, instant = false) {
    pick = p && towers[p.t] && p.n > 0 && p.n <= towers[p.t].last ? { t: p.t, n: p.n } : null;
    if (instant) { for (const q of towers) { q.k.forEach((_, n) => { q.k[n] = want(q, n); }); q.s.fill(0); } seen = ''; }
    apply(0); if (instant) { core.shadowsChanged(); tell(); } }
  // the storeys that move together. The shaders know four blocks: when somebody clicks quicker than that, the lowest one that moves is put in its place at once
  function blocksOf(q) { for (;;) { const l = []; q.k.forEach((k, n) => { if (l.length && k === q.k[n - 1] && q.s[n] === q.s[n - 1]) l.at(-1).b = n; else l.push({ a: n, b: n, k }); }); if (l.length <= BLOCKS) return l; const [d, e] = l; for (let n = e.a; n <= e.b; n++) { q.k[n] = d.k; q.s[n] = q.s[d.b]; } } }
  function apply(dt) {
    let any = false; const h = Math.min(dt, .05) / 2;
    for (const q of towers) for (let n = 0; n < q.k.length; n++) { const g = want(q, n); if (q.k[n] === g) continue; any = true; for (let i = 0; i < 2; i++) { q.s[n] += (EASE * EASE * (g - q.k[n]) - 2 * EASE * q.s[n]) * h; q.k[n] += q.s[n] * h; } if (q.k[n] < 0 || q.k[n] > 1 || dt && Math.abs(g - q.k[n]) < .002 && Math.abs(q.s[n]) < .03) { q.k[n] = Math.round(q.k[n]); q.s[n] = 0; } }
    // the shadows are drawn in every frame of the movement, also in the light version: with fewer they jump on the frames of the windows
    if (any || moving) core.shadowsChanged(); if (pick) { const q = towers[pick.t]; core.anchor.set(q.x, q.y[pick.n] + UP * q.k[pick.n], q.z); }
    const now = [pick?.t, pick?.n, ...towers.map(q => away(q) >= 1)].join(); if (!any && !moving && now === seen) return; seen = now; version++;
    const rows = Object.fromEntries(TYPES.map(s => [s, []])), feet = Object.fromEntries(TYPES.map(s => [s, []])), panes = [[], []];
    for (const q of towers) {
      const l = q.blocks = blocksOf(q), kind = n => q.names[Math.min(n, q.last)], level = n => n > q.last ? q.y[q.last] + H : q.y[n], gone = away(q) >= 1; q.open = []; let once = false;
      for (let i = 0; i < BLOCKS; i++) { const c = l[i], e = l[i + 1], B = block[q.t * BLOCKS + i], E = edge[q.t * BLOCKS + i]; if (!c) { B.set(-OFF, OFF, 0, 1); E.set(OFF, -OFF, 0, 0); continue; }
        // under a block that has just left, the storey is as high as the ribbon over it hung; it is cut to its height while that one rises
        const d = e ? Math.abs(e.k - c.k) : 0, top = e ? q.y[c.b] + pack.cut + .17 * (1 - sat(d * 8)) : OFF, up = UP * c.k, m = melted(c.k); B.set(i ? level(c.a) - BAND : -OFF, top, up, m); E.set(c.a, e ? c.b : 99, e ? soft(.005, .16, d) : 0, 0);
        // bare() takes the tower out of one picture only: the storey stays open for those who furnish it
        if (e && c.b && m < 1 && q.gone < 1) q.open.push({ t: q.t, n: c.b, up, gone: m, top: top + up });
        if (gone || m >= 1) continue; if (i && c.k > 0) feet[kind(c.a)].push(c.a > q.last ? null : rowOf(q.t, c.a)); if (!e || !c.b) continue;
        rows[kind(c.b)]?.push([q.x, q.y[c.b], q.z, q.t, c.b, 0, 0, 0]); if (kind(c.b) === ['T1', 'T2'][q.t]) panes[q.t].push(rowOf(q.t, c.b)); else once = true; }
      const copies = Math.max(l.findLastIndex(c => c.k < 1) + 1, 1); for (const g of whole[q.t]) g.instanceCount = copies; show(wideOnce[q.t], once); fill(wide[q.t], panes[q.t]); }
    for (const s of TYPES) { fill(inner[s], rows[s]); fill(under[s], feet[s].filter(Boolean)); }
    if (any !== moving) { moving = any; core.moving = any; }
    // what the others hear: the chosen storey (or the one that closes), and all storeys one can look into at the moment
    const all = towers.flatMap(q => q.open), c = pick ?? all.at(-1), was = state, k = c && towers[c.t].k; state = c ? { t: c.t, n: c.n, k: k[c.n + 1] * (1 - k[c.n]), y: towers[c.t].y[c.n] + pack.cut, closing: !pick, old: all.find(o => o.t !== c.t || o.n !== c.n) ?? null, open: all } : null; if (dt && (any || !!was !== !!state || state && was.open.length !== all.length)) tell(); }

  // ---------------------------------------------------------------- what is where: storeys and flats under a ray or a point
  const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const storeyAt = (t, n) => plan.storeys[towers[t].names[n]], halfOf = (t, n) => { const s = storeyAt(t, n); return [...(s?.centre ?? [0, 0]), ...(s?.half ?? [11, 11])]; }, toTower = (t, x, z) => { const [a, b] = site.local(x, z), at = plan.towers[t].at; return [a - at[0], b - at[1]]; };
  // the flat of a storey at a place in the frame of its tower; a point outside (a balcony, the glass) belongs to the flat behind it
  function flatAt(t, n, x, z) { if (!storeyAt(t, n)?.flats?.length) return null; const [cx, cz, hx, hz] = halfOf(t, n), X = Math.min(Math.max(x - cx, -hx + .3), hx - .3), Z = Math.min(Math.max(z - cz, -hz + .3), hz - .3); for (const f of core.flats.on(t, n)) { const s = f.turn ? -1 : 1; if (inPoly(f.plan.region, s * X - f.shift[0], s * Z - f.shift[1])) return f; } return null; }
  const floorOf = (t, y) => { const q = towers[t]; let n = q.last; while (n > 0 && q.y[n] - .3 > y) n--; return n; };
  const slab = (o, d, lo, hi) => { let a = 0, b = 1e9, side = -1; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return null; continue; } let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; if (p > a) { a = p; side = i; } b = Math.min(b, q); if (a > b) return null; } return { k: a, side }; };
  // ray: { origin, direction } in the world. The nearest storey it meets: { t, n, point, flat }; n = 0 is the podium
  function hit(ray) {
    const o3 = ray.origin, d3 = ray.direction, [ou, ov] = site.local(o3.x, o3.z), [du, dv] = site.local(d3.x, d3.z); let best = null; const add = (k, t, n, flat) => { if (k > .01 && (!best || k < best.k)) best = { k, t, n, flat }; };
    for (const q of towers) { if (away(q) > .5) continue; const at = plan.towers[q.t].at, o = [ou - at[0], o3.y, ov - at[1]], d = [du, d3.y, dv], open = pick?.t === q.t, last = open ? pick.n : q.last;
      for (let n = 1; n <= last; n++) { const [cx, cz, hx, hz] = halfOf(q.t, n), y0 = q.y[n], y1 = n === q.last ? y0 + 3.4 : y0 + H, m = q.names[n].endsWith('L') ? .4 : 2.2, top = open && n === last, w = q.names[n].endsWith('L') ? 0 : .6;
        if (top) { const k = (y0 - o[1]) / d[1]; if (d[1] < 0 && k > 0) { const x = o[0] + d[0] * k, z = o[2] + d[2] * k; if (Math.abs(x - cx) < hx + m && Math.abs(z - cz) < hz + m) add(k, q.t, n, flatAt(q.t, n, x, z)); } continue; }
        const try_ = (lo, hi) => { const h = slab(o, d, lo, hi); if (h) add(h.k, q.t, n, flatAt(q.t, n, o[0] + d[0] * (h.k + 1), o[2] + d[2] * (h.k + 1))); }; try_([cx - hx - w, y0 - .4, cz - hz - w], [cx + hx + w, y1 - .4, cz + hz + w]); if (w) for (const a of [-1, 1]) for (const b of [-1, 1]) try_([cx + a * (hx - 1) - 3.2, y0 - .46, cz + b * (hz - 1) - 3.2], [cx + a * (hx - 1) + 3.2, y0 + 1.05, cz + b * (hz - 1) + 3.2]); } }
    const S0 = plan.site.podium, h = slab([ou, o3.y, ov], [du, d3.y, dv], [S0.u[0], -1, S0.v[0]], [S0.u[1], S0.height, S0.v[1]]); if (h) { const x = ou + du * h.k; add(h.k, Math.abs(x - plan.towers[0].at[0]) < Math.abs(x - plan.towers[1].at[0]) ? 0 : 1, 0, null); }
    return best && { t: best.t, n: best.n, flat: best.flat, point: [o3.x + d3.x * best.k, o3.y + d3.y * best.k, o3.z + d3.z * best.k] }; }

  // ---------------------------------------------------------------- a tower that stands between the camera and the chosen flat melts away
  function covered(e, f, more) { const o = towers[1 - f.t], y = towers[f.t].y[f.n] + 1.3, m = 13 + more, half = o.t ? [17 + more, m] : [m, m], at = plan.towers[o.t].at, pts = f.plan ? f.plan.region.map(p => f.local(...p)) : [[-11, -11], [11, -11], [11, 11], [-11, 11], [0, 0]], c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), [eu, ev] = site.local(e.x, e.z), me = plan.towers[f.t].at; let k = 0;
    for (const p of [...pts, c, c]) { const d = [me[0] + p[0] - eu, y - e.y, me[1] + p[1] - ev], h = slab([eu - at[0], e.y, ev - at[1]], d, [-half[0], -5, -half[1]], [half[0], o.top + more, half[1]]); if (h && h.k < 1) k++; } return k / (pts.length + 2); }
  function clearWay(e, flat, dt) { for (const q of towers) { q.blocked = flat && q.t !== flat.t ? covered(e, flat, q.blocked ? 2.5 : 0) > (q.blocked ? 0 : .12) : false; const g = sat(q.gone + (q.blocked ? dt : -dt) / FADE); if (g !== q.gone) { q.gone = g; uni.uGone.value.setComponent(q.t, away(q)); } } }
  // a whole tower gone at once, without a frame between (somebody takes a photograph from inside it); its shadow stays. Returns what brings it back
  function bare(t) { const q = towers[t], put = d => { q.bare += d; uni.uGone.value.setComponent(t, away(q)); tell(); }; let done = false; put(1); return () => { if (!done) { done = true; put(-1); } }; }

  // the soft light on what is under the finger
  const glow = { want: 0, now: 0, full: .55 }, over = p => { if (!p || p.n < 1) { glow.want = 0; return; } glow.full = p.strong ? 1.5 : .55; const o = uni.uOver.value, f = p.flat && p.flat !== true ? p.flat : null; let w = 0; if (f) { const c = f.local(...f.plan.region.reduce((a, q) => [a[0] + q[0] / f.plan.region.length, a[1] + q[1] / f.plan.region.length], [0, 0])); const k = f.kind[0]; w = k === 'C' ? 2 : k === 'P' ? 3 : 1; uni.uOverC.value.set(Math.sign(c[0]) || 1, Math.sign(c[1]) || 1); } if (o.x !== p.t || o.y !== p.n) glow.now *= .3; o.set(p.t, p.n, glow.now, w); glow.want = 1; };

  function step(dt, cam) {
    const h = core.time; uni.uLitK.value = 1.15 * (1 - .72 * Math.max(soft(22.2, 24.6, h < 6 ? h + 24 : h), 0) * (h > 6 && h < 20 ? 0 : 1)); apply(dt); lods(cam); const g = glow.want - glow.now; if (g) { glow.now = Math.abs(g) < .004 ? glow.want : glow.now + g * (1 - Math.exp(-dt * 9)); uni.uOver.value.z = glow.now * glow.full; } }

  // ---------------------------------------------------------------- what the others get
  const world = (t, x, z) => t < 2 ? site.world(plan.towers[t].at[0] + x, plan.towers[t].at[1] + z) : site.world(x, z), planting = pack.planting.map(([kind, x, y, z, yaw, s, t, n]) => { const w = world(t, x, z); return { kind, p: [w[0], y, w[1]], yaw: yaw + site.yaw, s, t, n }; });
  const lights = pack.lights.map(([t, x, y, z, r, k, n]) => { const w = world(t, x, z); return { p: [w[0], y, w[1]], r, c: [k, k * .66, k * .37], cone: 1, glow: 0 }; });
  if (o.studio) core.ctl.maxPolarAngle = 2.6;        // the studio may look up from the street
  core.tall(88, towers.flatMap(q => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const w = world(q.t, a * 15, b * 14); return [w[0], q.top + 1, w[1]]; })));
  const at = site.world(-21, -40), from = site.world(-158, 128);
  function check() {
    const bad = [], say = (ok, s) => { if (!ok) bad.push('towers: ' + s); }; say(lights.length <= 60, lights.length + ' lights, 60 are allowed'); towers.forEach((q, t) => { say(q.names.length === plan.towers[t].storeys.length && q.y.every((y, i) => Math.abs(y - plan.towers[t].y[i]) < .01), `tower ${t + 1}: the pack does not fit plan.json, run towers.py`); });
    const R = { origin: new T.Vector3(), direction: new T.Vector3() }, was = pick; let miss = 0; set(null, true);
    for (const f of core.flats.all) { const r = f.plan.region, m = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length], a = f.world(m[0], 1.4, 11), b = f.world(m[0], 1.4, 60); R.origin.set(...b); R.direction.set(a[0] - b[0], 0, a[2] - b[2]).normalize(); const h = hit(R); if (h?.flat?.id !== f.id) miss++; } say(!miss, miss + ' flats are not found from outside');
    for (const [t, n] of [[0, 12], [1, 8], [1, 18]]) { set({ t, n }, true); say(state?.n === n && state.k === 1 && state.open.length === 1 && state.open[0].n === n && Math.abs(state.open[0].top - towers[t].y[n] - pack.cut) < 1e-6, `storey ${n} of tower ${t + 1} does not open`); say(api.melted(t, n + 1) === 1 && api.melted(t, n) === 0 && api.up(t, n) === 0, 'melted() is wrong'); say(api.hidden(t) === n + 1 && api.hidden(1 - t) === Infinity, 'hidden() is wrong'); for (const f of core.flats.on(t, n)) { const r = f.plan.region[5] ?? f.plan.region[0], c = f.plan.rooms[0].poly.reduce((s, p, _, l) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]), p = f.world(c[0], 0, c[1]); R.origin.set(p[0], p[1] + 50, p[2]); R.direction.set(0, -1, 0); const h = hit(R); say(h?.flat?.id === f.id, `from above ${f.id} is taken for ${h?.flat?.id}`); } }
    { set(null, true); for (const n of [12, 8, 15, 3, 20, 5, 6, 7, 8, 9]) { set({ t: 0, n }); for (let i = 0; i < 5; i++) apply(.016); say(towers[0].blocks.length <= BLOCKS, 'too many blocks'); } for (let i = 0; i < 140; i++) apply(.016); say(state?.n === 9 && state.k === 1 && !moving && towers[0].blocks.length === 2 && state.open.length === 1, 'quick clicks do not end at the chosen storey'); set(null); for (let i = 0; i < 140; i++) apply(.016); say(!state && !moving && towers[0].blocks.length === 1, 'the tower does not close'); }
    { let told = 0; heard.push(() => told++); told = 0; const back = bare(0); say(api.hidden(0) === 0 && api.gone(0) === 1 && api.hidden(1) !== 0 && uni.uGone.value.x === 1 && told === 1, 'bare() does not hide the tower'); back(); back(); heard.pop(); say(api.hidden(0) !== 0 && towers[0].bare === 0 && uni.uGone.value.x === towers[0].gone && told === 2, 'bare() does not bring the tower back');
      set({ t: 0, n: 12 }, true); let last = null; heard.push(q => { last = q; }); const undo = bare(0); apply(0); undo(); say(last?.open.length === 1 && last.open[0].n === 12, 'after bare() the open storey is told to be closed: its rooms stay empty'); apply(0); heard.pop(); }
    set(was, true); say(planting.every(q => q.p.every(Number.isFinite)), 'planting has a wrong place'); return bad; }
  const api = { step, lights, planting, mirrored, set, hit, floorOf, flatAt, clear: clearWay, bare, look: LOOK, over, check, view: { at: [at[0], 40, at[1]], from: [from[0], 3, from[1]], man: [...(p => [p[0], 0, p[1]])(site.world(-22, -18))] }, coat: uni.uCoat.value, materials: M,
    get pick() { return pick; }, get cut() { return state; }, get moving() { return moving; }, onCut(f) { heard.push(f); f(state); }, top: t => towers[t].top, gone: t => away(towers[t]),
    hidden: t => away(towers[t]) > .5 ? 0 : pick?.t === t ? pick.n + 1 : Infinity,
    // for what stands on a storey: how far it has risen, m; how far it has melted away, 0..1; true while one can look into it. The version changes with each of them
    up: (t, n) => UP * towers[t].k[n], melted: (t, n) => away(towers[t]) > .5 ? 1 : melted(towers[t].k[n]), opened: (t, n) => towers[t].open.some(o => o.n === n), get version() { return version + (away(towers[0]) > .5 ? 'a' : '') + (away(towers[1]) > .5 ? 'b' : ''); } };
  return api;
}
