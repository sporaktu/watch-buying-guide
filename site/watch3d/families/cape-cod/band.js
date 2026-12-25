// The path of the Cape Cod's strap, once or twice round the wrist, as numbers: no three.js here, node loads this.
//
// Two pieces. The short one hangs from the bar at 12 and carries the buckle and two keepers. The long one hangs from the bar at 6 and
// has the holes. Single tour: down the 6 side and through the buckle. Double tour [maker's pictures]: under the wrist, up the 12 side
// beside the watch, over the wrist on the 9 o'clock side of the case, down the 6 side and then through the buckle. Under the wrist the
// buckled pair lies on the first turn, and the two cross there.
//
// The wrist's outline is one closed curve in the (y, z) plane, counted by q: mm along it from under the middle of the watch, to 12,
// under the wrist and up to 6. Near the watch a piece that hangs from a bar runs straight from it to where it first lies on the
// outline (it "sets off"); anywhere else a strap lies on the outline itself. A strap is never flat in (q, x): the double tour goes round
// as a screw does, so its width is laid off square to its own direction.
//
//   piece.length, piece.half(s), piece.thick(s)   s: mm along the leather from the middle of its bar
//   piece.point(s, v, w)    [x, y, z] of the place v mm across (+ is towards 3 o'clock) and w mm above the leather's underside
//   band.buckle.point(a, v, w)   the same from the pin that holds the buckle: a mm along, + towards the front rail (away from the
//                           keepers), w above what the buckled pair lies on
//   band.holes              the holes of the long piece, as s; the one the tongue is in is band.hole
export const DEG = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const STEP = 0.1;

/** The outline: a closed curve, flat on top as a wrist is, rounder below. */
function outline({ girth, wide, top, nTop, nBelow }) {
  const make = (a) => {
    const b = a / wide, half = [];
    for (let i = 0; i <= 3000; i++) {
      const t = i / 3000 * Math.PI, c = Math.cos(t), n = c > 0 ? nTop : nBelow;
      half.push([a * Math.sin(t) ** (2 / n), top - b + Math.sign(c) * b * Math.abs(c) ** (2 / n)]);
    }
    let l = 0; const at = [0];
    for (let i = 1; i < half.length; i++) at.push(l += Math.hypot(half[i][0] - half[i - 1][0], half[i][1] - half[i - 1][1]));
    return { half, at, l, a, b };
  };
  let lo = 10, hi = 60;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (make(m).l * 2 < girth) lo = m; else hi = m; }
  const { half, at, l, a, b } = make(hi), n = Math.round(l / STEP), p = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = l * i / n; while (k < at.length - 2 && at[k + 1] < s) k++;
    const f = (s - at[k]) / (at[k + 1] - at[k] || 1); p.push([half[k][0] + (half[k + 1][0] - half[k][0]) * f, half[k][1] + (half[k + 1][1] - half[k][1]) * f]);
  }
  const step = l / n;
  /** [y, z, and the way out of the loop] at q, for any q. */
  const on = (q) => {
    let t = q % (2 * l); if (t < 0) t += 2 * l;
    const back = t > l; if (back) t = 2 * l - t;
    const f = Math.min(n - 1e-6, t / step), i = Math.floor(f), k = f - i, u = p[i], v = p[i + 1];
    const A = p[Math.max(0, i - 8)], B = p[Math.min(n, i + 9)]; let ty = B[0] - A[0], tz = B[1] - A[1];
    if (i < 8) { ty = B[0] + p[8 - i][0]; tz = B[1] - p[8 - i][1]; }             // across the middle line it is its own mirror image
    if (i + 9 > n) { const M = p[2 * n - i - 9]; ty = -M[0] - A[0]; tz = M[1] - A[1]; }
    const g = Math.hypot(ty, tz) || 1, y = u[0] + (v[0] - u[0]) * k, z = u[1] + (v[1] - u[1]) * k;
    return back ? [-y, z, tz / g, ty / g] : [y, z, -tz / g, ty / g];
  };
  return { on, half: l, girth: 2 * l, a, b, p, step };
}

/** What hangs from the bars, of whatever kind: the outline for the measures T, and the way a piece sets off to it from the bar at 12, in a
 *  straight line from under the bar to where it first touches. q0: the bar, as a q; qTouch: that place; setOff(q), and mirrored() for 6. */
export function hang(T) {
  const O = outline(T);
  const from = [T.barY - T.barDrop * Math.sin(T.barLean * DEG), T.barZ - T.barDrop * Math.cos(T.barLean * DEG)];
  let touch = 0, best = -Infinity;
  O.p.forEach(([y, z], i) => { if (y > from[0] + 1 && z > O.p[O.p.length - 1][1] / 2) { const m = (z - from[1]) / (y - from[0]); if (m > best) { best = m; touch = i; } } });
  const qTouch = touch * O.step, off = O.p[touch], run = Math.hypot(off[0] - from[0], off[1] - from[1]), q0 = qTouch - run;   // q0: the bar, as a q
  const ty = (off[0] - from[0]) / run, tz = (off[1] - from[1]) / run;
  const setOff = (q) => (q >= qTouch ? O.on(q) : [from[0] + ty * (q - q0), from[1] + tz * (q - q0), -tz, ty]);
  const mirrored = ([y, z, ny, nz]) => [-y, z, -ny, nz];
  return { O, q0, qTouch, slope: best, setOff, mirrored };
}

/** strap: the family's measures of a strap (size.strap), tour: 'single' or 'double'. */
export function solveBand(strap, tour) {
  const T = { ...strap, ...strap[tour] }, { O, q0, qTouch, slope: falls, setOff, mirrored } = hang(T), L = O.girth, failures = [], double = tour === 'double';
  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(qTouch > 0 && falls < -0.1 && falls > -3, `the strap sets off at a slope of ${falls.toFixed(2)}`);

  // --- how wide and thick, by the mm along the leather
  const half = (s) => T.half0 + (T.half1 - T.half0) * smooth((s - 4) / (T.taper - 4));
  const thick = (s) => T.thick0 + (T.thick1 - T.thick0) * smooth((s - 6) / 40);

  // --- how far to the side: a screw. The first turn goes from under the watch at 6 out to beside it at 12, the second comes back
  const side = double ? -(T.caseHalf + T.gap + T.half1) : 0, span = L - 2 * q0;
  const turn = (t) => { const c = clamp(t); return c - T.even * Math.sin(2 * Math.PI * c) / (2 * Math.PI); };
  const out = (q) => side * turn((q - q0 - T.straight) / (span - 2 * T.straight));               // of the pair, at q; the first turn is out(L - q)
  const slope = (q) => (out(q + 0.05) - out(q - 0.05)) / 0.1;

  // --- what the pair lies on: the first turn where that is under it, else the wrist. Leather is stiff across: it tilts before it climbs
  const AIR = 0.05;
  const under = (q, v) => {
    if (!double) return 0;
    const d = out(L - q) - out(q), w = 2 * T.half1, t1 = thick(60) + AIR, a = Math.abs(d), f = clamp(1 - a / w);
    const near = smooth((w + 7 - a) / 5.5), far = smooth(f / 0.36), high = near * (1 + f * (1 - far) / Math.max(0.3, 1 - f) * 0.9);
    const e = clamp(v / T.half1 * Math.sign(d || 1), -1, 1);                                     // +1 at the edge towards the first turn
    return t1 * (far + (high - far) * (1 + e) / 2);
  };

  // --- the buckled pair: the pin, the buckle and the keepers
  const pin = q0 + T.pin, bar = pin + T.barA, holeQ = bar - T.tongueA;
  // the long piece over the short one: how high its underside is over what the pair lies on
  const over = (q, s) => {
    const flat = thick(q - q0) + AIR, bump = T.pinLoop + AIR;                                   // on the short one; over its fold round the pin
    if (q <= pin - T.foldA) return flat;
    if (q <= pin) return flat + (bump - flat) * smooth((q - pin + T.foldA) / (T.foldA - 0.8));
    return bump * (1 - smooth((q - pin - 0.6) / T.fall));
  };

  // --- the pieces as lists of places: { q, x, dq, dx (its direction), h(v) }, one every STEP of leather
  const lay = (list) => {
    let s = 0; const out_ = [{ ...list[0], s: 0 }];
    for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; s += Math.hypot(b.q - a.q, b.x - a.x); out_.push({ ...b, s }); }
    return out_;
  };
  const walk = (a, b, f) => { const n = Math.ceil(Math.abs(b - a) / STEP), r = []; for (let i = 0; i <= n; i++) r.push(f(a + (b - a) * i / n)); return r; };
  const shortList = lay(walk(q0, pin, (q) => ({ q, x: out(q), h: (v) => under(q, v), set: 12 })));
  const second = (q) => ({ q, x: out(q), h: (v) => under(q, v) + over(q), set: q < qTouch ? 12 : 0 });
  const tailQ = pin - T.tail;
  const longList = lay(double
    ? [...walk(L - q0, q0, (q) => ({ q, x: out(L - q), h: () => 0, set: q > L - qTouch ? 6 : 0 })),
      ...walk(q0 - STEP, -q0 + STEP, (q) => ({ q, x: side, h: () => 0, set: 0 })),
      ...walk(-q0, tailQ - L, (q) => ({ ...second(q + L), q }))]
    : walk(L - q0, tailQ, (q) => ({ ...second(q), set: q > L - qTouch ? 6 : 0 })));

  const base = (q, set) => (set === 12 ? setOff(q) : set === 6 ? mirrored(setOff(L - q)) : O.on(q));
  const piece = (name, list) => {
    const n = list.length - 1, length = list[n].s;
    /** The place on its middle line: where it is, and its direction there, over 3 mm so that a bend is a bend. */
    const at = (s) => {
      let lo = 0, hi = n; const t = clamp(s, 0, length); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m].s < t) lo = m; else hi = m; }
      const a = list[lo], b = list[hi], k = b.s > a.s ? (t - a.s) / (b.s - a.s) : 0, i = Math.max(0, lo - 12), j = Math.min(n, hi + 12), l = list[j].s - list[i].s || 1;
      const past = s - t, dq = (list[j].q - list[i].q) / l, dx = (list[j].x - list[i].x) / l, g = Math.hypot(dq, dx) || 1;
      return { q: a.q + (b.q - a.q) * k + past * dq / g, x: a.x + (b.x - a.x) * k + past * dx / g, dq: dq / g, dx: dx / g, a, b, k };
    };
    const point = (s, v, w) => {
      const c = at(s), q = c.q - v * c.dx * Math.sign(c.dq || 1), x = c.x + v * Math.abs(c.dq);
      const h = c.a.h(v) * (1 - c.k) + c.b.h(v) * c.k, [y, z, ny, nz] = base(q, c.a.set);
      return [x, y + ny * (h + w), z + nz * (h + w)];
    };
    return { name, length, half, thick: name === 'long' ? thick : thick, at, point, list };
  };
  const short = piece('short', shortList), long = piece('long', longList);
  const sOf = (q) => { let b = long.list[0], m = Infinity; for (const r of long.list) { const d = Math.abs((double ? r.q + L : r.q) - q); if (d < m && (!double || r.q < 0)) { m = d; b = r; } } return b.s; };
  const hole = sOf(holeQ), holes = Array.from({ length: T.holes }, (_, i) => hole + (T.holeAt - i) * -T.holeStep);

  const buckle = {
    at: (a) => { const q = pin + a; return { q, x: out(q), slope: Math.atan(slope(q)) }; },
    point: (a, v, w) => {
      const c = Math.cos(Math.atan(slope(pin + a))), q = pin + a * Math.cos(Math.atan(slope(pin))), t = slope(q) * c;
      const [y, z, ny, nz] = O.on(q - v * t), h = under(q, v);
      return [out(q) + v * c, y + ny * (h + w), z + nz * (h + w)];
    },
  };

  // --- checks
  const last = holes[holes.length - 1];
  need(long.length - Math.max(...holes) > 8, `the last hole is ${(long.length - Math.max(...holes)).toFixed(1)} mm from the point`);
  need(Math.min(...holes) > 0 && last > 0, 'a hole lies off the strap');
  need(Math.abs(long.half(long.length) - T.half1) < 0.01, 'the strap still narrows at its point');
  if (double) {
    need(Math.abs(side) - T.half1 >= T.caseHalf + 0.3, 'the second turn touches the case');
    // the first turn under the pair: measured where the pair really lies, not where the rule above thinks it does
    let worst = Infinity, where = 0;
    for (const p of [short, long]) for (const r of p.list) {
      const q = p === long ? r.q + L : r.q; if (p === long && r.q > -q0) continue;
      for (const v of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => k * T.half1)) {
        const c = p.at(r.s), qq = (p === long ? c.q + L : c.q) - v * c.dx * Math.sign(c.dq || 1), x = c.x + v * Math.abs(c.dq);
        const slant = Math.cos(Math.atan(slope(L - qq))); if (Math.abs(x - out(L - qq)) * slant > T.half1 || qq < q0 || qq > L - q0) continue;
        const air = r.h(v) - thick(60); if (air < worst) { worst = air; where = q; }
      }
    }
    need(worst > -0.12, `the pair runs ${(-worst).toFixed(2)} mm into the first turn at q ${where.toFixed(0)}`);
    const steep = Math.max(...longList.map((r) => Math.abs(long.at(r.s).dx)));
    need(steep < Math.sin(20 * DEG), `the strap goes round ${(Math.asin(steep) / DEG).toFixed(0)} degrees askew`);
    // beside the watch: clear of the short piece and of the long one's own start until both are off the case
    for (const q of [q0, qTouch]) need(Math.abs(out(L - q) - out(q)) > 2 * T.half0 - 0.6, `the two turns touch at q ${q.toFixed(0)}`);
    need(Math.abs(O.on(14)[1]) < 1, `the second turn lies ${(-O.on(14)[1]).toFixed(2)} mm low beside the watch`);
  }
  let bend = Infinity;
  for (const p of [short, long]) for (let s = 1; s < p.length - 1; s += 0.5) {
    const [a, b, c] = [s - 1, s, s + 1].map((t) => p.point(t, 0, 0)), u = Math.atan2(b[2] - a[2], b[1] - a[1]), v = Math.atan2(c[2] - b[2], c[1] - b[1]);
    const d = Math.abs(((v - u + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d > 0) bend = Math.min(bend, 1 / d);
  }
  need(bend > 4, `the strap bends round ${bend.toFixed(1)} mm`);
  return {
    tour, strap: T, outline: O, L, q0, qTouch, pin, bar, side, short, long, buckle, hole, holes, under, over, out, setOff, failures,
    summary: { girth: L, wide: 2 * O.a, deep: 2 * O.b, short: short.length, long: long.length, setsOff: Math.atan(falls) / DEG, bend, side, pinAt: (pin - q0) / span },
  };
}
