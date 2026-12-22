// The lettering behind the glass that no typeface has: SEIKO in the firm's slab letters (twice: small and strong on the rotor,
// wide and lighter on the glass), the 5 of 2019, and the horseshoe mark. The rotor's were read at 560 px a mm off a square-on
// cut of the bare-movement picture, the glass's off the unrolled print of the case-back picture. Millimetres. No three.js.
import { trace } from './movement-shapes.js';

const DEG = Math.PI / 180;
/** A stroke: its middle line [x, y, width] made smooth, and its outline. */
export function stroke(pen, n = 8) {
  const mid = [], at = i => pen[Math.max(0, Math.min(pen.length - 1, i))];
  for (let i = 0; i < pen.length - 1; i++) for (let k = 0; k < n + (i === pen.length - 2 ? 1 : 0); k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    mid.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  const side = s => mid.map((p, i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - s * (b[1] - a[1]) / l * p[2] / 2, p[1] + s * (b[0] - a[0]) / l * p[2] / 2]; });
  return [...side(-1), ...side(1).reverse()];
}
const box = (x0, y0, x1, y1, r) => trace([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);
const oval = (x, y, rx, ry, n = 56) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });

// Each letter: a list of { loop, hole? } on the baseline y = 0, x from its own left edge.
const I = ({ w, H, stem, slab, r }) => { const a = (w - stem) / 2, b = (w + stem) / 2; return [{ loop: trace([[0, 0, r], [w, 0, r], [w, slab, r], [b, slab, r], [b, H - slab, r], [w, H - slab, r], [w, H, r], [0, H, r], [0, H - slab, r], [a, H - slab, r], [a, slab, r], [0, slab, r]]) }]; };
const E = ({ w, H, x, stem, slab, end, drop, rise, arm, mid, midEnd, r }) => [{ loop: trace([ // arm: the middle bar's foot and top; mid: where its serif starts and ends, midEnd: its foot and top
  [0, 0, r], [w, 0, r], [w, rise, r], [w - end, rise, r], [w - end, slab, r], [x + stem, slab, r], [x + stem, arm[0], r], [mid[0], arm[0], r], [mid[0], midEnd[0], r], [mid[1], midEnd[0], r], [mid[1], midEnd[1], r], [mid[0], midEnd[1], r], [mid[0], arm[1], r],
  [x + stem, arm[1], r], [x + stem, H - slab, r], [w - end, H - slab, r], [w - end, H - drop, r], [w, H - drop, r], [w, H, r], [0, H, r], [0, H - slab, r], [x, H - slab, r], [x, slab, r], [0, slab, r]]) }];
const K = ({ w, H, x, stem, slab, left, right, up, down, crotch, foot, r }) => [{ loop: trace([ // up: the upper leg's top edge at the stem, its foot edge there; crotch: where the legs part, left and right
  [0, 0, r], [left, 0, r], [left, slab, r], [x + stem, slab, r], [x + stem, up[1], .01], [crotch[0][0], crotch[0][1], .01], [foot[0], slab, r * .5], [right, slab, r], [right, 0, r], [w, 0, r], [w, slab, r], [foot[1], slab, r],
  [crotch[1][0], crotch[1][1], .01], [down[1], H - slab, r], [w, H - slab, r], [w, H, r], [right, H, r], [right, H - slab, r * .6], [down[0], H - slab, .01], [x + stem, up[0], .01], [x + stem, H - slab, r], [left, H - slab, r], [left, H, r], [0, H, r], [0, H - slab, r], [x, H - slab, r], [x, slab, r], [0, slab, r]]) }];
const O = ({ w, H, over, side, top }) => [{ loop: oval(w / 2, H / 2, w / 2, H / 2 + over), hole: oval(w / 2, H / 2, w / 2 - side, H / 2 + over - top) }];
const S = ({ pen, serifs, r }) => [{ loop: stroke(pen) }, ...serifs.map(s => ({ loop: box(...s, r) }))];

const small = { H: 1, slab: .155, r: .035 };
/** On the rotor: the letters stand on y = -7.03, caps 1.0 tall. [left edge, letter] */
export const ROTOR_WORD = { base: -7.03, letters: [
  [-2.585, S({ r: .03, serifs: [[.015, 0, .195, .33], [.875, .65, 1.055, 1]], pen: [[.9, .8, .16], [.79, .875, .15], [.67, .925, .135], [.5, .945, .13], [.29, .9, .155], [.135, .8, .17], [.085, .71, .175], [.125, .605, .17], [.25, .53, .155], [.45, .502, .145], [.7, .485, .15], [.88, .425, .175], [.995, .31, .185], [1.0, .22, .185], [.91, .11, .175], [.75, .045, .15], [.58, .035, .14], [.4, .07, .135], [.24, .13, .14], [.13, .19, .14]] })],
  [-1.42, E({ ...small, w: 1.16, x: .175, stem: .2, end: .18, drop: .35, rise: .33, arm: [.415, .56], mid: [.625, .815], midEnd: [.3, .7] })],
  [-.14, I({ ...small, w: .52, stem: .19 })],
  [.47, K({ ...small, w: 1.29, x: .175, stem: .19, left: .54, right: .75, up: [.49, .26], crotch: [[.63, .455], [.8, .58]], down: [.83, 1.13], foot: [.87, 1.13] })],
  [1.72, O({ w: 1.15, H: 1, over: .035, side: .19, top: .15 })],
] };
const large = { H: 1.65, slab: .17, r: .03 };
/** On the glass: straight letters set round the edge. [clockwise degrees from the word's middle, width, letter], feet on radius `base`. */
export const GLASS_WORD = { base: 10.6, letters: [
  [-22.9, 2.12, S({ r: .03, serifs: [[.02, 0, .3, .55], [1.72, 1.12, 1.98, 1.65]], pen: [[1.78, 1.33, .22], [1.57, 1.47, .22], [1.33, 1.56, .21], [1.0, 1.6, .2], [.6, 1.53, .24], [.29, 1.35, .28], [.19, 1.18, .29], [.27, 1.0, .28], [.5, .88, .25], [.9, .82, .23], [1.38, .79, .24], [1.75, .69, .28], [1.96, .5, .3], [1.96, .36, .3], [1.8, .18, .28], [1.5, .07, .23], [1.15, .05, .2], [.8, .1, .19], [.48, .2, .2], [.22, .32, .2]] })],
  [-10.25, 2.2, E({ ...large, w: 2.2, x: .36, stem: .3, end: .27, drop: .54, rise: .56, arm: [.74, .92], mid: [1.27, 1.54], midEnd: [.5, 1.16] })],
  [0, 1.0, I({ ...large, w: 1.0, stem: .29 })],
  [10.6, 2.4, K({ ...large, w: 2.4, x: .37, stem: .31, left: 1.03, right: 1.42, up: [.84, .5], crotch: [[1.14, .8], [1.44, .97]], down: [1.5, 2.06], foot: [1.66, 2.1] })],
  [23.1, 2.2, O({ w: 2.2, H: 1.65, over: .08, side: .3, top: .21 })],
] };

/** The 5 on the rotor, one piece cut by two slots with round ends. */
const slotEnd = (x, y, r, from, to, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * DEG; return [x + r * Math.cos(a), y + r * Math.sin(a), 0]; });
export const FIVE = [{ loop: trace([
  [-1.68, -7.44, .015], [-2.02, -8.475, .015], [-1.0, -8.84, .02], ...slotEnd(1.43, -8.08, .178, 111.5, -68.5), [-.38, -9.045, .02], [.175, -9.24, .02],
  [2.35, -8.44, .02], [1.95, -7.44, .02], [1.02, -7.44, .02], ...slotEnd(-1.2, -8.14, .178, 291.5, 111.5), [-.14, -7.46, .01],
]) }];
/** The horseshoe-like mark, standing on the rim's baseline, and the bar under it. */
export const SHOE = [{ loop: stroke([[-.45, 0, .13], [-.45, .3, .13], [-.44, .55, .13], [-.33, .74, .13], [0, .82, .13], [.33, .74, .13], [.44, .55, .13], [.45, .3, .13], [.45, 0, .13]]) }, { loop: box(-.52, -.32, .52, -.2, .01) }];
