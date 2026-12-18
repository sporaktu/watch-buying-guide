// The integrated three-row bracelet as numbers: its written figures, the three rows, where every block and prism of
// one half sits, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a link is modelled. bracelet.js (the links) and clasp.js (the hidden butterfly clasp under the seam) both
// build from solveBand(), so they meet.
//
// How the bracelet is made (JLC's and the reviewers' pictures; research file, "Bracelet"):
//   - Three rows. The centre row keeps its width; the two outer rows take all of the taper.
//   - The pattern repeats every `pitch`. An OUTER link is one pitch long, brushed along the bracelet, with a polished
//     bevel along its outer edge. In the middle of its length a polished PRISM lies across the centre row: a low roof
//     whose ridge runs across the bracelet, with a pointed tip at each end that reaches into the outer rows, where the
//     outer link is cut away in a polished V to take it. Between two prisms the centre row is a brushed BLOCK.
//   - The outer links' joints line up with the middle of the centre blocks: the chain's pins are there. So the chain
//     is: pin k, at the joint between outer links; SEGMENT k (pin k to pin k + 1) is rigid and carries the two outer
//     links and the prism between them; centre BLOCK k is centred on pin k and bridges segments k - 1 and k, lying at
//     the mean of their headings.
//   - Block 0 sits half in the notch of the case (dims.js, notchHalfX and notchY): the case has no lugs, and the
//     outer links of segment 0 butt against the case's end face (dims.js, caseEnd()).
//   - The clasp is a butterfly hidden under the last links: from outside the pattern runs on unbroken across the
//     seam, and the centre block on the seam carries the JL emblem. The last `headLinks` segments of each half lie
//     straight, over the clasp's folded blades.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, caseTopSlope, underCaseTop, caseEnd } from './dims.js';

/** Written figures, mm. Estimates are marked in the research file. */
export const BAND = {
  pitch: 6.4,           // pin to pin: one outer link, or one block and one prism
  segments: 9,          // articulated segments per half, pin 0 to pin 9
  headLinks: 2,         // rigid segments per half after pin 9, over the clasp: pins 10 and 11 (the seam) lie in line
  head: 12.8,           // = headLinks * pitch: from pin 9 to the seam
  pin0: [20.388, -0.068],  // (y, z) of the first pin, inside the end of the case; solveBand() derives it, this is its value
  heading0: Math.atan(caseTopSlope(D.caseEndY)), // segment 0 leaves square to the case's end face (caseEnd), about -37.4 degrees
  widthLug: 24.4,       // at the case's end
  widthClasp: 18.0,     // from the fourth link on
  taperLength: 22,      // the taper is spent over this length from pin 0: the first three links and a little more
  taperOffset: 0,       // so the width at pin 0 is exactly widthLug
  taperLinear: 0.85,    // nearly a straight taper: 24.4, 22.6, 20.6, 18.7, then 18.0 (measured 24.8, 22.2, 20.2, 18.6, 17.9)
  maxTurn: 24 * DEG,
  base: 0.8, spread: 0.22, // the wrist: with links this long the turn is shared out evenly (15 to 18.4 degrees a joint)
  thicknessUp: 1.0,     // top face above the pin line
  thicknessDown: 1.7,   // inside face below the pin line: a link is 2.7 thick
  rowCentre: 10.2,      // the centre row, constant to the clasp
  rowGap: 0.08,         // clearance between neighbouring rows
  endGap: 0.08,         // clearance between consecutive links in a row, at the top face
  relief: 11 * DEG,     // below the pin line each end face of a link leans back by this much, so a joint can turn
  blockLen: 4.25,       // a centre block along the bracelet
  prismLen: 2.0,        // a prism along the bracelet: 4.25 + 2.0 + two gaps of 0.075 = one pitch
  prismTip: 1.5,        // how far each pointed tip reaches into the outer row, from the centre row's edge
  prismDrop: 0.5,       // the prism's long edges lie this far below the brushed tops; its ridge and tips are level
  edgeBevel: 0.45,      // polished bevel along the outer edge of the outer links, 45 degrees
  pinDepth: 1.0,        // = thicknessUp: the first pin hangs this far under the top of the case at pinBaseY
  pinBaseY: 21.0,       // where on the line of the case's top the first outer link starts: 0.1 clear of the end face
  screwR: 0.55,         // the slotted screw heads on the links' flanks (one each side per pin, flush)
};

/**
 * The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left (-X) to right, each already inset by
 * half the row gap (the outermost edges are not inset). The centre row keeps its width; the outer rows take the taper.
 */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -c - g },
    { index: 1, outer: false, x0: -c + g, x1: c - g },
    { index: 2, outer: true, x0: c + g, x1: w / 2 },
  ];
}

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first pin: under the line of the case's top, pinDepth down, square to it. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underCaseTop(o.pinBaseY, o.pinDepth);
}

/**
 * Solve the loop and check it. Returns { L, layout, failures, summary }.
 *   L         kit/loop.js's solution: pins[0..N], heading[0..N-1], headHeading (-180 degrees), seam, turns, s.
 *   layout    one half, 12 o'clock side, in the (y, z) plane; the 6 o'clock half is the same turned half a turn about Z:
 *     pins      [y, z] of pins 0..N+headLinks (the last is the seam), the head's pins in line after pin N
 *     segments  [{ k, pin: [y, z], heading, s0, s1, w0, w1, head }] for k = 0..N+headLinks-1: the rigid piece from pin
 *               k to pin k + 1 (outer links and prism). s is the length along the chain, w the bracelet's width there.
 *               In the segment's own frame the pin line runs from (0, 0) to (pitch, 0), u along it, v out of the top.
 *     blocks    [{ k, pin: [y, z], heading, w, first, seam }] for k = 0..N+headLinks: the centre block centred on pin k,
 *               lying at the mean heading of its two segments (block 0: the first segment's; the seam block: level).
 *               The seam block is clasp.js's (one, shared by the halves); bracelet.js builds the others.
 *   failures  the checks that do not hold; summary plain figures for the report.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  const N = o.segments, M = o.headLinks, P = o.pitch;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the case, [${p0.map(v => v.toFixed(3))}]`);
  if (Math.abs(o.heading0 - Math.atan(caseTopSlope(D.caseEndY))) > 0.001) failures.push('segment 0 does not leave in the line of the top of the case at its end');
  if (Math.abs(o.head - M * P) > 1e-9) failures.push('the head is not a whole number of links');
  if (Math.abs(o.blockLen + o.prismLen + 2 * (P - o.blockLen - o.prismLen) / 2 - P) > 1e-9 || P - o.blockLen - o.prismLen < 0.1) failures.push('a block and a prism do not fill one pitch with a gap each side');
  if (Math.abs(o.widthLug - 2 * D.caseEndX) > 0.01) failures.push('the first link is not as wide as the end of the case');
  if (o.rowCentre / 2 + o.rowGap > D.notchHalfX) failures.push('the centre row does not fit the notch in the case');
  // pins and headings of the whole half, head included
  const pins = L.pins.map(p => [p[0], p[1]]), heading = L.heading.slice();
  for (let i = 1; i <= M; i++) {
    const a = pins[N + i - 1];
    pins.push([a[0] + P * Math.cos(L.headHeading), a[1] + P * Math.sin(L.headHeading)]);
    heading.push(L.headHeading);
  }
  if (Math.hypot(pins[N + M][0] - L.seam[0], pins[N + M][1] - L.seam[1]) > 1e-6) failures.push('the head does not end on the seam');
  const segments = heading.map((h, k) => ({ k, pin: pins[k], heading: h, s0: k * P, s1: (k + 1) * P, w0: bandWidth(k * P, o), w1: bandWidth((k + 1) * P, o), head: k >= N }));
  const blocks = pins.map((p, k) => {
    const before = k === 0 ? heading[0] : heading[k - 1], after = k === N + M ? L.headHeading : heading[k];
    return { k, pin: p, heading: (before + after) / 2, w: bandWidth(k * P, o), first: k === 0, seam: k === N + M };
  });
  // Block 0 lies in the notch: its inner end must stay clear of the notch's wall and of the bezel.
  const b0 = blocks[0], reach = b0.pin[0] - (o.blockLen / 2) * Math.cos(b0.heading) + o.thicknessUp * Math.sin(-b0.heading);
  if (reach < D.notchY + 0.1) failures.push(`block 0 reaches y ${reach.toFixed(2)}, into the wall of the notch at ${D.notchY}`);
  // The first outer link butts on the end face of the case with a small gap.
  const E = caseEnd();
  const gap = (o.pinBaseY - E.top[0]) / E.dir[0];
  if (gap < 0.02 || gap > 0.3) failures.push(`the first outer link stands ${gap.toFixed(2)} off the end of the case`);
  // No pin inside the case back, and the taper spent before the clasp.
  pins.forEach((p, k) => {
    if (k > 0 && p[1] > D.backZ - o.thicknessUp && Math.abs(p[0]) < D.backR) failures.push(`pin ${k} sits inside the case back`);
  });
  if (bandWidth((N - 1) * P, o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  if (o.widthClasp - o.rowCentre < 2 * (o.prismTip + o.edgeBevel + 0.8)) failures.push('the outer rows at the clasp are too narrow for the prism tips');
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: L.seam.map(v => +v.toFixed(4)),
    pins: (N + M) * 2 + 1,
    links: (N + M) * 2,
    length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2),
    widthAtClasp: +bandWidth(N * P, o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, layout: { pins, segments, blocks }, failures, summary };
}
