// The studio's own street: two roads that cross with signals, every arm turns back in a loop, so the cars never leave. The same format as parts.street.roads.
import { T } from '../../engine/core.js?v=c5cd1f3d';
import { HEAD, LIGHT } from '../../engine/glsl.js?v=c5cd1f3d';

const L = 62, HALF = 3.4, LOOP = 9, STOP = 11;              // half length of an arm, middle of a lane from the middle of the road, radius of the loops, where the junction begins
const turn = ([x, z], k) => k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x];
const curve = (a, b, c, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]); });

export function track() {
  const lanes = [], appr = {}; // arm k: 0 east, 1 south, 2 west, 3 north; outward lane on the right side of the road seen from the middle
  for (let k = 0; k < 4; k++) { const cls = k % 2 ? 'secondary' : 'primary', v = k % 2 ? 40 : 50, r = (LOOP * LOOP + HALF * HALF) / (2 * HALF) * 0 + LOOP;
    const out = [[STOP, HALF], [L, HALF]], back = [[L, -HALF], [STOP, -HALF]], cx = L + Math.sqrt(4 * r * r - (r + HALF) ** 2), loop = []; const a1 = Math.asin((r + HALF) / (2 * r));
    // a drop: a little to the right, then round to the left, back into the road
    for (let i = 0; i <= 6; i++) { const t = i / 6 * (Math.PI / 2 - a1); loop.push([L + r * Math.sin(t), HALF + r - r * Math.cos(t)]); } const big = Math.PI + 2 * (Math.PI / 2 - a1); for (let i = 1; i < 24; i++) { const t = Math.PI / 2 + (Math.PI / 2 - a1) - i / 24 * big; loop.push([cx + r * Math.cos(t), r * Math.sin(t)]); } for (let i = 6; i >= 0; i--) { const t = i / 6 * (Math.PI / 2 - a1); loop.push([L + r * Math.sin(t), -(HALF + r - r * Math.cos(t))]); }
    const at = q => q.map(p => turn(p, k)); lanes.push({ id: 10 + k, cls, v, j: -1, next: [20 + k], p: at(out) }, { id: 20 + k, cls, v: 20, j: -1, next: [30 + k], p: at(loop) }, { id: 30 + k, cls, v, j: -1, next: [0, 1, 2, 3].filter(q => q !== k).map(q => 100 + k * 10 + q), p: at(back) }); appr['e' + k] = [30 + k];
    for (let q = 0; q < 4; q++) if (q !== k) { const a = turn([STOP, -HALF], k), b = turn([STOP, HALF], q), s = (q - k + 4) % 4; lanes.push({ id: 100 + k * 10 + q, cls, v: 40, j: 1, next: [10 + q], p: s === 2 ? [a, b] : curve(a, k % 2 ? [a[0], b[1]] : [b[0], a[1]], b) }); } }
  const parking = [-44, -36.5, -29, 27, 34.5, 42].map(x => [x, 8.2, 0]); const lights = []; for (let k = 0; k < 4; k++) for (const s of [16, 40]) { const p = turn([s, k % 2 ? 7.5 : -7.5], k); lights.push({ p: [p[0], 7.5, p[1]], r: 20, c: [30, 20, 11], cone: 1, glow: .7 }); }
  return { lanes, junctions: [{ id: 1, p: [0, 0], signal: true, groups: [['e0', 'e2'], ['e1', 'e3']], appr }], signal: { green_s: 12, amber_s: 3, all_red_s: 3 }, walks: [], parking, lights, draw };
}

// asphalt with lines, drawn by a formula
function draw(core) {
  const g = new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, .004, 0); core.add(g, core.mk(HEAD + 'in vec3 position; out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', HEAD + LIGHT + `in vec3 vP; out vec4 o; void main(){ vec2 p=vP.xz, a=abs(p); float px=max(length(dFdx(vP)),length(dFdy(vP)));
    float cx=${(L + Math.sqrt(4 * LOOP * LOOP - (LOOP + HALF) ** 2)).toFixed(3)}; vec2 q=a.x>a.y?a:a.yx; float d=min(q.y-7.,max(length(q-vec2(cx,0.))-${LOOP + 4}.,-(length(q-vec2(cx,0.))-${LOOP - 4}.))); if(q.x>${L}.+6.) d=max(length(q-vec2(cx,0.))-${LOOP + 4}.,-(length(q-vec2(cx,0.))-${LOOP - 4}.)); if(d>0.) discard;
    vec3 c=vec3(.062,.062,.065)*(.86+.28*fbm(p*.8))*(1.+.25*(vn(p*42.)-.5)*(1.-smoothstep(.004,.02,px))); float w=px*.7+.002, l=0.; if(q.x>${STOP}.&&q.x<${L}.) l=max(l,smoothstep(.07+w,.07-w,abs(q.y))*step(.4,fract(q.x/6.))); if(abs(q.x-${STOP}.)<.22) l=max(l,step(q.y,6.4)*step(0.,(a.x>a.y?-p.y*sign(p.x):p.x*sign(p.y)))); l=max(l,smoothstep(.06+w,.06-w,abs(q.y-6.6))*step(${STOP}.,q.x)*step(q.x,${L}.)); c=mix(c,vec3(.62),l*.85);
    float film=uWet*.8, pud=uWet*smoothstep(.56,.62,fbm(p*.16+3.)); gSnow=mix(.25,.8,smoothstep(5.,7.,q.y)); vec3 x=lit(vP,Surf(c,vec3(0.,1.,0.),.88,.25,1.,0.,vec3(0.))); if(uWet>.01) x=wetMirror(x,vP,pud,film,px); o=vec4(x,1.); }`), core.main);
}
