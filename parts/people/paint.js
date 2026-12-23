// The fine pictures of people: the face, knitted and woven cloth, denim, strands of hair, folds. Worked out here from formulas when the page loads (about 20 ms), nothing is downloaded.
// Every layer: r, g the slope of the surface along the two axes (.5 = flat, so the light finds every lash and stitch), b how bright, a something of its own. As pictures with smaller copies (mipmaps) they never flicker, and one look into them costs less than the formulas did.
const N = 128, clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (x, w) => Math.exp(-(x * x) / (w * w));

// soft noise that goes on without a seam: px × py cells over the picture
function noise(px, py, seed) {
  let s = (seed * 7919 + 13) >>> 0; const g = Float32Array.from({ length: px * py }, () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  return (u, v) => { const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = ((i % px) + px) % px, b = (a + 1) % px, c = (((j % py) + py) % py) * px, d = ((((j + 1) % py) + py) % py) * px; return (g[c + a] * (1 - f) + g[c + b] * f) * (1 - h) + (g[d + a] * (1 - f) + g[d + b] * f) * h; };
}

// --- the face, in millimetres: z from the middle to the side 0..64, y up -86..42, the origin in the middle of the head (body.py, face) ------------------------------------------------------
export const FACE = { w: 64, y0: -86, h: 128 };
const EYE = 31.2, lidU = z => { const t = (z - EYE) / 14.6; return 8.3 + (Math.abs(t) < 1 ? 4.5 * (1 - t * t) ** .75 : 0) + .05 * (z - EYE); }, lidL = z => { const t = (z - EYE) / 14.6; return 8.3 - (Math.abs(t) < 1 ? 3.6 * (1 - t * t) ** .9 : 0) + .05 * (z - EYE); };
const seg = (z, y, a, b, c, d) => { const t = clamp(((z - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)); return Math.hypot(z - a - t * (c - a), y - b - t * (d - b)); };
const mouth = z => -57.6 - .0010 * z * z + .8 * ss(15, 26, z) + .55 * bell(z, 5), lipU = z => mouth(z) + 6.4 * Math.max(1 - (z / 25) ** 2, 0) ** .7 - 1.5 * bell(z, 3.2), lipL = z => mouth(z) - 8.4 * Math.max(1 - (z / 23.5) ** 2, 0) ** .6;
// how far the skin stands out, in millimetres
const skin = (z, y) => { const inEye = Math.abs(z - EYE) < 15.5; let h = 0;
  if (inEye) { const e = ss(15.5, 11, Math.abs(z - EYE)); h += e * (.9 * bell(y - lidU(z) - 1.1, 1.5) - .9 * bell(y - lidU(z) - 5.2, 1.5) + .55 * bell(y - lidL(z) + 1.2, 1.3)); }
  h -= .8 * bell(seg(z, y, 19, -1, 36, -4.5), 4.5);                                                                                                  // under the eye
  h -= 2.6 * bell(Math.hypot((z - 7.4) / 1.5, y + 41.2), 2.1) + 1.1 * bell(seg(z, y, 16.5, -27, 18.6, -36), 1.8) + .6 * bell(seg(z, y, 18.6, -36, 14, -40), 1.6);     // nostril, wing of the nose
  h += .45 * bell(z - 4.2, 1.8) * ss(-52, -48, y) * ss(-41, -45, y) - .35 * bell(z, 2.4) * ss(-52, -48, y) * ss(-41, -45, y);
  h -= 1.5 * bell(y - mouth(z), 1.15) * ss(27, 22, z) + .8 * bell(Math.hypot(z - 25.5, y + 58.2), 2.6); h += .35 * bell(y - lipU(z), 1.1) * ss(24, 18, z); h -= .9 * bell(y + 73, 4) * ss(24, 8, z) + .55 * bell(seg(z, y, 20, -37, 31, -55), 3.4); return h; };
const SK = new Float32Array((N + 2) * (N + 2)); for (let j = 0; j < N + 2; j++) for (let i = 0; i < N + 2; i++) SK[j * (N + 2) + i] = skin(Math.max((i - .5) / N, 0) * FACE.w, FACE.y0 + (j - .5) / N * FACE.h);
const face = (u, v) => { const z = u * FACE.w, y = FACE.y0 + v * FACE.h, at = (v * N | 0) * (N + 2) + (u * N | 0) + N + 3, inEye = Math.abs(z - EYE) < 14.6;
  const brow = z > 9 && z < 54 ? (() => { const c = 29.4 + 4.0 * ss(8, 40, z) - 5.2 * ss(37, 58, z), w = z < 36 ? 3.4 - Math.abs(z - 22) * .02 : 3.1 - (z - 36) * .11; return w - Math.abs(y - c) - 2.2 * ss(15, 10, z); })() : -9;      // millimetres inside the brow
  let dark = 1; dark *= 1 - .75 * bell(Math.hypot((z - 7.4) / 1.6, y + 41.4), 2.0); dark *= 1 - .30 * bell(seg(z, y, 16.8, -28, 18.6, -36), 1.7) - .18 * bell(seg(z, y, 18.6, -36, 13, -40.5), 1.6); dark *= 1 - .60 * bell(y - mouth(z), .95) * ss(26.5, 22, z); dark *= 1 - .16 * bell(y + 72, 3.6) * ss(22, 6, z); dark *= 1 - .10 * bell(seg(z, y, 20, -37, 30, -54), 2.6);
  if (inEye) dark *= 1 - .34 * bell(y - lidU(z) - 4.9, 1.1) * ss(14.6, 10, Math.abs(z - EYE)); dark *= 1 - .13 * bell(seg(z, y, 19, -.5, 35, -4), 3.4) - .14 * bell(Math.hypot(z - 14.5, (y - 12) * .8), 5);
  const sz = (SK[at + 1] - SK[at - 1]) / (2 * FACE.w / N), sy = (SK[at + N + 2] - SK[at - N - 2]) / (2 * FACE.h / N); return [.5 + sz * .4, .5 + sy * .4, dark, .5 + brow * .1]; };
const paint = (u, v) => { const z = u * FACE.w, y = FACE.y0 + v * FACE.h, open = Math.min(lidU(z) - y, y - lidL(z)), inside = Math.abs(z - EYE) < 14.6;
  const lash = Math.max(bell(y - lidU(z) - .25, .75 + .55 * ss(20, 44, z)) * ss(15.4, 13.4, Math.abs(z - EYE)), .42 * bell(y - lidL(z) + .2, .55) * ss(24, 40, z) * ss(15, 13, Math.abs(z - EYE)), .55 * bell(seg(z, y, 44, 10, 47.5, 10.6), .7));
  const lip = Math.min(lipU(z) - y, y - lipL(z)) * (z < 25 ? 1 : 0) - (z < 25 ? 0 : 5); return [inside ? .5 + open * .08 : 0, lash, .5 + lip * .08, 0]; };

// --- cloth and hair: height in millimetres over a tile of `mm` ----------------------------------------------------------------------------------------------------------------------------------
const tile = (mm, high, shade) => { const H = new Float32Array(N * N), o = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = high((i + .5) / N, (j + .5) / N); const d = 2 * mm / N, at = (i, j) => H[((j + N) % N) * N + (i + N) % N]; return (u, v) => { const i = u * N | 0, j = v * N | 0; return [.5 + (at(i + 1, j) - at(i - 1, j)) / d * .4, .5 + (at(i, j + 1) - at(i, j - 1)) / d * .4, ...shade(u, v, at(i, j))]; }; };
const n1 = noise(64, 64, 1), n2 = noise(26, 26, 2), n3 = noise(9, 9, 3), n4 = noise(48, 5, 4), n5 = noise(20, 3, 5), n6 = noise(8, 2, 6), n7 = noise(3, 6, 7), n8 = noise(5, 11, 8), n9 = noise(4, 4, 9), tau = Math.PI * 2;
export const LAYERS = [face, paint,
  tile(160, (u, v) => .35 * n1(u, v) + .5 * n2(u, v), (u, v) => [.30 + .28 * n1(u, v) + .24 * n2(u, v) + .18 * n3(u, v), Math.max(bell(((u * 3) % 1 - .5) * 53.3, 1), bell(((v * 3) % 1 - .5) * 53.3, 1))]),        // wool, cotton: a soft uneven thread; the last one: a check for some suits
  tile(128, (u, v) => { const f = (u * 16) % 1, s = Math.abs(f - .5) * 2; return 1.5 * Math.sqrt(1 - s * s * .96) + .45 * Math.sin((v * 22 + s * .8) * tau) * (1 - s); }, (u, v, h) => [.30 + .26 * h + .14 * n2(u, v), n1(u, v)]),        // knitted: columns of stitches
  tile(128, (u, v) => .30 * Math.sin((u * 34 + v * 34) * tau) + .5 * n4(u, v), (u, v) => [.26 + .26 * n4(u, v) + .22 * n1(u, v) + .10 * Math.sin((u * 34 + v * 34) * tau), n3(u, v)]),        // denim: slanting ribs, uneven yarn
  tile(60, (u, v) => .55 * n4(u, v) + .9 * n5(u, v) + .8 * n6(u, v), (u, v) => [.10 + .42 * n4(u, v) + .30 * n5(u, v) + .18 * n6(u, v), n5(u + .37, v + .2)]),        // strands of hair, along v
  tile(420, (u, v) => { const w = .10 * Math.sin(u * tau) + .06 * Math.sin((u * 2 + v) * tau), a = 1 - Math.abs(2 * n7(u + .1 * n9(u, v), v + w) - 1), b = 1 - Math.abs(2 * n8(u, v + w * 1.4) - 1); return 11 * a * a + 5.5 * b * b; }, (u, v, h) => [clamp(h / 16.5), n9(u, v)]),        // folds: across the limb, a little slanting
];

export function picture(T) {
  const L = LAYERS.length, d = new Uint8Array(N * N * 4 * L); let k = 0; for (const f of LAYERS) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = f((i + .5) / N, (j + .5) / N); for (let c = 0; c < 4; c++) d[k++] = Math.round(clamp(q[c]) * 255); }
  const t = new T.DataArrayTexture(d, N, N, L); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
