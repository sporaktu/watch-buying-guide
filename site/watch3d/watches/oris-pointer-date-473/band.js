// The Oris H-link bracelet (8 19 06) as numbers: its written figures, the shape of one link and the solved loop. Pure
// maths (no three.js, no canvas), so node can check the loop before a link is modelled. bracelet.js and clasp.js build
// from it. Figures read off the maker's pictures (research file, Bracelet).
//
// How the bracelet is made. Every link is a brushed H: two arms, one along each flank, joined by a crossbar. Between two
// crossbars, over the joint, lies a separate polished plate as wide as the H's opening. An arm's top is an arc of about
// 16 mm radius, so each link is a slim pillow and a shallow V shows between two arms; the plate bridges that V in the
// middle and stands level with the crowns of the links. The bracelet's silhouette is therefore crown, plate, crown,
// plate: one smooth band, although the arms alone dip at every joint.
//
// THE LINK'S OWN FRAME: y along the chain, from the joint nearer the case (0) to the next (pitch); z outward from the
// line through the joints; x across. The joint is where two links' faces meet. The plate of joint k lies in the frame
// that halves the joint's turn (plateFrame): real plates are pinned to both links and settle there too.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { D, lugTopHeading } from './dims.js';

export const BAND = {
  pitch: 8.7,           // [R] seam to seam on the maker's picture of the bracelet lying flat: 8.7 to 8.8 over five links
  segments: 7,          // [E] links a half: five are seen before the picture ends; seven close the loop at a wrist's size
  head: 11.4,           // [R] from the last joint to the butt joint of the clasp: clasp link A on one half; the short
                        //     link (5.0) and clasp part B (6.4) on the other
  shortLink: 5.0,       // [R]
  pin0: [22.0439, -2.8371],  // the joint between end link and first link; solveBand() derives it, this is its value
  heading0: -48 * DEG,  // [E] the first link leaves the lug pointing down by this much
  maxTurn: 26 * DEG,    // the kit's 24 is for shorter links
  gap: 0.10,            // [R] between two arms' end faces, half of it on each link
  up: 1.75, down: 1.2,  // [E] crown of a link above the line through the joints, and its inside face below it
  crownR: 16,           // [R] radius of the arms' tops: about 0.6 lower at the joints than in the middle
  endR: 0.4,            // [R] the round where an arm's top meets its end face
  heelR: 1.0,           // [E] the round at the foot of an end face: the room two links need to turn
  firstLift: 0.12,      // [R] the first link's near edge above the lug tips' top
  plateLen: 6.05,       // [R] a plate along the chain, middle over the joint
  facetLen: 0.95, facetDrop: 0.4,   // [R] the plate over the end link's joint has a satin slope at the end nearer the case
  plateW: 9.35,         // [R] constant along the bracelet, while the arms get narrower
  openW: 9.5,           // [R] the H's opening
  plateGap: 0.28,       // [R] between a plate's end and the crossbar (0.45 seen on one side, 0.12 on the other)
  plateR: 22,           // [R] their tops are nearly flat
  plateLift: -0.1,      // [E] with the bracelet straight, a plate's middle against the crowns of the links; on the wrist it
                        //     then stands level with them or a hair proud, as on the maker's pictures
  plateThick: 1.5,      // [E]
  holeY: 1.25, holeZ: -0.05, holeR: 0.48,   // [R] one sunk pin in each flank, near the end that is nearer the case
  peak: 0.8, spread: 0.5, second: 0, base: 0.6,   // wrist shape for kit/loop.js, chosen for the most even turns
  widthLug: 19.0, widthClasp: 14.6, taperLength: 44, // [R] for the report; widths come from WIDTHS
};
/** Width of the bracelet along the chain from the first joint. [R] */
export const WIDTHS = [[0, 19.0], [8.7, 17.6], [17.4, 16.35], [26.1, 15.4], [34.8, 14.85], [43.5, 14.6], [60, 14.6]];

/** Width at s mm along the chain from the first joint. */
export function bandWidth(s) {
  const v = Math.max(0, s);
  for (let i = 1; i < WIDTHS.length; i++) if (v <= WIDTHS[i][0]) { const [a, x] = WIDTHS[i - 1], [b, y] = WIDTHS[i]; return x + (y - x) * (v - a) / (b - a); }
  return WIDTHS[WIDTHS.length - 1][1];
}
/** Body width at a link's own y. Link k of a half counts from 0 at the case. */
export const linkWidth = (k, y, o = BAND) => bandWidth(k * o.pitch + y);

/** Height of an arm's (and crossbar's) top above the joint line at the link's own y; len for a link of another length. */
export function topAt(y, len = BAND.pitch, o = BAND) {
  const d = y - len / 2;
  return o.up - (o.crownR - Math.sqrt(o.crownR * o.crownR - d * d));
}
/** Height of a plate's top above the joint line at s, measured along the plate from the middle of the joint. */
export const plateTop = (s, o = BAND) => o.up + o.plateLift - s * s / (2 * o.plateR);
/** The crossbar between the two plates: [from, to] in the link's own y. */
export const barSpan = (len = BAND.pitch, o = BAND) => [o.plateLen / 2 + o.plateGap, len - o.plateLen / 2 - o.plateGap];

/** Side outline of an arm in its own (y, z) frame, clockwise from the foot of the near face. */
export function armPoly(len = BAND.pitch, o = BAND, n = 28) {
  const a = o.gap / 2, b = len - o.gap / 2, h = o.heelR, r = o.endR, P = [];
  const quarter = (cy, cz, R, a0, a1, m = 8) => { for (let i = 0; i <= m; i++) { const t = a0 + (a1 - a0) * i / m; P.push([cy + R * Math.cos(t), cz + R * Math.sin(t)]); } };
  quarter(a + h, -o.down + h, h, -Math.PI / 2, -Math.PI);              // near heel, from the underside up to the face
  for (let i = 0; i <= n; i++) {
    const y = a + (b - a) * i / n, e = Math.max(0, r - Math.min(y - a, b - y));
    P.push([y, topAt(y, len, o) - (r - Math.sqrt(Math.max(0, r * r - e * e)))]);
  }
  quarter(b - h, -o.down + h, h, 0, -Math.PI / 2);                     // far heel, back to the underside
  return P;
}
/** Side outline of a plate in its own frame (s along, z out, origin on the joint). */
export function platePoly(from = -BAND.plateLen / 2, to = BAND.plateLen / 2, o = BAND, n = 20) {
  const P = [[from, plateTop(from, o) - o.plateThick]], r = 0.14;
  for (let i = 0; i <= n; i++) {
    const s = from + (to - from) * i / n, e = Math.max(0, r - Math.min(s - from, to - s));
    P.push([s, plateTop(s, o) - (r - Math.sqrt(Math.max(0, r * r - e * e)))]);
  }
  P.push([to, plateTop(to, o) - o.plateThick]);
  return P;
}
/**
 * Where joint k's plate lies: { at: [y, z], heading }. It is pinned to both links, holeY from the joint, so it takes the
 * heading halfway between them and sinks a little as they turn: that keeps its ends down on the links.
 */
export function plateFrame(L, k, o = BAND) {
  const before = k === 0 ? L.endHeading : L.heading[k - 1], after = k === L.pins.length - 1 ? L.headHeading : L.heading[k];
  const h = (before + after) / 2, sink = o.holeY * Math.sin(Math.abs(before - after) / 2);
  return { at: [L.pins[k][0] + sink * Math.sin(h), L.pins[k][1] - sink * Math.cos(h)], heading: h };
}
const place = (poly, { at, heading }) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]); };

/**
 * The first joint. The first link's near edge, `endDrop` under its crown, stands level with the lug tips' top (read off
 * the maker's close picture of the end link), just past them, square to the line that halves the joint's turn.
 */
export function firstPin(o = BAND) {
  const e = lugTopHeading(), h = (e + o.heading0) / 2, d = 0.12, t = topAt(o.gap / 2, o.pitch, o) - o.firstLift;
  const y = D.lugTipY + d * Math.cos(e), z = D.lugTipTop + d * Math.sin(e);
  return [y + t * Math.sin(h), z - t * Math.cos(h)];
}

/** Solve the loop and check it. Returns { L, smooth, failures, summary }; L also carries endHeading and turn0. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), L = solveLoop(o, { pin0: p0 }), N = o.segments;
  L.endHeading = lugTopHeading();
  L.turn0 = o.heading0 - L.endHeading;
  const failures = checkLoop(L);
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.02) failures.push(`the written pin0 ${o.pin0} is not the joint at the lug tips, [${p0.map(v => v.toFixed(4))}]`);
  if (Math.abs(L.turn0) > o.maxTurn) failures.push('the first joint bends more than a link allows');
  if (bandWidth(0) > D.lugGap) failures.push('the first link is wider than the gap between the lugs');
  if (o.openW <= o.plateW) failures.push('the plates do not fit the openings');
  for (let i = 1; i < WIDTHS.length; i++) if (WIDTHS[i][1] > WIDTHS[i - 1][1]) failures.push('the bracelet widens towards the clasp');
  // checkBand looks along the crowns, so the valley between two pillows needs a limit of its own
  const dip = o.up - topAt(o.gap / 2, o.pitch, o);
  if (dip > 0.75) failures.push(`the links' tops fall ${dip.toFixed(2)} mm at the joints, over 0.75: a string of beads`);
  if (o.widthClasp - o.openW < 4) failures.push('the arms are under 2 mm wide at the clasp');
  // turning by t about the joint, two end faces close in below it; the heels' round must leave them room
  const t = Math.max(Math.abs(L.turn0), ...L.turns.map(Math.abs));
  const reach = Math.max(...armPoly(o.pitch, o).map(([y, z]) => (y < o.pitch / 2 ? -y * Math.cos(t / 2) - z * Math.sin(t / 2) : -1)));
  if (reach > 0.02) failures.push(`two links run ${reach.toFixed(2)} into each other below the joint`);
  L.pins.forEach(([y, z], k) => { if (k && z + o.up > D.backZ && Math.abs(y) < 18.6) failures.push(`joint ${k} sits inside the case back`); });
  const arm = armPoly(o.pitch, o), plate = platePoly(undefined, undefined, o), outer = [], centre = [];
  for (let k = 0; k < N; k++) outer.push(placeLink(L, k, arm));
  for (let k = 0; k <= N; k++) centre.push(place(plate, plateFrame(L, k, o)));
  // The plates stand over the arms' pillows on the real bracelet too, so the two rows may differ by more than on an
  // Oyster (0.04); the figure that must hold is that the crowns and the plates make one even band.
  const smooth = checkBand(L, { outer, centre, thickness: o.up + o.down, turn0: L.turn0, limits: { mismatch: 0.1 } });
  failures.push(...smooth.failures);
  const summary = {
    failures, pin0: p0.map(v => +v.toFixed(4)), seam: L.seam.map(v => +v.toFixed(4)), pins: (N + 1) * 2, links: N * 2 + 1,
    length: +(2 * L.length).toFixed(1), maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1), turnsDeg: L.turns.map(v => +(v / DEG).toFixed(1)), turn0Deg: +(L.turn0 / DEG).toFixed(1),
    widthAtLug: +bandWidth(0).toFixed(2), widthAtClasp: +bandWidth(L.s[N]).toFixed(2), lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2), clearance: +(-reach).toFixed(3),
    smooth: { ripple: smooth.ripple, step: smooth.step, mismatch: smooth.mismatch, seam: smooth.seam },
  };
  return { L, smooth, failures, summary };
}
