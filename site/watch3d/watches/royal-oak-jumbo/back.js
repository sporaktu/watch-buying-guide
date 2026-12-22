// The case back: an octagonal ring with a circular-brushed face and a polished bevel, eight round slotted screws (the
// heads of the bolts whose hexagonal ends show on the bezel), "Royal Oak" cut into it at 12, and the glass over the
// movement. The ring's outline is the bezel's, a little smaller. Everything here faces -Z.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { screw } from '../../kit/finishes.js';
import { DEG, D, octagon } from './dims.js';
import { engraving, ROYAL_OAK } from './engraving.js';

const STEPS = 12;
const SLOTS = [64, 118, 12, 151, 93, 37, 170, 80];     // [R] the slots lie at any angle
const EASE = 0.12;                                     // [E] the polished edge round the glass
const GASKET_R = 13.45;                                // [R] the grey ring that shows inside the glass's edge

/** A band between two octagons of the same steps, one hard-edged piece to a side. Lists run anticlockwise from the front. */
function sides(a, za, b, zb, rows = 2) {
  const parts = [];
  for (let k = 0; k < 8; k++) {
    const at = (list, j) => list[(k * STEPS + j) % list.length];
    parts.push(gridGeo(rows, STEPS + 1, (i, j, out) => {
      const t = i / (rows - 1), p = at(a, j), q = at(b, j);
      out[0] = p[0] + (q[0] - p[0]) * t; out[1] = p[1] + (q[1] - p[1]) * t; out[2] = za + (zb - za) * t;
    }, (i, j, out) => { out[0] = j / STEPS * 1.7; out[1] = (i / (rows - 1)) * 0.14; }, { flip: true }));
  }
  return merge(parts);
}

export async function buildBack({ M, F, V }) {
  const group = new THREE.Group(), free = [];
  group.name = 'back';
  const add = (g, m, name, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = shadow; o.receiveShadow = shadow;
    group.add(o);
    return o;
  };

  // --- the ring ---
  const outer = octagon(D.backCorner, D.backMid, STEPS), face = octagon(D.backFaceCorner, D.backFaceMid, STEPS), n = face.length;
  const reps = Math.round(2 * Math.PI * 16 / BRUSH_TILE), edge = D.backOpenR + EASE, rows = 4;
  add(merge([
    gridGeo(rows, n, (i, j, out) => {                    // the flat face, its grain running round
      const p = face[j], r = Math.hypot(p[0], p[1]), t = i / (rows - 1), q = (edge + (r - edge) * t) / r;
      out[0] = p[0] * q; out[1] = p[1] * q; out[2] = D.backZ;
    }, (i, j, out) => { out[0] = reps * j / n; out[1] = (edge + (D.backFaceMid - edge) * i / (rows - 1)) / BRUSH_TILE; }, { closedJ: true, flip: true }),
    sides(outer, D.backBandZ, outer, D.caseUnder + 0.05),     // the upright band
  ]), F.brushed, 'back ring');
  add(merge([
    sides(face, D.backZ, outer, D.backBandZ),                 // the polished bevel
    lathe([[[D.backOpenR, D.backGlassZ0 + 0.05], [D.backOpenR, D.backZ + EASE * 0.8]].reverse(), [[D.backOpenR, D.backZ + EASE * 0.8], [edge, D.backZ]]], { segs: 160 }),
  ]), F.polished, 'back bevel');

  // --- its screws, each in a dark line of shadow ---
  const heads = [], dark = [];
  for (let k = 0; k < 8; k++) {
    const a = (22.5 + 45 * k) * DEG, x = D.screwR * Math.cos(a), y = D.screwR * Math.sin(a);
    const s = screw([0, 0], D.backScrewR, 0, 0.34, SLOTS[k], { slot: 0.155, bevel: 0.05 });
    s.slot.translate(0, 0, 0.118);   // the ring's face has no holes: the slot's dark floor must lie outside it, or the ring covers it
    const ring = new THREE.RingGeometry(D.backScrewR - 0.04, D.backScrewR + 0.07, 40).toNonIndexed().translate(0, 0, 0.315);
    for (const [list, g] of [[heads, s.head], [dark, s.slot], [dark, ring]]) list.push(g.rotateY(Math.PI).translate(x, y, D.backZ + 0.31));
  }
  add(merge(heads), F.metal === 'gold' ? F.white : F.polished, 'back screws');
  add(merge(dark), M.dark, 'back screw slots', false);

  // --- what is cut into it: the reader looks from behind, 12 up ---
  const cut = (strokes, x, y, turn) => {
    const e = engraving(strokes, F.metal === 'gold' ? 0x5a4322 : 0x3b3c3f);
    free.push(e);
    const at = new THREE.Group();
    at.add(e.mesh); at.rotation.set(0, Math.PI, 0); at.position.set(-x, y, D.backZ - 0.012);
    e.mesh.rotation.z = turn;
    group.add(at);
  };
  cut(ROYAL_OAK, 0, D.backTextR, 0);
  for (const m of (V.back && V.back.marks) || []) cut(m.strokes, m.x, m.y, m.turn || 0);

  // --- the glass, the grey ring under its edge, and the dark holder round the movement ---
  const g0 = D.backGlassZ0, R = D.backOpenR - 0.02, pane = add(lathe([[[0.001, g0], [R - 0.3, g0]], [[R - 0.3, g0], [R, g0 + 0.25]]], { segs: 128 }), M.crystal, 'crystal back', false);
  pane.renderOrder = 20;
  const seal = new THREE.MeshStandardMaterial({ color: 0x8f9295, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide });
  free.push(seal);
  add(lathe([[[GASKET_R, D.backGlassZ1 + 0.02], [15.15, D.backGlassZ1 + 0.02]], [[GASKET_R, D.backGlassZ1 + 0.02], [GASKET_R + 0.12, D.backGlassZ1 + 0.2]]], { segs: 128 }), seal, 'back seal', false);
  const holder = M.dark.clone();
  holder.side = THREE.DoubleSide;
  free.push(holder);
  add(lathe([[[15.05, D.backGlassZ1], [15.05, D.dialUnder]]], { segs: 96 }), holder, 'movement holder', false);

  return { group, dispose() { for (const f of free) f.dispose(); } };
}
