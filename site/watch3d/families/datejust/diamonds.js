// The dial with ten diamonds: round stones in eight-sided gold settings, turned to the centre, at every hour but 12 (the coronet) and 3 (the date),
// and a railroad track with small Roman figures at the hours. Read off Rolex's bare dial 126331-0003 at 30.1 px a mm, each setting turned upright
// and enlarged; checked on 126333-0011 and 126334-0015. All ten settings are one shape.
import { DEG, merge, xform } from '../../kit/geo.js';
import { SETTING_ROOM, SMALL_STONE_ROOM, gemMaterial, setting, smallBrilliant } from '../../kit/gems.js';
import { onCircle } from '../../kit/type.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // ---------------------------------------------------------------------------------------------------------------- the track
  const RING = size.own('diamonds', 'RING', { inner: 13.9, outer: 14.58, line: 0.085, bar: 0.08, open: true });      // [R] the outer circle runs on under SWISS MADE
  const FIGURES = { 0: 'XII', 5: 'I', 10: 'II', 15: 'III', 20: 'IIII', 25: 'V', 35: 'VII', 40: 'VIII', 45: 'IX', 50: 'X', 55: 'XI' };
  const STEP = { II: 0.29, IX: 0.62, XI: 0.62, VI: 0.52 }, HALF_X = 0.2, HALF_V = 0.19, FIGURE_PEN = 0.09;    // [R] from middle to middle of two letters; pen
  function track(x, { railroad }) {
    if (RING.figures === false) { railroad(x, { ...RING }); return; }     // the 36's track is whole, with no figures
    railroad(x, { ...RING, skip: Object.keys(FIGURES).map(Number) });
    x.lineCap = 'butt'; x.lineWidth = FIGURE_PEN;
    const h = RING.outer - RING.inner, line = (a, b) => { x.beginPath(); x.moveTo(a, 0); x.lineTo(b, h); x.stroke(); };
    for (const [minute, text] of Object.entries(FIGURES)) onCircle(x, RING.inner, minute * 6, () => {
      const at = [0]; for (let i = 1; i < text.length; i++) at.push(at[i - 1] + STEP[text[i - 1] + text[i]]);
      const wide = (c) => (c === 'X' ? HALF_X : c === 'V' ? HALF_V : 0), mid = (at[0] - wide(text[0]) + at.at(-1) + wide(text.at(-1))) / 2;
      [...text].forEach((c, i) => {
        const m = at[i] - mid;
        if (c === 'I') line(m, m);
        else if (c === 'V') { line(m, m - HALF_V); line(m, m + HALF_V); } else { line(m - HALF_X, m + HALF_X); line(m + HALF_X, m - HALF_X); }
      });
    });
  }

  // ------------------------------------------------------------------------------------------------------------- the settings
  const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
  // [R] mm; `r` is the mean of 12.06 at 11 and at 1 and 11.92 at 6: Rolex's camera stands a little low. `cut`: how much of a side its corners take, as a share of half the setting's width. Heights are over the dial [E].
  const SET = size.own('diamonds', 'SET', { r: 11.99, half: 1.205, cut: 0.28, stone: 0.735 });
  // From the foot of the outer wall in to the wall round the stone: [half width, share cut off at the corners, height]. The frame inside the
  // broad bevel has more of its corners cut off, so a black gap shows at each corner and nowhere else.
  const STEPS = size.own('diamonds', 'STEPS', [[1.205, 0.28, -0.02], [1.205, 0.28, 0.14], [0.99, 0.3, 0.36], [0.975, 0.3, 0.36], [0.965, 0.3, 0.06], [0.955, 0.55, 0.3], [0.945, 0.56, 0.33]]);
  const PRONG = size.own('diamonds', 'PRONG', { from: 0.88, to: 0.6, wide: 0.27, high: 0.42 });
  const STONE = size.own('diamonds', 'STONE', { table: 0.56, star: 0.78, low: 0.2, rise: 0.17 });                        // shares of its radius; heights over the dial, mm
  const seat = () => setting({ steps: STEPS, prong: PRONG, stone: SET.stone, z: D.dialZ });
  const stone = () => smallBrilliant({ ...STONE, radius: SET.stone, z: D.dialZ });
  const placed = (g, hour) => xform(g, { rz: -hour * 30 * DEG, t: [SET.r * Math.sin(hour * 30 * DEG), SET.r * Math.cos(hour * 30 * DEG), 0] });
  const outlines = HOURS.map((hour) => {
    const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG), a = SET.half, b = a * (1 - SET.cut);
    return [[[a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a], [a, -b]].map(([t, q]) => [t * c + (q + SET.r) * s, (q + SET.r) * c - t * s])];
  });

  const stoneMaterial = (M) => gemMaterial(M, { room: SMALL_STONE_ROOM, share: 0.75, name: 'stone', strength: 4 });

  const diamonds = {
    bars: null, crest: size.own('diamonds', 'CREST', [9.68, 13.33]), raise: 0, track, outlines,        // [R] the coronet of the baton dials, a third of a mm higher
    // one stone of a given radius, its girdle at z = 0, for the set numerals
    roundStone: (r) => stone().translate(0, 0, -(D.dialZ + STONE.low)).scale(r / SET.stone, r / SET.stone, 0.8),
    stoneMaterial,
    make: ({ M, F, relief }) => {
      const each = (make) => merge(HOURS.map((h) => placed(make(), h)));
      return [[each(seat), relief(F.gold, { room: SETTING_ROOM, share: 0.9, name: 'setting' }), 'marker settings'], [each(stone), stoneMaterial(M), 'marker stones']];
    },
  };

  return { diamonds };
};
