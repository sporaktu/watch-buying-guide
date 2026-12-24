// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export function buildBack({ F, D }) {
  const group = new THREE.Group(); group.name = 'back';
  group.add(new THREE.Mesh(lathe([[[D.windowR, D.backGlassZ], [D.backJoint, D.backGlassZ], [D.backJoint, -0.9], [D.windowR, -0.9], [D.windowR, D.backGlassZ]]]), F.goldFlat));
  return { group };
}
