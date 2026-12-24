// Outdoor furniture: the pack of the part furniture, or boxes of the same size while it is not there. Many copies with levels of detail (engine/field.js).
import { lifted, moved } from './lift.js?v=5942df53';

// more than 110 m away on a tablet a piece is ten triangles with the paint that covers most of it: share of the width, from and to which height, share of the depth
const FAR = { out_sofa: [1, .12, .62, .92], out_chair: [.95, .15, .68, .9], out_dining_chair: [.8, .40, .74, .8], out_dining_table: [.96, .90, 1, .96], out_table: [.95, .5, 1, .95], planter_round: [.88, 0, 1, .88], planter_long: [1, 0, 1, 1], lounger: [.95, .3, .62, .95], fire_table: [.95, 0, 1, .95] };
function block(T, g, [w, y0, y1, d]) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, at = i => ix ? ix.getX(i) : i, sum = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), k = i => ['aN', 'aC', 'aS'].map(q => { const x = g.attributes[q]; return q === 'aN' ? x.array[i * x.itemSize + 3] : Array.from(x.array.subarray(i * x.itemSize, i * x.itemSize + 3)); }).join();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); const s = b.cross(c).length(), key = k(at(i)), q = sum.get(key) ?? [0, at(i)]; q[0] += s; sum.set(key, q); }
  const best = [...sum.values()].sort((x, y) => y[0] - x[0])[0][1]; g.computeBoundingBox(); const { min, max } = g.boundingBox, h = max.y - min.y, box = new T.BoxGeometry((max.x - min.x) * w, h * (y1 - y0), (max.z - min.z) * d).translate((max.x + min.x) / 2, min.y + h * (y0 + y1) / 2, (max.z + min.z) / 2), o = new T.BufferGeometry(), m = box.attributes.position.count; o.setAttribute('position', box.attributes.position);
  for (const q of ['aN', 'aC', 'aS', 'aG']) { const x = g.attributes[q], s = x.itemSize, r = new x.array.constructor(m * s); for (let i = 0; i < m; i++) { r.set(x.array.subarray(best * s, best * s + s), i * s); if (q === 'aN') for (let j = 0; j < 3; j++) r[i * s + j] = Math.round(box.attributes.normal.array[i * 3 + j] * 127); } o.setAttribute(q, new T.BufferAttribute(r, s, x.normalized)); }
  const f = []; box.index.array.forEach((v, i) => { if (i < 18 || i >= 24) f.push(v); }); o.setIndex(f); return o; }      // without the bottom
// the furniture is built once for the yard and the rooms; when it did not come, the next one who needs it asks again
export const furnitureOf = core => core.furnished ??= import('../furniture/index.js?v=5942df53').then(m => m.build(core)).catch(e => { core.furnished = null; throw e; });
// its shader: made at the moment of the first picture it would stop the whole page for seconds
export const furnitureReady = core => core.furnishedAll ??= furnitureOf(core).then(async F => {
  const s = new core.T.Scene(), m = new core.T.Mesh(F.geo(F.list.find(n => F.pack.has(n + '.2')) + '.2'), F.material), r = core.renderer, was = r.getRenderTarget(); m.frustumCulled = false; s.add(m); r.setRenderTarget(core.pipe.main); const made = r.compileAsync(s, core.cam); r.setRenderTarget(was); await made; return F; }).catch(e => { core.furnishedAll = null; throw e; });
export async function furnish(core, items) {
  const { lite, row, box, KIND, rand } = core, want = await core.json('furniture_list.json'); let F = null;
  try { F = await furnitureReady(core); } catch (e) { console.warn('green: no furniture yet, boxes instead:', e.message); }
  const by = {}, fields = []; for (const q of items) if (want[q.name]) (by[q.name] ??= []).push(q);
  for (const [name, list] of Object.entries(by)) {
    const [w, h, d] = want[name].size, data = new Float32Array(list.flatMap((q, i) => row(...q.p, q.yaw, q.s ?? 1, rand(i, name.length)))), have = F?.pack.has(name + '.2'), big = Math.max(w, d);
    const geos = have ? [...(lite ? [1, 2] : [0, 1, 2]).map(l => F.geo(`${name}.${l}`)), ...lite && FAR[name] ? [block(core.T, F.geo(`${name}.2`), FAR[name])] : []] : [box(w, h * (name === 'umbrella' ? .1 : .6), d, 0, name === 'umbrella' ? h * .95 : h * .3, 0, KIND.fabric, [.6, .56, .5])], reach = !have ? [Infinity] : lite ? [9 * big, ...FAR[name] ? [110] : [], 420] : [4.5 * big + 2, 22 * big, 700];
    const f = core.field({ geos, reach, data, r: Math.hypot(w, d) / 2, h, ...have && { mat: F.material, depth: F.depth }, cast: have && lite ? 1 : geos.length - 1, mirror: !lite && ['umbrella', 'planter_long'].includes(name) ? geos.length - 1 : -1 }); fields.push({ f, list, base: data.slice(), can: list.some(q => q.hide) }); await core.breath(); }
  // things of the storeys that are lifted off rise with them and get smaller while these melt away
  return { fields, count: items.length, hidden() { let any = false; for (const { f, list, base, can } of fields) { if (!can) continue; let ch = false; list.forEach((q, i) => { if (q.hide && moved(q, q.hide)) { lifted(f.d, base, i * 12, q.up, q.off); ch = true; } }); if (ch) { f.touch(); any = true; } } if (any) core.shadowsChanged(); } };
}
