// What tells the two versions apart (models.js), all of it on the dial side: marks, numerals, print, date and the seconds hand.
// Every figure is [R], read on Sinn's own front pictures of the two watches, which have one scale and one middle (23.12 px/mm);
// research/watch3d/sinn-556-i.md has the readings. mm, +y toward 12; angles are clock degrees. No three.js.
//
//   sheen    the dial's finish: 'gloss' or 'matte'
//   mark     the 48 minute marks: white print, they do not glow. from r0 to r1, w wide
//   hour     the twelve hour bars, white lume. short: those that begin further out, and where
//   numerals the 556 A's figures, white lume like the bars (numerals.js)
//   date     the window's edges, how tall the figures are and how broad their pen
//   script   the middle and foot of the Sinn script, and its width
//   text     the lines of small print
//   second   the seconds hand beyond its black hub: 'white' or 'red'
const MADE = [
  // on the foot of the dial, reading upright: "Made in" left of 6, "Germany" right of it (clock angles of their middles)
  { t: 'Made in', r: 12.87, deg: 191.2, cap: 0.45, fit: 2.9, weight: 0.16 },
  { t: 'Germany', r: 12.87, deg: 167.55, cap: 0.45, fit: 3.05, weight: 0.16 },
];

export const FACES = {
  // 556 I. The lines of text follow the photographs of a real dial, whose letters are bolder and closer than Sinn's picture has them
  '556.010': {
    sheen: 'gloss',
    mark: { r0: 13.58, r1: 15.0, w: 0.38 },
    hour: { r0: 10.97, r1: 15.01, w: 0.92, high: 0.09, short: { 3: 11.96 } },   // the one at 3 is cut short for the date
    date: { x0: 8.88, x1: 11.65, y0: -1.06, y1: 1.06, ink: 1.52, pen: 0.185, z: 3.62 },
    script: { x: -0.42, y: 5.93, w: 6.45 },
    text: [{ t: 'AUTOMATIK', y: -6.55, ink: 0.66, pen: 0.125, fit: 6.4, squeeze: 1.5 }, ...MADE],
    second: 'white',
  },
  // 556 A RS. There is no AUTOMATIK on this dial, and the date stands upright between 4 and 5
  '556.0141': {
    sheen: 'matte',
    mark: { r0: 13.55, r1: 15.0, w: 0.425 },
    hour: { r0: 10.95, r1: 15.02, w: 0.93, high: 0.09, short: { 0: 12.85, 3: 12.85, 6: 12.85, 9: 12.85 } },
    numerals: [
      { figure: 2, at: [0.457, 10.308], one: { at: [-1.945, 10.25], w: 0.66, h: 3.79 } },
      { figure: 3, at: [10.22, 0.054] },
      { figure: 6, at: [0.045, -10.207] },
      { figure: 9, at: [-10.33, -0.064] },
    ],
    date: { x0: 6.17, x1: 8.27, y0: -8.05, y1: -6.45, ink: 1.21, pen: 0.17, z: 3.62 },
    script: { x: -0.235, y: 4.77, w: 6.01 },
    text: MADE,
    second: 'red',
  },
};
