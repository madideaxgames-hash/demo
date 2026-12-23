// Traffic on lanes: who drives how fast, who waits for whom. Right-hand traffic. No drawing here, so it can be checked without a picture.
// roads: { lanes: [{ id, cls, v, j, next, p }], junctions: [{ id, p, signal, groups, appr }], signal: { green_s, amber_s, all_red_s } }
const rnd = Math.random, clamp = (x, a, b) => Math.min(Math.max(x, a), b), BRAKE = 1, LEFT = 2, RIGHT = 4, DRIVER = 8;
const turnOf = l => { const p = l.p, a = p[0], b = p[1], y = p.at(-2), z = p.at(-1), d = Math.atan2(z[1] - y[1], z[0] - y[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.atan2(Math.sin(d), Math.cos(d)); };   // > 0: to the right (z looks south)

export class Path {
  constructor(p) { this.p = p; this.d = [0]; for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.len = this.d.at(-1); }
  at(s) { const d = this.d, p = this.p; let a = 0, b = d.length - 1; if (s <= 0) { const k = s / (d[1] || 1); return [p[0][0] + (p[1][0] - p[0][0]) * k, p[0][1] + (p[1][1] - p[0][1]) * k]; } if (s >= this.len) a = b - 1; else while (b - a > 1) { const m = (a + b) >> 1; if (d[m] <= s) a = m; else b = m; }
    const k = (s - d[a]) / ((d[b] - d[a]) || 1); return [p[a][0] + (p[b][0] - p[a][0]) * k, p[a][1] + (p[b][1] - p[a][1]) * k]; }
}

export class Traffic {
  // half, axes: the piece of the town, the cars fade in and out at its edge; own: the ring of the studio, nobody leaves it
  constructor(roads, models, { want = 30, half, axes, make, own = false }) {
    Object.assign(this, { roads, models, want, make, own, t: 40 * rnd(), cars: [] }); this.edge = own ? () => 1e3 : (x, z) => Math.min(half[0] - Math.abs(x * axes.E[0] + z * axes.E[1]), half[1] - Math.abs(x * axes.S[0] + z * axes.S[1])); this.lanes = new Map();
    for (const l of roads.lanes) { const q = Object.assign(new Path(l.p), { id: l.id, cls: l.cls, j: l.j ?? -1, next: l.next ?? [], v: l.v / 3.6, cars: [], use: new Set(), zebra: [], a: 1e9, b: -1 }); for (let s = 0; s <= q.len; s += 1) if (this.edge(...q.at(s)) > -1) { q.a = Math.min(q.a, s); q.b = Math.max(q.b, s); } if (this.edge(...q.p.at(-1)) > -1) q.b = q.len; q.turn = q.j >= 0 ? turnOf(q) : 0; this.lanes.set(l.id, q); }
    for (const l of this.lanes.values()) { l.out = l.next.map(i => this.lanes.get(i)).filter(q => q && q.b > 0); l.from = []; } for (const l of this.lanes.values()) for (const n of l.out) n.from.push(l);
    this.J = new Map(roads.junctions.map((j, i) => [j.id, { ...j, i }])); this.approach = new Map();
    for (const j of this.J.values()) for (const [e, ls] of Object.entries(j.appr ?? {})) for (const id of ls) this.approach.set(id, { j, g: (j.groups ?? []).findIndex(g => g.map(String).includes(String(e))) });
    // ways over a junction that meet: a car takes its way only when nobody holds a way that meets it, so two cars can never be in each other. sb .. eb: the stretch of the other way that is in the way
    const over = [...this.lanes.values()].filter(l => l.j >= 0 && l.b > 0); for (const a of over) { const n = Math.max(2, Math.ceil(a.len / .8)); a.pts = Array.from({ length: n }, (_, i) => a.at(i / (n - 1) * a.len)); a.foes = []; }
    for (const a of over) for (const b of over) { if (a === b || a.j !== b.j || a.from.some(q => b.from.includes(q))) continue; let sb = 1e9, eb = -1; b.pts.forEach((q, k) => { if (a.pts.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.4)) { const x = k / (b.pts.length - 1) * b.len; sb = Math.min(sb, x); eb = x; } }); if (eb >= 0) a.foes.push({ l: b, sb, eb }); }
    // crossings of the walks: where each lane goes over one
    this.zebras = new Map(); for (const w of roads.walks ?? []) if (w.cls === 'crossing') { const list = [], h = (w.w ?? 3) / 2 + .7; for (const l of this.lanes.values()) if (l.b > 0) for (let i = 1; i < l.p.length; i++) for (let k = 1; k < w.p.length; k++) { const a = l.p[i - 1], b = l.p[i], c = w.p[k - 1], d = w.p[k], ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], q = ux * vz - uz * vx; if (Math.abs(q) < 1e-6) continue; const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / q, m = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / q; if (t < 0 || t >= 1 || m < 0 || m > 1) continue; const z = { id: w.id, l, s: l.d[i - 1] + t * Math.hypot(ux, uz), h }; l.zebra.push(z); list.push(z); } this.zebras.set(w.id, list); }
    this.entries = [...this.lanes.values()].filter(l => l.j < 0 && l.b > 8 && l.cls !== 'service' && (l.a > 1 || !l.from.length)); this.rank = { trunk: 4, primary: 4, secondary: 3, tertiary: 2, residential: 1, service: 0 }; this.fill();
  }
  // 2 green, 1 amber, 0 red
  phase(j, g, t = this.t) { if (this.live && this.roads.phase) return this.roads.phase(j.id, g); const S = this.roads.signal, one = S.green_s + S.amber_s + S.all_red_s, n = Math.max(j.groups.length, 1); t = (t + (j.shift ?? j.i * 7)) % (one * n) - g * one; return t < 0 || t >= S.green_s + S.amber_s ? 0 : t < S.green_s ? 2 : 1; }
  big(l) { return (this.rank[l.cls] ?? 1) >= 3; }
  choose(lane) {
    const buses = this.cars.filter(c => this.models[c.mi].name === 'bus').length; let list = this.models.map((m, i) => [i, m.share, m.name]);
    if (!this.big(lane)) list = list.filter(q => q[2] !== 'bus'); if (buses >= 2) list = list.filter(q => q[2] !== 'bus'); let k = rnd() * list.reduce((a, q) => a + q[1], 0); for (const q of list) if ((k -= q[1]) <= 0) return q[0]; return list[0][0]; }
  spawn(lane, s) { const mi = this.choose(lane), m = this.models[mi], len = m.len; if (lane.cars.some(c => Math.abs(c.s - s) < (c.len + len) / 2 + 7) || lane.out.some(q => q.cars.some(c => lane.len - s + c.s < (c.len + len) / 2 + 7)) || s + len / 2 > lane.len) return null;
    const c = this.make(mi, { len, lane, s, v: Math.min(lane.v * .75, Math.sqrt(4 * Math.max(lane.len - s - len / 2 - 2, 0))), k: .84 + rnd() * .24, a: 0, next: null, from: null, go: null, brake: 0, fade: 0, wait: 0, R: m.R }); this.pick(c); lane.cars.push(c); this.cars.push(c); this.place(c, 0); return c; }
  // where next: rather straight on, a big road rather than a small one; a bus never turns
  pick(c) { const n = c.lane.out; if (!n.length) { c.next = null; return; } const bus = this.models[c.mi].name === 'bus'; const w = n.map(l => { const e = l.j >= 0 ? l.out[0] ?? l : l, r = this.rank[e.cls] ?? 1; if (bus) return Math.abs(l.turn) < .35 ? 1 : 1e-6; return (r >= 3 ? 1 : r >= 2 ? .5 : r ? .22 : .001) * (Math.abs(l.turn) < .35 ? 3.2 : 1); });
    let k = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < n.length; i++) if ((k -= w[i]) <= 0) { c.next = n[i]; return; } c.next = n[0]; }
  fill() { const ls = [...this.lanes.values()].filter(l => l.j < 0 && l.b - l.a > 14 && l.cls !== 'service'), w = ls.map(l => (l.b - l.a) * [.02, .16, .4, .8, 1][this.rank[l.cls] ?? 1]), all = w.reduce((a, b) => a + b, 0); if (!ls.length) return;
    for (let i = 0; i < 900 && this.cars.length < this.want; i++) { let k = rnd() * all, j = 0; while (j < ls.length - 1 && (k -= w[j]) > 0) j++; const l = ls[j], c = this.spawn(l, l.a + 4 + rnd() * Math.max(l.b - l.a - 12, 0)); if (c) c.fade = 1; } }
  fresh() { for (const l of this.lanes.values()) { l.cars.length = 0; l.use.clear(); } this.cars = []; this.fill(); }

  // must a car stop before the junction? Once it may go and is too near to stop softly, it holds its way until its tail has left it
  yields(c, l, stop, ap) {
    const w = c.next; if (!w) return false; if (c.go === w) return false; const t = stop / Math.max(c.v, 2.5);
    if (ap?.j.signal) { const p = this.phase(ap.j, ap.g); if (p === 0 || p === 1 && stop > c.v * c.v / 6) return true; }
    // the way behind the junction must have room
    const e = w.out[0], last = e?.cars.at(-1); if (last && last.s - last.len / 2 < c.len + 2.5 && last.v < 2 && e.a < 1) return true;
    const mine = this.rank[l.cls] ?? 1, turn = Math.abs(w.turn) > .35;
    for (const f of w.foes) {
      for (const o of f.l.use) { const at = o.lane === f.l ? o.s : o.from === f.l ? f.l.len + o.s : -1; if (o !== c && at - o.len / 2 < f.eb + .8) return true; }
      if (c.wait > 11) continue;                                     // who has waited long enough goes in front of the others; they are still far enough to stop
      for (const q of f.l.from) { const o = q.cars[0]; if (!o || o === c || o.next !== f.l) continue; const his = this.rank[q.cls] ?? 1, ha = this.approach.get(q.id), way = q.len - o.s - o.len / 2; if (ha?.j.signal && this.phase(ha.j, ha.g) !== 2 && way > .5) continue;
        const straight = Math.abs(f.l.turn) < .35, before = his > mine || his === mine && (turn && straight || turn === !straight && f.l.turn > w.turn + .3 || turn === !straight && Math.abs(f.l.turn - w.turn) <= .3 && o.id < c.id);
        if (before && o.v > .6 && way / Math.max(o.v, 1) < t + (w.len + c.len) / 6 + 1.4) return true; if (before && o.v <= .6 && way < 3 && c.wait < 2.5 && !ha?.j.signal) return true; } }
    if (stop < c.v * c.v / 5 + 3) { c.go = w; w.use.add(c); }
    return false; }

  // people on a crossing: may they step on it? Every car near it stands, has passed, or can still stop softly
  free(id) { for (const z of this.zebras.get(id) ?? []) for (const [l, off] of [[z.l, 0], ...z.l.from.map(q => [q, q.len])]) for (const c of l.cars) { if (off && c.next !== z.l) continue; const d = z.s + off - c.s; if (d + c.len / 2 < -z.h || c.fade < .1) continue; if (d - c.len / 2 < z.h - .4) return false; if (c.v > .5 && d - c.len / 2 - z.h < c.v * c.v / 4.6 + 1.5) return false; } return true; }

  step(dt) {
    this.t += dt; if (this.cars.length < this.want && !this.own && rnd() < dt * 1.1 && this.entries.length) { const w = this.entries.map(l => [.02, .10, .3, .8, 1][this.rank[l.cls] ?? 1]); let k = rnd() * w.reduce((a, b) => a + b, 0), j = 0; while (j < w.length - 1 && (k -= w[j]) > 0) j++; this.spawn(this.entries[j], Math.max(this.entries[j].a - 14, 0)); }
    for (const l of this.lanes.values()) if (l.cars.length > 1) l.cars.sort((a, b) => b.s - a.s);
    for (const c of this.cars) {
      const l = c.lane, i = l.cars.indexOf(c); let gap = 1e3, lv = 0;
      if (i > 0) { const f = l.cars[i - 1]; gap = f.s - c.s - (f.len + c.len) / 2; lv = f.v; }
      else { let q = c.next, off = l.len - c.s; for (let k = 0; k < 3 && q && off < 70; k++) { const f = q.cars.at(-1); if (f) { gap = off + f.s - (f.len + c.len) / 2; lv = f.v; break; } off += q.len; q = q.out.length === 1 ? q.out[0] : null; } }
      // a neighbour that turns off from the same lane still stands in the way with its tail
      for (const o of l.out) if (o !== c.next) { const f = o.cars.at(-1); if (f && f.s - f.len / 2 < 3.5) { const g = l.len - c.s + f.s - (f.len + c.len) / 2; if (g < gap && i <= 0) { gap = Math.max(g, .1); lv = f.v * .7; } } }
      if (l.j >= 0 && c.from) for (const o of c.from.out) if (o !== l) for (const f of o.cars) if (f.s > c.s && f.s - f.len / 2 < 4.5) { const g = f.s - c.s - (f.len + c.len) / 2; if (g < gap) { gap = Math.max(g, .1); lv = f.v * .7; } }
      // people on a crossing or waiting beside it
      const B = this.roads.busy, Q = this.roads.wish; if (B?.size || Q?.size) for (const [q, off] of [[l, 0], c.next ? [c.next, l.len] : null].filter(Boolean)) for (const z of q.zebra) { const d = z.s + off - c.s - c.len / 2 - z.h; if (d < -.6 || d > 45 || d > gap) continue; if (B?.get(z.id) || Q?.get(z.id) && d > c.v * c.v / 4.6 + 1) { gap = Math.max(d, .1); lv = 0; } }
      const stop = l.len - c.s - c.len / 2 - .9, ap = this.approach.get(l.id); let v0 = l.v * c.k; c.hold = false;
      if (l.j < 0 && c.next && c.next.j >= 0 && stop > -.8 && stop < 60 && i <= 0) { c.hold = this.yields(c, l, stop, ap); if (c.hold && stop < gap) { gap = Math.max(stop, .1); lv = 0; } }
      // slower round a corner, and already before it
      const w = l.j >= 0 ? l : c.next?.j >= 0 ? c.next : null; if (w && Math.abs(w.turn) > .35) { const vt = clamp(Math.sqrt(1.9 * w.len / Math.abs(w.turn)), 2.6, 7.5), way = l.j >= 0 ? 0 : Math.max(l.len - c.s - c.len / 2, 0); v0 = Math.min(v0, Math.sqrt(vt * vt + 2 * 1.5 * way)); }
      const want = 2.1 + Math.max(0, c.v * 1.35 + c.v * (c.v - lv) / (2 * Math.sqrt(1.4 * 2.2))); c.want = clamp(1.4 * (1 - (c.v / Math.max(v0, .5)) ** 4 - (want / Math.max(gap, .12)) ** 2), -7.5, 1.4); if (gap < .4) c.want = Math.min(c.want, -4);
    }
    for (const c of this.cars) { const da = c.want - c.a; c.a += clamp(da, -(c.want < -3 ? 30 : 7) * dt, 3.2 * dt); c.v = Math.max(0, c.v + c.a * dt); if (c.v === 0 && c.a < 0) c.a = 0; c.wait = c.v < .3 ? c.wait + dt : 0; const ds = c.v * dt; c.s += ds; c.roll = (c.roll + ds / c.R) % 6.2831853;
      while (c.s > c.lane.len && c.next) { c.s -= c.lane.len; c.lane.cars.splice(c.lane.cars.indexOf(c), 1); c.from = c.lane; c.lane = c.next; c.lane.cars.push(c); if (c.lane.j >= 0) { c.lane.use.add(c); c.go = null; } this.pick(c); }
      if (c.lane.j < 0 && c.from?.j >= 0 && c.s > c.len / 2 + .3) c.from.use.delete(c); this.place(c, dt); }
    if (this.cars.some(c => c.dead)) { for (const c of this.cars) if (c.dead) { c.lane.cars.splice(c.lane.cars.indexOf(c), 1); for (const w of [c.lane, c.from, c.go, ...c.lane.out]) w?.use.delete(c); } this.cars = this.cars.filter(c => !c.dead); }
  }
  point(c, o) { const s = c.s + o; if (s > c.lane.len && c.next) return c.next.at(Math.min(s - c.lane.len, c.next.len)); if (s < 0 && c.from) return c.from.at(Math.max(c.from.len + s, 0)); return c.lane.at(s); }
  // place, turn, steering, lamps of a car from its way
  place(c, dt) {
    const m = this.models[c.mi], base = m.axles[0] - m.axles[1], f = this.point(c, m.axles[0]), b = this.point(c, m.axles[1]), yaw = Math.atan2(-(f[1] - b[1]), f[0] - b[0]), mid = (m.axles[0] + m.axles[1]) / 2; c.x = (f[0] + b[0]) / 2 - Math.cos(yaw) * mid; c.z = (f[1] + b[1]) / 2 + Math.sin(yaw) * mid;
    if (dt) { const g = this.point(c, m.axles[0] + 1.2), h = Math.atan2(-(g[1] - f[1]), g[0] - f[0]); let d = h - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (c.v > .2) c.steer += (clamp(d, -.6, .6) - c.steer) * Math.min(dt * 5, 1); c.lean += (clamp(c.a * .0045, -.016, .009) - c.lean) * Math.min(dt * 4, 1); }
    c.yaw = yaw; c.brake = clamp(c.brake + ((c.a < -.55 || c.v < .12 ? 1 : 0) * 2 - 1) * dt * 6, 0, 1); const w = c.lane.j >= 0 ? c.lane : c.next?.j >= 0 && c.lane.len - c.s < 34 ? c.next : null, tn = w && Math.abs(w.turn) > .35 ? w.turn > 0 ? RIGHT : LEFT : 0; c.signs = DRIVER | (c.brake > .5 ? BRAKE : 0) | tn;
    const e = this.edge(c.x, c.z); if (this.own) c.fade = Math.min(1, c.fade + dt * 2 + (dt ? 0 : 1)); else { c.fade = clamp((e - c.len * .45) / 2.5, 0, 1); if (!c.next) c.fade = Math.min(c.fade, clamp((c.lane.len - c.s - c.len / 2) / 4, 0, 1)); c.beam = clamp((this.edge(c.x + Math.cos(yaw) * 13, c.z - Math.sin(yaw) * 13)) / 5, 0, 1); if (c.s >= c.lane.b - .5 && c.fade <= 0 && c.v >= 0 && c.s > c.lane.a + 8 || !c.next && c.s >= c.lane.len - .3) c.dead = true; } }

  // some simulated seconds: cars that touch each other, cars that stand for ever
  check(seconds = 120, still = []) {
    const bad = [], box = c => { const m = this.models[c.mi], C = Math.cos(c.yaw), S = -Math.sin(c.yaw), l = m.len / 2 - .08, w = m.w / 2 - .06; return { x: c.x, z: c.z, a: [[C, S], [-S, C]], h: [l, w], r: Math.hypot(l, w) }; };
    const hit = (p, q) => { const d = [q.x - p.x, q.z - p.z]; if (Math.hypot(...d) > p.r + q.r) return false; for (const [A, B] of [[p, q], [q, p]]) for (let i = 0; i < 2; i++) { const n = A.a[i], r = A.h[i] + B.h[0] * Math.abs(n[0] * B.a[0][0] + n[1] * B.a[0][1]) + B.h[1] * Math.abs(n[0] * B.a[1][0] + n[1] * B.a[1][1]); if (Math.abs(n[0] * d[0] + n[1] * d[1]) > r) return false; } return true; };
    const calm = still.filter(c => !c.free).map(box), seen = new Set(); let v = 0, n = 0, long = 0; for (let t = 0; t < seconds; t += 1 / 30) { this.step(1 / 30); if (Math.round(t * 30) % 4) continue; const b = this.cars.filter(c => c.fade > .3).map(c => [c, box(c)]);
      for (let i = 0; i < b.length; i++) { v += b[i][0].v; n++; long = Math.max(long, b[i][0].wait); for (let k = i + 1; k < b.length; k++) { const key = [i, k].map(q => b[q][0].uid ??= ++Traffic.n).join(); if (!seen.has(key) && hit(b[i][1], b[k][1])) { seen.add(key); bad.push(`${t.toFixed(1)} s: ${this.models[b[i][0].mi].name} (lane ${b[i][0].lane.id}) in ${this.models[b[k][0].mi].name} (lane ${b[k][0].lane.id}) at ${b[i][0].x.toFixed(1)}, ${b[i][0].z.toFixed(1)}`); } } for (const q of calm) { const key = 'p' + (b[i][0].uid ??= ++Traffic.n); if (!seen.has(key) && hit(b[i][1], q)) { seen.add(key); bad.push(`${t.toFixed(1)} s: ${this.models[b[i][0].mi].name} in a parked car at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); } } } }
    bad.info = { cars: this.cars.length, kmh: +(v / Math.max(n, 1) * 3.6).toFixed(1), longest_wait: +long.toFixed(0) }; return bad; }
}
Traffic.n = 0;
