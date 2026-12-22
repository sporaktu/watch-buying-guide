// The GA-2100's body under the octagon: the resin cover with its skirts, guards, ribs and button wells, the slanting faces the strap
// lies on, the carbon-filled case seen from below round the steel plate, the four side screws and the four buttons.
//
// The cover is drawn as one quarter (x and y not under 0) and mirrored. It is a row of columns, each a cut through the wall: from under
// the octagon's foot over the shoulder (height topAt), round the edge, down the wall, in along the lower slope and under to the case.
// q is how far a point lies in from the wall. Three stretches are not columns alone: the notches between the ribs have a floor of their
// own, and the faces with a round hole (screw, button) are rings of points from the hole out to the columns round them.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, xform } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeSoup, octQuarter, part } from './bezel.js';

// NOT IN DIMS, all read off the drawing's side view (lines at z) and front view (lines at x), but where a picture is named.
const SHOULDER = { round: 0.6, drop: 0.74 };   // the edge from shoulder to wall: 0.55 to 0.65 in, 0.7 to 0.8 down (z 7.1 to 6.38 at the flank)
const SLOPE = { top: 1.06, run: 1.5 };         // the wall ends at z = 1.06; from there a slope of 35 degrees runs in 1.5 to z = 0
const RAY = 32.5 * DEG;                        // the notches' walls all run this way (34 and 31 degrees in D.outline)
const NOTCH = { end: 2.07, r: 0.7, floor: 0.85 };   // the notch bites 2.07 into the shoulder but only 0.85 into the wall (front picture's outline)
const NOTCH_Z = [[0.85, 5.8], [0.95, 6.1], [1.2, 6.45], [1.75, 6.8], [2.2, 6.95]];   // height of its floor at q
const WELL = { lean: 0.7, foot: 0.2, round: 0.18 };   // the button's hollow leans back 0.7 up to the shoulder, and its foot is at z = 0.2
const SEAM = [[11.6, 21.7], [12.35, 18.2], [12.9, 16.75], [13.25, 16.3], [18.5, 10.3], [19.05, 9.65], [19.5, 9.0], [19.7, 8.2], [19.7, 0]];   // where cover and case meet (Directness's back, 22 px a mm)
const LIP = { r: 18.4, foot: 18.85, z: -0.5, side: 12.5, end: 17.7, ear: 13.4 };   // the case's raised ring round the plate, and the bed under the plate's ears
const HOLE = { screw: 1.4, head: 1.2, edge: 0.14, button: 2.38, well: 2.4 };       // the drawing's rings (1.54, 2.5) are the outer edges of the holes' bevels (Feldmar's side)
const BEVEL = 0.12;         // [E] the eased edges of the ribs
const SINK = 0.27;          // the buttons' faces lie this much further in than D.button's x and y (front view: 20.1, 11.3 to 21.65, 7.5)
const ROWS = 12, STEPS = Array.from({ length: 11 }, (_, i) => i / 10);   // points down a wall, and over the shoulder

const leaning = (z) => Math.min(1, Math.max(0, (z - SLOPE.top) / 6)) ** 2;   // most of the lean lies above the button
const clamp = (t) => Math.min(1, Math.max(0, t)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const blend = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const table = (l, s) => { if (s <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (s <= l[i][0]) return mix(l[i - 1][1], l[i][1], (s - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; };
/** A smooth line through points given by falling y: { at(y), slope(y) } of x. */
function curve(list) {
  const n = list.length, m = list.slice(1).map(([x, y], i) => (x - list[i][0]) / (y - list[i][1])), s = list.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : (m[i - 1] + m[i]) / 2));
  const at = (y) => {
    let i = 0; while (i < n - 2 && y < list[i + 1][1]) i++;
    const [x0, y0] = list[i], [x1, y1] = list[i + 1], h = y1 - y0, t = (y - y0) / h;
    if (t < 0) return x0 + s[0] * (y - y0);
    if (t > 1) return x1 + s[n - 1] * (y - y1);
    return x0 * (1 + 2 * t) * (1 - t) ** 2 + s[i] * h * t * (1 - t) ** 2 + x1 * t * t * (3 - 2 * t) + s[i + 1] * h * t * t * (t - 1);
  };
  return { at, slope: (y) => (at(y + 0.01) - at(y - 0.01)) / 0.02 };
}

// ---- the shoulder: how high the cover's upper face lies over (x, y). Four plain faces that fall away from the octagon's foot, melted together.
const melt = (a, b, k = 0.5) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
function topAt(x, y) {
  const z = D.octFoot, bow = Math.min(1, (x / D.oct[0][0]) ** 2) * clamp((23.7 - y) / 3.2), t = y + (D.octMidY - D.oct[0][1]) * bow - D.skirt[0][0];
  const skirt = z - 0.566 * t - (t > 0 ? 0.1263 * t * t : 0);                              // through D.skirt's first three points
  const slant = z - 0.24 * (x * 0.749 + y * 0.6626 - 20.53), corner = z - 0.57 * (x * Math.cos(66 * DEG) + y * Math.sin(66 * DEG) - 21.87);
  const flank = z - 0.41 * (x + (D.octMidX - D.oct[1][0]) * Math.min(1, (y / D.oct[1][1]) ** 2) - D.octMidX);
  return melt(melt(skirt, corner), melt(slant, flank));
}

const O = D.outline, side = curve([O[0], O[1], O[2], O[3], O[4]]);
const A1 = O[4], B1 = O[9], A2 = O[10], B2 = O[15], C = O[16];                             // the ribs' outer corners, all on one line
const LINE = Math.hypot(C[0] - A1[0], C[1] - A1[1]), E = [(C[0] - A1[0]) / LINE, (C[1] - A1[1]) / LINE], NR = [-E[1], E[0]];
const well = curve([[20.41, 12.68], [20.22, 11.6], [20.48, 9.9], [20.92, 7.8], [21.16, 7.15], [21.72, 6.4], [22.38, 5.62]]);
const jointSlope = (D.joint[0][1] - D.joint[1][1]) / (D.joint[0][0] - D.joint[1][0]), jointZ = (y) => D.joint[1][1] + (y - D.joint[1][0]) * jointSlope, jointY = (z) => D.joint[1][0] + (z - D.joint[1][1]) / jointSlope;

function buildCover() {
  const S = makeSoup().shade(1), foot = octQuarter({ edge: 10, round: 6 }).map(p => [p.x - p.nx * 0.3, p.y - p.ny * 0.3]);
  const run = [0]; for (let i = 1; i < foot.length; i++) run.push(run[i - 1] + Math.hypot(foot[i][0] - foot[i - 1][0], foot[i][1] - foot[i - 1][1]));
  const footAt = (s) => { let i = 1; while (i < foot.length - 1 && s > run[i]) i++; return blend(foot[i - 1], foot[i], clamp((s - run[i - 1]) / (run[i] - run[i - 1]))); };
  /** Where the ray from p along d meets a line of points: how far along that line. */
  const hit = (p, d, line, runs) => {
    let best = null;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], ex = b[0] - a[0], ey = b[1] - a[1], det = d[0] * -ey + ex * d[1]; if (Math.abs(det) < 1e-9) continue;
      const rx = a[0] - p[0], ry = a[1] - p[1], t = (rx * -ey + ex * ry) / det, u = (d[0] * ry - d[1] * rx) / det;
      if (u >= -1e-6 && u <= 1 + 1e-6 && t > -0.5 && (!best || t < best.t)) best = { t, s: runs ? mix(runs[i - 1], runs[i], u) : 0, p: [a[0] + u * ex, a[1] + u * ey] };
    }
    return best;
  };

  // ---- columns. x, y: on the wall; n: out of the wall; dir: which way in; round, drop: its upper edge; lean, foot: the well's; ease: drawn in by this (a rib's edge)
  const col = (x, y, n, dir, more = {}) => {
    const c = { x, y, n, dir, round: SHOULDER.round, drop: SHOULDER.drop, lean: 0, low: SLOPE.top, ease: 0, ...more };
    c.k = 1 / -(dir[0] * n[0] + dir[1] * n[1]);
    c.back = (z) => c.lean * leaning(z);
    c.in = (q) => [c.x + dir[0] * q * c.k, c.y + dir[1] * q * c.k];
    const lean = c.back(7), e = c.in(c.round + lean);
    c.oct = c.oct || footAt(hit(e, dir, foot, run).s);
    const far = Math.hypot(c.oct[0] - e[0], c.oct[1] - e[1]), t = c.toFlat ? (NOTCH.end - NOTCH.r + 0.1 - c.round) * c.k / far : Math.min(0.88 / far, 0.5);
    const f = blend(e, c.oct, t), lie = ([px, py]) => [px, py, topAt(px, py)], ez = topAt(...e), w = ez - c.drop, wp = c.in(c.back(w));
    c.upper = STEPS.map(u => lie(blend(c.oct, f, u)));                   // from the octagon to F, where the notches' ends begin
    const cp = [...c.in(lean), ez - 0.12];                                                 // the round of the edge: a curve pulled towards the sharp corner
    c.edge = [c.upper[10]]; for (let i = 0; i <= 5; i++) { const u = i / 5; c.edge.push([0, 1, 2].map(k => (1 - u) ** 2 * [e[0], e[1], ez][k] + 2 * u * (1 - u) * cp[k] + u * u * [wp[0], wp[1], w][k])); }
    c.zTop = w; c.zLow = c.low + 0.12;
    c.wall = Array.from({ length: ROWS + 1 }, (_, i) => { const z = mix(w, c.zLow, i / ROWS); return [...c.in(c.back(z)), z]; });
    // below: round into the slope, half way, its foot, the flat, the seam with the case
    const nh = c.hull || n, kh = 1 / -(dir[0] * nh[0] + dir[1] * nh[1]);
    c.in = (q) => [c.x + dir[0] * q * kh, c.y + dir[1] * q * kh];                          // the slope lies along the outermost faces, not along the hollow
    const deep = (SLOPE.top - c.low) * SLOPE.run / SLOPE.top, q3 = Math.max(0.22, SLOPE.run - deep), zq = (q) => c.low * (1 - q / q3), qm = c.toFlat ? NOTCH.floor : q3 * 0.5;
    c.lower = [c.wall[ROWS], [...c.in(0.02), c.low + 0.02], [...c.in(Math.min(0.14, q3 * 0.3)), zq(Math.min(0.14, q3 * 0.3))], [...c.in(qm), zq(qm)]];
    if (c.ease) {
      const b = c.ease, put = (p, q, z) => [p[0] + dir[0] * q * c.k, p[1] + dir[1] * q * c.k, p[2] - z];
      c.edge = c.edge.map((p, i) => (i === 0 ? p : put(p, b * Math.sin((i - 1) / 5 * Math.PI / 2), b * Math.cos((i - 1) / 5 * Math.PI / 2))));
      c.wall = c.wall.map((p, i) => (i === 0 ? c.edge[6] : put(p, b, 0)));
      c.lower = c.lower.map((p, i) => (i === 3 ? p : i === 0 ? c.wall[ROWS] : put(p, b * 0.7, -b * 0.7)));
    }
    c.under = under(c, qm, q3, zq);
    return c;
  };
  const seamAt = (p, dir) => (hit(p, dir, SEAM) || { p }).p;      // the columns over the strap's slanting face have none
  const under = (c, qm, q3, zq) => { const j = c.in(q3 + 0.1), s = c.seam || seamAt(j, c.dir), l = Math.hypot(s[0] - j[0], s[1] - j[1]) || 1, g = blend(s, j, Math.min(0.5, 0.1 / l)); return [[...c.in(qm), zq(qm)], [...c.in(q3 - 0.08), zq(q3 - 0.08)], [...j, 0], [...g, 0], [...s, 0.14]]; };
  const out = (a) => [Math.cos(a), Math.sin(a)], neg = ([a, b]) => [-a, -b], ray = neg(out(RAY));

  // the skirt's side, from the strap's end to the first guard's tip
  const yR = 23.4, sideN = (y) => { const s = side.slope(y), l = Math.hypot(1, s); return [1 / l, -s / l]; };
  const tipFoot = hit([A1[0] + ray[0], A1[1] + ray[1]], ray, foot, run).s, cornerFoot = run[10] - 0.1;
  const ys = [yR, 23, 22.6, 22.2, 21.7, 21.2, 20.7, 20.3, 19.9, 19.5, 19.1, 18.75], sides = ys.map((y) => {
    const n = sideN(y), t = (yR - y) / (yR - A1[1]), a = t < 0.2 ? mix(Math.PI, Math.atan2(-n[1], -n[0]) + 2 * Math.PI, t / 0.2) : mix(Math.atan2(-n[1], -n[0]) + 2 * Math.PI, RAY + Math.PI, smooth((t - 0.2) / 0.8));
    return col(side.at(y), y, n, out(a), { oct: footAt(mix(cornerFoot, tipFoot, t)) });
  });
  const tipIn = [A1[0] - BEVEL * E[0] * 0.9, A1[1] - BEVEL * E[1]];
  sides.push(col(side.at(tipIn[1]), tipIn[1], NR, ray, { toFlat: true }), col(A1[0], A1[1], NR, ray, { toFlat: true, ease: BEVEL }));

  // the ribs: a column at w along the line of their outer faces
  const at = (w) => [A1[0] + E[0] * w, A1[1] + E[1] * w], along = (p) => (p[0] - A1[0]) * E[0] + (p[1] - A1[1]) * E[1];
  const rib = (w, ease = 0) => col(...at(w), NR, ray, { toFlat: true, ease }), wb1 = along(B1), wa2 = along(A2), wb2 = along(B2);
  const rib1 = [rib(wb1, BEVEL), rib(wb1 + BEVEL), rib((wb1 + wa2) / 2), rib(wa2 - BEVEL), rib(wa2, BEVEL)];
  // the block before the button, its corner, the button's hollow, the flank
  const lean = (y) => WELL.lean * smooth((12.7 - y) / 1.7) * smooth((y - 5.5) / 1.6), bend = (p, c, q, u) => [0, 1].map(k => (1 - u) ** 2 * p[k] + 2 * u * (1 - u) * c[k] + u * u * q[k]);
  const block = [rib(wb2, BEVEL), rib(wb2 + BEVEL), rib(wb2 + 0.7), rib(LINE - 0.35)], p0 = at(LINE - 0.35), p1 = [well.at(12.65), 12.65];
  const inWay = (y) => neg(out(table([[0, 0], [5, 4 * DEG], [7.5, 10 * DEG], [10, 15 * DEG], [12.2, 20 * DEG], [12.9, RAY]], y)));
  const wellN = (y) => { const s = well.slope(y), l = Math.hypot(1, s); return [1 / l, -s / l]; };
  const deepAt = (x, y) => Math.min(D.halfWidth - x, (A1[0] - x) * NR[0] + (A1[1] - y) * NR[1]), lowAt = (x, y) => Math.max(WELL.foot, SLOPE.top - deepAt(x, y) * SLOPE.top / SLOPE.run);
  const hullAt = (x, y) => (D.halfWidth - x < (A1[0] - x) * NR[0] + (A1[1] - y) * NR[1] ? [1, 0] : NR);
  const turned = (a, b, u) => { const p = Math.atan2(a[1], a[0]), q = Math.atan2(b[1], b[0]); return out(mix(p, q, u)); };
  const soft = (u) => ({ round: mix(SHOULDER.round, WELL.round, u), drop: mix(SHOULDER.drop, WELL.round * 1.3, u) });
  for (const u of [0.33, 0.67, 1]) { const p = bend(p0, C, p1, u); block.push(col(...p, turned(NR, wellN(12.65), u), inWay(mix(12.9, 12.65, u)), { ...soft(u * 0.8), low: lowAt(...p), hull: hullAt(...p) })); }
  const hollowY = [12.4, 12.05, 11.7, 11.3, 10.9, 10.5, 10.1, 9.7, 9.3, 8.9, 8.5, 8.1, 7.7, 7.3, 6.9, 6.6, 6.3, 6, 5.66];
  const hollow = hollowY.map(y => col(well.at(y), y, wellN(y), inWay(y), { ...soft(y > 12.2 ? 0.93 : y < 5.8 ? 0.7 : y < 6 ? 0.9 : 1), lean: lean(y), low: lowAt(well.at(y), y), hull: hullAt(well.at(y), y) }));
  const flank = [], f0 = [well.at(5.66), 5.66], f1 = [D.halfWidth, 4.75];
  for (const u of [0.33, 0.67, 1]) { const p = bend(f0, [D.halfWidth, 5.2], f1, u); flank.push(col(...p, turned(wellN(5.66), [1, 0], u), inWay(p[1]), { ...soft(0.7 * (1 - u)), low: lowAt(...p), hull: [1, 0] })); }
  for (const y of [3.6, 2.4, 1.2, 0]) flank.push(col(D.halfWidth, y, [1, 0], [-1, 0], { seam: [SEAM[SEAM.length - 1][0], y] }));

  // ---- the notches: a floor from their round end in the shoulder out and down to the slope
  const notch = (w0, w1) => {
    const wide = w1 - w0, ss = [0, 0.05, 0.16, 0.34, 0.6, wide / 2 - 0.12];
    return [...ss, wide / 2, ...ss.slice().reverse().map(s => wide - s)].map((s) => {
      const near = Math.min(s, wide - s), v = Math.max(0, 1 - near / NOTCH.r), end = NOTCH.end - NOTCH.r * (1 - Math.sqrt(1 - v * v)), base = at(w0 + s), k = 1 / Math.cos(Math.atan2(NR[1], NR[0]) - RAY);
      const p = (q) => [base[0] + ray[0] * q * k, base[1] + ray[1] * q * k], f = p(end + 0.1), oct = footAt(hit(f, ray, foot, run).s), lie = (a) => [...a, topAt(...a)], zf = (q) => table(NOTCH_Z, q);
      const upper = STEPS.map(u => lie(blend(oct, f, u))), foot0 = end - 0.22, z0 = Math.min(topAt(...p(foot0)) - 0.5, zf(foot0));
      const floor = [upper[10], [...p(end), topAt(...p(end)) - 0.1], [...p(foot0 + 0.05), z0 + 0.12], [...p(foot0 - 0.06), z0 - 0.02]];
      for (const u of [0.5, 1]) { const q = mix(foot0 - 0.06, 0.95, u); floor.push([...p(q), Math.min(z0 - 0.03, zf(q))]); }
      floor.push([...p(0.87), 5.85], [...p(0.85), 5.6], [...p(0.85), 3], [...p(0.85), SLOPE.top * (1 - 0.85 / SLOPE.run)]);
      const like = { dir: ray, in: p };
      return { upper, floor, base, under: under(like, 0.85, SLOPE.run, q => SLOPE.top * (1 - q / SLOPE.run)) };
    });
  };
  const n1 = notch(0, wb1), n2 = notch(wa2, wb2), up = [0, 0, 1], away = (p) => [p[0], p[1], 0];
  const tail = [...block, ...hollow, ...flank], order = [...sides, ...n1, ...rib1, ...n2, ...tail], strip = (list, key, dir) => S.grid(list.map(c => c[key]), dir);
  // ---- the shoulder, the skirt's upper face, the rounded edges
  for (const l of [sides, n1, rib1, n2, tail]) strip(l, 'upper', up);
  const first = sides[0], c0 = [...first.upper, first.edge[1]], tOf = c0.map((p) => Math.hypot(p[0] - c0[0][0], p[1] - c0[0][1]) / Math.hypot(c0[11][0] - c0[0][0], c0[11][1] - c0[0][1])), NX = 9;
  const skirt = Array.from({ length: NX + 1 }, (_, i) => (i === NX ? c0 : tOf.map(t => { const [x, y] = blend(footAt(cornerFoot * i / NX), [c0[11][0] * i / NX, yR], t); return [x, y, topAt(x, y)]; })));
  S.grid(skirt, up);
  for (const l of [sides, rib1, tail]) strip(l, 'edge', (p) => [p[0], p[1], 10]);
  // ---- the skirt's end: over the ridge, the hollow under it and the lip to the slanting face
  const ridge = [[23.6, 4.78], [23.72, 4.5], [23.75, 4.2], [23.72, 3.86], [23.82, 3.5], [24.12, 3.02], [24.24, 2.88], [24.06, 2.71]], z0 = c0[11][2], zl = 2.71;
  const end = skirt.slice(0, NX).map(c => [c[11], ...ridge.map(([y, z]) => [c[11][0], y, z])]);
  first.edge.slice(1).forEach((p, k) => {
    const a = k / 5 * Math.PI / 2, back = (r) => 0.35 * Math.min(1, (r + 1) / 2) * (1 - Math.cos(a));
    end.push([p, ...ridge.map(([y0, z], r) => { const y = y0 - back(r), x = mix(c0[11][0], side.at(y), Math.sin(a)); return [x, y, r === ridge.length - 1 ? jointZ(y) : zl + (z - zl) * (p[2] - zl) / (z0 - zl)]; })]);
  });
  S.grid(end, (p) => [p[0] * 0.3, 10, 0]);

  // ---- the walls, and the two faces with a hole in them
  S.grid(sides.slice(-2).map(c => c.wall), away); strip(rib1, 'wall', away);
  S.grid([...block, hollow[0]].map(c => c.wall), away); S.grid([hollow[hollow.length - 1], ...flank].map(c => c.wall), away);
  /** A wall x = X(y, z) with a round hole on the axis through c: rings from the hole's rim out to `edge` (points round it), the bevel, the tube, its floor. */
  const holed = (X, edge, c, turn, r, depth, rings = 4) => {
    const ax = out(turn), tn = [-ax[1], ax[0]], point = ([y, z]) => [X(y, z), y, z], of = ([x, y]) => (x - c[0]) * tn[0] + (y - c[1]) * tn[1];
    const onRim = (th, rr) => { const t = rr * Math.cos(th), z = c[2] + rr * Math.sin(th); let y = c[1] + t; for (let i = 0; i < 12; i++) y -= (of([X(y, z), y]) - t) * 0.95; return [y, z]; };
    const th = edge.map(e => Math.atan2(e[2] - c[2], of(e))), rim = th.map(a => onRim(a, r + HOLE.edge)), rows = [];
    for (let i = 0; i <= rings; i++) { const u = (i / rings) ** 1.3; rows.push(i === rings ? edge : rim.map((p, k) => point(blend(p, [edge[k][1], edge[k][2]], u)))); }
    S.grid(rows, away, { closed: true });
    const deep = (list, d) => list.map((p) => { const [x, y, z] = point(p); return [x - ax[0] * d, y - ax[1] * d, z]; }), wall1 = deep(th.map(a => onRim(a, r)), HOLE.edge);
    const floor = th.map(a => [c[0] - ax[0] * depth + tn[0] * r * Math.cos(a), c[1] - ax[1] * depth + tn[1] * r * Math.cos(a), c[2] + r * Math.sin(a)]), half = wall1.map((p, i) => blend(p, floor[i], 0.5)), inward = (p) => { const t = of(p); return [-t * tn[0], -t * tn[1], c[2] - p[2]]; };
    S.shade(0.8); S.grid([rows[0], wall1], (p) => [ax[0] * 3 + inward(p)[0], ax[1] * 3 + inward(p)[1], inward(p)[2]], { closed: true }); S.shade((p) => { const d = (c[0] - p[0]) * ax[0] + (c[1] - p[1]) * ax[1]; return mix(0.7, 0.25, clamp((d + 0.2) / 1.2)); }).grid([wall1, half, floor], inward, { closed: true });
    const mid = [c[0] - ax[0] * depth, c[1] - ax[1] * depth, c[2]]; S.shade(0.25);
    floor.forEach((p, i) => { const q = floor[(i + 1) % floor.length], turnUp = (p[2] - mid[2]) * of(q) - (q[2] - mid[2]) * of(p); if (turnUp > 0) S.tri(mid, q, p); else S.tri(mid, p, q); });
    S.shade(1);
  };
  const low = sides.filter((c, i) => i < sides.length - 1 && c.y <= 21.71), last = end[end.length - 1], sideZ = SLOPE.top + 0.12;
  // the strap's slanting face cuts the skirt's side off below: a column of its own along that cut
  const cutAt = (q, z) => { const y = jointY(z), n = sideN(y); return [side.at(y) - q / n[0], y, z]; }, zq = (q) => SLOPE.top * (1 - q / SLOPE.run), g = SEAM[0], yj = jointY(0);
  const cut = { lower: [cutAt(0, sideZ), cutAt(0.02, SLOPE.top + 0.02), cutAt(0.14, zq(0.14)), cutAt(0.75, zq(0.75))] };
  cut.under = [cut.lower[3], cutAt(SLOPE.run - 0.08, zq(SLOPE.run - 0.08)), cutAt(SLOPE.run + 0.1, 0), [hit([20, yj], [-1, 0], SEAM).p[0] + 0.1, yj, 0], [hit([20, yj], [-1, 0], SEAM).p[0], yj + 0.14 / jointSlope, 0.14]];
  const inEdge = sides[sides.length - 2], slant = [0.25, 0.5, 0.75].map(t => { const y = mix(last[last.length - 1][1], cut.lower[0][1], t); return [side.at(y), y, jointZ(y)]; });
  holed((y) => side.at(y), [...sides.slice(0, -1).map(c => c.wall[0]), ...inEdge.wall.slice(1), ...low.slice(0, -1).reverse().map(c => c.wall[ROWS]), cut.lower[0], ...slant.slice().reverse(), ...last.slice(1).reverse()],
    [D.sideScrew.x, D.sideScrew.y, D.sideScrew.z], D.sideScrew.turn * DEG, HOLE.screw, 1.1);
  const wellX = (y, z) => {      // the hollow's wall leans back along inWay: find the point of its foot line that comes to lie at y
    let f = y, d, by;
    for (let i = 0; i < 6; i++) { const n = wellN(f); d = inWay(f); by = lean(f) * leaning(z) / -(d[0] * n[0] + d[1] * n[1]); f = y - d[1] * by; }
    return well.at(f) + d[0] * by;
  };
  const ends = [hollow[0], hollow[hollow.length - 1]];
  holed(wellX, [...hollow.map(c => c.wall[0]), ...ends[1].wall.slice(1), ...hollow.slice(0, -1).reverse().map(c => c.wall[ROWS]), ...ends[0].wall.slice(1, -1).reverse()],
    [D.button.x, D.button.y, D.button.z], D.button.turn * DEG, HOLE.button, HOLE.well);

  // ---- the notches: floors, and the ribs' walls beside them. Little light reaches the bottom of a notch or a hole; nothing here works that out, so it is painted
  const notchShade = (p) => { const q = (A1[0] - p[0]) * NR[0] + (A1[1] - p[1]) * NR[1], up = topAt(p[0], p[1]) - p[2]; return up < 0.02 ? 1 : mix(0.86, 0.5, smooth((q - 1) / 0.8)); };
  const beside = (c, f, way) => {
    const loop = [...c.edge, ...c.wall.slice(1), ...c.lower.slice(1), ...f.floor.slice(1, -1).reverse()], o = loop[0], flat = loop.map(p => [(p[0] - o[0]) * -ray[0] + (p[1] - o[1]) * -ray[1], p[2]]);
    const n = [-ray[1] * way, ray[0] * way, 0], back = new Map(flat.map((p, i) => [p, loop[i]]));
    S.face(flat, [], (p) => back.get(p), n);
  };
  for (const [n, a, b] of [[n1, sides[sides.length - 1], rib1[0]], [n2, rib1[4], block[0]]]) { S.shade(notchShade); strip(n, 'floor', (p) => [p[0], p[1], 10]); S.shade(1); beside(a, n[0], 1); beside(b, n[n.length - 1], -1); }
  // ---- the slope and the flat below, and the face the strap lies on
  const below = [...low, sides[sides.length - 1]];
  for (const l of [[cut, ...below], rib1, tail]) strip(l, 'lower', (p) => [p[0], p[1], -10]);
  strip([cut, ...below, ...order.slice(sides.length)], 'under', [0, 0, -1]);
  const lipRow = end.map(c => c[c.length - 1]), jointLoop = [...lipRow, ...slant, ...cut.lower, ...cut.under.slice(1, 3), [0, yj, 0]];
  const flatJoint = jointLoop.map(p => [p[0], p[1]]), of = new Map(flatJoint.map((p, i) => [p, jointLoop[i]]));
  S.face(flatJoint, [], (p) => of.get(p), [0, 1, -1]);
  return { S, yj };
}

/** The carbon-filled case as the back shows it: flat to the seam, a raised ring round the plate, and a bed under all of the plate. */
function buildCore(yj) {
  const S = makeSoup(), down = [0, 0, -1], seam = [];
  for (let i = 0; i < SEAM.length; i++) seam.push(i ? SEAM[i] : [11.62, yj]);
  const n = seam.map((p, i) => { const a = seam[Math.max(0, i - 1)], b = seam[Math.min(seam.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const edge = seam.map((p, i) => [p[0] - n[i][0] * 0.1, i ? Math.max(0, p[1] - n[i][1] * 0.1) : p[1], 0]); edge[edge.length - 1][1] = 0;
  S.grid([edge, seam.map(p => [...p, 0.16]), seam.map((p, i) => [p[0] + n[i][0] * 0.3, i ? p[1] + n[i][1] * 0.3 : p[1], 0.17])], (p) => [p[0], p[1], -10]);     // and a rim on under the cover, so that the seam has a floor
  const a1 = Math.asin(LIP.ear / LIP.r), a2 = Math.asin(LIP.ear / LIP.foot), top = [], low = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; top.push([LIP.r * Math.cos(a1 * t), LIP.r * Math.sin(a1 * t)]); low.push([LIP.foot * Math.cos(a2 * t), LIP.foot * Math.sin(a2 * t)]); }
  top[0][1] = low[0][1] = 0;
  for (const [l, d] of [[top, 0], [low, 0.05]]) { const x = LIP.side + d, y = LIP.end + d, r = 1.5; l.push([x, LIP.ear + d]); for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI / 2; l.push([x - r + r * Math.cos(t), y - r + r * Math.sin(t)]); } l.push([0, y]); }
  S.face([[0, yj], ...edge.map(p => [p[0], p[1]]), ...low], [], ([x, y]) => [x, y, 0], down);
  const mid = (t, z) => low.map((p, i) => [...blend(p, top[i], t), z]);
  S.grid([low.map(p => [...p, 0]), mid(0.12, -0.05), mid(0.85, LIP.z + 0.07), top.map(p => [...p, LIP.z])], (p) => [p[0], p[1], -3]);
  S.face([[0, 0], ...top], [], ([x, y]) => [x, y, LIP.z], down);
  return S;
}

/** A cross-head screw seen from +Z, its rim at z = 0: the head, and the cross cut into it. */
function screwHead() {
  const S = makeSoup(), r = HOLE.head, dome = (x, y) => 0.1 * (1 - (x * x + y * y) / (r * r)), circle = (q, z, n = 48) => Array.from({ length: n }, (_, i) => [q * Math.cos(i / n * 2 * Math.PI), q * Math.sin(i / n * 2 * Math.PI), z]);
  const up = [0, 0, 1], w = 0.16, l = 0.66, cross = [[w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w], [-w, -l], [w, -l], [w, -w], [l, -w], [l, w]];
  const at = (k, z) => cross.map(([x, y]) => [x * k, y * k, z == null ? dome(x, y) : z]), ring = circle(0.8, dome(0.8, 0));
  S.face(ring, [cross], (p) => [p[0], p[1], dome(p[0], p[1])], up);
  S.grid([ring, circle(1.02, dome(1.02, 0) - 0.01), circle(1.13, -0.03), circle(r - 0.01, -0.11), circle(r, -0.2), circle(r, -1.2)], (p) => [p[0], p[1], 0.4], { closed: true });
  const X = makeSoup().grid([at(1), at(0.72, -0.42)], (p) => [-p[0], -p[1], 0], { closed: true }).face(at(0.72, -0.42), [], p => p, up);
  const g = S.geometry({ crease: 40 }), P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i), P.getY(i)) < 0.81) { n.set(0.2 * P.getX(i) / (r * r), 0.2 * P.getY(i) / (r * r), 1).normalize(); N.setXYZ(i, n.x, n.y, n.z); }      // the dome's own normals: its few large faces would show
  return { head: g, cross: X.geometry({ crease: 40 }) };
}

/** A button seen from +Z, the rim of its face at z = 0: a mirror a hair short of flat, a true round to the side. */
function buttonGeo() {
  const { r, faceR } = D.button, a = 62 * DEG, R = (r - faceR) / (1 - Math.cos(a)), h = R * Math.sin(a), edge = [], face = [];
  for (let i = 0; i <= 8; i++) { const t = a * i / 8; edge.push([r - R + R * Math.cos(t), -h + R * Math.sin(t)]); }
  for (let i = 0; i <= 10; i++) { const q = faceR * (1 - i / 10); face.push([q, 0.09 * (1 - (q / faceR) ** 2)]); }
  return lathe([[[r, -3.1], [r, -h]], edge, face], { segs: 96 });
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), warn = (t) => report.warnings.push(`case: ${t}`);
  group.name = 'case';
  const resin = F.resin.clone(); resin.vertexColors = true; resin.name = 'ga2100 resin, shaded in its notches';
  const { S, yj } = buildCover(), core = buildCore(yj);
  group.add(part(S.mirrored().geometry(), resin, 'case cover'), part(core.mirrored().geometry({ crease: 30 }), F.core, 'case core'));

  // ---- the screws and the buttons, each on its own axis
  const Z = new THREE.Vector3(0, 0, 1), on = (o, x, y, z, ax) => { o.position.set(x, y, z); o.quaternion.setFromUnitVectors(Z, new THREE.Vector3(ax[0], ax[1], 0)); group.add(o); return o; };
  const s = D.sideScrew, sa = s.turn * DEG, sunk = (side.at(s.y) - s.x) * Math.cos(sa) - 0.3, { head, cross } = screwHead();   // [E] how deep it sits: just under the face round it (Feldmar)
  [['upper right', 1, 1, 0.7], ['upper left', -1, 1, 0.3], ['lower left', -1, -1, 1.2], ['lower right', 1, -1, 0.95]].forEach(([name, sx, sy, roll]) => {
    const ax = [sx * Math.cos(sa), sy * Math.sin(sa)];
    for (const [g, m, what] of [[head, M.satin, 'screw'], [cross, M.dark, 'screw cross']]) on(part(xform(g.clone(), { rz: roll }), m, `${what} ${name}`), sx * s.x + ax[0] * sunk, sy * s.y + ax[1] * sunk, s.z, ax);
  });
  const b = D.button, ba = b.turn * DEG, buttons = {}, round = buttonGeo();
  for (const [name, sx, sy] of [['adjust', -1, 1], ['light', 1, 1], ['mode', -1, -1], ['start', 1, -1]]) {
    const axis = [sx * Math.cos(ba), sy * Math.sin(ba)], o = part(round, M.polished, `button ${name}`);
    o.userData.axis = axis;
    buttons[name] = on(o, sx * b.x - axis[0] * SINK, sy * b.y - axis[1] * SINK, b.z, axis);
  }

  // ---- checks
  const box = new THREE.Box3().setFromObject(group.children[0]);
  if (Math.abs(box.max.x - D.halfWidth) > 0.03) warn(`the cover is ${box.max.x.toFixed(2)} to the side, not ${D.halfWidth}`);
  if (Math.abs(box.max.y - D.halfLength) > 0.06) warn(`the cover is ${box.max.y.toFixed(2)} long, not ${D.halfLength}`);
  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.case = { triangles };
  return { group, buttons };
}
