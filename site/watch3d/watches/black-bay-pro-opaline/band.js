// The rivet bracelet as numbers. Pure maths (no three.js, no canvas), so tools/watch3d-loopcheck.mjs can run it.
//
// The two halves are not alike: 7 links from the 12 o'clock lugs, 6 from the 6 o'clock lugs, with the clasp level under
// the wrist and off-centre towards 6. kit/loop.js solves one half down to the plane y = 0, so each half is solved on
// its own, with its own share of the clasp (head) and its own wrist shape, and the two must arrive at the same height.
//
// A link is three bars: two outer ones side by side and a centre one set 3.2 further along, hinged at a pin (the kit's
// knuckle layout). Pin k of a half is at s = k * pitch from its first pin. Rivets: one at the outer bar's own pin, one
// 7.0 further on, at the middle of its round far end.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { knuckleBars, knuckleLink, linkBends, checkBand, placeLink } from '../../kit/knuckle.js';
import { D, lugTop } from './dims.js';

/** Written figures, mm and radians. [R] read off pictures of this model, [E] chosen; see the research file. */
export const BAND = {
  pitch: 10.25,         // [R] 10.15 to 10.3 on three pictures
  links12: 7,           // [R] counted on the side-on photograph of the closed bracelet, 12 o'clock on the left
  links6: 6,            // [R] same photograph: the clasp's catch end is on this half
  claspSpan: 35.6,      // [R] the clasp, pin to pin, with its T-fit slide pushed in
  head12: 7.81,         // [E] the clasp's share on the 12 o'clock side of y = 0, found so both halves meet...
  head6: 27.79,         // [E] ...and the rest: the clasp's middle sits 10 towards 6 o'clock
  pin0: [25.05, -1.6],  // [R] (y, z) of the first pin, just past the lug tips
  heading0: -40 * DEG,  // [R] the first link leaves the case pointing down by this much (36 and 45 on the photograph)
  maxTurn: 45 * DEG,    // [R] joints of the free bracelet bend further than this
  thickness: 3.1,       // [R] 3.0 to 3.25 on three links seen from the side
  endGap: 0.13,         // [R] between a bar's end and the next link's round
  rowGap: 0.08,         // [E] between the rows
  centreW: 9.05,        // [R] the centre row, the same at every link
  capsuleTop: 1.15,     // [R] corner radii at the outer bars' far end: seen from the side each is a capsule
  capsuleUnder: 1.15,
  widthEnd: 19.85,      // [R] the end link, between lugs 20 apart
  widthLug: 19.25,      // [R] first link; WIDTHS has the rest
  widthClasp: 16.05,    // [R] links nearest the clasp
  taperLength: 30, taperOffset: 0,
  claspWidth: 18.3,     // [R]
  claspR: 80,           // [E] radius of the clasp's curve along the pins
  claspOut: 2.4,        // [R] its outer face stands this far outside the line of the pins...
  claspIn: 2.2,         // [E] ...and its inner side this far inside
};

/** Figures of the links and end links that only bracelet.js needs, mm. */
export const LINK = {
  BEVEL: 0.4,       // [R] polished rounded edge between brushed top and mirror flank
  DOME: 0.13,       // [E] the flank is domed, so its reflection runs from light to dark round the edge
  HAIR: 0.09,       // [E] eased edge along the gaps between the rows
  CUP_R: 1.06,      // [R] bright ring round a rivet, 2.1 across
  HEAD_R: 0.88,     // [R] the domed head...
  HEAD_H: 0.48,     // [R] ...and how far it stands out
  FLAT_R: 0.8,      // [R] ring of a flat pin end or a screw
  CREASE_Y: 21.9,   // [R] where the end link's plate stops and its short centre piece starts
  CREASE_GAP: 0.11, // [R]
  TOP_DEPTH: 0.05,  // [E] the end link lies this far under the lugs' top line
  BLOCK_IN: 15.9,   // [E] the outer blocks run in to here, under the bezel and inside the case wall
  PLATE_IN: 18.0,   // [E] the centre plate likewise
  PLATE_T: 1.6,     // [E] its thickness; the space behind it is open to the wrist, as on the watch
  RING_R: 18.4,     // [E] the blocks' inner ends follow the case back's edge (backR 18.2)
  FLOOR: 0.1,       // [E] the blocks' undersides sit this far above the lugs' undersides
  CLEAR: 1.7,       // [E] the blocks stay this far from the first pin: 0.15 off link 0's rounds
  PIECE_BULGE: 0.1, // [E] the short centre piece's top is a little convex
  THIN: 0.003,      // [E] triangles saved: how far a dropped profile point may lie off the outline, longest step
  THIN_STEP: 0.8,
  CLEAR_MIN: 0.08,  // [E] two bars that meet end to end must keep this much between them
};

/** Width of each link from the case on: real steps, not a smooth taper. [R] */
export const WIDTHS = [19.25, 17.4, 16.05, 16.05, 16.05, 16.05, 16.05];

/** Wrist shape of each half for kit/loop.js. The 6 o'clock half has fewer links to go round with, so it turns later. */
export const SHAPE = {
  12: { peak: 0.79, spread: 0.19, second: 0.08, peak2: 0.9, spread2: 0.85, base: 0.3 },
  6: { peak: -0.21, spread: 0.59, second: 0.27, peak2: 1.009, spread2: 0.11, base: 0.3 },
};

/** The three rows of a link w wide: [{ index, outer, x0, x1 }], left to right, inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.centreW / 2, g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -c - g },
    { index: 1, outer: false, x0: -c + g, x1: c - g },
    { index: 2, outer: true, x0: c + g, x1: w / 2 },
  ];
}

/** Where link k's bars lie along its half: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) { return knuckleBars(k, { pitch: o.pitch, r: o.thickness / 2, gap: o.endGap }); }

/** Distances of the two rivets from link k's own pin. */
export function rivetsAt(o = BAND) { return [0, o.pitch - o.thickness - o.endGap]; }

/**
 * What shows at a link's rivets: 'dome' (a riveted head), 'screw' (slotted) or 'pin' (its flat other end).
 * half 12 or 6, k from the case, side +1 (crown) or -1. The links nearest the clasp come out: 4 and 3 of them. [R]
 */
export function headsOf(half, k, side) {
  const removable = k >= 3;
  const near = !removable ? 'dome' : (half === 6) === (side > 0) ? 'screw' : 'pin';
  return { near, far: 'dome' };
}

/** The clasp's curve through both end pins: z of the pin line at y, in the watch's frame (12 o'clock is +y). */
export function claspArc(half12, half6, o = BAND) {
  const y12 = half12.pins[half12.pins.length - 1][0], y6 = -half6.pins[half6.pins.length - 1][0], zp = half12.pins[half12.pins.length - 1][1];
  const yc = (y12 + y6) / 2, half = (y12 - y6) / 2, zc = zp + Math.sqrt(o.claspR ** 2 - half ** 2);
  return { y12, y6, zPin: zp, yc, zc, r: o.claspR, at: (y) => zc - Math.sqrt(o.claspR ** 2 - (y - yc) ** 2) };
}

/** Side profiles (kit/knuckle.js) of every link of one solved half, in each link's own frame. */
export function profiles(L, turn0, o = BAND) {
  const r = o.thickness / 2, last = L.pins.length - 2;
  return linkBends(L, turn0, { follow: 1 }).map(({ bendA, bendB }, k) => {
    const plain = knuckleLink({ pitch: o.pitch, r, gap: o.endGap, bendA, bendB });
    const round = knuckleLink({ pitch: o.pitch, r, gap: o.endGap, bendA, bendB, lipTop: o.capsuleTop, lipUnder: o.capsuleUnder });
    return { outer: round.outer, centre: plain.centre, last: k === last, top: plain.top, under: plain.under };
  });
}

/** Turn at the first pin, for the first link's shape only: like all the others it is arched to its near end too. [R] */
export const TURN0 = -14 * DEG;

/**
 * Solve both halves and check them. Returns { halves: { 12: { L, links }, 6: { L, links } }, clasp, failures, summary }.
 * Both L are in their own (y, z) frame with y pointing away from the case; the 6 o'clock half is drawn turned by half
 * a turn about the watch's axis, so its y is the watch's -y.
 */
export function solveBand(o = BAND) {
  const failures = [], half = (n, head, shape) => solveLoop({ ...o, ...shape, segments: n, head });
  const L12 = half(o.links12, o.head12, SHAPE[12]), L6 = half(o.links6, o.head6, SHAPE[6]);
  for (const [name, L] of [['12 o\'clock half', L12], ['6 o\'clock half', L6]]) failures.push(...checkLoop(L).map(f => `${name}: ${f}`));
  if (Math.abs(o.head12 + o.head6 - o.claspSpan) > 1e-6) failures.push(`the clasp's two shares are ${(o.head12 + o.head6).toFixed(3)} together, not ${o.claspSpan}`);
  const off = L12.seam[1] - L6.seam[1];
  if (Math.abs(off) > 0.02) failures.push(`the two halves reach the clasp ${off.toFixed(3)} mm apart in height, so it is not level`);
  if (o.links12 + o.links6 !== 13) failures.push(`${o.links12 + o.links6} links, not the 13 counted`);
  if (WIDTHS[0] > D.lugGap || o.widthEnd > D.lugGap) failures.push('the bracelet is wider than the gap between the lugs');
  const r = o.thickness / 2;
  if (Math.hypot(o.pin0[0] - D.lugTipY, 0) < r) failures.push('the first link\'s round runs into the lug tips');
  for (const [name, L] of [['12', L12], ['6', L6]]) L.pins.forEach(([y, z], k) => {
    if (Math.abs(y) < D.backR && z + r > D.backZ) failures.push(`pin ${k} of the ${name} o'clock half is inside the case back`);
    if (k && Math.abs(y) < D.lugTipY && z + r > D.lugTipZ) failures.push(`pin ${k} of the ${name} o'clock half is inside the lugs`);
  });
  const halves = {}, smooth = {};
  for (const [name, L] of [[12, L12], [6, L6]]) {
    const links = profiles(L, TURN0, o);
    halves[name] = { L, links };
    const c = checkBand(L, { outer: links.map((p, k) => placeLink(L, k, p.outer)), centre: links.map((p, k) => placeLink(L, k, p.centre)), thickness: o.thickness, turn0: TURN0 });
    smooth[name] = { ripple: c.ripple.worst, step: c.step, mismatch: c.mismatch };
    failures.push(...c.failures.map(f => `${name} o'clock half: ${f}`));
  }
  const deg = (L) => L.turns.map(t => +(-t / DEG).toFixed(1));
  const summary = {
    failures, pin0: [...o.pin0], seam: L12.seam.map(v => +v.toFixed(4)), seam6: L6.seam.map(v => +v.toFixed(4)),
    pins: o.links12 + o.links6 + 2, links: o.links12 + o.links6, length: +(L12.length + L6.length).toFixed(1),
    maxTurnDeg: Math.max(...deg(L12), ...deg(L6)), turns12: deg(L12), turns6: deg(L6), widthAtLug: WIDTHS[0], widthAtClasp: WIDTHS[6],
    widest: +Math.max(...L12.pins.map(p => p[0]), ...L6.pins.map(p => p[0])).toFixed(2), smooth, lugTopAtTip: +lugTop(D.lugTipY - 0.5).toFixed(2),
  };
  return { halves, clasp: claspArc(L12, L6, o), failures, summary };
}
