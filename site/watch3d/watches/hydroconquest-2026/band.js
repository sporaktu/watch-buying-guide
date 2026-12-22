// The H-link bracelet as numbers: its written figures, where each piece lies along the chain, and the solved loop. Pure
// maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
//
// How this bracelet is made, and so how its chain bends. Two kinds of rigid piece take turns:
//   the H         two outer bars joined by a narrow crossbar in the middle of its length (the crossbar shows between two
//                 centre pieces, a little lower than they are)
//   the centre    a separate piece as wide as the crossbar is long, which straddles the joint between two Hs
// Each centre piece hangs on two pins, one in the H on either side, so a visible pitch has two pins and the chain can
// turn at both. Segment i lies between pin i and pin i + 1. Even segments are centre pieces, odd ones Hs: the first and
// the last are centre pieces, the first held by the end link's arms, the last by the clasp's own hinge piece. Pins within
// an H are `hPins` apart, within a centre piece `cPins`, and hPins + cPins is the visible pitch.
import { DEG, widthAt } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Marks as in dims.js. */
export const BAND = {
  pitch: 8.2,          // [R] one H to the next, on the front picture and on two photographs
  hPins: 4.5,          // [R] between an H's two pins: its screws sit a fifth of the way in from each end
  cPins: 3.7,          // [R] between a centre piece's two pins
  linksUpper: 7,       // Hs on the 12 o'clock half
  linksLower: 6,       // and on the 6 o'clock half
  head: 18.5,          // [R] rigid half of the clasp, from its pin to its middle: the cover is 36 long
  pin0: [22.831, 0.824],        // (y, z) of the first pin; solveBand() derives it from the lug top, this is its value
  heading0: -56 * DEG,      // the first centre piece leaves the upper end link pointing down by this much
  heading0Lower: -58 * DEG, // and the lower one
  claspLean: 2 * DEG,  // the clasp lies this near to level under the wrist, its 6 o'clock end the higher
  minTurn: 1.5 * DEG,  // every joint turns at least this much, so no two pieces lie in one straight line
  maxTurn: 19 * DEG,   // [E] the most one joint opens
  peak: 0.5,           // [E] where along a half the band bends most, from the lugs (0) to the clasp (1)...
  spread: 0.5,         // [E] ...and over how much of it
  widthLug: 20.94,     // 0.03 clear of each lug
  widthClasp: 17.4,    // [R] the last H; the clasp's cover is a little wider than the band
  taperLength: 46,     // the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,
  taperLinear: 0.7,
  thicknessUp: 1.62,   // [R] crown of a link above the pin line...
  thicknessDown: 1.13, // [R] ...and its wrist side below it: 2.75 thick, a third of an H's length
  rowCentre: 11.4,     // [R] the centre pieces, the same width all the way: the outer bars take the whole taper
  rowGap: 0.08,        // clearance between neighbouring rows
  endGap: 0.2,         // [R] between two Hs, and between a centre piece and the crossbar
  crossbar: 1.5,       // [R] the crossbar's length along the band
  crossbarSink: 0.42,  // [R] its top lies this far below the centre pieces'
  topGap: 0.06,        // the end link's top sits this far below the lug tops
  pinBaseY: 24.2,     // where along the lug-top curve the first pin is hung
};

/** Across the bracelet at width w: the two outer bars and the centre, [{ outer, x0, x1 }] from left to right. */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [{ outer: true, x0: -w / 2, x1: -c - g }, { outer: false, x0: -c + g, x1: c - g }, { outer: true, x0: c + g, x1: w / 2 }];
}

/** Bracelet width at a distance s along the chain from pin 0 (between the lugs it is the lug width). */
export function bandWidth(s, o = BAND) { return widthAt(Math.max(0, s), o); }

/** Pin-to-pin length of segment i. */
export function segLength(i, o = BAND) { return i % 2 ? o.hPins : o.cPins; }

/** How far a piece runs past each of its own pins, so that neighbours of its kind stop endGap apart. */
export function overhang(o = BAND) {
  return {
    h: (o.pitch - o.hPins - o.endGap) / 2,                       // an H past its pins
    centre: (o.pitch - o.cPins - o.crossbar - 2 * o.endGap) / 2, // a centre piece past its pins, up to the crossbar
  };
}

/** The first pin, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) { return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp); }

/** Solve A x = b for a small square matrix. */
function solveLinear(A, b) {
  const n = b.length, m = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
    [m[i], m[best]] = [m[best], m[i]];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const f = m[j][i] / m[i][i];
      for (let k = i; k <= n; k++) m[j][k] -= f * m[i][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/**
 * Close the loop. One chain is walked from the upper pin 0 over the rigid clasp to the lower pin 0, with the clasp's lean
 * given. Of all the ways to close it, this takes the one whose joints turn most evenly and change least from one to the
 * next, measured from the shape aimed at (least squares with Lagrange multipliers), every joint between minTurn and maxTurn: a joint that would pass a
 * limit is held at it and the rest are solved again. Returns the two halves as kit/loop.js gives one, each in its own
 * frame (the lower one turned half round about Z), and tilt, the clasp's lean about X.
 */
function solveUneven(o, p0) {
  const nu = 2 * o.linksUpper + 1, nl = 2 * o.linksLower + 1, n = nu + nl, end = -2 * Math.PI - o.heading0Lower;
  const len = [...Array.from({ length: nu }, (_, i) => segLength(i, o)), ...Array.from({ length: nl }, (_, i) => segLength(nl - 1 - i, o))];
  const step = (p, th, d) => [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)];
  const walk = (t) => {
    let th = o.heading0, p = p0;
    for (let k = 0; k < nu; k++) { p = step(p, th, len[k]); th -= t[k]; }
    const clasp = th;
    p = step(p, th, 2 * o.head);
    for (let k = nu; k < n; k++) { th -= t[k]; p = step(p, th, len[k]); }
    return { p, th, clasp };
  };
  const miss = (t) => { const w = walk(t); return [w.p[0] + p0[0], w.p[1] - p0[1], 20 * (w.th - end), 20 * (w.clasp + Math.PI + o.claspLean)]; };
  const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0) - 1 / n));
  for (let i = 0; i < n - 1; i++) if (i !== nu - 1) { G[i][i] += 4; G[i + 1][i + 1] += 4; G[i][i + 1] -= 4; G[i + 1][i] -= 4; }
  // The shape aimed at: gentle where the band leaves the lugs, tightest round the side of the wrist, easier at the clasp.
  const bell = (N) => Array.from({ length: N }, (_, i) => 0.35 + Math.exp(-((((i + 0.5) / N - o.peak) / o.spread) ** 2)));
  const raw = [...bell(nu), ...bell(nl).reverse()], all = raw.reduce((q, v) => q + v, 0), aim = raw.map(v => v * (o.heading0 - end) / all);
  const pull = G.map(row => row.reduce((q, v, i) => q + v * aim[i], 0));
  let t = aim.slice();
  const held = new Map();
  for (let tries = 0; tries <= n; tries++) {
    for (let round = 0; round < 80; round++) {
      const c = miss(t), J = c.map(() => []);
      for (let i = 0; i < n; i++) miss(t.map((v, j) => v + (j === i ? 1e-6 : 0))).forEach((v, j) => { J[j][i] = (v - c[j]) / 1e-6; });
      const want = J.map((row, j) => row.reduce((sum, v, i) => sum + v * t[i], 0) - c[j]);
      for (const [i, v] of held) { J.push(t.map((_, j) => (j === i ? 1 : 0))); want.push(v); }
      const A = [...G.map((row, i) => [...row, ...J.map(q => q[i])]), ...J.map(q => [...q, ...J.map(() => 0)])];
      const next = solveLinear(A, [...pull, ...want]).slice(0, n);
      const move = Math.max(...next.map((v, i) => Math.abs(v - t[i]))), part = Math.min(1, 0.15 / move);
      t = t.map((v, i) => v + part * (next[i] - v));
      if (!(move > 1e-12)) break;
    }
    const past = t.map((v, i) => (held.has(i) ? 0 : Math.max(o.minTurn - v, v - o.maxTurn))), worst = past.indexOf(Math.max(...past));
    if (!(past[worst] > 1e-9)) break;
    held.set(worst, t[worst] < o.minTurn ? o.minTurn : o.maxTurn);
  }
  const half = (turns, heading0) => {
    const pins = [[p0[0], p0[1]]], heading = [], s = [0];
    let th = heading0;
    turns.forEach((v, i) => { heading.push(th); pins.push(step(pins[i], th, segLength(i, o))); s.push(s[i] + segLength(i, o)); th -= v; });
    const N = turns.length;
    return { pins, heading, headHeading: th, seam: step(pins[N], th, o.head), turns: turns.map(v => -v), s, length: s[N] + o.head };
  };
  return { halves: [half(t.slice(0, nu), o.heading0), half(t.slice(nu).reverse(), o.heading0Lower)], tilt: walk(t).clasp + Math.PI };
}

/**
 * Solve the loop and check it. Returns { halves, tilt, failures, summary }: halves are the 12 and the 6 o'clock half, each
 * { pins, heading, turns, s, headHeading, seam, length }, the second in a frame turned half round about Z; tilt is the
 * clasp's lean about X; failures the checks that do not hold; summary plain figures for the report.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), loop = solveUneven(o, p0), { halves, tilt } = loop, [a, b] = halves, bad = [], names = ['12', '6'];
  halves.forEach((L, h) => {
    const N = L.pins.length - 1;
    for (let k = 0; k < N; k++) if (Math.abs(Math.hypot(L.pins[k + 1][0] - L.pins[k][0], L.pins[k + 1][1] - L.pins[k][1]) - segLength(k, o)) > 1e-9) bad.push(`pins ${k} and ${k + 1} of the ${names[h]} o'clock half are the wrong distance apart`);
    L.turns.forEach((t, k) => {
      if (!(t <= 1e-12)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends backwards`);
      if (!(Math.abs(t) <= o.maxTurn + 1e-9)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`);
    });
    // no link sits inside the head
    L.pins.forEach(([y, z], k) => {
      if (z + o.thicknessUp > D.backZ && Math.abs(y) < D.backR + 0.5) bad.push(`pin ${k} of the ${names[h]} o'clock half sits inside the case back`);
    });
  });
  const gap = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
  if (!(gap < 0.01)) bad.push(`the two halves miss each other in the clasp by ${gap.toFixed(4)} mm`);
  if (!(Math.abs(a.headHeading + Math.PI - tilt) < 1e-6 && Math.abs(b.headHeading + Math.PI + tilt) < 1e-6)) bad.push('the clasp is not straight');
  if (!(Math.abs(tilt) < 3.01 * DEG)) bad.push(`the clasp leans ${(Math.abs(tilt) / DEG).toFixed(1)} deg, more than 3`);
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) bad.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  if (Math.abs(o.hPins + o.cPins - o.pitch) > 1e-9) bad.push('the two pin distances do not add up to the pitch');
  if (o.rowCentre !== D.endLinkCentre) bad.push('the end link and the centre row differ in width');
  if (o.widthLug > D.lugGap) bad.push('the end link is wider than the gap between the lugs');
  if (Math.max(o.heading0, o.heading0Lower) > Math.atan(lugSlope(o.pinBaseY)) + 0.05) bad.push('the first link leaves above the line of the lug top');
  const last = Math.min(...halves.map(L => L.s[L.s.length - 1]));
  if (widthAt(last, o) > o.widthClasp + 0.05) bad.push('the taper is not spent before the clasp');
  const summary = {
    failures: bad, pin0: p0.map(v => +v.toFixed(3)), seam: a.seam.map(v => +v.toFixed(3)),
    pins: a.pins.length + b.pins.length, linksUpper: o.linksUpper, linksLower: o.linksLower, length: +(a.length + b.length).toFixed(1),
    turnsDeg: halves.map(L => L.turns.map(t => +(-t / DEG).toFixed(1))),
    maxTurnDeg: +(Math.max(...halves.flatMap(L => L.turns.map(Math.abs))) / DEG).toFixed(1),
    claspLeanDeg: +(-tilt / DEG).toFixed(1), widthAtLug: +widthAt(0, o).toFixed(2), widthAtClasp: +widthAt(last, o).toFixed(2),
    lastPins: halves.map(L => L.pins[L.pins.length - 1].map(v => +v.toFixed(3))),
    widest: halves.map(L => +Math.max(...L.pins.map(p => p[0])).toFixed(2)),
  };
  return { halves, tilt, failures: bad, summary };
}
