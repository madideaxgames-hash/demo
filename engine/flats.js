// Where every flat stands. A flat is drawn once in plan.json, in the frame of its tower; here are its copies: number, storey, level and the way from the plan to the world.
export function makeFlats(plan, site) {
  const all = [], by = new Map();
  plan.towers.forEach((T, t) => T.flats.forEach(([number, n, i, kind]) => {
    const S = plan.storeys[T.storeys[n]], q = S.flats[i], c = S.centre ?? [0, 0], s = q.turn ? -1 : 1, id = `${T.name}-${number}`, f = plan.flats[q.flat];
    const local = (x, z) => [s * (x + q.shift[0]) + c[0], s * (z + q.shift[1]) + c[1]], o = local(0, 0), w = site.world(T.at[0] + o[0], T.at[1] + o[1]);
    // origin and yaw: the matrix of the flat; a point of the plan (x, z) at the height y over the floor is world(x, y, z)
    const flat = { id, number, t, n, i, kind: q.flat, plan: f, y: T.y[n], turn: q.turn, shift: q.shift, area: f.area, balcony: f.balcony_area, bedrooms: f.bedrooms, origin: [w[0], T.y[n], w[1]], yaw: site.yaw + (s < 0 ? Math.PI : 0), local,
      world: (x, y, z) => { const [a, b] = local(x, z), [X, Z] = site.world(T.at[0] + a, T.at[1] + b); return [X, T.y[n] + y, Z]; } };
    all.push(flat); by.set(id, flat); }));
  return { all, get: id => by.get(id) ?? null, on: (t, n) => all.filter(f => f.t === t && f.n === n), middle: t => site.world(...plan.towers[t].at) };
}
