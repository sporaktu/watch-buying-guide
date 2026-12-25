// The steel bracelet of the Happy Sport 33 mm: two end links and both halves from the lugs to the last pins; the clasp is clasp.js.
// Pictures: 278608-3002_01, _04, _05, _06 and 278608-6002 (two-tone). band.js has the path, bracelet-links.js the surfaces.
//   outer link   two leaning pebbles, one each side, turned as one; the four next to the clasp have a slotted screw at pin B [R]
//   centre link  a piece of two lobes. They come in two sorts, one after the other [R] front, back, clasp: a wide groove that ends on the
//                wrist side, and a hairline cut that runs all the way round. On the two-tone the first sort is steel and the second gold.
//   end link     a middle piece round the first pin, in gold on the two-tone, and a shoulder each side that follows the lug's crest; hollow
//                behind, where the spring bar shows. Its inner end follows the case's round wall.
// Every link is one instance of a shared shape, so that the wrist view turns it whole. It puts links in and takes them out two at a time
// (kit/wrist-fit.js pitchOf: 13.9 mm), so the two sorts, and gold and steel, go on taking turns.
// NOT AS THE REAL ONE: daylight shows between the real one's outer links from behind; here a dark joint closes every gap, with one steel barrel in it.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { BAND, DEG, solveBand } from './band.js';
import { SATIN, POLISHED, DARK, Skin, barrel, carry, centre, finishes, joint, links, outline, pebble, pebbleCols, placer, prism, run, screw, smooth } from './bracelet-links.js';

export const BRACELET = BAND;
const HALF = BAND.centre / 2, X0 = HALF + BAND.rowGap, X1 = BAND.width / 2;
/** The two sorts of centre link: half the groove, its shoulders' radius, its depth. [R] front, clasp */
const WIDE = { g: 0.15, r: 0.06, deep: 0.42 }, HAIR = { g: 0.03, r: 0.06, deep: 0.5, round: true, floor: DARK };
const SLOTS = [[1.25, 0.35], [2.0, 2.7]];                                       // [R] side: no two alike, so two sorts of link take turns
const AIR = 0.08, wall = (x) => Math.sqrt((D.lugCutR + AIR) ** 2 - x * x);       // the case's round wall between the lugs

/** screws: the directions of the slots, right and left (radians from the link's length), or none. */
function outerLink(screws) {
  const K = new Skin(), poly = outline(BAND.linkA, BAND.endOuter);
  for (const s of [1, -1]) {
    pebble(K, poly, [0, BAND.linkA, 0.02], X0, X1, s, { lean: () => BAND.lean });
    if (screws) screw(K, s * X1, BAND.linkA, 0, s, screws[s > 0 ? 0 : 1]);
  }
  joint(K, BAND.linkA, -X0 - 0.4, X0 + 0.4, { gap: BAND.linkA / 2 - BAND.endCentre + 0.1 });
  for (const s of [1, -1]) barrel(K, BAND.linkA / 2, ...(s > 0 ? [0.14, HALF - 0.06] : [0.06 - HALF, -0.14]));
  return K;
}
function centreLink(sort, trim) {
  const K = new Skin(), poly = outline(BAND.linkB, BAND.endCentre);
  centre(K, () => poly, [0, BAND.linkB, 0.02], HALF, { ...sort, trim });
  joint(K, BAND.linkB, -X1 + 0.3, X1 - 0.3, { gap: BAND.linkB / 2 - BAND.endOuter + 0.1 });
  for (const s of [1, -1]) barrel(K, BAND.linkB / 2, ...(s > 0 ? [X0 + 0.08, X1 - 0.2] : [0.2 - X1, -X0 - 0.08]));
  return K;
}

/** The end link at 12 o'clock, in the watch's own axes. */
function endLink() {
  const K = new Skin(), [py, pz] = BAND.pin0, turn = -30 * DEG, c = Math.cos(turn), s = Math.sin(turn), crest = (y, low = 0.05) => [y, D.lugTopZ(y) - low];
  const top = [17.8, 16.8, 15.8, 14.8].map((y) => crest(y)).concat([[13.7, 5.25], [12.4, 5.25]]), R = 0.45;
  // the corner where a line that ends at p, coming from q, turns down (d -1) or up the case's wall
  const corner = (y, p, q, d) => { const z = p[1] + (p[1] - q[1]) / (p[0] - q[0]) * (y - p[0]), e = [y, z + d * R]; return [0.25, 0.5, 0.75, 1].map((t) => [0, 1].map((c) => (1 - t) ** 2 * p[c] + 2 * t * (1 - t) * [y, z][c] + t * t * e[c])); };
  // the middle piece: down the lug's crest, on past it, and round the first pin. [R] side of 278608-6002: the gold behind the lug
  const nose = (t, a = t * DEG) => { const y = -0.45 + 2.23 * Math.cos(a), z = (t < 0 ? BAND.down : BAND.up - 0.1) * Math.sin(a); return [py + y * c - z * s, pz + y * s + z * c]; };
  const round = run([[12.4, -0.2], [13.8, -0.25], [15.2, -0.5], [16.5, -0.95], ...[-90, -65, -40, -20, 0, 20, 38].map((t) => nose(t)), [20.42, 0.35], [19.75, 1.45], [19.1, 2.5], crest(18.5), ...top]);
  const middle = (x) => { const w = wall(x), l = round(64, w + R, w + R), n = l.length; return [...corner(w, l[0], l[1], 1).reverse(), ...l, ...corner(w, l[n - 1], l[n - 2], -1)]; };
  centre(K, middle, null, HALF, { ...WIDE, trim: true, open: (n) => (n[1] > 0 ? 1 - smooth(0.4, 0.95, -n[0]) : n[0] < 0 ? 0 : smooth(-0.995, -0.8, n[1])) });
  // the shoulders: [R] front of 278608-3002, back of 278608-6002. From behind they are solid beside the middle piece and open over the bar
  const solid = [[16.3, -0.5], [16.8, -0.48], [17.15, -0.2], [17.45, 0.3], [17.8, 0.8], [18.3, 1.12], [18.85, 1.22]], open = [[15.2, -0.42], [15.42, -0.3], [15.5, 0.1], [15.55, 2.5], [16.0, 2.95], [17.7, 2.6], [18.5, 1.45]];
  const over = run([[19.06, 1.35], [19.15, 1.95], [19.02, 2.55], crest(18.6), ...top]);
  const shoulder = (x) => {
    const w = wall(x), k = Math.min(1, Math.max(0, (Math.abs(x) - 5.6) / 0.2)), l = over(56, null, w + R), n = l.length;
    return roundPoly([[w, -0.35, 0.3], ...solid.map(([y, z], i) => [y + (open[i][0] - y) * k, z + (open[i][1] - z) * k, 0.25]), ...[...l, ...corner(w, l[n - 1], l[n - 2], -1)].map((p) => [...p, 0])], 0.2, 3);
  };
  for (const side of [1, -1]) {
    const cols = pebbleCols(X0, D.lugIn - 0.07, side, { flank: 0, r: 0.18 }).filter((q) => !q.t), at = cols.findIndex((q) => Math.abs(q.x) > 5.6 === side > 0);
    const step = [5.6, 5.8].map((x) => ({ ...cols[at], x: side * x })); if (side < 0) step.reverse();
    cols.splice(at, 0, ...step); cols.sort((a, b) => a.x - b.x);
    carry(K, { section: shoulder, cols: () => cols, line: null, matOf: (n, j) => (n[1] < -0.35 && Math.abs(cols[j].a) < 1 ? SATIN : POLISHED) });
    prism(K, DARK, [[15.6, 0], [17.1, 0.2], [18.3, 1.6], [17.8, 3.3], [15.6, 4.3]], side > 0 ? HALF - 0.3 : -X0 - 0.3, side > 0 ? X0 + 0.3 : -HALF + 0.3);     // behind the seams between the rows
    prism(K, DARK, [[14.3, 3.1], [15.9, 3.2], [17.6, 2.9], [18.5, 2.1], [18.6, 2.7], [17.7, 3.6], [16.6, 4.2], [14.3, 4.7]], ...(side > 0 ? [D.lugIn - 0.3, D.lugIn + 0.1] : [-D.lugIn - 0.1, -D.lugIn + 0.3]));      // and at the lug
  }
  const slit = (x, w = wall(x)) => [[w - AIR + 0.03, 0.4], [w + 0.3, 0.4], [w + 0.3, 4.4], [w - AIR + 0.03, 4.4]], xs = Array.from({ length: 27 }, (_, i) => ({ x: -7.8 + 0.6 * i, d: 0, a: 0 }));
  carry(K, { section: slit, cols: () => xs, line: null, side: DARK, matOf: () => DARK });                       // in the slit at the case's wall
  joint(K, 1.9, -X1 + 0.5, X1 - 0.5, { r: 0.7, web: 0.5, at: [py, pz], turn: Math.atan2(1.5, -1.25), gap: 0.12 });
  return K;
}

export function buildBracelet({ metals, model, F, report } = {}) {
  const S = solveBand(), group = new THREE.Group(), mats = finishes(metals, model, F), N = BAND.segments; group.name = 'bracelet';
  if (report) { report.bracelet = { ...S.summary, failures: S.failures }; (report.warnings ||= []).push(...S.failures.map((t) => `bracelet: ${t}`)); }
  const both = (list) => [0, 1].flatMap((half) => list.map((l) => placer(l.A, l.heading, half)));
  const mids = S.centre.slice(0, N - 1);                                        // the last centre piece carries the clasp: clasp.js
  links(group, outerLink(null), mats, both(S.outer.slice(0, N - BAND.screws)), 'outer links');
  SLOTS.forEach((slots, i) => links(group, outerLink(slots), mats, both(S.outer.slice(N - BAND.screws).filter((_, k) => k % 2 === i)), `outer links with screws, ${i + 1}`));
  links(group, centreLink(WIDE, false), mats, both(mids.filter((l) => l.k % 2 === 0)), 'centre links');
  links(group, centreLink(HAIR, true), mats, both(mids.filter((l) => l.k % 2 === 1)), 'centre links, second sort');
  links(group, endLink(), finishes(metals, model, F, 'polished'), [0, 1].map((half) => new THREE.Matrix4().makeRotationZ(half * Math.PI)), 'end links');
  return { group };
}
export default { buildBracelet };
