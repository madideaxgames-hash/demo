// What may become a surface of the city. check(file) looks at a picture before it is let in: the format, the weight, the size in pixels, the proportions, clear places, the colours, the edges.
// Either { no: why, ... }, and nothing has changed, or { name, blob, w, h, did }: a light picture ready for the city. did: what has been mended on the way ('edges': they did not meet, 'light': one side was brighter, 'dark', 'bright').
// The words for all of this: words_tune.js, 'no.' and 'did.' The numbers stand here and nowhere else.
import { HEAVIEST, nameOf, points } from '../engine/pictures.js?v=5942df53';
export const RULES = { bytes: 4e6, most: 2048, least: 256, long: 3, side: 1024 };

// what kind of picture it is and how large, from its first bytes: a file of another kind with the ending .jpg does not get through, and a huge one is not unpacked at all
export function headOf(b) {
  const at = (i, ...x) => x.every((v, k) => b[i + k] === v), be = i => b[i] << 8 | b[i + 1], le = (i, n) => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 256 + b[i + k]; return v; };
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)) return { kind: 'png', w: be(16) * 65536 + be(18), h: be(20) * 65536 + be(22) };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) { const c = b[15]; return c === 0x58 ? { kind: 'webp', w: le(24, 3) + 1, h: le(27, 3) + 1 } : c === 0x4c ? { kind: 'webp', w: (le(21, 4) & 0x3fff) + 1, h: (le(21, 4) >>> 14 & 0x3fff) + 1 } : { kind: 'webp', w: le(26, 2) & 0x3fff, h: le(28, 2) & 0x3fff }; }
  if (at(0, 0xff, 0xd8)) for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { kind: 'jpg', w: be(i + 7), h: be(i + 5) }; if (m >= 0xd0 && m <= 0xd9 || m === 1) { i += 2; continue; } i += 2 + be(i + 2); }
  return null; }

const LIN = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), code = v => Math.round(255 * Math.min(Math.max(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, 0), 1));
// a small grey copy, brightness as the eye takes it, 0 to 1; n points along each side
function grey(a, w, h, n = 160) { const o = new Float32Array(n * n), x = Int32Array.from({ length: n + 1 }, (_, i) => Math.floor(i * w / n)), y = Int32Array.from({ length: n + 1 }, (_, i) => Math.floor(i * h / n));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let q = y[j]; q < y[j + 1]; q++) for (let p = x[i]; p < x[i + 1]; p++) { const z = (q * w + p) * 4; s += .3 * a[z] + .59 * a[z + 1] + .11 * a[z + 2]; k++; } o[j * n + i] = s / k / 255; } return o; }
const turned = (g, n) => { const o = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) o[i * n + j] = g[j * n + i]; return o; };
// how much the step from the last column to the first stands out among the steps inside the picture; above 1 one sees a line there. A pattern of few large tiles has such steps itself, at even distances that end at the edge
function seam(g, n) { const d = new Float32Array(n); for (let i = 0; i < n; i++) { const k = (i + 1) % n; let s = 0; for (let j = 0; j < n; j++) s += Math.abs(g[j * n + i] - g[j * n + k]); d[i] = s / n; } const like = []; for (let i = 0; i < n - 1; i++) if (d[i] > d[n - 1] * .7 && !(like.at(-1) > i - 3)) like.push(i); const far = n / (like.length + 1); if (like.length && far > 6 && like.every((x, i) => Math.abs(x + 1 - far * (i + 1)) < 2.5)) return 0; const all = Array.from(d.subarray(0, n - 1)).sort((x, y) => x - y); return d[n - 1] / (Math.max(all[Math.floor(n * .96)], all[n >> 1] * 1.6) * 1.15 + .010); }
// where to cut, so that the picture goes on after its end: the length after which its beginning comes again, as part of the whole; left: how badly it still fits
function cut(g, n) { const s = Math.round(n * .08); let best = 9, at = n - s, fit = 9; for (let c = Math.round(n * .55); c <= n - s; c++) { let e = 0; for (let j = 0; j < n; j++) for (let i = 0; i < s; i++) e += Math.abs(g[j * n + i] - g[j * n + c + i]); e /= n * s; const v = e * (1 + .35 * (1 - c / n)); if (v < best) { best = v; at = c; fit = e; } } return { at: at / n, wide: s / n, left: fit }; }
// the end melts into the beginning over a strip as wide as c.wide
function join(a, w, h, c) { const W = Math.round(w * c.at), s = Math.min(Math.round(w * c.wide), w - W), o = new Uint8ClampedArray(W * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const p = (y * w + x) * 4, q = (y * W + x) * 4; let k = x < s ? (x + .5) / s : 1; k = k * k * (3 - 2 * k); for (let j = 0; j < 4; j++) o[q + j] = k < 1 ? a[p + j] * k + a[p + W * 4 + j] * (1 - k) : a[p + j]; } return { a: o, w: W, h }; }
const flip = ({ a, w, h }) => { const s = new Uint32Array(a.buffer, a.byteOffset, w * h), o = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + y] = s[y * w + x]; return { a: new Uint8ClampedArray(o.buffer), w: h, h: w }; };
const to = (w, h, side) => { const k = Math.min(side / Math.max(w, h), 1); return [Math.max(Math.round(w * k), 1), Math.max(Math.round(h * k), 1)]; };

// p: { a, w, h }, the points; what the eye would stumble over is mended, what cannot be mended is refused
export function judge(p) {
  const did = []; let { a, w, h } = p, clear = 0; for (let i = 3; i < a.length; i += 4) if (a[i] < 245) clear++; if (clear > w * h * .003) return { no: 'clear' }; for (let i = 3; i < a.length; i += 4) a[i] = 255;
  const N = 160, step = side => { const g = grey(a, w, h, N); return side ? turned(g, N) : g; };
  // a photograph is often brighter at one side: such a slope is taken out, else it comes back with every repeat. A picture whose edges meet has none, however uneven its pattern is
  if (seam(step(0), N) > 1 || seam(step(1), N) > 1) { const n = 32, g = grey(a, w, h, n); let m = 0, X = 0, Y = 0, Z = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = g[j * n + i], x = (i + .5) / n - .5, y = (j + .5) / n - .5; m += v; X += v * x; Y += v * y; Z += x * x; } m /= n * n; X /= Z; Y /= Z; const slope = Math.hypot(X, Y) / Math.max(m, .05);
    if (slope > .09) { did.push('light'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = m / Math.max(m + X * ((x + .5) / w - .5) + Y * ((y + .5) / h - .5), m * .35), z = (y * w + x) * 4; for (let j = 0; j < 3; j++) a[z + j] = a[z + j] * k; } } }
  const bad = []; for (const side of [0, 1]) {        // left and right, then top and bottom
    const g = step(side), was = seam(g, N); if (was <= 1) continue; const c = cut(g, N), far = Math.sqrt(g.reduce((s, v) => s + v * v, 0) / g.length - (g.reduce((s, v) => s + v, 0) / g.length) ** 2); if (c.left > .035 + far * .75 || c.left > .16) { bad.push(side); continue; }
    let q = { a, w, h }; if (side) q = flip(q); q = join(q.a, q.w, q.h, c); if (side) q = flip(q); ({ a, w, h } = q); if (!did.includes('edges')) did.push('edges'); }
  if (bad.length) return { no: 'edges' };
  // the mean light a surface gives back: nothing on earth is as black as soot or whiter than snow
  const sum = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += LIN[a[i + j]]; let mean = sum.map(v => v / (w * h)), l = .2126 * mean[0] + .7152 * mean[1] + .0722 * mean[2], k = l > .78 ? .78 / l : l < .012 ? Math.min(.012 / Math.max(l, 1e-4), 4) : 1;
  if (k !== 1) { did.push(k > 1 ? 'dark' : 'bright'); const T = Uint8ClampedArray.from({ length: 256 }, (_, v) => code(k > 1 ? LIN[v] * k + (k === 4 ? .008 : 0) : LIN[v] * k)); for (let i = 0; i < a.length; i++) if ((i & 3) !== 3) a[i] = T[a[i]]; mean = mean.map(v => Math.min(v * k + (k === 4 ? .008 : 0), 1)); }
  return { a, w, h, did, mean: mean.reduce((s, v) => s << 8 | code(v), 0) }; }

const draw = (a, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').putImageData(new ImageData(a, w, h), 0, 0); return c; };
const blobOf = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q));
// as light as it has to be: WebP, or JPEG where a browser cannot write it
async function pack(p) { let c = draw(p.a, p.w, p.h); for (const side of [RULES.side, 768, 512]) { const [w, h] = to(p.w, p.h, side); if (w !== c.width || h !== c.height) { const d = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); c = d; } for (const q of [.88, .8, .7]) for (const type of ['image/webp', 'image/jpeg']) { const b = await blobOf(c, type, q); if (b?.type !== type) continue; if (b.size <= HEAVIEST) return { blob: b, w, h }; break; } } return null; }

export async function check(file) {
  const head = headOf(new Uint8Array(await file.slice(0, 2 ** 20).arrayBuffer())); if (!head || !head.w || !head.h) return { no: 'format' }; const { w, h } = head, [tw, th] = to(w, h, RULES.side), q = { w, h, tw, th, mb: file.size / 1e6 };
  if (Math.max(w, h) > RULES.most) return { no: 'large', ...q }; if (file.size > RULES.bytes) return { no: 'heavy', ...q }; if (Math.min(w, h) < RULES.least) return { no: 'small', ...q }; if (Math.max(w / h, h / w) > RULES.long) return { no: 'long', ...q };
  let p; try { const m = await createImageBitmap(file), s = to(m.width, m.height, RULES.side); m.close(); p = { a: await points(file, ...s), w: s[0], h: s[1] }; } catch { return { no: 'broken', ...q }; }        // a photograph may lie on its side: its size as it is shown
  const r = judge(p); if (r.no) return { ...r, ...q }; const out = await pack(r); if (!out) return { no: 'busy', ...q }; return { name: nameOf(r.mean, r.h / r.w), did: r.did, was: q, ...out }; }
