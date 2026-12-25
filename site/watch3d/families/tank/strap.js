// STAND-IN for the strap.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
export default (size) => ({
  buildStrap({ model }) {
    const S = size.strap(model), group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6, side: THREE.DoubleSide }); group.name = 'strap';
    const piece = (line, width, len) => { for (const k of ['top', 'under']) group.add(new THREE.Mesh(gridGeo(121, 5, (i, j, t) => {
      const s = len * i / 120, q = line(s), f = S.faces(s), h = k === 'top' ? f.top : -f.under; t[0] = (j / 2 - 1) * width(s); t[1] = q.P[0] + q.N[0] * h; t[2] = q.P[1] + q.N[1] * h; }, (i, j) => [i / 120, j / 4]), mat)); };
    piece(S.shortLine, (s) => S.width(s) / 2, S.uP); piece(S.longLine, S.longHalf, S.o.long);
    return { group };
  },
});
