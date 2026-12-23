// Cars: eight own models at four levels of detail, traffic on the lanes of the street, parked cars. README.md says what comes back and how to change it.
import { T } from '../../engine/core.js?v=ba7ae564';
import { CAR_V, CAR_F, CAR_DEPTH, PANE_F, SHADE_V, SHADE_F, STRIDE, ROWS } from './shader.js?v=ba7ae564';
import { Traffic } from './traffic.js?v=ba7ae564';
import { track } from './track.js?v=ba7ae564';

// lacquers, linear light: white, graphite, black, silver, deep blue, dark green, bronze, red, sand, grey blue; the number: how often
const PAINT = [[[.78, .78, .76], 5], [[.060, .064, .070], 5], [[.008, .008, .010], 4], [[.245, .250, .258], 4], [[.003, .010, .036], 3], [[.004, .018, .011], 2], [[.095, .060, .034], 2], [[.165, .003, .005], 1], [[.40, .35, .27], 1], [[.070, .105, .135], 2]];
const BRAKE = 1, LEFT = 2, RIGHT = 4, DRIVER = 8, DARK = 16;

export async function build(core, { parts = {}, studio } = {}) {
  const { u, mk, main, refl, shDy, lite, Q } = core, pack = await core.load('cars'), models = pack.cars, N = models.length, find = n => models.findIndex(m => m.name === n), env = core.around?.u ?? {};
  // reach: metres up to which a level is used; a tablet never draws the finest one except right before the eyes
  const reach = lite ? [9, 26, 90, 1e9] : [17, 55, 170, 1e9], MAX = 96, zero = n => new Float32Array(n * STRIDE);
  const opaque = { side: T.DoubleSide }, pane = { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendEquation: T.AddEquation };
  const kit = models.map((m, i) => {
    const uni = { ...env, uWheel: { value: new T.Vector4(m.axles[0], m.axles[1], m.R, m.track) }, uBox: { value: new T.Vector4(m.len / 2, m.w / 2, m.h, m.name === 'bus' ? -99 : m.name === 'coupe' ? -.62 : -.27) } }, body = mk(CAR_V, CAR_F, uni, opaque), glass = mk(CAR_V, PANE_F, uni, pane), depth = mk(CAR_V, CAR_DEPTH, uni, opaque);
    const g = [0, 1, 2, 3].map(l => core.add(core.inst(pack.geo(`${m.name}.${l}`), zero(MAX), STRIDE, ROWS, true), body, main, 1)), p = [0, 1].map(l => core.add(core.inst(pack.geo(`${m.name}.g${l}`), zero(MAX), STRIDE, ROWS, true), glass, main, 6 + i * .01));
    const far = core.add(core.inst(pack.geo(`${m.name}.${lite ? 3 : 2}`), zero(MAX), STRIDE, ROWS, true), body, refl), cast = core.add(core.inst(pack.geo(`${m.name}.${lite ? 3 : 2}`), zero(MAX), STRIDE, ROWS, true), depth, shDy); core.movers.push(far); [...g, ...p, far, cast].forEach(q => { q.instanceCount = 0; }); return { g, p, far, cast };
  });
  const SH = 200, shade = core.add(core.inst(core.quad, new Float32Array(SH * 8), 8, [['iA', 4, 0], ['iC', 4, 4]], true), mk(SHADE_V, SHADE_F, {}, { ...pane, side: T.DoubleSide }), main, 3); shade.instanceCount = 0;

  const pickPaint = r => { let k = r * PAINT.reduce((a, q) => a + q[1], 0); for (const [c, w] of PAINT) if ((k -= w) <= 0) return c; return PAINT[0][0]; };
  const make = (mi, o = {}) => ({ mi, x: 0, y: 0, z: 0, yaw: 0, roll: Math.random() * 6, steer: 0, lean: 0, signs: 0, fade: 1, paint: models[mi].paint ?? pickPaint(Math.random()), ...o });

  // standing cars: rows { p: [x, y, z], yaw, kind } (kind: name of a model or nothing) or [x, z, yaw, length]
  const still = []; let near = null;
  const parked = list => { let n = still.length; const soft = models.map((m, i) => [i, m]).filter(([, m]) => !['bus', 'delivery'].includes(m.name));
    for (const q of list) { const a = Array.isArray(q), r = core.rand(n, 3.7), fit = soft.filter(([, m]) => !a || !q[3] || m.len < q[3] - .7), w = fit.reduce((s, [, m]) => s + m.share, 0); let k = r * w, mi = fit[0]?.[0] ?? 0; for (const [i, m] of fit) if ((k -= m.share) <= 0) { mi = i; break; }
      if (!a && q.kind && find(q.kind) >= 0) mi = find(q.kind); const c = make(mi, { signs: DARK, paint: models[mi].paint ?? q.paint ?? pickPaint(core.rand(n, 9.1)), steer: core.rand(n, 5) < .3 ? .3 * (core.rand(n, 6) - .5) : 0 }); a ? Object.assign(c, { x: q[0], z: q[1], yaw: q[2] }) : Object.assign(c, { x: q.p[0], y: q.p[1], z: q.p[2], yaw: q.yaw ?? 0 }); still.push(c); n++; } return still.length; };

  const own = !parts.street?.roads, T0 = own ? track() : parts.street.roads, show = studio && Q.get('show'), one = Q.get('show');
  const want = show ? 0 : +(Q.get('cars') ?? (lite ? 22 : 34)) * (own ? .4 : 1) | 0, tr = new Traffic(T0, models, { want, half: [core.tile.W / 2, core.tile.H / 2], axes: core.tile, make, own });
  // for the people: busy, wish: crossings with people on them or waiting; free(id): may one step on the crossing now
  T0.busy ??= new Map(); T0.wish ??= new Map(); T0.free = id => tr.free(id);
  if (!show && T0.parking?.length) parked(T0.parking);
  // the places before the door of the house (rows x, z, yaw of the green part, .10 above the road): a van and a car, every third place stays free
  if (!show) parked((parts.green?.parking ?? []).map((q, i) => ({ p: [q[0], .10, q[1]], yaw: q[2], kind: ['van', null, 'sedan'][i % 3] })).filter(q => q.kind));
  if (show) { const l = one === 'all' ? models.map(m => m.name) : one.split(','); l.forEach((n, i) => { const m = find(n), [cx, cz] = [((i % 4) - Math.min(l.length - 1, 3) / 2) * 7.2, (i / 4 | 0) * 5.5]; still.push(make(m, { x: cx, z: cz, yaw: l.length > 1 ? .5 : 0, signs: Q.has('on') ? DRIVER : DARK, paint: models[m].paint ?? (Q.get('paint') ? PAINT[+Q.get('paint')][0] : PAINT[(i * 3 + 4) % PAINT.length][0]), steer: +(Q.get('steer') ?? 0) })); }); }

  const v = new Float32Array(STRIDE), ball = new T.Sphere();
  function draw(cam) {
    const n = kit.map(() => [0, 0, 0, 0, 0, 0]), fr = core.frustum, cp = cam.position; let s = 0;
    for (const list of [tr.cars, still]) for (const c of list) {
      if (c.fade <= .01) continue; const m = models[c.mi], k = kit[c.mi], a = n[c.mi]; v[0] = c.x; v[1] = c.y; v[2] = c.z; v[3] = c.yaw; v[4] = c.paint[0]; v[5] = c.paint[1]; v[6] = c.paint[2]; v[7] = c.fade; v[8] = c.roll; v[9] = c.steer; v[10] = c.lean; v[11] = c.signs;
      ball.center.set(c.x, c.y + m.h / 2, c.z); ball.radius = m.len * .56; const d = cp.distanceTo(ball.center) - m.len * .4, put = (g, i) => { if (a[i] < MAX) g.userData.b.array.set(v, a[i]++ * STRIDE); };
      if (fr.intersectsSphere(ball)) { let l = c.l ?? 3; const w = reach.findIndex((q, j) => d < q * (l === j ? 1.08 : 1)); c.l = l = w; put(k.g[l], l); if (l < 2) { if (a[l] <= MAX) k.p[l].userData.b.array.set(v, (a[l] - 1) * STRIDE); }
        if (s < SH && d < 260) { const e = shade.userData.b.array, o = s++ * 8; e[o] = c.x; e[o + 1] = c.y; e[o + 2] = c.z; e[o + 3] = c.yaw; e[o + 4] = m.len / 2; e[o + 5] = m.w / 2; e[o + 6] = c.signs & DARK ? 0 : c.fade * (c.beam ?? 1); e[o + 7] = c.signs & BRAKE; } }
      if (d < (lite ? 90 : 220)) put(k.far, 4); if (d < 260) put(k.cast, 5);
    }
    kit.forEach((k, i) => { const a = n[i]; k.g.forEach((g, l) => core.upload(g, a[l])); k.p.forEach((g, l) => core.upload(g, a[l])); core.upload(k.far, a[4]); core.upload(k.cast, a[5]); }); core.upload(shade, s);
  }
  const part = {
    models, parked, cars: tr.cars, still, traffic: tr, lights: own && !show ? T0.lights ?? [] : [],
    // spread the moving cars anew: after a long pause of the page or when the street has changed
    fresh() { tr.fresh(); part.cars = tr.cars; },
    step(dt, cam) { if (want) { tr.live = true; tr.t = u.uTime.value - dt; tr.step(Math.min(dt, .1)); } part.cars = tr.cars; draw(cam); },
    // cars inside each other and cars off their lane during some simulated seconds
    check: (seconds = 120) => new Traffic(T0, models, { want, half: [core.tile.W / 2, core.tile.H / 2], axes: core.tile, make, own }).check(seconds, still), view: show ? { at: [0, .7, 0], from: [6, 2.1, 5.2], man: [-1, 0, 2.6] } : { at: [0, .5, 0], from: [26, 11, 30], man: [9.5, 0, 9] },
  };
  if (own && !show && studio) T0.draw?.(core); return part;
}
