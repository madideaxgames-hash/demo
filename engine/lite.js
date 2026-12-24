// Tablets and phones: the same city and the same light, drawn cheaper. ?q=lite and ?q=full choose by hand.
import * as T from '../vendor/three.module.js?v=aa56b5fa';
import { NOISE } from './glsl.js?v=aa56b5fa';

export function isLite(r) {
  const q = new URLSearchParams(location.search).get('q'); if (q) return q === 'lite';
  const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
  if (navigator.maxTouchPoints > 0 && /adreno|mali|powervr|apple|xclipse|immortalis|maleoon|videocore/i.test(n)) return true;
  // Some browsers hide the name of the card (Brave says only "Brave", Firefox with its strict protection "Mozilla"): a tablet or a phone is known by the name of its system (not by its pointer: a tablet with a pen says it has a fine one), a computer by how quickly its card draws
  if (!NAMED.test(n)) return /android|iphone|ipad|mobile/i.test(navigator.userAgent) || slow(g) > 2.4;
  // the graphics built into a processor (and a computer without any): the full city would have to be drawn with half the points there. Not the cards of their own, Intel Arc A and B with a number and Radeon RX or Pro
  return /intel/i.test(n) && !/arc\W.*\b[ab]\d{3}/i.test(n) || /radeon/i.test(n) && !/radeon.*\b(rx|pro|vii|r[579]|hd)\b/i.test(n) || /swiftshader|llvmpipe|basic render/i.test(n);
}

const NAMED = /nvidia|geforce|quadro|rtx|gtx|nouveau|amd|ati\b|radeon|intel|adreno|mali|powervr|apple|xclipse|immortalis|maleoon|videocore|swiftshader|llvmpipe|basic render/i;
// milliseconds for a fixed piece of work, the best of a few tries (a sleeping card needs a moment to wake up). The graphics built into an Intel Core Ultra: 3.2 awake, 10 asleep; an RTX 5080 of a laptop: 0.4, so a GTX 1650 should need about 2
export function slow(g) {
  const sh = (k, s) => { const x = g.createShader(k); g.shaderSource(x, '#version 300 es\nprecision highp float; ' + s); g.compileShader(x); return x; }, p = g.createProgram(), a = sh(g.VERTEX_SHADER, 'void main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }'), b = sh(g.FRAGMENT_SHADER, 'out vec4 o; void main(){ vec4 q=gl_FragCoord.xyxy*vec4(.013,.017,.019,.023); for(int i=0;i<160;i++) q=fract(q.yzwx*1.37+q*q.wxyz+.31); o=q; }');
  g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); const t = g.createTexture(), f = g.createFramebuffer(), px = new Uint8Array(4), N = 1024, was = g.getParameter(g.VIEWPORT); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, N, N); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, N, N); g.useProgram(p);
  let best = 1e3; for (let i = 0, all = performance.now(); i < 8 && performance.now() - all < 150; i++) { const q = performance.now(); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (i) best = Math.min(best, performance.now() - q); }
  g.useProgram(null); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, null); g.viewport(...was); g.deleteFramebuffer(f); g.deleteTexture(t); g.deleteProgram(p); g.deleteShader(a); g.deleteShader(b); return best;
}

// While the city is being built the loading screen must stay alive: after each 25 ms of work the card is let finish and the browser draws
let since = performance.now(); const alive = !new URLSearchParams(location.search).has('cold');
export function breath(r) {
  if (!alive || document.hidden || performance.now() - since < 25) return; const gl = r.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), q = performance.now(); gl.flush();
  return new Promise(ok => { const look = () => { if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() - q > 1500) { gl.deleteSync(f); since = performance.now(); ok(); } else setTimeout(look, 4); }; setTimeout(look, 0); });
}

const VS = `precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
// the lattice of vn() and cell(), 256 x 256 cells; the sums of octaves of fbm() and fbm3(), 64 x 64 cells, without seams
const FS = `precision highp float; precision highp int; in vec2 vUv; out vec4 o; uniform int uWhat; ${NOISE}
float wrap(vec2 p, float n, float s){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,n)+s,b=vec2(mod(i.x+1.,n),mod(i.y+1.,n))+s; return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y); }
float sum(vec2 p, int n, float s){ float q=0.,a=.5,m=64.; for(int k=0;k<n;k++){ q+=a*wrap(p*m,m,s+float(k)*131.); m*=2.; a*=.5; } return q; }
void main(){ if(uWhat==0){ vec2 c=floor(gl_FragCoord.xy); o=vec4(h1(c),h1(c+311.),h1(c+719.),h1(c+1213.)); } else o=vec4(sum(vUv,5,17.),sum(vUv,3,977.),0.,1.); }`;

export function bakeNoise(r, u) {
  const tri = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), cam = new T.Camera(), s = new T.Scene();
  const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uWhat: { value: 0 } }, depthTest: false, depthWrite: false }), q = new T.Mesh(tri, m); q.frustumCulled = false; s.add(q);
  const rt = (n, o) => new T.WebGLRenderTarget(n, n, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false, ...o });
  const a = rt(256, { type: T.HalfFloatType }), b = rt(1024, { type: T.HalfFloatType, format: T.RGFormat, generateMipmaps: true, minFilter: T.LinearMipmapNearestFilter });
  [a, b].forEach((t, i) => { m.uniforms.uWhat.value = i; r.setRenderTarget(t); r.render(s, cam); }); r.setRenderTarget(null); u.uNoise.value = a.texture; u.uFbm.value = b.texture; m.dispose(); tri.dispose();
}

// a module of a house in four parts by its materials, so that the plain walls get a short program
const PART = k => k === 3 ? 1 : k === 4 || k === 6 ? 2 : [0, 1, 2, 8, 12, 13, 15].includes(k) ? 0 : 3;
export function parts(g) {
  const I = g.index.array, N = g.attributes.aN, out = [[], [], [], []]; for (let i = 0; i < I.length; i += 3) out[PART(N.getW(I[i]))].push(I[i], I[i + 1], I[i + 2]);
  return out.map(l => { if (!l.length) return null; const h = new T.InstancedBufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) h.setAttribute(k, a); h.setIndex(new T.BufferAttribute(new I.constructor(l), 1)); h.instanceCount = g.instanceCount; return h; });
}
