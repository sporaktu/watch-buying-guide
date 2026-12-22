// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCrystal({ F, M }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CircleGeometry(D.glassR, 96).translate(0, 0, D.glassTop), M.crystal); m.name = 'crystal'; group.add(m);
  return { group };
}
