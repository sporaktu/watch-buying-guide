// The Expedition clasp: the signed plate that ends part A, the carriage that slides along part C and holds it, and the
// sleeve on C's free end with the keeper that goes round the outside of A. Frames as in bracelet.js: x across, u along the
// piece, o outward from its middle line. No wording is visible on the real one in any picture beside the emblem: plain.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, lathe, merge, rng, roundPoly } from '../../kit/geo.js';
import { BRACELET, solveBand } from './band.js';
import { frameOf, mesh, outline, sweep, variant } from './bracelet.js';

const B = BRACELET, T = B.thick / 2;

// This file's own figures, mm. [R] read off the flat picture, the side-on loop or the two macros, [E] estimate.
const LIP = { long: 2.4, half: 8.7, top: 1.08, low: -0.95 };                         // [R]
const PLATE = { end: 8.3, half: 8.4, top: 0.74, low: -0.35, tilt: 6 * Math.PI / 180 };  // [R] it leans in towards the carriage
const TONGUE = { end: 9.8, half: 4.75 };                                             // [R]
const EMBLEM = { at: 5.9, up: 0.66, relief: 0.2 };                                  // [R] middle from the lip's end; [E] heights
const TUBE = { at: 10.1, r: 1.75, o: 1.75, half: 8.72, slot: 4.9 };                  // [R] roll's middle, from the lip's end
const CHEEK = { half: 3.1, low: -1.2, top: 3.55, x0: 8.72, x1: 9.3, pin: 2.7 };      // [R] D-shaped, 6.2 by 4.5 or so
const SLEEVE = { half: 8.88, low: -1.0, top: 0.98 };                                 // [R]
const KEEPER = { bar: 1.5, half: 9.35, tab: 3.3 };                                   // [R]

const solid = (poly, width, opts) => { const e = extrude(poly, width, opts); return merge([e.skin, e.capA, e.capB]); };

/** A plate drawn in plan, [x, u, radius] anticlockwise seen from outside, from o0 to o1 with rounded rims. */
function slab(plan, o0, o1, { r = 0.08, mids = 0 } = {}) {
  const sec = outline(plan.map(([x, u, q, k]) => [x, -u, q, k]).reverse(), { mids });
  return sweep(sec, () => (o1 - o0) / 2, { r, steps: 3 }).rotateX(Math.PI / 2).translate(0, 0, (o0 + o1) / 2);
}
/** A bar with rounded long edges along u, from u0 to u1. */
const bar = (x, o0, o1, u0, u1, { r = [0.35, 0.35], end = 0.1, crown = 0.02 } = {}) =>
  sweep(outline([[-x, o0, r[0], 5], [x, o0, r[0], 5], [x, o1, r[1], 5], [-x, o1, r[1], 5]], { mids: 3 }), () => (u1 - u0) / 2, { r: end, crown, steps: 3 }).translate(0, (u0 + u1) / 2, 0);

function hull(p) {
  const s = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
}

/** The maker's emblem in plan, v towards the plate's lip: outline of the raised hexagon, and the two polished figures on it. */
const HEX = [[4.1, -0.95, 0.22, 4], [4.1, 0.95, 0.22, 4], [0, 2.22, 1.3, 8], [-4.1, 0.95, 0.22, 4], [-4.1, -0.95, 0.22, 4], [0, -2.22, 1.3, 8]];
const RELIEF = [
  { out: [[3.45, 0.14, 0.05], [3.45, 0.58, 0.05], [0, 1.66, 0.5], [-3.45, 0.58, 0.05], [-3.45, 0.14, 0.05]],
    holes: [[[0.84, 1.15, 0.05], [0.8, 1.21, 0.04], [0, 1.47, 0.35], [-0.8, 1.21, 0.04], [-0.84, 1.15, 0.05]],
      [[2.16, 0.73, 0.05], [2.1, 0.79, 0.04], [1.58, 0.98, 0.12], [-1.58, 0.98, 0.12], [-2.1, 0.79, 0.04], [-2.16, 0.73, 0.05]],
      [[3.24, 0.31, 0.05], [3.22, 0.42, 0.05], [2.85, 0.56, 0.12], [-2.85, 0.56, 0.12], [-3.22, 0.42, 0.05], [-3.24, 0.31, 0.05]]] },
  { out: [[3.45, -0.1, 0.05], [3.45, -0.5, 0.05], [0, -1.6, 0.5], [-3.45, -0.5, 0.05], [-3.45, -0.1, 0.05]],
    holes: [[[3.18, -0.25, 0.04], [3.22, -0.36, 0.05], [0, -1.39, 0.35], [-3.22, -0.36, 0.05], [-3.18, -0.25, 0.04]]] },
];
function relief(o) {
  const path = (l, C) => { const c = new C(); roundPoly(l.map(([x, v, r]) => [x, EMBLEM.at - v, r]), 0, 5).forEach(([x, u], i) => (i ? c.lineTo(x, u) : c.moveTo(x, u))); c.closePath(); return c; };
  const shapes = RELIEF.map(({ out, holes }) => { const s = path(out, THREE.Shape); s.holes = holes.map(h => path(h, THREE.Path)); return s; });
  const bevel = 0.05;
  return new THREE.ExtrudeGeometry(shapes, { depth: EMBLEM.relief - bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 }).translate(0, 0, o);
}

/** The pits of bead blasting on the emblem's ground, about 0.05 across: a tileable normal map, 2.4 mm wide. */
function pits(aniso) {
  const n = 128, r = rng(83), a = Float32Array.from({ length: n * n }, () => r() - 0.5), d = new Uint8Array(n * n * 4), at = (x, y) => a[((y + n) % n) * n + (x + n) % n];
  const h = Float32Array.from({ length: n * n }, (_, i) => { const x = i % n, y = (i / n) | 0; let s = 0; for (const [u, v, w] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) s += at(x + u, y + v) * w; return s / 6; });
  const H = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), l = Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(BRUSH_TILE / 2.4); t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

export function buildClasp({ M }) {
  const group = new THREE.Group(), L = solveBand();
  const P = frameOf(L.plate, 1), K = frameOf(L.carriage, -1), S = frameOf(L.sleeve, -1);
  const polished = [], dark = [], blasted = [];

  // ---- the signed plate ----
  const lean = new THREE.Matrix4().makeTranslation(0, LIP.long, 0).multiply(new THREE.Matrix4().makeRotationX(-PLATE.tilt)).multiply(new THREE.Matrix4().makeTranslation(0, -LIP.long, 0));
  const onP = P.matrix(), onPlate = onP.clone().multiply(lean);
  polished.push(bar(LIP.half, LIP.low, LIP.top, 0.04, LIP.long, { r: [0.5, 0.4], end: 0.13 }).applyMatrix4(onP));
  const plan = [[PLATE.half, LIP.long - 0.3, 0.05], [PLATE.half, PLATE.end, 0.12], [TONGUE.half, PLATE.end, 0.1], [TONGUE.half, TONGUE.end, 0.15], [-TONGUE.half, TONGUE.end, 0.15], [-TONGUE.half, PLATE.end, 0.1], [-PLATE.half, PLATE.end, 0.12], [-PLATE.half, LIP.long - 0.3, 0.05]];
  polished.push(slab(plan, PLATE.low, PLATE.top, { r: 0.12 }).applyMatrix4(onPlate));
  const face = PLATE.top + EMBLEM.up;
  blasted.push(slab(HEX.map(([x, v, r, k]) => [x, EMBLEM.at - v, r, k]).reverse(), PLATE.top - 0.1, face, { r: 0.05 }).applyMatrix4(onPlate));
  const lines = relief(face - 0.02).applyMatrix4(onPlate);

  // ---- the carriage ----
  const middle = K.length / 2 - (TUBE.at - B.tubeAt), at = (u, o) => K.at(middle + u, o), world = (l) => l.map(([u, o, r]) => { const p = at(u, o); return r === undefined ? p : [...p, r]; });
  const { r: R, o: O } = TUBE, round = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [R * Math.cos(a), O + R * Math.sin(a)]; });
  const apron = [[-1.83, 1.68], [-2.0, 1.44], [-2.25, 1.25], [-2.55, 1.2], [-2.85, 1.2], [-3.0, 1.18], [-3.05, 1.1], [-3.0, 1.0], [-2.6, 0.92]];
  // The front half runs the whole width. The two wings behind the slot lie a hair under it where they overlap, so no seam shows.
  const cut = -0.35, edge = Math.acos(cut / R) * 180 / Math.PI, w = TUBE.half - TUBE.slot;
  const front = [[1.5, 0.88], [1.5, 1.2], [cut, 1.2], ...round(edge, 172, 18), ...apron];
  const wing = [...round(-22, edge, 30), ...round(edge + 4, 140, 8).map(([u, o]) => [u * 0.994, O + (o - O) * 0.994]), [-0.6, 0.95], [1.55, 0.88]];
  for (const s of [-1, 1]) polished.push(solid(world(wing), w, { edge: 0.08, center: s * (TUBE.slot + w / 2) }));
  polished.push(solid(world(front), 2 * TUBE.half, { edge: 0.05 }));
  const tab = (half, u0, u1, o0, o1, cutBy) => slab([[half, u0, 0.05], [half - cutBy, u1, 0.35], [-half + cutBy, u1, 0.35], [-half, u0, 0.05]].map(([x, u, r]) => [u1 > u0 ? x : -x, u, r]), o0, o1, { r: 0.16 });
  polished.push(tab(3.75, -2.3, -3.55, 0.98, 1.52, 0.3).translate(0, middle, 0).applyMatrix4(K.matrix()));   // the thumb tab
  polished.push(solid(roundPoly(world([[-CHEEK.half, CHEEK.low, 0.12], [CHEEK.half, CHEEK.low, 0.12], [CHEEK.half, CHEEK.low + 0.36, 0.12], [-CHEEK.half, CHEEK.low + 0.36, 0.12]]), 0.1, 5), 2 * CHEEK.x0 + 0.1, { edge: 0.05, crown: 0.02 }));   // the floor, against the wrist
  const D = [[CHEEK.half, CHEEK.low]];
  for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; D.push([CHEEK.half * Math.cos(a), CHEEK.low + 0.25 + (CHEEK.top - CHEEK.low - 0.25) * Math.sin(a) ** 0.9]); }
  D.push([-CHEEK.half, CHEEK.low]);
  for (const s of [-1, 1]) {
    polished.push(solid(roundPoly(world(D.map((p, i) => [...p, i === 0 || i === D.length - 1 ? 0.15 : 0])), 0, 4), CHEEK.x1 - CHEEK.x0, { edge: 0.14, center: s * (CHEEK.x0 + CHEEK.x1) / 2 }));
    const c = at(0, CHEEK.pin), pin = lathe([[[0.46, 0], [0.46, 0.12]], [[0.46, 0.12], [0.42, 0.24], [0.28, 0.36], [0.12, 0.42], [1e-4, 0.43]]], { segs: 28 });
    polished.push(pin.rotateY(s * Math.PI / 2).translate(s * (CHEEK.x1 - 0.01), c[0], c[1]));
    const slot = slab([[0.95, -0.31, 0.31, 6], [0.95, 0.31, 0.31, 6], [-0.95, 0.31, 0.31, 6], [-0.95, -0.31, 0.31, 6]], -0.03, 0.03, { r: 0.01 });
    dark.push(slot.translate(s * 6.85, middle + 0.4, CHEEK.low).applyMatrix4(K.matrix()));
  }

  // ---- the sleeve on C's end ----
  // A folded floor whose sides close over C's last lips, a rolled tube along the free end for the keeper's pin, and a
  // sheet that stands up between the two and ends in a rounded rim against A.
  const onS = S.matrix(), end = S.length, roll = end - B.keeperAt + 0.1, { half: X, low, top } = SLEEVE;
  const ring = outline([[-X, low, 0.5, 5], [X, low, 0.5, 5], [X, top, 0.42, 5], [X - 0.95, top, 0.1, 3], [X - 0.95, 0.72, 0], [X - 0.3, 0.72, 0], [X - 0.3, low + 0.32, 0], [-X + 0.3, low + 0.32, 0], [-X + 0.3, 0.72, 0], [-X + 0.95, 0.72, 0], [-X + 0.95, top, 0.1, 3], [-X, top, 0.42, 5]], { mids: 1 });
  polished.push(sweep(ring, (x, o) => 1.22 - 0.25 * Math.max(0, o), { r: 0.1, crown: 0.02, steps: 3 }).translate(0, 1.02, 0).applyMatrix4(onS));
  const onSleeve = (l) => roundPoly(l.map(([u, o, r]) => [...S.at(u, o), r]), 0, 5);
  const tube = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return S.at(roll + 0.72 * Math.cos(a), -0.28 + 0.72 * Math.sin(a)); });
  polished.push(solid(tube, 2 * X - 0.7, { edge: 0.1 }));
  polished.push(solid(onSleeve([[1.7, -0.8, 0.05], [2.45, -0.8, 0.05], [2.45, -0.1, 0.4], [2.2, 0.6, 0.3], [2.2, top + 0.02, 0.12], [1.86, top + 0.02, 0.12], [1.8, 0.2, 0.3]]), 2 * X - 2.1, { edge: 0.08 }));

  // ---- the keeper: from its pivot on the sleeve straight out to where A passes, and across it ----
  const pivot = S.at(roll, -0.2);
  let near = null, best = Infinity;
  for (const c of L.A.clips) for (let i = 0; i <= 10; i++) {
    const q = [c.p[0] + (c.q[0] - c.p[0]) * i / 10, c.p[1] + (c.q[1] - c.p[1]) * i / 10], d = Math.abs((q[0] - pivot[0]) * S.e[0] + (q[1] - pivot[1]) * S.e[1]);
    if ((q[0] - pivot[0]) * S.n[0] + (q[1] - pivot[1]) * S.n[1] > 1 && d < best) { best = d; near = { q, c }; }
  }
  const A = frameOf(near.c, 1), on = (u, o) => [near.q[0] + A.e[0] * u + A.n[0] * o, near.q[1] + A.e[1] * u + A.n[1] * o], b = KEEPER.bar / 2, lo = T + 0.12, hi = T + 0.72;
  const shape = (l) => roundPoly(l.map(([u, o, r]) => [...on(u, o), r]), 0, 5);
  polished.push(solid(shape([[-b, lo, 0.05], [b, lo, 0.05], [b, hi, 0.12], [-b, hi, 0.12]]), 2 * KEEPER.half, { edge: 0.12 }));
  const onA = new THREE.Matrix4().set(1, 0, 0, 0, 0, A.e[0], A.n[0], near.q[0], 0, A.e[1], A.n[1], near.q[1], 0, 0, 0, 1);
  polished.push(tab(KEEPER.tab + 0.2, 0, -b - 0.42, hi - 0.34, hi + 0.06, 0.3).applyMatrix4(onA));
  const eye = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return [pivot[0] + 0.6 * Math.cos(a), pivot[1] + 0.6 * Math.sin(a)]; });
  const arm = hull([...eye, on(-b + 0.05, hi - 0.08), on(b - 0.05, hi - 0.08), on(-b + 0.05, lo - 0.3), on(b - 0.05, lo - 0.3)]);
  for (const s of [-1, 1]) {
    polished.push(solid(arm, 0.46, { edge: 0.1, center: s * (KEEPER.half - 0.24) }));
    // the pin: its neck between sleeve and arm, and its end sunk in the arm's eye
    const set = (g, x) => g.rotateY(s * Math.PI / 2).translate(s * x, pivot[0], pivot[1]);
    polished.push(set(lathe([[[0.42, 0], [0.42, 0.7]]], { segs: 20 }), X - 0.5), set(lathe([[[0.24, 0], [0.24, 0.02], [0.2, 0.04]], [[0.2, 0.04], [1e-4, 0.045]]], { segs: 20 }), KEEPER.half));
    dark.push(set(lathe([[[0.36, 0.012], [1e-4, 0.012]]], { segs: 24 }), KEEPER.half));
  }

  const ground = new THREE.MeshPhysicalMaterial({ name: 'blasted', color: 0xb2b0ab, metalness: 1, roughness: 0.46, normalMap: pits(M.maxAniso || 1), normalScale: new THREE.Vector2(0.55, 0.55) });
  const deep = variant(M.dark, m => { m.color.set(0x0d0e10); });
  group.add(mesh(merge(polished), M.polished, 'clasp'), mesh(merge(blasted), ground, 'emblem ground'), mesh(lines, M.polished, 'emblem', false), mesh(merge(dark), deep, 'clasp gaps', false));
  return { group };
}
