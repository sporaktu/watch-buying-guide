// The mid-case: the satin flank with a hairline chamfer above and a polished one below, the four lugs with their polished bevel, a
// dark inner wall, the fluted crown with its cut JL, two rectangular pushers and four dimpled correctors.
// Every lug face is its own grid between two shared edges, so the edges stay crisp. The lugs are built once, for 12 and 3 o'clock,
// and mirrored by sign. Marks: [R] read off the maker's front, side and back pictures, [P] press, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, xform, polyArea, rng, BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { D } from './dims.js';
import { JL, placeMark } from './logo.js';

const R = D.caseR, TIP_Z = D.lugUnder.at(-1)[1];
const EDGE = 0.05;            // [R] the hairline of light along the flank's upper and lower edge
const LEAVE = 35.5;           // [R] degrees from 3 o'clock at which the lug leaves the round flank
const SEAT_R = 19.62;         // [R] the case's top ring starts here; inside it a dark hairline groove runs round the bezel's foot
const GROOVE_Z = 3.2;         // [E] its floor

// NOT IN DIMS: the lug's outline. Outermost pixel of all four lugs on the back picture (97.0 px/mm at the flank), averaged; the front
// picture's four lugs, averaged to cancel its tilt, agree within 0.1. D.lugOuter is up to 0.35 narrower between y 17 and 22.
const OUTER = [[16.02, 11.97], [15.3, 13.0], [14.7, 14.02], [14.2, 15.0], [13.79, 16.0], [13.46, 17.0], [13.18, 18.0], [12.95, 19.0], [12.77, 20.0], [12.62, 21.0], [12.48, 21.9]];
const CORNER = [12.37, 22.34], END = [11.5, 23.18];   // [R] the tip's cut corner, back picture; END is where bevel, end and underside meet
// The top line, D.lugTop, eased where it leaves the flat so that a reflection runs over it unbroken.
const TOP = [[16.3, 3.43], [17.15, 3.335], [17.9, 2.985], [19.0, 2.35], [20.9, 1.04], [21.9, 0], [22.6, -1], [23.05, -2], [23.33, -3], [23.5, TIP_Z]];
// NOT IN DIMS: the bevel's lower edge starts further back, at y 13.3 (D.lugBevel: 14.4), and ends at 22.3. Side picture, corrected for its perspective.
const BEVEL = [[13.3, 3.38], [14.3, 3.22], [15.3, 2.93], [16.3, 2.54], [17.3, 2.09], [18.25, 1.56], [19.15, 0.99], [20.45, 0], [21.3, -1], [21.88, -2], [22.18, -3], [22.3, TIP_Z]];
// NOT IN DIMS: the flank's lower edge, same picture. D.lugUnder is up to 0.25 lower between y 18 and 21.
const LOWER = [[11.4, -2.17], [13.0, -2.15], [15.0, -2.17], [16.6, -2.32], [18.15, -2.64], [19.1, -2.9], [20.06, -3.22], [20.8, -3.53], [21.45, TIP_Z]];
// NOT IN DIMS: how far, in plan, the bevel leans in from the outline, [y, mm]: the crisp line on the front picture, top and bottom lugs averaged.
const LEAN = [[11, 0.05], [13.3, 0.055], [15, 0.1], [16, 0.14], [17, 0.19], [18, 0.25], [19, 0.32], [20, 0.42], [20.6, 0.5]];
const FACET_IN = 22.5;        // [R] the flat under the tip starts here at the inner edge, at 21.45 at the outer one (back picture)

const CORRECTOR_Y = 4.35;     // NOT IN DIMS (4.2): 561 px from the crown's axis on the side picture, at 128 to 129 px/mm; front and SJX agree
const CROWN_TEETH = 22;       // NOT IN DIMS: counted on the side picture, unrolled round the crown's axis
const TOOTH = 0.2;            // [R] their depth
const MARK_W = 3.5;           // NOT IN DIMS (3.3): 538 px on the side picture where the crown's 5.4 are 827
const GAP = 0.07;             // [R] the dark line round pushers and correctors

const lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => p.map((v, k) => lerp(v, q[k], t));

/** A smooth curve (cubic spline over chord length) through points of any dimension, as a dense list. t0: its direction at the start. */
function spline(pts, t0 = null, steps = 480) {
  const N = pts.length, t = [0], M = [];
  for (let i = 1; i < N; i++) t.push(t[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])));
  pts[0].forEach((_, k) => {
    const a = Array(N).fill(0), b = Array(N).fill(1), c = Array(N).fill(0), d = Array(N).fill(0), h = (i) => t[i + 1] - t[i], g = (i) => (pts[i + 1][k] - pts[i][k]) / h(i);
    if (t0) { b[0] = 2 * h(0); c[0] = h(0); d[0] = 6 * (g(0) - t0[k]); }
    for (let i = 1; i < N - 1; i++) { a[i] = h(i - 1); b[i] = 2 * (h(i - 1) + h(i)); c[i] = h(i); d[i] = 6 * (g(i) - g(i - 1)); }
    for (let i = 1; i < N; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
    const s = Array(N); s[N - 1] = d[N - 1] / b[N - 1];
    for (let i = N - 2; i >= 0; i--) s[i] = (d[i] - c[i] * s[i + 1]) / b[i];
    M.push(s);
  });
  return Array.from({ length: steps + 1 }, (_, q) => {
    const u = t[N - 1] * q / steps; let i = 0; while (i < N - 2 && u > t[i + 1]) i++;
    const h = t[i + 1] - t[i], A = (t[i + 1] - u) / h, B = 1 - A;
    return pts[0].map((_, k) => A * pts[i][k] + B * pts[i + 1][k] + ((A ** 3 - A) * M[k][i] + (B ** 3 - B) * M[k][i + 1]) * h * h / 6);
  });
}
/** Reads column `to` of a dense list where column `from` (rising) is v; held at both ends. */
function reader(list, from, to) {
  return (v) => {
    if (v <= list[0][from]) return list[0][to];
    let a = 0, b = list.length - 1; if (v >= list[b][from]) return list[b][to];
    while (b - a > 1) { const m = (a + b) >> 1; if (list[m][from] <= v) a = m; else b = m; }
    return lerp(list[a][to], list[b][to], (v - list[a][from]) / (list[b][from] - list[a][from]));
  };
}
/** A path that can be asked for the point at a fraction 0..1 of its length. */
function path(list) {
  const len = [0]; for (let i = 1; i < list.length; i++) len.push(len[i - 1] + Math.hypot(...list[i].map((v, k) => v - list[i - 1][k])));
  const total = len.at(-1);
  return { total, at(f) { const s = f * total; let a = 0, b = list.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] <= s) a = m; else b = m; } return mix(list[a], list[b], Math.min(1, Math.max(0, (s - len[a]) / (len[b] - len[a] || 1)))); } };
}

/** Overwrites a grid's normals with the true ones, so that no seam shows where two grids meet. */
function trueNormals(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) n.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i), uv.getX(i)));
  return g;
}

// ---------------------------------------------------------------- the lugs
function lugCurves() {
  const c = Math.cos(LEAVE * DEG), s = Math.sin(LEAVE * DEG), start = [R * c, R * s];
  const out = spline([start, ...OUTER], [-s, c]), diag = Math.hypot(END[0] - CORNER[0], END[1] - CORNER[1]);
  // Round the corner (a parabola over 0.4 mm each side), then straight on to END.
  const from = out.at(-1), to = mix(CORNER, END, 0.42 / diag);
  for (let i = 1; i <= 24; i++) { const t = i / 24; out.push([(1 - t) ** 2 * from[0] + 2 * t * (1 - t) * CORNER[0] + t * t * to[0], (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * CORNER[1] + t * t * to[1]]); }
  for (let i = 1; i <= 12; i++) out.push(mix(to, END, i / 12));
  const outX = reader(out, 1, 0), topZ = reader(spline(TOP, [1, 0]), 0, 1), bevZ = reader(spline(BEVEL), 0, 1), lowZ = reader(spline(LOWER, [1, 0]), 0, 1), lean = reader(spline(LEAN), 0, 1);
  // The top falls a little earlier towards the outside: the dark band across the lower lugs on the front picture slants so.
  const early = (x) => 0.32 * (Math.max(0, x - D.lugInX) / (END[0] - D.lugInX)) ** 1.3, top = (x, y) => topZ(y + early(x));
  // The crease between top and bevel: the outline leaned in, then on to END.
  const crease = [];
  for (let i = 0; i < out.length && out[i][1] <= 20.5; i += 40) { const a = out[Math.max(0, i - 1)], b = out[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = lean(out[i][1]); crease.push([out[i][0] - (b[1] - a[1]) / l * d, out[i][1] + (b[0] - a[0]) / l * d]); }
  crease.push([12.05, 21.05], [11.88, 21.75], [11.72, 22.35], [11.6, 22.8], END);
  const top3 = spline(crease, null, 600).map(([x, y]) => [x, y, top(x, y)]); top3.at(-1)[2] = TIP_Z;
  const low3 = out.map(([x, y]) => [x, y, y < BEVEL.at(-1)[0] ? bevZ(y) : TIP_Z]);
  return { out, outX, topZ, top, lowZ, early, crease: path(top3), foot: path(low3), low3, start };
}

function lug(C, sx, sy, bright, polished, brushed) {
  const turned = sx * sy < 0;
  // A grid in the first quadrant's terms, put in its own. `flip` is for the first quadrant.
  const add = (list, ni, nj, at, uv, flip) => { const g = gridGeo(ni, nj, (i, j, o) => { const p = at(i / (ni - 1), j / (nj - 1)); o[0] = p[0] * sx; o[1] = p[1] * sy; o[2] = p[2]; }, uv && ((i, j, o) => uv(i / (ni - 1), j / (nj - 1), o)), { flip: flip !== turned }); list.push(g); return g; };
  const inX = D.lugInX, seat = Math.sqrt(SEAT_R ** 2 - inX ** 2), a0 = LEAVE * DEG, a1 = Math.atan2(seat, inX + EDGE);

  // The inner edge of the top: round the seat to the inner corner, then along the inside of the lug. half: the share spent on the seat.
  const half = 0.42, turn = 16.6;                                      // turn: the outline's y paired with the inner corner
  const inner = path([...Array.from({ length: 41 }, (_, i) => { const t = 17.0 + (23.5 - 17.0) * i / 40; return [inX + EDGE, t - C.early(inX + EDGE), C.topZ(t)]; })]);
  const creaseF = (() => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (C.crease.at(m)[1] < turn) lo = m; else hi = m; } return lo; })();
  const seatAt = (t, z) => { const a = lerp(a0, a1, t); return [SEAT_R * Math.cos(a), SEAT_R * Math.sin(a), z]; };
  // After the corner every station is a line of one height, so the reflections run straight across.
  const across = (f) => {
    if (f <= half) { const t = f / half; return [seatAt(t), C.crease.at(creaseF * t)]; }
    const o = C.crease.at(lerp(creaseF, 1, (f - half) / (1 - half))), w = o[1] + C.early(o[0]), k = (f - half) / (1 - half);
    return [[inX + EDGE, lerp(SEAT_R * Math.sin(a1), w, Math.min(1, k * 6)), 0], o];
  };
  const top = add(bright, 150, 15, (f, u) => { const [p, q] = across(f), x = lerp(p[0], q[0], u); let y = lerp(p[1], q[1], u); if (f > half) { const w0 = p[1], w1 = q[1] + C.early(q[0]); y = lerp(w0, w1, u) - C.early(x); } return [x, y, f === 1 ? TIP_Z : C.top(x, y)]; }, null, true);
  // Its normals turn over y 15 to 19, a longer stretch than the metal does: else the reflections crowd into one dark line, like a joint.
  trueNormals(top, (X, Y) => { const x = X * sx, w = Y * sy + C.early(x), t = Math.min(1, Math.max(0, (w - 18.5) / 4)), h = lerp(2.4, 0.06, t * t * (3 - 2 * t)), w1 = Math.min(TOP.at(-1)[0], w + h), k = (C.topZ(w1) - C.topZ(w1 - 2 * h)) / (2 * h),
    kx = k * 0.416 / (END[0] - inX) * (Math.max(0, x - inX) / (END[0] - inX)) ** 0.3, l = Math.hypot(kx, k, 1); return [-kx * sx / l, -k * sy / l, 1 / l]; });
  // The bevel, from its foot on the flank to the crease.
  add(polished, 170, 6, (f, u) => mix(C.foot.at(f), C.crease.at(f), u), null, false);
  // The flank, on from the round part. U is the length along the case, so the brushing runs through.
  const flank = C.low3.filter(p => p[1] <= BEVEL.at(-1)[0]); flank.push([C.outX(BEVEL.at(-1)[0]), BEVEL.at(-1)[0], TIP_Z]);
  const fp = path(flank.map(p => [p[0], p[1]])), zUp = (y) => (y >= BEVEL.at(-1)[0] - 1e-6 ? TIP_Z : flankTop(C, y)), zLo = (y) => Math.min(zUp(y), C.lowZ(y) + EDGE * Math.min(1, Math.max(0, (21.6 - y) / 0.5)));
  const face = add(brushed, 120, 7, (f, u) => { const [x, y] = fp.at(f); return [x, y, lerp(zLo(y), zUp(y), u)]; }, (f, u, o) => { const y = fp.at(f)[1]; o[0] = sx * sy * (R * a0 + f * fp.total) / BRUSH_TILE; o[1] = lerp(zLo(y), zUp(y), u) / BRUSH_TILE; }, false);
  trueNormals(face, (x, y, z, U) => { const f = Math.min(1, Math.max(0, (Math.abs(U) * BRUSH_TILE - R * a0) / fp.total)), p = fp.at(Math.max(0, f - 0.004)), q = fp.at(Math.min(1, f + 0.004)), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (f < 1e-6) return [Math.cos(a0) * sx, Math.sin(a0) * sy, 0]; return [(q[1] - p[1]) / l * sx, -(q[0] - p[0]) / l * sy, 0]; });
  // Under it: the hairline edge, the hollow underside, the flat under the tip.
  const inset = (f) => { const p = fp.at(Math.max(0, f - 0.004)), q = fp.at(Math.min(1, f + 0.004)), m = fp.at(f), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = EDGE * Math.min(1, Math.max(0, (21.6 - m[1]) / 0.5)); return [m[0] - (q[1] - p[1]) / l * d, m[1] + (q[0] - p[0]) / l * d]; };
  const fEnd = (() => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fp.at(m)[1] < LOWER.at(-1)[0]) lo = m; else hi = m; } return lo; })();
  add(polished, 100, 2, (f, u) => { const [x, y] = fp.at(f * fEnd), i = inset(f * fEnd); return u ? [x, y, zLo(y)] : [...i, C.lowZ(y)]; }, null, false);
  const cornerY = SEAT_R * Math.sin(Math.acos(inX / SEAT_R));
  const under = (f) => { const o = fp.at(f * fEnd), i = inset(f * fEnd), z = C.lowZ(o[1]); if (o[1] < turn) { const t = (o[1] - C.start[1]) / (turn - C.start[1]), a = lerp(a0, Math.acos(inX / SEAT_R), t); return [[SEAT_R * Math.cos(a), SEAT_R * Math.sin(a), z], [...i, z]]; } return [[inX, lerp(cornerY, FACET_IN, (o[1] - turn) / (LOWER.at(-1)[0] - turn)), z], [...i, z]]; };
  add(polished, 90, 8, (f, u) => mix(...under(f), u), null, false);
  const tipIn = (u) => { const x = lerp(inX, END[0], u); return [x, 23.5 - C.early(x), TIP_Z]; }, side = path([...C.out.filter(p => p[1] > LOWER.at(-1)[0]).map(p => [p[0], p[1], TIP_Z])]);
  add(polished, 12, 26, (f, u) => mix(mix([inX, FACET_IN, TIP_Z], [C.outX(LOWER.at(-1)[0]), LOWER.at(-1)[0], TIP_Z], u), u < 0.4 ? tipIn(u / 0.4) : side.at(1 - (u - 0.4) / 0.6), f), null, false);
  // The inside of the lug, with a hairline edge to the top.
  const topIn = (f) => { const p = inner.at(f), q = inner.at(Math.min(1, f + 0.01)), r = inner.at(Math.max(0, f - 0.01)), l = Math.hypot(q[1] - r[1], q[2] - r[2]) || 1; return [p, [inX, p[1] + (q[2] - r[2]) / l * EDGE, Math.max(TIP_Z, p[2] - (q[1] - r[1]) / l * EDGE)]]; };
  const lowIn = path([...Array.from({ length: 41 }, (_, i) => { const yo = lerp(turn, LOWER.at(-1)[0], i / 40); return [inX, lerp(cornerY, FACET_IN, i / 40), C.lowZ(yo)]; }), [inX, 23.45, TIP_Z]]);
  add(polished, 70, 2, (f, u) => topIn(f)[1 - u], null, true);
  add(polished, 70, 5, (f, u) => { const b = topIn(f)[1], a = lowIn.at(f); a[1] = Math.min(a[1], b[1]); return mix(a, b, u); }, null, true);
}
const flankTop = (C, y) => (y < BEVEL[0][0] ? D.caseTopZ - EDGE : Math.min(D.caseTopZ - EDGE, C.bevAt(y)));

// ---------------------------------------------------------------- the round flank, with real holes for pushers and correctors
/** A stretch of flank from angle a to b with a hole: rays from the hole's middle [angle, z] to the stretch's edge. */
function holed(a, b, z0, z1, [ha, hz], hole, brushed, dark, turns = []) {      // turns: more directions to send a ray, where the hole's rim bends
  const S = R * DEG, x0 = (a - ha) * S, x1 = (b - ha) * S, y0 = z0 - hz, y1 = z1 - hz, angles = [...turns];
  for (let i = 0; i < 88; i++) angles.push(TAU * i / 88 + 0.01);
  for (const [x, y] of [[x1, y1], [x0, y1], [x0, y0], [x1, y0]]) angles.push((Math.atan2(y, x) + TAU) % TAU);
  angles.sort((p, q) => p - q);
  const edge = (t) => { const c = Math.cos(t), s = Math.sin(t); return Math.min(c > 0 ? x1 / c : c < 0 ? x0 / c : Infinity, s > 0 ? y1 / s : s < 0 ? y0 / s : Infinity); };
  const on = (t, d, r, o) => { const w = ha * DEG + d * Math.cos(t) / R; o[0] = r * Math.cos(w); o[1] = r * Math.sin(w); o[2] = hz + d * Math.sin(t); };
  const g = gridGeo(9, angles.length, (i, j, o) => { const t = angles[j]; on(t, lerp(hole(t), edge(t), i / 8), R, o); }, (i, j, o) => { const t = angles[j % angles.length], d = lerp(hole(t), edge(t), i / 8); o[0] = (ha * S + d * Math.cos(t)) / BRUSH_TILE; o[1] = (hz + d * Math.sin(t)) / BRUSH_TILE; }, { closedJ: true });
  brushed.push(trueNormals(g, (x, y) => [x / R, y / R, 0]));
  dark.push(gridGeo(2, angles.length, (i, j, o) => on(angles[j], hole(angles[j]), i ? R : R - 1.1, o), null, { closedJ: true }), gridGeo(2, angles.length, (i, j, o) => on(angles[j], i ? hole(angles[j]) : 0.001, R - 1.1, o), null, { closedJ: true }));
}
/** How far a rectangle hw by hh with corners of radius r reaches in direction t. */
const boxReach = (hw, hh, r) => (t) => {
  const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), d = Math.min(c > 1e-9 ? hw / c : Infinity, s > 1e-9 ? hh / s : Infinity), x = d * c, y = d * s;
  if (x <= hw - r || y <= hh - r) return d;
  const cx = hw - r, cy = hh - r, b = c * cx + s * cy; return b + Math.sqrt(Math.max(0, b * b - cx * cx - cy * cy + r * r));
};

function roundParts(bright, polished, brushed, dark) {
  const zT = D.caseTopZ, zUp = zT - EDGE, zL = D.flankLowZ, zLo = zL + EDGE, zB = D.caseLowZ;
  const meet = (r) => Math.acos((D.lugInX + EDGE + 0.02) / r) / DEG;      // where a circle runs into the inside of a lug
  const strip = (a, b) => brushed.push(trueNormals(gridGeo(5, Math.max(2, Math.ceil(b - a) + 1), (i, j, o) => { const w = lerp(a, b, j / Math.max(1, Math.ceil(b - a))) * DEG; o[0] = R * Math.cos(w); o[1] = R * Math.sin(w); o[2] = lerp(zLo, zUp, i / 4); },
    (i, j, o) => { o[0] = R * lerp(a, b, j / Math.max(1, Math.ceil(b - a))) * DEG / BRUSH_TILE; o[1] = lerp(zLo, zUp, i / 4) / BRUSH_TILE; }, { flip: true }), (x, y) => [x / R, y / R, 0]));
  const P = D.pusher, bw = P.wide / 2 + GAP, bh = P.tall / 2 + GAP, box = boxReach(bw, bh, 0.42), turns = [0, 1, 2, 3].flatMap(q => Array.from({ length: 9 }, (_, i) => { const w = (q + i / 8) * Math.PI / 2, u = q === 0 || q === 3 ? 1 : -1, v = q < 2 ? 1 : -1; return (Math.atan2(v * (bh - 0.42) + 0.42 * Math.sin(w), u * (bw - 0.42) + 0.42 * Math.cos(w)) + TAU) % TAU; })), dot = () => D.corrector.r + GAP, right = Math.asin(CORRECTOR_Y / R) / DEG, left = Math.asin(D.corrector.left / R) / DEG;
  const spots = [];
  for (const s of [1, -1]) {
    holed(Math.min(s * 18, s * LEAVE), Math.max(s * 18, s * LEAVE), zLo, zUp, [s * P.deg, P.z], box, brushed, dark, turns);
    holed(Math.min(s * 8, s * 18), Math.max(s * 8, s * 18), zLo, zUp, [s * right, D.corrector.z], dot, brushed, dark); spots.push(s * right);
    holed(180 + Math.min(s * 23, s * LEAVE), 180 + Math.max(s * 23, s * LEAVE), zLo, zUp, [180 + s * left, D.corrector.z], dot, brushed, dark); spots.push(180 + s * left);
  }
  strip(-8, 8); strip(157, 203); strip(meet(R), 180 - meet(R)); strip(180 + meet(R), 360 - meet(R));

  const turned = (list, runs, a, b) => list.push(lathe(runs, a == null ? { segs: 288 } : { segs: Math.ceil((b - a) * 1.5), phi0: a * DEG, phiLen: (b - a) * DEG }));
  // The flank's hairline edges, the flat round the bezel, and the step under the flank. Between the lugs each circle stops at the lug.
  const flat = [[R - EDGE, zT], [SEAT_R, zT]], rims = [[[R, zUp], [R - EDGE, zT]], [[SEAT_R, zL - 0.1], [R - EDGE, zL]], [[R - EDGE, zL], [R, zLo]]];
  for (const a of [0, 180]) {
    turned(polished, rims, a - LEAVE, a + LEAVE); turned(bright, [flat], a - LEAVE, a + LEAVE);
    for (const run of [flat, ...rims]) (run === flat ? bright : polished).push(gridGeo(2, 91, (i, j, o) => { const [q, z] = run[i], w = (a + lerp(meet(q), 180 - meet(q), j / 90)) * DEG; o[0] = q * Math.cos(w); o[1] = q * Math.sin(w); o[2] = z; }, null, { flip: true }));
    // The flat's end, a step of a tenth of a millimetre over the lug's falling top.
    for (const s of [1, -1]) { const x = D.lugInX + EDGE + 0.02, sy = a ? -1 : 1, ends = [[SEAT_R, zT], [R - EDGE, zT], [R, zUp]]; polished.push(gridGeo(2, 3, (i, j, o) => { const [q, z] = ends[j]; o[0] = s * x; o[1] = sy * Math.sqrt(q * q - x * x); o[2] = i ? z : 3.1; }, null, { flip: s * sy > 0 })); }
  }
  // Below: a small step (the double line on the side picture), then the polished chamfer down to the case back, very slightly full.
  turned(polished, [[[SEAT_R - 0.02, zL - 0.17], [SEAT_R - 0.02, zL + 0.12]], [[18.9, zB], [19.02, zB]], [[19.02, zB], [19.18, zB + 0.17], [19.33, zB + 0.315], [19.47, zB + 0.445], [SEAT_R - 0.02, zL - 0.17]], [[SEAT_R, zT + 0.0], [SEAT_R, GROOVE_Z]]]);
  turned(dark, [[[SEAT_R + 0.01, GROOVE_Z], [17.4, GROOVE_Z]], [[17.4, GROOVE_Z], [17.4, zB + 0.02]], [[17.4, zB + 0.02], [18.95, zB + 0.02]],
    [[17.5, zB + 0.05], [17.5, GROOVE_Z - 0.05]]]);      // the last closes the view in through the gaps round pushers and correctors

  // The correctors: a round-shouldered ring, a fine groove, a lip, and the turned dimple a tool is pressed into.
  const r = D.corrector.r, button = () => lathe([
    [[r, -0.6], [r, -0.02]],
    [[r, -0.02], [r - 0.03, 0.05], [r - 0.1, 0.095], [r - 0.19, 0.1], [r - 0.28, 0.07], [r - 0.35, 0.01]],
    [[r - 0.35, 0.01], [r - 0.37, -0.1]], [[r - 0.37, -0.1], [r - 0.41, -0.1]], [[r - 0.41, -0.1], [r - 0.42, 0.02]],
    [[r - 0.42, 0.02], [r - 0.45, 0.055], [r - 0.5, 0.065], [r - 0.54, 0.05]],
    [[r - 0.54, 0.05], [0.24, -0.1], [0.05, -0.2]], [[0.05, -0.2], [0, -0.2]]], { segs: 48 });
  for (const w of spots) polished.push(xform(button(), { ry: Math.PI / 2, rz: w * DEG, t: [R * Math.cos(w * DEG), R * Math.sin(w * DEG), D.corrector.z] }));
}

// ---------------------------------------------------------------- crown
/** Cuts triangles until no side is longer than `max`. Both triangles at a side split it at the same point, so it stays closed. */
function cutFine(tris, max) {
  const out = [], len = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, stack = [...tris], m2 = max * max;
  while (stack.length) {
    const [a, b, c] = stack.pop(), l = [len(a, b), len(b, c), len(c, a)], k = l.indexOf(Math.max(...l));
    if (l[k] <= m2) { out.push([a, b, c]); continue; }
    const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    stack.push([p, m, r], [m, q, r]);
  }
  return out;
}
/** Flat triangles as a mesh over z(x, y), with normals from its slope; grey goes to the vertex colour. */
function sheet(tris, z, normal, grey = 1) {
  const P = [], N = [], U = [], C = [];
  for (const [a, b, c] of tris) for (const p of (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0 ? [a, b, c] : [a, c, b]) { P.push(p[0], p[1], z(p[0], p[1])); N.push(...normal(p[0], p[1])); U.push(p[0], p[1]); C.push(grey, grey, grey); }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  return g;
}
const triangles = (contour, holes = []) => { const v = (p) => p.map(([x, y]) => new THREE.Vector2(x, y)), all = [contour, ...holes].flat(); return THREE.ShapeUtils.triangulateShape(v(contour), holes.map(v)).map(f => f.map(i => all[i])); };

/** Built along +Z from its inner end and laid along +X: the picture's right is then towards the back, its top towards 12. */
function crown() {
  const K = D.crown, L = K.x1 - K.x0, top = K.capX - K.x0, flatR = 2.05, dome = 0.02, cut = 0.16;
  const tooth = (phi) => { const v = Math.abs(((phi * CROWN_TEETH / TAU) % 1 + 1) % 1 * 2 - 1); return v < 0.12 ? v * v / 0.24 : v - 0.06; };   // 0 at a tip, softly rounded, to 0.94 in a valley
  // Each tooth runs its full length and is cut off by a cone at both ends, which gives the small bright facets round the cap.
  const VALLEY = K.r - TOOTH, SEG = CROWN_TEETH * 16, tip = (j) => K.r - TOOTH * Math.max(0, tooth(TAU * j / SEG)), back = (q) => 0.2 + 0.22 * (q - VALLEY) / TOOTH, front = (q) => L - 0.16 * (q - VALLEY) / TOOTH;
  const grey = (i, j, o) => { o[0] = o[1] = o[2] = 1 - 0.35 * (K.r - tip(j)) / TOOTH; }, ringed = (n, f) => gridGeo(n, SEG, (i, j, o) => { const [q, z] = f(i / (n - 1), tip(j)), a = TAU * j / SEG; o[0] = q * Math.cos(a); o[1] = q * Math.sin(a); o[2] = z; }, (i, j, o) => { o[0] = j / SEG; o[1] = i / (n - 1); }, { closedJ: true, flip: true, color: grey });
  const wheel = merge([lathe([[[2.02, 0.02], [VALLEY + 0.01, 0.2]]], { segs: SEG, shade: () => 0.7 }), ringed(3, (t, q) => { const v = lerp(VALLEY, q, t); return [v, back(v)]; }),
    ringed(4, (t, q) => [q, lerp(back(q), front(q), t)]), ringed(3, (t, q) => { const v = lerp(q, VALLEY, t); return [v, front(v)]; })]);
  const zd = (x, y) => top - dome * (x * x + y * y), nd = (x, y) => { const l = Math.hypot(2 * dome * x, 2 * dome * y, 1); return [2 * dome * x / l, 2 * dome * y / l, 1 / l]; }, z1 = zd(flatR, 0);
  const round = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8, w = K.capR - flatR; return [flatR + w * Math.cos(a), z1 - 0.13 + 0.13 * Math.sin(a)]; });
  const cap = lathe([[[K.r - 0.18, L], [K.capR + 0.07, L]], [[K.capR + 0.07, L], [K.capR + 0.05, L - 0.06]], [[K.capR + 0.05, L - 0.06], [K.capR, L - 0.06]], [[K.capR, L - 0.06], [K.capR, z1 - 0.13]], round], { segs: 96, shade: (r, z) => (z < L - 0.03 ? 0.4 : 1) });
  const mark = placeMark(JL, MARK_W, 0, -0.94).map(p => (polyArea(p.outer) > 0 ? p.outer : [...p.outer].reverse())), ring = Array.from({ length: 96 }, (_, i) => [flatR * Math.cos(TAU * i / 96), flatR * Math.sin(TAU * i / 96)]);
  const face = sheet(cutFine(triangles(ring, mark), 0.3), zd, nd), walls = [];
  for (const p of mark) p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0]; if (l < 1e-6) return;
    const q = [[...a, zd(...a)], [...b, zd(...b)], [...b, top - cut], [...a, top - cut]], g = new THREE.BufferGeometry(), six = [0, 1, 2, 0, 2, 3].map(k => q[k]);
    for (const [k, v, s] of [['position', six.flat(), 3], ['normal', six.flatMap(() => n), 3], ['uv', six.flatMap(v => [v[0], v[2]]), 2], ['color', six.flatMap(v => Array(3).fill(v[2] > top - cut + 1e-6 ? 0.9 : 0.5)), 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); walls.push(g); });
  const lay = (g) => xform(g, { ry: Math.PI / 2, t: [K.x0, 0, 0] }), flat = (g) => (g.index ? g.toNonIndexed() : g);
  return { steel: lay(merge([wheel, cap, face, ...walls].map(flat))), floor: lay(sheet(mark.flatMap(p => triangles(p)), () => top - cut, () => [0, 0, 1], 0.42)), neck: lay(lathe([[[2.06, -0.5], [2.06, 0.1]]], { segs: 48 })) };
}
/** The pitted ground of the cut JL: a small tileable normal map of round grains about 0.05 mm across. */
function grainMap(size = 128) {
  const r = rng(41), h = Float32Array.from({ length: size * size }, () => r()), d = new Uint8Array(size * size * 4), H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 0.8, dy = (H(x, y + 1) - H(x, y - 1)) * 0.8, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4; d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- pushers
/** One block, its axis along +X: satin sides, a polished chamfer along both long edges, a polished face bowed along its length. */
function pusher() {
  const P = D.pusher, hw = P.wide / 2, hh = P.tall / 2, r = 0.35, around = [];
  const CH = { in: 0.46, back: 0.36, end: 0.09 };                       // [R] chamfer: 0.46 of the height, 0.36 of the reach; the short ends are only eased
  const bow = (y) => -(y * y) / (2 * 24);                              // [R] the face is a little rounder than the case
  const add = (y, z, n) => around.push({ y, z, n }), r1 = 0.12;           // r1: the corner radius of the face itself
  for (const [cy, cz, a] of [[hw - r, hh - r, 0], [-hw + r, hh - r, 90], [-hw + r, -hh + r, 180], [hw - r, -hh + r, 270]]) for (let i = 0; i <= 8; i++) { const t = (a + 90 * i / 8) * DEG; add(cy + r * Math.cos(t), cz + r * Math.sin(t), [Math.cos(t), Math.sin(t)]); }
  // Even steps on the straight runs, so that the bow of the face is round along them.
  const pts = []; around.forEach((p, i) => { const q = around[(i + 1) % around.length], l = Math.hypot(q.y - p.y, q.z - p.z), n = Math.max(1, Math.ceil(l / 0.25)); for (let k = 0; k < n; k++) pts.push({ y: lerp(p.y, q.y, k / n), z: lerp(p.z, q.z, k / n), n: mix(p.n, q.n, k / n) }); });
  const len = [0]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; len.push(len[i] + Math.hypot(q.y - p.y, q.z - p.z)); });
  const M = pts.length, top = (p) => { const y = (p.y - r * p.n[0]) * (hw - CH.end - r1) / (hw - r) + r1 * p.n[0], z = (p.z - r * p.n[1]) * (hh - CH.in - r1) / (hh - r) + r1 * p.n[1]; return [P.reach + bow(y), y, z]; };
  const low = (p) => [P.reach + bow(p.y) - lerp(CH.end, CH.back, p.n[1] * p.n[1]), p.y, p.z];
  const at = (f) => (i, j, o) => { const v = f(i, pts[j]); o[0] = v[0]; o[1] = v[1]; o[2] = v[2]; };
  const side = gridGeo(4, M, at((i, p) => { const t = low(p); return [lerp(18.6, t[0], i / 3), p.y, p.z]; }), (i, j, o) => { o[0] = len[j] / BRUSH_TILE; o[1] = lerp(18.6, low(pts[j % M])[0], i / 3) / BRUSH_TILE; }, { closedJ: true, flip: true });
  const chamfer = gridGeo(3, M, at((i, p) => mix(low(p), top(p), i / 2)), null, { closedJ: true, flip: true });
  // The face, from its rim to a line along its middle.
  const face = gridGeo(6, M, at((i, p) => { const t = top(p), y = t[1], z = t[2] * (1 - i / 5); return [P.reach + bow(y), y, z]; }), null, { closedJ: true, flip: true });
  trueNormals(face, (x, y) => { const l = Math.hypot(1, y / 24); return [1 / l, y / 24 / l, 0]; });
  for (const g of [side, chamfer, face]) g.translate(0, 0, P.z);
  return { satin: side, bright: merge([chamfer, face]) };
}

export function buildCase({ F, report }) {
  const group = new THREE.Group(), bright = [], polished = [], brushed = [], dark = [], own = [];
  const mesh = (geo, mat, name, to = group) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const C = lugCurves();
  C.bevAt = reader(spline(BEVEL), 0, 1);
  for (const sx of [1, -1]) for (const sy of [1, -1]) lug(C, sx, sy, bright, polished, brushed);
  roundParts(bright, polished, brushed, dark);
  const K = crown();
  dark.push(K.neck);
  mesh(merge(bright), F.bright, 'case top');
  mesh(merge(polished), F.polished, 'case polished');
  mesh(merge(brushed), F.brushed, 'case flank');
  mesh(merge(dark), F.shadow, 'case inner wall');
  mesh(K.steel, F.polishedAO, 'crown');
  const ground = F.blasted.clone(); ground.vertexColors = true; ground.normalMap = grainMap(); own.push(ground);
  mesh(K.floor, ground, 'crown JL ground');

  const pushers = {}, block = pusher();
  for (const [key, s] of [['start', 1], ['reset', -1]]) {
    const object = new THREE.Group(), a = s * D.pusher.deg * DEG;
    object.name = `pusher ${key}`; object.rotation.z = a; group.add(object);
    mesh(block.satin, F.brushed, `${object.name} sides`, object); mesh(block.bright, F.polished, `${object.name} face`, object);
    pushers[key] = { object, set(v) { const d = -Math.min(1, Math.max(0, v)) * D.pusher.travel; object.position.set(d * Math.cos(a), d * Math.sin(a), 0); } };
  }
  let tris = 0; group.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) { report.case = { triangles: Math.round(tris) }; if (tris > 110000) report.warnings.push(`case: ${Math.round(tris)} triangles, over 110000`); }
  return { group, pushers, dispose() { for (const m of own) { if (m.normalMap) m.normalMap.dispose(); m.dispose(); } } };
}
