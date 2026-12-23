// How many points the picture gets. A card that is too slow gets fewer, and they come back when it has room again.
// Fewer points help only when the card is the limit: a phone that saves its battery shows 30 pictures a second whatever they cost. So after a step down the speed is looked at, and without a gain the step is taken back.
// tick(fps): twice a second; returns the new scale, or null when nothing changes. Test: node arch/test/sharp.mjs
const STEP = .85, FINE = 55, SLOW = 38, LATE = 480;

export function makeSharp(most, least = Math.min(most, .67)) {
  let now = most, low = 0, high = 0, skip = 0, sum = 0, trial = null, floor = SLOW, wait = 12, up = 1e9;
  const go = x => { now = Math.min(Math.max(x, least), most); low = high = sum = 0; skip = 1; return now; };        // skip: the half second in which the buffers were made again says nothing
  return {
    get scale() { return now; },
    tick(fps) {
      up++; if (skip) { skip--; return null; }
      if (trial) {
        trial.n++; trial.sum += fps; if (trial.n < 4) return null; const got = trial.sum / 4, { from, was } = trial; trial = null;
        if (got < was * 1.06) { floor = Math.min(SLOW, got * .85); return go(from); }
        floor = SLOW;        // it helped: the card is the limit
      }
      if (floor < SLOW && fps > SLOW * 1.2) floor = SLOW;        // the limit has gone
      if (fps < floor) { low++; sum += fps; } else low = sum = 0;
      if (low > 4 && now > least + .001) { if (up < 40) wait = Math.min(wait * 4, LATE); trial = { from: now, was: sum / low, n: 0, sum: 0 }; return go(now * STEP); }        // up < 40: the last step up was too much, the next one waits longer
      high = now < most - .001 && fps >= FINE ? high + 1 : 0; if (high >= wait) { up = 0; return go(now / STEP); }
      return null;
    },
  };
}
