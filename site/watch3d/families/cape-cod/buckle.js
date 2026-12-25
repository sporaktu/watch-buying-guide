// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildBuckle({ metals, path, model }) {
  const band = path(model), group = new THREE.Group(); group.name = 'buckle';
  const bar = (a, w) => { const h = band.strap.half1 + 1.4, p = [-h, h].map((v) => new THREE.Vector3(...band.buckle.point(a, v, w))); group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p[0], p[1]), 1, 0.8, 12), metals.polish)); };
  bar(band.strap.barA, 3.2); bar(band.strap.railA, 2.9); return { group };
} });
