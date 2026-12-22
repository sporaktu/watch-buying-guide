// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
export function buildStrap({ F, S }) {
  const group = new THREE.Group(); group.name = 'strap';
  const m = new THREE.MeshStandardMaterial({ color: F.COL.leather, roughness: 0.6 });
  const run = (line, len) => { for (let s = 0; s < len; s += 2) { const q = line(s + 1), f = S.faces(s), b = new THREE.Mesh(new THREE.BoxGeometry(S.width(s), 2.1, f.top + f.under), m); b.position.set(0, ...q.P); b.rotation.x = Math.atan2(q.T[1], q.T[0]); group.add(b); } };
  run(S.shortLine, S.uP); run(S.longLine, S.o.long);
  return { group };
}
