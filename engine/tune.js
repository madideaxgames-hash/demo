// What the knobs of the light and of the picture do (knobs.js). light.js says what the light is, this file changes it afterwards, separately for day, sunset and night; between them the knobs glide.
import * as T from '../vendor/three.module.js?v=aa56b5fa';
import { KNOBS, TIMES, clean } from './knobs.js?v=aa56b5fa';

// how much of day, sunset and night there is; e: height of the sun (light.js)
const sm = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const share = e => { const day = sm(.10, .40, e), night = sm(0, -.16, e); return [day, 1 - day - night, night]; };

const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
// a tint keeps the brightness as far as it can, and it is gentler than the colour itself: what is chosen is a mood and not a coat of paint; k: -100 cold, 100 warm
const tint = x => { const c = [x >> 16 & 255, x >> 8 & 255, x & 255].map(v => (v / 255) ** 1.4), l = Math.max(lum(...c), .25); return c.map(v => v / l); }, soft = x => tint(x).map(v => .32 * v + .68);
const warmth = k => { k /= 100; const c = k > 0 ? [1 + .55 * k, 1, 1 - .72 * k] : [1 + .38 * k, 1 + .14 * k, 1 - .35 * k], l = lum(...c); return c.map(v => v / l); };

export function makeTune(u, look) {
  let set = {}, on = false, at = 0, no = 0; const V = () => new T.Vector3(1, 1, 1), moon = u.uMoonDir.value.clone(), Y = new T.Vector3(0, 1, 0), side = V(), one = V(), GLOW = u.uWinGlow.value.clone(), AMB = u.uAmb.value.clone(), LIT = u.uLit.value; let W = [1, 0, 0], rooms = 1; const hue = V();
  Object.assign(look, { tint: V(), shade: V(), light: V(), lift: 0, vig: .22, base: 1 });
  const num = k => W.reduce((a, w, i) => a + (w ? w * (set[TIMES[i]]?.[k] ?? KNOBS[k][2]) : 0), 0), part = k => num(k) / 100, mix = (k, f) => { one.set(0, 0, 0); W.forEach((w, i) => { if (!w) return; const x = set[TIMES[i]]?.[k]; const c = x === undefined || x === KNOBS[k][2] ? [1, 1, 1] : f(x); one.x += w * c[0]; one.y += w * c[1]; one.z += w * c[2]; }); return one; };
  const colour = k => mix(k, tint), heat = k => mix(k, warmth);
  // everything is turned round the same axis, so that the light still comes from where the sun stands in the sky
  const turn = (d, low) => { const a = num('sunTurn') * Math.PI / 180, b = num('sunRise') * Math.PI / 180; if (a) d.applyAxisAngle(Y, a); if (b) { const h = Math.hypot(d.x, d.z), e = Math.min(Math.max(Math.atan2(d.y, h) + b, low), 1.52); if (h > 1e-4) { const c = Math.cos(e) / h; d.set(d.x * c, Math.sin(e), d.z * c); } } return d; };
  const deep = (c, k) => { const l = lum(c.x, c.y, c.z); return c.set(Math.max(l + (c.x - l) * k, 0), Math.max(l + (c.y - l) * k, 0), Math.max(l + (c.z - l) * k, 0)); };
  // e: height of the sun that setTime() has just used; what light.js sets anew every time is multiplied, the rest starts from its usual value
  function apply(e = at) {
    at = e; look.base = look.exposure; if (!on) return; W = share(e); const n = u.uSunCol.value, z = u.uZenith.value, h = u.uHorizon.value, a = u.uAway.value;
    n.multiplyScalar(part('sun')).multiply(heat('sunWarm')).multiply(colour('sunTint')); turn(u.uMoonDir.value.copy(moon), .05); if (u.uDisc.value) turn(u.uSunDir.value, .035).normalize(); else u.uSunDir.value.copy(u.uMoonDir.value); const real = u.uSunAt.value; if (W[2] < 1) turn(real, real.y > 0 ? .02 : -1.5);
    const p = part('sky'), d = part('skyDeep'); z.multiplyScalar(p).multiply(colour('skyTop')); side.copy(colour('skyLow')); for (const c of [h, a]) c.multiplyScalar(p).multiply(side); for (const c of [u.uVoid.value, u.uBounce.value]) c.multiplyScalar(p); if (d !== 1) for (const c of [z, h, a]) deep(c, d); u.uGlow.value.multiplyScalar(part('skyGlow')); const c = part('clouds'); u.uCover.value = c; u.uClouds.value = Math.min(u.uClouds.value * c, .95);
    const m = part('ambient'), g = part('haze'); u.uAmb.value.set(AMB.x * m, AMB.y * m, AMB.z); u.uFog.value *= g; u.uHaze.value /= Math.max(g, .02);
    u.uLamp.value.setScalar(part('lamps')).multiply(heat('lampsWarm')).multiply(colour('lampsTint')); rooms = part('windows'); hue.copy(heat('windowsWarm')).multiply(colour('windowsTint')); u.uWinGlow.value.copy(GLOW).multiplyScalar(rooms).multiply(hue); u.uLit.value = LIT * part('windowsLit'); u.uOwn.value.setScalar(part('own')).multiply(heat('ownWarm'));
    look.exposure *= 2 ** part('exposure'); look.contrast = Math.min(Math.max(look.contrast + .6 * part('contrast'), -.6), 1); look.saturation *= part('colour'); look.bloom *= part('bloom'); look.sharp *= part('sharp'); look.ao *= part('corners'); look.vig = .22 * part('edge'); look.lift = .30 * part('lift');
    look.tint.copy(heat('warm')).lerp(side.set(1, 1, 1), .45); const q = part('green'); if (q) look.tint.multiply(side.set(1 - .10 * q, 1 + .10 * q, 1 - .12 * q)); look.shade.copy(mix('shade', soft)); look.light.copy(mix('light', soft)); }
  // back to the usual numbers, before setTime() is called again
  const rest = () => { rooms = 1; hue.set(1, 1, 1); u.uMoonDir.value.copy(moon); u.uCover.value = 1; u.uAmb.value.copy(AMB); u.uLamp.value.set(1, 1, 1); u.uOwn.value.set(1, 1, 1); u.uWinGlow.value.copy(GLOW); u.uLit.value = LIT; look.tint.set(1, 1, 1); look.shade.set(1, 1, 1); look.light.set(1, 1, 1); look.lift = 0; look.vig = .22; };
  return { apply, touch() { no++; }, get no() { return no; }, get set() { return set; }, get share() { return share(at); }, get rooms() { return rooms; }, hue,
    // new settings; the caller then calls setTime() anew (core.js)
    take(s) { set = clean(s); on = TIMES.some(t => set[t]); rest(); no++; } };
}
