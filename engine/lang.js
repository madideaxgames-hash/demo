// The languages of the site: English, Russian, Kazakh. Every text a visitor sees stands here (the statistics: lang_stats.js), the three beside each other.
// {n} is filled in; a list instead of a text: the forms for 1, 2-4 and 5 things (English: 1 and more), Kazakh needs none.
// The language: ?lang=ru in the address, else the one chosen before, else that of the browser, else English.
export const LANGS = [['en', 'English'], ['ru', 'Русский'], ['kk', 'Қазақша']];
const W = {
  title: ['Aphelion in 3D: drag to rotate, scroll to zoom', 'Aphelion в 3D: тяните, чтобы повернуть, прокручивайте, чтобы приблизить', 'Aphelion 3D форматында: бұру үшін сүйреңіз, жақындату үшін айналдырыңыз'],
  menu: ['Menu', 'Меню', 'Мәзір'], language: ['Language', 'Язык', 'Тіл'], close: ['Close', 'Закрыть', 'Жабу'],
  tap: ['Tap any floor of a tower', 'Нажмите на любой этаж башни', 'Мұнараның кез келген қабатын басыңыз'],
  tower: ['Tower {n}', 'Башня {n}', '{n}-мұнара'], floor: ['Floor {n}', 'Этаж {n}', '{n}-қабат'], flat: ['Apartment {n}', 'Квартира {n}', '{n}-пәтер'], flatOne: ['Apartment', 'Квартира', 'Пәтер'],
  below: ['Floor below', 'Этажом ниже', 'Төменгі қабат'], above: ['Floor above', 'Этажом выше', 'Жоғарғы қабат'],
  sameBelow: ['The same apartment a floor below', 'Такая же квартира этажом ниже', 'Төменгі қабаттағы дәл осындай пәтер'], sameAbove: ['The same apartment a floor above', 'Такая же квартира этажом выше', 'Жоғарғы қабаттағы дәл осындай пәтер'],
  play: ['Play time', 'Запустить время', 'Уақытты жүргізу'], pause: ['Pause', 'Пауза', 'Кідірту'], time: ['Time of day', 'Время суток', 'Тәулік уақыты'], clock: ['Day, sunset, night', 'День, закат, ночь', 'Күндіз, ымырт, түн'],
  summer: ['Season: summer', 'Сезон: лето', 'Маусым: жаз'], autumn: ['Season: autumn', 'Сезон: осень', 'Маусым: күз'], winter: ['Season: winter', 'Сезон: зима', 'Маусым: қыс'], rain: ['Rain', 'Дождь', 'Жаңбыр'], snow: ['Snowfall', 'Снегопад', 'Қар жауу'],
  // the card of a flat
  show: ['What to show', 'Что показать', 'Нені көрсету'], inside: ['Inside', 'Внутри', 'Ішінен'], onTower: ['On the tower', 'На башне', 'Мұнарада'], view: ['View', 'Вид', 'Көрініс'],
  available: ['Available', 'Свободна', 'Бос'], reserved: ['Reserved', 'Забронирована', 'Брондалған'], sold: ['Sold', 'Продана', 'Сатылған'], open: ['Open', 'Открыть', 'Ашу'],
  isSold: ['This apartment is sold', 'Эта квартира продана', 'Бұл пәтер сатылған'], isReserved: ['This apartment is reserved', 'Квартира в брони', 'Бұл пәтер брондалған'], price: ['Price on request', 'Цена по запросу', 'Бағасы сұраныс бойынша'],
  copy: ['Copy link', 'Копировать ссылку', 'Сілтемені көшіру'], copied: ['Link copied', 'Скопировано', 'Көшірілді'], noCopy: ['Use the address bar', 'Адрес вверху экрана', 'Мекенжай жоғарыда'],
  enter: ['Enter', 'Войти', 'Кіру'], goto: ['Rooms', 'Комнаты', 'Бөлмелер'],
  area: ['area', 'площадь', 'ауданы'], balcony: ['balcony', 'балкон', 'балкон'], ground: ['above ground', 'над землёй', 'жерден биіктігі'], m: ['{n} m', '{n} м', '{n} м'], m2: ['{n} m²', '{n} м²', '{n} м²'],
  plan: ['Plan of the apartment', 'План квартиры', 'Пәтер жоспары'], north: ['N', 'С', 'С'], fromBalcony: ['View from the balcony, {n} m up', 'Вид с балкона, высота {n} м', 'Балконнан көрініс, биіктігі {n} м'],
  and: ['and', 'и', 'және'],
};
export const add = words => Object.assign(W, words);

const known = l => LANGS.findIndex(([k]) => k === l), KEY = 'aphelion-lang', later = [];
function first() {
  let saved = ''; try { saved = localStorage.getItem(KEY); } catch { /* a private window: only for this time */ }
  for (const l of [new URLSearchParams(location.search).get('lang'), saved, ...(navigator.languages ?? [navigator.language])]) { const i = known(String(l ?? '').slice(0, 2).toLowerCase()); if (i >= 0) return i; } return 0;
}
let at = first(), rules = null; const start = () => { document.documentElement.lang = LANGS[at][0]; rules = new Intl.PluralRules(LANGS[at][0] === 'ru' ? 'ru' : 'en'); }; start();
export const lang = () => LANGS[at][0], locale = () => at ? 'ru' : 'en-GB';        // browsers do not write Kazakh numbers and dates everywhere; the numbers look as in Russian
export const num = (x, digits = 0) => x.toLocaleString(at ? 'ru' : 'en', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export function t(key, q = {}) {
  let s = W[key]?.[at] ?? W[key]?.[0]; if (s === undefined) { console.error('no text for', key); return key; }
  if (Array.isArray(s)) { const k = rules.select(q.n); s = s[Math.min(k === 'one' ? 0 : k === 'few' ? 1 : s.length - 1, s.length - 1)]; }
  return s.replace(/\{(\w+)\}/g, (_, k) => typeof q[k] === 'number' ? num(q[k]) : q[k] ?? '');
}
export const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} ${t('and')} ${a.at(-1)}` : a[0];
// the texts that stand in the page itself: data-t the text, data-ta what a screen reader says, data-tt the hint under the mouse, data-tp the hint in an empty field
export function page(root = document) {
  for (const [a, f] of [['t', (e, s) => { e.textContent = s; }], ['ta', (e, s) => e.setAttribute('aria-label', s)], ['tt', (e, s) => { e.title = s; }], ['tp', (e, s) => { e.placeholder = s; }]]) for (const e of root.querySelectorAll(`[data-${a}]`)) f(e, t(e.dataset[a]));
}
export const onLang = f => { later.push(f); };
export function setLang(l) {
  const i = known(l); if (i < 0) return; try { localStorage.setItem(KEY, l); } catch { /* only for this time */ } const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); }
  if (i === at) return; at = i; start(); page(); for (const f of later) f();
}

// The three lines: a tap opens the choice of the language. The box is already in the page: <div id="menu"></div>; moved: the size of the box has changed
export function makeMenu(box, moved = () => {}) {
  const el = (tag, set, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; }; let on = false;
  const lines = el('button', { id: 'lines', type: 'button' }, el('i', {}), el('i', {}), el('i', {})), head = el('b', { id: 'mHead' }), set = el('div', { id: 'mList' }); set.setAttribute('role', 'radiogroup');
  for (const [l, name] of LANGS) { const b = el('button', { type: 'button', lang: l, onclick: e => { setLang(l); show(false); if (!e.detail) lines.focus({ preventScroll: true }); } }, el('span', { textContent: name })); b.setAttribute('role', 'radio'); b.dataset.l = l; set.append(b); }
  const words = () => { head.textContent = t('language'); set.setAttribute('aria-label', t('language')); lines.setAttribute('aria-label', t(on ? 'close' : 'menu')); for (const b of set.children) b.setAttribute('aria-checked', b.dataset.l === lang()); };
  function show(o) { on = o; box.classList.toggle('open', o); document.documentElement.classList.toggle('menu', o); lines.setAttribute('aria-expanded', o); set.inert = !o; words(); moved(o); }
  lines.onclick = () => show(!on); box.append(lines, head, set); onLang(words); show(false);
  // a tap beside the open menu only closes it
  addEventListener('pointerdown', e => { if (!on || box.contains(e.target)) return; show(false); e.stopPropagation(); }, true);
  addEventListener('keydown', e => { if (on && e.key === 'Escape') { show(false); lines.focus(); e.stopPropagation(); } }, true);
  return { get on() { return on; }, show };
}
