// The bracelet's repeating pieces as outlines in their own frames (band.js says what they are): the polished capsule, the polished
// bar that joins two of them into an H, and the brushed centre piece. bracelet.js, endlink.js and clasp.js place them.
import { BAND } from './band.js';
import { arcRun, lineRun, push, placeRuns } from './solids.js';

const T = BAND.thick / 2, r = BAND.endR, STEPS = 14;
export const EDGE = 0.13;                 // [R] the capsules' long edges, just broken: a bright line on the side picture
const PLAN = 0.34;                        // [R] the capsules' inner corners seen from above
export const SATIN_BOW = 3.5;            // the same for a brushed flat: enough for a soft sweep from light to dark, as on the maker's picture
const BOW = 2.4;                          // degrees a flat's normals lean out at its ends, so light slides over it
export const bandInner = BAND.inner, centreHalf = BAND.centreHalf;

/** One capsule from pin 0 to pin `len`: round ends, flat polished face, brushed wrist side. */
export const capsuleRuns = (len = BAND.linkA) => [
  arcRun('bright', len, 0, r, T, -90, 90, STEPS),
  lineRun('bright', [len, T], [0, T], { bow: BOW }),
  arcRun('bright', 0, 0, r, T, 90, 270, STEPS),
  lineRun('brushed', [0, -T], [len, -T], { edgeMat: 'bright' }),
];
/** The bar: its face a little under the capsules', its long edges just rounded. */
export function barRuns() {
  const m = BAND.linkA / 2, b = BAND.bar / 2, top = T - BAND.barDrop, e = 0.17, y0 = m - b, y1 = m + b;
  return [
    lineRun('bright', [y1, -T], [y1, top - e]), arcRun('bright', y1 - e, top - e, e, e, 0, 90, 5),
    lineRun('bright', [y1 - e, top], [y0 + e, top], { bow: BOW }), arcRun('bright', y0 + e, top - e, e, e, 90, 180, 5),
    lineRun('bright', [y0, top - e], [y0, -T]), lineRun('brushed', [y0, -T - 0.015], [y1, -T - 0.015]),
  ];
}
/** The centre piece: brushed face and wrist side, polished rolls at both ends. */
export function centreRuns() {
  const reach = (BAND.linkA - BAND.bar) / 2 - BAND.gap, u = BAND.centreR, l = BAND.centreLow, a = -reach, b = BAND.linkB + reach;
  return [
    arcRun('polished', b - l, -T + l, l, l, -90, 0, 9), lineRun('polished', [b, -T + l], [b, T - u]), arcRun('polished', b - u, T - u, u, u, 0, 90, 6),
    lineRun('brushedFlat', [b - u, T], [a + u, T], { edgeMat: 'polished', bow: SATIN_BOW }), arcRun('polished', a + u, T - u, u, u, 90, 180, 6),
    lineRun('polished', [a, T - u], [a, -T + l]), arcRun('polished', a + l, -T + l, l, l, 180, 270, 9), lineRun('brushed', [a + l, -T], [b - l, -T], { edgeMat: 'polished' }),
  ];
}

/**
 * An H-link on pin A at `origin`, turned by `heading`: into the collector. width(y): the bracelet's width y mm from pin A.
 * len: shorter for the half link that runs under the clasp. k: which link, so no two share their scratches.
 */
export function addLink(bin, origin, heading, width, k, { len = BAND.linkA, flatEnd = null } = {}) {
  const jitter = k * 0.377, y0 = -r, y1 = flatEnd ?? len + r;
  const c = Math.cos(heading), s = Math.sin(heading), along = (p) => (p[0] - origin[0]) * c + (p[1] - origin[1]) * s;     // back to the link's own y
  const corner = (y) => { const d = Math.min(y - y0, flatEnd == null ? y1 - y : 9); return d >= PLAN ? 0 : PLAN - Math.sqrt(Math.max(0, PLAN * PLAN - (PLAN - Math.max(0, d)) ** 2)); };
  const inner = (p) => BAND.inner + corner(along(p)), outer = (p) => width(along(p)) / 2;
  const runs = placeRuns(flatEnd == null ? capsuleRuns(len) : [
    lineRun('bright', [flatEnd, -T], [flatEnd, T]), lineRun('bright', [flatEnd, T], [0, T], { bow: BOW }), arcRun('bright', 0, 0, r, T, 90, 270, STEPS), lineRun('brushed', [0, -T], [flatEnd, -T], { edgeMat: 'bright' }),
  ], origin, heading);
  for (const side of [1, -1]) {
    const [a, b] = side > 0 ? [inner, outer] : [(p) => -outer(p), (p) => -inner(p)];
    bin.add(push(runs, a, b, { edge: EDGE, cap: 'bright', bow: 3, bowX: 1.2, jitter }));
  }
  if (len < BAND.linkA) return;
  // The bar reaches into both capsules; its wrist face lies a hair proud of theirs, so the H reads as one plate from inside.
  bin.add(push(placeRuns(barRuns(), origin, heading), -BAND.inner - 0.3, BAND.inner + 0.3, { edge: 0, cap: null, bowX: 1, jitter }));
}
/** A centre piece from pin `from`, turned by `heading`. */
export const addCentre = (bin, from, heading, k) => bin.add(push(placeRuns(centreRuns(), from, heading), -centreHalf, centreHalf, { edge: 0.2, cap: 'polished', bow: 2, jitter: k * 0.291 + 0.13 }));
/** Something dark inside a joint so no daylight shows: a core from pin to pin in a centre piece's frame, and the pins' line. */
export function addCore(bin, from, heading, wide) {
  const box = (y0, y1, z0, z1) => [lineRun('shadow', [y1, z0], [y1, z1]), lineRun('shadow', [y1, z1], [y0, z1]), lineRun('shadow', [y0, z1], [y0, z0]), lineRun('shadow', [y0, z0], [y1, z0])];
  bin.add(push(placeRuns(box(-1.35, BAND.linkB + 1.35, -0.42, 0.42), from, heading), -5.4, 5.4, { edge: 0, cap: 'shadow' }));       // between the bars, under the centre piece's ends
  bin.add(push(placeRuns(box(0.4, BAND.linkB - 0.4, -0.55, 0.55), from, heading), -wide / 2 + 0.5, wide / 2 - 0.5, { edge: 0, cap: 'shadow' }));   // behind the gap between two capsules
}
