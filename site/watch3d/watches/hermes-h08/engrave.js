// The engraver's sans on this watch, one stroke wide: the words on the back's plate and round the rotor's rim, cut as shallow grooves that take
// the light on their two walls. Not the slab serifs of HERMÈS and not the dial's figures (numerals.js).
// [R] shapes: caseback-engraving-beyondthedial-10 and -11, caseback-titanium-h1837-timeandtidewatches-14.
import * as THREE from '../../vendor/three.module.js';
import { DEG } from '../../kit/geo.js';

const arc = (cx, cy, rx, ry, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const O = (w, y0 = 0, y1 = 1) => { const p = arc(w / 2, (y0 + y1) / 2, w / 2, (y1 - y0) / 2, 90, 450, 28); return p; };
// Each letter on a height of 1: its width, then its strokes.
const G = {
  A: [0.7, [[0, 0], [0.35, 1], [0.7, 0]], [[0.12, 0.33], [0.58, 0.33]]],
  B: [0.6, [[0, 0.53], [0.33, 0.53], ...arc(0.33, 0.265, 0.27, 0.265, 90, -90), [0, 0], [0, 1], [0.3, 1], ...arc(0.3, 0.765, 0.25, 0.235, 90, -90), [0, 0.53]]],
  C: [0.68, arc(0.38, 0.5, 0.38, 0.5, 48, 312, 24)],
  D: [0.66, [[0, 0], [0.24, 0], ...arc(0.24, 0.5, 0.42, 0.5, -90, 90, 18), [0, 1], [0, 0]]],
  E: [0.52, [[0.52, 0], [0, 0], [0, 1], [0.5, 1]], [[0, 0.52], [0.45, 0.52]]],
  F: [0.5, [[0, 0], [0, 1], [0.5, 1]], [[0, 0.52], [0.44, 0.52]]],
  G: [0.74, [...arc(0.39, 0.5, 0.39, 0.5, 45, 315, 24), [0.7, 0.45], [0.42, 0.45]]],
  H: [0.64, [[0, 0], [0, 1]], [[0.64, 0], [0.64, 1]], [[0, 0.52], [0.64, 0.52]]],
  I: [0, [[0, 0], [0, 1]]],
  J: [0.4, [[0.4, 1], [0.4, 0.22], ...arc(0.2, 0.22, 0.2, 0.22, 0, -170)]],
  K: [0.6, [[0, 0], [0, 1]], [[0.56, 1], [0, 0.4]], [[0.2, 0.61], [0.6, 0]]],
  L: [0.48, [[0, 1], [0, 0], [0.48, 0]]],
  M: [0.76, [[0, 0], [0, 1], [0.38, 0.12], [0.76, 1], [0.76, 0]]],
  N: [0.66, [[0, 0], [0, 1], [0.66, 0], [0.66, 1]]],
  O: [0.78, O(0.78)],
  P: [0.58, [[0, 0], [0, 1], [0.31, 1], ...arc(0.31, 0.73, 0.27, 0.27, 90, -90), [0, 0.46]]],
  S: [0.58, [...arc(0.29, 0.755, 0.26, 0.245, 28, 262, 16), ...arc(0.29, 0.258, 0.29, 0.258, 82, -152, 16)]],
  T: [0.62, [[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
  U: [0.64, [[0, 1], [0, 0.32], ...arc(0.32, 0.32, 0.32, 0.32, 180, 360, 14), [0.64, 1]]],
  V: [0.68, [[0, 1], [0.34, 0], [0.68, 1]]],
  W: [0.98, [[0, 1], [0.25, 0], [0.49, 1], [0.73, 0], [0.98, 1]]],
  Y: [0.64, [[0, 1], [0.32, 0.48], [0.64, 1]], [[0.32, 0.48], [0.32, 0]]],
  a: [0.46, [[0.46, 0.68], [0.46, 0]], O(0.44, 0, 0.7)],
  1: [0.3, [[0, 0.76], [0.28, 1], [0.28, 0]]],
  2: [0.54, [...arc(0.27, 0.72, 0.26, 0.28, 165, -30, 14), [0, 0], [0.55, 0]]],
  4: [0.6, [[0.45, 0], [0.45, 1], [0, 0.28], [0.6, 0.28]]],
  7: [0.54, [[0, 1], [0.54, 1], [0.18, 0]]],
  8: [0.56, O(0.52, 0.53, 1).map(([x, y]) => [x + 0.02, y]), O(0.56, 0, 0.53)],
  '.': [0, [[0, 0], [0, 0.07]]],
  '-': [0.34, [[0, 0.46], [0.34, 0.46]]],
  '(': [0.2, arc(0.5, 0.45, 0.5, 0.68, 132, 228, 10)],
  ')': [0.2, arc(-0.3, 0.45, 0.5, 0.68, 48, -48, 10)],
  ' ': [0.3],
};

/** Where each letter begins, in cap heights, and the whole length. gap: the air between two letters. */
function lay(str, gap) { let x = 0; const at = [...str].map((c) => { const a = x; x += G[c][0] + gap; return a; }); return { at, long: x - gap }; }
const glyph = (c, f) => G[c].slice(1).map((l) => l.map(f));

/** A word on a straight line, its middle at (x, y), turned by `turn` degrees: a list of strokes in mm. width stretches it to that many mm. */
export function line(str, cap, { x = 0, y = 0, turn = 0, gap = 0.26, width = 0 } = {}) {
  const { at, long } = lay(str, gap), k = width ? width / long : cap, c = Math.cos(turn * DEG), s = Math.sin(turn * DEG);
  return [...str].flatMap((ch, i) => glyph(ch, ([u, v]) => { const p = (at[i] + u - long / 2) * k, q = (v - 0.5) * cap; return [x + c * p - s * q, y + s * p + c * q]; }));
}
/** A word round a circle of radius r (the feet of its letters), its middle at `mid` degrees anticlockwise from +x. Heads point out, or in. */
export function round(str, cap, r, mid, { gap = 0.26, inward = false, span = 0 } = {}) {
  const { at, long } = lay(str, gap), k = span ? span * DEG * r / long : cap, d = inward ? 1 : -1;
  return [...str].flatMap((ch, i) => {
    const w = G[ch][0], a = mid * DEG + d * (at[i] + w / 2 - long / 2) * k / r, c = Math.cos(a), s = Math.sin(a);
    return glyph(ch, ([u, v]) => { const p = (u - w / 2) * k, q = r - d * v * cap; return [c * q - s * d * p, s * q + c * d * p]; });
  });
}

/** Strokes as grooves w wide, seen from +z, drawn at height z (a hair over the face they are cut in). depth: how steep the walls look, 0 to 1. */
export function groove(strokes, w, z, depth = 0.55) {
  const P = [], N = [], I = [], h = w / 2, tilt = Math.hypot(depth, 1);
  for (const l of strokes) {
    const n = l.length, shut = n > 3 && Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-6, base = P.length / 3;
    for (let i = 0; i < n; i++) {
      const a = i ? l[i - 1] : shut ? l[n - 2] : null, b = i < n - 1 ? l[i + 1] : shut ? l[1] : null;
      const dir = (p, q) => { const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / m, (q[1] - p[1]) / m]; };
      const u = a ? dir(a, l[i]) : dir(l[i], b), v = b ? dir(l[i], b) : u, t = [u[0] + v[0], u[1] + v[1]], m = Math.hypot(...t) || 1, nx = -t[1] / m, ny = t[0] / m;
      const k = Math.min(1.9, 1 / Math.max(0.3, Math.abs(nx * -u[1] + ny * u[0]))) * h;       // the corner's miter
      const e = !shut && (i === 0 || i === n - 1) ? h * 0.8 * (i ? 1 : -1) : 0, x = l[i][0] + e * u[0], y = l[i][1] + e * u[1];   // ends run on a little
      // left wall leans to the right, right wall to the left
      P.push(x + k * nx, y + k * ny, z, x, y, z, x, y, z, x - k * nx, y - k * ny, z);
      for (const s of [-1, -1, 1, 1]) N.push(s * nx * depth / tilt, s * ny * depth / tilt, 1 / tilt);
      if (i) for (const j of [0, 2]) { const o = base + 4 * i + j, p = o - 4; I.push(p, p + 1, o, p + 1, o + 1, o); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
  return g;
}
