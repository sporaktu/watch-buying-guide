// The bracelet as numbers: its written figures, the three rows, where each piece of a link sits along the chain, and the
// solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// This is the current bracelet (black dials from 2024, teak dials from 2025): links rounded like capsules, a slotted
// screw through one round end of each, polished centre links and brushed outer ones, 20 wide at the case and 18 at the
// clasp. It is not the flat-linked bracelet of 2017 to 2024 that most reviews show.
//
// How it bends (site/watch3d/kit/knuckle.js): a link is one rigid piece, two outer bars and a centre bar set further
// along. The chain turns only at the screws, once per link. Pin k of the loop is the screw at s = k * pitch, r is half
// the thickness:
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// Both ends of every bar are round here (an Oyster's far end is square). At the case the end link carries a centre bar
// of its own, from -pitch + r + gap to r, which holds screw 0. At the clasp the clasp's end piece has the outer bars'
// round ends and holds screw N.
import { DEG, widthAt } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, endSlope, underEndTop } from './dims.js';

/** This link's shape, as ratios measured on Omega's pictures of this bracelet (the research file). */
export const CAPSULE = {
  thickness: 0.42,   // x pitch [R]: 3.5 on 8.4; 3.5 to 3.8 worked out on Omega's open-clasp picture
  gap: 0.02,         // x pitch [R]: between two round ends of a row
  lipTop: 0.80,      // x half thickness [R]: corner radius of a bar's far end on the outer face: all but a full round
  lipUnder: 0.62,    // x half thickness [R]: and on the wrist face, a little tighter
  screwR: 0.96,      // mm [R]: radius of the screw's countersunk hole in the flank; the slotted head inside is 0.8
};

/** Written figures, mm. */
export const BAND = {
  pitch: 8.4,          // [R] screw to screw: 220 px at 26.2 px/mm on Omega's straight-on clasp picture
  segments: 7,         // links on the 12 o'clock half, pin 0 to pin 7
  segmentsLower: 7,    // and on the 6 o'clock half. [E] sized to a 17.5 cm wrist; as sold it is longer: Omega's picture shows six screwed links and more
  head: 14.5,          // [R] rigid half of the clasp, from its screw to its middle: 29 from pin to pin
  pin0: [23.89, -2.043],  // (y, z) of the first screw; solveBand() derives it from the end link's top, this is its value
  heading0: -51 * DEG, // [R] the first link leaves the upper end link pointing down by this much
  heading0Lower: -53 * DEG,
  claspLean: 1 * DEG,  // [E] the clasp lies this near to level under the wrist, its 6 o'clock end the higher
  minTurn: 5 * DEG,    // every joint turns at least this much, so no two links lie in one straight line
  maxTurn: 34 * DEG,   // capsule links turn freely about their screws
  widthLug: 19.9,      // 0.05 clear of each lug
  widthClasp: 18.0,    // [P] a 2 mm taper from end link to clasp
  taperLength: 48,     // [E] the taper is spent over this length from pin 0
  taperOffset: 0,
  taperLinear: 1,
  thicknessUp: 1.75,   // [R] top of a link above the pin line: 3.5 thick in all
  thicknessDown: 1.75,
  centreShare: 0.505,  // [R] the centre row's share of the width: 10.1 of 20 at the lugs, 8.95 of 18 at the clasp
  rowGap: 0.08,        // [E] clearance between neighbouring rows
  endGap: 0.17,        // [R] between two round ends of a row, at their closest
  pinBaseY: 25.23,     // where along the end link's top line the first screw is hung (the line runs on past the lug)
};

/** The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = w * o.centreShare / 2, g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -c - g },
    { index: 1, outer: false, x0: -c + g, x1: c - g },
    { index: 2, outer: true, x0: c + g, x1: w / 2 },
  ];
}

/** Where the bars of link k lie along the chain, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) {
  return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
}

/** Bracelet width at a distance s along the chain from pin 0 (negative s, between the lugs, is the lug width). */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first screw, hung under the end link's top so that the first link carries on from it. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underEndTop(o.pinBaseY, o.thicknessUp);
}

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
 * Close the loop. kit/loop.js solves two equal halves; this one takes any count on either side. One chain is walked from the
 * upper screw 0 over the rigid clasp to the lower screw 0, with the clasp's lean given (o.claspLean). Of all the ways to
 * close it, this takes the one whose joints turn most evenly and change least from one to the next (least squares, with
 * Lagrange multipliers for the closing conditions), with every joint between o.minTurn and o.maxTurn: a joint that would
 * pass a limit is held at it, and the rest are solved again. Returns the two halves in the form kit/loop.js gives, each in
 * its own frame (the lower one turned half round about Z), and tilt, the clasp's lean about X.
 */
function solveUneven(o, p0) {
  const nu = o.segments, nl = o.segmentsLower, n = nu + nl, P = o.pitch, end = -2 * Math.PI - o.heading0Lower;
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
  // what is kept small: each turn's distance from the mean, squared, and each step between neighbours in a half, squared
  const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0) - 1 / n));
  for (let i = 0; i < n - 1; i++) if (i !== nu - 1) { G[i][i]++; G[i + 1][i + 1]++; G[i][i + 1]--; G[i + 1][i]--; }
  let t = Array(n).fill((o.heading0 - end) / n);
  const held = new Map();
  for (let tries = 0; tries <= n; tries++) {
    for (let round = 0; round < 80; round++) {
      const c = miss(t), J = c.map(() => []);
      for (let i = 0; i < n; i++) miss(t.map((v, j) => v + (j === i ? 1e-6 : 0))).forEach((v, j) => { J[j][i] = (v - c[j]) / 1e-6; });
      const want = J.map((row, j) => row.reduce((sum, v, i) => sum + v * t[i], 0) - c[j]);
      for (const [i, v] of held) { J.push(t.map((_, j) => (j === i ? 1 : 0))); want.push(v); }
      const A = [...G.map((row, i) => [...row, ...J.map(q => q[i])]), ...J.map(q => [...q, ...J.map(() => 0)])];
      const next = solveLinear(A, [...t.map(() => 0), ...want]).slice(0, n);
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


/** What must hold for the two halves to be one closed bracelet. Returns a list of failures. */
function checkUneven({ halves, tilt }, o) {
  const [a, b] = halves, bad = [], names = ['12', '6'];
  halves.forEach((L, h) => {
    L.pins.slice(1).forEach((p, k) => { if (Math.abs(Math.hypot(p[0] - L.pins[k][0], p[1] - L.pins[k][1]) - o.pitch) > 1e-9) bad.push(`screws ${k} and ${k + 1} of the ${names[h]} o'clock half are not a pitch apart`); });
    L.turns.forEach((t, k) => {
      if (!(t <= 1e-12)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends backwards`);
      if (!(Math.abs(t) <= o.maxTurn + 1e-9)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`);
    });
  });
  const gap = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
  if (!(gap < 0.01)) bad.push(`the two halves miss each other in the clasp by ${gap.toFixed(4)} mm`);
  if (!(Math.abs(a.headHeading + Math.PI - tilt) < 1e-6 && Math.abs(b.headHeading + Math.PI + tilt) < 1e-6)) bad.push('the clasp is not straight');
  if (!(Math.abs(tilt) < 3.01 * DEG)) bad.push(`the clasp leans ${(Math.abs(tilt) / DEG).toFixed(1)} deg, more than 3`);
  return bad;
}

/**
 * Solve the loop and check it. Returns { halves, tilt, failures, summary }: halves are the 12 and the 6 o'clock half,
 * each as kit/loop.js gives one (pins, heading, seam, headHeading, turns, s), the second in a frame turned half round
 * about Z; tilt is the clasp's lean about X; failures the checks that do not hold; summary plain figures for the report.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), loop = solveUneven(o, p0), { halves, tilt } = loop;
  const failures = checkUneven(loop, o), r = o.thicknessUp;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the end link's top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (Math.max(o.heading0, o.heading0Lower) > Math.atan(endSlope(o.pinBaseY)) + 0.01) failures.push('the first link leaves above the line of the end link\'s top');
  // The seam between the end link and the first outer bar shows at the lug's tip, as on the maker's front picture.
  const seamY = underEndTop(o.pinBaseY, 0)[0] - (r + o.endGap / 2) * Math.cos(Math.atan(endSlope(o.pinBaseY)));
  if (Math.abs(seamY - D.lugTipY) > 0.35) failures.push(`the first seam is at y ${seamY.toFixed(2)}, not at the lug's tip ${D.lugTipY}`);
  // No part of a link sits inside the head.
  halves.forEach((L, h) => L.pins.forEach((p, k) => {
    const N = L.pins.length - 1, where = h ? ', 6 o\'clock half' : ', 12 o\'clock half';
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `the far end of link ${k}'s centre bar`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + r > D.backGlassZ && Math.abs(y) < D.backR + 0.3) failures.push(`${what}${where} sits inside the case back`);
      if (k > 0 && z + r > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`${what}${where} sits inside the lugs`);
    }
  }));
  const last = Math.min(...halves.map(L => L.s[L.s.length - 1]));
  if (Math.abs(widthAt(last, o) - o.widthClasp) > 0.01) failures.push('the taper is not spent before the clasp');
  const all = halves.flatMap(L => L.pins), ys = halves.map(L => Math.max(...L.pins.map(p => p[0])));
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: halves[0].seam.map(v => +v.toFixed(4)),
    pins: o.segments + o.segmentsLower + 2,
    links: o.segments + o.segmentsLower,
    linksUpper: o.segments,
    linksLower: o.segmentsLower,
    length: +(halves[0].length + halves[1].length).toFixed(1),
    turnsDeg: halves.map(L => L.turns.map(t => +(-t / DEG).toFixed(1))),
    maxTurnDeg: +(Math.max(...halves.flatMap(L => L.turns.map(Math.abs))) / DEG).toFixed(1),
    claspLeanDeg: +(-tilt / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2),
    widthAtClasp: +widthAt(last, o).toFixed(2),
    lastPins: halves.map(L => L.pins[L.pins.length - 1].map(v => +v.toFixed(3))),
    widest: ys.map(v => +v.toFixed(2)),
    wrist: [+(ys[0] + ys[1] - 2 * r).toFixed(1), +(D.backGlassZ - Math.min(...all.map(p => p[1])) - r).toFixed(1)],   // the room inside the loop, mm
  };
  return { halves, tilt, failures, summary };
}
