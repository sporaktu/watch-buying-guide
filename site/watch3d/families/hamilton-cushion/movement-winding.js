// The H-42's winding as the recess of the barrel bridge shows it: ratchet wheel, crown wheel, click, the winding pinion and stem, the barrel.
import * as THREE from '../../vendor/three.module.js';
import { Heap, gear, ring, screw, slab, turned } from './movement-shapes.js';
import { BARREL, CROWN, CROWNWHEEL, H, RATCHET, SMALL } from './movement-data.js';
import { CLICK } from './movement-outlines.js';

const named = (name, ...list) => { const g = new THREE.Group(); g.name = name; g.add(...list); return g; };
/** A screw of its own: turned head, polished chamfer and slot. */
export function oneScrew(name, S, list, more = {}) {
  const top = new Heap(), edge = new Heap(); for (const s of list) screw(top, edge, s.at, s.r, s.h, s.slot, more);
  return named(name, top.mesh(`${name}, head`, S.turned), edge.mesh(`${name}, chamfer and slot`, S.polish));
}

/** The ratchet wheel's face is all but flat: it leans by a hair from the middle outward, so a soft light crosses it instead of one even gray. */
function ratchet(S) {
  const face = new Heap(), edge = new Heap(), w = RATCHET, at = BARREL, z = H.ratchet, r0 = w.collar, N = 120;
  const up = (x, y) => { const u = (x - at[0]) / w.tip, v = (y - at[1]) / w.tip, l = Math.hypot(u * 0.07, v * 0.07, 1); return [u * 0.07 / l, v * 0.07 / l, 1 / l]; };
  const teeth = gear(at, w.tip, w.root, w.teeth, { turn: w.turn, form: 'fat' }), inner = ring(at, w.root - 0.12, N);
  slab({ top: face, edge }, teeth, { z, foot: z - 0.36, ease: 0.055, dark: 0.3, up, holes: [{ loop: inner, foot: null }] });
  for (let k = 0; k < 6; k++) {       // rings, so that the lean is smooth
    const a = r0 + (w.root - 0.12 - r0) * k / 6, b = r0 + (w.root - 0.12 - r0) * (k + 1) / 6, p = ring(at, a, N), q = ring(at, b, N);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; face.quad([...p[i], z], [...q[i], z], [...q[j], z], [...p[j], z], up(...p[i]), up(...q[i]), up(...q[j]), up(...p[j])); }
  }
  // the turned collar round its screw
  turned(edge, at, [[[1.0, z - 0.2], [1.0, z + 0.005]], [[1.0, z + 0.005], [1.03, z + 0.03], [1.08, z + 0.034], [1.13, z + 0.022], [r0, z]]], { segs: 72, tint: [[0.25, 0.8], 1] });
  turned(edge, at, [[[0.9, z - 0.2], [1.0, z - 0.2]]], { segs: 48, tint: [0.2] });
  return named('ratchet wheel', face.mesh('ratchet wheel, face', S.ratchet), edge.mesh('ratchet wheel, teeth and collar', S.polish));
}

function crown(S) {
  const face = new Heap(), edge = new Heap(), top = new Heap(), rim = new Heap(), w = CROWNWHEEL, at = CROWN, z = H.crown, c = H.core; face.at = top.at = at;
  slab({ top: face, edge }, gear(at, w.tip, w.root, w.teeth, { turn: w.turn, form: 'fat' }), { z, foot: z - 0.36, ease: 0.035, dark: 0.3, holes: [{ loop: ring(at, w.bore + 0.03, 96), foot: null }] });
  turned(edge, at, [[[w.bore, z - 0.2], [w.bore, z - 0.03], [w.bore + 0.03, z]]], { segs: 96, tint: [[0.3, 1]] });
  const holes = SMALL.crown.map((s) => ({ loop: ring(s.at, s.r + 0.05, 36), foot: c - 0.2, ease: 0.02 }));
  slab({ top, edge: rim }, ring(at, w.core, 96), { z: c, foot: c - 0.2, ease: 0.035, holes });
  turned(rim, at, [[[w.core - 0.05, c - 0.18], [w.bore + 0.02, c - 0.18]]], { segs: 72, tint: [0.4] });
  return [named('crown wheel', face.mesh('crown wheel, face', S.ring), edge.mesh('crown wheel, teeth', S.polish)), named('crown wheel core', top.mesh('crown wheel core, face', S.core), rim.mesh('crown wheel core, edge', S.polish))];
}

function click(S) {
  const face = new Heap(), s = SMALL.click;
  slab({ top: face, edge: face }, CLICK[0], { z: H.click, foot: H.recess, ease: 0.03, dark: 0.35, holes: [{ loop: ring(s.at, s.r + 0.03, 40), foot: H.click - 0.25, ease: 0.02 }] });
  // its spring: a wire that lies along the pocket's wall and presses on its heel [E]; little of it is ever seen
  const wire = new Heap(), path = Array.from({ length: 25 }, (_, i) => { const a = (125 - 8.2 * i) * Math.PI / 180; return [-7.06 + 0.36 * Math.cos(a), 5.98 + 0.4 * Math.sin(a)]; }), h = H.recess + 0.16, w = 0.045; wire.tint = 0.9;
  for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], o = (p, k) => [p[0] + n[0] * w * k, p[1] + n[1] * w * k];
    wire.quad([...o(a, 1), h], [...o(b, 1), h], [...b, h + w], [...a, h + w], [...n, 0.2], [...n, 0.2], [0, 0, 1], [0, 0, 1]); wire.quad([...o(a, -1), h], [...o(b, -1), h], [...b, h + w], [...a, h + w], [-n[0], -n[1], 0.2], [-n[0], -n[1], 0.2], [0, 0, 1], [0, 0, 1]); }
  return [face.mesh('click', S.plain), wire.mesh('click spring', S.polish)];
}

/** The winding pinion and the stem, along x; turned about their own axis, which lies at the height of the stem. */
function stem(S) {
  const pinion = new Heap(), rod = new Heap();
  turned(rod, [0, 0], [[[0, 12.05], [0.55, 12.05]], [[0.55, 12.05], [0.55, 9.9]], [[0.55, 9.9], [0.42, 9.85], [0.42, 8.6]]], { segs: 28 });
  const at = [0, 0], teeth = gear(at, 0.84, 0.66, 20, { form: 'pointed' }), lo = 8.72, hi = 9.5;
  slab({ top: pinion, edge: pinion }, teeth, { z: hi, foot: lo, ease: 0.03 }); pinion.flat(teeth, [], lo, [0, 0, -1]);
  const turn = (o) => { o.rotation.set(0, -Math.PI / 2, 0); o.position.z = H.stem; return o; };
  return [turn(pinion.mesh('winding pinion', S.polish)), turn(rod.mesh('winding stem', S.plain))];
}

function barrel(S) {
  const d = new Heap(), z = H.barrel, at = BARREL;
  slab({ top: d, edge: d }, gear(at, 5.38, 5.16, 90, { form: 'pointed' }), { z, foot: z - 0.22, ease: 0, dark: 0.4, holes: [{ loop: ring(at, 4.9, 90), foot: null }] });
  turned(d, at, [[[0.4, z + 0.03], [4.85, z + 0.03], [4.9, z]], [[5.05, z - 0.22], [5.05, -1.9]]], { segs: 90, tint: [0.8, [0.6, 0.3]] });
  return d.mesh('barrel', S.polish);
}

export function buildWinding({ S }) {
  const group = new THREE.Group(), s = SMALL;
  group.add(ratchet(S), oneScrew('ratchet wheel screw', S, [{ ...s.ratchet, h: H.ratchetScrew }], { slot: 0.085, deep: 0.16, chamfer: 0.045, foot: 0.22, segs: 32 }), ...crown(S),
    oneScrew('crown wheel core screws', S, s.crown.map((q) => ({ ...q, h: H.core - 0.005 })), { slot: 0.15, deep: 0.14, chamfer: 0.035, foot: 0.2 }),
    ...click(S), oneScrew('click screw', S, [{ ...s.click, h: H.clickScrew }], { slot: 0.17, deep: 0.16, chamfer: 0.05, foot: 0.22 }), ...stem(S), barrel(S));
  return { group };
}
