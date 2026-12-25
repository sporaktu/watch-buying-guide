// STAND-IN: replaced by the builder of the markers.
import * as THREE from '../../vendor/three.module.js';
export default (size) => {
  const { D } = size;
  function buildMarkers({ face, model }) {
    const group = new THREE.Group(); group.name = 'markers'; const f = face(model);
    for (let h = 0; h < 12; h++) {
      if (D.dateY && h === 6) continue;
      const g = f.markers === 'diamond' ? new THREE.CylinderGeometry(D.gemSeat, D.gemSeat, D.markerH, 24).rotateX(Math.PI / 2) : new THREE.BoxGeometry(0.5, D.markerR1 - D.markerR0, D.markerH);
      const m = new THREE.Mesh(g, f.gold.facet), a = h * Math.PI / 6, r = f.markers === 'diamond' ? D.gemR : (D.markerR0 + D.markerR1) / 2;
      m.position.set(r * Math.sin(a), r * Math.cos(a), D.dialZ + D.markerH / 2); m.rotation.z = -a; group.add(m);
    }
    return { group };
  }
  return { buildMarkers };
};
