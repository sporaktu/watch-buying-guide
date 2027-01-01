// The caliber H1837 as numbers: outlines, middles and words, seen from behind with 12 up and the crown at the left (x right, y up, mm), and the
// few tools that cut one outline by another. No three.js, so node can check it.
// [R] everything here is read off Time+Tide's back picture squared up (work/back-tt.png, 40.94 px/mm at the movement), good to about 0.08.
// What its rotor hides comes from caseback-engraving-beyondthedial-10 and back-glassfibre-2026-movement-11-mc, laid over it by hub and jewels: about 0.3.
import { bricks } from './hbrick.js';

const RAD = Math.PI / 180;
export const polar = (r, a, c = [0, 0]) => [c[0] + r * Math.cos(a * RAD), c[1] + r * Math.sin(a * RAD)];
/** Points along an arc, degrees, both ends in. */
export const arcs = (r, a0, a1, c = [0, 0], step = 2.5) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, c)); };
export const circle = (c, r, n = 48) => Array.from({ length: n }, (_, i) => polar(r, 360 * i / n, c));
export const area = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const ccw = (l) => (area(l) < 0 ? l.slice().reverse() : l);
export const within = (p, l) => { let k = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k; };

/** Corners rounded by r (less where a side is short). */
export function soft(l, r = 0.15, n = 4) {
  return l.flatMap((p, i) => {
    const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    if ((u[0] * v[0] + u[1] * v[1]) / lu / lv < -0.97) return [p];
    const d = Math.min(r, lu * 0.45, lv * 0.45), A = [p[0] + u[0] / lu * d, p[1] + u[1] / lu * d], B = [p[0] + v[0] / lv * d, p[1] + v[1] / lv * d];
    return Array.from({ length: n + 1 }, (_, j) => { const t = j / n, w = 1 - t; return [0, 1].map((k) => w * w * A[k] + 2 * w * t * p[k] + t * t * B[k]); });
  });
}

/** An outline moved by a hair, so that no corner of another lies on its side, and the box round it. Kept for each outline, for one field cuts hundreds of figures. */
const HAIR = new WeakMap(), boxOf = (l) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of l) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return [a - 1e-6, b + 1e-6, c - 1e-6, d + 1e-6]; };
const hair = (B) => { let k = HAIR.get(B); if (!k) { const l = B.map((p, i) => [p[0] + 1.7e-6 * Math.sin(i * 7.1 + 1), p[1] + 1.3e-6 * Math.cos(i * 5.3 + 2)]); HAIR.set(B, k = { l, box: boxOf(l) }); } return k; };
/** Outline A cut by outline B (Greiner and Hormann): what of A lies in B, or with `out` what lies outside it. Returns loops. */
export function cut(A, B, out = false) {
  const { l: c0, box } = hair(B), own = boxOf(A); if (own[0] > box[1] || own[1] < box[0] || own[2] > box[3] || own[3] < box[2]) return out ? [A] : [];
  const hits = A.map(() => []), back = []; let any = false;
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = A[(i + 1) % A.length], x0 = Math.min(a[0], b[0]) - 1e-6, x1 = Math.max(a[0], b[0]) + 1e-6, y0 = Math.min(a[1], b[1]) - 1e-6, y1 = Math.max(a[1], b[1]) + 1e-6;
    for (let j = 0; j < c0.length; j++) {
      const c = c0[j], d = c0[j + 1 === c0.length ? 0 : j + 1]; if ((c[0] < x0 && d[0] < x0) || (c[0] > x1 && d[0] > x1) || (c[1] < y0 && d[1] < y0) || (c[1] > y1 && d[1] > y1)) continue;
      const k = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(k) < 1e-14) continue;
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / k, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / k;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], x = { p, t, hit: true }, y = { p, t: u, hit: true };
      x.twin = y; y.twin = x; hits[i].push(x); (back[j] ??= []).push(y); any = true;
    }
  }
  if (!any) return within(A[0], c0) !== out ? [A] : [];
  const chain = (V, H) => { const l = V.flatMap((p, i) => (H[i] ? [{ p }, ...H[i].sort((a, b) => a.t - b.t)] : [{ p }])); l.forEach((v, i) => { v.next = l[(i + 1) % l.length]; v.prev = l[(i + l.length - 1) % l.length]; }); return l; };
  const ls = chain(A, hits), lc = chain(c0, back), mark = (l, inside) => { let e = !inside; for (const v of l) if (v.hit) { v.entry = e; e = !e; } };
  mark(ls, within(A[0], c0) !== out); mark(lc, within(c0[0], A));
  const loops = [];
  for (const s of ls) {
    if (!s.hit || s.done) continue;
    const l = []; let v = s, guard = 0;
    do {
      v.done = v.twin.done = true;
      if (v.entry) do { v = v.next; l.push(v.p); } while (!v.hit && guard++ < 9999); else do { v = v.prev; l.push(v.p); } while (!v.hit && guard++ < 9999);
      v = v.twin;
    } while (!v.done && guard++ < 9999);
    loops.push(l);
  }
  return loops.map((l) => l.filter((p, i) => Math.hypot(p[0] - l[(i + 1) % l.length][0], p[1] - l[(i + 1) % l.length][1]) > 1e-3)).filter((l) => l.length > 2);
}
/** A loop moved d inward, the small knots untied that a tight corner leaves behind. */
export function inward(loop, d) {
  let l = moved(loop, d); const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 0; i < l.length; i++) for (let j = i + 2; j < l.length; j++) {
    const n = l.length, a = l[i], b = l[(i + 1) % n], c = l[j], e = l[(j + 1) % n]; if ((j + 1) % n === i) continue;
    const u = side(a, b, c), v = side(a, b, e); if (u * v >= 0 || side(c, e, a) * side(c, e, b) >= 0) continue;
    const t = u / (u - v), p = [c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t], one = [p, ...l.slice(i + 1, j + 1)], two = [...l.slice(0, i + 1), p, ...l.slice(j + 1)];
    l = area(one) > area(two) ? one : two; i = -1; break;
  }
  return l;
}
/** The same, point for point: corners held to 2.2 d. */
export function moved(loop, d) {
  const l = ccw(loop), n = l.length;
  return l.map((p, i) => {
    const a = l[(i + n - 1) % n], b = l[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, v = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const x = [-(p[1] - a[1]) / u, (p[0] - a[0]) / u], y = [-(b[1] - p[1]) / v, (b[0] - p[0]) / v], k = Math.max(0.2, 1 + x[0] * y[0] + x[1] * y[1]);
    let q = [(x[0] + y[0]) / k * d, (x[1] + y[1]) / k * d]; const m = Math.hypot(...q); if (m > 2.2 * Math.abs(d)) q = q.map((t) => t * 2.2 * Math.abs(d) / m);
    return [p[0] + q[0], p[1] + q[1]];
  });
}

// ---- the maker's H pattern. It is SUNK: on beyondthedial-11 the H's and blocks have the blasted floor, and the brushed face runs on between them.
const K = 2.345 / 6.7, ROW = 1.176;       // [R] one H to the next, and a row: closer rows than on the strap
/** The figures over a field, as outlines. The rows follow each other along `s`: s0 is where a row begins whose H's stand at c (across). Bridges: s is x. */
export function figures(field, { s0, c, turned = false }, lands = []) {
  const f = ccw(field), axis = turned ? 0 : 1, lo = Math.min(...f.map((p) => p[axis])), hi = Math.max(...f.map((p) => p[axis])), n0 = 2 * Math.ceil((s0 - lo) / ROW / 2), k = ROW / (4.6 * K);
  const rows = bricks(30, 0, (n0 + Math.ceil((hi - s0) / ROW)) * 4.6 * K + 0.01, K), put = (x, s) => { const a = x + c, b = s0 + (s * k) - n0 * ROW; return turned ? [b, a] : [a, b]; };
  const out = [];
  for (const { kind, rects: r } of rows) {
    const l = kind === 'H' && r.length === 3 ? [[r[0][0], r[0][1]], [r[0][2], r[0][1]], [r[1][0], r[1][1]], [r[1][2], r[1][1]], [r[2][0], r[2][1]], [r[2][2], r[2][1]], [r[2][2], r[2][3]], [r[2][0], r[2][3]], [r[1][2], r[1][3]], [r[1][0], r[1][3]], [r[0][2], r[0][3]], [r[0][0], r[0][3]]]
      : [[r[0][0], r[0][1]], [r[0][2], r[0][1]], [r[0][2], r[0][3]], [r[0][0], r[0][3]]];
    let loops = cut(ccw(l.map(([x, s]) => put(x, s))), f);
    for (const g of lands) loops = loops.flatMap((q) => cut(q, g, true));
    out.push(...loops.map(ccw).filter((q) => { let e = 0; q.forEach((p, i) => { const b = q[(i + 1) % q.length]; e += Math.hypot(p[0] - b[0], p[1] - b[1]); }); const a = area(q); return a > 0.03 && a / e > 0.045; }));    // no splinters
  }
  return out;
}

// ---- the fixed parts
export const R_C = 9.06;                    // [R] the train bridges' edge
export const R_B = 11.45, R_P = 12.45;      // NOT IN DIMS: the ring's edge (plateMvR has 11.65) and, a step lower, the plate's grained border, which dims.js has no figure for [R] back-tt.png
export const BARREL = { at: [-1.85, 6.65], r: 3.46 }, LEFT = { at: [-5.65, 4.3], r: 2.0 }, REV = { at: [-1.67, 3.05], r: 1.09, hole: 1.25 };
export const THIRD = { at: [4.9, -2.8], r: 3.15 }, FOURTH = { at: [-2.0, 0.3], r: 2.15 };       // behind the slot by H1837 and at the lower right edge; FOURTH: its teeth show over the balance [E]
export const BAL = { at: [-4.93, -4.15], r: 3.88 };
const LOBE = [[-5.98, 0.3], [-5.52, 0.85], [-5.42, 1.4], [-5.58, 1.95], [-6.05, 2.4], [-6.72, 2.62], [-7.2, 2.48], [-7.62, 2.08], [-8.5, 1.12], [-8.98, 0.95]];
// Under the rotor's hub the bridge bulges round the axis [R] movement-parts-revolution-5, the bridge by itself
export const TRAIN = soft([[9.05, 0.15], [6.2, -0.2], [3.5, -0.5], ...arcs(2.86, -13, -174, [0, 0], 4), [-3.4, -0.06], [-5.98, -0.05], ...LOBE, ...arcs(R_C, 173.6, 151, [0, 0], 2), [-7.4, 4.72], [-6.98, 5.2], [-6.66, 5.85], ...arcs(R_C, 136, 1.2, [0, 0], 2)], 0.22);
export const RIGHT = soft([[-0.72, -2.8], [-0.72, -6.2], [-0.52, -6.6], [1.05, -8.0], [1.28, -8.35], [1.28, -8.96], ...arcs(R_C, -81.5, -41, [0, 0], 2), ...[[8.7, -39.6], [8.46, -36], [8.36, -30], [8.46, -24], [8.7, -20.4]].map(([q, a]) => polar(q, a)), ...arcs(R_C, -19, -2, [0, 0], 2), [6.2, -0.65], [5.6, -0.95], [4.6, -1.95], [3, -2], [1.8, -2.4]], 0.22);
/** [R] The round sink the rotor's pinion turns in, run together with the small wheel's own. 50 teeth against 20 over the 3.48 between them: pitch circles of 2.49 and 0.99. */
export const SINK = 2.7, SINKS = (() => {
  const d = Math.hypot(...REV.at), to = Math.atan2(REV.at[1], REV.at[0]) / RAD, k = (d * d + SINK ** 2 - REV.hole ** 2) / (2 * d), a = Math.acos(k / SINK) / RAD, b = Math.acos((d - k) / REV.hole) / RAD;
  return [...arcs(SINK, to + a, to + 360 - a, [0, 0], 4), ...arcs(REV.hole, to + 180 + b, to + 540 - b, REV.at, 8).slice(1, -1)];
})();
const SCREW_C = [-2.03, -8.98];
export const COCK = cut(ccw(soft([[-4.3, -4.0], [-3.4, -4.45], [0.7, -8.5], [0.8, -8.85], [0.58, -9.06], [-1.3, -8.96], ...arcs(0.7, 12, 148, SCREW_C, 12), [-2.78, -8.5], [-3.6, -8.2], [-3.69, -8.0], [-3.69, -7.42], [-4.0, -6.92], [-5.1, -5.86], [-5.3, -5.0]], 0.2)), circle(BAL.at, 1.2, 60), true)[0];
export const HEAD = soft([...arcs(1.53, -160, 92, BAL.at, 5), [-6.3, -2.74], [-7.0, -2.42], [-7.35, -2.45], [-7.62, -2.85], [-7.4, -3.55], [-6.95, -4.2]], 0.4);
export const STUD = [-7.02, -3.2];
export const COVER = soft([[-5.9, -0.1], ...LOBE.map(([x, y]) => [x + 0.01, y - 0.01]), [-9.07, 0.6], [-9.07, -1.1], [-8.75, -1.75], [-7.98, -1.35], [-7.3, -0.78], [-7.12, -0.2], [-6.5, 0.22]], 0.3);
export const LOW = soft([[-5.1, -8.6], [-5.95, -9.75], [-5.0, -10.25], [-4.3, -9.65], [-3.85, -9.42], [-3.3, -9.5], [-2.5, -9.98], [-1.85, -10.3], [-1.45, -10.7], [-1.25, -11.38], ...arcs(R_B, -95.8, -85.2, [0, 0], 2), [0.95, -8.5], [-0.8, -8.2], [-3.2, -7.6], [-4.2, -8.15]], 0.3);
export const RING = soft([...arcs(R_B, -83.2, 197.4, [0, 0], 2), [-10.95, -3.78], [-10.5, -4.12], [-9.95, -4.16], [-9.35, -3.82], [-8.88, -3.1], [-8.58, -2.4], [-8.02, -1.52], [-7.3, -0.9], [-7.05, -0.3], [-7.0, 0.6], [-7.5, 2], ...arcs(8.4, 163, -80.7, [0, 0], 3)], 0.35);
export const CLICK = [...arcs(0.24, 0, 180, [-9.35, 0.85], 30), ...arcs(0.24, 180, 360, [-9.35, -0.8], 30)];
export const TAB = soft([[-3.55, -12.4], [-3.45, -11.2], [-3.1, -10.62], [-2.5, -10.38], [-1.95, -10.48], [-1.5, -11], [-1.38, -12.55]], 0.25);
// jewels: middle, radius of the stone, radius of its land (plain, no pattern)
export const JEWELS = {
  train: [[[-1.85, 6.65], 0.5, 0.72], [[-5.65, 4.3], 0.38, 0.58], [[-5.02, 2.22], 0.38, 0.55], [[5.35, 4.2], 0.42, 0.62]],
  right: [[[0.1, -6.0], 0.4, 0.62], [[3.3, -6.0], 0.36, 0.56], [[4.9, -2.8], 0.38, 0.58]],
};
// screws: middle, head radius, slot's way in degrees
export const SCREWS = {
  ring: [[[-6.55, 7.77], 0.64, -50], [[-10.48, 1.63], 0.42, 85], [[-9.83, -2.55], 0.62, 6], [[10.1, 1.0], 0.5, 40], [[9.98, -1.8], 0.55, 100]],
  cover: [[[-8.18, 0.0], 0.58, -48]], big: [[-6.52, 1.32], 0.84, -68], low: [[SCREW_C, 0.58, 28]], tab: [[-2.52, -11.35], 0.9, 40], eight: [[[-3.82, -10.27], 0.44, 50]],
  cap: [[[-0.13, 0.8], 0.4, -30], [[-0.62, -0.53], 0.4, -40], [[0.83, -0.25], 0.42, -50]],
};
export const PINS = [[-4.85, -9.22], [0.17, -10.47]], EIGHT = [[-3.82, -10.27, 0.68], [-4.5, -10.85, 0.36]];
export const STAR = { at: [-7.45, -7.95], r: 0.62, waist: 0.17, turn: 18 };
// where the pattern begins, by bridge (figures)
export const PATTERN = { train: { s0: -1.11, c: 7.55, turned: true }, right: { s0: 1.29, c: -6.42, turned: true }, cock: { s0: -3.44, c: -6.42, turned: true }, rotor: { s0: -9.48, c: 1.17 } };
export const NAME = { at: [5.72, 0.98], w: 3.1, h: 0.86, cap: 0.52, line: 0.075 };      // H1837 in its frame

// ---- the rotor, drawn hanging: the weight down and the words upright. On back-tt.png it is turned 99.5 degrees.
export const REST = 99.5;
// NOT IN DIMS: the rim is lit out to 12.45 on back-tt.png and black beyond, where dims.js has mvR 12.8 (published); lip 12.62 is an estimate between the two.
export const ROTOR = { face: 10.97, rim: 12.45, lip: 12.62, hub: 3.6, eye: 2.86, groove: 9.92, inner: 3.74, line: 0.15 };
const side = [[-10.97, -0.08], [-10.4, -0.13], [-9.95, -0.45], [-9.66, -1.0], [-9.32, -1.48], [-8.9, -1.72], [-5.4, -2.82], [-5.02, -2.86], [-4.68, -2.7], [-3.95, -1.98]], flip = (l) => l.map(([x, y]) => [-x, y]).reverse();
export const WEB = soft([...side, ...arcs(ROTOR.hub, 200, -20, [0, 0], 3), ...flip(side), ...arcs(ROTOR.face, -0.4, -179.6, [0, 0], 2).slice(1, -1)], 0.4);
/** Where the rim's rounded end lies at radius r: its height. */
export const tipY = (r) => -0.08 - 1.25 * Math.max(0, (r - 11.15) / 1.47) ** 2.2;
/** [E] The heavy part of the rotor, under its rim: from the step at about 9.3 out to the lip (the step as on the VMF 3002, the same maker's sister calibre). */
export const STEP = 9.3, WEIGHT = (() => {
  const out = [[-9.2, -1.55], [-9.32, -1.48], [-9.66, -1.0], [-9.95, -0.45], [-10.4, -0.13], [-10.97, -0.08], ...Array.from({ length: 9 }, (_, i) => { const r = 11.15 + (ROTOR.lip - 11.15) * i / 8, y = tipY(r); return [-Math.sqrt(r * r - y * y), y]; })];
  const a = Math.atan2(out[0][1], out[0][0]) / RAD + 360, e = out[out.length - 1], b = Math.atan2(e[1], e[0]) / RAD + 360;
  return [...arcs(STEP, a, 540 - a, [0, 0], 2), ...flip(out).reverse().slice(1), ...arcs(ROTOR.lip, 540 - b, b, [0, 0], 2).slice(1, -1), ...out.slice(1).reverse()];
})();
const cusp = [[-9.7, -2.06], [-5.05, -3.4], [-3.5, -2.13], [-3.0, -2.13]];
export const FIELD = soft([...cusp, ...arcs(ROTOR.inner, 219, 321, [0, 0], 3), ...flip(cusp), ...arcs(ROTOR.groove, -13.2, -166.8, [0, 0], 2)], 0.3);
export const FRAME = [[-3.93, -4.63], [3.93, -4.63], [3.93, -6.83], [2.21, -6.83], [2.21, -8.0], [-2.21, -8.0], [-2.21, -6.83], [-3.93, -6.83]];
export const FRAME_LINE = 0.24;
export const HERMES = { x0: -3.55, x1: 3.45, y: -6.11, cap: 0.95 };
// PARIS: each letter's outlines on a height of 1, and where it begins and ends, mm
export const PARIS = { y: -7.52, cap: 0.7, at: [[-1.78, 'P'], [-1.08, 'A'], [-0.12, 'R'], [0.67, 'I'], [1.17, 'S']] };
const bowl = (x, y, rx, ry, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = (90 - 180 * i / n) * RAD; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const T = 0.16, ribbon = (l, w) => { const n = l.length, nor = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }), o = (s) => l.map((p, i) => [p[0] + s * nor[i][0] * w / 2, p[1] + s * nor[i][1] * w / 2]); return [...o(1), ...o(-1).reverse()]; };
const sLine = [...Array.from({ length: 9 }, (_, i) => { const a = (30 + 232 * i / 8) * RAD; return [0.33 + 0.24 * Math.cos(a), 0.74 + 0.19 * Math.sin(a)]; }), ...Array.from({ length: 9 }, (_, i) => { const a = (80 - 232 * i / 8) * RAD; return [0.32 + 0.27 * Math.cos(a), 0.28 + 0.2 * Math.sin(a)]; })];
export const SANS = {
  P: [[[0, 0], [T, 0], [T, 0.38], [0.34, 0.38], ...bowl(0.34, 0.69, 0.27, 0.31).reverse().slice(1), [0, 1]], [[T, 0.51], ...bowl(0.33, 0.69, 0.13, 0.18).reverse(), [T, 0.87]]],
  A: [[[0, 0], [0.18, 0], [0.28, 0.25], [0.74, 0.25], [0.84, 0], [1.02, 0], [0.6, 1], [0.42, 1]], [[0.34, 0.39], [0.68, 0.39], [0.51, 0.8]]],
  R: [[[0, 0], [T, 0], [T, 0.4], [0.32, 0.4], [0.5, 0], [0.69, 0], [0.49, 0.42], ...bowl(0.36, 0.71, 0.27, 0.29).reverse().slice(1), [0, 1]], [[T, 0.53], ...bowl(0.34, 0.7, 0.14, 0.17).reverse(), [T, 0.87]]],
  I: [[[0, 0], [T, 0], [T, 1], [0, 1]]],
  S: [ribbon(sLine, T)],
};
// Round the rim: the heads point to the hub. Each: word, the angles of its first and last letters' middles while the rotor hangs
export const RIM = { feet: 10.84, cap: 0.44, pen: 0.085, words: [['TWENTY', 194.6, 209.4], ['-', 213.0, 213.6], ['EIGHT', 217.3, 227.1], ['(28)', 230.8, 238.3], ['JEWELS', 242.4, 255.6], ['ADJUSTED', 260.9, 278.9], ['FIVE', 284.7, 292.1], ['POSITIONS', 296.7, 314.8], ['SWISS', 320.4, 330.8], ['MADE', 336.4, 344.0]] };

/** The checks that need no picture. */
export function checkShapes() {
  const bad = [], apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (const [k, l] of Object.entries({ TRAIN, RIGHT, COCK, HEAD, COVER, LOW, RING, TAB, WEB, FIELD })) {
    for (let i = 0; i < l.length; i++) for (let j = i + 2; j < l.length; j++) {
      if (i === 0 && j === l.length - 1) continue;
      const [a, b, c, d] = [l[i], l[i + 1], l[j], l[(j + 1) % l.length]], s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
      if (s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0) bad.push(`${k} crosses itself at ${a.map((v) => v.toFixed(2))}`);
    }
  }
  if (apart(BAL.at, [-4.93, -4.15]) > 0.01 || BAL.at[0] > 0 || BAL.at[1] > 0) bad.push('the balance is not at the lower left');
  return bad;
}
