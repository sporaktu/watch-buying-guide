// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.openR, D.ringZ], [20.3, D.ringZ], [20, D.faceZ], [D.openR, D.faceZ]]], { segs: 8 }), F.face));
  return { group };
}
