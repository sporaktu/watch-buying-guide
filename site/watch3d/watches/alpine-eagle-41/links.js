// The Alpine Eagle's link, one solid piece of steel, face by face, with the raised cap across its middle and the figure-8
// connector between two links. Sections were read off six links of Chopard's side picture turned level (34.4 px a mm) and
// the plan off the clasp-side picture (f-chopard-06.jpg, 49.5 px a mm). Used by bracelet.js and clasp.js.
// A link's own frame: pin A at the origin, pin B at (0, a, 0), +z the outer face, x across the bracelet.
import { BAND, bandWidth } from './band.js';

const T = BAND.thicknessUp, U = -BAND.thicknessDown, FL = 0.93, FU = -1.1;   // outer face, wrist face, and the flank's own edges
const SIDE = 0.9, UNDER = 0.3;           // width of the polished bevels along the flank, outer and wrist side
const SOCKET = 0.79, PIN = 0.745;        // the pin and its hole: the dark ring between them shows in the flank
const LIP0 = 0.4, LIP1 = -0.55;          // the mouth of the hole at each end of the link
// Polishing leaves no face quite flat. On the campaign's close-up the clasp's long cap is plainly bowed and each link's cap
// shades off toward its ends, so the broad polished faces bow by a few degrees from edge to edge: only in their normals, as
// the rise would be 0.04 mm. [E] the angles at the edge, across and along.
const slope = (deg) => Math.tan(deg * Math.PI / 180), BOW = [slope(2.2), slope(2.6)], WRIST = [slope(1.6), slope(2.2)];
const EDGE = 0.18;                       // [R] radius of a cap's long rounded edges (f-chopard-campaign-bracelet-links-01.jpg)
export const CAP_X = BAND.capHalf, GROOVE = 0.08, CAP_TOP = T + BAND.capUp;
// End profiles as [distance in from the end, height, light left]: a bevel, then a rounded shoulder, then the upright end.
const END = [[0.9, T, 1], [0.26, T - 0.28, 1], [0.13, T - 0.4, 0.95], [0.07, FL, 0.85], [0.02, 0.8, 0.6], [0, 0.62, 0.32], [0, LIP0, 0.14]];
const UEND = [[0.1, LIP1, 0.12], [0.1, -0.85, 0.35], [0.2, FU, 0.65], [0.42, -1.28, 0.9], [0.75, U, 1]];
const CEND = [[1.0, CAP_TOP, 1], [0.32, CAP_TOP - 0.34, 1], [0.13, CAP_TOP - 0.53, 0.9], [0.03, CAP_TOP - 0.82, 0.55], [0, CAP_TOP - 1.0, 0.3], [0, LIP0, 0.12]];

const arc = (cy, a0, a1, r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cy + r * Math.cos(t), r * Math.sin(t)]; });

/** The two ends of a link along y: from half a joint before pin A to half a joint after pin B (or the clasp's seam). */
export const ends = (l, o = BAND) => [-(o.linkB - o.gap) / 2, l.clasp ? l.a - 0.05 : l.a + (o.linkB - o.gap) / 2];

/**
 * A link without its cap. l: an entry of solveBand().links, or its head (clasp: no hole at the seam end, a small pin instead).
 * Everything goes into the mesher K under the names brushedAO, polishedAO and shadow.
 */
export function addBlock(K, l, o = BAND) {
  const [y0, y1] = ends(l, o), half = (y) => bandWidth(l.sA + y, o) / 2, xi = CAP_X + GROOVE;
  const hip = (y, z) => half(y) - (z > FL ? (z - FL) / (T - FL) * SIDE : 0), hipU = (y, z) => half(y) - (z < FU ? (FU - z) / (FU - U) * UNDER : 0);
  const E = (list) => [list.map(([d, z, s]) => [y0 + d, z, s]), list.map(([d, z, s]) => [y1 - d, z, s])];   // both ends
  const [eA, eB] = E(END), [uA, uB] = E(UEND);
  const sock = (pin, sign) => {                                            // the hole's outline, from its upper lip round to its lower
    const a = Math.asin(LIP0 / SOCKET) * 180 / Math.PI, b = Math.asin(-LIP1 / SOCKET) * 180 / Math.PI, pts = arc(0, a, 360 - b, SOCKET, 26);
    return pts.map(([y, z]) => [pin + sign * y, z]);
  };
  const sA = sock(0, -1), sB = l.clasp ? [] : sock(l.a, 1);
  const outline = [...eA.filter(p => p[1] <= FL).reverse(), ...eB.filter(p => p[1] <= FL), ...sB, ...uB.filter(p => p[1] >= FU), ...uA.filter(p => p[1] >= FU).reverse(), ...sA.slice().reverse()];
  for (const s of [1, -1]) {
    const X = (x, [y, z, c]) => [s * x, y, z, c];
    const a = eA[0], b = eB[0];
    K.poly('brushedAO', [X(xi, a), X(xi, b), X(hip(b[0], T), b), X(hip(a[0], T), a)], [0, 0, 1]);                          // outer face
    for (const [e, d] of [[eA, -1], [eB, 1]]) K.strip('brushedAO', e.map(p => X(xi, p)), e.map(p => X(hip(p[0], p[1]), p)), [0, d, 0.6]);
    const over = (e) => e.filter(p => p[1] >= FL).map(p => X(hip(p[0], p[1]), p));
    K.poly('polishedAO', [...over(eA).reverse(), ...over(eB)], [s * (T - FL), 0, SIDE]);                                    // bevel along the flank
    K.poly('brushedAO', outline.map(p => X(half(p[0]), [p[0], p[1], 1])), [s, 0, 0], 2, l.clasp ? [circlePin(l).map(p => X(half(p[0]), [p[0], p[1], 1]))] : []);   // flank, brushed upright
    if (l.clasp) {                                                                                                         // the small pin's end, a hair under the flank
      const c = circlePin(l), [cy, cz] = [l.a - 1.1, 0], disc = c.map(([y, z]) => [cy + (y - cy) * 0.93, cz + (z - cz) * 0.93]);
      K.poly('brushedAO', disc.map(p => X(half(p[0]) - 0.02, [...p, 0.9])), [s, 0, 0], 2);
      K.poly('shadow', c.map(p => X(half(p[0]) - 0.08, [...p, 1])), [s, 0, 0]);
    }
    const low = (u) => u.filter(p => p[1] <= FU).map(p => X(hipU(p[0], p[1]), p));
    K.poly('polishedAO', [...low(uA).reverse(), ...low(uB)], [s, 0, -1]);
    const wall = (e) => e.filter(p => p[1] >= 0.62);
    K.poly('shadow', [...wall(eA).reverse(), ...wall(eB)].map(p => X(xi, p)), [-s, 0, 0]);                                  // the groove beside the cap
    K.poly('shadow', [[s * (CAP_X - 0.05), y0, 0.63], [s * (xi + 0.02), y0, 0.63], [s * (xi + 0.02), y1, 0.63], [s * (CAP_X - 0.05), y1, 0.63]], [0, 0, 1]);
  }
  const across = (list) => [list.map(p => [-half(p[0]), p[0], p[1], p[2]]), list.map(p => [half(p[0]), p[0], p[1], p[2]])];
  for (const [e, u, h, pin, d] of [[eA, uA, sA, 0, -1], [eB, uB, sB, l.a, 1]]) {
    K.strip('brushedAO', u.map(p => [-hipU(p[0], p[1]), ...p]), u.map(p => [hipU(p[0], p[1]), ...p]), [0, d, -0.6]);        // rounded wrist-side end
    if (h.length) K.strip('shadow', ...across([[e[e.length - 1][0], LIP0], ...h, [u[0][0], LIP1]]), (m) => [0, pin - m[1], -m[2]]);   // hole and lips
    else K.strip('brushedAO', ...across([[y1, LIP0, 0.14], [y1 - 0.1, LIP1, 0.12]]), [0, 1, 0]);
  }
  const a = uA[4], b = uB[4], w = (y) => half(y) - UNDER;
  K.face('polishedAO', [[-w(a[0]), ...a], [w(a[0]), ...a], [w(b[0]), ...b], [-w(b[0]), ...b]], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * WRIST[0], j * WRIST[1], -1]));                 // wrist face
}
/** Where along y that wrist face begins, its middle, and where it ends. */
export const wristFace = (l, o = BAND) => { const [y0, y1] = ends(l, o), d = UEND[UEND.length - 1][0]; return [y0 + d, (y0 + y1) / 2, y1 - d]; };
/** The clasp links' second, small pin, near the seam: 1.1 in from it and 1.0 across [R]. */
export const circlePin = (l) => arc(l.a - 1.1, 0, 360, 0.5, 28).slice(0, -1);

/** A raised polished cap from y0 to y1 (ends as the link's own), its long edges eased. top: leave out the flat, for lettering. */
export function addCap(K, y0, y1, { top = true } = {}) {
  const e = EDGE, line = [...CEND.map(([d, z, s]) => [y0 + d, z, s]).reverse(), ...CEND.map(([d, z, s]) => [y1 - d, z, s])];
  const inner = (e) => line.map((p, i) => {                                // the same line moved in by e: the rounded edge steps out and down through three of them
    const q = line[Math.max(0, i - 1)], r = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    return [p[0] + (r[1] - q[1]) / l * e, Math.max(LIP0, p[1] - (r[0] - q[0]) / l * e), p[2]];
  });
  const m = CEND.length, x = CAP_X, at = (X, list) => list.map(p => [X, ...p]), up = (p) => [0, p[1] - (y0 + y1) / 2, 1];
  for (const part of [[0, m], [m, 2 * m]]) K.strip('polishedAO', at(-(x - e), line.slice(...part)), at(x - e, line.slice(...part)), up);
  if (top) K.face('polishedAO', [[-1, m - 1], [1, m - 1], [1, m], [-1, m]].map(([i, k]) => [i * (x - e), ...line[k]]), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * BOW[0], j * BOW[1], 1]));
  for (const s of [1, -1]) {
    const steps = [0, 1, 2, 3].map(k => k * Math.PI / 6).map(t => at(s * (x - e + e * Math.sin(t)), inner(e * (1 - Math.cos(t)))));
    for (let k = 0; k < 3; k++) K.strip('polishedAO', steps[k], steps[k + 1], (p) => [s * (k + 0.5), (p[1] - (y0 + y1) / 2) / (y1 - y0) * 3, 2.5 - k]);
    K.poly('polishedAO', steps[3], [s, 0, 0]);
  }
}
/** The flat of a cap as [x0, y0, x1, y1], for lettering, at height CAP_TOP. */
export const capFlat = (y0, y1) => [-(CAP_X - EDGE), y0 + CEND[0][0], CAP_X - EDGE, y1 - CEND[0][0]];
/** Bows a flat cap's normals (a geometry lying across z, its middle at y = ym) by these degrees at x = hx and y = ym + hy. */
export function bowed(g, ym, hx, hy, across = 2.2, along = 2.6) {
  const p = g.attributes.position, n = g.attributes.normal, a = slope(across) / hx, b = slope(along) / hy;
  for (let i = 0; i < n.count; i++) { const x = p.getX(i) * a, y = (p.getY(i) - ym) * b, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); }
  return g;
}

/** The connector: two pins the full width of the bracelet joined by a thin web, in the frame of its first pin.
 *  stub: only the web and the second pin, for the joint at the case, whose other end is hidden in the lug. */
export function addConnector(K, b, halfWidth, stub = false) {
  const hi = 0.12, lo = -0.3, deg = 180 / Math.PI, h = Math.asin(hi / PIN) * deg, k = Math.asin(-lo / PIN) * deg, w = halfWidth - 0.008;
  const line = [...(stub ? [[0, hi], [0, lo]] : arc(0, h, 360 - k, PIN, 24)), ...arc(b, 180 + k, 540 - h, PIN, 24)];
  for (const s of [1, -1]) K.poly('brushedAO', line.map(([y, z]) => [s * w, y, z, 1]), [s, 0, 0], 2);
  const dark = ([y, z]) => (Math.abs(y - b / 2) < b / 2 - 0.6 ? 0.55 : 0.15), P = [...line, line[0]].map(([y, z]) => [y, z, dark([y, z])]);
  K.strip('brushedAO', P.map(p => [-w, ...p]), P.map(p => [w, ...p]), (m) => (stub && m[1] < 0.01 ? [0, -1, 0] : !stub && m[1] < 0.6 ? [0, m[1], m[2]] : m[1] > b - 0.6 ? [0, m[1] - b, m[2]] : [0, 0, m[2] + 0.09]), { along: false });
}
