// A strap of the Santos and the Santos-Dumont as numbers: where each half runs round the wrist, how wide and thick it is, where its
// holes, loops and buckle sit. Pure maths (no three.js, no canvas): node checks it. strap.js (leather, rubber) and buckle.js build from one
// solveStrap(), which is how they meet.
//
// Everything lies on or off one closed curve in the (y, z) plane, the base, measured by u in mm: u = 0 at the 12 o'clock bar, u = half at the
// bottom of the wrist, u = 2 half at the 6 o'clock bar. A half of the strap has its own coordinate p, along the leather from its bar (p 0) to
// its end, however it turns: short is the half at 12, long the half at 6. Three ways to close it:
// short and long are { length, path(p) -> { P, T, N }, half(p), holes, lengthAt(q) }: q is how far one has come along the base, at a half's bar 0.
//   'pin'    (Santos-Dumont) short lies on the base and ends round the buckle's bar at u = o.at; long climbs through the buckle and lies on
//            the outside of short, under the loops
//   'fold'   (Santos large) long lies on the base to its tip, its tail against the wrist; short lies over tail and blades and ends at the
//            cover's bar at u = o.at. Between them the blades, `blade(u)`
//   'double' (Santos medium) both halves turn round a bar of the buckle and come back inside themselves, hide towards the wrist
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const SHAPE = { pitch: 1, segments: 67, head: 15, peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 7.5 * DEG, air: 0.05, taper: 70, gap: 0.08, blade: 1.2, tail: 20, tip: 13, holeR: 0.75, foldR: 1.25, loops: [], loopW: 0, loopT: 1.3, rise: 1.5 };

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

export function solveStrap(spec) {
  const o = { ...SHAPE, ...spec }, L = solveLoop({ ...o, pin0: o.bar }), failures = checkLoop(L).slice(), need = (ok, text) => { if (!ok) failures.push(text); };
  const N = o.segments, half = N * o.pitch + o.head, uP = o.at, sP = 2 * half - uP;
  /** Full width at p from a half's bar, before the tip's own shape; a face's height above and below the leather's own line there. */
  const width = (p) => { const a = o.width - 2 * o.air; return a + (o.end - a) * smooth(Math.max(0, p) / o.taper); };
  const faces = (p) => { const e = smooth((p - 12) / 40); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };

  // the base curve
  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    if (u < 0) { const c = Math.cos(dir[0]), s = Math.sin(dir[0]); return { P: [L.pins[0][0] + u * c, L.pins[0][1] + u * s], th: dir[0] }; }
    const k = Math.min(N - 1, Math.floor(u / o.pitch)), f = u / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  /** The base at u: point P, unit tangent T towards larger u, unit normal N away from the wrist, all (y, z). */
  const base = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  /** A line `h(u)` off the base, taken at u, running the way `way` (1 towards larger u, -1 back). */
  const off = (u, h, way = 1) => {
    const q = base(u), l = h(u), d = (h(u + 0.05) - h(u - 0.05)) / 0.1; let T = [q.T[0] + q.N[0] * d, q.T[1] + q.N[1] * d]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    const Nn = T[0] * q.N[1] - T[1] * q.N[0] > 0 ? [-T[1], T[0]] : [T[1], -T[0]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T: way > 0 ? T : [-T[0], -T[1]], N: Nn };
  };
  const zero = () => 0;
  /** A path by true length along the leather: raw(q) is any path from q 0 to `long`, sampled; before 0 and past its end it runs on straight. */
  const measured = (raw, long) => {
    const n = Math.ceil(long / 0.2), q = Array.from({ length: n + 1 }, (_, i) => long * i / n), pts = q.map(raw), s = [0];
    for (let i = 1; i <= n; i++) s.push(s[i - 1] + Math.hypot(pts[i].P[0] - pts[i - 1].P[0], pts[i].P[1] - pts[i - 1].P[1]));
    const length = s[n], on = (e, d) => ({ P: [e.P[0] + e.T[0] * d, e.P[1] + e.T[1] * d], T: e.T, N: e.N });
    /** The length at which the raw path has come to q. */
    const lengthAt = (x) => { const i = Math.min(n - 1, Math.max(0, Math.floor(x / long * n))); return s[i] + (s[i + 1] - s[i]) * (x / long * n - i); };
    return { length, lengthAt, path(p) {
      if (p <= 0) return on(pts[0], p); if (p >= length) return on(pts[n], p - length);
      let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] <= p) lo = m; else hi = m; }
      return raw(q[lo] + (q[hi] - q[lo]) * (p - s[lo]) / (s[hi] - s[lo]));
    } };
  };
  const S = { o, L, half, uP, sP, width, faces, base, off, blade: null };

  if (o.kind === 'pin') {
    const over = (s) => faces(2 * half - s).top + o.gap + faces(s).under, atBar = o.foldR + o.gap + faces(sP).under, from = sP - o.frame0 - 2;
    const lift = (s) => (s <= from ? 0 : s <= sP ? atBar * smooth((s - from) / (sP - from)) : over(s) + (atBar - over(s)) * (1 - smooth((s - sP) / 7)));
    S.lift = lift;
    S.short = measured((q) => off(q, zero), uP);
    S.long = measured((q) => off(2 * half - q, (u) => lift(2 * half - u), -1), sP + o.tail);
    const a0 = base(uP), a1 = base(uP + o.frame1), bend = Math.abs((a1.P[0] - a0.P[0]) * a0.N[0] + (a1.P[1] - a0.P[1]) * a0.N[1]);
    need(bend < 0.25, `the strap bends ${bend.toFixed(2)} mm away under the buckle`);
    need(o.loops.every((l) => l + o.loopW <= o.tail), 'the tail does not reach through the loops');
  } else if (o.kind === 'fold') {
    // from the wrist out: the tail, the two blades side by side, the 12 o'clock half. long climbs a little on its way out of the cover
    const t = faces(sP), e = faces(uP), full = t.top + 2 * o.gap + o.blade + e.under, first = o.blade - t.under + 2 * o.gap + e.under, hinge = uP - o.hinge, tip = uP - o.tail;
    const lift = (u) => first * smooth((u - hinge + 16) / 14) + (full - first) * smooth((u - tip + 9) / 9);
    const climb = (u) => o.rise * smooth((u - uP - 4) / 8) * (1 - smooth((u - uP - o.cover) / 20));
    S.lift = lift; S.climb = climb;
    S.short = measured((q) => off(q, lift), uP);
    S.long = measured((q) => off(2 * half - q, climb, -1), sP + o.tail);
    /** The blades' middle line at u, from the hinge to the cover. */
    S.blade = (u) => off(u, (v) => lift(v) - faces(v).under - o.gap - o.blade / 2);
    S.hingeU = hinge;
    for (let u = tip + 1; u < uP; u += 1) { const g = lift(u) - faces(u).under - o.gap - o.blade - faces(2 * half - u).top; if (g < 0) { failures.push(`the tail runs into the blades at u ${u.toFixed(0)} by ${(-g).toFixed(2)}`); break; } }
  } else {
    // both halves run their thickness and the fold's radius above their own tails, turn round the bar and come back
    const up = 2 * o.foldR, ease = (u, end) => up * smooth((u - (end - o.tail - 32)) / 28);
    const turn = (end, way) => {
      const lift = (u) => (way > 0 ? ease(u, end) : up * smooth(((end + o.tail + 32) - u) / 28)), flat = off(end, lift, way), arcL = Math.PI * o.foldR, C = [flat.P[0] - flat.N[0] * o.foldR, flat.P[1] - flat.N[1] * o.foldR], run = way > 0 ? end : 2 * half - end;
      const made = measured((p) => {
        if (p <= run) return off(way > 0 ? p : 2 * half - p, lift, way);
        if (p < run + arcL) { const a = (p - run) / o.foldR, c = Math.cos(a), s = Math.sin(a), n = [flat.N[0] * c + flat.T[0] * s, flat.N[1] * c + flat.T[1] * s]; return { P: [C[0] + n[0] * o.foldR, C[1] + n[1] * o.foldR], T: [flat.T[0] * c - flat.N[0] * s, flat.T[1] * c - flat.N[1] * s], N: n }; }
        const u = way > 0 ? end - (p - run - arcL) : end + (p - run - arcL), q = off(u, zero, -way); return { P: q.P, T: q.T, N: [-q.N[0], -q.N[1]] };
      }, run + arcL + o.tail);
      return { ...made, lift, bar: C };
    };
    S.short = turn(uP, 1); S.long = turn(uP + o.between, -1); S.hingeU = uP - o.hinge;
    need(o.foldR >= faces(uP).under + 0.1, 'the leather is too thick to turn round the bar');
  }
  /** Half width of either half at p, the pointed tip included, and its holes. */
  const pointed = (half1, tipped) => (p) => { const w = width(Math.min(p, uP)) / 2, t = (p - (half1.length - o.tip)) / o.tip; return !tipped || t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - Math.pow(t, 2), 0.72); };
  S.short.half = pointed(S.short, o.kind === 'double'); S.long.half = pointed(S.long, true);
  S.short.holes = o.holes12 ?? []; S.long.holes = o.holes ?? [];
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  need(width(0) <= 2 * o.lugX - 0.1, 'the strap is wider than the gap between the lugs');
  for (const h of ['short', 'long']) for (const x of S[h].holes) need(x + o.holeR < S[h].length - o.tip + 3, `a hole of the ${h} half is in its tip`);
  // no half may jump or kink: neighbouring points half a millimeter apart, no tighter than the fold round a bar
  for (const h of ['short', 'long']) for (let p = 0; p + 0.5 <= S[h].length; p += 0.5) {
    const a = S[h].path(p), b = S[h].path(p + 0.5), d = Math.hypot(b.P[0] - a.P[0], b.P[1] - a.P[1]), k = Math.acos(Math.min(1, a.T[0] * b.T[0] + a.T[1] * b.T[1])) / DEG;
    if (Math.abs(d - 0.5) > 0.06) { failures.push(`the ${h} half jumps at ${p}: ${d.toFixed(2)} for 0.5`); break; }
    if (k > (o.kind === 'double' ? 24 : 8)) { failures.push(`the ${h} half kinks ${k.toFixed(1)} degrees at ${p}`); break; }
  }
  const at = (q) => q.P.map((v) => +v.toFixed(2));
  S.failures = failures;
  S.summary = { half, barAt: at(base(uP)), bottomZ: at(base(half))[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), short: +S.short.length.toFixed(1), long: +S.long.length.toFixed(1) };
  return S;
}

/** The size's strap: its watch's dims.js gives tables.strap.line; made once. */
export default function (size) {
  const S = solveStrap(size.own('strap', 'line', null));
  return { S };
}
