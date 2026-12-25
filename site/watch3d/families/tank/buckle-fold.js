// The folding buckle on leather, closed: the D with its crossbar and a push piece in either flank, the frame inside it that holds the
// 6 o'clock piece, and the blade between the two pieces of leather with its hinge under the 12 o'clock one. [R] read off WSTA0141-4 (side),
// -5 (from outside) and -7 (from inside), and WGTA0300-5 and -6 for what the leather hides there; [E] estimate.
//
// Every place is (x across, u along the band, v off it) as in band-fold.js, which has the lines and the heights; the shapes across are here.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe } from '../../kit/geo.js';
import { roundCorners } from '../../kit/link.js';
import { plate as blank } from '../../kit/finishes.js';
import { Bins } from './bracelet.js';
import { skin, stadium } from './clasp-push.js';

const { PI, sin, cos, hypot, min, max, abs } = Math;

/** Half a round end, from its side at (x, u0) to just before its middle at u1: flatter in the middle than an ellipse. */
function bow(x, u0, u1, n) { return Array.from({ length: n }, (_, i) => { const a = (PI / 2) * i / n, c = cos(a) ** (2 / 2.6); return [x * c, u0 + (u1 - u0) * sin(a)]; }); }
/** NOT IN DIMS, mm, for a D 23.5 wide that ends at u 101.7; another D stretches them across and shifts them along. */
const C = {
  at: [101.7, 11.75, 9.65],
  // [R] the D's strip from the end of a horn to the middle of its round: [outer x, u, inner x, u]
  strip: [[11.75, 84.7, 9.65, 84.7], [11.75, 87, 9.65, 87], [11.75, 89.5, 9.65, 89.5], [11.75, 92, 9.65, 91.9], [11.7, 94.6, 9.52, 94.2], [11.38, 96.8, 9.25, 95.95], [10.75, 98.35, 8.85, 96.7], [9.6, 99.6, 8.05, 97.45], [7.7, 100.4, 6.9, 98.05], [5.5, 100.97, 5.2, 98.65], [3, 101.5, 2.9, 99.2], [0, 101.7, 0, 99.4]],
  wall: 0.3,                                   // [R] the strip's side is upright so high, the rest is round
  flank: 1.35, rounds: [1.5, 2.4],             // [R] a flank's thickness, and its two corners towards the wrist
  push: { u: 92.8, v: -1.55, l: 2.85, w: 1.9, tilt: 9, out: 1.1, chamfer: 0.5, ring: 0.13 },      // [R]
  seam: 1.67, tongue: 72,                      // [R] the lines in the blade stand so far from the middle; [E] and end here, under the leather
  arm: [9.25, 10.3],                           // [E] the two arms from the blade to the frame, round the edges of the leather
  // [R] WGTA0300-6, good to about 0.4: half the frame's outline from its crossbar round to the end, and half its window
  frame: [[6.3, 93.15, 1.1, 5], [7.3, 91.05, 0.25, 3], [10.3, 91.05, 0.2, 3], [10.3, 92.35, 0.2, 3], [9.65, 92.35, 0.2, 3], ...bow(9.65, 95.1, 100.75, 14)],
  frameEnd: 100.75, window: [[6.9, 95.45, 0.9, 6], ...bow(6.9, 96.95, 98.55, 12)], windowEnd: 98.55,
  pin: [86.4, 0, 0.72],                        // [R] WGTA0300-5: the 12 piece's bar, seen between its end and the horns: u, v, r
};

/** A closed plate T thick about h = 0, its edges bevelled on both faces: triangles of [x, y, h, nx, ny, nh]. */
function solid(outline, holes, T, bevel, steps) {
  const b = blank(outline, { holes, z0: 0, z1: T / 2, bevel, steps }), out = [];
  for (let g of [b.top, b.edge]) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, v = (i, s) => [p.getX(i), p.getY(i), s * p.getZ(i), n.getX(i), n.getY(i), s * n.getZ(i)];
    for (let i = 0; i < p.count; i += 3) out.push([v(i, 1), v(i + 1, 1), v(i + 2, 1)], [v(i, -1), v(i + 2, -1), v(i + 1, -1)]);
  }
  return out;
}
/** Cuts every edge that runs further than most along one axis in half, until none does; neighbours stay joined. */
function fine(tris, axis, most) {
  const long = (a, b) => abs(a[axis] - b[axis]) > most, mid = (a, b) => { const m = a.map((v, i) => (v + b[i]) / 2), l = hypot(m[3], m[4], m[5]) || 1; for (const i of [3, 4, 5]) m[i] /= l; return m; };
  for (let again = true, k = 0; again && k < 8; k++) {
    again = false;
    tris = tris.flatMap((t) => {
      const cut = [0, 1, 2].map((i) => long(t[i], t[(i + 1) % 3])), n = cut.filter(Boolean).length; if (!n) return [t]; again = true;
      if (n === 3) { const [a, b, c] = t, d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; }
      const s = n === 1 ? cut.indexOf(true) : (cut.indexOf(false) + 1) % 3, [a, b, c] = [0, 1, 2].map((i) => t[(s + i) % 3]), d = mid(a, b);      // the first cut edge is a to b
      if (n === 1) return [[a, d, c], [d, b, c]];
      const e = mid(b, c); return [[d, b, e], [a, d, e], [a, e, c]];
    });
  }
  return tris;
}

export default (size) => ({
  buildBuckle({ metal, model, report }) {
    const S = size.strap(model), o = S.o, F = metal(model), I = F.name === 'yellow' ? metal({ ...model, metal: 'rose' }) : F;      // [R] WGTA0300-6: in yellow gold the frame and the blade are rose
    const group = new THREE.Group(), out = new Bins(), inside = new Bins(); group.name = 'buckle';
    const du = o.cover[1] - C.at[0], wide = o.coverOut - C.at[1], thin = o.coverIn - C.at[2], X = (x, d = wide) => x * (1 + d / C.at[1]);
    const strip = C.strip.map(([a, b, c, d]) => [X(a), b + du, X(c, thin * C.at[1] / C.at[2]), d + du]);

    // ---- from (x, u, v) to the watch
    const place = (x, u, v) => { const q = S.at(u, v); return [x, q.P[0], q.P[1]]; }, way = (u, x, a, b) => { const q = S.at(u), l = hypot(x, a, b) || 1; return [x / l, (q.T[0] * a + q.N[0] * b) / l, (q.T[1] * a + q.N[1] * b) / l]; };
    const geo = (tris, f, flip) => {
      const P = [], N = []; for (const t of tris) for (const q of flip ? [t[0], t[2], t[1]] : t) { const { p, n } = f(q); P.push(...p); N.push(...n); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); return g;
    };
    const slope = (f, u) => (f(u + 0.02) - f(u - 0.02)) / 0.04;
    /** A plate drawn from above, (x, u), lying between two heights. */
    const layer = (outline, holes, lo, hi, bevel, most = 1.8) => { const T = hi(o.bar[0]) - lo(o.bar[0]); return geo(fine(solid(outline, holes, T, bevel, 1), 1, most), ([x, u, h, nx, nu, nh]) => {
      const f = h / T + 0.5, v = lo(u) + (hi(u) - lo(u)) * f, k = (hi(u) - lo(u)) / T, s = slope(lo, u) * (1 - f) + slope(hi, u) * f; return { p: place(x, u, v), n: way(u, nx, nu - s / k * nh, nh / k) }; }); };
    /** A plate drawn from the side, (u, v), T thick, its outer face at x(u). */
    const upright = (outline, x, T, side, bevel, most = 0.9) => geo(fine(solid(outline, [], T, bevel, 2), 0, most), ([u, v, h, nu, nv, nh]) => ({ p: place(side * (x(u) - T / 2 + h), u, v), n: way(u, side * nh, nu - slope(x, u) * nh, nv) }), side < 0);
    const round = (pts) => roundCorners(pts).map((p) => [p[0], p[1]]);

    // ---- the D: one domed strip from horn to horn, and the crossbar, whose dome cuts into the strip's in a V
    const n = strip.length - 1, spline = (t) => { const i = min(n - 1, Math.floor(t)), f = t - i, at = (k) => (k > n ? [-strip[2 * n - k][0], strip[2 * n - k][1], -strip[2 * n - k][2], strip[2 * n - k][3]] : strip[max(k, 0)]); return [0, 1, 2, 3].map((c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => at(i + k)[c]); return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }); };
    const T = o.coverT, dome = T - C.wall, section = [[0.25, 0], [0.05, 0], [0, 0.06], [0, 0.18], [0, C.wall], ...Array.from({ length: 15 }, (_, i) => { const a = PI * (i + 1) / 16; return [0.5 - 0.5 * cos(a), C.wall + dome * sin(a) ** 0.85]; }), [1, C.wall], [1, 0.18], [1, 0.06], [0.95, 0], [0.75, 0], [0.5, 0]];
    const rings = [];
    { const ts = [0, 0.012, 0.03, 0.06, 0.3, 0.7, 1, 2, 2.5]; for (let t = 3; t <= n + 1e-9; t += 0.125) ts.push(t);
      for (const t of ts) { const [ox, ou, ix, iu] = spline(t), s = min(1, t / 0.06), cut = 0.1 * (1 - Math.sqrt(1 - (1 - s) ** 2)); rings.push(section.map(([e, h]) => { const k = cut + e * (1 - 2 * cut), u = ou + (iu - ou) * k; return [ox + (ix - ox) * k, u, S.coverTop(u) - T + cut + h * (1 - 2 * cut / T)]; })); }
      for (let i = rings.length - 2; i >= 0; i--) rings.push(rings[i].map(([x, u, v]) => [-x, u, v])); }
    /** Rings of points into a skin that looks outwards. */
    const loft = (R) => {
      const pos = (i, j, p) => { const q = place(...R[i][j]); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; }, make = (flip) => gridGeo(R.length, R[0].length, pos, null, { closedJ: true, flip }), g = make(false);
      const m = R[0].reduce((s, q) => s.map((v, k) => v + q[k] / R[0].length), [0, 0, 0]), c = place(...m), k = section.findIndex((q) => abs(q[0] - 0.5) < 1e-6 && q[1] > 0.5), p = place(...R[0][k]), at = g.attributes.normal, w = p.map((v, i) => v - c[i]);
      const i = 6 * (g.attributes.position.count / R.length) + k, d = at.getX(i) * w[0] + at.getY(i) * w[1] + at.getZ(i) * w[2]; return d > 0 ? g : make(true);
    };
    out.add('polished', loft(rings));
    for (const [ring] of [[rings[0]], [rings[rings.length - 1]]]) { const c = ring.reduce((s, q) => s.map((v, k) => v + q[k] / ring.length), [0, 0, 0]), row = (f) => [...ring, ring[0]].map((q) => ({ p: place(...f(q)), n: way(q[1], 0, -1, 0) })); out.add('polished', skin(row((q) => q), row(() => c))); }
    { const x1 = o.coverIn + (o.coverOut - o.coverIn) / 2 - 0.04, [a, b] = o.bar; out.add('polished', loft(Array.from({ length: 13 }, (_, i) => section.map(([e, h]) => { const u = a + (b - a) * e; return [-x1 + 2 * x1 * i / 12, u, S.coverTop(u) - T - 0.015 + h]; })))); }

    // ---- its flanks and the push pieces in them
    const outer = (u) => { if (u <= strip[3][1]) return strip[0][0]; let a = 3, b = n; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (spline(m)[1] < u) a = m; else b = m; } return spline(a)[0]; }, face = (u) => outer(u) - 0.03;
    const [u0, u1] = [o.flankIn[0][0], o.flankIn[o.flankIn.length - 1][0]], foot = o.flankIn, top = Array.from({ length: 13 }, (_, i) => { const u = u1 + (u0 - u1) * i / 12; return [u, S.coverTop(u) - T + 0.12]; });
    const side = round([[...foot[0], C.rounds[0], 9], ...foot.slice(1, -1), [...foot[foot.length - 1], C.rounds[1], 11], ...top]);
    const P = C.push, pu = P.u + du, tilt = P.tilt * PI / 180;
    for (const s of [1, -1]) {
      out.add('polished', upright(side, face, C.flank, s, 0.16));
      const loop = (inset, x, lean) => { const l = stadium(P.l, P.w, 14).map(([a, b, na, nb]) => { const [y, z] = [a - na * inset, b - nb * inset], u = pu + y * cos(tilt) - z * sin(tilt), v = P.v + y * sin(tilt) + z * cos(tilt), [mu, mv] = [na * cos(tilt) - nb * sin(tilt), na * sin(tilt) + nb * cos(tilt)]; return { p: place(s * x(u), u, v), n: way(u, s * sin(lean), mu * cos(lean), mv * cos(lean)) }; }); return [...l, l[0]]; };
      const hi = strip[0][0] - 0.03 + P.out, c = P.chamfer, r = 0.08, q = PI / 4, d = r * Math.tan(PI / 8), at = (v) => () => v;
      const rows = [[0, (u) => face(u) - 0.2, 0], [0, at(hi - c - d), 0], [d * cos(q), at(hi - c + d * sin(q)), q], [c - d * cos(q), at(hi - d * sin(q)), q], [c + d, at(hi), PI / 2]].map((k) => loop(...k));
      rows.slice(1).forEach((b, i) => out.add('polished', skin(rows[i], b)));
      const mid = place(s * hi, pu, P.v), m = rows[4].map(() => ({ p: mid, n: [s, 0, 0] })); out.add('polished', skin(rows[4], m));
      out.add('dark', skin(loop(-P.ring, (u) => face(u) + 0.012, PI / 2), loop(0.05, (u) => face(u) + 0.012, PI / 2)));
      // the bar in the end of the 12 piece, and the pin from the push piece to the frame
      const rod = (u, v, r0, x0, x1) => { const g = lathe([[[0, x0], [r0, x0]], [[r0, x0], [r0, x1]]], { segs: 18 }), w = place(0, u, v); g.rotateY(PI / 2); if (s < 0) g.rotateZ(PI); g.translate(0, w[1], w[2]); return g; };
      out.add('soft', rod(C.pin[0] + du, C.pin[1], C.pin[2], o.end / 2 - 0.5, o.coverOut - C.flank + 0.1)); inside.add('soft', rod(94.6 + du, S.frameIn(94.6 + du) + o.frameT / 2, 0.3, o.coverIn - 0.4, o.coverOut - C.flank + 0.1));
    }

    // ---- the blade: a frame with a tongue in it, wider than the leather at its end, and the hinge in three barrels
    const W = o.bladeW, G = C.seam, line = 0.03, start = o.pivot[0] + 0.25, arm = C.arm.map((x) => X(x)), [f0, f1] = o.flare, lo = S.bladeIn, hi = S.bladeOut;
    const flare = Array.from({ length: 11 }, (_, i) => { const a = PI / 2 * i / 10; return [W + (arm[1] - W) * (1 - cos(a)), f0 + (f1 - f0) * sin(a)]; });
    const right = [[G + line, C.tongue], [G + line, start], [W, start], [W, (start + f0) / 2], ...flare, [arm[1], o.bladeEnd]];
    inside.add('soft', layer([...right, ...right.map(([x, u]) => [-x, u]).reverse()], [], lo, hi, 0.13));
    inside.add('soft', layer([[line - G, start], [G - line, start], [G - line, C.tongue - 0.1], [line - G, C.tongue - 0.1]], [], lo, hi, 0.06));
    const deep = (f) => (u) => lo(u) + (hi(u) - lo(u)) * f; for (const s of [1, -1]) inside.add('dark', layer([[s * G - 0.12, start + 0.1], [s * G + 0.12, start + 0.1], [s * G + 0.12, C.tongue + 0.1], [s * G - 0.12, C.tongue + 0.1]], [], deep(0.3), deep(0.7), 0));
    { const [y, z] = S.at(...o.pivot).P, r = o.pivotR, third = 2 * W / 3, a = third / 2 - 0.03, e = 0.12, arc = (f) => Array.from({ length: 5 }, (_, j) => f(j * PI / 8));
      for (const i of [-1, 0, 1]) { const g = lathe([[[0, -a], [r - e, -a]], arc((t) => [r - e + e * sin(t), -a + e - e * cos(t)]), [[r, -a + e], [r, a - e]], arc((t) => [r - e + e * cos(t), a - e + e * sin(t)]), [[r - e, a], [0, a]]], { segs: 32 }); g.rotateY(PI / 2); g.translate(i * third, y, z); inside.add('soft', g); }
      const core = lathe([[[r - 0.14, -W + 0.2], [r - 0.14, W - 0.2]]], { segs: 24 }); core.rotateY(PI / 2); core.translate(0, y, z); inside.add('dark', core);
      for (const s of [1, -1]) { const q = 0.8 * r, h = 0.22, g = lathe([[[q, 0], [q, 0.08]], Array.from({ length: 6 }, (_, j) => { const t = PI / 2 * j / 5; return [q * cos(t), 0.08 + h * sin(t)]; })], { segs: 28 }); g.rotateY(s * PI / 2); g.translate(s * (W - 0.03), y, z); inside.add('soft', g); }
      // what holds it to the 12 o'clock piece
      const p = o.pivot[0], under = S.faces(p).under; inside.add('soft', layer([[-1.55, p - 0.6], [1.55, p - 0.6], [1.55, p + 0.6], [-1.55, p + 0.6]], [], () => o.pivot[1], () => 0.15 - under, 0.05)); }

    // ---- the arms round the leather, and the frame on its wrist side
    const floor = S.frameIn, ceil = (u) => floor(u) + o.frameT, arms = round([[f1 + 0.3, hi(f1) - 0.05], [f1 + 0.3, lo(f1) - 0.1, 0.4, 3], [f1 + 1.2, lo(f1) - 0.6, 1, 4], [f1 + 3, floor(91.35 + du) + 0.12, 2, 4], [92.35 + du, floor(92.35 + du) + 0.02], [92.35 + du, hi(f1) - 0.05]]);
    for (const s of [1, -1]) inside.add('soft', upright(arms, () => arm[1], arm[1] - arm[0], s, 0.12));
    const sized = (l) => l.map(([x, u, ...r]) => [X(x), u + du, ...r]), ring = (half, end) => { const h = sized(half); return round([...h, [0, end + du], ...h.map(([x, ...r]) => [-x, ...r]).reverse()]); };
    inside.add('soft', layer(ring(C.frame, C.frameEnd), [ring(C.window, C.windowEnd)], floor, ceil, 0.17, 0.9));

    group.add(...out.meshes({ polished: F.polished, soft: F.soft, dark: F.dark }, 'buckle'), ...inside.meshes({ soft: I.soft, dark: F.dark }, 'buckle, inside'));
    if (report) report.buckle = { triangles: group.children.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0), wide: +(2 * strip[0][0]).toFixed(1), high: +S.coverTop(o.bar[1]).toFixed(2) };
    return { group };
  },
});
