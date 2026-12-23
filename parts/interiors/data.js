// The rooms of one flat type: loads what build.py wrote and puts all its furniture into one mesh for the walk and one for the storey seen from above (cut open at 1.5 m).
// Everything is in the frame of the flat (metres of plan.json); cut.js and room.js bring it into the world.
import * as T from '../../vendor/three.module.js?v=9a9caadd';

const CAP = [.042, .037, .032], WHOLE = /^(floor_lamp|plant|vase|table_lamp|office_chair|umbrella|planter|out_|lounger|fire)/, SPARSE = /^(decor|vase|plant|planter|pendant|wardrobe_open|coat_wall|umbrella|table_|floor_lamp|shower|towel|basin|toilet|office|bar_stool|nightstand|lounge|fire|out_|curtain|hall_bench|bench|desk|kids_shelf|coffee|side_table|dining_chair)/;
// whose colour follows the choice of the finish: 1 sofa, 2 chairs and cushions, 3 curtains (finish.js)
const wears = (n, slot) => /^sofa/.test(n) ? slot : slot === 1 ? /^(armchair|dining_chair|bar_stool|pouf)/.test(n) ? 2 : n === 'curtain' ? 3 : 0 : 0;
export const OUTDOOR = /^(out_|lounger|umbrella|planter|fire)/;

class Mesh {
  constructor(n, m) { this.p = new Float32Array(n * 3); this.n = new Int8Array(n * 4); this.c = new Uint8Array(n * 4); this.g = new Int16Array(n * 2); this.s = new Uint8Array(n * 4); this.r = new Uint8Array(n * 4); this.i = new Uint32Array(m); this.nv = this.ni = 0; }
  geometry() {
    const g = new T.BufferGeometry(), a = (k, q, w, norm) => g.setAttribute(k, new T.BufferAttribute(q.slice(0, this.nv * w), w, norm));
    a('position', this.p, 3); a('aN', this.n, 4); a('aC', this.c, 4, true); a('aG', this.g, 2); a('aS', this.s, 4); a('aR', this.r, 4); g.setIndex(new T.BufferAttribute(this.i.slice(0, this.ni), 1)); return g; }
}

// all pieces as one mesh. lod: name -> level; cut: null or the height where everything is cut off and closed with a dark cap
// plain: the cloth keeps the colours of the model, or takes the colour c of its row, whatever finish the flats have
// aR: number of the room, seed of the piece, finish + 8 for a rug + 16 * number of a mirror, root of how light the cloth was painted
function merge(F, rows, lod, cut, trim, plain) {
  const list = rows.map(q => ({ q, name: `${q.n}.${lod(q.n)}`, clip: cut && !WHOLE.test(q.n) ? cut : 1e9 })).filter(o => !cut || o.q.p[1] < cut - .1); let nv = 0, ni = 0;
  for (const o of list) { o.g = F.geo(o.name); const v = o.g.attributes.position.count, i = o.g.index.count; o.tall = o.g.userData.box[0][1] + o.g.userData.box[1][1] + o.q.p[1] > o.clip; nv += o.tall ? v + i : v; ni += i; } if (trim) { nv += trim.v; ni += trim.v; }
  const M = new Mesh(nv, ni); let glass = 0;
  list.forEach(({ q, g, clip, tall }, no) => {
    const P = g.attributes.position.array, N = g.attributes.aN.array, C = g.attributes.aC.array, G = g.attributes.aG.array, S = g.attributes.aS.array, I = g.index.array, n = P.length / 3, b = M.nv, c = Math.cos(q.a), s = Math.sin(q.a), [sx, sy, sz] = q.s, flip = sx * sy * sz < 0, slots = F.slots[q.n], rug = q.n.startsWith('rug') ? 8 : 0, face = q.n.startsWith('mirror') ? ++glass * 16 : 0, seed = Math.round((Math.sin(no * 12.9 + q.p[0] * 7.1) * .5 + .5) * 255);
    const base = [0, 1, 2].map(k => slots[k] ? Math.round(Math.sqrt(slots[k][0] * .3 + slots[k][1] * .6 + slots[k][2] * .1) * 255) : 0), cls = plain ? [0, 0, 0] : [0, wears(q.n, 1), wears(q.n, 2)];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3] * sx, y = P[i * 3 + 1] * sy, z = P[i * 3 + 2] * sz, j = b + i; M.p[j * 3] = c * x + s * z + q.p[0]; M.p[j * 3 + 1] = Math.min(y + q.p[1], clip); M.p[j * 3 + 2] = -s * x + c * z + q.p[2];
      const nx = N[i * 4] / sx, ny = N[i * 4 + 1] / sy, nz = N[i * 4 + 2] / sz, l = 127 / (Math.hypot(nx, ny, nz) || 1); M.n[j * 4] = (c * nx + s * nz) * l; M.n[j * 4 + 1] = ny * l; M.n[j * 4 + 2] = (-s * nx + c * nz) * l; M.n[j * 4 + 3] = N[i * 4 + 3];
      const k = S[i * 4] < 3 ? S[i * 4] : 0; M.r[j * 4] = q.r; M.r[j * 4 + 1] = seed; M.r[j * 4 + 2] = cls[k] + rug + (face && N[i * 4 + 3] === 12 && N[i * 4 + 2] > 110 ? face : 0); M.r[j * 4 + 3] = base[k];
    }
    M.c.set(C, b * 4); if (plain && q.c) for (let i = 0; i < n; i++) if (S[i * 4] === 1) { const o = i * 4, l = Math.min((C[o] ** 2 * .3 + C[o + 1] ** 2 * .6 + C[o + 2] ** 2 * .1) / Math.max(base[1] ** 2, 1), 1.6); for (let a = 0; a < 3; a++) M.c[(b + i) * 4 + a] = Math.sqrt(Math.min(q.c[a] * l, 1)) * 255; }
    M.g.set(G, b * 2); M.s.set(S, b * 4); M.nv += n; let e = M.ni;
    for (let t = 0; t < I.length; t += 3) {
      let A = I[t], B = I[t + 1], D = I[t + 2]; if (flip) [B, D] = [D, B];
      if (tall) { const h = k => P[k * 3 + 1] * sy + q.p[1] >= clip - 1e-4; if (h(A) && h(B) && h(D)) {        // wholly above the cut: it becomes a part of the cap
        const f = M.nv; [A, B, D].forEach((k, w) => { const j = f + w, o = b + k; M.p.set([M.p[o * 3], clip, M.p[o * 3 + 2]], j * 3); M.n.set([0, 127, 0, 0], j * 4); M.c.set([...CAP.map(x => Math.sqrt(x) * 255), 255], j * 4); M.r.set([q.r, seed, 0, 0], j * 4); }); M.nv += 3; const [a, d, w] = [0, 1, 2].map(k => [M.p[(f + k) * 3], M.p[(f + k) * 3 + 2]]), up = (d[1] - a[1]) * (w[0] - a[0]) - (d[0] - a[0]) * (w[1] - a[1]); if (Math.abs(up) > 1e-8) M.i.set(up > 0 ? [f, f + 1, f + 2] : [f, f + 2, f + 1], e), e += 3; continue; } }
      M.i[e++] = A + b; M.i[e++] = B + b; M.i[e++] = D + b;
    } M.ni = e;
  });
  if (trim) for (let t = 0; t < trim.v; t += 3) {            // frames of the windows, handles, small lamps, cords. On the open storey the towers draw the rail and the blades of the balconies
    if (cut && trim.r[t] === trim.out) continue;
    const y = [0, 1, 2].map(k => trim.p[(t + k) * 3 + 1]), lo = Math.min(...y); let cap = false; if (cut && lo >= cut - 1e-4) { if (lo < 2.9 || trim.n[t * 4 + 1] < 100) continue; cap = true; }
    for (let k = 0; k < 3; k++) { const o = t + k, j = M.nv; M.p.set([trim.p[o * 3], Math.min(y[k], cut || 1e9), trim.p[o * 3 + 2]], j * 3); M.n.set(trim.n.subarray(o * 4, o * 4 + 4), j * 4); M.c.set(cap ? [...CAP.map(x => Math.sqrt(x) * 255), 255] : [...trim.c.subarray(o * 3, o * 3 + 3), 255], j * 4); if (cap) M.n[j * 4 + 3] = 0; else if (trim.n[o * 4 + 3] === 9) M.s[j * 4 + 1] = 1; const h = Math.abs(trim.n[o * 4 + 1]) > 80; M.g.set([trim.p[o * 3 + (h ? 0 : 1)] * 1e4 % 32000, (h ? trim.p[o * 3 + 2] : trim.p[o * 3] + trim.p[o * 3 + 2]) * 1e4 % 32000], j * 2); M.r[j * 4] = trim.r[o]; M.i[M.ni++] = j; M.nv++; } }
  return M.geometry();
}

const shell = (pack, name) => {
  const m = pack.meta.meshes[name], q = pack.arr(name + '.p'), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + (q[i] + 32767) / 65534 * m.size[i % 3];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(pack.arr(name + '.n'), 4)); g.setAttribute('aL', new T.BufferAttribute(pack.arr(name + '.l'), 4)); g.setAttribute('aS', new T.BufferAttribute(pack.arr(name + '.s'), 2)); g.setIndex(new T.BufferAttribute(pack.arr(name + '.i'), 1)); return g; };

// the picture of the light, one byte a point
async function sheet(core, file) { const b = new Blob([await core.bytes('assets/' + file)], { type: 'image/webp' }), p = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new T.Texture(p); Object.assign(t, { flipY: false, premultiplyAlpha: false, colorSpace: T.NoColorSpace, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, unpackAlignment: 1 }); t.needsUpdate = true; return t; }

export const PARTS = ['skyW', 'skyS', 'skyE', 'ground', 'sunW', 'sunS', 'sunE', 'lamp', 'always', 'open', 'floor', 'wall', 'lampfloor', 'lampwall'], AIRS = 13;
// where the mirrors hang: middle of the glass, the way it looks (x, z), half its size
function mirrors(F, rows) {
  return rows.filter(q => q.n.startsWith('mirror')).map(q => { const g = F.geo(q.n + '.1'), P = g.attributes.position.array, N = g.attributes.aN.array, lo = [9, 9, -9], hi = [-9, -9, -9]; for (let i = 0; i < P.length / 3; i++) if (N[i * 4 + 3] === 12 && N[i * 4 + 2] > 110) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); }
    const c = Math.cos(q.a), s = Math.sin(q.a), x = (lo[0] + hi[0]) / 2, z = hi[2]; return { room: q.r, at: [c * x + s * z + q.p[0], (lo[1] + hi[1]) / 2 + q.p[1], -s * x + c * z + q.p[2]], n: [s, c], half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2] }; }); }

export const filesOf = kind => [`assets/interiors_${kind}.json`, `assets/interiors_${kind}.bin`, `assets/interiors_${kind}.webp`];
// a type is loaded once; when it did not come, the next one who needs it asks again
const loaded = new Map();
export const loadFlat = (core, F, kind) => loaded.get(kind) ?? (loaded.set(kind, (async () => {
  const pack = await core.load('interiors_' + kind), D = pack.meta.data, light = await sheet(core, `interiors_${kind}.webp`), S = D.sheet, hall = !!D.hall, no = hall ? -1 : D.rooms.length - 1;        // a hall (halls.py) has no balcony, no windows of its own and nobody walks there
  const trim = hall ? null : { out: no, v: pack.meta.meshes.trim.v, p: pack.arr('trim.p'), n: pack.arr('trim.n'), c: pack.arr('trim.c'), r: pack.arr('trim.r') };
  const lod = core.lite ? n => SPARSE.test(n) ? 2 : 1 : () => 1, inside = D.rows.filter(q => q.r !== no), outside = D.rows.filter(q => q.r === no), made = {}, once = (k, f) => made[k] ??= f();
  const at = new Float32Array(PARTS.length * 4); PARTS.forEach((k, i) => at.set(S.at[k] ? [...S.at[k], S.most[k], 0] : [0, 0, 0, 0], i * 4));
  const air = new Float32Array(AIRS * 8); D.air.forEach((a, i) => air.set(a, i * 8)); let dark = 0; D.rooms.forEach((r, i) => { if (!r.windows) dark |= 1 << i; });
  return { kind, D, light, at, air, dark, out: S.out, albedo: S.albedo, size: S.tile, ground: hall ? null : { ...D.ground, d: pack.arr('ground') }, rooms: D.rooms, balcony: no, mirrors: mirrors(F, D.rows),
    // the meshes are made when they are asked for the first time
    get block() { return once('block', () => { const m = pack.meta.meshes.block, q = pack.arr('block.p'), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + (q[i] + 32767) / 65534 * m.size[i % 3]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(pack.arr('block.i'), 1)); return g; }); },
    get walk() { return once('walk', () => shell(pack, 'walk')); }, get cut() { return once('cut', () => shell(pack, 'cut')); },
    get cutThings() { return once('cutThings', () => merge(F, inside, lod, D.cut, trim, hall)); }, get cutOut() { return hall ? null : once('cutOut', () => merge(F, outside, lod, D.cut)); },
    get things() { return once('things', () => merge(F, D.rows, () => core.lite ? 1 : 0, 0, trim)); }, get thingsFar() { return core.lite ? this.things : once('thingsFar', () => merge(F, D.rows, () => 1, 0, trim)); } };
})().catch(e => { loaded.delete(kind); throw e; })), loaded.get(kind));
