// The Oyster bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin N of
// one half to pin N of the other, is clasp.js's.
//
// A link is one rigid piece of three bars, hinged as the real one is (kit/knuckle.js): its two outer bars end in a round
// about the link's own screw k and stop crisp a hairline short of the next link's round; its centre bar starts crisp a
// hairline past the round before it and ends in a round about screw k + 1. A link turning about its screw turns its
// round end inside itself, so nothing swings out of the band at any angle, and the rows' seams are a thickness plus
// a gap apart (0.3 of the pitch), not half a pitch. A link's top and underside are single curves tangent to both
// rounds, so the row of rigid links reads as one smooth band of metal crossed by seams, as it does on a wrist.
// Each link is its own object, placed at its pin and turned to its heading; its own frame has +Y along the link and +Z
// outward, away from the wrist.
// TRICK, stated: the solved loop turns 2 to 35 degrees at a screw, so each link's top is made for its own two joints
// (FOLLOW = 1); real links are all alike, ground for one turn of about 20 degrees. NOTES.md says so too.
// The end link is one solid piece between the lugs. Its top lies under the lug tops and it shows as three parts: two
// outer shoulders that stop a hairline short of the first link's rounds, and a centre tab that ends in the round about
// screw 0.
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, roundPoly } from '../../kit/geo.js';
import { OYSTER, linkSizes, piece, sideHair, sideBright } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const DEG = Math.PI / 180;

// Estimates of this file (not in band.js or dims.js), from the photographs unless said otherwise:
// The shape of a bar is the kit's Oyster link at this bracelet's sizes: 10.2 from screw to screw, 3.2 thick, outer rows
// 5.5 wide. (3.2 is 0.31 of the pitch; the kit's measured figure, from the 124300, is 0.28. This watch has no measured
// thickness, and the clasp and the lugs are fitted to 3.2, so it stays.)
const SZ = linkSizes(OYSTER, { length: P, thickness: UP + DOWN, width: (B.widthLug - B.rowCentre) / 2 });
const R = UP;                                 // the round end's radius: half the thickness, about the screw
const FOLLOW = 1;                             // TRICK: 1 = each link's top is made for its own two joints; 0 = all alike, for DESIGN_TURN
const DESIGN_TURN = 20 * DEG;                 // the one turn identical links would be made for
const CROWN_OUTER = [0.02, SZ.crownOuter];    // an outer bar's top falls this far to the hairline, and to the polished flank: flat across
const CROWN_CENTRE = SZ.crownCentre;          // the centre bar's, to each side
const RIM = SZ.edge + 0.15;                   // a dark filler stops this far inside the bracelet's edge, behind the flank's round rim
const HEAD_R = 0.95;        // slotted screw head: 1.9 across on a 3.2 flank
const SLOT_HALF = 0.16;     // half the width of its slot
const STUB_R = 0.78;        // the plain round end of the screw on the other flank
const PROUD = 0.02;         // both stand this far out of the flank (screw 0 has 0.04 between the flank and the lug)
const WASHER_R = 1.25;      // dark disc about each screw in the hairline between two rows; inside both bars at any bend
const END_IN = 14.3;        // the end link runs in to this |y|: 0.2 into the case wall (case.js, 14.5), under the bezel
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const END_SIDE = 0.03;      // it runs this far into each lug's inner face, so no slit is left beside it
// From band.js: with pin 0 at [21.185, -0.470], heading -42 degrees and links 1.6 deep under the screw line, link 0
// and the end link's centre tab under screw 0 reach below the lugs' undersides between the lug tips (0.84 and 0.97
// with the lug tip 3.4 thick). The tab is held to no more than link 0's own bars; the end link's shoulders stay above.
const HANG_MAX = 1.0;       // the tab under screw 0 may show this far below the lug tips (see where it is used)
const CLEAR_MIN = 0.1;      // two bars in one row must keep this much between them at the solved joints

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Give a geometry a grey vertex colour from fn(vertex index). */
function paint(g, fn) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const v = fn(k); c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** A geometry from flat triangles (a list of [x, y, z] corners, three per triangle), with the attributes extrude's have. */
function flat(tris, grey = 1) {
  const n = tris.length, pos = new Float32Array(n * 3);
  tris.forEach((p, i) => { pos[3 * i] = p[0]; pos[3 * i + 1] = p[1]; pos[3 * i + 2] = p[2]; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return paint(g, () => grey);
}

// ---------------------------------------------------------------------------------------------------------------------
// Side profiles, as closed anticlockwise polygons of [y, z]
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Grey of a profile point: 1 in the open, darker down in the valley between two bar ends. `ends` lists each end face as
 * { e: a point on the screw line at the end, d: the unit direction the end faces }.
 */
function valleyShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1];      // along the bar, 0 at the end face
    const h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);   // height off the screw line
    if (a < -0.9 || a > 0.3) continue;
    v = Math.min(v, 1 - smooth((a + 0.9) / 0.7) * 0.72 * (1 - smooth((h - 0.35) / 1.0)));
  }
  return v;
}

// ---------------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One bar: a profile swept across x0(y)..x1(y) (the kit's piece). `shade[i]` is the grey of profile point i. `open`
 * names the side (-1 or +1) that is the bracelet's own edge (uRef: where the grain's U is counted from, kit/link.js): it gets a true round edge and a domed polished flank; the
 * other side faces a neighbouring row across a hairline and gets a small radius and a flat face in shade. open = 0:
 * both in shade. `caps` drops a side face nothing can see. Returns { brushed: [...], polished: [...], surface }, the
 * last the open flank's x at (y, z), for seating the screw on it.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = 0.42, crown = open ? CROWN_OUTER : CROWN_CENTRE, caps = [true, true], uRef = null } = {}) {
  const bright = sideBright(SZ.edge, SZ.dome, { n: 5, rings: 3 }), hair = sideHair(SZ.hair);
  const c = Array.isArray(crown) && open < 0 ? [crown[1], crown[0]] : crown;
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown: c, nTop: open ? 3 : 4, hairGrey: capGrey, uRef });
  const surface = open ? (y, z) => (open < 0 ? x0(y) : x1(y)) + open * g.faceAt(open, y, z) : null;
  return { brushed: g.skin, polished: g.polished.filter((_, i) => caps[i]), surface };
}

/** A box-like prism: a small closed polygon of [y, z] pushed from xa to xb, flat faces. For the dark fillers. */
function prism(poly, xa, xb, grey = 1) {
  let q = poly;
  if (polyArea(q) < 0) q = q.slice().reverse();
  const t = [], n = q.length;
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

/**
 * The slotted head of a screw, lying on the plane x = 0 and facing +X, centred on the screw's axis. Returns
 * { steel, dark }: two polished half-moons with a chamfered rim, and the slot's floor with a thin ring of shadow round
 * the head where it sits in its counterbore.
 */
function screwHead(turn, segs = 40) {
  const steel = [], dark = [];
  const r1 = HEAD_R - 0.09, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];   // (u, v) in the head's own plane, u along the slot
  const a0 = Math.asin(SLOT_HALF / r1);
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= segs / 2; i++) { const a = a0 + (Math.PI - 2 * a0) * i / (segs / 2); pts.push([r1 * Math.cos(a), sg * r1 * Math.sin(a)]); }
    const m = [0, sg * SLOT_HALF];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      if (sg > 0) steel.push(at(m[0], m[1], PROUD), at(p[0], p[1], PROUD), at(q[0], q[1], PROUD));
      else steel.push(at(m[0], m[1], PROUD), at(q[0], q[1], PROUD), at(p[0], p[1], PROUD));
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const ring = (ra, xa, rb, xb, list) => {
      const A = at(ra * Math.cos(a), ra * Math.sin(a), xa), Bq = at(ra * Math.cos(b), ra * Math.sin(b), xa);
      const C = at(rb * Math.cos(b), rb * Math.sin(b), xb), Dq = at(rb * Math.cos(a), rb * Math.sin(a), xb);
      list.push(A, Bq, C, A, C, Dq);
    };
    ring(HEAD_R, 0.004, r1, PROUD, steel);            // the chamfered rim
    ring(HEAD_R + 0.08, 0.006, HEAD_R, 0.006, dark);  // shadow in the counterbore
  }
  const f = 0.007, L = r1 * Math.cos(a0);
  dark.push(at(-L, -SLOT_HALF, f), at(L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, SLOT_HALF, f));
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** The screw's plain end on the other flank: a round polished face with a line of shadow round it. Faces +X at x = 0. */
function screwStub(segs = 32) {
  const steel = [], dark = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const p = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];
    steel.push([PROUD, 0, 0], p(STUB_R - 0.07, a, PROUD), p(STUB_R - 0.07, b, PROUD));
    steel.push(p(STUB_R, a, 0.004), p(STUB_R, b, 0.004), p(STUB_R - 0.07, b, PROUD), p(STUB_R, a, 0.004), p(STUB_R - 0.07, b, PROUD), p(STUB_R - 0.07, a, PROUD));
    dark.push(p(STUB_R + 0.07, a, 0.006), p(STUB_R + 0.07, b, 0.006), p(STUB_R, b, 0.006), p(STUB_R + 0.07, a, 0.006), p(STUB_R, b, 0.006), p(STUB_R, a, 0.006));
  }
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/**
 * Put a part that faces +X at x = 0 onto a flank at the screw's axis c = [y, z]: side -1 or +1, `surface` the
 * flank's x at (y, z). The part is turned to lie on the flank, which is not square to the screw: the bracelet tapers.
 */
function onFlank(g, side, surface, c) {
  const slope = (surface(c[0] + 0.3, c[1]) - surface(c[0] - 0.3, c[1])) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(c[0], c[1]), c[0], c[1]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Checks in the side plane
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
function polyClear(A, Bp) {
  let best = [Infinity, null, null];
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < Bp.length; j++) {
      const r = segDist(A[i], A[(i + 1) % A.length], Bp[j], Bp[(j + 1) % Bp.length]);
      if (r[0] < best[0]) best = r;
    }
  }
  const overlap = A.some(p => inside(p, Bp)) || Bp.some(p => inside(p, A));
  return { d: overlap ? 0 : best[0], a: best[1], b: best[2] };
}

/** A link-frame point seen from another frame: turned by `turn` about the origin, then moved to `at`. */
const place = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

/**
 * A thin dark tongue across the slit between two bar ends, where they come closest: seen square on, the slit would
 * otherwise show the page. It is drawn in bar A's frame and goes with A; its two ends are buried in A and in B.
 * Returns { poly, hidden }: hidden is false if either end would show outside the steel.
 */
function tongue(A, Bp, near) {
  let nx = near.b[0] - near.a[0], ny = near.b[1] - near.a[1];
  const l = Math.hypot(nx, ny);
  if (l < 1e-6) return null;
  nx /= l; ny /= l;
  const m = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2];
  const h = l / 2 + 0.4, w = 0.2;
  const pt = (u, v) => [m[0] + nx * u - ny * v, m[1] + ny * u + nx * v];
  const poly = [pt(-h, -w), pt(h, -w), pt(h, w), pt(-h, w)];
  return { poly, hidden: inside(poly[0], A) && inside(poly[3], A) && inside(poly[1], Bp) && inside(poly[2], Bp) };
}

// ---------------------------------------------------------------------------------------------------------------------
// End link
// ---------------------------------------------------------------------------------------------------------------------

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

/**
 * Side profiles of the end link in the watch's own (y, z), for the 12 o'clock half. They are laid out along the "screw
 * line", the line under the lug tops on which screw 0 sits: s is the distance along it from screw 0 (+ outward), v the
 * height above it, so the top (v = UP) is topGap under the lug tops all the way.
 *   tab      - the centre: on past the lug tips to a round of the link's own radius about screw 0, the same cylinder
 *              as link 0's outer bars beside it, so link 0 can leave at any angle without a step
 *   shoulder - the two outer parts: stop crisp a hairline short of link 0's rounds
 * Each is { poly, ends, uRef }: the polygon, its end faces for valleyShade, and where the grain is counted from.
 */
function endLinkProfiles(o = B) {
  const depth = o.topGap + UP;
  const ys = [], ss = [];
  let prev = null, acc = 0;
  for (let y = END_IN - 0.4; y <= o.pinBaseY + 5; y += 0.02) {
    const q = underLugTop(y, depth);
    if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    ys.push(y); ss.push(acc); prev = q;
  }
  const sPin = interp(ys, ss, o.pinBaseY);
  const baseY = (s) => interp(ss, ys, s + sPin);
  const pt = (s, v) => underLugTop(baseY(s), depth - v);
  const dir = (s) => { const a = pt(s - 0.01, 0), b = pt(s + 0.01, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const q = Math.PI / 2, nArc = 12;
  const arcSV = (sc, vc, r, a0, a1, out) => { for (let i = 0; i <= nArc; i++) { const a = a0 + (a1 - a0) * i / nArc; out.push(pt(sc + r * Math.cos(a), vc + r * Math.sin(a))); } };
  const topIn = (sFrom, out) => { const n = Math.ceil((sFrom - sIn) / 0.22); for (let i = 1; i <= n; i++) out.push(pt(sFrom + (sIn - sFrom) * i / n, UP)); };
  const yIn = pt(sIn, UP)[0];

  // --- the centre tab ---
  const tab = [];
  const yBlend = 17.6, sUnder = -0.6;
  for (let y = yIn; y < yBlend - 0.01; y += (yBlend - yIn) / 10) tab.push([y, floor(y)]);
  // from the flat underside between the lugs down to the full depth of a link under the screw, as one smooth run
  const p1 = [yBlend, floor(yBlend)], p2 = pt(sUnder, -DOWN), d2 = dir(sUnder);
  const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [chord, (floor(yBlend + 0.05) - floor(yBlend - 0.05)) / 0.1 * chord], t2 = [d2[0] * chord, d2[1] * chord];
  for (let i = 0; i < 12; i++) {
    const t = i / 12, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = -2 * t ** 3 + 3 * t * t, h4 = t ** 3 - t * t;
    tab.push([h1 * p1[0] + h2 * t1[0] + h3 * p2[0] + h4 * t2[0], h1 * p1[1] + h2 * t1[1] + h3 * p2[1] + h4 * t2[1]]);
  }
  for (let i = 0; i < 3; i++) tab.push(pt(sUnder * (1 - i / 3), -DOWN));
  const pin = pt(0, 0), d0 = dir(0), a0 = Math.atan2(d0[1], d0[0]);
  for (let i = 0; i <= 2 * nArc; i++) { const a = a0 - q + Math.PI * i / (2 * nArc); tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  topIn(0, tab);

  // --- an outer shoulder: its end face runs from the corner at the top straight down to the flat underside ---
  const sO = -(R + GAP);
  let vB = -DOWN;
  while (vB > -4 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), raw = [];
  for (let y = yIn; y < corner[0] - 1.0; y += (corner[0] - 1.0 - yIn) / 10) raw.push([y, floor(y), 0]);
  raw.push([corner[0], corner[1], 0.4]);
  const top = [];
  arcSV(sO - SZ.lipTop, UP - SZ.lipTop, SZ.lipTop, 0, q, top);
  topIn(sO - SZ.lipTop, top);
  for (const p of top) raw.push([p[0], p[1], 0]);
  const shoulder = roundPoly(raw, 0, 8);

  return {
    tab: { poly: tab, ends: [{ e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 }], uRef: [...pt(0, UP), 0] },
    shoulder: { poly: shoulder, ends: [{ e: pt(sO, 0), d: dir(sO) }], uRef: [...pt(sO - SZ.lipTop, UP), sO - SZ.lipTop] },
    pin,
  };
}

function endLinkGeometry(prof) {
  const rows = rowsAt(B.widthLug);
  const xc = rows[1].x1, xo = D.lugGap / 2 + END_SIDE;
  const brushed = [], polished = [];
  const add = (g) => { brushed.push(...g.brushed); polished.push(...g.polished); };
  const shT = prof.tab.poly.map(p => valleyShade(p, prof.tab.ends));
  const shS = prof.shoulder.poly.map(p => valleyShade(p, prof.shoulder.ends));
  // The three parts meet edge to edge, each with its long edges eased, so a fine groove runs between them as on the
  // watch; nothing is open behind the groove. The shoulders' faces inside the lugs and against the tab are never seen.
  add(bar(prof.tab.poly, shT, () => -xc, () => xc, { capGrey: 0.5, uRef: prof.tab.uRef }));
  add(bar(prof.shoulder.poly, shS, () => -xo, () => -xc, { caps: [true, false], uRef: prof.shoulder.uRef }));
  add(bar(prof.shoulder.poly, shS, () => xc, () => xo, { caps: [false, true], uRef: prof.shoulder.uRef }));
  return { brushed: merge(brushed), polished: merge(polished) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One side profile per link, in the link's own frame (kit/knuckle.js): { outer, centre } closed polygons, top(y) and
 * under(y) the two curves, and the greys of the points. turn0 is the turn at screw 0, between the end link's line and
 * link 0. The screw is at the origin, the centre of the outer bars' round.
 */
function linkProfiles(L, turn0) {
  const eO = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }], eC = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
  return linkBends(L, turn0, { follow: FOLLOW, design: DESIGN_TURN }).map((b) => {
    const q = knuckleLink({ pitch: P, r: R, gap: GAP, ...b, lipTop: SZ.lipTop, lipUnder: SZ.lipUnder, step: 0.6, nArc: 18, nLip: 5 });
    return { ...q, shadeOuter: q.outer.map(p => valleyShade(p, eO)), shadeCentre: q.centre.map(p => valleyShade(p, eC)) };
  });
}

/**
 * Geometry of link k in its own frame. headSide is the flank (-1 or +1) that shows the slotted head in this frame.
 * `tongues` are the dark fillers that go with this link: [{ poly, row }].
 */
function linkGeometry(k, prof, tongues, headSide = -1) {
  const s0 = k * P;
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const brushed = [], polished = [], dark = [], surface = {};
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer, shade = i === 1 ? prof.shadeCentre : prof.shadeOuter;
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open: i === 0 ? -1 : i === 2 ? 1 : 0, uRef: [P / 2, prof.top(P / 2), s0 + P / 2] });
    brushed.push(...g.brushed); polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }
  // Screw k: its slotted head on one flank, its plain end on the other, and a dark disc in each hairline it crosses.
  const r0 = at(0), c = [0, 0];
  const head = screwHead((0.35 + 1.9 * k) % Math.PI), stub = screwStub();
  polished.push(onFlank(head.steel, headSide, surface[headSide], c), onFlank(stub.steel, -headSide, surface[-headSide], c));
  dark.push(onFlank(head.dark, headSide, surface[headSide], c), onFlank(stub.dark, -headSide, surface[-headSide], c));
  // With the disc goes a strip along the screw line, inside both rounds.
  const strip = [[-1.2, -0.3], [1.2, -0.3], [1.2, 0.3], [-1.2, 0.3]];
  const disc = (x) => merge([flat(washer(x), 0.06), prism(strip, x - 0.012, x + 0.012, 0.06)]);
  dark.push(disc((r0[0].x1 + r0[1].x0) / 2), disc((r0[1].x1 + r0[2].x0) / 2));
  // A web inside the link where its three bars lie side by side: it shuts the two hairlines between them. It follows
  // the link's curve, in four pieces, staying 0.4 inside the top and the underside.
  const rm = at(P / 2), w0 = R + GAP + 0.8, w1 = P - R - GAP - 0.8;
  for (let i = 0; i < 4; i++) {
    const a = w0 + (w1 - w0) * i / 4, b = w0 + (w1 - w0) * (i + 1) / 4;
    const web = [[a, prof.under(a) + 0.42], [b, prof.under(b) + 0.42], [b, prof.top(b) - 0.47], [a, prof.top(a) - 0.47]];
    dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4, 0.06), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4, 0.06));
  }
  for (const t of tongues) {
    const r = rowsAt(bandWidth(s0 + t.poly[0][0]))[t.row];
    // kept a little in from the bracelet's own edge, behind the flank's eased rim
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? RIM : 0.25), r.x1 - (t.row === 2 ? RIM : 0.25), 0.06));
  }
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

/** Both faces of a thin disc about the screw's axis, in the plane x. */
function washer(x, segs = 20) {
  const t = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const A = [x, WASHER_R * Math.cos(a), WASHER_R * Math.sin(a)], Bq = [x, WASHER_R * Math.cos(b), WASHER_R * Math.sin(b)];
    t.push([x + 0.012, 0, 0], [A[0] + 0.012, A[1], A[2]], [Bq[0] + 0.012, Bq[1], Bq[2]]);
    t.push([x - 0.012, 0, 0], [Bq[0] - 0.012, Bq[1], Bq[2]], [A[0] - 0.012, A[1], A[2]]);
  }
  return t;
}

// ---------------------------------------------------------------------------------------------------------------------

/**
 * The joints, as numbers: for every place two bars of one row face each other (the end link against link 0, then link
 * k - 1 against link k), the smallest distance between the two, and the tongue that shuts the slit. Everything is
 * worked in the frame of the piece nearer the case. `profs[k]` is linkProfiles() of link k.
 * Returns { joints, byLink, endTongues }.
 */
function solveJoints(L, profs, end) {
  const N = L.pins.length - 1;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const clear = polyClear(A, Bp);
    const t = clear.d > 1e-6 ? tongue(A, Bp, clear) : null;
    joints.push({ joint: k, row: row === 1 ? 'centre' : 'outer', turnDeg: +((k === 0 ? L.heading[0] - Math.atan2(end.dir0[1], end.dir0[0]) : L.heading[k] - L.heading[k - 1]) / DEG).toFixed(1), clearance: +clear.d.toFixed(3), shut: !!(t && t.hidden) });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  if (N < 1) return { joints, byLink, endTongues };
  // the end link against link 0, in the watch's (y, z)
  pair(end.shoulder, place(profs[0].outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(profs[0].centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  // link k - 1 against link k, in link k - 1's frame, where screw k is at (P, 0): a crisp end against a round about that
  // screw, the same hairline at any turn.
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const before = [];
    pair(profs[k - 1].outer, place(profs[k].outer, [P, 0], turn), k, 0, before);
    pair(profs[k - 1].centre, place(profs[k].centre, [P, 0], turn), k, 1, before);
    for (const t of before) { byLink[k - 1].push(t); if (t.row === 0) byLink[k - 1].push({ poly: t.poly, row: 2 }); }
  }
  return { joints, byLink, endTongues };
}

function triangles(root) {
  let n = 0;
  root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  const warn = [];
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';

  const N = L.pins.length - 1;   // links per half, pin 0 to pin N; pin N itself is the clasp's
  const endProf = endLinkProfiles();
  const d0 = endProf.tab.ends[0].d;
  const turn0 = L.heading[0] - Math.atan2(d0[1], d0[0]);   // the turn at screw 0, between the end link's line and link 0
  const profs = linkProfiles(L, turn0);
  const J = solveJoints(L, profs, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly, dir0: d0 });

  // --- checks of this file's own shapes ---
  const tight = J.joints.reduce((a, j) => (j.clearance < a.clearance ? j : a), { clearance: Infinity });
  for (const j of J.joints) {
    if (j.clearance < CLEAR_MIN) warn.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  if (Math.hypot(endProf.pin[0] - L.pins[0][0], endProf.pin[1] - L.pins[0][1]) > 0.002) warn.push('the end link does not hold screw 0 where the loop starts');
  // One smooth band: the rows' tops against a smooth line through the screws (kit/knuckle.js).
  const band = checkBand(L, {
    outer: [endProf.shoulder.poly, ...profs.map((q, k) => placeLink(L, k, q.outer))],
    centre: [endProf.tab.poly, ...profs.map((q, k) => placeLink(L, k, q.centre))],
    thickness: UP + DOWN, turn0, from: 0, to: N - 0.2,
  });
  warn.push(...band.failures);
  // the shoulders lie between the lugs: nowhere below them, and the top a steady topGap under the lug tops
  // (a profile's points are up to 0.8 apart along a flat, so each edge is walked in steps of 0.04)
  const hangOf = (poly, upTo = Infinity) => {
    let h = 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04));
      for (let j = 0; j < n; j++) { const y = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n; if (y < upTo) h = Math.max(h, lugUnder(y) - z); }
    });
    return h;
  };
  let topMin = Infinity, topMax = -Infinity;
  const hang = hangOf(endProf.shoulder.poly), hangTab = hangOf(endProf.tab.poly, D.lugTipY);
  for (let y = END_IN; y <= 19.5; y += 0.1) { const t = underLugTop(y, B.topGap); const dz = lugTop(t[0]) - t[1]; topMin = Math.min(topMin, dz); topMax = Math.max(topMax, dz); }
  // the tab under screw 0 against link 0's own outer bars beside it, between the lug tips
  const hangLink = hangOf(place(profs[0].outer, L.pins[0], L.heading[0]), D.lugTipY);
  // A link 3.2 thick that leaves the lug at 42 degrees stands 4.3 tall under its screw, where the lug tip is 3.4: it
  // has to show below the lug there, as the real one does in the side photographs. HANG_MAX is how much is allowed;
  // the figures are in report.bracelet (endLinkTabBelowLugs, link0BelowLugs) and in NOTES.md.
  if (hangTab > HANG_MAX) warn.push(`the end link's centre tab hangs ${hangTab.toFixed(2)} below the lugs under screw 0, more than ${HANG_MAX} (link 0's outer bars hang ${hangLink.toFixed(2)} there)`);
  if (hangTab > hangLink + 0.05) warn.push('the end link\'s centre tab hangs lower than link 0 beside it');
  if (hang > 1e-6) warn.push(`the end link's shoulders hang ${hang.toFixed(3)} below the lugs`);
  if (topMin < 0.02) warn.push('the end link reaches the lug tops');
  // link 0's outer bars start between the lug tips: how far their highest point stands above the lug top beside it
  let proud = -Infinity;
  for (const [y, z] of place(profs[0].outer, L.pins[0], L.heading[0])) if (y < D.lugTipY) proud = Math.max(proud, z - lugTop(y));

  const geos = [];
  for (let k = 0; k < N; k++) geos.push(linkGeometry(k, profs[k], J.byLink[k]));
  const end = endLinkGeometry(endProf);
  const rows0 = rowsAt(B.widthLug);
  const endDark = [prism([[END_IN + 0.5, 0.6], [17.2, 0.6], [17.2, 3.4], [END_IN + 0.5, 3.4]], -1, 1, 0.06)];   // nothing shows of this: it keeps the mesh from being empty
  for (const t of J.endTongues) {
    const r = rows0[t.row];
    if (t.row === 1) endDark.push(prism(t.poly, r.x0 + 0.25, r.x1 - 0.25, 0.06));
    else for (const sg of [-1, 1]) { const a = sg < 0 ? rows0[0] : rows0[2]; endDark.push(prism(t.poly, a.x0 + (sg < 0 ? RIM : 0.25), a.x1 - (sg > 0 ? RIM : 0.25), 0.06)); }
  }

  // Shadow inside the joints: no light of its own, and it takes the grey painted on it.
  const dark = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  dark.envMapIntensity = 0.25;

  const halves = [];
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    const el = new THREE.Group();
    el.name = 'end link';
    el.add(mesh(end.brushed, M.brushedAO, 'end link top and underside'), mesh(end.polished, M.polishedAO, 'end link side faces'), mesh(merge(endDark.map(g => g.clone())), dark, 'end link joint shadow'));
    half.add(el);
    const links = [];
    for (let k = 0; k < N; k++) {
      const s = new THREE.Group();
      s.name = `link ${k + 1}`;
      s.add(mesh(geos[k].brushed, M.brushedAO, 'tops and undersides'), mesh(geos[k].polished, M.polishedAO, 'flanks and screw'), mesh(geos[k].dark, dark, 'joint shadow'));
      half.add(s);
      links.push(s);
    }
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
    Object.assign(summary, {
      triangles: triangles(group),
      barClearanceMin: tight.clearance === Infinity ? null : tight.clearance,
      barClearanceAt: tight.clearance === Infinity ? null : `joint ${tight.joint}, ${tight.row} row, ${tight.turnDeg} deg`,
      joints: J.joints,
      band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
      linkTops: { follow: FOLLOW, designTurnDeg: +(DESIGN_TURN / DEG).toFixed(1), turn0Deg: +(turn0 / DEG).toFixed(1), crowns: profs.map(q => +(q.top(P / 2) - R).toFixed(3)) },
      endLinkTopUnderLugs: { square: B.topGap, plumbMin: +topMin.toFixed(3), plumbMax: +topMax.toFixed(3) },
      endLinkShouldersBelowLugs: +Math.max(0, hang).toFixed(3),
      endLinkTabBelowLugs: +Math.max(0, hangTab).toFixed(3),
      link0BelowLugs: +Math.max(0, hangLink).toFixed(3),
      link0AboveLugTop: +proud.toFixed(3),
      endLinkRunsInTo: END_IN,
      shapeWarnings: warn,
    });
    report.warnings.push(...warn.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L, pose, halves };
}
