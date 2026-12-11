// The Pembroke's mid-case, its four lugs and its crown: all the steel from z = 0 up to D.caseTop.
//
// The mid-case is one body of revolution: the barrel flank (dims.js flankR), brushed up and down, a polished chamfer
// at its top and bottom edges, the flat shoulder the bezel stands on and the closed underside.
// Each lug is one wall swept round the lug's plan outline: up the inner face, round the tip and down the outer side
// to the point where that side leaves the case's circle. There the wall's section IS the barrel's own (same heights,
// same bow, same chamfers), so the lug's side grows out of the flank with no seam, and its broad polished chamfer
// out of the case's small one. Just past that point the body is drawn a hair small, so the two skins never lie in
// one another. Further in, the lug's faces run on inside the body by 0.2 mm or more. The lug's top and underside
// are height fields that share the wall's edge points.
// The crown is turned about its own axis and laid along +X, its bronze cap's letter upright when the dial faces up.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, gridGeo, merge, insetPoly, planarUV, rng } from '../../kit/geo.js';
import { D, flankR, lugTop, lugUnder, lugOuterX } from './dims.js';

// NOT IN DIMS: shapes this file chooses, by eye from the maker's front render and the press pictures of the side.
const SEGS = 256;               // steps round the body
const CASE_CH = 0.35;           // the polished chamfer at the flank's top edge (45 degrees)
const CASE_CB = 0.3;            // and at its bottom edge
const SHOULDER_R = 16.5;        // the shoulder is carried in to here, under the bezel
const UNDER_R = D.backR - 0.3;  // the underside is carried in to here, under the case back
const ROOT_Y0 = 11.7;           // the lug's outer side leaves the case's circle here and is on dims' edge by ROOT_Y1:
const ROOT_Y1 = 13.5;           // a fillet in the corner dims has at 12.5, at most 0.06 mm outside that corner
const EDGE_SOFTEN = 0.6;        // dims' outer edge is a run of straight pieces; it is averaged over +-this
const TOP_Y0 = 13.0;            // the lug's top is level with the shoulder as far as here (it comes out from under the
                                // bezel as a wedge on the press pictures; dims' lugTop starts 0.5 lower and falls at once,
                                // which buries the chamfer's first 1.5 mm in the barrel)...
const TOP_BEND = 4.0;           // ...then bends over this length into a straight fall to dims' height at the tip
const SINK = 0.1;               // the body is drawn this much small for a few degrees past each lug's root
const TIP_R_OUT = 1.4;          // the tip's outer corner, in plan
const TIP_R_IN = 0.4;           // and its inner corner
const FACE_Y0 = 15.0;           // the lug's inner face starts here, inside the body
const STEP = 0.12;              // spacing of the wall's sections along the outline
const CH_TIP = 0.2;             // the small chamfer round the tip's top edge
const CH_FACE = 0.1;            // the softened top edge of the inner face
const CH_GROW = 0.6;            // the broad chamfer widens by this much of the lug's distance out from the case's circle
const CH_RATIO = 0.85;          // the lug's broad chamfer falls this much for each mm of its width in plan
const CB_TIP = 0.15;            // the chamfer under the tip, and under the inner face (CH_FACE)
const CHAMFER_BOW = 0.03;       // the polished chamfers are this much proud at mid-width, so they do not mirror one tone
const BURY = 0.3;               // how far a lug's top runs on inside the body
const HOLE_R = 0.45;            // the spring bar's blind hole
const NECK_R = 2.2;             // the crown's neck
const NECK_IN = 0.85;           // the neck starts this far inside D.crownX0, within the flank
const RIM_IN = 0.7;             // the rounded rim beyond the flutes comes this far in towards the cap
const LIP_FALL = 0.05;          // the ring between rim and cap falls this much towards the cap, so it is not a flat mirror
const FLUTE_DEPTH = 0.45;
const FLUTE_HALF = 0.43;        // half the width of a flute at the crown's surface, mm round the crown
const FLUTE_STEPS = 16;         // steps round the crown for each flute
const CAP_GAP = 0.06;           // the dark line between the bronze cap and its steel rim
const CAP_PROUD = 0.15;         // the cap's face above the steel end face [dims: "0.15 proud"]
const A_HIGH = 0.22;            // the letter stands this far above the cap's face
const A_H = 2.45;               // the letter's height, apex to feet
const A_HALF = 24;              // half the angle at its apex, degrees
const A_STROKE = 0.33;          // width of its legs
const A_BAR = [-0.43, -0.15];   // its bar, as heights from the cap's centre
const BUDGET = 62000;           // triangles for this file

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const lerp = (a, b, t) => a + (b - a) * t;
const slopeOf = (f, y) => (f(y + 0.005) - f(y - 0.005)) / 0.01;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

function geoOf(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** Turn every triangle to face the way its corners' normals point. */
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let k = 0; k < ix.length; k += 3) {
    a.fromBufferAttribute(P, ix[k]); b.fromBufferAttribute(P, ix[k + 1]); c.fromBufferAttribute(P, ix[k + 2]);
    b.sub(a); c.sub(a); b.cross(c);
    n.fromBufferAttribute(N, ix[k]).add(a.fromBufferAttribute(N, ix[k + 1])).add(a.fromBufferAttribute(N, ix[k + 2]));
    if (b.dot(n) < 0) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  }
  return g;
}

/** Make a grid's normals point the way ref(row) does: [x, y, z] for each row of the grid. */
function faceOut(g, cols, ref) {
  const N = g.attributes.normal;
  let sum = 0;
  for (let k = 0; k < N.count; k++) { const r = ref(Math.floor(k / cols)); sum += N.getX(k) * r[0] + N.getY(k) * r[1] + N.getZ(k) * r[2]; }
  if (sum < 0) for (let k = 0; k < N.count; k++) N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k));
  return fixWinding(g);
}

/** A copy mirrored into another quarter of the watch. */
function mirrored(g, sx, sy) {
  const out = g.clone(), P = out.attributes.position, N = out.attributes.normal;
  for (let k = 0; k < P.count; k++) { P.setXY(k, sx * P.getX(k), sy * P.getY(k)); N.setXY(k, sx * N.getX(k), sy * N.getY(k)); }
  return fixWinding(out);
}

// ---------------------------------------------------------------------------------------------------------------
// The section shared by the body and the lugs' outer sides: a bottom chamfer, the bowed flank, a top chamfer.
// Insets are measured in from the plan outline, which is the flank's belly.
const FLANK_Z0 = CASE_CB, FLANK_Z1 = D.caseTop - CASE_CH;
const INSET_B = D.caseR - flankR(FLANK_Z0);     // the flank's inset where the bottom chamfer starts, on the body
const INSET_T = D.caseR - flankR(FLANK_Z1);     // and where the top chamfer starts
const BELLY_V = (D.bellyZ - FLANK_Z0) / (FLANK_Z1 - FLANK_Z0);
const flankInset = (v, ib, it) => (v < BELLY_V ? ib * ((BELLY_V - v) / BELLY_V) ** 2 : it * ((v - BELLY_V) / (1 - BELLY_V)) ** 2);
const BODY_TOP_R = D.caseR - INSET_T - CASE_CH; // the shoulder's outer edge
const BODY_UNDER_R = D.caseR - INSET_B - CASE_CB; // the underside's outer edge

/** The body's radius at height z, chamfers included. */
function bodyR(z) {
  if (z > FLANK_Z1) return flankR(FLANK_Z1) - (z - FLANK_Z1);
  if (z < FLANK_Z0) return flankR(FLANK_Z0) - (FLANK_Z0 - z);
  return flankR(z);
}

// Angles round the body: even steps, with the nearest one moved onto each lug's root, so the body has a line of
// points exactly where a lug's wall ends on it.
const ROOT_A = Math.asin(ROOT_Y0 / D.caseR);
const BODY_PHI = (() => {
  const A = [];
  for (let j = 0; j < SEGS; j++) A.push(TAU * j / SEGS);
  for (const root of [ROOT_A, Math.PI - ROOT_A, Math.PI + ROOT_A, TAU - ROOT_A]) A[Math.round(root / TAU * SEGS)] = root;
  A.push(TAU);
  return A;
})();

/** How far inside its true surface the body is drawn at angle phi: nothing, but for a few degrees past a lug's root. */
function sink(phi) {
  const d = (Math.asin(Math.min(1, Math.abs(Math.sin(phi)))) - ROOT_A) * 180 / Math.PI;
  return d <= 0 ? 0 : SINK * Math.min(1, d / 0.6) * (1 - smooth((d - 1.5) / 2.6));
}

/** A run of [r, z] turned about +Z at the body's angles. `upGrain` lays the brushed strokes up and down it. */
function turned(run, upGrain) {
  const reps = Math.round(TAU * D.caseR / BRUSH_TILE), len = [0];
  for (let i = 1; i < run.length; i++) len.push(len[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
  return gridGeo(run.length, SEGS, (i, j, out) => {
    const phi = BODY_PHI[j], r = run[i][0] - sink(phi);
    out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = run[i][1];
  }, (i, j, out) => {
    const round = BODY_PHI[j] / TAU * reps, along = upGrain ? run[i][1] / BRUSH_TILE : len[i] / BRUSH_TILE;
    out[0] = upGrain ? along : round; out[1] = upGrain ? round : along;
  }, { closedJ: true, flip: true });
}

function body(M) {
  const NB = 16, flank = [];
  for (let j = 0; j < NB; j++) { const z = lerp(FLANK_Z0, FLANK_Z1, j / (NB - 1)); flank.push([flankR(z), z]); }
  const b = CHAMFER_BOW * 0.7071 * 0.6;
  const rb = flankR(FLANK_Z0), rt = flankR(FLANK_Z1);
  const chamfers = merge([
    turned([[BODY_UNDER_R, 0], [(BODY_UNDER_R + rb) / 2 + b, CASE_CB / 2 - b], [rb, CASE_CB]], false),
    turned([[rt, FLANK_Z1], [(rt + BODY_TOP_R) / 2 + b, (FLANK_Z1 + D.caseTop) / 2 + b], [BODY_TOP_R, D.caseTop]], false),
  ]);
  const flat = lathe([
    [[UNDER_R, 0], [BODY_UNDER_R, 0]],
    [[BODY_TOP_R, D.caseTop], [SHOULDER_R, D.caseTop]],
  ], { segs: SEGS });
  return [
    part(turned(flank, true), M.brushed, 'case flank'),
    part(chamfers, M.polished, 'case chamfers'),
    part(flat, M.satin, 'case shoulder and underside'),
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// Lugs. Everything below is the lug at 1 o'clock (x > 0, y > 0); the other three are its mirror images.

/**
 * The lug's top at y: level with the shoulder to TOP_Y0, then one rounded sweep (its slope growing evenly over
 * TOP_BEND, then steady) down to dims' height at the tip.
 */
const TOP_SLOPE = (D.caseTop - lugTop(D.lugTipY)) / (D.lugTipY - TOP_Y0 - TOP_BEND / 2);
function topZ(y) {
  const d = Math.abs(y) - TOP_Y0;
  return D.caseTop - TOP_SLOPE * (d <= 0 ? 0 : d < TOP_BEND ? d * d / (2 * TOP_BEND) : d - TOP_BEND / 2);
}

/** The lug's underside. Inside the body's footprint it is lifted a hair, clear of the body's own underside. */
const underZ = (x, y) => lugUnder(y) + 0.03 * (1 - smooth((y - 15) / 0.8)) * (1 - smooth((Math.hypot(x, y) - (BODY_UNDER_R - 0.25)) / 0.25));

// dims' outer edge from ROOT_Y1 to the tip, with its corners between straight pieces averaged away.
const edgeRaw = (y) => (y > 20 ? lugOuterX(20) + (lugOuterX(D.lugTipY) - lugOuterX(20)) * (y - 20) / (D.lugTipY - 20) : lugOuterX(y));
function sideX(y) {
  let s = 0;
  const n = 12;
  for (let k = 0; k <= n; k++) s += edgeRaw(y - EDGE_SOFTEN + 2 * EDGE_SOFTEN * (k / n));
  return s / (n + 1);
}

/**
 * The fillet between the lug's outer side and the case's circle, from the side at ROOT_Y1 (u = 0) to the circle at
 * ROOT_Y0 (u = 1): a curve that leaves both along their own directions and turns one way only.
 */
function rootFillet(side, u) {
  const R = D.caseR, x0 = Math.sqrt(R * R - ROOT_Y0 * ROOT_Y0), x2 = side(ROOT_Y1);
  const m = (side(ROOT_Y1 + 0.02) - x2) / 0.02;                                   // the side's direction, dx/dy
  const a = (x2 - x0 + m * (ROOT_Y0 - ROOT_Y1)) / (-(ROOT_Y0 + m * x0) / R);      // along the circle's tangent to where the two meet
  const cx = x0 - ROOT_Y0 * a / R, cy = ROOT_Y0 + x0 * a / R, v = 1 - u;
  return [v * v * x2 + 2 * u * v * cx + u * u * x0, v * v * ROOT_Y1 + 2 * u * v * cy + u * u * ROOT_Y0];
}

/** Arc of radius r rounding the corner a-v-b: points from the tangent point on v-a to the one on v-b. */
function fillet(a, v, b, r, n) {
  let ax = a[0] - v[0], ay = a[1] - v[1], bx = b[0] - v[0], by = b[1] - v[1];
  const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  ax /= la; ay /= la; bx /= lb; by /= lb;
  const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
  const d = r / Math.tan(half), mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my);
  const cx = v[0] + (mx / ml) * (r / Math.sin(half)), cy = v[1] + (my / ml) * (r / Math.sin(half));
  const s0 = Math.atan2(v[1] + ay * d - cy, v[0] + ax * d - cx);
  let da = Math.atan2(v[1] + by * d - cy, v[0] + bx * d - cx) - s0;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  const out = [];
  for (let k = 0; k <= n; k++) { const t = s0 + da * (k / n); out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}

/**
 * The lug's plan outline as evenly spaced points { x, y, nx, ny, q, s }: from inside the body up the inner face
 * (q 0 to 1), round the inner corner (1 to 2), along the flat of the tip (2 to 3), round the outer corner (3 to 4),
 * down the outer side (4 to 5) and through the root's fillet (5 to 6) to where the side is the case's own circle.
 * (nx, ny) points out of the lug; s is the distance along the outline.
 */
function lugOutline() {
  const inX = D.lugGap / 2, tipY = D.lugTipY, fine = 0.01, pts = [];
  const yA = tipY - TIP_R_IN;
  for (let y = FACE_Y0; y < yA; y += fine) pts.push([inX, y, (y - FACE_Y0) / (yA - FACE_Y0)]);
  for (let k = 0; k <= 40; k++) {
    const t = Math.PI - (Math.PI / 2) * (k / 40);
    pts.push([inX + TIP_R_IN + TIP_R_IN * Math.cos(t), yA + TIP_R_IN * Math.sin(t), 1 + k / 40]);
  }
  const corner = fillet([inX, tipY], [sideX(tipY), tipY], [sideX(tipY - 1), tipY - 1], TIP_R_OUT, 80);
  const x0 = inX + TIP_R_IN, x1 = corner[0][0], nFlat = Math.max(2, Math.ceil((x1 - x0) / fine));
  for (let k = 1; k < nFlat; k++) pts.push([lerp(x0, x1, k / nFlat), tipY, 2 + k / nFlat]);
  corner.forEach((p, k) => pts.push([p[0], p[1], 3 + k / 80]));
  // The corner's arc was fitted to a straight side; ease its small miss into the side over 1.5 mm.
  const yc = corner[80][1], miss = corner[80][0] - sideX(yc);
  const side = (y) => sideX(y) + miss * Math.pow(Math.max(0, 1 - (yc - y) / 1.5), 2);
  for (let y = yc - fine; y > ROOT_Y1; y -= fine) pts.push([side(y), y, 4 + (yc - y) / (yc - ROOT_Y1)]);
  for (let k = 0; k <= 240; k++) { const p = rootFillet(side, k / 240); pts.push([p[0], p[1], 5 + k / 240]); }

  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1], n = Math.round(total / STEP), even = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = total * (i / n);
    while (k < pts.length - 2 && len[k + 1] < s) k++;
    const f = (s - len[k]) / ((len[k + 1] - len[k]) || 1), a = pts[k], b = pts[k + 1];
    even.push({ x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), q: lerp(a[2], b[2], f), s });
  }
  even.forEach((p, i) => {
    const a = even[Math.max(0, i - 1)], b = even[Math.min(n, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty);
    p.nx = -ty / l; p.ny = tx / l;
  });
  even[0].nx = -1; even[0].ny = 0;
  even[n].nx = even[n].x / D.caseR; even[n].ny = even[n].y / D.caseR;
  return even;
}

/**
 * The wall's section at a point of the outline: chamfer sizes and how much of the barrel's bow the flank keeps.
 * The broad chamfer is a cut, so it can only be as much wider than the case's own as the lug stands out from the
 * case's circle (`out`); any wider and the barrel would show through it.
 */
function sectionAt(q, y, out) {
  const full = lerp(D.lugChamfer / 2, D.lugChamfer, clamp01(q - 4));   // 0.45 at the tip's corner, 0.9 at the case
  const u = CH_GROW * out / (full - CASE_CH), grown = u <= 0.6 ? u : u >= 1.4 ? 1 : u - (u - 0.6) * (u - 0.6) / 1.6;   // u, rounded into its limit 1
  const big = CASE_CH + (full - CASE_CH) * grown, slope = lerp(1, CH_RATIO, smooth(out / 0.9));
  let ct, ratio, cb, bow;
  const tall = clamp01((topZ(y) - lugUnder(y)) / D.caseTop), sideBow = Math.pow(tall, 1.5);
  if (q < 1) { ct = CH_FACE; ratio = 1; cb = CH_FACE; bow = 0; }
  else if (q < 3) { const t = (q - 1) / 2; ct = lerp(CH_FACE, CH_TIP, t); ratio = 1; cb = lerp(CH_FACE, CB_TIP, t); bow = 0; }
  else if (q < 4) { const t = smooth(q - 3); ct = lerp(CH_TIP, big, t); ratio = lerp(1, CH_RATIO, t); cb = lerp(CB_TIP, 0.22, t); bow = sideBow * smooth((q - 3.3) / 0.7); }
  else if (q < 5) { ct = big; ratio = slope; cb = lerp(0.22, CASE_CB, q - 4); bow = sideBow; }
  else { ct = big; ratio = slope; cb = CASE_CB; bow = lerp(sideBow, 1, smooth((q - 5.5) / 0.5)); }
  return { ct, ch: ct * ratio, cb, ib: bow * INSET_B, it: bow * INSET_T };
}

/** Triangles between two chains of points that both run from the tip towards the case, as a sheet z(y). */
function sheet(A, B, up, slope, uOf) {
  const V = A.concat(B), nA = A.length, idx = [];
  let i = 0, j = 0;
  while (i < nA - 1 || j < B.length - 1) {
    const stepA = j >= B.length - 1 || (i < nA - 1 && A[i + 1][1] >= B[j + 1][1]);
    const a = i, b = nA + j, c = stepA ? ++i : nA + (++j);
    const p = V[a], q = V[b], r = V[c];
    if (Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) > 1e-10) idx.push(a, b, c);
  }
  const P = [], N = [], U = [], sg = up ? 1 : -1;
  for (const p of V) {
    const m = slope(p[1]), l = Math.hypot(m, 1);
    P.push(p[0], p[1], p[2]); N.push(0, -sg * m / l, sg / l); U.push(uOf(p[1]) / BRUSH_TILE, p[0] / BRUSH_TILE);
  }
  return fixWinding(geoOf(P, N, U, idx));
}

/** The lug at 1 o'clock: its geometries by finish, and what the checks need. */
function lugSolid() {
  const O = lugOutline(), N = O.length;
  const st = O.map((p) => {
    const c = sectionAt(p.q, p.y, p.q < 3 ? 9 : Math.max(0, Math.hypot(p.x, p.y) - D.caseR));
    const bx = p.x - p.nx * (c.ib + c.cb), by = p.y - p.ny * (c.ib + c.cb);
    const tx = p.x - p.nx * (c.it + c.ct), ty = p.y - p.ny * (c.it + c.ct);
    return { ...p, ...c, bx, by, zu: underZ(bx, by), tx, ty, zt: topZ(ty) };
  });
  const at = (r, inset, z, out) => { out[0] = r.x - r.nx * inset; out[1] = r.y - r.ny * inset; out[2] = z; };

  // The wall: its brushed flank, strokes up and down, and the polished chamfers above and below it.
  const NF = 12, NT = 4, NU = 3;
  const flank = faceOut(gridGeo(N, NF, (i, j, out) => {
    const r = st[i], v = j / (NF - 1);
    at(r, flankInset(v, r.ib, r.it), lerp(r.zu + r.cb, r.zt - r.ch, v), out);
  }, (i, j, out) => { const r = st[i]; out[0] = lerp(r.zu + r.cb, r.zt - r.ch, j / (NF - 1)) / BRUSH_TILE; out[1] = r.s / BRUSH_TILE; }), NF, (i) => [st[i].nx, st[i].ny, 0]);
  const chamferTop = faceOut(gridGeo(N, NT, (i, j, out) => {
    const r = st[i], w = j / (NT - 1), l = Math.hypot(r.ct, r.ch), b = CHAMFER_BOW * Math.min(1, r.ct / 0.45) * Math.sin(Math.PI * w);
    at(r, r.it + r.ct * w - b * r.ch / l, r.zt - r.ch * (1 - w) + b * r.ct / l, out);
  }, (i, j, out) => { out[0] = st[i].s / BRUSH_TILE; out[1] = j / (NT - 1); }), NT, (i) => [st[i].nx, st[i].ny, 1]);
  const chamferUnder = faceOut(gridGeo(N, NU, (i, j, out) => {
    const r = st[i], w = j / (NU - 1), b = CHAMFER_BOW * 0.5 * Math.min(1, r.cb / 0.3) * Math.sin(Math.PI * w) * 0.7071;
    at(r, r.ib + r.cb * (1 - w) - b, r.zu + r.cb * w - b, out);
  }, (i, j, out) => { out[0] = st[i].s / BRUSH_TILE; out[1] = j / (NU - 1); }), NU, (i) => [st[i].nx, st[i].ny, -1]);

  // The top and the underside, between the inner face's edge and the outer side's. Beyond the inner face's start
  // the top runs on into the body (BURY inside its surface at the top's own height) and the underside stops under
  // the body's bottom chamfer.
  let apex = 0;
  st.forEach((r, i) => { if (Math.abs(r.q - 2.5) < Math.abs(st[apex].q - 2.5)) apex = i; });
  const inner = st.slice(0, apex + 1).reverse(), outer = st.slice(apex);
  const topIn = inner.map(r => [r.tx, r.ty, r.zt]), underIn = inner.map(r => [r.bx, r.by, r.zu]);
  for (const r of outer) {
    if (r.ty < st[0].ty) {
      const rb = bodyR(r.zt) - BURY, x = Math.sqrt(Math.max(0, rb * rb - r.ty * r.ty));
      topIn.push(x < r.tx - 0.02 ? [x, r.ty, Math.min(r.zt, D.caseTop - 0.03)] : [r.tx, r.ty, r.zt]);   // clear of the shoulder's own face
    }
    if (r.by < st[0].by) {
      const rb = BODY_UNDER_R - 0.15, x = Math.sqrt(Math.max(0, rb * rb - r.by * r.by));
      underIn.push(x < r.bx - 0.02 ? [x, r.by, 0.03] : [r.bx, r.by, r.zu]);
    }
  }
  // Distance along the top's curve, so the grain is not stretched where the top falls away.
  const run = [0];
  for (let k = 1; k <= 260; k++) run.push(run[k - 1] + 0.05 * Math.hypot(1, slopeOf(topZ, 10 + (k - 0.5) * 0.05)));
  const along = (y) => { const a = clamp01((y - 10) / 13) * 260, k = Math.min(259, Math.floor(a)); return run[k] + (run[k + 1] - run[k]) * (a - k); };
  const top = sheet(topIn, outer.map(r => [r.tx, r.ty, r.zt]), true, (y) => slopeOf(topZ, y), along);
  const under = sheet(underIn, outer.map(r => [r.bx, r.by, r.zu]), false, (y) => slopeOf(lugUnder, y), (y) => y);

  // The spring bar's blind hole in the inner face: a dark disc inside a thin polished countersink, both a hair
  // proud of the face.
  const disc = (r0, r1, proud) => {
    const n = 28, P = [], Nn = [], U = [], idx = [], x = D.lugGap / 2 - proud;
    for (let k = 0; k < n; k++) {
      const a = TAU * k / n;
      for (const r of [r0, r1]) { P.push(x, D.barY + r * Math.cos(a), D.barZ + r * Math.sin(a)); Nn.push(-1, 0, 0); U.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)); }
      const k1 = (k + 1) % n;
      idx.push(2 * k, 2 * k + 1, 2 * k1 + 1, 2 * k, 2 * k1 + 1, 2 * k1);
    }
    return fixWinding(geoOf(P, Nn, U, idx));
  };
  return { flank, chamferTop, chamferUnder, top, under, hole: disc(0, HOLE_R, 0.02), holeRim: disc(HOLE_R, HOLE_R + 0.1, 0.02), st };
}

function lugs(M, report) {
  const one = lugSolid(), by = { flank: [], polished: [], top: [], under: [], hole: [] };
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      by.flank.push(mirrored(one.flank, sx, sy));
      by.polished.push(mirrored(one.chamferTop, sx, sy), mirrored(one.chamferUnder, sx, sy), mirrored(one.holeRim, sx, sy));
      by.top.push(mirrored(one.top, sx, sy));
      by.under.push(mirrored(one.under, sx, sy));
      by.hole.push(mirrored(one.hole, sx, sy));
    }
  }
  // This file's own checks of the lug.
  const bad = (text) => report.warnings.push(`case: ${text}`);
  const last = one.st[one.st.length - 1], first = one.st[0];
  if (Math.abs(Math.hypot(last.tx, last.ty) - BODY_TOP_R) > 0.005 || Math.abs(last.zt - D.caseTop) > 0.005 || Math.abs(last.zu) > 0.005 ||
    Math.abs(Math.hypot(last.bx, last.by) - BODY_UNDER_R) > 0.005) bad('the lug\'s section is not the body\'s where it leaves the case\'s circle');
  if (bodyR(first.zt) - Math.hypot(first.x, first.y) < 0.2) bad('the lug\'s inner face does not start 0.2 mm inside the body');
  let fall = true, widest = 0;
  for (let y = 11.5; y < D.lugTipY; y += 0.1) if (topZ(y + 0.1) > topZ(y) + 1e-9) fall = false;
  if (!fall) bad('the lug\'s top does not fall all the way to its tip');
  for (const r of one.st) if (r.q >= 4 && r.y >= D.lugRootY) widest = Math.max(widest, Math.abs(r.x - lugOuterX(r.y)));
  if (widest > 0.12) bad(`the lug's outer side is ${widest.toFixed(2)} mm off the measured edge`);
  if (topZ(D.barY) - D.barZ < HOLE_R + 0.6 || D.barZ - lugUnder(D.barY) < HOLE_R + 0.4) bad('the spring bar\'s hole is not inside the lug');
  return [
    part(merge(by.flank), M.brushed, 'lug sides and inner faces'),
    part(merge(by.polished), M.polished, 'lug chamfers'),
    part(merge(by.top), M.brushed, 'lug tops'),
    part(merge(by.under), M.satin, 'lug undersides'),
    part(merge(by.hole), M.gasket, 'spring bar holes', { cast: false }),
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// Crown.

/** A fine even grain for the frosted cap, as a normal map that tiles. */
function frostMap(M) {
  const S = 128, r = rng(23), h = new Float32Array(S * S), data = new Uint8Array(S * S * 4);
  for (let k = 0; k < S * S; k++) h[k] = r() + r();
  const H = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 0.5, dy = (H(x, y + 1) - H(x, y - 1)) * 0.5, l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
      data[k] = (-dx / l * 0.5 + 0.5) * 255; data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; data[k + 2] = (1 / l * 0.5 + 0.5) * 255; data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = M.maxAniso || 1;
  t.needsUpdate = true;
  return t;
}

/**
 * A raised shape with a hole in it: walls up from z0, a small chamfer, a flat top at z1. `outer` is anticlockwise;
 * faces are flat shaded.
 */
function relief(outer, hole, z0, z1, bevel) {
  const P = [], U = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); U.push(v[0], v[1]); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const zs = z1 - bevel, tops = [];
  for (const loop of [outer, hole.slice().reverse()]) {       // the hole clockwise: its steel is on its left too
    const top = insetPoly(loop, bevel), n = loop.length;
    tops.push(top);
    for (let i = 0; i < n; i++) {
      const p = loop[i], q = loop[(i + 1) % n], s = top[i], t = top[(i + 1) % n];
      quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], zs], [p[0], p[1], zs]);
      quad([p[0], p[1], zs], [q[0], q[1], zs], [t[0], t[1], z1], [s[0], s[1], z1]);
    }
  }
  const all = tops[0].concat(tops[1]), v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(tops[0]), [v2(tops[1])])) {
    const A = all[a], B = all[b], C = all[c];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw) tri([A[0], A[1], z1], [B[0], B[1], z1], [C[0], C[1], z1]); else tri([A[0], A[1], z1], [C[0], C[1], z1], [B[0], B[1], z1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** Farer's letter A, apex up, about the origin: two legs and a bar set high, which leaves a small triangle open. */
function letterA() {
  const top = A_H / 2 + 0.03, foot = top - A_H, tan = Math.tan(A_HALF * Math.PI / 180), th = A_STROKE / Math.cos(A_HALF * Math.PI / 180);
  const out = (y) => (top - y) * tan, inn = (y) => (top - y) * tan - th;
  const outer = [[0, top], [-out(foot), foot], [-inn(foot), foot], [-inn(A_BAR[0]), A_BAR[0]], [inn(A_BAR[0]), A_BAR[0]], [inn(foot), foot], [out(foot), foot]];
  const hole = [[0, top - th / tan], [-inn(A_BAR[1]), A_BAR[1]], [inn(A_BAR[1]), A_BAR[1]]];
  return { outer, hole, reach: Math.hypot(out(foot), foot) };
}

/** Crown: built along +Z from the fluted body's inner face, then laid along +X. */
function crown(M, F, report) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, E = D.crownEndX - D.crownX0, n = D.crownFlutes, rim = E - L;
  // The flutes: round-bottomed cuts that run out to a point at both ends, as a turning cutter leaves them.
  const run = [[R - 0.15, 0], [R - 0.05, 0.07], [R, 0.16]];
  for (const z of [0.24, 0.32, 0.4, 0.5, 0.62, 1.1, L - 0.95, L - 0.8, L - 0.66, L - 0.52, L - 0.4, L - 0.28, L - 0.16, L - 0.05]) run.push([R, z]);
  // The plain rounded rim, and the lip that runs in from it to the cap, falling a little.
  const lipR0 = R - RIM_IN, lipR1 = D.crownCapR + CAP_GAP;
  for (let k = 0; k <= 8; k++) { const t = (Math.PI / 2) * (k / 8); run.push([lipR0 + RIM_IN * Math.cos(t), L + rim * Math.sin(t)]); }
  for (const u of [0.35, 0.7, 1]) run.push([lerp(lipR0, lipR1, u), E - LIP_FALL * u * u]);
  const depthAt = (z) => FLUTE_DEPTH * Math.min(smooth((z - 0.14) / 0.5), smooth((L - 0.03 - z) / 0.8));
  const curve = FLUTE_DEPTH / (FLUTE_HALF * FLUTE_HALF);
  const cut = (phi, z) => {
    if (z > L) return 0;
    const f = phi * n / TAU, x = (f - Math.round(f)) * (TAU / n) * R;   // mm round the crown from the flute's middle
    return Math.max(0, depthAt(z) - curve * x * x);
  };
  const wheel = lathe([run], {
    segs: n * FLUTE_STEPS, phi0: Math.PI / n,
    mod: (r, z, phi) => [r - cut(phi, z), z],
    shade: (r, z, phi) => 1 - 0.55 * cut(phi, z) / FLUTE_DEPTH,
  });
  const capR = D.crownCapR, seat = E - 0.15;
  const plain = lathe([
    [[NECK_R, -NECK_IN], [NECK_R, 0.02]],
    [[NECK_R - 0.05, 0], [R - 0.15, 0]],
    // The wall and floor of the cap's seat.
    [[capR + CAP_GAP, E - LIP_FALL], [capR + CAP_GAP, seat]],
    [[capR + CAP_GAP, seat], [capR - 0.2, seat]],
  ], { segs: 120 });

  // The bronze cap, frosted, and its letter with a smoother top.
  const capTop = E + CAP_PROUD, er = 0.07, edge = [[capR, seat], [capR, capTop - er]];
  for (let k = 1; k <= 5; k++) { const t = (Math.PI / 2) * (k / 5); edge.push([capR - er + er * Math.cos(t), capTop - er + er * Math.sin(t)]); }
  const frosted = F.bronze.clone();
  frosted.name = 'pembroke bronze frosted';
  frosted.roughness = 0.55;
  frosted.normalMap = frostMap(M);
  frosted.normalScale = new THREE.Vector2(0.45, 0.45);
  const capGeo = planarUV(lathe([edge, [[capR - er, capTop], [capR * 0.5, capTop], [0.2, capTop], [0, capTop]]], { segs: 96 }), capR);
  const A = letterA();
  if (A.reach > capR - 0.3) report.warnings.push('case: the crown\'s letter does not fit on its cap');

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(wheel, M.polishedAO, 'crown flutes'), part(plain, M.polished, 'crown neck and end'),
    part(capGeo, frosted, 'crown cap'), part(relief(A.outer, A.hole, capTop - 0.03, capTop + A_HIGH, 0.035), F.bronze, 'crown letter'));
  // The crown's own x, y, z lie along the watch's -z, y, x: seen from 3 o'clock with 12 o'clock up, the letter is
  // upright and reads the right way round. (The press pictures show it with its head to the dial; a screw-down
  // crown stops where its thread does.)
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

/** Checks of the whole part; each failure is a line in the report. */
function check(report, group) {
  const bad = (text) => report.warnings.push(`case: ${text}`);
  const flank = flankR(D.crownZ);
  if (flank - (D.crownX0 - NECK_IN) < 0.2) bad('the crown\'s neck does not start 0.2 mm inside the flank');
  if (D.crownX0 - flank < 0.2) bad('the crown\'s flutes touch the flank');
  if (D.crownZ + D.crownR > D.toothZ0 - 0.1) bad('the crown reaches the bezel\'s teeth');
  if (BODY_TOP_R < D.toothValleyR) bad('the shoulder\'s edge is inside the bezel\'s teeth');
  if (Math.abs(topZ(D.lugTipY) - lugTop(D.lugTipY)) > 0.005) bad('the lug\'s top is not at dims\' height at the tip');
  let triangles = 0, broken = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (/crystal|glass|lens/i.test(o.name)) bad(`a mesh is named "${o.name}"`);
    const p = o.geometry.attributes.position;
    triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let k = 0; k < p.array.length; k++) if (!Number.isFinite(p.array[k])) { broken++; break; }
    const nn = o.geometry.attributes.normal;
    for (let k = 0; k < nn.array.length; k++) if (!Number.isFinite(nn.array[k])) { broken++; break; }
  });
  if (broken) bad(`${broken} of its meshes hold a point or a normal that is not a number`);
  if (triangles > BUDGET) bad(`${Math.round(triangles)} triangles, over the ${BUDGET} budget`);
  report.case = {
    triangles: Math.round(triangles),
    crownEnd: +(D.crownEndX + CAP_PROUD + A_HIGH).toFixed(2),   // the letter's top; the cap's face is 0.22 short of it
    shoulderEdgeR: +BODY_TOP_R.toFixed(3),
  };
}

export async function buildCase({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(...body(M), ...lugs(M, report), crown(M, F, report));
  check(report, group);
  void renderer; void frozen;
  return { group };
}
