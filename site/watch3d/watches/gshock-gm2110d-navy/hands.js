// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildHands({ F }) {
  const group = new THREE.Group(), make = (name, len, w, z) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.3), F.marker);
    m.position.set(0, len / 2, z); g.name = name; g.add(m); group.add(g); return g;
  };
  const hour = make('hour', D.hourLen, 2, D.hourZ[0] + 0.15), minute = make('minute', D.minuteLen, 1.5, D.minuteZ[0] + 0.15);
  return { group, tick(date, dt, camera, state) { hour.rotation.z = -state.hour * Math.PI / 180; minute.rotation.z = -state.minute * Math.PI / 180; } };
}
