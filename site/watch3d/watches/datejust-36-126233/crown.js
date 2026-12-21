// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCrown({ F }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(lathe([[[0, D.crownX0], [D.crownR, D.crownX0], [D.crownR, D.crownX1], [0, D.crownDomeX]]]), F.gold);
  m.rotation.y = Math.PI / 2;
  m.position.z = D.crownZ;
  group.add(m);
  return { group };
}
