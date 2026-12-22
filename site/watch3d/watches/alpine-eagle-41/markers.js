// Stand-in. Replaced by the markers' builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildMarkers({ F }) {
  const group = new THREE.Group(); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, D.markR1 - D.markR0, 0.4), F.rhodiumSatin), a = i * Math.PI / 6, r = (D.markR0 + D.markR1) / 2; m.position.set(r * Math.sin(a), r * Math.cos(a), D.appliedTop - 0.2); m.rotation.z = -a; group.add(m); } return { group };
}
