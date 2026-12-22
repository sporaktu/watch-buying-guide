// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M, F, look }) {
  const group = new THREE.Group(), ring = new THREE.Group(); group.add(ring);
  ring.add(new THREE.Mesh(lathe([[[D.skirtR, D.skirtZ0], [D.skirtR, D.ribZ0], [D.ribR, D.ribZ0], [D.ribR, D.ribZ1], [D.rimR, D.rimZ]], [[D.rimR, D.rimZ], [D.insertR1, D.rimZ]]], { segs: 120 }), M.polished));
  const ins = F.insert.clone(); ins.color.setHex(look.insert[0][2]);
  ring.add(new THREE.Mesh(lathe([[[D.insertR1, D.insertZ], [D.insertR0, D.insertZ]]], { segs: 120 }), ins));
  const g = new THREE.Mesh(lathe([[[D.glassR, 9], [D.glassR, D.glassTop], [0.001, D.glassTop]]], { segs: 96 }), M.crystal); g.name = 'crystal'; group.add(g);
  return { group, ring };
}
