// The Heure H's single tour strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops
// and stitches sit. Pure maths, so node loads and checks it. The leather and the buckle both build from one solveStrap(size).
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock bar, u = half at the bottom of
// the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's hidden bar P (u = uP), folded round it; it carries the two loops
//   long piece   from the 6 o'clock bar, by its own s = 2 half - u: under the buckle's front rail and its middle bar, which lies right over the
//                hidden one, with the tang reaching down into a hole, then on the outside of the short piece and under both loops to its point
// [R] read off the maker's flat picture of a strap with this buckle, as shares of the strap's width there (W); [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const SHARE = {
  rail: 0.44, arms: 0.92, tang: 0.27,          // [R] from the middle bar: the front rail one way; the arms' ends and the tang's tip the other
  frame: 1.25,                                 // [R] the buckle's whole width
  holeAt: 0.32, holeStep: 0.40, holeR: 0.057,  // [R] the hole in use from the bar, hole to hole, a hole's radius
  loops: [1.38, 2.32], loopW: 0.42,            // [R] the loops' middles from the bar, and their width along the strap
  tip: 1.12, reach: 3.66,                      // [R] the point's length; the bar to the end of the point
  stitchIn: 0.18, stitch: 0.2,                 // [R] the thread's line from the edge; stitch to stitch
};
const STRAP = {
  pitch: 1, segments: 66, head: 15,            // half the loop is 81: it closes on a wrist of 193 mm, as the site's other straps do
  heading0: -32 * DEG, peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6.5 * DEG,   // [E]
  pinOut: 1.75, pinZ: 1.5,                     // [E] the bar the strap is folded round: this far out from the steel over the glass, and its height
  taper: 70, narrow: 0.86,                     // [E] the width at the buckle as a share of the width at the case
  top: 1.05, under: 0.95, endTop: 0.9, endUnder: 0.8, foldR: 1.35, gap: 0.08,                     // [E] flat, hardly padded
  short: 72, holes: 6, inUse: 2,               // [E] the piece's length; six holes, the third in use
  blunt: 0.12,                                 // [E] half the width left at the very end of the point
  alongMax: 14.2,                              // [E] a wider strap has a wider buckle, not a longer one: lengths along it stop growing here
};

// The double tour: the long piece goes once more round the wrist. It passes beside the case on the 9 o'clock side, away from the crown, and
// crosses over itself once, low on the 6 o'clock side. The maker's strap gives the widths and the buckle; its way round is an estimate [E].
const TWICE = {
  join: 14,                                    // where the second turn leaves the single strap's curve to pass beside the case
  beside: 1.2,                                 // the air between the feet and the second turn
  first: [14, 80], again: [14, 76],            // along the piece: where the first turn moves aside, and where the second comes back
  ramp: 13, air: 0.12,                         // how gently the second turn climbs over the first; the air between them
};

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** S: all the leather and the buckle need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(size, spec = {}) {
  const { D } = size, o = { ...STRAP, ...size.own('band', 'STRAP', {}), ...spec };
  const L = solveLoop({ ...o, pin0: [D.barY + o.pinOut, o.pinZ] }), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head, W = D.strapW * o.narrow;
  const along = Math.min(W, o.alongMax), across = new Set(['frame', 'stitchIn']);
  const B = Object.fromEntries(Object.entries(SHARE).map(([k, v]) => { const m = across.has(k) ? W : along; return [k, Array.isArray(v) ? v.map((x) => x * m) : v * m]; }));
  const uP = o.short, sP = 2 * half - uP, long = sP + B.reach;
  const holeS = Array.from({ length: o.holes }, (_, i) => sP + B.holeAt + (i - o.inUse) * B.holeStep);

  const width = (s) => D.strapW + (W - D.strapW) * smooth(s / o.taper);
  /** Half the long piece's width at s: the taper, then the point, two bowed sides that meet at the end. */
  const longHalf = (s) => { const t = (s - (long - B.tip)) / B.tip; return Math.max(o.blunt, width(s) / 2 * (t <= 0 ? 1 : t >= 1 ? 0 : 1 - t ** 2.1)); };
  const faces = (s) => { const e = smooth((s - 10) / 40); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };

  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    if (u < 0) return { P: [L.pins[0][0] + u * Math.cos(dir[0]), L.pins[0][1] + u * Math.sin(dir[0])], th: dir[0] };
    const k = Math.min(N - 1, Math.floor(u / o.pitch)), f = u / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  /** The closed curve at u: a point, the tangent towards larger u and the normal away from the wrist, all (y, z). */
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  // how far the long piece is lifted off the curve: none, up over the folded bar, then on the short piece
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under, overP = o.foldR + o.gap + faces(sP).under, from = sP - B.rail - 6;
  const lift = (s) => (s <= from ? 0 : s <= sP ? overP * smooth((s - from) / (sP - from)) : onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 6)));
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = T.map((v) => v / n);
    let out = [T[1], -T[0]]; if (out[0] * q.N[0] + out[1] * q.N[1] < 0) out = out.map((v) => -v);
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: out };
  };

  const need = (ok, text) => { if (!ok) failures.push(text); };
  const twice = o.double ? secondTurn() : null;
  function secondTurn() {
    const w = { ...TWICE, ...o.double }, off = D.footX1 + W / 2 + w.beside, a = loop(w.join), rest = 2 * half - w.join, zMid = D.backZ + o.under;
    // over the top of the wrist: one bow from the 12 o'clock side to the 6, its middle resting on the skin beside the case back
    const k = (4 * (zMid - a.P[1])) / -a.T[1], bow = (q) => {
      const h = [2 * q ** 3 - 3 * q ** 2 + 1, q ** 3 - 2 * q ** 2 + q, -2 * q ** 3 + 3 * q ** 2, q ** 3 - q ** 2], d = [6 * q ** 2 - 6 * q, 3 * q ** 2 - 4 * q + 1, 6 * q - 6 * q ** 2, 3 * q ** 2 - 2 * q];
      const A = a.P, M = [-a.T[0] * k, -a.T[1] * k], C = [-a.P[0], a.P[1]], E = [-a.T[0] * k, a.T[1] * k], at = (g) => [0, 1].map((i) => g[0] * A[i] + g[1] * M[i] + g[2] * C[i] + g[3] * E[i]);
      return { P: at(h), V: at(d) };
    };
    const STEPS = 400, run = [0]; for (let i = 1; i <= STEPS; i++) { const p = bow((i - 1) / STEPS).P, q = bow(i / STEPS).P; run.push(run[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    const over = run[STEPS], turn = rest - w.join + over;
    const onBow = (d) => { let i = 1; while (i < STEPS && run[i] < d) i++; const q = bow((i - 1 + (d - run[i - 1]) / (run[i] - run[i - 1])) / STEPS), n = Math.hypot(...q.V), T = q.V.map((v) => v / n); return { P: q.P, T, N: T[0] < 0 ? [T[1], -T[0]] : [-T[1], T[0]] }; };
    const x1 = (s) => -off * smooth((s - w.first[0]) / (w.first[1] - w.first[0])), x2 = (s) => -off * (1 - smooth((s - w.again[0]) / (w.again[1] - w.again[0])));
    const cross = []; for (let s = 0; s < half; s += 0.25) if (Math.abs(x1(s) - x2(s)) < W + 0.8) cross.push(s);
    const c0 = cross[0], c1 = cross[cross.length - 1], high = (s) => faces(s).top + faces(s).under + w.air;
    const climb = (s) => high(s) * Math.min(smooth((s - c0 + w.ramp) / w.ramp), smooth((c1 + w.ramp - s) / w.ramp));
    const line = (s) => {
      if (s <= rest) { const q = loop(2 * half - s); return { P: q.P, T: q.T.map((v) => -v), N: q.N, x: x1(s) }; }
      if (s < rest + over) return { ...onBow(s - rest), x: -off };
      const e = s - turn, f = (v) => { const q = longLine(v), h = climb(v); return [q.P[0] + q.N[0] * h, q.P[1] + q.N[1] * h]; }, q = longLine(e);
      if (climb(e - 0.1) + climb(e + 0.1) === 0) return { ...q, x: x2(e) };
      const m = f(e - 0.05), n = f(e + 0.05), l = Math.hypot(n[0] - m[0], n[1] - m[1]), T = [(n[0] - m[0]) / l, (n[1] - m[1]) / l]; let N1 = [T[1], -T[0]]; if (N1[0] * q.N[0] + N1[1] * q.N[1] < 0) N1 = N1.map((v) => -v);
      return { P: f(e), T, N: N1, x: x2(e) };
    };
    need(k > 0, 'the second turn cannot reach the skin beside the case');
    need(W < off - D.footX1 + W / 2, 'the second turn touches the feet of the H');
    need(c0 - w.ramp > 0 && c1 + w.ramp < sP - B.rail, 'the crossing runs into the case or the buckle');
    need(off - W / 2 > B.frame / 2 + 0.8, 'the second turn touches the buckle');
    need(w.first[0] > D.footY - D.barY + 4 && w.again[0] > D.footY - D.barY + 4, 'the strap moves aside before it has left the feet');
    // the two turns must never share the same place, and nothing may kink
    let near = 9, sharp = 9e9;
    for (let s = 0; s < turn + sP - B.rail; s += 1) {
      const p = line(s), q = line(s + 1), bend = Math.abs(Math.atan2(p.T[0] * q.T[1] - p.T[1] * q.T[0], p.T[0] * q.T[0] + p.T[1] * q.T[1])), step = Math.hypot(q.P[0] - p.P[0], q.P[1] - p.P[1]);
      if (Math.abs(step - 1) > 0.2) { failures.push(`the second turn jumps ${step.toFixed(2)} mm at ${s}`); break; }
      if (bend > 1e-6) sharp = Math.min(sharp, step / bend);
    }
    for (let s = 2; s < sP - B.rail; s += 0.5) { if (Math.abs(x1(s) - x2(s)) >= W) continue; const p = line(s), q = line(s + turn), e = s; near = Math.min(near, (q.P[0] - p.P[0]) * p.N[0] + (q.P[1] - p.P[1]) * p.N[1] - faces(e).top - faces(e).under); }
    need(near > 0.05, `the turns run through each other by ${(-near).toFixed(2)} mm where they cross`);
    need(sharp > 6, `the second turn bends round only ${sharp.toFixed(1)} mm`);
    return { turn, line, off, cross: [c0, c1], summary: { turn: +turn.toFixed(1), off: +off.toFixed(1), cross: [c0, c1], near: +near.toFixed(2), sharp: +sharp.toFixed(1), overZ: +zMid.toFixed(2) } };
  }
  need(o.pinOut - o.foldR >= 0.2, 'the fold at the case runs into the steel over the glass');
  need(D.barY + o.pinOut + o.foldR < D.footY + 0.2, 'the fold stands out past the feet');
  need(o.pinZ + o.foldR < D.topZ - 0.3, 'the fold stands above the feet');
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  const a = loop(uP + B.rail), b = loop(uP - B.arms), l = Math.hypot(b.P[0] - a.P[0], b.P[1] - a.P[1]), m = loop(uP);
  const bend = Math.abs((m.P[0] - a.P[0]) * (b.P[1] - a.P[1]) - (m.P[1] - a.P[1]) * (b.P[0] - a.P[0])) / l;
  need(bend < 1.2, `the strap bends ${bend.toFixed(2)} mm away under the stiff buckle`);
  need(B.loops[1] + B.loopW / 2 < B.reach - B.tip * 0.6, 'the point does not reach through both loops');
  need(uP - B.reach > 14, 'the point runs up beside the case');
  need(holeS[holeS.length - 1] < long - B.tip * 0.75, 'the last hole is in the point');
  for (let u = 4; u < half; u++) { const q = loop(u), y = Math.abs(q.P[0] - q.N[0] * o.under), z = q.P[1] - q.N[1] * o.under; if (y < D.bodyX - 1 && z > D.backZ) { failures.push(`the strap runs into the case back at u ${u}`); break; } }
  const summary = { W: +W.toFixed(2), half, long: +long.toFixed(1), bend: +bend.toFixed(2), bottomZ: +loop(half).P[1].toFixed(1), buckleAt: m.P.map((v) => +v.toFixed(1)), pointEndsAt: +(uP - B.reach).toFixed(1) };
  const S = { o, B, L, W, half, width, longHalf, faces, loop, lift, shortLine: loop, longLine, uP, sP, long, holeS, failures, summary };
  if (!twice) return S;
  const n = twice.turn;
  return { ...S, twice, long: long + n, longLine: twice.line, holeS: holeS.map((s) => s + n), longHalf: (s) => (s < n + sP ? width(s) / 2 : longHalf(s - n)), summary: { ...summary, long: +(long + n).toFixed(1), twice: twice.summary } };
}
