// The strap's folding clasp, closed: a buckle frame with the maker's name and a tongue, turning on the big push-buttons; the small pair beside
// them; the holder all of it sits on; and the two curved blades along the wrist, a hinge at each end.
// Places along the strap are strapband.js's (CLASP); h is the height off the strap's inside, away from the wrist, so the clasp's is negative.
// [R] work/clasp4.png (049628WW00_back_105, 049628WW00_side_104, 049430WW00_side_105) and work/side-rub.png; [E] estimate. No picture shows it
// open: what the closed blades hide is [E].
import * as THREE from '../../vendor/three.module.js';
import { solveStrap, CLASP } from './strapband.js';
import { BANDS } from './models.js';
import { curve } from './dims.js';
import { mesher, surf, barrel, plain } from './bracelet-shapes.js';
import { engraveWord } from './word.js';

const EYE = { h: -3.6, r: 3.1 }, ARM = 1.9;                                  // [R] the frame's ring round the big button; how thick the arms are
const BAR = { long: 5.4, h0: 0.35, t: 1.9, ledge: 1.15, step: 0.32 };        // [R] the cross bar: along the band, over the strap, its thickness, the lower ledge along its far edge
const BIG = { r: 1.95, out: 1.7 }, SMALL = { h: -2.7, r: 1.25, collar: 2.0, out: 1.5 };   // [R]
const TONGUE = { h: -2.0, w: 2.0, t: 1.05 };                                 // [R]
const WORD = { wide: 7.5, tall: 1.45, line: 0.11, narrow: 0.72, x: 5.1, tone: [1, 0.5, 0.22, 0.5, 1] };      // [R] from just inside the arm on the crown's side to the tongue
const LEAF = { x: 8.2, h0: -CLASP.deep, t: 2.1, hinge: 1.3, pin: 0.72 };     // [R] the blades
const WORK = 0.16;                                                           // [E] an ordinary edge

export function buildBuckle({ F, look, report = {} }) {
  const kind = BANDS[look.band].kind, S = solveStrap(kind), K = mesher(), group = new THREE.Group(), X = S.frameIn, W = S.width(S.uBar) / 2;
  K.set(plain(0));
  const at = (u, h) => S.at(S.uBar + u, h);
  /** A bar of rounded-rectangle section swept along a path of { u, h, a }: a is half its height across the path, in the strap's own plane; x0..x1 its width. */
  const sweep = (mat, path, x0, x1, { e = WORK, grey = () => 1, caps = [1, 1] } = {}) => {
    const P = path.map(({ u, h }) => at(u, h)), n = P.length;
    const N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const out = at(path[0].u, path[0].h + 1), sg = Math.sign((out[0] - P[0][0]) * N[0][0] + (out[1] - P[0][1]) * N[0][1]); N.forEach((v) => { v[0] *= sg; v[1] *= sg; });
    const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const ring = (i) => { const a = path[i].a; return [[x0, a - e], [x0 + e, a], [x1 - e, a], [x1, a - e], [x1, e - a], [x1 - e, -a], [x0 + e, -a], [x0, e - a]]; };
    const w = (i, [x, h]) => [x, P[i][0] + N[i][0] * h, P[i][1] + N[i][1] * h];
    const face = [[0, 1], [1, 0], [0, 1], [1, 0], [0, -1], [-1, 0]];
    for (let k = 0; k < 8; k++) {
      const m = [(ring(0)[k][0] + ring(0)[(k + 1) % 8][0]) / 2 - (x0 + x1) / 2, (ring(0)[k][1] + ring(0)[(k + 1) % 8][1]) / 2], nx = [-1, 0, 1, 1, 1, 0, -1, -1][k], nh = [1, 1, 1, 0, -1, -1, -1, 0][k];
      K.add(mat, surf(n, 2, (i, j) => {
        const q = w(i, ring(i)[(k + j) % 8]), a = w(Math.max(0, i - 1), ring(Math.max(0, i - 1))[(k + j) % 8]), b = w(Math.min(n - 1, i + 1), ring(Math.min(n - 1, i + 1))[(k + j) % 8]);
        // square to the surface: the section's own normal, less its share along the path
        const t = b.map((v, c) => v - a[c]), l = Math.hypot(...t) || 1, r = [nx, N[i][0] * nh, N[i][1] * nh], d = r.reduce((s, v, c) => s + v * t[c] / l, 0), v = r.map((c, q2) => c - d * t[q2] / l);
        return [...q, ...v, run[i], q[0] + m[1], grey(i)];
      }));
    }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) if (caps[i ? 1 : 0]) { const r = ring(i), j0 = i ? n - 2 : 1, t = [P[i][0] - P[j0][0], P[i][1] - P[j0][1]]; K.add(mat, surf(2, 4, (a, b) => { const q = w(i, r[a ? 7 - b : b]); return [...q, 0, t[0], t[1], q[0], a, 0.9]; })); }
  };
  /** Points between stations, eased through them. */
  const through = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map(([u, h, a]) => new THREE.Vector3(u, h, a)), false, 'centripetal'); return c.getPoints(n).map((p) => ({ u: p.x, h: p.y, a: p.z })); };
  const line = (u0, u1, h, a, n = Math.max(2, Math.round(Math.abs(u1 - u0) / 1.2))) => Array.from({ length: n + 1 }, (_, i) => ({ u: u0 + (u1 - u0) * i / n, h: typeof h === 'function' ? h(u0 + (u1 - u0) * i / n) : h, a }));
  const across = (mat, r, x0, x1, u, h, head = 0) => { const [y, z] = at(u, h); barrel(K, mat, r, x0, x1, y, z, head); };
  /** A thin dark line or patch lying on a face: u0..u1, x0..x1 at height h, seen from side `up`. */
  const dark = (u0, u1, x0, x1, h, up) => { const n = Math.max(2, Math.round((u1 - u0) / 1.2)); K.add('shadow', surf(n + 1, 2, (i, j) => { const u = u0 + (u1 - u0) * i / n, p = at(u, h), q = at(u, h + up); return [j ? x1 : x0, ...p, 0, q[0] - p[0], q[1] - p[1]]; })); };

  // ---- the frame: two arms from the eyes to the cross bar, over the strap
  const T = S.thick(2 * S.half - S.uFrame), bar = T + BAR.h0 + BAR.t / 2, f = CLASP.frame, top = bar + BAR.t / 2;
  K.set(plain(0));
  const near = f - BAR.long / 2, far = f + BAR.long / 2;
  // One loop, drawn between its inner and its outer edge: seen from above the arms run straight, the elbows are round outside and tight
  // inside. How high it lies and how thick it is follow from u alone.
  const lie = curve([[CLASP.big, EYE.h], [18.2, EYE.h + 0.75], [22, -1.0], [25, 0.55 * bar], [near - 0.5, bar - 0.12], [near + 0.3, bar], [far, bar]]), fat = curve([[CLASP.big, 2.9], [18.2, 2.45], [22, 2.05], [25, 1.6], [near - 0.5, 1.08], [near + 0.3, BAR.t / 2], [far, BAR.t / 2]]);
  const slope = (u) => { const a = Math.max(CLASP.big, u - 0.15), b = Math.min(far, u + 0.15), p = at(a, lie(a)), q = at(b, lie(b)), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const up = (() => { const u = far - 1, p = at(u, 0), q = at(u, 1), t = slope(u); return Math.sign((q[0] - p[0]) * -t[1] + (q[1] - p[1]) * t[0]); })();
  const RO = 3.3, stations = [], n1 = 22;                                    // [R] the elbow's outside radius
  for (let i = 0; i <= n1; i++) { const u = CLASP.big + (near - CLASP.big) * i / n1; stations.push({ I: [X, u], O: [X + ARM, u], ei: [1, 0], eo: [1, 0], t: 0 }); }
  for (let i = 1; i <= 3; i++) stations.push({ I: [X, near], O: [X + ARM, near + (far - RO - near) * i / 3], ei: [1, 0], eo: [1, 0], t: 0.25 * i / 3 });
  for (let i = 1; i <= 14; i++) { const a = Math.PI / 2 * i / 14; stations.push({ I: [X, near], O: [X + ARM - RO + RO * Math.cos(a), far - RO + RO * Math.sin(a)], ei: i < 8 ? [1, 0] : [0, 1], eo: [Math.cos(a), Math.sin(a)], t: 0.25 + 0.75 * i / 14 }); }
  for (let i = 1; i <= 6; i++) { const k = 1 - i / 6; stations.push({ I: [X * k, near], O: [(X + ARM - RO) * k, far], ei: [0, 1], eo: [0, 1], t: 1 }); }
  const loop = [...stations, ...stations.slice(0, -1).reverse().map((q) => ({ I: [-q.I[0], q.I[1]], O: [-q.O[0], q.O[1]], ei: [-q.ei[0], q.ei[1]], eo: [-q.eo[0], q.eo[1]], t: q.t }))];
  /** The loop's outline: [how far from the inner edge, from the outer edge, how far below the top (or, below 0, above the underside)]. */
  const ledge = (t) => 0.5 + (BAR.ledge - 0.5) * t, step = (t) => 0.14 + (BAR.step - 0.14) * t, b = 0.13, r = 0.42;
  const spot = (q, k) => {
    const L = ledge(q.t), S0 = step(q.t), W0 = Math.hypot(q.O[0] - q.I[0], q.O[1] - q.I[1]);
    const [e, d] = [[0, b], [b, 0], [W0 - L - 0.08, 0], [W0 - L + 0.05, S0], [W0 - r, S0], [W0 - r * 0.3, S0 + r * 0.3], [W0, S0 + r], [W0, -b], [W0 - b, 0], [b, 0], [0, -b]][k], m = e / W0;
    const x = q.I[0] + (q.O[0] - q.I[0]) * m, u = q.I[1] + (q.O[1] - q.I[1]) * m, c = at(u, lie(u)), t = slope(u), N = [-t[1] * up, t[0] * up], h = k < 7 ? fat(u) - d : -fat(u) - d;
    return { p: [x, c[0] + N[0] * h, c[1] + N[1] * h], N, t, u, x };
  };
  // each face: its two lines, then at each the share of its normal that points out of the inner edge, out of the outer edge, and up
  for (const [k0, k1, A, B] of [[0, 1, [1, 0, 1]], [1, 2, [0, 0, 1]], [2, 3, [0, 1, 0.35]], [3, 4, [0, 0, 1]], [4, 5, [0, 0.35, 1], [0, 1, 1]], [5, 6, [0, 1, 1], [0, 1, 0.1]], [6, 7, [0, 1, 0]], [7, 8, [0, 1, -1]], [8, 9, [0, 0, -1]], [9, 10, [1, 0, -1]], [10, 0, [1, 0, 0]]]) {
    K.add('satin', surf(loop.length, 2, (i, j) => {
      const q = loop[i], { p, N, t, u, x } = spot(q, j ? k1 : k0), [wi, wo, wn] = j && B ? B : A, ex = wo * q.eo[0] - wi * q.ei[0], eu = wo * q.eo[1] - wi * q.ei[1];
      return [...p, ex, eu * t[0] + wn * N[0], eu * t[1] + wn * N[1], u, x, k0 === 2 ? 0.55 : 1];
    }));
  }
  for (const s of [1, -1]) {
    const x0 = s > 0 ? X : -X - ARM, x1 = x0 + ARM;
    across('satin', EYE.r, x0, x1, CLASP.big, EYE.h);
    // the dark ring round the button and the button, domed
    const face = s > 0 ? x1 : x0, ring = (r) => surf(49, 2, (i, j) => { const a = i / 48 * 2 * Math.PI, [y, z] = at(CLASP.big, EYE.h), q = j ? r : r - 0.3; return [face + s * 0.012, y + q * Math.cos(a), z + q * Math.sin(a), s, 0, 0]; });
    K.add('shadow', ring(BIG.r + 0.14));
  }
  across('polished', BIG.r, -X - ARM - BIG.out, X + ARM + BIG.out, CLASP.big, EYE.h, 0.5);
  engraveWord(K, { ...WORD, put: (a, b, h) => { const p = at((near + far - BAR.ledge) / 2 - b, top + h); return [WORD.x - a, ...p]; } });
  // the tongue: round its own bar between the arms, up through the hole and down into its notch in the cross bar
  across('satin', 0.8, -X - 0.3, X + 0.3, CLASP.tongue, TONGUE.h);
  across('satin', 1.35, -TONGUE.w / 2 - 0.25, TONGUE.w / 2 + 0.25, CLASP.tongue, TONGUE.h);
  sweep('satin', through([[CLASP.tongue + 0.4, TONGUE.h + 0.7, TONGUE.t / 2], [CLASP.hole - 1.2, -0.3, TONGUE.t / 2], [CLASP.hole - 0.1, T * 0.6, TONGUE.t / 2], [CLASP.hole + 0.9, top - 0.45, TONGUE.t / 2], [near + 0.4, top - 0.2, TONGUE.t / 2], [near + 2.7, top - 0.24, TONGUE.t / 2]], 18), -TONGUE.w / 2, TONGUE.w / 2, { e: 0.22 });
  dark(near + 0.05, near + 2.92, -TONGUE.w / 2 - 0.16, TONGUE.w / 2 + 0.16, top + 0.012, 1);

  // ---- the holder: the bar the short piece hangs on, the ears that carry it, the tube of the small buttons, the plate down to the far hinge
  across('satin', 0.7, -W - 0.95, W + 0.95, 0, S.thick(S.uBar) / 2);
  for (const s of [1, -1]) { const x0 = s > 0 ? W + 0.2 : -W - 0.95; sweep('satin', through([[-0.9, 1.25, 0.75], [1.2, 0.9, 1.0], [5, -0.9, 1.05], [CLASP.small, SMALL.h, 1.3]], 12), x0, x0 + 0.75); }
  across('satin', SMALL.collar, -W - 0.4, W + 0.4, CLASP.small, SMALL.h);
  across('polished', SMALL.r, -W - 0.4 - SMALL.out, W + 0.4 + SMALL.out, CLASP.small, SMALL.h, 0.35);
  const low = -CLASP.deep + LEAF.t / 2, end = [CLASP.bladeFrom, CLASP.bladeTo];
  for (const s of [1, -1]) { const x0 = s > 0 ? 6.4 : -7.9; sweep('satin', through([[CLASP.small - 1.2, SMALL.h - 0.6, 1.3], [12.5, -4.0, 1.25], [18.2, -4.5, 1.1]], 8), x0, x0 + 1.5); }
  sweep('satin', through([[7.5, -5.4, 0.45], [16, -5.35, 0.45], [25, -5.5, 0.45], [32, -6.2, 0.45], [end[1], low, 0.45]], 26), -5.4, 5.4);

  // ---- the blades. The wide one runs hinge to hinge: a closed end with a plate let in, two rails round a long window; the forked one lies between the rails.
  const slab = (u0, u1, x0, x1, h, t, o) => sweep('satin', line(u0, u1, h, t / 2), x0, x1, o), face = -CLASP.deep;
  slab(end[0], 6.6, -LEAF.x, LEAF.x, low, LEAF.t);
  for (const s of [1, -1]) slab(6.4, end[1], s > 0 ? 5.0 : -LEAF.x, s > 0 ? LEAF.x : -5.0, low, LEAF.t);
  for (const [u0, u1, x0, x1] of [[-2.4, -2.2, -5.2, 5.2], [3.2, 3.4, -5.2, 5.2], [-2.4, 3.4, -5.2, -5.0], [-2.4, 3.4, 5.0, 5.2]]) dark(u0, u1, x0, x1, face - 0.012, -1);   // the gap round the plate let in
  slab(6.4, 18.4, -2.5, 2.5, low + 0.35, LEAF.t - 0.7);                              // the arm in the window, set back
  across('satin', 0.62, -0.62, 0.62, 16.6, face + 0.62);
  for (const [x0, x1] of [[-4.75, -0.06], [0.06, 4.75]]) slab(19.4, end[1] - 1.1, x0, x1, low + 0.1, LEAF.t - 0.2);   // the forked blade's two halves
  dark(28.2, 30, -1.5, 1.5, face + 0.188 - 0.012 - 0.0, -1);
  for (const u of end) {
    across('satin', LEAF.hinge, -LEAF.x, LEAF.x, u, low); across('polished', LEAF.pin, -LEAF.x - 0.14, LEAF.x + 0.14, u, low, 0.12);
    for (const x of [-4.85, 4.85]) { const [y, z] = at(u, low); K.add('shadow', surf(25, 2, (i, j) => { const a = i / 24 * 2 * Math.PI; return [x + (j - 0.5) * 0.12, y + (LEAF.hinge + 0.012) * Math.cos(a), z + (LEAF.hinge + 0.012) * Math.sin(a), 0, Math.cos(a), Math.sin(a)]; })); }
  }
  for (const m of K.meshes({ metals: { titanium: F.buckles[look.buckle || 'titanium'] }, shadow: F.shadow }, 'buckle')) { m.castShadow = m.receiveShadow = true; group.add(m); }
  // The wrist must not find the blades above the strap, nor the frame inside it.
  if (report.warnings && top < T + 1) report.warnings.push('buckle: the cross bar lies in the strap');
  return { group };
}
