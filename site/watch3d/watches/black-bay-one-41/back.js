// Case back: solid steel, screwed in. From the case down: a plain polished ring, the coin edge the case-back tool grips, a
// broad polished bevel, and the flat, brushed in straight lines from 12 to 6. No picture of this watch's back was found and
// a reviewer calls it "vertically brushed and predominantly sterile", so nothing is written on it.
// The outline is the sibling's, read off its side picture and lowered to this watch's height.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, flatRing, merge } from '../../kit/geo.js';
import { D } from './dims.js';

// NOT IN DIMS: every figure here is [S], the sibling's side picture at 21.1 px a mm, heights scaled from its 3.2 to our 2.7.
const FLAT_R = 14.35;         // the flat ends and the bevel starts
const BEVEL_Z = -1.98;        // the bevel's outer end, at backEdgeR
const TEETH = 150;            // pitch 0.709 at the middle of the picture; give or take six
const TOOTH_TOP = -1.02, TOOTH_R = 16.92; // the teeth's upper end, under the plain ring
const LAND = 0.62;            // share of the pitch that is flat land; a V between each two
const CUT = 0.24;             // [E] depth of the Vs
const RING_Z = -0.5;          // the plain ring is upright down to here, then rounds in

const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];

/** The coin edge: flat lands on a cone from TOOTH_TOP down to the bevel, parted by V cuts. Flat facets. */
function coinGeo() {
  const P = [], N = [], C = [];
  const tri = (a, b, c, ga, gb, gc) => { // every face here looks outwards or down
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n);
    if (l < 1e-9) return;
    if (n[0] * a[0] + n[1] * a[1] - n[2] * 8 < 0) { [b, c, gb, gc] = [c, b, gc, gb]; n = n.map(v => -v); }
    [a, b, c].forEach((p, i) => { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(...Array(3).fill([ga, gb, gc][i])); });
  };
  const step = TAU / TEETH, R1 = D.backEdgeR + 0.06, z1 = BEVEL_Z + 0.03;
  for (let k = 0; k < TEETH; k++) {
    const a0 = (k - LAND / 2) * step, a1 = (k + LAND / 2) * step, av = (k + 0.5) * step, a2 = a0 + step;
    const T0 = at(TOOTH_R, a0, TOOTH_TOP), T1 = at(TOOTH_R, a1, TOOTH_TOP), B0 = at(R1, a0, z1), B1 = at(R1, a1, z1);
    tri(T0, B0, B1, 1, 1, 1); tri(T0, B1, T1, 1, 1, 1);
    const TV = at(TOOTH_R - CUT, av, TOOTH_TOP), BV = at(R1 - CUT, av, z1), T2 = at(TOOTH_R, a2, TOOTH_TOP), B2 = at(R1, a2, z1);
    tri(T1, B1, BV, 0.8, 0.8, 0.15); tri(T1, BV, TV, 0.8, 0.15, 0.15);
    tri(TV, BV, B2, 0.15, 0.15, 0.8); tri(TV, B2, T2, 0.15, 0.8, 0.8);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

const DOME_R = 130;            // [E] how the flat's light leans: 6 degrees at its edge; the shape itself is flat

export function buildBack({ M, report }) {
  const group = new THREE.Group();
  group.name = 'back';

  // The flat faces -Z. Grain along U, U along 12 to 6.
  const flat = flatRing(0, FLAT_R, D.backZ, { segs: 240, rings: 8, down: true });
  const p = flat.attributes.position, uv = flat.attributes.uv;
  // Its light leans outwards as on a cover worked very slightly domed: dead flat it mirrors one patch of the room and reads as grey paint.
  const turn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
    turn.set(p.getX(i) / DOME_R, p.getY(i) / DOME_R, -1).normalize();
    flat.attributes.normal.setXYZ(i, turn.x, turn.y, turn.z);
  }
  flat.computeTangents();

  const rise = BEVEL_Z - D.backZ, run = D.backEdgeR - FLAT_R, bevel = [], sag = 0.03;
  for (let i = 0; i <= 8; i++) { const t = i / 8, s = 4 * sag * t * (1 - t); bevel.push([FLAT_R + run * t + 0.33 * s, D.backZ + rise * t - 0.94 * s]); }
  const deep = TOOTH_R - CUT - 0.02;
  const turned = lathe([
    bevel,
    [[D.backEdgeR, BEVEL_Z], [D.backEdgeR + 0.06, BEVEL_Z + 0.03]],
    // the ledges that close the Vs, below and above
    [[D.backEdgeR + 0.06, BEVEL_Z + 0.03], [D.backEdgeR - CUT, BEVEL_Z + 0.03]],
    [[deep, TOOTH_TOP], [D.backR - 0.2, TOOTH_TOP]],
    [[D.backR - 0.2, TOOTH_TOP], [D.backR - 0.17, TOOTH_TOP + 0.03], [D.backR - 0.06, (TOOTH_TOP + RING_Z) / 2], [D.backR - 0.015, RING_Z - 0.1], [D.backR, RING_Z], [D.backR, 0.3]],
  ], { segs: 300, shade: (r, z) => (z > TOOTH_TOP - 0.01 && z < TOOTH_TOP + 0.01 && r < TOOTH_R - 0.1 ? 0.2 : 1) });

  // A slightly rougher satin, a tenth darker, keeps its grain when a lamp stands behind the reader.
  const satin = M.brushed.clone();
  satin.name = 'case back satin';
  satin.color.multiplyScalar(0.9); satin.roughness = 0.3; satin.normalScale = new THREE.Vector2(1, 1);
  for (const [name, geo, mat] of [['case back flat', flat, satin], ['case back coin edge and bevel', merge([turned.toNonIndexed(), coinGeo()]), M.polishedAO]]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = true; m.receiveShadow = mat === satin; // a mirror shows no shadow
    group.add(m);
  }
  if (report) {
    let triangles = 0;
    for (const m of group.children) triangles += (m.geometry.index || m.geometry.attributes.position).count / 3;
    report.back = { teeth: TEETH, triangles, meshes: group.children.length };
    if (triangles > 40000) report.warnings.push(`back: ${triangles} triangles, budget 40000`);
  }
  return { group };
}
