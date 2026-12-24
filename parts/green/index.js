// The green part: plants, yard, promenade and roof garden. See README.md.
import { treeGeo, KINDS } from './plants.js?v=5942df53';
import { Grove, leafPicture } from './grove.js?v=5942df53';
import { lowPlants } from './low.js?v=5942df53';
import { makeYard } from './yard.js?v=5942df53';
import { furnish } from './furnish.js?v=5942df53';
import { lifted, moved } from './lift.js?v=5942df53';
import { showcase, woods } from './show.js?v=5942df53';

// how far from the camera a kind of tree starts to thin out, how it gives in to the wind
const TREE = { 0: { start: 24 }, 1: { start: 18 }, 2: { start: 22 }, 3: { start: 22, loose: .5 }, 4: { start: 14 }, 6: { start: 20, loose: .6 }, 7: { start: 30, loose: .6 }, 8: { start: 30, loose: .6 }, 10: { start: 26, loose: 1.3 } };
export const species = [{ name: 'lime', high: 11, wide: 8 }, { name: 'light', high: 7.5, wide: 5 }, { name: 'birch', high: 11, wide: 4.5 }, { name: 'pine', high: 12, wide: 4 }, { name: 'flower', high: 4.5, wide: 4 }, { name: 'palm', high: 8, wide: 5 }, { name: 'column', high: 9, wide: 2.2 }, { name: 'oak', high: 17, wide: 11.5 }, { name: 'ash', high: 19, wide: 9.5 }, { name: 'bush', high: 2.6, wide: 3.6 }, { name: 'willow', high: 14, wide: 7.8 }];

// sizes and looks of the trees of the street, made for these very rows (room.py)
const sum = (a, step, k) => { let h = 0; for (let i = 0, j = 0; i + step - 1 < a.length; i += step, j++) h += (Math.floor(a[i] * k + .5) * 31 + Math.floor(a[i + 2] * k + .5)) * (j % 97 + 1); return h; }, LOOKS = [.32, .65, .86, 1], lookOf = seed => LOOKS.findIndex(x => seed * 37.7 % 1 < x);

// the files this part asks for at the start; the page fetches those of all parts side by side ('*': a picture)
export const files = lite => ['assets/green_trees.json', 'assets/green_trees.bin', 'assets/green_leaf.json', `assets/green_leaf${lite ? '_s' : ''}.webp`, 'assets/green_yard.json', 'assets/green_yard.bin', 'assets/green_yard.webp*', 'assets/green_shore.json', 'assets/green_room.bin'];

export async function build(core, { parts = {}, studio = false } = {}) {
  const { lite, row, rand, Q, site } = core, [picture, pack, tiles] = await Promise.all([leafPicture(core, lite), core.load('green_trees'), core.json('assets/green_leaf.json')]);
  const grove = new Grove(core, picture), kinds = {}, show = Q.get('show'), few = [2, 2, 1, 1, 1, 0, 1, 2, 1, 0, 1];       // few: how many kinds of a species a tablet gets
  for (const t of pack.trees) { if (lite && t.variant >= few[t.species]) continue; const g = treeGeo(pack, t, tiles, lite); grove.add(`${t.species}.${t.variant}`, g, TREE[t.species]); (kinds[t.species] ??= []).push(t.variant); await core.breath(); }
  for (const [k, [m, o]] of Object.entries(lowPlants(tiles, lite))) { grove.add(k, m, o); if (k[1] === '.') (kinds[+k[0]] ??= []).push(+k.slice(2)); }
  // the sides of each species that get a picture for the distance: [variant, yaw]
  const SIDES = lite ? { 0: [[0, 0], [1, 1], [0, 2.4]], 1: [[0, 0], [1, 1]], 2: [[0, 0], [0, 2.4]], 3: [[0, 0]], 4: [[0, 0], [0, 2.4]], 5: [[0, 0], [1, 1]], 6: [[0, 0]], 7: [[0, 0], [1, 1], [0, 2.4]], 8: [[0, 0], [0, 2.4]], 9: [[0, 0]], 10: [[0, 0], [0, 2.4]] } : { 0: [[0, 0], [1, 1], [2, 2]], 1: [[0, 0], [1, 1]], 2: [[0, 0], [1, 1]], 3: [[0, 0], [1, 1]], 4: [[0, 0], [1, 1], [2, 2]], 5: [[0, 0], [1, 1]], 6: [[0, 0], [1, 1]], 7: [[0, 0], [1, 1], [2, 2]], 8: [[0, 0], [1, 1], [2, 2]], 9: [[0, 0], [1, 1]], 10: [[0, 0], [1, 1]] };
  for (const [s, l] of Object.entries(SIDES)) for (const [k, yaw] of l) { const p = grove.by[`${s}.${k}`]; if (p) grove.far.face(+s, p.m, p.id, [yaw]); }
  await grove.far.take(); await core.breath();
  // tint: a little warmer or cooler, so that no two neighbours are the same
  const tint = s => [.95 + .10 * (s * 7.7 % 1), 1, 1], tree = (sp, x, y, z, yaw, s, seed, hide, cast, look = lookOf(seed), grow = 1, foot = 0) => { if (sp === 0 && s >= 1.35) { sp = seed * 5.3 % 1 < .6 ? 7 : 8; s *= sp === 7 ? .66 : .58; } s *= grow; const k = kinds[sp] ?? kinds[0]; grove.put(`${kinds[sp] ? sp : 0}.${k[Math.floor(seed * 7.99) % k.length]}`, row(x, y, z, yaw, s, seed, [tint(seed)[0] + (sp === 3 || sp === 4 ? 0 : 2 * look) + 16 * foot, 1, 1]), hide, cast); };
  if (show) { showcase(show, core, grove, tree); grove.plantAll(); return { grove, step: (dt, cam) => grove.step(cam, core.frustum), lights: [], view: { at: [0, 4, 0], from: [0, 3, 26] } }; }

  const yard = await makeYard(core, picture, tiles, KINDS), items = [], pots = [];
  for (const [n, list] of Object.entries(yard.plants)) for (const [u, y, v, yaw, sx, sy, sz, seed] of list) grove.put(n, row(...yard.world(u, y, v), yaw + site.yaw, [sx, sy, sz], seed, tint(seed)));
  for (const [u, y, v, yaw, s, seed, sp] of yard.trees) tree(sp, ...yard.world(u, y, v), yaw, s, seed, null, true, lookOf(seed), 1, sp !== 6 && y < 3 && seed * 23.1 % 1 < .2 ? 1 : 0);
  for (const [name, u, y, v, yaw, s] of yard.pack.furniture) items.push({ name, p: yard.world(u, y, v), yaw: yaw + site.yaw, s });
  // the terraces and balconies of the towers; a row rises and disappears with its storey
  const T = parts.towers, LOW = ['shrub', 'hydra', 'shrub2', 'ball', 'lavender'], GRASS = ['feather', 'sedge', 'lavender', 'feather2'];
  // left: rows of the towers that somebody else draws while their storey is the open one (the balconies of the flats, see interiors: outdoors())
  let left = new Set();
  function plant(list) { list.forEach((q, i) => { const { kind, p, yaw = 0, s = 1, t, n } = q, hide = T && n !== undefined ? { up: () => T.up(t, n), gone: () => left.has(q) && T.opened(t, n) ? 1 : T.melted(t, n) } : null, r = rand(i, 3.7); if (kind === 'tree') { const pot = s < .3; if (pot) pots.push({ p, s: .9, hide }); tree(4, p[0], p[1] + (pot ? .42 : 0), p[2], yaw, pot ? .40 + .08 * r : s * 1.75, r, hide); }
      else if (kind === 'shrub' || kind === 'grass') { const k = kind === 'shrub' ? LOW : GRASS, q = k[Math.floor(r * 4.99) % k.length]; grove.put(q, row(...p, yaw, s * (kind === 'shrub' ? .74 : .82), r, tint(r)), hide); } else if (kind === 'hedge') grove.put('hedge', row(...p, yaw, s, r, tint(r)), hide); else items.push({ name: kind, p, yaw, s, hide }); }); }
  if (T?.planting) plant(T.planting);
  // the street and the surroundings. No tree in the two mouths of the drive in front of the lobbies
  const free = (x, z) => { const [u, v] = site.local(x, z); return !(v < -9 && v > -16 && (u > 4.6 && u < 11 || u > -53 && u < -46)); }, near = parts.street?.trees ?? [], ring = woods(core) ?? parts.street?.ringTrees ?? [], room = parts.street ? new Uint8Array(await core.bytes('assets/green_room.bin')) : null, trees = near.length / 8 + ring.length / 8, fits = room && room.length >= 4 + trees && ((sum(near, 8, 8) + sum(ring, 8, 30)) % 2 ** 32 + 2 ** 32) % 2 ** 32 === new DataView(room.buffer, room.byteOffset).getUint32(0, true);
  // the trees with a lamp at the foot; the byte of a row: its size, its look, whether a willow stands there; without the right file a little smaller or larger
  const foot = new Map(); if (fits) for (let i = 4 + trees, w = new DataView(room.buffer, room.byteOffset); i + 3 < room.length; i += 4) { const x = w.getUint32(i, true); foot.set(4 + (x & 0xffffff), x >>> 24); }
  const grown = (a, at, cast) => { for (let i = 0, j = at; i + 7 < a.length; i += 8, j++) { const [x, y, z, yaw, s, seed, sp] = a.subarray(i, i + 7), c = fits ? room[j] : 0, k = fits ? .5 * 2.8 ** ((c & 15) / 15) : .85 + .2 * (seed * 91.3 % 1); if (cast && !free(x, z)) continue; if (c > 127) tree(10, x, y, z, yaw, 1.1 * Math.sqrt(s) * k, seed, null, cast, 5, 1, foot.get(j)); else tree(sp, x, y, z, yaw, s, seed, null, cast, fits ? c >> 4 & 7 : lookOf(seed), k, foot.get(j)); } };
  grown(near, 4, true); grown(ring, 4 + near.length / 8, false);
  // the bank of the lake and the low lamps of the round square (shore.py)
  const lights = [...yard.lights], posts = [];
  if (parts.street) for (const [n, x, y, z, yaw, s, seed] of await core.json('assets/green_shore.json')) if (n === 'lamp' || n === 'light') { lights.push({ p: [x, y + .82, z], r: 8.5, c: [8.6, 5.2, 1.9], cone: 0, glow: .26 }); if (n === 'lamp') posts.push(...row(x, y, z, yaw)); } else if (n === '9') tree(9, x, y, z, yaw, s, seed); else grove.put(n, row(x, y, z, yaw, s, seed, tint(seed)));
  grove.plantAll(); await core.breath();
  const potField = pots.length ? core.field({ geos: [pot(core)], reach: [Infinity], data: new Float32Array(pots.flatMap(q => row(...q.p, 0, q.s))), r: .3, h: .45 }) : null, potBase = potField?.d.slice();
  if (posts.length) core.field({ geos: [post(core)], reach: [lite ? 90 : 160], data: new Float32Array(posts), r: .1, h: .9, cast: 0, mirror: -1 });
  let furniture = null, key = ''; const load = (async () => { await core.later; furniture = await furnish(core, items); key = ''; core.shadowsChanged(); })(); load.catch(() => {}); if (studio) await load;       // on the page the furniture comes when all parts have their light, before the city is shown

  const step = (dt, cam) => { if (T?.version !== undefined) { const k = T.version; if (k !== key) { key = k; grove.hidden(); furniture?.hidden(); if (potField) { let ch = false; pots.forEach((q, i) => { if (q.hide && moved(q, q.hide)) { lifted(potField.d, potBase, i * 12, q.up, q.off); ch = true; } }); if (ch) potField.touch(); } } } grove.step(cam, core.frustum); };
  const w = (u, y, v) => { const p = site.world(u, v); return [p[0], y, p[1]]; };
  const mirror = new core.T.Box3().setFromPoints([[-65, 0, -20], [-54, 1, -20], [-54, 1, -14], [-65, 0, -14]].map(q => new core.T.Vector3(...w(...q))));       // the shallow water in front of the name stone
  const check = () => { const bad = fits === false ? ['green_room.bin was made for other trees of the street: run parts/green/shore.py'] : [], P = core.plan.site.podium, inside = (u, v, m) => u > P.u[0] + m && u < P.u[1] - m && v > P.v[0] + m && v < P.v[1] - m; for (const [u, y, v, , s, , sp] of yard.trees) { if (y < 3 && inside(u, v, .1)) bad.push(`tree ${sp} at ${u}, ${v} in the podium`); if (y > 3 && [[-59.2, -32.8], [-11.2, 23.2]].some(t => u > t[0] && u < t[1] && v > -53.2 && v < -26.8)) bad.push(`tree ${sp} at ${u}, ${v} in a tower`); }
    if (lights.length > 80) bad.push('lights: ' + lights.length); for (const p of yard.paths) for (const [x, z] of p.p) for (const [u, y, v] of yard.trees) { const q = site.world(u, v); if (Math.abs(y - (Array.isArray(p.y) ? p.y[0] : p.y)) < 1 && Math.hypot(q[0] - x, q[1] - z) < .45) bad.push(`a tree on a path at ${u}, ${v}`); } for (const p of grove.plants) for (let i = 0; i < p.n * 12; i++) if (!Number.isFinite(p.d[i])) { bad.push('a wrong number in ' + p.name); break; } return bad; };
  return { grove, step, plant, leave(test) { left = new Set((T?.planting ?? []).filter(test)); key = ''; return left.size; }, wantsMirror: () => core.frustum.intersectsBox(mirror), species, get furn() { return new Set((furniture?.fields ?? []).flatMap(({ f }) => [...f.g, f.still, f.back].filter(Boolean).flatMap(g => g.userData.objs))); }, lights, paths: yard.paths, seats: yard.seats, parking: yard.parking, check, at: w, loaded: load, view: { at: w(-18, 6, -40), from: w(-60, 34, 40), man: w(-16.6, .45, -24.2) } };
}

// a plain pot for the small trees on the balconies
function pot(core) { const { T, KIND } = core, g = new T.CylinderGeometry(.27, .20, .46, 16, 1, true).toNonIndexed(), top = new T.RingGeometry(.0, .245, 16, 1).rotateX(-Math.PI / 2).translate(0, .19, 0).toNonIndexed(), P = [], N = [], C = []; for (const [q, k, c] of [[g, KIND.concrete, [.46, .43, .39]], [top, KIND.soil, [.09, .065, .045]]]) { const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i) + .23, p.getZ(i)); N.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, k); C.push(...c.map(x => Math.sqrt(x) * 255), 255); } }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('aN', new T.BufferAttribute(new Int8Array(N), 4)); o.setAttribute('aC', new T.BufferAttribute(new Uint8Array(C), 4, true)); return o; }
// a bollard like those of the street: a dark square post, a warm window near its top
function post(core) { const { T, KIND } = core, P = [], N = [], C = []; for (const [w, h, y, z, k, c] of [[.12, .90, .45, 0, KIND.metal, [.03, .03, .033]], [.10, .12, .78, .012, KIND.lamp, [1, .74, .46]]]) { const g = new T.BoxGeometry(w, h, .12).translate(0, y, z).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, k); C.push(...c.map(x => Math.sqrt(x) * 255), 255); } }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('aN', new T.BufferAttribute(new Int8Array(N), 4)); o.setAttribute('aC', new T.BufferAttribute(new Uint8Array(C), 4, true)); return o; }
