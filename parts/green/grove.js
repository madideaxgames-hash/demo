// Draws the plants of plants.js: for every copy the list of triangles that is long enough for its distance. The shader does the soft change itself.
import * as T from '../../vendor/three.module.js?v=ba7ae564';
import { HEAD, LIGHT } from '../../engine/glsl.js?v=ba7ae564';
import { ROW, ROWS } from '../../engine/field.js?v=ba7ae564';
import { V, F, F_LITE, F_DEPTH, KINDS, BARK, PLANTS, KEEPS } from './plants.js?v=ba7ae564';

const SHADOW = .17, MIRROR = .062, MIRROR_FAR = .026, FAR_RING = 600, LAST = KEEPS[KEEPS.length - 1], v = x => ({ value: x }), v4 = a => new T.Vector4(...a);
export async function leafPicture(core, lite) {
  const b = await (await fetch(new URL(`assets/green_leaf${lite ? '_s' : ''}.webp`, core.base), { cache: 'no-cache' })).blob(), im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });       // the colours under empty points must live
  const t = new T.Texture(im); Object.assign(t, { flipY: false, colorSpace: T.NoColorSpace, wrapS: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: lite ? 1 : 4 }); t.needsUpdate = true; return t; }

export class Grove {
  constructor(core, picture) {
    const { mk, lite } = core, u = this.u = { uLeaf: v(picture), uPl: v(Array.from({ length: PLANTS * 2 }, () => new T.Vector4())), uKind: v(KINDS.flatMap(k => k.v.map(v4))), uBark: v(BARK.map(v4)), uZoom: v(1), uFixed: v(SHADOW) }, two = { side: T.DoubleSide }, fixed = k => ({ ...u, uFixed: v(k) });
    const def = (d, m) => { Object.assign(m.defines, d); return m; }, vert = lite ? '#define VERT\n#define VLIT\n' + HEAD + LIGHT + V : HEAD + V, frag = lite ? F_LITE : F, L = lite ? { VERTEXLIT: 1 } : {};
    this.mat = def(L, mk(vert, frag, u, { ...two, alphaToCoverage: true })); this.back = def({ ...L, MIRROR: 1, FIXED: 1 }, mk(vert, frag, fixed(MIRROR), two)); this.depth = def({ FIXED: 1 }, mk(HEAD + V, F_DEPTH, fixed(SHADOW), two)); this.backMid = def({ ...L, MIRROR: 1, FIXED: 1 }, mk(vert, frag, fixed(MIRROR_FAR), two)); this.backFar = def({ ...L, MIRROR: 1, FIXED: 1, ...lite && { FARLIT: 1 } }, mk(vert, frag, fixed(LAST), two)); this.depthFar = def({ FIXED: 1 }, mk(HEAD + V, F_DEPTH, fixed(LAST), two));
    this.matFar = lite ? def({ ...L, FARLIT: 1, FIXED: 1 }, mk(vert, frag, fixed(LAST), two)) : this.mat; this.core = core; this.plants = []; this.ball = new T.Sphere(); this.force = 0;
  }
  // name; m: { geos, fb, wb, high, wide, mid }; o: start (metres where the thinning starts), least (part that stays), pull, power, loose, reach (gone behind it), shadow, mirror (levels, -1 none)
  add(name, m, o = {}) {
    const { start = 22, least = .011, pull = .16, power = .5, loose = 1, reach = Infinity, shadow = 2, mirror = 3, tree = true } = o, id = this.plants.length, lite = this.core.lite; if (id >= PLANTS) throw Error('too many kinds of plants'); const from = start * (lite ? .55 : 1), few = Math.max(lite && !tree ? least * .5 : least, .011);
    this.u.uPl.value[id * 2].set(from, m.fb ?? 1, m.wb ?? 1, few); this.u.uPl.value[id * 2 + 1].set(m.mid ?? m.high / 2, pull, power, loose);
    const p = { name, id, m, from, few, reach, shadow, mirror, tree, ring: !!o.ring, rows: [], hide: [], n: 0 }; this.plants.push(p); this.by ??= {}; this.by[name] = p; return p; }
  // a row of the engine (field.js: row()); hide(): true while the copy must not be seen
  put(name, row, hide = null) { const p = this.by[name]; if (!p) throw Error('no plant ' + name); const r = row.slice(); r[11] = p.id; p.rows.push(r); p.hide.push(hide); return p; }
  // after all copies are known
  plantAll() {
    const { core } = this; for (const p of this.plants) { p.n = p.rows.length; if (!p.n) continue; p.d = new Float32Array(p.n * ROW); p.rows.forEach((r, i) => p.d.set(r, i * ROW)); p.rows = null; p.off = new Uint8Array(p.n); p.lod = new Int8Array(p.n).fill(-2); p.can = p.hide.some(Boolean); const g = p.m.geos, top = KEEPS.findLastIndex((k, i) => i < g.length && k >= p.few - 1e-6); p.top = Math.max(top, 0);
      if (p.ring) { const q = g[g.length - 1]; p.g = [core.add(core.inst(q, p.d, ROW, ROWS), this.matFar, core.main, core.lite ? 2 : 0)]; core.add(core.inst(q, p.d, ROW, ROWS), this.depthFar, core.shFar); if (!core.lite) { let n = 0; while (n < p.n && Math.hypot(p.d[n * ROW], p.d[n * ROW + 2]) < FAR_RING) n++; core.add(core.inst(q, p.d.slice(0, n * ROW), ROW, ROWS), this.backFar, core.refl); } continue; }      // the surroundings: always the coarsest list, nothing to do for each frame
      p.g = g.slice(0, p.top + 1).map(q => core.add(core.inst(q, new Float32Array(p.d.length), ROW, ROWS, true), this.mat, core.main, core.lite ? 2 : 0)); if (p.shadow >= 0) p.sh = core.add(core.inst(g[Math.min(p.shadow, p.top)], p.d.slice(), ROW, ROWS), this.depth, core.shSt, 0, p.tree); }
    this.mirrors(); }
  // the mirror (lake, wet street, glass) sees fewer things: one variant for all trees of a species, the far ones coarser; low plants only at the street level
  mirrors() {
    const { core } = this, G = new Map(), S = core.plan.site.bounds, near = (x, z) => { const [u, v] = core.site.local(x, z); return u > S.u[0] - 25 && u < S.u[1] + 25 && v > S.v[0] - 25 && v < S.v[1] + 25; };
    for (const p of this.plants) { if (!p.n || p.ring || p.mirror < 0 || core.lite && !p.tree && p.name !== 'reed') continue; for (let i = 0; i < p.n; i++) { const o = i * ROW, far = p.tree && (core.lite || !near(p.d[o], p.d[o + 2])); if (!p.tree && p.d[o + 1] > 3) continue; const k = p.tree ? p.name[0] + far : p.name; let q = G.get(k); if (!q) G.set(k, q = { lead: p, far, from: [] }); q.from.push(p, i); q.can ||= p.can; } }
    this.mir = [...G.values()]; for (const q of this.mir) { const g = q.lead.m.geos; q.g = core.add(core.inst(g[Math.min(q.far ? core.lite ? 5 : 4 : 3, q.lead.top)], new Float32Array(q.from.length / 2 * ROW), ROW, ROWS), q.far ? core.lite ? this.backFar : this.backMid : this.back, core.refl, core.lite ? 2 : 0); this.fill(q); } }
  fill(q) { const a = q.g.userData.b.array; let n = 0; for (let j = 0; j < q.from.length; j += 2) { const p = q.from[j], i = q.from[j + 1]; if (p.off[i]) continue; a.set(p.d.subarray(i * ROW, i * ROW + ROW), n * ROW); a[n * ROW + 11] = q.lead.id; n++; } this.core.upload(q.g, n); }
  // when a tower opens or closes
  hidden() { let any = false; for (const p of this.plants) { if (!p.can) continue; let ch = false; p.hide.forEach((h, i) => { const x = h && h() ? 1 : 0; if (x !== p.off[i]) { p.off[i] = x; ch = true; } }); if (!ch) continue; any = true; this.fresh = true; p.lod.fill(-2); for (const g of [p.sh]) { if (!g) continue; let n = 0; const a = g.userData.b.array; for (let i = 0; i < p.n; i++) if (!p.off[i]) a.set(p.d.subarray(i * ROW, i * ROW + ROW), n++ * ROW); this.core.upload(g, n); } } if (any) { for (const q of this.mir) if (q.can) this.fill(q); this.core.shadowsChanged(); } }
  // force: metres, every copy is drawn as if it stood that far (for the pictures that compare the levels)
  step(cam, fr) {
    const s = this.ball, c = cam.position, e = cam.quaternion, zoom = this.force ? this.force / Math.hypot(c.x, c.y - 6, c.z) : Math.abs(Math.tan(cam.fov * Math.PI / 360)) / .2867, key = [c.x, c.y, c.z, e.x, e.y, e.z, e.w, zoom, cam.aspect]; this.u.uZoom.value = zoom;
    if (!this.fresh && this.key && key.every((x, i) => Math.abs(x - this.key[i]) < 1e-5)) return; this.key = key; this.fresh = false;       // the camera stands still
    for (const p of this.plants) {
      if (!p.n || p.ring) continue; const { d, lod, off, m, reach } = p, mid = m.mid ?? m.high / 2; let ch = false;
      for (let i = 0, o = 0; i < p.n; i++, o += ROW) { let l = -1; if (!off[i]) { const sy = d[o + 5], sx = Math.max(d[o + 4], d[o + 6]), x = c.x - d[o], y = c.y - d[o + 1] - mid * sy, z = c.z - d[o + 2], far = Math.sqrt(x * x + y * y + z * z);
          if (far < reach) { s.center.set(d[o], d[o + 1] + m.high * sy * .5, d[o + 2]); s.radius = m.wide * sx * 1.25 + m.high * sy * .55; if (fr.intersectsSphere(s)) { const k = Math.max(Math.min((p.from * sy / (far * zoom)) ** 1.3, 1), p.few); l = p.top; while (l > 0 && KEEPS[l] < k) l--; } } } if (l !== lod[i]) { lod[i] = l; ch = true; } }
      if (!ch) continue; const n = this.n ??= new Int32Array(8); n.fill(0); for (let i = 0, o = 0; i < p.n; i++, o += ROW) if (lod[i] >= 0) { const l = lod[i]; p.g[l].userData.b.array.set(d.subarray(o, o + ROW), n[l]++ * ROW); } p.g.forEach((g, l) => { this.core.upload(g, n[l]); g.userData.objs[0].visible = n[l] > 0; }); }
  }
}
