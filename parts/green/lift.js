// What stands on a storey of a tower goes with it when the tower opens: it rises and gets smaller while the storey melts away. hide: { up(), gone() }, see index.js, plant().
// true when the thing has moved since the last time; keeps its place in q
export function moved(q, hide) { const g = hide.gone(), u = hide.up(); if (g === q.off && u === q.up) return false; q.off = g; q.up = u; return true; }
// writes the row at o (engine/field.js: row()) from the same row of the untouched copy
export function lifted(d, base, o, up, gone) { d[o + 1] = gone >= 1 ? -900 : base[o + 1] + up; const s = gone >= 1 ? 1 : Math.max(1 - gone, .02); for (let i = 4; i < 7; i++) d[o + i] = base[o + i] * s; }
