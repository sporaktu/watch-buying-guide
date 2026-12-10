// The Oyster bracelet's links and its two end links. The loop itself is band.js's (solveBand); the clasp, from pin N of
// one half to pin N of the other, is clasp.js's.
//
// A link is one rigid, straight piece of three bars (band.js says where each lies): two outer bars with screw k through
// them a quarter of the way along, and a centre bar set half a link further on. Each link is its own object, placed at
// its pin and turned to its heading; its own frame has +Y along the link and +Z outward, away from the wrist.
// Seen from the side a bar is a long flat lozenge: a top that is all but flat, rolling over into a rounded end, and a
// flat underside with rounded ends as well. The underside rounding is what lets the chain bend: the screw is a quarter
// link from the bar's end, so at a joint one bar's lower corner swings in towards its neighbour's end face.
// The end link is one solid piece between the lugs. Its top lies under the lug tops and it shows as three parts: two
// outer shoulders that stop where the first link's outer bars begin, and a centre tab that runs on and holds screw 0.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { BAND, barsOf, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const DEG = Math.PI / 180;

// Estimates of this file (not in band.js or dims.js), from the photographs unless said otherwise:
const ROLL_TOP = 0.85;      // radius of the roll from a bar's top into its end: the bright band beside each seam is 0.75 to 0.9 wide
const ROLL_UNDER = 1.0;     // radius of the same corner on the wrist side; chosen with ROLL_TOP so bars clear at the joints
const LONG_CROWN = 0.14;    // a bar's top is this much lower at its ends than in the middle (its slight crown along the link)
const EDGE = 0.17;          // how far the long edges are eased
const CROSS_CROWN = 0.035;  // crown of a bar across its width
const FLANK_BULGE = 0.05;   // the polished outer flank stands this far out in its middle, so it mirrors more than one patch of the room
const HEAD_R = 0.95;        // slotted screw head: 1.9 across on a 3.2 flank
const SLOT_HALF = 0.16;     // half the width of its slot
const STUB_R = 0.78;        // the plain round end of the screw on the other flank
const PROUD = 0.02;         // both stand this far out of the flank (screw 0 has 0.04 between the flank and the lug)
const WASHER_R = 1.25;      // dark disc about each screw in the hairline between two rows; inside both bars at any bend
const END_IN = 13.4;        // the end link runs in to this |y|, well inside the case wall (about 17) and under the bezel
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const END_SIDE = 0.03;      // it runs this far into each lug's inner face, so no slit is left beside it
// ASKS band.js: with pin 0 at [21.185, -0.470], heading -42 degrees and links 1.6 deep under the screw line, link 0
// and the end link's centre tab under screw 0 reach below the lugs' undersides between the lug tips (about 0.7 under
// the screw, 1.4 at the tip). The tab is held to no more than link 0's own bars; the end link's shoulders stay above.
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

function arcPts(cy, cz, r, a0, a1, n, out) {
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]); }
}

/** A bar from y0 to y1 in its link's frame, the screw line at z = 0. */
function barProfile(y0, y1, nArc = 12) {
  const q = Math.PI / 2, pts = [], mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
  const nU = 10, nT = 22;
  for (let i = 1; i < nU; i++) pts.push([y0 + ROLL_UNDER + (y1 - y0 - 2 * ROLL_UNDER) * i / nU, -DOWN]);
  arcPts(y1 - ROLL_UNDER, -DOWN + ROLL_UNDER, ROLL_UNDER, -q, 0, nArc, pts);
  arcPts(y1 - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, nArc, pts);
  for (let i = 1; i < nT; i++) pts.push([y1 - ROLL_TOP - (y1 - y0 - 2 * ROLL_TOP) * i / nT, UP]);
  arcPts(y0 + ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, q, 2 * q, nArc, pts);
  arcPts(y0 + ROLL_UNDER, -DOWN + ROLL_UNDER, ROLL_UNDER, 2 * q, 3 * q, nArc, pts);
  // the crown along the link: the top falls away towards the ends, the underside stays flat
  for (const p of pts) if (p[1] > 0) { const u = (p[0] - mid) / half; p[1] -= LONG_CROWN * u * u * (p[1] / UP); }
  return pts;
}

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
 * Where a bar's outer flank lies: x at (y, z) on it. It follows the tapering edge xOf(y) and stands FLANK_BULGE out
 * in the middle of the bar's length, falling to nothing at the rim; across the bar's thickness it is all but flat, so
 * a screw head sits down on it all round. `ring` is the flank's rim.
 */
function flankSurface(ring, xOf, side) {
  let y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of ring) { y0 = Math.min(y0, p[0]); y1 = Math.max(y1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  return (y, z) => {
    const u = Math.min(1, Math.abs((y - (y0 + y1) / 2) / ((y1 - y0) / 2))), v = Math.min(1, Math.abs((z - (z0 + z1) / 2) / ((z1 - z0) / 2)));
    return xOf(y) + side * FLANK_BULGE * (1 - u * u) * (1 - v ** 6);
  };
}

/**
 * The polished outer flank of a bar as a grid of rings, so its normals are true: it follows the taper (xOf(y) is the
 * edge's x) and stands a little out in the middle (flankSurface). `poly` is the bar's profile, `inset` how far extrude draws its side
 * face inside that profile, side -1 or +1.
 */
function flankGeo(poly, inset, xOf, side, rings = 8) {
  const n = poly.length, nor = polyNormals(poly);
  const ring = poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]);
  let cy = 0, cz = 0;
  for (const p of ring) { cy += p[0] / n; cz += p[1] / n; }
  const surf = flankSurface(ring, xOf, side);
  const pos = (i, j, out) => {
    const f = 1 - j / rings;
    out[1] = cy + (ring[i][0] - cy) * f; out[2] = cz + (ring[i][1] - cz) * f;
    out[0] = surf(out[1], out[2]);
  };
  const t3 = [0, 0, 0];
  const uv = (i, j, out) => { pos(i % n, j, t3); out[0] = t3[1] / BRUSH_TILE; out[1] = t3[2] / BRUSH_TILE; };
  const g = gridGeo(n, rings + 1, pos, uv, { closedI: true, flip: side < 0 });
  // Normals straight from the surface, so the middle of the grid, where the rings close to a point, mirrors like the rest.
  const nrm = g.attributes.normal, p = g.attributes.position, h = 0.02;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const dy = (surf(y + h, z) - surf(y - h, z)) / (2 * h), dz = (surf(y, z + h) - surf(y, z - h)) / (2 * h), l = Math.hypot(1, dy, dz);
    nrm.setXYZ(i, side / l, -side * dy / l, -side * dz / l);
  }
  return paint(g, () => 1);
}

/** Turn a flat side face's normals square to a tapering edge x = xOf(y). side is -1 or +1. */
function squareCap(cap, xOf, side) {
  const p = cap.attributes.position, nrm = cap.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), slope = (xOf(y + 0.05) - xOf(y - 0.05)) / 0.1, l = Math.hypot(1, slope);
    nrm.setXYZ(i, side / l, -side * slope / l, 0);
  }
  return cap;
}

/**
 * One bar: a profile pushed across x0(y)..x1(y). `shade[i]` is the grey of profile point i. `open` names the side
 * (-1 or +1) that is the bracelet's own edge and gets the polished ring flank; the other side faces a neighbouring row
 * across a hairline and gets a flat face in shade. open = 0: both in shade. Returns { brushed: [...], polished: [...] }.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = 0.42, edge = EDGE, crown = CROSS_CROWN, nx = 6, caps = [true, true] } = {}) {
  const n = poly.length, mid = poly[0][0];
  const width = x1(mid) - x0(mid);
  const e = extrude(poly, width, { edge, crown, nx, x0, x1 });
  const cols = e.skin.attributes.position.count / (n + 1);
  const brushed = [paint(e.skin, (k) => shade[Math.floor(k / cols) % n])];
  const polished = [];
  const inset = Math.min(edge, width / 2 * 0.45) + crown;
  const rim = (() => { const nor = polyNormals(poly); return poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]); })();
  const surface = open ? flankSurface(rim, open < 0 ? x0 : x1, open) : null;
  if (open < 0) polished.push(flankGeo(poly, inset, x0, -1));
  else if (caps[0]) polished.push(paint(squareCap(e.capA, x0, -1), () => capGrey));
  if (open > 0) polished.push(flankGeo(poly, inset, x1, 1));
  else if (caps[1]) polished.push(paint(squareCap(e.capB, x1, 1), () => capGrey));
  return { brushed, polished, surface };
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
 * Put a part that faces +X at x = 0 onto a flank at the screw's axis (y = 0, z = 0): side -1 or +1, `surface` the
 * flank's x at (y, z). The part is turned to lie on the flank, which is not square to the screw: the bracelet tapers.
 */
function onFlank(g, side, surface) {
  const slope = (surface(0.3, 0) - surface(-0.3, 0)) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(0, 0), 0, 0);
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
 *   tab      - the centre: on past the lug tips to a quarter link past screw 0, full link thickness round the screw
 *   shoulder - the two outer parts: stop a quarter link behind screw 0, facing the first link's outer bars
 * Each is { poly, ends }: the polygon and its end faces for valleyShade.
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
  const sT = P / 4 - GAP / 2, tab = [];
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
  for (let i = 0; i < 4; i++) tab.push(pt(sUnder + (sT - ROLL_UNDER - sUnder) * i / 4, -DOWN));
  arcSV(sT - ROLL_UNDER, -DOWN + ROLL_UNDER, ROLL_UNDER, -q, 0, tab);
  arcSV(sT - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, tab);
  topIn(sT - ROLL_TOP, tab);

  // --- an outer shoulder: its end face runs from the roll at the top straight down to the flat underside ---
  const sO = -P / 4 - GAP / 2;
  let vB = -DOWN;
  while (vB > -4 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), raw = [];
  for (let y = yIn; y < corner[0] - 1.0; y += (corner[0] - 1.0 - yIn) / 10) raw.push([y, floor(y), 0]);
  raw.push([corner[0], corner[1], 0.4]);
  const top = [];
  arcSV(sO - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, top);
  topIn(sO - ROLL_TOP, top);
  for (const p of top) raw.push([p[0], p[1], 0]);
  const shoulder = roundPoly(raw, 0, 8);

  return {
    tab: { poly: tab, ends: [{ e: pt(sT, 0), d: dir(sT) }] },
    shoulder: { poly: shoulder, ends: [{ e: pt(sO, 0), d: dir(sO) }] },
    pin: pt(0, 0),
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
  add(bar(prof.tab.poly, shT, () => -xc, () => xc, { capGrey: 0.5 }));
  add(bar(prof.shoulder.poly, shS, () => -xo, () => -xc, { caps: [true, false] }));
  add(bar(prof.shoulder.poly, shS, () => xc, () => xo, { caps: [false, true] }));
  return { brushed: merge(brushed), polished: merge(polished) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------------------------------------------------

/** Side profiles of link k's bars in its own frame, with the end gaps taken off: { outer, centre }. */
function linkProfiles() {
  const b = barsOf(0);
  return {
    outer: barProfile(b.outer[0] + GAP / 2, b.outer[1] - GAP / 2),
    centre: barProfile(b.centre[0] + GAP / 2, b.centre[1] - GAP / 2),
  };
}

/**
 * Geometry of link k in its own frame. headSide is the flank (-1 or +1) that shows the slotted head in this frame.
 * `tongues` are the dark fillers that go with this link: [{ poly, row }].
 */
function linkGeometry(k, prof, tongues, headSide = -1) {
  const s0 = k * P;
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const brushed = [], polished = [], dark = [], surface = {};
  const ends = (poly) => {
    let lo = Infinity, hi = -Infinity;
    for (const p of poly) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    return [{ e: [lo, 0], d: [-1, 0] }, { e: [hi, 0], d: [1, 0] }];
  };
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer;
    const e = ends(poly), shade = poly.map(p => valleyShade(p, e));
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open: i === 0 ? -1 : i === 2 ? 1 : 0 });
    brushed.push(...g.brushed); polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }
  // Screw k: its slotted head on one flank, its plain end on the other, and a dark disc in each hairline it crosses.
  const r0 = at(0);
  const head = screwHead((0.35 + 1.9 * k) % Math.PI), stub = screwStub();
  polished.push(onFlank(head.steel, headSide, surface[headSide]), onFlank(stub.steel, -headSide, surface[-headSide]));
  dark.push(onFlank(head.dark, headSide, surface[headSide]), onFlank(stub.dark, -headSide, surface[-headSide]));
  // With the disc goes a strip along the screw line, for the stretch where this link's outer bars lie beside the
  // centre bar before: it stays inside both bars however the joint is bent (checked to 31 degrees).
  const strip = [[-2, -0.3], [2, -0.3], [2, 0.3], [-2, 0.3]];
  const disc = (x) => merge([flat(washer(x), 0.06), prism(strip, x - 0.012, x + 0.012, 0.06)]);
  dark.push(disc((r0[0].x1 + r0[1].x0) / 2), disc((r0[1].x1 + r0[2].x0) / 2));
  // A web inside the link where its three bars lie side by side: it shuts the two hairlines between them.
  const web = [[P / 4 + 0.8, -1.0], [3 * P / 4 - 0.8, -1.0], [3 * P / 4 - 0.8, 0.95], [P / 4 + 0.8, 0.95]];
  const rm = at(P / 2);
  dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4, 0.06), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4, 0.06));
  for (const t of tongues) {
    const r = rowsAt(bandWidth(s0 + t.poly[0][0]))[t.row];
    // kept a little in from the bracelet's own edge, behind the flank's eased rim
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? 0.35 : 0.25), r.x1 - (t.row === 2 ? 0.35 : 0.25), 0.06));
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
 * k - 1 against link k), the smallest distance between the two at the solved angle, and the tongue that shuts the slit.
 * Everything is worked in the frame of the piece nearer the case. Returns { joints, byLink, endTongues }.
 */
function solveJoints(L, prof, end) {
  const N = L.pins.length - 1;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const near = polyClear(A, Bp);
    const t = near.d > 1e-6 ? tongue(A, Bp, near) : null;
    joints.push({ joint: k, row: row === 1 ? 'centre' : 'outer', turnDeg: +((k === 0 ? L.heading[0] - Math.atan2(end.dir0[1], end.dir0[0]) : L.heading[k] - L.heading[k - 1]) / DEG).toFixed(1), clearance: +near.d.toFixed(3), shut: !!(t && t.hidden) });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  if (N < 1) return { joints, byLink, endTongues };
  // the end link against link 0, in the watch's (y, z)
  pair(end.shoulder, place(prof.outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(prof.centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  // link k - 1 against link k, in link k - 1's frame, where screw k is at (P, 0)
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const before = [];
    pair(prof.outer, place(prof.outer, [P, 0], turn), k, 0, before);
    pair(prof.centre, place(prof.centre, [P, 0], turn), k, 1, before);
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
  const prof = linkProfiles();
  const endProf = endLinkProfiles();
  const d0 = endProf.tab.ends[0].d;
  const J = solveJoints(L, prof, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly, dir0: d0 });

  // --- checks of this file's own shapes ---
  const tight = J.joints.reduce((a, j) => (j.clearance < a.clearance ? j : a), { clearance: Infinity });
  for (const j of J.joints) {
    if (j.clearance < CLEAR_MIN) warn.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  if (Math.hypot(endProf.pin[0] - L.pins[0][0], endProf.pin[1] - L.pins[0][1]) > 0.002) warn.push('the end link does not hold screw 0 where the loop starts');
  // the shoulders lie between the lugs: nowhere below them, and the top a steady topGap under the lug tops
  let hang = 0, hangTab = 0, topMin = Infinity, topMax = -Infinity;
  for (const [y, z] of endProf.shoulder.poly) hang = Math.max(hang, lugUnder(y) - z);
  for (const [y, z] of endProf.tab.poly) if (y < D.lugTipY) hangTab = Math.max(hangTab, lugUnder(y) - z);
  for (let y = END_IN; y <= 19.5; y += 0.1) { const t = underLugTop(y, B.topGap); const dz = lugTop(t[0]) - t[1]; topMin = Math.min(topMin, dz); topMax = Math.max(topMax, dz); }
  // the tab under screw 0 against link 0's own outer bars beside it, between the lug tips
  let hangLink = 0;
  for (const [y, z] of place(prof.outer, L.pins[0], L.heading[0])) if (y < D.lugTipY) hangLink = Math.max(hangLink, lugUnder(y) - z);
  // A link 3.2 thick that leaves the lug at 42 degrees stands 4.3 tall under its screw, where the lug tip is 3.4: it
  // has to show below the lug there, as the real one does in the side photographs. HANG_MAX is how much is allowed;
  // the figures are in report.bracelet (endLinkTabBelowLugs, link0BelowLugs) and in NOTES.md.
  if (hangTab > HANG_MAX) warn.push(`the end link's centre tab hangs ${hangTab.toFixed(2)} below the lugs under screw 0, more than ${HANG_MAX} (link 0's outer bars hang ${hangLink.toFixed(2)} there)`);
  if (hangTab > hangLink + 0.05) warn.push('the end link\'s centre tab hangs lower than link 0 beside it');
  if (hang > 1e-6) warn.push(`the end link's shoulders hang ${hang.toFixed(3)} below the lugs`);
  if (topMin < 0.02) warn.push('the end link reaches the lug tops');
  // link 0's outer bars start between the lug tips: how far their highest point stands above the lug top beside it
  let proud = -Infinity;
  for (const [y, z] of place(prof.outer, L.pins[0], L.heading[0])) if (y < D.lugTipY) proud = Math.max(proud, z - lugTop(y));

  const geos = [];
  for (let k = 0; k < N; k++) geos.push(linkGeometry(k, prof, J.byLink[k]));
  const end = endLinkGeometry(endProf);
  const rows0 = rowsAt(B.widthLug);
  const endDark = [prism([[END_IN + 0.5, 0.6], [17.2, 0.6], [17.2, 3.4], [END_IN + 0.5, 3.4]], -1, 1, 0.06)];   // nothing shows of this: it keeps the mesh from being empty
  for (const t of J.endTongues) {
    const r = rows0[t.row];
    if (t.row === 1) endDark.push(prism(t.poly, r.x0 + 0.25, r.x1 - 0.25, 0.06));
    else for (const sg of [-1, 1]) { const a = sg < 0 ? rows0[0] : rows0[2]; endDark.push(prism(t.poly, a.x0 + (sg < 0 ? 0.35 : 0.25), a.x1 - (sg > 0 ? 0.35 : 0.25), 0.06)); }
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
