// Lays a sleeve on the arm of the wrist view, the way cloth lies: node tools/drape.mjs <garment|all> [--out dir] [--quick]
// A net of threads that hardly stretch, bend a little and weigh something is pulled over the arm (kit/wrist-arm.js), the arm
// bends at the elbow, and a cuff is pushed back to where the watch stops it. What comes out is how far the cloth stands off
// the skin, along the arm and round it: the tables in site/watch3d/kit/wrist-drape-*.js. Run it again only if the arm's shape
// or a pattern below changes. All of it is worked out for the arm drawn 193 mm round the wrist.
import { writeFileSync, mkdirSync } from 'node:fs';
import { MAN, makeArm } from '../site/watch3d/kit/wrist-arm.js';

const D = Math.PI / 180, { min, max, hypot, sin, cos, floor, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const along = (rows, x) => { let i = 0; while (i < rows.length - 2 && x < rows[i + 1][0]) i++; const [a, u] = rows[i], [b, v] = rows[i + 1]; return u + (v - u) * ease(0, 1, (x - a) / (b - a)); };

// Patterns. from: where the sleeve ends towards the hand (for a cuffed one, where it is sewn to the cuff). girth: how far round the
// cloth is at each x. smooth: how well it keeps from creasing between the elbow and the cuff. more: how much longer the sleeve is than the way it has to go, which it must lose in folds. cuff: how far
// round the band is that gathers it, and how high that stands. stiff: how it resists
// bending (0 to 1), tube: how it keeps its roundness, weight: against its stiffness. over: how far round the
// shirt's cuff is that a jacket lies on. gathers: how many small ones there are round the cuff, in place of two pleats at the slit.
export const PATTERNS = {
  shirt: { from: -88, girth: [[-88, 270], [-190, 330], [-240, 350], [-300, 354], [-450, 402], [-600, 412], [-820, 430]], more: 10, cuff: 236, stiff: 0.3, tube: 0.05, weight: 0.7, smooth: 0.5, seed: 3 },
  dress: { from: -88, girth: [[-88, 264], [-190, 324], [-240, 342], [-300, 344], [-450, 394], [-600, 402], [-820, 420]], more: 8, cuff: 230, stiff: 0.24, tube: 0.05, weight: 0.6, smooth: 0.5, seed: 11 },
  jacket: { from: -40, girth: [[-40, 262], [-120, 296], [-190, 338], [-300, 366], [-450, 412], [-600, 428], [-820, 450]], more: 6, cuff: 0, stiff: 0.6, tube: 0.7, weight: 0.32, smooth: 0.6, seed: 5, over: 236 },
  knit: { from: -82, girth: [[-82, 230], [-190, 318], [-240, 336], [-300, 336], [-450, 388], [-600, 384], [-820, 400]], more: 8, cuff: 207, stiff: 0.2, tube: 0.03, weight: 0.8, smooth: 0.5, seed: 7 },
  // turned up on the forearm: gathered to the roll, which sits where the arm is still slim
  rolled: { from: -166, girth: [[-166, 318], [-240, 350], [-300, 356], [-450, 404], [-600, 416], [-820, 436]], more: 10, cuff: 310, stiff: 0.26, tube: 0.05, weight: 0.7, smooth: 0.5, seed: 13 },
  // a blouse's: wide all the way down, thin and limp, gathered into a narrow cuff that it falls over
  blouse: { from: -62, girth: [[-62, 292], [-120, 318], [-190, 346], [-300, 362], [-450, 404], [-600, 418], [-820, 440]], more: 8, cuff: 226, stiff: 0.09, tube: 0.0, weight: 0.8, smooth: 0, seed: 17, gathers: 26 },
  // thick and springy: few folds, all of them round
  fleece: { from: -38, girth: [[-38, 226], [-90, 250], [-190, 334], [-300, 360], [-450, 410], [-600, 424], [-820, 446]], more: 8, cuff: 218, stiff: 0.62, tube: 0.6, weight: 0.3, smooth: 0.4, seed: 23 },
  short: { from: -385, girth: [[-385, 368], [-480, 394], [-600, 404], [-820, 430]], more: 8, cuff: 0, stiff: 0.28, tube: 0.12, weight: 0.7, smooth: 0.4, seed: 9 },
};
const TOP = -800, UP = [0, 0.3, 0.954];       // where the net is held, and what is up: between the way the arm is held at the four stops

/** The arm's middle line when its elbow has bent k of the way, as wrist-arm.js bends it: at x, [angle, along, off]. */
function elbow(k) {
  const B0 = -245, B1 = -325, B = 22 * D * k, w = B0 - B1, N = 1800, a = new Float64Array(N), X = new Float64Array(N), O = new Float64Array(N); let along_ = 0, off = 0;
  for (let i = 0; i < N; i++) { const x = 60 - i * 0.5, t = clamp((B0 - x) / w, 0, 1); a[i] = B * t * t * (3 - 2 * t); if (i) { along_ += cos(a[i]) * 0.5; off += sin(a[i]) * 0.5; } X[i] = 60 - along_; O[i] = off; }
  return { a, X, O, N };
}
const H = [0, -0.9, 0.436];

export function drape(name, { quick = false } = {}) {
  const P = PATTERNS[name], arm = makeArm(MAN), NC = quick ? 96 : 144;
  // the skin, from the axis out, every 4 mm and 3 degrees
  const RX = 224, RA = 120, skin = new Float64Array(RX * RA);
  for (let i = 0; i < RX; i++) for (let j = 0; j < RA; j++) skin[i * RA + j] = arm.skinOut(20 - i * 4, j * 3)[2];
  const bare = (x, y, z) => { const f = clamp((20 - x) / 4, 0, RX - 1.001), i = f | 0, u = f - i; let t = Math.atan2(y, z) / D / 3; if (t < 0) t += RA; const j = floor(t) % RA, v = t - floor(t), k = (j + 1) % RA; const a = skin[i * RA + j] * (1 - v) + skin[i * RA + k] * v, b = skin[(i + 1) * RA + j] * (1 - v) + skin[(i + 1) * RA + k] * v; return a * (1 - u) + b * u; };
  const up = Math.atan2(UP[1], UP[2]);
  /** What the cloth lies on: the skin, and under a jacket the shirt's cuff, which rests on the back of the wrist and hangs open below. */
  const slack = P.over ? Array.from({ length: 25 }, (_, i) => { const x = -28 - i * 3.5; let lo = 0, hi = 40; for (let q = 0; q < 30; q++) { const m = (lo + hi) / 2; let L = 0, o = null; for (let j = 0; j <= 90; j++) { const t = j * 4 * D, k = bare(x, sin(t), cos(t)) + 1.2 + m * (0.5 - 0.5 * cos(t - up)), c = [k * sin(t), k * cos(t)]; if (o) L += hypot(c[0] - o[0], c[1] - o[1]); o = c; } if (L < P.over) lo = m; else hi = m; } return lo; }) : null;
  const skinAt = (x, y, z) => { const r = bare(x, y, z); if (!slack || x < -170) return r; const f = clamp((-28 - x) / 3.5, 0, 23.999), i = f | 0, u = slack[i] + (slack[i + 1] - slack[i]) * (f - i); return r + (4.6 + u * (0.5 - 0.5 * cos(Math.atan2(y, z) - up))) * ease(-150, -92, x); };
  let seed = P.seed * 7919; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const step = P.girth[2 % P.girth.length][1] / NC, long = P.from - TOP + P.more, NR = Math.round(long / step) + 1, dl = long / (NR - 1), n = NR * NC;
  const p = new Float64Array(3 * n), q = new Float64Array(3 * n), at = new Float64Array(n), free = new Uint8Array(n).fill(1), wide = new Float64Array(NR);
  for (let i = 0; i < NR; i++) wide[i] = along(P.girth, P.from - (P.from - TOP) * i / (NR - 1)) / NC;
  // Where the band holds the first row: resting on the back of the wrist, open below. Two pleats lie where the sleeve is slit, on the
  // little finger's side, so more of the cloth's columns come together there.
  const angle = (j) => { const t = j / NC * 360; let s = t; if (P.cuff && !P.gathers) for (const [c, w] of [[122, 14], [156, 14]]) s -= w * (ease(c - 9, c + 9, t) - t / 360); return s * D; };
  const ring = (() => {      // radius of the band at an angle: the skin's, eased, and what is over hung below
    const x = P.from; if (!P.cuff) return null; let lo = 0, hi = 40;
    const r = (t, s) => skinAt(x, sin(t), cos(t)) + 1.2 + s * (0.5 - 0.5 * cos(t - up)); const round = (s) => { let L = 0, o = null; for (let i = 0; i <= 180; i++) { const t = i * 2 * D, k = r(t, s), c = [k * sin(t), k * cos(t)]; if (o) L += hypot(c[0] - o[0], c[1] - o[1]); o = c; } return L; };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (round(m) < P.cuff) lo = m; else hi = m; } return (t) => r(t, lo) + 0.6;
  })();
  const push = P.more;      // the cuff starts this much nearer the hand and is pushed back
  const swell = Float64Array.from({ length: 9 * NR }, rand);      // no sleeve is put on smooth
  const lump = (u, v) => { const i = floor(u), j = floor(v), a = ease(0, 1, u - i), b = ease(0, 1, v - j), s = (i, j) => swell[i * 9 + j % 9] - 0.5; return (s(i, j) * (1 - b) + s(i, j + 1) * b) * (1 - a) + (s(i + 1, j) * (1 - b) + s(i + 1, j + 1) * b) * a; };
  for (let i = 0; i < NR; i++) for (let j = 0; j < NC; j++) {
    const o = i * NC + j, x = P.from + push - dl * i, t = ring ? angle(j) * (1 - ease(0, 24, i)) + j / NC * 2 * PI * ease(0, 24, i) : j / NC * 2 * PI, s = sin(t), c = cos(t), R = skinAt(x, s, c);
    let r = max(R + 1.5, wide[i] * NC / (2 * PI) * 0.985); if (ring) r = ring(t) * (1 - ease(0, 14, i)) + r * ease(0, 14, i);
    r += (rand() - 0.5) * 1.2 + 4 * lump(i / 13, j / NC * 9); if (P.gathers && i) r += 5 * sin(P.gathers * t + 2.2 * sin(3 * t) + 1.3 * sin(5 * t + 1)) * (1 - ease(4, 26, i)) * ease(0, 3, i);
    p[3 * o] = x; p[3 * o + 1] = r * s; p[3 * o + 2] = r * c; at[o] = (60 - x) * 2; if (i === NR - 1 || (ring && i === 0)) free[o] = 0;
  }
  q.set(p); const first = p.slice(0, 3 * NC);
  const S = quick ? 220 : 420, IT = quick ? 10 : 16, dt = 1 / 60, g = 9810 * dt * dt * 0.35 * P.weight, last = p.slice(3 * (n - NC));
  const pull = (a, b, rest, k, onlyShort = false) => {
    const dx = p[3 * b] - p[3 * a], dy = p[3 * b + 1] - p[3 * a + 1], dz = p[3 * b + 2] - p[3 * a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, wa = free[a], wb = free[b], w = wa + wb; if (!w || (onlyShort && d > rest)) return;
    const f = k * (d - rest) / d / w; if (wa) { p[3 * a] += f * dx; p[3 * a + 1] += f * dy; p[3 * a + 2] += f * dz; } if (wb) { p[3 * b] -= f * dx; p[3 * b + 1] -= f * dy; p[3 * b + 2] -= f * dz; }
  };
  let E = elbow(0);
  const touch = (o, rub) => {     // out of the arm, and slower along it
    const h = p[3 * o + 1] * H[1] + p[3 * o + 2] * H[2]; let f = at[o];
    for (let k = 0; k < 2; k++) { const i = clamp(f, 0, E.N - 2) | 0, a = E.a[i]; f = clamp(i + 2 * ((E.X[i] - p[3 * o]) * cos(a) + (h - E.O[i]) * sin(a)), 0, E.N - 2); }
    at[o] = f; const i = f | 0, a = E.a[i], c = cos(a), s = sin(a), u = (p[3 * o] - E.X[i]) * s + (h - E.O[i]) * c, m = p[3 * o + 1] * H[2] - p[3 * o + 2] * H[1];   // in the plane across the arm: u towards the bend, m across
    const y = u * H[1] + m * H[2], z = u * H[2] - m * H[1], r = hypot(y, z), need = skinAt(60 - f / 2, y, z) + 1.7;
    if (r >= need) return; const d = need - r, uy = y / r, uz = z / r, du = (uy * H[1] + uz * H[2]) * d, dm = (uy * H[2] - uz * H[1]) * d;
    p[3 * o] += du * s; p[3 * o + 1] += du * c * H[1] + dm * H[2]; p[3 * o + 2] += du * c * H[2] - dm * H[1];
    if (rub) for (let k = 0; k < 3; k++) q[3 * o + k] += (p[3 * o + k] - q[3 * o + k]) * 0.6;
  };
  // Where cloth creases on an arm that is a little bent: in the crook of the elbow, and a little just behind the cuff. Between them a fitted
  // sleeve runs smooth, so there its threads bear up against being pushed together over some 30 mm and hand the slack on to the elbow.
  const creased = (x) => max(ease(-205, -240, x) * ease(-375, -330, x), 0.75 * ease(P.from - 46, P.from - 20, x)), firm = Float64Array.from({ length: NR }, (_, i) => { const x = P.from + P.more - dl * i; return P.smooth * (1 - creased(x)); }), far_ = Math.round(26 / dl), mid = Math.round(13 / dl);
  const diag = (i) => hypot(dl, (wide[i] + wide[min(NR - 1, i + 1)]) / 2);
  for (let s = 0; s < S; s++) {
    const k = s / (S * 0.6); E = elbow(ease(0, 1, k)); const back = push * (1 - ease(0.1, 1, k)), damp = s < S * 0.75 ? 0.985 : 0.95;
    for (let o = 0; o < n; o++) { if (!free[o]) continue; for (let c = 0; c < 3; c++) { const v = (p[3 * o + c] - q[3 * o + c]) * damp; q[3 * o + c] = p[3 * o + c]; p[3 * o + c] += clamp(v, -2.5, 2.5) - (c ? UP[c] * g * 0.06 : 0); } }
    if (ring) for (let j = 0; j < NC; j++) p[3 * j] = first[3 * j] - push + back;
    { const i = clamp((60 - (TOP)) * 2, 0, E.N - 1) | 0, a = E.a[i]; for (let j = 0; j < NC; j++) { const o = n - NC + j, y = last[3 * j + 1], z = last[3 * j + 2], u = y * H[1] + z * H[2], du = E.O[i] + u * (cos(a) - 1); p[3 * o] = E.X[i] + u * sin(a); p[3 * o + 1] = y + H[1] * du; p[3 * o + 2] = z + H[2] * du; } }
    for (let it = 0; it < IT; it++) {
      const odd = it & 1;
      for (let i_ = 0; i_ < NR; i_++) { const i = odd ? NR - 1 - i_ : i_, r = i * NC; for (let j = 0; j < NC; j++) {
        const o = r + j, e = r + (j + 1) % NC; pull(o, e, wide[i], 1);
        if (i + 1 < NR) { pull(o, o + NC, dl, 1); const w = diag(i); pull(o, e + NC, w, 0.12); pull(e, o + NC, w, 0.12); }
        pull(o, r + (j + 2) % NC, 2 * wide[i], P.stiff, true); if (i + 2 < NR) pull(o, o + 2 * NC, 2 * dl, P.stiff, true);
        pull(o, r + (j + 4) % NC, 4 * wide[i], P.stiff * 0.35, true); if (!(it & 3)) pull(o, r + (j + NC / 6) % NC, NC / 6 * wide[i] * 0.94, P.tube, true); if (i + 4 < NR) pull(o, o + 4 * NC, 4 * dl, P.stiff * 0.35, true);
        if (firm[i]) { if (i + mid < NR) pull(o, o + mid * NC, mid * dl, firm[i], true); if (i + far_ < NR) pull(o, o + far_ * NC, far_ * dl, firm[i], true); }
      } }
      for (let o = 0; o < n; o++) if (free[o]) touch(o, it === IT - 1);
    }
  }
  // Read it as heights over the skin: every triangle of the net laid out on the straight arm, and the outermost cloth kept.
  const GX = 144, GA = 112, X1 = P.from, X0 = -800, sx = (t) => X1 + (X0 - X1) * t, out = new Float64Array(GX * GA).fill(-1), flat = new Float64Array(3 * n);
  for (let o = 0; o < n; o++) { touch(o, false); const h = p[3 * o + 1] * H[1] + p[3 * o + 2] * H[2], i = at[o] | 0, a = E.a[i], u = (p[3 * o] - E.X[i]) * sin(a) + (h - E.O[i]) * cos(a), m = p[3 * o + 1] * H[2] - p[3 * o + 2] * H[1], y = u * H[1] + m * H[2], z = u * H[2] - m * H[1]; flat[3 * o] = 60 - at[o] / 2; flat[3 * o + 1] = Math.atan2(y, z); flat[3 * o + 2] = hypot(y, z); }
  const gx = (x) => ROWOF((x - X1) / (X0 - X1)) * (GX - 1);
  for (let i = 0; i + 1 < NR; i++) for (let j = 0; j < NC; j++) for (const [a, b, c] of [[i * NC + j, i * NC + (j + 1) % NC, (i + 1) * NC + j], [i * NC + (j + 1) % NC, (i + 1) * NC + (j + 1) % NC, (i + 1) * NC + j]]) {
    const T = [a, b, c].map(o => { let t = flat[3 * o + 1] - flat[3 * a + 1]; t -= 2 * PI * Math.round(t / (2 * PI)); return [gx(flat[3 * o]), (flat[3 * a + 1] + t) / (2 * PI) * GA, flat[3 * o + 2]]; });
    const den = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (T[1][1] - T[0][1]); if (Math.abs(den) < 1e-9) continue;
    for (let u = Math.ceil(min(T[0][0], T[1][0], T[2][0]) - 1e-6); u <= max(T[0][0], T[1][0], T[2][0]) + 1e-6; u++) { if (u < 0 || u >= GX) continue; for (let v = Math.ceil(min(T[0][1], T[1][1], T[2][1])); v <= max(T[0][1], T[1][1], T[2][1]); v++) {
      const w1 = ((u - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (v - T[0][1])) / den, w2 = ((T[1][0] - T[0][0]) * (v - T[0][1]) - (u - T[0][0]) * (T[1][1] - T[0][1])) / den; if (w1 < -1e-4 || w2 < -1e-4 || w1 + w2 > 1.0001) continue;
      const o = u * GA + ((v % GA) + GA) % GA, r = T[0][2] * (1 - w1 - w2) + T[1][2] * w1 + T[2][2] * w2; if (r > out[o]) out[o] = r; } }
  }
  let holes = 0; const high = new Float64Array(GX * GA);
  for (let i = 0; i < GX; i++) for (let j = 0; j < GA; j++) { const x = sx(XOF(i / (GX - 1))), t = j / GA * 2 * PI, o = i * GA + j; if (out[o] < 0) { holes++; high[o] = NaN; } else high[o] = max(1.3, out[o] - bare(x, sin(t), cos(t))); }
  for (let pass = 0; pass < 40 && high.some(Number.isNaN); pass++) { const was = high.slice(); for (let i = 0; i < GX; i++) for (let j = 0; j < GA; j++) if (Number.isNaN(was[i * GA + j])) { let s = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a; if (ii < 0 || ii >= GX) continue; const v = was[ii * GA + (j + b + GA) % GA]; if (!Number.isNaN(v)) { s += v; c++; } } if (c) high[i * GA + j] = s / c; } }
  for (let pass = 0; pass < 9; pass++) { const was = high.slice(), f = [0.25, 0.5, 0.25]; for (let i = 0; i < GX; i++) for (let j = 0; j < GA; j++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += f[a + 1] * f[b + 1] * was[clamp(i + a, 0, GX - 1) * GA + (j + b + GA) % GA]; const low = clamp((9 - was[i * GA + j]) / 7, 0, 1); high[i * GA + j] = s * (pass ? low : 1) + was[i * GA + j] * (pass ? 1 - low : 0); } }   // where it lies on the skin the edge of the place shows
  // What is left between them of the net's own small waves is evened out along the arm, which leaves the pleats that run along it.
  for (let pass = 0; pass < 24; pass++) { const was = high.slice(); for (let i = 1; i < GX - 1; i++) { const w = 0.5 * (1 - 0.75 * creased(sx(XOF(i / (GX - 1))))); for (let j = 0; j < GA; j++) { const o = i * GA + j; high[o] = max(1.3, was[o] * (1 - w) + w * 0.5 * (was[o - GA] + was[o + GA])); } } }
  let tight = 0; for (let i = 0; i + 1 < NR; i++) for (let j = 0; j < NC; j++) { const o = i * NC + j; tight = max(tight, hypot(p[3 * o] - p[3 * (o + NC)], p[3 * o + 1] - p[3 * (o + NC) + 1], p[3 * o + 2] - p[3 * (o + NC) + 2]) / dl); }
  return { name, from: X1, to: X0, rows: GX, cols: GA, high, holes, tight, nodes: n };
}
// The rows of a table lie closer near the cuff, where the folds are smaller and the eye is nearer.
export const XOF = (t) => 0.55 * t + 0.45 * t * t, ROWOF = (s) => (-0.55 + Math.sqrt(0.3025 + 1.8 * max(0, s))) / 0.9;

if (import.meta.url === `file://${process.argv[1]}`) {
  const [which = 'all', ...rest] = process.argv.slice(2), dir = rest.includes('--out') ? rest[rest.indexOf('--out') + 1] : '.'; mkdirSync(dir, { recursive: true });
  for (const name of which === 'all' ? Object.keys(PATTERNS) : which.split(',')) {
    const t = performance.now(), d = drape(name, { quick: rest.includes('--quick') }); let lo = 99, hi = 0; for (const h of d.high) { lo = min(lo, h); hi = max(hi, h); }
    // a module a table: each height as its root in a byte, less the byte before it, so that it packs well
    const b = Buffer.alloc(d.high.length); let was = 0; d.high.forEach((h, i) => { const v = Math.round(clamp(Math.sqrt(h) * 25, 0, 255)); b[i] = (v - was) & 255; was = v; });
    writeFileSync(`${dir}/wrist-drape-${name}.js`, `// How a sleeve lies on the arm: made by tools/drape.mjs, read by wrist-cloth.js.\nexport default { from: ${d.from}, to: ${d.to}, rows: ${d.rows}, cols: ${d.cols}, packed: '${b.toString('base64')}' };\n`);
    console.log(name, `${d.nodes} threads crossing, ${((performance.now() - t) / 1000).toFixed(1)} s, stands ${lo.toFixed(1)} to ${hi.toFixed(1)} mm off the skin, holes ${d.holes}, most stretched ${d.tight.toFixed(3)}`);
  }
}
