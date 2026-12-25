// The case of the Ushio diver: mid-case with its four lugs and crown guards, the crown in its recess, and the dark inside.
// Millimeters; shared sizes are dims.js's. Marks as there: [R] read off a picture, [E] estimate.
//
// The long faces (brushed flank, polished facet over it, brushed lug top, polished slope under it) are each one sheet that
// hangs on edge lines, [x, z] at a height y, so a reflection runs along the whole side without a seam. At 9 o'clock a sheet
// goes from lug tip to lug tip; at 3 o'clock the crown's opening cuts it in two. Two planes end every lug: the end face and
// the undercut below it. Each edge line is followed to the plane that cuts it. Between a brushed and a polished face stands
// a bright line EDGE wide.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE as T, gridGeo, lathe, merge, flatRing } from '../../kit/geo.js';
import { D, halfX, flankTop, flankUnder, ridgeZ, lugUnder, curve } from './dims.js';
import { GS, raisedMark } from './emblem.js';

const IN = D.lugGap / 2, GY = D.guardY, GE = D.guardEndY, R0 = D.underR;
const EDGE = 0.045;         // [R] bright line along the long edges
const LIFT = 0.03;          // [E] the end faces stand this far out of their softened rims
const STRAIGHT = 18;        // rows lie square across the lug up to here; from here on they lean over to the end planes
const CUFF = 18.6;          // [E] radius of the dark groove under the bezel
const CAP = 7.25;           // NOT IN DIMS: the top levels off here, 0.22 under the bezel; low picture, 7.30 at the guards' inner corners
const WALL = 18.9;          // the wall between the lugs that the end links meet, as agreed with bracelet.js
// NOT IN DIMS: the wall and the crown's recess end under a lip, r 19.6 to 19.7, its edge from 6.85 to 7.2 (low picture)
const LIP = 19.65, LIP_Z0 = 6.85, LIP_Z1 = 7.2;
const FLOOR = 18.5;         // NOT IN DIMS (recessX 18.6 [E]): the recess floor on the low picture, both of its corners
const LEDGE = 1.7;          // NOT IN DIMS: the opening is cut down to here, side-on picture, both ends

const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const softMin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
const towards = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };

// ---- outlines and edge lines, for y >= 0 ----

// NOT IN DIMS: the 9 o'clock outline, both lugs on the front picture with the flank's height given: 0.2 to 0.35 inside
// dims.js from y 8 to 20. Inside y 7.5 the bezel hides it [E].
const plain = curve([[0, 20], [3, 19.82], [6, 19.28], [8, 18.73], [9, 18.41], [10, 18.07], [11, 17.7], [12, 17.34], [13, 16.98], [14, 16.62], [15, 16.28], [16, 15.93], [17, 15.59], [18, 15.25], [19, 14.91], [20, 14.57], [21, 14.22], [22, 13.86], [23, 13.5], [24, 13.1]]);
// the 3 o'clock outline is dims.js's, but its corner at the guard's facet is a true corner
const guarded = curve([GY, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24].map(y => [y, halfX(y, true)]));
// NOT IN DIMS (facetW [E]): the polished facet's width in plan, front picture for y 12 and out. Under that the 3 o'clock side
// comes from the low and the side-on picture, the 9 o'clock side is [E].
const widthPlain = curve([[0, 0.34], [4, 0.42], [8, 0.6], [12, 0.645], [14, 0.6], [16, 0.575], [18, 0.56], [20, 0.53], [22, 0.45], [24, 0.38]]);
const ridgeCrown = curve([[3.55, 20.72], [4.2, 20.32], [5, 19.88], [6, 19.36], [6.9, 18.9], [8, 18.42], [9, 18.03], [10, 17.64], [11, 17.24], [12, 16.86], [13, 16.49], [14, 16.13], [15, 15.77], [16, 15.41], [17, 15.05], [18, 14.71], [19, 14.38], [20, 14.08], [21, 13.77], [22, 13.45], [23, 13.12], [24, 12.78]]);
const ridgeDrop = curve([[3.55, 0.2], [4.3, 0.07], [5, 0.01], [6, 0]]);      // [R] the ridge dips to the opening, side-on
// [R] how steeply the brushed top rises inward from the ridge: 0.59 at y 18, 0.61 at 20, 0.66 at 22 (three pictures), and down to the inner corner of the tip at (10.5, 23.71, 3.35); inside 14 [E]
const RISE = { true: curve([[3.55, 0.36], [4.5, 0.24], [6, 0.24], [10, 0.38], [14, 0.5], [18, 0.587], [20, 0.61], [22, 0.645], [23, 0.585], [24, 0.49]]), false: curve([[0, 0.2], [6, 0.25], [10, 0.38], [14, 0.5], [18, 0.587], [20, 0.61], [22, 0.645], [23, 0.585], [24, 0.49]]) };
// NOT IN DIMS: beside the end link the lug's inner edge is a narrow polished facet, 0.79 wide at y 18 and gone at the tip
const WEDGE_END = 23.6, WEDGE_FALL = 0.33;
const wedgeX = (y) => Math.max(IN, IN + (WEDGE_END - y) * 0.14);
// NOT IN DIMS: the foot of the slope under the flank, a nearly straight line on the maker's back picture; it runs into the
// back's ring at y 8.1, and up to there the ring is the foot
const RING_Y = 8.1, footOut = curve([[RING_Y, Math.sqrt(R0 * R0 - RING_Y * RING_Y)], [12, 15.86], [16, 14.72], [20.5, 13.4], [23, 12.65]]);
// NOT IN DIMS: under the guards a second polished slope leads from the flank in to the line the 9 o'clock side has; its depth.
// It runs out in a point at STRAIGHT, by y 18.5 on the picture.
const guardUnder = curve([[3.55, 0.69], [7, 0.85], [10, 0.6], [13, 0.36], [16, 0.17], [STRAIGHT, 0]]);

// lugUnder() ends 0.06 over the back's dark joint, which would cover the slope's foot there: the foot stays at 0 beside the ring
const under0 = (y) => softMin(lugUnder(y), 0, 0.06);

const chord = (y) => (GY - y) / (GY - GE), guardAt = (y) => mix(D.guardX, D.guardEndX, chord(y));
const SIDE = [true, false].map((c) => {
  const top = (y) => (c && y < GY ? [guardAt(y), mix(D.guardTopZ, D.guardInTopZ, chord(y))] : [(c ? guarded : plain)(y), flankTop(y)]);
  const low = (y) => (c && y < GY ? [guardAt(y), D.guardLowZ] : [(c ? guarded : plain)(y), flankUnder(y)]);
  const ridge = (y) => (c ? [ridgeCrown(y), ridgeZ(y) - ridgeDrop(Math.min(6, y))] : [plain(y) - widthPlain(y), ridgeZ(y)]);
  // where the slope to the underside hangs from: the flank's lower edge, and beside the guards the line under them
  const foot = (y) => (y < RING_Y ? [Math.sqrt(R0 * R0 - y * y), under0(y)] : [footOut(y), under0(y)]);
  // From y 13 on the strip over the second line keeps its tilt while it runs out; a turning one flashes under every lamp.
  const second = (y) => (y < GE ? [plain(y), LEDGE] : [y < 13 ? plain(y) : guarded(y) - (guarded(13) - plain(13)) * guardUnder(y) / guardUnder(13), flankUnder(y) - guardUnder(y)]);
  // The bright edge must not reach past the second line, or the strip between them folds over and glitters.
  const slopeOut = (y) => {
    if (!c) return towards(low(y), foot(y), EDGE);
    if (y >= STRAIGHT) return towards(low(y), foot(y), EDGE * soft(STRAIGHT, STRAIGHT + 1.5, y));
    const a = low(y), b = second(y); return towards(a, b, Math.min(EDGE, 0.4 * Math.hypot(a[0] - b[0], a[1] - b[1])));
  };
  const hang = (y) => (!c || y >= STRAIGHT ? slopeOut(y) : second(y));
  const topZ = (x, y) => { const [rx, rz] = ridge(y); return softMin(rz + RISE[c](y) * (rx - x), CAP, 0.15); };
  return {
    crown: c, top, low, ridge, hang, foot, topZ,
    line: {
      flankLo: (y) => { const p = low(y); return [p[0], p[1] + EDGE]; }, flankHi: (y) => { const p = top(y); return [p[0], p[1] - EDGE]; },
      facetLo: (y) => towards(top(y), ridge(y), EDGE), facetHi: (y) => towards(ridge(y), top(y), EDGE * 0.6),
      topOut: (y) => { const x = ridge(y)[0] - EDGE * 0.6; return [x, topZ(x, y)]; },
      slopeOut, slopeIn: (y) => towards(foot(y), hang(y), EDGE), hang,
      soleOut: (y) => { const p = foot(y); return [p[0] - EDGE, p[1]]; },
    },
  };
});

// ---- the two planes that end a lug ----
// NOT IN DIMS: both planes, from the lug's five corners in three pictures (1.4 to 2.1 px): the nose between them runs from
// (10.5, 24.25, 1.5) to (13.4, 23.25, 0.85); the end face leans back 0.28 in 1 going up, the undercut stands at 45 degrees.
const NOSE = 1.5, TIP = D.lugTipY;
const endPlane = (x, z) => TIP - 0.41 * (x - IN) - 0.28 * (z - NOSE), cutPlane = (x, z) => TIP - 0.118 * (x - IN) + 1.017 * (z - NOSE);
const END_N = unit([0.41, 1, 0.28]), CUT_N = unit([0.118, 1, -1.017]);
const noseZ = (x) => NOSE - (0.41 - 0.118) / (1.017 + 0.28) * (x - IN);
/** y at which an edge line runs into a plane. */
const stop = (line, plane) => { let a = 16.5, b = 25; for (let k = 0; k < 40; k++) { const y = (a + b) / 2, [x, z] = line(y); if (y < plane(x, z)) a = y; else b = y; } return a; };

// Rows: |u| up to STRAIGHT is y itself, then on to 1 more for the last stretch to the plane.
const run = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / n));
const LAST = Array.from({ length: 13 }, (_, i) => STRAIGHT + i / 12);
const HALF_ROWS = { true: [...run(GE, GY, 12), ...run(GY, STRAIGHT, 40), ...LAST], false: [...run(0, STRAIGHT, 56), ...LAST] };
const yAt = (u, end) => (u <= STRAIGHT ? u : mix(STRAIGHT, end, u - STRAIGHT));

/**
 * A sheet through rows of points, turned to face `out`. `even` (mm) averages the normals along the rows over that
 * distance, so that a long mirror carries a reflection without ripples. `band` gives every row one normal: a facet that
 * is straight across mirrors in clean bands, also beside the corner the guard cuts into its edge.
 */
function sheet(rows, uv, out, { even = 0, band = false } = {}) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j]); o[0] = t[0]; o[1] = t[1]; }, { flip });
  let g = make(false), sum = 0;
  const N = g.attributes.normal, P = g.attributes.position;
  for (let k = 0; k < P.count; k++) { const d = out([P.getX(k), P.getY(k), P.getZ(k)]); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) g = make(true);
  const n = g.attributes.normal, p = g.attributes.position;
  if (even) {
    const w = rows[0].length, h = rows.length, old = Float32Array.from(n.array);
    for (let j = 0; j < w; j++) for (let i = 0; i < h; i++) {
      const y = rows[i][j][1], reach = even * 2, s = [0, 0, 0];
      for (const step of [-1, 1]) for (let k = step < 0 ? i : i + 1; k >= 0 && k < h; k += step) {
        const d = Math.abs(rows[k][j][1] - y); if (d > reach + 1e-9) break;
        const span = (Math.abs(rows[Math.min(h - 1, k + 1)][j][1] - rows[Math.max(0, k - 1)][j][1])) * Math.exp(-2 * (d / even) ** 2);
        for (let c = 0; c < 3; c++) s[c] += old[(k * w + j) * 3 + c] * span;
      }
      const l = Math.hypot(...s) || 1; n.setXYZ(i * w + j, s[0] / l, s[1] / l, s[2] / l);
    }
  }
  if (band) rows.forEach((r, i) => {
    const s = [0, 0, 0], w = r.length;
    for (let j = 0; j < w; j++) { s[0] += n.getX(i * w + j); s[1] += n.getY(i * w + j); s[2] += n.getZ(i * w + j); }
    const m = unit(s); for (let j = 0; j < w; j++) n.setXYZ(i * w + j, ...m);
  });
  // where a sheet closes to nothing there is no normal to work out: it takes the way the sheet faces
  for (let k = 0; k < n.count; k++) if (Math.hypot(n.getX(k), n.getY(k), n.getZ(k)) < 0.5) n.setXYZ(k, ...unit(out([p.getX(k), p.getY(k), p.getZ(k)])));
  return g;
}

function geometry(P, N, U, I) {
  const g = new THREE.BufferGeometry(), put = (name, l, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(l.flat(), n));
  put('position', P, 3); put('normal', N, 3); put('uv', U, 2);
  g.setIndex(I);
  return g;
}

/** Triangles in a plane chart: loop (and holes) of [a, b], `lift` puts a chart point in space, `normal` its normal there. */
function patch(loop, holes, lift, normal, uv) {
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const pts = [loop, ...holes].flat(), P = pts.map(lift), N = P.map(normal), I = [];
  let sum = 0;      // slivers along a bent edge have no sure direction of their own, so one answer turns every triangle
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(loop), holes.map(v2))) {
    const ccw = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]) > 0, [e, f] = ccw ? [b, c] : [c, b];
    const u = P[e].map((v, k) => v - P[a][k]), w = P[f].map((v, k) => v - P[a][k]), n = N[a];
    sum += (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    I.push(a, e, f);
  }
  if (sum < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]];
  return geometry(P, N, P.map(uv), I);
}

/** A flat polished face with a softened rim: the rim is the given loop, the face stands LIFT in front of it. */
function facet(loop, n, rim = 0.07) {
  const k = loop.length, P = [], N = [], I = [];
  const sub = (a, b) => a.map((v, c) => v - b[c]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const way = Math.sign(loop.reduce((s, p, i) => s + dot(n, cross(sub(p, loop[0]), sub(loop[(i + 1) % k], loop[0]))), 0));
  const inward = loop.map((p, i) => cross(n, unit(sub(loop[(i + 1) % k], p))).map(v => v * way));
  const top = loop.map((p, i) => {                                    // where the two neighboring edges, moved in, cross
    const a = inward[(i + k - 1) % k], b = inward[i], s = rim / Math.max(0.3, 1 + dot(a, b));
    return p.map((v, c) => v + (a[c] + b[c]) * s + n[c] * LIFT);
  });
  const tri = (a, b, c, na, nb, nc) => { const f = cross(sub(b, a), sub(c, a)), at = P.length; if (dot(f, f) < 1e-16) return; if (dot(f, n) > 0) { P.push(a, b, c); N.push(na, nb, nc); } else { P.push(a, c, b); N.push(na, nc, nb); } I.push(at, at + 1, at + 2); };
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, side = unit(n.map((v, c) => 0.75 * v - 0.66 * inward[i][c]));
    if (i > 0 && j > 0) tri(top[0], top[i], top[j], n, n, n);
    tri(loop[i], loop[j], top[j], side, side, n); tri(loop[i], top[j], top[i], side, n, n);
  }
  return geometry(P, N, P.map(p => [p[1] / T, p[0] / T]), I);
}

/** Vertex shade: a number, or a function of the point. What a mirror cannot know is that it stands in a hollow. */
function tint(g, shade = 1) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let k = 0; k < p.count; k++) c.fill(typeof shade === 'number' ? shade : shade([p.getX(k), p.getY(k), p.getZ(k)]), 3 * k, 3 * k + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// ---- mid-case and lugs ----

function body(out) {
  const satin = (g, s) => out.satin.push(tint(g, s)), polish = (g, s) => out.polish.push(tint(g, s)), dark = (g) => out.dark.push(g);
  const alongY = (p) => [p[1] / T, p[2] / T], flat = (p) => [p[1] / T, p[0] / T];      // the hair runs along the case everywhere
  const nearBezel = (p) => 0.6 + 0.4 * soft(19.6, 21.2, Math.hypot(p[0], p[1]));       // the bezel stands close over the tops there
  // [R] The long facet sweeps from light at the guards to dark at the lug tips: 243 down to 59 on the low picture at 6 o'clock,
  // 235 to 110 at 12. The rooms here are too even to draw that by themselves.
  const sweep = (p) => mix(1.1, 0.6, clamp((Math.abs(p[1]) - 7) / 16)) ** 2.2;
  // [R] the wedge beside the end link is smooth and fades from 235 under the bezel to 50 or 100 at the tip; it sees the end link's side
  const wedge = (p) => mix(0.5, 0.2, soft(17, 21, Math.abs(p[1]))) * mix(0.75, 1, clamp((Math.abs(p[0]) - IN) / 0.35));
  const nearCrown = (p) => 1 - 0.4 * Math.exp(-((Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - 3.5)) ** 2) / 0.35);

  for (const S of SIDE) {
    const sx = S.crown ? 1 : -1, L = S.line, half = HALF_ROWS[S.crown];
    const ends = Object.fromEntries(Object.entries(L).map(([k, line]) => [k, stop(line, /flankLo|slope|sole|hang/.test(k) ? cutPlane : endPlane)]));
    const at = (k, y) => { const [x, z] = L[k](y); return [x, y, z]; }, tip = (k) => at(k, ends[k]);
    const across = (us, a, b, n) => us.map(u => { const p = at(a, yAt(u, ends[a])), q = at(b, yAt(u, ends[b])); return Array.from({ length: n + 1 }, (_, j) => mix3(p, q, j / n)); });
    const turn = (rows, sy) => rows.map(r => r.map(p => [sx * p[0], sy * p[1], p[2]]));
    /** A long strip between two edge lines: one from tip to tip, or one each side of the crown's opening. */
    const strip = (a, b, n, face, put, uv, even, { through = !S.crown, from = 0, to = 99, shade = 1, band = false } = {}) => {
      const us = (through ? HALF_ROWS.false : half).filter(u => u >= from - 1e-9 && u <= to + 1e-9), rows = across(us, a, b, n);
      if (through) put(sheet([...turn(rows.slice(us[0] === 0 ? 1 : 0), -1).reverse(), ...turn(rows, 1)], uv, face, { even, band }), shade);
      else for (const sy of [1, -1]) put(sheet(turn(rows, sy), uv, face, { even, band }), shade);
    };
    strip('flankLo', 'flankHi', 4, () => [sx, 0, 0], satin, alongY, 1, { from: S.crown ? GY : 0, to: STRAIGHT });
    strip('flankHi', 'facetLo', 1, () => [sx, 0, 0.6], polish, alongY, 1);
    strip('facetLo', 'facetHi', 6, () => [sx, 0, 1], (g, s) => out.facet.push(tint(g, s)), flat, 1.6, { shade: sweep, band: true });
    strip('facetHi', 'topOut', 1, () => [0.3 * sx, 0, 1], polish, flat, 1);
    strip('flankLo', 'slopeOut', 1, () => [sx, 0, -0.6], polish, alongY, 1, { shade: 0.5 });
    if (S.crown) strip('slopeOut', 'hang', 5, () => [0.5 * sx, 0, -1], polish, flat, 1.2, { to: STRAIGHT, band: true, shade: (p) => mix(1, 0.5, soft(12, 17, Math.abs(p[1]))) });
    // The slope to the underside goes on under the crown, so on both sides it is one sheet from tip to tip.
    strip(S.crown ? 'hang' : 'slopeOut', 'slopeIn', 6, () => [sx, 0, -1], polish, flat, 1.6, { through: true });
    strip('slopeIn', 'soleOut', 1, () => [0.3 * sx, 0, -1], polish, flat, 1, { through: true });

    // Columns of the top, from the groove under the bezel or the wedge line out to the ridge.
    const COLS = 7, topAt = (y, f) => { const xi = Math.max(wedgeX(y), Math.sqrt(Math.max(0, CUFF * CUFF - y * y))), x = mix(xi, L.topOut(y)[0], f); return [x, S.topZ(x, y)]; };
    const topEnd = Array.from({ length: COLS + 1 }, (_, j) => stop((y) => topAt(y, j / COLS), endPlane));
    const wedgeFoot = (y) => S.topZ(wedgeX(y), y) - WEDGE_FALL * (wedgeX(y) - IN);
    // the underside, hollowed between the slope's foot and the back's ring or the lug's inner edge [R] back picture; how deep [E]
    const inX = (y) => Math.max(IN, Math.sqrt(Math.max(0, R0 * R0 - y * y)));
    const soleAt = (y, f) => { const xi = Math.min(inX(y), L.soleOut(y)[0]); return [mix(xi, L.soleOut(y)[0], f), under0(y) + 0.3 * Math.sin(Math.PI * f) * soft(RING_Y, 14, y)]; };
    const SOLES = 8, soleEnd = Array.from({ length: SOLES + 1 }, (_, j) => stop((y) => soleAt(y, j / SOLES), cutPlane));
    const noseY = (() => { let y = 23; for (let k = 0; k < 30; k++) { const x = S.low(y)[0]; y = endPlane(x, noseZ(x)); } return y; })(), noseX = S.low(noseY)[0];

    for (const sy of [1, -1]) {
      const put = (p) => [sx * p[0], sy * p[1], p[2]], quarter = (rows) => rows.map(r => r.map(put));
      satin(sheet(quarter(half.map(u => topEnd.map((e, j) => { const y = yAt(u, e), [x, z] = topAt(y, j / COLS); return [x, y, z]; }))), flat, () => [0, 0, 1], { even: 0.8 }), nearBezel);

      // The polished facet beside the end link: from the wedge line down to the lug's inner edge, starting inside the wall.
      const from = (f) => { let y = 15; for (let k = 0; k < 20; k++) y = Math.sqrt(18.6 ** 2 - mix(IN, wedgeX(y), f) ** 2); return y; }, WE = WEDGE_END - 0.02;
      polish(sheet(quarter(Array.from({ length: 25 }, (_, i) => [0, 0.5, 1].map(f => { const y = mix(from(f), WE, i / 24); return [mix(IN, wedgeX(y), f), y, mix(wedgeFoot(y), S.topZ(wedgeX(y), y), f)]; }))), flat, () => [-sx, 0, 1], { even: 0.6 }), wedge);

      const soleRows = [...run(RING_Y, STRAIGHT, 24), ...LAST];
      polish(sheet(quarter(soleRows.map(u => soleEnd.map((e, j) => { const y = yAt(u, e), [x, z] = soleAt(y, j / SOLES); return [x, y, z]; }))), flat, () => [0, 0, -1], { even: 1 }), 0.75);
      // and the step between it and the back's ring
      polish(sheet(quarter(Array.from({ length: 25 }, (_, i) => { const y = mix(0, Math.sqrt(R0 * R0 - IN * IN), i / 24), x = Math.sqrt(R0 * R0 - y * y); return [[x, y, under0(y)], [x, y, 0.12]]; })), alongY, (p) => [-p[0], -p[1], 0]), 0.35);

      // The two end faces.
      const topRow = topEnd.map((e, j) => { const [x, z] = topAt(e, j / COLS); return [x, e, z]; }), soleRow = soleEnd.map((e, j) => { const [x, z] = soleAt(e, j / SOLES); return [x, e, z]; });
      const low = [IN, TIP, NOSE], corner = [noseX, noseY, noseZ(noseX)];
      polish(facet([low, corner, tip('flankHi'), tip('facetLo'), tip('facetHi'), ...[...topRow].reverse()].map(put), put(END_N)), 0.6);
      polish(facet([low, corner, tip('flankLo'), tip('slopeOut'), tip('slopeIn'), ...[...soleRow].reverse()].map(put), put(CUT_N)), 0.6);

      // The flank's end with its drilled hole, then the lug's inner face with the same hole.
      const hole = Array.from({ length: 40 }, (_, k) => [D.holeY + D.holeR * Math.cos(TAU * k / 40), D.holeZ + D.holeR * Math.sin(TAU * k / 40)]);
      const yz = (k) => LAST.map(u => { const y = yAt(u, ends[k]); return [y, L[k](y)[1]]; });
      const lo = yz('flankLo'), hi = yz('flankHi').reverse(), seam = [1, 2, 3].map(i => [STRAIGHT, mix(L.flankHi(STRAIGHT)[1], L.flankLo(STRAIGHT)[1], i / 4)]);
      const lean = (p) => { const y = Math.abs(p[1]); return put(unit([1, (S.low(y - 0.6)[0] - S.low(y + 0.6)[0]) / 1.2, 0])); };
      satin(patch([...lo, [corner[1], corner[2]], ...hi, ...seam], [hole], ([y, z]) => put([S.low(y)[0], y, z]), lean, alongY));
      const y0 = Math.sqrt((WALL - 0.15) ** 2 - IN * IN), yr = Math.sqrt(R0 * R0 - IN * IN), inHi = [], inLo = [[y0, 0.04], [yr, 0.04]], yb = soleRow[0][1];
      // both edges go through the very points of the faces they meet, or slivers would show
      for (const u of soleRows) { const y = yAt(u, soleEnd[0]); if (y > yr) inLo.push([y, under0(y)]); }
      for (const u of [...half].reverse()) { const y = yAt(u, topEnd[0]); if (y > WEDGE_END) inHi.push([y, S.topZ(IN, y)]); }
      for (let i = 24; i >= 0; i--) { const y = mix(from(0), WE, i / 24); inHi.push([y, wedgeFoot(y)]); }
      if (yb < yr) throw new Error('a lug ends inside the back');
      satin(patch([...inLo, [TIP, NOSE], ...inHi], [hole], ([y, z]) => put([IN, y, z]), () => [-sx, 0, 0], alongY), 0.8);
      const ring = (x) => [...hole, hole[0]].map(([y, z]) => put([typeof x === 'number' ? x : x(y), y, z])), inwards = (p) => [0, sy * D.holeY - p[1], D.holeZ - p[2]];
      dark(sheet([ring(IN), ring((y) => S.low(y)[0])], alongY, inwards));
      dark(patch(hole, [], ([y, z]) => put([12.2, y, z]), () => [sx, 0, 0], alongY)); dark(patch(hole, [], ([y, z]) => put([12, y, z]), () => [-sx, 0, 0], alongY));
    }
  }

  // The wall between the lugs, upright, then out under the lip. [R] Near black on the low picture.
  const phi = Math.asin((IN + 0.6) / WALL);
  for (const mid of [TAU / 4, -TAU / 4]) polish(lathe([[[WALL, 0.02], [WALL, 6.4]], [[WALL, 6.4], [LIP, LIP_Z0]], [[LIP, LIP_Z0], [LIP, LIP_Z1]], [[LIP, LIP_Z1], [LIP - 0.05, CAP - 0.01]], [[LIP - 0.05, CAP - 0.01], [CUFF - 0.05, CAP - 0.01]]], { segs: 48, phi0: mid - phi, phiLen: 2 * phi }), 0.08);

  // Dark: the groove under the bezel, a floor under the dial, and one over the back.
  dark(lathe([[[CUFF, 5.9], [CUFF, D.bezelZ0 + 0.28]]], { segs: 160 }));
  dark(flatRing(0, CUFF + 0.05, 6.45, { segs: 96 }));
  dark(flatRing(0, WALL - 0.02, 0.1, { segs: 160, down: true }));
  return { nearCrown };
}

// ---- crown guards and the opening the crown sits in, 3 o'clock side ----

function guards(out, nearCrown) {
  const satin = (g, s) => out.satin.push(tint(g, s)), polish = (g, s) => out.polish.push(tint(g, s)), [S] = SIDE;
  const across = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(mix(-GE, GE, i / n), Math.abs(mix(-GE, GE, i / n)))), flat = (p) => [p[1] / T, p[0] / T], alongY = (p) => [p[1] / T, p[2] / T];
  const lipX = (y, r = LIP) => Math.sqrt(r * r - y * y), under = (y) => LIP_Z0 - 0.85 * (LIP - Math.hypot(FLOOR, y));     // [R] the hollow under the lip rises at 45 degrees or so
  polish(sheet(across(16, (y) => [[FLOOR, y, LEDGE], [FLOOR, y, under(y)]]), alongY, () => [1, 0, 0]), 0.2);
  polish(sheet(across(16, (y) => [[FLOOR, y, under(y)], [lipX(y), y, LIP_Z0]]), alongY, () => [1, 0, -1]), 0.3);
  polish(sheet(across(16, (y) => [[lipX(y), y, LIP_Z0], [lipX(y), y, LIP_Z1]]), alongY, () => [1, 0, 0]), 0.7);
  polish(sheet(across(16, (y) => [[lipX(y), y, LIP_Z1], [lipX(y, LIP - 0.05), y, CAP]]), alongY, () => [1, 0, 1]), 0.7);
  satin(sheet(across(16, (y) => [[lipX(y, LIP - 0.05), y, CAP], [lipX(y, CUFF - 0.05), y, CAP]]), flat, () => [0, 0, 1]), 0.6);
  polish(sheet(across(16, (y, a) => [[FLOOR, y, LEDGE], [S.hang(Math.min(a, GE - 1e-6))[0], y, LEDGE]]), flat, () => [0, 0, 1]), 0.3);
  const n = unit([1, (D.guardEndX - D.guardX) / (GY - GE), 0]);
  for (const sy of [1, -1]) {
    // the flat brushed facet; both of its long edges keep off the bright lines, as the flank's do
    satin(sheet(HALF_ROWS.true.filter(u => u <= GY + 1e-9).map(y => { const lo = S.line.flankLo(y), hi = S.line.flankHi(y); return Array.from({ length: 9 }, (_, j) => [guardAt(y), sy * y, mix(lo[1], hi[1], j / 8)]); }), alongY, () => [n[0], sy * n[1], 0]), nearCrown);
    // the opening's upright end: the section of the guard at guardEndY
    const xi = Math.sqrt(CUFF * CUFF - GE * GE), xo = S.line.topOut(GE)[0], top = Array.from({ length: 8 }, (_, j) => { const x = mix(xi, xo, j / 7); return [x, S.topZ(x, GE)]; }).filter(p => p[0] > FLOOR + 0.05);
    const loop = [[FLOOR, LEDGE], S.hang(GE), S.line.slopeOut(GE), S.line.flankLo(GE), S.line.flankHi(GE), S.line.facetLo(GE), S.line.facetHi(GE), ...top.reverse(), [FLOOR, CAP]];
    polish(patch(loop, [], ([x, z]) => [x, sy * GE, z], () => [0, -sy, 0], (p) => [p[0] / T, p[2] / T]), (p) => mix(0.18, 0.4, soft(19.2, 21, p[0])));
  }
}

// ---- crown ----

// NOT IN DIMS: eight grooves, 45 degrees apart, one towards the dial: the side-on picture unrolled about the crown's middle
// shows them at 0, 45, 90 ... 315, and the front picture has one square in front. 14 degrees wide at the top.
const GROOVES = 8, OPEN = 14 * TAU / 360, BED = 10.5 * TAU / 360;
const TURN = 23.17;         // NOT IN DIMS (crownX1 23.6): the lands end here on the front picture; a chamfer goes on in...
const CONE_X = 23.47, CONE_R = 2.62;      // [R] ...to here
const RIM_R = 2.72;         // [R] the polished rim, 2.71 and 2.85 on the front picture, 2.5 at its crest on the side-on one
const FACE = 23.8;          // [E] the matt ground lies this far inside the rim's crest
const LETTERS = 3.2;        // [R] width of the GS on the side-on picture: 3.21, and 2.62 high

/** Built along +Z, z being the distance from the middle of the watch, then laid along +X. On the pictures the letters stand
 *  upright with the dial up and are read from 6 towards 12, so their right goes to 12 o'clock and their tops to the dial. */
function crown(out) {
  const lay = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, D.crownZ, 0, 0, 0, 1), place = (g) => g.applyMatrix4(lay);
  const R = D.crownR, r0 = D.crownRootR, step = TAU / GROOVES, LAND = 8, pts = [];      // [radius, angle, kind of the face that follows]
  for (let k = 0; k < GROOVES; k++) {
    const a = k * step;
    pts.push([r0, a - BED / 2, 'bed'], [r0, a + BED / 2, 'side'], [R - 0.05, a + OPEN / 2, 'edge']);
    for (let i = 0; i <= LAND; i++) pts.push([R, mix(a + OPEN / 2 + 0.018, a + step - OPEN / 2 - 0.018, i / LAND), i < LAND ? 'land' : 'edge']);
    pts.push([R - 0.05, a + step - OPEN / 2, 'side']);
  }
  const lands = [[], [], [], []], rest = [[], [], [], []];
  const quad = ([P, N, U, I], a, b, c, d, n, u) => { const i = P.length; P.push(a, b, c, d); N.push(...n); U.push(...u); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const k = (CONE_X - TURN) / (R - CONE_R), back = (r) => D.crownX0 + 0.5 * Math.max(0, r - (R - 0.3)), front = (r) => TURN + k * (R - r);
  const xyz = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], cone = (a, s, m) => unit([m * Math.cos(a), m * Math.sin(a), s]), none = [[0, 0], [0, 0], [0, 0], [0, 0]];
  pts.forEach(([ra, a, kind], i) => {
    const [rb, b0] = pts[(i + 1) % pts.length], b = b0 < a - 1 ? b0 + TAU : b0;
    const A = xyz(ra, a, 0), B = xyz(rb, b, 0), f = unit([B[1] - A[1], A[0] - B[0], 0]), na = kind === 'land' ? xyz(1, a, 0) : f, nb = kind === 'land' ? xyz(1, b, 0) : f;
    // hair round the crown
    const uv = [[a * R, back(ra)], [b * R, back(rb)], [b * R, front(rb)], [a * R, front(ra)]].map(p => [p[0] / T, p[1] / T]);
    quad(kind === 'land' ? lands : rest, xyz(ra, a, back(ra)), xyz(rb, b, back(rb)), xyz(rb, b, front(rb)), xyz(ra, a, front(ra)), [na, nb, nb, na], uv);
    quad(rest, xyz(ra, a, front(ra)), xyz(rb, b, front(rb)), xyz(CONE_R, b, CONE_X), xyz(CONE_R, a, CONE_X), [cone(a, 1, k), cone(b, 1, k), cone(b, 1, k), cone(a, 1, k)], none);
    quad(rest, xyz(1.2, a, D.crownX0), xyz(1.2, b, D.crownX0), xyz(rb, b, back(rb)), xyz(ra, a, back(ra)), [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]], none);
  });
  out.satin.push(tint(place(geometry(...lands)), (p) => mix(0.7, 1, soft(20.2, 21.4, p[0]))));
  out.polish.push(tint(place(geometry(...rest)), (p) => mix(0.55, 1, soft(20.2, 21.4, p[0])) * mix(0.55, 1, soft(r0 + 0.02, R - 0.06, Math.hypot(p[1], p[2] - D.crownZ) + (p[0] > TURN + 0.05 ? 1 : 0)))));
  // The rim: a rounded polished ring, falling inward to the matt ground.
  const rm = (RIM_R + D.crownFaceR) / 2, rw = RIM_R - rm, bow = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16; return [rm + rw * Math.cos(a), D.crownX2 - 0.24 + 0.24 * Math.sin(a)]; });
  out.polish.push(tint(place(lathe([[[RIM_R, CONE_X - 0.1], [RIM_R, D.crownX2 - 0.24]], bow, [[D.crownFaceR, D.crownX2 - 0.24], [D.crownFaceR - 0.02, FACE - 0.03]]], { segs: 128 }))));
  for (const g of raisedMark(GS, { width: LETTERS, z0: FACE - 0.02, z1: D.crownX2 - 0.02, bevel: 0.07 }).flatMap(l => [l.top, l.edge])) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));      // merge() wants all or none
    out.polish.push(tint(place(g)));
  }
  out.dark.push(place(lathe([[[1.5, FLOOR - 0.2], [1.5, D.crownX0 + 0.1]]], { segs: 40 })));
  out.blast.push(place(flatRing(0, D.crownFaceR + 0.05, FACE, { segs: 96, tile: 2.6 })));
}

/** In the display case finish.js lifts every polished face to one least brightness, and a whole lug's facet went flat grey.
 *  This clone lets that least follow the facet's sweep. */
function facetMetal(F, report) {
  if (typeof F.again !== 'function') return F.tiMirrorAO;      // the node checks
  const m = F.again(F.tiMirrorAO.clone(), 'ti'), before = m.onBeforeCompile, trial = { fragmentShader: '#include <opaque_fragment>' };
  const swept = (s) => { before(s); s.fragmentShader = s.fragmentShader.replace(/float low = ([\d.]+)/, 'float low = $1 * clamp( 2.4 * pow( vColor.r, 1.5 ), 0.5, 2.6 )'); };
  m.name = 'polished titanium, long facet'; m.onBeforeCompile = swept; m.customProgramCacheKey = () => 'gs ushio facet';
  swept(trial);
  if (!trial.fragmentShader.includes('vColor')) report?.warnings.push('case: finish.js words its least brightness in another way; the long facet is flat in the display case');
  return m;
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), out = { satin: [], polish: [], facet: [], dark: [], blast: [] };
  group.name = 'case';
  const { nearCrown } = body(out);
  guards(out, nearCrown);
  crown(out);
  for (const [k, mat, name] of [['satin', F.tiSatinAO, 'case brushed'], ['polish', F.tiMirrorAO, 'case polished'], ['facet', facetMetal(F, report), 'case facet'], ['dark', F.dark, 'case inside'], ['blast', F.tiBlast, 'crown ground']]) {
    const m = new THREE.Mesh(merge(out[k]), mat);
    m.name = name; m.castShadow = k !== 'dark' && k !== 'blast'; m.receiveShadow = true;
    group.add(m);
  }
  const box = new THREE.Box3();
  for (const m of group.children) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const say = (what, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) report?.warnings.push(`case: ${what} is ${got.toFixed(2)}, should be ${want}`); };
  say('lug tip to lug tip', box.max.y - box.min.y, 2 * D.lugTipY, 0.06);
  say('the crown\'s outer end', box.max.x, D.crownX2, 0.03);
  say('the top under the bezel', box.max.z, D.bezelZ0 + 0.28, 0.01);
  return { group };
}
