// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildDial({ M, F, look }) {
  const group = new THREE.Group(), m = F.dial.clone(); m.color.setHex(look.dialLit);
  group.add(new THREE.Mesh(lathe([[[D.dialR, D.dialZ], [0.001, D.dialZ]]], { segs: 120 }), m));
  const c = F.chapter.clone(); c.color.setHex(look.chapter);
  group.add(new THREE.Mesh(lathe([[[D.chapterR + 0.4, D.seatZ], [D.chapterR, D.chapterZ1]], [[D.chapterR, D.chapterZ1], [D.dialR, D.chapterZ0]]], { segs: 120 }), c));
  for (let k = 1; k < 12; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(D.plotOuter, D.plotOuter, 0.5, 32), F.lume); p.rotation.x = Math.PI / 2; p.position.set(D.plotR * Math.sin(k * Math.PI / 6), D.plotR * Math.cos(k * Math.PI / 6), D.dialZ + 0.25); if (k !== 3) group.add(p); }
  return { group };
}
