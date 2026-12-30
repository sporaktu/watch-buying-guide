// Upholstery: a padded skin with bolsters, the covers sewn from pieces that are cut out of it, and the seams' thread.
import { geometry } from './shapes.js';
import { curve, frame, step } from './panel.js';
import { wider } from './detail.js';

/** A padded skin along a path in x and y. `path`: [v, x, y] ...; from the middle outwards it is flat to `rise[0]`, comes up by swell(v) at `rise[1]`, keeps
 *  that to `crest` and turns over with radius R to a side that goes back to `deep` behind the path. (u, v): u in mm from the middle, the side's end at skin.end.
 *  top: { from, high(u), to }: from v = from the skin closes over the top, to `to` further on. */
export function skin({ path, swell, rise = [120, 215], crest = 228, R = 34, deep = 80, crown = 0, top = null, mid = 0, turn = 1 }) {
  const X = curve(path.map(p => [p[0], p[1]])), Y = curve(path.map(p => [p[0], p[2]])), S = curve(swell), u1 = crest + R * Math.PI / 2, D = typeof deep === 'function' ? deep : () => deep;
  const surf = (u, v, o) => {
    const a = Math.abs(u), q = top ? Math.min(v, top.from) : v, h = 0.5, x = X(q), y = Y(q); let tx = X(q + h) - X(q - h), ty = Y(q + h) - Y(q - h); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty * turn, ny = tx * turn;
    const B = S(q), d = D(q); let w = a, F = B * step(rise[0], rise[1], a) + crown * Math.max(0, 1 - (a / rise[0]) ** 2);
    if (a > crest) { const t = Math.min((a - crest) / R, Math.PI / 2); w = crest + R * Math.sin(t); F = B - R * (1 - Math.cos(t)); if (a > u1) { F = (B - R) + (-d - (B - R)) * (a - u1) / 100; w -= (a - u1) * 0.06; } }      // the side leans in a little: where it folds over itself at a tight bend, one layer lies clearly before the other
    let px = x, py = y; if (top && v > top.from) { const s = (v - top.from) / top.to, g = step(0.25, 1, s), H = top.high(a); py += (H - y) * Math.sin(Math.min(1, s / 0.6) * Math.PI / 2); px = X(Math.min(q + (py - y), path[path.length - 1][0])); F = F * (1 - g) - d * g; o[0] = px - F; o[1] = py - 6 * g; o[2] = mid + Math.sign(u) * w; return o; }
    o[0] = px + nx * F; o[1] = py + ny * F; o[2] = mid + Math.sign(u) * w; return o;
  };
  surf.end = u1 + 100; return surf;
}
/** The other half of an outline, mirrored; and a closed outline from its right half. */
export const flipU = (P) => [...P].reverse().map(([u, ...r]) => [-u, ...r]);
export const whole = (P) => [...P, ...flipU(P)];

/** A band on a skin along a path [[u, v], ...], `wide` across: the seam's thread is drawn on it. Its first uv runs along it in mm, its second across from 0 to 1. */
export function band(surf, path, { wide = 11, lift = 0.7, side = 1, every = 9, closed = false } = {}) {
  const P = closed ? [...path, path[0]] : path, Q = [], pos = [], nor = [], uv = [], idx = []; every = wider(every);
  for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / every)); for (let k = i ? 1 : 0; k <= n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  const f = { p: [0, 0, 0], n: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] }, F = Q.map(([u, v]) => { frame(surf, u, v, side, f); return { p: [...f.p], n: [...f.n] }; }); let run = 0;
  F.forEach((w, i) => {
    const a = F[Math.max(0, i - 1)].p, b = F[Math.min(F.length - 1, i + 1)].p, t = b.map((x, k) => x - a[k]), l = Math.hypot(...t) || 1; if (i) run += Math.hypot(...w.p.map((x, k) => x - F[i - 1].p[k]));
    const n = w.n, c = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]].map(x => x / l);
    for (const s of [-1, 1]) { pos.push(...w.p.map((x, k) => x + n[k] * lift + c[k] * s * wide / 2)); nor.push(...n); uv.push(run, (s + 1) / 2); }
    if (i) { const k = 2 * i; idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); }
  });
  return geometry(pos, nor, uv, idx);
}
/** Rounds the corners of an open path. */
export function eased(P, r = 24, n = 5) {
  const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], to = (q) => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, w = Math.min(b[2] ?? r, l * 0.48); return [b[0] + (q[0] - b[0]) / l * w, b[1] + (q[1] - b[1]) / l * w]; }, p = to(a), q = to(c); for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); } }
  out.push(P[P.length - 1]); return out;
}
