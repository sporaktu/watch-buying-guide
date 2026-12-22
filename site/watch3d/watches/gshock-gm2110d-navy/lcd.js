// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL } from './finish.js';

export async function buildLcd() {
  const group = new THREE.Group(), s = new THREE.Shape(D.lcd.map(p => new THREE.Vector2(...p)));
  const g = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: COL.lcd, roughness: 0.7 }));
  g.position.z = D.fieldZ + 0.02;
  group.add(g);
  return { group };
}
