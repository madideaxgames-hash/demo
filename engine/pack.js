// Reads what tools/pack.py wrote: <name>.json (what is where) and <name>.bin (numbers, may be gzipped).
import * as T from '../vendor/three.module.js?v=ba7ae564';
const TYPES = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, i16: Int16Array, i8: Int8Array, u8: Uint8Array };
const unzip = async a => a[0] === 0x1f && a[1] === 0x8b ? new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : a;

export async function loadPack(url, moved = () => {}) {
  const get = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw Error(`${r.status} ${u}`); return r; };
  const [meta, raw] = await Promise.all([get(url + '.json').then(r => r.json()), get(url + '.bin').then(async r => { const n = +r.headers.get('content-length') || 1, rd = r.body.getReader(), p = []; let k = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; p.push(value); k += value.length; moved(Math.min(k / n, 1)); } const a = new Uint8Array(k); k = 0; for (const x of p) { a.set(x, k); k += x.length; } return unzip(a); })]);
  const arr = k => { const v = meta.views[k]; if (!v) throw Error('no ' + k + ' in ' + url); return new TYPES[v[0]](raw.buffer, raw.byteOffset + v[1], v[2]); };
  // a mesh as geometry: position, aN (int8: normal * 127, kind), aC (uint8 / 255: root of the colour, AO), uv when there is one
  const geo = name => {
    const m = meta.meshes[name]; if (!m) throw Error('no mesh ' + name + ' in ' + url); const q = arr(name + '.p'), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + (q[i] + 32767) / 65534 * m.size[i % 3];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(arr(name + '.n'), 4)); g.setAttribute('aC', new T.BufferAttribute(arr(name + '.c'), 4, true));
    if (meta.views[name + '.u']) g.setAttribute('uv', new T.BufferAttribute(arr(name + '.u'), 2)); g.setIndex(new T.BufferAttribute(arr(name + '.i'), 1)); g.userData.box = [m.lo, m.size]; return g; };
  return { meta, arr, geo, has: n => n in meta.meshes, names: Object.keys(meta.meshes), ...meta.data };
}
