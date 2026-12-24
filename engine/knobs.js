// The knobs of the light and of the picture: their names, limits and the text for the address. What they do: tune.js; the panel that turns them: tune.html.
// Settings: { day: { sun: 130, ... }, dusk: { ... }, night: { ... } }, only what differs from the usual. No settings: exactly the picture of light.js.
// The colours of the things (asphalt, facade, trees) hold for all hours and stand beside them: { things: { ... } }, things.js.
// They come from projects/<project>/look.json (what every visitor sees) or from the address, ?look=... : a link to a variant.
import { cleanThings, packThings, wordOf } from './things.js?v=8f9bd671';
export const TIMES = ['day', 'dusk', 'night'];
// name: [two letters for the address, lowest, usual, highest, kind]; the letters never change: old links must go on working. Kinds: '%' times, '±' from -100 to 100, '°' degrees, '#' a tint (white: none)
export const KNOBS = {
  sun: ['su', 0, 100, 300, '%'], sunWarm: ['sw', -100, 0, 100, '±'], sunTint: ['sc', 0, 0xffffff, 0xffffff, '#'], sunTurn: ['sd', -180, 0, 180, '°'], sunRise: ['sh', -40, 0, 40, '°'],
  sky: ['kp', 0, 100, 300, '%'], skyDeep: ['ks', 0, 100, 250, '%'], skyTop: ['kz', 0, 0xffffff, 0xffffff, '#'], skyLow: ['kh', 0, 0xffffff, 0xffffff, '#'], skyGlow: ['kg', 0, 100, 400, '%'], clouds: ['kc', 0, 100, 100, '%'],
  ambient: ['am', 0, 100, 250, '%'], haze: ['hz', 0, 100, 500, '%'],
  lamps: ['lp', 0, 100, 400, '%'], lampsWarm: ['lw', -100, 0, 100, '±'], lampsTint: ['lc', 0, 0xffffff, 0xffffff, '#'],
  windows: ['wp', 0, 100, 400, '%'], windowsWarm: ['ww', -100, 0, 100, '±'], windowsTint: ['wc', 0, 0xffffff, 0xffffff, '#'], windowsLit: ['wn', 0, 100, 230, '%'],
  own: ['op', 0, 100, 400, '%'], ownWarm: ['ow', -100, 0, 100, '±'],
  exposure: ['ex', -200, 0, 200, '±'], contrast: ['co', -100, 0, 100, '±'], colour: ['sa', 0, 100, 200, '%'], warm: ['tw', -100, 0, 100, '±'], green: ['tg', -100, 0, 100, '±'],
  shade: ['cs', 0, 0xffffff, 0xffffff, '#'], light: ['cl', 0, 0xffffff, 0xffffff, '#'], lift: ['li', 0, 0, 100, '±'], bloom: ['gl', 0, 100, 500, '%'], sharp: ['sp', 0, 100, 300, '%'], corners: ['ao', 0, 100, 150, '%'], edge: ['vg', 0, 100, 400, '%'],
};
export const SETS = [
  ['sun', ['sun', 'sunWarm', 'sunTint', 'sunTurn', 'sunRise']], ['sky', ['sky', 'skyDeep', 'skyTop', 'skyLow', 'skyGlow', 'clouds']], ['air', ['ambient', 'haze']],
  ['lights', ['lamps', 'lampsWarm', 'lampsTint', 'windows', 'windowsWarm', 'windowsTint', 'windowsLit', 'own', 'ownWarm']], ['picture', ['exposure', 'contrast', 'colour', 'warm', 'green', 'shade', 'light', 'lift', 'bloom', 'sharp', 'corners', 'edge']]];
export const usual = k => KNOBS[k][2];

// only known knobs, only numbers inside their limits, only what differs from the usual
export function clean(s) {
  const out = {}; for (const t of TIMES) { const q = {}; for (const k of Object.keys(KNOBS)) { const [, lo, at, hi] = KNOBS[k], x = s?.[t]?.[k]; if (typeof x !== 'number' || !isFinite(x)) continue; const v = Math.min(Math.max(Math.round(x), lo), hi); if (v !== at) q[k] = v; } if (Object.keys(q).length) out[t] = q; } const th = cleanThings(s?.things); if (th) out.things = th; return out; }
// a text for the address: d, e or n for the time, the two letters, the number; a tint as six hexadecimal digits
const LETTER = ['d', 'e', 'n'], BY = Object.fromEntries(Object.entries(KNOBS).map(([k, q]) => [q[0], k]));
export const pack = s => TIMES.flatMap((t, i) => Object.entries(clean(s)[t] ?? {}).map(([k, v]) => LETTER[i] + KNOBS[k][0] + (KNOBS[k][4] === '#' ? v.toString(16).padStart(6, '0') : v))).concat(packThings(s?.things)).join('~');
export function unpack(text) {
  const s = {}; for (const w of String(text ?? '').split('~')) { if (w[0] === 'o') { wordOf(w, s.things ??= {}); continue; } const m = /^([den])([a-z]{2})(.+)$/.exec(w), k = m && BY[m[2]]; if (!k) continue; const v = KNOBS[k][4] === '#' ? /^[0-9a-f]{6}$/.test(m[3]) ? parseInt(m[3], 16) : NaN : /^-?\d{1,3}$/.test(m[3]) ? +m[3] : NaN; (s[TIMES[LETTER.indexOf(m[1])]] ??= {})[k] = v; } return clean(s); }
