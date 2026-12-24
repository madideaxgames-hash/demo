// The panel of the light and the colours (tune.html). The city beside it is the site itself in a frame; the panel only hands it settings (core.tune) and turns its clock. Nothing here changes the site for others:
// a variant is a text in a link (engine/knobs.js), a set with a name lies in the user's table (or, without its key, in this browser), and the usual light of the site is projects/<project>/look.json.
import './words_tune.js?v=b388887a';
import { KNOBS, SETS, TIMES, clean, pack, unpack, usual } from '../engine/knobs.js?v=b388887a';
import { lang, locale, onLang, page, setLang, t } from '../engine/lang.js?v=b388887a';
const NAMES = ['summer', 'autumn', 'winter'];       // as in engine/season.js, which would bring all of three.js along

const $ = id => document.getElementById(id), el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; }, icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 18 18'); p.setAttribute('d', d); s.append(p); return s; };
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return this[k] ?? null; } }, set(k, v) { this[k] = v; try { localStorage.setItem(k, v); } catch { /* only for this time */ } } }, WORK = 'aphelion-arch-look', LOCAL = 'aphelion-arch-looks', KEY = 'aphelion-arch-stats-key';
const PROJECT = document.querySelector('meta[name=project]')?.content ?? 'aphelion', Q = new URLSearchParams(location.search), frame = $('city');
const base = await fetch(new URL(`../projects/${PROJECT}/look.json`, import.meta.url)).then(r => r.json()).then(q => unpack(q.look)).catch(() => ({}));
let now = unpack(Q.has('look') ? Q.get('look') : keep.get(WORK) ?? pack(base)), at = 0, before = false, core = null, city = null, goal = -1;
const past = [pack(now)], future = [], value = (k, i = at, s = now) => s[TIMES[i]]?.[k] ?? usual(k);

// ------------------------------------------------------------------ the knobs
const hex = v => '#' + v.toString(16).padStart(6, '0'), UNIT = { '%': '%', '°': '°' }, END = 1000, SNAP = 26;
// the usual value stands in the middle of the rail, however far the ends are
const toRail = (k, v) => { const [, lo, mid, hi] = KNOBS[k]; return v > mid ? (v - mid) / (hi - mid) * END : v < mid ? (v - mid) / (mid - lo) * END : 0; }, fromRail = (k, x) => { const [, lo, mid, hi] = KNOBS[k]; return Math.round(Math.abs(x) < SNAP ? mid : x > 0 ? mid + x / END * (hi - mid) : mid + x / END * (mid - lo)); };
const rows = {}, groups = [];
for (const [name, list] of SETS) {
  const box = el('div', { className: 'rows' }), title = el('span'), note = el('small'), many = el('b'), d = el('details', { open: true }, el('summary', {}, title, note, many), box); $('sets').append(d); groups.push({ name, list, d, title, note, many });
  for (const k of list) {
    const [, lo, mid, hi, kind] = KNOBS[k], label = el('label', { htmlFor: 'k-' + k }), back = el('button', { type: 'button', className: 'reset', onclick: () => { put(k, common(k)); done(); } }, icon('M3.500 3.500v4h4M3.900 7.200A5.800 5.800 0 1 1 3.200 10')), row = el('div', { className: 'knob' }, label), r = rows[k] = { row, label, back };
    if (kind === '#') { r.pick = el('input', { type: 'color', id: 'k-' + k, oninput: () => put(k, parseInt(r.pick.value.slice(1), 16)), onchange: () => done() }); r.hex = el('span', { className: 'hex' }); row.append(r.pick, r.hex, back); }
    else {
      r.rail = el('input', { type: 'range', id: 'k-' + k, min: lo < mid ? -END : 0, max: hi > mid ? END : 0, step: 'any', oninput: () => put(k, fromRail(k, +r.rail.value)), onchange: () => done() });
      r.rail.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!s) return; e.preventDefault(); put(k, value(k) + s); done(); };
      r.num = el('input', { type: 'number', min: lo, max: hi, step: 1, onchange: () => { if (r.num.value !== '') put(k, +r.num.value); done(); }, onfocus: () => r.num.select() }); row.append(r.rail, el('span', { className: 'num' }, r.num, el('span', { textContent: UNIT[kind] ?? '' })), back);
    }
    box.append(row);
  }
}
// where a knob goes back to: the light every visitor sees
const common = (k, i = at) => value(k, i, base);
const times = TIMES.map((n, i) => { const b = el('button', { type: 'button', onclick: () => go(i) }); b.setAttribute('role', 'radio'); $('times').append(b); return b; });

const same = (a, b) => pack(a) === pack(b), differs = i => Object.keys(KNOBS).some(k => value(k, i) !== common(k, i));
function show() {
  for (const [k, r] of Object.entries(rows)) {
    const v = value(k), u = common(k); r.row.classList.toggle('changed', v !== u);
    if (r.pick) { r.pick.value = hex(v); r.hex.textContent = v === 0xffffff ? '' : hex(v); continue; }
    const x = toRail(k, v), lo = +r.rail.min, p = q => `${((q - lo) / (+r.rail.max - lo) * 100).toFixed(1)}%`; if (Math.abs(+r.rail.value - x) > .01 && fromRail(k, +r.rail.value) !== v || document.activeElement !== r.rail) r.rail.value = x; r.rail.style.setProperty('--a', p(Math.min(x, 0))); r.rail.style.setProperty('--b', p(Math.max(x, 0))); r.rail.setAttribute('aria-valuetext', `${v}${UNIT[KNOBS[k][4]] ?? ''}`); if (document.activeElement !== r.num || +r.num.value !== v) r.num.value = v;
  }
  for (const g of groups) { const n = g.list.filter(k => value(k) !== common(k)).length; g.many.textContent = n || ''; const off = g.name === 'lights' && at === 0; g.d.classList.toggle('off', off); g.note.textContent = off ? t('notLit') : ''; }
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
  if (w !== city) { city = w; core = w.core; send(); if (goal >= 0) w.go(goal); frame.contentWindow.addEventListener('keydown', keys); if (Q.has('t')) w.time(+Q.get('t')); if (NAMES.indexOf(Q.get('season')) > 0) w.turn(NAMES.indexOf(Q.get('season')), true); if (Q.has('rain')) w.rain(true, true); }
  const s = core.tuned.share, i = s.indexOf(Math.max(...s)); if (i === goal || !w.gliding) goal = -1; if (goal < 0 && i !== at) { at = i; show(); } }, 200);
addEventListener('storage', e => { if (e.key === 'aphelion-lang' && e.newValue) setLang(e.newValue); });       // the language is chosen in the city

// ------------------------------------------------------------------ the link: the light, the hour, the season and the rain
const link = look => { const u = new URL('./', location.href); u.search = u.hash = ''; u.searchParams.set('look', look); if (core) { u.searchParams.set('t', (Math.round(core.time * 100) / 100).toString()); if (core.season.to) u.searchParams.set('season', NAMES[core.season.to]); if (core.raining) u.searchParams.set('rain', '1'); } return u.href.replaceAll('%7E', '~'); };
let told = 0; async function copy(look, b) { const u = link(look), was = b.dataset.t; try { await navigator.clipboard.writeText(u); b.textContent = t('copied'); clearTimeout(told); told = setTimeout(() => { b.textContent = t(was); }, 1800); } catch { const x = $('linkBox'); x.hidden = false; x.value = u; x.focus(); x.select(); } }
$('link').onclick = () => copy(pack(now), $('link'));

// ------------------------------------------------------------------ sets with names: in the table of the statistics when the key is known, else in this browser
const url = document.querySelector('meta[name=stats]').content, away = url.startsWith('http'), home = url.startsWith('.'); let sets = [], where = 'local', words = null;        // home: the server on the laptop, it needs no key
const local = { get list() { try { return JSON.parse(keep.get(LOCAL) ?? '[]').filter(x => typeof x.name === 'string').map(x => ({ ...x, local: true })); } catch { return []; } }, set list(l) { keep.set(LOCAL, JSON.stringify(l.map(({ time, name, look }) => ({ time, name, look })))); } };
const say = (k, q) => { words = k && [k, q]; $('say').textContent = k ? t(k, q) : ''; }, bareKey = s => (/KEY\s*=\s*["'\u201c\u00ab]([^"'\u201d\u00bb]+)/.exec(s)?.[1] ?? s).replace(/^[\s"'\u201c\u201d\u00ab\u00bb]+|[\s"'\u201c\u201d\u00ab\u00bb,;]+$/g, '');
// null: the table cannot do it, and why has been said
async function ask(q = {}) {
  if (!away && !home) return null; if (away && !keep.get(KEY)) { $('door').hidden = false; return null; }
  let r; try { r = await (await fetch(away ? url : './api/looks', { method: 'POST', body: JSON.stringify({ looks: away ? keep.get(KEY) : '', ...q }) })).json(); } catch { say(q.save ? 'noLine' : 'noList'); return null; }
  if (r.error === 'wrong key') { keep.set(KEY, ''); $('door').hidden = false; say('keyBad'); return null; } if (!r.looks) { say(r.error === 'busy' ? q.save ? 'noLine' : 'noList' : 'oldScript'); $('door').hidden = true; return null; }
  $('door').hidden = true; where = 'table'; return r.looks.map(([time, name, look]) => ({ time, name, look: pack(unpack(look)) })); }
function list() {
  const all = [...sets, ...local.list].sort((a, b) => b.time - a.time);
  $('list').replaceChildren(...all.map(s => {
    const when = new Date(s.time).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), b = el('button', { type: 'button', className: 'name', onclick: () => { take(unpack(s.look)); $('name').value = s.name; } }, el('span', { textContent: s.name }), el('small', { textContent: s.local && (away || home) ? `${when}, ${t('onlyHere')}` : when }));
    const go = el('button', { type: 'button', className: 'icon', title: t('copyLink'), onclick: () => share(s) }, icon('M7.500 10.500a3 3 0 0 0 4.300 0l2.700-2.700a3 3 0 0 0-4.300-4.300l-1 1M10.500 7.500a3 3 0 0 0-4.300 0L3.500 10.200a3 3 0 0 0 4.300 4.300l1-1')); go.setAttribute('aria-label', `${t('copyLink')}: ${s.name}`);
    const x = el('button', { type: 'button', className: 'icon', title: t('drop'), onclick: () => { const sure = el('button', { type: 'button', className: 'sure', textContent: t('dropSure', { n: s.name }), onclick: () => drop(s), onblur: () => list() }); li.replaceChildren(sure); sure.focus(); } }, icon('M3 5h12M7 5V3h4v2M4.500 5l.7 10h7.600l.7-10M7.500 8v4.500M10.500 8v4.500')); x.setAttribute('aria-label', `${t('drop')}: ${s.name}`);
    const li = el('li', {}, b, go, x); li.dataset.look = s.look; return li; }));
  if (!all.length && !words) say('none'); else if (all.length && words?.[0] === 'none') say(); show(); }
async function share(s) { try { await navigator.clipboard.writeText(link(s.look)); say('copied'); } catch { const x = $('linkBox'); x.hidden = false; x.value = link(s.look); x.focus(); x.select(); } }
async function drop(s) { say(); if (s.local) local.list = local.list.filter(x => x.name !== s.name); else { const r = await ask({ drop: s.name }); if (r) sets = r; } list(); }
$('keep').onsubmit = async e => {
  e.preventDefault(); const name = $('name').value.trim().replace(/^[=+\-@\s]+/, '').slice(0, 60); if (!name) { say('giveName'); $('name').focus(); return; } const b = $('save'), look = pack(now), here = () => { local.list = [{ time: Date.now(), name, look }, ...local.list.filter(x => x.name !== name)]; };
  b.disabled = true; say('saving'); const quiet = words, r = where === 'table' || away && keep.get(KEY) || home ? await ask({ save: name, look }) : null; if (r) { sets = r; local.list = local.list.filter(x => x.name !== name); say('saved', { n: name }); } else { here(); if (words === quiet) say('saved', { n: name }); } b.disabled = false; list(); };
$('door').onsubmit = async e => { e.preventDefault(); const k = bareKey($('key').value), b = $('enter'); if (!k) { $('key').focus(); return; } keep.set(KEY, k); b.disabled = true; say('loading'); const r = await ask(); b.disabled = false; if (r) { sets = r; say(); $('key').value = ''; } list(); };

const text = () => { page(); document.title = `${t('tuneTitle')} · Aphelion`; for (const [k, r] of Object.entries(rows)) { r.label.textContent = t(k); r.back.title = t('back'); r.back.setAttribute('aria-label', `${t(k)}: ${t('back')}`); r.num?.setAttribute('aria-label', t(k)); } for (const g of groups) g.title.textContent = t('k.' + g.name); if (words) $('say').textContent = t(...words); };
onLang(() => { text(); list(); }); text(); list(); show();
if (matchMedia('(max-width: 900px) and (orientation: portrait)').matches) groups.forEach((g, i) => { g.d.open = i === 0; });
{ const r = await ask(); if (r) { sets = r; if (words?.[0] === 'none') say(); list(); } }
window.PANEL = { get now() { return now; }, get at() { return at; }, get sets() { return sets; }, put, done, take, go, undo, redo, get core() { return core; } };
