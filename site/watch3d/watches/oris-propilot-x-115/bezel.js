// Placeholder: bezel, flange and crystal without their flutes and ribs.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M, F }) {
  const group = new THREE.Group(), add = (g, m, n = '') => { const o = new THREE.Mesh(g, m); o.name = n; group.add(o); };
  add(lathe([[[D.bezelR - 1.5, D.bezelLowZ], [D.bezelR, D.bezelLowZ]], [[D.bezelR, D.bezelLowZ], [D.fluteR, D.fluteZ]], [[D.fluteR, D.fluteZ], [D.faceInR, D.faceInZ]]]), F.ti);
  add(lathe([[[D.flangeTopR, D.flangeTopZ], [D.flangeLowR, D.flangeLowZ]]]), F.flange);
  const dome = (r, z0, z1) => Array.from({ length: 13 }, (_, i) => { const t = 1 - i / 12; return [Math.max(0.001, r * t), z1 - (z1 - z0) * t * t]; });
  add(lathe([dome(D.glassR, D.glassEdgeZ, D.glassTop)]), M.crystal, 'crystal outer');
  add(lathe([dome(D.glassR, D.glassInEdge, D.glassInTop)]), M.crystalInner, 'crystal inner');
  return { group };
}
