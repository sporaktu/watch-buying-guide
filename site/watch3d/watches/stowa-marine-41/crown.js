// The onion crown: 36 deep V cuts along the whole barrel, with flat mirror sides that meet in crisp ridges, a plain sunk disc on its
// face, and a dark neck in the gap to the band. No logo.
// There is no collar at the case. What looks like one in maker-gallery-2.png is the crown's own mirror image in the polished band: the bezel's
// seam runs across it and it goes on up the bezel's slope. Photographs 5, 6, 7 and 9 show the crown straight against a dark gap.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { sheet, smoothRows } from './case.js';

// NOT IN DIMS: how deep a cut is, as a part of the radius there: the V keeps its angle, so it grows shallower to both ends.
// [P] press-monochrome-review-5.jpg and -9.jpg: the zigzag at the back end is 0.1 to 0.15 high, the cuts on the barrel about 0.2 deep
const DEPTH = 0.064;
const SINK = 0.12;                       // NOT IN DIMS: [E] the disc lies this far under the ends of the ridges, photograph 5
const NECK = 1.9;                        // NOT IN DIMS: [E] only a dark gap is seen in the photographs
const ROWS = 24;
// one cut from ridge to ridge: the ridge is a small round, the sides flat, the bottom sharp
const STEPS = [0, 0.03, 0.065, 0.44, 0.475, 0.5, 0.525, 0.56, 0.935, 0.97];

/** How far down the cut is, 0 on the ridge and 1 at the bottom. */
function cut(u) {
  const t = 2 * Math.min(u, 1 - u), e = 0.11, f = 0.06;
  const v = t < e ? t * t / (2 * e) : t - e / 2, top = 1 - e / 2;
  return (t > 1 - f ? v - (t - 1 + f) ** 2 / (2 * f) : v) / (top - f / 2);
}

export function buildCrown({ F, report }) {
  const group = new THREE.Group(); group.name = 'crown';
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const N = D.crownFlutes, rows = smoothRows(D.crownLine.map(([x, r]) => [r, x]), ROWS, 7), end = rows[ROWS];
  const place = (w, a) => {
    const u = (a / TAU * N) % 1, d = DEPTH * w.r * cut(u < 0 ? u + 1 : u), r = w.r - d * w.nr;
    return [w.z - d * w.nz, r * Math.cos(a), D.crownZ + r * Math.sin(a)];
  };
  /** Halfway between two rows' figures, for the slope along the barrel. */
  const between = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));
  const normal = (i, a) => {
    const lo = i ? between(rows[i], rows[i - 1], 0.3) : rows[0], hi = i < ROWS ? between(rows[i], rows[i + 1], 0.3) : end;
    const along = new THREE.Vector3(...place(hi, a)).sub(new THREE.Vector3(...place(lo, a)));
    const round = new THREE.Vector3(...place(rows[i], a + 1e-4)).sub(new THREE.Vector3(...place(rows[i], a - 1e-4)));
    return round.cross(along).normalize().toArray();
  };
  const K = STEPS.length, angle = (j) => (Math.floor(j / K) + STEPS[j % K]) / N * TAU;
  const body = sheet(ROWS + 1, N * K, (i, j) => ({ p: place(rows[i], angle(j)), n: normal(i, angle(j)) }), { closedJ: true });
  // the bottoms of the cuts see less light than the ridges
  const shade = new Float32Array(body.attributes.position.count * 3);
  for (let k = 0; k < shade.length / 3; k++) shade.fill(1 - 0.5 * cut(STEPS[(k % (N * K + 1)) % K]) ** 1.5, 3 * k, 3 * k + 3);
  body.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  add(body, F.steelAO, 'crown');

  const turn = (g) => { g.rotateY(Math.PI / 2); g.translate(0, 0, D.crownZ); return g; };
  const face = end.z - SINK, r = end.r + 0.02;
  // all but flat: a rise of 0.02 keeps one lamp from filling the whole mirror
  add(turn(lathe([[1, 0.75, 0.5, 0.25, 0].map((t) => [r * t, face + 0.02 * (1 - t * t)])], { segs: 36 })), F.steel, 'crown disc');
  add(turn(lathe([[[NECK, D.bandR - 0.3], [NECK, 21]]], { segs: 48 })), F.dark, 'crown neck');

  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.crown = { triangles };
  if (triangles > 18000) report.warnings.push(`crown: ${triangles} triangles, over 18000`);
  return { group };
}
