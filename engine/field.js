// Many copies of one model, each drawn with the level of detail its distance asks for. Row of a copy: 12 numbers, iA iS iC of solid.js.
import * as T from '../vendor/three.module.js?v=d5f84a43';
export const ROW = 12, ROWS = [['iA', 4, 0], ['iS', 4, 4], ['iC', 4, 8]];
// copies n numbers without a new object: thousands of them in a frame would make the browser stop to clean up
export const copy = (to, i, from, o, n = ROW) => { for (let k = 0; k < n; k++) to[i + k] = from[o + k]; };
export const row = (x, y, z, yaw = 0, s = 1, seed = .5, c = [1, 1, 1], a = 0) => [x, y, z, yaw, ...(Array.isArray(s) ? s : [s, s, s]), seed, ...c, a];

export class Field {
  // geos: from the finest to the coarsest; reach: metres up to which each one is used (the last may be Infinity); r, h: size of one copy
  // cast, mirror: the level for the shadow map and for the mirror (the lake, the glass of the towers); -1: none
  constructor(core, { geos, data, reach, r, h, mat = core.solid, depth = core.solidDepth, cast = Math.min(1, geos.length - 1), mirror = geos.length - 1, order = 0, tree = false }) {
    Object.assign(this, { core, d: data instanceof Float32Array ? data : new Float32Array(data), reach, r, h, was: null }); this.n = this.d.length / ROW; this.lod = new Int8Array(this.n).fill(-2); this.on = true;
    this.g = geos.map(g => core.add(core.inst(g, new Float32Array(this.d.length), ROW, ROWS, true), mat, core.main, order)); this.objs = [];
    if (cast >= 0) this.still = core.add(core.inst(geos[cast], this.d, ROW, ROWS), depth, core.shSt, 0, tree); if (mirror >= 0) this.back = core.add(core.inst(geos[mirror], this.d, ROW, ROWS), mat, core.refl); core.fields.push(this);
  }
  show(on) { this.on = on; for (const g of [...this.g, this.still, this.back]) g?.userData.objs.forEach(o => { o.visible = on; }); }
  // after a change of this.d (things that move): everything is written again
  touch() { this.lod.fill(-2); for (const g of [this.still, this.back]) if (g) { g.userData.b.array.set(this.d); g.userData.b.needsUpdate = true; } }
  step(cam, fr) {
    if (!this.on) return; const { d, r, h, lod, reach } = this, s = this.ball ??= new T.Sphere(); let ch = false;
    for (let i = 0; i < this.n; i++) { const o = i * ROW, k = Math.max(d[o + 4], d[o + 5], d[o + 6]); s.center.set(d[o], d[o + 1] + h * d[o + 5] * .5, d[o + 2]); s.radius = Math.hypot(r, h * .5) * k; const far = cam.position.distanceTo(s.center) - s.radius; let l = -1;
      if (fr.intersectsSphere(s)) { l = reach.findIndex((q, j) => far < q * (lod[i] === j ? 1.06 : 1)); } if (l !== lod[i]) { lod[i] = l; ch = true; } }
    if (!ch) return; const n = this.g.map(() => 0); for (let i = 0; i < this.n; i++) if (lod[i] >= 0) copy(this.g[lod[i]].userData.b.array, n[lod[i]]++ * ROW, d, i * ROW); this.g.forEach((g, l) => this.core.upload(g, n[l]));
  }
}
