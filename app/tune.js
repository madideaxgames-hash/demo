// The panel of the light and the colours (tune.html). The city beside it is the site itself in a frame; the panel only hands it settings (core.tune) and turns its clock. Nothing here changes the site for others:
// a variant is a text in a link (engine/knobs.js), a set with a name lies in the user's table (or, without its key, in this browser), and the usual light of the site is projects/<project>/look.json.
import './words_tune.js?v=5942df53';
import { KNOBS, SETS, TIMES, clean, pack, unpack, usual } from '../engine/knobs.js?v=5942df53';
import { GROUPS, PARTS, THINGS, partsOf, usualOf } from '../engine/things.js?v=5942df53';
import { MOST, facts, find, mine, picsOf, put as store, send as toTable, text as textOf, titleOf } from '../engine/pictures.js?v=5942df53';
import { LIGHTS, PAINTS } from './ready.js?v=5942df53';
import { check } from './check.js?v=5942df53';
import { lang, locale, onLang, page, setLang, t } from '../engine/lang.js?v=5942df53';
const NAMES = ['summer', 'autumn', 'winter'];       // as in engine/season.js, which would bring all of three.js along

const $ = id => document.getElementById(id), el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; }, icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 18 18'); p.setAttribute('d', d); s.append(p); return s; };
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return this[k] ?? null; } }, set(k, v) { this[k] = v; try { localStorage.setItem(k, v); } catch { /* only for this time */ } } }, WORK = 'aphelion-arch-look', LOCAL = 'aphelion-arch-looks', KEY = 'aphelion-arch-stats-key';
const PROJECT = document.querySelector('meta[name=project]')?.content ?? 'aphelion', Q = new URLSearchParams(location.search), frame = $('city');
const base = await fetch(new URL(`../projects/${PROJECT}/look.json`, import.meta.url)).then(r => r.json()).then(q => unpack(q.look)).catch(() => ({}));
let now = unpack(Q.has('look') ? Q.get('look') : keep.get(WORK) ?? pack(base)), at = 0, before = false, core = null, city = null, goal = -1, page_ = 'light', thing = null;        // page_: the light or the things; thing: the one that is chosen
const past = [pack(now)], future = [], value = (k, i = at, s = now) => s[TIMES[i]]?.[k] ?? usual(k);

// ------------------------------------------------------------------ the knobs
const hex = v => '#' + v.toString(16).padStart(6, '0'), UNIT = { '%': '%', '°': '°', get cm() { return t('cm'); } }, END = 1000, SNAP = 26;
// the usual value stands in the middle of the rail, however far the ends are. q: a line of KNOBS or PARTS
const toRail = ([, lo, mid, hi], v) => { return v > mid ? (v - mid) / (hi - mid) * END : v < mid ? (v - mid) / (mid - lo) * END : 0; }, fromRail = ([, lo, mid, hi], x) => { return Math.round(Math.abs(x) < SNAP ? mid : x > 0 ? mid + x / END * (hi - mid) : mid + x / END * (mid - lo)); };
// one knob. id: for its label, q: its limits, get, usualIs: its value now and the one every visitor sees, set: a new value; row: what stands on the page, show(): its state
// the line of a slider and the sample of a colour are drawn on a canvas: the dark theme of Samsung's browser repaints every background of a page (beige became black), but no canvas
const RAIL = '#4a4a4a', MARK = '#ffb35c', sheet = w => el('canvas', { width: w, height: 1 }), fill = (c, ...L) => { const key = L.join(); if (c.key === key) return; c.key = key; const g = c.getContext('2d'); for (const [colour, a, b] of L) { g.fillStyle = colour; g.fillRect(a, 0, b - a, 1); } };
function knob(id, q, get, usualIs, set) {
  const [, lo, mid, hi, kind] = q, label = el('label', { htmlFor: id }), back = el('button', { type: 'button', className: 'reset', onclick: () => { set(usualIs()); done(); } }, icon('M3.500 3.500v4h4M3.900 7.200A5.800 5.800 0 1 1 3.200 10')), row = el('div', { className: 'knob' }, label), r = { row, label, back };
  if (kind === '#') { r.pick = el('input', { type: 'color', id, oninput: () => set(parseInt(r.pick.value.slice(1), 16)), onchange: () => done() }); r.hex = el('span', { className: 'hex' }); r.paper = sheet(1); row.append(el('span', { className: 'sample' }, r.paper, r.pick), r.hex, back); }
  else {
    r.rail = el('input', { type: 'range', id, min: lo < mid ? -END : 0, max: hi > mid ? END : 0, step: 'any', oninput: () => set(fromRail(q, +r.rail.value)), onchange: () => done() });
    r.rail.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!s) return; e.preventDefault(); set(get() + s); done(); };
    r.num = el('input', { type: 'number', min: lo, max: hi, step: 1, onchange: () => { if (r.num.value !== '') set(+r.num.value); done(); }, onfocus: () => r.num.select() }); r.paper = sheet(1000); row.append(el('span', { className: 'line' }, r.paper, r.rail), el('span', { className: 'num' }, r.num, el('span', { textContent: UNIT[kind] ?? '' })), back); }
  r.show = () => {
    const v = get(), other = v !== usualIs(); row.classList.toggle('changed', other); if (r.pick) { r.pick.value = hex(v); fill(r.paper, [hex(v), 0, 1]); r.hex.textContent = v === 0xffffff || mid === null && !other ? '' : hex(v); return; }
    const x = toRail(q, v), low = +r.rail.min, p = z => Math.round((z - low) / (+r.rail.max - low) * 1000); if (Math.abs(+r.rail.value - x) > .01 && fromRail(q, +r.rail.value) !== v || document.activeElement !== r.rail) r.rail.value = x; fill(r.paper, [RAIL, 0, 1000], [other ? MARK : RAIL, p(Math.min(x, 0)), p(Math.max(x, 0))]); r.rail.setAttribute('aria-valuetext', `${v}${UNIT[kind] ?? ''}`); if (document.activeElement !== r.num || +r.num.value !== v) r.num.value = v; };
  r.name = n => { label.textContent = n; back.title = t('back'); back.setAttribute('aria-label', `${n}: ${t('back')}`); r.num?.setAttribute('aria-label', n); }; return r; }
const rows = {}, groups = [];
for (const [name, list] of SETS) {
  const box = el('div', { className: 'rows' }), title = el('span'), note = el('small'), many = el('b'), d = el('details', { open: true }, el('summary', {}, title, note, many), box); $('sets').append(d); groups.push({ name, list, d, title, note, many });
  for (const k of list) { rows[k] = knob('k-' + k, KNOBS[k], () => value(k), () => common(k), v => put(k, v)); box.append(rows[k].row); }
}
// where a knob goes back to: the light every visitor sees
const common = (k, i = at) => value(k, i, base);
const times = TIMES.map((n, i) => { const b = el('button', { type: 'button', onclick: () => go(i) }); b.setAttribute('role', 'radio'); $('times').append(b); return b; });

// ------------------------------------------------------------------ the things: one is chosen by a click in the city or in the list, its knobs hold for every hour of the day
const of = (n, p, s = now) => s.things?.[n]?.[p] ?? usualOf(n, p), changed = n => partsOf(n).some(p => of(n, p) !== of(n, p, base)), chips = {}; let own = [], unseen = false, spot = null;       // spot: the last click in the city and what it has met
function putThing(p, v) { before = false; const s = structuredClone(now); ((s.things ??= {})[thing] ??= {})[p] = v; now = clean(s); $('linkBox').hidden = true; send(); show(); }
const shelves = GROUPS.map(([name, list]) => { const box = el('div', { className: 'chips' }), title = el('span'), many = el('b'), d = el('details', {}, el('summary', {}, title, el('small'), many), box); $('shelves').append(d); for (const n of list) box.append(chips[n] = el('button', { type: 'button', className: 'chip', onclick: () => choose(n) })); return { name, list, title, many }; });
function choose(n, clicked) {
  if (!clicked) spot = null; thing = n; before = false; word = null; own = n ? partsOf(n).map(p => { const r = p === 'picture' ? pictureRow(n) : knob('o-' + p, p === 'wide' ? Object.assign([...PARTS[p]], { 2: usualOf(n, p) }) : PARTS[p], () => p === 'colour' && now.things?.[n]?.colour === undefined && of(n, 'picture') ? facts(of(n, 'picture')).mean : of(n, p), () => p === 'colour' && base.things?.[n]?.colour === undefined && of(n, 'picture') ? facts(of(n, 'picture')).mean : of(n, p, base), v => putThing(p, v)); r.part = p; r.name(t('p.' + p)); return r; }) : []; $('own').replaceChildren(...own.map(r => r.row)); unseen = false;
  if (n && core?.things) { core.things.show(n); unseen = !core.things.sees(n); } if (n) $('knobs').scrollTop = 0; send(); show(); }
// an own picture on the chosen thing. word: what has been said about the last file
let word = null; const shown = new Map(), tell = (...w) => { word = w[0] ? w : null; show(); }, wearing = (s = now) => picsOf(pack(s));
const thumb = (n, set = {}) => { const i = el('img', { alt: '', ...set }); if (shown.has(n)) i.src = shown.get(n); else find(n).then(b => { if (!shown.has(n)) shown.set(n, URL.createObjectURL(b)); i.src = shown.get(n); }).catch(() => { i.style.background = hex(facts(n).mean); }); return i; };
function wear(n) { if (!wearing().includes(n) && wearing(clean({ things: { ...now.things, [thing]: {} } })).length >= MOST) { tell('no.many', { n: MOST }); return false; } putThing('picture', n); done(); return true; }
async function bring(file) {
  const n = thing; tell('checking'); let r; try { r = await check(file); } catch { r = { no: 'broken' }; } if (thing !== n) return; if (r.no) { const size = k => (r[k] ?? 0).toLocaleString(locale(), { maximumFractionDigits: 1, useGrouping: false }); tell('no.' + r.no, Object.fromEntries(['w', 'h', 'tw', 'th', 'mb'].map(k => [k, size(k)]))); return; }
  await store(r.name, r.blob, file.name.replace(/\.\w+$/, '').slice(0, 60), wearing()); core?.things?.picture(r.name, r.blob); if (thing !== n || !wear(r.name)) return; tell(...(r.did.length ? r.did.map(d => 'did.' + d) : ['did.fits'])); others(); carry(pack(now), true); }
let others = () => {};
function pictureRow(n) {
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: () => { if (file.files[0]) bring(file.files[0]); file.value = ''; } }), label = el('span', { className: 'label' }), b = el('button', { type: 'button', className: 'fill pick', onclick: () => file.click() }), back = el('button', { type: 'button', className: 'reset', onclick: () => { word = null; putThing('picture', of(n, 'picture', base)); done(); } }, icon('M3.500 3.500v4h4M3.900 7.200A5.800 5.800 0 1 1 3.200 10'));
  const line = el('div', { className: 'knob' }, label, b, back), shelf = el('div', { className: 'shelf' }), said = el('p', { className: 'said' }), row = el('div', { className: 'picture' }, line, shelf, said, file); said.setAttribute('role', 'status'); let last;
  others = async () => { const l = [...new Set([...wearing(), ...await mine()])].slice(0, 6); shelf.replaceChildren(...l.map((p, i) => { const q = el('button', { type: 'button', onclick: () => { word = null; wear(p); } }, thumb(p)); q.dataset.p = p; const say = () => { q.title = q.dataset.n || `${t('p.picture')} ${i + 1}`; q.setAttribute('aria-label', q.title); }; say(); titleOf(p).then(x => { q.dataset.n = x; say(); }); return q; })); mark(); };
  const mark = () => { for (const q of shelf.children) q.setAttribute('aria-pressed', q.dataset.p === of(n, 'picture')); }; row.ondragover = e => { e.preventDefault(); row.classList.add('over'); }; row.ondragleave = () => row.classList.remove('over'); row.ondrop = e => { e.preventDefault(); row.classList.remove('over'); if (e.dataTransfer.files[0]) bring(e.dataTransfer.files[0]); };
  const r = { row, name: x => { label.textContent = x; back.title = t('p.none'); back.setAttribute('aria-label', t('p.none')); r.show(); }, show() { const p = of(n, 'picture'); line.classList.toggle('changed', p !== of(n, 'picture', base)); if (last !== p) { last = p; others(); } b.replaceChildren(...(p ? [thumb(p)] : []), t(p ? 'p.other' : 'p.take')); mark(); said.textContent = word ? word[0].startsWith('did.') ? word.map(w => t(w)).join(' ') : t(...word) : ''; said.classList.toggle('bad', !!word?.[0].startsWith('no.')); b.disabled = word?.[0] === 'checking'; } }; return r; }

// ------------------------------------------------------------------ the ready sets: a light for the time that is chosen, a palette for the houses
const cards = (box, kind, l, on, set) => l.map(([name, look]) => { const i = el('img', { alt: '', loading: 'lazy', width: 240, height: 150, src: new URL(`../projects/${PROJECT}/assets/ready_${kind}_${name}.webp`, import.meta.url).href }), s = el('span'), b = el('button', { type: 'button', onclick: () => set(look) }, i, s); box.append(b); return { b, s, name, on: () => on(look) }; });
const painted = [...new Set(PAINTS.flatMap(([, q]) => Object.keys(unpack(q).things ?? {})))], paintOf = q => { const s = unpack(q).things ?? {}; return Object.fromEntries(painted.map(n => [n, (q ? s : base.things ?? {})[n] ?? {}])); }, lightOf = (i, q) => ({ [TIMES[i]]: (q ? unpack(q) : base)[TIMES[i]] ?? {} });
const lights = TIMES.map((k, i) => { const box = el('div', { className: 'ready' }); box.setAttribute('role', 'group'); $('ready').append(box); return { box, l: cards(box, k, LIGHTS[k], q => pack(lightOf(i, q)) === pack({ [k]: now[k] }), q => { take({ ...now, ...lightOf(i, q) }); if (core && core.tuned.share[i] < .9) go(i); }) }; });
const paints = cards($('paints'), 'paint', PAINTS, q => pack({ things: paintOf(q) }) === pack({ things: Object.fromEntries(painted.map(n => [n, now.things?.[n] ?? {}])) }), q => take({ ...now, things: { ...now.things, ...paintOf(q) } }));
// a click in the city. A second one at the same place takes what stands behind the first thing
function take1(e) { const m = core.cam.matrixWorld.elements.map(x => x.toFixed(2)).join(), again = spot?.q.through && spot.m === m && Math.hypot(e.clientX - spot.x, e.clientY - spot.y) < 6, skip = again ? [...spot.skip, spot.q.name] : []; let q = core.things.at(e.clientX, e.clientY, skip); if (!q && skip.length) { skip.length = 0; q = core.things.at(e.clientX, e.clientY); } spot = q ? { m, x: e.clientX, y: e.clientY, q, skip } : null; if (q) choose(q.name, true); else { choose(null); $('ask').textContent = t('nothing'); } }
function turnTo(p) { page_ = p; const on = p === 'things'; $('tabLight').setAttribute('aria-selected', !on); $('tabThings').setAttribute('aria-selected', on); for (const n of ['ready', 'sets', 'allRow', 'resetTime']) $(n).hidden = on; $('things').hidden = $('sameNote').hidden = !on; $('knobs').scrollTop = 0; spot = null; if (core) { core.takes = on ? take1 : null; core.renderer.domElement.style.cursor = on ? 'crosshair' : ''; } show(); }
$('tabLight').onclick = () => turnTo('light'); $('tabThings').onclick = () => turnTo('things'); $('tabs').onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { turnTo(page_ === 'light' ? 'things' : 'light'); $(page_ === 'light' ? 'tabLight' : 'tabThings').focus(); } };
$('flash').onclick = () => { if (!thing || !core?.things) return; core.things.show(thing); unseen = !core.things.sees(thing); show(); }; $('resetThing').onclick = () => { const s = structuredClone(now); s.things ??= {}; s.things[thing] = structuredClone(base.things?.[thing] ?? {}); take(s); };

const same = (a, b) => pack(a) === pack(b), differs = i => Object.keys(KNOBS).some(k => value(k, i) !== common(k, i));
function show() {
  for (const r of Object.values(rows)) r.show();
  for (const g of groups) { const n = g.list.filter(k => value(k) !== common(k)).length; g.many.textContent = n || ''; const off = g.name === 'lights' && at === 0; g.d.classList.toggle('off', off); g.note.textContent = off ? t('notLit') : ''; }
  lights.forEach((q, i) => { q.box.hidden = i !== at; }); for (const c of [...lights.flatMap(q => q.l), ...paints]) c.b.setAttribute('aria-pressed', c.on());
  for (const r of own) { r.show(); if (r.part === 'wide' || r.part === 'size') r.row.hidden = (r.part === 'wide') !== !!of(thing, 'picture'); } $('chosen').hidden = !thing; $('flash').textContent = thing ? t('o.' + thing) : ''; $('ask').textContent = !thing ? t('pickOne') : unseen ? t('unseen') : spot?.q.through ? t('behind') : ''; $('resetThing').disabled = !thing || !changed(thing);
  for (const g of shelves) { const n = g.list.filter(changed).length; g.many.textContent = n || ''; for (const k of g.list) { chips[k].replaceChildren(t('o.' + k), ...(changed(k) ? [el('i')] : [])); chips[k].setAttribute('aria-pressed', k === thing); } }
  times.forEach((b, i) => { b.replaceChildren(t(TIMES[i]), ...(differs(i) ? [el('i')] : [])); b.setAttribute('aria-checked', i === at); b.tabIndex = i === at ? 0 : -1; });
  $('undo').disabled = past.length < 2; $('redo').disabled = !future.length; $('resetTime').disabled = !differs(at); $('resetTime').textContent = t('resetTime', { t: t(TIMES[at]).toLocaleLowerCase(lang()) }); $('resetAll').disabled = same(now, base); $('compare').disabled = same(now, base) && !before; $('compare').textContent = t('before'); $('compare').setAttribute('aria-pressed', before);
  for (const li of $('list').children) li.classList.toggle('on', li.dataset.look === pack(now));
}
const send = () => { if (core) core.tune = before ? base : now; };
function put(k, v) { before = false; const s = structuredClone(now); for (const i of $('all').checked ? [0, 1, 2] : [at]) (s[TIMES[i]] ??= {})[k] = v; now = clean(s); $('linkBox').hidden = true; send(); show(); }
// a knob has been let go: one step to go back to
function done() { const p = pack(now); keep.set(WORK, p); if (p !== past.at(-1)) { past.push(p); if (past.length > 200) past.shift(); future.length = 0; } show(); }
function take(s) { before = false; now = clean(s); $('linkBox').hidden = true; send(); done(); }
function step(from, to) { if (from === past ? past.length < 2 : !future.length) return; to.push(from.pop()); const p = past.at(-1); before = false; now = unpack(p); keep.set(WORK, p); send(); show(); }
const undo = () => step(past, future), redo = () => step(future, past);
$('undo').onclick = undo; $('redo').onclick = redo; $('compare').onclick = () => { before = !before; send(); show(); };
$('resetTime').onclick = () => { const s = structuredClone(now); s[TIMES[at]] = structuredClone(base[TIMES[at]] ?? {}); take(s); }; $('resetAll').onclick = () => take(base);
const keys = e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || /^(text|number)$/.test(e.target?.type ?? '')) return; const k = e.code; if (k === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'KeyY') { e.preventDefault(); redo(); } }; addEventListener('keydown', keys);
$('times').onkeydown = e => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); go((at + s + 3) % 3); times[at].focus(); } };
const bare = on => { document.body.classList.toggle('bare', on); $('panel').hidden = on; $('show').hidden = !on; (on ? $('show') : $('hide')).focus({ preventScroll: true }); }; $('hide').onclick = () => bare(true); $('show').onclick = () => bare(false);

// ------------------------------------------------------------------ the city in the frame. The time that is set is the time on the screen: a tab turns the clock, the clock turns the tabs
function go(i) { at = goal = i; city?.go(i); show(); }
frame.src = './index.html?tune' + ['q', 'dpr', 'test', 'lang'].filter(k => Q.has(k)).map(k => `&${k}=${Q.get(k)}`).join('');
setInterval(() => {
  const w = frame.contentWindow?.NSC; if (!w) return;
  if (w !== city) { city = w; core = w.core; const its = frame.contentDocument.documentElement, own = document.documentElement; own.classList.toggle('dim', its.classList.contains('dim')); own.style.setProperty('--undim', its.style.getPropertyValue('--undim') || 1); send(); turnTo(page_); if (goal >= 0) w.go(goal); frame.contentWindow.addEventListener('keydown', keys); if (Q.has('t')) w.time(+Q.get('t')); if (NAMES.indexOf(Q.get('season')) > 0) w.turn(NAMES.indexOf(Q.get('season')), true); if (Q.has('rain')) w.rain(true, true); }
  const s = core.tuned.share, i = s.indexOf(Math.max(...s)); if (i === goal || !w.gliding) goal = -1; if (goal < 0 && i !== at) { at = i; show(); } }, 200);
addEventListener('storage', e => { if (e.key === 'aphelion-lang' && e.newValue) setLang(e.newValue); });       // the language is chosen in the city

// ------------------------------------------------------------------ the link: the light, the hour, the season and the rain
const link = look => { const u = new URL('./', location.href); u.search = u.hash = ''; u.searchParams.set('look', look); if (core) { u.searchParams.set('t', (Math.round(core.time * 100) / 100).toString()); if (core.season.to) u.searchParams.set('season', NAMES[core.season.to]); if (core.raining) u.searchParams.set('rain', '1'); } return u.href.replaceAll('%7E', '~'); };
let told = 0; async function copy(look, b) { const u = link(look), was = b.dataset.t; try { await navigator.clipboard.writeText(u); b.textContent = t('copied'); clearTimeout(told); told = setTimeout(() => { b.textContent = t(was); }, 1800); } catch { const x = $('linkBox'); x.hidden = false; x.value = u; x.focus(); x.select(); } }
$('link').onclick = () => { copy(pack(now), $('link')); carry(pack(now)); };

// ------------------------------------------------------------------ sets with names: in the table of the statistics when the key is known, else in this browser
const url = document.querySelector('meta[name=stats]').content, away = url.startsWith('http'), home = url.startsWith('.'); let sets = [], where = 'local', words = null;        // home: the server on the laptop, it needs no key
const local = { get list() { try { return JSON.parse(keep.get(LOCAL) ?? '[]').filter(x => typeof x.name === 'string').map(x => ({ ...x, local: true })); } catch { return []; } }, set list(l) { keep.set(LOCAL, JSON.stringify(l.map(({ time, name, look }) => ({ time, name, look })))); } };
const say = (k, q) => { words = k && [k, q]; $('say').textContent = k ? t(k, q) : ''; }, bareKey = s => (/KEY\s*=\s*["'\u201c\u00ab]([^"'\u201d\u00bb]+)/.exec(s)?.[1] ?? s).replace(/^[\s"'\u201c\u201d\u00ab\u00bb]+|[\s"'\u201c\u201d\u00ab\u00bb,;]+$/g, '');
// the pictures of a look must lie where a link finds them: in the table. there: the names that lie there; null: the script is older than the pictures. quiet: do not speak of a missing key
let there = new Set(); async function carry(look, quiet) {
  const need = picsOf(look).filter(n => !there?.has(n)); if (!need.length) return true; if (away && !keep.get(KEY)) { if (!quiet) { $('door').hidden = false; say('linkPics'); } return false; }
  for (const n of need) { try { const data = await textOf(n), title = await titleOf(n); if (home) { if (!(await toTable({ put: n, data })).ok) throw 0; there.add(n); } else if (away) { if (!there) { say('oldPics'); return false; } if (!await ask({ put: n, data, title })) return false; } } catch { say('noPics'); return false; } } return true; }
// null: the table cannot do it, and why has been said
async function ask(q = {}) {
  if (!away && !home) return null; if (away && !keep.get(KEY)) { $('door').hidden = false; return null; }
  let r; try { r = await (await fetch(away ? url : './api/looks', { method: 'POST', body: JSON.stringify({ looks: away ? keep.get(KEY) : '', ...q }) })).json(); } catch { say(q.save ? 'noLine' : 'noList'); return null; }
  if (r.error === 'wrong key') { keep.set(KEY, ''); $('door').hidden = false; say('keyBad'); return null; } if (q.put && !r.looks) { say(r.error === 'full' ? 'fullPics' : 'noPics'); return null; } if (!r.looks) { say(r.error === 'busy' ? q.save ? 'noLine' : 'noList' : 'oldScript'); $('door').hidden = true; return null; }
  $('door').hidden = true; where = 'table'; if (away) there = r.pics ? new Set(r.pics) : null; return r.looks.map(([time, name, look]) => ({ time, name, look: pack(unpack(look)) })); }
function list() {
  const all = [...sets, ...local.list].sort((a, b) => b.time - a.time);
  $('list').replaceChildren(...all.map(s => {
    const when = new Date(s.time).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), b = el('button', { type: 'button', className: 'name', onclick: () => { take(unpack(s.look)); $('name').value = s.name; } }, el('span', { textContent: s.name }), el('small', { textContent: s.local && (away || home) ? `${when}, ${t('onlyHere')}` : when }));
    const go = el('button', { type: 'button', className: 'icon', title: t('copyLink'), onclick: () => share(s) }, icon('M7.500 10.500a3 3 0 0 0 4.300 0l2.700-2.700a3 3 0 0 0-4.300-4.300l-1 1M10.500 7.500a3 3 0 0 0-4.300 0L3.500 10.200a3 3 0 0 0 4.300 4.300l1-1')); go.setAttribute('aria-label', `${t('copyLink')}: ${s.name}`);
    const x = el('button', { type: 'button', className: 'icon', title: t('drop'), onclick: () => { const sure = el('button', { type: 'button', className: 'sure', textContent: t('dropSure', { n: s.name }), onclick: () => drop(s), onblur: () => list() }); li.replaceChildren(sure); sure.focus(); } }, icon('M3 5h12M7 5V3h4v2M4.500 5l.7 10h7.600l.7-10M7.500 8v4.500M10.500 8v4.500')); x.setAttribute('aria-label', `${t('drop')}: ${s.name}`);
    const li = el('li', {}, b, go, x); li.dataset.look = s.look; return li; }));
  if (!all.length && !words) say('none'); else if (all.length && words?.[0] === 'none') say(); show(); }
async function share(s) { carry(s.look); try { await navigator.clipboard.writeText(link(s.look)); say('copied'); } catch { const x = $('linkBox'); x.hidden = false; x.value = link(s.look); x.focus(); x.select(); } }
async function drop(s) { say(); if (s.local) local.list = local.list.filter(x => x.name !== s.name); else { const r = await ask({ drop: s.name }); if (r) sets = r; } list(); }
$('keep').onsubmit = async e => {
  e.preventDefault(); if (pack(now).length > 3000) { say('tooMany'); return; } const name = $('name').value.trim().replace(/^[=+\-@\s]+/, '').slice(0, 60); if (!name) { say('giveName'); $('name').focus(); return; } const b = $('save'), look = pack(now), here = () => { local.list = [{ time: Date.now(), name, look }, ...local.list.filter(x => x.name !== name)]; };
  b.disabled = true; say('saving'); const quiet = words, r = where === 'table' || away && keep.get(KEY) || home ? await ask({ save: name, look }) : null; if (r) { sets = r; local.list = local.list.filter(x => x.name !== name); say('saved', { n: name }); await carry(look); } else { here(); if (words === quiet) say('saved', { n: name }); } b.disabled = false; list(); };
$('door').onsubmit = async e => { e.preventDefault(); const k = bareKey($('key').value), b = $('enter'); if (!k) { $('key').focus(); return; } keep.set(KEY, k); b.disabled = true; say('loading'); const r = await ask(); b.disabled = false; if (r) { sets = r; say(); $('key').value = ''; carry(pack(now)); } list(); };

const text = () => { page(); document.title = `${t('tuneTitle')} · Aphelion`; for (const [k, r] of Object.entries(rows)) r.name(t(k)); for (const r of own) r.name(t('p.' + r.part)); for (const c of [...lights.flatMap(q => q.l), ...paints]) c.s.textContent = t('r.' + c.name); for (const b of [...lights.map(q => q.box), $('paints')]) b.setAttribute('aria-label', t('ready')); for (const g of shelves) g.title.textContent = t('g.' + g.name); for (const g of groups) g.title.textContent = t('k.' + g.name); if (words) $('say').textContent = t(...words); };
onLang(() => { text(); list(); }); text(); list(); show();
if (matchMedia('(max-width: 900px) and (orientation: portrait)').matches) groups.forEach((g, i) => { g.d.open = i === 0; });
{ const r = await ask(); if (r) { sets = r; if (words?.[0] === 'none') say(); list(); } }
window.PANEL = { get now() { return now; }, get at() { return at; }, get sets() { return sets; }, put, done, take, go, undo, redo, turnTo, choose, putThing, bring, get word() { return word; }, get thing() { return thing; }, get core() { return core; } };
