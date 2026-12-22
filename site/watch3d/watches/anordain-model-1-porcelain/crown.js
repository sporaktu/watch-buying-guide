// The Model 1's crown: forty straight pointed teeth, a turned end face that rounds off through them, and anOrdain's emblem raised
// on it, a capital A with serifed feet standing across a thin ring. Shape and sizes from the side view of the maker's line drawing
// (34.01 px a mm) and from mainspring-crown-side.jpg (70 px a mm), where the watch lies dial up and the A stands upright.
// Built along +Z with +Y towards the crystal, then turned to look out along the watch's +X.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge, roundPoly, TAU } from '../../kit/geo.js';
import { toCreasedNormals } from '../../vendor/BufferGeometryUtils.js';
import { lifted } from './finish.js';

/**
 * The emblem as one outline with its three openings: an array of THREE.Shape about the middle of its box, `size` high, +Y up.
 * Drawn on a millimetre grid laid over the line drawing's crown. The A's left stroke is the thin one.
 */
export function emblemShapes(size) {
  const CY = 0.345, OUT = 1.305, IN = 1.115, TOP = CY + OUT, LOW = -1.44, MID = [0.03, (TOP + LOW) / 2], k = size / (TOP - LOW);
  const ring = (r, a, b, n) => arc(0, CY, r, a, b, n).map(([x, y]) => [x, y, 0]), at = ([x, y]) => Math.atan2(y - CY, x);
  const bend = (a, c, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1].map((q) => s * s * a[q] + 2 * s * t * c[q] + t * t * b[q]).concat(0); });
  // on the ring's outside: right foot, left foot (outer and inner side of each); on its inside: where the strokes cut it
  const r0 = [0.955, -0.57], r1 = [0.54, -0.86], l1 = [-0.76, -0.73], l0 = [-0.91, -0.59], full = (a) => (a < at(r0) - 1e-6 ? a + TAU : a);
  const outline = [
    ...ring(OUT, at(r0), full(at(l0)), 72),
    ...bend([-1.06, -1.0], [-1.14, -1.27], [-1.35, -1.33]), [-1.35, LOW, 0.03], [-0.7, LOW, 0.03], [-0.7, -1.32, 0.03],
    ...bend([-0.76, -1.31], [-0.92, -1.27], [-0.865, -1.06]), [...l1, 0.03],
    ...ring(OUT, at(l1), at(r1), 20).slice(1, -1), [...r1, 0.03],
    ...bend([0.62, -1.06], [0.71, -1.29], [0.52, -1.32]), [0.46, -1.32, 0.03], [0.46, LOW, 0.03], [1.41, LOW, 0.03],
    ...bend([1.41, -1.32], [1.24, -1.25], [1.13, -0.98]),
  ];
  // each opening: one side straight, the other the inside of the ring
  const lens = (top, low, a, b) => [[...top, 0.04], ...ring(IN, a, b, 20).slice(1, -1), [...low, 0.05]];
  const L0 = [-0.25, 1.432], L1 = [-0.86, -0.365], R0 = [0.23, 1.436], R1 = [0.89, -0.327], T0 = [-0.68, -0.539], T1 = [0.455, -0.673];
  const openings = [lens(L0, L1, at(L0), at(L1) + TAU), lens(R1, R0, at(R1), at(R0)), [[-0.165, 1.1, 0.05], ...lens(T0, T1, at(T0), at(T1))]];
  const put = (P, pts) => { roundPoly(pts, 0, 4).forEach(([x, y], i) => P[i ? 'lineTo' : 'moveTo']((x - MID[0]) * k, (y - MID[1]) * k)); return P; };
  const shape = put(new THREE.Shape(), outline);
  shape.holes = openings.map((o) => put(new THREE.Path(), o));
  return [shape];
}

export async function buildCrown({ F, D, report }) {
  const group = new THREE.Group(), R = D.crownR, u = R / 2.68, N = D.crownTeeth;
  group.name = 'crown';
  // NOT IN DIMS, [R] mainspring-crown-side.jpg: the teeth are 0.27 deep, the crest a hair wide; [R] line drawing: the corner's round
  const V = R - 0.27 * u, CREST = 0.055, r0 = 2.1 * u, wide = 0.6 * u, deep = 0.42 * u;
  const RELIEF = 0.11 * u, DOME = 0.05 * u, apex = D.crownX1 - RELIEF;      // NOT IN DIMS: [E] how far the emblem stands off the face, and how far that falls to r0 (its broad soft reflections)
  const drop = (r) => DOME * (r / r0) ** 2 + (r > r0 ? deep * (1 - Math.sqrt(1 - ((r - r0) / wide) ** 2)) : 0);
  const face = (r) => apex - drop(r), slope = (r) => (drop(r + 1e-4) - drop(Math.max(0, r - 1e-4))) / (r > 1e-4 ? 2e-4 : 1e-4);

  const pos = [], nor = [], uv = [], col = [];
  const push = (p, n, c) => { const l = Math.hypot(...n); pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(p[0], p[1]); col.push(c, c, c); };
  const quad = (p, n, c) => { for (const i of [0, 1, 2, 0, 2, 3]) push(p[i], n[i], c[i]); };
  const at = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
  // the outline: a valley, then the crest's two corners, for each tooth; a valley stands at the top and at the bottom
  const rim = [];
  for (let i = 0; i < N; i++) for (const [t, r] of [[0, V], [0.5 - CREST, R], [0.5 + CREST, R]]) rim.push([Math.PI / 2 + (i + t) * TAU / N, r]);
  rim.push([rim[0][0] + TAU, V]);

  // the end face, out to the teeth's outline
  const steps = [0, 0.2, 0.4, 0.58, 0.72, 0.8, 0.86, 0.9, 0.93, 0.96, 0.98, 1];
  const out = (s, r) => { const t = Math.max(0, (s - 0.86) / 0.14); return s * (V + (r - V) * t); };
  for (let j = 0; j < rim.length - 1; j++) for (let i = 0; i < steps.length - 1; i++) {
    const c = [[steps[i], rim[j]], [steps[i + 1], rim[j]], [steps[i + 1], rim[j + 1]], [steps[i], rim[j + 1]]].map(([s, [a, r]]) => [a, out(s, r)]);
    quad(c.map(([a, r]) => at(a, r, face(r))), c.map(([a, r]) => at(a, slope(r), 1)), [1, 1, 1, 1]);
  }
  // the teeth: flanks from a 45 degree cut at the back to the face, each a little hollow so that it carries a gradient
  const back = D.crownX0 + 0.05 * u, z0 = (r) => back + (r - V), hub = 1.9 * u;
  for (let j = 0; j < rim.length - 1; j++) {
    const [a, r] = rim[j], [b, q] = rim[j + 1], p0 = at(a, r, 0), p1 = at(b, q, 0), n = [p1[1] - p0[1], p0[0] - p1[0], 0], l = Math.hypot(n[0], n[1]);
    const lean = (s) => [n[0] / l + s * (p1[0] - p0[0]) / l * 0.12, n[1] / l + s * (p1[1] - p0[1]) / l * 0.12, 0.05], c = [r, q].map((x) => 0.42 + 0.58 * (x - V) / (R - V));
    const m0 = lean(1), m1 = lean(-1);
    quad([at(a, r, z0(r)), at(b, q, z0(q)), at(b, q, face(q)), at(a, r, face(r))], [m0, m1, m1, m0], [c[0] * 0.8, c[1] * 0.8, c[1], c[0]]);
    const w = (x) => at(x, 0.7, -0.7);
    quad([at(b, q, z0(q)), at(a, r, z0(r)), at(a, hub, back - 0.05 * u), at(b, hub, back - 0.05 * u)], [w(b), w(a), w(a), w(b)], [0.5, 0.5, 0.3, 0.3]);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  const tube = lathe([[[1.45 * u, D.crownX0 - 0.75 * u], [1.45 * u, back]]], { segs: 40, shade: () => 0.35 }).toNonIndexed();

  // the emblem, 3.09 high on a crown 5.36 across; its rounded, bright edge widens it by 0.12 down to the face. NOT IN DIMS: [R] the same picture
  const size = 3.09 * u, soft = 0.12 * u, sink = 0.05 * u;
  const raised = toCreasedNormals(new THREE.ExtrudeGeometry(emblemShapes(size), { depth: sink, bevelEnabled: true, bevelThickness: RELIEF, bevelSize: soft, bevelSegments: 4, steps: 1 }), 0.7);
  raised.translate(0.03 * u, 0.105 * u, apex - sink);
  const P = raised.attributes.position, Q = raised.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), d = DOME * (x * x + y * y) / r0 ** 2;
    if (Q.getZ(i) > 0.999) { const s = 0.16 * u / r0 ** 2, l = Math.hypot(s * x, s * y, 1); Q.setXYZ(i, s * x / l, s * y / l, 1 / l); }   // the A's face follows the end face's curve
    P.setZ(i, P.getZ(i) - d);
  }
  raised.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
  raised.rotateZ(-Math.PI / 2);     // the A stands upright with 12 up, as in the maker's line drawing (a crown stops at any turn; press pictures show others)

  // in every picture the emblem reads as a bright outline on a face of its own tone: its sloped sides find a lamp where the flats do not
  const outline = lifted(F.steelAO.clone(), 0.4, 0.4);
  const mesh = new THREE.Mesh(merge([g, tube]), F.steelAO), sign = new THREE.Mesh(raised, [F.steelAO, outline]);
  mesh.name = 'crown teeth and face'; sign.name = 'crown emblem';
  for (const m of [mesh, sign]) m.castShadow = m.receiveShadow = true;
  const turn = new THREE.Group();
  turn.add(mesh, sign);
  // +X to 12 o'clock, +Y to the crystal, +Z out along 3 o'clock
  turn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  turn.position.set(0, 0, D.crownZ);
  group.add(turn);

  const triangles = (mesh.geometry.attributes.position.count + P.count) / 3;
  report.crown = { triangles, teeth: N };
  if (triangles > 25000) report.warnings.push(`crown: ${triangles} triangles, over 25000`);
  return { group, dispose: () => outline.dispose() };
}
