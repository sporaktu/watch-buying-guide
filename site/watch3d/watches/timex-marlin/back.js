// The Marlin's snap back: a mirror-polished ring that rises to a small upright edge, a pry tab, and in the middle a flat disc turned satin with
// the words stamped into it. Read off slenderwrist-3 (the black sibling), flattened by its two cut circles, and quillandpad-10 (this reference).
// Built facing +Z as one holds the watch to read it, with heights h = -z, and turned half round at the end, so nothing is mirrored.
import * as THREE from '../../vendor/three.module.js';
import { sheet, geometry, rounded, turned, span, mix } from './case.js';
import { BACK, timex, plain, plainArc } from './lettering.js';
import { rng } from '../../kit/geo.js';

const DEG = Math.PI / 180;
// NOT IN DIMS: [R] slenderwrist-3 flattened, 95 px a mm, clock angles from behind: the four radial cuts, and [middle, span] of each sentence
const CUTS = [-61.5, 61.9, 126.7, -128.8];
const ARCS = [[0, 116.5], [94.8, 49], [180, 97.2], [-94.8, 60.6]];
const RING_R = 8.05, RING_CAP = 1.0;                                       // NOT IN DIMS: the same picture: letters from radius 7.55 to 8.58
const NAME = { y: 0.14, cap: 1.5, w: 7.75, weight: 0.27 }, REF = { y: -1.81, cap: 0.9, w: 6.15 }, NUMBER = { y: -3.8, cap: 1.2, w: 1.9 };      // NOT IN DIMS: the same picture; the number's height is 1.17 to 1.27
const PRY = 170;                         // the tab's place, clock angle from behind: it differs from watch to watch
const HALF = 9.5, SIZE = 2048;           // phones stop at 2048: this is 108 px a mm, 16 px to a stroke

/** The stamp, painted in mm: how deep the metal is pressed at each pixel, then its slopes, its darker floor and where it shows at all. */
function stamped(F) {
  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const x = canvas()[1], px = SIZE / (2 * HALF);
  x.fillStyle = '#000'; x.fillRect(0, 0, SIZE, SIZE); x.setTransform(px, 0, 0, -px, SIZE / 2, SIZE / 2); x.fillStyle = x.strokeStyle = '#fff';
  const at = (y, draw) => { x.save(); x.translate(0, y); draw(); x.restore(); };
  at(NAME.y, () => timex(x, NAME.cap, { weight: NAME.weight, width: NAME.w }));
  at(REF.y, () => plain(x, BACK.ref, REF.cap, { fit: REF.w, weight: 0.16 })); at(NUMBER.y, () => plain(x, BACK.number, NUMBER.cap, { fit: NUMBER.w, weight: 0.12 }));
  BACK.ring.forEach(({ text, inward }, i) => plainArc(x, text, RING_R, ARCS[i][0], RING_CAP, { inward, span: ARCS[i][1], weight: 0.15, stretch: 0.88 }));
  x.lineWidth = 0.09; for (const r of [9.1, 6.9]) { x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.stroke(); }
  for (const a of CUTS) { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); x.beginPath(); x.moveTo(6.9 * s, 6.9 * c); x.lineTo(9.1 * s, 9.1 * c); x.stroke(); }
  x.setTransform(1, 0, 0, 1, 0, 0);

  const n = SIZE, src = x.getImageData(0, 0, n, n).data; let d = new Float32Array(n * n), t = new Float32Array(n * n); for (let i = 0; i < d.length; i++) d[i] = src[i * 4] / 255;
  const R = 3, blur = (from, to) => { for (let k = 0; k < n; k++) { let s = 0; const o = k * n; for (let j = 0; j <= R; j++) s += from[o + j]; for (let j = 0; j < n; j++) { to[o + j] = s / (2 * R + 1); if (j + R + 1 < n) s += from[o + j + R + 1]; if (j - R >= 0) s -= from[o + j - R]; } } };
  // down the columns: the same running sums, all of them carried a row at a time (one column by itself takes a new line of memory at every step)
  const sum = new Float64Array(n), down = (from, to) => {
    sum.fill(0); for (let j = 0; j <= R; j++) for (let i = 0; i < n; i++) sum[i] += from[j * n + i];
    for (let j = 0; j < n; j++) {
      const at = j * n, inn = j + R + 1 < n, out = j - R >= 0, a = (j + R + 1) * n, b = (j - R) * n;
      for (let i = 0; i < n; i++) { let s = sum[i]; to[at + i] = s / (2 * R + 1); if (inn) s += from[a + i]; if (out) s -= from[b + i]; sum[i] = s; }
    }
  };
  for (let k = 0; k < 2; k++) { blur(d, t); down(t, d); }      // the sides slope over about 0.08 mm
  const [cc, xc] = canvas(), [cn, xn] = canvas(), [ca, xa] = canvas(), col = xc.createImageData(n, n), nrm = xn.createImageData(n, n), alf = xa.createImageData(n, n), r = rng(46), DEEP = 0.05 * px;
  // the flat of the disc first, a whole pixel at a write (bytes r, g, b, a from the low end): black, and a level normal
  new Uint32Array(col.data.buffer).fill(0xff000000); new Uint32Array(alf.data.buffer).fill(0xff000000); new Uint32Array(nrm.data.buffer).fill(0xffff8080);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, e = k * 4, v = d[k];
    if (v < 0.004 || !i || !j || i === n - 1 || j === n - 1) continue;
    const grit = r() - 0.5, sx = DEEP * (d[k + 1] - d[k - 1]) / 2 + grit * 0.06 * v, sy = -DEEP * (d[k + n] - d[k - n]) / 2 + (r() - 0.5) * 0.06 * v, l = Math.hypot(sx, sy, 1);
    nrm.data[e] = (sx / l * 0.5 + 0.5) * 255; nrm.data[e + 1] = (sy / l * 0.5 + 0.5) * 255; nrm.data[e + 2] = (0.5 / l + 0.5) * 255;
    col.data[e] = col.data[e + 1] = col.data[e + 2] = 255 * Math.min(1, mix(1, 0.8, v * v) + grit * 0.1 * v); alf.data[e] = alf.data[e + 1] = alf.data[e + 2] = 255 * Math.min(1, v * 9);
  }
  xc.putImageData(col, 0, 0); xn.putImageData(nrm, 0, 0); xa.putImageData(alf, 0, 0);
  const tex = (c, space) => { const q = new THREE.CanvasTexture(c); q.colorSpace = space; q.anisotropy = 8; return q; };
  const m = F.engraved.clone(); m.roughness = 0.36; m.color.set(0xbfc1c4);      // the floor of a stamp is satin steel like the rest, only a shade darker
  Object.assign(m, { map: tex(cc, THREE.SRGBColorSpace), alphaMap: tex(ca, THREE.NoColorSpace), normalMap: tex(cn, THREE.NoColorSpace), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return m;
}

export async function buildBack({ M, F, D, report }) {
  const group = new THREE.Group(), H = (r) => -D.backFace(r), E = D.backR, h0 = H(E); group.name = 'back';
  const add = (list, m, name, uv) => { const o = new THREE.Mesh(geometry(list, uv), m); o.name = name; o.receiveShadow = true; group.add(o); return o; };      // the case above it throws its shadow

  // --- the polished ring, from its upright edge in to the satin disc
  const face = span(E - 0.06, D.satinR, 26).map((r) => { const s = (H(r + 1e-3) - H(r - 1e-3)) / 2e-3, l = Math.hypot(s, 1); return [r, H(r), -s / l, 1 / l]; });
  const steel = [turned([...rounded([[E, -0.12], [E, h0 - 0.005, 0.05], [E - 0.06, H(E - 0.06)]], 5).slice(0, -1), ...face], 240)];
  // --- the pry tab: a flat tongue that keeps its height while the ring falls away under it. NOT IN DIMS: [R] slenderwrist-3 flattened: 3.7 wide where it
  // leaves the ring at radius 12.95, 2.9 at the edge, its sloping sides' feet 4.4 apart there
  const r0 = 12.95, h1 = H(r0) + 0.004, r1 = E - 0.02, spin = (p) => { const a = -PRY * DEG, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }, P = (w, r, h) => spin([w, Math.sqrt(r * r - w * w), h]);
  const nrm = (v) => spin(v), wide = (t) => mix(1.85, 1.45, t), top = span(0, 1, 6).map((t) => span(-1, 1, 12).map((u) => [P(u * wide(t), mix(r0, r1, t), h1), nrm([0.05 * u, 0.06 * t, 1])]));
  const front = span(0, 1, 2).map((t) => span(-1, 1, 12).map((u) => [P(u * mix(wide(1), 2.2, t * 0.75), r1 + 0.012, mix(h1, h0 - 0.12, t)), nrm([0.03 * u, 1, 0.05])]));
  const sides = [1, -1].map((s) => sheet(span(0, 1, 8).map((t) => span(0, 1, 3).map((u) => { const r = mix(r0, r1, t); return [P(s * mix(wide(t), mix(1.85, 2.25, t), u), r, mix(h1, H(r) - 0.01, u)), nrm([s * 0.75, 0.1, 0.65])]; }))));
  steel.push(sheet(top), sheet(front), ...sides);
  add(steel, F.steelBack, 'back polished');
  add(turned([[D.backR - 0.03, 0.015, 0, 1], [D.backR + 0.09, 0.015, 0, 1]], 192), F.dark, 'back seam');

  // --- the disc. Its grain runs round (U along the turning), and every other line is a shade deeper, as a coarse tool leaves it
  const r = rng(17), tones = span(0, 1, 60).map(() => 0.93 + 0.07 * r()), rows = span(D.satinR + 0.01, 0, 60), satin = M.satin.clone(); satin.vertexColors = true;
  const disc = sheet(rows.map((q, i) => span(0, 360, 128).map((a) => [[q * Math.cos(a * DEG), q * Math.sin(a * DEG), -D.backZ], [0, 0, 1], tones[i]]))), mesh = add(disc, satin, 'back satin'), uv = mesh.geometry.attributes.uv;
  rows.forEach((q, i) => { for (let j = 0; j <= 128; j++) uv.setXY(i * 129 + j, j / 128 * 7, q / 9); });
  const mark = stamped(F), sheetGeo = turned([[HALF - 0.05, 0.006 - D.backZ, 0, 1], [0, 0.006 - D.backZ, 0, 1]], 96);
  const words = add(sheetGeo, mark, 'back stamp', (p) => [0.5 + p[0] / (2 * HALF), 0.5 + p[1] / (2 * HALF)]); words.renderOrder = 2;

  report.back = { triangles: group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0) };
  group.rotation.y = Math.PI;
  return { group, dispose: () => { for (const t of [mark.map, mark.alphaMap, mark.normalMap, mark, satin]) t.dispose(); } };
}
