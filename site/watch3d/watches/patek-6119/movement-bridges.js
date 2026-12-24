// Placeholder: the six bridges as flat plates.
import * as THREE from '../../vendor/three.module.js';
import { BRIDGES, outlineOf, H, RIM } from './movement-parts.js';

export function buildBridges({ M }) {
  const group = new THREE.Group();
  for (const k of Object.keys(BRIDGES)) { const g = new THREE.ShapeGeometry(new THREE.Shape(outlineOf(k).map((p) => new THREE.Vector2(p.x, p.y)))); const m = new THREE.Mesh(g, M.brushed); m.position.z = H.bridge; group.add(m); }
  const plate = new THREE.Mesh(new THREE.CircleGeometry(RIM, 96), M.satin); plate.position.z = H.plate; group.add(plate);
  return { group };
}
