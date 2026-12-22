// Everything above the mid-case outside the dial: the thin polished band, the wide domed bezel brushed in circles, the blue
// ring round the crystal, the flat sapphire with its chamfer, and the polished lip on which the glass rests.
// Radii are [R] off the shop's front, heights off the two tilted views (dims.js says which).
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 288;
const BAND = 0.34;            // [R] height of the polished band between case and bezel
const BULGE = 0.55;           // [E] how far the bezel's section leans from a straight slope (0) to a quarter ellipse (1)

/** The brushed face: from the widest line, steep at first, over to the crystal. */
function dome() {
  const w = D.bezelR - D.bezelIn - 0.06, h = D.bezelTopZ - D.bezelEdgeZ, out = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, a = t * Math.PI / 2, x = (1 - BULGE) * t + BULGE * (1 - Math.cos(a)), z = (1 - BULGE) * t + BULGE * Math.sin(a);
    out.push([D.bezelR - w * x, D.bezelEdgeZ + h * z]);
  }
  return out;
}

function crystal(F) {
  const R = D.glassR, B = D.glassBevel, T = D.glassTop, group = new THREE.Group();
  group.name = 'crystal';
  const add = (runs, mat, name, order, segs = SEGS) => { const m = new THREE.Mesh(lathe(runs, { segs }), mat); m.name = name; m.renderOrder = order; group.add(m); };
  add([[[R, D.bezelTopZ - 0.2], [R, T - B]], [[R, T - B], [R - B, T - 0.02]]], F.chamfer, 'crystal edge', 18);
  add([[[0, D.glassIn], [R - 0.2, D.glassIn]].reverse()], F.crystalInner, 'crystal underside', 19, 96);
  add([[[R - B, T], [0, T]]], F.crystal, 'crystal', 20, 160);
  return group;
}

export function buildBezel({ M, F }) {
  const group = new THREE.Group(), z0 = D.caseTop, r = D.caseR;
  const add = (geo, mat, name, casts = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; group.add(m); };
  const face = dome();
  // The real face is turned, with lines that show from arm's length: the kit's brushing laid three times as large [R]
  add(lathe([face], { segs: SEGS, tile: 26 }), M.brushed, 'bezel', true);
  // polished: the band over the case, the turned edge under the bezel's widest line, and the bezel's inner edge
  add(merge([
    lathe([[[r - 1.5, z0 + 0.01], [r - 0.06, z0 + 0.01]], [[r - 0.06, z0 + 0.01], [r - 0.06, z0 + BAND]],
      [[r - 0.06, z0 + BAND], ...arc(D.bezelR - 0.22, D.bezelEdgeZ - 0.05, 0.22, -Math.PI / 2, 0, 10), [D.bezelR, D.bezelEdgeZ]]], { segs: SEGS }),
    lathe([[face[face.length - 1], [D.bezelIn + 0.03, D.bezelTopZ + 0.005], [D.bezelIn, D.bezelTopZ - 0.03], [D.bezelIn, D.bezelTopZ - 0.5]]], { segs: SEGS }),
  ]), F.mirror, 'bezel polished');
  // the coloured ring that seals the crystal: a part of its own on the maker's exploded view
  add(lathe([[[D.bezelIn + 0.02, D.bezelTopZ - 0.16], [D.gasketR1, D.bezelTopZ - 0.05], [D.gasketR0 + 0.14, D.bezelTopZ - 0.05], [D.gasketR0 + 0.06, D.bezelTopZ - 0.12], [D.gasketR0 + 0.06, D.glassIn - 0.05]]], { segs: SEGS }), F.gasket, 'crystal seal');
  group.add(crystal(F));
  return { group };
}
