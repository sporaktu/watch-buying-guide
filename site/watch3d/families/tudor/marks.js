// Tudor's wordmark as filled shapes, for what is engraved on small steel: no canvas, so a part that carries it loads in node.
// The letters are the slab capitals of the Black Bay Pro's dial (watches/black-bay-pro-opaline/dial.js), which were drawn over a
// flattened close-up; on the folding clasp they stand wider apart. +Y up.
import * as THREE from '../../vendor/three.module.js';

const line = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
const ring = (cx, cy, rx, ry, p = new THREE.Shape()) => { p.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, 0); return p; };

// each letter in a box 1.01 tall: its width and its shapes
const LETTERS = {
  T: [0.965, () => [line([[0.185, 0], [0.78, 0], [0.78, 0.15], [0.615, 0.15], [0.615, 0.84], [0.68, 0.84], [0.795, 0.66], [0.965, 0.66], [0.965, 1.01], [0, 1.01], [0, 0.66], [0.17, 0.66], [0.285, 0.84], [0.36, 0.84], [0.36, 0.15], [0.185, 0.15]])]],
  U: [1.105, () => {
    const s = line([[0.125, 0.37], [0.125, 0.86], [0, 0.86], [0, 1.01], [0.495, 1.01], [0.495, 0.86], [0.385, 0.86], [0.385, 0.37]]);
    s.absellipse(0.57, 0.37, 0.185, 0.215, Math.PI, Math.PI * 2, false, 0);
    for (const [x, y] of [[0.755, 0.86], [0.61, 0.86], [0.61, 1.01], [1.105, 1.01], [1.105, 0.86], [0.965, 0.86], [0.965, 0.37]]) s.lineTo(x, y);
    s.absellipse(0.545, 0.37, 0.42, 0.385, 0, -Math.PI, true, 0);
    return [s];
  }],
  D: [1.035, () => {
    const s = line([[0, 0], [0.5, 0]]);
    s.bezierCurveTo(0.85, 0, 1.035, 0.22, 1.035, 0.505); s.bezierCurveTo(1.035, 0.79, 0.85, 1.01, 0.5, 1.01);
    for (const [x, y] of [[0, 1.01], [0, 0.86], [0.12, 0.86], [0.12, 0.15], [0, 0.15]]) s.lineTo(x, y);
    const h = new THREE.Path(); h.moveTo(0.385, 0.16); h.lineTo(0.47, 0.16); h.bezierCurveTo(0.68, 0.16, 0.785, 0.3, 0.785, 0.505); h.bezierCurveTo(0.785, 0.71, 0.68, 0.85, 0.47, 0.85); h.lineTo(0.385, 0.85); h.lineTo(0.385, 0.16);
    s.holes.push(h);
    return [s];
  }],
  O: [1.115, () => { const s = ring(0.5575, 0.505, 0.5575, 0.545); s.holes.push(ring(0.555, 0.505, 0.255, 0.365, new THREE.Path())); return [s]; }],
  R: [1.045, () => {
    const s = line([[0, 0], [0.495, 0], [0.495, 0.15], [0.39, 0.15], [0.39, 0.425], [0.46, 0.425], [0.77, 0], [1.045, 0], [1.045, 0.15], [0.9, 0.15], [0.74, 0.435]]);
    s.bezierCurveTo(0.91, 0.46, 1, 0.58, 1, 0.725); s.bezierCurveTo(1, 0.89, 0.89, 1.01, 0.66, 1.01);
    for (const [x, y] of [[0, 1.01], [0, 0.86], [0.135, 0.86], [0.135, 0.15], [0, 0.15]]) s.lineTo(x, y);
    const h = new THREE.Path(); h.moveTo(0.39, 0.595); h.lineTo(0.62, 0.595); h.bezierCurveTo(0.71, 0.595, 0.755, 0.65, 0.755, 0.725); h.bezierCurveTo(0.755, 0.8, 0.71, 0.85, 0.62, 0.85); h.lineTo(0.39, 0.85); h.lineTo(0.39, 0.595);
    s.holes.push(h);
    return [s];
  }],
};

/** TUDOR, `cap` tall and `wide` across, centred on (0, 0), as flat geometries [x, y]. */
export function wordmark(cap, wide) {
  const chars = [...'TUDOR'], k = cap / 1.01, own = chars.reduce((t, c) => t + LETTERS[c][0] * k, 0), gap = (wide - own) / 4, out = [];
  let x = -wide / 2;
  for (const c of chars) { const g = new THREE.ShapeGeometry(LETTERS[c][1](), 10); g.scale(k, k, 1); g.translate(x, -cap / 2, 0); out.push(g); x += LETTERS[c][0] * k + gap; }
  return out;
}
