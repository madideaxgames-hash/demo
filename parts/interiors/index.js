// The rooms of the towers: show(cut) furnishes the open storey, room is the walk inside a flat, finish the choice of floors, walls and cloth. See README.md.
import { filesOf, loadFlat } from './data.js?v=3011dd0a';
import { makeCut } from './cut.js?v=3011dd0a';
import { makeRoom } from './room.js?v=3011dd0a';
import { finish } from './finish.js?v=3011dd0a';

// the files of the flats: the page asks for them while the city is being built
export const files = core => [...new Set(core.flats.all.map(f => f.kind))].flatMap(filesOf);

export async function build(core, { parts = {}, studio = false } = {}) {
  const F = parts.furniture ?? await (await import('../furniture/index.js?v=3011dd0a')).build(core), towers = parts.towers, load = K => loadFlat(core, F, K), cut = makeCut(core, load, { towers }), used = [...new Set([...core.flats.all, ...cut.halls].map(f => f.kind))], room = makeRoom(core, load, { towers, cut });
  const out = { ground: false, finish, room, load, show: c => cut.show(c), choose: id => cut.choose(id), get chosen() { return cut.chosen; }, cut, check: () => room.check() };
  // a flat type is loaded when a storey with it is opened; the page may fetch all of them early: prepare()
  if (!studio) core.early(used.flatMap(filesOf)); out.prepare = (list = used) => cut.load(list);
  // the balconies of the open storey show the same furniture as inside: the green part leaves out what the towers put there. After prepare(): it asks for the outlines of the flats
  out.outdoors = green => { cut.outdoor = true; return green?.leave?.(cut.takes) ?? 0; };
  if (studio) { const s = (await import('./studio.js?v=3011dd0a')); await s.studio(core, out, towers, used, parts.green); } else { const show = out.show; out.show = c => { if (c) out.prepare((c.open?.length ? [c, ...c.open] : [c]).flatMap(q => cut.types(q.t, q.n))).then(() => setTimeout(room.warm, 700)); show(c); }; }
  let dressed = false; room.follow(() => dressed); out.step = dt => { if (room.busy) return; dressed = finish.step(dt); if (!room.on) cut.step(dt, dressed); }; return out;
}
