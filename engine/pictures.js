// The user's own pictures in place of a pattern (asphalt, plaster, a rug). A picture has a name that says what the shader needs before it has come: eight letters of its own, its mean colour (six hexadecimal digits), its height to its width (two letters).
// Here: where a picture is kept and found, and the layers of the texture. What may become a picture at all: app/check.js. Which thing wears it: things.js. How it is drawn: paint.js.
// A picture is looked for in this browser, among the files of the project (look.json: { look, pics: { name: file } }), and in the user's table, so that a link with a picture opens elsewhere, too.
export const NAME = /^[0-9a-z]{8}[0-9a-f]{6}[0-9a-z]{2}$/, MOST = 6, HEAVIEST = 200000;       // MOST: in one look; HEAVIEST: bytes of one that is ready
const MID = 648;
export const facts = n => ({ mean: parseInt(n.slice(8, 14), 16), tall: 2 ** ((parseInt(n.slice(14), 36) - MID) / 200) });
export const nameOf = (mean, tall) => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => (x % 36).toString(36)).join('') + mean.toString(16).padStart(6, '0') + Math.min(Math.max(Math.round(MID + 200 * Math.log2(tall)), 0), 1295).toString(36).padStart(2, '0');
export const picsOf = look => [...new Set([...String(look ?? '').matchAll(/(?:^|~)o[a-z]{2}i([0-9a-z]{16})(?=~|$)/g)].map(m => m[1]))].filter(n => NAME.test(n)).slice(0, MOST);

// ------------------------------------------------------------------ in this browser
const STORE = 'aphelion-arch-pictures', held = new Map(); let base = null;
const open_ = () => base ??= new Promise((ok, no) => { const r = indexedDB.open(STORE, 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'name' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { base = null; throw e; });
const ask = async (how, f) => { const d = await open_(); return new Promise((ok, no) => { const t = d.transaction('pictures', how), r = f(t.objectStore('pictures')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
// keeps the newest 40; used: names that must stay. A browser that keeps nothing (a private window) still shows the picture until the page is closed
export async function put(name, blob, title = '', used = []) {
  held.set(name, blob); try { await ask('readwrite', s => s.put({ name, blob, title, time: Date.now() })); const all = await ask('readonly', s => s.getAll()); for (const p of all.sort((a, b) => b.time - a.time).slice(40)) if (!used.includes(p.name)) await ask('readwrite', s => s.delete(p.name)); return true; } catch { return false; } }
export const titleOf = async name => { try { return (await ask('readonly', s => s.get(name)))?.title ?? ''; } catch { return ''; } };

export const mine = async () => { try { return (await ask('readonly', s => s.getAll())).sort((a, b) => b.time - a.time).map(p => p.name); } catch { return [...held.keys()].reverse(); } };

// ------------------------------------------------------------------ in the table
const bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), typeOf = b => b[0] === 0x52 && b[8] === 0x57 ? 'image/webp' : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : null;
export const table = () => { const u = document.querySelector('meta[name=stats]')?.content ?? ''; return u.startsWith('.') ? new URL('./api/pic', document.baseURI).href : u.startsWith('http') ? u : ''; };
export const send = async (q, url = table()) => (await fetch(url, { method: 'POST', body: JSON.stringify(q) })).json();
export async function text(name) { const b = new Uint8Array(await (await find(name)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }

// files: { name: address } of those that belong to the project
let files = async () => ({}); export const known = f => { files = f; };
export async function find(name) {
  if (held.has(name)) return held.get(name); const keep = b => { held.set(name, b); return b; }; try { const p = await ask('readonly', s => s.get(name)); if (p) return keep(p.blob); } catch { /* no store in this browser */ }
  const f = (await files().catch(() => ({})))[name]; if (f) { const r = await fetch(f); if (r.ok) return keep(await r.blob()); }
  if (!table()) throw Error('no such picture'); const r = await send({ pic: name }); if (typeof r.pic !== 'string' || r.pic.length > HEAVIEST * 1.4) throw Error(r.error ?? 'no such picture'); const b = bytes(r.pic), type = typeOf(b); if (!type) throw Error('not a picture'); return keep(new Blob([b], { type })); }

// the points of a picture, w by h; a browser whose dark theme makes pictures darker (honest.js) is found out with one white point
export async function points(blob, w, h) {
  const m = await createImageBitmap(blob); if (Math.max(m.width, m.height) > 8192) { m.close(); throw Error('too large'); } const one = await createImageBitmap(new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1)), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(one, 0, 0); const left = g.getImageData(0, 0, 1, 1).data[0] / 255; g.clearRect(0, 0, 1, 1); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, w, h); m.close(); const a = g.getImageData(0, 0, w, h).data; if (left < .97 && left > .2) for (let i = 0; i < a.length; i++) if ((i & 3) !== 3) a[i] = a[i] / left; return a; }

// ------------------------------------------------------------------ the layers: one picture each, all of one size; until it has come a layer has its mean colour
export function makeLayers(T, lite, told) {
  const S = lite ? 512 : 1024, u = { value: null }, drawn = new Map(); let now = [], no = 0;
  const flat = name => { const c = facts(name).mean, a = new Uint32Array(S * S).fill(0xff000000 | (c & 255) << 16 | c & 0xff00 | c >> 16); return new Uint8Array(a.buffer); };
  const load = async name => new Uint8Array((await points(await find(name), S, S)).buffer);
  function fill() { const t = u.value; now.forEach((n, i) => t.image.data.set(drawn.get(n) ?? flat(n), i * S * S * 4)); t.needsUpdate = true; }
  const make = n => { u.value?.dispose(); const side = n ? S : 1, t = u.value = new T.DataArrayTexture(new Uint8Array(side * side * 4 * Math.max(n, 1)), side, side, Math.max(n, 1)); Object.assign(t, { colorSpace: T.SRGBColorSpace, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: lite ? 2 : 8 }); t.needsUpdate = true; };
  make(0);
  // names: the pictures of the look; the number of a layer is the place in this list
  function take(names) { const l = names.slice(0, MOST); if (l.join() === now.join()) return now; if (l.length !== now.length) make(l.length); now = l; for (const n of drawn.keys()) if (!now.includes(n)) drawn.delete(n); if (!now.length) return now; fill();
    const my = ++no; for (const n of now) if (!drawn.has(n)) load(n).then(a => { drawn.set(n, a); if (my === no) { fill(); told?.(); } }).catch(e => console.warn('picture', n, e.message)); return now; }
  return { u, take, get now() { return now; } }; }
