// The Tank Française's steel or gold bracelet: side pads with one round end that lies in the hollow end of the next, wide brushed plates over
// the joints, a thin polished bar in the middle of every whole link, and the end pieces. Where each link lies: band-nested.js. The pads'
// outlines are the maker's own, `nose` and `lip` in the dims, read off his side pictures; the rest is [R] too unless marked [E].
//
// A link's frame: u along the band from 12 to 6, v out from the wrist, its pins at v 0, x across as the watch's. The plates and bars are cut
// from one smooth curve over the pads' highest points (outerFace), each plate a little flatter than the curve, so the middle of the band runs
// round without a step while the pads dip a little at their joints, as in WSTA0105-4. The 6 o'clock half is the 12 o'clock half turned round the middle of the dial.
//
// The wrist view (kit/wrist.js) finds the links by their shapes: see bracelet.js.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe } from '../../kit/geo.js';
import { densify, polyGap, roundCorners } from '../../kit/link.js';
import { checkBand } from '../../kit/knuckle.js';
import { bar, Bins, flank, LINK, onFlank, placed, screw } from './bracelet.js';
import { curve as byTable } from './size.js';
import { lifted } from './finish.js';

const { PI, sin, cos, hypot, abs, min, max } = Math, TAU = 2 * PI;

/** NOT IN DIMS, mm. */
const K = {
  seam: 0.06,                  // [R] front, between pads and plates
  gap: 0.13, barLow: 0.1,      // [R] front, between plates and bars; [E] how much lower the bars lie
  barDeep: 2.1, edgeIn: 0.12, roundIn: 0.75,   // [R] WSTA0067-8, from inside: the bars are thinner than the plates, and a plate is sharp towards the case and round towards the clasp
  deep: 3.02,                  // x padT / 3.05: from the plates' outer face to their underside [E]
  flat: 0.72,                  // [R] side: how much of its arch over the straight line between its ends a plate lacks
  shortGap: 0.5,               // [R] WSTA0067-8: in the short and the last links two plates meet over so much dark
  slant: 0.4, crease: 0.8, tip: 0.15,      // [R] front and WSTA0067-8: at the plates a pad's hollow end, the crease before its round end and that end lie so much further on than at the flank
  noseR: 1.42,                 // [R] side: the round of the end piece in the first link's hollow
  strip: [0.09, -0.04],        // [E] so much thicker than the narrowest joint are the dark strips on the round ends: beside the plates, and further out
  rim: 0.12, inner: 0.1,       // [E] the round of a pad's edges
  slots: [3, 0, 0, 0, 0, 2, -8, 0, 12, 0],
};

/** A smooth line through points, n steps to a gap (cubic, chords as the measure). */
function through(pts, n) {
  const N = pts.length, h = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), d = h.map((l, i) => [0, 1].map((c) => (pts[i + 1][c] - pts[i][c]) / l)), out = [];
  const m = pts.map((_, i) => [0, 1].map((c) => (i === 0 ? d[0][c] * 1.5 - (d[1] || d[0])[c] * 0.5 : i === N - 1 ? d[N - 2][c] * 1.5 - (d[N - 3] || d[N - 2])[c] * 0.5 : (d[i - 1][c] * h[i] + d[i][c] * h[i - 1]) / (h[i - 1] + h[i]))));
  for (let i = 0; i < N - 1; i++) for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, a = t * t, b = a * t; out.push([0, 1].map((c) => (2 * b - 3 * a + 1) * pts[i][c] + (b - 2 * a + t) * h[i] * m[i][c] + (3 * a - 2 * b) * pts[i + 1][c] + (b - a) * h[i] * m[i + 1][c])); }
  return out;
}
/** m + 1 points at even steps along a line. */
function evenly(line, m) {
  const far = [0]; line.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - line[i][0], p[1] - line[i][1])));
  let i = 1; return Array.from({ length: m + 1 }, (_, k) => { const s = far[far.length - 1] * k / m; while (i < far.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / (far[i] - far[i - 1] || 1); return [0, 1].map((c) => line[i - 1][c] + (line[i][c] - line[i - 1][c]) * t); });
}
/** A line read off a picture made smooth: even steps, then each point drawn towards its neighbours; the ends stay. */
const smoothed = (pts, m, passes) => { let l = evenly(through(pts, 6), m); for (let q = 0; q < passes; q++) l = l.map((p, i) => (i && i < m ? [0, 1].map((c) => (l[i - 1][c] + 2 * p[c] + l[i + 1][c]) / 4) : p)); return l; };

/**
 * A pad's outline, anticlockwise from the lower corner of its round end, in runs that meet in an edge: [round end, top with the hollow end, underside].
 * from: the pin in its hollow, to: the pin in its round end, both u. inside: the outline at the plates' side.
 */
function padRuns(o, kind, from, to, inside) {
  const sink = (o.sink || {})[kind] || 0, s = inside ? 1 : 0, creaseAt = o.nose.findIndex((p) => p[2]);
  const lip = o.lip.map(([u, v]) => [from + u + K.slant * s, v + sink * (1 - smooth((u - 2) / 3))]);
  const back = o.nose.slice(creaseAt + 1), topAt = through([...back].reverse(), 8), last = topAt.length - 1, lean = (topAt[last][1] - topAt[last - 4][1]) / (topAt[last][0] - topAt[last - 4][0]);
  const beyond = (u) => topAt[last][1] + lean * (u - topAt[last][0]) - 0.03 * (u - topAt[last][0]) ** 2;      // the top carried on past the crease
  let nose = o.nose.slice(0, creaseAt < 0 ? undefined : creaseAt + 1).map(([u, v]) => [u, v]), top = creaseAt < 0 ? [] : o.nose.slice(creaseAt);
  if (kind === 'short') top = top.filter((p) => p[0] > -2);
  if (s && creaseAt >= 0) { const c = o.nose[creaseAt], u1 = c[0] + K.crease, n = nose.length - 1; nose = nose.map(([u, v], i) => (i === n ? [u1, beyond(u1)] : [u + K.tip * smooth((v + 0.6) / 0.8), v])).filter(([u, v], i) => i === n || v < 0.72 || u > u1 + 0.5); top = [[u1, beyond(u1)], [c[0], beyond(c[0])], ...top.slice(1)]; }
  else if (s) nose = nose.map(([u, v]) => [u + K.tip * smooth((u + 2) / 2.5), v]);
  const put = (l) => l.map(([u, v]) => [to + u, v]);
  const runs = creaseAt < 0 ? [smoothed([...put(nose), ...lip], 58, 5)] : [smoothed(put(nose), 22, 4), smoothed([...put(top), ...lip], 38, 4)], a = runs[runs.length - 1], p = a[a.length - 1], q = runs[0][0];
  return [...runs, Array.from({ length: 6 }, (_, i) => [p[0] + (q[0] - p[0]) * i / 5, p[1] + (q[1] - p[1]) * i / 5])];
}
/** The flat face at the joint under the wrist from its lower edge up; at(y, v): the u of a height y on the watch. It leans, so the two halves touch outside only. */
const jointFace = (o, at, low, top) => [[at(o.open + 0.14, low), low], [at(o.open + 0.02, low + 0.12), low + 0.12], [at(0.012, top - 0.045), top - 0.045], [at(0.05, top), top]];
/** The last pad: its hollow end, its top, and the flat face at y = 0 where it meets the other half's. at(y, v) gives the u of a height y on the watch. */
function lastRuns(o, from, at, inside) {
  const s = inside ? 1 : 0, lip = o.lip.map(([u, v]) => [from + u + K.slant * s, v + o.sink.last * (1 - smooth((u - 2) / 3))]), t0 = o.lastTop[0][1], end = lip[lip.length - 1], low = end[1] - 0.0466 * (at(0, -1.3) - end[0]);
  const top = [[at(0.05, t0), t0], ...o.lastTop.slice(1).map(([u, v]) => [from + u, v])];
  const face = jointFace(o, at, low, t0);
  return [face, smoothed([...top, ...lip], 46, 4), Array.from({ length: 6 }, (_, i) => [end[0] + (face[0][0] - end[0]) * i / 5, end[1] + (face[0][1] - end[1]) * i / 5])];
}
const smooth = (t) => { const c = min(1, max(0, t)); return c * c * (3 - 2 * c); };

/** Normals of a run's points, and where they are moved to when the outline is drawn in by 1: at an edge along the bisector of both faces. */
function normals(runs) {
  const n = runs.map((r) => r.map((_, i) => { const a = r[max(i - 1, 0)], b = r[min(i + 1, r.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }));
  const m = n.map((r) => r.map((v) => v.slice()));
  runs.forEach((r, q) => { const w = (q + 1) % runs.length, a = n[q][r.length - 1], b = n[w][0], x = a[0] + b[0], y = a[1] + b[1], k = 2 / (x * x + y * y); m[q][r.length - 1] = m[w][0] = [x * k, y * k]; });
  return { n, m };
}

/** A pad between the flank (outline A at x = xo) and the plates (outline B at x = xi, |xi| < |xo|): a skin over every run, both edges rounded, both sides closed. */
function pad(out, put, A, B, xo, xi, { top, grey, holes, u0 }) {
  const s = Math.sign(xo), qa = normals(A), qb = normals(B), rows = [];
  // across: at the flank up the round, over the face, and down the round at the plates
  for (const [Q, L, x, r, dir, steps] of [[qa, A, xo, K.rim, s, 3], [qb, B, xi, K.inner, -s, 1]]) {
    const list = Array.from({ length: steps + 1 }, (_, i) => PI / 2 * (dir === s ? 1 - i / steps : i / steps));
    for (const a of list) rows.push({ a, at: (q, i) => { const [m, n] = [Q.m[q][i], Q.n[q][i]], d = r * (1 - cos(a)); return { p: [x - dir * r * (1 - sin(a)), L[q][i][0] - m[0] * d, L[q][i][1] - m[1] * d], n: [dir * sin(a), n[0] * cos(a), n[1] * cos(a)] }; } });
  }
  A.forEach((run, q) => {
    const under = q === A.length - 1, far = [0]; run.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - run[i][0], p[1] - run[i][1])));
    for (let j = 0; j + 1 < rows.length; j++) {
      const face = j === 3, P = [], N = [], U = [], C = [], a = run.map((_, i) => rows[j].at(q, i)), b = run.map((_, i) => rows[j + 1].at(q, i));
      const v = (e, i) => { P.push(...e.p); N.push(...e.n); U.push((u0 + (q === 0 ? 0 : 20 * q) + far[i]) / BRUSH_TILE, e.p[0] / BRUSH_TILE); const g = grey(run[i], qa.n[q][i], q); C.push(g, g, g); };
      for (let i = 0; i + 1 < run.length; i++) for (const t of [[[a, i], [a, i + 1], [b, i + 1]], [[a, i], [b, i + 1], [b, i]]]) for (const [e, k] of s < 0 ? t : [t[0], t[2], t[1]]) v(e[k], k);
      const g = new THREE.BufferGeometry(); for (const [k, l, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, w));
      out.add(j < 3 ? 'polished' : under ? 'brushed' : face ? top : 'walls', put(g));
    }
  });
  const ring = (Q, L, r) => L.flatMap((run, q) => run.slice(0, -1).map((p, i) => [p[0] - Q.m[q][i][0] * r, p[1] - Q.m[q][i][1] * r])), round = ([u, v, r]) => Array.from({ length: 20 }, (_, i) => [u + r * cos(TAU * i / 20), v + r * sin(TAU * i / 20)]);
  out.add('polished', put(flank(ring(qa, A, K.rim), holes.map(round), () => xo, s, 0.95, 0.07)));
  out.add('walls', put(flank(ring(qb, B, K.inner), [], () => xi, -s, 0.35)));
}

/** The highest point of the pads of every link, and through them the outer face of the plates: [y, z] from the end piece at 12 to the one at 6. */
export function outerFace(B) {
  const o = B.spec, tops = B.links.slice(0, B.n).map((f) => {
    const from = -f.len / 2, runs = f.kind === 'last' ? [through(o.lastTop.map(([u, v]) => [from + u, v]), 4)] : padRuns(o, f.kind, from, f.len / 2, false).slice(0, -1);
    return runs.flat().filter((p) => p[1] > 0.8).map(([u, v]) => [f.P[0] + u * f.T[0] + v * f.N[0], f.P[1] + u * f.T[1] + v * f.N[1], v]);
  });
  let rest = tops.map((l) => l.reduce((m, q) => (q[2] > m[2] ? q : m))), face;
  for (let turn = 0; turn < 8; turn++) {
    const half = [...o.endTop, ...rest]; face = through([...half, ...half.map(([y, z]) => [-y, z]).reverse()], 14);
    const over = (p) => { let d = Infinity, k = 1; face.forEach((q, i) => { const l = hypot(p[0] - q[0], p[1] - q[1]); if (i && l < d) { d = l; k = i; } }); const a = face[k - 1], b = face[min(k + 1, face.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return ((p[1] - face[k][1]) * (b[0] - a[0]) - (p[0] - face[k][0]) * (b[1] - a[1])) / l; };
    rest = tops.map((l, i) => { const best = l.map((p) => [over(p), p]).reduce((m, q) => (q[0] > m[0] + 1e-3 ? q : m)); return best[0] > 0.004 ? best[1] : rest[i]; });
  }
  return face;
}

/** Every piece's outline in the frame it is drawn in: the pads, and { f, prof } of the plates, the bars and the two half plates at the joint. */
export function shapes(B) {
  const o = B.spec, face = outerFace(B), far = [0]; face.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - face[i][0], p[1] - face[i][1])));
  const deep = K.deep * o.padT / 3.05, links = B.links.slice(0, B.n);
  // the curve's direction at its points; between them it turns evenly, or two ends that face each other would lean differently
  const lean = face.map((_, i) => { const a = face[max(i - 1, 0)], b = face[min(i + 1, face.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const at = (s) => { let i = 1; while (i < far.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / (far[i] - far[i - 1]), a = face[i - 1], b = face[i], m = [0, 1].map((c) => lean[i - 1][c] + (lean[i][c] - lean[i - 1][c]) * t), l = hypot(...m); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], t: [m[0] / l, m[1] / l] }; };
  // how far along the face a place u (from the pin in the hollow) of link i lies
  const along = (i, u) => { const f = links[i]; for (let k = 1; k < face.length; k++) { const q = (p) => (p[0] - f.P[0]) * f.T[0] + (p[1] - f.P[1]) * f.T[1] + f.len / 2 - u, a = q(face[k - 1]), b = q(face[k]); if (a <= 0 && b > 0 && hypot(face[k][0] - f.P[0], face[k][1] - f.P[1]) < 14) return far[k - 1] + (far[k] - far[k - 1]) * a / (a - b); } throw new Error(`no place ${u} on link ${i}`); };
  /** A piece of the middle row between two places on the face: flat underneath, its corners rounded. */
  const slab = (s0, s1, low, rOut, rIn, n, { flat = 0, cut = null, under = deep } = {}) => {
    const [in0, in1] = Array.isArray(rIn) ? rIn : [rIn, rIn];
    const m = at((s0 + s1) / 2), l = hypot(...m.t), T = [m.t[0] / l, m.t[1] / l], th = Math.atan2(T[1], T[0]), f = { P: m.p, T, N: [-T[1], T[0]], th };
    const seen = (p, d = 0, t = [0, 0]) => { const y = p[0] + t[1] * d - f.P[0], z = p[1] - t[0] * d - f.P[1]; return [y * T[0] + z * T[1], y * f.N[0] + z * f.N[1]]; };
    const e0 = at(s0), e1 = at(s1), a = seen(e0.p, low, e0.t), b = seen(e1.p, low, e1.t), line = (u) => a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]);
    const top = Array.from({ length: n + 1 }, (_, i) => { const q = at((cut ? s1 : s1 - rOut * 1.3) + (s0 - s1 + rOut * (cut ? 1.3 : 2.6)) * i / n), [u, v] = seen(q.p, low, q.t); return [u, v - flat * max(0, v - line(u))]; });
    const base = [seen(e0.p, under, e0.t), seen(e1.p, under, e1.t)], right = cut ? cut(f, base[1][1], b[1]) : [[...base[1], in1, 5], [...b, rOut, 5]];
    const c = [[...base[0], in0, 4], ...right, ...(cut ? top.slice(1) : top), [...a, rOut, 5]];
    return { f, prof: densify(roundCorners(c), 99, 0.06, 0.62) };
  };
  const pads = links.map((f) => (f.kind === 'last'
    ? [false, true].map((q) => lastRuns(o, -f.len / 2, (y, v) => (y - f.P[0] - v * f.N[0]) / f.T[0], q))
    : [false, true].map((q) => padRuns(o, f.kind, -f.len / 2, f.len / 2, q))));
  const plates = [], bars = [], ends = [];
  for (let j = 0; j + 1 < B.n; j++) plates.push(slab(along(j, links[j].kind === 'short' ? o.bar[0] - K.gap + K.shortGap : o.bar[1] + K.gap), along(j + 1, o.bar[0] - K.gap), 0, 0.42, [K.edgeIn, K.roundIn], 14, { flat: K.flat }));
  links.forEach((f, i) => { if (f.kind === 'whole') bars.push(slab(along(i, o.bar[0]), along(i, o.bar[1]), K.barLow, 0.16, 0.35, 4, { under: K.barDeep * o.padT / 3.05 })); });
  // the half plate at the joint, up to the flat faces
  ends.push(slab(along(B.n - 1, o.bar[0] - K.gap + K.shortGap), far[far.length - 1] / 2, 0, 0.42, K.edgeIn, 10, { cut: (f, base, top) => jointFace(o, (y, v) => (y - f.P[0] - v * f.N[0]) / f.T[0], base, top) }));
  return { face, at, along, far, pads, plates, bars, ends, slab };
}

/** checkBand of the kit on the middle row, against the smooth line under its face. The maker's pads dip at their joints by more than the kit
 *  allows a row (0.14 of the thickness), so of them it is only asked that their highest points lie level with the plates. */
export function checks(B, S) {
  const o = B.spec, set = (f, poly) => poly.map(([u, v]) => [f.P[0] + u * f.T[0] + v * f.N[0], f.P[1] + u * f.T[1] + v * f.N[1]]), links = B.links.slice(0, B.n);
  const pads = links.map((f, i) => set(f, S.pads[i][0].flatMap((r) => r.slice(0, -1)))), plates = S.plates.map((q) => set(q.f, q.prof)), bars = S.bars.map((q) => set(q.f, q.prof));
  const line = []; for (let s = 0; s <= S.far[S.far.length - 1] / 2; s += 0.5) { const q = S.at(s); line.push([q.p[0] + q.t[1] * 1.9, q.p[1] - q.t[0] * 1.9]); }
  const run = line.slice(line.findIndex((p) => p[0] > B.pins[0][0] + 1)), far = run.slice(1).reduce((l, p, i) => l + hypot(p[0] - run[i][0], p[1] - run[i][1]), 0);
  const m = 4 * B.n, pins = evenly(run, m), heading = pins.slice(1).map((p, i) => { const a = Math.atan2(p[1] - pins[i][1], p[0] - pins[i][0]); return a > 0 ? a - TAU : a; }), row = [...plates, ...bars];
  const r = checkBand({ pins, heading, headHeading: -TAU - heading[m - 1], opts: { pitch: far / m } }, { outer: row, centre: row, thickness: o.padT, turn0: 0, from: 1.5, to: m - 0.6 }), failures = [...r.failures];
  const above = (p) => { let d = Infinity, h = 0; for (let i = 0; i < S.face.length; i++) { const l = hypot(p[0] - S.face[i][0], p[1] - S.face[i][1]); if (l < d) { d = l; const q = S.at(S.far[i]); h = (p[0] - q.p[0]) * -q.t[1] + (p[1] - q.p[1]) * q.t[0]; } } return h / o.padT; };
  const level = pads.map((p) => max(...p.map(above))), gaps = { pads: min(...pads.slice(1).map((p, i) => polyGap(pads[i], p))), middle: min(...bars.map((p, i) => Math.min(polyGap(p, plates[i]), i ? polyGap(p, plates[i - 1]) : 9))) };
  if (max(...level.map(abs)) > 0.04) failures.push(`a pad's highest point lies ${max(...level.map(abs)).toFixed(3)} of the thickness off the plates' face`);
  for (const [k, g] of Object.entries(gaps)) if (g < 0.06) failures.push(`${k}: only ${g.toFixed(2)} mm between neighbours`);
  return { ripple: r.ripple.worst, step: r.step, level: [min(...level), max(...level)], gaps, failures };
}

/** The end piece's outlines at 12, in the watch's own (y, z): a tongue as wide as the plates up to the first bar, and on both sides of it a shoulder that fills the
 *  room between the brancards and ends in the round on which the first link turns. */
export function endShapes(D, B, S) {
  const o = B.spec, [py, pz] = B.pins[0], f = B.links[0], foot = byTable(D.panelBottom)(o.endY0);
  const s1 = S.along(0, o.bar[0] - K.gap), top = []; for (let s = 0; s < s1 - 0.5; s += 0.4) top.push(S.at(s).p);
  const under = (u, v) => [f.P[0] + (u - f.len / 2) * f.T[0] + v * f.N[0], f.P[1] + (u - f.len / 2) * f.T[1] + v * f.N[1]], e = S.at(s1), low = o.lip[o.lip.length - 1], tip = under(o.bar[0] - K.gap, low[1] - 0.1), knee = [py - 0.3, pz - 1.6];
  const tongue = densify(roundCorners([[o.endY0, foot], [...knee, 0.5, 3], [...tip, 0.3, 4], [...e.p, 0.42, 5], ...top.slice().reverse()]), 99, 0.06, 0.62);
  // the shoulder follows the tongue until its round begins
  const round = []; for (let a = 38; a > -112; a -= 10) round.push([py + K.noseR * cos(a * PI / 180), pz + K.noseR * sin(a * PI / 180)]);
  const keep = top.filter((p) => hypot(p[0] - py, p[1] - pz) > K.noseR + 0.75 && p[0] < py + 0.9), bend = through([keep[keep.length - 2], keep[keep.length - 1], round[0], round[1]], 6).slice(6, 13);
  const shoulder = densify(roundCorners([[o.endY0, foot + 0.004], ...round.slice().reverse(), ...bend.slice().reverse(), ...keep.slice(0, -1).reverse()].map(([y, z], i) => (i ? [y - 0.002, z - 0.004] : [y, z]))), 99, 0.06, 0.62);
  return { tongue, shoulder };
}
function endPiece(out, D, B, S) {
  const X = B.spec.plateW / 2, W = D.innerX - 0.03, same = (g) => g, { tongue, shoulder } = endShapes(D, B, S);
  const shade = (u, v) => (v < -0.5 ? 0.9 : 1 - 0.55 * max(0, u) ** 3), cut = { r: 0, n: 1, grey: 1 }, rim = { r: 0.07, n: 1, grey: 0.7 };
  bar(out, same, tongue, -X, X, cut, cut, { top: 'brushed', wall: 'brushed', nTop: 1, shade });
  for (const s of [1, -1]) bar(out, same, shoulder, s > 0 ? X - 0.2 : -W, s > 0 ? W : 0.2 - X, s > 0 ? cut : rim, s > 0 ? rim : cut, { top: 'brushed', wall: 'brushed', nTop: 1, shade });
}

export default (size) => ({
  buildBracelet({ metal, model, report }) {
    const D = size.of(model), B = size.bracelet(model), o = B.spec, F = metal(model), S = shapes(B), group = new THREE.Group(); group.name = 'bracelet';
    const check = checks(B, S); if (report) { report.bracelet = { ...B.summary, band: check }; for (const t of [...B.failures, ...check.failures]) report.warnings.push(`bracelet: ${t}`); }
    const X = o.plateW / 2, Xi = X + K.seam, W = o.width / 2, half = new Bins(), padTop = o.pads === 'polished' ? 'polished' : 'brushed';
    const ends = (u) => 1 - 0.7 * u ** 4, seam = { r: 0.1, n: 2, grey: 0.55 }, closed = { r: 0.02, n: 1, grey: 0.9 }, cut = { r: 0, n: 1, grey: 1 };
    B.links.slice(0, B.n).forEach((f, i) => {
      const put = placed(f), from = -f.len / 2, to = f.len / 2, sc = i === 0 ? o.firstScrew : o.screw, screws = o.screws.includes(i) ? [[from + sc[0], sc[1], LINK.ringR]] : [], last = f.kind === 'last', hole = [from + o.hole[0], o.hole[1], LINK.holeR];
      // the light in the joints: a round end in the hollow of the next, and the hollow itself
      const grey = ([u, v], n, q) => (last && q === 0 ? 0.25 : last && u > to - 0.3 ? 1 : 1 - 0.75 * smooth((1.15 - v) / 0.9) * smooth((abs(n[0]) - 0.35) / 0.4));
      for (const s of [1, -1]) pad(half, put, S.pads[i][0], S.pads[i][1], s * W, s * Xi, { top: padTop, grey, u0: i * 3.7 + s, holes: [...(s > 0 ? screws : []), ...(last ? [hole] : [])] });
      for (const [u, v] of screws) screw(half, put, LINK, 1, W, u, v, K.slots[i]);
      if (last) for (const s of [1, -1]) {
        const on = (g) => put(onFlank(g, s, W, hole[0], hole[1])), r = LINK.pinR, wall = lathe([[[hole[2], 0], [hole[2], -0.36]]], { segs: 20 }), n = wall.attributes.normal, p = wall.attributes.position; for (let k = 0; k < n.count; k++) n.setXYZ(k, -p.getX(k) / hole[2], -p.getY(k) / hole[2], 0);
        half.add('dark', on(wall)); half.add('dark', on(new THREE.CircleGeometry(hole[2], 20).translate(0, 0, -0.35))); half.add('soft', on(lathe([[[r, -0.5], [r, -0.12]], [[r, -0.12], [r - 0.06, -0.07], [r * 0.5, -0.05], [0, -0.04]]], { segs: 20 })));
      }
    });
    const mid = (q, top, i) => bar(half, placed(q.f), q.prof, -X, X, seam, seam, { crown: 0.02, top, wall: 'walls', shade: ends, u0: i * 5.1 + 2 });
    S.plates.forEach((q, i) => mid(q, 'brushed', i)); S.bars.forEach((q, i) => mid(q, 'polished', i)); S.ends.forEach((q) => bar(half, placed(q.f), q.prof, -Xi - 0.02, Xi + 0.02, closed, closed, { top: 'brushed', wall: 'walls', shade: ends, u0: 17.3 }));      // [R] WSTA0105-6: one piece with the pads beside them
    // a dark core in every plate, bar and tongue that reaches the pads on both sides: it closes the slits beside the bars and the seams beside the pads.
    // Those of the plates are cut once more: of one kind with the bars', they would halve the pitch the wrist view finds.
    const core = (s0, s1, cuts) => { const a = S.slab(s0, s1, 1.0, 0.1, 0.1, 2), g = new THREE.BoxGeometry(2 * Xi + 0.1, s1 - s0, 0.5, cuts); g.translate(0, 0, -1.35); half.add('dark', placed(a.f)(g)); };
    B.links.slice(0, B.n).forEach((f, i) => {
      const at = (u) => S.along(i, u), g = K.gap, whole = f.kind === 'whole';
      core(at(o.bar[0] - g - 0.25), at(whole ? o.bar[1] + g + 0.25 : o.bar[0] - g + K.shortGap + 0.25), 1);
      core(i ? S.along(i - 1, (B.links[i - 1].kind === 'whole' ? o.bar[1] + g : o.bar[0] - g + K.shortGap) + 0.3) : at(1.9), at(o.bar[0] - g - 0.3), 2);
    });
    // dark in the pads' joints, or one would see through from straight on: a strip on each round end that nearly fills the hollow it lies in
    const strip = (put, round) => {
      const n = round.length, off = (d) => round.map((p, i) => { const a = round[max(i - 1, 0)], b = round[min(i + 1, n - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
      // the pads' ends slant, so their joint is wider beside the plates: two steps
      const step = (X + W) / 2; for (const [thick, x0, x1, from] of [[K.strip[0], X - 0.1, step, 0.03], [K.strip[1], step - 0.05, W - 0.4, 0.06]]) { const prof = [...off(check.gaps.pads + thick), ...off(from).reverse()]; for (const s of [1, -1]) bar(half, put, prof, s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, cut, cut, { top: 'dark', under: 'dark', wall: 'dark', nTop: 1 }); }
    };
    B.links.slice(0, B.n - 1).forEach((f, i) => { const to = f.len / 2; strip(placed(f), S.pads[i][0][0].filter(([u, v]) => u > to + 0.25 && v > -0.7 && v < 0.55)); });
    { const [y, z] = B.pins[0], a0 = Math.atan2(B.links[0].T[1], B.links[0].T[0]); strip((g) => g, Array.from({ length: 11 }, (_, i) => { const a = a0 + (i / 10 - 0.5) * 1.1; return [y + K.noseR * cos(a), z + K.noseR * sin(a)]; })); }
    endPiece(half, D, B, S);
    const all = new Bins(); for (const [bin, list] of Object.entries(half.bins)) for (const g of list) { all.add(bin, g); const t = g.clone(); t.rotateZ(PI); all.add(bin, t); }
    // dark in the wedge between the two halves under the wrist, or one would see along it from the side
    const z = S.at(S.far[S.far.length - 1] / 2).p[1], e = max(0.012, o.open - 0.02), wedge = densify([[-e, z + o.padT - 0.4], [0, z + 0.2], [e, z + o.padT - 0.4]], 99, 0.05, 1.5);
    bar(all, (g) => g, wedge, 0.3 - W, W - 0.3, cut, cut, { top: 'dark', under: 'dark', wall: 'dark', nTop: 1 });
    const walls = lifted(F.polishedAO.clone(), 0.045, 0.045);      // two walls a hair apart are dark, but not black: 32 to 48 of 255 between the maker's pads [R] WSTA0106-1
    group.add(...all.meshes({ polished: F.polishedAO, walls, brushed: F.brushedAO, soft: F.soft, engraved: F.engraved, dark: F.dark }, 'links'));
    return { group, dispose() { walls.dispose(); } };
  },
});
