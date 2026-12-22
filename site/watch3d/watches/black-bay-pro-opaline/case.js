// The head's steel: the mid-case with its four lugs, the screwed-down crown with its rose, and the dark inside of the case.
//
// Each side of the case is swept along the lug-top curve in even steps of its length. At every step there are three
// points: E on the edge of the brushed top, T under it on the mirror flank (the polished bevel lies between them) and
// a point on the underside straight below T. The flank's normals come from the smooth plan outline, never from its
// facets, so reflections run down it without steps.
//
// The lug's end is slanted in plan: the inner corner reaches furthest, the flank stops 1.05 short of it. slant() does that,
// and every surface of the lug goes through it, so their edges still meet.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, underLugTop, flankX } from './dims.js';
import { rose } from './emblem.js';

// NOT IN DIMS: read off the maker's front (lugs.png, readings x 1.033 at the tips) and the side view (side_l, side_r).
const SLANT = 0.24;                 // [R] the lug's end falls back this much for each mm outwards...
const SLANT_Y0 = 11, SLANT_Y1 = 20.5; // [R] ...growing from nothing at this |y| to all of it at this one
// The polished bevel, from three pictures: seen from above on the maker's front (tips), from 9 o'clock on Worn & Wound's close
// view with its camera solved from the bezel's strokes, and thinning to nothing towards 3 and 9 on the maker's feature-bezel.
// [R] [|y|, width seen from above] and [|y| before the slant, drop below the lug's top, square to its curve]
const WIDTH = [[0, 0.08], [6, 0.08], [8.5, 0.12], [10.3, 0.19], [12.6, 0.28], [15, 0.37], [18, 0.41], [21.5, 0.42], [22.2, 0.49], [22.8, 0.62], [23.12, 0.78]];
const DROP = [[0, 0.11], [6, 0.11], [8.5, 0.14], [10.3, 0.2], [12.6, 0.32], [15, 0.48], [17.7, 0.63], [19, 0.6], [20.5, 0.5], [21.5, 0.42], [22.5, 0.39], [D.lugTipY, 0.42]];
const ROLL = 0.32, ROLL_W = 0.22;   // [R] the flank's edge under the bevel is softly eased: over its last 0.22 mm (the thin light line
                                    // along the lug on the side view) its normals lean this share of the way to the bevel's
// Polished chamfer under the flank: [|y|, how far in, how far down]. Broad beside the back, a hairline at the lug's tip.
const CHAMFER = [[0, 0.35, 0.3], [7, 0.35, 0.3], [14, 0.22, 0.16], [20, 0.1, 0.06], [D.lugTipY, 0, 0]];   // [R]
const UNDER_EASE = 1.6;             // [R] the lugs' underside starts to fall this softly (lugUnder() has a crease at |y| 14)
const CONE_K = 0.353;               // [R] the brushed underside round the back rises this much for each mm outwards from D.backR
const GRAIN = 45 * DEG;             // [R] the lug tops' grain leans this far off the lug's length seen from above, the same from root to tip:
                                    // 44 at the root and 47 near the tip, read at 16 places on each lug of the maker's front.
const GRAIN_Y0 = 3, GRAIN_Y1 = 9;   // [E] beside 3 and 9, all but hidden under the bezel, it swings round to follow the edge
const WALL_R = 18.7;                // [E] round case wall between the lugs, set in under the bezel's foot; the end links reach in to 18.4
const TOP_IN_R = 17.2;              // [E] the case top is carried in to here under the bezel
const UNDER_IN_R = 17.9;            // the underside is carried in to here, 0.3 inside the back's ring
const DARK_R = 17;                  // the dark inside: its wall...
const FLOOR_Z = 0.3;                // ...and its floor
const BULGE = 0.035;                // [E] the flank is very slightly curved from top to bottom: its normals lean this much at the edges
const STEP = 0.2;                   // spacing along the lug-top curve
const INNER_X = D.lugGap / 2;

// NOT IN DIMS: the crown. Along the crown's axis x is the distance from the watch's axis, r the radius.
const CROWN = {
  flutes: 24,        // [R] best fit of equal steps to 16 ridges and 14 valleys on the maker's close-up (feature-bezel)
  backX: 19.95,      // [R] the ridges start here (crown_front.png reads 19.65 at the bezel's scale; the crown lies 5 deeper)
  valleyR: 3.32,     // [R] foot of the flutes: circles fitted to valleys and ridges on the close-up are 0.922 to 1
  backK: 0.8,        // [R] steepness of the cone cut at the back: mm of radius for each mm along the axis...
  frontK: 1.35,      // [R] ...and of the one in front: valleys end 0.21 further out than ridges on both maker's pictures
  coneR: 3.08,       // [R] in front the straight cone ends here and sweeps up in a hollow curve to the disc
  discR: 2.8,        // [R] an ellipse through 14 points of its edge is 0.80 of the ridges' ellipse on the close-up
  collarR: 3.24,     // [R] smooth collar behind the flutes
  collarX: 19.42,    // [R] it ends here; then a dark gap
  gapR: 3.05,        // [E]
  land: 0.05,        // [E] width of the bright edge on each ridge
  discEdgeX: 22.47,  // [R] top of the raised disc's upright edge
  roseD: 4.5,        // [R] over the thorns, which reach 0.81 of the way to the disc's edge
  line: 0.072,       // [R] the rose's lines, as a share of its width: 0.32 mm
  dotR: 0.31,        // [R] the dot in its middle
  rise: 0.14,        // [E] how far they stand out
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
/** Reads column c of a table of [y, ...] rows at y: a smooth curve through the rows that never overshoots them. */
function table(rows, y, c = 1) {
  const n = rows.length, d = (i) => (rows[i + 1][c] - rows[i][c]) / (rows[i + 1][0] - rows[i][0]);
  const m = (i) => (i === 0 ? 0 : i === n - 1 ? d(n - 2) : d(i - 1) * d(i) <= 0 ? 0 : 2 * d(i - 1) * d(i) / (d(i - 1) + d(i)));
  let i = 0;
  while (i < n - 2 && y > rows[i + 1][0]) i++;
  const h = rows[i + 1][0] - rows[i][0], t = clamp01((y - rows[i][0]) / h), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * rows[i][c] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * rows[i + 1][c] + (t3 - t2) * h * m(i + 1);
}

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** A surface through rows of points, turned to face `out(p)`. `normal(i, j, p)` replaces the computed normals,
 *  `color(p)` gives a grey 0..1 as vertex colour. */
function sheet(rows, uv, out, { normal = null, color = null, closedI = false } = {}) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i % rows.length][j], i, j); o[0] = t[0]; o[1] = t[1]; },
    { flip, closedI, color: color ? (i, j, o) => { o[0] = o[1] = o[2] = color(rows[i][j]); } : null });
  let g = make(false), sum = 0;
  const P = g.attributes.position, N = g.attributes.normal;
  for (let k = 0; k < P.count; k++) { const d = out([P.getX(k), P.getY(k), P.getZ(k)]); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) { g.dispose(); g = make(true); }
  if (normal) {
    const M = g.attributes.normal, w = rows[0].length;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) { const n = normal(i, j, rows[i][j]), l = Math.hypot(...n); M.setXYZ(i * w + j, n[0] / l, n[1] / l, n[2] / l); }
  }
  return g;
}

// ---- mid-case and lugs: worked out for x > 0, y >= 0, then turned to the other three quarters ----

const slantAt = (y) => SLANT * smooth((y - SLANT_Y0) / (SLANT_Y1 - SLANT_Y0));
/** Where a point of the straight-ended lug really lies once its end is slanted. */
const slant = (x, y) => y - (x - INNER_X) * slantAt(y);
/** Slope of the flank's plan outline. It stays straight to the lug's end: there is no round corner of lugCornerR. */
const planSlope = (y) => { const h = 1e-3; return y < h ? 0 : (flankX(y + h) - flankX(y - h)) / (2 * h); };
/** x where the slanted line y meets a curve x = f(true y). */
const meet = (f, y) => { let x = f(y); for (let k = 0; k < 30; k++) x = f(slant(x, y)); return x; };
/** The lugs' underside: lugUnder() with its crease rounded off (at most 0.06 lower), the same at the tip. */
const softUnder = (y) => { const v = y - 14, w = UNDER_EASE * clamp01((D.lugTipY - y) / 6); return lugUnder(14 + (v + Math.sqrt(v * v + w * w)) / 2); };
const underZ = (y) => softUnder(y) - table(CHAMFER, y, 2);
const coneZ = (r) => D.backStepZ + (r - D.backR) * CONE_K;

/** The stations along half a side, from the middle to the tip.
 *  y along the unslanted lug, s length along its curve, E and T true points, v T's unslanted y, zu the flank's foot, C the chamfer's inner edge. */
function stations() {
  const fine = 4000, len = [0];
  for (let i = 1; i <= fine; i++) {
    const a = D.lugTipY * (i - 1) / fine, b = D.lugTipY * i / fine;
    len.push(len[i - 1] + Math.hypot(b - a, lugTop(b) - lugTop(a)));
  }
  const total = len[fine], n = Math.round(total / STEP), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = total * i / n;
    while (k < fine - 1 && len[k + 1] < s) k++;
    const y = i === n ? D.lugTipY : D.lugTipY * (k + (s - len[k]) / (len[k + 1] - len[k])) / fine;
    const ex = meet(t => flankX(t) - table(WIDTH, t), y), u = underLugTop(y, table(DROP, y)), v = Math.max(0, u[0]);
    const tx = meet(flankX, v), ty = slant(tx, v), zu = softUnder(v), m = planSlope(ty), l = Math.hypot(1, m), c = table(CHAMFER, v);
    out.push({ y, s, v, zu, n: [1 / l, -m / l],
      E: [ex, slant(ex, y), lugTop(y)], T: [tx, ty, Math.max(u[1], zu + 1e-3)], C: [tx - c / l, ty + c * m / l, underZ(v)] });
  }
  return out;
}

/** How much of its full lean the grain has at y, and how far a grain line has moved sideways since y = 0, seen from above. */
const swing = (y) => smooth((y - GRAIN_Y0) / (GRAIN_Y1 - GRAIN_Y0));
const DRIFT = (() => { const t = [0]; for (let k = 1; k <= 480; k++) t.push(t[k - 1] + Math.tan(GRAIN) * swing((k - 0.5) * 0.05) * 0.05); return t; })();
const drift = (y) => { const f = Math.min(479.999, y / 0.05), k = Math.floor(f); return DRIFT[k] + (DRIFT[k + 1] - DRIFT[k]) * (f - k); };
const inner = (R, y) => Math.max(INNER_X, Math.sqrt(Math.max(0, R * R - y * y)));
const between = (a, b, K) => { const row = []; for (let k = 0; k <= K; k++) row.push(a.map((v, m) => v + (b[m] - v) * k / K)); return row; };

function side(sx, half, shade, NF) {
  const T = BRUSH_TILE, turn = (p, sy) => [sx * p[0], sy * p[1], p[2]];
  // Both halves in one run, tip to tip, so nothing is seamed at 3 and 9 o'clock.
  const run = half.slice(1).reverse().map(q => [q, 1]).concat(half.map(q => [q, -1]));
  const uvSide = (p) => [p[1] / T, p[2] / T];

  // The flank: NF even rows, then a few close ones under its top edge, where it is eased. The lean at a point goes by its
  // distance from that edge, which near the lug's tip runs upright.
  const near = [0.5, 0.32, 0.22, 0.16, 0.1, 0.05, 0], NR = NF + near.length - 1;
  const rowZ = (q, j) => { const h = q.T[2] - q.zu, k = Math.min(1, h / 1.2); return j < NF ? q.zu + (h - near[0] * k) * j / NF : q.T[2] - near[j - NF] * k; };
  const lean = half.map((q, i) => Array.from({ length: NR + 1 }, (_, j) => {
    let d = ROLL_W; const z = rowZ(q, j);
    for (let k = Math.max(1, i - 12); k < Math.min(half.length, i + 40); k++) {
      const a = half[k - 1].T, b = half[k].T, ex = b[1] - a[1], ez = b[2] - a[2], t = clamp01(((q.T[1] - a[1]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez));
      d = Math.min(d, Math.hypot(q.T[1] - a[1] - ex * t, z - a[2] - ez * t));
    }
    return ROLL * (1 - d / ROLL_W);
  }));
  const facet = half.map((q, i) => {                               // the bevel's own normal at each station
    const a = half[Math.max(0, i - 1)], b = half[Math.min(half.length - 1, i + 1)], u = [0, 1, 2].map(m => b.T[m] - a.T[m]), w = [0, 1, 2].map(m => q.E[m] - q.T[m]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) * Math.sign(n[0]);
    return n.map(v => v / l);
  });
  const at = (i) => Math.abs(i - (half.length - 1));               // place in the run to place in the half
  const flank = sheet(run.map(([q, sy]) => { const row = []; for (let j = 0; j <= NR; j++) row.push(turn([q.T[0], q.T[1], rowZ(q, j)], sy)); return row; }), uvSide,
    (p) => [sx, 0.3 * Math.sign(p[1]), 0], { normal: (i, j) => {
      const [q, sy] = run[i], k = at(i), t = lean[k][j], b = facet[k], bulge = BULGE * (2 * (rowZ(q, j) - q.zu) / (q.T[2] - q.zu) - 1);
      return [sx * (q.n[0] + (b[0] - q.n[0]) * t), sy * (q.n[1] + (b[1] - q.n[1]) * t), bulge + (b[2] - bulge) * t];
    }, color: shade });
  const bevel = sheet(run.map(([q, sy]) => between(q.T, q.E, 2).map(p => turn(p, sy))), uvSide, (p) => [sx, 0.3 * Math.sign(p[1]), 1], { color: () => 1 });
  const chamfer = sheet(run.map(([q, sy]) => between(q.C, [q.T[0], q.T[1], q.zu], 2).map(p => turn(p, sy))), uvSide, () => [sx, 0, -1], { color: () => 0.92 });

  // The brushed top. The grain runs outwards and towards the middle on all four lugs, straight as seen from above: v is measured in
  // plan, u along the curve so that its lines do not stretch at the steep tip. It darkens under the bezel's edge, most beside 3 and 9,
  // where only a sliver shows in the bezel's shadow.
  const cg = Math.cos(GRAIN), sg = Math.sin(GRAIN), K = 6;
  const nearBezel = (p) => 1 - 0.38 * Math.exp(-(((Math.hypot(p[0], p[1]) - D.bezelFootR) / 0.55) ** 2)) - 0.1 * smooth((p[2] - 6) / 1.2) - 0.25 * (1 - smooth((Math.abs(p[1]) - 6) / 6));
  const top = [1, -1].map(sy => sheet(half.map(q => {
    const x0 = inner(TOP_IN_R, q.y), row = [];
    for (let k = 0; k <= K; k++) { const x = x0 + (q.E[0] - x0) * k / K; row.push([sx * x, sy * slant(x, q.y), q.E[2]]); }
    return row;
  }), (p, i) => { const x = Math.abs(p[0]); return [sy * (half[i].s * cg - x * sg * swing(half[i].y)) / T, (x + drift(Math.abs(p[1]))) * cg / T]; }, () => [0, 0, 1], {
    normal: (i, j, p) => {
      const { y } = half[i], h = 1e-3, x = Math.abs(p[0]), k = (slant(x, y + h) - slant(x, y - h)) / (2 * h), m = lugSlope(y);
      return [-sx * m * slantAt(y), -sy * m, k];                     // across the slanted rows and down the curve
    }, color: nearBezel }));

  // The underside of the lugs, brushed along them; its last row closes it to the tip's own edge.
  const line = (y, x0, x1, z, sy) => { const row = []; for (let k = 0; k <= K; k++) { const x = x0 + (x1 - x0) * k / K; row.push([sx * x, sy * slant(x, y), z]); } return row; };
  const under = [1, -1].map(sy => {
    const rows = half.map(q => { const r = line(q.v, inner(UNDER_IN_R, q.v), q.C[0], q.C[2], sy); r[K] = turn(q.C, sy); return r; }), tip = half[half.length - 1];
    const last = line(tip.y, INNER_X, INNER_X + (tip.E[0] - INNER_X) * K / (K - 1), tip.E[2], sy);
    last[K] = turn(tip.C, sy); rows.push(last);
    return sheet(rows, (p) => [p[1] / T, p[0] / T], () => [0, 0, -1],
      { normal: (i, j, p) => { const h = 0.01, y = Math.abs(p[1]); return [0, sy * (underZ(y + h) - underZ(Math.max(0, y - h))) / (2 * h), -1]; } });
  });

  // The lugs' inner faces, against the end links.
  const y0 = Math.sqrt(WALL_R * WALL_R - INNER_X * INNER_X) - 0.3, faces = [1, -1].map(sy => sheet(
    half.filter(q => q.y > y0).map(q => between([sx * INNER_X, sy * q.y, underZ(q.y)], [sx * INNER_X, sy * q.y, q.E[2]], K)),
    uvSide, () => [-sx, 0, 0], { normal: () => [-sx, 0, 0] }));

  // Round the back the underside is a shallow cone, brushed round. It ends at the chamfer, or runs up into the lug.
  const edge = run.map(([q, sy]) => turn(q.C, sy)), polar = edge.map(p => [Math.atan2(p[1], sx * p[0]), Math.hypot(p[0], p[1])]);
  const edgeR = (a) => { let i = 0; while (i < polar.length - 2 && polar[i + 1][0] > a) i++; const [a0, r0] = polar[i], [a1, r1] = polar[i + 1]; return r0 + (r1 - r0) * clamp01((a - a0) / (a1 - a0)); };
  const span = Math.acos(INNER_X / 20.2), cone = [];
  for (let i = 0; i <= 90; i++) {
    const a = span * (1 - 2 * i / 90), r1 = Math.min(20.2, edgeR(a)), r0 = Math.min(r1, Math.max(UNDER_IN_R, INNER_X / Math.cos(a)));
    cone.push([0, 0.5, 1].map(f => { const r = r0 + (r1 - r0) * f; return [sx * r * Math.cos(a), r * Math.sin(a), coneZ(r) - 0.004]; }));
  }
  const round = sheet(cone, (p) => [Math.atan2(p[1], sx * p[0]) * 18.6 / T, Math.hypot(p[0], p[1]) / T], () => [0, 0, -1],
    { normal: (i, j, p) => { const r = Math.hypot(p[0], p[1]); return [CONE_K * p[0] / r, CONE_K * p[1] / r, -1]; } });
  return { polished: merge([flank, bevel, chamfer]), top: merge(top), under: merge([...under, round]), faces: merge(faces) };
}

function body(M, F, report, checks) {
  const half = stations(), tip = half[half.length - 1];
  for (let i = 1; i < half.length; i++) {
    if (half[i].T[1] < half[i - 1].T[1] - 1e-6 || half[i].E[1] < half[i - 1].E[1] - 1e-6) { report.warnings.push(`case: an edge folds back at y ${half[i].y.toFixed(1)}`); break; }
  }
  for (const q of half) if (q.E[0] >= q.T[0]) { report.warnings.push(`case: the bevel has no width at y ${q.y.toFixed(1)}`); break; }
  checks.lugTip = { top: tip.E.map(v => +v.toFixed(2)), flank: tip.T.map(v => +v.toFixed(2)) };
  if (!(tip.E[0] - INNER_X > 1.4)) report.warnings.push(`case: the brushed top is only ${(tip.E[0] - INNER_X).toFixed(2)} mm wide at the lug's tip`);
  // The cone round the back may not hang below the chamfer it ends at.
  for (const q of half) {
    const r = Math.hypot(q.C[0], q.C[1]);
    if (r < 20.2 && coneZ(r) - 0.004 < q.C[2] - 0.02) { report.warnings.push(`case: the underside hangs ${(q.C[2] - coneZ(r)).toFixed(3)} below its chamfer at y ${q.y.toFixed(1)}`); break; }
  }
  // Contact shade on the flank round the crown, which the painted room cannot mirror. Never below 0.45: polished steel stays alive.
  const shade = (p) => { const d = Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - CROWN.collarR); return 1 - 0.55 * Math.exp(-(d * d) / 0.7); };
  const right = side(1, half, shade, 24), left = side(-1, half, () => 1, 8);

  // The round wall between the lugs, brushed upright. It also closes the step between the falling lug tops and the bezel.
  const wallTop = D.caseTop + 0.02, foot = coneZ(WALL_R), T = BRUSH_TILE, rows = [];
  for (let i = 0; i < 200; i++) {
    const a = TAU * i / 200, c = Math.cos(a), s = Math.sin(a);
    rows.push([[WALL_R - 0.12, foot - 0.04], [WALL_R, foot + 0.1], [WALL_R, 3], [WALL_R, 6], [WALL_R, wallTop]].map(([r, z]) => [r * c, r * s, z]));
  }
  const wall = sheet(rows, (p, i) => [p[2] / T, i / 200 * TAU * WALL_R / T], (p) => [p[0], p[1], 0], {
    closedI: true, normal: (i, j, p) => [p[0] / WALL_R, p[1] / WALL_R, j === 0 ? -0.6 : 0], color: (p) => 0.85 - 0.5 * smooth((p[2] - 5.4) / 1.4) });
  const floors = [1, -1].map(sy => {
    const rows = [], a0 = Math.acos(INNER_X / WALL_R) - 0.03, a1 = Math.PI - a0;
    for (let i = 0; i <= 50; i++) { const a = a0 + (a1 - a0) * i / 50; rows.push([UNDER_IN_R, WALL_R - 0.12].map(r => [r * Math.cos(a), sy * r * Math.sin(a), coneZ(r) - (r > 18 ? 0.04 - 0.02 * CONE_K : 0)])); }
    return sheet(rows, (p) => [Math.atan2(p[1], p[0]) * 18.4 / T, Math.hypot(p[0], p[1]) / T], () => [0, 0, -1]);
  });

  const dark = M.dark.clone();
  dark.name = 'caseInside'; dark.side = THREE.DoubleSide;
  // floor, wall, and a ring that closes the hairline between case and bezel, which would let light through beside the wall
  const inside = lathe([[[0, FLOOR_Z], [18, FLOOR_Z]], [[DARK_R, FLOOR_Z], [DARK_R, D.seatZ - 0.05]], [[WALL_R - 0.15, D.caseTop - 0.3], [WALL_R - 0.15, D.bezelZ0 + 0.1]]], { segs: 128 });
  return [
    part(merge([right.polished, left.polished]), F.steelAO, 'case flanks and bevels'),
    part(merge([right.top, left.top]), M.brushedAO, 'lug tops'),
    part(merge([right.under, left.under, ...floors]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.brushed, 'lug inner faces'),
    part(wall, M.brushedAO, 'case wall'),
    part(inside, dark, 'case inside', { cast: false }),
  ];
}

// ---- crown ----

/** A list of triangles with their own normals, uvs and greys. */
function soup() {
  const P = [], N = [], U = [], C = [];
  const tri = (pts, ns, uvs, cs) => { for (let k = 0; k < 3; k++) { P.push(...pts[k]); N.push(...ns[k]); U.push(...uvs[k]); C.push(cs[k], cs[k], cs[k]); } };
  return {
    /** Four corners in order round the face; it is turned to agree with its first normal. */
    quad(p, n, uv, c) {
      const [a, b, d] = [p[0], p[1], p[2]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], o = x[0] * n[0][0] + x[1] * n[0][1] + x[2] * n[0][2] < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3];
      const pick = (l, i) => [l[o[0]], l[o[i]], l[o[i + 1]]];
      for (const i of [1, 2]) tri(pick(p, i), pick(n, i), pick(uv, i), pick(c, i));
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      return g;
    },
  };
}

/** Crown, built along +Z with z the distance from the watch's axis, then laid along +X. One row of V flutes, cut off
 *  by a cone at each end; the zigzag where cone meets flute is worked out, not left to the mesh. */
function crown(M, F, report, checks) {
  const R = D.crownR, { valleyR: V, coneR, flutes, backX, backK, frontK, collarR, collarX, gapR, land, discEdgeX } = CROWN, frontX = D.crownFrontX;
  const front = (r) => frontX + (R - r) / frontK, back = (r) => backX - (R - r) / backK, T = BRUSH_TILE;
  if (back(collarR) < collarX || collarX > D.crownX1 || back(collarR) - D.crownX0 < 0.1) report.warnings.push('crown: no room for the collar behind the flutes');
  if (front(coneR) > D.crownDiscX) report.warnings.push('crown: the front cone passes the foot of its disc');
  if (Math.sqrt(D.caseR ** 2 - gapR ** 2) < D.crownX0 - 0.4) report.warnings.push('crown: the dark gap does not reach the flank');
  const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const coneN = (a, k, sz) => { const l = Math.hypot(1, 1 / k); return [Math.cos(a) / l / k, Math.sin(a) / l / k, sz / l]; };
  const brushed = soup(), bright = soup(), angles = [], pitch = TAU / flutes, K = 4, NL = 4, tone = (r) => 0.3 + 0.7 * clamp01((r - V) / (R - V));
  for (let f = 0; f < flutes; f++) {
    const a0 = f * pitch, half = pitch / 2 - land / 2 / R, v = at(V, a0, 0);
    for (const s of [-1, 1]) {
      // One flat face of a flute, from its valley at a0 up to the ridge. Its grain runs along the crown's axis.
      const c = at(R, a0 + s * half, 0);
      let n = [c[1] - v[1], v[0] - c[0], 0]; const l = Math.hypot(n[0], n[1]); n = n.map(q => q / l);
      if (n[0] * Math.cos(a0) + n[1] * Math.sin(a0) < 0) n = n.map(q => -q);
      const col = [];
      for (let k = 0; k <= K; k++) { const x = v[0] + (c[0] - v[0]) * k / K, y = v[1] + (c[1] - v[1]) * k / K; col.push({ x, y, r: Math.hypot(x, y), a: Math.atan2(y, x), w: l * k / K }); }
      angles.push(...col.map(o => (o.a + TAU) % TAU));
      for (let k = 0; k < K; k++) {
        const p = col[k], q = col[k + 1], off = f * 1.37 + (s > 0 ? 0.6 : 0);
        const strip = (o) => [back(o.r), front(o.r)].map(z => [o.x, o.y, z]), [p0, p1] = strip(p), [q0, q1] = strip(q);
        for (let m = 0; m < NL; m++) {
          const mix = (a, b, t) => [a[0], a[1], a[2] + (b[2] - a[2]) * t], ps = [mix(p0, p1, m / NL), mix(q0, q1, m / NL), mix(q0, q1, (m + 1) / NL), mix(p0, p1, (m + 1) / NL)];
          brushed.quad(ps, [n, n, n, n], ps.map((o, i) => [o[2] / T + f * 0.31, (off + (i === 1 || i === 2 ? q.w : p.w)) / T]), [tone(p.r), tone(q.r), tone(q.r), tone(p.r)]);
        }
        const plain = (ps) => ps.map(o => [o[0] / T, o[1] / T]);
        const fc = [[p.x, p.y, front(p.r)], [q.x, q.y, front(q.r)], at(coneR, q.a, front(coneR)), at(coneR, p.a, front(coneR))], fp = coneN(p.a, frontK, 1), fq = coneN(q.a, frontK, 1);
        bright.quad(fc, [fp, fq, fq, fp], plain(fc), [1, 1, 1, 1]);
        const bc = [[p.x, p.y, back(p.r)], [q.x, q.y, back(q.r)], at(collarR, q.a, back(collarR)), at(collarR, p.a, back(collarR))], bp = coneN(p.a, backK, -1), bq = coneN(q.a, backK, -1);
        bright.quad(bc, [bp, bq, bq, bp], plain(bc), [0.75, 0.75, 0.6, 0.6]);
      }
    }
    const b0 = a0 + half, b1 = a0 + pitch - half, m0 = [Math.cos(b0), Math.sin(b0), 0], m1 = [Math.cos(b1), Math.sin(b1), 0], z4 = [[0, 0], [0, 0], [0, 0], [0, 0]], one = [1, 1, 1, 1];
    bright.quad([at(R, b0, backX), at(R, b1, backX), at(R, b1, frontX), at(R, b0, frontX)], [m0, m1, m1, m0], z4, one);
    const c0 = coneN(b0, frontK, 1), c1 = coneN(b1, frontK, 1), d0 = coneN(b0, backK, -1), d1 = coneN(b1, backK, -1);
    bright.quad([at(R, b0, frontX), at(R, b1, frontX), at(coneR, b1, front(coneR)), at(coneR, b0, front(coneR))], [c0, c1, c1, c0], z4, one);
    bright.quad([at(R, b0, backX), at(R, b1, backX), at(collarR, b1, back(collarR)), at(collarR, b0, back(collarR))], [d0, d1, d1, d0], z4, [0.75, 0.75, 0.6, 0.6]);
  }

  // The cone sweeps up in a hollow curve to the disc's upright edge; then a rounded corner and a very slightly domed face.
  const zc = front(coneR), rd = CROWN.discR, ctrl = [rd + 0.04, zc + (coneR - rd - 0.04) / frontK], hollow = [], corner = [], dome = [];
  for (let k = 0; k <= 10; k++) { const t = k / 10, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; hollow.push([a * coneR + b * ctrl[0] + c * rd, a * zc + b * ctrl[1] + c * (D.crownDiscX + 0.09)]); }
  const rc = 0.06, edgeR = rd - rc, end = D.crownX1 - CROWN.rise, z0 = discEdgeX + rc, domeZ = (r) => z0 + (end - z0) * (1 - (r / edgeR) ** 2);
  for (let k = 0; k <= 6; k++) { const t = 90 * DEG * k / 6; corner.push([edgeR + rc * Math.cos(t), discEdgeX + rc * Math.sin(t)]); }
  for (let k = 0; k <= 12; k++) { const r = edgeR * (1 - k / 12); dome.push([r, domeZ(r)]); }
  const lit = () => 1, disc = lathe([[[rd, D.crownDiscX + 0.09], [rd, discEdgeX]], corner, dome], { segs: 144, shade: lit });
  // The hollow stands on the very points where the cone's faces end, so no crack shows between them.
  const around = angles.sort((a, b) => a - b).filter((a, i, l) => (i ? a - l[i - 1] > 1e-6 : a < TAU - 1e-6));
  const sweep = sheet(around.map(a => hollow.map(([r, z]) => at(r, a, z))), (p) => [p[0] / T, p[1] / T], () => [0, 0, 1], {
    closedI: true, color: lit, normal: (i, j, p) => {
      const u = hollow[Math.max(0, j - 1)], v = hollow[Math.min(hollow.length - 1, j + 1)], l = Math.hypot(p[0], p[1]);
      return [p[0] / l * (v[1] - u[1]), p[1] / l * (v[1] - u[1]), u[0] - v[0]];
    } });
  const collar = lathe([[[gapR - 0.1, collarX], [collarR, collarX]], [[collarR, collarX], [collarR, back(collarR) + 0.03]]], { segs: 96, shade: () => 0.7 });
  const gap = lathe([[[gapR, 18.8], [gapR, back(collarR)]]], { segs: 72 });

  // The rose in relief: a lobe towards the dial once the crown is laid along +X. Lines are rounded ridges.
  const { rise, line: pen } = CROWN, drawn = rose(CROWN.roseD, pen, 20), turn = ([x, y]) => [-y, x];
  const zAt = (p, h) => [p[0], p[1], domeZ(Math.hypot(p[0], p[1])) + h], flat = (p) => [p[0] / T, p[1] / T], up = () => [0, 0, 1];
  const ridge = (A, B, closedI) => sheet(A.map((a, i) => {
    const p = turn(a), q = turn(B[i]);
    return [0, 0.18, 0.5, 0.82, 1].map(f => zAt([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], -0.012 + (rise + 0.012) * Math.sin(Math.PI * f)));
  }), flat, up, { closedI, color: lit });
  const relief = [ridge(drawn.rim.outer, drawn.rim.inner, true), ridge(drawn.heart.outer, drawn.heart.inner, true)];
  for (const d of drawn.dashes) {                                // the short dashes have rounded ends
    const n = d.length / 2, A = d.slice(0, n), B = d.slice(n).reverse(), side = (P, Q) => P.map((p, i) => {
      const e = 0.5 - 0.5 * Math.sqrt(1 - Math.min(1, Math.abs(2 * i / (n - 1) - 1)) ** 4);
      return [p[0] + (Q[i][0] - p[0]) * e, p[1] + (Q[i][1] - p[1]) * e];
    });
    relief.push(ridge(side(A, B), side(B, A), false));
  }
  relief.push(lathe([[0, 1, 2, 3, 4, 5, 6].map(k => { const t = (k / 6) * 90 * DEG, r = CROWN.dotR * Math.cos(t); return [r, domeZ(r) - 0.012 + (rise + 0.012) * Math.sin(t)]; })], { segs: 28, shade: lit }));
  const star = soup(), sub = (a, b) => a.map((v, i) => v - b[i]);
  for (const th of drawn.thorns) {
    const pts = th.map(turn), mid = zAt([pts[2][0] * 0.82, pts[2][1] * 0.82], rise);
    pts.push([pts[2][0] * 0.64, pts[2][1] * 0.64]);              // the short point on the inside, as on the crown
    for (let i = 0; i < pts.length; i++) {
      const a = zAt(pts[i], -0.012), b = zAt(pts[(i + 1) % pts.length], -0.012), e = sub(b, a), g = sub(mid, a);
      let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const l = Math.hypot(...n) * Math.sign(n[2]); n = n.map(q => q / l);
      star.quad([a, b, mid, mid], [n, n, n, n], [a, b, mid, mid].map(flat), [1, 1, 1, 1]);
    }
  }
  if (end < z0 + 0.02) report.warnings.push('crown: its end is hollow, not domed');
  if (end + rise > D.crownX1 + 0.005) report.warnings.push(`crown: the rose stands out to ${(end + rise).toFixed(2)}, past ${D.crownX1}`);
  checks.flutes = flutes;
  const g = new THREE.Group();
  g.name = 'crown';
  // Grey steel, softly blurred, with a faint grain along the flutes. The kit's brushed steel drew its scratches too coarse on faces this
  // small, and took the studio's warm floor. Under 0.2 rough, so that F.steelAO keeps its dim fill in the display case.
  const flute = F.steelAO.clone();
  flute.name = 'crown flutes'; flute.roughness = 0.17;
  if (M.brushed.normalMap) { flute.normalMap = M.brushed.normalMap; flute.normalScale = new THREE.Vector2(0.07, 0.07); }
  g.add(part(brushed.geometry(), flute, 'crown flutes'), part(bright.geometry(), F.steelAO, 'crown ridges and cones'),
    part(merge([disc, sweep, collar]), F.steelAO, 'crown end and collar'), part(gap, M.gasket, 'crown gap', { cast: false }),
    part(merge(relief), F.steelAO, 'crown rose', { cast: false }), part(star.geometry(), F.steelAO, 'crown rose thorns', { cast: false }));
  g.rotation.y = Math.PI / 2;                                    // z along the axis becomes +X; what was -x points at the dial's side
  g.position.set(0, 0, D.crownZ);
  return g;
}

export function buildCase({ M, F, report }) {
  const group = new THREE.Group(), checks = {};
  group.name = 'head';
  group.add(...body(M, F, report, checks), crown(M, F, report, checks));
  let own = 0;
  group.traverse(o => { if (o.isMesh) own += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  checks.triangles = own;
  if (own > 150000) report.warnings.push(`case: ${own} triangles, over 150000`);
  report.case = checks;
  return { group, dispose() { group.traverse(o => { if (o.isMesh && (o.material.name === 'caseInside' || o.material.name === 'crown flutes')) o.material.dispose(); }); } };
}
