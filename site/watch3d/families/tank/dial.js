// STAND-IN for the dial.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildDial({ face, model }) {
    const D = size.of(model), f = face(model), group = new THREE.Group(); group.name = 'dial';
    const box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set(x, y, z); group.add(m); };
    box(2 * D.innerX, 2 * D.bezelY, D.dialT, 0, 0, D.dialTop - D.dialT / 2, f.ground);
    for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) box(x ? 2 : 0.8, x ? 0.8 : 2, 0.04, x * 7, y * 8, D.dialTop + 0.02, f.ink);
    return { group };
  },
});
