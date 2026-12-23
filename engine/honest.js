// The dark theme of Samsung's browser makes every picture of a page darker, to 70 %, and it does so with the pictures that go to the graphics card, too: the ground, the leaves and the baked light of the rooms came out too dark.
// honest(gl) measures that once and, only where it happens, puts the right numbers back after each upload. Returns how much of the light was left (1: nothing wrong).
export function honest(gl) {
  const T2 = gl.TEXTURE_2D, A = gl.TEXTURE_2D_ARRAY, tex = { [T2]: gl.TEXTURE_BINDING_2D, [A]: gl.TEXTURE_BINDING_2D_ARRAY }, FORM = { [gl.RED]: 1, [gl.RG]: 2, [gl.RGB]: 3, [gl.RGBA]: 4 };
  const read = (target, t, level, x, y, z, w, h) => {        // what really lies in the texture
    const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), f = gl.createFramebuffer(), a = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (target === T2) gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, level); else gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, level, z);
    const ok = gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (ok) gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was); if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack); gl.deleteFramebuffer(f); return ok ? a : null; };
  // all 256 greys through the same door
  const d = new ImageData(256, 2), was = gl.getParameter(gl.TEXTURE_BINDING_2D), t = gl.createTexture(); for (let i = 0; i < 512; i++) d.data.set([i & 255, i & 255, i & 255, 255], i * 4);
  gl.bindTexture(T2, t); gl.texImage2D(T2, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d); const g = read(T2, t, 0, 0, 0, 0, 256, 1); gl.bindTexture(T2, was); gl.deleteTexture(t); if (!g) return 1; const left = g[255 * 4] / 255; if (left > .97 || left < .2) return 1;
  const back = new Uint8Array(256); for (let i = 0; i < 256; i++) back[i] = Math.min(Math.round(i / left), 255);
  const picture = q => q && typeof q === 'object' && !ArrayBuffer.isView(q), SET = [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 1], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_PIXELS, 0]];
  function mend(target, level, x, y, z, w, h, format, type) {
    const n = FORM[format]; if (!n || type !== gl.UNSIGNED_BYTE || !tex[target]) return; const a = read(target, gl.getParameter(tex[target]), level, x, y, z, w, h); if (!a) return; const o = n === 4 ? a : new Uint8Array(w * h * n), c = Math.min(n, 3); for (let i = 0, k = 0; i < a.length; i += 4, k += n) for (let j = 0; j < c; j++) o[k + j] = back[a[i + j]];
    const keep = SET.map(([p]) => gl.getParameter(p)); for (const [p, v] of SET) gl.pixelStorei(p, v); if (target === T2) sub2.call(gl, T2, level, x, y, w, h, format, type, o); else sub3.call(gl, A, level, x, y, z, w, h, 1, format, type, o); SET.forEach(([p], i) => gl.pixelStorei(p, keep[i])); }
  const size = q => [q.naturalWidth || q.displayWidth || q.width, q.naturalHeight || q.displayHeight || q.height], im2 = gl.texImage2D, sub2 = gl.texSubImage2D, sub3 = gl.texSubImage3D;
  gl.texImage2D = function (...a) { im2.apply(gl, a); if (a.length === 6 && picture(a[5])) { const [w, h] = size(a[5]); mend(a[0], a[1], 0, 0, 0, w, h, a[3], a[4]); } };
  gl.texSubImage2D = function (...a) { sub2.apply(gl, a); if (a.length === 7 && picture(a[6])) { const [w, h] = size(a[6]); mend(a[0], a[1], a[2], a[3], 0, w, h, a[4], a[5]); } else if (a.length === 9 && picture(a[8])) mend(a[0], a[1], a[2], a[3], 0, a[4], a[5], a[6], a[7]); };
  gl.texSubImage3D = function (...a) { sub3.apply(gl, a); if (picture(a[10])) for (let z = 0; z < a[7]; z++) mend(a[0], a[1], a[2], a[3], a[4] + z, a[5], a[6], a[8], a[9]); };
  return left;
}
