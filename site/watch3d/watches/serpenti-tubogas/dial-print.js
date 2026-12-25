// The Serpenti Tubogas's lettering as flat shapes: BVLGARI, SWISS MADE along the lower edge, AUTOMATIC on the later watches. Nothing here
// is a picture, so it stays sharp at any distance. The letters come from the Octo's logo.js, laid over Bulgari's front pictures.
import { merge, insetPoly, polyArea } from '../../kit/geo.js';
import { wordmark, plain, onArc, place, sheet } from '../octo-finissimo/logo.js';

const { cos, sin, PI } = Math;
// NOT IN DIMS: the mean of the fronts of 102123 and 101817, which look at the dial from slightly different sides.
export const BAR = { x0: -4.2, x1: 4.1, y0: 3.55, y1: 4.78, top: 0.1 };        // [R]; its height over the dial by eye
const NAME = { x: -0.02, y: 4.14, cap: 0.77, width: 7.76 };                     // [R]
const SWISS = { cap: 0.47, r: 17.6, y: -11.58, turn: 9.1, w: 0.17, gap: 0.24 };  // [R] both words lean 9 degrees, along the dial's edge
const AUTO = { y: -3.25, cap: 0.64, width: 4.7, w: 0.15 };                      // [R] 103903, front

// the two letters logo.js has no plain form of: strokes on a capital height of 1, w thick
const quad = (x0, y0, x1, y1) => ({ outer: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], holes: [] });
const band = (cx, cy, rx, ry, w, a0, a1, n = 24) => { const p = (k, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [cx + (rx + k) * cos(a), cy + (ry + k) * sin(a)]; }, l = Array.from({ length: n + 1 }, (_, i) => i); return { outer: [...l.map(i => p(w / 2, i)), ...l.reverse().map(i => p(-w / 2, i))], holes: [] }; };
const OWN = {
  U: [0.68, (w) => [quad(-w / 2, 0.33, w / 2, 1 + w / 2), quad(0.68 - w / 2, 0.33, 0.68 + w / 2, 1 + w / 2), band(0.34, 0.34, 0.34, 0.34, w, 180, 360)]],
  C: [0.74, (w) => [band(0.42, 0.5, 0.42, 0.5, w, 42, 318, 30)]],
};
const WIDE = { A: 0.7, T: 0.66, O: 0.8, M: 0.78, I: 0.02 };

function automatic() {
  const gap = 0.27, word = [...'AUTOMATIC'], wide = (c) => (OWN[c] ? OWN[c][0] : WIDE[c]), all = word.reduce((s, c) => s + wide(c) + gap, -gap), s = AUTO.width / (all * AUTO.cap), out = [];
  let x = -all / 2;
  for (const c of word) {
    const at = (x + wide(c) / 2) * AUTO.cap * s, k = AUTO.cap;
    const list = OWN[c] ? OWN[c][1](AUTO.w).map(({ outer }) => ({ outer: outer.map(([u, v]) => [(u - wide(c) / 2) * k, (v - 0.5) * k]), holes: [] })) : plain(c, k, { w: AUTO.w });
    out.push(...place(list, { x: at, y: AUTO.y })); x += wide(c) + gap;
  }
  return out;
}

// The dial's print is a little fuller than the Octo's letters: every edge moved out by d.
const fuller = (list, d) => list.map(({ outer, holes }) => { const grow = (l, k) => insetPoly(polyArea(l) < 0 ? [...l].reverse() : l, -k); return { outer: grow(outer, d), holes: holes.map(h => grow(h, -d)) }; });

/** { name, small }: the brand's name at height zName; SWISS MADE, and AUTOMATIC when auto, at zSmall. */
export function printing({ zName, zSmall, auto = false }) {
  const { cap, r, y, turn, w, gap } = SWISS, word = (t, side) => place(onArc(t, cap, r, 180 - side * turn, { inward: true, w, gap }), { y: y + r * cos(turn * PI / 180) });
  const small = [...word('SWISS', -1), ...word('MADE', 1), ...(auto ? automatic() : [])];
  return { name: sheet(place(fuller(wordmark(NAME.cap - 0.026, { width: NAME.width - 0.026 }), 0.013), NAME), zName), small: merge([sheet(small, zSmall)]) };
}
