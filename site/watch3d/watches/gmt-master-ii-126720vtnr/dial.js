// Placeholder for dial.js — replaced by Dial Builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildDial({ M }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const disc = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 64), M.ink);
  disc.position.z = D.dialZ;
  disc.name = 'dialPlate';
  group.add(disc);
  return { group };
}
