// A leather strap on the folding buckle, closed round the wrist. The 12 o'clock piece ends at the crossbar of the D; the 6 o'clock piece
// runs in under the round of the D, through the buckle, and on towards 12 on the wrist side of the blade, where its tip lies. No three.js:
// node loads this.
//
// As in band.js: u is the way along the band's smooth middle line, from the 12 bar (0) round to the 6 bar (2 half), v the way off it,
// outwards from the wrist; points and directions are [y, z] in the watch's axes. The 12 piece lies on the line itself (v = 0). The 6 piece
// has its own length s from the 6 bar, measured along the leather, and lies on the line until it comes to the buckle.
const DEG = Math.PI / 180, clamp01 = (t) => Math.min(1, Math.max(0, t)), smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** NOT IN DIMS, mm: [R] read off WSTA0141-4 (side, 20.15 px a mm, set right for perspective), -5 and -7. A strap in the dims may carry others
 *  under `fold`. All v belong to leather 0.95 over and 0.85 under its line at the buckle. */
export const FOLD = {
  half: 89.5,            // half the way round; the middle line of the leather, the mean of both sides of the picture (0.3 apart)
  shape: [[0, -6], [4, -31], [8, -45.1], [13, -52.7], [20, -64], [28, -76.5], [36, -89.7], [44, -103.9], [52, -118.9], [60, -134.4], [68, -149.8], [76, -164.1], [84, -175.1], [89.5, -180]],     // headings by u
  end12: 88.2,           // the 12 piece ends here, at the crossbar
  tip6: 57.6, tip: 9.5,  // the 6 piece's tip, and how long it is rounded
  tail: [[57, -5.4], [62, -5.15], [68, -5.1], [76, -5.3], [82, -5.55], [86, -5.3], [88.8, -4.3], [94, -1.95], [98.4, -0.25], [101, 0]],     // v of the 6 piece's line; 0 from the last on
  pivot: [53.7, -2.3], pivotR: 1.08, bladeW: 5,                                                                                             // the hinge and half its width
  bladeOut: [[53.7, -1.22], [57, -1.87], [62, -2.0], [67, -2.2], [72, -2.3], [76.5, -2.46], [82, -2.55], [92, -2.6]],
  bladeIn: [[53.7, -3.38], [57, -3.1], [61.2, -3.49], [66, -3.76], [70, -3.92], [78, -4.07], [82, -4.1], [92, -4.1]],
  flare: [81.2, 85.2], bladeEnd: 86.6,                                                  // the blade widens to the buckle's width between these, and ends between the two pieces of leather
  cover: [84.7, 101.7], bar: [88.5, 91.1], coverIn: 9.65, coverOut: 11.75,              // the D from end to end, its crossbar, half widths
  coverTop: [[84.7, 1.3], [88.6, 2.05], [92.5, 2.55], [96.6, 2.7], [101.7, 2.5]], coverT: 0.95,          // its outer face, and how thick it is
  flankIn: [[85.2, -5.1], [88, -5.3], [92, -5.1], [95, -4.65], [98.1, -4.1]],           // its flanks' edge towards the wrist
  post: [93.15, 95.45],  // the inner frame's crossbar: [R] WSTA0141-4, set right for its perspective by the D's two flanks, good to about 0.3
  frameIn: [[90.5, -4.8], [93.2, -4.6], [95.5, -4.2], [97, -3.9], [98.5, -3.35], [99.75, -2.4], [100.75, -1.85]], frameT: 0.95,      // its face towards the wrist
  holes: 7, holeEnd: 100.4, holePitch: 6.2, holeR: 0.75,      // six holes are seen below the D in WSTA0141-5; the last lies under the D's round [E]. No picture shows a pin in any
};

/** A smooth line through [u, v] points that never overshoots them (monotone cubic); flat beyond both ends. */
export function track(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? 0 : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (u) => {
    if (u <= pts[0][0]) return pts[0][1]; if (u >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (u > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (u - pts[i][0]) / h, a = 1 - t;
    return pts[i][1] * (1 + 2 * t) * a * a + m[i] * h * t * a * a + pts[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * a;
  };
}

/**
 * D: the case; spec: the leather as for solveStrap (width, end, taper0, taper, top, under, endTop, endUnder, pad0, pad1), with `fold` for what
 * differs from FOLD. Gives, all in mm:
 *   at(u, v)       { P, T, N } off the smooth line: T from 12 to 6, N outwards
 *   shortLine(s)   the 12 piece by its length from the 12 bar, 0 .. shortEnd, where it is cut straight across (corners rounded)
 *   longLine(s)    the 6 piece by its length from the 6 bar, 0 .. long, the end of its tip; T runs that way, N outwards
 *   width(s), longHalf(s), faces(s)   as solveStrap's: full width, the 6 piece's half width with its tip, the faces over and under the line
 *   holeS          the holes on the 6 piece by s; sP, uP: the middle of the inner frame's crossbar
 */
export function solveFolding(D, spec) {
  const o = { ...spec, ...FOLD, ...spec.fold }, failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  const half = o.half, N = Math.round(half * 2), step = half / N, table = track(o.shape);
  const run = (k) => { const th = [], pins = [[D.barY, D.barZ]]; for (let i = 0; i < N; i++) { const u = (i + 0.5) * step, a = (table(u) + k * Math.sin(Math.PI * u / half)) * DEG, p = pins[i]; th.push(a); pins.push([p[0] + step * Math.cos(a), p[1] + step * Math.sin(a)]); } return { th, pins }; };
  const miss = (k) => run(k).pins[N][0]; let lo = -25, hi = 25;
  need(miss(lo) * miss(hi) < 0, `the strap cannot close: ${miss(lo).toFixed(1)} to ${miss(hi).toFixed(1)}`);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (miss(m) * miss(lo) <= 0) hi = m; else lo = m; }
  const off = (lo + hi) / 2, { th, pins } = run(off), dir = pins.map((_, k) => (k === 0 ? th[0] : k === N ? -Math.PI : (th[k - 1] + th[k]) / 2));
  need(Math.abs(off) <= 5, `the strap had to be turned ${off.toFixed(1)} degrees from the picture to close`);
  const side = (u) => {
    if (u < 0) return { P: [pins[0][0] + u * Math.cos(dir[0]), pins[0][1] + u * Math.sin(dir[0])], a: dir[0] };
    const k = Math.min(N - 1, Math.floor(u / step)), f = u / step - k, a = pins[k], b = pins[k + 1]; return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], a: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  const loop = (u) => { const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.a), s = Math.sin(q.a); return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] }; };
  const at = (u, v = 0) => { const q = loop(u); return { P: [q.P[0] + q.N[0] * v, q.P[1] + q.N[1] * v], T: q.T, N: q.N }; };

  // the 6 piece: its line from the 6 bar on, cut into short steps, so that s is the true length of the leather
  const lift = track(o.tail), line = []; for (let u = 2 * half + 6; u > o.tip6 - 1e-9; u -= 0.2) line.push({ u, P: at(u, lift(u)).P }); line.push({ u: o.tip6, P: at(o.tip6, lift(o.tip6)).P });
  const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i].P[0] - line[i - 1].P[0], line[i].P[1] - line[i - 1].P[1]));
  const zero = far[30], long = far[far.length - 1] - zero, seek = (x) => { let a = 0, b = far.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= x) a = m; else b = m; } return [a, (x - far[a]) / (far[a + 1] - far[a])]; };
  const uOf = (s) => { const [i, f] = seek(s + zero); return line[i].u + (line[i + 1].u - line[i].u) * f; };
  const sOf = (u) => { let a = 0, b = line.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (line[m].u >= u) a = m; else b = m; } return far[a] + (far[b] - far[a]) * (line[a].u - u) / (line[a].u - line[b].u) - zero; };
  const point = (s) => { const [i, f] = seek(s + zero), a = line[i].P, b = line[i + 1].P; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const longLine = (s) => {
    const a = point(s - 0.4), b = point(s + 0.4), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = loop(uOf(s)); let n = [T[1], -T[0]];
    if (n[0] * q.N[0] + n[1] * q.N[1] < 0) n = [-n[0], -n[1]]; return { P: point(s), T, N: n };
  };

  const width = (s) => o.width + (o.end - o.width) * smooth((s - o.taper0) / (o.taper - o.taper0));
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - t * t, 0.62); };
  const faces = (s) => { const e = smooth((s - o.pad0) / (o.pad1 - o.pad0)); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };
  const uP = (o.post[0] + o.post[1]) / 2, sP = sOf(uP), holeS = Array.from({ length: o.holes }, (_, k) => sOf(o.holeEnd) + (k + 1 - o.holes) * o.holePitch), shortEnd = o.end12;
  const outer = track(o.bladeOut), inner = track(o.bladeIn), top = track(o.coverTop), floor = track(o.frameIn);

  need(width(0) <= 2 * D.innerX - 0.1, 'the strap is wider than the gap between the brancards');
  need(width(shortEnd) <= 2 * o.coverIn - 0.3 && 2 * longHalf(sP) <= 2 * o.coverIn - 0.3, 'the strap does not fit between the flanks of the buckle');
  need(shortEnd <= o.bar[0], 'the 12 o\'clock piece runs into the crossbar');
  need(holeS[0] > 12, 'the first hole is too near the case'); need(long - sP > o.tip + 12, 'the tip is too near the buckle');
  // nothing runs into anything else: 12 piece, blade, 6 piece, the D over them and the frame under them
  for (let u = o.pivot[0] + 2; u <= 101; u += 1) {
    const s = sOf(u), f = faces(s), g = faces(Math.min(u, shortEnd)), tail = u > o.tip6, q = longLine(s), n = loop(u).N, lean = Math.max(0.5, Math.abs(q.N[0] * n[0] + q.N[1] * n[1])), over = lift(u) + f.top / lean, under = lift(u) - f.under / lean;
    if (u < shortEnd && u < o.bladeEnd) need(outer(u) < -g.under - 0.05, `the blade runs into the 12 o'clock piece at u ${u.toFixed(1)}`);
    if (tail && u < o.bladeEnd) need(over < inner(u) + 0.02, `the 6 o'clock piece runs into the blade by ${(over - inner(u)).toFixed(2)} at u ${u.toFixed(1)}`);
    if (tail && u > shortEnd - 3 && u < shortEnd) need(over < -g.under + 0.02, `the two pieces run into each other at u ${u.toFixed(1)}`);
    if (u > o.cover[0]) need(over < top(u) - o.coverT + 0.02, `the 6 o'clock piece runs into the D at u ${u.toFixed(1)}`);
    if (u > o.post[0] - 0.5) need(under > floor(u) + o.frameT - 0.02, `the 6 o'clock piece runs into the frame at u ${u.toFixed(1)}`);
  }
  for (let u = 3; u < half; u += 1) for (const [q, f] of [[loop(u), faces(u)], [longLine(u), faces(u)]]) { const y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under; if (y < D.backY && h > D.backZ) failures.push(`the strap runs into the case back at ${u}`); }
  let tight = 99; for (let s = sOf(101) - 2; s < long - 2; s += 0.5) { const a = longLine(s - 1).T, b = longLine(s + 1).T, t = Math.abs(Math.asin(Math.max(-1, Math.min(1, a[0] * b[1] - a[1] * b[0])))); tight = Math.min(tight, 2 / Math.max(t, 1e-6)); }
  need(tight > 4, `the 6 o'clock piece is bent to a radius of ${tight.toFixed(1)}`);
  const r = (p) => p.map((v) => +v.toFixed(2)), ys = Array.from({ length: 180 }, (_, i) => loop(i * half / 180).P[0]);
  const summary = { off: +off.toFixed(2), half, long: +long.toFixed(1), shortEnd, sP: +sP.toFixed(1), bottomZ: r(loop(half).P)[1], widest: +(2 * Math.max(...ys)).toFixed(1), tightest: +tight.toFixed(1), tip: r(longLine(long).P), pivot: r(at(...o.pivot).P) };
  return { o, half, at, loop, lift, shortLine: loop, shortEnd, longLine, long, width, longHalf, faces, uP, sP, uOf, sOf, holeS, bladeOut: outer, bladeIn: inner, coverTop: top, frameIn: floor, failures, summary };
}
