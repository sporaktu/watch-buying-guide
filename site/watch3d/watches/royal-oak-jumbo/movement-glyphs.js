// Engraving on calibre 7121. The brand's name is cut from the outlines in ap-letters.js; the small lines on the rim and the
// number on the plate are plain letters of one stroke, given here as the lines the cutter runs along.
import * as THREE from '../../vendor/three.module.js';
import { plate } from '../../kit/finishes.js';
import { WORDMARK, WORDMARK_W } from './ap-letters.js';
import { DEG } from './movement-shapes.js';

const bow = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
// width, then strokes; feet at y 0, tops at y 1
const PEN = {
  T: [0.64, [[[0, 1], [0.64, 1]], [[0.32, 1], [0.32, 0]]]],
  H: [0.66, [[[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.52], [0.66, 0.52]]]],
  I: [0.02, [[[0.01, 0], [0.01, 1]]]],
  R: [0.6, [[[0, 0], [0, 1], [0.34, 1], ...bow(0.34, 0.74, 0.24, 0.26, 70, -70, 6), [0.34, 0.48], [0, 0.48]], [[0.32, 0.48], [0.6, 0]]]],
  Y: [0.68, [[[0, 1], [0.34, 0.46], [0.68, 1]], [[0.34, 0.46], [0.34, 0]]]],
  E: [0.52, [[[0.52, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.52], [0.46, 0.52]]]],
  '-': [0.3, [[[0, 0.45], [0.3, 0.45]]]],
  '(': [0.2, [bow(0.55, 0.46, 0.55, 0.68, 128, 232, 6)]],
  ')': [0.2, [bow(-0.35, 0.46, 0.55, 0.68, 52, -52, 6)]],
  J: [0.4, [[[0.4, 1], [0.4, 0.26], ...bow(0.2, 0.22, 0.2, 0.22, -10, -170, 7)]]],
  W: [0.96, [[[0, 1], [0.24, 0], [0.48, 0.94], [0.72, 0], [0.96, 1]]]],
  L: [0.48, [[[0, 1], [0, 0], [0.48, 0]]]],
  S: [0.54, [[...bow(0.27, 0.76, 0.25, 0.24, 25, 200, 8), ...bow(0.27, 0.27, 0.27, 0.27, 62, -160, 9)]]],
  M: [0.8, [[[0, 0], [0.04, 1], [0.4, 0.22], [0.76, 1], [0.8, 0]]]],
  A: [0.74, [[[0, 0], [0.37, 1], [0.74, 0]], [[0.13, 0.34], [0.61, 0.34]]]],
  D: [0.66, [[[0, 0], [0, 1], [0.26, 1], ...bow(0.26, 0.5, 0.4, 0.5, 80, -80, 9), [0.26, 0], [0, 0]]]],
  3: [0.5, [[...bow(0.24, 0.75, 0.22, 0.25, 150, -80, 8), ...bow(0.24, 0.26, 0.26, 0.26, 80, -155, 9)]]],
  7: [0.56, [[[0, 1], [0.56, 1], [0.2, 0]]]],
  1: [0.28, [[[0, 0.72], [0.24, 1], [0.24, 0]]]],
  2: [0.54, [[...bow(0.27, 0.72, 0.26, 0.28, 165, -25, 9), [0, 0], [0.56, 0]]]],
  ' ': [0.42, []],
};

/** A stroke `w` wide at height z as a flat strip whose normals lean toward its middle, as the walls of a cut groove do. */
function groove(line, w, z, lean, out) {
  const n = line.length, side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], u = i > 0 ? [p[0] - a[0], p[1] - a[1]] : null, v = i < n - 1 ? [b[0] - p[0], b[1] - p[1]] : null;
    const unit = (q) => { const l = Math.hypot(q[0], q[1]) || 1; return [-q[1] / l, q[0] / l]; };
    const e = unit(u || v), f = unit(v || u), m = [e[0] + f[0], e[1] + f[1]], k = Math.max(0.6, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [m[0] / k, m[1] / k];
  });
  const l = Math.hypot(lean, 1);
  for (let i = 0; i + 1 < n; i++) for (const k of [1, -1]) {
    const a = [line[i], side[i]], b = [line[i + 1], side[i + 1]], quad = k > 0 ? [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]] : [[b, 0], [a, 0], [a, -1], [b, 0], [a, -1], [b, -1]];
    for (const [[p, s], e] of quad) {
      const h = Math.hypot(s[0], s[1]) || 1;
      out.p.push(p[0] + s[0] * e * w / 2, p[1] + s[1] * e * w / 2, z);
      out.n.push(-s[0] / h * lean * k / l, -s[1] / h * lean * k / l, 1 / l);
    }
  }
}
const asGeometry = (o) => {
  const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < o.p.length; i += 3) uv.push(o.p[i], o.p[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
/** Letters of one stroke. place(along, up, mid) gives the point on the plate; `room` is the length to fill. Returns { cut, shade }. */
function penned(text, cap, room, place, z, pen) {
  const chars = [...text], sum = chars.reduce((n, c) => n + PEN[c][0], 0) * cap, gap = (room - sum) / (chars.length - 1), cut = { p: [], n: [] }, shade = { p: [], n: [] };
  let x = -room / 2;
  for (const c of chars) {
    const [w, strokes] = PEN[c], mid = x + w * cap / 2;
    for (const s of strokes) { const l = s.map(([a, b]) => place((a - w / 2) * cap, b * cap, mid)); groove(l, pen * 1.75, z + 0.004, 0.1, shade); groove(l, pen, z + 0.009, 0.7, cut); }
    x += w * cap + gap;
  }
  return { cut: asGeometry(cut), shade: asGeometry(shade) };
}
/** Along a circle about the centre, feet outwards, read anticlockwise. */
export function penArc({ text, r, a0, a1, cap }, z, pen = 0.085) {
  const mid = (a0 + a1) / 2 * DEG, room = r * (a1 - a0) * DEG;
  return penned(text, cap, room, (x, y, at) => { const a = mid + at / r, c = Math.cos(a), s = Math.sin(a); return [(r - y) * c - x * s, (r - y) * s + x * c]; }, z, pen);
}
export function penLine({ text, at, deg, cap, w }, z, pen = 0.085) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return penned(text, cap, w, (x, y, mid) => { const u = x + mid, v = y - cap / 2; return [at[0] + u * c - v * s, at[1] + u * s + v * c]; }, z, pen);
}

/** The brand's name, letter by letter: place(x, y, mid) as above, in units of the first A's height. Returns outlines with holes. */
export function wordmark(place) {
  const k = 7.227 / WORDMARK_W;                 // on the movement the name is cut 7.23 times as wide as its A is tall [R]
  return WORDMARK.map(s => s.map(l => l.map((v, i) => (i % 2 ? v : v * k)))).flatMap(letter => {
    const xs = letter[0].filter((_, i) => i % 2 === 0), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const loops = letter.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(place(l[i] - mid, l[i + 1], mid)); return o; });
    return [{ l: loops[0], holes: loops.slice(1) }];
  });
}
export const onArc = ({ r, a0, a1, cap }) => (x, y, mid) => { const a = ((a0 + a1) / 2 + mid / 3.6135 * (a1 - a0) / 2) * DEG, c = Math.cos(a), s = Math.sin(a); return [(r - y * cap) * c - x * cap * s, (r - y * cap) * s + x * cap * c]; };
export const onLine = ({ x: x0, foot, cap }) => (x, y, mid) => [x0 + (x + mid) * cap, foot + y * cap];
/** Those letters as cuts lying a hair above the plate: a floor, and walls whose normals lean inwards. */
export function engraved(shapes, z, lip = 0.022) {
  const floor = [], wall = [];
  for (const { l, holes } of shapes) {
    // walls stand round the letter and the floor fills all of it, so that thin serifs keep their full width
    const f = plate(l, { holes, z0: 0, z1: 0.01, bevel: 0 }).top, w = plate(l, { holes, z0: 0, z1: lip, bevel: lip * 0.8, steps: 1 }).edge;
    f.translate(0, 0, z - 0.004); w.scale(1, 1, 0.15); w.translate(0, 0, z + 0.008);
    const n = w.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(-n.getX(i), -n.getY(i), 0.55).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    floor.push(f); wall.push(w);
  }
  return { floor, wall };
}
