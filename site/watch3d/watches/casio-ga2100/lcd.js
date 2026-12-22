import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL } from './finish.js';
export async function buildLcd() {
  const group = new THREE.Group(), g = new THREE.ShapeGeometry(new THREE.Shape(D.lcd.map(p => new THREE.Vector2(...p)).reverse())); g.translate(0, 0, D.lcdZ);
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL.lcd, roughness: 0.4 })));
  return { group, pieces: [] };
}
