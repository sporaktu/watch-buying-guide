// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { solveStrap } from './band.js'; import { LOOK } from './finish.js';
export async function buildStrap({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const S = solveStrap(), mat = new THREE.MeshStandardMaterial({ color: LOOK[model.hands].strap.top, roughness: 0.6, side: THREE.DoubleSide });
  const ribbon = (at, s1, width, thick, name) => { const v = [], ix = []; const N = 80; for (let i = 0; i <= N; i++) { const s = s1 * i / N, p = at(s), w = width(s) / 2, t = thick(s) / 2; for (const [x, o] of [[-w, t], [w, t], [w, -t], [-w, -t]]) v.push(x, p.y + p.ny * o, p.z + p.nz * o); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); add(g, mat, name); };
  ribbon(S.loop, S.short.u1, S.short.width, S.short.thick, 'strap short, body'); ribbon(S.long.centre, S.long.s1, S.long.width, S.long.thick, 'strap long, body');
  return { group };
}
