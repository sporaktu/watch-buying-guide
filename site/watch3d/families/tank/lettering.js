// The words cut into the Tank's metal and leather. script(): Cartier's signature, traced off the rose gold back of WGTA0010 from straight
// behind (picture 7, one unit there is a pixel) as strokes of changing width. sans(): the plain capitals and figures beside it, drawn as
// strokes. Both draw into a canvas whose y runs up, in the fill or stroke colour that is set.

// [x, y down from the picture's top, width]; the base line lies at 112, the C is 100 high and the word 370 long
const STROKES = [
  // C: the stroke round, then the hairline that runs into the a
  [[117, 15, 2], [104, 18, 3], [95, 14, 2.5], [84, 12, 2.5], [70, 15.5, 3], [53, 25, 5], [37, 40, 8], [25, 58, 11], [16, 78, 13.5], [13, 92, 13.5], [15, 102, 11], [22, 109, 7], [36, 111.5, 3], [50, 109, 2.6], [66, 101, 2.6], [79, 92, 4]],
  // a: bowl, stem and the way out
  [[129, 69, 3], [124, 63.5, 3], [117, 62, 3], [105, 65, 4], [94, 73, 7], [85, 85, 8.8], [79, 98, 8.8], [80, 107, 7.5], [88, 111, 4], [98, 107.5, 3], [111, 97, 3.6], [121, 84, 4.2], [128, 73, 4.2]],
  [[139.5, 63.5, 8.6], [130, 80, 8.6], [118, 100, 8.4], [117, 107.5, 8], [124, 110.5, 4], [134, 106.5, 3], [147, 95, 3], [160, 80, 3.6], [169, 66, 4]],
  // r
  [[175, 67, 9], [164, 84, 9], [147, 111, 9]],
  [[169, 65, 3], [182, 66, 3], [192, 63.5, 3], [198, 67, 3.6], [200.5, 73, 4]],
  // t
  [[199, 73, 3], [209, 67, 3.6], [221, 54, 4.2], [229, 43, 4.2]], [[234.5, 41.5, 9], [224, 60, 9], [208, 87, 9], [198, 102, 9.6], [199, 109, 8], [206, 110.5, 4], [216, 106, 3], [229, 95, 3], [240, 80, 3.4]], [[227, 61, 3], [237.5, 61, 3]],
  // i
  [[255, 65.5, 9.4], [244, 84, 9.4], [234, 101, 9.4], [235, 108.5, 8], [243, 110, 4], [254, 103, 3], [265, 91, 3.2], [273, 79, 4]],
  // e
  [[281, 90, 3], [295, 86, 3.6], [308, 78, 5], [312.5, 70, 6], [309, 62.5, 4.4], [301, 61.5, 3.4], [290, 66, 4.4], [279, 77, 7], [271.5, 90, 10], [268.5, 101, 11.6], [273, 108.5, 8], [283, 110, 4], [294, 106.5, 3], [310, 95, 3], [325, 82, 3.6], [340, 64.5, 3.6]],
  // r
  [[346, 67, 9.4], [335, 84, 9.4], [318.5, 111, 9.4]], [[340, 63.5, 3], [351, 64, 3]], [[347, 74, 3.6], [358, 66, 3.6], [366, 63, 3], [373, 66, 3.6], [375.5, 72, 4]],
];
const DOTS = [[194.5, 74, 5.4], [263, 48.5, 6.6], [369.5, 73, 6]], TIP = [[119, 13.5], [106, 33.5], [100.5, 17]];
export const SCRIPT_W = 372 / 100;    // the word's length for a C one unit high

const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
/** Cartier in script, its C h high, centred on (cx, cy). grow: how much fatter or thinner than it is, in the same unit as h. */
export function script(x, cx, cy, h, grow = 0) {
  const k = h / 100, X = (u) => cx + (u - 191) * k, Y = (v) => cy + (62 - v) * k;
  for (const s of STROKES) {
    const L = [], R = [], at = (i) => s[Math.min(Math.max(i, 0), s.length - 1)], n = 7, all = [];
    for (let i = 0; i < s.length - 1; i++) for (let j = i ? 1 : 0; j <= n; j++) all.push([0, 1, 2].map((q) => catmull(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], j / n)));
    all.forEach((p, i) => {
      const a = all[Math.max(i - 1, 0)], b = all[Math.min(i + 1, all.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = p[2] / 2 + grow / k / 2;
      const nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]);
    });
    x.beginPath(); for (const [i, p] of [...L, ...R].entries()) (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.closePath(); x.fill();
  }
  for (const [u, v, r] of DOTS) { x.beginPath(); x.arc(X(u), Y(v), r * k + grow / 2, 0, 2 * Math.PI); x.fill(); }
  x.beginPath(); TIP.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.closePath(); x.fill();
}

// [advance, path], one unit high, y up
const O = 'M.4 1 C.16 1 .03 .8 .03 .5 C.03 .2 .16 0 .4 0 C.64 0 .77 .2 .77 .5 C.77 .8 .64 1 .4 1 Z';
const SANS = {
  A: [0.74, 'M.01 0 L.37 1 L.73 0 M.13 .33 L.61 .33'], C: [0.78, 'M.72 .7 C.68 .9 .55 1 .4 1 C.16 1 .03 .8 .03 .5 C.03 .2 .16 0 .4 0 C.57 0 .7 .1 .73 .33'],
  D: [0.78, 'M.05 0 L.05 1 L.35 1 C.6 1 .74 .82 .74 .5 C.74 .18 .6 0 .35 0 Z'], E: [0.67, 'M.62 1 L.05 1 L.05 0 L.64 0 M.05 .53 L.58 .53'], I: [0.1, 'M.05 0 L.05 1'],
  L: [0.58, 'M.05 1 L.05 0 L.56 0'], M: [0.84, 'M.05 0 L.05 1 L.42 .04 L.79 1 L.79 0'], N: [0.73, 'M.05 0 L.05 1 L.68 0 L.68 1'], O: [0.8, O],
  P: [0.7, 'M.05 0 L.05 1 L.42 1 C.62 1 .69 .88 .69 .74 C.69 .58 .6 .47 .42 .47 L.05 .47'],
  R: [0.75, 'M.05 0 L.05 1 L.42 1 C.6 1 .69 .9 .69 .75 C.69 .6 .6 .51 .42 .51 L.05 .51 M.42 .51 C.6 .5 .65 .42 .66 .28 C.67 .15 .67 .05 .72 0'],
  S: [0.68, 'M.62 .77 C.59 .93 .47 1 .33 1 C.15 1 .05 .9 .05 .76 C.05 .59 .2 .56 .34 .52 C.52 .48 .65 .42 .65 .26 C.65 .09 .52 0 .34 0 C.15 0 .03 .09 .02 .28'],
  T: [0.68, 'M0 1 L.68 1 M.34 1 L.34 0'], U: [0.72, 'M.05 1 L.05 .32 C.05 .1 .17 0 .36 0 C.55 0 .67 .1 .67 .32 L.67 1'], W: [0.98, 'M.01 1 L.25 .02 L.49 1 L.73 .02 L.97 1'], X: [0.68, 'M.01 0 L.67 1 M.01 1 L.67 0'],
  0: [0.68, 'M.34 1 C.13 1 .03 .8 .03 .5 C.03 .2 .13 0 .34 0 C.55 0 .65 .2 .65 .5 C.65 .8 .55 1 .34 1 Z'], 1: [0.4, 'M.06 .78 C.18 .8 .28 .88 .3 1 L.3 0'],
  2: [0.62, 'M.04 .72 C.04 .92 .16 1 .31 1 C.47 1 .58 .9 .58 .74 C.58 .55 .44 .47 .28 .34 C.12 .22 .04 .14 .03 0 L.6 0'],
  3: [0.62, 'M.05 .75 C.07 .92 .17 1 .31 1 C.47 1 .56 .9 .56 .76 C.56 .6 .45 .53 .28 .53 C.48 .53 .6 .45 .6 .27 C.6 .1 .48 0 .31 0 C.14 0 .04 .09 .03 .26'], 4: [0.64, 'M.46 0 L.46 1 L.02 .28 L.63 .28'],
  5: [0.62, 'M.55 1 L.14 1 L.08 .5 C.15 .6 .22 .64 .32 .64 C.5 .64 .6 .51 .6 .33 C.6 .13 .48 0 .3 0 C.14 0 .05 .09 .03 .24'],
  6: [0.63, 'M.57 .77 C.55 .92 .46 1 .33 1 C.13 1 .04 .78 .04 .46 C.04 .17 .13 0 .32 0 C.49 0 .6 .13 .6 .31 C.6 .5 .49 .62 .33 .62 C.18 .62 .07 .52 .05 .38'], 7: [0.62, 'M.03 1 L.6 1 C.38 .7 .26 .4 .22 0'],
  8: [0.62, 'M.31 .54 C.16 .54 .08 .63 .08 .77 C.08 .91 .17 1 .31 1 C.45 1 .54 .91 .54 .77 C.54 .63 .46 .54 .31 .54 C.13 .54 .03 .43 .03 .27 C.03 .1 .14 0 .31 0 C.48 0 .59 .1 .59 .27 C.59 .43 .49 .54 .31 .54 Z'],
  9: [0.63, 'M.07 .23 C.09 .08 .18 0 .31 0 C.51 0 .6 .22 .6 .54 C.6 .83 .51 1 .32 1 C.15 1 .04 .87 .04 .69 C.04 .5 .15 .38 .31 .38 C.46 .38 .57 .48 .59 .62'],
  '#': [0.8, 'M.2 0 L.34 1 M.46 0 L.6 1 M.02 .32 L.7 .32 M.08 .68 L.76 .68'], u: [0.56, 'M.05 .72 L.05 .22 C.05 .06 .13 0 .25 0 C.4 0 .5 .1 .5 .28 M.5 .72 L.5 0'], t: [0.4, 'M.2 .95 L.2 .16 C.2 .03 .26 0 .38 .02 M.03 .72 L.38 .72'], ' ': [0.26, ''],
};
/** A line of plain capitals, cap high and width long, its foot at y, centred on x0. weight: the stroke against the cap height. */
export function sans(x, text, x0, y, cap, width, weight = 0.115) {
  const g = [...text].map((c) => SANS[c]), sum = g.reduce((s, q) => s + q[0], 0), k = cap * (1 - weight), gap = (width - cap * weight - sum * k) / Math.max(g.length - 1, 1);
  x.save(); x.lineWidth = weight / (1 - weight); x.lineJoin = 'round'; x.lineCap = 'butt'; x.translate(x0 - width / 2 + cap * weight / 2, y + cap * weight / 2); x.scale(k, k);
  for (const [w, d] of g) { x.stroke(new Path2D(d)); x.translate(w + gap / k, 0); }
  x.restore();
}
