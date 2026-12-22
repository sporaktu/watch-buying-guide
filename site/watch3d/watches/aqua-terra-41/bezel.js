// Placeholder: a cone and a flat crystal.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ F, M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelBaseR, D.bezelZ0], [D.bezelR, D.bezelEdgeZ]], [[D.bezelR, D.bezelEdgeZ], [D.bezelLipR, D.bezelTop], [D.bezelInnerR, D.bezelTop]], [[D.bezelInnerR, D.bezelTop], [D.bezelInnerR, D.bezelZ0]]]), F.mirror));
  const g = new THREE.Mesh(new THREE.CircleGeometry(D.glassR, 96), M.crystal); g.position.z = D.glassEdgeTop; g.name = 'crystal'; group.add(g);
  return { group };
}
