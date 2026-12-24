// The finish of the flats: which floor, walls and cloth are drawn, in the open storey (cut.js) and inside (room.js). One choice for all flats, kept in the page address.
// Nothing is downloaded: the patterns are formulas. A new choice comes in a third of a second: the floor dissolves, the colours flow over; the light that floor and walls give back changes with them (room.js).
import * as T from '../../vendor/three.module.js?v=aa56b5fa';
import { CHAIRS, CURTAINS, FIRST, FLOORS, LISTS, NAMES, PARTS, PATTERNS, SOFA, WALLS, known } from './choices.js?v=aa56b5fa';

const v = x => ({ value: x }), V = (a = [0, 0, 0]) => new T.Vector3(...a), KINDS = Object.keys(PATTERNS), V4 = () => new T.Vector4();
// uFp, uFa, uFb: pattern and two tones of the floor, now and before; uFk: how far the new one is there; uFm: its mean colour; uWc: the walls; uCloth: sofa, chairs, curtains (w: 0 as designed)
export const FINISH = { uFp: v(new T.Vector2()), uFk: v(1), uFa: v([V(), V()]), uFb: v([V(), V()]), uFm: v(V()), uWc: v(V()), uCloth: v([V4(), V4(), V4()]), uFirst: v(new T.Vector2(1, 1)) };

// needs SURFACE of furniture/look.js (timber, stone) before it
export const FINISH_GLSL = `uniform vec2 uFp; uniform float uFk; uniform vec3 uFa[2], uFb[2], uWc; uniform vec4 uCloth[3]; uniform vec2 uFirst;      // uFirst: 1 while floor and walls are as designed (the colours of the panel, engine/paint.js, are only for these)
// a joint, w metres to each side: thinner than a pixel it becomes paler, not wider
float joint(float d, float w, float px){ float a=max(px*.7,w); return (1.-smoothstep(0.,a*1.5,d))*min(w*1.6/a,1.); }
// a board: l place along and across it, metres; id: which one; d: how far its edge is
vec3 board(vec2 l, float id, float d, vec3 a, vec3 b, float px, inout float h, inout float r){ float s=0.; vec3 c=mix(a,b,id); c=timber(dot(c,vec3(.33))<.17?1:0,l,c*1.10,id*91.,px,h,r,s); float j=joint(d,.0009,px); h-=j*.0006*(1.-smoothstep(.001,.004,px)); return c*(1.-.62*j)*(1.-.10*(1.-smoothstep(0.,.006+px,d))); }
// the floor at q, metres of the flat; px: size of a pixel there; m: roughness, shine; h: height for the normal
vec3 floorOf(vec2 q, float px, out vec2 m, out float h){ int i=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<uFk?0:1, k=int((i==0?uFp.x:uFp.y)+.5); vec3 a=uFa[i], b=uFb[i]; m=vec2(.34,.62); h=0.; float r=.4;
  if(k==0){ vec2 g=vec2(q.x/2.2,q.y/.19); float row=floor(g.y); g.x+=h1(vec2(row,3.))*7.; float id=h1(vec2(floor(g.x),row)); vec2 j=.5-abs(fract(g)-.5); return board(q,id,min(j.x*2.2,j.y*.19),a,b,px,h,r); }
  if(k==1){ const float W=.11, L=6.; vec2 p=vec2(q.x+q.y,q.y-q.x)*(.70710678/W), c=floor(p), l; float id; bool lie=mod(c.x-c.y,2.*L)<L;        // each board lies against the side of the next one
    if(lie){ float x=p.x-c.y; id=h1(vec2(floor(x/(2.*L)),c.y)); l=vec2(mod(x,2.*L),p.y-c.y); } else { float y=p.y-c.x-1.; id=h1(vec2(floor(y/(2.*L))+57.,c.x+31.)); l=vec2(mod(y,2.*L),p.x-c.x); }
    vec2 j=min(l,vec2(L,1.)-l); return board(l*W+id*vec2(7.,3.),id,min(j.x,j.y)*W,a,b,px,h,r)*(lie?1.05:.95); }
  if(k==2){ const float B=.52, W=.11; float col=floor(q.x/B), x=fract(q.x/B)*B; bool up=mod(col,2.)<.5; float y=q.y+(up?x:B-x), n=floor(y/(W*1.41421)), t=fract(y/(W*1.41421)), id=h1(vec2(n,col*3.7+1.)); float e=min(min(x,B-x),min(t,1.-t)*W); return board(vec2((up?x:B-x)*1.41421+n*.3,t*W)+id*vec2(7.,3.),id,e,a,b,px,h,r)*(up?1.05:.95); }
  if(k==3){ vec2 g=q/vec2(1.2,.6); g.x+=.5*mod(floor(g.y),2.); vec2 c=floor(g), j=.5-abs(fract(g)-.5); float id=h1(c), n=fbm3(q*1.7+id*40.), f=fbm3(q*9.+id*20.); m=vec2(.26,.72); float e=joint(min(j.x*1.2,j.y*.6),.0013,px); h=-e*.0008; return mix(a*(.94+.08*id)*(.86+.20*n+.10*f),b,e); }
  vec2 g=q/1.2, c=floor(g), j=.5-abs(fract(g)-.5), p=(g-c)*1.2; float w1=h1(c+3.); if(w1>.5) p=1.2-p; p+=w1*vec2(23.,41.); m=vec2(.10,.95);        // slabs of one block, some of them turned round
  // long veins that run aslant and part, thin ones across them, clouds between
  vec2 y=vec2(p.x*.83+p.y*.56,p.y*.83-p.x*.56); float w=fbm3(p*.8)*1.5+fbm3(p*2.7+3.)*.42+fbm3(p*9.)*.07, u=abs(fract(y.y*.75+w)-.5)*2., s=fbm3(p*1.1+9.), t=abs(fract(y.x*.9+y.y*.35+fbm3(p*1.7+20.)*1.3+fbm3(p*7.)*.12)-.5)*2.;
  float e=px*1.6, k0=.012+.05*s*s, z=(1.-smoothstep(k0,k0*2.2+e,u))*smoothstep(.22,.55,s)*min(k0*2./(e+.001),1.)+.30*(1.-smoothstep(0.,.30,u))*s, f=(1.-smoothstep(.006,.016+e,t))*smoothstep(.62,.38,s)*.55*min(.016/(e+.001),1.);
  return mix(a*(.92+.15*fbm3(p*2.3+4.)),b,clamp(z*.85+f,0.,1.))*(1.-.30*joint(min(j.x,j.y)*1.2,.0008,px)); }
// cloth: w which one (1 sofa, 2 chairs, 3 curtains), base: how light the model was painted there
float clothFree(int w){ return w<1||w>3?1.:1.-uCloth[w-1].w; }
vec3 dress(int w, vec3 c, float base){ if(w<1||w>3) return c; vec4 n=uCloth[w-1]; return n.w<.004?c:mix(c,n.rgb*min(dot(c,vec3(.3,.6,.1))/max(base,.004),1.6),n.w); }
`;

const mean = ([a, b], kind) => a.map((x, i) => kind === 'wood' ? (x + b[i]) * .46 : kind === 'stone' ? x * .97 : x * .9 + b[i] * .1);
const now = { ...FIRST }, later = [], goal = { m: V(), c: [null, null, null], w: V() }, F = FINISH; let busy = true;
function aim(snap) {
  const [p, c] = now.floor.split('-'), kind = PATTERNS[p], t = FLOORS[kind][c], at = KINDS.indexOf(p), [a, a0] = F.uFa.value, [b, b0] = F.uFb.value;
  if (snap || F.uFp.value.x !== at || a.distanceToSquared(V(t[0])) > 1e-9 || b.distanceToSquared(V(t[1])) > 1e-9) { a0.copy(a); b0.copy(b); F.uFp.value.y = F.uFp.value.x; a.set(...t[0]); b.set(...t[1]); F.uFp.value.x = at; F.uFk.value = 0; }
  goal.m.set(...mean(t, kind)); goal.w.set(...WALLS[now.walls]); F.uFirst.value.set(+(now.floor === FIRST.floor), +(now.walls === FIRST.walls)); goal.c = [SOFA[now.sofa], CHAIRS[now.chairs], CURTAINS[now.curtains]]; busy = true; if (snap) step(9);
}
// true while something still changes
function step(dt) {
  if (!busy) return false; const k = dt > 1 ? 1 : 1 - Math.exp(-dt * 9); F.uFk.value = Math.min(F.uFk.value + dt / .35, 1); let far = 1 - F.uFk.value;
  for (const [u, g] of [[F.uFm, goal.m], [F.uWc, goal.w]]) { u.value.lerp(g, k); far += u.value.distanceTo(g); }
  F.uCloth.value.forEach((q, i) => { const g = goal.c[i]; if (!g) { q.w = q.w < .004 ? 0 : q.w * (1 - k); far += q.w; return; } if (q.w === 0) q.set(...g, 0); q.x += (g[0] - q.x) * k; q.y += (g[1] - q.y) * k; q.z += (g[2] - q.z) * k; q.w += (1 - q.w) * k; far += 1 - q.w + Math.abs(g[0] - q.x) + Math.abs(g[1] - q.y) + Math.abs(g[2] - q.z); });
  if (far < .002) { busy = false; F.uFm.value.copy(goal.m); F.uWc.value.copy(goal.w); F.uCloth.value.forEach((q, i) => { if (goal.c[i]) q.set(...goal.c[i], 1); else q.w = 0; }); } return true;
}
function link() { const u = new URL(location.href), was = u.href; for (const p of PARTS) if (now[p] === FIRST[p]) u.searchParams.delete(p); else u.searchParams.set(p, now[p]); if (u.href !== was) history.replaceState(null, '', u); }
const tell = p => { for (const f of later) f(p, now[p]); };

// ------------------------------------------------------------------ small pictures of the choices, drawn by code
const srgb = x => Math.round(255 * Math.min(Math.max(x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055, 0), 1)), css = (c, k = 1) => `rgb(${c.map(x => srgb(x * k)).join(',')})`, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const seeded = n => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
// a picture w x h (css pixels, drawn twice as fine) of one option; pattern: shows the pattern of a floor in this colour
export function preview(part, id, w = 96, h = 64, canvas = document.createElement('canvas')) {
  const q = 2, g = canvas.getContext('2d'), R = seeded(7 + id.length * 131); canvas.width = w * q; canvas.height = h * q; g.scale(q, q); g.save();
  if (part === 'floor') {
    const [p, c] = id.split('-'), kind = PATTERNS[p], [a, b] = FLOORS[kind][c];
    const plank = (x, y, l, d, ang) => { g.save(); g.translate(x, y); g.rotate(ang); const t = mix(a, b, R()); g.fillStyle = css(t, 1.05); g.fillRect(0, 0, l, d); for (let i = 0; i < 5; i++) { g.strokeStyle = css(t, .72 + .5 * R()); g.globalAlpha = .28; g.lineWidth = .5; const y0 = R() * d; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(l * .3, y0 + (R() - .5) * 2, l * .7, y0 + (R() - .5) * 2, l, y0); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = css(a, .38); g.lineWidth = .6; g.strokeRect(0, 0, l, d); g.restore(); };
    if (p === 'planks') for (let y = 0, r = 0; y < h; y += 11, r++) for (let x = -R() * 60; x < w; x += 70) plank(x, y, 70, 11, 0);
    else if (p === 'herringbone') { const L = 34, D = 8.5, s = Math.SQRT1_2; for (let i = -9; i < 16; i++) for (let j = -7; j < 12; j++) { const x = (i * D + j * L) * s * 1 - 20, y = (i * D - j * L) * s + 30; plank(x + D * s, y - 0, L, D, -Math.PI / 4); plank(x + D * s + (L - D) * s, y - (L - D) * s - 0, L, D, Math.PI / 4); } }
    else if (p === 'chevron') { const B = 24, D = 9; for (let c0 = 0; c0 * B < w + B; c0++) for (let n = -5; n * D * 1.42 < h + 30; n++) { const up = c0 % 2 === 0, x = c0 * B, y = n * D * 1.42; g.beginPath(); const y0 = up ? y : y - B, y1 = up ? y - B : y; g.moveTo(x, y0); g.lineTo(x + B, y1); g.lineTo(x + B, y1 + D * 1.42); g.lineTo(x, y0 + D * 1.42); g.closePath(); g.fillStyle = css(mix(a, b, R()), up ? 1.1 : .96); g.fill(); g.strokeStyle = css(a, .4); g.lineWidth = .6; g.stroke(); } }
    else if (p === 'tile') for (let j = 0; j * 30 < h; j++) for (let i = -1; i * 60 < w; i++) { g.fillStyle = css(a, .93 + .12 * R()); g.fillRect(i * 60 + (j % 2) * 30, j * 30, 60, 30); g.strokeStyle = css(b); g.lineWidth = 1; g.strokeRect(i * 60 + (j % 2) * 30, j * 30, 60, 30); }
    else { g.fillStyle = css(a); g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { let x = R() * w * 1.4 - w * .4, y = -4; g.strokeStyle = css(mix(a, b, .5 + .4 * R())); g.globalAlpha = .35 + .5 * R(); g.lineWidth = .4 + 1.6 * R() * R(); g.beginPath(); g.moveTo(x, y); while (y < h + 4) { x += 3 + 7 * R(); y += 3 + 8 * R(); g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  } else if (part === 'walls') { const c = WALLS[id], l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, css(c, 1.12)); l.addColorStop(1, css(c, .84)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = css([.78, .765, .73]); g.fillRect(0, h - 8, w, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 8.8, w, .8);
  } else {
    const c = LISTS[part][id] ?? { sofa: [.70, .62, .51], chairs: [.40, .13, .05], curtains: [.77, .70, .60] }[part];
    if (part === 'curtains') { const n = 9; for (let i = 0; i < n * 8; i++) { const t = i / 8 * Math.PI * 2; g.fillStyle = css(c, .80 + .30 * Math.sin(t) + .08 * Math.sin(t * .37)); g.fillRect(i * w / (n * 8), 0, w / (n * 8) + .6, h); } }
    else { const l = g.createLinearGradient(0, 0, w * .4, h); l.addColorStop(0, css(c, 1.12)); l.addColorStop(1, css(c, .78)); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let k = 0; k < w * h / 5; k++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.075)'; const x = R() * w, y = R() * h; if (k & 1) g.fillRect(x, y, 5, .5); else g.fillRect(x, y, .5, 5); }
      if (id === 'design') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.arc(w / 2, h / 2, 9, 0, 7); g.moveTo(w / 2 - 4, h / 2); g.lineTo(w / 2 - 1, h / 2 + 3); g.lineTo(w / 2 + 4.5, h / 2 - 3.5); g.stroke(); } }
  }
  g.restore(); return canvas;
}

const option = (part, id, name = NAMES[id]) => ({ id, name, preview: (w, h, canvas) => preview(part, id, w, h, canvas) });
// for the panel of the page: [{ part, name, groups?, options: [{ id, name: { en, ru, kk }, preview(w, h) -> canvas }] }]; a floor comes in groups, one for each pattern
export const list = PARTS.map(part => part === 'floor'
  ? { part, name: NAMES.floor, groups: KINDS.map(p => ({ id: p, name: NAMES[p], preview: (w, h, c) => preview('floor', `${p}-${Object.keys(FLOORS[PATTERNS[p]])[p === 'marble' || p === 'tile' ? 0 : 1]}`, w, h, c), options: Object.keys(FLOORS[PATTERNS[p]]).map(c => option('floor', `${p}-${c}`, NAMES[c])) })), get options() { return this.groups.flatMap(g => g.options); } }
  : { part, name: NAMES[part], options: Object.keys(LISTS[part]).map(id => option(part, id)) });

export const finish = {
  list, names: NAMES, preview, step, first: { ...FIRST }, get all() { return { ...now }; }, get plain() { return PARTS.every(p => now[p] === FIRST[p]); }, get busy() { return busy; },
  get: part => part ? now[part] : { ...now }, onPick(f) { later.push(f); return () => later.splice(later.indexOf(f), 1); },
  // false when there is no such choice
  set(part, id) { if (!known(part, id)) return false; if (now[part] !== id) { now[part] = id; aim(); link(); tell(part); } return true; },
  reset() { for (const p of PARTS) now[p] = FIRST[p]; aim(); link(); for (const p of PARTS) tell(p); },
};
{ const Q = new URLSearchParams(location.search); for (const p of PARTS) if (known(p, Q.get(p))) now[p] = Q.get(p); aim(true); }
