// The bezel of the ProPilot X: 114 flat-topped teeth, a thin dark line, the brushed ring with a bright bevel at each edge,
// the grey gasket, the domed sapphire and the green rehaut. The teeth lie on a cone, so the one twist of their slots shows
// as the slant in the front view and as the rake in the side view. Each face of a slot is its own strip riding that twist,
// which keeps the walls straight and their edges crisp.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { Surface, solid } from './case.js';

// NOT IN DIMS: read off the maker's front picture unrolled about its centre (29.45 px/mm), and the macro 9da976283a.jpg.
const B = {
  line: 0.12,          // [R] width of the dark line between the ring and the teeth
  twist: 2.6 * DEG,    // [R] a slot's low end lies this far anticlockwise of its high end (0.87 mm at the rim)
  tooth: 0.6,          // [R] a tooth's flat top, as a share of the pitch (0.645 mm)
  floor: 0.14,         // [R] the slot's floor, the same way; the walls between slope
  deep: 0.28,          // [R] depth of the slots, square to the cone. dims.js's bezelRootR (an estimate) would make it 0.45
  bow: 0.05,           // [R] the teeth are a little full, not a straight cone
  bevelOut: 0.1, bevelIn: 0.08,   // [R] the ring's bright edges
  ringLowZ: 7.62,      // [R] the ring falls outward: its outer edge, against bezelTopZ inside
  gasketZ: 7.86,       // [E]
  rehautTop: 7.74,     // [R] the green runs up to the grey line on every slanting picture, so its cone starts just under it
};

const top = [D.bezelRingR + B.line, D.toothTopZ], low = [D.bezelR, D.toothLowZ + 0.12];
const coneL = Math.hypot(low[0] - top[0], low[1] - top[1]);
const nr = (top[1] - low[1]) / coneL, nz = (low[0] - top[0]) / coneL;   // the cone's outward normal

/** Stations down the band: [r, z, share of the way down]. */
const down = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => {
  const b = 4 * B.bow * t * (1 - t);
  return [top[0] + (low[0] - top[0]) * t + nr * b, top[1] + (low[1] - top[1]) * t + nz * b, t];
});
const heel = [[low[0], low[1], 1], [low[0] - 0.03, D.toothLowZ + 0.03, 1.03], [low[0] - 0.12, D.toothLowZ, 1.05]];

function teeth(face, slot) {
  const pitch = TAU / D.teeth;
  const at = ([r, z, t], f, d) => { const a = f * pitch + B.twist * t, q = r - nr * d; return [q * Math.cos(a), q * Math.sin(a), z - nz * d]; };
  const out = (p) => { const r = Math.hypot(p[0], p[1]); return [nr * p[0] / r, nr * p[1] / r, p[2] < D.toothLowZ + 0.035 ? -0.6 : nz]; };   // the lip turns under
  const lean = (s) => (p) => { const r = Math.hypot(p[0], p[1]), o = out(p); return [o[0] - s * p[1] / r, o[1] + s * p[0] / r, o[2]]; };
  const h = B.tooth / 2, e = 0.022, w = 0.5 - B.floor / 2, R = D.bezelR;
  for (let k = 0; k < D.teeth; k++) {
    // across a pitch from the middle of a tooth: [share of the pitch, depth]
    const strip = (S, rows, across, side, grey) => {
      const n = across.length;
      S.patch(rows.map(q => across.map(([f, d]) => at(q, k + f, d))), side, (p, i, j) => [((k + across[j][0]) * pitch + B.twist * rows[i][2]) * R, rows[i][2] * coneL], grey);
      return n;
    };
    strip(face, down, [[-h + e, 0], [0, 0], [h - e, 0]], out, 1);
    strip(face, heel, [[-h + e, 0], [0, 0], [h - e, 0]], (p) => { const o = out(p); return [o[0], o[1], -0.6]; }, 1);
    const all = [...down, ...heel.slice(1)];
    for (const s of [1, -1]) {
      strip(face, all, [[s * (h - e), 0], [s * h, 0.022]], lean(s), 1);
      strip(slot, all, [[s * h, 0.022], [s * w, B.deep - 0.02]], lean(s), (p, i, j) => j ? 0.55 : 0.95);
    }
    // the tooth's underside, in to the shadow ring: without it the sky shows through from behind
    const end = heel[2], foot = (f, d) => at(end, k + f, d);
    slot.facet([foot(-h, 0.022), foot(-h + e, 0), foot(h - e, 0), foot(h, 0.022),
      foot(w, B.deep - 0.02), foot(-w, B.deep - 0.02)], [0, 0, -1], [1, 0, 0], 0.5);
    strip(slot, all, [[w, B.deep - 0.02], [0.5, B.deep], [1 - w, B.deep - 0.02]], out, 0.55);
  }
}

/** A shallow dome from z0 at the axis to z1 at radius r1. */
const dome = (r1, z0, z1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const r = r1 * i / n; return [r, z0 - (z0 - z1) * (r / r1) ** 2]; });

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const face = new Surface(), slot = new Surface(), shine = new Surface();
  teeth(face, slot);
  const O = D.bezelRingR, I = D.bezelInR, zi = D.bezelTopZ;
  const o1 = [O - B.bevelOut, B.ringLowZ], i1 = [I + 0.05 + B.bevelIn, zi - 0.03];
  face.turned([
    [[O, D.toothTopZ - 0.8], [O, B.ringLowZ - 0.08]],
    Array.from({ length: 6 }, (_, k) => { const t = k / 5; return [o1[0] + (i1[0] - o1[0]) * t, o1[1] + (i1[1] - o1[1]) * t + 0.12 * t * (1 - t)]; }),
    [[I + 0.05, zi], [I, zi - 0.05]],
    [[I, zi - 0.05], [I, B.gasketZ - 0.2]],
  ], 288);
  shine.turned([[[O, B.ringLowZ - 0.08], o1], [i1, [I + 0.05, zi]]], 288);
  group.add(solid(face.geometry(), F.ti, 'bezel'), solid(shine.geometry(), M.polished, 'bezel bevels'));

  const ground = F.blast.clone();     // the blasted ground, darkened toward the slots' floors
  ground.vertexColors = true;
  group.add(solid(slot.geometry(), ground, 'bezel slots'));

  // the dark line above the teeth, and the shadow under them
  const dark = lathe([
    [[top[0] + 0.05, D.toothTopZ - 0.1], [O - 0.05, D.toothTopZ - 0.1]],
    [[15.6, D.toothLowZ - 0.02], [D.bezelR - B.deep - 0.02, D.toothLowZ - 0.02]],
  ], { segs: 240 });
  group.add(solid(dark, M.gasket, 'bezel shadow line'));

  const grey = M.gasket.clone();
  grey.color.set(0x6c6d76);           // [R] draws near the (134, 136, 147) of the maker's front under the studio's light
  grey.roughness = 0.6;
  group.add(solid(lathe([[[I + 0.05, B.gasketZ], [D.rehautR, B.gasketZ]], [[D.rehautR, B.gasketZ], [D.rehautR, B.rehautTop - 0.1]]], { segs: 240 }), grey, 'crystal gasket'));

  const stepR = D.rehautFootR + 0.2, stepZ = D.dialZ + 0.4;
  group.add(solid(lathe([[[D.rehautR + 0.03, B.rehautTop], [stepR, stepZ]]], { segs: 240 }), F.rehaut, 'rehaut'));
  const foot = F.rehaut.clone();
  foot.color.set(COL.rehautFoot);
  group.add(solid(lathe([[[stepR, stepZ], [D.rehautFootR + 0.04, stepZ - 0.12]], [[D.rehautFootR + 0.04, stepZ - 0.12], [D.rehautFootR, D.dialZ - 0.05]]], { segs: 240 }), foot, 'rehaut foot'));

  // sapphire, domed on both faces: two shells that only add their reflections
  const edge = D.glassR - 0.12, upper = dome(edge, D.glassTop, 8.0).reverse();
  const shell = new THREE.Mesh(lathe([[[D.glassR, B.gasketZ + 0.02], [edge, 8.0]], upper], { segs: 180 }), M.crystal);
  const under = new THREE.Mesh(lathe([dome(15.9, D.glassIn, 6.75)], { segs: 180 }), M.crystalInner);
  shell.name = 'crystal'; under.name = 'crystal underside';
  // The kit's 0.2 drew a lamp seen in the dome as a white sheet over the dial.
  M.crystal.specularIntensity = 0.035; M.crystalInner.specularIntensity = 0.012;
  shell.renderOrder = 20; under.renderOrder = 19;
  group.add(shell, under);

  const need = (ok, text) => { if (!ok) report.warnings.push(`bezel: ${text}`); };
  const box = new THREE.Box3().setFromBufferAttribute(face.geometry().attributes.position);
  need(Math.abs(box.max.x - box.min.x - 2 * D.bezelR) < 0.05, `it is ${(box.max.x - box.min.x).toFixed(2)} across`);
  need(Math.abs(box.max.z - D.bezelTopZ) < 0.03, `its top is at ${box.max.z.toFixed(2)}`);
  for (const S of [face, slot, shine]) need(!S.N.some(Number.isNaN) && !S.P.some(Number.isNaN), 'a surface is broken');
  return { group };
}
