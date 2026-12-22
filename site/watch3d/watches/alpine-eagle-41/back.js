// Stand-in. Replaced by the back's builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildBack({ F }) {
  const group = new THREE.Group(), v = (r, z) => new THREE.Vector2(r, z), l = new THREE.LatheGeometry([v(16, 0.3), v(D.backR, 0), v(D.backR, D.backRimZ + 0.3), v(D.backFlatR, D.backRimZ), v(D.backGlassR, D.backRimZ), v(D.backGlassR - 0.4, D.backZ), v(D.backGlassR - 0.7, 0.3)], 120); l.rotateX(Math.PI / 2);
  const m = F.polished.clone(); m.side = THREE.DoubleSide; group.add(new THREE.Mesh(l, m)); return { group };
}
