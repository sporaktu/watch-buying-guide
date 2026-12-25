// STAND-IN: replaced by the builder of the clasp.
import * as THREE from '../../vendor/three.module.js';
import band from './band.js';
export default (size) => {
  const { BAND, solveBand } = size.part(band);
  function buildClasp({ metals, surface, model }) {
    const { L, claspZ } = solveBand(), group = new THREE.Group(); group.name = 'clasp';
    const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widths.at(-1), 2 * (L.head - 1.4), 2.4), metals.steel[surface(model)]); m.position.set(0, L.seam[0], claspZ - 0.2); group.add(m);
    return { group };
  }
  return { buildClasp };
};
