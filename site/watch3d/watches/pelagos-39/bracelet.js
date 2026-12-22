// The Pelagos 39's titanium links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin N
// of one half to pin N of the other, is clasp.js's.
//
// A link is one rigid piece of three bars, hinged as the real one is (kit/knuckle.js): its two outer bars end in a round
// about the link's own pin k and stop a gap short of the next link's round; its centre bar starts a gap past the round
// before it and ends in a round about pin k + 1. A link turning about its pin turns its round end inside itself, so
// nothing swings out of the band at any angle. Every bar runs `reach` past its pin before it is rounded, which sets the
// rows half a pitch apart, as they are on Tudor's square-on picture. Each link is its own object, placed at its pin and turned to its heading; its own frame has
// +Y along the link and +Z outward, away from the wrist.
// The clasp carries outer knuckles at both its ends (the side blocks at 6 o'clock, the two prongs at 12 o'clock), so the
// last link of each half is a link like the others and its centre round holds pin N.
// Real links are all alike, their outer faces arched to a radius of 16 to 20 [R]. TRICK, stated: here each link's arch goes
// part way (FOLLOW) from that shape to the one its own two joints ask for, so the band stays smooth where it bends least.
//
// The end link shows four pieces, from the case outwards: two shoulders between the lugs, level with the lug nose, which
// stop a gap short of the first link's rounds; a cross-bar between them, tucked under the bezel; and a centre nose, in
// every way a centre bar of the bracelet, which starts against the cross-bar and holds pin 0.
//
// Everything is satin titanium, grain along the band, flanks and screws too: no polished side anywhere.
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { piece, sideHair, sideBright } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, CLASP, lugPoint, lugTop, lugUnder } from './dims.js';

export const BRACELET = BAND;

const DEG = Math.PI / 180;

// This file's own figures, mm. [R] read off a photograph, [E] estimate.
const LIP_TOP = 1.5;        // [R] the far end of a bar is as round as the near one: the side views show a stadium, not a cut
const LIP_UNDER = 1.5;      // [R] and on the wrist face
const EDGE = 0.14;          // [R] the fine satin edge along the band's own sides
const DOME = 0.004;         // [R] a flank is flat: any more puts a bright spot in its middle
const FLAT = Math.cos(12 * Math.PI / 180);   // a side face's points leaning less than this belong to its flat
const HAIR = 0.10;          // [E] eased edge where two rows lie side by side
const CROWN_OUTER = [0.02, 0.03];   // [E] fall of an outer bar's top towards the centre row and towards the flank
const CROWN_CENTRE = 0.03;          // [E] and of a centre bar's, to each side
const RIM = EDGE + 0.2;     // a dark filler stops this far inside the band's edge
const FOLLOW = 0.62;        // TRICK: 1 = each link's top is made for its own two joints; 0 = all alike, for DESIGN_TURN
const DESIGN_TURN = 24 * DEG;
const SCREWED = 3;          // [R] the last three links of each half have a screw at the end nearer the head
const HEAD_R = 0.8;         // [R] slotted screw head: 1.6 across on a 3.8 flank
const SLOT_HALF = 0.13;     // [R] half the width of its slot
const STUB_R = 0.65;        // [R] the plain round end of the screw on the other flank
const PROUD = 0.02;         // both stand this far out of the flank
const WASHER_R = 1.45;      // dark disc about each pin in the hairline between two rows; inside both rounds at any turn
const CLEAR_MIN = 0.1;      // two bars in one row must keep this much between them at the solved joints
// end link
const NOSE_DIR = -42 * DEG; // [R] heading of the centre nose: it is foreshortened to 6.2 of its 8.8 in the square-on picture
const NOSE_BEND = 8 * DEG;  // [E] the bend its top is made for at its hidden end
const NOSE_LIP = 1.6;       // [E] its hidden lower corner is cut back this much, clear of the case's underside
const TOP_DROP = 0.04;      // [E] the shoulders lie this far under the lug tops: level to the eye
const BAR_DROP = 0.42;      // [R] the cross-bar lies this far under them
const BAR_GAP = 0.2;        // [R] between the cross-bar and the nose
const SIDE_GAP = 0.05;      // [R] the fine dark line between a shoulder and its lug
const FLOOR = 0.14;         // [E] the shoulders' undersides sit this far above the lugs' undersides
const END_IN = 14.9;        // the shoulders run in to this |y|, inside the case wall (caseEndR) all the way across

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** A geometry from flat triangles (a list of [x, y, z] corners, three per triangle), grey in its vertex colours. */
function flat(tris, grey = 1) {
  const n = tris.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  tris.forEach((p, i) => { pos.set(p, 3 * i); uv[2 * i] = p[1] / BRUSH_TILE; uv[2 * i + 1] = (p[2] + 0.3 * p[0]) / BRUSH_TILE; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------
// Side profiles, as closed anticlockwise polygons of [y, z]
// ---------------------------------------------------------------------------------------------------------------------

/** A link-frame point seen from another frame: turned by `turn` about the origin, then moved to `at`. */
const place = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

/**
 * Grey of a profile point: 1 in the open, darker down in the valley between two bar ends. `ends` lists each end face as
 * { e: a point on the pin line at the end, d: the unit direction the end faces }.
 */
function valleyShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1];              // along the bar, 0 at the end face
    const h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);   // height off the pin line
    if (a < -1.1 || a > 0.3) continue;
    v = Math.min(v, 1 - smooth((a + 1.1) / 0.8) * 0.72 * (1 - smooth((h - 0.5) / 1.1)));
  }
  return v;
}

function bisect(f, a, b) {
  const s = Math.sign(f(a));
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Math.sign(f(m)) === s) a = m; else b = m; }
  return (a + b) / 2;
}

/** Moves the round end about `pin` a distance d on, along the link's own line there (`angle`): for points beyond the pin. */
const pastPin = (pin, angle, d) => (p) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return ((p[0] - pin[0]) * c + (p[1] - pin[1]) * s) * Math.sign(d) > -1e-6 ? [p[0] + d * c, p[1] + d * s] : p;
};

/** One link's profiles: the kit's knuckle link with each round end carried `reach` past its pin and each far end cut to suit. */
function linkProfiles(b, o) {
  const q = knuckleLink({ pitch: o.pitch, r: o.thicknessUp, gap: o.endGap + o.reach, ...b, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.5, nArc: 26, nLip: 11 });
  return { ...q, outer: q.outer.map(pastPin([0, 0], b.bendA / 2, -o.reach)), centre: q.centre.map(pastPin([o.pitch, 0], -b.bendB / 2, o.reach)) };
}

/** Underside of a shoulder: just above the case's underside at the wall, then just above the lug's as far as the tip. */
const shoulderFloor = (y) => mix(0.15, lugUnder(y) + FLOOR, smooth((Math.abs(y) - 18.1) / 1.2));

/**
 * Side profiles of the end link in the watch's own (y, z), for the 12 o'clock half:
 *   shoulder  its top is the lug's own top line; its end follows the first link's round, a gap away
 *   nose      a centre bar like any other, from under the bezel to its round about pin 0
 *   bar       the cross-bar between the shoulders, from the case wall to the nose
 * at(s, v) is a point of the nose's own frame: s along it from its hidden pin, v off its pin line. `round` is the centre
 * of the first link's round, which the shoulder's end follows.
 */
function endLinkProfiles(o, turn0, round) {
  const P = o.pitch, R = o.thicknessUp, gap = o.endGap, pin = o.pin0;
  const c = Math.cos(NOSE_DIR), s = Math.sin(NOSE_DIR), back = [pin[0] - P * c, pin[1] - P * s];
  const at = (a, v) => [back[0] + a * c - v * s, back[1] + a * s + v * c];
  const link = { pitch: P, r: R, gap, bendA: NOSE_BEND, bendB: Math.abs(turn0), step: 0.6, nArc: 18, nLip: 6 };
  const nose = knuckleLink({ ...link, lipTop: LIP_TOP, lipUnder: NOSE_LIP }).centre
    .map(pastPin([P, 0], -link.bendB / 2, o.reach)).map(p => at(p[0], p[1]));

  const rho = R + gap, top = (u) => { const q = lugPoint(u); return [q[0], q[1] - TOP_DROP]; };
  const off = (p) => Math.hypot(p[0] - round[0], p[1] - round[1]) - rho;
  const uEnd = bisect(u => off(top(u)), 0.5, 1), tip = top(uEnd);
  const yEnd = bisect(y => off([y, shoulderFloor(y)]), 19, 23), heel = [yEnd, shoulderFloor(yEnd)];
  const uIn = bisect(u => top(u)[0] - END_IN, 0, 0.9);
  const raw = [];
  for (let i = 0; i <= 14; i++) { const y = END_IN + (yEnd - 0.25 - END_IN) * i / 14; raw.push([y, shoulderFloor(y), 0]); }
  raw.push([heel[0], heel[1], 0.12]);
  const a0 = Math.atan2(heel[1] - round[1], heel[0] - round[0]), a1 = Math.atan2(tip[1] - round[1], tip[0] - round[0]);
  for (let i = 1; i < 8; i++) { const a = a0 + (a1 - a0) * (0.15 + 0.6 * i / 8); raw.push([round[0] + rho * Math.cos(a), round[1] + rho * Math.sin(a), 0]); }
  raw.push([tip[0], tip[1], 0.28]);
  let from = uEnd;
  while (Math.hypot(top(from)[0] - tip[0], top(from)[1] - tip[1]) < 0.34) from -= 0.002;
  for (let i = 0; i <= 30; i++) raw.push([...top(from + (uIn - from) * i / 30), 0]);
  const shoulder = roundPoly(raw, 0, 7);

  // the cross-bar: its front face lies along the nose's own end face
  const front = R + gap - BAR_GAP, barTop = (y) => lugTop(y) - BAR_DROP;
  const vTop = bisect(v => { const q = at(front, v); return q[1] - barTop(q[0]); }, 0, 5), corner = at(front, vTop);
  const barRaw = [[17.0, 0.5, 0], [...at(front, -1.1), 0], [corner[0], corner[1], 0.6]];
  for (let i = 0; i <= 12; i++) { const y = corner[0] - 0.7 + (17.0 - corner[0] + 0.7) * i / 12; barRaw.push([y, barTop(y), 0]); }
  const bar = roundPoly(barRaw, 0, 8);
  return { shoulder, nose, bar, at, pin, tip, round };
}

/**
 * Every side profile of one half, and the checks made on them. Pure maths. Returns { L, failures, summary, profs, end,
 * joints, byLink, endTongues, band }; `profs[k]` are link k's { outer, centre, top, under } in its own frame.
 */
export function sideProfiles(o = BAND) {
  const { L, failures, summary } = solveBand(o);
  const N = L.pins.length - 1, P = o.pitch, R = o.thicknessUp;
  const turn0 = L.heading[0] - NOSE_DIR;
  // The clasp is curved to the wrist, so at its pin it points this much down from the line between its two pins: the
  // last link's top is made for the bend that is left.
  const claspEnd = Math.asin(o.head / CLASP.radius);
  const seen = { ...L, headHeading: L.headHeading + claspEnd, turns: L.turns.map((t, i) => (i === N - 1 ? t + claspEnd : t)) };
  const bends = linkBends(seen, turn0, { follow: FOLLOW, design: DESIGN_TURN }), profs = bends.map(b => linkProfiles(b, o));
  const lean = L.heading[0] + bends[0].bendA / 2;
  const end = endLinkProfiles(o, turn0, [L.pins[0][0] - o.reach * Math.cos(lean), L.pins[0][1] - o.reach * Math.sin(lean)]);
  const J = solveJoints(L, profs, end, P);

  const bad = [];
  for (const j of J.joints) {
    if (j.clearance < CLEAR_MIN) bad.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under ${CLEAR_MIN}`);
    if (!j.shut) bad.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  // One smooth band: the rows' tops against a smooth line through the pins, from pin 0 to the clasp.
  const band = checkBand(seen, {
    outer: profs.map((q, k) => placeLink(L, k, q.outer)),
    centre: [end.nose, ...profs.map((q, k) => placeLink(L, k, q.centre))],
    thickness: 2 * R, turn0, from: 0, to: N - 0.45,
  });
  bad.push(...band.failures);
  // The end link against the lug, the bezel and the first link.
  for (const p of end.shoulder) {
    if (p[1] > lugTop(p[0]) + 1e-6) { bad.push(`the end link's shoulder stands over the lug at y ${p[0].toFixed(2)}`); break; }
  }
  for (const p of end.shoulder) {
    if (p[0] > 18.6 && p[1] < lugUnder(p[0]) - 1e-6) { bad.push(`the end link's shoulder hangs below the lug at y ${p[0].toFixed(2)}`); break; }
  }
  if (Math.max(...end.nose.map(p => p[1])) > D.bezelZ0 - 0.2) bad.push('the end link\'s nose reaches the bezel');
  const above = end.tip[1] - D.lugTipZ;
  if (above < 0.2 || above > 1.3) bad.push(`the shoulder ends ${above.toFixed(2)} above the lug's lower tip`);
  failures.push(...bad);
  return { L, failures, summary, profs, end, band, turn0, above, ...J };
}

// ---------------------------------------------------------------------------------------------------------------------
// Checks in the side plane, and the dark tongues that shut the slits
// ---------------------------------------------------------------------------------------------------------------------

function segDist(a, b, c, d) {
  // closest points of segments ab and cd in the plane; returns [distance, point on ab, point on cd]
  const best = [Infinity, null, null];
  const toSeg = (p, s0, s1) => {
    const vx = s1[0] - s0[0], vy = s1[1] - s0[1], l2 = vx * vx + vy * vy || 1;
    const t = Math.min(1, Math.max(0, ((p[0] - s0[0]) * vx + (p[1] - s0[1]) * vy) / l2));
    return [s0[0] + vx * t, s0[1] + vy * t];
  };
  for (const [p, s0, s1, swap] of [[a, c, d, false], [b, c, d, false], [c, a, b, true], [d, a, b, true]]) {
    const q = toSeg(p, s0, s1), dd = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (dd < best[0]) { best[0] = dd; best[1] = swap ? q : p; best[2] = swap ? p : q; }
  }
  return best;
}

function inside(p, poly) {
  let inb = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inb = !inb;
  }
  return inb;
}

/** Smallest distance between two closed polygons, 0 if they overlap: { d, a, b } with the two closest points. */
function polyClear(A, B) {
  let best = [Infinity, null, null];
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B.length; j++) {
      const r = segDist(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length]);
      if (r[0] < best[0]) best = r;
    }
  }
  const overlap = A.some(p => inside(p, B)) || B.some(p => inside(p, A));
  return { d: overlap ? 0 : best[0], a: best[1], b: best[2] };
}

/**
 * A thin dark tongue across the slit between two bar ends, where they come closest: seen square on, the slit would
 * otherwise show the page. It goes with bar A; its two ends are buried in A and in B. `hidden` is false if either end
 * would show outside the metal.
 */
function tongue(A, B, near) {
  let nx = near.b[0] - near.a[0], ny = near.b[1] - near.a[1];
  const l = Math.hypot(nx, ny);
  if (l < 1e-6) return null;
  nx /= l; ny /= l;
  const m = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2], h = l / 2 + 0.4, w = 0.2;
  const pt = (u, v) => [m[0] + nx * u - ny * v, m[1] + ny * u + nx * v];
  const poly = [pt(-h, -w), pt(h, -w), pt(h, w), pt(-h, w)];
  return { poly, hidden: inside(poly[0], A) && inside(poly[3], A) && inside(poly[1], B) && inside(poly[2], B) };
}

/**
 * The joints, as numbers: wherever two bars of one row face each other (the end link against link 0, then link k - 1
 * against link k), the smallest distance between the two and the tongue that shuts the slit, worked in the frame of the
 * piece nearer the case.
 */
function solveJoints(L, profs, end, P) {
  const N = L.pins.length - 1, joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, B, k, row, turn, keep) => {
    const clear = polyClear(A, B), t = clear.d > 1e-6 ? tongue(A, B, clear) : null;
    joints.push({ joint: k, row: row === 1 ? 'centre' : 'outer', turnDeg: +(turn / DEG).toFixed(1), clearance: +clear.d.toFixed(3), shut: !!(t && t.hidden) });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  const turn0 = L.heading[0] - NOSE_DIR;
  pair(end.shoulder, place(profs[0].outer, L.pins[0], L.heading[0]), 0, 0, turn0, endTongues);
  pair(end.nose, place(profs[0].centre, L.pins[0], L.heading[0]), 0, 1, turn0, endTongues);
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1], keep = byLink[k - 1];
    pair(profs[k - 1].outer, place(profs[k].outer, [P, 0], turn), k, 0, turn, keep);
    pair(profs[k - 1].centre, place(profs[k].centre, [P, 0], turn), k, 1, turn, keep);
    for (const t of keep.filter(q => q.row === 0)) keep.push({ poly: t.poly, row: 2 });
  }
  return { joints, byLink, endTongues };
}

// ---------------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One bar: a profile swept across x0(y)..x1(y) (the kit's piece). `open` names the side (-1 or +1) that is the band's
 * own edge: a fine round edge and an all but flat flank, in the open; the other sides face a neighbour across a hairline
 * and are in shade. open = 0: both in shade. uRef: where the grain's U is counted from. Returns { skins, surface }, the
 * second the open flank's x at (y, z), for seating a screw on it.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = 0.42, crown = open ? CROWN_OUTER : CROWN_CENTRE, caps = [true, true], uRef = null } = {}) {
  const edge = sideBright(EDGE, DOME, { n: 4, rings: 3 }), hair = sideHair(HAIR);
  const c = Array.isArray(crown) && open < 0 ? [crown[1], crown[0]] : crown;
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? edge : hair, b: open > 0 ? edge : hair, crown: c, nTop: open ? 3 : 4, hairGrey: capGrey, uRef });
  // The kit runs the skin's coordinates on into the side faces, where the grain would stand still: here the flanks are
  // satin too, so theirs are laid along the band and up the flank.
  const sides = g.polished.filter((_, i) => caps[i]);
  const u0 = uRef ? uRef[2] - uRef[0] : 0;
  for (const s of sides) {
    const p = s.attributes.position, uv = s.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) + u0) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);
    // The kit points the middle of a side face straight out sideways and paints it a little lighter. On a tapering row
    // the flank leans a few degrees, so that one point caught the light as a soft spot: lay the whole face flat.
    const n = s.attributes.normal, c = s.attributes.color, right = s === g.polished[1], at = right ? x1 : x0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), slope = (at(y + 0.05) - at(y - 0.05)) / 0.1, l = Math.hypot(1, slope), k = right ? 1 : -1;
      const v = [k / l, -k * slope / l];
      if (n.getX(i) * v[0] + n.getY(i) * v[1] < FLAT) continue;   // the rounded edge keeps its own
      n.setXYZ(i, v[0], v[1], 0);
      if (open && right === open > 0) c.setXYZ(i, 0.94, 0.94, 0.94);
    }
  }
  const surface = open ? (y, z) => (open < 0 ? x0(y) : x1(y)) + open * g.faceAt(open, y, z) : null;
  return { skins: [...g.skin, ...sides], surface };
}

/** A box-like prism: a small closed polygon of [y, z] pushed from xa to xb, flat faces. For the dark fillers. */
function prism(poly, xa, xb, grey = 0.06) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [], n = q.length;
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n];
    t.push([xa, a[0], a[1]], [xb, a[0], a[1]], [xb, b[0], b[1]], [xa, a[0], a[1]], [xb, b[0], b[1]], [xa, b[0], b[1]]);
  }
  for (let i = 1; i < n - 1; i++) {
    t.push([xb, q[0][0], q[0][1]], [xb, q[i][0], q[i][1]], [xb, q[i + 1][0], q[i + 1][1]]);
    t.push([xa, q[0][0], q[0][1]], [xa, q[i + 1][0], q[i + 1][1]], [xa, q[i][0], q[i][1]]);
  }
  return flat(t, grey);
}

/** Both faces of a thin dark disc about a pin's axis, in the plane x, with a strip along the pin line. */
function washer(x, segs = 20) {
  const t = [], p = (dx, r, a) => [x + dx, r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    t.push([x + 0.012, 0, 0], p(0.012, WASHER_R, a), p(0.012, WASHER_R, b), [x - 0.012, 0, 0], p(-0.012, WASHER_R, b), p(-0.012, WASHER_R, a));
  }
  return flat(t, 0.06);
}

/**
 * A screw's end, lying on the plane x = 0 and facing +X, centred on its axis: { metal, dark }. slot = true is the head,
 * two satin half-moons with an eased rim; false is the plain end on the other flank. The dark part is the slot's floor
 * and a thin ring of shadow where the screw sits in its hole.
 */
function screwEnd(r, slot, turn = 0, segs = 36) {
  const metal = [], dark = [], r1 = r - 0.08, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];   // (u, v) in the head's own plane, u along the slot
  const w = slot ? SLOT_HALF : 0, a0 = Math.asin(w / r1);
  for (const sg of [1, -1]) {
    const m = at(0, sg * w, PROUD), n = segs / 2;
    for (let i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map(j => { const a = a0 + (Math.PI - 2 * a0) * j / n; return at(r1 * Math.cos(a), sg * r1 * Math.sin(a), PROUD); });
      metal.push(...(sg > 0 ? [m, p, q] : [m, q, p]));
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const ring = (ra, xa, rb, xb, list) => {
      const A = at(ra * Math.cos(a), ra * Math.sin(a), xa), B = at(ra * Math.cos(b), ra * Math.sin(b), xa);
      const C = at(rb * Math.cos(b), rb * Math.sin(b), xb), E = at(rb * Math.cos(a), rb * Math.sin(a), xb);
      list.push(A, B, C, A, C, E);
    };
    ring(r, 0.004, r1, PROUD, metal);
    ring(r + 0.045, 0.008, r, 0.008, dark);
  }
  if (slot) { const f = 0.01, l = r1 * Math.cos(a0); dark.push(at(-l, -w, f), at(l, -w, f), at(l, w, f), at(-l, -w, f), at(l, w, f), at(-l, w, f)); }
  return { metal: flat(metal), dark: flat(dark, 0.06) };
}

/** Put a part that faces +X at x = 0 onto the flank `side` at the pin's axis, turned to lie on it: the band tapers. */
function onFlank(g, side, surface) {
  const slope = (surface(0.3, 0) - surface(-0.3, 0)) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(0, 0), 0, 0);
}

// ---------------------------------------------------------------------------------------------------------------------

/** Geometry of link k in its own frame: { metal, dark }. `tongues` are the dark fillers that go with it. */
function linkGeometry(k, N, prof, tongues, o) {
  const P = o.pitch, R = o.thicknessUp + o.reach, gap = o.endGap, s0 = k * P;       // R: from a pin to its bar's end
  const at = (y) => rowsAt(bandWidth(s0 + y, o), o);
  const eO = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - gap, 0], d: [1, 0] }], eC = [{ e: [R + gap, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
  const metal = [], dark = [], surface = {};
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer, ends = i === 1 ? eC : eO;
    const g = bar(poly, poly.map(p => valleyShade(p, ends)), y => at(y)[i].x0, y => at(y)[i].x1, { open: i - 1, uRef: [P / 2, prof.top(P / 2), s0 + P / 2] });
    metal.push(...g.skins);
    if (g.surface) surface[i - 1] = g.surface;
  }
  // Only the removable links, the last three before the clasp, are screwed; the others' pins do not show. The slotted
  // heads are on the crown side of the 6 o'clock half and on the other side of the 12 o'clock half, so in a link's own
  // frame always at -x.
  if (k >= N - SCREWED) {
    for (const side of [-1, 1]) {
      const e = side < 0 ? screwEnd(HEAD_R, true, (0.35 + 1.9 * k) % Math.PI) : screwEnd(STUB_R, false);
      metal.push(onFlank(e.metal, side, surface[side]));
      dark.push(onFlank(e.dark, side, surface[side]));
    }
  }
  const r0 = at(0), strip = [[-1.6, -0.4], [1.6, -0.4], [1.6, 0.4], [-1.6, 0.4]];
  for (const x of [(r0[0].x1 + r0[1].x0) / 2, (r0[1].x1 + r0[2].x0) / 2]) dark.push(washer(x), prism(strip, x - 0.012, x + 0.012));
  // A web inside the link where its three bars lie side by side shuts the two hairlines between them. It follows the
  // link's curve, in four pieces, 0.45 inside the top and the underside.
  const rm = at(P / 2), w0 = R + gap + 0.9, w1 = P - R - gap - 0.9;
  for (let i = 0; i < 4; i++) {
    const a = w0 + (w1 - w0) * i / 4, b = w0 + (w1 - w0) * (i + 1) / 4;
    const web = [[a, prof.under(a) + 0.45], [b, prof.under(b) + 0.45], [b, prof.top(b) - 0.45], [a, prof.top(a) - 0.45]];
    dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4));
  }
  for (const t of tongues) {
    const r = at(t.poly[0][0])[t.row];
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? RIM : 0.25), r.x1 - (t.row === 2 ? RIM : 0.25)));
  }
  return { metal: merge(metal), dark: merge(dark) };
}

/** Geometry of an end link in the watch's (y, z), 12 o'clock half: { metal, dark, failures }. */
function endLinkGeometry(end, tongues, o) {
  const P = o.pitch, R = o.thicknessUp, gap = o.endGap, rows = rowsAt(o.widthLug, o);
  const xc = rows[1].x1, xi = rows[2].x0, xo = D.lugGap / 2 - SIDE_GAP;
  const c = Math.cos(NOSE_DIR), s = Math.sin(NOSE_DIR), pin = end.round, tip = end.tip, stop = end.at(P + R + o.reach, 0);
  const metal = [], dark = [], failures = [];
  const shade = (poly, ends) => poly.map(p => valleyShade(p, ends));
  const noseShade = shade(end.nose, [{ e: stop, d: [c, s] }, { e: end.at(R + gap, 0), d: [-c, -s] }]);
  metal.push(...bar(end.nose, noseShade, () => -xc, () => xc, { uRef: [...end.at(P, R), 0] }).skins);
  metal.push(...bar(end.bar, end.bar.map(() => 1), () => -xc, () => xc, { uRef: [20, 4, -6] }).skins);
  // The gap the shoulder's end looks across is in shade, the rest of the shoulder in the open.
  const toPin = Math.hypot(pin[0] - tip[0], pin[1] - tip[1]), dT = [(pin[0] - tip[0]) / toPin, (pin[1] - tip[1]) / toPin];
  const shS = end.shoulder.map(p => 1 - 0.6 * smooth(1 - ((Math.hypot(p[0] - pin[0], p[1] - pin[1]) - toPin) / 0.4)) * smooth(((p[0] - tip[0]) * dT[0] + (p[1] - tip[1]) * dT[1] + 0.05) / 0.4));
  for (const sg of [-1, 1]) metal.push(...bar(end.shoulder, shS, () => (sg < 0 ? -xo : xi), () => (sg < 0 ? -xi : xo), { uRef: [...tip, -2.4], capGrey: 0.6 }).skins);

  // Dark fillers: behind the line beside each lug, in the hairlines beside the nose and the cross-bar, and in the gap
  // between those two. Each must lie inside the metal on both sides of it.
  const web = [[2.75, -0.8], [4.9, -0.6], [6.3, 0.9], [5.0, 1.2], [2.75, 1.2]].map(q => end.at(...q));
  const web2 = [[0.7, -0.7], [1.5, -0.7], [1.5, 1.2], [0.7, 1.2]].map(q => end.at(...q));
  const slit = [[1.5, -0.6], [2.8, -0.6], [2.8, 1.0], [1.5, 1.0]].map(q => end.at(...q));
  const line = [[16, 0.4], [20.2, -0.3], [21.9, -0.7], [22.5, -0.3], [21.7, 1.2], [20.5, 2.6], [18.5, 4.2], [16, 5.0]];
  const need = (poly, A, what) => { if (!poly.every(p => inside(p, A))) failures.push(`${what} shows outside the end link`); };
  need(web, end.nose, 'the filler beside the nose'); need(web, end.shoulder, 'the filler beside the nose');
  need(web2, end.bar, 'the filler beside the cross-bar'); need(web2, end.shoulder, 'the filler beside the cross-bar');
  need(slit.slice(1, 3), end.nose, 'the filler behind the cross-bar'); need([slit[0], slit[3]], end.bar, 'the filler behind the cross-bar');
  need(line, end.shoulder, 'the filler beside the lug');
  for (const sg of [-1, 1]) {
    const across = (poly, a, b) => dark.push(prism(poly, Math.min(sg * a, sg * b), Math.max(sg * a, sg * b)));
    across(web, xc - 0.4, xi + 0.4); across(web2, xc - 0.4, xi + 0.4);
    across(line, xo - 0.4, D.lugGap / 2 + 0.1);
  }
  dark.push(prism(slit, 0.25 - xc, xc - 0.25));
  for (const t of tongues) {
    if (t.row === 1) dark.push(prism(t.poly, 0.25 - xc, xc - 0.25));
    else dark.push(prism(t.poly, 0.25 - xo, -xi - 0.25), prism(t.poly, xi + 0.25, xo - 0.25));
  }

  // The quick release: a slot in each shoulder's underside near the lug, with the end of the spring bar's lever in it.
  const y0 = 20.45, y1 = 21.35, slotIn = 7.7, slotOut = 9.7;
  for (const sg of [-1, 1]) {
    const pts = roundPoly([[slotIn, y0], [slotOut, y0], [slotOut, y1], [slotIn, y1]], 0.3, 4).map(p => [sg * p[0], p[1], shoulderFloor(p[1]) - 0.02]);
    const mid = [sg * (slotIn + slotOut) / 2, (y0 + y1) / 2, shoulderFloor((y0 + y1) / 2) - 0.02], t = [];
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; t.push(mid, ...(sg > 0 ? [q, p] : [p, q])); });
    dark.push(flat(t, 0.06));
    const x = sg * (slotIn + 0.65), z = shoulderFloor(y0 + 0.45), r = 0.27, side = [], low = z - 0.16;
    for (let i = 0; i < 20; i++) {
      const [a, b] = [i, i + 1].map(j => 2 * Math.PI * j / 20), p = (q, h, f = 1) => [x + f * r * Math.cos(q), y0 + 0.45 + f * r * Math.sin(q), h];
      side.push(p(a, low + 0.06), p(b, low + 0.06), p(b, z + 0.1), p(a, low + 0.06), p(b, z + 0.1), p(a, z + 0.1));
      side.push(p(b, low + 0.06), p(a, low + 0.06), p(a, low, 0.78), p(b, low + 0.06), p(a, low, 0.78), p(b, low, 0.78), [x, y0 + 0.45, low], p(b, low, 0.78), p(a, low, 0.78));
    }
    metal.push(flat(side));
  }
  return { metal: merge(metal), dark: merge(dark), failures };
}

function triangles(root) {
  let n = 0;
  root.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export function buildBracelet({ F, report }) {
  const o = BAND, S = sideProfiles(o), { L, failures, summary } = S;
  const N = L.pins.length - 1;   // links per half, pin 0 to pin N; pin N itself is held by the clasp's outer knuckles
  if (report) report.bracelet = summary;
  const ti = F && F.tiAO;
  // Shadow inside the joints: no light of its own, and it takes the grey painted on it.
  const shadow = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  shadow.envMapIntensity = 0.25;

  const end = endLinkGeometry(S.end, S.endTongues, o);
  failures.push(...end.failures);
  const geos = S.profs.map((prof, k) => linkGeometry(k, N, prof, S.byLink[k], o));

  const group = new THREE.Group();
  group.name = 'bracelet';
  const halves = [];
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    const el = new THREE.Group();
    el.name = 'end link';
    el.add(mesh(end.metal, ti, 'end link'), mesh(end.dark, shadow, 'end link joint shadow'));
    half.add(el);
    const links = geos.map((g, k) => {
      const s = new THREE.Group();
      s.name = `link ${k + 1}`;
      s.add(mesh(g.metal, ti, 'bars'), mesh(g.dark, shadow, 'joint shadow'));
      half.add(s);
      return s;
    });
    halves.push({ half, links });
    group.add(half);
  }

  /** Place every link on a solved loop. */
  function pose(loop) {
    for (const { links } of halves) {
      links.forEach((s, k) => {
        s.position.set(0, loop.pins[k][0], loop.pins[k][1]);
        s.rotation.x = loop.heading[k];
      });
    }
  }
  pose(L);

  if (report) {
    const tight = S.joints.reduce((a, j) => (j.clearance < a.clearance ? j : a));
    Object.assign(summary, {
      triangles: triangles(group),
      barClearanceMin: tight.clearance,
      barClearanceAt: `joint ${tight.joint}, ${tight.row} row, ${tight.turnDeg} deg`,
      joints: S.joints,
      band: { ripple: S.band.ripple, step: S.band.step, mismatch: S.band.mismatch, seam: S.band.seam },
      linkTops: { follow: FOLLOW, turn0Deg: +(S.turn0 / DEG).toFixed(1), crowns: S.profs.map(q => +(q.top(o.pitch / 2) - o.thicknessUp).toFixed(3)) },
      shoulderAboveLugTip: +S.above.toFixed(2),
    });
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L, pose, halves };
}
