import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder: a plain ring of the part's size.
export async function buildBezel({ M }) {
  const group = new THREE.Group();
  const d = D;
  group.add(new THREE.Mesh(lathe([[[d.bezelInnerR, d.bezelZ0], [d.bezelR, d.bezelZ0], [d.bezelR, d.bezelEdgeZ], [d.bezelPeakR, d.bezelPeakZ], [d.bezelInnerR, d.bezelInnerZ], [d.bezelInnerR, d.bezelZ0]]]), M.brushed));
  return { group };
}
