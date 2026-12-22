// The 6190's Bonklip bracelet as numbers: two ladders of steel rungs joined by flat wire loops. Pure maths (no three.js,
// no canvas), so it loads in node and is checked before anything is modelled. bracelet.js (rungs, loops, ring, the bars at
// the lugs) and clasp.js both build from solveBand().
//
// How it closes, from the maker's film and still pictures (research/watch3d/serica-6190.md): the short ladder hangs from
// the 12 o'clock lugs and ends in a ring. The long ladder comes from the 6 o'clock lugs, goes round under the wrist, up
// through the ring, folds back over the ring's bar and runs down again outside itself; the clasp at its end hooks into any
// of its own rungs. So between the ring and the clasp the bracelet is double, and its size is set by where the clasp
// hooks. The last rungs of the long ladder are fitted the other way up, so that they show their faces once folded.
//
// Everything hangs on the hook line: the middle of the wires where they lie in the inner ladder's hooks. Seen from the
// 3 o'clock side it starts at the 12 o'clock lug (s = 0), goes round under the wrist and ends at the 6 o'clock lug.
// `at(s, d)` gives a place on it, d mm further out from the wrist.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

/** Written figures, mm. [M] maker, [R] read off the maker's pictures, [E] estimate. */
export const BAND = {
  pitch: 3.85,          // [R] rung to rung with the ladder pulled straight, as worn; 3.6 lying slack
  hooks: 1.6,           // [R] between a rung's two hooks; so a loop spans pitch - hooks = 2.25
  plate: 2.65,          // [R] a rung along the bracelet
  width: 17.2,          // [M] 17, [R] 17.2: a rung across; the ladders do not taper
  over: 19.2,           // [M] 19, [R] 19.2: over the loops
  wire: 0.62,           // [E] the loops' thickness (side picture 0.6 to 0.75)
  hook: 0.53,           // [R] the hooks reach this far on the far side of the wires
  cover: 0.92,          // [R] a rung's face is this far on the near side of them: 1.45 thick
  sheet: 0.3,           // [E]
  bar: [21.5, -1.1],    // [R] (y, z) of the bar between the lugs
  barR: 1.5,            // [R] 3.0 across
  barLen: 19.9,         // [R], [M] 20
  barHook: 2.74,        // [R] from the bar's middle to the hook on it
  barAngle: -32 * DEG,  // [E] how far the bar's strip has turned down, worn
  heading0: -53 * DEG,  // [E] the ladder leaves the lug this steeply on a wrist
  short: 8,             // [R] rungs from the 12 o'clock bar to the ring, counted on two pictures
  total: 41,            // [R] rungs of the long ladder, counted on the bracelet's own picture (21 seen below the clasp, 8
                        // in front, the rest behind); laid out at its longest that makes 235 mm, and the maker says 240
  turned: 15,           // [R] of them the last this many are the other way up
  front: 10,            // the rungs between ring and clasp: where the wearer hooks it. 10 fits a wrist of 193 mm
  ring: 4.0,            // [R] from the last short rung's middle to the ring's bar
  ringW: 20.5,          // [R] over its two ears
  ringBarR: 0.31,       // [R]
  lift: 1.75,           // [R] the outer row's hook line lies this much further out than the inner one's (1.7)
  frontPitch: [3.6, 3.9],   // the folded part may lie a little slack: solved so that the clasp meets a rung
  // the shape of the wrist's side view, for kit/loop.js, fitted to the wrist of kit/wrist-fit.js
  peak: -0.22, spread: 0.2, second: 1.75, peak2: 0.61, spread2: 0.217, base: 0.14,
};

/** The clasp along the line, mm from the edge of its neck, [R] the maker's flat pictures (38 px/mm). */
export const CLASP = {
  neckW: 17.2, neck: 1.5,     // as narrow as a rung where it takes the last loop...
  coverW: 20,                 // [M] 20 ...then as wide as the bar at the lugs
  cover: 10.95,               // to the free edge
  groove: 4.75, grooveW: 2.1, // middle and width of the groove pressed across it
  pin: 3.1, pinR: 0.57,       // the slotted hinge pin in each polished cheek
  badgeW: 9.0, badgeH: 5.2, badge: 9.8,   // six-sided, long way across; its middle
  end: 14.8,                  // the hook plate's end, beyond which it turns back under itself
  hold: 1.9,                  // the held rung's middle is this far before that end
};

const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Lay the bracelet. Returns { L, at, line, short, inner, turn, front, bars, loops, ring, clasp, failures, summary }:
 *  at(s, d)   place [y, z, heading] on the hook line at s, d further out; heading runs the way s rises
 *  short, inner, front, turn   rungs, each { y, z, h, out, hooks: [[y, z], [y, z]] }: h runs from the first hook to the
 *             second, and the rung's face points to out * (-sin h, cos h). inner runs from the ring to the 6 o'clock bar;
 *             turn is the one rung that lies in the fold; front runs from the ring to the clasp
 *  bars       the two pieces at the lugs: { bar: [y, z], hook: [y, z], h } with h from bar to hook
 *  loops      wire loops, each { a: [y, z], b: [y, z] }, the two hooks it joins
 *  ring       { bar: [y, z], s, d, from }: its bar, and the last short rung it is fixed to
 *  clasp      { s0, s1 }: from the edge of its neck to the end of its hook plate, along the line */
export function solveBand(o = BAND) {
  const failures = [], half = o.hooks / 2, span = o.pitch - o.hooks, first = span + half;
  const h0 = [o.bar[0] + o.barHook * Math.cos(o.barAngle), o.bar[1] + o.barHook * Math.sin(o.barAngle)];
  const steps = 60, nInner = o.total - o.front - 1;
  let L, line;
  const shape = (length) => {
    const p = length / 2 / (steps + 0.5);
    L = solveLoop({ ...o, segments: steps, pitch: p, head: p / 2, pin0: h0, maxTurn: 12 * DEG });
    const all = [...L.pins, ...L.pins.slice().reverse().map(([y, z]) => [-y, z])], s = [0];
    for (let i = 1; i < all.length; i++) s.push(s[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
    line = { p: all, s, length: s[s.length - 1] };
  };
  const dir = (k) => { const { p } = line, q = p[Math.max(0, k - 1)], r = p[Math.min(p.length - 1, k + 1)]; return Math.atan2(r[1] - q[1], r[0] - q[0]); };
  const at = (s, d = 0) => {
    const { p, s: a } = line, v = Math.min(line.length, Math.max(0, s));
    let i = 0, j = a.length - 1;
    while (j - i > 1) { const m = (i + j) >> 1; if (a[m] <= v) i = m; else j = m; }
    const t = (v - a[i]) / (a[j] - a[i]), h1 = dir(i);
    let h2 = dir(j);
    if (h2 - h1 > Math.PI) h2 -= 2 * Math.PI; else if (h2 - h1 < -Math.PI) h2 += 2 * Math.PI;
    const h = h1 + (h2 - h1) * t;
    return [p[i][0] + (p[j][0] - p[i][0]) * t - Math.sin(h) * d, p[i][1] + (p[j][1] - p[i][1]) * t + Math.cos(h) * d, h];
  };
  // From the place `from`, the s where the path f is exactly `step` away from it, ahead (way 1) or behind (-1) of s.
  const walk = (f, from, s, step, way = 1) => {
    let lo = s, hi = s + way * step * 1.8;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, b = f(m); if (Math.hypot(b[0] - from[0], b[1] - from[1]) < step) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const rung = ([y, z, h], out = 1) => { const c = Math.cos(h) * half, q = Math.sin(h) * half; return { y, z, h, out, hooks: [[y - c, z - q], [y + c, z + q]] }; };
  // A run of n rungs along the path f from s, the first `lead` away from the place `from`, the rest `pitch` apart.
  const run = (f, from, s, n, lead, pitch, way = 1) => {
    const list = [], places = [];
    let last = from, v = s;
    for (let k = 0; k < n; k++) { v = walk(f, last, v, k ? pitch : lead, way); last = f(v); list.push(rung(last)); places.push(v); }
    return { list, places };
  };

  // The short ladder rises a little to the ring, which stands between the two rows.
  const mid = o.lift / 2, sRingGuess = first + (o.short - 1) * o.pitch + o.ring;
  const outer = (s) => at(s, mid * 0.6 * smooth((s - sRingGuess * 0.45) / (sRingGuess * 0.5)));
  let total = 2 * first + (o.short + nInner - 1) * o.pitch + o.ring, short, inner, turn, sBar, sFold;
  const clear = o.hook + o.ringBarR + 0.1;                        // the fold's hooks lie this far above the ring's bar
  for (let round = 0; round < 12; round++) {
    shape(total);
    short = run(outer, at(0), 0, o.short, first, o.pitch);
    sBar = short.places[o.short - 1] + o.ring;
    sFold = sBar - clear;
    const [y, z, h] = at(sFold, mid);
    turn = rung([y, z, h + Math.PI / 2]);
    inner = run(at, turn.hooks[0], sFold, nInner, first, o.pitch);
    const end = inner.list[nInner - 1].hooks[1], bar = at(line.length);
    const off = Math.hypot(end[0] - bar[0], end[1] - bar[1]) - span;   // the last loop must reach the bar's hook exactly
    if (Math.abs(off) < 1e-6) break;
    total -= off;
  }
  inner.list.forEach((r, k) => { if (o.front + 1 + k < o.turned) r.out = -1; });
  // The folded part: its pitch, inside what the hooks give, is the one that brings the clasp's hook onto a rung.
  const over = (s) => at(s, o.lift);
  const folded = (pitch) => {
    const f = run(over, turn.hooks[1], sFold, o.front, first, pitch);
    const neckHook = walk(over, over(f.places[o.front - 1]), f.places[o.front - 1], half + span);
    const s0 = neckHook - (o.plate - o.hooks) / 2;
    return { ...f, neckHook, s0, s1: s0 + CLASP.end };
  };
  let front = null, held = -1;
  for (let i = 0; i <= 300 && !front; i++) {
    // from the pulled end down to the slack one, the first pitch that lands on a rung
    const pitch = o.frontPitch[1] - (o.frontPitch[1] - o.frontPitch[0]) * i / 300, f = folded(pitch), want = f.s1 - CLASP.hold;
    const k = inner.places.findIndex(s => Math.abs(s - want) < 0.05);
    if (k >= 0) { front = { ...f, pitch }; held = k; }
  }
  if (!front) { failures.push('the clasp meets no rung within the slack of the hooks'); front = { ...folded(o.pitch), pitch: o.pitch }; }

  const bars = [1, -1].map(sg => ({ bar: [sg * o.bar[0], o.bar[1]], hook: [sg * h0[0], h0[1]], h: Math.atan2(h0[1] - o.bar[1], sg * (h0[0] - o.bar[0])) }));
  const loops = [{ a: bars[0].hook, b: short.list[0].hooks[0] }];
  const chain = (list) => { for (let k = 1; k < list.length; k++) loops.push({ a: list[k - 1].hooks[1], b: list[k].hooks[0] }); };
  chain(short.list); chain(inner.list); chain(front.list);
  loops.push({ a: turn.hooks[0], b: inner.list[0].hooks[0] }, { a: turn.hooks[1], b: front.list[0].hooks[0] });
  loops.push({ a: inner.list[nInner - 1].hooks[1], b: bars[1].hook }, { a: front.list[o.front - 1].hooks[1], b: over(front.neckHook).slice(0, 2) });
  const ring = { bar: at(sBar, mid).slice(0, 2), h: at(sBar)[2], s: sBar, d: mid, from: short.list[o.short - 1] };

  // --- checks ---
  failures.push(...checkLoop(L));
  loops.forEach((q, i) => { const d = Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]); if (d > span + 0.12 || d < span - 0.36) failures.push(`loop ${i} spans ${d.toFixed(2)}, not ${span.toFixed(2)}`); });
  const face = (r, e, d) => [r.y + Math.cos(r.h) * e - Math.sin(r.h) * d * r.out, r.z + Math.sin(r.h) * e + Math.cos(r.h) * d * r.out];
  const gaps = [];
  let bend = 0;
  for (const list of [short.list, inner.list, front.list]) for (let k = 1; k < list.length; k++) {
    if (list[k].out !== list[k - 1].out) continue;
    const a = face(list[k - 1], o.plate / 2, o.cover), b = face(list[k], -o.plate / 2, o.cover), g = Math.hypot(a[0] - b[0], a[1] - b[1]);
    gaps.push(g);
    bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(list[k].h - list[k - 1].h), Math.cos(list[k].h - list[k - 1].h))) / DEG);
    if (g < 0.7 || g > 2.2) failures.push(`two rungs are ${g.toFixed(2)} apart`);
  }
  if (bend > 24) failures.push(`a rung turns ${bend.toFixed(1)} degrees on the next`);
  if (o.over > D.lugGap - 0.4) failures.push('the ladder is wider than the gap between the lugs');
  if (o.over > o.ringW - 0.8) failures.push('the ladder does not go through the ring');
  if (o.lift < o.hook + o.cover + 0.1) failures.push('the outer row runs into the inner one');
  if (o.bar[0] - o.barR < D.bezelR + 0.2) failures.push('the bar reaches the bezel');
  for (const r of [...short.list, ...inner.list]) if (r.z + o.cover > D.backZ - 0.2 && Math.abs(r.y) < D.stepR + 1) failures.push(`a rung sits under the case at y ${r.y.toFixed(1)}`);
  const a = over(front.s0), b = over(front.s1), tilt = Math.atan2(b[1] - a[1], a[0] - b[0]) / DEG;
  if (Math.abs(tilt) > 12) failures.push(`the clasp tilts ${tilt.toFixed(1)} degrees under the wrist`);
  const all = [...short.list, ...inner.list], two = (v) => +v.toFixed(2);
  const summary = {
    failures, rungs: { short: o.short, long: o.total, front: o.front, inner: nInner, turned: o.turned }, frontPitch: two(front.pitch), held,
    pin0: h0.map(two), seam: at(front.s0, o.lift).slice(0, 2).map(two), line: two(line.length), wrist: two(line.length + 2 * h0[0] - 2 * Math.PI * o.cover),
    widest: two(Math.max(...all.map(r => Math.abs(r.y)))), lowest: two(Math.min(...all.map(r => r.z))), bendDeg: two(bend),
    gap: [two(Math.min(...gaps)), two(Math.max(...gaps))], ring: ring.bar.map(two),
    clasp: { from: a.slice(0, 2).map(two), to: b.slice(0, 2).map(two), tiltDeg: two(tilt) },
  };
  return { L, at, line, short: short.list, inner: inner.list, turn, front: front.list, bars, loops, ring, clasp: { s0: front.s0, s1: front.s1, held: inner.list[held] }, failures, summary };
}
