// PLACEHOLDER: the plate, plain, with its window.
import * as THREE from '../../vendor/three.module.js';
import { D, LINE, round4, windowLine } from './dims.js';
import { roundPoly } from '../../kit/geo.js';
export async function buildDial({ look }) {
  const group = new THREE.Group(), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), shape = new THREE.Shape(v(round4(LINE.glass)));
  shape.holes.push(new THREE.Path(v(roundPoly(windowLine(), 0.3, 5)).reverse()));
  const g = new THREE.ShapeGeometry(shape); g.translate(0, 0, D.plateZ);
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: look.plate.ground, roughness: 0.5 })));
  return { group };
}
