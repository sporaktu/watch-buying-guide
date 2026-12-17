// Placeholder for bezel.js — replaced by Bezel & Crystal Builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const ring = new THREE.Mesh(
    lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelTop], [D.bezelInnerR, D.bezelTop]]]),
    M.polished,
  );
  ring.name = 'bezelRing';
  const glass = new THREE.Mesh(
    lathe([[[0, D.glassTop], [D.glassR, D.glassTop]]]),
    M.crystal,
  );
  glass.name = 'crystalPlaceholder';
  group.add(ring, glass);
  return { group, press: [] };
}
