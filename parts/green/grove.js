// Draws the plants of plants.js: for every copy the list of triangles that is long enough for its distance. The shader does the soft change itself.
import * as T from '../../vendor/three.module.js?v=c5cd1f3d';
import { HEAD, LIGHT } from '../../engine/glsl.js?v=c5cd1f3d';
import { ROW, ROWS } from '../../engine/field.js?v=c5cd1f3d';
import { V, F, F_LITE, F_DEPTH, KINDS, BARK, PLANTS, KEEPS, SWAP } from './plants.js?v=c5cd1f3d';
import { Far, swapAt } from './far.js?v=c5cd1f3d';
import { lifted } from './lift.js?v=c5cd1f3d';

const SHADOW = .17, SHADOW_LITE = .062, MIRROR = .062, v = x => ({ value: x }), v4 = a => new T.Vector4(...a);
export async function leafPicture(core, lite) {
  const b = new Blob([await core.bytes(`assets/green_leaf${lite ? '_s' : ''}.webp`)], { type: 'image/webp' }), im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });       // the colours under empty points must live
  const t = new T.Texture(im); Object.assign(t, { flipY: false, colorSpace: T.NoColorSpace, wrapS: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: lite ? 1 : 4 }); t.needsUpdate = true; return t; }

export class Grove {
  constructor(core, picture) {
    const { mk, lite } = core, u = this.u = { uLeaf: v(picture), uPl: v(Array.from({ length: PLANTS * 2 }, () => new T.Vector4())), uKind: v(KINDS.flatMap(k => k.v.map(v4))), uBark: v(BARK.map(v4)), uZoom: v(1), uFixed: v(SHADOW), uEnd: v(new Float32Array(PLANTS).fill(1e9)), uSwap: v(swapAt(lite)) }, two = { side: T.DoubleSide }, fixed = k => ({ ...u, uFixed: v(k) });
    const def = (d, m) => { Object.assign(m.defines, d); return m; }, vert = lite ? '#define VERT\n#define VLIT\n' + HEAD + LIGHT + V : HEAD + V, frag = lite ? F_LITE : F, L = lite ? { VERTEXLIT: 1 } : {};
    this.mat = def(L, mk(vert, frag, u, { ...two, alphaToCoverage: true })); this.back = def({ ...L, MIRROR: 1, FIXED: 1 }, mk(vert, frag, fixed(MIRROR), two)); this.depth = def({ FIXED: 1 }, mk(HEAD + V, F_DEPTH, fixed(SHADOW), two)); this.depthTree = lite ? def({ FIXED: 1 }, mk(HEAD + V, F_DEPTH, fixed(SHADOW_LITE), two)) : this.depth;
    this.core = core; this.far = new Far(core, u); this.plants = []; this.ball = new T.Sphere(); this.force = 0;
  }
  // name; m: { geos, fb, wb, high, wide, mid }; o: start (metres where the thinning starts), least (part that stays), pull, power, loose, reach (gone behind it), shadow, mirror (levels, -1 none)
  add(name, m, o = {}) {
    const { start = 22, least = .011, pull = .16, power = .5, loose = 1, reach = Infinity, shadow = 2, mirror = 3, tree = true } = o, id = this.plants.length, lite = this.core.lite; if (id >= PLANTS) throw Error('too many kinds of plants'); const from = start * (lite ? .55 : 1), few = Math.max(lite && !tree ? least * .5 : least, .011);
    this.u.uPl.value[id * 2].set(from, m.fb ?? 1, m.wb ?? 1, few); this.u.uPl.value[id * 2 + 1].set(m.mid ?? m.high / 2, pull, power, loose);
    const p = { name, id, m, from, few, reach, shadow: tree && lite ? 3 : shadow, mirror, tree, rows: [], hide: [], cast: [], n: 0, end: Infinity }; if (tree) { this.u.uEnd.value[id] = swapAt(lite) * m.high; p.end = this.u.uEnd.value[id] * SWAP.out; } this.plants.push(p); this.by ??= {}; this.by[name] = p; return p; }
  // a row of the engine (field.js: row()); hide: null or { up(), gone() }: how high it has risen now, m, and how far it has gone, 0..1; cast: false: outside the fine piece, no fine shadow
  put(name, row, hide = null, cast = true) { const p = this.by[name]; if (!p) throw Error('no plant ' + name); const r = row.slice(); r[11] = p.id; p.rows.push(r); p.hide.push(hide); p.cast.push(cast); if (p.tree) this.far.put(parseInt(name), r[0], r[1], r[2], r[5], r[7], r[8], hide); return p; }
  // after all copies are known
  plantAll() {
    const { core } = this; for (const p of this.plants) { p.n = p.rows.length; if (!p.n) continue; p.d = new Float32Array(p.n * ROW); p.rows.forEach((r, i) => p.d.set(r, i * ROW)); p.rows = null; p.off = new Float32Array(p.n); p.up = new Float32Array(p.n); if (p.hide.some(Boolean)) p.d0 = p.d.slice(); p.lod = new Int8Array(p.n).fill(-2); p.can = p.hide.some(Boolean); const g = p.m.geos, top = KEEPS.findLastIndex((k, i) => i < g.length && k >= p.few - 1e-6); p.top = Math.max(top, 0);
      p.g = g.slice(0, p.top + 1).map(q => core.add(core.inst(q, new Float32Array(p.d.length), ROW, ROWS, true), this.mat, core.main, core.lite ? 2 : 0)); if (p.shadow >= 0) { p.sh = core.add(core.inst(g[Math.min(p.shadow, p.top)], p.d.slice(), ROW, ROWS), p.tree ? this.depthTree : this.depth, core.shSt, 0, p.tree); this.cast(p); } }
    this.far.build(); this.mirrors(); }
  cast(p) { let n = 0; const a = p.sh.userData.b.array; for (let i = 0; i < p.n; i++) if (p.cast[i] && p.off[i] < 1) a.set(p.d.subarray(i * ROW, i * ROW + ROW), n++ * ROW); this.core.upload(p.sh, n); }
  // the mirror (lake, wet street, glass) shows the trees as pictures (far.js) and the low plants that stand at the street level; tablets only the reeds
  mirrors() { const { core } = this; this.mir = []; for (const p of this.plants) { if (!p.n || p.tree || p.mirror < 0 || core.lite && p.name !== 'reed') continue; const from = []; for (let i = 0; i < p.n; i++) if (p.d[i * ROW + 1] <= 3) from.push(i); const q = { p, from, g: core.add(core.inst(p.m.geos[Math.min(3, p.top)], new Float32Array(from.length * ROW), ROW, ROWS), this.back, core.refl, core.lite ? 2 : 0) }; this.mir.push(q); this.fill(q); } }
  fill({ p, from, g }) { const a = g.userData.b.array; let n = 0; for (const i of from) if (p.off[i] < 1) a.set(p.d.subarray(i * ROW, i * ROW + ROW), n++ * ROW); this.core.upload(g, n); }
  // when a tower opens or closes
  hidden() { let any = false; for (const p of this.plants) { if (!p.can) continue; let ch = false; p.hide.forEach((h, i) => { if (!h) return; const g = Math.fround(h.gone()), y = Math.fround(h.up()); if (g === p.off[i] && y === p.up[i]) return; p.off[i] = g; p.up[i] = y; ch = true; lifted(p.d, p.d0, i * ROW, y, g); }); if (!ch) continue; any = true; this.fresh = true; p.lod.fill(-2); if (p.sh) this.cast(p); } if (any) { this.far.hidden(); for (const q of this.mir) if (q.p.can) this.fill(q); this.core.shadowsChanged(); } }
  // force: metres, every copy is drawn as if it stood that far (for the pictures that compare the levels)
  step(cam, fr) {
    const s = this.ball, c = cam.position, e = cam.quaternion, zoom = this.force ? this.force / Math.hypot(c.x, c.y - 6, c.z) : Math.abs(Math.tan(cam.fov * Math.PI / 360)) / .2867, key = [c.x, c.y, c.z, e.x, e.y, e.z, e.w, zoom, cam.aspect]; this.u.uZoom.value = zoom;
    if (!this.fresh && this.key && key.every((x, i) => Math.abs(x - this.key[i]) < 1e-5)) return; this.key = key; this.fresh = false;       // the camera stands still
    this.far.step(cam, fr);
    for (const p of this.plants) {
      if (!p.n) continue; const { d, lod, off, m, reach, end } = p, mid = m.mid ?? m.high / 2; let ch = false;
      for (let i = 0, o = 0; i < p.n; i++, o += ROW) { let l = -1; if (off[i] < 1) { const sy = d[o + 5], sx = Math.max(d[o + 4], d[o + 6]), x = c.x - d[o], y = c.y - d[o + 1] - mid * sy, z = c.z - d[o + 2], far = Math.sqrt(x * x + y * y + z * z);
          if (far < reach && far * zoom < end * sy) { s.center.set(d[o], d[o + 1] + m.high * sy * .5, d[o + 2]); s.radius = m.wide * sx * 1.25 + m.high * sy * .55; if (fr.intersectsSphere(s)) { const k = Math.max(Math.min((p.from * sy / (far * zoom)) ** 1.3, 1), p.few); l = p.top; while (l > 0 && KEEPS[l] < k) l--; } } } if (l !== lod[i]) { lod[i] = l; ch = true; } }
      if (!ch) continue; const n = this.n ??= new Int32Array(8); n.fill(0); for (let i = 0, o = 0; i < p.n; i++, o += ROW) if (lod[i] >= 0) { const l = lod[i]; p.g[l].userData.b.array.set(d.subarray(o, o + ROW), n[l]++ * ROW); } p.g.forEach((g, l) => { this.core.upload(g, n[l]); g.userData.objs[0].visible = n[l] > 0; }); }
  }
}
