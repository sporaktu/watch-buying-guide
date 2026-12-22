// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildMarkers({ F }) {
  const group = new THREE.Group();
  for (let h = 1; h < 12; h++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, h % 3 ? 3 : 1.3, D.marker.h), F.rhodium), a = h * Math.PI / 6, r = h % 3 ? 12.3 : 12.8; m.position.set(r * Math.sin(a), r * Math.cos(a), D.dialZ + D.marker.h / 2); m.rotation.z = -a; group.add(m); }
  return { group };
}
