// The polished steel body: hidden under the bezel at 12, out beside it from about y 5 down, widest below the middle, then waisted to the
// neck the bracelet starts from. One skin, lofted from the 12 end to the neck, its corners eased so that reflections run on without a crease.
// Its lines come from dims.js, smoothed here once more: a mirror shows a jump in curvature that a measurement does not.
import * as THREE from '../../vendor/three.module.js';
import { bored } from './window.js';
import { D, dropAt, halfWidth, shareOf, bodyHalf, footZ, underZ } from './dims.js';
import { BANDS, RIB } from './band.js';

const { PI, abs, min, max, cos, sin, hypot, exp } = Math;
const ease = (t) => { t = min(1, max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };        // no jump in slope or curvature at either end
const step = (a, b, v) => ease((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;

// ---- smooth curves -----------------------------------------------------------------------------------------------------------
/** Values an even `gap` apart as a curve without jumps in slope or curvature (a cubic B-spline), straight on beyond its ends. */
function curve(from, gap, v) {
  const n = v.length, at = (i) => (i < 0 ? v[0] + i * (v[1] - v[0]) : i >= n ? v[n - 1] + (i - n + 1) * (v[n - 1] - v[n - 2]) : v[i]);
  return (x) => { const q = (x - from) / gap, i = Math.floor(q), t = q - i, a = (1 - t) ** 3, b = 3 * t ** 3 - 6 * t * t + 4, c = 3 * (1 - t) ** 3 - 6 * (1 - t) ** 2 + 4, d = t ** 3; return (a * at(i - 1) + b * at(i) + c * at(i + 1) + d * at(i + 2)) / 6; };
}
/** f smoothed over `wide` mm, from a to b. */
function eased(f, a, b, wide, gap = 0.2) {
  const n = Math.ceil((b - a) / gap) + 1, out = [];
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -30; k <= 30; k++) { const e = k / 10, g = exp(-e * e / 2); s += g * f(a + i * gap + e * wide); w += g; } out.push(s / w); }
  return curve(a, gap, out);
}
/** A straight-sided table [[at, value], ...] in rising order, straight on beyond its ends. */
const table = (p) => (x) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };

// ---- the outline ---------------------------------------------------------------------------------------------------------------
const TOP = 7.5;                                       // above this height on the dial the body lies wholly under the bezel
const NECK = -19.6;                                    // where the coil's middle line starts (band.js: start.at)
// NOT IN DIMS: bodyHalf swings by up to 0.28 between y 8 and 3, and turns sharply at y -18: both would show as a wave. Here it runs on evenly.
const SIDE = [[-24, 8.45], [-20.4, 8.47], [-19.6, 8.5], [-18.8, 8.61], [-18, 8.85], [-17, 9.35]];
const half = (() => { const a = bodyHalf(8), b = bodyHalf(2.5), ma = (bodyHalf(8.2) - bodyHalf(8)) / 0.2, mb = (bodyHalf(2.5) - bodyHalf(2.3)) / 0.2, h = 5.5, neck = table(SIDE);
  return (y) => { if (y >= 8 || (y <= 2.5 && y > -17)) return bodyHalf(y); if (y <= -17) return neck(y); const t = (y - 2.5) / h; return b + (a - b) * t * t * (3 - 2 * t) + h * (mb * t * (1 - t) ** 2 + ma * t * t * (t - 1)); }; })();
const outline = (() => {
  // the right half from the tip to beyond the neck, points close together, then the same 0.1 mm apart along the line
  const P = []; for (let f = 0; ; f += 0.002) { const p = dropAt(D.RIM, f, D.bodyInset); if (p[1] < TOP) break; P.push(p); }
  for (let y = P[P.length - 1][1] - 0.02; y > -24; y -= 0.02) P.push([half(y), y]);
  const at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = at[at.length - 1], G = 0.1, X = [], Y = []; let i = 0;
  for (let s = 0; s < total; s += G) { while (at[i + 1] < s) i++; const t = (s - at[i]) / (at[i + 1] - at[i]); X.push(mix(P[i][0], P[i + 1][0], t)); Y.push(mix(P[i][1], P[i + 1][1], t)); }
  // smoothed along the line; over the tip it runs on into its own mirror image
  const soft = (v, odd) => v.map((_, k) => { let s = 0, w = 0; for (let j = -24; j <= 24; j++) { const q = min(v.length - 1, abs(k + j)), g = exp(-j * j / 98); s += g * (k + j < 0 && odd ? -v[q] : v[q]); w += g; } return s / w; });
  const xs = soft(X, true), ys = soft(Y, false), mirror = (v, k) => [...v.slice(1, 5).reverse().map((q) => k * q), ...v];
  const x = curve(-4 * G, G, mirror(xs, -1)), y = curve(-4 * G, G, mirror(ys, 1));
  let a = 0, b = total - 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (y(m) > NECK) a = m; else b = m; }
  return { x, y, length: (a + b) / 2 };
})();

// ---- the section ---------------------------------------------------------------------------------------------------------------
// It must run into the bracelet's first ring: its own size and slope there, 0.1 under the ring's rounded lip.
const RING = (() => { const b = BANDS[1](), [, y, z] = b.start.at, w = b.widthAt(0), h = b.thickAt(0); return { half: w / 2, high: h / 2, y, z, away: b.start.away, crown: RIB.crown * w }; })();
const [AY, AZ] = RING.away, UP = -AY, LEAN = AZ / AY;    // the band leaves along (AY, AZ), so the neck's end leans out by LEAN mm a mm of height

const corner = {                                       // the upper edge: how far it reaches in and down
  x: eased(table([[-20, 1.15], [-15.5, 1.05], [-11, 0.75], [-6, 0.6], [-1, 0.5], [2, 0.4], [9, 0.35], [30, 0.35]]), -23, 20, 1),
  z: eased(table([[-20, 1.1], [-15.5, 1.0], [-11, 0.6], [-7, 0.42], [-2, 0.22], [2, 0.15], [9, 0.3], [30, 0.3]]), -23, 20, 1),
};
const low = {                                          // the lower edge, over the back plate
  x: eased(table([[-20, 1.1], [-15, 0.9], [-9, 0.6], [3, 0.5], [9, 0.22], [30, 0.22]]), -23, 20, 1),
  z: eased(table([[-20, 1.05], [-15, 0.8], [-9, 0.55], [3, 0.45], [9, 0.22], [30, 0.22]]), -23, 20, 1),
};
const belly = eased(table([[-20, 0], [-16, 0.05], [-9, 0.28], [2, 0.28], [9, 0.05], [30, 0.05]]), -23, 20, 1);         // NOT IN DIMS: how far the flank leans in towards the back  [E] the back's pictures
const crownTop = eased(table([[-20, RING.crown * UP], [-15, 0.45], [-9, 0.2], [20, 0.2]]), -23, 20, 1);
const crownLow = eased(table([[-20, RING.crown * UP], [-17.5, 0.4], [-13, 0], [20, 0]]), -23, 20, 0.8);
const P = 2.5, drop = (q) => (q <= 0 ? 0 : 1 - max(0, 1 - q ** P) ** (1 / P));                                // an edge without a jump in curvature

/** The top's middle line. At the bezel it lies as high as the bezel's foot wants it at the body's edge there; from there it falls to the ring.
 *  NOT IN DIMS: neckTopZ ends 0.2 under the foot at y -16.2 and 0.1 over the ring at -20.4.  [R] side picture, the ring and the bezel */
const topZ = (() => {
  // beside the bezel the skin meets its foot; from about y 5 up it runs on into the bezel
  const need = (y) => { const w = half(y), r = halfWidth(D.RIM, y), x = min(r, w), c = corner.x(y); return footZ(y) + mix(0.05, 0.4, step(5, 9, y)) + crownTop(y) * (x / w) ** 2 + corner.z(y) * drop(min(1, (x - w + c) / c)); };
  const end = RING.y + AZ * RING.high, zEnd = RING.z + UP * RING.high;
  const neck = table([[-23, zEnd + LEAN * (-23 - end)], [end, zEnd], [-19.6, 6.71], [-18.6, 7.1], [-17.6, 7.6], [-16.7, 8.1], [-16.16, 8.42], [-15.4, need(-15.4) + 0.06]]);
  return eased((y) => (y < -15.4 ? neck(y) : need(min(y, 17.5))), -23, 20, 0.7);
})();
const botZ = (() => { const end = RING.y - AZ * RING.high, zEnd = RING.z - UP * RING.high; return eased((y) => mix(underZ(max(-20, y)), zEnd + LEAN * (y - end), step(-16.5, -18.4, y)), -23, 20, 0.45); })();

// Points of half a section, from the top's middle over the edge, down the flank and in along the underside: [part, share]
const HALF = [];
for (const [part, n] of [['top', 10], ['edge', 14], ['flank', 12], ['foot', 10], ['under', 6]]) for (let i = part === 'top' ? 0 : 1; i <= n; i++) HALF.push([part, i / n]);
const V = HALF.length;

/** The point of the skin at s along the outline, `part` and share t of half the section, side 1 or -1; `inn` mm inside the skin, `on` mm on along the band. */
function skin(s, part, t, side, inn = 0, on = 0) {
  const x0 = outline.x(s), y0 = outline.y(s), k = LEAN * step(-14.5, NECK, y0), tall = mix(1, UP, step(-14.5, NECK, y0));
  // inwards is square to the outline round the 12 end, and straight across from the widest place to the neck
  const h = 0.05, tx = outline.x(s + h) - outline.x(s - h), ty = outline.y(s + h) - outline.y(s - h), l = hypot(tx, ty), sq = step(-4, 5, y0); let nx = mix(1, -ty / l, sq), ny = mix(0, tx / l, sq); const m = hypot(nx, ny); nx /= m; ny /= m;
  // the leaning section takes its heights where its own top and bottom come to lie
  let zt = 7, zb = 1; for (let i = 0; i < 4; i++) { zt = topZ(y0 - k * (zt - RING.z)); zb = botZ(y0 - k * (zb - RING.z)); }
  zt -= inn * tall; zb += inn * tall;
  const w = max(1, x0), cx = corner.x(y0), lx = low.x(y0), ct = crownTop(y0), cb = crownLow(y0), za = zt - ct - corner.z(y0), zc = zb + cb + low.z(y0), b = belly(y0);
  const over = (x) => zt - ct * (x / w) ** 2, below = (x) => zb + cb * (x / w) ** 2, leant = (z) => b * ((za - z) / (za - zc)) ** 2;     // the flank leans in towards the back, more and more
  let d = 0, z, share = 1;
  if (part === 'top') { d = cx; share = t; z = over((w - cx) * t); }
  else if (part === 'edge') { const f = t * PI / 2, q = sin(f) ** (2 / P); d = cx * (1 - q); z = over(w - d) - corner.z(y0) * (1 - cos(f) ** (2 / P)); }
  else if (part === 'flank') { z = mix(za, zc, t); d = leant(z); }
  else if (part === 'foot') { const f = (1 - t) * PI / 2, q = sin(f) ** (2 / P); d = lx * (1 - q); z = below(w - d) + low.z(y0) * (1 - cos(f) ** (2 / P)); d += leant(z); }
  else { share = 1 - t; z = below((w - lx) * share); d = lx + leant(below(w - lx)); }
  d += inn;
  return [side * (x0 - d * nx) * share, y0 - d * ny - k * (z - RING.z) + on * AY, z + on * AZ];
}

/** How high the body's underside is over (x, y), for what is let into it. */
export function underAt(x, y) { const w = max(1, half(y)); return botZ(y) + crownLow(y) * (x / w) ** 2; }

// ---- the skin -------------------------------------------------------------------------------------------------------------------
// Stations along the outline, then the end: a small rounded lip, and a tongue into the bracelet's ring.
const LIP = 0.1, END = [[0, -LIP], [0.013, -LIP * 0.5], [0.05, -LIP * 0.134], [0.1, 0], [0.12, 0.25]];       // [inside the skin, on along the band]
function buildCase(ctx) {
  const group = new THREE.Group(); group.name = 'case'; const { metal } = ctx.body ? ctx.body(ctx.model) : ctx.steel;
  const stations = [], L = outline.length, N = 190;
  for (let i = 0; i <= N; i++) stations.push([(L - 0.2) * i / N, 0, 0]);
  for (const [inn, on] of END) stations.push([L, inn, on]);
  const cols = 2 * V - 1, p = [], n = [], uv = [], idx = [], share = [];
  // round the section: the right half backwards from the underside's middle to the top's, then the left half
  const spot = (j) => { const k = j < V ? V - 1 - j : j - V + 1; return [...HALF[k], j < V ? 1 : -1]; };
  const E = 0.004;
  stations.forEach(([s, inn, on], i) => {
    for (let j = 0; j < cols; j++) {
      const [part, t, side] = spot(j), q = skin(s, part, t, side, inn, on);
      // the slopes from the curve itself, not from the net: one column to the next along the section, a hair to either side along the length
      const u0 = skin(s - E, part, t, side, inn, on), u1 = skin(s + E, part, t, side, inn, on);
      const te = min(1, t + 2e-3), ts = max(0, t - 2e-3), v0 = skin(s, part, ts, side, inn, on), v1 = skin(s, part, te, side, inn, on);
      let du = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]]; const dv = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]].map((c) => c * side);
      if (i > N) { const f = min(3, i - N - 1) / 3 * PI / 2; const a = cross(du, dv), l = hypot(...a) || 1, m = a.map((c) => c / l * cos(f)); m[1] += AY * sin(f); m[2] += AZ * sin(f); const h = hypot(...m); n.push(m[0] / h, m[1] / h, m[2] / h); }
      else { const a = cross(du, dv), l = hypot(...a); if (l < 1e-14) n.push(0, 0, part === 'under' || part === 'foot' ? -1 : 1); else n.push(a[0] / l, a[1] / l, a[2] / l); }
      // under the bezel the top falls away, so that it stays clear of the dial
      const r = shareOf(D.RIM, q[0], q[1]), up = part === 'top' || part === 'edge'; share.push(up ? r : 1); if (up && r < 0.95) q[2] = mix(q[2], min(q[2], 5.9), step(0.95, 0.88, r));
      p.push(...q); uv.push(j / cols, i / N);
    }
  });
  const rows = stations.length, far = (...v) => v.some((k) => share[k] > 0.86);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = a + cols, c = b + 1, d = a + 1; if (!far(a, b, c, d)) continue;
    for (const [e, f, g] of [[a, d, b], [b, d, c]]) if (area(p, e, f, g) > 1e-7) idx.push(e, f, g);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const body = new THREE.Mesh(ctx.model?.auto ? bored(g) : g, metal); body.name = 'case body'; group.add(body);
  return { group };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const area = (p, a, b, c) => { const q = (i, k) => p[3 * i + k], u = [0, 1, 2].map((k) => q(b, k) - q(a, k)), v = [0, 1, 2].map((k) => q(c, k) - q(a, k)); return hypot(...cross(u, v)) / 2; };
export const shape = { skin, outline, RING };
export default { buildCase };
