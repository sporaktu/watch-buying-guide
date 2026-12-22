// The Oyster bracelet of the Oyster Perpetual 41: five links and an end link in each half. The loop is band.js's
// (solveBand); the clasp, from pin N of one half to pin N of the other, is clasp.js's and takes the place of link N.
//
// A link is one rigid piece of three bars hinged on one screw (kit/knuckle.js): the outer bars end in a round about
// the link's own screw k and stop crisp short of the next link's round; the centre bar starts crisp past the round
// before it and ends in a round about screw k + 1. Top and underside are single curves tangent to both rounds, so the
// row of rigid links reads as one smooth sheet, with the rows' seams laid like bricks.
// TRICK, stated: the loop turns 10 to 33 degrees at a screw and each link's top is made for its own two joints
// (FOLLOW = 1); real links are all alike.
// All links are baked into place and merged by finish: three meshes (brushed, polished, joint shadow). The 6 o'clock
// half is the 12 o'clock half's plan turned half a turn about Z (a rotation, never a mirror, so no winding flips).
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, roundPoly } from '../../kit/geo.js';
import { OYSTER, linkSizes, piece, sideHair, sideBright } from '../../kit/link.js';
import { checkBand, knuckleLink, linkBends, placeLink } from '../../kit/knuckle.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';
import { tentSteel } from './tent.js';

// NOT IN DIMS: the links' sides are satin-polished and mirror the even pale room of tent.js, so no rim of a link
// draws a bright line.
const FLANK_ROUGHNESS = 0.3;

export const BRACELET = BAND;

const B = BAND;
const P = B.pitch, R = B.thicknessUp, GAP = B.endGap;
const SZ = linkSizes(OYSTER, { length: P, thickness: B.thicknessUp + B.thicknessDown, width: (B.widthLug - B.rowCentre) / 2 });
const FOLLOW = 1;

// NOT IN DIMS: the hairline between two rows. band.js writes rowGap 0.12; the brief asks for 0.07. Only the inner
// edges of the three bars move (the outer edges and the rows' centre lines stay).
const ROWS = { ...B, rowGap: 0.07 };
const rows = (w) => rowsAt(w, ROWS);

// NOT IN DIMS: the curve across each top, the radius where it meets the side, and how round a bar's crisp end is
// (both ends of the dealer's side picture read as rounds).
const CROWN_OUTER = [0.03, 0.22];             // an outer bar's top falls this far to the hairline and to the flank
const CROWN_CENTRE = 0.13;
const EDGE_R = 0.34, FLANK_DOME = 0;
const LIP_TOP = 0.37 * (B.thicknessUp + B.thicknessDown), LIP_UNDER = 0.44 * (B.thicknessUp + B.thicknessDown);
const RIM = EDGE_R + 0.15;                  // a dark filler stops this far inside the bracelet's edge
// NOT IN DIMS: screw heads, read off the clasp picture (the head fills a little over half of the link's flank).
const HEAD_R = 0.85;
// The paint of the joint fillers. Near black they read as notches that break the run into separate links; on the
// dealer's side picture the joints are only a fine grey line.
const JOINT_GREY = 0.6;
const SLOT_HALF = 0.14;
const PROUD = 0.02;
const REMOVABLE = 3;                         // links next to the clasp that show screws
const WASHER_R = 1.15;                       // dark disc about each screw in the hairline between two rows
// NOT IN DIMS: the end link runs in to |y| = END_IN, under the rim of the mid-case (outside the rehaut and crystal
// bore, its top below caseTop), so the case covers its inner end.
const END_IN = 17.6;
const END_FLOOR = 0.14;                      // its underside sits this far above the lugs' undersides
const END_SIDE = 0.03;                       // it runs this far into each lug's inner face

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** A geometry from flat triangles (three [x, y, z] corners each) with the attributes piece()'s have. */
function flat(tris, grey = 1) {
  const n = tris.length, pos = new Float32Array(n * 3);
  tris.forEach((p, i) => pos.set(p, 3 * i));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** Grey of a profile point: 1 in the open, darker down in the valley at a bar end. ends: [{ e, d }]. */
function valleyShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1];
    const h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);
    if (a < -0.8 || a > 0.3) continue;
    v = Math.min(v, 1 - smooth((a + 0.8) / 0.65) * 0.65 * (1 - smooth((h - 0.35) / 0.95)));
  }
  return v;
}

/**
 * One bar: a profile swept across x0(y)..x1(y). open (-1 or +1) is the side that is the bracelet's own edge: a
 * polished radius and domed flank; the other faces a hairline. surface(y, z) is the open flank's x.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = open ? 0.6 : 0.85, caps = [true, true], uRef = null } = {}) {
  const bright = sideBright(EDGE_R, FLANK_DOME, { n: 5, rings: 3 }), hair = sideHair(SZ.hair);
  let crown = open ? CROWN_OUTER : CROWN_CENTRE;
  if (open < 0) crown = [crown[1], crown[0]];
  const g = piece(poly, shade, x0, x1, { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown, nTop: open ? 3 : 4, hairGrey: capGrey, uRef });
  const surface = open ? (y, z) => (open < 0 ? x0(y) : x1(y)) + open * g.faceAt(open, y, z) : null;
  // The kit shades an open side's face a step under its edge radius, which draws a ring inside every link. The dealer's
  // side picture has each link's flank one even pale shade, so paint the open side evenly.
  if (open) g.polished[open < 0 ? 0 : 1].getAttribute('color').array.fill(1);
  return { brushed: g.skin, polished: g.polished.filter((_, i) => caps[i]), surface };
}

/** A closed polygon of [y, z] pushed from xa to xb, flat faces: the dark fillers. */
function prism(poly, xa, xb, grey = JOINT_GREY) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly;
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

/** A screw's slotted head on the plane x = 0 facing +X: { steel, dark } (the slot's floor and the counterbore). */
function screwHead(turn, segs = 32) {
  const steel = [], dark = [];
  const r1 = HEAD_R - 0.09, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
  const a0 = Math.asin(SLOT_HALF / r1);
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= segs / 2; i++) { const a = a0 + (Math.PI - 2 * a0) * i / (segs / 2); pts.push([r1 * Math.cos(a), sg * r1 * Math.sin(a)]); }
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], m = at(0, sg * SLOT_HALF, PROUD);
      if (sg > 0) steel.push(m, at(p[0], p[1], PROUD), at(q[0], q[1], PROUD));
      else steel.push(m, at(q[0], q[1], PROUD), at(p[0], p[1], PROUD));
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const ring = (ra, xa, rb, xb, list) => {
      const p = (r, t, x) => at(r * Math.cos(t), r * Math.sin(t), x);
      list.push(p(ra, a, xa), p(ra, b, xa), p(rb, b, xb), p(ra, a, xa), p(rb, b, xb), p(rb, a, xb));
    };
    ring(HEAD_R, 0.004, r1, PROUD, steel);
    ring(HEAD_R + 0.09, 0.008, HEAD_R, 0.008, dark);
  }
  const f = 0.009, L = r1 * Math.cos(a0);
  dark.push(at(-L, -SLOT_HALF, f), at(L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, SLOT_HALF, f));
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** Lay a part that faces +X at x = 0 onto a flank at the screw's axis c = [y, z]. */
function onFlank(g, side, surface, c) {
  const slope = (surface(c[0] + 0.3, c[1]) - surface(c[0] - 0.3, c[1])) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(c[0], c[1]), c[0], c[1]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Side-plane geometry for the joints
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

/** Smallest distance between two closed polygons, 0 if they overlap, with the two closest points. */
function polyClear(A, Bp) {
  let best = [Infinity, null, null];
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < Bp.length; j++) {
      const r = segDist(A[i], A[(i + 1) % A.length], Bp[j], Bp[(j + 1) % Bp.length]);
      if (r[0] < best[0]) best = r;
    }
  }
  const overlap = A.some((p) => inside(p, Bp)) || Bp.some((p) => inside(p, A));
  return { d: overlap ? 0 : best[0], a: best[1], b: best[2] };
}

const place = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

/** A thin dark tongue across the slit between two bar ends, both its ends buried in the steel (hidden). */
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
 * Side profiles of the end link in the watch's (y, z), 12 o'clock half, laid out along the "screw line" topGap + R
 * under the lug tops (s along it from screw 0, + outward; v height above it), so its top (v = R) keeps the lug's line.
 *   tab      - the centre: ends in a round of the link's radius about screw 0, like link 0's outer bars beside it
 *   shoulder - the two outer parts: stop crisp a gap short of link 0's rounds
 */
function endLinkProfiles() {
  const depth = B.topGap + R;
  const ys = [], ss = [];
  let prev = null, acc = 0;
  for (let y = END_IN - 0.4; y <= B.pinBaseY + 3; y += 0.02) {
    const q = underLugTop(y, depth);
    if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    ys.push(y); ss.push(acc); prev = q;
  }
  const sPin = interp(ys, ss, B.pinBaseY);
  const pt = (s, v) => underLugTop(interp(ss, ys, s + sPin), depth - v);
  const dir = (s) => { const a = pt(s - 0.02, 0), b = pt(s + 0.02, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const q = Math.PI / 2, nArc = 24;
  const topIn = (sFrom, out) => { const n = Math.ceil((sFrom - sIn) / 0.25); for (let i = 1; i <= n; i++) out.push(pt(sFrom + (sIn - sFrom) * i / n, R)); };
  const yIn = pt(sIn, R)[0];

  // the centre tab: underside from the floor between the lugs out to the round under screw 0
  const pin = pt(0, 0), d0 = dir(0), a0 = Math.atan2(d0[1], d0[0]);
  const from = [yIn, floor(yIn)], to = pt(-0.9, -B.thicknessDown);
  const tab = [];
  for (let i = 0; i < 8; i++) tab.push([from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8]);
  for (let i = 0; i < 3; i++) tab.push(pt(-0.9 * (1 - i / 3), -B.thicknessDown));
  for (let i = 0; i <= nArc; i++) { const a = a0 - q + Math.PI * i / nArc; tab.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  topIn(0, tab);

  // an outer shoulder: its end face runs from the top corner straight down to the flat underside
  const sO = -(R + GAP);
  let vB = -B.thicknessDown;
  while (vB > -5 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), raw = [];
  for (let i = 0; i < 10; i++) { const y = yIn + (corner[0] - 0.8 - yIn) * i / 10; raw.push([y, floor(y), 0]); }
  raw.push([corner[0], corner[1], 0.4]);
  for (let i = 0; i <= 8; i++) { const a = q * i / 8, p = pt(sO - LIP_TOP + LIP_TOP * Math.cos(a), R - LIP_TOP + LIP_TOP * Math.sin(a)); raw.push([p[0], p[1], 0]); }
  const top = [];
  topIn(sO - LIP_TOP, top);
  for (const p of top) raw.push([p[0], p[1], 0]);

  // a dark web behind the two row hairlines, so no light shows down them
  const web = [], sWeb = -0.95, nWeb = 6;
  for (let i = 0; i < nWeb; i++) {
    const a = sIn + (sWeb - sIn) * i / nWeb, b = sIn + (sWeb - sIn) * (i + 1) / nWeb;
    // above the centre tab's underside, which is a chord over the floor: below it the web showed as two grey squares
    const chord = (y) => from[1] + (to[1] - from[1]) * (y - from[0]) / (to[0] - from[0]);
    const low = (t) => { const y = pt(t, 0)[0]; return [y, Math.max(floor(y) + 0.4, chord(y) + 0.25)]; };
    web.push([low(a), low(b), pt(b, R - 0.45), pt(a, R - 0.45)]);
  }

  return {
    web,
    tab: { poly: tab, ends: [{ e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 }], uRef: [...pt(0, R), 0] },
    shoulder: { poly: roundPoly(raw, 0, 8), ends: [{ e: pt(sO, 0), d: dir(sO) }], uRef: [...pt(sO - LIP_TOP, R), sO - LIP_TOP] },
    pin,
  };
}

function endLinkGeometry(prof) {
  const xc = rows(B.widthLug)[1].x1, xo = D.lugGap / 2 + END_SIDE, g2 = ROWS.rowGap;
  const brushed = [], polished = [];
  const add = (g) => { brushed.push(...g.brushed); polished.push(...g.polished); };
  const shT = prof.tab.poly.map((p) => valleyShade(p, prof.tab.ends));
  const shS = prof.shoulder.poly.map((p) => valleyShade(p, prof.shoulder.ends));
  add(bar(prof.tab.poly, shT, () => -xc, () => xc, { uRef: prof.tab.uRef }));
  add(bar(prof.shoulder.poly, shS, () => -xo, () => -xc - g2, { uRef: prof.shoulder.uRef }));
  add(bar(prof.shoulder.poly, shS, () => xc + g2, () => xo, { uRef: prof.shoulder.uRef }));
  return { brushed, polished };
}

// ---------------------------------------------------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------------------------------------------------

/** One side profile per link in its own frame (screw at the origin, +y towards the next screw, +z outward). */
function linkProfiles(L, turn0) {
  const eO = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }];
  const eC = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
  return linkBends(L, turn0, { follow: FOLLOW }).map((b) => {
    const q = knuckleLink({ pitch: P, r: R, gap: GAP, ...b, lipTop: LIP_TOP, lipUnder: LIP_UNDER, step: 0.55, nArc: 18, nLip: 5 });
    return { ...q, shadeOuter: q.outer.map((p) => valleyShade(p, eO)), shadeCentre: q.centre.map((p) => valleyShade(p, eC)) };
  });
}

/** Both faces of a thin disc about the screw's axis, in the plane x. */
function washer(x, segs = 20) {
  const t = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const A = [WASHER_R * Math.cos(a), WASHER_R * Math.sin(a)], C = [WASHER_R * Math.cos(b), WASHER_R * Math.sin(b)];
    t.push([x + 0.012, 0, 0], [x + 0.012, ...A], [x + 0.012, ...C]);
    t.push([x - 0.012, 0, 0], [x - 0.012, ...C], [x - 0.012, ...A]);
  }
  return t;
}

/**
 * Geometry of link k in its own frame: { brushed, polished, dark } lists. headSide is the flank (-1 or +1 in this
 * frame) that shows the slotted head; screws false leaves the flanks plain.
 */
function linkGeometry(k, prof, tongues, { screws, headSide }) {
  const s0 = k * P;
  const at = (y) => rows(bandWidth(s0 + y));
  const brushed = [], polished = [], dark = [], surface = {};
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer, shade = i === 1 ? prof.shadeCentre : prof.shadeOuter;
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open: i === 0 ? -1 : i === 2 ? 1 : 0, uRef: [P / 2, prof.top(P / 2), s0 + P / 2] });
    brushed.push(...g.brushed); polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }
  const r0 = at(0), c = [0, 0];
  if (screws) {
    const head = screwHead((0.35 + 1.9 * k) % Math.PI);   // estimate: heads on the 9 o'clock flank only, the other plain
    polished.push(onFlank(head.steel, headSide, surface[headSide], c));
    dark.push(onFlank(head.dark, headSide, surface[headSide], c));
  }
  // the pin seen in the hairlines: a dark disc and a strip along the screw line, inside both rounds
  const strip = [[-1.1, -0.28], [1.1, -0.28], [1.1, 0.28], [-1.1, 0.28]];
  for (const x of [(r0[0].x1 + r0[1].x0) / 2, (r0[1].x1 + r0[2].x0) / 2]) dark.push(flat(washer(x), JOINT_GREY), prism(strip, x - 0.012, x + 0.012));
  // a web inside the link where its three bars lie side by side: it shuts the two hairlines, along the link's curve
  const rm = at(P / 2), w0 = 0.95, w1 = P - 0.95;
  for (let i = 0; i < 6; i++) {
    const a = w0 + (w1 - w0) * i / 6, b = w0 + (w1 - w0) * (i + 1) / 6;
    const web = [[a, prof.under(a) + 0.4], [b, prof.under(b) + 0.4], [b, prof.top(b) - 0.45], [a, prof.top(a) - 0.45]];
    dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4));
  }
  for (const t of tongues) {
    const r = rows(bandWidth(s0 + t.poly[0][0]))[t.row];
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? RIM : 0.25), r.x1 - (t.row === 2 ? RIM : 0.25)));
  }
  return { brushed, polished, dark };
}

/**
 * Every place two bars of one row face each other (end link against link 0, then link k - 1 against link k): the
 * clearance and the tongue that shuts the slit, worked in the frame of the piece nearer the case.
 */
function solveJoints(L, profs, end) {
  const N = L.pins.length - 1;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const clear = polyClear(A, Bp);
    const t = clear.d > 1e-6 ? tongue(A, Bp, clear) : null;
    joints.push({ joint: k, row: row === 1 ? 'centre' : 'outer', clearance: +clear.d.toFixed(3), shut: !!(t && t.hidden) });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  pair(end.shoulder, place(profs[0].outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(profs[0].centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const found = [];
    pair(profs[k - 1].outer, place(profs[k].outer, [P, 0], turn), k, 0, found);
    pair(profs[k - 1].centre, place(profs[k].centre, [P, 0], turn), k, 1, found);
    for (const t of found) { byLink[k - 1].push(t); if (t.row === 0) byLink[k - 1].push({ poly: t.poly, row: 2 }); }
  }
  return { joints, byLink, endTongues };
}

// ---------------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, report, soft }) {
  const { L, failures, summary } = solveBand();
  const warn = [];
  const N = L.pins.length - 1;   // links per half; pin N is the clasp's
  const endProf = endLinkProfiles();
  const d0 = endProf.tab.ends[0].d;
  const turn0 = L.heading[0] - Math.atan2(d0[1], d0[0]);
  const profs = linkProfiles(L, turn0);
  const J = solveJoints(L, profs, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly });

  for (const j of J.joints) {
    if (j.clearance < 0.1) warn.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under 0.1`);
    if (!j.shut) warn.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  if (Math.hypot(endProf.pin[0] - L.pins[0][0], endProf.pin[1] - L.pins[0][1]) > 0.002) warn.push('the end link does not hold screw 0 where the loop starts');
  const band = checkBand(L, {
    outer: [endProf.shoulder.poly, ...profs.map((q, k) => placeLink(L, k, q.outer))],
    centre: [endProf.tab.poly, ...profs.map((q, k) => placeLink(L, k, q.centre))],
    thickness: B.thicknessUp + B.thicknessDown, turn0, from: 0, to: N - 0.2,
  });
  warn.push(...band.failures);
  // the end link stays above the lugs' undersides between the lug tips and under their tops
  let hang = 0, proud = -Infinity;
  for (const poly of [endProf.tab.poly, endProf.shoulder.poly]) {
    for (const [y, z] of poly) {
      if (y > D.lugTipY) continue;
      hang = Math.max(hang, lugUnder(y) - z);
      proud = Math.max(proud, z - lugTop(y));
    }
  }
  if (hang > 0.02) warn.push(`the end link hangs ${hang.toFixed(2)} below the lugs`);
  if (proud > -0.02) warn.push(`the end link reaches the lug tops (${proud.toFixed(2)})`);

  // Bake every piece into place and merge by finish.
  const lists = { brushed: [], polished: [], dark: [] };
  const bake = (geo, m) => { for (const key of Object.keys(lists)) for (const g of geo[key] || []) lists[key].push(g.clone().applyMatrix4(m)); };
  const end = endLinkGeometry(endProf);
  const r0 = rows(B.widthLug);
  end.dark = endProf.web.flatMap((w) => [prism(w, r0[0].x1 - 0.4, r0[1].x0 + 0.4), prism(w, r0[1].x1 - 0.4, r0[2].x0 + 0.4)]);
  for (const t of J.endTongues) {
    for (const i of t.row === 1 ? [1] : [0, 2]) end.dark.push(prism(t.poly, r0[i].x0 + (i === 0 ? RIM : 0.25), r0[i].x1 - (i === 2 ? RIM : 0.25)));
  }
  for (let h = 0; h < 2; h++) {
    const turn = new THREE.Matrix4().makeRotationZ(h * Math.PI);
    bake(end, turn);
    for (let k = 0; k < N; k++) {
      // the slotted heads face 9 o'clock on both halves: the turned half's own -x is +x in the watch
      const geo = linkGeometry(k, profs[k], J.byLink[k], { screws: k >= N - REMOVABLE, headSide: h === 0 ? -1 : 1 });
      const m = turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, L.pins[k][0], L.pins[k][1])).multiply(new THREE.Matrix4().makeRotationX(L.heading[k]));
      bake(geo, m);
    }
  }

  // Shadow inside the joints: no light of its own, and it takes the grey painted on it.
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x7c8086, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  darkMat.envMapIntensity = 0.25;

  const group = new THREE.Group();
  group.name = 'bracelet';
  let triangles = 0;
  for (const [key, mat, name, cast] of [['brushed', M.brushedAO, 'bracelet tops and undersides', true], ['polished', tentSteel(M, 'braceletFlankSteel', soft, 1, M.polishedAO, FLANK_ROUGHNESS), 'bracelet flanks and screws', true], ['dark', darkMat, 'bracelet joint shadow', false]]) {
    const geo = merge(lists[key]);
    if (!geo) { warn.push(`the ${key} pieces did not merge`); continue; }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true;
    triangles += geo.index.count / 3;
    group.add(mesh);
  }

  if (report) {
    if (!Array.isArray(report.warnings)) report.warnings = [];
    Object.assign(summary, {
      triangles,
      band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch, seam: band.seam },
      barClearanceMin: Math.min(...J.joints.map((j) => j.clearance)),
      turn0Deg: +(turn0 * 180 / Math.PI).toFixed(1),
      endLinkRunsInTo: END_IN,
      endLinkBelowLugs: +hang.toFixed(3),
      endLinkUnderLugTop: +(-proud).toFixed(3),
      shapeWarnings: warn,
    });
    report.bracelet = summary;
    report.warnings.push(...failures.map((f) => `bracelet: ${f}`), ...warn.map((f) => `bracelet: ${f}`));
  }
  return { group, loop: L };
}
