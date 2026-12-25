// The folding buckles of the Santos's straps, closed. What a strap's line leaves room for is strapline.js's: heights here are off its base.
//
// 'fold' (large): the half at 12 ends at a bar in the cover. Under it three blades side by side run to a hinge 26 mm on: an outer pair on the
// stirrup, a middle one on the cover. The half at 6 goes through the stirrup, on whose web a stud holds one of its holes, and its tail lies
// against the wrist. The cover's two sides reach down over the stirrup, with a pusher in each.
// 'double' (medium): both halves turn round a bar and come back inside. The blades lie on the tail of the half at 12: a slotted one, through
// which the other shows with Cartier on it; their feet reach round the strap to the cover.
//
// [R] WSSA0039-05, -07, -09 and WGSA0019-06 (large), WGSA0028-04 (medium). No picture shows a cover from outside: brushed, with a polished rim [E].
import { groupOf, freeing } from './case.js';
import { knob, ring, shapes } from './solid.js';
import { works, rounded, both, dome } from './plates.js';
import makeLine from './strapline.js';
import { SCRIPT } from './lettering.js';

const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

export default function (size) {
  const { S } = size.part(makeLine), o = S.o;

  /** Three barrels on a pin with ball ends, across the strap at (u, h). */
  function hinge(W, u, h, r, walls) {
    const e = 0.07;
    for (const [a, b] of walls) W.rod('polished', u, h, [[[a, r - e], [a + e, r]], [[a + e, r], [b - e, r]], [[b - e, r], [b, r - e]]], { n: 24 });
    const end = walls.at(-1)[1];
    W.rod('dark', u, h, [[[-end, r * 0.72], [end, r * 0.72]]]);
    for (const s of [1, -1]) W.rod('polished', u, h, [[[s * end, r * 0.72], [s * end, r * 0.8], [s * (end + 0.12), r * 0.86]], dome(end + 0.12, r * 0.86, 0.6).map(([x, q]) => [s * x, q])]);
  }

  function large(W) {
    const w = S.width(S.uP) / 2, bar = o.at, u0 = bar - 1.6, h = S.lift(bar);      // [E] the bar 1.6 in from the cover's end
    const A = w + 0.12, A1 = A + 0.62, F = A1 + 0.08, F1 = F + 0.62;                // the stirrup's sides, and the cover's outside them
    const low = -S.faces(S.sP).under - 0.08, plate = low - 0.95;                    // the stirrup's plate, between the strap and the wrist
    const long = 15.6, coverTop = (u) => h + o.foldR + 0.72 - 0.95 * smooth((u - u0) / long) ** 2, thick = 0.62;
    // --- the cover: straight at 12, rounded at 6 [R]
    W.slab({ outline: rounded(both([[F1 + 0.12, u0, 0.5], [F1 + 0.12, u0 + long, 4.6]]), 10), top: coverTop, low: (u) => coverTop(u) - thick, e: 0.2, skins: ['satin', 'dark', 'polished'], step: 0.7 });
    for (const s of [1, -1]) {
      const roof = (u) => coverTop(u) - thick + 0.05, side = [[u0 + 0.3, roof(u0 + 0.3)], [u0 + 0.3, 0.7, 0.4], [u0 + 1.7, -1.15, 1.8], [u0 + 11.4, -1.15, 0.6], [u0 + 14, 0.9, 0.3], [u0 + 14, roof(u0 + 14)]];
      W.cheek({ outline: rounded(side), x0: s * F, x1: s * F1, skins: ['polished', 'dark', 'polished'], e: 0.14 });
      const K = W.knobAt(s * F1, u0 + 8.4, 1.55); ring(W.B.dark, K, 1.65, 1.38, 1.5, 0.01);      // [R] the pusher, 6 by 2.8
      knob(W.B.polished, K, 1.65, 1.38, [[[0, -0.1], [0, 0.5]], [[0, 0.5], [0.5, 1.02]]], { n: 10 });
    }
    // --- the stirrup: a plate with steps, a web, an open window and a bowed rail [R], measured from the cover's end
    const V = (v) => u0 + v, bow = (x, mid, end) => mid - (mid - end) * (x / A1) ** 2, X = Array.from({ length: 9 }, (_, i) => A1 * (1 - i / 8));
    const right = [[A - 0.55, V(1), 0.4], [A - 0.55, V(5.8)], [6.2, V(5.8)], [6.2, V(7.2), 0.2], [5.3, V(8.2), 0.9], [0, V(8.2)]].reverse();
    const outline = rounded([...right, [A1, V(1), 0.3], ...X.map((x) => [x, V(bow(x, 15.2, 13.5))]).filter((p) => p[0] > 0), [0, V(15.2)], ...X.slice().reverse().filter((x) => x > 0).map((x) => [-x, V(bow(x, 15.2, 13.5))]), [-A1, V(1), 0.3], ...right.slice(1).reverse().map(([x, u, r]) => [-x, u, r])]);
    const window_ = rounded([[6.1, V(10.3), 1.2], [6.1, V(12.75), 1.2], [3, V(13.35)], [0, V(13.55)], [-3, V(13.35)], [-6.1, V(12.75), 1.2], [-6.1, V(10.3), 1.2]]);
    const up = (u) => S.climb(u);                                                   // the strap climbs over the rail on its way out
    W.slab({ outline, holes: [window_], top: (u) => low + up(u), low: (u) => plate + 0.75 * up(u), skins: ['polished', 'satin', 'polished'], e: 0.16 });
    // the rail rolls away from the wrist: a bowed half round along the plate's end
    { const n = 24, m = 9, rows = [];
      for (let i = 0; i <= n; i++) { const x = A1 * (2 * i / n - 1), u = V(bow(x, 15.2, 13.5)) - 0.55, slant = 2 * (15.2 - 13.5) * x / A1 ** 2, top = low + up(u) + 0.35, foot = plate + 0.75 * up(u) + 0.02, c = (top + foot) / 2, r = (top - foot) / 2;
        rows.push(Array.from({ length: m + 1 }, (_, j) => { const a = -Math.PI / 2 + Math.PI * j / m, t = Math.cos(a), k = Math.sin(a); return W.B.polished.v(W.at(x, u + 1.35 * t, c + r * k), W.dir(u, slant * t, t, k * 1.35 / r), 1, [x, a]); })); }
      W.B.polished.sheet(rows); }
    for (const s of [1, -1]) {      // its two sides, with the notch the pushers' catch falls into
      W.cheek({ outline: rounded([[V(1), plate + 0.1, 0.3], [V(1), 1.9, 0.5], [V(3), 1.9, 0.5], [V(3.4), 0.2, 0.4], [V(6.9), 0.2, 0.2], [V(6.9), 1.4, 0.4], [V(13.4), 1.4, 0.6], [V(13.6), plate + 1, 0.3], [V(13.2), plate + 0.1, 0.3]]), x0: s * A, x1: s * A1, skins: ['polished', 'polished', 'polished'] });
    }
    // the stud on the web, through a hole of the strap
    { const hole = S.long.holes[o.inUse], u = V(9.25), top = S.faces(S.sP).top + 0.35; if (Math.abs(S.long.lengthAt(2 * S.half - u) - hole) > 0.35) W.miss = `the stud is ${(S.long.lengthAt(2 * S.half - u) - hole).toFixed(2)} off its hole`;
      const q = W.at(0, u, 0), f = S.base(u), F0 = { p: (a, b, k) => [q[0] + b, q[1] + a * f.T[0] + k * f.N[0], q[2] + a * f.T[1] + k * f.N[1]], d: (a, b, k) => [b, a * f.T[0] + k * f.N[0], a * f.T[1] + k * f.N[1]] };
      knob(W.B.polished, F0, 0, 0.62, [[[0, low - 0.1], [0, top - 0.3]], [[0, top - 0.3], [0.1, top - 0.08], [0.3, top]]], { n: 9 }); }
    // --- the blades
    const mid = (u) => S.lift(u) - S.faces(u).under - o.gap - o.blade / 2, t = o.blade / 2 - 0.06, H = S.hingeU, hh = mid(H), blade = { top: (u) => mid(u) + t, low: (u) => mid(u) - t, skins: ['polished', 'polished', 'polished'], e: 0.2, step: 0.7 };
    const end = bar - 1.2;
    for (const s of [1, -1]) {      // the outer pair, spreading into feet that go round the strap to the stirrup's sides
      const f = [[1.72, H + 0.5], [3.65, H + 0.5], [3.65, end - 8], [4.0, end - 5], [5.2, end - 2.6], [7.4, end - 0.9], [A1, end - 0.4, 0.3], [A1, end + 2, 0.3], [6, end + 2], [2.6, end + 1.4, 0.8], [1.9, end - 1.5], [1.72, end - 4]];
      W.slab({ ...blade, outline: rounded(f.map(([x, u, r]) => [s * x, u, r])) });
    }
    W.slab({ ...blade, outline: [[1.6, H + 0.5], [1.6, bar + 0.4], [-1.6, bar + 0.4], [-1.6, H + 0.5]], low: (u) => mid(u) - t, top: (u) => mid(u) + t });
    hinge(W, H, hh, 0.78, [[-3.65, -1.72], [-1.62, 1.62], [1.72, 3.65]]);
    // the cover's inner bar, which the middle blade turns on, and the bar the leather is held by
    W.rod('polished', bar + 2.7, h - 0.55, [[[-F, 0.72], [F, 0.72]]]); W.rod('polished', bar, h, [[[-F, 0.4], [F, 0.4]]]);
    W.slab({ ...blade, outline: [[1.6, bar + 0.2], [1.6, bar + 2.7], [-1.6, bar + 2.7], [-1.6, bar + 0.2]], top: (u) => mid(bar) + t + 0.75 * smooth((u - bar - 0.2) / 2), low: (u) => mid(bar) - t + 0.75 * smooth((u - bar - 0.2) / 2) });
  }

  function medium(W) {
    const bar = o.at, bar2 = bar + o.between, w = S.width(bar) / 2, h = 2 * o.foldR, f = S.faces(bar), X0 = w + 0.15, X1 = X0 + 0.75, R = 1.5;
    const top = h + f.top + 0.12 + 0.6, under = -f.top - 0.08, A = [under, under - 0.68], B = [A[1] - 0.08, A[1] - 0.84];
    const cover = (u) => top - 0.5 * ((u - (bar + bar2) / 2) / 7.8) ** 4 * 0.6;
    W.slab({ outline: rounded(both([[X1 + 0.35, bar - 1.75, 4.2], [X1 + 0.35, bar2 + 1.75, 4.2]]), 10), top: cover, low: (u) => cover(u) - 0.6, e: 0.2, skins: ['satin', 'dark', 'polished'], step: 0.7 });
    for (const u of [bar, bar2]) W.rod('polished', u, o.foldR, [[[-X0 - 0.1, 0.26], [X0 + 0.1, 0.26]]]);
    const H = S.hingeU, hh = 0.1, ease = (u) => smooth((u - H + 0.5) / 4.6), run = (a, k) => (u) => hh + (k ? 0.42 : -0.42) + (a[k ? 0 : 1] - hh - (k ? 0.42 : -0.42)) * ease(u);
    const skins = ['polished', 'satin', 'polished'], T0 = bar + 1, T1 = bar + 5.5, P0 = bar + 5.9, P1 = bar + 10.3;      // [R] the two feet, as seen from the cover's end
    // the lower blade: a tongue in the middle barrel, wider under the tail, its foot across the strap; Cartier shows through the other's slot
    const wide = 9.6, mark = shapes(SCRIPT.map((l) => l.map(([a, b]) => [b * wide, H + 17.8 + a * wide])));
    W.slab({ outline: rounded(both([[1.12, H + 0.4], [1.12, H + 5], [4, H + 9], [4, T0 - 6.5], [4.8, T0 - 3], [6, T0 - 1], [X1 - 0.6, T0], [X1 - 0.6, T1], [0, T1]].slice(0, -1))), top: run(A, 1), low: run(A, 0), skins: ['polished', 'satin', 'polished'], cuts: mark, floor: 'cut' });
    // the upper blade: two barrels, a long slot, then a plate across with a small window
    const outline = rounded(both([[3.2, H + 0.4], [3.35, H + 4], [3.35, T0 - 3.5], [3.9, T0 + 0.6], [5.2, P0 - 1.2], [6.4, P0 - 0.2], [X1 - R, P0], [X1 - R, P1]])), notch = [];
    outline.push([-1.18, H + 0.4], [-1.18, H + 4.6], [-0.7, H + 5.4], [0.7, H + 5.4], [1.18, H + 4.6], [1.18, H + 0.4]);
    W.slab({ outline, holes: [rounded([[1, H + 11.2, 0.98], [1, H + 23.2, 0.98], [-1, H + 23.2, 0.98], [-1, H + 11.2, 0.98]], 8), rounded([[1.55, T1 - 1.75, 0.2], [1.55, T1 - 0.05, 0.2], [-1.55, T1 - 0.05, 0.2], [-1.55, T1 - 1.75, 0.2]])], top: run(B, 1), low: run(B, 0), skins, e: 0.14 });
    { const q = W.at(0, T1 - 0.9, B[1]), b = S.base(T1 - 0.9), K = { p: (a, c, k) => [q[0] + a, q[1] + c * b.T[0] - k * b.N[0], q[2] + c * b.T[1] - k * b.N[1]], d: (a, c, k) => [a, c * b.T[0] - k * b.N[0], c * b.T[1] - k * b.N[1]] };
      knob(W.B.polished, K, 0.85, 0.42, [[[0, -0.8], [0, -0.1]], [[0, -0.1], [0.12, 0.05]]], { n: 6 }); }
    // the feet turn up beside the strap to the cover
    for (const s of [1, -1]) for (const [a, b, [t0, t1], r] of [[T0, T1, A, 0.8], [P0, P1, B, R]]) {
      const Q = Array.from({ length: 9 }, (_, i) => i / 8 * Math.PI / 2), rin = Math.max(0.05, r - (t0 - t1)), cx = X1 - r, ch = t1 + r, out = [...Q.map((q) => [cx + r * Math.sin(q), ch - r * Math.cos(q), Math.sin(q), -Math.cos(q)]), [X1, cover(a) - 0.55, 1, 0]], inn = [...Q.map((q) => [cx + rin * Math.sin(q), ch - rin * Math.cos(q), -Math.sin(q), Math.cos(q)]), [cx + rin, cover(a) - 0.55, -1, 0]];
      for (const [line, k] of [[out, 1], [inn, 0.5]]) W.B.polished.sheet(line.map(([x, y, nx, ny]) => [a, b].map((u) => W.B.polished.v(W.at(s * x, u, y), W.dir(u, s * nx, 0, ny), k, [u, y]))));
      for (const [u, t] of [[a, -1], [b, 1]]) W.B.polished.sheet([out, inn].map((line) => line.map(([x, y]) => W.B.polished.v(W.at(s * x, u, y), W.dir(u, 0, t, 0), 0.9, [x, y]))));
      if (r < 1) for (const u of [a + 1.1, b - 1]) ring(W.B.dark, W.knobAt(s * X1, u, 1.6), 0, 0.01, 0.3, 0.01);      // [R] the ends of two pins
      else ring(W.B.dark, W.knobAt(s * X1, (a + b) / 2, 1.6), 0, 0.01, 0.42, 0.01);
    }
    hinge(W, H, hh, 0.78, [[-3.2, -1.2], [-1.1, 1.1], [1.2, 3.2]]);
  }

  function buildBuckle({ M, metals, model, report }) {
    const W = works(S.base, ['satin', 'polished', 'cut', 'dark']), metal = metals.buckle(model.metal);
    if (o.kind === 'fold') large(W); else medium(W);
    if (W.miss && report) report.warnings?.push(`buckle: ${W.miss}`);
    return freeing(groupOf('buckle', ...W.meshes('buckle', { satin: metal.satinAO, polished: metal.polishedAO, cut: metal.engraved, dark: M.dark })), []);
  }
  return { buildBuckle };
}
