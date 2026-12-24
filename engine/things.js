// The things whose looks can be changed in the panel (tune.html): their names, the letters for the address, their usual mean colour and which knobs they have.
// Settings: { things: { asphalt: { colour: 0x3a3a3c, bright: 120, ... }, ... } }, only what differs from the usual. They hold for every hour of the day. What they do in a shader: paint.js.
// A new thing: one more line at the end of its group (the letters never change, the order may), THING(T_NAME) and DYE(colour) in its shader, its name in app/words_tune.js, its usual colour from test/colours.js
// name: [two letters, usual colour, knobs]. The usual colour is the mean of what the shader paints (sRGB), so that a colour that is chosen comes out as chosen, with the pattern on it
export const THINGS = {
  band: ['ba', 0xeae7e1, 'cbswpzgm'], wall: ['wa', 0xc7c4bd, 'cbswpzgm'], soffit: ['so', 0x997c5f, 'cbswpzgm'], fin: ['fi', 0x9a7f5f, 'cbswpgm'], frame: ['fr', 0x3e3b3a, 'cbgm'], deck: ['de', 0xbbb5ab, 'cbswpzgm'], glass: ['gs', 0x9fb4c0, 'cbwm'], rail: ['ra', 0x9fb4c0, 'cbwm'],
  yard: ['ya', 0xbab3a9, 'cbswpzgm'], boards: ['bo', 0x8f745b, 'cbswpzgm'], planter: ['pl', 0xbcb6ac, 'cbswpzgm'], pool: ['po', 0x507f95, 'cbsw'], play: ['co', 0x674e40, 'cbswpgm'],
  asphalt: ['as', 0x555555, 'cbswpzgm'], line: ['li', 0xa5a5a2, 'cbwgm'], kerb: ['ke', 0x848482, 'cbswpgm'], paving: ['pa', 0xa6a39d, 'cbswpzgm'], sett: ['se', 0x5c5c5a, 'cbswpzgm'], cycle: ['cy', 0x754537, 'cbswpgm'], gravel: ['gr', 0xa19584, 'cbswpz'], prop: ['pr', 0x5f5145, 'cbswpgm'],
  house: ['hw', 0xc1b7ad, 'cbswpzgm'], roof: ['hr', 0x6e6759, 'cbswpgm'], pane: ['hg', 0x9fb4c0, 'cbwm'], shop: ['sh', 0xffffff, 'cbw'],
  leaf: ['le', 0x575e36, 'cbswp'], needle: ['ne', 0x334130, 'cbswp'], bark: ['bk', 0x676055, 'cbswp'], shrub: ['su', 0x586435, 'cbswp'], bloom: ['bl', 0xb8a8c9, 'cbswp'], grass: ['gg', 0x85805d, 'cbswp'], bed: ['be', 0x565b47, 'cbswpz'], lawn: ['la', 0x5a5e2a, 'cbswpz'], field: ['fl', 0x817a45, 'cbswp'], wood: ['wo', 0x2d3418, 'cbswp'], lake: ['lk', 0x4a5a46, 'cbswpzm'],
  car: ['ca', 0x797a7b, 'cbswpm'], carGlass: ['cg', 0x9fb4c0, 'cbwm'], people: ['pe', 0x93908a, 'bswp'],
  floor: ['rf', 0xbb9c79, 'cbswpzgm'], paper: ['rw', 0xe3e0da, 'cbswgm'], ceiling: ['rc', 0xebeae7, 'cbw'], tile: ['rt', 0xbcb7ae, 'cbswpzgm'], panel: ['rd', 0x82644a, 'cbswpzgm'], stone: ['rs', 0xccc1b3, 'cbswpzgm'],
  sofa: ['fz', 0xc0b19c, 'cbswzgm'], chair: ['fh', 0xc9bca8, 'cbswzgm'], cloth: ['fc', 0xcac0ae, 'cbswzgm'], curtain: ['fu', 0xe1d9c9, 'cbswz'], timber: ['fw', 0x997b5c, 'cbswzgm'], top: ['fs', 0xd5ccbf, 'cbswzgm'], metal: ['fm', 0x6f5841, 'cbswgm'], enamel: ['fp', 0xb9ae9f, 'cbswgm'], pot: ['fg', 0x667649, 'cbsw'],
};
// as the panel lists them
export const GROUPS = [['towers', ['band', 'wall', 'soffit', 'fin', 'frame', 'deck', 'glass', 'rail']], ['yards', ['yard', 'boards', 'planter', 'pool', 'play']], ['streets', ['asphalt', 'line', 'kerb', 'paving', 'sett', 'cycle', 'gravel', 'prop']], ['houses', ['house', 'roof', 'pane', 'shop']], ['greens', ['leaf', 'needle', 'bark', 'shrub', 'bloom', 'grass', 'bed', 'lawn', 'field', 'wood', 'lake']], ['movers', ['car', 'carGlass', 'people']], ['rooms', ['floor', 'paper', 'ceiling', 'tile', 'panel', 'stone']], ['furniture', ['sofa', 'chair', 'cloth', 'curtain', 'timber', 'top', 'metal', 'enamel', 'pot']]];
// The ends are where the picture still looks like a place one could build. Nothing gets past them, neither the panel nor an address (cleanThings).
// name: [letter for the address, lowest, usual, highest, kind]; size: how large the pattern is, pattern: how strong
export const PARTS = { colour: ['c', 0, null, 0xffffff, '#'], bright: ['b', 40, 100, 200, '%'], vivid: ['s', 0, 100, 200, '%'], warm: ['w', -100, 0, 100, '±'], pattern: ['p', 0, 100, 200, '%'], size: ['z', 50, 100, 200, '%'], gloss: ['g', -100, 0, 100, '±'], mirror: ['m', 0, 100, 250, '%'] };
const PART = Object.fromEntries(Object.entries(PARTS).map(([k, q]) => [q[0], k])), BY = Object.fromEntries(Object.entries(THINGS).map(([k, q]) => [q[0], k]));
export const partsOf = t => [...THINGS[t][2]].map(c => PART[c]), usualOf = (t, p) => p === 'colour' ? THINGS[t][1] : PARTS[p][2];

// only known things and knobs, only numbers inside their limits, only what differs from the usual; null: nothing
export function cleanThings(s) {
  const out = {}; for (const t of Object.keys(THINGS)) { const q = {}; for (const p of partsOf(t)) { const [, lo, , hi] = PARTS[p], x = s?.[t]?.[p]; if (typeof x !== 'number' || !isFinite(x)) continue; const v = Math.min(Math.max(Math.round(x), lo), hi); if (v !== usualOf(t, p)) q[p] = v; } if (Object.keys(q).length) out[t] = q; } return Object.keys(out).length ? out : null; }
// words for the address: o, the two letters of the thing, the letter of the knob, the number or six hexadecimal digits
export const packThings = s => Object.entries(cleanThings(s) ?? {}).flatMap(([t, q]) => Object.entries(q).map(([p, v]) => 'o' + THINGS[t][0] + PARTS[p][0] + (p === 'colour' ? v.toString(16).padStart(6, '0') : v)));
export function wordOf(w, to) { const m = /^o([a-z]{2})([a-z])(.+)$/.exec(w), t = m && BY[m[1]], p = t && PART[m[2]]; if (!p) return; const v = p === 'colour' ? /^[0-9a-f]{6}$/.test(m[3]) ? parseInt(m[3], 16) : NaN : /^-?\d{1,3}$/.test(m[3]) ? +m[3] : NaN; (to[t] ??= {})[p] = v; }
