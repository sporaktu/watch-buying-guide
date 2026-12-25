// The Heure H's closed case back: a square plate with eased edges under the body. No picture of it was found, so nothing is written on it.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { square, wall, face } from './shape.js';

const INSET = 1.1, CORNER = 1.6, EASE = 0.35;    // [E]

export default (size) => {
  const { D } = size, x = D.bodyX - INSET, y = Math.min(x, D.barY - 0.6), line = (g) => square(x - g, y - g, CORNER - g);
  async function buildBack({ trims }) {
    const group = new THREE.Group(), T = trims.steel; group.name = 'back';
    const add = (name, g, material) => { const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };
    const round = Array.from({ length: 5 }, (_, i) => { const a = (i / 4) * (Math.PI / 2); return { line: line(EASE * (1 - Math.sin(a))), z: D.backZ + EASE * (1 - Math.cos(a)) }; });
    add('case back', merge([wall([...round, { line: line(0), z: 0.05 }]), face(line(EASE), D.backZ, { down: true })]), T.front);
    return { group };
  }
  return { buildBack };
};
