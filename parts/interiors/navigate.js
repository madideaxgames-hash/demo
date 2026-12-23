// Walking over the floor of a flat: a grid of 10 cm that knows how far the nearest thing stands (build.py, ground()).
export const WIDTH = .24;        // half of a visitor
export function navigator(G) {
  const { x: x0, z: z0, w, h, cell: C, d } = G, far = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i] * .02; }, place = i => [x0 + (i % w + .5) * C, z0 + (Math.floor(i / w) + .5) * C];
  // the nearest place where one can stand
  const near = (x, z) => { let best = null, l = 1e9; for (let i = 0; i < d.length; i++) { if (d[i] * .02 < WIDTH + .04) continue; const p = place(i), q = Math.hypot(p[0] - x, p[1] - z); if (q < l) { l = q; best = i; } } return best === null ? null : { i: best, at: place(best), off: l }; };
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let i = 1; i < n; i++) if (far(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < WIDTH - .02) return false; return true; };
  // the way from a to b as a list of points, or null; it keeps away from the furniture where it can
  function way(a, b) {
    const A = near(...a)?.i, B = near(...b)?.i; if (A === undefined || B === undefined) return null; const cost = new Float32Array(w * h).fill(1e9), prev = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), heap = [[0, A]], bx = B % w, bz = Math.floor(B / w); cost[A] = 0;
    const push = q => { let i = heap.push(q) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], q = heap.pop(); if (heap.length) { heap[0] = q; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top[1]; };
    while (heap.length) { const i = pop(); if (i === B) break; if (done[i]) continue; done[i] = 1; const x = i % w, z = Math.floor(i / w);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz, j = Z * w + X; if (!dx && !dz || X < 0 || Z < 0 || X >= w || Z >= h || done[j] || d[j] * .02 < WIDTH) continue; const c = cost[i] + Math.hypot(dx, dz) * (1 + 2.5 * Math.max(.5 - d[j] * .02, 0)); if (c < cost[j]) { cost[j] = c; prev[j] = i; push([c + Math.hypot(X - bx, Z - bz), j]); } } }
    if (prev[B] < 0 && A !== B) return null; const p = []; for (let i = B; i >= 0; i = prev[i]) p.push(place(i)); p.reverse(); p[0] = a; const out = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j])) j--; out.push(p[j]); i = j; } return out; }
  return { far, near: (x, z) => near(x, z)?.at ?? null, way, clear };
}
