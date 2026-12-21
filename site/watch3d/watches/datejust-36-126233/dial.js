// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildDial({ M, F }) {
  const group = new THREE.Group();
  const s = new THREE.Shape().absarc(0, 0, D.dialR, 0, Math.PI * 2);
  const x0 = D.dateX - D.dateHalfX, x1 = D.dateX + D.dateHalfX, y = D.dateHalfY;
  s.holes.push(new THREE.Path().moveTo(x0, -y).lineTo(x1, -y).lineTo(x1, y).lineTo(x0, y).closePath());
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(s, 96), F.goldSatin);
  plate.position.z = D.dialZ;
  const under = new THREE.Mesh(new THREE.CircleGeometry(D.caseHoleR, 96), M.dark);
  under.position.z = D.dialZ - 2.5;
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.6 }));
  disc.position.set(D.dateX, 0, D.dialZ - D.dateDepth);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.25), F.ink);
  mark.position.set(D.dateX, 0, D.dialZ - D.dateDepth + 0.02);
  const wall = new THREE.Mesh(lathe([[[D.rehautR, D.rehautZ], [D.dialR, D.dialZ]]]), M.rehaut);
  group.add(plate, under, disc, mark, wall);
  return { group };
}
