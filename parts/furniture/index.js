// The furniture: 72 pieces at three levels of detail. Returns { pack, list, size, slots, lamps, info, paint, geo, material, depth, plain, plainDepth, glsl, check }.
// In the studio it is a showroom: studio.html?part=furniture&group=living or &piece=sofa_3 or nothing for all; &lod=0|1|2 the level.
import { materials, VERTEX, FRAGMENT, SURFACE } from './look.js?v=5942df53';

// the files this part asks for at the start; the page fetches those of all parts side by side ('*': a picture)
export const files = () => ['assets/furniture.json', 'assets/furniture.bin', 'furniture_list.json'];

export async function build(core, { studio } = {}) {
  const { T, lite, row } = core, pack = await core.load('furniture'), want = await core.json('furniture_list.json'), info = pack.pieces, list = Object.keys(want), look = materials(core), made = new Map();
  // name.0 full, .1 tablet, .2 seen from outside: position, aN, aC as in every pack, and aG, aS (look.js)
  const geo = name => { let g = made.get(name); if (!g) { g = pack.geo(name); g.setAttribute('aG', new T.BufferAttribute(pack.arr(name + '.g'), 2)); g.setAttribute('aS', new T.BufferAttribute(pack.arr(name + '.s'), 4)); made.set(name, g); } return g; };
  const lin = c => typeof c === 'string' ? [0, 2, 4].map(i => { const x = parseInt(c.replace('#', '').slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }) : c;
  // new colours of a piece ('C8B9A3' or linear [r, g, b]; null: as it is) -> the last four numbers of its row (iC)
  const paint = (name, main, second) => { const s = info[name].slots, k = (c, o) => c && o ? lin(c).map((x, i) => Math.min(x / Math.max(o[i], .004), 8)) : null, a = k(main, s[1]) ?? [1, 1, 1], b = k(second, s[2]); return [...a, b ? 1 + b.map(x => Math.round(Math.sqrt(x / 8) * 255)).reduce((p, x) => p * 256 + x, 0) : 0]; };
  const check = () => { const bad = []; for (const n of list) { if (!info[n]) { bad.push('missing: ' + n); continue; } for (const l of [0, 1, 2]) { if (!pack.has(`${n}.${l}`)) { bad.push(`${n}: no level ${l}`); continue; } const { lo, size } = pack.meta.meshes[`${n}.${l}`]; want[n].size.forEach((w, a) => { if (!('xyz'[a] in (info[n].over ?? {})) && Math.abs(size[a] - w) > .02) bad.push(`${n}.${l}: ${'xyz'[a]} ${size[a].toFixed(3)} instead of ${w}`); if (a !== 1 && !('xyz'[a] in (info[n].over ?? {})) && Math.abs(lo[a] + size[a] / 2) > .02) bad.push(`${n}.${l}: not in the middle`); }); } } return bad; };
  const out = { pack: { ...pack, geo }, geo, list, info, size: n => want[n].size, slots: Object.fromEntries(list.map(n => [n, info[n]?.slots ?? {}])), lamps: Object.fromEntries(list.filter(n => info[n]?.lamps).map(n => [n, info[n].lamps])), paint, ...look, glsl: { VERTEX, FRAGMENT, SURFACE }, check };
  if (studio) Object.assign(out, showroom(core, out, want));
  return out;
}

function showroom(core, F, want) {
  const { main, refl, shSt, row, Q, KIND, box, lite } = core, groups = {}, lod = Q.get('lod') ?? (lite ? 1 : 0), one = Q.get('piece')?.split(','), only = Q.get('group')?.split(','), lights = [], at = {}; let z = 0;
  for (const n of F.list) if (F.info[n] && (!one || one.includes(n)) && (!only || only.includes(want[n].group))) (groups[want[n].group] ??= []).push(n);
  const wall = (w, h, d, x, y, zz, c) => { const b = box(w, h, d, x, y, zz, KIND.paint, c); core.add(b, core.plain, [main, refl]); core.add(b, core.plainDepth, shSt); }, rows = []; const paints = Q.get('paint')?.split(',');
  for (const [g, names] of Object.entries(groups)) {      // rows of not more than 9 m, a wall behind each
    let r = [], x = 0; const flush = () => { if (!r.length) return; const W = x - .5; r.forEach(q => { q.x -= W / 2; }); rows.push({ g, r, W, z }); z += 13; r = []; x = 0; };
    for (const n of names) { const [w, , d] = want[n].size; if (x + w > 9) flush(); r.push({ n, x: x + w / 2, d }); x += w + (one ? .8 : .5); } flush();
  }
  for (const { r, W, z } of rows) { if (Q.get('walls') !== '0') { wall(W + 2.4, 3, .12, 0, 1.5, z - .06, [.40, .37, .33]); wall(W + 2.4, .07, .015, 0, .035, z + .0075, [.74, .72, .68]); }
    for (const { n, x, d } of r) { const i = F.info[n], y = i.hang ?? 0, flat = d < .5, p = [x, y, z + d / 2 + (flat ? .004 : .12)]; at[n] = { p, size: want[n].size, z }; const G = core.inst(F.geo(`${n}.${lod}`), [row(...p, 0, 1, .37, ...(paints ? [F.paint(n, ...paints).slice(0, 3), F.paint(n, ...paints)[3]] : [[1, 1, 1], 0]))].flat()); core.add(G, F.material, main, 1); core.add(core.inst(F.geo(`${n}.2`), [row(...p)].flat()), F.material, refl); core.add(G, F.depth, shSt);
      for (const l of i.lamps ?? []) lights.push({ p: l.p.map((q, a) => q + p[a]), r: 4.5, c: l.c.map(q => q * 5 * l.k), cone: 0, glow: 0 }); } }
  const floor = box(120, .1, 260, 0, -.05, 100, KIND.paint, [.27, .245, .215]); core.add(floor, core.plain, [main, core.ground]);
  // a camera for a piece: view(name, turn in degrees, height of the eye, distance as a factor)
  const view = (n, a = 25, up = .55, k = 1) => { const { p, size: [w, h, d] } = at[n], top = Math.max(h, F.info[n].over?.y ?? 0), r = Math.max(Math.hypot(w, d) * .5, top * .62) * 3.1 * k + .25, s = a * Math.PI / 180, c = [p[0], p[1] + top * .47, p[2]]; return [c[0] + Math.sin(s) * r, c[1] + r * up, c[2] + Math.cos(s) * r, ...c, 32]; };
  core.furniture = { at, view, rows }; const v = one ? view(one[0]) : null, R = rows[0]; return { lights, ground: false, step() {}, view: v ? { at: v.slice(3, 6), from: v.slice(0, 3), man: [at[one[0]].p[0] - at[one[0]].size[0] / 2 - .7, 0, at[one[0]].p[2]] } : { at: [0, .7, R.z + .5], from: [0, 2.4, R.z + Math.max(R.W, 5) * .95], man: [-R.W / 2 - .7, 0, R.z + .6] } };
}
