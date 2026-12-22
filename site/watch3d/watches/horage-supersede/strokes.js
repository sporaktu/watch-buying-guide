// The round-ended single-stroke lettering this watch uses everywhere but in its logo: printed on the dial, on the bezel, and cut
// with a round tool into the case back. Letters are lines, in cap heights, y up from the baseline; the caller gives the pen's width.
import * as THREE from '../../vendor/three.module.js';

const RAD = Math.PI / 180;
/** Points on an ellipse from a0 to a1 degrees, anticlockwise from +x. */
const el = (cx, cy, rx, ry, a0, a1, n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 11))) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const oval = (w) => { const r = w / 2; return [[w, 0.5], ...el(r, 1 - r * 1.05, r, r * 1.05, 0, 180), ...el(r, r * 1.05, r, r * 1.05, 180, 360), [w, 0.5]]; };
const six = [[0.42, 1], ...el(0.27, 0.3, 0.27, 0.3, 142, 502, 36)];   // the stem leaves the bowl along its tangent
const flip = (l, w) => l.map(p => p.map(([x, y]) => [w - x, 1 - y]));

// each: [width, [line, ...]]
const G = {
  A: [0.74, [[[0, 0], [0.37, 1], [0.74, 0]], [[0.12, 0.3], [0.62, 0.3]]]],
  B: [0.58, [[[0, 0], [0, 1], [0.3, 1], ...el(0.31, 0.765, 0.23, 0.235, 90, -90), [0, 0.53]], [[0.3, 0.53], ...el(0.31, 0.265, 0.27, 0.265, 90, -90), [0, 0]]]],
  C: [0.72, [el(0.42, 0.5, 0.42, 0.5, 46, 314)]],
  D: [0.68, [[[0, 0], [0, 1], [0.24, 1], ...el(0.24, 0.5, 0.44, 0.5, 90, -90), [0, 0]]]],
  E: [0.54, [[[0.54, 1], [0, 1], [0, 0], [0.54, 0]], [[0, 0.51], [0.48, 0.51]]]],
  F: [0.52, [[[0.52, 1], [0, 1], [0, 0]], [[0, 0.49], [0.46, 0.49]]]],
  G: [0.78, [[...el(0.42, 0.5, 0.42, 0.5, 48, 318), [0.78, 0.2], [0.78, 0.46], [0.48, 0.46]]]],
  H: [0.68, [[[0, 0], [0, 1]], [[0.68, 0], [0.68, 1]], [[0, 0.51], [0.68, 0.51]]]],
  I: [0, [[[0, 0], [0, 1]]]],
  J: [0.2, [[[0.2, 1], [0.2, 0.02], ...el(0, 0.02, 0.2, 0.24, 0, -80)]]],   // hangs below the line, as in the movement's JEWELS
  j: [0.44, [[[0.44, 1], [0.44, 0.24], ...el(0.22, 0.24, 0.22, 0.24, 0, -150)]]],   // a capital J that stands on it, as in the movement's number
  K: [0.62, [[[0, 0], [0, 1]], [[0.58, 1], [0, 0.42]], [[0.2, 0.62], [0.62, 0]]]],
  L: [0.5, [[[0, 1], [0, 0], [0.5, 0]]]],
  M: [0.84, [[[0, 0], [0, 1], [0.42, 0.36], [0.84, 1], [0.84, 0]]]],
  N: [0.7, [[[0, 0], [0, 1], [0.7, 0], [0.7, 1]]]],
  O: [0.86, [el(0.43, 0.5, 0.43, 0.5, 90, -270, 40)]],
  P: [0.58, [[[0, 0], [0, 1], [0.31, 1], ...el(0.31, 0.73, 0.27, 0.27, 90, -90), [0, 0.46]]]],
  Q: [0.8, [el(0.4, 0.5, 0.4, 0.5, 90, -270, 40), [[0.5, 0.26], [0.8, -0.04]]]],
  R: [0.6, [[[0, 0], [0, 1], [0.31, 1], ...el(0.31, 0.73, 0.27, 0.27, 90, -90), [0, 0.46]], [[0.33, 0.46], [0.6, 0]]]],
  S: [0.58, [[...el(0.29, 0.745, 0.25, 0.255, 38, 205), [0.12, 0.575], [0.29, 0.51], [0.46, 0.435], ...el(0.29, 0.26, 0.29, 0.26, 28, -145)]]],
  T: [0.64, [[[0, 1], [0.64, 1]], [[0.32, 1], [0.32, 0]]]],
  U: [0.66, [[[0, 1], ...el(0.33, 0.33, 0.33, 0.33, 180, 360), [0.66, 1]]]],
  V: [0.7, [[[0, 1], [0.35, 0], [0.7, 1]]]],
  W: [1.0, [[[0, 1], [0.25, 0], [0.5, 0.94], [0.75, 0], [1.0, 1]]]],
  Y: [0.68, [[[0, 1], [0.34, 0.47], [0.68, 1]], [[0.34, 0.47], [0.34, 0]]]],
  Z: [0.58, [[[0, 1], [0.58, 1], [0, 0], [0.58, 0]]]],
  0: [0.54, [oval(0.54)]],
  1: [0.26, [[[0, 0.76], [0.26, 1], [0.26, 0]]]],
  2: [0.54, [[...el(0.27, 0.735, 0.26, 0.265, 165, -28), [0, 0], [0.54, 0]]]],
  3: [0.54, [[...el(0.26, 0.755, 0.23, 0.245, 150, -90), [0.2, 0.51]], [[0.24, 0.51], ...el(0.265, 0.262, 0.27, 0.262, 80, -155)]]],
  4: [0.6, [[[0.4, 1], [0, 0.26], [0.6, 0.26]], [[0.44, 0.52], [0.44, 0]]]],
  5: [0.54, [[[0.48, 1], [0.08, 1], [0.05, 0.54], ...el(0.265, 0.31, 0.275, 0.31, 112, -152)]]],
  6: [0.54, [six]], 7: [0.54, [[[0, 1], [0.54, 1], [0.18, 0]]]],
  8: [0.54, [el(0.27, 0.76, 0.225, 0.24, -90, 270, 28), el(0.27, 0.262, 0.27, 0.262, 90, 450, 30)]],
  9: [0.54, [flip([six], 0.54)[0]]],
  m: [0.76, [[[0, 0], [0, 0.7]], [[0, 0.5], ...el(0.19, 0.51, 0.19, 0.2, 180, 0), [0.38, 0]], [[0.38, 0.5], ...el(0.57, 0.51, 0.19, 0.2, 180, 0), [0.76, 0]]]],
  f: [0.36, [[...el(0.32, 0.8, 0.18, 0.2, 75, 180), [0.14, 0]], [[0, 0.68], [0.33, 0.68]]]],
  t: [0.36, [[[0.14, 0.94], [0.14, 0.18], ...el(0.31, 0.18, 0.17, 0.17, 180, 285)], [[0, 0.68], [0.35, 0.68]]]],
  '/': [0.42, [[[0, -0.06], [0.42, 1.04]]]],
  '-': [0.36, [[[0, 0.42], [0.36, 0.42]]]],
  '(': [0.2, [el(0.62, 0.48, 0.62, 0.72, 118, 242)]],
  ')': [0.2, [el(-0.42, 0.48, 0.62, 0.72, -62, 62)]],
  ' ': [0.2, []],
};

/** A word as lines, centred on x = 0, y from 0 to cap. width: how wide the ink's centre lines should run; the letter gaps give way. */
export function word(str, cap, { width = null, track = 0.26 } = {}) {
  const list = [...str].map(c => { if (!G[c]) throw new Error(`strokes.js has no letter "${c}"`); return G[c]; });
  const ink = list.reduce((s, g) => s + g[0], 0), gap = width == null || list.length < 2 ? track : (width / cap - ink) / (list.length - 1);
  const total = ink + gap * (list.length - 1), out = [];
  let x = -total / 2;
  for (const [w, lines] of list) { for (const l of lines) out.push(l.map(p => [(p[0] + x) * cap, p[1] * cap])); x += w + gap; }
  out.width = total * cap;
  return out;
}

/** A word bent round the centre, tops outward, reading clockwise: from deg0 to deg1 (clockwise from 12), its middle height at r. */
export function ringWord(str, cap, r, deg0, deg1, { inward = false } = {}) {
  const list = [...str].map(c => G[c]), ink = list.reduce((s, g) => s + g[0], 0), span = (deg1 - deg0) * RAD * r / cap, gap = (span - ink) / Math.max(1, list.length - 1);
  const out = []; let x = 0;
  for (const [w, lines] of list) {
    const a = (inward ? deg1 : deg0) * RAD + (inward ? -1 : 1) * (x + w / 2) * cap / r, c = Math.cos(a), s = Math.sin(a), k = inward ? -1 : 1;
    for (const l of lines) out.push(l.map(([u, v]) => { const px = (u - w / 2) * cap * k, py = r + (v - 0.5) * cap * k; return [px * c + py * s, -px * s + py * c]; }));
    x += w + gap;
  }
  return out;
}

/** Strokes on a canvas whose unit is a millimetre (kit/type.js mmCanvas): round ends and round corners. */
export function ink(x, lines, width, dx = 0, dy = 0) {
  x.lineWidth = width; x.lineCap = x.lineJoin = 'round'; x.beginPath();
  for (const l of lines) l.forEach((p, i) => (i ? x.lineTo(p[0] + dx, p[1] + dy) : x.moveTo(p[0] + dx, p[1] + dy)));
  x.stroke();
}

/**
 * A line as a run of cross-sections: each piece is [[x, y, sx, sy], ...], a point and the sideways offset that makes a ribbon of the
 * given half width there, mitred through gentle bends and split at sharp ones. tips: the points that need a round pad, and the way the
 * line leaves there (null at a corner, where the pad is a full disc).
 */
export function ribbon(l0, half, split = 0.75) {
  const l = l0.filter((p, i) => !i || Math.hypot(p[0] - l0[i - 1][0], p[1] - l0[i - 1][1]) > 1e-5), n = l.length, closed = n > 3 && Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-4;
  const d = l.slice(1).map((b, i) => { const v = [b[0] - l[i][0], b[1] - l[i][1]], k = Math.hypot(...v); return [v[0] / k, v[1] / k]; });
  const turn = (a, b) => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
  const side = (a, b) => { const v = [a[0] + b[0], a[1] + b[1]], k = Math.hypot(...v), c = (v[0] * a[0] + v[1] * a[1]) / k; return [-v[1] / k * half / c, v[0] / k * half / c]; };
  const loop = closed && turn(d[n - 2], d[0]) < split, pieces = [], tips = [];
  let run = [];
  l.forEach((p, i) => {
    const a = i ? d[i - 1] : loop ? d[n - 2] : d[0], b = i < n - 1 ? d[i] : loop ? d[0] : d[n - 2];
    if (turn(a, b) < split) { run.push([...p, ...side(a, b)]); return; }
    run.push([...p, ...side(a, a)]); pieces.push(run); run = [[...p, ...side(b, b)]]; tips.push([p, null]);
  });
  pieces.push(run);
  if (!loop) { if (closed) tips.push([l[0], null]); else tips.push([l[0], [-d[0][0], -d[0][1]]], [l[n - 1], d[n - 2]]); }
  return { pieces, tips };
}

/**
 * Lines cut by a round tool, laid a hair above a face at height h (facing +Z). They are flat ribbons whose normals are those of a
 * hollow groove, so each line mirrors the light the way a cut does, one wall bright and the other dark; vertex colour darkens the floor.
 */
export function grooves(lines, width, h, { steep = 50, floor = 0.5 } = {}) {
  const P = [], Nn = [], C = [], N = 8, half = width / 2;
  lines.forEach((l0, li) => {
    const z = h + (li % 7) * 0.0006, { pieces, tips } = ribbon(l0, half);
    // u from -1 to 1 across the cut, (sx, sy) the full offset at u = 1
    const put = (x, y, sx, sy, u, dz = 0) => { const k = Math.hypot(sx, sy) || 1, a = u * steep * RAD, s = Math.sin(a), v = floor + (1 - floor) * u ** 4; P.push(x + sx * u, y + sy * u, z + dz); Nn.push(-sx / k * s, -sy / k * s, Math.cos(a)); C.push(v, v, v); };
    for (const r of pieces) for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < N; k++) {
      const u = k / N * 2 - 1, w = (k + 1) / N * 2 - 1, a = r[i], b = r[i + 1];
      put(...a, u); put(...b, u); put(...b, w); put(...a, u); put(...b, w); put(...a, w);
    }
    for (const [c, way] of tips) {
      const M = way ? 9 : 18, a0 = way ? Math.atan2(way[1], way[0]) - Math.PI / 2 : 0, da = (way ? Math.PI : 2 * Math.PI) / M, dz = way ? 0 : -0.0003;
      for (let k = 0; k < M; k++) for (let q = 0; q < N / 2; q++) {
        const e = (j) => [half * Math.cos(a0 + j * da), half * Math.sin(a0 + j * da)], A = e(k), B = e(k + 1), u = q / N * 2, w = (q + 1) / N * 2;
        put(...c, ...A, u, dz); put(...c, ...A, w, dz); put(...c, ...B, w, dz); if (q) { put(...c, ...A, u, dz); put(...c, ...B, w, dz); put(...c, ...B, u, dz); }
      }
    }
  });
  const g = new THREE.BufferGeometry(), n = P.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
