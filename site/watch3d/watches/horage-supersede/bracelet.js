// The bracelet: eight links a half between the end link and the clasp, on the line band.js solves. Outer bars are brushed with a real
// polished bevel along the outside, centre bars are polished and very slightly crowned, and a bright bar lies low in every joint
// between two centre bars. buildBracelet is not async and paints nothing: tools/watch3d-loopcheck.mjs runs it in node without materials.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { BAND, solveBand, profiles, checkDrape, halfWidth } from './band.js';
import { makeFinish } from './finish.js';
import { mesher, circle } from './solids.js';

export const BRACELET = BAND;   // the written figures, for the loop check

const DEG = Math.PI / 180, p = BAND.pitch, t = BAND.thick;
const BREAK = 0.08;                                   // [E] tiny polished breaks on the outer bars
const EDGE = 0.115, BOW = 2.5 * DEG;                   // [E] centre bar: rounded long edges; how far its normals lean at the sides
const SCREW = { r: 0.42, deep: 0.42, pin: 0.31, sunk: 0.2, slot: 0.09 };   // hole [R] clasp.png, the rest [E]
const JOINT = { floor: 0.55, bar: 0.13, top: 1.17 };  // [E] heights over the middle of the band: the step low in the joint, and the bright bar on it
const STEP = 2;                                       // no straight run along the band is longer than this, so the wrist view can bend it

/** A piece at P ([y, z]) with its length along `turn`, on the 12 o'clock half or, turned half round, the 6. In its own axes: x across, y along, z out. */
export function placer(P, turn, half) {
  return new THREE.Matrix4().makeRotationZ(half * Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, P[0], P[1])).multiply(new THREE.Matrix4().makeRotationX(turn));
}

/** A bar's side view in its own axes: a ring of points { a, h, c (light left), n (outward), kind of the run to the next point }. */
function ringOf(b, bevel) {
  const c = Math.cos(b.turn), s = Math.sin(b.turn), own = ([y, z]) => { const u = y - b.mid[0], v = z - b.mid[1]; return [u * c + v * s, v * c - u * s]; };
  const q = b.poly.map(own), top = b.top.map(own), n = 9, i1 = q.length - 3 * n;   // corner arcs of 9 points: head top, clasp top, clasp foot, head foot
  const topAt = (a) => { let i = 1; while (i < top.length - 1 && top[i][0] < a) i++; const [A, B] = [top[i - 1], top[i]]; return A[1] + (B[1] - A[1]) * (a - A[0]) / (B[0] - A[0]); };
  const out = [], light = (h) => 0.1 + 0.42 * Math.max(0, Math.min(1, (h - 0.7) / 0.7));
  const add = (pt, kind, shade) => out.push({ a: pt[0], h: pt[1], kind, c: shade });
  const run = (A, B, kind, shade, cuts) => cuts.forEach(k => add([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k], kind, shade(A[1] + (B[1] - A[1]) * k)));
  const foot = (pt) => { const e = Math.min(pt[0] - top[0][0], top[top.length - 1][0] - pt[0]); return 0.3 + 0.7 * Math.min(1, Math.max(0, e) / 0.9); };
  for (let i = 0; i < q.length; i++) {
    const kind = i < 8 || (i >= i1 && i < i1 + 8) ? 'corner' : i < i1 ? 'top' : i === i1 + 8 || i === q.length - 1 ? 'end' : 'foot';
    add(q[i], kind, i < i1 + n ? 1 : foot(q[i]));
    const next = q[(i + 1) % q.length], len = Math.hypot(next[0] - q[i][0], next[1] - q[i][1]);
    if (kind === 'end') {                              // extra points: shade falls into the joint, and the bevel is mitred here
      const L = Math.abs(next[1] - q[i][1]), up = i !== q.length - 1, f = [bevel - 0.12 - BREAK, 0.7, 1.1].map(d => d / L).filter(k => k > 0.02 && k < 0.98);
      run(q[i], next, 'end', light, up ? f : f.map(k => 1 - k).reverse());
    } else if (len > STEP) { const m = Math.ceil(len / STEP); run(q[i], next, kind, () => 1, Array.from({ length: m - 1 }, (_, k) => (k + 1) / m)); }
  }
  out.forEach((o, i) => {
    const A = out[(i + out.length - 1) % out.length], B = out[(i + 1) % out.length], l = Math.hypot(B.a - A.a, B.h - A.h);
    o.n = [-(B.h - A.h) / l, (B.a - A.a) / l]; o.top = topAt(o.a);     // the ring runs clockwise: out is to the left of travel
  });
  // the ends of a straight run keep that run's own direction, or the brushed faces would look pillowed there
  return { ring: out, a0: top[0][0], a1: top[top.length - 1][0] };
}
const wrap = (r) => [...r, r[0]];
/** Runs of one kind round a closed ring: [kind, first, last]. */
function runs(ring) {
  const o = []; let i = 0;
  while (i < ring.length) { let j = i; while (j < ring.length && ring[j].kind === ring[i].kind) j++; o.push([ring[i].kind, i, j]); i = j; }
  return o;
}

/** One outer bar on the side sx (+1 or -1). w0, w1: half the band's width at its two ends. */
function outerBar(K, b, sx, w0, w1, pin, r) {
  const { ring, a0, a1 } = ringOf(b, BAND.bevel), R = wrap(ring), bev = BAND.bevel, inX = BAND.outerIn;
  const edge = (a) => w0 + (w1 - w0) * (a - a0) / (a1 - a0);           // straight along the bar, so the band's edge has no steps
  const cut = (o) => Math.max(BREAK, bev - (o.top - o.h));             // how far in from the flank the skin ends there
  const skinOut = R.map(o => [sx * (edge(o.a) - cut(o)), o.a, o.h, o.c]), skinIn = R.map(o => [sx * (inX + BREAK), o.a, o.h, o.c * 0.9]);
  const mid = (i) => R[i].n.map((v, k) => v + R[Math.min(i + 1, R.length - 1)].n[k]);
  for (const [kind, i, j] of runs(ring)) K.strip(kind === 'corner' ? 'polishedAO' : 'brushedAO', skinIn.slice(i, j + 1), skinOut.slice(i, j + 1), (m, q) => [0, ...mid(i + q)]);
  const low = (o) => [Math.min(a1 - BREAK, Math.max(a0 + BREAK, o.a - o.n[0] * BREAK)), Math.min(o.top - bev, o.h - o.n[1] * BREAK)];
  const face = R.map(o => { const [a, h] = low(o); return [sx * edge(a), a, h]; });
  K.strip('polished', skinOut.map(q => q.slice(0, 3)), face, (m, q) => { const v = mid(q), l = Math.hypot(...v) || 1; return [sx, v[0] / l, v[1] / l]; });
  const inner = R.map(o => [sx * inX, o.a - o.n[0] * BREAK, o.h - o.n[1] * BREAK, 0.3]);
  K.strip('polishedAO', skinIn.map(q => [q[0], q[1], q[2], q[3] * 0.6]), inner, (m, q) => { const v = mid(q), l = Math.hypot(...v) || 1; return [-sx, v[0] / l, v[1] / l]; });
  const clean = (l) => l.slice(0, -1).filter((q, i, all) => { const o = all[(i + all.length - 1) % all.length]; return Math.hypot(q[1] - o[1], q[2] - o[2]) > 1e-3; });
  // the flank, with its screw
  const S = SCREW, hole = circle(S.r, 20, pin[0], pin[1]), X = (a, d) => sx * (edge(a) - d);
  K.poly('brushedAO', clean(face), [sx, 0, 0], 1, [hole.map(([a, h]) => [X(a, 0), a, h])]);
  K.poly('brushedAO', clean(inner), [-sx, 0, 0], 1);
  const H = wrap(hole), side = (m) => [0, pin[0] - m[1], pin[1] - m[2]];
  K.strip('polishedAO', H.map(([a, h]) => [X(a, 0), a, h, 0.5]), H.map(([a, h]) => [X(a, S.deep), a, h, 0.08]), side);
  K.poly('shadow', hole.map(([a, h]) => [X(a, S.deep - 0.01), pin[0] + (a - pin[0]) * 1.02, pin[1] + (h - pin[1]) * 1.02]), [sx, 0, 0]);
  const cap = circle(S.pin, 16, pin[0], pin[1]), C = wrap(cap), xp = X(pin[0], S.sunk), turn = r() * Math.PI, u = [Math.cos(turn), Math.sin(turn)];
  K.poly('polishedAO', cap.map(([a, h]) => [xp, a, h, 0.3]), [sx, 0, 0]);
  K.strip('polishedAO', C.map(([a, h]) => [xp, a, h, 0.3]), C.map(([a, h]) => [X(pin[0], S.deep), a, h, 0.1]), (m) => side(m).map(v => -v));
  const l = S.pin * 0.93, w = S.slot / 2;
  K.poly('shadow', [[l, w], [-l, w], [-l, -w], [l, -w]].map(([i, j]) => [xp + sx * 0.02, pin[0] + u[0] * i - u[1] * j, pin[1] + u[1] * i + u[0] * j]), [sx, 0, 0]);
}

/** One centre bar: polished all round but for its underside. face: the name its top goes by. */
function centreBar(K, b, face) {
  const { ring } = ringOf(b, 0.4), R = wrap(ring), W = BAND.centreHalf, flatX = W - EDGE, nx = 6;
  for (const [kind, i, j] of runs(ring)) {
    if (kind === 'foot') { K.strip('brushedAO', R.slice(i, j + 1).map(o => [-flatX, o.a, o.h, o.c]), R.slice(i, j + 1).map(o => [flatX, o.a, o.h, o.c]), (m, q) => [0, ...R[i + q].n]); continue; }
    for (let q = i; q < j; q++) for (let k = 0; k < nx; k++) {
      const xs = [k, k + 1].map(v => -flatX + 2 * flatX * v / nx), A = R[q], B = R[q + 1];
      // an end face is flat; the top and its corners turn smoothly
      const e = kind === 'end' ? [-(B.h - A.h), B.a - A.a] : null, nor = (o, x) => { const v = e || o.n, s = kind === 'end' ? 0 : Math.sin(BOW) * x / flatX; return [s, v[0], v[1]]; };
      K.face(kind === 'top' ? face : 'polishedAO', [[xs[0], A.a, A.h, A.c], [xs[1], A.a, A.h, A.c], [xs[1], B.a, B.h, B.c], [xs[0], B.a, B.h, B.c]], [nor(A, xs[0]), nor(A, xs[1]), nor(B, xs[1]), nor(B, xs[0])]);
    }
  }
  const at = (o, f) => { const d = EDGE * (1 - Math.cos(f)); return [flatX + EDGE * Math.sin(f), o.a - o.n[0] * d, o.h - o.n[1] * d]; }, F = [0, 30, 60, 90].map(v => v * DEG);
  for (const sx of [1, -1]) {
    for (let q = 0; q < ring.length; q++) for (let k = 0; k < 3; k++) {
      const c = [[R[q], F[k]], [R[q], F[k + 1]], [R[q + 1], F[k + 1]], [R[q + 1], F[k]]];
      K.face('polishedAO', c.map(([o, f]) => { const v = at(o, f); return [sx * v[0], v[1], v[2], o.c * (1 - 0.35 * Math.sin(f))]; }), c.map(([o, f]) => [sx * Math.sin(f), o.n[0] * Math.cos(f), o.n[1] * Math.cos(f)]));
    }
    K.poly('brushedAO', ring.map(o => { const v = at(o, F[3]); return [sx * W, v[1], v[2], 0.3]; }), [sx, 0, 0], 1);
  }
}

/** What shows between two centre bars: a step low in the joint and a bright round bar on it. It runs in under both bars, so no daylight comes through. */
function jointBar(K) {
  const J = JOINT, w = 0.62, foot = -0.85, W = BAND.centreHalf - 0.04, y0 = J.top - J.bar;
  const ring = [[-w, foot, 0.08], [-w, J.floor, 0.1], [-J.bar, J.floor, 0.1]];
  for (let i = 0; i <= 10; i++) { const f = Math.PI * (1 - i / 10); ring.push([J.bar * Math.cos(f), y0 + J.bar * Math.sin(f), 0.3 + 0.7 * Math.sin(f)]); }
  ring.push([J.bar, J.floor, 0.1], [w, J.floor, 0.1], [w, foot, 0.08]);
  const R = wrap(ring);
  K.strip('polishedAO', R.map(([a, h, c]) => [-W, a, h, c]), R.map(([a, h, c]) => [W, a, h, c]), (m, i) => [0, -(R[i + 1][1] - R[i][1]), R[i + 1][0] - R[i][0]]);
  for (const sx of [1, -1]) K.poly('polishedAO', ring.map(([a, h]) => [sx * W, a, h, 0.2]), [sx, 0, 0]);
}

/** A dark filler: a box x0..x1, along a line of stations [y, z, turn], h0..h1 out of the band's middle. */
function filler(K, x0, x1, stations, h0, h1) {
  const at = (h) => stations.map(([y, z, a]) => [y - h * Math.sin(a), z + h * Math.cos(a)]), lo = at(h0), hi = at(h1), up = (i) => { const a = stations[i][2]; return [0, -Math.sin(a), Math.cos(a)]; };
  const line = (x, l) => l.map(q => [x, q[0], q[1]]);
  K.strip('shadow', line(x0, hi), line(x1, hi), (m, i) => up(i)); K.strip('shadow', line(x0, lo), line(x1, lo), (m, i) => up(i).map(v => -v));
  for (const [x, s] of [[x0, -1], [x1, 1]]) K.strip('shadow', line(x, lo), line(x, hi), [s * Math.sign(x1 - x0), 0, 0]);
  for (const [i, s] of [[0, -1], [stations.length - 1, 1]]) { const a = stations[i][2]; K.poly('shadow', [[x0, ...lo[i]], [x1, ...lo[i]], [x1, ...hi[i]], [x0, ...hi[i]]], [0, s * Math.cos(a), s * Math.sin(a)]); }
}

/** B: the band's figures (band.js); face: the name of the centre bars' tops, for a watch whose links come in two finishes. */
export function buildBracelet({ M, F, report = {}, B = BAND, face = 'polishedAO' }) {
  const group = new THREE.Group(); group.name = 'bracelet';
  if (!F) F = M && M.polished ? makeFinish(M) : {};    // the loop check has no materials at all: the shapes are built all the same
  let L, P;
  try { L = solveBand(); P = profiles(L, B); } catch (e) { report.bracelet = { failures: [e.message] }; (report.warnings = report.warnings || []).push(`bracelet: ${e.message}`); return { group }; }
  const N = BAND.links, check = checkDrape(L, P), turns = L.turns.map(v => Math.abs(v) / DEG), a = B.seamO / p, g = B.gapO / p / 2;
  // index.js has already put the drape's failures among the warnings; here they are only listed, for the loop check.
  report.bracelet = {
    ...check.summary, failures: check.failures, pin0: L.pins[0], seam: [2 * L.centreY, 0], pins: 2 * L.pins.length, maxTurnDeg: Math.max(...turns),
    widthAtLug: 2 * halfWidth(0), widthAtClasp: 2 * halfWidth(N * p), outerBars: 4 * N, centreBars: 2 * N, joints: 2 * N, screws: 4 * N,
  };

  const K = mesher(), r = rng(3950), jitter = () => [r(), r()];
  for (const half of [0, 1]) {
    P.outer.forEach((b, k) => {
      const place = placer(b.mid, b.turn, half), c = Math.cos(b.turn), s = Math.sin(b.turn), u = L.pins[k][0] - b.mid[0], v = L.pins[k][1] - b.mid[1], pin = [u * c + v * s, v * c - u * s];
      const w0 = halfWidth((k + g) * p), w1 = halfWidth((k + 1 - g) * p);
      for (const sx of [1, -1]) { K.set(place, jitter()); outerBar(K, b, sx, w0, w1, pin, r); }
    });
    for (let k = 1; k <= N; k++) {
      const b = P.centre[k], j = P.line(k - 0.5 - a);
      K.set(placer(b.mid, b.turn, half), jitter()); centreBar(K, b, face);
      K.set(placer(j.P, j.a, half)); jointBar(K);
    }
    // Dark inside the steel behind the hairlines: along both sides of the centre row, and across every joint of the outer rows.
    K.set(placer([0, 0], 0, half));
    const st = (u) => { const q = P.line(u); return [...q.P, q.a]; };
    for (let k = 0; k <= N; k++) for (const sx of [1, -1]) {
      if (k < N) filler(K, sx * (BAND.centreHalf - 0.2), sx * (BAND.outerIn + 0.2), [0.02, 0.27, 0.5, 0.73, 0.98].map(q => st(k - a + q)), -0.75, 0.8);
      if (k) filler(K, sx * (BAND.outerIn + 0.35), sx * (halfWidth(k * p) - 0.5), [-0.06, 0.06].map(q => st(k - a + q)), -0.4, 0.95);
    }
  }
  for (const [name, geo] of Object.entries(K.geometries())) { const m = new THREE.Mesh(geo, F[name]); m.name = `bracelet ${name}`; group.add(m); }
  return { group };
}
