// The four-row "brick" bracelet: both halves, from the end link to pin N (the last two rows are clasp.js's), and the two
// end links. The loop, the rows and the taper are band.js's.
//
// Everything is drawn in the band's own coordinates: s along the band from pin 0, x across it, v out from the pin line.
// bandPath() turns s and v into the watch's y and z along one smooth curve: under the lug tops, then through the pins.
// TRICK, stated: each link is bent to that curve and its ends are cut square to it, so the band is smooth at every joint
// and no two links close on each other at the wrist. The real links are straight and all alike; at 12 degrees a joint
// the two differ by 0.1 mm in the middle of a link.
//
// One row: four bricks in a dark trough, a bar down each side, a foot inside each bar at the wrist. The plates between the
// feet stand half a row out of step with the bricks (seen inside the band on the maker's three-quarter picture), so each
// one lies across a joint. A closed dark tube runs inside, so no light comes through a slit or a seam.
//
// On the wrist (docs/watch3d-wrist-view.md) the kit puts whole links in or takes them out, so everything here is cut at the joints
// and shares no corner with the next link. One piece the length of a half would make it take the band for a strap.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { bandLine, checkBand } from '../../kit/knuckle.js';
import { polyGap, sideBright, sideHair, strip, sweep } from '../../kit/link.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugSlope, lugUnder, underLugTop } from './dims.js';

/** The written figures, for tools/watch3d-loopcheck.mjs: the same object solveBand() reads. */
export const BRACELET = BAND;

// NOT IN DIMS: the brick's section. [R] read on the maker's front and three-quarter pictures, [E] estimated.
const BEVEL_DROP = 0.30;    // [R] the end bevel falls this far: 32 degrees, from how its height in the picture changes row by row
const SLIT_FLOOR = 0.10;    // [R] the open gap between two bricks. The slits are V-shaped: polished slopes run down into BAND.slit and leave this much dark
const SLOPE_W = 0.13;       // [R] how far a slope eats into the brick's top; with the slit itself, 0.61 across from top to top [0.5 to 0.66]
const OUTER_W = 0.20;       // [R] the same beside a side bar, where the dark line is BAR_GAP
const SLOPE_DROP = 0.30;    // [E] as deep as the end bevel, so that the two meet in a clean mitre
const CROWN = 0.07;         // [E] soft rounding along a brick: its top falls this far to each end
const FALL = 0.05;          // [E] and this much more to the end away from the case, which gives the stepped look
const FAR_BEVEL = 0.24, FAR_DROP = 0.21;   // [R] the end link's cut-off bricks have a bevel at that end too
const END_R = 0.07;         // [R] the bright rounded edge at that end
const TROUGH = 0.62;        // [E] depth of the dark floor between the bricks
// NOT IN DIMS: the bars, feet and plates.
const BAR_LOW = 0.06;       // [E] a bar's top lies this far under the crests, midway in a brick's own rise and fall
const BAR_GAP = 0.10;       // [R] dark line between a bar and the brick beside it
const BAR_EDGE = 0.14;      // [R] the bar's polished outer edge, the bright line down each side in the front picture
const BAR_R = 0.16;         // [E] its corners at the outer face; no less than BAR_EDGE, or the round edge folds over itself
const WRIST_R = 0.38;       // [R] its rounded corners at the wrist: parts/clasp-lug-large.png
const FOOT_W = 1.95;        // [R] a bar and its foot together, seen from inside the band
const PLATE_UP = 0.75;      // [E] thickness of a wrist plate
const PAST = 0.15;          // [E] plates and tabs lie this much past the middle of their joint, so that each clearly belongs to the link after it
const LAP = 0.01;           // two lengths of the dark tube overlap by twice this: no gap, and no corner in common
// NOT IN DIMS: the screw head, on the first free link of parts/clasp-lug-large.png (bar 2.4 thick, 4.0 long there).
const SCREW = { s: 0.96, v: -0.25, r: 0.65, slot: 0.13 };   // [R] from the link's upper end; from the pin line; radius; half the slot
const SCREW_ON = [[], [1]];  // links with a head, on the 12 and the 6 o'clock half. One link only, the first that is clear of the lug: the
                             // picture shows the next bar plain, and no picture confirms a head anywhere else
const SCREW_SIDE = -1;       // x before the half turn, which puts it on the 3 o'clock side of the 6 o'clock half, as pictured
// NOT IN DIMS: the end link.
const END_IN = D.wallY - 0.2;   // it runs this far in, into the case wall
const BRICK_R = 19.45;      // [R] its bricks stop on this circle: 19.8 in the front picture, less what its view from 10 degrees below adds
const END_ROW = 2.9;        // [R] its last row is whole and has the bevel; what is left of the row before runs in to the circle
const COLLAR_R = D.seatR + 0.02;   // under the bezel, the case's round wall (case.js) carried on between the lugs, 0.02 clear of it
const COLLAR_FOOT = 19.38;  // [R] it flares out to the bricks and leaves a thin dark line: parts/clasp-lug-large.png
const LUG_BITE = 0.2;       // its body runs this far into each lug, low down, to shut the 0.1 of air beside it

const UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, HALF_SEAM = BAND.seam / 2, FLOOR = UP - TROUGH;
const T = BRUSH_TILE;
const lerp = (a, b, t) => a + (b - a) * t;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const SEAM_SHADE = 0.35;   // how far the dark of a seam reaches along a block
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------------------------------------------------
// The band's curve

/**
 * { at(s) -> { P, N }, point(s, v) -> [y, z], turn0, sOf(y, v), N }. s < 0 is the end link: its line hangs under the lug
 * tops and swings, over its last 4 mm, to the direction the band has at pin 0.
 */
export function bandPath(L) {
  const p = BAND.pitch, n = L.pins.length - 1, depth = BAND.topGap + UP;
  const lugDir = Math.atan(lugSlope(BAND.pinBaseY)), turn0 = L.heading[0] - lugDir, line = bandLine(L, turn0);
  const ys = [], ss = [];
  for (let y = BAND.pinBaseY, s = 0, q = null; y > 12; y -= 0.02) {
    const r = underLugTop(y, depth);
    if (q) s -= Math.hypot(r[0] - q[0], r[1] - q[1]);
    ys.push(y); ss.push(s); q = r;
  }
  const swing = Math.tan(turn0 / 2);
  const hung = (s) => {
    let lo = 0, hi = ss.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] >= s) lo = m; else hi = m; }
    const y = lerp(ys[lo], ys[hi], (s - ss[lo]) / (ss[hi] - ss[lo]));
    const off = s > -4 ? swing * s * (1 + s / 4) ** 2 : 0;
    return underLugTop(y, depth - off);
  };
  const at = (s) => {
    if (s >= n * p) {
      const c = Math.cos(L.headHeading), d = Math.sin(L.headHeading), e = s - n * p, P = L.pins[n];
      return { P: [P[0] + e * c, P[1] + e * d], N: [-d, c] };
    }
    if (s >= 0) return line(s / p);
    const a = hung(s - 0.01), b = hung(Math.min(0, s + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { P: hung(s), N: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] };
  };
  const point = (s, v) => { const { P, N } = at(s); return [P[0] + N[0] * v, P[1] + N[1] * v]; };
  // the s at which the band, v above its pin line, stands over y (end link only)
  const sOf = (y, v) => { let lo = -9, hi = 0; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (point(m, v)[0] < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  return { at, point, turn0, sOf, N: n };
}

// ---------------------------------------------------------------------------------------------------------------------
// Surfaces

/**
 * A surface from rows i along the band and columns j across it. f(i, j) gives [s, x, v]; `out` is the way it faces, in
 * the same three directions, and settles the winding. grey: a number, or grey(i, j). It always carries colours, since
 * the finishes multiply by them.
 */
function patch(path, ni, nj, f, out, grey = 1) {
  const W = [], S = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const q = f(i, j), w = path.point(q[0], q[2]); S.push(q); W.push([q[1], w[0], w[1]]); }
  const g = typeof grey === 'number' ? () => grey : grey;
  let turn = 0;
  for (let i = 0; i < ni - 1; i++) {
    for (let j = 0; j < nj - 1; j++) {
      const a = W[i * nj + j], b = W[(i + 1) * nj + j + 1], c = W[(i + 1) * nj + j], d = W[i * nj + j + 1];
      const u = [0, 1, 2].map(k => b[k] - a[k]), w = [0, 1, 2].map(k => d[k] - c[k]), { N } = path.at(S[i * nj + j][0]);
      const o = [out[1], out[0] * N[1] + out[2] * N[0], -out[0] * N[0] + out[2] * N[1]];
      turn += (u[1] * w[2] - u[2] * w[1]) * o[0] + (u[2] * w[0] - u[0] * w[2]) * o[1] + (u[0] * w[1] - u[1] * w[0]) * o[2];
    }
  }
  return gridGeo(ni, nj,
    (i, j, o) => { const w = W[i * nj + j]; o[0] = w[0]; o[1] = w[1]; o[2] = w[2]; },
    (i, j, o) => { const q = S[i * nj + j]; o[0] = q[0] / T; o[1] = (q[1] + (out[1] ? q[2] : 0)) / T; },   // the grain runs along the band
    { flip: turn < 0, color: (i, j, o) => { o[0] = o[1] = o[2] = g(i, j); } });
}

/**
 * A brick's heights along the band: crest(s) of its satin top and its far end, side(s) of the foot of its side slopes, and
 * part(s), how much of a side slope's width is left where the far end cuts into it. far: the cut-off brick's second bevel.
 */
function brickLine(s0, s1, { cut = false, far = false } = {}) {
  const a = cut ? s0 : s0 + BAND.bevel, b = s1 - (far ? FAR_BEVEL : END_R);
  const top = (s) => {
    if (cut) return UP - (CROWN + FALL) * Math.min(1, Math.max(0, (s - s1 + 3) / 3)) ** 2;
    const t = (s - a) / (s1 - a);
    return UP - CROWN * (2 * t - 1) ** 2 - FALL * t;
  };
  const drop = (s) => (s <= b ? 0 : far ? FAR_DROP * (s - b) / FAR_BEVEL : END_R - Math.sqrt(Math.max(0, END_R ** 2 - (s - b) ** 2)));
  const crest = (s) => top(Math.min(s, b)) - drop(s);
  const side = (s) => top(Math.min(s, b)) - SLOPE_DROP;
  const part = (s) => 1 - drop(s) / SLOPE_DROP;
  const roll = far ? [s1] : [1, 2, 3, 4].map(k => b + END_R * Math.sin(k * Math.PI / 8));
  return { a, b, crest, side, part, roll, foot: top(a) - BEVEL_DROP };
}

/** The outline of a brick seen from the side, [s, v], for the band check: the same line the surface below is made from. */
function brickOutline(s0, s1) {
  const q = brickLine(s0, s1), out = [[s0, FLOOR], [s1, FLOOR]];
  for (const s of [...q.roll].reverse()) out.push([s, q.crest(s)]);
  for (const s of range(q.b, q.a, 10)) out.push([s, q.crest(s)]);
  out.push([s0, q.foot]);
  return out;
}

/**
 * One brick from s0 to s1. x0(s), x1(s): the feet of its side slopes; w0, w1: how wide the slopes are. Satin top, polished bevel
 * toward the case, polished slopes, a round bright edge at the far end (or a second bevel: far), and walls down to the
 * trough. `start(x)`, for the end link, is where the brick begins on the case's circle; it has no bevel there. Adds to { brick, bevel }.
 */
function addBrick(path, into, s0, s1, x0, x1, w0, w1, { start = null, far = false } = {}) {
  const q = brickLine(s0, s1, { cut: !!start, far }), nx = start ? 9 : 3, ns = 10;
  const in0 = (s) => x0(s) + w0 * q.part(s), in1 = (s) => x1(s) - w1 * q.part(s), xIn = (s, t) => lerp(in0(s), in1(s), t);
  // satin top; its far end lies a little in the shade of the step
  into.brick.push(patch(path, ns + 1, nx, (i, j) => {
    const t = j / (nx - 1), s = lerp(start ? start(xIn(s0, t)) : q.a, q.b, i / ns);
    return [s, xIn(s, t), q.crest(s)];
  }, [0, 0, 1], (i) => 1 - 0.12 * smooth((i / ns - 0.75) / 0.25)));
  const rs = [q.b, ...q.roll];
  into.bevel.push(patch(path, rs.length, nx, (i, j) => [rs[i], xIn(rs[i], j / (nx - 1)), q.crest(rs[i])], [0.5, 0, 1], (i) => 1 - 0.4 * i / (rs.length - 1)));
  if (!start) {
    into.bevel.push(patch(path, 2, 2, (i, j) => (i ? [q.a, xIn(q.a, j), q.crest(q.a)] : [s0, j ? x1(s0) : x0(s0), q.foot]), [-1, 0, 1], (i) => (i ? 1 : 0.8)));
    into.bevel.push(patch(path, 2, 2, (i, j) => [s0, i ? x1(s0) : x0(s0), j ? FLOOR : q.foot], [-1, 0, 0], (i, j) => (j ? 0.08 : 0.3)));
  } else {
    // the end on the case's circle: a small round edge, then a wall
    const xs = [x0(s0), ...range(in0(s0), in1(s0), 8), x1(s0)], n = xs.length;
    const e = (j, k) => { const s = start(xs[j]); return [s - [0, 0.05, END_R][k], xs[j], j === 0 || j === n - 1 ? q.side(s) : q.crest(s) - [0, 0.02, END_R][k]]; };
    into.bevel.push(patch(path, 3, n, (i, j) => e(j, i), [-1, 0, 1]));
    into.bevel.push(patch(path, 2, n, (i, j) => { const r = e(j, 2); return i ? [r[0], r[1], FLOOR] : r; }, [-1, 0, 0], (i) => (i ? 0.1 : 0.6)));
  }
  for (const [sd, edge, inn] of [[-1, x0, in0], [1, x1, in1]]) {
    const a0 = start ? start(edge(s0)) : q.a, ls = [...range(a0, q.b, ns), ...q.roll], low = 0.75;
    if (!start) into.bevel.push(patch(path, 2, 2, (i, j) => (i ? [q.a, j ? inn(q.a) : edge(q.a), j ? q.crest(q.a) : q.side(q.a)] : [s0, edge(s0), q.foot]), [0, sd, 1], (i, j) => (i && j ? 1 : low)));
    into.bevel.push(patch(path, ls.length, 2, (i, j) => [ls[i], j ? inn(ls[i]) : edge(ls[i]), j ? q.crest(ls[i]) : q.side(ls[i])], [0, sd, 1], (i, j) => (j ? 1 : low)));
    const wl = [start ? a0 - END_R : s0, ...ls];
    into.bevel.push(patch(path, wl.length, 2, (i, j) => [wl[i], edge(wl[i]), j ? FLOOR : !start && i === 0 ? q.foot : q.side(wl[i])], [0, sd, 0], (i, j) => (j ? 0.08 : 0.3)));
  }
  const X = [x0(s1), in0(s1), in1(s1), x1(s1)];
  into.bevel.push(patch(path, 2, 4, (i, j) => [s1, X[j], i ? FLOOR : j === 0 || j === 3 ? q.side(s1) : q.crest(s1)], [1, 0, 0], (i) => (i ? 0.08 : 0.45)));
}

/** A row of bricks from s0 to s1. Beside a slit a brick's slope runs on down into it; beside a bar it stops at rowsAt()'s edge. */
export function addRow(path, into, s0, s1, options) {
  const reach = (BAND.slit - SLIT_FLOOR) / 2, last = BAND.rows - 1;
  for (let i = 0; i <= last; i++) {
    const l = i > 0, r = i < last;
    addBrick(path, into, s0, s1, (s) => rowsAt(bandWidth(s)).bricks[i].x0 - (l ? reach : 0), (s) => rowsAt(bandWidth(s)).bricks[i].x1 + (r ? reach : 0),
      l ? SLOPE_W + reach : OUTER_W, r ? SLOPE_W + reach : OUTER_W, options);
  }
}

/** A rounded block's outline seen from the side, [s, v], anticlockwise: corners rTop at the outer face, rLow at the wrist. */
function block(s0, s1, v0, v1, rTop, rLow, { step = 1.3, round = 2 } = {}) {
  const out = [], H = Math.PI / 2;
  const corner = (s, v, r, a) => { const m = r > 0.3 ? round + 2 : round; for (let k = 0; k <= m; k++) out.push([s + r * Math.cos(a + H * k / m), v + r * Math.sin(a + H * k / m)]); };
  // A point just past the seam's shade at each end, or shade and rounding would spread along the flat to the next point.
  const run = (a, b, v) => {
    const d = Math.sign(b - a), p = d > 0 ? s0 + SEAM_SHADE + 0.03 : s1 - SEAM_SHADE - 0.03, q = d > 0 ? s1 - SEAM_SHADE - 0.03 : s0 + SEAM_SHADE + 0.03;
    const n = Math.max(1, Math.ceil(Math.abs(q - p) / step)), ends = [[a, p], [q, b]].map(([x, y]) => (y - x) * d > 0.02);
    for (let k = 0; k <= n; k++) if ((k > 0 || ends[0]) && (k < n || ends[1])) out.push([lerp(p, q, k / n), v]);
  };
  corner(s0 + rLow, v0 + rLow, rLow, 2 * H); run(s0 + rLow, s1 - rLow, v0);
  corner(s1 - rLow, v0 + rLow, rLow, 3 * H);
  corner(s1 - rTop, v1 - rTop, rTop, 0); run(s1 - rTop, s0 + rTop, v1);
  corner(s0 + rTop, v1 - rTop, rTop, H);
  return out;
}

/**
 * Sweeps an outline [s, v] across xa(s)..xb(s) with the kit's link surface. It is worked in the frame of the band at
 * `s0`, where y runs along the band, and then set in place. face: the side (-1, +1 or 0) that is the bracelet's own edge: it
 * gets a polished round edge and a brushed face. grey(s, v) shades the skin. Adds to { side, bevel }.
 */
function addBlock(path, into, outline, s0, xa, xb, { face = 0, hair = 0.06, hairGrey = 0.3, grey = () => 1 } = {}) {
  const { P, N } = path.at(s0), ty = N[1], tz = -N[0];
  const toLocal = ([s, v]) => { const w = path.point(s, v), dy = w[0] - P[0], dz = w[1] - P[1]; return [dy * ty + dz * tz, dy * N[0] + dz * N[1]]; };
  const local = outline.map(toLocal);
  const bright = sideBright(BAR_EDGE, 0, { n: 3, rings: 1 }), shut = { ...sideHair(hair), n: 1 }, a = face < 0 ? bright : shut, b = face > 0 ? bright : shut, nTop = face ? 2 : 1;
  const G = sweep(local, (y) => xa(s0 + y), (y) => xb(s0 + y), { a, b, crown: 0.01, nTop });
  const shade = outline.map(([s, v]) => grey(s, v)), n = outline.length, at = (i, j, c) => G.P[(i * G.m + j) * 3 + c];
  // The kit fans a side face out from one middle point, which folds over on a long bent bar: fan it from the bar's middle line.
  const S = outline.map(q => q[0]), V = outline.map(q => q[1]), lo = Math.min(...S) + 1, hi = Math.max(...S) - 1, midV = (Math.min(...V) + Math.max(...V)) / 2;
  for (let i = 0; i < G.rows; i++) {
    const q = toLocal([Math.min(hi, Math.max(lo, S[i % n])), midV]);
    for (const [j, d, edge] of [[0, 1, xa], [G.m - 1, -1, xb]]) {
      const rim = (i * G.m + j + 2 * d) * 3, y = lerp(q[0], G.P[rim + 1], 0.95);
      G.P.set([edge(s0 + q[0]), q[0], q[1]], (i * G.m + j) * 3);
      G.P.set([edge(s0 + y), y, lerp(q[1], G.P[rim + 2], 0.95)], (i * G.m + j + d) * 3);   // and the kit's column close to the edge
    }
  }
  const uvTop = (i, j, x, o) => { o[0] = (s0 + at(i, j, 1)) / T; o[1] = (x + (Math.abs(G.N[(i * G.m + j) * 3 + 1]) > 0.7 ? at(i, j, 2) : 0)) / T; };
  const uvFace = (i, j, x, o) => { o[0] = (s0 + at(i, j, 1)) / T; o[1] = at(i, j, 2) / T; };
  const jA0 = a.rings + 1, jA1 = jA0 + a.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + b.n, last = G.m - 1;
  const put = (list, j0, j1, uv, g, flat = false) => {
    const q = strip(G, j0, j1, uv, g);
    // The kit's side face is a fan of thin triangles and its middle knows nothing of the band's taper: one normal for all of it.
    if (flat) {
      const N = q.attributes.normal, sg = j0 ? 1 : -1, edge = j0 ? xb : xa, t = (edge(s0 + 1) - edge(s0 - 1)) / 2, l = Math.hypot(1, t);
      for (let i = 0; i < N.count; i++) N.setXYZ(i, sg / l, -sg * t / l, 0);
    }
    q.rotateX(Math.atan2(tz, ty)); q.translate(0, P[0], P[1]); list.push(q);
  };
  const skin = (i) => shade[i % n];
  put(into.side, jA1, jB0, uvTop, skin);
  put(face < 0 ? into.bevel : into.side, jA0, jA1, uvTop, face < 0 ? skin : (i) => Math.min(shade[i % n], hairGrey));
  put(face > 0 ? into.bevel : into.side, jB0, jB1, uvTop, face > 0 ? skin : (i) => Math.min(shade[i % n], hairGrey));
  put(into.side, 0, jA0, uvFace, () => (face < 0 ? 1 : hairGrey), true);
  put(into.side, jB1, last, uvFace, () => (face > 0 ? 1 : hairGrey), true);
}

/**
 * A slotted screw head, flush in the side face at (s, v) on side sd. TRICK, stated: the face is not bored: the head
 * lies 0.012 proud of it, with a dark ring round it and a dark slot painted on by colour.
 */
function addScrew(path, into, s, v, sd, x, turn) {
  const { r, slot } = SCREW, n = 28, c = Math.cos(turn), d = Math.sin(turn);
  const at = (u, w, h) => { const S = s + u * c - w * d; return [S, x(S) + sd * h, v + u * d + w * c]; };
  const ring = (r0, h0, r1, h1, g, list) => list.push(patch(path, 2, n + 1, (i, j) => { const t = 2 * Math.PI * j / n, R = i ? r1 : r0; return at(R * Math.cos(t), R * Math.sin(t), i ? h1 : h0); }, [0, sd, 0], g));
  ring(r + 0.045, 0.006, r - 0.01, 0.006, 0.08, into.side);
  ring(r, 0.007, r - 0.05, 0.012, 1, into.bevel);
  const R = r - 0.05, L = Math.sqrt(R * R - slot * slot);
  for (const h of [-1, 1]) into.side.push(patch(path, 13, 2, (i, j) => { const u = lerp(-L, L, i / 12); return at(u, h * (j ? Math.sqrt(Math.max(slot * slot, R * R - u * u)) : slot), 0.012); }, [0, sd, 0], 1));
  into.side.push(patch(path, 2, 2, (i, j) => at(i ? L : -L, j ? slot : -slot, 0.009), [0, sd, 0], (i) => (i ? 0.06 : 0.4)));   // the slot's floor, lit at one end
}

// ---------------------------------------------------------------------------------------------------------------------
// The pieces of one half

const halfInner = (s) => bandWidth(s) / 2 - BAND.sideW;
const seamShade = (s0, s1) => (s, v) => {   // the ends of a block are deep in a seam: dark but for their outer edge
  const d = Math.min(s - s0, s1 - s);
  return v > UP - 0.25 ? 1 : lerp(0.25, 1, smooth(d / SEAM_SHADE));
};

const barOutline = (s0, s1) => block(s0, s1, -DOWN + 0.04, UP - BAR_LOW, BAR_R, WRIST_R, { step: 0.7, round: 3 });

/** The two side bars of one link, from s0 to s1. With addRow() and bandPath(), all that clasp.js needs for its own two rows. */
export function addBars(path, into, s0, s1) {
  const mid = (s0 + s1) / 2, line = barOutline(s0, s1), g = seamShade(s0, s1);
  addBlock(path, into, line, mid, (s) => -bandWidth(s) / 2, (s) => -halfInner(s) - BAR_GAP, { face: -1, grey: g });
  addBlock(path, into, line, mid, (s) => halfInner(s) + BAR_GAP, (s) => bandWidth(s) / 2, { face: 1, grey: g });
}

function addLink(path, into, k) {
  const s0 = k * BAND.pitch + HALF_SEAM, s1 = (k + 1) * BAND.pitch - HALF_SEAM, mid = (s0 + s1) / 2;
  addRow(path, into, s0, s1);
  if (k > 0) addBars(path, into, s0, s1);   // the end link's own bars run on past the first row
  const foot = block(s0, s1, -DOWN, -0.3, 0.12, WRIST_R), g = seamShade(s0, s1);
  for (const sd of [-1, 1]) {
    const out = (s) => sd * (bandWidth(s) / 2 - BAND.sideW + BAR_GAP + 0.08), inn = (s) => sd * (bandWidth(s) / 2 - FOOT_W);
    addBlock(path, into, foot, mid, sd < 0 ? out : inn, sd < 0 ? inn : out, { hair: 0.09, grey: g });
  }
}

/** The plates at the wrist, each across one joint, and the dark tube, a length to a link, that shuts every slit and seam. */
function addInside(path, into) {
  const p = BAND.pitch, end = path.N * p;
  for (let k = 0; k <= path.N; k++) {
    const s0 = k === 0 ? HALF_SEAM : (k - 0.5) * p + PAST + HALF_SEAM, s1 = k === path.N ? end - HALF_SEAM : (k + 0.5) * p + PAST - HALF_SEAM;
    addBlock(path, into, block(s0, s1, -DOWN + 0.02, -DOWN + PLATE_UP, 0.12, 0.12), (s0 + s1) / 2, (s) => -bandWidth(s) / 2 + FOOT_W + 0.08, (s) => bandWidth(s) / 2 - FOOT_W - 0.08, { hair: 0.09, grey: seamShade(s0, s1) });
  }
  // The tube runs 0.2 into the clasp and 3 back into the end link. Its top is the trough's floor.
  const X = (s) => bandWidth(s) / 2 - 0.15, low = -0.5;
  const lengths = [[-3, 0, 4], ...Array.from({ length: path.N }, (_, k) => [k * p, (k + 1) * p, 5]), [end, end + 0.2, 1]];
  for (const [a, b, n] of lengths) {
    const ss = range(a - LAP, b + LAP, n);
    into.side.push(patch(path, n + 1, 2, (i, j) => [ss[i], (j ? 1 : -1) * X(ss[i]), FLOOR], [0, 0, 1], 0.3));
    into.side.push(patch(path, n + 1, 2, (i, j) => [ss[i], (j ? 1 : -1) * X(ss[i]), low], [0, 0, -1], 0.12));
    for (const sd of [-1, 1]) into.side.push(patch(path, n + 1, 2, (i, j) => [ss[i], sd * X(ss[i]), j ? low : FLOOR], [0, sd, 0], 0.12));
  }
  // Inside the bars it has a tab under each seam, or daylight would run straight across the band in the groove between two
  // rows. At its two ends, where no plate crosses the joint, a dark bar closes the lower half of the seam as well.
  for (let k = 0; k <= path.N; k++) {
    const a = k * p - 0.3 + PAST / 2, b = Math.min(k * p + 0.3 + PAST / 2, end + 0.05);
    for (const sd of [-1, 1]) {
      const x0 = (s) => sd * (halfInner(s) + 0.25), x1 = (s) => sd * (bandWidth(s) / 2 - 0.04), hi = UP - BAR_LOW - 0.16;   // out to the bars' own rounded ends, or a notch of daylight shows at the edge
      into.side.push(patch(path, 2, 2, (i, j) => [i ? b : a, x1(k * p), j ? hi : low], [0, sd, 0], 0.12));
      into.side.push(patch(path, 2, 2, (i, j) => [i ? b : a, x0(k * p), j ? hi : low], [0, -sd, 0], 0.12));
      into.side.push(patch(path, 2, 2, (i, j) => [i ? b : a, (j ? x1 : x0)(k * p), hi], [0, 0, 1], 0.12));
    }
    if (k > 0 && k < path.N) continue;
    for (const sd of [-1, 1]) into.side.push(patch(path, 2, 2, (i, j) => [i ? b : a, sd * X(k * p), j ? low : -DOWN + 0.15], [0, sd, 0], 0.12));
    into.side.push(patch(path, 2, 2, (i, j) => [i ? b : a, (j ? 1 : -1) * X(k * p), -DOWN + 0.15], [0, 0, -1], 0.12));
  }
}

/**
 * The end link: a row of four bricks and the cut-off row before it, which stops on the case's circle; a bar at each side; a
 * body that fills the gap down to the lugs' undersides; and a collar under the bezel that carries the case's round edge on
 * between the lugs.
 */
function addEndLink(path, into) {
  const s1 = -HALF_SEAM, sIn = path.sOf(END_IN, UP);
  const start = (x) => path.sOf(Math.sqrt(BRICK_R ** 2 - x * x), UP);
  addRow(path, into, start(0), -END_ROW - HALF_SEAM, { start, far: true });
  addRow(path, into, -END_ROW + HALF_SEAM, s1);
  addBars(path, into, sIn, BAND.pitch - HALF_SEAM);   // [R] in the pictures these bars have no joint at pin 0: they run on to pin 1
  // the body, in y and z: under the trough, down to the lugs' undersides, then down to a link's own depth at pin 0
  const under = (y) => lugUnder(y) + 0.1, low = path.point(s1, -DOWN + 0.02), blend = low[0] - 3;
  const floor = (y) => lerp(under(y), under(y) + (low[1] - under(low[0])), smooth((y - blend) / 3));
  const body = (bottom, top, X, grey) => {
    const ys = range(END_IN, low[0], 16), ts = range(sIn, s1, 16);
    const flat = (list, pts, out, g) => {   // a strip across the body through pts [y, z]
      let turn = 0;
      for (let i = 1; i < pts.length; i++) turn += (pts[i][1] - pts[i - 1][1]) * -out[0] + (pts[i][0] - pts[i - 1][0]) * out[1];
      list.push(gridGeo(pts.length, 2, (i, j, o) => { o[0] = j ? X : -X; o[1] = pts[i][0]; o[2] = pts[i][1]; }, (i, j, o) => { o[0] = pts[i][0] / T; o[1] = (j ? X : -X) / T; },
        { flip: turn > 0, color: (i, j, o) => { o[0] = o[1] = o[2] = g; } }));
    };
    const under_ = ys.map(y => [y, bottom(y)]), top_ = ts.map(s => path.point(s, top));
    flat(into.side, under_, [0, -1], grey);
    flat(into.side, top_, [0, 1], 0.2);
    flat(into.side, [top_[top_.length - 1], under_[under_.length - 1]], [1, 0], 0.15);
    for (const sd of [-1, 1]) {   // side faces, between the two lines
      const n = 17;
      into.side.push(gridGeo(n, 2, (i, j, o) => { const q = j ? top_[i] : under_[i]; o[0] = sd * X; o[1] = q[0]; o[2] = q[1]; }, (i, j, o) => { const q = j ? top_[i] : under_[i]; o[0] = q[0] / T; o[1] = q[1] / T; },
        { flip: sd < 0, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.3; } }));
    }
  };
  body(floor, 0.2, bandWidth(0) / 2 - 0.05, 1);
  body((y) => under(y) + 0.05, -0.6, D.lugGap / 2 + LUG_BITE, 0.35);   // the dark filler beside it, let into the lugs; its top stays under their brushed inner slope
  // the collar: upright under the bezel, then flaring out to the bricks, whose tops stand lower toward 12
  const a1 = Math.asin((D.lugGap / 2 - 0.1) / COLLAR_R), n = 40, m = 8, shade = [0.5, 0.95, 0.95, 0.85, 0.72, 0.58, 0.45, 0.32, 0.22];
  into.side.push(gridGeo(n + 1, m + 1, (i, j, o) => {
    const t = lerp(-a1, a1, i / n), u = j / m, R = lerp(COLLAR_R, COLLAR_FOOT, (1 - u) ** 2.2), h = path.point(path.sOf(COLLAR_FOOT * Math.cos(t), UP), UP)[1];
    o[0] = R * Math.sin(t); o[1] = R * Math.cos(t); o[2] = lerp(h - 0.25, Math.min(D.bezelZ0 + 0.05, h + 1.3), u) + (j === m ? D.bezelZ0 + 0.05 - Math.min(D.bezelZ0 + 0.05, h + 1.3) : 0);
  }, (i, j, o) => { o[0] = COLLAR_R * lerp(-a1, a1, i / n) / T; o[1] = 2 * j / m / T; },
  { flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = shade[j]; } }));
}

// ---------------------------------------------------------------------------------------------------------------------

/** The band check on the outlines the surfaces are made from: bars, crests, and the two against each other. */
function checks(L, path) {
  const p = BAND.pitch, world = (o) => o.map(([s, v]) => path.point(s, v)), bars = [], bricks = [];
  const s0End = path.sOf(END_IN, UP);
  bars.push(world(barOutline(s0End, p - HALF_SEAM))); bricks.push(world(brickOutline(-END_ROW + HALF_SEAM, -HALF_SEAM)));
  for (let k = 0; k < path.N; k++) {
    if (k > 0) bars.push(world(barOutline(k * p + HALF_SEAM, (k + 1) * p - HALF_SEAM)));
    bricks.push(world(brickOutline(k * p + HALF_SEAM, (k + 1) * p - HALF_SEAM)));
  }
  const run = (outer, centre) => checkBand(L, { outer, centre, thickness: UP + DOWN, turn0: path.turn0, from: -0.2, to: path.N - 0.05 });
  const out = { bars: run(bars, bars), crests: run(bricks, bricks), together: run(bars, bricks) }, bad = [];
  for (const [name, c] of Object.entries(out)) bad.push(...c.failures.map(f => `${name}: ${f}`));
  let gap = Infinity;
  for (let k = 1; k < bars.length; k++) gap = Math.min(gap, polyGap(bars[k - 1], bars[k]));
  if (gap < 0.08) bad.push(`two side bars come within ${gap.toFixed(3)} at a joint, under 0.08`);
  const at0 = path.point(-1e-6, 0);
  if (Math.hypot(at0[0] - L.pins[0][0], at0[1] - L.pins[0][1]) > 0.002) bad.push('the end link does not meet pin 0');
  const short = ({ ripple, step, mismatch }) => ({ ripple: ripple.worst, step, mismatch });
  return { bad, figures: { bars: short(out.bars), crests: short(out.crests), together: short(out.together), limits: { ripple: 0.1, step: 0.05, mismatch: 0.04 }, barGapMin: +gap.toFixed(3) } };
}

export function buildBracelet({ F = null, report = {} } = {}) {
  const group = new THREE.Group(), { L, failures, summary } = solveBand();
  group.name = 'bracelet';
  report.bracelet = summary;
  const warn = (report.warnings ??= []);
  warn.push(...failures.map(f => `bracelet: ${f}`));

  const path = bandPath(L), band = checks(L, path);
  warn.push(...band.bad.map(f => `bracelet: ${f}`));

  const into = { brick: [], bevel: [], side: [] };
  addEndLink(path, into);
  for (let k = 0; k < path.N; k++) addLink(path, into, k);
  addInside(path, into);

  // Three finishes, one mesh each a half; both halves share the geometry, the screw head is apart. In node there is no F: a plain material stands in.
  const plain = F ? null : new THREE.MeshBasicMaterial({ vertexColors: true });
  const joined = (lists) => {
    const geos = {};
    for (const [name, list] of Object.entries(lists)) {
      if (!list.length) continue;
      const g = merge(list);
      if (!g || !['position', 'normal', 'uv', 'color'].every(a => g.attributes[a])) { warn.push(`bracelet: the ${name} faces did not merge`); continue; }
      geos[name] = g;
    }
    return geos;
  };
  const geos = joined(into);
  let tris = 0, meshes = 0;
  for (const half of [0, 1]) {
    const h = new THREE.Group();
    h.name = half ? 'bracelet, 6 o\'clock half' : 'bracelet, 12 o\'clock half';
    h.rotation.z = half * Math.PI;
    const heads = { bevel: [], side: [] };
    for (const k of SCREW_ON[half]) if (k < path.N) addScrew(path, heads, k * BAND.pitch + HALF_SEAM + SCREW.s, SCREW.v, SCREW_SIDE, (s) => SCREW_SIDE * bandWidth(s) / 2, 0.5 + 1.9 * k);
    for (const [name, g] of [...Object.entries(geos), ...Object.entries(joined(heads))]) {
      const m = new THREE.Mesh(g, F ? F[name] : plain);
      m.name = `bracelet ${name}`; m.castShadow = m.receiveShadow = true;
      h.add(m);
      tris += g.index.count / 3; meshes++;
    }
    group.add(h);
  }
  Object.assign(summary, { band: band.figures, turn0Deg: +(path.turn0 * 180 / Math.PI).toFixed(1), triangles: tris, meshes });
  bothSides(group, 'bracelet side');
  return { group, dispose: () => plain?.dispose() };
}
