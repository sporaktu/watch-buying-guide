// The Aria's titanium bracelet as numbers: one full-width piece a link, how each piece is cut at its two joints, how the
// band narrows, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a link is modelled. bracelet.js and clasp.js both build from solveBand().
//
// The chain: joint k is the pin at s = k * pitch. Link k runs from joint k to joint k + 1, k = 0 next to the head. Both
// ends are cut on the line that halves the angle of the joint, half a gap short of it, so the tops of two neighbours
// meet with no step. The end of a link AWAY from the head has the notch (dims.js, notch()); the next link's lower tongue
// reaches through it. A link's own frame: s along it from joint k, x across (3 o'clock positive), n outward from the pins.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { D, caseHalf } from './dims.js';

/** Written figures, mm. [R] side-on picture of the open bracelet (24.4 px/mm), and the flat one (13.3 px/mm). */
export const BAND = {
  pitch: 5.46,         // [R] nine links in a row on the flat picture
  segments: 12,        // [R] counted on one half; the other half is taken to be the same [E]
  head: 9.0,           // [R] each half of the clasp is one longer link, 1.65 of a plain one
  pin0: [21.72, -1.27],   // [R] (y, z): the middle of the lug's end face
  heading0: -44 * DEG,    // [R] the first link on the side-on picture of the watch on its stand
  maxTurn: 24 * DEG,
  up: 1.33, down: 1.32,   // [R] pins to the outer face at the edge of the brushed top, and to the wrist face: 2.65 thick
  gap: 0.1,            // [R] hairline between two links at the outer face
  chamfer: 1.0, chamferDrop: 0.5,   // [R] the polished chamfer along each side, seen from above; and its fall
  lipUnder: 0.35, lipTop: 0.1,      // [R] corner radii in side view: wrist face, outer face
  tongue: 0.85,        // [R] the tongue lies this far under the outer face
  screws: 5,           // [R] slotted screws in the side of the five links next to the clasp
  // [R] half widths at the joints, from the square-on picture (corrected for depth) and the flat one; straight in between
  half: [caseHalf(D.lugTipY), 12.35, 11.3, 10.65, 10.25, 10.05, 10, 10, 10, 10, 10, 10, 10],
  // [R] how much the brushed top stands higher on the centre line: a soft bow near the head, nearly flat by the clasp
  crown: [0.4, 0.38, 0.34, 0.3, 0.26, 0.22, 0.18, 0.15, 0.13, 0.12, 0.12, 0.12, 0.12],
  peak: 0.4, spread: 0.35, second: 0.3, peak2: 0.95, spread2: 0.14, base: 0.3,   // [E] the drape
};

const lerpAt = (list, k) => { const i = Math.min(list.length - 2, Math.max(0, Math.floor(k))), t = Math.min(1, k - i); return list[i] + (list[i + 1] - list[i]) * t; };
/** Half the band's width at a distance s along the chain from joint 0. */
export const halfAt = (s, o = BAND) => lerpAt(o.half, s / o.pitch);
/** How much the brushed top's centre line stands above its edges there. */
export const crownAt = (s, o = BAND) => lerpAt(o.crown, s / o.pitch);

/**
 * Side view of link k: the turns halved at its joints (radians, positive), the outer line top(s) and the ends' cuts.
 *   start(n), end(n)   where the link begins and ends at height n
 *   top(t)             the outer line at the edge of the brushed top, t from 0 to 1: [s, n]; it leaves each joint square to
 *                      the joint's halving line, so the line runs on smoothly into the next link
 */
export function linkSide(L, k, o = BAND) {
  const N = o.segments, turn0 = L.turn0 || 0;
  const a = (k === 0 ? turn0 : -L.turns[k - 1]) / 2, b = (k < N ? -L.turns[k] : 0) / 2, len = k < N ? o.pitch : o.head, g = o.gap / 2;
  const ta = Math.tan(a), tb = Math.tan(b);
  const start = (n) => g - n * ta, end = (n) => len - g + n * tb;
  const s0 = start(o.up), s1 = end(o.up), w = s1 - s0;
  const top = (t) => { const h1 = t * t * t - 2 * t * t + t, h3 = t * t * t - t * t; return [s0 + w * t, o.up + w * (h1 * ta - h3 * tb)]; };
  return { a, b, len, start, end, s0, s1, top, topAt: (s) => top((s - s0) / w)[1] };
}

/** Closed side outline of link k at the edge of the brushed top, anticlockwise [s, n]: for the smoothness check. */
export function sideOutline(L, k, o = BAND) {
  const v = linkSide(L, k, o), out = [], r = o.lipUnder;
  const u0 = v.start(-o.down), u1 = v.end(-o.down);
  for (let i = 0; i <= 6; i++) { const t = Math.PI / 2 * (1 - i / 6); out.push([u0 + r - r * Math.sin(t) , -o.down + r - r * Math.cos(t)]); }
  for (let i = 0; i <= 6; i++) { const t = Math.PI / 2 * i / 6; out.push([u1 - r + r * Math.sin(t), -o.down + r - r * Math.cos(t)]); }
  for (let i = 24; i >= 0; i--) out.push(v.top(i / 24));
  return out;
}

/** Solve the loop and check it. Returns { L, failures, summary }; L is kit/loop.js's solution, with turn0 added. */
export function solveBand(o = BAND) {
  const L = solveLoop(o, { pin0: o.pin0 });
  L.turn0 = 0;           // the lug's end face is square to the first link [R]
  const failures = checkLoop(L), N = o.segments;
  if (o.half.length !== N + 1 || o.crown.length !== N + 1) failures.push('the width and bow lists do not match the number of links');
  if (Math.abs(o.half[0] - caseHalf(D.lugTipY)) > 0.05) failures.push('the first link is not as wide as the lugs');
  if (o.half.some((h, k) => k && h > o.half[k - 1] + 1e-9)) failures.push('the band widens again');
  const mid = [(D.lugTipY + D.lugLowY) / 2, (D.lugTopZ + D.lugLowZ) / 2];
  if (Math.hypot(o.pin0[0] - mid[0], o.pin0[1] - mid[1]) > 0.1) failures.push('the first joint is not in the middle of the lug\'s end');
  L.pins.forEach((p, k) => { if (k > 1 && p[1] + o.up > D.backZ && Math.abs(p[0]) < D.lugTipY) failures.push(`joint ${k} sits under the lugs`); });
  const placed = Array.from({ length: N }, (_, k) => placeLink(L, k, sideOutline(L, k, o)));
  const band = checkBand(L, { outer: placed, centre: placed, thickness: o.up + o.down });
  failures.push(...band.failures);
  const summary = {
    failures, pin0: o.pin0, seam: L.seam.map(v => +v.toFixed(4)), links: N * 2, claspHalves: 2,
    length: +(2 * L.length).toFixed(1), turnsDeg: L.turns.map(t => +(-t / DEG).toFixed(1)),
    widthAtLug: +(2 * o.half[0]).toFixed(2), widthAtClasp: +(2 * o.half[N]).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
    band: { ripple: band.ripple, step: band.step },
  };
  return { L, failures, summary };
}
