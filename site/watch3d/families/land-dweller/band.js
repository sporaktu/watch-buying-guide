// The Flat Jubilee as numbers: where every link lies round the wrist, how wide the band is there, and the outlines of its pieces. Used by
// bracelet.js, clasp.js and case.js, whose notch holds the first pieces of the inner rows. Loads in node with no materials.
//
// The band is one unbroken chain from the case at 12 round to the case at 6. Its five rows are two sets of pieces half a link apart, one pin
// through all of them at every half pitch: segment k lies between pins k and k + 1. The odd segments are the outer rows and the middle row
// (links 1 to 23), the even ones the two rows between, which straddle the joints. Pins 0 and n are held by the case: from there inward the
// rows go on in the case's notch, fixed.
//
// The drape is not a formula. Rolex shows both sizes dead side-on, and the heading of every link was read from those pictures (size.js tables
// `band`, HEADINGS); solve() only smooths the readings and closes the loop exactly.
//
// Frames: a piece is built with s along the band from its first pin to its second (0 to P) and t away from the wrist, t = 0 on the pins' line,
// then set in the watch's [y, z]. x is the watch's own, + to 3 o'clock.
import { through, clean } from '../datejust/president.js';

const DEG = Math.PI / 180;
const dirOf = (h) => [Math.cos(h), Math.sin(h)];
const wrap = (a) => a - 360 * Math.round(a / 360);

export default (size) => {
  const { D } = size, P = D.pitch / 2, links = D.links, n = 2 * links + 1, own = (k, v) => size.own('band', k, v);

  // Headings of the 23 outer links from 12 round to 6, degrees, the band running away from the case: 0 straight on toward 12, -90 straight
  // down, 180 under the watch toward 6. [R] L, read from joint to joint, each within about two degrees.
  const HEADINGS = [-46.5, -59.3, -72.6, -85.7, -98.0, -112.2, -122.3, -141.0, -157.8, -165.0, -173.9, -179.9, 172.4, 164.4, 156.5, 135.7, 123.5, 107.4, 95.2, 83.6, 71.0, 55.7, 40.8];
  // Half outlines from the middle of the outside to the middle of the wrist's side. [R] Rolex's side views: 3.1 thick, both ends one wide round.
  const OUTER = [[0, 1.65], [1.6, 1.65], [2.72, 1.65], [2.9, 1.58], [3.12, 1.3], [3.29, 0.75], [3.33, 0.1], [3.27, -0.5], [3.06, -1.02], [2.74, -1.35], [2.44, -1.45], [1.4, -1.45], [0, -1.45]];
  const INNER = [[0, 1.78], [1.0, 1.78], [1.75, 1.76], [2.3, 1.62], [2.78, 1.25], [3.12, 0.65], [3.22, 0], [3.08, -0.68], [2.72, -1.2], [2.3, -1.42], [2.1, -1.45], [1.0, -1.45], [0, -1.45]];

  // --- the drape ---
  let solved = null;
  function solve() {
    if (solved) return solved;
    const read = own('HEADINGS', HEADINGS), slope = D.endSlope, failures = [];
    // The readings as one falling line, from the case's slope at 12 to its slope at 6 half round the clock lower.
    const line = [-slope];
    for (const h of [...read, slope]) line.push(line.at(-1) + wrap(h - line.at(-1)));
    // Eased: a link was read within about two degrees, and a real band has no kinks. Its turns are averaged with their neighbours'.
    let turns = line.slice(1).map((v, i) => v - line[i]);
    for (let pass = 0; pass < own('EASE', 1); pass++) turns = turns.map((v, i) => (i === 0 || i === turns.length - 1 ? v : 0.25 * turns[i - 1] + 0.5 * v + 0.25 * turns[i + 1]));
    const whole = turns.reduce((a, b) => a + b, 0), want = line.at(-1) - line[0]; turns = turns.map((v) => v * want / whole);
    const link = []; turns.slice(0, -1).reduce((h, t) => { link.push(h + t); return h + t; }, -slope);
    // A piece between two links lies half way between their headings.
    const all = [-slope, ...link, line.at(-1)], h = Array.from({ length: n }, (_, k) => (k % 2 ? link[(k - 1) / 2] : (all[k / 2] + all[k / 2 + 1]) / 2) * DEG);
    const pin0 = [D.endJoint[0] - P / 2 * Math.cos(slope * DEG), D.endJoint[1] + P / 2 * Math.sin(slope * DEG)], goal = [-pin0[0], pin0[1]];
    // Close it: the smallest smooth change of headings that brings the last pin home. A bump round every segment, none at the case.
    const soft = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.exp(-(((i - j) / 7) ** 2)) * Math.min(1, i / 4, j / 4, (n - 1 - i) / 4, (n - 1 - j) / 4)));
    const ends = () => h.reduce((p, a) => { const d = dirOf(a); return [p[0] + P * d[0], p[1] + P * d[1]]; }, pin0);
    const first = h.slice();
    for (let turn = 0; turn < 30; turn++) {
      const e = ends(), r = [goal[0] - e[0], goal[1] - e[1]];
      if (Math.hypot(...r) < 1e-9) break;
      const J = [h.map((a) => -P * Math.sin(a)), h.map((a) => P * Math.cos(a))], SJ = J.map((row) => soft.map((s) => s.reduce((v, w, j) => v + w * row[j], 0)));
      const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0), A = [[dot(J[0], SJ[0]), dot(J[0], SJ[1])], [dot(J[1], SJ[0]), dot(J[1], SJ[1])]], q = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const l = [(r[0] * A[1][1] - r[1] * A[0][1]) / q, (A[0][0] * r[1] - A[1][0] * r[0]) / q];
      for (let k = 0; k < n; k++) h[k] += l[0] * SJ[0][k] + l[1] * SJ[1][k];
    }
    const pins = [pin0]; for (const a of h) { const d = dirOf(a), p = pins.at(-1); pins.push([p[0] + P * d[0], p[1] + P * d[1]]); }
    const off = Math.hypot(pins[n][0] - goal[0], pins[n][1] - goal[1]), turn = h.slice(1).map((v, k) => (h[k] - v) / DEG), moved = Math.max(...h.map((v, k) => Math.abs(v - first[k]) / DEG));
    const fromRead = Math.max(...read.map((v, i) => Math.abs(wrap(h[2 * i + 1] / DEG - v))));
    if (!(off < 0.001)) failures.push(`the chain misses the case at 6 by ${off.toFixed(4)} mm`);
    turn.forEach((t, k) => { if (!(t > -0.6 && t < 13)) failures.push(`joint ${k + 1} turns ${t.toFixed(1)} degrees`); });
    if (!(fromRead < 4)) failures.push(`a link lies ${fromRead.toFixed(1)} degrees from where Rolex's side view has it`);
    const zs = pins.map((p) => p[1]), ys = pins.map((p) => p[0]), floor = Math.min(...zs), mid = pins.map((p, k) => [p[1], k]).sort((a, b) => a[0] - b[0])[0][1];
    solved = { pins, heading: h, turns: turn, failures, summary: {
      failures, links, pitch: D.pitch, pins: n + 1, pin0: pin0.map((v) => +v.toFixed(3)), length: +(n * P).toFixed(1), maxTurnDeg: +Math.max(...turn).toFixed(1), closedByDeg: +moved.toFixed(2), fromPictureDeg: +fromRead.toFixed(1),
      widthAtLug: +(2 * halfWidth(0)).toFixed(2), widthAtClasp: +(2 * halfWidth(n * P / 2)).toFixed(2), deepest: +floor.toFixed(2), deepestPin: mid, front: +Math.max(...ys).toFixed(2), rear: +Math.min(...ys).toFixed(2) } };
    return solved;
  }

  // --- widths ---
  const soft = (x, e) => (x + Math.sqrt(x * x + e * e)) / 2;
  /** Half the band's width at a place s mm along the chain from pin 0, either end alike: straight from the case, then level. */
  function halfWidth(s) {
    const d = Math.min(s, n * P - s), { case: w0, clasp: w1, over } = D.bandHalf;
    return w1 + soft((w0 - w1) * (1 - (d - P / 2) / over), 0.25) - 0.02;
  }
  /** Half the width of the three inner rows there, which taper much less. */
  function innerHalf(s) { const d = Math.min(s, n * P - s), { case: w0, clasp: w1, over } = D.innerHalf; return w1 + soft((w0 - w1) * (1 - (d - P / 2) / over), 0.1) - 0.01; }
  /** The five rows there, [x0, x1], from 9 o'clock to 3, a hairline apart. */
  function rowsAt(s) {
    const w = halfWidth(s), i = innerHalf(s), m = i * D.middleShare, g = D.rowGap / 2;
    return [[-w, -i - g], [-i + g, -m - g], [-m + g, m - g], [m + g, i - g], [i + g, w]];
  }

  // --- outlines, [s, t] anticlockwise seen from 3 o'clock, s from the piece's first pin ---
  const shaped = (half) => { const pts = through(half, 4); return clean([...pts, ...pts.slice().reverse().map(([s, t]) => [-s, t])].map(([s, t]) => [s + P / 2, t])); };
  const outer = shaped(own('OUTER', OUTER)), inner = shaped(own('INNER', INNER));

  /** A place on piece k, [s, t], in the watch's [y, z]. */
  const at = (k, s, t) => { const { pins, heading } = solve(), [c, q] = dirOf(heading[k]); return [pins[k][0] + s * c - t * q, pins[k][1] + s * q + t * c]; };
  /** The same for the fixed pieces that go on inward from pin 0 (j = 1, 2 ...) in the case's notch, at 12 o'clock. */
  const atFixed = (j, s, t) => { const { pins } = solve(), a = -D.endSlope * DEG, [c, q] = dirOf(a); return [pins[0][0] + (s - j * P) * c - t * q, pins[0][1] + (s - j * P) * q + t * c]; };

  return { P, n, links, solve, halfWidth, innerHalf, rowsAt, outer, inner, at, atFixed };
};
