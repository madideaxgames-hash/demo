// Rows of single plants for the pictures: studio.html?part=green&show=trees | one&sp=2 | row&sp=0 | low. S.parts.green.grove.force = 90 draws every copy as if it stood 90 m away.
export function showcase(show, core, grove, tree) {
  const { row, rand, Q } = core, s = +(Q.get('sp') ?? 0);
  if (show === 'trees') [0, 1, 2, 3, 4, 6].forEach((s, i) => { for (let v = 0; v < 3; v++) tree(s, (i - 2.5) * 10, 0, -v * 14, v * 2, 1, (v + .3) / 8); });
  if (show === 'one') for (let v = 0; v < 2; v++) tree(s, v * 11 - 5.5, 0, 0, v * 2, 1, (v + .3) / 8);
  if (show === 'row') for (let i = 0; i < 60; i++) tree(s, i % 2 ? 6 : -6, 0, -i * 5, i * 2, 1, rand(i, 2));
  if (show === 'low') { ['feather', 'lavender', 'shrub', 'hydra', 'hydra2', 'ball', 'hedge', 'sedge', 'cover', 'meadow', 'reed', 'trail', 'shrub2', 'feather2', 'lawn'].forEach((k, i) => { for (let j = 0; j < 3; j++) grove.put(k, row((i % 5 - 2) * 2.6 + (j % 2 ? .5 : -.2) * (k !== 'hedge'), k === 'trail' ? 1.2 : 0, -(i / 5 | 0) * 2.8 + j * (k === 'hedge' ? 0 : .45), k === 'hedge' ? 0 : j * 2, 1, rand(i, j))); }); tree(5, -9, 0, -6, 1, 1, .1); tree(5, 9, 0, -6, 2, 1, .2); }
}
