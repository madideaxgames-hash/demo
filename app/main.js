// The page: puts the parts together, shows how the loading goes, runs the clock, the seasons and the rain, and draws. The visitor's way through towers, storeys and flats is home.js.
import { makeCore } from '../engine/core.js?v=5942df53';
import { makeMenu, onLang, page, t as say } from '../engine/lang.js?v=5942df53';
import { NAMES } from '../engine/season.js?v=5942df53';
import { makeSharp } from '../engine/sharp.js?v=5942df53';
import './words.js?v=5942df53';
import { furnitureOf, furnitureReady } from '../parts/green/furnish.js?v=5942df53';
import { makeFinish } from './finish.js?v=5942df53';
import { makeHome } from './home.js?v=5942df53';
import { countStats } from './stats.js?v=5942df53';

let far = 0; page(); const $ = id => document.getElementById(id), sat = x => Math.min(Math.max(x, 0), 1), soft = k => k * k * (3 - 2 * k), t0 = performance.now(), progress = x => { const p = $('pro'); far = Math.max(far, x); if (p) p.style.width = `${(far * 100).toFixed(1)}%`; };
const PROJECT = document.querySelector('meta[name=project]')?.content ?? 'aphelion', ORDER = [['street', .35], ['towers', .6], ['green', .85], ['cars', .93], ['people', 1]], SPARE = ['cars', 'people'], nap = ms => new Promise(r => setTimeout(r, ms));
let come = 0, built = 0; const bar = () => progress(.04 + .21 * come + .20 * built); bar();
// all files of the first picture are asked for at once; the parts are built one after another as they come. While the city is being built the line is free again: the furniture and the rooms come then
const files = ORDER.map(([n]) => import(`../parts/${n}/index.js?v=5942df53`)), core = await makeCore({ canvas: $('c'), project: PROJECT, first: async lite => (await Promise.all(files)).flatMap(m => m.files(lite)).concat('assets/ground.webp*'), told: x => { come = x; bar(); } }), { Q, cam, ctl, pipe, lite, season } = core, parts = {}, glassU = pipe.pOut.u;
core.begun.then(async () => { core.early((await import('../parts/furniture/index.js?v=5942df53')).files()); core.early((await import('../parts/interiors/index.js?v=5942df53')).files(core)); }).catch(() => {}); let stand; core.later = new Promise(r => { stand = r; });        // later: all parts stand and have the light of the sky, the furniture of the yard may come

// ------------------------------------------------------------------ the city, one part after another; furniture and rooms after them
core.lights.length = 0;
for (const [i, [n, k]] of ORDER.entries()) { try { parts[n] = core.use(await (await files[i]).build(core, { parts }) ?? {}); } catch (e) { if (!SPARE.includes(n)) throw e; console.error(e); parts[n] = {}; } built = k; bar(); await core.breath(); }        // without cars or people the city opens all the same
let came; const inside = new Promise(r => { came = r; });

// ------------------------------------------------------------------ the bar: time, season, rain
const clock = $('clock'), slider = $('time'), rb = $('rain'), sb = $('season'); let shownTime = -1, glide = null;
function clockStep(dt) { if (glide) { glide.k = Math.min(glide.k + dt / 2.6, 1); core.setTime(glide.a + glide.d * soft(glide.k)); if (glide.k >= 1) glide = null; } const c = core.clock; if (Math.abs(c - shownTime) < .004) return; shownTime = c; const m = Math.round(c * 60) % 1440; clock.textContent = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (document.activeElement !== slider || core.play || glide || season.moving) slider.value = c; }
slider.oninput = () => { glide = null; core.clock = +slider.value; }; const goTo = to => { setPlay(false); let d = to - core.time; if (d > 12) d -= 24; if (d < -12) d += 24; glide = { a: core.time, d, k: 0 }; }, HOURS = [11, 17.4, 20.5]; clock.onclick = () => { const now = glide ? glide.a + glide.d : core.time; goTo(HOURS.find(t => t > now + .1) ?? 11); };      // day, sunset, night in turn, by the sun (core.time)
const setPlay = p => { core.play = p; $('play').setAttribute('aria-label', say(p ? 'pause' : 'play')); $('ico').setAttribute('d', p ? 'M4 2h4v14H4zM10 2h4v14h-4z' : 'M4 2l12 7-12 7z'); }; $('play').onclick = () => { glide = null; setPlay(!core.play); };
const setRain = r => { core.rain(r); rb.setAttribute('aria-pressed', r); }; rb.onclick = () => setRain(!core.raining); rb.setAttribute('aria-pressed', core.raining);
const ICON = ['M9 5.600a3.400 3.400 0 1 0 0 6.800a3.400 3.400 0 0 0 0-6.800zM9 1v1.800M9 15.200V17M1 9h1.800M15.200 9H17M3.340 3.340l1.300 1.300M13.360 13.360l1.300 1.300M3.340 14.660l1.300-1.300M13.360 4.640l1.300-1.300', 'M3 15.200C3.600 7 8 3 15.500 2.500 15.700 10 11.500 14.300 5 13.200M3 15.200C5.500 11.200 8 8.600 11.500 6.500', 'M9 1.200v15.600M2.240 5.100l13.520 7.800M15.760 5.100L2.240 12.900M6.900 2.700L9 4.600l2.100-1.900M6.900 15.300L9 13.400l2.100 1.900M2.300 7.900l2.700-.85-.65-2.750M15.700 7.900L13 7.050l.65-2.750M2.300 10.100l2.700.85-.65 2.750M15.700 10.100l-2.700.85.65 2.750'], DROP = $('rico').getAttribute('d'), SNOW = [[5, 3.2], [12.5, 2.2], [9, 7.2], [3.5, 10.2], [14.5, 9.2], [7, 14.2], [12.5, 14.7]].map(p => `M${p.join(' ')}a.5.5 0 1 0 .01 0`).join('');
function seasonIcon() { const n = NAMES[season.to], t = say(n), r = say(n === 'winter' ? 'snow' : 'rain'); $('sico').setAttribute('d', ICON[season.to]); sb.title = t; sb.setAttribute('aria-label', t); rb.title = r; rb.setAttribute('aria-label', r); $('rico').setAttribute('d', n === 'winter' ? SNOW : DROP); } sb.onclick = () => { season.next(); seasonIcon(); }; seasonIcon();

// ------------------------------------------------------------------ the panels are drawn by the engine as glass, see engine/pipeline.js
const PANELS = ['bar', 'tag', 'card', 'menu', 'fin'].map($);
function glass() { const k = pipe.size.x / Math.max(innerWidth, 2), g = glassU; PANELS.forEach((e, i) => { const r = e.getBoundingClientRect(); g.uG.value[i].set((r.left + r.width / 2) * k, pipe.size.y - (r.top + r.height / 2) * k, r.width / 2 * k, r.height / 2 * k); }); g.uGk.value = k; const s = slider.getBoundingClientRect(); g.uGt.value.set((s.left + 2) * k, (s.right - 2) * k, pipe.size.y - (s.top + s.height / 2) * k); }
const home = makeHome({ core, towers: parts.towers, inside, glass }), menu = makeMenu($('menu')), tag = $('tag'); tag.hidden = false; let fin = null, tagK = 0, menuK = 0, finK = 0, finN = 0; const to = (k, x, t, dt) => k === x ? k : sat(k + (x > k ? dt : -dt) / t);
core.drive = dt => home.drive(dt); core.onSize(() => { home.lens(0, true); glass(); }); { const o = new ResizeObserver(glass); for (const e of PANELS) o.observe(e); }
function panels(dt) {
  const a = glassU.uGa.value; if (tagK !== +home.tagOn) { tagK = to(tagK, +home.tagOn, .28, dt); tag.style.opacity = a.y = soft(tagK); } if (menuK !== +menu.on) glassU.uGm.value = menuK = to(menuK, +menu.on, .2, dt); if (a.z !== home.k) { a.z = home.k; $('bar').style.setProperty('--k', a.z.toFixed(4)); glass(); } if (a.x !== home.bar) $('bar').style.opacity = a.x = home.bar;
  // the panel of the finish is there inside a flat; on a narrow screen it takes the place of the menu while it is open
  const w = fin && home.inside ? 1 : 0, box = $('fin'); if (box.inert !== !w) { box.inert = !w; if (!w) fin?.show(false); } if (finK !== w) { finK = to(finK, w, .28, dt); box.style.opacity = glassU.uGf.value = soft(finK); box.style.visibility = finK ? 'visible' : 'hidden'; } const f = +!!fin?.on; if (finN !== f) glassU.uGn.value = finN = to(finN, f, .2, dt); const m = innerWidth < 480 ? 1 - soft(finN) : 1; if (a.w !== m) $('menu').style.opacity = a.w = m;
}
onLang(() => { seasonIcon(); setPlay(core.play); });

// ------------------------------------------------------------------ frame
let last = performance.now(), acc = 0, frames = 0, fps = 0; const sharp = Q.has('dpr') ? null : makeSharp(core.scale); const stat = $('stat'); stat.hidden = !Q.has('stat');
// The browser calls a busy card's frames in bunches (11, 41, 10 ms) although the screen shows them evenly: with those times everything that moves would jerk. So time goes on in even steps, what they owe is given back little by little, and one long stop is a pause and not a leap
let step = 1 / 60, owed = 0; const pace = dt => { if (dt > Math.max(step * 3.5, .07)) return step; step += (dt - step) * .12; owed += dt - step; const back = Math.max(-step * .3, Math.min(step * .3, owed * .1)); owed -= back; return step + back; };
function frame(dt) { clockStep(dt); home.before(dt); home.lens(dt); core.frame(dt); panels(dt); home.place(); }
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(Math.max((now - last) / 1000, 0), .1); last = now; frame(pace(dt)); frames++; acc += dt; if (acc <= .5) return; fps = frames / acc; frames = 0; acc = 0; if (!stat.hidden) { const i = core.renderer.info.render; stat.textContent = `${fps.toFixed(0)} fps · ${(i.triangles / 1e6).toFixed(2)} M triangles · ${i.calls} draw calls · x${core.scale.toFixed(2)}`; }
  const s = document.hidden ? null : sharp?.tick(fps); if (s) core.scale = s; }        // a weak card gets fewer points, as long as it needs that

// ------------------------------------------------------------------ the first picture
Object.assign(ctl, { minDistance: 9, maxPolarAngle: 1.53, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoRotateSpeed: .35 }); home.start(); if (Q.get('cam')) { const a = Q.get('cam').split(',').map(Number); home.stopSpin(); core.view(a.slice(3, 6), a.slice(0, 3)); }
// Nothing may still be coming when the city appears: the rooms, the shaders and the furniture of the yard are made side by side behind the logo. Not for ever: rooms that fail or are very slow come later, as the yard does;
// then some frames are drawn there, in which the shadows, the mirrors of the glass and the levels of detail settle
const when = {}, mark = n => { when[n] = Math.round(performance.now()); }, here = { inside: false, all: false }; mark('built'); let lit = 0, flats = 0; const wait = () => progress(.45 + .27 * lit + .18 * flats);
// a file of the rooms that did not come is asked for again, later and later; what is there already stays
const yard = parts.green.loaded.catch(e => console.warn('the yard stays empty:', e.message));
let once; const tried = new Promise(r => { once = r; }); (async () => { for (let i = 1; ; i++) try { return await indoors(); } catch (e) { once(); console.warn('the rooms are not all here yet:', e.message); await nap(Math.min(i * 5000, 30000)); } })();
async function indoors() {
  furnitureReady(core).then(() => mark('furniture'), () => {}); parts.furniture ??= await furnitureOf(core);        // its shaders and those of the rooms are made side by side
  if (!parts.interiors) { const I = parts.interiors = core.use(await (await import('../parts/interiors/index.js?v=5942df53')).build(core, { parts })); parts.towers.onCut(q => I.show(q)); fin = makeFinish($('fin'), I.finish); glass(); home.came(I); came(I); here.inside = true; mark('rooms'); }
  const I = parts.interiors; for (const [i, k] of I.kinds.entries()) { await I.prepare([k]); flats = (i + 1) / I.kinds.length; wait(); } mark('flats'); await yard; I.outdoors(parts.green); here.all = true; mark('all'); once(); }
await core.ready(await core.texture('ground.webp'), x => { lit = Math.max(lit, x); wait(); }); mark('light'); stand();
await Promise.race([Promise.all([yard, tried]), nap(25000)]); mark('waited'); progress(.90);
const t1 = performance.now(); if (!Q.has('cold')) await core.warm(x => progress(.90 + .07 * x)); mark('warm'); glass(); for (let i = 0; i < (Q.has('cold') ? 1 : 16); i++) { frame(.016); await core.breath(); } mark('settled'); progress(1); $('load').classList.add('off'); setTimeout(() => $('load').remove(), 1000); last = performance.now(); requestAnimationFrame(loop); const t2 = performance.now();
const first = core.flats.get(Q.get('flat') ?? ''); if (first) setTimeout(() => { home.open(first); if (Q.has('room')) home.enter(); }, 500); else if (!Q.has('cam') && !Q.has('tune')) { home.hint = true; setTimeout(() => { if (home.hint && !home.pick) home.hint = false; }, 9000); }
const stats = countStats(home); inside.then(I => stats?.chose(I.finish));

// for checks from the console (time: by the sun, noon is 12, sunset 18): NSC.time(20), NSC.choose(1, 12), NSC.flat('1-1201', 'view'), NSC.bench()
const gl = core.renderer.getContext(), px = new Uint8Array(4), done = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
window.NSC = { get inside() { return here.inside; }, get all() { return here.all; }, core, parts, home, stats, frame, go: i => goTo(HOURS[i]), get gliding() { return !!glide; }, time: t => { glide = null; core.setTime(t); }, choose: (t, floor, move) => home.choose(t ? { t: t - 1, n: floor - 1 } : null, move), flat: (id, m, move) => home.open(core.flats.get(id), m, move), rain: (r, now) => { core.rain(r, now); rb.setAttribute('aria-pressed', r); }, turn: (i, now) => { core.setSeason(i, now); seasonIcon(); }, get fps() { return fps; }, when, load: { data: t1 - t0 | 0, first: t2 - t1 | 0 },
  bench(k = 40) { frame(.016); done(); const a = performance.now(); for (let i = 0; i < k; i++) frame(.016); done(); return { ms: +((performance.now() - a) / k).toFixed(2), triangles: core.renderer.info.render.triangles, calls: core.renderer.info.render.calls, size: [pipe.size.x, pipe.size.y] }; } };
