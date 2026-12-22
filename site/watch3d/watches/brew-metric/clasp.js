// The Metric's folding clasp, closed: a cover bent to the wrist with the coffee bean sunk in it, two side walls with their
// pins, three holes to set the length by and a push-button each, and folded under it the two blades. The wide one (the frame)
// is hinged on the last link of the 6 o'clock half and runs under the cover to a hinge below the last links at 12; from there
// the narrow one lies in the frame's window and goes back to a pin in the cover. Their lengths, 35 and 32 mm, are the side
// photograph's, and put that hinge 6 mm beyond the cover. The blades carry no wording: none is confirmed.
//
// Everything is drawn flat, as (x across, s along the cover towards 12, out from the line of the pins away from the wrist),
// and bent at the end: the cover on band.js's curve, the blades on the same curve and then, past it, along the links.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, coverAt, pinRadius, place } from './band.js';
import { beanHalves } from './emblem.js';
import { BRUSH_TILE as T, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { strip, face, facing, shade, filler, pin } from './bracelet.js';

const L = BAND.cover / 2, W = BAND.coverW / 2, UP = BAND.coverUp;
// NOT IN DIMS: the walls' wrist edge. BAND.coverWall, 4.7, puts it at -2.95 (the side photograph gives -2.95 to -3.05), but
// nothing may press deeper into the wrist than 1.2 under the links.
const LOW = -(BAND.thicknessDown + 1.2) + 0.02;
const BEVEL = [1.05, 0.5], SHEET = 0.42, WALL = [0.95, 0.5];           // [R] the polished bevel, in and down; [E] the cover's thickness; the walls', and where the last link runs in
const PINS = [[L - BAND.inside12, 0], [-9.2, -1.1]], HOLES = [11.25, 8.2, 5.15], HOLE = { r: 0.45, out: -0.15 };                           // [R] side photograph and retro-05
const BUTTON = { s: -3.9, out: -0.3, half: 2.85, tall: 0.75, stands: 0.45, bulge: 0.42 };                                                  // [R]; how far it stands out [E]
const BEAN = { s: -2.1, h: 5.55, slim: 0.96, deep: 0.24, lip: 0.05, rim: 0.15 };   // [R] 3.77 by 5.52 on retro-05, once the open cover's place there is worked out (the case back's is 0.707 as wide as high, this 0.68); its S the other way round from the case back's; the depth [E]
const FRAME = { low: LOW + 0.04, thick: 0.9, wide: 7.2, slim: 5.0, end: 22.3, hinge: 21.5, window: [-3.1, 17.2], open: 2.5, bridge: -7.2 };   // [R] in proportion on retro-04 and -05
const BLADE = { w: 2.33, thick: 0.72, low: -2.12, high: -1.22, pin: [-9.2, -0.84] };                                                        // [E] how it climbs over the frame's bridge
const TIGHT = 27;                                                      // [E] the blades' bend beyond the cover: the links there turn faster than the cover does

const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
/** The same closed outline with no side longer than `step`: a bent face needs its corners close together. */
const dense = (P, step = 0.7) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step) || 1; return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
/**
 * A face with holes over outlines in a plane; at(p) places a corner, normal(p) says how it faces, uv(p) in mm along and across
 * the grain, by: which of the two coordinates runs along the band. Its triangles are cut across the band every 0.7 mm, all at
 * the same places, so that the face can bend.
 */
function sheet(loops, at, normal, uv = (p) => [p[1], p[0]], by = 1) {
  const V = loops.map(l => l.map(p => new THREE.Vector2(...p))), flat = loops.flat(), all = [], ix = [], seen = new Map(), step = 0.7;
  const corner = (p) => { const k = `${p[0].toFixed(5)},${p[1].toFixed(5)}`; if (!seen.has(k)) { seen.set(k, all.length); all.push(p); } return seen.get(k); };
  const clip = (P, h, k) => P.flatMap((p, i) => {                      // the part of a convex outline on one side of a line across the band
    const q = P[(i + 1) % P.length], a = (p[by] - h) * k, b = (q[by] - h) * k, out = a >= 0 ? [p] : [];
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const [u, v] = p[by] < q[by] ? [p, q] : [q, p], t = (h - u[by]) / (v[by] - u[by]), c = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; c[by] = h; out.push(c); }
    return out;
  });
  for (const t of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const P = t.map(i => flat[i]), s = P.map(p => p[by]);
    for (let k = Math.floor(Math.min(...s) / step); k * step < Math.max(...s); k++) {
      const C = clip(clip(P, k * step, 1), (k + 1) * step, -1);
      for (let i = 2; i < C.length; i++) if (Math.abs(polyArea([C[0], C[i - 1], C[i]])) > 1e-7) ix.push(corner(C[0]), corner(C[i - 1]), corner(C[i]));
    }
  }
  return facing(all.flatMap(at), all.flatMap(p => unit(normal(p))), all.flatMap(p => uv(p).map(v => v / T)), ix);
}
/** Rows of points as strips, each row with one normal. */
const rows = (R, N, uv) => merge(R.slice(1).map((B, i) => strip(R[i], B, N(i, 0), N(i, 1), uv(R[i], i), uv(B, i + 1))));

/** A flat piece cut to an outline [x, s] with holes, from out = z0(s) to z1(s), its edges broken by e. */
function slab(loops, z0, z1, e = 0.09, step = 0.7) {
  const cut = loops.map((l, i) => { let P = dense(l, step); if ((polyArea(P) > 0) !== (i === 0)) P = P.reverse(); return { P, N: polyNormals(P) }; }), d = (f, s) => (f(s + 0.05) - f(s - 0.05)) / 0.1;
  const inner = cut.map(({ P, N }) => P.map((p, i) => [p[0] - N[i][0] * e, p[1] - N[i][1] * e])), walls = [];
  for (const { P, N } of cut) {
    const ring = [...P.keys(), 0], len = [0]; ring.slice(1).forEach((i, k) => len.push(len[k] + Math.hypot(P[i][0] - P[ring[k]][0], P[i][1] - P[ring[k]][1])));
    const row = (k) => ring.map(i => { const c = k === 0 || k === 3 ? e : 0, s = P[i][1] - N[i][1] * c; return [P[i][0] - N[i][0] * c, s, k < 2 ? z0(s) + (k ? e : 0) : z1(s) - (k === 2 ? e : 0)]; });
    const tilt = [[[0.45, -1], [1, -0.45]], [[1, 0], [1, 0]], [[1, 0.45], [0.45, 1]]];
    walls.push(rows([0, 1, 2, 3].map(row), (k, b) => ring.map(i => unit([N[i][0] * tilt[k][b][0], N[i][1] * tilt[k][b][0], tilt[k][b][1]])), (R) => R.map((p, i) => [len[i] / T, p[2] / T])));
  }
  return { walls: merge(walls), under: sheet(inner, p => [...p, z0(p[1])], p => [0, d(z0, p[1]), -1]), over: sheet(inner, p => [...p, z1(p[1])], p => [0, -d(z1, p[1]), 1]) };
}
/** A round bar across, from x0 to x1, at (s, out). */
function rod(x0, x1, s, o, r, n = 28) {
  const e = Math.min(0.12, r / 3), list = [[x0, r - e, -1], [x0 + e, r, 0], [x1 - e, r, 0], [x1, r - e, 1]], turn = range(0, 2 * Math.PI, 2 * Math.PI / n);
  const R = list.map(([x, q]) => turn.map(a => [x, s + q * Math.cos(a), o + q * Math.sin(a)])), N = (k, b) => turn.map(a => unit([k === 0 ? (b ? -0.3 : -1) : k === 2 ? (b ? 1 : 0.3) : 0, Math.cos(a), Math.sin(a)]));
  const ends = [0, 3].map(k => face(R[k].slice(0, -1), [list[k][2], 0, 0], R[k].slice(0, -1).map(p => [p[1], p[2]])));
  return merge([rows(R, N, (Q) => Q.map((p, i) => [p[0] / T, turn[i] * r / T])), ...ends]);      // turned: its marks run round it, but drawn along they catch the same line of light
}

function cover(out) {
  const [bin, bd] = BEVEL, xt = W - bin, foot = UP - bd, e = 0.12, edge = 0.1, span = range(-L + edge, L - edge, 0.7), ends = (z) => [[-L, z - edge], ...span.map(s => [s, z]), [L, z - edge]];
  // --- the brushed top, with the bean cut out of it
  const bean = beanHalves(BEAN.h, { mirror: true, n: 36 }).map(P => P.map(([u, v]) => [-u * BEAN.slim, v + BEAN.s])), half = BEAN.h / 2 + 0.9, a = BEAN.s - half, b = BEAN.s + half;
  const plain = (s0, s1) => { const S = range(s0, s1, 0.7), R = [-xt, xt].map(x => S.map(s => [x, s, UP])), N = S.map(() => [0, 0, 1]); return strip(...R, N, N, ...R.map(r => r.map(p => [p[1] / T, p[0] / T]))); };
  out.brushed.push(plain(-L + edge, a), plain(b, L - edge), sheet([dense([[-xt, a], [xt, a], [xt, b], [-xt, b]]), ...bean], p => [...p, UP], () => [0, 0, 1]));
  for (const P of bean) {
    // a pocket: a thin bright edge, a dark wall, and a grained floor that is darkest along the wall, as light falls into a cut
    const N0 = polyNormals(P), s = polyArea(P) > 0 ? -1 : 1, IN = N0.map(n => [s * n[0], s * n[1]]), round = (d) => [...P.keys(), 0].map(i => [P[i][0] + IN[i][0] * d, P[i][1] + IN[i][1] * d]);
    const ring = (d, z) => round(d).map(p => [...p, z]), tilt = (z) => [...IN, IN[0]].map(n => unit([...n, z])), map = (r) => r.map(p => [p[1] / T, p[0] / T]), z = UP - BEAN.deep;
    const A = ring(0, UP), B = ring(BEAN.lip, UP - BEAN.lip), C = ring(BEAN.lip, z), D = ring(BEAN.lip + BEAN.rim, z), up = tilt(1e3); let i = 0;
    out.satin.push(strip(A, B, tilt(1.2), tilt(0.8), map(A), map(B)));
    out.shaded.push(shade(strip(B, C, tilt(0.25), tilt(0.25), B.map((p, j) => [j * 0.15 / T, 0]), C.map((p, j) => [j * 0.15 / T, BEAN.deep / T])), () => 0.12));
    out.blasted.push(shade(strip(C, D, up, up, map(C), map(D)), () => (i++ % 2 ? 0.8 : 0.16)), shade(sheet([D.slice(0, -1).map(p => [p[0], p[1]])], p => [...p, z], () => [0, 0, 1]), () => 0.8));
  }
  // --- both ends of the sheet, their upper edge broken
  for (const k of [-1, 1]) {
    const row = (s, z) => [-xt, xt].map(x => [x, k * s, z]), uv = [[-xt / T, 0], [xt / T, 0]], R = [row(L - edge, UP), row(L, UP - edge)];
    out.satin.push(strip(...R, [[0, 0.3 * k, 1], [0, 0.3 * k, 1]].map(unit), [[0, k, 0.3], [0, k, 0.3]].map(unit), uv, uv.map(v => [v[0], edge / T])));
    const w = W - WALL[k < 0 ? 0 : 1], P = [[-W, foot], [-w, foot], [-w, UP - SHEET], [w, UP - SHEET], [w, foot], [W, foot], [xt, UP - edge], [-xt, UP - edge]];
    out.satin.push(face(P.map(p => [p[0], k * L, p[1]]), [0, k, 0], P));
  }
  const S = range(-L + 0.4, L - 0.2, 0.7), under = [-1, 1].map(k => S.map(s => [k * (W - 0.4), s, UP - SHEET])), down = S.map(() => [0, 0, -1]);
  out.shaded.push(shade(strip(...under, down, down, ...under.map(r => r.map(p => [p[1] / T, p[0] / T]))), () => 0.5));
  // --- the walls. Their side outline [s, out] runs from the bevel's foot at 6 round the wrist edge to its foot at 12
  const line = dense(roundPoly([[-L, foot, 0], [-L + 0.5, LOW, 1.5], [L, LOW, 1.1], [L, foot, 0]], 0, 8), 0.6), last = line.findIndex((p, i) => i && Math.abs(p[0] - L) < 1e-6 && Math.abs(p[1] - foot) < 1e-6), P = line.slice(0, last + 1), N = polyNormals(line).slice(0, last + 1);
  N[0] = [-1, 0]; N[last] = [1, 0];
  const wall = (s) => WALL[0] - (WALL[0] - WALL[1]) * smooth((s - 14.2) / 0.5), Q = P.map((p, i) => [p[0] - N[i][0] * e, i === 0 || i === last ? foot : p[1] - N[i][1] * e]);
  const low = (s) => { let z = foot; for (let i = 1; i <= last; i++) { const [p, q] = [P[i - 1], P[i]]; if (s >= p[0] && s <= q[0] && q[0] > p[0]) z = Math.min(z, p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0])); } return z; };
  for (const k of [-1, 1]) {
    // the bevel: a little domed, so that it always finds something to mirror
    const R = [ends(UP).map(p => [k * xt, ...p]), ends(foot).map(([s]) => [k * W, s, foot])], lean = (x, z) => R[0].map(() => unit([k * x, 0, z]));
    out.polished.push(strip(...R, lean(bd * 0.75, bin * 1.05), lean(bd * 1.45, bin * 0.95), ...R.map((r, j) => r.map(p => [p[1] / T, j / T]))));
    const holes = HOLES.map(s => range(0, 2 * Math.PI, Math.PI / 12).slice(0, -1).map(t => [s + HOLE.r * Math.cos(t), HOLE.out + HOLE.r * Math.sin(t)]).reverse());
    out.brushed.push(sheet([[...Q, ...range(Q[last][0], Q[0][0], 0.7).slice(1, -1).map(s => [s, foot])], ...holes], p => [k * W, ...p], () => [k, 0, 0], p => p, 0));
    for (const h of holes) { const C = [...h, h[0]], n = C.map(p => unit([0, HOLES.reduce((q, s) => (Math.abs(p[0] - s) < 1 ? s : q), 0) - p[0], HOLE.out - p[1]])), z = C.map(() => [0, 0]); out.dark.push(strip(C.map(p => [k * W, ...p]), C.map(p => [k * (W - 0.3), ...p]), n, n, z, z), face(h.map(p => [k * (W - 0.3), ...p]), [k, 0, 0], h)); }
    // round the wrist edge and up both ends: the broken edge, the edge itself, the inner side
    const len = [0]; P.slice(1).forEach((p, i) => len.push(len[i] + Math.hypot(p[0] - P[i][0], p[1] - P[i][1])));
    const cut = [Q.map(p => [k * W, ...p]), P.map(p => [k * (W - e), ...p]), P.map(p => [k * (W - wall(p[0])), ...p])], tilt = [[1, 0.35], [0.35, 1], [0, 1], [0, 1]];
    out.satin.push(rows(cut, (i, j) => N.map(n => unit([k * tilt[2 * i + j][0], n[0] * tilt[2 * i + j][1], n[1] * tilt[2 * i + j][1]])), (r) => r.map((p, i) => [len[i] / T, p[0] / T])));
    const I = range(-L + 0.55, L - 0.02, 0.5), side = [I.map(s => [k * (W - wall(s)), s, low(s)]), I.map(s => [k * (W - wall(s)), s, UP - SHEET])], into = I.map(() => [-k, 0, 0]);
    out.shaded.push(shade(strip(...side, into, into, ...side.map(r => r.map(p => [p[1] / T, p[2] / T]))), (x, s, o) => 0.45 + 0.4 * smooth((-o - 0.5) / 2)));
    // pins, and the push-button in its slot
    for (const [s, o] of PINS) { const one = { dark: [], polished: [] }; pin(one, k, W, 0, k > 0); for (const m in one) for (const g of one[m]) out[m].push(g.translate(0, s, o)); }
    const { s, out: o, half: h, tall, stands, bulge } = BUTTON, slot = roundPoly([[s - h - 0.17, o - tall - 0.16], [s + h + 0.17, o - tall - 0.16], [s + h + 0.17, o + tall + 0.16], [s - h - 0.17, o + tall + 0.16]], 0.3);
    out.dark.push(sheet([dense(slot, 0.5)], p => [k * (W + 0.015), ...p], () => [k, 0, 0], p => p, 0));
    const bow = range(-h, h, 0.4).map(t => [k * (W + stands + bulge * (1 - (t / h) ** 2)), s + t]), B = slab([[[k * (W - 0.3), s - h], ...bow, [k * (W - 0.3), s + h]]], () => o - tall, () => o + tall, 0.12, 0.4);
    out.polished.push(B.walls); out.satin.push(B.under, B.over);
  }
  // at 6 the last plate stops 0.5 short of the cover: a lip of the hinge's own steel, level with the plate, leaves a thin line there
  const lip = slab([[[-7.5, -16.84], [7.5, -16.84], [7.5, -16.2], [-7.5, -16.2]]], () => 0.45, () => 0.98, 0.07);
  out.satin.push(lip.over); for (const g of [lip.walls, lip.under]) out.shaded.push(shade(g, (x, s, o) => (o > 0.95 ? 0.8 : 0.08)));
  // --- inside: the bar the last link hangs on, the bar the narrow blade hangs on, and the box of the catch between the walls
  out.satin.push(rod(-W + 0.7, W - 0.7, PINS[0][0], 0, 0.5), rod(-W + 0.7, W - 0.7, ...BLADE.pin, 0.45));
  const box = slab([[[-W + 0.8, -6.2], [W - 0.8, -6.2], [W - 0.8, -1.6], [-W + 0.8, -1.6]]], () => -0.2, () => UP - SHEET + 0.05, 0.15);
  for (const g of [box.walls, box.under]) out.shaded.push(shade(g, () => 0.6));
}

function blades(out) {
  // --- the frame: wide by the last link at 6, slim from the middle on, with its long window; a fork at each end
  const F = FRAME, turn = range(0, 1, 0.1).map(t => [F.wide + (F.slim - F.wide) * smooth(t), -3.6 + 3.9 * t, 0]), right = [[3.3, -15.2, 0], [F.wide, -15.2, 0], ...turn, [F.slim, F.end, 0.55], [F.open, F.end, 0.1], [F.open, 19, 0.2]];
  const notch = [[F.open + 0.05, F.bridge, 0.25], [F.open + 0.05, -11.9, 0.15], [3.3, -12.5, 0.15]], left = [...right, ...[...notch].reverse().map(p => [p[0], p[1], p[2], 1])].slice(0, right.length).reverse().map(([x, s, r]) => [-x, s, r]);
  const outer = roundPoly([...right, ...left, ...[...notch].reverse().map(([x, s, r]) => [-x, s, r]), ...notch], 0, 5);
  const [w0, w1] = F.window, window = roundPoly([[-F.open, w0], [F.open, w0], [F.open, w1], [-F.open, w1]], 0.4), rivet = range(0, 2 * Math.PI, Math.PI / 12).slice(0, -1).map(a => [0.62 * Math.cos(a), -5.1 + 0.62 * Math.sin(a)]);
  // by the last link the frame rises from under it to the pin that link ends on
  const rise = (s) => smooth((-12 - s) / 2.5), z0 = (s) => F.low + (-0.9 - F.low) * rise(s), z1 = (s) => F.low + F.thick + (0.62 - F.low - F.thick) * rise(s), B = slab([outer, window, rivet], z0, z1, 0.1, 0.5);
  out.satin.push(B.walls, B.under, B.over);
  out.dark.push(sheet([rivet], p => [...p, F.low + 0.3], () => [0, 0, -1])); out.satin.push(sheet([rivet.map(([x, s]) => [x * 0.55, -5.1 + (s + 5.1) * 0.55])], p => [...p, F.low + 0.24], () => [0, 0, -1]));
  for (const k of [-1, 1]) {
    out.satin.push(rod(k > 0 ? 3.3 : -F.wide, k > 0 ? F.wide : -3.3, -L + BAND.inside6, 0, 0.95));
    for (const [x, s, o] of [[F.slim, F.hinge, F.low + F.thick / 2], [F.wide, -L + BAND.inside6, 0]]) { const one = { dark: [], polished: [] }; pin(one, k, 0, 0, false); for (const m in one) for (const g of one[m]) out[m].push(g.scale(1, 0.7, 0.7).translate(k * x, s, o)); }
  }
  // --- the narrow blade, in the window and then over the bridge to its pin in the cover
  const N = BLADE, climb = (s) => N.high + (N.low - N.high) * smooth((s - 2.5) / 8), A = slab([roundPoly([[-N.w, N.pin[0]], [N.w, N.pin[0]], [N.w, F.hinge], [-N.w, F.hinge]], 0.01)], climb, (s) => climb(s) + N.thick, 0.1, 0.6);
  for (const g of [A.walls, A.under, A.over]) out.shaded.push(shade(g, () => 0.82));
  out.satin.push(rod(-N.w, N.w, F.hinge, N.low + N.thick / 2 - 0.02, 0.42), rod(-N.w, N.w, ...N.pin, 0.72));
}

export async function buildClasp({ F, report }) {
  const group = new THREE.Group(), B = solveBand(BAND), f = F || {}, all = {}, R = pinRadius(), empty = () => ({ brushed: [], satin: [], shaded: [], polished: [], blasted: [], dark: [] });
  group.name = 'clasp';
  if (!B.up) return { group };                                          // bracelet.js reports why
  // Where (s, out) lies, and the angle of the line there. s is counted on the cover's outer face, as in band.js.
  const lid = (s, o) => [...coverAt(B, s, o), s / BAND.coverR], S0 = 11, a0 = S0 / BAND.coverR, p0 = coverAt(B, S0, 0), mid = [p0[0] - TIGHT * Math.sin(a0), p0[1] + TIGHT * Math.cos(a0)];
  const fold = (s, o) => { if (s <= S0) return lid(s, o); const a = a0 + (s - S0) * R / BAND.coverR / TIGHT; return [mid[0] + (TIGHT + o) * Math.sin(a), mid[1] - (TIGHT + o) * Math.cos(a), a]; };
  for (const [make, line] of [[cover, lid], [blades, fold]]) {
    const out = empty(); make(out);
    for (const k in out) for (const g of out[k]) {
      const p = g.attributes.position, n = g.attributes.normal, ix = g.index;
      for (let i = 0; i < p.count; i++) { const [y, z, a] = line(p.getY(i), p.getZ(i)), c = Math.cos(a), s = Math.sin(a), ns = n.getY(i), no = n.getZ(i); p.setXYZ(i, p.getX(i), y, z); n.setXYZ(i, n.getX(i), ns * c + no * s, ns * s - no * c); }
      for (let i = 0; i < ix.count; i += 3) { const v = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, v); }   // bending turns it over
      (all[k] || (all[k] = [])).push(g);
    }
  }
  // dark, over the last links where they run in under the cover
  for (const [H, k, s] of [[B.up, 1, 14.4], [B.down, -1, -14.4]]) {
    const n = H.n - 1, end = place([[4.35, 0.75], [4.35, 0]], H.pins[n], H.heading[n]).map(([y, z]) => [k * y, z]);
    all.dark.push(filler([...end, coverAt(B, s, 0.55), coverAt(B, s, 1.2)], 7.5));
  }
  const grain = f.blasted && f.blasted.clone(); if (grain) grain.vertexColors = true;      // the bean's floor: blasted, with its shade
  let tris = 0;
  for (const k in all) {
    const g = merge(all[k]);
    if (!g) { if (report) report.warnings.push(`clasp: the ${k} surfaces could not be joined`); continue; }
    const mesh = new THREE.Mesh(g, k === 'shaded' ? f.brushedAO : k === 'blasted' ? grain : f[k]);
    mesh.name = `clasp ${k}`; mesh.castShadow = mesh.receiveShadow = k !== 'dark';
    tris += g.index.count / 3; group.add(mesh);
  }
  if (report) report.clasp = { triangles: tris };
  return { group };
}
