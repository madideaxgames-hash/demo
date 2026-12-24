// Where people go: along the walks of the street, over crossings only when they may, along the paths of the green. No drawing here, so it can be checked without a picture.
// roads: { walks: [{ id, cls, p, w, y, a, b, j, g }], signal, phase(j, g) }; paths: [{ p: [[x, z]] or [[x, y, z]], y: a number or one for each point, n: how many people it is meant for, w }]
import { Path } from '../cars/traffic.js?v=5942df53';
const clamp = (x, a, b) => Math.min(Math.max(x, a), b), rnd = Math.random, AHEAD = .85;

export class Routes {
  // edge(x, z): metres to the edge of the piece; near(x, z): 0..1, how much people like a place
  constructor({ walks = [], paths = [], roads = {}, edge, near = () => 1 }) {
    Object.assign(this, { roads, edge, near, t: 0, groups: [], fixed: [], red: new Map() }); this.ways = new Map(); roads.busy ??= new Map(); roads.wish ??= new Map();
    for (const w of walks) this.add(w.id, w.p, { w: w.w ?? 2, y: w.y ?? 0, a: w.a ?? [], b: w.b ?? [], cross: w.cls === 'crossing', j: w.j, g: w.g, cls: w.cls, big: 1 });
    // paths of the green: joined to each other and to the walks where their ends come close
    const own = paths.map((q, i) => this.add('p' + i, q.p.map(r => r.length > 2 ? [r[0], r[2]] : r), { w: q.w ?? 1.8, y: Array.isArray(q.y) ? q.y[0] : q.y ?? (q.p[0].length > 2 ? q.p[0][1] : 0), h: Array.isArray(q.y) ? q.y : q.p[0].length > 2 ? q.p.map(r => r[1]) : null, a: [], b: [], cross: false, cls: 'path', n: q.n ?? 0, run: q.run, big: 1 })).filter(Boolean);
    for (const q of own) for (const e of ['a', 'b']) this.tie(q, e);
    this.prune(); for (const w of this.ways.values()) { const m = w.at(w.len / 2); w.like = Math.max(near(...m), (w.n ?? 0) / 14); w.inside = 0; for (let s = 0; s <= w.len; s += 2) if (edge(...w.at(s)) > 1) w.inside += 2; }
  }
  // joins an end of a path to the way beside it; a way that is met in its middle is cut in two there
  tie(q, e) {
    const p = e === 'a' ? q.p[0] : q.p.at(-1), y = this.high(q, 1, e === 'a' ? 0 : q.len); let best = null;
    for (const o of this.ways.values()) { if (o === q || o.cross) continue; for (let i = 1; i < o.p.length; i++) { const a = o.p[i - 1], b = o.p[i], x = b[0] - a[0], z = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1), 0, 1), d = Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - z * t), s = o.d[i - 1] + t * Math.hypot(x, z); if (d < (best?.d ?? 4.5) && Math.abs(this.high(o, 1, s) - y) < .5) best = { o, d, s }; } }
    if (!best) return; const { o, s } = best, link = (w, f) => { if (!q[e].includes(w.id)) q[e].push(w.id); if (!w[f].includes(q.id)) w[f].push(q.id); };
    if (s < 1.5) { link(o, 'a'); for (const i of o.a) if (i !== q.id && !q[e].includes(i)) q[e].push(i); } else if (s > o.len - 1.5) { link(o, 'b'); for (const i of o.b) if (i !== q.id && !q[e].includes(i)) q[e].push(i); } else { const r = this.split(o, s); link(o, 'b'); link(r, 'a'); }
  }
  split(o, s) {
    let i = 1; while (o.d[i] < s) i++; const m = o.at(s), ym = this.high(o, 1, s), end = o.p.at(-1), keep = Object.fromEntries(['w', 'y', 'cross', 'cls', 'n', 'run', 'big'].map(k => [k, o[k]])), id = `${o.id}/${this.ways.size}`, old = o.b, h = o.h;
    const r = this.add(id, [m, ...o.p.slice(i)], { ...keep, h: h && [ym, ...h.slice(i)], a: [o.id], b: old }), l = this.add(o.id, [...o.p.slice(0, i), m], { ...keep, h: h && [...h.slice(0, i), ym], a: o.a, b: [id] });
    for (const n of old) { const w = this.ways.get(n); if (w) for (const f of ['a', 'b']) { const g = f === 'a' ? w.p[0] : w.p.at(-1); if (Math.hypot(g[0] - end[0], g[1] - end[1]) < 4.5) w[f] = w[f].map(x => x === o.id ? id : x); } }
    Object.assign(o, l); this.ways.set(o.id, o); return r;
  }
  // short blind ends inside the piece and islands of a few metres are of no use: people would turn round and round there
  prune() { const W = this.ways, drop = w => { W.delete(w.id); for (const q of W.values()) { q.a = q.a.filter(i => i !== w.id); q.b = q.b.filter(i => i !== w.id); } }; for (const w of W.values()) { w.a = w.a.filter(i => i !== w.id && W.has(i)); w.b = w.b.filter(i => i !== w.id && W.has(i)); }
    for (let on = true; on;) { on = false; for (const w of [...W.values()]) if (w.len < 25 && !w.n && [[w.a, w.p[0]], [w.b, w.p.at(-1)]].some(([l, p]) => !l.length && this.edge(...p) > 2)) { drop(w); on = true; } }
    const seen = new Set(); for (const w of [...W.values()]) { if (seen.has(w.id)) continue; const isle = [w], q = [w]; seen.add(w.id); while (q.length) { const e = q.pop(); for (const i of [...e.a, ...e.b]) if (!seen.has(i)) { seen.add(i); isle.push(W.get(i)); q.push(W.get(i)); } } if (isle.reduce((a, e) => a + e.len, 0) < 40 && !isle.some(e => e.n)) isle.forEach(drop); } }
  add(id, p, o) { if (p.length < 2) return null; const w = Object.assign(new Path(p), o, { id }); if (w.len < .05) return null; this.ways.set(id, w); return w; }
  // a point s metres along a way in the direction d, off metres to the right
  spot(w, d, s, off) { const q = d > 0 ? s : w.len - s, a = w.at(q), b = w.at(q + .3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l * d, z = (b[1] - a[1]) / l * d; return [a[0] - z * off, a[1] + x * off]; }
  high(w, d, s) { if (!w.h) return w.y; const q = clamp(d > 0 ? s : w.len - s, 0, w.len); let i = 1; while (i < w.d.length - 1 && w.d[i] < q) i++; return w.h[i - 1] + (w.h[i] - w.h[i - 1]) * clamp((q - w.d[i - 1]) / ((w.d[i] - w.d[i - 1]) || 1), 0, 1); }
  // which way after this one, and from which end
  choose(g) { const w = g.way, end = g.dir > 0 ? w.p.at(-1) : w.p[0], ids = (g.dir > 0 ? w.b : w.a).filter(i => i !== w.id && this.ways.has(i)); if (!ids.length) { g.next = null; return; }
    const k = ids.map(i => { const q = this.ways.get(i); return (q.like + .04) * (q.cross ? .75 : 1) * (g.run && q.cls === 'path' ? 4 : 1) * (g.from === i ? .02 : 1) * ((q.a.includes(w.id) ? q.b : q.a).length || q.inside < q.len - 3 ? 1 : .1) * (q.inside > 1 ? 1 : .3); }); let r = rnd() * k.reduce((a, b) => a + b, 0), i = 0; while (i < k.length - 1 && (r -= k[i]) > 0) i++; const n = this.ways.get(ids[i]), d0 = Math.hypot(n.p[0][0] - end[0], n.p[0][1] - end[1]), d1 = Math.hypot(n.p.at(-1)[0] - end[0], n.p.at(-1)[1] - end[1]); g.next = n; g.ndir = d0 <= d1 ? 1 : -1; }
  // puts a group on a way; first: anywhere, later: where the walks come over the edge
  place(g, first) {
    const ws = [...this.ways.values()].filter(w => !w.cross && w.inside > 1 && (!g.only || g.only.includes(w.id))); if (!ws.length) return false;
    for (let n = 0; n < 60; n++) { const k = ws.map(w => (w.like + .06) * (first ? Math.min(w.inside, 60) : 1) * (g.run && w.cls === 'path' ? 5 : 1)); let r = rnd() * k.reduce((a, b) => a + b, 0), i = 0; while (i < k.length - 1 && (r -= k[i]) > 0) i++; const w = ws[i]; let dir = rnd() < .5 ? 1 : -1, s;
      if (first || g.only) { s = rnd() * w.len; if (this.edge(...w.at(dir > 0 ? s : w.len - s)) < 2) continue; } else { const a = this.edge(...w.p[0]), b = this.edge(...w.p.at(-1)); if (a > 0 && b > 0) continue; dir = a < b ? 1 : -1; for (s = 0; s < w.len && this.edge(...w.at(dir > 0 ? s : w.len - s)) < -.5; s += .5); if (s >= w.len) continue; }
      const [x, z] = this.spot(w, dir, s, g.side * w.w / 2), q = this.spot(w, dir, s + .5, g.side * w.w / 2); if ([...this.groups, ...this.fixed].some(o => o !== g && (o.way || !o.v0) && Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
      Object.assign(g, { way: w, dir, s, x, z, y: this.high(w, dir, s), yaw: Math.atan2(-(q[1] - z), q[0] - x), v: g.v0, from: null, go: false, dodge: 0, wait: 0, fade: first ? 1 : 0, born: 0 }); this.choose(g); return true; }
    return false; }
  // a group: o.v0 its pace, o.side -1..1 where on the walk, o.run, o.wide half its width
  join(o) { const g = { side: .15 + rnd() * .5, v0: 1.3, wide: .3, dodge: 0, ...o }; if (!this.place(g, true)) return null; this.groups.push(g); return g; }
  // may the group step on the crossing now?
  may(g, c) {
    const need = c.len / (g.v0 * 1.05) + 1.2, S = this.roads.signal, free = this.roads.free?.(c.id) ?? true; if (c.j !== undefined && S && this.roads.phase && this.signalled(c.j)) { const since = this.red.get(c.j + ':' + c.g); if (since === undefined) return false; const n = this.groupsOf(c.j), all = (n - 1) * (S.green_s + S.amber_s + S.all_red_s) + S.all_red_s; return free && this.t - since < all - need; }
    return free; }
  signalled(j) { return !!this.roads.junctions?.find(q => q.id === j)?.signal; }
  groupsOf(j) { return Math.max(this.roads.junctions?.find(q => q.id === j)?.groups.length ?? 1, 1); }
  // t: the clock of the page (the signals follow it)
  step(dt, t) {
    this.t = t; const R = this.roads, add = (m, k, n) => { const v = (m.get(k) ?? 0) + n; v > 0 ? m.set(k, v) : m.delete(k); }; R.wish.clear();
    if (R.phase) { this.pairs ??= [...new Set([...this.ways.values()].filter(w => w.cross && this.signalled(w.j)).map(w => w.j + ':' + w.g))].map(k => [k, ...k.split(':').map(Number)]); for (const [k, j, g] of this.pairs) { if (R.phase(j, g) !== 0) this.red.delete(k); else if (!this.red.has(k)) this.red.set(k, this.first === undefined ? -1e9 : t); } this.first = 1; }
    for (const g of this.groups) {
      const w = g.way, left = w.len - g.s, C = Math.cos(g.yaw), Z = -Math.sin(g.yaw); let want = g.v0 * (w.cross ? 1.08 : 1);
      if (g.next?.cross && !g.go && left < 6) { if (left < 1.6 && this.may(g, g.next)) { g.go = true; add(R.busy, g.next.id, 1); } else { want = Math.min(want, Math.sqrt(Math.max(2 * .9 * (left - .45), 0))); if (left < 2.5 && !this.signalled(g.next.j)) R.wish.set(g.next.id, 1); } }
      // step aside for those who come; behind a slower one: overtake or slow down
      let push = 0, slip = 0; for (const l of [this.groups, this.fixed]) for (const o of l) { if (o === g) continue; const rx = o.x - g.x, rz = o.z - g.z; if (Math.abs(rx) > 3.2 || Math.abs(rz) > 3.2) continue; const f = rx * C + rz * Z, l = -rx * Z + rz * C, room = g.wide + o.wide + .22, gap = room * .8 - Math.hypot(rx, rz); if (gap > 0) slip += (l >= 0 ? -1 : 1) * gap * 3; if (f > -.2 && f < 2.8 && Math.abs(l) < room) { push += (l >= 0 ? -1 : 1) * (room - Math.abs(l)) * (1 - f / 3.4); if (f < room + .35 && f > 0 && o.v < want && Math.cos(o.yaw - g.yaw) > .2) want = Math.min(want, o.v + .1); } }
      const lim = Math.max(w.w / 2 - .25, .15); g.dodge += (clamp(push * 1.5, -1.1, 1.1) - g.dodge) * Math.min(dt * 2.2, 1); const off = o => clamp(g.side * o.w / 2 + g.dodge, -lim, lim); g.v += clamp(want - g.v, -2.4 * dt, 1.3 * dt); if (g.v < .03 && want < .05) g.v = 0; g.wait = g.v < .1 ? g.wait + dt : 0;
      // the place ahead that the group walks to: the middle of three points of the way, so corners become round
      const ahead = q => q <= w.len || !g.next ? this.spot(w, g.dir, q, off(w)) : this.spot(g.next, g.ndir, q - w.len, off(g.next)), goal = () => { const a = ahead(g.s + .45), b = ahead(g.s + .95), c = ahead(g.s + 1.45); return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; }; let ds = g.v * dt;
      if (ds > 0) { const last = g.next?.cross && !g.go ? w.len - .3 : 1e9; let q = goal(); for (let i = 0; i < 14 && g.s < last && Math.hypot(q[0] - g.x, q[1] - g.z) < AHEAD; i++) { g.s += .03; q = goal(); }
        const a = Math.atan2(-(q[1] - g.z), q[0] - g.x), d = Math.atan2(Math.sin(a - g.yaw), Math.cos(a - g.yaw)); if (Math.abs(d) > .9) ds *= .5; g.yaw += clamp(d * 3.4, -2.6, 2.6) * dt * Math.min(g.v / .8, 1); g.x += Math.cos(g.yaw) * ds; g.z -= Math.sin(g.yaw) * ds; if (g.s > last) g.s = last; }
      if (slip && (g.v > .1 || Math.abs(slip) > 1)) { const q = clamp(slip, -.7, .7) * dt; g.x -= Z * q; g.z += C * q; }      // shoulder to shoulder: a short step to the side, or two would walk through each other in a narrow place
      g.moved = ds;
      if (g.s >= w.len - .001) { if (g.next) { if (w.cross) { add(R.busy, w.id, -1); } g.from = w.id; g.way = g.next; g.dir = g.ndir; g.s = Math.max(g.s - w.len, 0); g.go = false; this.choose(g); } else { g.dir = -g.dir; g.s = 0; this.choose(g); } }
      const h = this.high(g.way, g.dir, g.s), up = h > g.y ? 1 : -1; g.y = Math.abs(h - g.y) < .001 ? h : g.y + up * Math.min(Math.abs(h - g.y), Math.max(.35 * ds, .0005)); const e = this.edge(g.x, g.z); g.born += dt; g.fade = Math.min(clamp((e + .5) / 1.6, 0, 1), g.fade + dt * 1.5);
      if (e < -1.2 && g.born > 3) { if (g.way.cross) add(R.busy, g.way.id, -1); if (g.go) add(R.busy, g.next.id, -1); this.place(g, false) || this.place(g, true); }
    }
  }
}
// the ring of the studio: round corners, two ways to go
export function ring() { const c = [[-9, -5], [9, -5], [9, 5], [-9, 5]], p = []; for (let i = 0; i < 4; i++) { const [x, z] = c[i]; for (let k = 0; k <= 6; k++) { const a = Math.PI * (1 + i * .5 + k / 12); p.push([x + 2 * Math.cos(a), z + 2 * Math.sin(a)]); } } const h = p.length / 2; return [{ id: 0, cls: 'path', w: 2.6, y: 0, p: p.slice(0, h + 1), a: [1], b: [1] }, { id: 1, cls: 'path', w: 2.6, y: 0, p: [...p.slice(h), p[0]], a: [0], b: [0] }]; }
