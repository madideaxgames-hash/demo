// What the pages say about a flat: its sides, what is seen from it, its plan as a picture with numbers, and what is sold. Nothing of the 3D is imported here: the table (crm.html) and the statistics (stats.html) use it, too.
import { makeFlats } from '../engine/flats.js?v=5942df53';
import { list, t } from '../engine/lang.js?v=5942df53';

export const STATUS = ['available', 'reserved', 'sold'], BASE = new URL(`../projects/${globalThis.document?.querySelector('meta[name=project]')?.content ?? 'aphelion'}/`, import.meta.url);
// for the pages without the 3D
export const loadPlan = () => fetch(new URL('plan.json', BASE), { cache: 'no-cache' }).then(r => r.json()), flatList = plan => makeFlats(plan, { world: (x, z) => [x, z], yaw: 0 }).all;
const TURNED = { S: 'N', N: 'S', E: 'W', W: 'E', SE: 'NW', NW: 'SE', SW: 'NE', NE: 'SW' };
// the sides of the world the big windows look at (north is up in the plan; a turned flat looks the other way)
export function sidesOf(f) { const w = new Set(f.plan.faces.filter(q => q[3] === 'open').map(q => q[0])); return ['S', 'E', 'W', 'N'].filter(s => w.has(f.turn ? TURNED[s] : s)); }
export function side(f) { const s = sidesOf(f), a = s.includes('S') ? 'S' : s.includes('N') ? 'N' : '', b = s.includes('E') === s.includes('W') ? '' : s.includes('E') ? 'E' : 'W'; return a + b; }
const listed = a => a.length > 1 ? list(a) : a[0];

export function about(f, high, other) {
  const s = sidesOf(f), sees = new Set(), t1 = f.t === 0; if (s.includes('N')) { sees.add(t('v.lake')); if (high < 40) sees.add(t('v.quay')); } if (s.includes('S')) sees.add(t('v.park')); if (s.includes('W')) sees.add(t(t1 ? 'v.city' : 'v.pool')); if (s.includes('E')) sees.add(t(t1 ? 'v.pool' : 'v.avenue')); if (s.includes(t1 ? 'E' : 'W') && high < other) sees.add(t('v.tower', { n: 2 - f.t }));
  const sun = s.includes('E') && s.includes('W') ? 'sunEW' : s.includes('E') ? 'sunE' : s.includes('W') ? 'sunW' : s.includes('S') ? 'sunS' : null;
  return [t('is.' + f.kind), t('faces', { list: listed(s.map(k => t('to.' + k))) }), sun && t(sun), t('seen', { h: Math.round(high), list: listed([...sees]) })].filter(Boolean).join(' '); }

// the side in letters, for the heads of narrow columns
export const short = f => t(side(f)).split('-').map(w => w[0].toUpperCase()).join('');
// a tower as a table: a column for every flat of its fullest storey, west to east and south first; a bigger flat takes the columns it lies over
export function columns(all, plan, t) {
  const on = n => all.filter(f => f.t === t && f.n === n), full = plan.towers[t].storeys.map((_, n) => on(n)).reduce((a, b) => b.length > a.length ? b : a), mid = f => { const r = f.plan.region, X = r.map(p => p[0]), Z = r.map(p => p[1]); return f.local((Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Z) + Math.max(...Z)) / 2); }, row = f => mid(f)[1] > 0 ? 0 : 1;
  const of = [...full].sort((a, b) => row(a) - row(b) || (row(a) ? mid(b)[0] - mid(a)[0] : mid(a)[0] - mid(b)[0]));        // round the tower, as the numbers go
  return { of, span(f) { const c = plan.storeys[plan.towers[t].storeys[f.n]].centre ?? [0, 0], P = f.plan.region.map(p => f.local(...p)), hit = of.map((g, i) => { const [x, z] = mid(g); return inside(P, x * .92 + c[0], z * .92 + c[1]) ? i : -1; }).filter(i => i >= 0), i = of.findIndex(g => g.i === f.i); return hit.length ? [hit[0], hit.at(-1)] : [i, i]; } }; }

// ------------------------------------------------------------------ pictures
const NS = 'http://www.w3.org/2000/svg'; export const svg = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
const line = p => p.map(q => q.map(v => v.toFixed(2)).join(' ')).join('L'), inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// a place in a room with the most space round it, for its number
const spots = new Map(); function spot(r) { if (!spots.has(r)) { const X = r.poly.map(p => p[0]), Z = r.poly.map(p => p[1]); let best = [0, 0, -1]; const gap = (x, z) => Math.min(...r.poly.map(([a, b], i) => { const [c, d] = r.poly[(i + 1) % r.poly.length], u = c - a, v = d - b, k = Math.min(Math.max(((x - a) * u + (z - b) * v) / (u * u + v * v), 0), 1); return Math.hypot(a + u * k - x, b + v * k - z); })), w = Math.max(...X) - Math.min(...X), h = Math.max(...Z) - Math.min(...Z); for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) { const x = Math.min(...X) + w * i / 24, z = Math.min(...Z) + h * j / 24; if (inside(r.poly, x, z)) { const g = gap(x, z); if (g > best[2] + .01) best = [x, z, g]; } } spots.set(r, best); } return spots.get(r); }
export const balconies = (f, plan) => String(f.plan.balcony).split('+').map(k => plan.balcony_shapes[k]).filter(Boolean);

// metres; north is up, so the plan stands as on a map. pictures: plans.json, where the picture of each kind lies (tools/plans.py)
export function planPicture(f, plan, pictures, base) {
  const s = f.turn ? -1 : 1, B = balconies(f, plan), all = [...f.plan.region, ...B.flat()].map(p => [p[0] * s, p[1] * s]), X = all.map(p => p[0]), Z = all.map(p => p[1]), m = .3, x0 = Math.min(...X) - m, z0 = Math.min(...Z) - m, W = Math.max(...X) - x0 + m, H = Math.max(...Z) - z0 + m, e = svg('svg', { viewBox: [x0, z0, W, H].map(x => x.toFixed(2)).join(' '), role: 'img', 'aria-label': t('plan') }), g = svg('g', s < 0 ? { transform: 'rotate(180)' } : {}); e.append(svg('defs', {}, svg('pattern', { id: 'tiles', width: 1.2, height: .6, patternUnits: 'userSpaceOnUse' }, svg('path', { d: 'M0 0H1.2M0 .3H1.2M0 0V.3M.6 .3V.6', class: 'joint' }))));
  for (const p of B) g.append(svg('path', { class: 'deck', d: `M${line(p)}Z` }), svg('path', { fill: 'url(#tiles)', d: `M${line(p)}Z` }), svg('path', { class: 'rail', d: `M${line(p)}Z` })); const q = pictures[f.kind]; if (q) g.append(svg('image', { href: new URL(`assets/plan_${f.kind}.webp`, base).href, x: q[0], y: q[1], width: q[2] - q[0], height: q[3] - q[1], preserveAspectRatio: 'none' }));
  const at = { S: x => [x, 11], N: x => [x, -11], W: z => [-11, z], E: z => [11, z] }; g.append(svg('path', { class: 'pane', d: f.plan.faces.filter(w => w[3] !== 'fins').map(w => `M${line([at[w[0]](w[1]), at[w[0]](w[2])])}`).join('') })); e.append(g);
  const k = Math.max(W, H) / 13.5; f.plan.rooms.forEach((r, i) => { const [x, z] = spot(r), c = svg('g', { class: 'room', transform: `translate(${(x * s).toFixed(2)} ${(z * s).toFixed(2)}) scale(${Math.min(k, 1.25).toFixed(2)})` }, svg('circle', { r: .43 }), svg('text', { y: .02 })); c.lastChild.textContent = i + 1; e.append(c); }); return e; }

// the storey in small: every flat of it can be opened. status(flat), open(flat)
export function storeyMap(f, all, plan, status, open) {
  const S = plan.storeys[plan.towers[f.t].storeys[f.n]], [cx, cz] = S.centre ?? [0, 0], [hx, hz] = S.half, m = 1.2, e = svg('svg', { viewBox: `${cx - hx - m} ${cz - hz - m} ${2 * hx + 2 * m} ${2 * hz + 2 * m}`, role: 'group' }); if (S.core) { const [a, b, c, d] = S.core; e.append(svg('path', { class: 'core', d: `M${a + cx} ${b + cz}H${c + cx}V${d + cz}H${a + cx}Z` })); }
  for (const o of all) { const g = svg('path', { class: 'quarter', d: `M${line(o.plan.region.map(p => o.local(...p)))}Z`, role: 'button', tabindex: 0, 'aria-label': t('flat', { n: String(o.number) }), 'aria-pressed': o.id === f.id }); g.dataset.id = o.id; g.dataset.state = status(o); g.onclick = () => { if (o.id !== f.id) open(o); }; g.onkeydown = q => { if (q.key === 'Enter' || q.key === ' ') { q.preventDefault(); g.onclick(); } }; e.append(g); } return e; }

export const loadTable = base => fetch(new URL('assets/flats.json', base), { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });     // status and price: the table, crm.html
