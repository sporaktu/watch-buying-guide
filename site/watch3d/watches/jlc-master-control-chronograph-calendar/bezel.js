// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelR, D.caseTopZ], [D.bezelR, D.bezelLowZ]], [[D.bezelR, D.bezelLowZ], [D.bezelTopR, D.bezelTopZ]], [[D.bezelTopR, D.bezelTopZ], [D.rehautTopR, 5.4]], [[D.rehautTopR, 5.4], [D.rehautLowR, D.flangeZ1]]], { segs: 160 }), F.polished));
  return { group };
}
