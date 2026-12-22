// The mid-case with its four lugs and the two crown guards. The crown itself is in crown.js. Nothing here moves.
//
// The body is made of four quarters that share their rows of points, so surfaces that meet have no gaps:
//   wall    one tall polished flank from the lug's tip inward. On the left it runs on to 9 o'clock. On the right it
//           turns into the hollow that cuts off the outer end of a crown guard.
//   skins   the brushed lug top, which follows lugTop() and rolls over the lug's end, and the brushed underside
//   guard   a polished prism along Y with one cross-section (SECTION), cut by the hollow at one end and by the crown's
//           round pocket at the other
//   rims    a narrow polished round along every edge between them
// Between the lugs stands a flat wall, vertically brushed, over a polished lip; the one at 12 is engraved.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, merge, rng } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { buildCrown, surface, part } from './crown.js';
import { makeRoom, grey } from './finish.js';

const IN_X = D.lugGap / 2;

// NOT IN DIMS: the flank is not upright. D.flankX is its upper edge; lower down it stands further out, widest at z = BOW_Z.
// At 9 o'clock its lower edge is 21.29 from the centre on the photograph of the back (scale from the end links' cuts and
// the back's ring, tilt taken out), so 0.54 outside flankX(0). On the lugs: fitted to the front picture's outline from y 8
// to 22. That fit alone cannot part the lean from the camera's distance; at 700 mm it agrees with the back. Good to 0.1.
const LEAN_LUG = 0.47, LEAN_MID = 0.55, BOW_Z = 0;
// NOT IN DIMS: the hollow in plan, at the height of the case top: a cubic from the flank at y = foot to the guard's outer
// corner, fitted through seven points read off the front picture's edge line, all within 0.04.
const HOLLOW = { foot: 11.134, reach0: 2.644, reach1: 3.277, x: 23.0, y: 5.773, turn: 0.488 };
// NOT IN DIMS: a guard's cross-section [x, z]. A polished land from the brushed top (x 19.65) down to a crease, the crisp
// facet to a second crease, an outer face that is nearly flat and leans out to its widest line, and a curve back under.
// x from the front picture's edges; heights from swe-3-4-left, whose camera was solved from the bezel's twelve triangles
// (within 2 pixels) and whose lines were then met with the crown's round pocket. Good to about 0.25.
const SECTION = { x0: 19.65, crease: [21.37, 5.42], facet: [22.25, 4.25], foot: 1.9, under: [21.3, 0] };
// NOT IN DIMS: the pocket for the crown is a round bore about the crown's axis with a slightly conical floor. The same radius
// comes out at four places along the guards' inner edges (4.07 to 4.26).
const BORE = { r: 4.15, floorX: 21.2, cone: 0.338, inner: 1.7 };

// Estimates, from the three-quarter photographs.
const RIM = 0.12, RIM_LUG = 0.17;        // the polished bevel along the flank's and the guards' edges; wider along the lug tops
const RIM_BORE = 0.06, RIM_IN = 0.06;    // at the crown's pocket, and at the lug's inner face
const NOSE = 2.2, NOSE_IN = 1.0;   // the top rolls over the lug's end within this length at the flank, and in a tighter turn beside the end link...
const NOSE_UNDER = 0.22;      // ...and meets the underside in a small round, which makes the lug's pointed tip
const NOSE_Z = D.lugTipUnder + 0.24;
const NOSE_ROWS = 22, FLANK_ROWS = 46, WALL_POINTS = 15, SKIN_POINTS = 7;
const SEAT_R = 20.5, SEAT_Z = D.caseTop - 0.01, SEAT_IN = 16;   // the ring the bezel sits on, inside the bezel's own edge
const TOP_IN_R = 20.3, UNDER_IN_R = D.backR - 0.2;
const WALL_FOOT = D.bezelZ0 - 4.8, LIP = 1.2;      // the wall between the lugs ends here, above its polished lip
const CORNER_Z = lugTop(D.wallY) - 0.15;           // beside the lugs the case top is sunk, so the end link's top covers it

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const norm = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const range = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0, i));
/** The v between a and b where f(v) = 0; f(a) and f(b) have opposite signs. */
function root(f, a, b) {
  const up = f(b) > f(a);
  for (let k = 0; k < 46; k++) { const m = (a + b) / 2; if ((f(m) > 0) === up) b = m; else a = m; }
  return (a + b) / 2;
}

// ---- the two skins of the lugs ----

const TIP_X = flankX(D.lugTipOuterY) + LEAN_LUG;
const END_SLOPE = (D.lugTipY - D.lugTipOuterY) / (TIP_X - IN_X);
/** The lug's end line in plan: slightly slanted, from the inner corner to the outer one. */
const endAt = (x) => D.lugTipY - END_SLOPE * (x - IN_X);

/** How much lower the brushed top lies at x than beside the end link. It fades out toward the crown guards, whose land is level. */
const fall = (x, y) => D.lugFall * clamp01((x - IN_X) / (flankX(y) - LEAN_LUG - IN_X)) * smooth01((y - 11) / 5);

/** Height and outward normal of the brushed top (dir 1) or underside (dir -1) at x, y > 0. */
function skin(x, y, dir) {
  const up = dir > 0, h = 1e-3, span = TIP_X - IN_X, q = clamp01((x - IN_X) / span), inside = q > 0 && q < 1;
  const len = up ? lerp(NOSE_IN, NOSE, q) : NOSE_UNDER, dLen = up && inside ? (NOSE - NOSE_IN) / span : 0;
  const f = up ? fall(x, y) : 0, base = up ? lugTop(y) - f : lugUnder(y);
  const cross = up ? -(fall(x + h, y) - fall(x - h, y)) / (2 * h) : 0;     // slope toward the flank
  const slope = up ? lugSlope(y) - (fall(x, y + h) - fall(x, y - h)) / (2 * h) : (lugUnder(y + h) - lugUnder(y - h)) / (2 * h);
  const past = y - endAt(x), w = Math.min(1, (past + len) / len);
  if (w <= 0) return { z: base, n: norm([-cross * dir, -slope * dir, dir]) };
  const H = Math.abs(base - NOSE_Z), u = Math.sqrt(Math.max(0, 1 - w * w)), gw = w / len, gu = u / H;
  return { z: NOSE_Z + dir * H * u, n: norm([gw * (END_SLOPE - past * dLen / len) - gu * u * cross * dir, gw - gu * u * slope * dir, dir * gu]) };
}

// ---- the wall: flank and hollow ----

const slopeAt = (y) => (flankX(y + 1e-3) - flankX(y - 1e-3)) / 2e-3;
const cubic = (() => {
  const { foot, reach0, reach1, x, y, turn } = HOLLOW, d = slopeAt(foot), l = Math.hypot(d, 1), x0 = flankX(foot);
  const P = [[x0, foot], [x0 - d / l * reach0, foot - reach0 / l], [x - Math.cos(turn) * reach1, y + Math.sin(turn) * reach1], [x, y]];
  return {
    at: (t) => { const s = 1 - t; return [0, 1].map(k => s * s * s * P[0][k] + 3 * s * s * t * P[1][k] + 3 * s * t * t * P[2][k] + t * t * t * P[3][k]); },
    d: (t) => { const s = 1 - t; return [0, 1].map(k => 3 * s * s * (P[1][k] - P[0][k]) + 6 * s * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k])); },
  };
})();
const U_END = HOLLOW.foot - 1;   // u below the foot runs along the hollow, one unit in all

/**
 * The wall at station u and height z, for y > 0. On the flank u is y at the upper edge; with hollow set, the stretch from
 * u = HOLLOW.foot down to U_END is the hollow.
 */
function wallPoint(u, z, hollow) {
  let x, y, dx, dy;
  if (hollow && u < HOLLOW.foot) { const t = HOLLOW.foot - u; [x, y] = cubic.at(t); [dx, dy] = cubic.d(t); }
  else { x = flankX(u); y = u; dx = -slopeAt(u); dy = -1; }
  const l = Math.hypot(dx, dy), out = lerp(LEAN_MID, LEAN_LUG, smooth01((y - 8) / 5)) * (1 - ((z - BOW_Z) / (D.caseTop - BOW_Z)) ** 2);
  return [x - dy / l * out, y + dx / l * out, z];
}
function wallFrame(u, z, hollow) {
  const h = 1e-3, sub = (a, b) => a.map((v, i) => (v - b[i]) / (2 * h));
  const du = sub(wallPoint(u + h, z, hollow), wallPoint(u - h, z, hollow)), dz = sub(wallPoint(u, z + h, hollow), wallPoint(u, z - h, hollow));
  let n = norm(cross(du, dz));
  if (n[0] < 0) n = n.map(v => -v);
  return { p: wallPoint(u, z, hollow), n, du, dz };
}
/** The wall's u and z nearest to a point p that lies on it or almost. */
function onWall(p, u, z, hollow) {
  for (let k = 0; k < 6; k++) {
    const f = wallFrame(u, z, hollow), d = p.map((v, i) => v - f.p[i]);
    u += dot(d, f.du) / dot(f.du, f.du); z += dot(d, f.dz) / dot(f.dz, f.dz);
  }
  return [u, z];
}

/** The round of radius r on the edge at R between two surfaces with normals n1 and n2: where it leaves each, and its centre. */
function round(R, n1, n2, r) {
  const k = r / (1 + dot(n1, n2)), c = R.map((v, i) => v - k * (n1[i] + n2[i]));
  return { c, r, n1, n2, p1: c.map((v, i) => v + r * n1[i]), p2: c.map((v, i) => v + r * n2[i]) };
}
/** The bevel over that edge: flat, so that it catches the light as one line, with a tight turn at each side. */
const rimStrip = (rims) => surface(rims.map(({ p1, p2, n1, n2 }) => {
  const m = norm(n1.map((v, i) => v + n2[i]));
  return [[0, n1], [0.16, m], [0.84, m], [1, n2]].map(([q, n]) => ({ p: mix(p1, p2, q), n }));
}));

// ---- the guard's cross-section ----

/** Stations { x, z, n } along the section, from the brushed top round the outer face to the underside. */
const section = (() => {
  const { x0, crease, facet, foot, under } = SECTION, gx = D.guardX, out = [];
  const bez = (a, b, c, d, t) => { const s = 1 - t; return [0, 1].map(k => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k]); };
  const landZ = (x) => lerp(D.caseTop, crease[1], (x - x0) / (crease[0] - x0));
  // the outer face bows a little: 67 degrees steep at its top, 79 at its foot
  const outer = (t) => bez(facet, [facet[0] + 0.32, facet[1] - 0.754], [gx - 0.16, foot + 0.823], [gx, foot], t);
  const lower = (t) => bez([gx, foot], [gx - 0.16, foot - 0.72], [under[0] + 0.75, 0.3], under, t);
  const runs = [
    [x0, 20.0, 20.5, 21.0, 21.1, BORE.floorX, 21.28, crease[0]].map(x => [x, landZ(x)]),
    range(7, t => mix(crease, facet, t)),
    range(17, t => outer(t)),
    range(13, t => lower(t)),
  ];
  // Each crease becomes a round about 0.05 wide, so the section is one line with a normal at every point.
  runs.forEach((run, r) => {
    const n = run.map((p, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]; });
    const trim = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [lerp(p[0], q[0], 0.03 / l), lerp(p[1], q[1], 0.03 / l)]; };
    const pts = run.slice();
    if (r > 0) pts[0] = trim(run[0], run[1]);
    if (r < 3) pts[pts.length - 1] = trim(run[run.length - 1], run[run.length - 2]);
    if (r > 0) { const a = out[out.length - 1], k = run[0]; out.push({ x: (a.x + pts[0][0] + 2 * k[0]) / 4, z: (a.z + pts[0][1] + 2 * k[1]) / 4, n: norm(a.n.map((v, i) => v + n[0][i])) }); }
    pts.forEach((p, i) => out.push({ x: p[0], z: p[1], n: n[i] }));
  });
  return out;
})();
const FACE_MID = section.findIndex(s => s.z < 3);   // above it a rim belongs to the top edge, below to the under edge

// ---- one quarter of the body ----

/** Everything of one quarter, for x > 0 and y > 0, as grids of { p, n, uv }. */
function quarter(guard) {
  const polished = [], tops = [], unders = [], inner = [], pocket = [];
  const y0 = D.lugTipOuterY - NOSE, yS = 18;
  // Each lug row leans with the slanted end; from y 18 inward the rows run square.
  const lean = (m) => clamp01((m - yS) / (y0 - yS));

  // Where wall and skin meet, for a row marked m by its y at the outer corner.
  const byRow = (m, dir) => {
    let x = flankX(m), y = m, u = m, z = 0;
    for (let k = 0; k < 24; k++) {
      y = m + (endAt(x) - D.lugTipOuterY) * lean(m);
      z = skin(x, y, dir).z;
      const w = wallPoint(u, z, guard);
      u += y - w[1]; x = w[0];
    }
    return { u, z, p: [x, y, z], n2: skin(x, y, dir).n, m };
  };
  const byStation = (u, dir) => {
    let z = dir > 0 ? D.caseTop : 0;
    for (let k = 0; k < 16; k++) { const w = wallPoint(u, z, guard); z = skin(w[0], w[1], dir).z; }
    const p = wallPoint(u, z, guard);
    return { u, z, p, n2: skin(p[0], p[1], dir).n, m: p[1] };
  };
  const byX = (x, z) => root(u => wallPoint(u, z, guard)[0] - x, U_END, HOLLOW.foot + 1);

  const rims = {};
  for (const dir of [1, -1]) {
    const len = dir > 0 ? NOSE : NOSE_UNDER, start = D.lugTipOuterY, list = [];
    for (let k = 0; k < NOSE_ROWS; k++) list.push(byRow(start - len + len * Math.cos((Math.PI / 2) * k / NOSE_ROWS), dir));
    const uEnd = guard ? byX(dir > 0 ? SECTION.x0 : SECTION.under[0], dir > 0 ? D.caseTop : 0) : 0;
    // From the nose inward: rows that still lean, then stations of the wall, closer together in the hollow
    const lastLean = byRow(yS, dir), nLean = 10;
    for (let k = 0; k < nLean; k++) list.push(byRow(lerp(start - len, yS, k / nLean), dir));
    const nFar = guard ? 12 : FLANK_ROWS - nLean - 1, uFar = guard ? HOLLOW.foot : 0;
    for (let k = 0; k < nFar; k++) list.push(byStation(lerp(lastLean.u, uFar, k / nFar), dir));
    if (guard) { const n = FLANK_ROWS - nLean - nFar; for (let k = 0; k < n; k++) list.push(byStation(lerp(uFar, uEnd, k / (n - 1)), dir)); }
    else list.push(byStation(0, dir));
    if (guard) {
      const st = dir > 0 ? section.slice(1, FACE_MID + 1) : section.slice(FACE_MID, -1).reverse();
      for (const s of st) { const u = byX(s.x, s.z); list.push({ u, z: s.z, p: wallPoint(u, s.z, true), n2: s.n, s }); }
    }
    rims[dir] = list.map((r) => {
      const f = wallFrame(r.u, r.z, guard), wide = dir < 0 ? 0 : smooth01((r.z - NOSE_Z) / 1.5) * (guard ? smooth01((r.u - HOLLOW.foot) / 3) : 1);
      const e = round(r.p, f.n, r.n2, lerp(RIM, RIM_LUG, wide));
      const [u, z] = onWall(e.p1, r.u, r.z, guard);
      return { ...r, ...e, u, z };
    });
    polished.push(rimStrip(rims[dir]));
  }

  // The wall between the two rims. The shorter list repeats its last point.
  const T = rims[1], B = rims[-1], nCol = Math.max(T.length, B.length);
  polished.push(surface(range(nCol, (_, i) => {
    const t = T[Math.min(i, T.length - 1)], b = B[Math.min(i, B.length - 1)];
    return range(WALL_POINTS, (q, j) => {
      if (j === 0) return { p: b.p1, n: b.n1 };
      if (j === WALL_POINTS - 1) return { p: t.p1, n: t.n1 };
      const f = wallFrame(lerp(b.u, t.u, q), lerp(b.z, t.z, q), guard);
      return { p: f.p, n: f.n };
    });
  })));

  // ---- guard, and the pocket's wall ----
  let topEdge = [], underEdge = [];   // the points along x = 19.65 and x = 21.3 where the guard meets the brushed skins
  if (guard) {
    const boreY = (z) => Math.sqrt(Math.max(0, BORE.r ** 2 - (z - D.crownZ) ** 2));
    const kTop = section.findIndex(s => s.x >= BORE.floorX - 1e-6), last = section.length - 1, corner = boreY(section[kTop].z);
    const hollowRim = section.map((s, k) => (k === 0 ? T[NOSE_ROWS + FLANK_ROWS - 1] : k === last ? B[NOSE_ROWS + FLANK_ROWS - 1] : k <= FACE_MID ? T[NOSE_ROWS + FLANK_ROWS + k - 1] : B[NOSE_ROWS + FLANK_ROWS + last - 1 - k]));
    let along = 0;
    const dist = section.map((s, k) => (along += k ? Math.hypot(s.x - section[k - 1].x, s.z - section[k - 1].z) : 0));
    const boreRim = section.map((s, k) => {
      const y = k <= kTop ? corner : boreY(s.z), R = [s.x, y, s.z];
      if (k <= kTop) return { p2: R, n2: s.n };
      const r = RIM_BORE * smooth01((dist[k] - dist[kTop]) / 0.3) * smooth01((dist[last] - dist[k]) / 0.3);
      return { ...round(R, [0, -y / BORE.r, -(s.z - D.crownZ) / BORE.r], s.n, Math.max(1e-5, r)), s };
    });
    const grid = section.map((s, k) => range(9, (q) => ({ p: mix(boreRim[k].p2, hollowRim[k].p2, q), n: s.n })));
    polished.push(surface(grid));
    topEdge = grid[0].slice().reverse(); underEdge = grid[last].slice().reverse();
    polished.push(rimStrip(boreRim.slice(kTop + 1)));

    // the pocket: its wall, darker toward the floor, and its floor
    const wallK = boreRim.slice(kTop + 1), dark = (x) => 0.16 + 0.84 * smooth01((x - BORE.floorX) / 1.7);
    pocket.push(surface(wallK.map(e => range(7, (q) => {
      const x = lerp(BORE.floorX, e.p1[0], q);
      return { p: [x, e.p1[1], e.p1[2]], n: e.n1, c: dark(x) };
    }))));
    const floorX = (r) => BORE.floorX - BORE.cone * (BORE.r - r);
    const facetZ = (x) => lerp(D.caseTop, SECTION.crease[1], (x - SECTION.x0) / (SECTION.crease[0] - SECTION.x0));
    const reach = (phi) => {
      const s = Math.sin(phi);
      const over = s > 0 ? root(r => D.crownZ + r * s - facetZ(floorX(r)), 1, 9) : s < 0 ? D.crownZ / -s : 9;
      return Math.min(BORE.r, over);
    };
    const phis = wallK.map(e => Math.atan2(e.p1[2] - D.crownZ, e.p1[1])), a1 = phis[0], a0 = phis[phis.length - 1];
    const all = [...range(12, t => lerp(Math.PI / 2, a1, t)).slice(0, -1), ...phis, ...range(12, t => lerp(a0, -Math.PI / 2, t)).slice(1)];
    const floorAt = (phi, r) => [floorX(r), r * Math.cos(phi), D.crownZ + r * Math.sin(phi)];
    pocket.push(surface(all.map(phi => range(3, (q) => ({ p: floorAt(phi, lerp(BORE.inner, reach(phi), q)), n: norm([1, -BORE.cone * Math.cos(phi), -BORE.cone * Math.sin(phi)]), c: 0.16 })))));
    // the case top and the underside between the guards, out to the pocket's edge
    const strip = (from, to, R, n) => surface(range(12, (t) => {
      const phi = lerp(from, to, t), e = floorAt(phi, reach(phi)), xi = Math.sqrt(R * R - e[1] * e[1]);
      return range(5, (q) => { const x = lerp(xi, e[0], q); return { p: [x, e[1], n[2] > 0 ? facetZ(x) : 0], n, uv: [e[1] / BRUSH_TILE, x / BRUSH_TILE] }; });
    }));
    polished.push(strip(Math.PI / 2, a1, TOP_IN_R, section[1].n));
    unders.push(strip(-Math.PI / 2, a0, UNDER_IN_R, [0, 0, -1]));
  }

  // ---- the brushed skins, and the lug's inner face ----
  const edgeIn = {};
  for (const [dir, R, out, edge] of [[1, TOP_IN_R, tops, topEdge], [-1, UNDER_IN_R, unders, underEdge]]) {
    let along = 0, lastP = null;
    const from = rims[dir].filter(r => !r.s).map(r => ({ p: r.p2, n: r.n2, lean: lean(r.m) }));
    for (const v of edge) if (dir < 0 || v.p[1] > 4.6) from.push({ p: v.p, n: [0, 0, dir], lean: 0 });
    const grid = from.map((e) => {
      const a = e.p[1], xi = Math.max(IN_X + RIM_IN, Math.sqrt(Math.max(0, R * R - a * a)));
      if (lastP) along += Math.hypot(e.p[1] - lastP[1], e.p[2] - lastP[2]);
      lastP = e.p;
      return range(SKIN_POINTS, (q, j) => {
        const uv = (x) => [along / BRUSH_TILE, x / BRUSH_TILE];
        if (j === SKIN_POINTS - 1) return { p: e.p, n: e.n, uv: uv(e.p[0]) };
        const x = lerp(xi, e.p[0], q), y = a + (endAt(x) - endAt(e.p[0])) * e.lean, k = skin(x, y, dir);
        return { p: [x, y, k.z], n: k.n, uv: uv(x) };
      });
    });
    out.push(surface(grid));
    edgeIn[dir] = grid.map(g => g[0]).filter(v => v.p[1] > 15.3);
  }
  const nIn = [-1, 0, 0], mid = {};
  for (const dir of [1, -1]) {
    const rs = edgeIn[dir].map(({ p, n }) => ({ p1: p.map((v, i) => v - RIM_IN * (n[i] + (i ? 0 : 1))), p2: p, n1: nIn, n2: n }));
    polished.push(rimStrip(rs));
    mid[dir] = rs.map(r => r.p1);
  }
  // both edges have the same rows along the nose; further in, the longer one repeats its last point
  const nRow = Math.max(mid[1].length, mid[-1].length);
  inner.push(surface(range(nRow, (_, i) => {
    const t = mid[1][Math.min(i, mid[1].length - 1)], b = mid[-1][Math.min(i, mid[-1].length - 1)];
    return range(9, (q) => { const p = mix(b, t, q); return { p, n: nIn, uv: [p[1] / BRUSH_TILE, p[2] / BRUSH_TILE] }; });
  })));
  return { polished, tops, unders, inner, pocket, rims };
}

/** A quarter's geometry in its own corner of the watch. */
function placed(g, sx, sy) {
  const out = g.clone();
  for (const key of ['position', 'normal']) { const a = out.attributes[key]; for (let i = 0; i < a.count; i++) { a.setX(i, a.getX(i) * sx); a.setY(i, a.getY(i) * sy); } }
  if (sx * sy < 0) { const a = out.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
  return out;
}

// ---- between the lugs ----

/** The flat wall at 12 and at 6 with its lip, the case top beside the lugs, the floor under it, and the bezel's seat. */
function between() {
  const walls = [], polished = [], tops = [], unders = [], half = IN_X + RIM_IN, engraved = [];
  const xSeat = Math.sqrt(SEAT_R ** 2 - D.wallY ** 2);
  const zu = 0, uvUp = (p) => [p[2] / BRUSH_TILE, p[0] / BRUSH_TILE], uvLong = (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE];
  for (const sy of [1, -1]) {
    const n = [0, sy, 0], y = sy * D.wallY;
    // 12's wall carries the engraving: mapped from corner to corner as read from outside
    const uv = sy > 0 ? (p) => [(half - p[0]) / (2 * half), (p[2] - WALL_FOOT) / (SEAT_Z - WALL_FOOT)] : uvUp;
    const pane = (xa, xb, z1) => surface(range(3, t => range(2, (q) => { const p = [lerp(xa, xb, t), y, lerp(WALL_FOOT, z1, q)]; return { p, n, uv: uv(p) }; })));
    (sy > 0 ? engraved : walls).push(pane(-xSeat, xSeat, SEAT_Z), pane(-half, -xSeat, CORNER_Z), pane(xSeat, half, CORNER_Z));
    // the lip under it: a fine step in, then a soft bulge that turns under
    const lip = [[-0.1, WALL_FOOT, 0], [-0.1, WALL_FOOT - 0.02, 0.35], ...range(9, (t) => { const a = lerp(0.35, 1.2, t); return [-0.62 + 0.6 * Math.cos((a - 0.6) * 0.9), lerp(WALL_FOOT - 0.06, WALL_FOOT - LIP + 0.12, t), (a - 0.6) * -0.9]; }), [-0.2, zu, -1.2], [-0.32, zu, -Math.PI / 2]];
    const lipN = lip.map(l => [0, sy * Math.cos(l[2]), Math.sin(l[2])]);
    polished.push(surface(range(2, t => lip.map(([d, z], i) => ({ p: [lerp(-half, half, t), sy * (D.wallY + d), z], n: lipN[i] })))));
    polished.push(surface(range(2, t => [0, -0.1].map(d => ({ p: [lerp(-half, half, t), sy * (D.wallY + d), WALL_FOOT], n: [0, 0, -1] })))));
    unders.push(surface(range(25, (t) => {
      const x = lerp(-half, half, t), yi = Math.sqrt(UNDER_IN_R ** 2 - x * x);
      return range(3, (q) => { const p = [x, sy * lerp(yi, D.wallY - 0.32, q), zu]; return { p, n: [0, 0, -1], uv: uvLong(p) }; });
    })));
    // the corners beside the lugs, outside the seat
    for (const s of [1, -1]) {
      tops.push(surface(range(9, (t) => {
        const x = lerp(xSeat, half, t), yi = Math.sqrt(Math.max(0, SEAT_R ** 2 - x * x)) - 0.05;
        return range(4, (q) => { const v = lerp(yi, D.wallY, q), k = skin(IN_X, v, 1), p = [s * x, sy * v, k.z - 0.15]; return { p, n: [0, k.n[1] * sy, k.n[2]], uv: uvLong(p) }; });
      })));
    }
  }
  // the seat: its upright side wherever it stands clear of the flat walls, and its top
  const aWall = Math.asin(D.wallY / SEAT_R);
  for (const s of [1, -1]) {
    polished.push(surface(range(61, (t) => {
      const a = lerp(-aWall, aWall, t), c = s * Math.cos(a), d = Math.sin(a);
      return [3.6, SEAT_Z].map(z => ({ p: [c * SEAT_R, d * SEAT_R, z], n: [c, d, 0] }));
    })));
  }
  const spans = [-aWall, aWall, Math.PI - aWall, Math.PI + aWall, TAU - aWall];
  const angles = spans.slice(0, -1).flatMap((a, k) => range(k % 2 ? 13 : 49, t => lerp(a, spans[k + 1], t)).slice(0, -1)).concat(spans[4]);
  polished.push(surface(angles.map((a) => {
    const r = Math.min(SEAT_R, D.wallY / Math.max(1e-6, Math.abs(Math.sin(a))));
    return [SEAT_IN, r].map(q => ({ p: [q * Math.cos(a), q * Math.sin(a), SEAT_Z], n: [0, 0, 1] }));
  })));
  return { walls, engraved, polished, tops, unders };
}

/** All geometry of the mid-case by finish; no materials, so it also loads in node. */
export function caseGeometry() {
  const lug = quarter(false), guard = quarter(true), mid = between(), all = {};
  const quarters = [[guard, 1, 1], [guard, 1, -1], [lug, -1, 1], [lug, -1, -1]];
  for (const key of ['polished', 'tops', 'unders', 'inner', 'pocket']) all[key] = quarters.flatMap(([q, sx, sy]) => q[key].map(g => placed(g, sx, sy)));
  return {
    polished: merge([...all.polished, ...mid.polished]), tops: merge([...all.tops, ...mid.tops]), unders: merge([...all.unders, ...mid.unders]),
    inner: merge([...all.inner, ...mid.walls]), pocket: merge(all.pocket), engraved: merge(mid.engraved),
  };
}

/**
 * What the case's polished steel mirrors. A STATED TRICK, a softer version of finish.js's white tent: that one's dark pole
 * toward 12 and 6 has a hard edge, which drew the tall flank as three bands. Here every change is a broad curve. The
 * flank runs from light at its foot to mid grey at its top, with one darker zone toward 12, and each facet of a guard
 * looks at another part of the curve, so the creases between them read.
 */
function caseLight(x, y, z) {
  const bell = (v, at, wide) => Math.exp(-(((v - at) / wide) ** 2)), soft = (a, b, v) => smooth01((v - a) / (b - a));
  const height = 0.95 - 0.5 * bell(z, 0.58, 0.3) - 0.42 * soft(0.05, 1, -z);
  return height * (1 - 0.4 * bell(y, 0.42, 0.36)) * (1 - 0.18 * soft(0.3, 1, -y));
}

/** Letters of one thin cut line on a cell w wide and 1 tall, as canvas paths. */
const CUT = {
  O: (x, w) => { x.ellipse(w / 2, 0.5, w / 2, 0.5, 0, 0, TAU); },
  R: (x, w) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(w - 0.27, 1); x.arc(w - 0.27, 0.735, 0.265, Math.PI / 2, -Math.PI / 2, true); x.lineTo(0, 0.47); x.moveTo(w * 0.52, 0.47); x.lineTo(w, 0); },
  I: (x) => { x.moveTo(0, 0); x.lineTo(0, 1); },
  G: (x, w) => { x.ellipse(w / 2, 0.5, w / 2, 0.5, 0, 0.85, TAU - 0.12); x.moveTo(w * 0.55, 0.45); x.lineTo(w, 0.45); x.lineTo(w, 0.05); },
  '.': (x) => { x.moveTo(0, 0); x.lineTo(0, 0.05); },
  L: (x, w) => { x.moveTo(0, 1); x.lineTo(0, 0); x.lineTo(w, 0); },
  E: (x, w) => { x.moveTo(w, 1); x.lineTo(0, 1); x.lineTo(0, 0); x.lineTo(w, 0); x.moveTo(0, 0.52); x.lineTo(w * 0.86, 0.52); },
  X: (x, w) => { x.moveTo(0, 0); x.lineTo(w, 1); x.moveTo(0, 1); x.lineTo(w, 0); },
  D: (x, w) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(w * 0.4, 1); x.bezierCurveTo(w * 1.2, 1, w * 1.2, 0, w * 0.4, 0); x.closePath(); },
  S: (x, w) => { x.moveTo(w * 0.94, 0.78); x.bezierCurveTo(w * 0.85, 1.09, 0, 1.08, w * 0.05, 0.73); x.bezierCurveTo(w * 0.1, 0.45, w, 0.6, w, 0.27); x.bezierCurveTo(w, -0.1, w * 0.05, -0.08, 0, 0.26); },
  N: (x, w) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(w, 0); x.lineTo(w, 1); },
  2: (x, w) => { x.moveTo(0.02, 0.72); x.bezierCurveTo(0.02, 1.1, w, 1.08, w, 0.73); x.bezierCurveTo(w, 0.45, 0.1, 0.35, 0, 0); x.lineTo(w, 0); },
  6: (x, w) => { x.moveTo(w * 0.93, 0.82); x.bezierCurveTo(w * 0.75, 1.1, 0, 1.12, 0, 0.42); x.moveTo(w, 0.31); x.ellipse(w / 2, 0.31, w / 2, 0.31, 0, 0, TAU); },
  5: (x, w) => { x.moveTo(w * 0.92, 1); x.lineTo(w * 0.17, 1); x.lineTo(w * 0.08, 0.52); x.bezierCurveTo(w * 0.35, 0.74, w, 0.7, w, 0.33); x.bezierCurveTo(w, -0.1, w * 0.08, -0.08, 0, 0.22); },
  7: (x, w) => { x.moveTo(0, 1); x.lineTo(w, 1); x.bezierCurveTo(w * 0.6, 0.62, w * 0.42, 0.35, w * 0.38, 0); },
  0: (x, w) => { x.ellipse(w / 2, 0.5, w / 2, 0.5, 0, 0, TAU); },
};

/**
 * The wall at 12, as on swe-flank-engraving: brushed upright, with two lines in thin sunk capitals 1 mm tall. The end link
 * covers it. The real wall at 6 carries that one watch's serial number, so ours is plain.
 */
function engravedWall(M, room) {
  const c = document.createElement('canvas'), wide = 2 * (IN_X + RIM_IN), tall = SEAT_Z - WALL_FOOT, w = c.width = 2048, k = w / wide, h = c.height = Math.round(tall * k);
  const x = c.getContext('2d', { willReadFrequently: true }), rnd = rng(226570);
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(255,255,255,${0.03 + 0.07 * rnd()})`; x.fillRect(Math.floor(rnd() * w), rnd() * h - 160, 1, 90 + 300 * rnd()); }
  const line = (text, z0, cap, width, wOf, gapOf) => {   // centred, width across
    const chars = [...text], ws = chars.map(wOf), gaps = chars.slice(1).map((ch, i) => gapOf(chars[i], ch));
    const free = (width - ws.reduce((a, b) => a + b, 0)) / gaps.reduce((a, b) => a + b, 0);
    let at = -width / 2;
    chars.forEach((ch, i) => {
      if (ch !== ' ') {
        x.setTransform(k, 0, 0, -k * cap, w / 2 + at * k, h - (z0 - WALL_FOOT) * k);
        x.beginPath(); CUT[ch](x, ws[i]);
        x.setTransform(1, 0, 0, 1, 0, 0); x.stroke();
      }
      at += ws[i] + (gaps[i] || 0) * free;
    });
  };
  x.strokeStyle = '#fff'; x.lineWidth = 0.075 * k; x.lineCap = x.lineJoin = 'round';
  const W1 = { O: 0.66, R: 0.55, I: 0, G: 0.66, '.': 0, L: 0.5, E: 0.52, X: 0.68, D: 0.62, S: 0.58, N: 0.58, ' ': 0.12 };
  line('ORIG. ROLEX DESIGN', 4.14, 0.98, 11.42, ch => W1[ch], (a, b) => (b === '.' ? 0.6 : 1));
  line('226570', 2.72, 0.95, 7.12, () => 0.62, () => 1);
  // height to normals; white is deep
  const px = x.getImageData(0, 0, w, h), src = px.data;
  let H = Float32Array.from({ length: w * h }, (_, i) => src[i * 4] / 255);
  for (let pass = 0; pass < 2; pass++) H = H.map((v, i) => (i % w < 1 || i % w > w - 2 || i < w || i >= w * (h - 1) ? v : (4 * v + H[i - 1] + H[i + 1] + H[i - w] + H[i + w]) / 8));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = j * w + i, gx = i && i < w - 1 ? (H[q + 1] - H[q - 1]) * 2.2 : 0, gy = j && j < h - 1 ? (H[q - w] - H[q + w]) * 2.2 : 0, l = Math.hypot(gx, gy, 1);
    src[q * 4] = 127.5 + 127.5 * gx / l; src[q * 4 + 1] = 127.5 + 127.5 * gy / l; src[q * 4 + 2] = 127.5 + 127.5 / l; src[q * 4 + 3] = 255;
  }
  x.putImageData(px, 0, 0);
  // the same height as a tint: a cut line lies in its own shadow
  const c2 = document.createElement('canvas'), y2 = c2.getContext('2d'), tint = y2.createImageData(w, h);
  c2.width = w; c2.height = h;
  H.forEach((v, i) => { const g = 255 * (1 - 0.55 * v); tint.data.set([g, g, g, 255], i * 4); });
  y2.putImageData(tint, 0, 0);
  const steel = grey(M.satin.clone()), t = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(c2);
  t.anisotropy = t2.anisotropy = M.maxAniso || 8;
  t2.colorSpace = THREE.SRGBColorSpace;
  Object.assign(steel, { name: 'case wall at 12', map: t2, normalMap: t, envMap: room, envMapIntensity: 1 });
  steel.normalScale.setScalar(1);
  return steel;
}

/** What the finished case measures, and what is wrong with it. crown: { backX, frontX, geometry }. */
export function checkCase(G, crown) {
  const box = new THREE.Box3(), r3 = (v) => +v.toFixed(3), all = Object.values(G), faults = [];
  for (const g of all) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const figures = { guardX: r3(box.max.x), left: r3(-box.min.x), tipToTip: r3(box.max.y - box.min.y), top: r3(box.max.z), under: r3(box.min.z), crownX: r3(crown.frontX) };
  const need = (ok, text) => { if (!ok) faults.push(text); };
  need([...all, ...crown.geometry].every(g => g.attributes.position.array.every(Number.isFinite)), 'a point is not a number');
  need(Math.abs(box.max.x - D.guardX) < 0.03, `the guards reach x ${figures.guardX}`);
  need(Math.abs(figures.tipToTip - 2 * D.lugTipY) < 0.03, `the lugs are ${figures.tipToTip} tip to tip`);
  need(box.max.z <= D.caseTop + 0.005, `the case stands up to z ${figures.top}, above its top`);
  need(BORE.r > D.crownR + 0.3 && crown.backX > BORE.floorX - BORE.cone * (BORE.r - D.crownR) + 0.05, 'the crown touches its pocket');
  need(Math.abs(crown.frontX - D.crownCapX - 0.17) < 0.04, `the crown reaches x ${figures.crownX}`);
  return { figures, faults };
}

export function buildCase({ M, F, renderer, report }) {
  const t0 = performance.now(), group = new THREE.Group();
  group.name = 'case';
  const G = caseGeometry(), room = makeRoom(renderer, caseLight), steel = M.polished.clone(), steelAO = F.sideAO.clone();
  const t1 = performance.now(), wall12 = engravedWall(M, room.texture), paintMs = Math.round(performance.now() - t1);
  for (const m of [steel, steelAO]) m.envMap = room.texture;
  steel.name = 'case sides'; steelAO.name = 'crown pocket';
  const body = [
    part(G.polished, steel, 'case flanks, guards and edges'),
    part(G.tops, M.brushed, 'case and lug tops'),
    part(G.unders, M.brushed, 'case underside'),
    part(G.inner, M.satin, 'lug inner faces and wall at 6'),
    part(G.pocket, steelAO, 'crown pocket'),
    part(G.engraved, wall12, 'case wall at 12, engraved'),
  ];
  const crown = buildCrown({ M, renderer, steel: room.texture });
  group.add(...body, crown.group);

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const { figures, faults } = checkCase(G, crown);
  report.case = { ...figures, triangles, calls: body.length + crown.group.children.length, paintMs, ms: Math.round(performance.now() - t0) };
  for (const text of faults) report.warnings.push(`case: ${text}`);
  return { group, dispose: () => { crown.dispose(); room.dispose(); wall12.map.dispose(); wall12.normalMap.dispose(); for (const m of [steel, steelAO, wall12]) m.dispose(); } };
}
