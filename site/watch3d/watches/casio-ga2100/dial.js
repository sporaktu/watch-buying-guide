import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildDial({ F }) {
  const group = new THREE.Group();
  const s = new THREE.Shape().absarc(0, 0, D.dialR, 0, Math.PI * 2); s.holes.push(new THREE.Path(D.lcd.map(p => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(s, 48); g.translate(0, 0, D.dialZ); group.add(new THREE.Mesh(g, F.dial));
  group.add(new THREE.Mesh(lathe([[[D.ringR, D.ringTopZ], [D.ringStepR, D.ringStepZ], [D.ringFootR, D.troughZ], [D.dialR, D.troughZ]]]), F.ring));
  return { group };
}
