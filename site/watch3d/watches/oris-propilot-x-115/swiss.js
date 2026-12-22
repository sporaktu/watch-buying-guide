// The watch's print and engravings are set in a Swiss grotesque; the site carries only Jost, whose O, C, G, S and figures
// are of another kind. So the letters this watch needs are drawn here as strokes of one weight, by eye from the maker's
// pictures. Condensing a line changes the letters' widths and leaves the weight of the stroke alone.
// Each glyph: its outer width for a cap height of 1, the room at its left and right, and its strokes. A stroke's points lie in
// the box of middle lines, 0 to 1 each way; -1 and 2 stand for a little beyond the letter's edge, where the stroke is cut off.
const BOWL = 'M 0 1 L .58 1 C .84 1 .94 .89 .94 .74 C .94 .59 .84 .48 .58 .48 L 0 .48', STEM = 'M 0 -1 L 0 2';
const SIX = 'M .94 .75 C .9 .92 .76 1 .55 1 C .18 1 0 .78 0 .44 C 0 .14 .2 0 .5 0 C .82 0 1 .14 1 .32 C 1 .51 .82 .63 .53 .63 C .26 .63 .06 .52 .01 .36';
const turned = (s) => s.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${(1 - a).toFixed(3)} ${(1 - b).toFixed(3)}`);
const G = {
  A: [0.9, 0.005, 0.005, ['M -.05 -1 L .5 1.06 L 1.05 -1', 'M .17 .29 L .83 .29']],
  B: [0.79, 0.1, 0.05, [STEM, 'M 0 1 L .56 1 C .82 1 .91 .9 .91 .77 C .91 .63 .82 .54 .56 .54 L 0 .54', 'M .56 .54 C .88 .54 1 .43 1 .27 C 1 .1 .87 0 .58 0 L 0 0']],
  C: [0.88, 0.055, 0.05, ['M .95 .69 C .9 .89 .74 1 .52 1 C .2 1 0 .8 0 .5 C 0 .2 .2 0 .52 0 C .77 0 .95 .13 .99 .36']],
  D: [0.84, 0.1, 0.055, [STEM, 'M 0 1 L .42 1 C .8 1 1 .8 1 .5 C 1 .2 .8 0 .42 0 L 0 0']],
  E: [0.73, 0.1, 0.045, [STEM, 'M 0 1 L .97 1', 'M 0 .53 L .91 .53', 'M 0 0 L 2 0']],
  F: [0.69, 0.1, 0.03, [STEM, 'M 0 1 L 2 1', 'M 0 .51 L .86 .51']],
  G: [0.91, 0.055, 0.08, ['M .93 .7 C .88 .9 .73 1 .52 1 C .2 1 0 .8 0 .5 C 0 .2 .2 0 .5 0 C .74 0 .93 .12 1 .3', 'M .55 .46 L 1 .46 L 1 -1']],
  H: [0.78, 0.1, 0.1, [STEM, 'M 1 -1 L 1 2', 'M 0 .52 L 1 .52']],
  I: [0, 0.11, 0.11, [STEM]],
  J: [0.6, 0.03, 0.09, ['M 1 2 L 1 .3 C 1 .1 .84 0 .52 0 C .18 0 0 .11 0 .34']],
  L: [0.64, 0.1, 0.03, [STEM, 'M 0 0 L 2 0']],
  M: [0.96, 0.1, 0.1, [STEM, 'M 1 -1 L 1 2', 'M .02 1.1 L .5 -.02 L .98 1.1']],
  N: [0.79, 0.1, 0.1, [STEM, 'M 1 -1 L 1 2', 'M -.02 1.06 L 1.02 -.06']],
  O: [0.98, 0.05, 0.05, ['M .5 1 C .8 1 1 .8 1 .5 C 1 .2 .8 0 .5 0 C .2 0 0 .2 0 .5 C 0 .8 .2 1 .5 1 Z']],
  P: [0.77, 0.1, 0.03, [STEM, BOWL.replaceAll('.48', '.45').replace('.59', '.57')]],
  R: [0.82, 0.1, 0.03, [STEM, BOWL, 'M .58 .48 C .86 .48 .91 .37 .92 .22 C .93 .1 .93 .04 1 -1']],
  S: [0.79, 0.05, 0.05, ['M .92 .7 C .9 .9 .74 1 .49 1 C .22 1 .05 .9 .05 .74 C .05 .59 .2 .55 .5 .5 C .8 .45 1 .41 1 .25 C 1 .09 .8 0 .51 0 C .2 0 .01 .1 0 .32']],
  T: [0.79, 0.02, 0.02, ['M -1 1 L 2 1', 'M .5 -1 L .5 1']],
  U: [0.78, 0.1, 0.1, ['M 0 2 L 0 .34 C 0 .12 .18 0 .5 0 C .82 0 1 .12 1 .34 L 1 2']],
  V: [0.86, 0.005, 0.005, ['M -.05 2 L .5 -.05 L 1.05 2']],
  W: [1.26, 0.01, 0.01, ['M -.02 2 L .25 -.05 L .5 1.06 L .75 -.05 L 1.02 2']],
  X: [0.86, 0.01, 0.01, ['M -.06 -1 L .98 2', 'M 1.06 -1 L .02 2']],
  Y: [0.86, 0.005, 0.005, ['M -.06 2 L .5 .42 L 1.06 2', 'M .5 -1 L .5 .45']],
  0: [0.68, 0.045, 0.045, ['M .5 1 C .85 1 1 .8 1 .5 C 1 .2 .85 0 .5 0 C .15 0 0 .2 0 .5 C 0 .8 .15 1 .5 1 Z']],
  1: [0.42, 0.08, 0.17, ['M 1 -1 L 1 2', 'M .02 .72 C .5 .73 .86 .8 .96 1.02']],
  2: [0.68, 0.045, 0.05, ['M .03 .66 C .03 .88 .2 1 .51 1 C .8 1 .98 .89 .98 .71 C .98 .52 .8 .43 .54 .29 C .22 .12 .03 .1 .01 0 L 2 0']],
  3: [0.68, 0.04, 0.045, ['M .04 .72 C .06 .9 .22 1 .49 1 C .77 1 .93 .9 .93 .75 C .93 .6 .78 .53 .38 .53 L .5 .53 C .84 .53 1 .43 1 .27 C 1 .1 .8 0 .5 0 C .18 0 0 .1 0 .32']],
  4: [0.7, 0.03, 0.045, ['M .74 -1 L .74 2', 'M .72 1.02 L .02 .28 L 2 .28']],
  5: [0.68, 0.045, 0.045, ['M .95 1 L .19 1 L .06 .47 C .18 .59 .33 .64 .5 .64 C .8 .64 1 .52 1 .33 C 1 .12 .8 0 .48 0 C .2 0 .02 .1 0 .28']],
  6: [0.68, 0.045, 0.045, [SIX]],
  7: [0.67, 0.05, 0.04, ['M -1 1 L 1 1 C .62 .7 .36 .36 .32 -1']],
  8: [0.68, 0.045, 0.045, ['M .5 1 C .78 1 .93 .9 .93 .765 C .93 .63 .78 .535 .5 .535 C .22 .535 .07 .63 .07 .765 C .07 .9 .22 1 .5 1 Z', 'M .5 .535 C .82 .535 1 .43 1 .27 C 1 .1 .82 0 .5 0 C .18 0 0 .1 0 .27 C 0 .43 .18 .535 .5 .535 Z']],
  9: [0.68, 0.045, 0.045, [turned(SIX)]],
  '(': [0.3, 0.07, 0.03, ['M 1.1 1.24 C -.32 .8 -.32 .02 1.1 -.42'], 1], ')': [0.3, 0.03, 0.07, ['M -.1 1.24 C 1.32 .8 1.32 .02 -.1 -.42'], 1],
  '.': [0, 0.11, 0.11, ['M 0 -1 L 0 .08']], '·': [0, 0.11, 0.11, ['M 0 .4 L 0 .54']], '/': [0.4, 0, 0, ['M -.12 -.06 L 1.12 1.06'], 1], '-': [0.36, 0.06, 0.06, ['M -1 .38 L 2 .38']],
};
const SPACE = 0.38;

/**
 * Where every letter of a line goes: [{ x0, w, paths, open }], in mm, the line centred on 0 and the capitals from 0 to cap.
 * weight: of the stroke, as a share of the cap height. width: how far the letters are drawn in (1 = as drawn). fit: total
 * length in mm; it sets the width, or the spacing when a width is given too. tracking: extra room, in cap heights.
 */
export function layout(str, cap, { weight = 0.135, width, fit, tracking = 0 } = {}) {
  const list = [...str], t = weight, body = (c) => (c === ' ' ? SPACE : Math.max(G[c][0], t)), room = (c) => (c === ' ' ? 0 : G[c][1] + G[c][2]);
  for (const c of list) if (c !== ' ' && !G[c]) throw new Error(`swiss.js has no letter ${c}`);
  const ends = (list[0] === ' ' ? 0 : G[list[0]][1]) + (list.at(-1) === ' ' ? 0 : G[list.at(-1)][2]), sum = (f) => list.reduce((a, c) => a + f(c), 0);
  // stems keep their weight, so only what is wider than a stem is drawn in
  const give = sum(c => body(c) - (c === ' ' ? 0 : t) + room(c)) - ends, stems = sum(c => (c === ' ' ? 0 : t));
  let k = width ?? 1, track = tracking;
  if (fit && width === undefined) k = (fit / cap - stems - track * (list.length - 1)) / give; else if (fit) track = (fit / cap - stems - k * give) / Math.max(1, list.length - 1);
  const total = stems + k * give + track * (list.length - 1), out = []; let x = -total / 2 - k * (list[0] === ' ' ? 0 : G[list[0]][1]);
  for (const c of list) {
    if (c === ' ') { x += k * SPACE + track; continue; }
    const [, l, r, paths, open] = G[c], w = t + k * (body(c) - t); x += k * l;
    const X = (u) => (u === -1 ? -0.2 : u === 2 ? w + 0.2 : t / 2 + u * (w - t)), Y = (v) => (v === -1 ? -0.2 : v === 2 ? 1.2 : t / 2 + v * (1 - t));
    // a slanted stroke that runs past the edge keeps its slope
    const along = (p, q) => { const a = [t / 2 + p[0] * (w - t), p[1]], b = [t / 2 + q[0] * (w - t), t / 2 + q[1] * (1 - t)], edge = p[1] < 0 ? 0 : 1, m = (a[0] - b[0]) / (edge - b[1] || 1), y = p[1] < 0 ? -0.2 : 1.2; return [b[0] + m * (y - b[1]), y]; };
    out.push({ x0: x * cap, w: w * cap, open: !!open, paths: paths.map(s => {
      const ops = s.match(/[MLCZ][^MLCZ]*/g).map(o => { const n = o.slice(1).trim().split(/\s+/).filter(Boolean).map(Number), p = []; for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]); return [o[0], p]; });
      return ops.map(([o, p], i) => [o, p.map(q => {
        const next = o === 'M' ? ops[i + 1] : ops[i - 1], other = next && next[1].at(o === 'M' ? 0 : -1);
        if ((q[1] === -1 || q[1] === 2) && other && next[0] !== 'C' && o !== 'C' && Math.abs(other[0] - q[0]) > 1e-6) { const v = along(q, other); return [v[0] * cap, v[1] * cap]; }
        return [X(q[0]) * cap, Y(q[1]) * cap];
      })]);
    }) });
    x += w + k * r + track;
  }
  return { glyphs: out, total: total * cap, line: t * cap };
}

function draw(x, g, cap, line) {
  x.save();
  if (!g.open) { x.beginPath(); x.rect(0, 0, g.w, cap); x.clip(); }
  x.lineWidth = line; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 6;
  for (const path of g.paths) {
    x.beginPath();
    for (const [o, p] of path) if (o === 'M') x.moveTo(...p[0]); else if (o === 'L') x.lineTo(...p[0]); else if (o === 'C') x.bezierCurveTo(...p.flat()); else x.closePath();
    x.stroke();
  }
  x.restore();
}
/** Draw a line centred on the origin (mm, +Y up) in the context's fillStyle, as the kit's letters(). Returns its length. */
export function swiss(x, str, cap, opts = {}) {
  const l = layout(str, cap, opts); x.strokeStyle = x.fillStyle;
  for (const g of l.glyphs) { x.save(); x.translate(g.x0, -cap / 2); draw(x, g, cap, l.line); x.restore(); }
  return l.total;
}
/** The same along a circle about the origin, centred on clock angle deg; r goes through the letters' middle. inward: tops toward the centre. */
export function arcSwiss(x, str, r, deg, cap, opts = {}) {
  const l = layout(str, cap, opts), dir = opts.inward ? -1 : 1; x.strokeStyle = x.fillStyle;
  for (const g of l.glyphs) {
    const a = deg * Math.PI / 180 + dir * (g.x0 + g.w / 2) / r;
    x.save(); x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (opts.inward ? Math.PI : 0)); x.translate(-g.w / 2, -cap / 2); draw(x, g, cap, l.line); x.restore();
  }
  return l.total;
}
