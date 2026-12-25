// STAND-IN. The brancards, the body, the frame and the crystal as plain boxes, until the real part is built.
import * as THREE from '../../vendor/three.module.js';
const box = (w, h, d, x, y, z, m) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); return g; };
export default (size) => ({
  buildCase({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), w = D.outerX - D.innerX; group.name = 'case';
    for (const s of [1, -1]) group.add(box(w, 2 * D.endY, D.brancardTop, s * (D.innerX + w / 2), 0, D.brancardTop / 2, F.polished));
    for (const s of [1, -1]) group.add(box(2 * D.innerX, D.bodyY - D.openY, D.barTopZ, 0, s * (D.bodyY + D.openY) / 2, D.barTopZ / 2, F.brushed));
    for (const s of [1, -1]) group.add(box(D.innerX - D.openX, 2 * D.openY, D.bezelTop, s * (D.innerX + D.openX) / 2, 0, D.bezelTop / 2, F.satin));
    group.add(box(2 * D.innerX, 2 * D.bodyY, 1.6, 0, 0, 0.8, F.dark));
    return { group };
  },
  buildCrystal({ M, model }) {
    const D = size.of(model), group = new THREE.Group(); group.name = 'crystal';
    const m = box(2 * D.openX, 2 * D.openY, D.glassT, 0, 0, D.glassTop - D.glassT / 2, M.crystal); m.name = 'crystal'; group.add(m);
    return { group };
  },
});
