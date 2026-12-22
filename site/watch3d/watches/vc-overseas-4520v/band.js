// The Overseas bracelet as numbers: its written figures, the shape of one link and the solved loop. Pure maths (no
// three.js, no canvas), so node can check the loop before a link is modelled. bracelet.js and clasp.js build from it.
//
// How an Overseas link is made: ONE solid piece. Its body is the full width; at the end nearer the case a tab, 6.9 wide,
// reaches back into a recess cut in the far end of the link before. A screw through the flank, 1.1 from the body's far
// end, passes through that link and through the next link's tab, so the chain turns once per link, at the screws. There
// are no separate centre links, so the Oyster and Jubilee tables do not apply; the ratios are here.
//
// The link's own frame: y along the chain from its near screw (0) to its far screw (pitch), z outward from the screw
// line, x across. The half Maltese cross is cut into the near end: on each side two flat facets meet in a line from the
// neck point N (on the top face) down to the corner R where the body's near face meets the tab:
//   facet A   F (the flank's near corner, on the top)  - N - R (FACET.deep below the top)
//   facet B   N - R - E (the tab's end corner, on the top)
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { D } from './dims.js';

export const BAND = {
  pitch: 7.45,          // [R] screw to screw
  segments: 9,          // [R] links a half: nine screws counted on both halves of a closed bracelet
  head: 7.65,           // [R] from the last screw to the seam in the middle of the clasp's cover
  pin0: [21.7988, 1.5889],  // the first screw, hung behind the lug's end face; solveBand() derives it, this is its value
  endHeading: -50 * DEG,    // [R] the lug's end face looks this way
  heading0: -56 * DEG,  // [R] the first link leaves the case pointing down by this much (52 to 58 on the side picture)
  maxTurn: 32 * DEG,    // the kit's default of 24 deg is for short links; an Overseas link opens wider
  thicknessUp: 1.95,    // [R] top of a link above the screw line
  thicknessDown: 1.45,  // [R] inside face below it: 3.4 in all
  near: 1.2, far: 1.1,  // [R] the body runs from `near` past its near screw to `far` past its far screw: gap 0.1
  tabBack: 1.5, tabW: 6.9, recessW: 7.0, recessGap: 0.12, // [R] the tab ends this far behind the near screw
  rollLen: 2.4, rollDrop: 0.5,  // [R] the bridge in front of the recess rolls down so the next tab can swing
  neckW: 4.15, neckIn: 1.2,     // [R] neck point N: x 2.075, 1.2 into the body from its near face
  facetDeep: 1.0,       // [R] how far below the top the corner R lies
  edge: 0.45,           // [R] the polished strip along each flank, seen from above
  screwR: 0.7,          // [R]
  // wrist shape for kit/loop.js: of the settings that close the loop, the most even, so the band reads as one curve
  peak: 0.8, spread: 0.5, second: 0, base: 0.6,
  widthLug: 23.2, widthClasp: 17.6, taperLength: 45, // [R] for the report and the loop check; widths come from WIDTHS
};
/** The small edges of one link and the fittings on it. */
export const LINK = {
  edgeDrop: 0.27,       // [E] how far the polished strip falls over its `edge`
  corner: 0.20,         // [E] upright corners of the flank, near and far
  endR: 0.18,           // [E] the round along the top of the body's two ends
  tabR: 0.10,           // [E] and of the tab's end
  lip: 0.10,            // [R] the bright lip along the bridge's edge on the maker's front picture
  underR: 0.24,         // [E] the round from flank to inside face
  foot: 0.18,           // [R] the round at the foot of the near face
  tabRoll0: 0.45,       // [E] the first link's tab falls this much to its end, following the lug's slope in the slot
  sink: 0.07,           // [R] screw heads lie this far under the flank
  slotW: 0.2, slotD: 0.16,                                 // [R] a screw's slot
  lever: { half: 2.75, free: 4.1, thick: 0.5, corner: 1.1 }, // [R] the quick-release lever, on the maker's back picture
};
/** Width of the bracelet along the chain, from the first link's near face. [R] */
export const WIDTHS = [[0, 23.2], [7.5, 22.1], [15, 20.8], [22.5, 19.8], [30, 18.9], [37.5, 18.15], [45, 17.7], [52, 17.6]];

/** Width at s mm along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  const v = Math.max(0, s - o.near);
  for (let i = 1; i < WIDTHS.length; i++) if (v <= WIDTHS[i][0]) { const [a, x] = WIDTHS[i - 1], [b, y] = WIDTHS[i]; return x + (y - x) * (v - a) / (b - a); }
  return o.widthClasp;
}
/** Where a link's body and tab lie along its own y: { near, far, tabEnd, recess }: near and far faces, the tab's end, the recess's back wall. */
export function linkSpan(o = BAND) {
  return { near: o.near, far: o.pitch + o.far, tabEnd: -o.tabBack, recess: o.pitch - o.tabBack - o.recessGap };
}
/** Body width at a link's own y. Link k of a half counts from 0 at the case. */
export const linkWidth = (k, y, o = BAND) => bandWidth(k * o.pitch + y, o);

/**
 * Height of link k's top above the screw line at its own y, off the solved loop: a cubic whose slope at each screw is
 * half that joint's turn, so neighbouring links share one tangent and the draped band is one smooth curve.
 */
export function topAt(L, k, y, o = BAND) {
  const p = o.pitch, tA = Math.tan(Math.abs(k === 0 ? L.turn0 : L.turns[k - 1]) / 2), tB = Math.tan(Math.abs(L.turns[k]) / 2);
  const lift = (o.thicknessUp / Math.cos(Math.atan(tA))) * (1 - y / p) + (o.thicknessUp / Math.cos(Math.atan(tB))) * (y / p);
  if (y < 0) return o.thicknessUp / Math.cos(Math.atan(tA)) + tA * y;
  if (y > p) return o.thicknessUp / Math.cos(Math.atan(tB)) - tB * (y - p);
  const t = y / p;
  return lift + p * (tA * (t ** 3 - 2 * t * t + t) - tB * (t ** 3 - t * t));
}
/** The bridge in front of the recess (|x| < recessW / 2): the same top, rolled down towards the recess's edge. */
export function bridgeAt(L, k, y, o = BAND) {
  const end = linkSpan(o).recess, t = Math.max(0, (y - (end - o.rollLen)) / o.rollLen);
  return topAt(L, k, y, o) - o.rollDrop * t * t;
}

/** Side outline of link k's body in its own (y, z) frame, clockwise from the near face's foot. Below the screw line the
 *  far end is a round about its screw, so the next link's flat near face clears it however the joint turns. */
export function bodyPoly(L, k, o = BAND, n = 24) {
  const { near, far } = linkSpan(o), P = [[near, -o.thicknessDown + LINK.foot], [near, 0]], r = LINK.endR;
  for (let i = 0; i <= n; i++) {
    const y = near + (far - near) * i / n, e = Math.max(0, r - Math.min(y - near, far - y));
    P.push([y, topAt(L, k, y, o) - (r - Math.sqrt(Math.max(0, r * r - e * e)))]);
  }
  for (let i = 0; i <= 8; i++) { const a = -(Math.PI / 2) * i / 8; P.push([o.pitch + o.far * Math.cos(a), o.thicknessDown * Math.sin(a)]); }
  P.push([near + LINK.foot, -o.thicknessDown]);
  return P;
}
/** Side outline down the middle of link k: tab, neck and bridge. */
export function middlePoly(L, k, o = BAND, n = 40) {
  const { tabEnd, recess } = linkSpan(o), P = [], r = 0.15;
  for (let i = 0; i <= n; i++) {
    const y = tabEnd + (recess - tabEnd) * i / n, e = Math.max(0, r - (y - tabEnd));
    P.push([y, bridgeAt(L, k, y, o) - (r - Math.sqrt(Math.max(0, r * r - e * e)))]);
  }
  P.push([recess, -o.thicknessDown + 0.3], [0, -o.thicknessDown + 0.3]);
  for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 - (Math.PI / 2) * i / 8; P.push([o.tabBack * Math.cos(a), 1.15 * Math.sin(a)]); }
  return P;
}

/** The first screw: `far` behind the lug's end face and thicknessUp under its top corner. */
export function firstPin(o = BAND) {
  const c = Math.cos(o.endHeading), s = Math.sin(o.endHeading);
  return [D.lugY - o.thicknessUp * -s - o.far * c, D.lugTipTop - o.thicknessUp * c - o.far * s];
}

/** Solve the loop and check it. Returns { L, smooth, failures, summary }; L also carries turn0, the turn at screw 0. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), L = solveLoop(o, { pin0: p0 });
  L.turn0 = o.heading0 - o.endHeading;
  const failures = checkLoop(L), N = o.segments;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the screw hung behind the lug's end face, [${p0.map(v => v.toFixed(4))}]`);
  if (o.recessW > D.slotW + 1e-9 || o.tabW >= D.slotW) failures.push("the first link's tab is wider than the lug's slot");
  const wide = bandWidth(o.near, o);
  if (wide > 2 * 11.86 + 0.01) failures.push('the first link is wider than the case at the lug tips');
  for (let i = 1; i < WIDTHS.length; i++) if (WIDTHS[i][1] > WIDTHS[i - 1][1]) failures.push('the bracelet widens towards the clasp');
  L.pins.forEach(([y, z], k) => {
    if (k && z + o.thicknessUp > D.backZ && Math.abs(y) < 18.6) failures.push(`screw ${k} sits inside the case back`);
  });
  const outer = [], centre = [];
  for (let k = 0; k < N; k++) { outer.push(placeLink(L, k, bodyPoly(L, k, o))); centre.push(placeLink(L, k, middlePoly(L, k, o))); }
  const smooth = checkBand(L, { outer, centre, thickness: o.thicknessUp + o.thicknessDown, turn0: L.turn0 });
  failures.push(...smooth.failures);
  const summary = {
    failures, pin0: p0.map(v => +v.toFixed(4)), seam: L.seam.map(v => +v.toFixed(4)), pins: (N + 1) * 2, links: N * 2,
    length: +(2 * L.length).toFixed(1), maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +wide.toFixed(2), widthAtClasp: +bandWidth(L.s[N], o).toFixed(2), lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
    smooth: { ripple: smooth.ripple, step: smooth.step, mismatch: smooth.mismatch, seam: smooth.seam },
  };
  return { L, smooth, failures, summary };
}
