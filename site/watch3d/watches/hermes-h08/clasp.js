// The folding clasp of the titanium bracelet: the clasp link with the word and its two push-buttons, and under it, closed, the long blade
// that lies along the wrist with a hinge at each end and the two arms folded into it. Read off 049427WW00_side_105 (41.9 px/mm),
// 049427WW00_back_106 and 408200WW00_back_wm_106. No picture shows it open: the arms' ends, the feet and the catch are [E].
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, frameOf } from './band.js';
import { curve } from './dims.js';
import { HALF, LINK, mesher, plate, notched, block, dark, screw, button, barrel, bow, through, link, shade, frame, plain, surf } from './bracelet-shapes.js';

const LID = { up: 1.95, down: 2.2, end: 0.7, curl: 1.5 };             // NOT IN DIMS: [R] the clasp link is 4.15 thick, a link 2.75; side picture turned level
const PUSH = { t: -0.15, h: -0.5, r: 1.12, tall: 1.0, collar: 1.36 };  // [R] 94 px across; [E] how far it stands out
const BLADE = { half: 8.5, slot: 4.4, thick: 1.35, hinge: 0.95, pin: 0.62, bridge: 4.2 };   // [R] thickness and hinge; width good to 1 mm; [E] the arms' width and the bridge
const WORD = { wide: 11.7, tall: 1.55, line: 0.11 };                  // [R] both back pictures

// ---- HERMÈS, letters 1 tall, traced by eye from the two back pictures; each: width, then closed outlines. A point with a third figure is on a curve.
const S = [[0.74, 0.66], [0.86, 0.66], [0.86, 1], [0.77, 1], [0.73, 0.945], [0.6, 0.99, 1], [0.43, 1.01, 1], [0.2, 0.95, 1], [0.07, 0.82, 1], [0.06, 0.68, 1], [0.15, 0.555, 1], [0.32, 0.475, 1], [0.5, 0.415, 1], [0.64, 0.345, 1], [0.69, 0.25, 1], [0.64, 0.16, 1], [0.5, 0.11, 1], [0.36, 0.12, 1], [0.22, 0.19, 1], [0.13, 0.34], [0, 0.34], [0, 0], [0.09, 0], [0.13, 0.055], [0.26, 0.01, 1], [0.44, -0.01, 1], [0.65, 0.02, 1], [0.8, 0.11, 1], [0.855, 0.25, 1], [0.82, 0.39, 1], [0.7, 0.495, 1], [0.5, 0.57, 1], [0.33, 0.625, 1], [0.235, 0.7, 1], [0.235, 0.79, 1], [0.31, 0.865, 1], [0.44, 0.895, 1], [0.58, 0.865, 1], [0.68, 0.79, 1]];
const E = [[0, 0], [0.9, 0], [0.9, 0.36], [0.78, 0.36], [0.78, 0.13], [0.32, 0.13], [0.32, 0.44], [0.6, 0.44], [0.6, 0.57], [0.32, 0.57], [0.32, 0.87], [0.76, 0.87], [0.76, 0.68], [0.88, 0.68], [0.88, 1], [0, 1], [0, 0.89], [0.15, 0.89], [0.15, 0.11], [0, 0.11]];
const GLYPHS = [
  [1.12, [[0, 0], [0.44, 0], [0.44, 0.11], [0.3, 0.11], [0.3, 0.42], [0.82, 0.42], [0.82, 0.11], [0.68, 0.11], [0.68, 0], [1.12, 0], [1.12, 0.11], [0.98, 0.11], [0.98, 0.89], [1.12, 0.89], [1.12, 1], [0.68, 1], [0.68, 0.89], [0.82, 0.89], [0.82, 0.56], [0.3, 0.56], [0.3, 0.89], [0.44, 0.89], [0.44, 1], [0, 1], [0, 0.89], [0.14, 0.89], [0.14, 0.11], [0, 0.11]]],
  [0.9, E],
  [1.06, [[0, 0], [0.44, 0], [0.44, 0.11], [0.31, 0.11], [0.31, 0.44], [0.55, 0.44], [0.66, 0.41, 1], [0.72, 0.31, 1], [0.73, 0.2], [0.73, 0], [1.06, 0], [1.06, 0.11], [0.9, 0.11], [0.9, 0.31], [0.87, 0.42, 1], [0.76, 0.5], [0.89, 0.575, 1], [0.965, 0.72, 1], [0.93, 0.87, 1], [0.82, 0.97, 1], [0.66, 1], [0, 1], [0, 0.89], [0.15, 0.89], [0.15, 0.11], [0, 0.11]], [[0.31, 0.57], [0.6, 0.57], [0.74, 0.61, 1], [0.8, 0.72, 1], [0.75, 0.83, 1], [0.62, 0.88], [0.31, 0.88]]],
  [1.38, [[0, 0], [0.42, 0], [0.42, 0.11], [0.29, 0.11], [0.29, 0.79], [0.61, 0.14], [0.75, 0.14], [1.08, 0.79], [1.08, 0.11], [0.95, 0.11], [0.95, 0], [1.38, 0], [1.38, 0.11], [1.25, 0.11], [1.25, 0.89], [1.38, 0.89], [1.38, 1], [1.04, 1], [0.69, 0.35], [0.34, 1], [0, 1], [0, 0.89], [0.13, 0.89], [0.13, 0.11], [0, 0.11]]],
  [0.9, E, [[0.3, 1.2], [0.38, 1.09], [0.66, 1.09], [0.63, 1.16]]],
  [0.86, S],
];
/** Curved stretches drawn finer: a point marked 1 is smoothed through its neighbours. */
function fine(P) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], p = P[i], q = P[(i + 1) % n], b = P[(i + 2) % n];
    out.push([p[0], p[1]]);
    if (!p[2] && !q[2]) continue;
    const m0 = p[2] ? [(q[0] - a[0]) / 2, (q[1] - a[1]) / 2] : [q[0] - p[0], q[1] - p[1]], m1 = q[2] ? [(b[0] - p[0]) / 2, (b[1] - p[1]) / 2] : [q[0] - p[0], q[1] - p[1]];
    for (const t of [0.25, 0.5, 0.75]) { const u = t * t, v = u * t; out.push([0, 1].map((k) => (2 * v - 3 * u + 1) * p[k] + (v - 2 * u + t) * m0[k] + (3 * u - 2 * v) * q[k] + (v - u) * m1[k])); }
  }
  return out;
}
/** The word cut into the lid as fine grooves along its letters' outlines, read from behind with 12 up. */
function word(K, top) {
  const sum = GLYPHS.reduce((s, g) => s + g[0], 0), air = (WORD.wide / WORD.tall - sum) / (GLYPHS.length - 1), w = WORD.line / 2 / WORD.tall;
  let at = -WORD.wide / WORD.tall / 2;
  for (const [wide, ...lines] of GLYPHS) {
    for (const L of lines) {
      const P = fine(L), n = P.length;
      const side = P.map((p, i) => {
        const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]);
        const n0 = [(p[1] - a[1]) / u, -(p[0] - a[0]) / u], n1 = [(b[1] - p[1]) / v, -(b[0] - p[0]) / v], k = 1 / Math.max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
        return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k];
      });
      // Five lines across: the lips level with the steel, the walls leaning in, a dark bottom. A groove cannot be cut into the grid, so it is laid 0.02 on it.
      K.add('satin', surf(n + 1, 5, (i, j) => {
        const p = P[i % n], d = side[i % n], f = [-1, -0.8, 0, 0.8, 1][j], x = -(at + p[0] + d[0] * w * f) * WORD.tall, t = -(p[1] + d[1] * w * f - 0.5) * WORD.tall, q = top(t);
        const lean = [0, 0.8, 0, -0.8, 0][j];
        return [x, q[0], q[1] + (j % 4 ? 0.022 : 0.012), -lean * d[0] * -1, q[2] + lean * d[1], q[3], t, x, [0.85, 0.3, 0.07, 0.3, 0.85][j]];
      }));
    }
    at += wide + air;
  }
}

export function buildClasp({ F, report = {} }) {
  const group = new THREE.Group(), L = solveBand(), lid = L.links.at(-1), last = L.links.at(-3), K = mesher();
  K.set(frame(lid, 0));
  link(K, lid.len, LID);
  const e = lid.len / 2 - BAND.seam / 2;
  word(K, bow(LID.up, 0, -e, LID.end, e, LID.end));
  screw(K, 1, -(lid.len / 2 - BAND.pinOff));
  for (const s of [1, -1]) button(K, s, PUSH.t, PUSH.h, PUSH);

  // The blade's middle line, solved from two readings: 0.12 under the lid, and the hinge 1.45 under the last full link, a quarter from its far end.
  const hinge = frameOf(last)(-3, -LINK.down - 1.45), z0 = lid.at[1] + LID.down + 0.12 + BLADE.thick / 2, yh = hinge[0], dz = hinge[1] - z0;
  const half = curve([[0, z0], [0.24 * yh, z0 + 0.03 * dz], [0.42 * yh, z0 + 0.12 * dz], [0.62 * yh, z0 + 0.32 * dz], [0.82 * yh, z0 + 0.64 * dz], [yh, hinge[1]]]);
  const mid = (y) => { const z = (v) => half(Math.abs(v)), d = 0.1, a = Math.max(-yh, y - d), b = Math.min(yh, y + d), s = (z(b) - z(a)) / (b - a), l = Math.hypot(s, 1); return [y, z(y), s / l, -1 / l]; };
  const face = (off) => (y) => { const [a, b, n, m] = mid(y), s = Math.sign(off); return [a + n * off, b + m * off, n * s, m * s]; };    // + away from the wrist
  const h = BLADE.thick / 2;
  K.set(plain(0));
  plate(K, { ...notched({ half: BLADE.half, wide: BLADE.slot, r: 0.9, t0: -yh, t1: yh, r0: 0, r1: 0, n0: -BLADE.bridge, n1: BLADE.bridge }), top: face(h), bot: face(-h), side: (k, low, r, s) => (k === 'notch' ? 1 - 0.7 * s : 1) });
  for (const s of [1, -1]) {
    const y = s * yh, z = hinge[1], a = BLADE.slot - 0.12, t = [s * (BLADE.bridge + 0.25), y].sort((p, q) => p - q);
    // the blade's two knuckles, the arm's between them, the pin through all three
    barrel(K, 'satin', BLADE.hinge, BLADE.slot + 0.02, BLADE.half, y, z); barrel(K, 'satin', BLADE.hinge, -BLADE.half, -BLADE.slot - 0.02, y, z);
    barrel(K, 'satin', BLADE.hinge, -a, a, y, z);
    barrel(K, 'polished', BLADE.pin, -BLADE.half - 0.12, BLADE.half + 0.12, y, z, 0.16);
    // the arm, let in by 0.12 on the wrist side, and the line down its middle where its two leaves lie side by side
    for (const [x0, x1] of [[-a, -1.35], [-1.29, a]]) plate(K, { ...block({ x0, x1, t0: t[0], t1: t[1], edge: 0.08 }), top: face(h - 0.02), bot: face(-h + 0.12), side: shade });
    dark(K, [-1.5, -1.1, Math.min(s * 5, s * 7), Math.max(s * 5, s * 7), half(6) - 0.1, half(6) + 0.1]);
    // the foot that joins the arm to the last full link
    const f = [s * 12.6, s * 15].sort((p, q) => p - q), low = (v) => frameOf(last)((Math.abs(v) - last.at[0]) / Math.cos(last.heading), -LINK.down + 0.25);
    plate(K, { ...block({ x0: -3.2, x1: 3.2, t0: f[0], t1: f[1] }), top: (v) => [v, low(v)[1], 0, -1], bot: (v) => [v, half(Math.abs(v)) - h + 0.2, 0, 1], side: () => 0.7 });
    // the catch: a hook on the bridge that goes up into the lid, through a slot that shows on the wrist side
    plate(K, { ...block({ x0: s * 2.6 - 0.9, x1: s * 2.6 + 0.9, t0: -0.7, t1: 0.7 }), top: (v) => [v, lid.at[1] + LID.down - 0.4, 0, -1], bot: (v) => [v, z0 - h + 0.1, 0, 1], topMat: 'polished', botMat: 'polished', sideMat: 'polished' });
    K.add('shadow', surf(2, 25, (i, j) => { const c = 2 * Math.PI * j / 24, x = Math.cos(c), v = Math.sin(c); return [s * 2.6 + i * (0.28 * x), i * (0.28 * v + Math.sign(v) * 0.75), z0 + h + 0.02, 0, 0, 1]; }));
  }
  for (const m of K.meshes(F, 'clasp')) group.add(m);
  return { group };
}
