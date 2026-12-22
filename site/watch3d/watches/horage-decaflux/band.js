// The bracelet as numbers: its written figures, the three rows, where each bar of a link lies along the chain, and the
// solved loop. Pure maths (no three.js, no canvas), so node can check the loop before a link is drawn. bracelet.js (links and
// end links) and clasp.js both build from solveBand().
//
// How it bends (kit/knuckle.js): a link is one rigid piece, two outer bars and a centre bar set further along, and the chain
// turns once a link, about its pin. Pin k is at s = k * pitch and r is half the thickness:
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// That is how this bracelet is made: on the maker's photographs each pin hole sits half a thickness from the end nearer the
// head, and the rows' seams stand half a pitch apart, which is a thickness and a gap. The end link holds pin 0 with a centre
// bar of its own; the clasp has the outer bars' round ends and holds pin N.
import { DEG, widthAt } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, endSlope, underEndTop } from './dims.js';

/** This link's shape, as ratios. [R] on Q (dims.js), whose flanks were laid out flat. */
export const LINK = {
  thickness: 0.47,   // x pitch: 3.05 on 6.5
  gap: 0.023,        // x pitch: between two round ends of a row
  lipTop: 0.78,      // x half thickness: the far end's corner on the outer face
  lipUnder: 0.58,    // x half thickness: and on the wrist face
  hole: 0.4,         // mm: radius of the pin's hole in the flank
};

/** Written figures, mm. */
export const BAND = {
  pitch: 6.5,          // [R] pin to pin: 6.1 on Q's flanks, 6 to 8% further away than the dial; 6.55 on T
  segments: 12,        // [R] links on the 12 o'clock half, as sold: counted on Q laid out flat; the last runs in under the clasp's cover
  segmentsLower: 11,   // [R] and on the 6 o'clock half, the same way
  head: 18.2,          // [R] rigid half of the clasp, from its pin to its middle: 36.4 from pin to pin
  pin0: [21.301, -0.266],   // (y, z) of the first pin; solveBand() derives it from the end link's top, this is its value
  heading0: -44 * DEG, // [R] F: the first link leaves the end link pointing down by this much
  heading0Lower: -44 * DEG,
  claspLean: 1 * DEG,  // [R] the clasp lies this near to level under the wrist
  minTurn: 4 * DEG,    // every joint turns at least this much, so no two links lie in one straight line
  maxTurn: 30 * DEG,
  widthLug: 21.9,      // 0.05 clear of each lug
  widthClasp: 15.8,    // [R] F: 245 px at the sixth link, and a little for its distance
  taperLength: 30,     // [R] F: the taper is spent by the fifth link
  taperOffset: 2.0,
  taperLinear: 0.75,
  thicknessUp: 1.525,  // [R] 3.05 thick in all
  thicknessDown: 1.525,
  centreW: 9.2,        // [R] F: the centre row does not taper: 143 px from the head to the clasp
  rowGap: 0.08,        // [E]
  endGap: 0.15,        // [R]
  pinBaseY: 22.5,      // where along the end link's top line pin 0 is hung
};

/** The three rows at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.centreW / 2, g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -c - g },
    { index: 1, outer: false, x0: -c + g, x1: c - g },
    { index: 2, outer: true, x0: c + g, x1: w / 2 },
  ];
}
/** Where the bars of link k lie, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
/** Bracelet width at a distance s along the chain from pin 0. */
export const bandWidth = (s, o = BAND) => (s <= 0 ? o.widthLug : widthAt(s, o) - (widthAt(0, o) - o.widthLug) * Math.max(0, 1 - s / 6));
/** The first pin, hung under the end link's top. Returns [y, z]. */
export const firstPin = (o = BAND) => underEndTop(o.pinBaseY, o.thicknessUp);

/** Solve A x = b (Gauss-Jordan with pivoting). */
function linear(A, b) {
  const n = b.length, m = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
    [m[i], m[best]] = [m[best], m[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let k = i; k <= n; k++) m[j][k] -= f * m[i][k]; }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/**
 * Close a loop whose halves differ: one chain from the upper pin 0 over the rigid clasp to the lower pin 0, the clasp's lean
 * given. Of all the ways to close it, the one whose joints turn most evenly and change least from one to the next (least
 * squares with the closing conditions as constraints); a joint that would pass a limit is held at it. The halves come back in
 * the form kit/loop.js gives, the lower one in a frame turned half round about Z.
 */
function solveUneven(o, p0) {
  const nu = o.segments, n = nu + o.segmentsLower, P = o.pitch, end = -2 * Math.PI - o.heading0Lower;
  const step = (p, th, d) => [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)];
  const walk = (t) => {
    let th = o.heading0, p = p0;
    for (let k = 0; k < nu; k++) { p = step(p, th, P); th -= t[k]; }
    const clasp = th;
    p = step(p, th, 2 * o.head);
    for (let k = nu; k < n; k++) { th -= t[k]; p = step(p, th, P); }
    return { p, th, clasp };
  };
  const miss = (t) => { const w = walk(t); return [w.p[0] + p0[0], w.p[1] - p0[1], 20 * (w.th - end), 20 * (w.clasp + Math.PI + o.claspLean)]; };
  const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0) - 1 / n));
  for (let i = 0; i < n - 1; i++) if (i !== nu - 1) { G[i][i] += 4; G[i + 1][i + 1] += 4; G[i][i + 1] -= 4; G[i + 1][i] -= 4; }
  let t = Array(n).fill((o.heading0 - end) / n);
  const held = new Map();
  for (let tries = 0; tries <= n; tries++) {
    for (let round = 0; round < 80; round++) {
      const c = miss(t), J = c.map(() => []);
      for (let i = 0; i < n; i++) miss(t.map((v, j) => v + (j === i ? 1e-6 : 0))).forEach((v, j) => { J[j][i] = (v - c[j]) / 1e-6; });
      const want = J.map((row, j) => row.reduce((sum, v, i) => sum + v * t[i], 0) - c[j]);
      for (const [i, v] of held) { J.push(t.map((_, j) => (j === i ? 1 : 0))); want.push(v); }
      const A = [...G.map((row, i) => [...row, ...J.map(q => q[i])]), ...J.map(q => [...q, ...J.map(() => 0)])];
      const next = linear(A, [...t.map(() => 0), ...want]).slice(0, n);
      const move = Math.max(...next.map((v, i) => Math.abs(v - t[i]))), part = Math.min(1, 0.15 / move);
      t = t.map((v, i) => v + part * (next[i] - v));
      if (!(move > 1e-12)) break;
    }
    const past = t.map((v, i) => (held.has(i) ? 0 : Math.max(o.minTurn - v, v - o.maxTurn))), worst = past.indexOf(Math.max(...past));
    if (!(past[worst] > 1e-9)) break;
    held.set(worst, t[worst] < o.minTurn ? o.minTurn : o.maxTurn);
  }
  const half = (turns, heading0) => {
    const pins = [[p0[0], p0[1]]], heading = [];
    let th = heading0;
    for (const v of turns) { heading.push(th); pins.push(step(pins[pins.length - 1], th, P)); th -= v; }
    const N = turns.length;
    return { pins, heading, headHeading: th, seam: step(pins[N], th, o.head), turns: turns.map(v => -v), opts: { ...o, segments: N }, s: pins.map((_, k) => k * P), length: N * P + o.head };
  };
  return { halves: [half(t.slice(0, nu), o.heading0), half(t.slice(nu).reverse(), o.heading0Lower)], tilt: walk(t).clasp + Math.PI };
}

/**
 * Solve the loop and check it. Returns { halves, tilt, failures, summary }: the 12 and the 6 o'clock half as kit/loop.js gives
 * one (pins, heading, seam, headHeading, turns, s), the second in a frame turned half round about Z; the clasp's lean about X;
 * the checks that do not hold; plain figures for the report.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), { halves, tilt } = solveUneven(o, p0), [a, b] = halves, failures = [], r = o.thicknessUp;
  const need = (ok, text) => { if (!ok) failures.push(text); }, name = ['12', '6'];
  halves.forEach((L, h) => {
    L.pins.slice(1).forEach((p, k) => need(Math.abs(Math.hypot(p[0] - L.pins[k][0], p[1] - L.pins[k][1]) - o.pitch) < 1e-9, `pins ${k} and ${k + 1} of the ${name[h]} o'clock half are not a pitch apart`));
    L.turns.forEach((t, k) => {
      need(t <= 1e-12, `joint ${k + 1} of the ${name[h]} o'clock half bends backwards`);
      need(Math.abs(t) <= o.maxTurn + 1e-9, `joint ${k + 1} of the ${name[h]} o'clock half bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`);
    });
    L.pins.forEach((p, k) => {
      need(!(k > 0 && p[1] + r > D.backZ && Math.abs(p[0]) < D.lugTipY), `pin ${k} of the ${name[h]} o'clock half sits inside the head`);
    });
  });
  const gap = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
  need(gap < 0.01, `the two halves miss each other in the clasp by ${gap.toFixed(4)} mm`);
  need(Math.abs(a.headHeading + Math.PI - tilt) < 1e-6 && Math.abs(b.headHeading + Math.PI + tilt) < 1e-6, 'the clasp is not straight');
  need(Math.abs(tilt) < 3.01 * DEG, `the clasp leans ${(Math.abs(tilt) / DEG).toFixed(1)} deg, more than 3`);
  need(Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) < 0.002, `the written pin0 ${o.pin0} is not the pin hung from the end link's top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(o.widthLug, o);
  need(rows[0].x0 >= -D.lugGap / 2 && rows[2].x1 <= D.lugGap / 2, 'the end link is wider than the gap between the lugs');
  need(Math.max(o.heading0, o.heading0Lower) < Math.atan(endSlope(o.pinBaseY)) + 0.01, 'the first link leaves above the line of the end link\'s top');
  // On the maker's front photograph the seam between the end link and the first outer bars is at |y| = 21.3 [R]
  const sl = Math.atan(endSlope(o.pinBaseY)), seamY = o.pinBaseY - (r + o.endGap / 2) * Math.cos(sl);
  need(Math.abs(seamY - 21.3) < 0.45, `the first seam shows at y ${seamY.toFixed(2)}, not at 21.3`);
  const last = Math.min(...halves.map(L => L.s[L.s.length - 1]));
  need(Math.abs(bandWidth(last, o) - o.widthClasp) < 0.01, 'the taper is not spent before the clasp');
  const all = halves.flatMap(L => L.pins), ys = halves.map(L => Math.max(...L.pins.map(p => p[0]))), r1 = (v) => +(v).toFixed(1);
  const summary = {
    failures, pin0: p0.map(v => +v.toFixed(3)), seam: a.seam.map(v => +v.toFixed(3)), links: o.segments + o.segmentsLower, linksUpper: o.segments, linksLower: o.segmentsLower,
    length: r1(a.length + b.length), turnsDeg: halves.map(L => L.turns.map(t => r1(-t / DEG))), maxTurnDeg: r1(Math.max(...halves.flatMap(L => L.turns.map(Math.abs))) / DEG), claspLeanDeg: r1(-tilt / DEG),
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(last, o).toFixed(2), lastPins: halves.map(L => L.pins[L.pins.length - 1].map(v => +v.toFixed(3))), widest: ys.map(r1),
    wrist: [r1(ys[0] + ys[1] - 2 * r), r1(D.backZ - Math.min(...all.map(p => p[1])) - r)],   // the room inside the loop
  };
  return { halves, tilt, failures, summary };
}
