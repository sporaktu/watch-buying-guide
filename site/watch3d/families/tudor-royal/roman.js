// The Royal's applied Roman numerals and the railroad track they stand in. Read off the maker's fronts M2840D1A0-0002 and -0003, each
// numeral turned upright about the track's own centre and enlarged (28.67 px a mm). Four is IIII. Broad strokes with slab serifs that
// follow the circle, those of one numeral run together; V and X have one broad and one slim stroke. On the 40 the day window
// takes the place of XII, and III is cut off short by the date.
// A numeral is drawn along the circle: `t` mm clockwise from its hour, `r` from the dial's centre, tops outward.
import { DEG, bevelPlate, merge, polyArea } from '../../kit/geo.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  // [R] all of it. r0 to r1: foot to top; serif: how thick; stem: the I's width. I: middles of the I strokes. V, X: how far the
  // letter's middle stands from the hour. top, foot: the serifs, from t to t. cut: the numeral's strokes end here, by the date.
  const NUMERALS = size.own('roman', 'NUMERALS', {
    r0: 11.13, r1: 13.89, serif: 0.21, stem: 0.65, high: 0.3, bevel: 0.05,      // high [E]
    // corners of the two letters alone, r 0 at the foot and 1 at the top; wide: their width as a share of the 40's
    wide: 1,
    V: [[-0.08, 0], [0.04, 0], [1.02, 0.97], [0.62, 0.97], [0.13, 0.47], [-0.46, 0.97], [-1.28, 0.97]],
    X: [[[-1.22, 0.97], [0.62, 0.03], [1.4, 0.03], [-0.48, 0.97]], [[0.29, 0.97], [-0.98, 0.03], [-0.6, 0.03], [0.66, 0.97]]],
    at: {
      1: { I: [0.06], top: [[-0.67, 0.81]], foot: [[-0.67, 0.81]] },
      2: { I: [-0.45, 0.6], top: [[-1.17, 1.3]], foot: [[-1.17, 1.3]] },
      3: { I: [-1.0, 0.05, 1.08], top: [[-1.73, 1.83]], foot: [], cut: 12.6 },
      4: { I: [-1.55, -0.51, 0.56, 1.64], top: [[-2.25, 2.31]], foot: [[-2.25, 2.31]] },
      5: { V: 0, top: [[-1.73, -0.03], [0.17, 1.41]], foot: [] },
      6: { V: -0.43, I: [0.8], top: [[-2.14, -0.46], [-0.27, 1.62]], foot: [[0.06, 1.62]] },
      7: { V: -1.0, I: [0.22, 1.28], top: [[-2.71, -1.03], [-0.83, 2.1]], foot: [[-0.52, 2.1]] },
      8: { V: -1.55, I: [-0.45, 0.6, 1.67], top: [[-3.25, -1.6], [-1.43, 2.49]], foot: [[-1.16, 2.49]] },
      9: { I: [-1.13], X: 0.42, top: [[-1.94, 0.4], [0.57, 1.57]], foot: [[-1.95, 0.1], [0.4, 2.05]] },
      10: { X: 0, top: [[-1.46, -0.08], [0.1, 1.16]], foot: [[-1.41, -0.29], [-0.06, 1.67]] },
      11: { X: -1.26, I: [0.36], top: [[-2.78, -1.4], [-1.2, 1.13]], foot: [[-2.5, -1.4], [-1.17, 1.27]] },
    },
  });

  // [R] the track: two circles, a fine line at each minute and a broad one at each five.
  const TRACK = size.own('roman', 'TRACK', { inner: 14.35, outer: 14.92, line: 0.095, minute: 0.085, five: 0.23 });
  // [R] SWISS and MADE stand on either side of VI, inside the track: as in dial.js
  const SWISS = size.own('roman', 'SWISS', { r0: 13.4, r1: 13.92, t: 0.095, set: [
    ['S', 195.7, 194.2], ['W', 194.0, 191.6], ['I', 191.4, 191.05], ['S', 190.8, 189.3], ['S', 189.0, 187.45],
    ['M', 170.1, 168.0], ['A', 167.95, 165.9], ['D', 165.6, 163.7], ['E', 163.4, 161.75]] });

  /** A polygon of one hour, in the dial's own mm, anticlockwise. */
  const placed = (poly, hour) => {
    const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG), out = poly.map(([t, y]) => [t * c + y * s, y * c - t * s]);
    return polyArea(out) < 0 ? out.reverse() : out;
  };
  /** The height above the centre at which the circle r stands over t: the numerals' ends follow the circle. */
  const over = (r, t) => Math.sqrt(r * r - t * t);
  /** A strip of the circle from t0 to t1, between the radii a and b. */
  const bow = (t0, t1, a, b) => {
    const n = Math.max(3, Math.ceil((t1 - t0) / 0.4)), t = (i) => t0 + (t1 - t0) * i / n;
    return [...Array.from({ length: n + 1 }, (_, i) => [t(i), over(a, t(i))]), ...Array.from({ length: n + 1 }, (_, i) => [t(n - i), over(b, t(n - i))])];
  };
  const N = NUMERALS, inside = N.serif * 0.5;
  /** The polygons of one numeral. Strokes end inside their serifs; where two cross they lie in one plane, so nothing shows. */
  function numeral({ I = [], V, X, top, foot, cut }) {
    const polys = [];
    const rise = (t, k) => over(N.r0, t) + k * (over(N.r1, t) - over(N.r0, t));
    for (const t of I) {
      const a = t - N.stem / 2, b = t + N.stem / 2, low = (x) => (cut ? cut : over(N.r0, x) + inside);
      polys.push([[a, low(a)], [b, low(b)], [b, over(N.r1, b) - inside], [a, over(N.r1, a) - inside]]);
    }
    if (V !== undefined) polys.push(N.V.map(([t, k]) => [t * N.wide + V, rise(t * N.wide + V, k)]));
    if (X !== undefined) polys.push(...N.X.map((leg) => leg.map(([t, k]) => [t * N.wide + X, rise(t * N.wide + X, k)])));
    for (const [a, b] of top) polys.push(bow(a, b, N.r1 - N.serif, N.r1));
    for (const [a, b] of foot) polys.push(bow(a, b, N.r0, N.r0 + N.serif));
    return polys;
  }

  const hours = Object.keys(N.at).map(Number);
  /** The applied numerals as one body, standing on the dial. */
  const numerals = (only = hours) => merge(only.flatMap((h) => numeral(N.at[h]).map((p) => bevelPlate(placed(p, h), D.dialZ - 0.03, D.dialZ + N.high, N.bevel))));
  /** The track, in the current ink. */
  function railroad(x) {
    for (const r of [TRACK.inner, TRACK.outer]) { x.lineWidth = TRACK.line; x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.stroke(); }
    for (let i = 0; i < 60; i++) {
      const s = Math.sin(i * 6 * DEG), c = Math.cos(i * 6 * DEG);
      x.lineWidth = i % 5 ? TRACK.minute : TRACK.five;
      x.beginPath(); x.moveTo(TRACK.inner * s, TRACK.inner * c); x.lineTo(TRACK.outer * s, TRACK.outer * c); x.stroke();
    }
  }

  return { numerals, railroad, ROMAN_SWISS: SWISS, TRACK_MID: (TRACK.inner + TRACK.outer) / 2 };
};
