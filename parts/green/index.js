// The green part: plants, yard, promenade and roof garden. See README.md.
import { treeGeo, KINDS } from './plants.js?v=ba7ae564';
import { Grove, leafPicture } from './grove.js?v=ba7ae564';
import { lowPlants } from './low.js?v=ba7ae564';
import { makeYard } from './yard.js?v=ba7ae564';
import { furnish } from './furnish.js?v=ba7ae564';
import { showcase } from './show.js?v=ba7ae564';

// how far from the camera a kind of tree starts to thin out, how it gives in to the wind
const TREE = { 0: { start: 24 }, 1: { start: 18 }, 2: { start: 22 }, 3: { start: 22, loose: .5 }, 4: { start: 14 }, 6: { start: 20, loose: .6 } };
export const species = [{ name: 'lime', high: 11, wide: 8 }, { name: 'light', high: 7.5, wide: 5 }, { name: 'birch', high: 11, wide: 4.5 }, { name: 'pine', high: 12, wide: 4 }, { name: 'flower', high: 4.5, wide: 4 }, { name: 'palm', high: 8, wide: 5 }, { name: 'column', high: 9, wide: 2.2 }];

export async function build(core, { parts = {}, studio = false } = {}) {
  const { lite, row, rand, Q, site } = core, [picture, pack, tiles] = await Promise.all([leafPicture(core, lite), core.load('green_trees'), fetch(new URL('assets/green_leaf.json', core.base), { cache: 'no-cache' }).then(r => r.json())]);
  const grove = new Grove(core, picture), kinds = {}, show = Q.get('show'), ringOf = {};
  for (const t of pack.trees) { if (lite && t.variant > (t.species < 2 ? 1 : 0)) continue; const g = treeGeo(pack, t, tiles, lite); grove.add(`${t.species}.${t.variant}`, g, TREE[t.species]); (kinds[t.species] ??= []).push(t.variant); if (!t.variant) { grove.add(`r${t.species}`, g, { ...TREE[t.species], ring: true }); ringOf[t.species] = 1; } await core.breath(); }
  for (const [k, [m, o]] of Object.entries(lowPlants(tiles, lite))) { grove.add(k, m, o); if (k[1] === '.') (kinds[+k[0]] ??= []).push(+k.slice(2)); }
  await core.breath();
  // tint: a little warmer or cooler, so that no two neighbours are the same
  const tint = s => [.95 + .10 * (s * 7.7 % 1), 1, 1], tree = (sp, x, y, z, yaw, s, seed, hide) => { const k = kinds[sp] ?? kinds[0]; grove.put(`${kinds[sp] ? sp : 0}.${k[Math.floor(seed * 7.99) % k.length]}`, row(x, y, z, yaw, s, seed, tint(seed)), hide); };
  if (show) { showcase(show, core, grove, tree); grove.plantAll(); return { grove, step: (dt, cam) => grove.step(cam, core.frustum), lights: [], view: { at: [0, 4, 0], from: [0, 3, 26] } }; }

  const yard = await makeYard(core, picture, tiles, KINDS), items = [], pots = [];
  for (const [n, list] of Object.entries(yard.plants)) for (const [u, y, v, yaw, sx, sy, sz, seed] of list) grove.put(n, row(...yard.world(u, y, v), yaw + site.yaw, [sx, sy, sz], seed, tint(seed)));
  for (const [u, y, v, yaw, s, seed, sp] of yard.trees) tree(sp, ...yard.world(u, y, v), yaw, s, seed);
  for (const [name, u, y, v, yaw, s] of yard.pack.furniture) items.push({ name, p: yard.world(u, y, v), yaw: yaw + site.yaw, s });
  // the terraces and balconies of the towers; a row disappears with its storey
  const T = parts.towers, LOW = ['shrub', 'hydra', 'shrub2', 'ball', 'lavender'], GRASS = ['feather', 'sedge', 'lavender', 'feather2'];
  // left: rows of the towers that somebody else draws while their storey is the open one (the balconies of the flats, see interiors: outdoors())
  let left = new Set();
  function plant(list) { list.forEach((q, i) => { const { kind, p, yaw = 0, s = 1, t, n } = q, hide = T && n !== undefined ? () => { const h = T.hidden(t); return n >= h || n === h - 1 && left.has(q); } : null, r = rand(i, 3.7); if (kind === 'tree') { const pot = s < .3; if (pot) pots.push({ p, s: .9, hide }); tree(4, p[0], p[1] + (pot ? .42 : 0), p[2], yaw, pot ? .40 + .08 * r : s * 1.75, r, hide); }
      else if (kind === 'shrub' || kind === 'grass') { const k = kind === 'shrub' ? LOW : GRASS, q = k[Math.floor(r * 4.99) % k.length]; grove.put(q, row(...p, yaw, s * (kind === 'shrub' ? .74 : .82), r, tint(r)), hide); } else if (kind === 'hedge') grove.put('hedge', row(...p, yaw, s, r, tint(r)), hide); else items.push({ name: kind, p, yaw, s, hide }); }); }
  if (T?.planting) plant(T.planting);
  // the street and the surroundings. No tree in the two mouths of the drive in front of the lobbies
  const free = (x, z) => { const [u, v] = site.local(x, z); return !(v < -9 && v > -16 && (u > 4.6 && u < 11 || u > -53 && u < -46)); }, rowsOf = (a, f) => { for (let i = 0; i + 7 < a.length; i += 8) f(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5], a[i + 6]); };
  if (parts.street?.trees) rowsOf(parts.street.trees, (x, y, z, yaw, s, seed, sp) => { if (free(x, z)) tree(sp, x, y, z, yaw, s, seed); });
  if (parts.street?.ringTrees) { const a = parts.street.ringTrees; rowsOf(lite ? a.subarray(0, 8 * 2600) : a, (x, y, z, yaw, s, seed, sp) => grove.put(`r${ringOf[sp] ? sp : 0}`, row(x, y, z, yaw, s, seed, tint(seed)))); }
  grove.plantAll(); await core.breath();
  const potField = pots.length ? core.field({ geos: [pot(core)], reach: [Infinity], data: new Float32Array(pots.flatMap(q => row(...q.p, 0, q.s))), r: .3, h: .45 }) : null, potOff = new Uint8Array(pots.length), potY = pots.map(q => q.p[1]);
  let furniture = null, key = ''; const load = furnish(core, items).then(f => { furniture = f; key = ''; core.shadowsChanged(); }); if (studio) await load;       // on the page the furniture comes after the city is on the screen

  const step = (dt, cam) => { if (T?.hidden) { const k = T.hidden(0) + '|' + T.hidden(1); if (k !== key) { key = k; grove.hidden(); furniture?.hidden(); if (potField) { let ch = false; pots.forEach((q, i) => { const x = q.hide?.() ? 1 : 0; if (x !== potOff[i]) { potOff[i] = x; potField.d[i * 12 + 1] = x ? -900 : potY[i]; ch = true; } }); if (ch) potField.touch(); } } } grove.step(cam, core.frustum); };
  const w = (u, y, v) => { const p = site.world(u, v); return [p[0], y, p[1]]; };
  const mirror = new core.T.Box3().setFromPoints([[-65, 0, -20], [-54, 1, -20], [-54, 1, -14], [-65, 0, -14]].map(q => new core.T.Vector3(...w(...q))));       // the shallow water in front of the name stone
  const check = () => { const bad = [], P = core.plan.site.podium, inside = (u, v, m) => u > P.u[0] + m && u < P.u[1] - m && v > P.v[0] + m && v < P.v[1] - m; for (const [u, y, v, , s, , sp] of yard.trees) { if (y < 3 && inside(u, v, .1)) bad.push(`tree ${sp} at ${u}, ${v} in the podium`); if (y > 3 && [[-59.2, -32.8], [-11.2, 23.2]].some(t => u > t[0] && u < t[1] && v > -53.2 && v < -26.8)) bad.push(`tree ${sp} at ${u}, ${v} in a tower`); }
    if (yard.lights.length > 80) bad.push('lights: ' + yard.lights.length); for (const p of yard.paths) for (const [x, z] of p.p) for (const [u, y, v] of yard.trees) { const q = site.world(u, v); if (Math.abs(y - (Array.isArray(p.y) ? p.y[0] : p.y)) < 1 && Math.hypot(q[0] - x, q[1] - z) < .45) bad.push(`a tree on a path at ${u}, ${v}`); } for (const p of grove.plants) for (let i = 0; i < p.n * 12; i++) if (!Number.isFinite(p.d[i])) { bad.push('a wrong number in ' + p.name); break; } return bad; };
  return { grove, step, plant, leave(test) { left = new Set((T?.planting ?? []).filter(test)); key = ''; return left.size; }, wantsMirror: () => core.frustum.intersectsBox(mirror), species, get furn() { return new Set((furniture?.fields ?? []).flatMap(({ f }) => [...f.g, f.still, f.back].filter(Boolean).flatMap(g => g.userData.objs))); }, lights: yard.lights, paths: yard.paths, seats: yard.seats, parking: yard.parking, check, at: w, loaded: load, view: { at: w(-18, 6, -40), from: w(-60, 34, 40), man: w(-16.6, .45, -24.2) } };
}

// a plain pot for the small trees on the balconies
function pot(core) { const { T, KIND } = core, g = new T.CylinderGeometry(.27, .20, .46, 16, 1, true).toNonIndexed(), top = new T.RingGeometry(.0, .245, 16, 1).rotateX(-Math.PI / 2).translate(0, .19, 0).toNonIndexed(), P = [], N = [], C = []; for (const [q, k, c] of [[g, KIND.concrete, [.46, .43, .39]], [top, KIND.soil, [.09, .065, .045]]]) { const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i) + .23, p.getZ(i)); N.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, k); C.push(...c.map(x => Math.sqrt(x) * 255), 255); } }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('aN', new T.BufferAttribute(new Int8Array(N), 4)); o.setAttribute('aC', new T.BufferAttribute(new Uint8Array(C), 4, true)); return o; }
