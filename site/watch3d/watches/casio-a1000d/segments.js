// The display's segments: where each one is, its shape, and what lights it. Plain numbers, no three.js.
//
// ONE TABLE decides what shows. LETTERS below says which segments make a character. display.js lights segments from it in
// every mode, and rule() turns the same table into the mask a segment carries for the flat dial (site/watch3d/flat.js and
// the still), so the three can never disagree.
import { insetPoly } from '../../kit/geo.js';

const LEAN = Math.tan(2.5 * Math.PI / 180);   // [R] how far the digits lean

// Which segments make each character. a to g are the usual seven: a top, b and c right, d bottom, e and f left, g middle.
// The first letter of the day has two more, u and l, the upper and lower halves of a middle upright; the second has r, a
// small serif to the left of its top bar. [R] SU MO FR SA from photographs, ST and AL from the manual; the first letters of TU,
// WE and TH are not on any picture found, so their use of u and l is worked out from the segments there are [E].
export const LETTERS = {
  digit: { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abcf', 8: 'abcdefg', 9: 'abcdfg', ' ': '' },
  first: { S: 'afgcd', M: 'abcefu', T: 'aul', W: 'bcdefl', F: 'aefg', A: 'abcefg', ' ': '' },
  second: { U: 'bcdef', O: 'abcdef', E: 'adefg', H: 'bcefg', R: 'rabcefg', A: 'abcefg', T: 'raef', L: 'def', ' ': '' },
};
export const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

// The places a character can stand: its middle, its size and its strokes (upright, level), all [R] from the front picture.
export const PLACES = {
  hour1: { x: -7.68, y: -2.33, w: 2.24, h: 4.48, v: 0.60, l: 0.55, set: 'digit' },
  hour0: { x: -4.54, y: -2.33, w: 2.24, h: 4.48, v: 0.60, l: 0.55, set: 'digit' },
  min1: { x: -0.50, y: -2.33, w: 2.24, h: 4.48, v: 0.60, l: 0.55, set: 'digit' },
  min0: { x: 2.64, y: -2.33, w: 2.24, h: 4.48, v: 0.60, l: 0.55, set: 'digit' },
  sec1: { x: 5.42, y: -2.82, w: 1.73, h: 3.38, v: 0.44, l: 0.40, set: 'digit' },
  sec0: { x: 7.72, y: -2.82, w: 1.73, h: 3.38, v: 0.44, l: 0.40, set: 'digit' },
  date1: { x: 5.77, y: 1.93, w: 1.47, h: 2.37, v: 0.33, l: 0.31, set: 'digit' },
  date0: { x: 7.72, y: 1.93, w: 1.47, h: 2.37, v: 0.33, l: 0.31, set: 'digit' },
  day1: { x: -2.14, y: 2.0, w: 1.38, h: 2.02, v: 0.28, l: 0.25, set: 'first' },
  day0: { x: -0.12, y: 2.0, w: 1.38, h: 2.02, v: 0.28, l: 0.25, set: 'second' },
};
export const COLON = { r: 0.28, at: [[-2.46, -1.34], [-2.56, -3.33]] };   // [R]

/** The outline of one segment of a place, [x, y] in mm from the dial's centre, leaning as the display does. */
export function outline(place, seg) {
  const { x, y, w, h, v, l } = PLACES[place], W = w / 2, H = h / 2, m = l * 0.52, k = Math.min(v, l) * 0.42, gap = Math.max(0.035, v * 0.09);
  const flip = (p, sx, sy) => p.map(([a, b]) => [a * sx, b * sy]);
  const top = [[-W + k, H], [W - k, H], [W - v, H - l], [-W + v, H - l]];                                  // a: mitred at 45 or so
  const side = [[W - k * 0.2, H - k * 0.55], [W, H - k * 1.6], [W, m * 0.55], [W - v * 0.5, 0], [W - v, m], [W - v, H - l]];   // b: its outer corner cut
  const mid = [[-W + v * 0.55, 0], [-W + v * 1.05, m], [W - v * 1.05, m], [W - v * 0.55, 0], [W - v * 1.05, -m], [-W + v * 1.05, -m]];
  const shapes = {
    a: top, d: flip(top, 1, -1), b: side, c: flip(side, 1, -1), f: flip(side, -1, 1), e: flip(side, -1, -1), g: mid,
    u: [[-v / 2, H - l - gap], [v / 2, H - l - gap], [v / 2, m], [-v / 2, m]],
    l: [[-v / 2, -m], [v / 2, -m], [v / 2, -H + l + gap], [-v / 2, -H + l + gap]],
    r: [[-W - v * 0.75, H], [-W + k - gap, H], [-W + v * 0.5 - gap, H - l * 0.75], [-W - v * 0.75, H - l * 0.75]],
  };
  let p = shapes[seg];
  let area = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) p = p.slice().reverse();
  return insetPoly(p, gap / 2).map(([a, b]) => [x + a + b * LEAN, y + b]);
}

const two = (n) => String(n).padStart(2, '0'), blank = (n) => String(n).padStart(2, ' ');
const hour12 = (h) => blank(h % 12 || 12);
// What stands at each place while the watch tells the time, by the field of the clock it follows (12-hour format).
export const TIME = {
  hour1: ['hour', 24, (v) => hour12(v)[0]], hour0: ['hour', 24, (v) => hour12(v)[1]],
  min1: ['minute', 60, (v) => two(v)[0]], min0: ['minute', 60, (v) => two(v)[1]],
  sec1: ['second', 60, (v) => two(v)[0]], sec0: ['second', 60, (v) => two(v)[1]],
  date1: ['date', 32, (v) => blank(v)[0]], date0: ['date', 32, (v) => blank(v)[1]],
  day1: ['day', 7, (v) => DAYS[v][0]], day0: ['day', 7, (v) => DAYS[v][1]],
};
export const PM = { of: 'hour', on: Array.from({ length: 24 }, (_, h) => (h >= 12 ? '1' : '0')).join('') };

/** Every segment a place has: those some character of its set uses. */
export const segmentsOf = (place) => [...new Set(Object.values(LETTERS[PLACES[place].set]).join(''))];
/** Is a segment lit for a character? */
export const lit = (place, seg, ch) => (LETTERS[PLACES[place].set][ch] || '').includes(seg);
/** The rule a segment follows while the watch tells the time: { of, on }, as site/watch3d/flat.js reads it. */
export function rule(place, seg) {
  const [of, n, char] = TIME[place];
  return { of, on: Array.from({ length: n }, (_, v) => (lit(place, seg, char(v)) ? '1' : '0')).join('') };
}

/** A list of failures: every character must be made of segments that exist, and a full day must read back right. */
export function checkSegments() {
  const bad = [];
  for (const place of Object.keys(PLACES)) {
    const [, n, char] = TIME[place], from = TIME[place][0] === 'date' ? 1 : 0, table = LETTERS[PLACES[place].set];
    for (let v = from; v < n; v++) {
      const ch = char(v), on = segmentsOf(place).filter(s => rule(place, s).on[v] === '1').sort().join('');
      if (table[ch] === undefined) { bad.push(`${place} has no way to show "${ch}"`); continue; }
      const reads = Object.keys(table).filter(k => [...table[k]].sort().join('') === on);
      if (reads.length !== 1 || reads[0] !== ch) bad.push(`${place} at ${v} should read "${ch}" and reads "${reads.join('" or "')}"`);
    }
  }
  return bad;
}
