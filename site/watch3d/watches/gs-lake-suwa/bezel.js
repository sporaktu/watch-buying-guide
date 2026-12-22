// The fixed bezel of the Lake Suwa: a short upright wall, the wide polished slope, the flat brushed ring and the bright lip
// that falls to the crystal. Millimetres; the section is dims.js's "bezel" group. Everything outside glassR.
//
// The ring's hair is straight and runs from 12 to 6 over the whole ring, not round it: on the front picture it is upright at
// 12, at 9 and at 4 alike. The upright wall is satin too, its hair running round (Time+Tide's low side picture).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as T, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const EDGE = 0.045;      // [R] bright line at each side of the brushed ring and over the wall
const LIP = 16.52;       // [R] the lip falls steeply to here, then as a shallow hollow to the crystal
const SEGS = 256;

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), R1 = D.bezelTopR1, R0 = D.bezelTopR0, Z = D.bezelTopZ, lipZ = D.bezelLipZ + 0.06;
  const add = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); };

  // The slope is bowed by 0.02, as polishing leaves it, so that a lamp draws out along it instead of filling it at once.
  const a = [D.bezelR - EDGE, D.bezelWallZ + EDGE * 0.7], b = [R1 + EDGE * 0.7, Z - EDGE * 0.6], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
  const slope = Array.from({ length: 9 }, (_, i) => { const t = i / 8, s = 0.02 * 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t + out[0] * s, a[1] + (b[1] - a[1]) * t + out[1] * s]; });
  const hollow = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [LIP + (D.glassR - LIP) * t, lipZ + (D.bezelLipZ - lipZ) * t - 0.03 * 4 * t * (1 - t)]; });
  add(merge([lathe([
    [[D.bezelR - 0.04, D.bezelZ0], [D.bezelR, D.bezelZ0 + 0.04]],
    [[D.bezelR, D.bezelWallZ], a], slope, [b, [R1 - EDGE * 0.5, Z]],
    [[R0 + EDGE * 0.5, Z], [R0 - EDGE * 0.4, Z - EDGE * 0.6]], [[R0 - EDGE * 0.4, Z - EDGE * 0.6], [LIP, lipZ]], hollow,
    [[D.glassR, D.bezelLipZ], [D.glassR, 7.55]],
  ], { segs: SEGS })]), F.zaratsu, 'bezel polish');

  add(lathe([[[D.bezelR, D.bezelZ0 + 0.04], [D.bezelR, D.bezelWallZ]]], { segs: SEGS }), M.brushed, 'bezel wall');

  const ring = lathe([[[R1 - EDGE * 0.5, Z], [(R1 + R0) / 2, Z], [R0 + EDGE * 0.5, Z]]], { segs: SEGS }), p = ring.attributes.position;
  for (let i = 0; i < p.count; i++) ring.attributes.uv.setXY(i, p.getY(i) / T, p.getX(i) / T);
  add(ring, M.brushed, 'bezel ring');

  add(lathe([[[18.5, D.bezelZ0], [D.bezelR - 0.04, D.bezelZ0]]], { segs: 160 }), M.gasket, 'bezel underside', false);
  return { group };
}
