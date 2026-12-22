// The Oyster bracelet as numbers: its written figures, the three rows, where each piece of a link sits along the chain,
// and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is
// modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How an Oyster link is made, and so how this chain bends (site/watch3d/kit/knuckle.js): a link is one rigid piece of
// three bars, two outer bars side by side and a centre bar set further along. Links are joined by a screw or a pin, and
// the chain turns only there, once per link. Pin k of the loop is the screw at s = k * pitch, r is half the thickness:
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap   (a round about screw k, then a crisp end)
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r         (a crisp end, then a round about screw k + 1)
// The 12 o'clock half has one more link than the maker's full ones: a half-length link beside the clasp (pictures of a real
// 226570 show it, with a slotted screw), so the pitch belongs to the link: linkPitch(k, half).
// At the case the end link's centre tab takes the place of a centre bar and holds screw 0; at the clasp the clasp's
// outer knuckles take the place of outer bars and hold screw N.
import { DEG, widthAt } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Estimates are marked in the research file. */
export const BAND = {
  pitch: 10.2,         // [R] screw to screw of a full link (ruler photograph: 10.1 to 10.2)
  shortPitch: 5.3,     // [R] the half-length link between the last full link of the 12 o'clock half and the clasp
  segments: 7,         // links on the 12 o'clock half: 6 full ones, then the short one
  segmentsLower: 5,    // full links on the 6 o'clock half
  head: 16.5,          // [E] rigid half of the clasp, from its screw to its middle: 33 pin to pin, 36 over its ends
  pin0: [25.952, -1.238],  // (y, z) of the first screw; solveBand() derives it from the lug top, this is its value
  heading0: -44 * DEG, // [R] the first link leaves the upper end link pointing down by this much (43 to 46 on the front picture)
  heading0Lower: -46 * DEG,  // and the lower one
  claspLean: 3 * DEG,  // the clasp lies this near to level under the wrist, its 6 o'clock end the higher
  minTurn: 8 * DEG,    // every joint turns at least this much, so no two links lie in one straight line
  maxTurn: 30 * DEG,   // the kit's default is 24 deg, set for small links; an Oyster link is 10.2 long, so its joints open wider
  widthLug: 21.86,     // 0.07 clear of each lug
  widthClasp: 15.9,    // [R] 15.5 to 16
  taperLength: 48,     // [R] an even taper nearly all the way to the clasp
  taperOffset: 0,
  taperLinear: 0.85,
  thicknessUp: 1.425,  // top of a link above the pin line: 2.85 thick in all
  thicknessDown: 1.425,
  rowCentre: 9.25,     // [R] centre row at the lugs
  centreTaper: 0.075,  // [R] it narrows to about 8.8 beside the clasp; the outer rows take the rest of the taper
  rowGap: 0.08,        // clearance between neighbouring rows
  endGap: 0.16,        // between a bar's crisp end and the next link's round (0.016 of the pitch)
  topGap: 0.10,        // the end link's top sits this far below the lug tops
  pinBaseY: 26.8,      // where along the lug-top curve the first screw is hung (the curve runs on past the tip)
};

/** Screw to screw of link k of a half (0: 12 o'clock, 1: 6 o'clock). */
export function linkPitch(k, half, o = BAND) {
  return half === 0 && k === o.segments - 1 ? o.shortPitch : o.pitch;
}

/** Finish of the three rows, left to right: the top faces are all brushed along the bracelet, the flanks polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper;
  const outer = (w - centre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 3; i++) {
    const isOuter = i !== 1, rw = isOuter ? outer : centre;
    rows.push({ index: i, outer: isOuter, x0: x + (i ? o.rowGap / 2 : 0), x1: x + rw - (i < 2 ? o.rowGap / 2 : 0) });
    x += rw;
  }
  return rows;
}

/** Where the bars of link k lie along the chain, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, half = 0, o = BAND) {
  const p = linkPitch(k, half, o), bars = knuckleBars(0, { pitch: p, r: o.thicknessUp, gap: o.endGap }), s = k * o.pitch;
  return { outer: bars.outer.map(v => v + s), centre: bars.centre.map(v => v + s) };
}

/** Bracelet width at a distance s along the chain from pin 0 (negative s, between the lugs, is the lug width). */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first screw, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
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
 * Close the loop. kit/loop.js solves two equal halves; this bracelet has more links above than below, so its clasp sits
 * off the middle, toward 6 o'clock, and the longer half wraps further round to meet it. One chain is walked from the
 * upper screw 0 over the rigid clasp to the lower screw 0, with the clasp's lean given (o.claspLean). Of all the ways to
 * close it, this takes the one whose joints turn most evenly and change least from one to the next (least squares, with
 * Lagrange multipliers for the closing conditions), with every joint between o.minTurn and o.maxTurn: a joint that would
 * pass a limit is held at it, and the rest are solved again. Returns the two halves in the form kit/loop.js gives, each in
 * its own frame (the lower one turned half round about Z), and tilt, the clasp's lean about X.
 */
function solveUneven(o, p0) {
  const nu = o.segments, nl = o.segmentsLower, n = nu + nl, end = -2 * Math.PI - o.heading0Lower;
  const step = (p, th, d) => [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)];
  const walk = (t) => {
    let th = o.heading0, p = p0;
    for (let k = 0; k < nu; k++) { p = step(p, th, linkPitch(k, 0, o)); th -= t[k]; }
    const clasp = th;
    p = step(p, th, 2 * o.head);
    for (let k = nu; k < n; k++) { th -= t[k]; p = step(p, th, linkPitch(n - 1 - k, 1, o)); }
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
  const half = (turns, heading0, h) => {
    const pins = [[p0[0], p0[1]]], heading = [], pitches = turns.map((_, k) => linkPitch(k, h, o)), s = [0];
    let th = heading0;
    turns.forEach((v, k) => { heading.push(th); pins.push(step(pins[k], th, pitches[k])); s.push(s[k] + pitches[k]); th -= v; });
    const N = turns.length;
    return { pins, heading, headHeading: th, seam: step(pins[N], th, o.head), turns: turns.map(v => -v), opts: { ...o, segments: N }, pitches, s, length: s[N] + o.head };
  };
  return { halves: [half(t.slice(0, nu), o.heading0, 0), half(t.slice(nu).reverse(), o.heading0Lower, 1)], tilt: walk(t).clasp + Math.PI };
}

/** What must hold for the two halves to be one closed bracelet. Returns a list of failures. */
function checkUneven({ halves, tilt }, o) {
  const [a, b] = halves, bad = [], names = ['12', '6'];
  halves.forEach((L, h) => {
    L.pins.slice(1).forEach((p, k) => { if (Math.abs(Math.hypot(p[0] - L.pins[k][0], p[1] - L.pins[k][1]) - linkPitch(k, h, o)) > 1e-9) bad.push(`screws ${k} and ${k + 1} of the ${names[h]} o'clock half are not a link apart`); });
    L.turns.forEach((t, k) => {
      if (!(t <= 1e-12)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends backwards`);
      if (!(Math.abs(t) <= o.maxTurn + 1e-9)) bad.push(`joint ${k + 1} of the ${names[h]} o'clock half bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`);
    });
  });
  const gap = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
  if (!(gap < 0.01)) bad.push(`the two halves miss each other in the clasp by ${gap.toFixed(4)} mm`);
  if (!(Math.abs(a.headHeading + Math.PI - tilt) < 1e-6 && Math.abs(b.headHeading + Math.PI + tilt) < 1e-6)) bad.push('the clasp is not straight');
  if (!(Math.abs(tilt) < 3.01 * DEG)) bad.push(`the clasp leans ${(Math.abs(tilt) / DEG).toFixed(1)} deg, more than 3`);
  if (!(a.seam[0] < 0)) bad.push('the clasp does not sit toward 6 o\'clock');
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
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (Math.max(o.heading0, o.heading0Lower) > Math.atan(lugSlope(o.pinBaseY)) + 1e-9) failures.push('the first link leaves above the line of the lug top');
  // The seam between the end link and the first link shows 0.4 to 1.2 inside the lug tip, as measured on the front picture.
  const inside = D.lugTipY - (p0[0] - r - o.endGap / 2);
  if (inside < 0.4 || inside > 1.2) failures.push(`the first seam is ${inside.toFixed(2)} inside the lug tip, not 0.4 to 1.2`);
  // No part of a link sits inside the head. Each link is checked at its pins and at the ends of its bars.
  halves.forEach((L, h) => L.pins.forEach((p, k) => {
    const N = L.pins.length - 1, where = h ? ', 6 o\'clock half' : ', 12 o\'clock half';
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + (L.pitches[k] + r) * c, p[1] + (L.pitches[k] + r) * s], `the far end of link ${k}'s centre bar`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + o.thicknessUp > D.backZ && Math.abs(y) < D.backR) failures.push(`${what}${where} sits inside the case back`);
      if (k > 0 && z + o.thicknessUp > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`${what}${where} sits inside the lugs`);
    }
  }));
  const last = Math.min(...halves.map(L => L.s[L.s.length - 1]));
  if (widthAt(last, o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const taper = widthAt(last, o) / D.lugGap;
  if (taper < 0.70 || taper > 0.75) failures.push(`the bracelet narrows to ${taper.toFixed(2)} of the lug width, not 0.70 to 0.75`);
  if (o.segments !== 7 || o.segmentsLower !== 5) failures.push('the watch has 6 full links and a short one above the clasp, and 5 full links below it');
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: halves[0].seam.map(v => +v.toFixed(4)),
    pins: o.segments + o.segmentsLower + 2,
    links: o.segments + o.segmentsLower,
    linksUpper: o.segments,   // the last of these is the half-length one
    linksLower: o.segmentsLower,
    length: +(halves[0].length + halves[1].length).toFixed(1),
    turnsDeg: halves.map(L => L.turns.map(t => +(-t / DEG).toFixed(1))),
    maxTurnDeg: +(Math.max(...halves.flatMap(L => L.turns.map(Math.abs))) / DEG).toFixed(1),
    claspLeanDeg: +(-tilt / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2),
    widthAtClasp: +widthAt(last, o).toFixed(2),
    lastPins: halves.map(L => L.pins[L.pins.length - 1].map(v => +v.toFixed(3))),
    widest: halves.map(L => +Math.max(...L.pins.map(p => p[0])).toFixed(2)),
  };
  return { halves, tilt, failures, summary };
}
