// The Oyster bracelet as numbers: its written figures, the three rows, where a link's bars lie, and the solved loop.
// A link is one rigid piece of three bars and the chain turns once per link, at its screw (kit/knuckle.js): link k's
// two outer bars end in a round about screw k, its centre bar in a round about screw k + 1. (The first build hinged
// every 5.1 mm, outer pairs and centre links as separate links two pitches long; a real Oyster hinges once a link.) Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own, D, lugSlope, underLugTop } = size;

  /** Written figures, mm. Which are measured on pictures and which estimated: the research file. */
  const BAND = own('band', 'BAND', {
    pitch: 9.41,         // screw to screw: one link. Five links a half: the 45.9 of the first build's nine half-links, and 1.15 the clasp gave up
    segments: 5,         // links per half, screw 0 to screw 5
    head: 15.85,         // rigid half of the clasp, from screw 5 to the seam: the clasp's body ends at 14.1 (clasp.js), a gap short of the last links' rounds
    maxTurn: 35 * DEG,   // a round end concentric with its screw turns freely; the loop's most is 33.4
    pin0: [22.451, -0.264],  // (y, z) of the end link's pin; solveBand() derives it from the lug top, this is its value
    heading0: -40 * DEG, // the first segment leaves the end link pointing down by this much
    widthLug: 20,
    widthClasp: 17,
    taperLength: 47.05,  // the taper runs the whole chain, screw 0 to screw 5
    taperOffset: 0,      // so the width at pin 0 is exactly widthLug
    taperLinear: 1,      // a straight taper
    thicknessUp: 1.6,    // top of a link above the screw line: the radius of a link's round end
    thicknessDown: 1.6,  // inside face below the screw line (3.2 thick, as before, now even about the screws)
    centreShare: 0.48,   // the polished centre row's share of the width; the two brushed outer rows take 0.26 each
    rowGap: 0.07,        // clearance between neighbouring rows
    endGap: 0.15,        // between a bar's crisp end and the next link's round (kit/link.js, OYSTER.gap: 0.016 of the pitch)
    topGap: 0.15,        // the end link's top sits this far below the lug tops
    pinBaseY: 23.5,      // where along the lug-top curve the first pin is hung, just inside the lug tips
    pinAt: null,         // or, on a size measured on Rolex's side view, where the first pin is: the end link's top then leaves the lugs in a straight line for its round
    endLinkY: 24.05,     // how far the end link's centre tongue reaches, RHO past screw 0: 48.1 across the two
  });

  /** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
  const BRACELET = BAND;

  /** How far a round end reaches past the screw it turns about: its radius, half the link's thickness. */
  const RHO = BAND.thicknessUp;

  /** Finish of the three rows, left to right. */
  const ROW_FINISH = ['brushed', 'polished', 'brushed'];

  /**
   * The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each already inset by
   * half the row gap. All three narrow together with the taper.
   */
  function rowsAt(w, o = BAND) {
    const centre = w * o.centreShare, outer = (w - centre) / 2;
    const rows = [];
    let x = -w / 2;
    for (let i = 0; i < 3; i++) {
      const isOuter = i !== 1;
      const rw = isOuter ? outer : centre;
      rows.push({ index: i, outer: isOuter, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
      x += rw;
    }
    return rows;
  }

  /**
   * Where the bars of link k lie along the chain, as distances from screw 0: { outer: [s0, s1], centre: [s0, s1] }. The
   * outer bars start RHO behind screw k (the back of their round) and stop a gap short of the next link's round; the
   * centre bar starts a gap past the round before it and ends RHO past screw k + 1. The end link holds screw 0 with a
   * centre tongue between link 0's outer bars. The clasp holds screw 5 with a centre knuckle too (clasp.js), so the
   * last link is the one exception: its outer bars have a round about screw 5 as well, and its centre bar stops a gap
   * short of the clasp's knuckle.
   */
  function barsOf(k, o = BAND) {
    const b = knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
    if (k === o.segments - 1) return { outer: [b.outer[0], (k + 1) * o.pitch + o.thicknessUp], centre: [b.centre[0], (k + 1) * o.pitch - o.thicknessUp - o.endGap] };
    return b;
  }

  /** Bracelet width at a distance s along the chain from pin 0. */
  function bandWidth(s, o = BAND) {
    return widthAt(s, o);
  }

  /** The first pin, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
  function firstPin(o = BAND) {
    return o.pinAt ?? underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
  }

  /**
   * The line the end link's tops follow: topGap under the lug tops as far as `leave`, where that curve points straight at the round about
   * the first pin, and then straight to the round. Returns { leave, touch, slope }: both points as [y, z]. A pin hung from the
   * curve itself is met at once, so there leave and touch are one point.
   */
  function topLine(o = BAND) {
    if (!o.pinAt) { const q = underLugTop(o.pinBaseY, o.topGap); return { leave: q, touch: q, slope: lugSlope(o.pinBaseY) }; }
    const off = (y) => { const q = underLugTop(y, o.topGap), s = lugSlope(y), l = Math.hypot(1, s); return ((q[0] - o.pinAt[0]) * -s + (q[1] - o.pinAt[1])) / l - RHO; };
    let lo = D.lugRootY, hi = D.lugTipY;
    if (off(lo) < 0 || off(hi) > 0) throw new Error('end link: no line from the lug tops touches the round about the first pin');
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (off(mid) > 0) lo = mid; else hi = mid; }
    const s = lugSlope(lo), l = Math.hypot(1, s);
    return { leave: underLugTop(lo, o.topGap), touch: [o.pinAt[0] - RHO * s / l, o.pinAt[1] + RHO / l], slope: s };
  }

  /**
   * Solve the loop and check it. Returns { L, failures, summary }: L is kit/loop.js's solution (pins, heading, seam,
   * headHeading, turns, s), failures the list of checks that do not hold, summary plain figures for the report.
   */
  function solveBand(o = BAND) {
    const p0 = firstPin(o);
    const L = solveLoop(o, { pin0: p0 });
    const failures = checkLoop(L);
    // The written pin0 must be the one the build uses, so a check of the written figures is a check of this loop.
    if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
    // The end link fits between the lugs.
    const rows = rowsAt(widthAt(0, o), o);
    if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
    // The first segment leaves no higher than the lug top's line allows (a measured first pin: Rolex's first link does leave flatter than the end
    // link's top, which falls steeply to its round), and no pin sits inside the head.
    const slope = Math.atan(topLine(o).slope);
    if (!o.pinAt && o.heading0 > slope + 1e-9) failures.push('the first segment leaves above the line of the lug top');
    const half = o.thicknessUp;
    L.pins.forEach((p, k) => {
      if (p[1] > D.backZ - half && Math.abs(p[0]) < D.backR + half) failures.push(`pin ${k} sits inside the case back`);
      if (k > 0 && p[1] > -half && Math.abs(p[0]) < D.lugTipY) failures.push(`pin ${k} sits inside the lugs`);
    });
    const N = o.segments;
    if (Math.abs(p0[0] + RHO - o.endLinkY) > 0.05) failures.push(`the end link reaches ${(p0[0] + RHO).toFixed(2)}, not ${o.endLinkY}`);
    if (Math.abs(widthAt(L.s[N], o) - o.widthClasp) > 0.01) failures.push('the taper is not spent at the clasp');
    const summary = {
      failures,
      pin0: p0.map(v => +v.toFixed(3)),
      seam: L.seam.map(v => +v.toFixed(4)),
      pins: (N + 1) * 2,
      links: N * 2,
      length: +(2 * L.length).toFixed(1),
      maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
      widthAtLug: +widthAt(0, o).toFixed(2),
      widthAtClasp: +widthAt(L.s[N], o).toFixed(2),
      lastPin: L.pins[N].map(v => +v.toFixed(3)),
      widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
    };
    return { L, failures, summary };
  }

  return { BAND, BRACELET, RHO, ROW_FINISH, rowsAt, barsOf, bandWidth, firstPin, topLine, solveBand };
};
