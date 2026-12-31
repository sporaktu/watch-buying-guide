// The folding clasp, closed: a long curved cover with the H of twelve sunk blocks and a pusher in each side, and inside it the slide
// of the micro-adjustment and two blades, the wide one cut with HORAGE lying in the window of the frame blade.
// Everything is drawn flat (x across, a along the band from 6 towards 12, h out of the wrist over the band's middle line), cut into
// short lengths and then bent onto the arc band.js gives. The pushers and the H are at the 6 o'clock end: Worn & Wound 6 and
// A Blog to Watch's back view, told by the crown.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, rounded } from './band.js';
import { makeFinish } from './finish.js';
import { mesher, circle } from './solids.js';
import { emblem, wordmark } from './logo.js';

const R = BAND.coverR, HALF = BAND.coverHalf, TOP = BAND.thick / 2 + 0.12;   // the cover's outside: the band's outer line, 0.12 proud so no two faces share a plane
const UNDER = TOP - BAND.coverT, IN = TOP - BAND.claspT;                     // underside of its top wall; innermost face of the blades
const COVER = { a0: -20.95, a1: 17.8, tab: 1.3, tabW: 5.2, tabFoot: 6.3, bevel: 0.35, rim: 0.1 };   // [R] ab9.png: a tab over the links at the pushers' end, straight at the other
const WALL = { t: 1.3, foot: TOP - 4.0, r: 0.9 };                            // [R] Worn & Wound 6: the sides are 3.9 to 4.1 tall, the blades stand further in; thickness [E]
const PUSH = { mid: -12, half: 4.1, h0: -1.35, h1: 0.8, out: 0.35, gap: 0.14 };   // [R] length and place, height off Worn & Wound 6
const EMB = { cap: 6.7, at: -12.5, block: 0.81, deep: 0.14 };                // [R] ab9.png: blocks 1.0 at a pitch of 1.36
const WORD = { cap: 3.3, at: -2.2, deep: 0.1 };                              // [R] A Blog to Watch 15: 19 long on a blade about 10 wide
const FRAME = { a0: -19.4, a1: 12.5, half: 7.7, win: 5.1, w0: -14, t: 0.75 };   // [E] sizes, shape [R] clasp.png
const BLADE = { a0: -16.2, a1: 12.4, half: 4.85, h0: IN + 0.8, t: 0.75 };       // [E]
const LEN = 1.5;                                                             // longest run along the band after cutting

const wrap = (r) => [...r, r[0]];
const ccw = (p) => (p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? p : p.slice().reverse());
const box = (x0, a0, x1, a1, r = 0, n = 4) => ccw(rounded([[x0, a0, r], [x1, a0, r], [x1, a1, r], [x0, a1, r]], n));
const inset = (o, d) => {
  const n = o.length, by = (i) => (typeof d === 'function' ? d(o[i], i) : d);
  return o.map((b, i) => {
    const a = o[(i + n - 1) % n], c = o[(i + 1) % n], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const u = [(b[1] - a[1]) / la, -(b[0] - a[0]) / la], v = [(c[1] - b[1]) / lc, -(c[0] - b[0]) / lc], k = by(i) / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
    return [b[0] - (u[0] + v[0]) * k, b[1] - (u[1] + v[1]) * k];
  });
};
// how the flat plan [x, a] of a plate lying in the band, or the side view [a, h] of one standing along it, is put in space
const LYING = (x, a, h) => [x, a, h], STANDING = (a, h, x) => [x, a, h];

/** A plate with rounded edges: an outline, its two faces at t0 and t1, `e` the rounding. holes go right through. mats: edge, face at t0, face at t1. */
function slab(K, outline, t0, t1, e, at, [edge, f0, f1], holes = []) {
  const O = at(0, 0, 0), dir = (...q) => at(...q).map((v, i) => v - O[i]);
  const lev = [[e, 0], [0.3 * e, 0.3 * e], [0, e]], L = [...lev.map(([d, s]) => [d, t0 + s]), ...lev.slice().reverse().map(([d, s]) => [d, t1 - s])];
  const loops = [[ccw(outline), 1], ...holes.map(h => [ccw(h), -1])];
  for (const [o, s] of loops) for (let k = 0; k < L.length - 1; k++) {
    const A = wrap(inset(o, L[k][0] * s)), B = wrap(inset(o, L[k + 1][0] * s)), W = wrap(o), tilt = [-2, -0.5, 0, 0.5, 2][k];
    K.strip(edge, A.map(q => at(...q, L[k][1])), B.map(q => at(...q, L[k + 1][1])), (m, i) => { const l = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]) || 1; return dir(s * (W[i + 1][1] - W[i][1]) / l, -s * (W[i + 1][0] - W[i][0]) / l, tilt); });
  }
  for (const [t, s, f] of [[t0, -1, f0], [t1, 1, f1]]) if (f) K.poly(f, inset(ccw(outline), e).map(q => at(...q, t)), dir(0, 0, s), 1, holes.map(h => inset(ccw(h), -e).map(q => at(...q, t))));
}
/** Sunk blocks in a face at h looking towards s (+1 out, -1 in): their dark walls and grey grained floors. */
function sunk(K, blocks, h, s, deep, floor = 'brushedAO') {
  for (const b of blocks) {
    const c = wrap(ccw(b)), low = h - s * deep;
    K.strip('brushedAO', c.map(([x, a]) => [x, a, h, 0.35]), c.map(([x, a]) => [x, a, low, 0.12]), (m, i) => [-(c[i + 1][1] - c[i][1]), c[i + 1][0] - c[i][0], 0]);
    K.poly(floor, b.map(([x, a]) => [x, a, low, 0.7]), [0, 0, s], 1);
  }
}
/** A round pin across the band. */
function pin(K, a, h, r, x0, x1, mat = 'satin') { slab(K, circle(r, 18, a, h), x0, x1, 0.1, STANDING, [mat, mat, mat]); }

/** Cuts every triangle at a = k * LEN and bends the flat drawing onto the clasp's arc (centre height cz). */
function bend(g, cz) {
  const names = ['position', 'normal', 'uv', 'color'], at = names.map(n => g.attributes[n]), size = at.map(a => a.itemSize), out = names.map(() => []);
  const put = (v) => v.forEach((q, i) => out[i].push(...q)), mix = (p, q, t) => p.map((v, i) => v.map((x, k) => x + (q[i][k] - x) * t));
  const clip = (poly, lim, s) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = s * (p[0][1] - lim), b = s * (q[0][1] - lim); if (a >= 0) o.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) o.push(mix(p, q, a / (a - b))); }); return o; };
  for (let i = 0; i < at[0].count; i += 3) {
    const T = [0, 1, 2].map(k => at.map((a, n) => Array.from(a.array.subarray((i + k) * size[n], (i + k + 1) * size[n])))), as = T.map(v => v[0][1]);
    for (let k = Math.floor(Math.min(...as) / LEN + 1e-6), e = Math.max(k + 1, Math.ceil(Math.max(...as) / LEN - 1e-6)); k < e; k++) {
      const q = clip(clip(T, k * LEN, 1), (k + 1) * LEN, -1);
      for (let j = 1; j < q.length - 1; j++) {
        const [A, B, C] = [q[0], q[j], q[j + 1]].map(v => v[0]), u = B.map((v, n) => v - A[n]), w = C.map((v, n) => v - A[n]);
        if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > 1e-8) { put(q[0]); put(q[j]); put(q[j + 1]); }
      }
    }
  }
  // x is turned over with the bend, so the drawing stays right-handed: lettering drawn as seen in the drawing is not mirrored
  const P = out[0], Q = out[1];
  for (let i = 0; i < P.length; i += 3) {
    const f = P[i + 1] / R, c = Math.cos(f), s = Math.sin(f), r = R + P[i + 2], [na, nh] = [Q[i + 1], Q[i + 2]], l = Math.hypot(Q[i], na, nh) || 1;
    P[i] = -P[i]; P[i + 1] = r * s; P[i + 2] = cz - r * c;
    Q[i] = -Q[i] / l; Q[i + 1] = (na * c + nh * s) / l; Q[i + 2] = (na * s - nh * c) / l;
  }
  const b = new THREE.BufferGeometry();
  names.forEach((n, i) => b.setAttribute(n, new THREE.Float32BufferAttribute(out[i], size[i])));
  return b;
}

export function buildClasp({ M, F, report = {} }) {
  const group = new THREE.Group(); group.name = 'clasp';
  if (!F) F = M && M.polished ? makeFinish(M) : {};
  const L = solveBand(), cz = L.bottomZ + R, K = mesher(), I = new THREE.Matrix4(), C = COVER, sides = [1, -1];

  // --- the cover's top ---
  K.set(I, [0.37, 0.61]);
  const xs = HALF - 0.1, y0 = C.a0, y1 = C.a1;                                 // the side walls stand 0.1 further out and carry the bevel on
  const plan = ccw(rounded([[xs, y0, 0.1], [xs, y1, 0.25], [-xs, y1, 0.25], [-xs, y0, 0.1], [-C.tabFoot, y0, 0.5], [-C.tabW, y0 - C.tab, 0.5], [C.tabW, y0 - C.tab, 0.5], [C.tabFoot, y0, 0.5]], 6));
  const depth = (q) => (Math.abs(q[0]) > xs - 0.01 ? C.bevel : C.rim), rim = inset(plan, depth), H = emblem(EMB.cap).map(b => {
    const c = b.reduce((s, q) => [s[0] + q[0] / b.length, s[1] + q[1] / b.length], [0, 0]);
    return b.map(q => [c[0] + (q[0] - c[0]) * EMB.block, c[1] + (q[1] - c[1]) * EMB.block + EMB.at]);
  });
  K.poly('brushedAO', rim.map(q => [...q, TOP]), [0, 0, 1], 1, H.map(b => b.map(q => [...q, TOP])));
  sunk(K, H, TOP, 1, EMB.deep, 'frost');      // [R] matt, so it reads paler than the brushing on most photographs
  const o = wrap(plan), side = (z) => (m, i) => { const l = Math.hypot(o[i + 1][0] - o[i][0], o[i + 1][1] - o[i][1]) || 1; return [(o[i + 1][1] - o[i][1]) / l, -(o[i + 1][0] - o[i][0]) / l, z]; };
  const lip = o.map(q => [...q, TOP - depth(q)]);
  K.strip('bright', wrap(rim).map(q => [...q, TOP]), lip, side(1));
  K.strip('brushedAO', lip, o.map(q => [...q, UNDER]), side(0));
  K.poly('brushedAO', plan.map(q => [...q, UNDER, 0.4]), [0, 0, -1], 1);

  // --- its sides, and the pushers in them ---
  for (const s of sides) {
    K.set(I, [0.2 + 0.3 * s, 0.45]);
    const wall = rounded([[y0 + 0.03, TOP - C.bevel + 0.1, 0.05], [y0 + 0.03, WALL.foot, WALL.r], [y1 - 0.03, WALL.foot, WALL.r], [y1 - 0.03, TOP - C.bevel + 0.1, 0.05]], 6);
    const [a, b] = s > 0 ? [HALF - WALL.t, HALF] : [-HALF, WALL.t - HALF];
    slab(K, wall, a, b, 0.1, STANDING, ['bright', 'brushedAO', 'brushedAO']);
    const P = PUSH, pill = (d, r) => rounded([[P.mid - P.half - d, P.h0 - d, r], [P.mid + P.half + d, P.h0 - d, r], [P.mid + P.half + d, P.h1 + d, r], [P.mid - P.half - d, P.h1 + d, r]], 6);
    K.poly('shadow', pill(P.gap, 0.62).map(([q, h]) => [s * (HALF + 0.02), q, h]), [s, 0, 0]);
    const [c, d] = s > 0 ? [HALF - 0.6, HALF + P.out] : [-HALF - P.out, 0.6 - HALF];
    slab(K, pill(0, 0.5), c, d, 0.22, STANDING, ['bright', 'bright', 'bright']);
  }

  // --- the slide: a plate in the cover, a tongue with a square window, and the end piece whose arms hold the last centre link ---
  K.set(I, [0.7, 0.1]);
  const S = ['satin', 'satin', 'satin'], w8 = BAND.widthClasp / 2 - 0.02, arm = BAND.outerIn + 0.05, end = BAND.coverArc / 2 - 0.05;
  slab(K, box(-7.6, -17.2, 7.6, 10.5, 0.6), -1.75, -1.0, 0.12, LYING, S);
  for (const s of sides) {
    slab(K, box(Math.min(s * 5.6, s * 7.9), 2, Math.max(s * 5.6, s * 7.9), 16.2, 0.3), -1.6, 0.3, 0.12, LYING, S);        // rails
    for (let i = 0; i < 6; i++) slab(K, box(Math.min(s * 4.95, s * 5.65), 13 + i * 0.5, Math.max(s * 4.95, s * 5.65), 13.25 + i * 0.5, 0), -1.35, -0.4, 0.04, LYING, S);   // their teeth
  }
  slab(K, box(-4.7, 4, 4.7, 16.9, 0.5), -1.9, -1.0, 0.15, LYING, S, [box(-1.5, 13.4, 1.5, 15.9, 0.45)]);
  K.poly('shadow', box(-4.6, 12.8, 4.6, 16.8).map(q => [...q, -0.4]), [0, 0, -1]);
  slab(K, box(-w8, 16.6, w8, 18.2, 0.15), -1.35, 0.42, 0.12, LYING, S);
  for (const s of sides) {
    const x = [s * arm, s * w8].sort((p, q) => p - q);
    slab(K, box(x[0], 17.85, x[1], end, 0.1), -1.42, BAND.thick / 2 - 0.02, 0.14, LYING, ['bright', 'brushedAO', 'brushedAO']);
  }

  // --- the blades, folded: the frame nearest the wrist, the wide one lying in its window ---
  const fr = FRAME, bl = BLADE, holes = [box(-fr.win, fr.w0, fr.win, fr.a1 - 0.9, 0.8), ...sides.map(s => circle(0.55, 16, s * 6.4, -9.5))];
  K.set(I, [0.15, 0.83]);
  slab(K, box(-fr.half, fr.a0, fr.half, fr.a1, 0.7, 6), IN, IN + fr.t, 0.18, LYING, S, holes);
  for (const s of sides) K.poly('shadow', circle(0.75, 16, s * 6.4, -9.5).map(q => [...q, -1.8]), [0, 0, -1]);   // dark behind the frame's two holes
  K.set(I, [0.52, 0.28]);
  for (const s of sides) K.poly('shadow', box(Math.min(s * 4.6, s * 5.4), fr.w0 - 0.3, Math.max(s * 4.6, s * 5.4), fr.a1 - 0.6).map(q => [...q, IN + 1.05]), [0, 0, -1]);   // dark in the slit between the two blades
  const word = wordmark(WORD.cap).map(b => b.map(([x, y]) => [y, x + WORD.at]));   // reads from the pushers towards 12, seen from the wrist
  const body = ccw(rounded([[-bl.half, bl.a0, 0.5], [-1.7, bl.a0, 0.2], [-1.7, bl.a0 + 2.4, 0.4], [1.7, bl.a0 + 2.4, 0.4], [1.7, bl.a0, 0.2], [bl.half, bl.a0, 0.5], [bl.half, bl.a1, 0.2], [-bl.half, bl.a1, 0.2]], 5));
  slab(K, body, bl.h0, bl.h0 + bl.t, 0.15, LYING, ['satin', null, 'satin']);
  K.poly('brushedAO', inset(body, 0.15).map(q => [...q, bl.h0]), [0, 0, -1], 1, word.map(b => b.map(q => [...q, bl.h0])));
  sunk(K, word, bl.h0, -1, WORD.deep);
  pin(K, fr.a1, IN + 0.62, 0.6, -fr.half, fr.half);                                // the hinge between them
  pin(K, bl.a0 + 0.5, bl.h0 + 0.5, 0.48, -bl.half - 0.5, bl.half + 0.5);           // the wide blade's hinge in the cover
  slab(K, box(-4.9, fr.a0 + 0.2, 4.9, fr.a0 + 2.0, 0.2), IN + 0.5, -1.35, 0.1, LYING, S);   // the frame blade's foot under the last centre link
  pin(K, fr.a0 + 0.75, IN + 0.75, 0.7, -fr.half, fr.half);

  let lo = Infinity, hi = -Infinity;
  for (const [name, g] of Object.entries(K.geometries())) {
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getZ(i)); hi = Math.max(hi, p.getZ(i)); }
    const m = new THREE.Mesh(bend(g, cz), F[name]); m.name = `clasp ${name}`; group.add(m);
  }
  if (Math.abs(hi - lo - BAND.claspT) > 0.05) (report.warnings = report.warnings || []).push(`clasp: ${(hi - lo).toFixed(2)} thick, should be ${BAND.claspT}`);
  report.clasp = { thick: +(hi - lo).toFixed(2), bottomZ: +(cz - R - hi).toFixed(2), blocks: H.length };
  return { group };
}
