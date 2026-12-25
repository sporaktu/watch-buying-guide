// STAND-IN: replaced by the builder of the dial.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export default (size) => {
  const { D } = size;
  function buildDial({ face, model, metals }) {
    const group = new THREE.Group(); group.name = 'dial'; const f = face(model);
    const m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 96), new THREE.MeshStandardMaterial({ color: new THREE.Color(...f.foot.map((v) => v / 255)).convertSRGBToLinear(), roughness: 0.6 }));
    m.position.z = D.dialZ; m.name = 'dial plate'; group.add(m);
    const r = new THREE.Mesh(lathe([[[D.rehautTopR, D.rehautTopZ], [D.dialR, D.dialZ]]]), metals.steel.satin); r.name = 'rehaut'; group.add(r);
    return { group };
  }
  return { buildDial };
};
