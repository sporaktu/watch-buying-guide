// PLACEHOLDER: a plain shape of the right size, so that the watch loads. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildBezel({ S }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TorusGeometry((D.bezelR + D.glassR) / 2, 0.6, 24, 96).translate(0, 0, D.bezelTopZ - 0.6), S.zaratsu));
  return { group };
}
