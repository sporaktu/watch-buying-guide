// The mid-case with its four lugs, and the crown on its tube.
//
// One quarter (x > 0, y > 0) is worked out and mirrored to the other three. How the maker's pictures show it: the case is
// round under the bezel, and each lug's broad polished top runs out from the bezel's edge to the tip, where it rolls over
// and down to a short upright lip. Inside that top runs a ridge, slanting in from the bezel to the lug's inner corner;
// from the ridge a brushed face, turned in circles about the watch, falls inward to the end link. The flank is brushed
// along the case and ends at the tip in a point. Every face is a formula and takes its normals from it, so the polish
// mirrors without a ripple; faces that meet share the points of their seam.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, DEG, merge } from '../../kit/geo.js';
import { D, lugTop, lugUnder, flankX } from './dims.js';

const IN = D.lugGap / 2;
const H = 1e-4;

// --- figures this file adds -----------------------------------------------------------------------------------------------
// The front picture is not quite straight on: the crown and the lug tips sit lower in it than the dial's centre by what a
// view from 10 degrees below gives. Heights up the picture were put right for that, upper and lower lugs averaged.
// NOT IN DIMS: the ridge, [x, y], read at 6 places on the right-hand lugs of the front picture; within 0.2.
const RIDGE = [[15.0, 12.2], [13.25, 15.2], [12.70, 17.0], [11.83, 19.1], [10.88, 21.0], [10.08, 22.9]];
// NOT IN DIMS: how steeply the brushed face falls inward from the ridge (rise over run). No picture gives it straight: the
// press-kit three-quarter shows the end link's side standing 1 to 2 mm proud of it. It steepens toward the tip, where that
// picture keeps a crisp edge between it and the polish that rolls away beside it. Estimate.
const FACET_FALL = 0.6, FACET_MORE = 0.8;
// NOT IN DIMS: the tip is cut slanting, 0.36 back for each mm outward, and its outer corner is rounded [R, front picture].
const TIP_SKEW = 0.36, CORNER_R = 0.7, CORNER_X = 11.85;
// NOT IN DIMS: near the tips the maker's outline runs up to 0.35 inside flankX(). Read off the front picture's edge, row by row, on
// all four lugs; 0.1 of it is perspective, as the tips lie further from the camera than the dial. The rest is taken off here.
const TUCK = 0.22;
// NOT IN DIMS: the roll over the tip takes the last 2.6 mm [front picture: the shade starts to turn 2.5 to 3 mm from the tip] and
// leaves an upright lip 0.45 high, eased 0.18 into the underside (both estimated). SOFT above 2 lets the roll start without a line.
const ROLL = 2.6, SOFT = 2.3, LIP = 0.45, FOOT = 0.18;
// NOT IN DIMS: the lean of the top is D.lugLean on the lugs but only 0.22 beside the bezel at 3 and 9, where the rim is 0.7 wide.
const RIM_LEAN = 0.22;
// NOT IN DIMS: the flank is 0.07 fuller in the middle of its height. Estimate, after the sibling seen from the side.
const FLANK_BOW = 0.07;
// NOT IN DIMS: a shallow round seat in the flank behind the crown; it bends the bright rim there on the press-kit picture. Depth estimated.
const SCOOP = 0.12, SCOOP_R0 = 2.2, SCOOP_R1 = 3.1;
const HOLE_R = 16.45;           // clear of the dial's ring and of the movement
const BACK_R0 = 17.75, BACK_R1 = 19.2;   // the underside comes down to z = 0 between these radii, for the case back

// The crown [R], x and radius off the front picture at 16.68 px/mm. NOT IN DIMS, but for the crown's own D figures.
const CROWN = {
  // No picture shows the whole crown, so this is fitted to the spacing of the 6 or 7 ribs each one shows: front 15.4, press kit
  // 16.8, three-quarter 14.1 (the clasp film is too small to tell). 15 fits them best together; 16 cannot be ruled out.
  flutes: 15,
  ribHalf: 4 * DEG,             // half of a rib's width; the flutes between are twice as wide
  depth: 0.28,
  backR: 2.37, backX: 19.97,    // the slope at the back, from backR at crownX0 out to the ribs
  frontX: 21.68, endX: 21.98, endR: 2.66,   // the slope at the front, down to the flat end
  discR: 2.5, domeR: 2.3, domeX: 22.2, top: D.crownX1,   // the domed disc that stands on the end, its side rounded
  tubeR: 1.3,
};
// The U, 2.8 wide and 3.1 high: two raised strokes, one inside the other, open toward the dial.
const EMBLEM = { half: 1.4, high: 3.1, stroke: 0.37, gap: 0.19, rise: 0.17, edge: 0.05 };

// --- small maths ----------------------------------------------------------------------------------------------------------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** Normal of a height z = f(x, y), up or down. */
const heightN = (f, x, y, up = 1) => unit([-up * (f(x + H, y) - f(x - H, y)) / (2 * H), -up * (f(x, y + H) - f(x, y - H)) / (2 * H), up]);

// --- the faces as formulas, for x > 0 and y >= 0 --------------------------------------------------------------------------
/** The ridge's x at y: one quadratic through the six readings, so its line has no kinks. */
const ridgeX = (() => {
  const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], y0 = 17.5;
  for (const [x, y] of RIDGE) { const b = [1, y - y0, (y - y0) ** 2]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += b[i] * b[j]; m[i][3] += b[i] * x; } }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j < 4; j++) m[k][j] -= f * m[i][j]; }
  const [a, b, c] = m.map((r, i) => r[3] / r[i]);
  // Below y = 10.8 the bezel covers it; there it turns in under the seat, for the curve must not be carried past its readings.
  return (y) => a + b * (y - y0) + c * (y - y0) ** 2 - 0.3 * Math.max(0, 10.8 - y);
})();

/** The flank's line from above. */
const sideX = (y) => flankX(y) - TUCK * smooth(14, 22.5, y);

const seatX = (y) => Math.sqrt(Math.max(0, D.seatR * D.seatR - y * y));

/** The polished top before it rolls: lugTop() at the ridge, falling ever faster toward the flank. */
function plainZ(x, y) {
  const a = Math.abs(y), wide = 0.7 + 1.75 * smooth(0, 13.5, a), u = Math.max(0, 1.1 - (sideX(a) - x) / wide);
  return lugTop(a) - (RIM_LEAN + (D.lugLean - RIM_LEAN) * smooth(0, 11, a)) * u * u / 1.21;
}
/** The tip's line from above. Past 0.88 of the corner's round, which is outside the flank, it eases back to the plain slant: were
 *  it to fall on, the roll would wrap round and back along the flank. */
function tipY(x) {
  const t = Math.max(0, (x - CORNER_X) / CORNER_R), k = 0.88, w = Math.sqrt(1 - k * k), v = Math.min(1.2, t - k);
  const round = t < k ? 1 - Math.sqrt(1 - t * t) : 1 - w + (k / w) * (v - v * v / 2.4);
  return D.lugTipY - TIP_SKEW * (x - IN) - CORNER_R * round;
}
/** The underside: the lugs' own, brought up or down to z = 0 round the case back. */
const underZ = (x, y) => lugUnder(y) * smooth(BACK_R0, BACK_R1, Math.hypot(x, y));
/** How far the roll brings the top down at the tip, on the line x. */
const rollDrop = (x) => { const y = tipY(x); return plainZ(x, y) - underZ(x, y) - LIP; };
/** A point of the roll, a from 0 (where it leaves the top) to a quarter turn (upright). */
const rollS = (a) => Math.sin(a) ** (2 / SOFT);
const rollAt = (x, a) => { const y = tipY(x) - ROLL * (1 - rollS(a)); return [x, y, plainZ(x, y) - rollDrop(x) * (1 - Math.cos(a) ** (2 / SOFT))]; };
/** The top with its roll, as a height; good to where the roll stands upright. */
function topZ(x, y) {
  const s = Math.min(1, 1 - (tipY(x) - y) / ROLL);
  return s <= 0 ? plainZ(x, y) : plainZ(x, y) - rollDrop(x) * (1 - (1 - s ** SOFT) ** (1 / SOFT));
}
/** The easing from the lip to the underside, a from 0 (upright) to a quarter turn (flat). */
const footAt = (x, a) => { const y = tipY(x) - FOOT * (1 - Math.cos(a)); return [x, y, underZ(x, y) + FOOT * (1 - Math.sin(a))]; };
/** Normal of a surface p(x, a), a running outward and down. */
function sweepN(p, x, a) {
  const u = sub(p(x + H, a), p(x - H, a)), v = sub(p(x, a + H), p(x, a - H));
  return unit(cross(u, v));
}

/** The flank: fullest at half its height, with the crown's shallow seat pressed into it at 3 o'clock. */
function flankAt(y, z, crown) {
  const a = Math.abs(y), x = sideX(a), foot = lugUnder(a), q = Math.min(1.3, Math.max(-0.3, (z - foot) / Math.max(1, plainZ(x, a) - foot)));
  const seat = crown ? SCOOP * (1 - smooth(SCOOP_R0, SCOOP_R1, Math.hypot(a, z - D.crownZ))) : 0;
  return x - FLANK_BOW * (2 * q - 1) ** 2 - seat;
}
const flankN = (y, z, crown) => unit([1, -(flankAt(y + H, z, crown) - flankAt(y - H, z, crown)) / (2 * H), -(flankAt(y, z + H, crown) - flankAt(y, z - H, crown)) / (2 * H)]);

/** The brushed face inside the ridge. */
const facetZ = (x, y) => { const r = ridgeX(y); return topZ(r, y) - (FACET_FALL + FACET_MORE * smooth(18, 23.5, y)) * (r - x); };

// --- shade baked into the vertex colours, for what the mirrored rooms cannot know: the bezel's overhang and the end link ------
const underBezel = (x, y, dark, reach) => dark + (1 - dark) * smooth(D.bezelR, D.bezelR + reach, Math.hypot(x, y));

// --- meshes from rows of points -------------------------------------------------------------------------------------------
// Brushing runs along U. Each kind of face says how its two coordinates are measured, in mm.
const GRAIN = {
  along: (p) => [p[1], p[2]],                                             // flank and inner faces: along the case
  across: (p) => [p[0], p[2]],                                            // the wall between the lugs
  flat: (p) => [p[1], p[0]],                                              // the underside
  round: (p) => [20 * Math.atan2(p[1], p[0]), Math.hypot(p[0], p[1])],    // in arcs about the watch's middle
  wall: (p) => [20 * Math.atan2(p[1], p[0]), p[2]],                       // the same on an upright round wall
  shaft: (p) => [p[0], 3 * Math.atan2(p[1], p[2] - D.crownZ)],            // along the crown
};

/** Rows of { p, n, c } to a mesh, mirrored to the quarter (sx, sy) and wound to agree with the normals. c is the shade, 1 when left out. */
function skin(rows, { sx = 1, sy = 1, grain = 'along' } = {}) {
  const nj = rows[0].length, P = [], N = [], U = [], C = [], idx = [], at = GRAIN[grain];
  for (const row of rows) for (const { p, n, c = 1 } of row) {
    P.push(sx * p[0], sy * p[1], p[2]); N.push(sx * n[0], sy * n[1], n[2]); C.push(c, c, c);
    const [u, v] = at(p);
    U.push(u / BRUSH_TILE, v / BRUSH_TILE);
  }
  const get = (A, i) => [A[3 * i], A[3 * i + 1], A[3 * i + 2]];
  const tri = (a, b, c) => {
    const A = get(P, a), f = cross(sub(get(P, b), A), sub(get(P, c), A));
    if (Math.hypot(f[0], f[1], f[2]) < 1e-9) return;
    const m = [0, 1, 2].reduce((s, k) => s + f[k] * (N[3 * a + k] + N[3 * b + k] + N[3 * c + k]), 0);
    if (m >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) {
    const a = i * nj + j, b = a + nj;
    tri(a, b, b + 1); tri(a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

/** A rounded edge between two faces: from a round the corner point k to b, the normals turning with it. */
function easedEdge(list, steps = 5) {
  return range(steps).map((t) => list.map(({ a, k, b }) => ({
    p: mix(mix(a.p, k, t), mix(k, b.p, t), t), n: unit(mix(a.n, b.n, t)), c: (a.c ?? 1) + ((b.c ?? 1) - (a.c ?? 1)) * t,
  })));
}

// --- one quarter ----------------------------------------------------------------------------------------------------------
const Y1 = D.wallY;
// Heights y of the rows as far as the wall between the lugs: close together beside the crown, where its seat bends the edge.
const SIDE = [...range(16).map(t => 4 * t), ...range(24).slice(1).map(t => 4 + (Y1 - 4) * t)];
const LUG = 26, TURN = 22, UP = 2, EASE = 4;

/** The rows that run across a lug. Each is a function of x that gives { p, n }. The outer list goes along the top, over the tip
 *  and down to the middle of the foot; the under list comes along the underside to the same place, row for row. */
function lugRows() {
  const top = [], under = [], q = Math.PI / 2;
  for (const y of SIDE) top.push((x) => ({ p: [x, y, plainZ(x, y)], n: heightN(plainZ, x, y) }));
  for (let i = 1; i <= LUG; i++) top.push((x) => { const y = Y1 + (tipY(x) - ROLL - Y1) * i / LUG; return { p: [x, y, plainZ(x, y)], n: heightN(plainZ, x, y) }; });
  for (let i = 1; i <= TURN; i++) top.push((x) => ({ p: rollAt(x, q * i / TURN), n: sweepN(rollAt, x, q * Math.min(0.9999, i / TURN)) }));
  const lipN = (x) => unit([-(tipY(x + H) - tipY(x - H)) / (2 * H), 1, 0]);
  for (let i = 1; i <= UP; i++) top.push((x) => { const y = tipY(x), z = underZ(x, y); return { p: [x, y, z + LIP + (FOOT - LIP) * i / UP], n: lipN(x) }; });
  for (let i = 1; i <= EASE; i++) top.push((x) => ({ p: footAt(x, q * i / EASE / 2), n: sweepN(footAt, x, q * i / EASE / 2) }));

  for (const y of SIDE) under.push((x) => ({ p: [x, y, underZ(x, y)], n: heightN(underZ, x, y, -1) }));
  // The underside's rows keep level with the top's, so that the flank's lines stand nearly upright.
  const n = LUG + TURN + UP;
  for (let i = 1; i <= n; i++) {
    const level = i <= LUG ? (Y1 + (tipY(12) - ROLL - Y1) * i / LUG) : tipY(12) - ROLL * (1 - rollS(q * Math.min(1, (i - LUG) / TURN)));
    const w = 0.85 * (level - Y1) / (tipY(12) - Y1) + 0.15 * i / n;
    under.push((x) => { const y = Y1 + (tipY(x) - FOOT - Y1) * w; return { p: [x, y, underZ(x, y)], n: heightN(underZ, x, y, -1) }; });
  }
  for (let i = 1; i <= EASE; i++) under.push((x) => ({ p: footAt(x, q * (1 - i / EASE / 2)), n: sweepN(footAt, x, q * (1 - i / EASE / 2)) }));
  return { top, under };
}

/** Where a row runs into the flank: k, the corner; a on the flank and b on the row's own face, each `wide` from it. */
function outerEdge(at, wide, crown) {
  let lo = IN + 0.5, hi = D.caseR + 0.5;
  for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2, { p } = at(x); if (x < flankAt(p[1], p[2], crown)) lo = x; else hi = x; }
  const { p, n } = at(lo), l = Math.hypot(n[1], n[2]), y = p[1] - wide * n[1] / l, z = p[2] - wide * n[2] / l;
  return { a: { p: [flankAt(y, z, crown), y, z], n: flankN(y, z, crown) }, k: p, b: at(lo - wide) };
}
/** The soft bright edge along the top: broad down the lug, finer at the tip [R, front picture: up to 0.25]. */
const edgeW = (y) => 0.12 + 0.12 * smooth(2, 10, y) * (1 - smooth(20.5, 23, y));

function quarter(crown) {
  const { top, under } = lugRows(), polished = [], brushed = [], turned = [], rim = [], flat = [];
  const eTop = top.map((at) => outerEdge(at, edgeW(at(13).p[1]), crown)), eUnder = under.map((at) => outerEdge(at, 0.1, crown));

  // the flank, and the rounded edges above and below it
  const lines = eTop.map((e, i) => range(14).map((t) => {
    const p = e.a.p, q = eUnder[i].a.p, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t;
    const c = crown ? 0.55 + 0.45 * smooth(2.4, 3.8, Math.hypot(y, z - D.crownZ)) : 1;
    return { p: [flankAt(y, z, crown), y, z], n: flankN(y, z, crown), c };
  }));
  brushed.push(lines);
  polished.push(easedEdge(eTop));
  brushed.push(easedEdge(eUnder));   // satin: polished, so fine an edge breaks up into sparks

  // the top, from the seat's wall, the ridge or the lug's inner face out to its edge
  const inner = (y) => Math.max(IN, ridgeX(y), seatX(y));
  const lid = top.map((at, i) => {
    let x = 12;
    for (let k = 0; k < 40; k++) x = inner(at(x).p[1]);
    return range(16).map((t) => { const q = t === 1 ? eTop[i].b : at(x + (eTop[i].b.p[0] - x) * t); return { ...q, c: underBezel(q.p[0], q.p[1], 0.7, 0.3) }; });
  });
  polished.push(lid);

  // the brushed face inside the ridge, on the same rows: as far in as the round wall under the bezel, then as the lug's inner face
  const facet = (y, from) => range(8).map((t) => {
    const r = ridgeX(y), x = from + (r - from) * t, link = y > Y1 - 0.01 ? 0.45 + 0.55 * smooth(0, 0.7, x - IN) : 1;
    return { p: [x, y, facetZ(x, y)], n: heightN(facetZ, x, y), c: underBezel(x, y, 0.45, 1.1) * link };
  });
  const starts = lid.map(r => r[0].p), onRidge = (p) => ridgeX(p[1]) > Math.max(IN, seatX(p[1])) - 1e-6;
  const near = starts.filter(p => p[1] <= Y1 + 1e-9 && onRidge(p)).map(p => facet(p[1], seatX(p[1])));
  const far = starts.filter(p => p[1] >= Y1 - 1e-9 && onRidge(p)).map(p => facet(p[1], IN));
  turned.push(near, far);

  // the round wall under the bezel, outside where the lug falls away from it and inside where the bezel sits
  const wall = (p, z, out, c) => ({ p: [p[0], p[1], z], n: unit([out * p[0], out * p[1], 0]), c });
  rim.push(near.map(([{ p }]) => [wall(p, p[2], 1, 0.4), wall(p, D.bezelZ0 + 0.1, 1, 0.25)]));
  rim.push(starts.filter(p => p[1] <= Y1 && !onRidge(p)).concat([near[0][0].p]).map(p => [wall(p, p[2], -1, 0.6), wall(p, D.seatZ - 0.05, -1, 0.6)]));

  // the lug's inner face, upright at x = IN; the lip's rows all lie on one line there, so the first of them ends it
  const last = SIDE.length + LUG + TURN;
  const edge = starts.slice(SIDE.length - 1, last).map((p) => {
    const y = p[1], z1 = onRidge(p) ? facetZ(IN, y) : p[2], s = clamp01((y - tipY(IN) + FOOT) / FOOT);
    return range(3).map(t => ({ p: [IN, y, z1 + (underZ(IN, y) + FOOT * (1 - Math.sqrt(1 - s * s)) - z1) * t], n: [-1, 0, 0], c: 0.6 }));
  });
  brushed.push(edge);

  // the underside: from the hole for the movement, then across the lug
  const floor = (rows, from) => rows.map(([at, e]) => { const x0 = from(e.b.p[1]); return range(22).map(t => (t === 1 ? e.b : at(x0 + (e.b.p[0] - x0) * t))); });
  const pairs = under.map((at, i) => [at, eUnder[i]]), cut = SIDE.length;
  flat.push(floor(pairs.slice(0, cut), (y) => Math.sqrt(Math.max(0, HOLE_R * HOLE_R - y * y))), floor(pairs.slice(cut - 1), () => IN));

  // the seat's floor, cut off at the wall between the lugs
  flat.push(range(48).map((t) => {
    const a = t * Math.PI / 2, r1 = Math.min(D.seatR, Y1 / Math.max(1e-6, Math.sin(a)));
    return [HOLE_R, r1].map(r => ({ p: [r * Math.cos(a), r * Math.sin(a), D.seatZ], n: [0, 0, 1], c: 0.5 }));
  }));
  return { polished, brushed, turned, rim, flat };
}

/** The wall between the lugs, one side of 12, mirrored like the rest. Beyond the round wall it stands only as high as the brushed face. */
function betweenLugs() {
  const n = [0, 1, 0], x1 = seatX(Y1), col = (x, z1, c) => range(4).map(t => ({ p: [x, Y1, underZ(x, Y1) + (z1 - underZ(x, Y1)) * t], n, c: c * (1 - 0.5 * t) }));
  return [range(16).map(t => col(x1 * t, D.seatZ, 0.6)), range(4).map(t => { const x = x1 + (IN - x1) * t; return col(x, facetZ(x, Y1), 0.6); })];
}

// --- the crown ------------------------------------------------------------------------------------------------------------
/** A point of the crown at x along its axis, radius r and angle a from the dial's side round toward 12. */
const onCrown = (x, r, a) => [x, r * Math.sin(a), D.crownZ + r * Math.cos(a)];
/** A direction there: along the axis, outward, round. */
const crownDir = (x, r, t, a) => unit([x, r * Math.sin(a) + t * Math.cos(a), r * Math.cos(a) - t * Math.sin(a)]);

function crownParts() {
  const c = CROWN, R = D.crownR, step = TAU / c.flutes, open = step / 2 - c.ribHalf, polished = [], ribs = [];
  // Across a flute, u from -1 to 1 [R]: a nearly flat floor, a small round, a flat steep wall. Few directions, so each face
  // mirrors one strip of the crown's room; a rounder flute mirrors them all and looks like a bar code. Each entry is
  // [u, radius, slope]; the mirrored half follows.
  const dish = 0.03, u1 = 0.6, u2 = 0.69, wallSlope = (c.depth - dish) / ((1 - u2) + (u2 - u1) / 2), foot = R - c.depth + dish;
  const half = [...range(3).map(t => [u1 * t, R - c.depth + dish * t * t, 2 * dish * t / u1]),
    [(u1 + u2) / 2, foot + wallSlope * (u2 - u1) / 8, wallSlope / 2], [u2, foot + wallSlope * (u2 - u1) / 2, wallSlope], [1, R, wallSlope]];
  const section = [...half.slice(1).reverse().map(([u, q, k]) => [-u, q, -k]), ...half];
  const xBack = (r) => D.crownX0 + (c.backX - D.crownX0) * (r - c.backR) / (R - c.backR), xFront = (r) => c.endX - (c.endX - c.frontX) * (r - c.endR) / (R - c.endR);
  const slopeB = Math.atan2(c.backX - D.crownX0, R - c.backR), slopeF = Math.atan2(c.endX - c.frontX, R - c.endR);
  const outline = [];
  for (let k = 0; k < c.flutes; k++) {
    const mid = k * step;   // a rib faces the dial's side, as on the front picture (within 2 degrees)
    const rib = range(4).map(t => mid + c.ribHalf * (2 * t - 1));
    ribs.push(rib.map(a => [c.backX, c.frontX].map(x => ({ p: onCrown(x, R, a), n: crownDir(0, 1, 0, a) }))));
    for (const a of rib) outline.push([a, R]);
    const centre = mid + step / 2;
    polished.push(section.map(([u, r, tilt]) => {
      const a = centre + open * u, dr = tilt / open;
      const shade = 0.6 + 0.4 * (r - R + c.depth) / c.depth;
      if (Math.abs(u) < 1) outline.push([a, r]);
      return [xBack(r), xFront(r)].map(x => ({ p: onCrown(x, r, a), n: crownDir(0, r, -dr, a), c: shade }));
    }));
  }
  outline.push([TAU + outline[0][0], outline[0][1]]);
  // The slopes at both ends are cones cut by the flutes, so their outer edge is scalloped.
  polished.push(outline.map(([a, r]) => [[D.crownX0, c.backR], [xBack(r), r]].map(([x, q]) => ({ p: onCrown(x, q, a), n: crownDir(-Math.cos(slopeB), Math.sin(slopeB), 0, a), c: 0.6 }))));
  polished.push(outline.map(([a, r]) => [[xFront(r), r], [c.endX, c.endR]].map(([x, q]) => ({ p: onCrown(x, q, a), n: crownDir(Math.cos(slopeF), Math.sin(slopeF), 0, a) }))));

  // Everything round: [x, r, normal along the axis, normal outward, shade]. The tube and the back are satin and dark: the crown's
  // room has strips round its axis for the flutes to catch, and a plain polished tube would show them as a row of checks.
  const ring = (pts, to = polished, segs = 96) => to.push(range(segs).map(t => pts.map(([x, r, nx, nr, s = 1]) => ({ p: onCrown(x, r, TAU * t), n: crownDir(nx, nr, 0, TAU * t), c: s }))));
  ring([[19.0, c.tubeR, 0, 1, 0.2], [D.crownX0 + 0.25, c.tubeR, 0, 1, 0.2]], ribs);
  ring([[D.crownX0, 0.5, -1, 0, 0.3], [D.crownX0, c.backR, -1, 0, 0.3]], ribs);
  ring([[c.endX, c.endR, 1, 0], [c.endX, c.discR, 1, 0, 0.6]]);
  // the disc's side, a quarter of an ellipse that runs into the dome
  const lean = Math.atan(domeSlope(c.domeR));
  ring(range(8).map(t => {
    const e = t * (Math.PI / 2 - lean), full = Math.cos(lean);
    return [c.endX + (c.domeX - c.endX) * Math.sin(e) / full, c.domeR + (c.discR - c.domeR) * (Math.cos(e) - Math.sin(lean)) / (1 - Math.sin(lean)), Math.sin(e), Math.cos(e), 0.6 + 0.4 * t];
  }));
  ring(range(14).map(t => { const r = c.domeR * (1 - t); return [domeX(r), r, 1, domeSlope(r)]; }));
  return { polished, ribs };
}
const domeX = (r) => CROWN.top - (CROWN.top - CROWN.domeX) * (r / CROWN.domeR) ** 2;
const domeSlope = (r) => 2 * (CROWN.top - CROWN.domeX) * r / CROWN.domeR ** 2;

/** The U on the crown's end: each stroke is a ribbon with bevelled edges that follows the dome. Its walls and bevels are satin, the walls dark, so it reads. */
function emblem() {
  const e = EMBLEM, tops = [], walls = [], zc = -e.high / 2 + e.half, topZc = e.high / 2;
  for (const r of [e.half - e.stroke / 2, e.half - 1.5 * e.stroke - e.gap]) {
    // the stroke's middle line and its sideways direction: down one arm, round the bowl, up the other
    const line = [...range(4).map(t => [-r, topZc + (zc - topZc) * t, -1, 0]), ...range(28).slice(1, -1).map(t => { const a = Math.PI * (1 + t); return [r * Math.cos(a), zc + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }), ...range(4).map(t => [r, zc + (topZc - zc) * t, 1, 0])];
    const w = e.stroke / 2, sect = [[-w, -0.05], [-w, e.rise - e.edge], [-w + e.edge, e.rise], [w - e.edge, e.rise], [w, e.rise - e.edge], [w, -0.05]];
    const at = ([y, z, ny, nz], [d, h]) => { const q = [y + ny * d, z + nz * d]; return [domeX(Math.hypot(q[0], q[1])) + h, q[0], D.crownZ + q[1]]; };
    for (let i = 0; i + 1 < sect.length; i++) {
      const [a, b] = [sect[i], sect[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), side = -(b[1] - a[1]) / l, up = (b[0] - a[0]) / l;
      (i === 2 ? tops : walls).push(line.map((q) => [a, b].map(s => ({ p: at(q, s), n: unit([up, side * q[2], side * q[3]]), c: i === 0 || i === sect.length - 2 ? 0.4 : 1 }))));
    }
    for (const q of [line[0], line[line.length - 1]]) walls.push([[-w, w].map(d => ({ p: at(q, [d, -0.05]), n: [0, 0, 1], c: 0.4 })), [-w, w].map(d => ({ p: at(q, [d, e.rise - e.edge * 0.5]), n: [0, 0, 1], c: 0.4 }))]);
  }
  return { tops, walls };
}

// --- the part -------------------------------------------------------------------------------------------------------------
function mesh(geo, material, name) {
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildCase({ M, F, report }) {
  const warn = (text) => (report.warnings ||= []).push(`case: ${text}`);
  const steel = [], brushed = [], shown = { 1: quarter(true), [-1]: quarter(false) }, wall = betweenLugs();
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const q = shown[sx], put = (list, grain) => list.map(r => skin(r, { sx, sy, grain }));
    steel.push(...put(q.polished));
    brushed.push(...put(q.brushed, 'along'), ...put(q.turned, 'round'), ...put(q.rim, 'wall'), ...put(q.flat, 'flat'), ...put(wall, 'across'));
  }
  const crown = crownParts(), sign = emblem(), hole = new THREE.CylinderGeometry(HOLE_R, HOLE_R, D.seatZ, 96, 1, true).rotateX(Math.PI / 2).translate(0, 0, D.seatZ / 2);
  // The hole is seen from inside, so its faces are turned round.
  for (let i = 0, ix = hole.index; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  { const n = hole.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }

  const group = new THREE.Group();
  group.name = 'case';
  group.add(
    mesh(merge(steel), F.caseAO, 'case, polished'), mesh(merge(brushed), F.flankAO, 'case, brushed'), mesh(hole, M.dark, 'case, inside'),
    mesh(merge([...crown.polished, ...sign.tops].map(r => skin(r, { grain: 'shaft' }))), F.crownAO, 'crown, polished'),
    mesh(merge([...crown.ribs, ...sign.walls].map(r => skin(r, { grain: 'shaft' }))), F.flankAO, 'crown, satin'),
  );

  let triangles = 0;
  for (const m of group.children) {
    triangles += m.geometry.index.count / 3;
    for (const key of ['position', 'normal', 'uv']) if (m.geometry.attributes[key].array.some(v => !Number.isFinite(v))) warn(`${m.name} has a ${key} that is not a number`);
  }
  const box = new THREE.Box3().setFromBufferAttribute(group.children[1].geometry.attributes.position).union(new THREE.Box3().setFromBufferAttribute(group.children[0].geometry.attributes.position));
  if (Math.abs(box.max.y - box.min.y - 2 * D.lugTipY) > 0.06) warn(`lug to lug is ${(box.max.y - box.min.y).toFixed(2)}, not ${2 * D.lugTipY}`);
  if (Math.abs(box.min.x + D.caseR) > 0.03) warn(`the flank at 9 stands at ${(-box.min.x).toFixed(2)}, not ${D.caseR}`);
  if (triangles > 90000) warn(`${triangles} triangles, over the 90,000 allowed`);
  report.case = { nineToMiddle: +(-box.min.x).toFixed(3), tipToTip: +(box.max.y - box.min.y).toFixed(3), flutes: CROWN.flutes, triangles };
  return { group };
}
