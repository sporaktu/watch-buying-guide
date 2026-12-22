// The eleven applied markers and the date's frame: rhodium-plated, polished, bevelled all round, with a panel of lume let into each marker.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';
import { D } from './dims.js';

const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const at = (h) => { const a = h * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return ([x, y]) => [x * c + y * s, -x * s + y * c]; };
const wedge = (r0, r1, w0, w1) => [[-w0 / 2, r0], [w0 / 2, r0], [w1 / 2, r1], [-w1 / 2, r1]];
const outline = wedge(D.markR0, D.markR1, D.markW0, D.markW1), panel = wedge(D.markLumeR0, D.markLumeR1, D.markLumeW0, D.markLumeW1);
const FRAME = [[D.dateX0, -D.dateY], [D.dateX1, -D.dateY], [D.dateX1, D.dateY], [D.dateX0, D.dateY]];
const OPEN = [[D.dateOpenX0, -D.dateOpenY], [D.dateOpenX1, -D.dateOpenY], [D.dateOpenX1, D.dateOpenY], [D.dateOpenX0, D.dateOpenY]];

/** Where these parts stand on the dial, for the shade painted at their feet. */
export const footprints = () => [...HOURS.map(h => outline.map(at(h))), FRAME];

/** Flat facets between loops of four corners, each [corners, z], from the foot inwards. */
function facets(loops, turn = (p) => p) {
  const pos = [], uv = [];
  for (let k = 1; k < loops.length; k++) {
    const [A, za] = loops[k - 1], [B, zb] = loops[k];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, q = [[...turn(A[i]), za], [...turn(A[j]), za], [...turn(B[j]), zb], [...turn(B[i]), zb]];
      for (const n of [0, 1, 2, 0, 2, 3]) { pos.push(...q[n]); uv.push(q[n][0] / 9, q[n][1] / 9); }
    }
  }
  return [pos, uv];
}
function mesh(list, mat, name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(l => l[0]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap(l => l[1]), 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.name = name;
  return m;
}

export async function buildMarkers({ F, report }) {
  const group = new THREE.Group(), z = D.dialZ, top = z + D.markH, foot = z - 0.1, sunk = top - 0.07;
  const inner = insetPoly(outline, D.markBevel), e = 0.03, brow = insetPoly(outline, 0.02);
  const metal = HOURS.map(h => facets([[outline, foot], [outline, z + 0.2], [brow, z + 0.22], [inner, top], [insetPoly(panel, -e), top], [panel, top - 0.02], [panel, sunk - 0.02]], at(h)));
  // the date: a flat polished rim, a deep bevel, then upright walls down past the dial to the disc
  const h = z + D.dateH, rim = [[D.dateX0 + 0.36, -1.44], [D.dateX1 - 0.36, -1.44], [D.dateX1 - 0.36, 1.44], [D.dateX0 + 0.36, 1.44]];
  metal.push(facets([[FRAME, foot], [FRAME, h - 0.04], [insetPoly(FRAME, 0.04), h], [rim, h]]));
  group.add(mesh(metal, F.rhodium, 'markers'));

  // the bevel round the date is finely frosted, so it stays silver from every side
  const frost = F.rhodium.clone(); frost.roughness = 0.42;
  group.add(mesh([facets([[rim, h], [OPEN, z + 0.02], [OPEN, z - 0.32]])], frost, 'date bevel'));

  const pos = [], uv = [];
  for (const n of HOURS) { const q = panel.map(at(n)); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i], sunk); uv.push(q[i][0] / 9, q[i][1] / 9); } }
  group.add(mesh([[pos, uv]], F.lume, 'marker lume'));
  if (Math.max(...inner.map(p => p[1])) < D.markLumeR1) report.warnings.push('markers: the lume runs into the bevel');
  return { group, dispose() { frost.dispose(); } };
}
