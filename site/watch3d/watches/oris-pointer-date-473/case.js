// The Big Crown's mid-case with its four lugs, the spring bars and the big crown: the steel between D.caseUnder and D.bezelZ0.
//
// The outline of the case is ONE closed line of stations, anticlockwise from 3 o'clock: round the flank, down the lug's outer
// side, across its tip, back up its inner face, through a small round into the wall between the lugs, and so on. A station
// gives a point for every v, 0 at its top edge to 1 at its foot, and every sheet is cut from that one line:
//   flank   each side in one piece, from lug tip past 3 (or 9) o'clock to lug tip, so there is no joint at a lug's root
//   top     the lug tops, a turned surface (dims.js, lugTopR), with a small round to the walls (CREASE)
//   foot    a narrow polished bevel, then the polished underside
// Neighbouring sheets use the same edge points, so they close exactly and keep crisp edges.
// The crown is built round +Z and then laid along +X.
//
// Short cuts: no spring bar holes (they face the strap); the crown's engraving is cut 0.1 deep with straight walls; the
// flank's section between case and lug is a blend, since no picture shows this case from the side.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, insetPoly, merge } from '../../kit/geo.js';
import { D, flankR, lugTop, lugTopR, lugUnder, lugOuterX } from './dims.js';
import { orisAt } from './emblem.js';

// NOT IN DIMS: the flank's foot against the crease above it, by |y|: further outside it towards the tip. Read from ROOT1 on.
// [R] mean of the 1 and 5 o'clock lugs on the close picture and on the straight front one, each good to about 0.3.
const LEAN = [[13.5, -0.1], [15, 0.04], [17, 0.16], [19, 0.26], [21, 0.38], [22.75, 0.44]];
const FLANK_BOW = 0.05;         // [E] the lug flank's slight belly
const ROOT0 = 8.4, ROOT1 = 16;  // [R] the flank leaves the case's circle at the first |y| and is on lugOuterX by the second
const TIP_LEAN = 0.7;           // NOT IN DIMS: [R] the tip's foot is this much nearer the case than its top
const TIP_BOW = 0.07;           // [R] its end is very slightly round in plan
const CREASE = 0.1;             // the round between top and walls
const BEVEL = 0.22;             // NOT IN DIMS: [R] the polished bevel round the foot, on the maker's picture of the back
const UNDER_BOW = 0.07;         // [E] the underside is this much round across a lug: its reflections curl at the edges on that picture
const CORNER_OUT = 0.2, CORNER_IN = 0.12;   // [R] the tip's upright corners
const FILLET = 0.35;            // NOT IN DIMS: [R] the inner corner between lug and case wall
const WALL_TOP = D.caseTop - 0.11;          // the flank stops short of the bezel: the thin black line
const LIFT = WALL_TOP - lugTopR(19);        // under the bezel the lug's top climbs to the flank's top edge
const UNDER_R = 17.0;           // the underside is carried in to here, under the case back
const CROWN_X0 = 19.53, CROWN_X1 = 22.08;   // NOT IN DIMS: [R] dims has 19.35 and 22.2; the flutes' points stand at 19.6 and 22.05 on the close picture
const FLUTE = 0.28;             // [E] depth of a flute, from the length of its pointed ends on the straight front picture
const DISC_R = 3.28, ENGRAVE = 0.1, CROWN_CAP = 1.19, THIN = 0.045, CROWN_GAP = 0.12;   // NOT IN DIMS: [R] the disc (dims 3.3);
                                // ORIS, once thinned by THIN all round, 1.1 high and 4.65 long: lighter strokes, set wider than on the dial

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const bez = (a, c, b, t) => a.map((_, i) => (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i]);
const table = (T, a) => { let i = 1; while (i < T.length - 1 && a > T[i][0]) i++; const [p, q] = [T[i - 1], T[i]]; return mix(p[1], q[1], clamp01((a - p[0]) / (q[0] - p[0]))); };
const X_IN = D.lugGap / 2;

/** Height of the lug's top, and of the underside, at a point of the plan. */
const topZ = (x, y) => lugTopR(Math.hypot(x, y)) + LIFT * (1 - smooth(7.5, 11.5, Math.abs(y)));
const underZ = (x, y) => {
  const a = Math.abs(y), u = 2 * clamp01((Math.abs(x) - X_IN) / (lugOuterX(a) + 0.2 - X_IN)) - 1;
  return D.caseUnder + (lugUnder(a) - D.caseUnder + UNDER_BOW * u * u) * smooth(18.3, 20, Math.hypot(x, y));
};

/* ---------- the outline ---------- */

// x of the flank at height y, v of the way down. Up to ROOT0 the case's own turned section; from ROOT1 the lug's: dims'
// crease with LEAN below it; a cubic between them that keeps both slopes, for each v by itself.
function flankX(y, v) {
  const onCase = (a) => { const r = flankR(mix(WALL_TOP, D.caseUnder + BEVEL, v)); return Math.sqrt(r * r - a * a); };
  const onLug = (a) => lugOuterX(a) + table(LEAN, a) * v + FLANK_BOW * 4 * v * (1 - v);
  if (y <= ROOT0) return onCase(y);
  if (y >= ROOT1) return onLug(y);
  const h = ROOT1 - ROOT0, t = (y - ROOT0) / h, e = 0.05, a = onCase(ROOT0), b = onLug(ROOT1);
  const ma = (a - onCase(ROOT0 - e)) / e * h, mb = (onLug(ROOT1 + e) - b) / e * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * mb;
}

const tipShift = (v) => TIP_LEAN * Math.pow(v, 1.3);
const lean = (y, v) => y - tipShift(v) * smooth(16.5, D.lugTipOuterY, y);
const cornerOut = (v) => { const y = lean(D.lugTipOuterY, v); return [flankX(y, v), y]; };
const cornerIn = (v) => [X_IN, D.lugTipY - tipShift(v)];
const tipAt = (v, t) => { const a = cornerOut(v), b = cornerIn(v), l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = TIP_BOW * 4 * t * (1 - t); return [mix(a[0], b[0], t) - (a[1] - b[1]) / l * s, mix(a[1], b[1], t) + (b[0] - a[0]) / l * -s]; };

const N_CASE = 20, N_LUG = 30, N_CORNER = 5, N_TIP = 6, N_FILLET = 7, N_WALL = 48;   // steps along each piece of the outline
const N_ACROSS = 2 * N_CORNER + N_TIP;

/** The stations of one quarter, 3 o'clock to the wall under 12: functions of v that give [x, y]. */
function quarter() {
  const S = [];
  for (let i = 0; i <= N_CASE; i++) { const a = i / N_CASE * ROOT0; S.push((v) => [flankX(a, v), a]); }
  const y1 = D.lugTipOuterY - CORNER_OUT;
  for (let i = 1; i <= N_LUG; i++) { const y = mix(ROOT0, y1, i / N_LUG); S.push((v) => { const q = lean(y, v); return [flankX(q, v), q]; }); }
  const width = Math.hypot(...cornerOut(0).map((c, i) => c - cornerIn(0)[i])), tO = CORNER_OUT / width, tI = 1 - CORNER_IN / width;
  const last = S[S.length - 1], inner = (v) => [X_IN, lean(D.lugTipY - CORNER_IN, v)];
  for (let i = 1; i <= N_CORNER; i++) S.push((v) => bez(last(v), cornerOut(v), tipAt(v, tO), i / N_CORNER));
  for (let i = 1; i <= N_TIP; i++) S.push((v) => tipAt(v, mix(tO, tI, i / N_TIP)));
  for (let i = 1; i <= N_CORNER; i++) S.push((v) => bez(tipAt(v, tI), cornerIn(v), inner(v), i / N_CORNER));
  // the fillet: a round of FILLET that touches the inner face and the case's wall, whose radius changes with height
  const wallR = (v) => flankR(mix(lugTopR(19), D.caseUnder + BEVEL, v)), mid = (v) => { const r = wallR(v) + FILLET, x = X_IN - FILLET; return [x, Math.sqrt(r * r - x * x)]; };
  const N = N_LUG - N_FILLET;
  for (let i = 1; i <= N; i++) S.push((v) => [X_IN, mix(inner(v)[1], mid(v)[1], i / N)]);
  for (let i = 1; i <= N_FILLET; i++) S.push((v) => { const [x, y] = mid(v), a = -(Math.PI - Math.atan2(y, x)) * i / N_FILLET; return [x + FILLET * Math.cos(a), y + FILLET * Math.sin(a)]; });
  return S;
}

/** The whole outline, and where in it each quarter's station k stands. */
function outline() {
  const q = quarter(), n = q.length, S = [];
  const add = (sx, sy, k) => S.push({ at: (v) => { const [x, y] = q[k](v); return [sx * x, sy * y]; } });
  const wall = (sy) => {   // from one lug's fillet to the other's, on the case's own section
    const [x, y] = q[n - 1](0), a = Math.atan2(y, x), from = sy > 0 ? a : Math.PI + a, span = Math.PI - 2 * a;
    for (let i = 1; i < N_WALL; i++) S.push({ wall: true, at: (v) => { const r = flankR(mix(WALL_TOP, D.caseUnder + BEVEL, v)), t = from + span * i / N_WALL; return [r * Math.cos(t), r * Math.sin(t)]; } });
  };
  for (let k = 0; k < n; k++) add(1, 1, k);
  wall(1);
  for (let k = n - 1; k >= 0; k--) add(-1, 1, k);
  for (let k = 1; k < n; k++) add(-1, -1, k);
  wall(-1);
  for (let k = n - 1; k > 0; k--) add(1, -1, k);
  const b = n + N_WALL - 1, c = b + n - 1, d = c + n - 1 + N_WALL;
  const where = { '1,1': (k) => k, '-1,1': (k) => b + n - 1 - k, '-1,-1': (k) => c + k, '1,-1': (k) => (k ? d + n - 1 - k : S.length) };
  return { S, n, where };
}

/* ---------- sheets ---------- */

/** The outline P moved in by d. Round a corner tighter than d the moved line would cross itself: there it ends in one point.
 *  corners: [last station before a corner, first one after it]. */
function inset(P, d, corners) {
  const I = insetPoly(P, d), N = P.length, at = (i) => (i + N) % N, dot = (a, b, u) => (a[0] - b[0]) * u[0] + (a[1] - b[1]) * u[1];
  for (const [a, b] of corners) {
    const u = [0, 1].map(c => P[a][c] - P[at(a - 1)][c]), w = [0, 1].map(c => P[at(b + 1)][c] - P[b][c]);
    const l = Math.hypot(...u), A = [P[a][0] - u[1] / l * d, P[a][1] + u[0] / l * d];
    const m = Math.hypot(...w), B = [P[b][0] - w[1] / m * d, P[b][1] + w[0] / m * d];
    const t = ((B[0] - A[0]) * w[1] - (B[1] - A[1]) * w[0]) / (u[0] * w[1] - u[1] * w[0]), X = [A[0] + u[0] * t, A[1] + u[1] * t];
    if (dot(A, X, u) < 0 && dot(B, X, w) > 0) continue;
    for (let i = a; dot(I[at(i)], X, u) > -1e-6 || i === a; i--) I[at(i)] = X;
    for (let i = b; dot(I[at(i)], X, w) < 1e-6 || i === b; i++) I[at(i)] = X;
    for (let i = a + 1; i < b; i++) I[i] = X;
  }
  return I;
}

/** A grid of points P[i][j], i along the outline (anticlockwise), j upwards: true normals, second order at the edges too. */
function sheet(P, uv) {
  const ni = P.length, nj = P[0].length, g = gridGeo(ni, nj, (i, j, o) => { [o[0], o[1], o[2]] = P[i][j]; }, uv);
  const N = g.attributes.normal, d = (a, b, c) => [0, 1, 2].map(k => -3 * a[k] + 4 * b[k] - c[k]), u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const ei = i === 0 || i === ni - 1, ej = j === 0 || j === nj - 1;
    const du = !ei ? P[i + 1][j].map((q, k) => q - P[i - 1][j][k]) : ni < 3 ? P[1][j].map((q, k) => q - P[0][j][k]) : i === 0 ? d(P[0][j], P[1][j], P[2][j]) : d(P[i][j], P[i - 1][j], P[i - 2][j]).map(q => -q);
    const dv = !ej ? P[i][j + 1].map((q, k) => q - P[i][j - 1][k]) : nj < 3 ? P[i][1].map((q, k) => q - P[i][0][k]) : j === 0 ? d(P[i][0], P[i][1], P[i][2]) : d(P[i][j], P[i][j - 1], P[i][j - 2]).map(q => -q);
    if (Math.hypot(...du) < 1e-6) du.splice(0, 3, ...P[Math.min(ni - 1, i + 1)][ej && j ? j - 1 : j + 1].map((q, k) => q - P[Math.max(0, i - 1)][ej && j ? j - 1 : j + 1][k]));   // stations drawn into one point
    u.set(...du).cross(w.set(...dv)).normalize();
    N.setXYZ(i * nj + j, u.x, u.y, u.z);
  }
  return g;
}

/** A height field h over a grid of plan points P[i][j]; seen from above, or from below when `down`. Grain along y. */
function field(P, h, down) {
  const e = 0.01;
  let turn = 0;   // which way round the grid runs
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[0].length; j++) { const p = P[i][j], q = P[i + 1][j], r = P[i][j + 1]; turn += (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
  const g = gridGeo(P.length, P[0].length, (i, j, o) => { const [x, y] = P[i][j]; o[0] = x; o[1] = y; o[2] = h(x, y); }, (i, j, o) => { o[0] = P[i][j][1] / BRUSH_TILE; o[1] = P[i][j][0] / BRUSH_TILE; }, { flip: (turn > 0) === !!down });
  const pos = g.attributes.position, N = g.attributes.normal, s = down ? -1 : 1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), nx = -(h(x + e, y) - h(x - e, y)) / (2 * e), ny = -(h(x, y + e) - h(x, y - e)) / (2 * e), l = Math.hypot(nx, ny, 1);
    N.setXYZ(i, s * nx / l, s * ny / l, s / l);
  }
  return g;
}

/** Fill a lug's plan between its outer side, its tip and its inner side (a Coons patch), from an arc under the bezel. */
function lugPlan(E, at) {
  const O = [], I = [], m = N_LUG, n = N_ACROSS, k0 = N_CASE, k1 = k0 + m, k2 = k1 + n, k3 = k2 + m;
  for (let i = 0; i <= m; i++) { O.push(E[at(k0 + i) % E.length]); I.push(E[at(k3 - i) % E.length]); }
  const T = []; for (let j = 0; j <= n; j++) T.push(E[at(k1 + j) % E.length]);
  const pol = ([x, y]) => [Math.hypot(x, y), Math.atan2(y, Math.abs(x))], [rO, aO] = pol(O[0]), [rI, aI] = pol(I[0]), sx = Math.sign(O[0][0]);
  const S = T.map((_, j) => { const t = j / n, r = mix(rO, rI, t), a = mix(aO, aI, t); return [sx * r * Math.cos(a), r * Math.sin(a)]; });
  S[0] = O[0]; S[n] = I[0];
  const P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
    const u = i / m, v = j / n;
    return [0, 1].map(c => (1 - v) * O[i][c] + v * I[i][c] + (1 - u) * S[j][c] + u * T[j][c] - (1 - u) * ((1 - v) * O[0][c] + v * I[0][c]) - u * ((1 - v) * O[m][c] + v * I[m][c]));
  }));
  return { P, S };
}

function body(brushed, polished) {
  const { S, n, where } = outline(), N = S.length, kS = N_CASE + N_LUG, kI = kS + N_ACROSS, ROWS = 11;
  const T = S.map(s => s.at(0)), F = S.map(s => s.at(1));
  const corners = Object.values(where).flatMap(at => [[kS, kS + N_CORNER], [kI - N_CORNER, kI]].map(([a, b]) => (at(a) < at(b) ? [at(a), at(b)] : [at(b), at(a)])));
  const Ti = inset(T, CREASE, corners), Fi = inset(F, BEVEL, corners);
  // the top's round dies away in the fillet, so that it does not end in a step where the lug runs into the case's wall
  for (const at of Object.values(where)) for (let k = 0; k <= N_FILLET; k++) { const i = at(n - 1 - k); Ti[i] = [0, 1].map(c => mix(T[i][c], Ti[i][c], smooth(0, N_FILLET, k))); }
  // each station's column of points, foot to top edge
  const column = S.map((s, i) => {
    const zt = s.wall ? WALL_TOP : topZ(...T[i]), zf = underZ(...F[i]) + BEVEL, v0 = s.wall ? 0 : CREASE / (zt - zf);
    return Array.from({ length: ROWS }, (_, j) => { const v = 1 + (v0 - 1) * j / (ROWS - 1); return [...s.at(v), mix(zt, zf, v)]; });
  });
  const run = [0]; for (let i = 1; i <= N; i++) { const a = column[i % N][5], b = column[i - 1][5]; run.push(run[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const from = (a, b) => { const o = []; for (let i = a; ; i = (i + 1) % N) { o.push(i); if (i === b % N) break; } return o; };
  const along = (ids, i) => (run[ids[i]] + (ids[i] < ids[0] ? run[N] : 0)) / BRUSH_TILE;
  const wall = (ids) => sheet(ids.map(i => column[i]), (i, j, o) => { o[0] = along(ids, i); o[1] = column[ids[i]][j][2] / BRUSH_TILE; });
  const strip = (ids, rows) => sheet(ids.map(i => rows(i)), (i, j, o) => { o[0] = along(ids, i); o[1] = j * 0.02; });
  const A = where['1,1'], B = where['-1,1'], C = where['-1,-1'], E = where['1,-1'];

  brushed.push(wall(from(E(kS), A(kS))), wall(from(B(kS), C(kS))));
  for (const [a, b] of [[A(kS), A(kI)], [B(kI), B(kS)], [C(kS), C(kI)], [E(kI), E(kS)],          // the four tips
    [A(kI), A(n - 1)], [B(n - 1), B(kI)], [C(kI), C(n - 1)], [E(n - 1), E(kI)]]) polished.push(wall(from(a, b)));   // the lugs' inner faces
  // the walls under 12 and 6 run on a little behind the fillets
  for (const mid of [Math.PI / 2, -Math.PI / 2]) polished.push(lathe([Array.from({ length: ROWS }, (_, j) => { const z = mix(D.caseUnder + BEVEL, WALL_TOP, j / (ROWS - 1)); return [flankR(z), z]; })], { segs: N_WALL + 6, phi0: mid - 0.53, phiLen: 1.06 }));
  // the round along the top edge, the bevel at the foot
  const crease = (i) => { const a = column[i][ROWS - 1], c = [...T[i], topZ(...T[i])], b = [...Ti[i], topZ(...Ti[i])]; return [0, 0.25, 0.5, 0.75, 1].map(t => bez(a, c, b, t)); };
  // brushed where it lies between two brushed faces (a mirror there drew a black line), polished round the tip and inside
  for (const [a, b, c, d] of [[E(n - 1), E(kS), A(kS), A(n - 1)], [B(n - 1), B(kS), C(kS), C(n - 1)]]) {
    polished.push(strip(from(a, b), crease), strip(from(c, d), crease));
    brushed.push(strip(from(b, c), crease));
  }
  polished.push(strip([...from(0, N - 1), 0], (i) => [[...Fi[i], underZ(...Fi[i])], column[i][0]]));
  // tops and undersides of the lugs
  const rim = Fi.slice(), arcs = [];
  for (const at of Object.values(where)) {
    brushed.push(field(lugPlan(Ti, at).P, topZ, false));
    const { P, S: arc } = lugPlan(Fi, at);
    polished.push(field(P, underZ, true));
    arcs.push([at, arc]);
  }
  // the underside's ring, from under the back out to the bevel, or to a lug's first line
  const loop = [];
  const lugAt = new Map(); for (const [at, arc] of arcs) lugAt.set(Math.min(at(N_CASE), at(n - 1)), { arc: at(N_CASE) < at(n - 1) ? arc : arc.slice().reverse(), end: Math.max(at(N_CASE), at(n - 1)) });
  for (let i = 0; i < N; i++) { const l = lugAt.get(i); if (l) { loop.push(...l.arc); i = l.end; } else loop.push(rim[i]); }
  loop.push(loop[0]);
  polished.push(field(loop.map(p => { const r = Math.hypot(...p); return [p.map(c => c * UNDER_R / r), p]; }), underZ, true));
  // the shoulder at the sides, under the bezel
  for (const [a, b] of [[E(N_CASE), A(N_CASE)], [B(N_CASE), C(N_CASE)]]) brushed.push(field(from(a, b).map(i => { const p = Ti[i], r = Math.hypot(...p); return [p, p.map(c => c * 18.2 / r)]; }), topZ, false));
  return { column, S };
}

/* ---------- crown ---------- */

// A flute's depth, 0 on the crest (t = 0) to 1 in its bottom (t = 1): two faces, slightly hollow, with a narrow eased crest
// and an eased bottom, as the close picture shows them.
const flute = (t) => {
  const a = 0.14, b = 0.2, s = 1 / (1 - a / 2 - b / 2);
  const vee = t < a ? s * t * t / (2 * a) : t < 1 - b ? s * (t - a / 2) : 1 - s * (1 - t) * (1 - t) / (2 * b);
  return 0.7 * vee + 0.3 * (1 - (1 - t) * (1 - t)) * smooth(0, a, t);
};
const FLUTE_T = [0, 0.07, 0.14, 0.32, 0.55, 0.8, 0.88, 0.95, 1];

function crown(M, F) {
  const polished = [], g = new THREE.Group(), R = D.crownR, x0 = CROWN_X0, x1 = CROWN_X1;
  const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, D.crownZ);
  // the barrel's columns: angle and radius, crest to bottom to crest
  const col = [];
  for (let k = 0; k < D.crownFlutes; k++) for (const [i, t] of [...FLUTE_T, ...FLUTE_T.slice(1, -1).reverse()].entries()) {
    const u = i < FLUTE_T.length ? t / 2 : 1 - t / 2;
    col.push([(k + u) * TAU / D.crownFlutes, R - FLUTE * flute(t)]);
  }
  // both ends are turned round before the flutes are cut: each flute runs out in a point there
  const END = [{ x: x0, len: 0.42, r: 3.3 }, { x: x1, len: -0.28, r: 3.36 }];
  const endR = (e, s) => e.r + (R - e.r) * (0.45 * s + 0.55 * Math.sqrt(1 - (1 - s) * (1 - s)));
  const endS = (e, r) => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (endR(e, m) < r) a = m; else b = m; } return b; };
  const cut = END.map(e => col.map(c => endS(e, c[1])));
  const round = (ni, f, flip = true) => gridGeo(ni, col.length, (i, j, o) => { const [r, z] = f(i / (ni - 1), j), a = col[j][0]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; }, (i, j, o) => { o[0] = j / 60; o[1] = i / ni; }, { closedJ: true, flip });
  polished.push(round(4, (t, j) => [col[j][1], mix(x0 + END[0].len * cut[0][j], x1 + END[1].len * cut[1][j], t)]));
  polished.push(round(6, (t, j) => { const s = t * cut[0][j]; return [endR(END[0], s), x0 + END[0].len * s]; }));
  polished.push(round(6, (t, j) => { const s = (1 - t) * cut[1][j]; return [endR(END[1], s), x1 + END[1].len * s]; }));
  // the neck, flaring to the barrel; the step round the disc and its upright polished edge
  const X = D.crownEndX, e = 0.05;
  polished.push(lathe([
    [[D.crownNeckR, 18.3], [D.crownNeckR, 18.85], [D.crownNeckR + 0.03, 18.98], [3.2, x0 - 0.04], [3.3, x0]],
    [[3.36, x1], [DISC_R - 0.1, x1]],
    [[DISC_R, x1 - 0.1], [DISC_R + 0.012, (x1 + X) / 2], [DISC_R, X - e]],
    [[DISC_R, X - e], [DISC_R - e * 0.3, X - e * 0.3], [DISC_R - e, X]],
  ], { segs: 160 }));
  // The disc's face and the name. On the close picture, turned straight on the crown's end, the letters stand upright with
  // the dial above and 12 o'clock to the right: they read from 6 towards 12, heads to the dial. Here x is 12 and y is up.
  const letters = orisAt(CROWN_CAP).map(({ outer, holes }, i) => { const f = ([x, y]) => new THREE.Vector2(x + (i - 1.5) * CROWN_GAP, y); return { outer: insetPoly(outer, THIN).map(f), holes: holes.map(h => insetPoly(h, THIN).map(f)) }; });
  const flat = (shapes, z) => { const s = new THREE.ShapeGeometry(shapes); s.translate(0, 0, z); const uv = s.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / BRUSH_TILE, uv.getY(i) / BRUSH_TILE); return s; };
  const disc = new THREE.Shape(Array.from({ length: 160 }, (_, i) => new THREE.Vector2((DISC_R - e) * Math.cos(TAU * i / 160), (DISC_R - e) * Math.sin(TAU * i / 160))));
  disc.holes = letters.map(l => new THREE.Path(l.outer));
  const face = flat([disc, ...letters.flatMap(l => l.holes.map(h => new THREE.Shape(h)))], X);
  const P = [], Nn = [], U = [];
  for (const l of letters) for (const line of [l.outer, ...l.holes]) line.forEach((p, i) => {
    const q = line[(i + 1) % line.length], len = Math.hypot(q.x - p.x, q.y - p.y); if (len < 1e-6) return;
    const v = [[p, X], [q, X], [q, X - ENGRAVE], [p, X], [q, X - ENGRAVE], [p, X - ENGRAVE]];
    for (const [c, z] of v) { P.push(c.x, c.y, z); Nn.push((p.y - q.y) / len, (q.x - p.x) / len, 0); U.push(c.x, z); }
  });
  const cutWall = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', P, 3], ['normal', Nn, 3], ['uv', U, 2]]) cutWall.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  const floor = flat(letters.map(l => { const s = new THREE.Shape(l.outer); s.holes = l.holes.map(h => new THREE.Path(h)); return s; }), X - ENGRAVE);
  for (const [name, list, mat] of [['crown', polished, M.polished], ['crown face', [face], M.brushed], ['crown engraving', [floor.toNonIndexed(), cutWall], F.engrave]]) g.add(mesh(merge(list).applyMatrix4(lay), mat, name));
  g.name = 'crown';
  return g;
}

function mesh(geo, mat, name) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; }

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), brushed = [], polished = [];
  group.name = 'case';
  const { column, S } = body(brushed, polished);
  // Over the lugs' roots the case's wall shows between their tops and the bezel; it stands a hair inside the sheets above.
  const rim = [2.0, 2.25, 2.5, WALL_TOP].map(z => [flankR(z) - 0.03, z]);
  polished.push(lathe([rim, [[flankR(WALL_TOP), WALL_TOP], [18.3, WALL_TOP]]], { segs: 240 }));
  // Spring bars: a tube between the lugs, and at each end the thinner pin that goes into the lug.
  const bar = lathe([[[0.42, -X_IN - 0.4], [0.42, -X_IN + 0.35]], [[0.42, -X_IN + 0.35], [D.barR, -X_IN + 0.35]], [[D.barR, -X_IN + 0.35], [D.barR, X_IN - 0.35]], [[D.barR, X_IN - 0.35], [0.42, X_IN - 0.35]], [[0.42, X_IN - 0.35], [0.42, X_IN + 0.4]]], { segs: 32 }).rotateY(Math.PI / 2);
  group.add(mesh(merge(brushed), M.brushed, 'case brushed'), mesh(merge(polished), M.polished, 'case polished'));
  group.add(mesh(merge([1, -1].map(s => bar.clone().translate(0, s * D.barY, D.barZ))), M.satin, 'spring bars'));
  // the thin black line under the bezel
  group.add(mesh(lathe([[[18.88, WALL_TOP - 0.02], [18.88, D.caseTop + 0.03]]], { segs: 240 }), F.dark, 'case joint'));
  group.add(crown(M, F));

  const warn = (t) => report.warnings.push(`case: ${t}`);
  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
  if (triangles > 90000) warn(`${triangles} triangles, over the 90000 allowed`);
  const tip = Math.max(...column.flat().map(p => p[1])), wide = Math.max(...column.flat().map(p => p[0]));
  if (Math.abs(2 * tip - 45.5) > 0.08) warn(`${(2 * tip).toFixed(2)} lug to lug, not 45.5`);
  if (wide > D.bezelR) warn(`the flank is ${wide.toFixed(2)} from the middle, outside the bezel`);
  if (Math.abs(topZ(X_IN, D.lugTipY) - lugTop(D.lugTipY)) > 0.02) warn("the lug's top leaves dims' line at its tip");
  report.case = { triangles, stations: S.length, lugToLug: +(2 * tip).toFixed(2), flutes: D.crownFlutes };
  return { group };
}
