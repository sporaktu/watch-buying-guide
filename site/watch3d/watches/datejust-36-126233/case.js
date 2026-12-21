// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.caseHoleR, 0], [D.caseR, 0], [D.caseR, D.caseTop], [D.caseHoleR, D.caseTop], [D.caseHoleR, 0]]]), M.polished));
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(D.lugTipX - 10, D.lugTipY - 12, 2.6), M.polished);
    lug.position.set(x * (D.lugTipX + 10) / 2, y * (D.lugTipY + 12) / 2, 1.6);
    group.add(lug);
  }
  const glass = new THREE.Mesh(lathe([[[0, D.glassUnder], [D.glassR, D.glassUnder], [D.glassR, D.glassTop], [0, D.glassTop]]]), M.crystal);
  glass.name = 'crystal'; glass.renderOrder = 4;
  group.add(glass);
  return { group };
}
