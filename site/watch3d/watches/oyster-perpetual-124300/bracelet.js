// Rolex Oyster Perpetual 41 (ref. 124300-0005) Oyster bracelet: 12 solid 3-piece links (6 per half) + 2 solid end links.
// The loop itself is band.js's (solveBand); the folding Oysterclasp, from pin N of one half to pin N of the other, is clasp.js's.
//
// A link is one rigid piece of three bars, hinged as the real one is (kit/knuckle.js): its two outer bars end in a round
// about the link's own screw k and stop crisp a hairline short of the next link's round; its centre bar starts crisp a
// hairline past the round before it and ends in a round about screw k + 1. A link turning about its screw turns its
// round end inside itself, so nothing swings out of the band at any angle, and the rows' seams are a thickness plus a
// gap apart (0.3 of the pitch), not half a pitch. A link's top and underside are single curves tangent to both rounds,
// so the row of rigid links reads as one smooth band of metal crossed by seams, as it does on a wrist.
// (The first build gave every link a strong dome of its own and bars that ran a quarter pitch past their screws: a row
// of bumps that shingled as the loop turned. See the playbook.)
// TRICK, stated: the solved loop turns by a different angle at every screw, so each link's top is made for its own two
// joints (FOLLOW = 1); real links are all alike, ground for one turn of about 20 degrees. NOTES.md says so too.
//
// All three rows are brushed along the bracelet on top and underside (M.brushedAO) with polished domed outer flanks
// and a polished round rim (M.polishedAO), from the kit's piece. Fixed links nearest the lugs (links 1–3, indices k = 0,1,2) have
// smooth polished outer flanks with NO screws; removable links nearest the clasp (links 4–6, indices k = 3,4,5) carry
// slotted screw heads on the 3 o'clock flank and plain round stub ends on the 9 o'clock flank, matching
// hodinkee_124300_bracelet_clasp_profile.jpg and bucherer_124300_0005_bracelet.png.
//
// Geometries across all links and both halves are merged by material (brushedAO, polishedAO, dark) into 3 draw calls.
// The 6 o'clock half is placed via a pure rotation of Math.PI around Z (determinant +1, never negative scale).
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

// Local constants (not in band.js or dims.js), measured/informed by bucherer_124300_0005_bracelet.png & hodinkee profile:
// The shape of a bar is the kit's Oyster link at this bracelet's sizes: 10.2 from screw to screw, 2.84 thick (0.28 of
// the pitch, the kit's measured figure), outer rows 6.1 wide.
const SZ = linkSizes(OYSTER, { length: P, thickness: UP + DOWN, width: (B.widthLug - B.rowCentre) / 2 });
const R = UP;                                 // the round end's radius: half the thickness, about the screw
const FOLLOW = 1;                             // TRICK: 1 = each link's top is made for its own two joints; 0 = all alike, for DESIGN_TURN
const DESIGN_TURN = 22 * DEG;                 // the one turn identical links would be made for
const CROWN_OUTER = [0.02, SZ.crownOuter];    // an outer bar's top falls this far to the hairline, and to the polished flank: flat across
const CROWN_CENTRE = SZ.crownCentre;          // the centre bar's, to each side
const RIM = SZ.edge + 0.15; // [E] a dark filler stops this far inside the bracelet's edge, behind the flank's round rim
const HEAD_R = 0.48;        // [R] small slotted screw head (0.96 mm dia. = ~34% of 2.84 mm link height)
const SLOT_HALF = 0.09;     // NOT IN DIMS: half-width of small screw slot
const STUB_R = 0.40;        // NOT IN DIMS: plain round stub end radius on 9 o'clock flank
const PROUD = 0.016;        // NOT IN DIMS: slight proudness of screw head / stub past flank surface
const WASHER_R = 1.25;      // NOT IN DIMS: dark occlusion disc about each screw in the row hairline
const END_IN = 14.6;        // NOT IN DIMS: end link runs in to |y| = 14.6 (0.2 mm into case wall at lugRootY = 14.8)
const END_FLOOR = 0.14;     // NOT IN DIMS: end link underside sits above lug underside
const END_SIDE = 0.03;      // NOT IN DIMS: end link overlaps inner lug faces slightly to prevent light slits
const Y_BLEND = 17.9;       // NOT IN DIMS: where end link centre tab transitions down to full link thickness
const HANG_MAX = 1.1;       // NOT IN DIMS: max allowed tab hang below lug tip (3.4 mm lug tip vs 3.2 mm link at 42 deg)
const CLEAR_MIN = 0.1;      // NOT IN DIMS: minimum bar-to-bar clearance at solved joints
const SCREW_FIRST_K = 4;    // NOT IN DIMS: only last 2 removable links k = 4,5 (links 5–6 near clasp) show side screws

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Give a geometry a grey vertex colour from fn(vertex index). */
function paint(g, fn) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const v = fn(k);
    c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Flat-triangle geometry matching extrude()'s attribute set (indexed, position, normal, uv, color). */
function flat(tris, grey = 1) {
  const n = tris.length, pos = new Float32Array(n * 3);
  tris.forEach((p, i) => {
    pos[3 * i] = p[0];
    pos[3 * i + 1] = p[1];
    pos[3 * i + 2] = p[2];
  });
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

/** Grey occlusion value in the valleys between consecutive bar ends. */
function valleyShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1];
    const h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);
    if (a < -0.9 || a > 0.3) continue;
    v = Math.min(v, 1 - smooth((a + 0.9) / 0.7) * 0.72 * (1 - smooth((h - 0.35) / 1.0)));
  }
  return v;
}

/**
 * One solid bar across x0(y)..x1(y) (the kit's piece). Top and underside are brushed; the open outer edge (-1 or +1)
 * gets a true round polished rim and a domed mirror-polished flank; a side that faces a neighbouring row across a
 * hairline gets a small radius and a face in shade. `caps` drops a side face nothing can see.
 * Returns { brushed: [...], polished: [...], surface }, the last the open flank's x at (y, z), for seating a screw.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = 0.42, crown = open ? CROWN_OUTER : CROWN_CENTRE, caps = [true, true], uRef = null } = {}) {
  const bright = sideBright(SZ.edge, SZ.dome, { n: 5, rings: 3 }), hair = sideHair(SZ.hair);
  const c = Array.isArray(crown) && open < 0 ? [crown[1], crown[0]] : crown;
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown: c, nTop: open ? 3 : 4, hairGrey: capGrey, uRef });
  const surface = open ? (y, z) => (open < 0 ? x0(y) : x1(y)) + open * g.faceAt(open, y, z) : null;
  return { brushed: g.skin, polished: g.polished.filter((_, i) => caps[i]), surface };
}

/** Closed flat-faced prism for dark joint fillers, washers, and inner webs. */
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

/** Slotted screw head on the plane x = 0 facing +X. */
function screwHead(turn, segs = 40) {
  const steel = [], dark = [];
  const r1 = HEAD_R - 0.09, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
  const a0 = Math.asin(SLOT_HALF / r1);
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= segs / 2; i++) {
      const a = a0 + (Math.PI - 2 * a0) * i / (segs / 2);
      pts.push([r1 * Math.cos(a), sg * r1 * Math.sin(a)]);
    }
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
    ring(HEAD_R, 0.004, r1, PROUD, steel);
    ring(HEAD_R + 0.08, 0.006, HEAD_R, 0.006, dark);
  }
  const f = 0.007, L = r1 * Math.cos(a0);
  dark.push(
    at(-L, -SLOT_HALF, f), at(L, -SLOT_HALF, f), at(L, SLOT_HALF, f),
    at(-L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, SLOT_HALF, f),
  );
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** Plain round screw stub end on the opposite flank, facing +X at x = 0. */
function screwStub(segs = 32) {
  const steel = [], dark = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const p = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];
    steel.push([PROUD, 0, 0], p(STUB_R - 0.07, a, PROUD), p(STUB_R - 0.07, b, PROUD));
    steel.push(
      p(STUB_R, a, 0.004), p(STUB_R, b, 0.004), p(STUB_R - 0.07, b, PROUD),
      p(STUB_R, a, 0.004), p(STUB_R - 0.07, b, PROUD), p(STUB_R - 0.07, a, PROUD),
    );
    dark.push(
      p(STUB_R + 0.07, a, 0.006), p(STUB_R + 0.07, b, 0.006), p(STUB_R, b, 0.006),
      p(STUB_R + 0.07, a, 0.006), p(STUB_R, b, 0.006), p(STUB_R, a, 0.006),
    );
  }
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** Seat a screw head or stub flush against the tapering outer flank, on the screw's axis c = [y, z]. */
function onFlank(g, side, surface, c) {
  const slope = (surface(c[0] + 0.3, c[1]) - surface(c[0] - 0.3, c[1])) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(c[0], c[1]), c[0], c[1]);
}

/** Both faces of a thin dark occlusion disc about the screw axis, in the plane x. */
function washer(x, segs = 20) {
  const t = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const A = [x, WASHER_R * Math.cos(a), WASHER_R * Math.sin(a)];
    const Bq = [x, WASHER_R * Math.cos(b), WASHER_R * Math.sin(b)];
    t.push([x + 0.012, 0, 0], [A[0] + 0.012, A[1], A[2]], [Bq[0] + 0.012, Bq[1], Bq[2]]);
    t.push([x - 0.012, 0, 0], [Bq[0] - 0.012, Bq[1], Bq[2]], [A[0] - 0.012, A[1], A[2]]);
  }
  return t;
}

// ---------------------------------------------------------------------------------------------------------------------
// Joint clearance checks & dark tongue fillers
// ---------------------------------------------------------------------------------------------------------------------

function segDist(a, b, c, d) {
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

const place = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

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
// Solid end link
// ---------------------------------------------------------------------------------------------------------------------

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m; else hi = m;
  }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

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
  const dir = (s) => {
    const a = pt(s - 0.01, 0), b = pt(s + 0.01, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const q = Math.PI / 2, nArc = 12;
  const arcSV = (sc, vc, r, a0, a1, out) => { for (let i = 0; i <= nArc; i++) { const a = a0 + (a1 - a0) * i / nArc; out.push(pt(sc + r * Math.cos(a), vc + r * Math.sin(a))); } };
  const topIn = (sFrom, out) => { const n = Math.ceil((sFrom - sIn) / 0.22); for (let i = 1; i <= n; i++) out.push(pt(sFrom + (sIn - sFrom) * i / n, UP)); };
  const yIn = pt(sIn, UP)[0];

  // Centre tab running past the lug tips to a round of the link's own radius about screw 0: the same cylinder as link
  // 0's outer bars beside it, so link 0 can leave at any angle without a step.
  const tab = [];
  const sUnder = -0.6;
  for (let y = yIn; y < Y_BLEND - 0.01; y += (Y_BLEND - yIn) / 10) tab.push([y, floor(y)]);
  const p1 = [Y_BLEND, floor(Y_BLEND)], p2 = pt(sUnder, -DOWN), d2 = dir(sUnder);
  const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [chord, (floor(Y_BLEND + 0.05) - floor(Y_BLEND - 0.05)) / 0.1 * chord];
  const t2 = [d2[0] * chord, d2[1] * chord];
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t;
    const h3 = -2 * t ** 3 + 3 * t * t, h4 = t ** 3 - t * t;
    tab.push([
      h1 * p1[0] + h2 * t1[0] + h3 * p2[0] + h4 * t2[0],
      h1 * p1[1] + h2 * t1[1] + h3 * p2[1] + h4 * t2[1],
    ]);
  }
  for (let i = 0; i < 3; i++) tab.push(pt(sUnder * (1 - i / 3), -DOWN));
  const pin = pt(0, 0), d0 = dir(0), a0 = Math.atan2(d0[1], d0[0]);
  for (let i = 0; i <= 2 * nArc; i++) { const a = a0 - q + Math.PI * i / (2 * nArc); tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  topIn(0, tab);

  // Outer shoulders stopping crisp a hairline short of link 0's rounds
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
 * Geometry of link k in its own frame.
 * hasScrews: true for removable links nearest the clasp (k >= SCREW_FIRST_K), false for fixed links near lugs.
 * headSide: +1 (3 o'clock on 12h half) or -1 (3 o'clock on 6h half rotated PI around Z).
 */
function linkGeometry(k, prof, tongues, hasScrews, headSide) {
  const s0 = k * P;
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const brushed = [], polished = [], dark = [], surface = {};
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer, shade = i === 1 ? prof.shadeCentre : prof.shadeOuter;
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open: i === 0 ? -1 : i === 2 ? 1 : 0, uRef: [P / 2, prof.top(P / 2), s0 + P / 2] });
    brushed.push(...g.brushed);
    polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }
  const c = [0, 0];
  // Only removable links near the clasp show slotted screw heads on 3 o'clock & plain stubs on 9 o'clock.
  if (hasScrews) {
    const head = screwHead((0.35 + 1.9 * k) % Math.PI);
    const stub = screwStub();
    polished.push(onFlank(head.steel, headSide, surface[headSide], c), onFlank(stub.steel, -headSide, surface[-headSide], c));
    dark.push(onFlank(head.dark, headSide, surface[headSide], c), onFlank(stub.dark, -headSide, surface[-headSide], c));
  }
  // Dark discs + strips across the hairlines at screw k (hidden inside the bars at all bend angles).
  const r0 = at(0);
  const strip = [[-1.2, -0.3], [1.2, -0.3], [1.2, 0.3], [-1.2, 0.3]];
  const disc = (x) => merge([flat(washer(x), 0.06), prism(strip, x - 0.012, x + 0.012, 0.06)]);
  dark.push(disc((r0[0].x1 + r0[1].x0) / 2), disc((r0[1].x1 + r0[2].x0) / 2));
  // Dark web inside the link shutting the two longitudinal hairlines between its three bars. It follows the link's
  // curve, in four pieces, staying 0.4 inside the top and the underside.
  const rm = at(P / 2), w0 = R + GAP + 0.8, w1 = P - R - GAP - 0.8;
  for (let i = 0; i < 4; i++) {
    const a = w0 + (w1 - w0) * i / 4, b = w0 + (w1 - w0) * (i + 1) / 4;
    const web = [[a, prof.under(a) + 0.42], [b, prof.under(b) + 0.42], [b, prof.top(b) - 0.47], [a, prof.top(a) - 0.47]];
    dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4, 0.06), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4, 0.06));
  }
  for (const t of tongues) {
    const r = rowsAt(bandWidth(s0 + t.poly[0][0]))[t.row];
    // kept a little in from the bracelet's own edge, behind the flank's round rim
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? RIM : 0.25), r.x1 - (t.row === 2 ? RIM : 0.25), 0.06));
  }
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

function solveJoints(L, profs, end) {
  const N = L.pins.length - 1;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const clear = polyClear(A, Bp);
    const t = clear.d > 1e-6 ? tongue(A, Bp, clear) : null;
    joints.push({
      joint: k,
      row: row === 1 ? 'centre' : 'outer',
      turnDeg: +((k === 0 ? L.heading[0] - Math.atan2(end.dir0[1], end.dir0[0]) : L.heading[k] - L.heading[k - 1]) / DEG).toFixed(1),
      clearance: +clear.d.toFixed(3),
      shut: !!(t && t.hidden),
    });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  if (N < 1) return { joints, byLink, endTongues };
  pair(end.shoulder, place(profs[0].outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(profs[0].centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  // Link k - 1 against link k, in link k - 1's frame (screw k at [P, 0]): a crisp end against a round about that
  // screw, the same hairline at any turn.
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const before = [];
    pair(profs[k - 1].outer, place(profs[k].outer, [P, 0], turn), k, 0, before);
    pair(profs[k - 1].centre, place(profs[k].centre, [P, 0], turn), k, 1, before);
    for (const t of before) {
      byLink[k - 1].push(t);
      if (t.row === 0) byLink[k - 1].push({ poly: t.poly, row: 2 });
    }
  }
  return { joints, byLink, endTongues };
}

function triangles(root) {
  let n = 0;
  root.traverse((o) => {
    if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return Math.round(n);
}

function transformGeo(geo, mat4) {
  const g = geo.clone();
  g.applyMatrix4(mat4);
  return g;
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

  const N = L.pins.length - 1;
  const endProf = endLinkProfiles();
  const d0 = endProf.tab.ends[0].d;
  const turn0 = L.heading[0] - Math.atan2(d0[1], d0[0]);   // the turn at screw 0, between the end link's line and link 0
  const profs = linkProfiles(L, turn0);
  const J = solveJoints(L, profs, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly, dir0: d0 });

  // --- shape & clearance checks ---
  const tight = J.joints.reduce((a, j) => (j.clearance < a.clearance ? j : a), { clearance: Infinity });
  for (const j of J.joints) {
    if (j.clearance < CLEAR_MIN) warn.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  if (Math.hypot(endProf.pin[0] - L.pins[0][0], endProf.pin[1] - L.pins[0][1]) > 0.002) {
    warn.push('the end link does not hold screw 0 where the loop starts');
  }
  // One smooth band: the rows' tops against a smooth line through the screws (kit/knuckle.js).
  const band = checkBand(L, {
    outer: [endProf.shoulder.poly, ...profs.map((q, k) => placeLink(L, k, q.outer))],
    centre: [endProf.tab.poly, ...profs.map((q, k) => placeLink(L, k, q.centre))],
    thickness: UP + DOWN, turn0, from: 0, to: N - 0.2,
  });
  warn.push(...band.failures);

  // (a profile's points are up to 0.8 apart along a flat, so each edge is walked in steps of 0.04)
  const hangOf = (poly, upTo = Infinity) => {
    let h = 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04));
      for (let j = 0; j < n; j++) {
        const y = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n;
        if (y < upTo) h = Math.max(h, lugUnder(y) - z);
      }
    });
    return h;
  };
  let topMin = Infinity, topMax = -Infinity;
  const hang = hangOf(endProf.shoulder.poly), hangTab = hangOf(endProf.tab.poly, D.lugTipY);
  for (let y = END_IN; y <= 19.5; y += 0.1) {
    const t = underLugTop(y, B.topGap);
    const dz = lugTop(t[0]) - t[1];
    topMin = Math.min(topMin, dz);
    topMax = Math.max(topMax, dz);
  }
  const link0 = place(profs[0].outer, L.pins[0], L.heading[0]);
  const hangLink = hangOf(link0, D.lugTipY);
  if (hangTab > HANG_MAX) {
    warn.push(`the end link's centre tab hangs ${hangTab.toFixed(2)} below the lugs under screw 0, more than ${HANG_MAX} (link 0's outer bars hang ${hangLink.toFixed(2)} there)`);
  }
  if (hangTab > hangLink + 0.05) warn.push('the end link\'s centre tab hangs lower than link 0 beside it');
  if (hang > 1e-6) warn.push(`the end link's shoulders hang ${hang.toFixed(3)} below the lugs`);
  if (topMin < 0.02) warn.push('the end link reaches the lug tops');

  let proud = -Infinity;
  for (const [y, z] of link0) {
    if (y < D.lugTipY) proud = Math.max(proud, z - lugTop(y));
  }

  // --- build geometry once per end link & link, then merge across both halves by material (3 draw calls) ---
  const end = endLinkGeometry(endProf);
  const rows0 = rowsAt(B.widthLug);
  const endDarkParts = [prism([[END_IN + 0.5, 0.6], [17.2, 0.6], [17.2, 3.4], [END_IN + 0.5, 3.4]], -1, 1, 0.06)];
  for (const t of J.endTongues) {
    const r = rows0[t.row];
    if (t.row === 1) {
      endDarkParts.push(prism(t.poly, r.x0 + 0.25, r.x1 - 0.25, 0.06));
    } else {
      for (const sg of [-1, 1]) {
        const a = sg < 0 ? rows0[0] : rows0[2];
        endDarkParts.push(prism(t.poly, a.x0 + (sg < 0 ? RIM : 0.25), a.x1 - (sg > 0 ? RIM : 0.25), 0.06));
      }
    }
  }
  const endDark = merge(endDarkParts);

  const brushedAll = [], polishedAll = [], darkAll = [];
  const halfMat = new THREE.Matrix4();
  const linkMat = new THREE.Matrix4();
  const rotZ = new THREE.Matrix4();
  const rotX = new THREE.Matrix4();
  const trans = new THREE.Matrix4();

  for (let h = 0; h < 2; h++) {
    // Pure rotation around Z by 0 or Math.PI (determinant +1, normals preserved, never negative scale).
    halfMat.makeRotationZ(h * Math.PI);
    // On 12h half (h=0), local +X is world +X (3 o'clock). On 6h half (h=1), local -X is world +X (3 o'clock).
    const headSide = h === 0 ? 1 : -1;

    brushedAll.push(transformGeo(end.brushed, halfMat));
    polishedAll.push(transformGeo(end.polished, halfMat));
    darkAll.push(transformGeo(endDark, halfMat));

    for (let k = 0; k < N; k++) {
      const hasScrews = k >= SCREW_FIRST_K;
      const lg = linkGeometry(k, profs[k], J.byLink[k], hasScrews, headSide);
      trans.makeTranslation(0, L.pins[k][0], L.pins[k][1]);
      rotX.makeRotationX(L.heading[k]);
      rotZ.copy(halfMat);
      linkMat.multiplyMatrices(rotZ, trans).multiply(rotX);

      brushedAll.push(transformGeo(lg.brushed, linkMat));
      polishedAll.push(transformGeo(lg.polished, linkMat));
      darkAll.push(transformGeo(lg.dark, linkMat));
    }
  }

  const brushedGeo = merge(brushedAll);
  const polishedGeo = merge(polishedAll);
  const darkGeo = merge(darkAll);

  // Dark occlusion material for slots, counterbores, row webs and joint tongues.
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x24262a,
    metalness: 0,
    roughness: 0.95,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  darkMat.envMapIntensity = 0.25;

  // Guard M.* for node loopcheck where M is a Proxy returning undefined.
  if (M && M.brushedAO && M.polishedAO) {
    // Clone M.brushedAO (never mutating kit) so the 12 o'clock link reflecting env.js's overhead bank
    // retains crisp visible brushing instead of clipping flat white, while matching gassan's satin tone.
    const brushedMat = M.brushedAO.clone();
    brushedMat.name = 'braceletBrushedAO';
    brushedMat.roughness = 0.42;
    brushedMat.envMapIntensity = 0.80;
    brushedMat.normalScale = new THREE.Vector2(0.95, 0.95);
    group.add(
      mesh(brushedGeo, brushedMat, 'bracelet brushed tops and backs'),
      mesh(polishedGeo, M.polishedAO, 'bracelet polished flanks and screws'),
      mesh(darkGeo, darkMat, 'bracelet joint shadows and screw slots'),
    );
  }

  const triCount = Math.round(
    ((brushedGeo.index ? brushedGeo.index.count : brushedGeo.attributes.position.count)
      + (polishedGeo.index ? polishedGeo.index.count : polishedGeo.attributes.position.count)
      + (darkGeo.index ? darkGeo.index.count : darkGeo.attributes.position.count)) / 3,
  );

  if (report) {
    Object.assign(summary, {
      triangles: triCount,
      drawCalls: M && M.brushedAO && M.polishedAO ? 3 : 0,
      barClearanceMin: tight.clearance === Infinity ? null : tight.clearance,
      barClearanceAt: tight.clearance === Infinity ? null : `joint ${tight.joint}, ${tight.row} row, ${tight.turnDeg} deg`,
      joints: J.joints,
      band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
      linkTops: { follow: FOLLOW, designTurnDeg: +(DESIGN_TURN / DEG).toFixed(1), turn0Deg: +(turn0 / DEG).toFixed(1), crowns: profs.map(q => +(q.top(P / 2) - R).toFixed(3)) },
      screwLinks: Array.from({ length: N }, (_, k) => k).filter(k => k >= SCREW_FIRST_K).map(k => k + 1),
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

  return { group, loop: L };
}
