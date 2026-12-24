// Reads what tools/pack.py wrote: <name>.json (what is where) and <name>.bin (numbers, may be gzipped).
import * as T from '../vendor/three.module.js?v=c6dca9f5';
const TYPES = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, i16: Int16Array, i8: Int8Array, u8: Uint8Array };
const unzip = async a => a[0] === 0x1f && a[1] === 0x8b ? new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : a;

// One file as bytes, unpacked: the published site has every .bin gzipped (tools/site.py), the folder here has not. A file that does not come is asked for again, three times in all: one lost packet must not leave a flat empty.
// early(list): these files are wanted soon; they are fetched side by side now, and whoever asks for one of them later finds it here. Pictures (.webp for picture()) wait as pictures
const waiting = new Map(), nap = ms => new Promise(r => setTimeout(r, ms)), again = async (url, once) => { const first = waiting.get(url); waiting.delete(url); for (let i = 1; ; i++) try { return await (i === 1 && first || once(url)); } catch (e) { if (i > 2) throw e; await nap(i * i * 600); } };
const once = async url => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw Error(`${r.status} ${url}`); return unzip(new Uint8Array(await r.arrayBuffer())); }, seen = url => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(Error('no picture ' + url)); i.src = url; });
export const bytes = url => again(String(url), once), json = async url => JSON.parse(new TextDecoder().decode(await bytes(url))), picture = url => again(String(url), seen);
// list: addresses; '*' at the end: a picture for picture(). Resolves when all are here or have failed; told(x): the part of them that is here
export const early = (list, told = () => {}) => { let n = 0; return Promise.all(list.map(u => { const pic = u.endsWith('*'), url = pic ? u.slice(0, -1) : u; if (waiting.has(url)) return null; const p = (pic ? seen : once)(url); waiting.set(url, p); return p.catch(() => {}).then(() => told(++n / list.length)); })); };

export async function loadPack(url) {
  const [meta, raw] = await Promise.all([json(url + '.json'), bytes(url + '.bin')]);
  const arr = k => { const v = meta.views[k]; if (!v) throw Error('no ' + k + ' in ' + url); return new TYPES[v[0]](raw.buffer, raw.byteOffset + v[1], v[2]); };
  // a mesh as geometry: position, aN (int8: normal * 127, kind), aC (uint8 / 255: root of the colour, AO), uv when there is one
  const geo = name => {
    const m = meta.meshes[name]; if (!m) throw Error('no mesh ' + name + ' in ' + url); const q = arr(name + '.p'), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + (q[i] + 32767) / 65534 * m.size[i % 3];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(arr(name + '.n'), 4)); g.setAttribute('aC', new T.BufferAttribute(arr(name + '.c'), 4, true));
    if (meta.views[name + '.u']) g.setAttribute('uv', new T.BufferAttribute(arr(name + '.u'), 2)); g.setIndex(new T.BufferAttribute(arr(name + '.i'), 1)); g.userData.box = [m.lo, m.size]; return g; };
  return { meta, arr, geo, has: n => n in meta.meshes, names: Object.keys(meta.meshes), ...meta.data };
}
