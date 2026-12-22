// Fine engraving as geometry: every line is a V-shaped cut, seen as two narrow strips whose normals lean into the cut, so one
// side catches the light and the other falls dark, as on the photograph, and it stays crisp at any distance.
// The strips lie 0.01 to 0.03 above the plate they are cut in. The letters are a plain engraver's sans drawn for this watch as strokes.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';

const DEG = Math.PI / 180;
const bow = (cx, cy, rx, ry, a0, a1, n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 18))) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

// [width, ...strokes], in capitals of height 1. A stroke whose last point is its first is closed.
const GLYPHS = {
  A: [0.60, [[0, 0], [0.30, 1], [0.60, 0]], [[0.11, 0.35], [0.49, 0.35]]],
  C: [0.56, bow(0.30, 0.5, 0.30, 0.5, 48, 312)],
  D: [0.56, [[0, 0], [0, 1], [0.20, 1], ...bow(0.20, 0.5, 0.36, 0.5, 72, -72), [0.20, 0], [0, 0]]],
  E: [0.48, [[0.48, 1], [0, 1], [0, 0], [0.48, 0]], [[0, 0.52], [0.42, 0.52]]],
  G: [0.60, [...bow(0.30, 0.5, 0.30, 0.5, 48, 335), [0.60, 0.45], [0.36, 0.45]]],
  H: [0.56, [[0, 0], [0, 1]], [[0.56, 0], [0.56, 1]], [[0, 0.52], [0.56, 0.52]]],
  I: [0.0, [[0, 0], [0, 1]]],
  L: [0.46, [[0, 1], [0, 0], [0.46, 0]]],
  M: [0.70, [[0, 0], [0, 1], [0.35, 0.12], [0.70, 1], [0.70, 0]]],
  N: [0.56, [[0, 0], [0, 1], [0.56, 0], [0.56, 1]]],
  O: [0.58, bow(0.29, 0.5, 0.29, 0.5, 90, 450)],
  P: [0.52, [[0, 0], [0, 1], [0.28, 1], ...bow(0.28, 0.73, 0.24, 0.27, 72, -72), [0.28, 0.46], [0, 0.46]]],
  R: [0.55, [[0, 0], [0, 1], [0.28, 1], ...bow(0.28, 0.74, 0.25, 0.26, 72, -72), [0.28, 0.48], [0, 0.48]], [[0.28, 0.48], [0.55, 0]]],
  S: [0.56, [...bow(0.28, 0.745, 0.25, 0.255, 28, 250), ...bow(0.28, 0.255, 0.28, 0.255, 70, -152)]],
  T: [0.58, [[0, 1], [0.58, 1]], [[0.29, 1], [0.29, 0]]],
  W: [0.80, [[0, 1], [0.20, 0], [0.40, 0.94], [0.60, 0], [0.80, 1]]],
  '/': [0.34, [[0, -0.04], [0.34, 1.04]]],
  0: [0.48, bow(0.24, 0.5, 0.24, 0.5, 90, 450)],
  1: [0.18, [[0, 0.80], [0.18, 1], [0.18, 0]]],
  3: [0.50, [...bow(0.25, 0.76, 0.22, 0.24, 150, -70), ...bow(0.25, 0.265, 0.25, 0.265, 70, -150)]],
  4: [0.54, [[0.40, 0], [0.40, 1], [0, 0.28], [0.54, 0.28]]],
  7: [0.48, [[0, 1], [0.48, 1], [0.17, 0]]],
  9: [0.50, bow(0.25, 0.70, 0.25, 0.30, 0, 360), bow(0.02, 0.70, 0.48, 0.70, 0, -68)],
};

/** Lays a word out: strokes in mm, centred on x = 0, capitals `cap` tall from y = 0, letters spread to be `width` wide over all. */
export function word(text, cap, width) {
  const set = [...text].map(c => (c === ' ' ? null : GLYPHS[c])), wide = set.map(g => (g ? g[0] * cap : 0.42 * cap));
  const gap = (width - wide.reduce((a, b) => a + b, 0)) / (set.length - 1), out = [];
  if (set.some((g, i) => !g && text[i] !== ' ')) throw new Error(`no letter for "${text}"`);
  let x = -width / 2;
  set.forEach((g, i) => { if (g) for (const s of g.slice(1)) out.push(s.map(([a, b]) => [x + a * cap, b * cap])); x += wide[i] + gap; });
  return out;
}
/** Wraps strokes laid out by word() round a circle of radius r (at mid-letter), centred on `angle` (degrees, anticlockwise from
 *  +X). inwards: the letters' tops point at the centre and the word runs anticlockwise; otherwise outwards and clockwise. */
export const round = (strokes, cap, r, angle, inwards) => strokes.map(s => s.map(([x, y]) => {
  const h = y - cap / 2, a = angle * DEG + (inwards ? x : -x) / r, q = inwards ? r - h : r + h;
  return [q * Math.cos(a), q * Math.sin(a)];
}));
export const moved = (strokes, dx, dy) => strokes.map(s => s.map(([x, y]) => [x + dx, y + dy]));

const soup = () => {
  const P = [], N = [];
  return {
    tri(a, b, c, na, nb, nc) { P.push(...a, ...b, ...c); N.push(...na, ...(nb || na), ...(nc || na)); },
    geometry() {
      const g = new THREE.BufferGeometry(), n = P.length / 3;
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
      return g;
    },
  };
};
const lean = (x, y, tilt) => { const l = Math.hypot(x, y) || 1, s = Math.sin(tilt); return [x / l * s, y / l * s, Math.cos(tilt)]; };

/** The cut lines: strokes `width` wide, on the plane z facing +Z, their walls falling at `tilt` radians. */
export function grooves(strokes, z, { width = 0.15, tilt = 0.75 } = {}) {
  const S = soup(), h = width / 2;
  strokes.forEach((line, k) => {
    const pts = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-5), n = pts.length;
    const closed = n > 3 && Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-4, Z = z + (k % 5) * 0.003;   // crossing strokes never share a plane
    const way = (i) => { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const side = pts.map((p, i) => {                    // the mitred edge to the left of the line at each point
      const prev = i ? way(i - 1) : closed ? way(n - 2) : way(0), next = i < n - 1 ? way(i) : closed ? way(0) : way(n - 2);
      const m = [-(prev[1] + next[1]), prev[0] + next[0]], l = Math.hypot(...m) || 1, u = [m[0] / l, m[1] / l], c = Math.max(0.42, u[0] * -next[1] + u[1] * next[0]);
      return [u[0] * h / c, u[1] * h / c];
    });
    // the line's direction where piece i meets piece j: shared on a curve, its own at a corner (over 40 degrees)
    const turn = (i, j) => { const a = way(i), b = way(j); return a[0] * b[0] + a[1] * b[1] > 0.766 ? [a[0] + b[0], a[1] + b[1]] : a; };
    const at = (i, f) => [pts[i][0] + side[i][0] * f, pts[i][1] + side[i][1] * f, Z];
    for (let i = 0; i < n - 1; i++) {
      const [d, e] = [turn(i, i ? i - 1 : closed ? n - 2 : i), turn(i, i < n - 2 ? i + 1 : closed ? 0 : i)];
      const L = lean(d[1], -d[0], tilt), R = lean(-d[1], d[0], tilt), L2 = lean(e[1], -e[0], tilt), R2 = lean(-e[1], e[0], tilt);     // the left wall faces right, and the right wall left
      S.tri(at(i, 0), at(i + 1, 0), at(i + 1, 1), L, L2, L2); S.tri(at(i, 0), at(i + 1, 1), at(i, 1), L, L2, L);
      S.tri(at(i, -1), at(i + 1, -1), at(i + 1, 0), R, R2, R2); S.tri(at(i, -1), at(i + 1, 0), at(i, 0), R, R2, R);
    }
    if (!closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) {                          // round ends, as a turning cutter leaves them
      const d = way(i ? n - 2 : 0), a0 = Math.atan2(d[1] * s, d[0] * s) - Math.PI / 2, p = pts[i];
      for (let j = 0; j < 6; j++) {
        const a = a0 + Math.PI * j / 6, b = a0 + Math.PI * (j + 1) / 6, m = (a + b) / 2;
        S.tri([p[0], p[1], Z], [p[0] + h * Math.cos(a), p[1] + h * Math.sin(a), Z], [p[0] + h * Math.cos(b), p[1] + h * Math.sin(b), Z], lean(-Math.cos(m), -Math.sin(m), tilt));
      }
    }
  });
  return S.geometry();
}

/** Broad letters cut with a flat floor: { floor, walls }. letters: [{ outline, holes }] as logo.js gives them. */
export function sunk(letters, z, { wall = 0.09, tilt = 0.8, dx = 0, dy = 0 } = {}) {
  const W = soup(), F = soup(), ccw = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0) > 0;
  const go = (line, into) => {                            // the wall round one line; `into` is +1 for the outline, -1 for a hole
    const p = (ccw(line) ? line : line.slice().reverse()).map(([x, y]) => [x + dx, y + dy]), q = insetPoly(p, wall * into), n = p.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1];
      if (Math.hypot(ex, ey) < 1e-6) continue;
      const l = Math.hypot(ex, ey), near = (k, m) => {      // the edge's own direction at this end, or shared with the next where the outline is a curve
        const fx = p[m][0] - p[k][0], fy = p[m][1] - p[k][1], f = Math.hypot(fx, fy);
        const [x, y] = f > 1e-6 && (ex * fx + ey * fy) / (l * f) > 0.766 ? [ex / l + fx / f, ey / l + fy / f] : [ex, ey];
        return lean(-y * into, x * into, tilt);
      };
      const N = near((i + n - 1) % n, i), N2 = near(j, (j + 1) % n), a = [...p[i], z], b = [...p[j], z], c = [...q[j], z], d = [...q[i], z];
      // where a corner is rounder than the wall is wide the wall folds over itself: its neighbours cover that sliver, so it is left out
      const at = new Map([[a, N], [d, N], [b, N2], [c, N2]]);
      const put = (u, v, w) => { if ((v[0] - u[0]) * (w[1] - u[1]) - (w[0] - u[0]) * (v[1] - u[1]) > 0) W.tri(u, v, w, at.get(u), at.get(v), at.get(w)); };
      if (into > 0) { put(a, b, c); put(a, c, d); } else { put(a, c, b); put(a, d, c); }
    }
    return q;
  };
  for (const { outline, holes } of letters) {
    const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), body = go(outline, 1), voids = (holes || []).map(h => go(h, -1));
    const all = [...body, ...voids.flat()];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(body), voids.map(v))) {
      const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      F.tri([...A, z], [...(up ? B : C), z], [...(up ? C : B), z], [0, 0, 1]);
    }
  }
  return { walls: W.geometry(), floor: F.geometry() };
}
