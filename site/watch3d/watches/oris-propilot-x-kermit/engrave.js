// The plain grotesque capitals engraved on the back and on the movement's bridges, as centre lines a cutter would follow:
// drawn by eye from the maker's pictures, not taken from a font. Each glyph is [advance, path] in a box one capital tall,
// y up. Used on 2D canvases whose units are millimetres, y up; the caller sets strokeStyle.
const G = {
  A: [0.93, 'M.05 0L.465 .97L.88 0M.19 .33H.74'],
  C: [1.0, 'M.93 .68C.88 .85 .73 .94 .54 .94C.28 .94 .11 .77 .11 .5C.11 .23 .28 .06 .54 .06C.75 .06 .9 .17 .94 .36'],
  D: [1.0, 'M.15 .06V.94H.45C.76 .94 .93 .78 .93 .5C.93 .22 .76 .06 .45 .06Z'],
  E: [0.93, 'M.86 .06H.15V.94H.84M.15 .52H.8'],
  F: [0.85, 'M.15 0V.94H.8M.15 .5H.73'],
  H: [1.0, 'M.15 0V1M.85 0V1M.15 .53H.85'],
  I: [0.39, 'M.195 0V1'],
  J: [0.69, 'M.55 1V.26C.55 .12 .45 .06 .33 .06C.18 .06 .1 .14 .1 .31'],
  K: [0.93, 'M.15 0V1M.84 1L.17 .36M.4 .58L.86 0'],
  L: [0.77, 'M.15 1V.06H.74'],
  M: [1.16, 'M.15 0V1M1.01 0V1M.15 .96L.58 .05L1.01 .96'],
  N: [1.0, 'M.15 0V1M.85 0V1M.15 .96L.85 .04'],
  O: [1.08, 'M.54 .94C.27 .94 .11 .76 .11 .5C.11 .24 .27 .06 .54 .06C.81 .06 .97 .24 .97 .5C.97 .76 .81 .94 .54 .94Z'],
  P: [0.93, 'M.15 0V.94H.56C.74 .94 .83 .85 .83 .71C.83 .57 .74 .48 .56 .48H.15'],
  R: [1.0, 'M.15 0V.94H.6C.79 .94 .87 .85 .87 .72C.87 .58 .78 .5 .6 .5H.15M.6 .5C.76 .49 .83 .42 .84 .28C.85 .14 .85 .05 .9 0'],
  S: [0.93, 'M.8 .7C.79 .86 .68 .94 .46 .94C.25 .94 .13 .85 .13 .72C.13 .58 .25 .54 .47 .49C.71 .44 .84 .39 .84 .25C.84 .12 .7 .06 .48 .06C.24 .06 .1 .15 .09 .33'],
  T: [0.85, 'M.425 0V.94M.03 .94H.82'],
  U: [1.0, 'M.14 1V.36C.14 .16 .27 .06 .5 .06C.73 .06 .86 .16 .86 .36V1'],
  V: [0.93, 'M.05 1L.465 .03L.88 1'],
  W: [1.31, 'M.06 1L.36 .04L.655 .96L.95 .04L1.25 1'],
  Y: [0.93, 'M.05 1L.465 .4L.88 1M.465 .42V0'],
  0: [0.77, 'M.385 .94C.17 .94 .1 .76 .1 .49C.1 .22 .17 .06 .385 .06C.6 .06 .67 .22 .67 .49C.67 .76 .6 .94 .385 .94Z'],
  1: [0.77, 'M.46 0V.96C.42 .8 .32 .74 .14 .73'],
  2: [0.77, 'M.1 .65C.1 .85 .21 .94 .4 .94C.57 .94 .67 .84 .67 .7C.67 .56 .58 .48 .42 .38C.22 .26 .11 .19 .09 .06H.69'],
  3: [0.77, 'M.11 .7C.12 .86 .22 .94 .39 .94C.55 .94 .64 .85 .64 .73C.64 .59 .54 .53 .33 .53C.56 .53 .67 .43 .67 .28C.67 .14 .56 .06 .38 .06C.2 .06 .1 .15 .08 .32'],
  4: [0.77, 'M.53 0V.92L.07 .3H.73'],
  5: [0.77, 'M.63 .94H.21L.14 .48C.21 .56 .29 .6 .39 .6C.56 .6 .67 .49 .67 .33C.67 .17 .56 .06 .38 .06C.21 .06 .1 .14 .08 .29'],
  6: [0.77, 'M.65 .74C.62 .87 .53 .94 .4 .94C.2 .94 .1 .76 .1 .46C.1 .2 .2 .06 .39 .06C.56 .06 .67 .17 .67 .33C.67 .5 .57 .6 .41 .6C.24 .6 .12 .5 .11 .36'],
  7: [0.77, 'M.07 .94H.69C.47 .7 .32 .38 .28 0'],
  8: [0.77, 'M.385 .94C.23 .94 .14 .86 .14 .74C.14 .61 .23 .54 .385 .54C.54 .54 .63 .61 .63 .74C.63 .86 .54 .94 .385 .94ZM.385 .54C.2 .54 .1 .44 .1 .3C.1 .15 .2 .06 .385 .06C.57 .06 .67 .15 .67 .3C.67 .44 .57 .54 .385 .54Z'],
  9: [0.77, 'M.12 .26C.15 .13 .24 .06 .37 .06C.57 .06 .67 .24 .67 .54C.67 .8 .57 .94 .38 .94C.21 .94 .1 .83 .1 .67C.1 .5 .2 .4 .36 .4C.53 .4 .65 .5 .66 .64'],
  '.': [0.39, 'M.195 0V.13'], '-': [0.46, 'M.05 .38H.41'], '/': [0.39, 'M.02 -.02L.37 1.02'], ' ': [0.39, ''],
  '(': [0.46, 'M.38 1.02C.2 .82 .12 .6 .12 .4C.12 .18 .2 -.02 .38 -.22'], ')': [0.46, 'M.08 1.02C.26 .82 .34 .6 .34 .4C.34 .18 .26 -.02 .08 -.22'],
  '\u00a9': [1.02, 'M.51 .95C.26 .95 .06 .75 .06 .5C.06 .25 .26 .05 .51 .05C.76 .05 .96 .25 .96 .5C.96 .75 .76 .95 .51 .95ZM.7 .58C.67 .67 .61 .72 .52 .72C.39 .72 .31 .63 .31 .5C.31 .37 .39 .28 .52 .28C.62 .28 .68 .33 .71 .42'],
  i: [0.31, 'M.155 0V.73M.155 .88V1'],
  s: [0.69, 'M.6 .53C.59 .63 .5 .68 .35 .68C.2 .68 .12 .62 .12 .53C.12 .43 .21 .41 .35 .38C.52 .34 .62 .31 .62 .2C.62 .1 .52 .05 .36 .05C.19 .05 .1 .12 .08 .24'],
  n: [0.77, 'M.13 0V.73M.13 .42C.14 .58 .25 .68 .41 .68C.56 .68 .63 .6 .63 .46V0'],
  e: [0.77, 'M.11 .38H.66C.66 .56 .56 .68 .39 .68C.21 .68 .1 .55 .1 .36C.1 .17 .21 .05 .39 .05C.53 .05 .62 .11 .65 .22'],
  y: [0.69, 'M.05 .73L.35 .03M.64 .73L.33 -.06C.29 -.18 .23 -.22 .09 -.2'],
};
G['\u00d6'] = [G.O[0], `${G.O[1]}M.36 1.08V1.21M.72 1.08V1.21`];

const glyph = ch => { if (!G[ch]) throw new Error(`engrave: no letter ${ch}`); return G[ch]; };

/** Length of a line of text with capitals `cap` tall. `gap` is extra space between letters, in capitals; `squeeze` narrows them. */
export function textWidth(str, cap, gap = 0, squeeze = 1) {
  const c = [...str];
  return (c.reduce((s, ch) => s + glyph(ch)[0] * squeeze, 0) + gap * (c.length - 1)) * cap;
}

function stroke(x, ch, cap, weight, squeeze) {
  const [w, d] = glyph(ch);
  x.save();
  x.scale(cap * squeeze, cap); x.translate(-w / 2, -0.5);
  x.lineWidth = weight; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  if (d) x.stroke(new Path2D(d));
  x.restore();
}

/** A straight line of text, its middle at the origin. weight: the stroke, in capitals. */
export function textLine(x, str, cap, { gap = 0, weight = 0.12, squeeze = 1 } = {}) {
  let at = -textWidth(str, cap, gap, squeeze) / 2;
  for (const ch of str) {
    const w = glyph(ch)[0] * cap * squeeze;
    x.save(); x.translate(at + w / 2, 0); stroke(x, ch, cap, weight, squeeze); x.restore();
    at += w + gap * cap;
  }
}

/** Text on a circle of radius r about the origin, its middle at `deg` clockwise from 12; tops outward, or inward. */
export function textArc(x, str, r, deg, cap, { gap = 0, weight = 0.12, squeeze = 1, inward = false } = {}) {
  let at = -textWidth(str, cap, gap, squeeze) / 2;
  for (const ch of str) {
    const w = glyph(ch)[0] * cap * squeeze, a = (deg + (inward ? -1 : 1) * ((at + w / 2) / r) * 180 / Math.PI) * Math.PI / 180;
    x.save(); x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (inward ? Math.PI : 0)); stroke(x, ch, cap, weight, squeeze); x.restore();
    at += w + gap * cap;
  }
}
