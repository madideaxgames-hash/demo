// What a visitor may choose for a flat: floor, walls, cloth of the sofa, of the chairs, of the curtains. Names in English, Russian and Kazakh; colours are shares of light given back (linear), not of the screen.
// finish.js draws it. The words of the page address (?floor=, ?walls=, ?sofa=, ?chairs=, ?curtains=) are the keys below; floor is <pattern>-<colour>.
export const PATTERNS = { planks: 'wood', herringbone: 'wood', chevron: 'wood', tile: 'stone', marble: 'marble' };
// two tones: of the darkest and the lightest board; of a tile and its joints; of a marble and its veins
export const FLOORS = {
  wood: { bleached: [[.56, .485, .385], [.68, .605, .49]], oak: [[.42, .275, .155], [.56, .385, .23]], honey: [[.40, .195, .085], [.52, .275, .125]], greyed: [[.30, .265, .222], [.42, .38, .325]], walnut: [[.185, .102, .054], [.285, .165, .09]], wenge: [[.058, .040, .029], [.105, .072, .052]] },
  stone: { white: [[.74, .725, .69], [.42, .41, .39]], sand: [[.57, .475, .36], [.33, .27, .20]], grey: [[.41, .398, .378], [.21, .21, .205]], graphite: [[.095, .098, .105], [.034, .035, .037]] },
  marble: { white: [[.80, .79, .77], [.33, .33, .34]], cream: [[.70, .60, .46], [.40, .26, .14]], green: [[.050, .125, .088], [.52, .62, .55]], black: [[.027, .027, .030], [.66, .61, .52]] },
};
export const WALLS = { warm: [.775, .75, .705], cream: [.74, .655, .51], sand: [.55, .455, .345], clay: [.50, .34, .24], grey: [.46, .46, .455], sage: [.36, .41, .32], dusty: [.295, .355, .41], graphite: [.085, .089, .097] };
const CLOTH = { sand: [.47, .365, .25], grey: [.28, .28, .28], graphite: [.058, .061, .068], olive: [.13, .135, .062], green: [.050, .105, .072], blue: [.060, .095, .165], terracotta: [.36, .15, .086], mustard: [.44, .272, .080] };
// null: the colours the flat was furnished with
export const SOFA = { design: null, cream: [.70, .64, .55], ...CLOTH };
export const CHAIRS = { design: null, cream: [.70, .64, .55], ...CLOTH };
export const CURTAINS = { design: null, white: [.84, .82, .78], sand: [.60, .49, .36], grey: [.42, .42, .42], graphite: [.075, .078, .085], sage: [.33, .38, .29], blue: [.12, .17, .26], terracotta: [.46, .22, .13] };
export const PARTS = ['floor', 'walls', 'sofa', 'chairs', 'curtains'], FIRST = { floor: 'planks-oak', walls: 'warm', sofa: 'design', chairs: 'design', curtains: 'design' };
export const LISTS = { walls: WALLS, sofa: SOFA, chairs: CHAIRS, curtains: CURTAINS };
export const known = (part, x) => { if (typeof x !== 'string') return false; if (part === 'floor') { const [p, c, more] = x.split('-'); return more === undefined && Object.hasOwn(PATTERNS, p) && Object.hasOwn(FLOORS[PATTERNS[p]], c ?? ''); } return Object.hasOwn(LISTS[part] ?? {}, x); };

const N = (en, ru, kk) => ({ en, ru, kk });
export const NAMES = {
  finish: N('Finish', 'Отделка', 'Әрлеу'), reset: N('Back to the original finish', 'Вернуть как было', 'Бастапқы күйіне қайтару'), pattern: N('Pattern', 'Рисунок', 'Өрнек'), colour: N('Colour', 'Цвет', 'Түсі'),
  floor: N('Floor', 'Пол', 'Еден'), walls: N('Walls', 'Стены', 'Қабырға'), sofa: N('Sofa', 'Диван', 'Диван'), chairs: N('Chairs and cushions', 'Стулья и подушки', 'Орындықтар мен жастықтар'), curtains: N('Curtains', 'Шторы', 'Перде'),
  planks: N('Planks', 'Доска', 'Тақтай'), herringbone: N('Herringbone', 'Ёлочка', 'Шырша'), chevron: N('Chevron', 'Французская ёлочка', 'Француз шыршасы'), tile: N('Large tile', 'Крупная плитка', 'Ірі плитка'), marble: N('Marble', 'Мрамор', 'Мәрмәр'),
  bleached: N('Bleached oak', 'Белёный дуб', 'Ағартылған емен'), oak: N('Natural oak', 'Натуральный дуб', 'Табиғи емен'), honey: N('Honey oak', 'Медовый дуб', 'Бал түсті емен'), greyed: N('Grey oak', 'Серый дуб', 'Сұр емен'), walnut: N('Walnut', 'Орех', 'Жаңғақ'), wenge: N('Wenge', 'Венге', 'Венге'),
  white: N('White', 'Белый', 'Ақ'), warm: N('Warm white', 'Тёплый белый', 'Жылы ақ'), cream: N('Cream', 'Кремовый', 'Крем түсті'), sand: N('Sand', 'Песочный', 'Құм түсті'), clay: N('Clay', 'Глина', 'Саз түсті'), grey: N('Grey', 'Серый', 'Сұр'), graphite: N('Graphite', 'Графит', 'Графит'), black: N('Black', 'Чёрный', 'Қара'),
  olive: N('Olive', 'Оливковый', 'Зәйтүн түсті'), green: N('Deep green', 'Тёмно-зелёный', 'Қою жасыл'), sage: N('Sage', 'Шалфей', 'Сұр-жасыл'), dusty: N('Dusty blue', 'Пыльно-голубой', 'Сұр-көк'), blue: N('Blue', 'Синий', 'Көк'), terracotta: N('Terracotta', 'Терракота', 'Терракота'), mustard: N('Mustard', 'Горчичный', 'Қыша түсті'), design: N('As designed', 'Как в проекте', 'Жобадағыдай'),
};
