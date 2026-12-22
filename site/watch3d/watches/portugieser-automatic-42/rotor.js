// The rotor of calibre 52011 and the Pellaton winding beside it, drawn from behind (calibre.js gives the frame).
//
// The rotor is built hanging straight down, its weight towards -Y, and turned to ROTOR.axis at rest. It is the same left and right,
// so only its right half is written down. All of it is read off the maker's picture of the back at 81.75 px/mm. That picture draws the
// weight 0.32 mm lower than the hub it turns on; on the real watch (Watch Advice's picture) every ring runs true about the axis,
// so the offset is taken out here.
import * as THREE from '../../vendor/three.module.js';
import { merge, roundPoly, rng, planarUV, polyArea, BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { makeFinishes, screw, domed, ringPts, rotorSwing } from '../../kit/finishes.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { H, AT, ROTOR } from './calibre.js';

// NOT IN DIMS: [R] the medallion's centre is 13.48 from the axis once the drawn offset is out (ROTOR.medallion has 13.87).
const MEDAL_Y = -13.48;
// NOT IN DIMS: [R] outside the weight's bevel a lower ledge runs on to here; on the real watch it is 0.90 of the case's radius.
const LEDGE_R = 18.88;
const LEDGE_TOP = -0.03;     // [E] under h 0, where the case back's own parts begin
const BEVEL = 0.43, BEVEL_RIM = 0.34;   // widths [R]
const BEVEL_DROP = 0.27, BEVEL_ROUND = 26;   // [E] 32 degrees on average, rounded from 6 to 58: whichever way it faces, some of it finds a bright wall
const FLOOR = 0.23;          // [E] floor of the two sunk panels
const HUB_DISC = 2.56, HUB_RING = 1.26, BALL = 0.5;        // [R]
const FAN = [1.5, 8];        // [R] the brushing is not straight: its lines spread from about here, above the hub

// ------------------------------------------------------------------------------------------------ shapes

const arcPts = (cx, cy, r, a0, a1, n, ry = r) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * DEG;
  return [cx + r * Math.cos(a), cy + ry * Math.sin(a)];
});
const mirror = (pts) => pts.map(([x, y, ...r]) => [-x, y, ...r]).reverse();
const open = (l) => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
const turned = (l, ccw) => ((polyArea(l) > 0) === ccw ? l : l.slice().reverse());

function geometry(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/**
 * The edge of a flat part: a wall from z0 and a broad chamfer up to z1, for one closed line. `hole` says that the metal lies outside
 * it. The chamfer is a shallow arc and carries that arc's own normals, so a lamp runs along it as a line and not as a flat patch.
 * width is a number or a function of a point. Returns { edge, top }, top being the line where the flat face begins.
 */
function bevel(line, { z0, z1, width, drop = width, hole = false, steps = 4, crown = 16, sharp = 0.86, flare = 0 }) {
  const l = turned(open(line), !hole), n = l.length, P = [], N = [], U = [];
  const out = l.map((p, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / d, -(q[0] - p[0]) / d]; });
  const w = l.map((p, i) => { const q = l[(i + 1) % n]; return typeof width === 'function' ? width((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) : width; });
  const top = l.map((p, i) => {
    const a = out[(i + n - 1) % n], b = out[i], wa = w[(i + n - 1) % n], wb = w[i], det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 0.05) { const m = (wa + wb) / 2 / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * m, p[1] - (a[1] + b[1]) * m]; }
    return [p[0] - (wa * b[1] - wb * a[1]) / det, p[1] - (wb * a[0] - wa * b[0]) / det];
  });
  const at = (i, j) => {   // the normal of edge i at the end it shares with edge j
    const a = out[i], b = out[(j + n) % n];
    if (a[0] * b[0] + a[1] * b[1] < sharp) return a;
    const d = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / d, (a[1] + b[1]) / d];
  };
  const put = (p, q, t, z, lean, nn) => {
    const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
    P.push(x, y, z); N.push(nn[0] * Math.cos(lean), nn[1] * Math.cos(lean), Math.sin(lean)); U.push(x / BRUSH_TILE, y / BRUSH_TILE);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = at(i, i - 1), nb = at(i, i + 1), lean0 = Math.atan2(w[i], drop), sag = Math.tan(crown * DEG) / 4;
    const prof = [];
    if (z1 - drop - z0 > 1e-4) prof.push([[0, z0, flare], [0, z1 - drop, flare]]);
    const ch = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, b = 4 * t * (1 - t) * sag;
      ch.push([t - b * drop / w[i], z1 - drop + drop * t + b * w[i], lean0 + (2 * t - 1) * crown * DEG]);
    }
    prof.push(ch);
    for (const run of prof) for (let k = 0; k + 1 < run.length; k++) {
      const [t0, h0, e0] = run[k], [t1, h1, e1] = run[k + 1];
      put(l[i], top[i], t0, h0, e0, na); put(l[j], top[j], t0, h0, e0, nb); put(l[j], top[j], t1, h1, e1, nb);
      put(l[i], top[i], t0, h0, e0, na); put(l[j], top[j], t1, h1, e1, nb); put(l[i], top[i], t1, h1, e1, na);
    }
  }
  return { edge: geometry(P, N, U), top };
}

/** A flat face at z between an outer line and its holes. */
function face(outer, holes, z, uv = (x, y) => [x, y]) {
  const loops = [turned(open(outer), true), ...holes.map((h) => turned(open(h), false))], flat = loops.flat(), v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  const tris = THREE.ShapeUtils.triangulateShape(v2(loops[0]), loops.slice(1).map(v2)).map((t) => t.map((i) => flat[i]));
  const P = [], N = [], U = [];
  for (const [a, b, c] of tris) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    for (const p of area > 0 ? [a, b, c] : [a, c, b]) { P.push(p[0], p[1], z); N.push(0, 0, 1); U.push(...uv(p[0], p[1])); }
  }
  return geometry(P, N, U);
}

/** A flat part: outer line and holes, each with its chamfer. Returns { top, edge }. */
function part(outer, holes, z0, z1, width, { drop = width, holeWidth = width, uv, steps = 2, crown = 9 } = {}) {
  const o = bevel(outer, { z0, z1, width, drop, steps, crown }), h = holes.map((l) => bevel(l, { z0, z1, width: holeWidth, drop: Math.min(drop, holeWidth), hole: true, steps, crown }));
  return { top: face(o.top, h.map((x) => x.top), z1, uv), edge: merge([o.edge, ...h.map((x) => x.edge)]) };
}

/** A body of revolution about +Z through (cx, cy), from [r, z] runs listed from the outside in; each run is smooth. */
function turnedBody(runs, segs = 64, cx = 0, cy = 0) {
  return merge(runs.map((run) => {
    const g = new THREE.LatheGeometry(run.map(([r, z]) => new THREE.Vector2(r, z)), segs).toNonIndexed();
    return g.rotateX(Math.PI / 2).translate(cx, cy, 0);
  }));
}

// ----------------------------------------------------------------------------------------------- lettering

// The capitals of the panels, the medallion's rim and the ceramic wheel, drawn as outlines one unit tall; t is the weight of a stroke.
function sans(ch, t) {
  const s = t * 1.06;
  switch (ch) {
    case 'I': return [[[0, 0], [t, 0], [t, 1], [0, 1]]];
    case 'H': { const w = 0.82, a = 0.5 - t * 0.46, b = 0.5 + t * 0.46; return [[[0, 0], [t, 0], [t, a], [w - t, a], [w - t, 0], [w, 0], [w, 1], [w - t, 1], [w - t, b], [t, b], [t, 1], [0, 1]]]; }
    case 'F': { const w = 0.77, a = 0.39, h = t * 0.93; return [[[0, 0], [t, 0], [t, a], [w - 0.06, a], [w - 0.06, a + h], [t, a + h], [t, 1 - h], [w, 1 - h], [w, 1], [0, 1]]]; }
    case 'E': { const w = 0.76, h = t * 0.93, a = 0.5 - h / 2; return [[[0, 0], [w, 0], [w, h], [t, h], [t, a], [w - 0.05, a], [w - 0.05, a + h], [t, a + h], [t, 1 - h], [w, 1 - h], [w, 1], [0, 1]]]; }
    case 'N': { const w = 0.85, d = t * 1.1, k = t / (w - d); return [[[0, 0], [t, 0], [t, 1 - k], [w - d, 0], [w, 0], [w, 1], [w - t, 1], [w - t, k], [d, 1], [0, 1]]]; }
    case 'U': { const w = 0.86, r = w / 2; return [[...arcPts(r, r, r, 180, 360, 18), [w, 1], [w - t, 1], ...arcPts(r, r, r - t, 0, -180, 14), [t, 1], [0, 1]]]; }
    case 'C': return [[...arcPts(0.51, 0.5, 0.51, 44, 316, 34), ...arcPts(0.51, 0.5, 0.51 - t, 312, 48, 28)]];
    case 'O': return [arcPts(0.52, 0.5, 0.52, 0, 350, 35), arcPts(0.52, 0.5, 0.52 - t, 0, 348, 29)];
    case 'S': return [ribbon(spline([[0.7, 0.78], [0.55, 0.88], [0.38, 0.9], [0.18, 0.85], [0.105, 0.71], [0.19, 0.575], [0.395, 0.505], [0.615, 0.425], [0.7, 0.285], [0.615, 0.15], [0.41, 0.1], [0.22, 0.13], [0.07, 0.235]], 3).filter((p, i, l) => i !== 1 && i !== l.length - 2), t * 0.96)];
    case 'D': return [[[0, 0], ...arcPts(0.4, 0.5, 0.49, -90, 90, 20, 0.5), [0, 1]], [[t, t * 0.95], ...arcPts(0.4, 0.5, 0.49 - t, -90, 90, 16, 0.5 - t * 0.95), [t, 1 - t * 0.95]]];
    case 'P': return [[[0, 0], [t, 0], [t, 0.32], ...arcPts(0.42, 0.66, 0.34, -90, 90, 16), [0, 1]], [[t, 0.32 + t * 0.92], ...arcPts(0.42, 0.66, 0.34 - t * 0.92, -90, 90, 12), [t, 1 - t * 0.92]]];
    case 'R': return [[[0, 0], [t, 0], [t, 0.34], [0.39, 0.34], [0.62, 0], [0.62 + t * 1.2, 0], ...arcPts(0.43, 0.67, 0.33, -58, 90, 15), [0, 1]], [[t, 0.34 + t * 0.9], ...arcPts(0.43, 0.67, 0.33 - t * 0.9, -90, 90, 12), [t, 1 - t * 0.9]]];
    case 'B': { const h = t * 0.85; return [[[0, 0], ...arcPts(0.5, 0.285, 0.285, -90, 62, 14), ...arcPts(0.45, 0.755, 0.245, -48, 90, 12), [0, 1]], [[t, h], ...arcPts(0.5, 0.285, 0.285 - h, -90, 90, 9), [t, 0.57 - h]], [[t, 0.52 + h * 0.98], ...arcPts(0.45, 0.76, 0.24 - h * 0.98, -90, 90, 8), [t, 1 - h * 0.98]]]; }
    case 'A': { const w = 1.02, c = w / 2, a = t * 0.56, g = c - a, y0 = 0.19, y1 = y0 + t * 0.85; return [[[0, 0], [s, 0], [s + g * y0, y0], [w - s - g * y0, y0], [w - s, 0], [w, 0], [c + a, 1], [c - a, 1]], [[s + g * y1, y1], [w - s - g * y1, y1], [c, (c - s) / g]]]; }
    case 'V': { const w = 0.98, c = w / 2, a = t * 0.54, g = c - a; return [[[c - a, 0], [c + a, 0], [w, 1], [w - s, 1], [c, 1 - (c - s) / g], [s, 1], [0, 1]]]; }
    case 'W': { const w = 1.44, m = w / 2, a = t * 0.5, b = 0.425, g = b - a, y = (b - s) / g; return [[[b - a, 0], [b + a, 0], [m, y * 0.98], [w - b - a, 0], [w - b + a, 0], [w, 1], [w - s, 1], [w - b, 1 - y], [m + a, 1], [m - a, 1], [b, 1 - y], [s, 1], [0, 1]]]; }
    case 'Y': { const w = 0.97, c = w / 2; return [[[c - t / 2, 0], [c + t / 2, 0], [c + t / 2, 0.41], [w, 1], [w - s * 1.14, 1], [c, 0.41 + t * 0.85], [s * 1.14, 1], [0, 1], [c - t / 2, 0.41]]]; }
    case 'T': { const w = 0.8, c = w / 2, h = 1 - t * 0.95; return [[[c - t / 2, 0], [c + t / 2, 0], [c + t / 2, h], [w, h], [w, 1], [0, 1], [0, h], [c - t / 2, h]]]; }
    case 'L': return [[[0, 0], [0.66, 0], [0.66, t * 0.95], [t, t * 0.95], [t, 1], [0, 1]]];
    case 'M': { const w = 1, c = w / 2, a = t * 0.5; return [[[0, 0], [t, 0], [t, 0.72], [c - a, 0.1], [c + a, 0.1], [w - t, 0.72], [w - t, 0], [w, 0], [w, 1], [w - t * 1.05, 1], [c, 0.29], [t * 1.05, 1], [0, 1]]]; }
    case 'G': return [[...arcPts(0.51, 0.5, 0.51, 44, 354, 38), [1.02, 0.52], [0.56, 0.52], [0.56, 0.52 - t * 0.9], [1.0 - t, 0.52 - t * 0.9], ...arcPts(0.51, 0.5, 0.51 - t, 340, 48, 30)]];
    case '7': return [[[0.14, 0], [0.14 + s * 1.12, 0], [0.76, 1 - t * 0.7], [0.76, 1], [0, 1], [0, 1 - t * 0.93], [0.505, 1 - t * 0.93]]];
    default: throw new Error(`rotor: no letter ${ch}`);
  }
}

// IWC on the medallion: serif capitals with their measured places, mm from the medallion's centre.
const SERIF = [
  [[-1.84, -0.66], [-1.33, -0.66], [-1.33, -0.61], [-1.45, -0.57], [-1.47, -0.5], [-1.47, 0.62], [-1.45, 0.69], [-1.34, 0.72], [-1.34, 0.77], [-1.83, 0.77], [-1.83, 0.72], [-1.71, 0.69], [-1.69, 0.62], [-1.69, -0.5], [-1.71, -0.57], [-1.84, -0.61]],
  [[-0.645, -0.66], [-0.575, -0.66], [-0.265, 0.18], [0.075, -0.66], [0.145, -0.66], [0.6, 0.6], [0.66, 0.7], [0.75, 0.73], [0.75, 0.78], [0.32, 0.78], [0.32, 0.73], [0.46, 0.7], [0.48, 0.6], [0.185, -0.23], [-0.11, 0.58], [-0.115, 0.69], [0.0, 0.73], [0.0, 0.78], [-0.5, 0.78], [-0.5, 0.73], [-0.4, 0.68], [-0.34, 0.56], [-0.31, 0.45], [-0.53, -0.22], [-0.82, 0.58], [-0.83, 0.69], [-0.72, 0.73], [-0.72, 0.78], [-1.23, 0.78], [-1.23, 0.73], [-1.12, 0.68], [-1.06, 0.56]],
  [[1.83, 0.37], [1.88, 0.37], [1.87, 0.8], [1.82, 0.8], [1.76, 0.71], ...arcPts(1.42, 0.07, 0.72, 64, 318, 30), [1.9, -0.32], [1.85, -0.29], ...arcPts(1.5, 0.07, 0.56, -46, -300, 26, 0.655), [1.78, 0.56]],
];

/** Points of a smooth line through the given ones. */
function spline(p, n) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    out.push([0, 1].map((j) => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j])))));
  }
  out.push(p[p.length - 1]);
  return out;
}
/** The outline of a line drawn `w` wide, with square ends. */
function ribbon(p, w) {
  const side = (k) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + k * (b[1] - a[1]) / d * w / 2, q[1] - k * (b[0] - a[0]) / d * w / 2]; });
  return [...side(1), ...side(-1).reverse()];
}

/** Raised letters. set: [letter, clock angle] pairs about (cx, cy); feet: 1 when the feet point outward. Tops lean a little from their
 *  middle, as polishing leaves them, so each letter takes the light by itself. */
function relief(set, { cx = 0, cy = 0, r, cap, t, feet = 1, z0, z1, width }) {
  const out = [];
  for (const [ch, deg] of set) {
    const loops = sans(ch, t), xs = loops[0].map((p) => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const a = deg * DEG, ux = [feet > 0 ? -Math.cos(a) : Math.cos(a), feet > 0 ? Math.sin(a) : -Math.sin(a)], uy = [-ux[1], ux[0]];
    const c = [cx + r * Math.sin(a), cy + r * Math.cos(a)];
    const put = ([x, y]) => { const X = (x - mid) * cap, Y = (y - 0.5) * cap; return [c[0] + ux[0] * X + uy[0] * Y, c[1] + ux[1] * X + uy[1] * Y]; };
    out.push(raised(loops.map((l) => l.map(put)), c, cap * 0.7, z0, z1, width));
  }
  return merge(out);
}
function raised([outer, ...holes], c, size, z0, z1, width, lean = 0.2) {
  const g = part(outer, holes, z0, z1, width, { drop: Math.min(width, z1 - z0 - 0.02), steps: 1, crown: 6 });
  return merge([domed(g.top, c, size, lean), g.edge]);
}

// ----------------------------------------------------------------------------------------------- outlines

/** The weight with its hub, seen from above. */
function weightLine() {
  const half = [[ROTOR.R, 0, 0], [12.75, 0, 5], [8, 0.86, 9], [3.2, 1.56, 0.6], ...arcPts(0, 0, 3.56, 36, 84, 10).map((p) => [...p, 0])];
  const top = roundPoly([...half, [0, 3.56, 0], ...mirror(half), ...arcPts(0, 0, ROTOR.R, 181, 359, 150).map((p) => [...p, 0])], 0, 9);
  return top;
}
const slim = () => roundPoly([[3.68, 0, 0.26], [10.42, -0.86, 0.27], [10.42, -1.42, 0.27], [3.38, -1.74, 0.26]], 0.25, 7);
function window_() {
  const R = 13.28, boss = 4.57;
  return roundPoly([[1.89, -3.18, 0.5], [6, -2.95, 6], [9.2, -2.85, 6], [12.97, -2.85, 0.56], ...arcPts(0, 0, R, -18.5, -65.5, 34).map((p) => [...p, 0]),
    [4.43, -12.52, 0.52], ...arcPts(0, MEDAL_Y, boss, 25, 54, 9).map((p) => [...p, 0]), [1.89, -9.32, 0.85]], 0, 8);
}
const slot = () => roundPoly([[-0.52, -5.06], [0.52, -5.06], [0.52, -8.86], [-0.52, -8.86]], 0.27, 7);
const smallHole = () => roundPoly([[-0.54, -2.7], [0.54, -2.7], [0.54, -4.07], [-0.54, -4.07]], 0.47, 9);
function panelLine() {
  const end = (t) => { const a = [4.17, -13.88], b = [3.86, -15.0], c = [2.98, -16.67]; return [0, 1].map((k) => a[k] * (1 - t) * (1 - 2 * t) + 4 * b[k] * t * (1 - t) + c[k] * t * (2 * t - 1)); };
  return roundPoly([[14.46, -1.08, 0.2], [16.9, -1.08, 0.2], ...arcPts(0, 0, 16.93, -6, -77.5, 60).map((p) => [...p, 0]), [...end(1), 0.2],
    ...[0.75, 0.5, 0.25].map((t) => [...end(t), 0]), [...end(0), 0.2], ...arcPts(0, 0, 14.5, -71, -6.5, 54).map((p) => [...p, 0])], 0, 5);
}

// The words, letter by letter: clock angles seen from the back with the rotor hanging straight down, [R].
const WORDS = [
  ...[['I', 82.66], ['W', 78.3], ['C', 73.25], ['S', 67.2], ['C', 63.05], ['H', 58.7], ['A', 54.3], ['F', 49.98], ['F', 46.02], ['H', 42.15], ['A', 37.65], ['U', 33.35], ['S', 29.3], ['E', 25.25], ['N', 21.05]].map(([c, a]) => [c, 180 + a]),
  ...[['7', 18.5], ['D', 23.75], ['A', 27.28], ['Y', 30.75], ['S', 34.05], ['P', 39.15], ['O', 43.0], ['W', 47.55], ['E', 52.3], ['R', 55.85], ['R', 61.15], ['E', 64.75], ['S', 68.0], ['E', 71.4], ['R', 74.95], ['V', 78.5], ['E', 82.2]].map(([c, a]) => [c, 180 - a]),
];
const PROBUS = [['P', -44.6], ['R', -26.8], ['O', -7.3], ['B', 11.6], ['U', 30], ['S', 47.6]];
const SCAFUSIA = [['S', 235.6], ['C', 218.3], ['A', 202.8], ['F', 186.2], ['U', 169.8], ['S', 152.6], ['I', 139.9], ['A', 127.6]];

// The winding, in the calibre's own frame, [R] on the maker's picture; what the rotor hides there is read off SJX's macro.
const CARRIER = [[-5.76, 7.38, 0.22], [-7.12, 6.56, 0.75], [-7.62, 5.6, 0.75], [-6.95, 5.08, 0.6], [-5.75, 4.36, 0.24], [-5.05, 5.02, 0.6], [-4.4, 5.36, 0.9], [-3.5, 5.12, 0.9], [-2.82, 4.3, 1.4], [-2.5, 3.2, 1.6], [-2.45, 1.6, 0.2],
  [0.88, 1.6, 0.2], [0.02, 4.65, 2], [-0.86, 7.62, 0.7], [-1.25, 8.14, 0.5], [-1.97, 8.22, 0.18], [-2.42, 7.12, 1.3], [-3.0, 6.5, 0.9], [-3.8, 6.32, 1.2], [-4.6, 6.62, 1.5]];
const CARRIER_LOW = [[-5.8, 7.24, 0.1], [-4.95, 7.72, 0.8], [-4.35, 8.42, 0.7], [-3.6, 8.74, 0.8], [-2.7, 8.4, 1.5], [-1.9, 8.18, 0.3], [-1.35, 7.4, 0.3], [-1.5, 5.8, 0.3], [-3.4, 5.6, 0.3], [-5.8, 5.5, 0.3]];
const PAWL_UP = [[-7.2, 6.3, 0.45], [-7.25, 5.55, 0.45], [-6.2, 4.75, 0.3], [-5.0, 3.64, 0.04], [-4.12, 3.31, 0.05], [-4.42, 4.5, 0.35], [-4.75, 4.86, 0.2], [-5.6, 5.4, 0.3], [-6.3, 6.35, 0.45]];
const PAWL_TIP = [[-5.06, 3.72, 0.05], [-4.88, 3.27, 0.12], [-5.13, 3.06, 0.03], [-4.86, 2.9, 0.1], [-4.32, 2.76, 0.22], [-4.06, 3.0, 0.2], [-4.16, 3.44, 0.05]];   // its hooked end lies a step lower
const PAWL_DOWN = [[-3.58, 4.9, 0.06], [-3.17, 4.02, 0.15], [-3.24, 3.64, 0.12], [-3.5, 3.6, 0.06], [-3.94, 2.3, 0.16], [-3.74, 1.84, 0.15], [-3.2, 1.5, 0.2], [-3.4, 0.58, 0.2], [-4.05, 0.66, 0.25], [-4.6, 0.12, 0.3], [-4.86, -0.2, 0.1], [-5.33, -0.36, 0.04], [-5.3, -0.9, 0.2], [-4.98, -1.1, 0.16], [-4.8, -0.8, 0.2],
  [-4.7, -0.55, 0.2], [-4.2, -0.4, 0.3], [-3.2, -0.2, 0.4], [-2.55, 1.4, 0.4], [-2.92, 2.1, 0.25], [-3.22, 2.5, 0.3], [-2.98, 3.05, 0.5], [-2.35, 3.9, 0.8], [-1.4, 4.9, 0.6], [-0.35, 4.95, 0.5], [-0.12, 5.75, 0.45], [-0.62, 6.34, 0.4], [-2.4, 5.9, 0.6], [-3.3, 5.5, 0.3]];

// ----------------------------------------------------------------------------------------------- materials

/** The even pits of sand-blasting: a tileable normal map. */
function toothMap(size = 256, seed = 52011) {
  const r = rng(seed), h = Float32Array.from({ length: size * size }, () => r() + r() - 1), d = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 0.3, dy = (at(x, y + 1) - at(x, y - 1)) * 0.3, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const FROST = 3.2;   // mm to one tile of the pits

/** Lays the kit's brushing out as the rotor's: spreading from FAN on the face, and round the axis on the ledge. It is worked out
 *  for every pixel, because carried by the corners of long thin triangles it breaks into crossing scratches. */
function fanned(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFanP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFanP = position.xy;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>
    varying vec2 vFanP;
    vec2 fanUv() {
      if ( length( vFanP ) > ${(ROTOR.R - 0.06).toFixed(2)} ) return vec2( atan( vFanP.x, - vFanP.y ) * 18.4, length( vFanP ) ) / ${BRUSH_TILE.toFixed(1)};
      vec2 d = vec2( vFanP.x - ${FAN[0].toFixed(2)}, ${FAN[1].toFixed(2)} - vFanP.y );
      return vec2( length( d ), atan( d.x, d.y ) * 16.0 ) / ${BRUSH_TILE.toFixed(1)};
    }
    #define vMapUv fanUv()
    #define vNormalMapUv fanUv()`);
}

/** Fills one capital `cap` tall, centred on the canvas's origin. */
function glyph(x, ch, cap, t) {
  const loops = sans(ch, t), xs = loops[0].map((p) => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  x.beginPath();
  for (const l of loops) { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo']((p[0] - mid) * cap, (p[1] - 0.5) * cap)); x.closePath(); }
  x.fill('evenodd');
}

/** CERAMIC and TECHNOLOGY with the two dots, cut into the winding wheel: white is the wheel, the marks are engraved. */
function wheelText(half) {
  const { c, x } = mmCanvas(1024, half);
  x.fillStyle = '#fff'; x.fillRect(-half, -half, 2 * half, 2 * half);
  x.fillStyle = '#4a4a4c';
  const set = (list, r, inward) => { for (const [ch, deg] of list) onCircle(x, r, deg, () => glyph(x, ch, 0.47, 0.135), inward); };
  set([['C', -22.2], ['E', -5.4], ['R', 10.3], ['A', 25.8], ['M', 42.5], ['I', 58.4], ['C', 72]], 2.21, false);
  set([['T', 281.2], ['E', 266], ['C', 250], ['H', 232.6], ['N', 215.8], ['O', 198.1], ['L', 182.4], ['O', 168.3], ['G', 149.8], ['Y', 132.3]], 2.21, true);
  for (const deg of [-50, 101.3]) onCircle(x, 2.2, deg, () => { x.beginPath(); x.arc(0, 0, 0.085, 0, TAU); x.fill(); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** A soft dark copy of the rotor just under it: no lamp casts a shadow on this side, and without one the rotor floats. */
function shadeMap(lines, half) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d'), k = 512 / (2 * half);
  x.setTransform(k, 0, 0, -k, 256, 256);
  x.lineJoin = 'round';
  const trace = () => { x.beginPath(); for (const l of lines) { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } };
  x.fillStyle = '#000'; trace(); x.fill('evenodd');
  for (let i = 1; i <= 9; i++) { x.strokeStyle = `rgba(0,0,0,${(0.085).toFixed(3)})`; x.lineWidth = i * 0.24; trace(); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------------------------------------- build

export async function buildRotor({ M, F, frozen, report }) {
  const group = new THREE.Group(), rotor = new THREE.Group(), wheel = new THREE.Group(), K = makeFinishes(M);
  rotor.name = 'rotor, turning'; wheel.name = 'winding wheel';
  group.add(rotor, wheel);
  const add = (into, name, geos, mat) => { const m = new THREE.Mesh(merge(geos.map((g) => (g.index ? g.toNonIndexed() : g))), mat); m.name = name; into.add(m); return m; };

  const tooth = toothMap();
  // Colours are read off Watch Advice's picture of the real watch: the hub's disc nearly white, the panels a dark, matt grey behind bright
  // letters, the medallion a pale, pinkish gold.
  const blast = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, normalMap: tooth, normalScale: new THREE.Vector2(0.4, 0.4) });
  const frosted = blast(0xd2d2d3, 0.5), ground = blast(0x77787b, 0.58), goldFrost = blast(0xf0c89c, 0.46);
  const goldBright = new THREE.MeshPhysicalMaterial({ color: 0xf8d2a2, metalness: 1, roughness: 0.1 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xb98a3a, metalness: 1, roughness: 0.24 });
  const bright = M.polished.clone(); bright.color.set(0xeceef0);   // rhodium-plated: whiter than the case's steel, and as sharp
  // The broad bevels are the brightest lines of the maker's picture, with a fine grain in them: buffed, not a black mirror. This
  // softness draws the lamps out along them and keeps the ones that face the dark side of the room from going dark.
  const buffed = bright.clone(); buffed.roughness = 0.25;
  const groove = new THREE.MeshPhysicalMaterial({ color: 0x4a4c50, metalness: 1, roughness: 0.34 });
  const frostUV = (x, y) => [x / FROST, y / FROST];
  const satin = M.brushed.clone();   // the rotor's own brushing
  satin.onBeforeCompile = fanned;

  // --- the weight, its arms and hub ---
  const z1 = H.rotor, z0 = H.rotorLow, outline = weightLine(), panels = [panelLine(), mirror(panelLine())];
  const openings = [slim(), mirror(slim()), window_(), mirror(window_()), slot()];
  const rim = (x, y) => (Math.hypot(x, y) > ROTOR.R - 0.02 && y < -0.02 ? BEVEL_RIM : BEVEL);
  const edges = [], brushed = [], frost = [], dark = [];
  const soft = { drop: BEVEL_DROP, crown: BEVEL_ROUND, steps: 6 }, outer = bevel(outline, { z0, z1, width: rim, ...soft });
  const cut = [
    ...openings.map((l) => bevel(l, { z0, z1, width: BEVEL, hole: true, ...soft })),
    bevel(smallHole(), { z0, z1, width: 0.07, hole: true, steps: 2 }),
    ...panels.map((l) => bevel(l, { z0: FLOOR - 0.02, z1, width: 0.075, drop: z1 - FLOOR, hole: true, steps: 2 })),
    bevel(ringPts(ROTOR.medallionR + 0.02, 110, 0, MEDAL_Y), { z0: z1 - 0.15, z1, width: 0.075, hole: true, steps: 2 }),
  ];
  const broad = [outer.edge, ...cut.slice(0, openings.length).map((c) => c.edge)];
  edges.push(...cut.slice(openings.length).map((c) => c.edge));
  brushed.push(face(outer.top, cut.map((c) => c.top), z1));
  const floors = panels.map((l) => face(l, [], FLOOR, frostUV));

  // the ledge that runs round outside the bevel, its grain along the circle
  const band = [...arcPts(0, 0, LEDGE_R, 180.1, 359.9, 170), ...arcPts(0, 0, ROTOR.R - 0.12, 359.9, 180.1, 150)];
  const ledge = part(band, [], z0, LEDGE_TOP, 0.055);
  brushed.push(ledge.top); edges.push(ledge.edge);

  // --- the hub: a frosted disc, a brushed ring standing on it, a collar, and the ball of the axle ---
  const screwAt = [[1.87, 0.6, -90.6], [-1.87, 0.6, -47.6]];   // [R] with the angles of their slots
  const disc = part(ringPts(HUB_DISC, 120), screwAt.map(([x, y]) => ringPts(0.485, 40, x, y)), z1 - 0.05, H.hub, 0.05, { uv: frostUV, holeWidth: 0.03 });   // no wider: the holes all but touch the disc's edge
  frost.push(disc.top); edges.push(disc.edge);
  for (const [x, y, deg] of screwAt) {
    const s = screw([x, y], 0.465, z1 - 0.02, H.hub - 0.015, deg, { slot: 0.15, bevel: 0.035 });
    edges.push(s.head); dark.push(s.slot, face(ringPts(0.56, 32, x, y), [], z1 + 0.015));
  }
  const ring = part(ringPts(HUB_RING, 90), [ringPts(0.7, 56)], H.hub - 0.03, H.hub + 0.05, 0.05);
  brushed.push(ring.top); edges.push(ring.edge);
  edges.push(turnedBody([[[0.71, H.hub - 0.02], [0.7, H.hub + 0.02], [0.67, H.hub + 0.035], [0.64, H.hub + 0.02], [0.625, H.hub - 0.03], [0.62, H.hub - 0.16]],
    Array.from({ length: 12 }, (_, i) => { const a = i / 11 * Math.PI / 2; return [BALL * Math.cos(a) + 1e-5, H.hub - 0.1 + 0.26 * Math.sin(a)]; })], 56));
  dark.push(face(ringPts(0.66, 40), [], H.hub - 0.13));

  // --- the small hole under the hub, with the end of a brass tube at its bottom ---
  const tube = part(ringPts(0.6, 40, 0, -3.3), [ringPts(0.31, 32, 0, -3.06)], z0 - 0.02, z0 + 0.12, 0.04);
  dark.push(face(ringPts(0.8, 32, 0, -3.36), [], z0 + 0.01));

  // --- the raised letters in the panels ---
  broad.push(relief(WORDS, { r: 15.72, cap: 1.05, t: 0.205, z0: FLOOR - 0.01, z1: z1 - 0.005, width: 0.055 }));

  // --- the gold medallion: frosted ground, raised polished lines and letters ---
  const cy = MEDAL_Y, gz = z1 - 0.11, top = z1 + 0.03;   // [E] the lettering casts long shadows on the real one: it stands high
  const field = face(ringPts(ROTOR.medallionR + 0.03, 100, 0, cy), [], gz, frostUV);
  const lens = (grow) => {   // the eye: two arcs that meet in its corners
    const arcOf = (sag, up) => { const c = 3.24 + grow * 1.9, s = sag + grow, R = (c * c + s * s) / (2 * s), a = Math.asin(c / R) / DEG; return arcPts(0, cy + 0.05 + up * (s - R), R, up * 90 - a, up * 90 + a, 40); };
    return [...arcOf(1.37, 1), ...arcOf(1.34, -1).slice(1, -1)];
  };
  const crescent = (y, up) => { const c = 1.62, s = y - 1.1, R = (c * c + s * s) / (2 * s), a = Math.asin(c / R) / DEG; return ribbon(arcPts(0, cy + 0.05 + up * (y - R), R, up * 90 - a, up * 90 + a, 26), 0.08); };
  const goldEdge = turnedBody([[[ROTOR.medallionR, gz - 0.02], [ROTOR.medallionR, z1 - 0.03], [ROTOR.medallionR - 0.02, z1 - 0.012], [ROTOR.medallionR - 0.06, z1 - 0.012], [ROTOR.medallionR - 0.1, gz]]], 110, 0, cy);
  const gold = [goldEdge,
    raised([lens(0.04), lens(-0.04)], [0, cy], 3.4, gz - 0.01, top - 0.01, 0.022, 0.22),
    ...[[2.0, 1], [1.95, -1]].map(([y, up]) => raised([crescent(y, up)], [0, cy], 3.4, gz - 0.01, top - 0.022, 0.022, 0.22)),
    ...SERIF.map((l) => { const xs = l.map((p) => p[0]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, cy + 0.06]; return raised([l.map((p) => [p[0], p[1] + cy])], c, 0.9, gz - 0.01, top + 0.07, 0.03, 0.2); }),
    relief(PROBUS, { cy, r: 2.72, cap: 0.6, t: 0.17, feet: -1, z0: gz - 0.01, z1: top, width: 0.022 }),
    relief(SCAFUSIA, { cy, r: 2.63, cap: 0.6, t: 0.17, z0: gz - 0.01, z1: top, width: 0.022 }),
  ];

  add(rotor, 'rotor face', brushed, satin);
  add(rotor, 'rotor bevels and letters', broad, buffed);
  add(rotor, 'rotor small edges', edges, bright);
  add(rotor, 'rotor frosted', frost, frosted);
  add(rotor, 'rotor panels', floors, ground);
  add(rotor, 'rotor recesses', dark, M.gasket);
  add(rotor, 'rotor brass', [tube.top, tube.edge], brass);
  add(rotor, 'medallion ground', [field], goldFrost);
  add(rotor, 'medallion relief', gold, goldBright);
  const shadeHalf = 20, shade = add(rotor, 'rotor shade', [planarUV(new THREE.PlaneGeometry(2 * shadeHalf, 2 * shadeHalf), shadeHalf).translate(0, 0, z0 - 0.03)],
    new THREE.MeshBasicMaterial({ map: shadeMap([outline, ...openings], shadeHalf), transparent: true, opacity: 0.6, depthWrite: false }));
  shade.renderOrder = 1;

  // --- the ceramic wheel, drawn about its own middle ---
  const cr = AT.ceramicR + 0.03, half = 3.4, TEETH = 84, saw = [];
  for (let i = 0; i < TEETH; i++) { const p = TAU / TEETH, a = -i * p; saw.push([cr * Math.cos(a), cr * Math.sin(a)], [(cr - 0.13) * Math.cos(a - p * 0.1), (cr - 0.13) * Math.sin(a - p * 0.1)], [(cr - 0.05) * Math.cos(a - p * 0.62), (cr - 0.05) * Math.sin(a - p * 0.62)]); }
  const cer = part(saw, [ringPts(1.15, 64)], H.ceramicLow, H.ceramic, 0.028, { steps: 1 });
  const ceramicFace = K.sunburst({ color: 0x545657, roughness: 0.4, rays: 460, relief: 0.16, tone: 0.5, map: wheelText(half), engrave: 0.03, glare: 0.6 });
  add(wheel, 'ceramic wheel, face', [planarUV(cer.top, half)], ceramicFace);
  add(wheel, 'ceramic wheel, teeth', [cer.edge], F.ceramic);
  const gloss = F.ceramic.clone(); gloss.roughness = 0.16;
  const zs = H.ceramic + 0.09, R = 0.87, cuts = [[-R, -0.47], [-0.38, -0.1], [0.1, 0.38], [0.47, R]];   // [R] SJX: one wide slot between two narrow ones
  const heads = cuts.map(([a, b]) => {
    const lim = (y) => Math.sqrt(Math.max(0, R * R - y * y)), pts = [];
    for (let i = 0; i <= 10; i++) { const y = a + (b - a) * i / 10; pts.push([lim(y), y]); }
    for (let i = 10; i >= 0; i--) { const y = a + (b - a) * i / 10; pts.push([-lim(y), y]); }
    const g = part(pts, [], H.ceramic - 0.1, zs, 0.022, { steps: 1 });
    return merge([domed(g.top, [0, 0], R, 0.16), g.edge]);
  });
  const tilt = (g) => g.rotateZ(-3 * DEG);
  add(wheel, 'ceramic wheel, ring', [turnedBody([[[1.21, H.ceramic - 0.02], [1.2, H.ceramic + 0.03], [1.12, H.ceramic + 0.075], [1.02, H.ceramic + 0.075], [0.94, H.ceramic + 0.04], [0.9, H.ceramic - 0.06]]], 72)], gloss);
  add(wheel, 'ceramic wheel, screw', heads.map(tilt), M.polished);
  add(wheel, 'ceramic wheel, slots', [tilt(face(ringPts(0.92, 48), [], H.ceramic - 0.03))], groove);
  wheel.position.set(AT.ceramic[0], AT.ceramic[1], 0);

  // --- the pawls and the carrier that rocks them ---
  const ceramics = [], steel = [], heads2 = [], slots = [];
  for (const [l, z] of [[PAWL_UP, H.pawl], [PAWL_TIP, H.pawl - 0.1], [PAWL_DOWN, H.pawl]]) { const p = part(roundPoly(l, 0.1, 5), [], H.pawlLow, z, 0.05); ceramics.push(p.top, p.edge); }
  const grain = (x, y) => [(0.24 * x - 0.971 * y) / BRUSH_TILE, (0.971 * x + 0.24 * y) / BRUSH_TILE];
  const pins = [[-6.77, 5.99], [-0.83, 5.57]], hole = [-2.76, 5.92], bolts = [[-5.71, 6.5, -52], [-1.75, 7.2, -6], [-1.2, 3.28, 88]];
  const hi = part(roundPoly(CARRIER, 0.2, 8), [ringPts(0.24, 32, ...hole), ...pins.map((p) => ringPts(0.2, 28, ...p)), ...bolts.map((b) => ringPts(0.43, 36, b[0], b[1]))], H.carrier - 0.15, H.carrier, 0.035, { uv: grain });
  const lo = part(roundPoly(CARRIER_LOW, 0.2, 8), [ringPts(0.24, 24, ...hole)], H.carrierLow, H.carrier - 0.14, 0.035, { uv: grain });
  steel.push(hi.edge, lo.edge);
  for (const [x, y, deg] of bolts) {
    const s = screw([x, y], 0.405, H.carrier - 0.13, H.carrier + 0.03, deg, { slot: 0.15, bevel: 0.03 });
    heads2.push(s.head); slots.push(s.slot, face(ringPts(0.46, 28, x, y), [], H.carrier - 0.125));
  }
  // the post the carrier rocks on, in its knurled collar, and the bright pin the lower pawl leans on
  const [px, py] = [-3.63, 7.68], low = H.carrier - 0.14;
  const knurl = part(Array.from({ length: 96 }, (_, i) => { const a = TAU * i / 96, r = i % 2 ? 0.45 : 0.425; return [px + r * Math.cos(a), py + r * Math.sin(a)]; }), [ringPts(0.36, 40, px, py)], low - 0.02, low + 0.05, 0.03);
  const dome = (r, x, y, z, h) => turnedBody([[[r, z - 0.2], [r, z], ...Array.from({ length: 9 }, (_, i) => { const a = (i + 1) / 9 * Math.PI / 2; return [r * Math.cos(a) + 1e-5, z + h * Math.sin(a)]; })]], 40, x, y);
  heads2.push(knurl.top, knurl.edge, dome(0.33, px, py, low + 0.02, 0.14), dome(0.33, -3.73, 0.92, H.pawl + 0.02, 0.05));
  const pinTops = pins.map(([x, y]) => dome(0.165, x, y, H.carrier - 0.05, 0.02));

  const grey = M.brushed.clone(); grey.color.set(0xb0b1b1);   // [R] a darker steel than the rotor's, on both SJX's and the maker's pictures
  add(group, 'pawls', [...ceramics, ...pinTops], F.ceramic);
  add(group, 'pawl carrier', [hi.top, lo.top], grey);
  add(group, 'pawl carrier, edges, screws and post', [...steel, ...heads2], M.polished);
  add(group, 'pawl carrier, slots', slots, groove);

  if (LEDGE_R > D.backGlassR) report.warnings.push('rotor: the weight is wider than the glass over it');
  if (z1 + 0.35 > -D.backZ - D.backGlassThick) report.warnings.push('rotor: the medallion is too close to the back\'s sapphire');

  // --- behaviour: it hangs, and swings when the watch is turned; the wheel goes on by a tooth for every sixth of a turn of the rotor ---
  const rest = (180 - ROTOR.axis) * DEG, hang = rotorSwing({ heavy: -Math.PI / 2, rest, pull: 30, drag: 1.6 });
  let was = rest, wound = 0;
  rotor.rotation.z = rest;
  const tick = (date, dt, camera) => {
    const now = hang.step(dt, camera, group, frozen);
    rotor.rotation.z = now;
    if (frozen) return;
    wound += Math.abs(now - was) / (TAU / 6); was = now;
    const n = Math.floor(wound), f = Math.min(1, (wound - n) * 2);
    wheel.rotation.z = (n + f * f * (3 - 2 * f)) * TAU / TEETH;
  };
  return { group, tick };
}
