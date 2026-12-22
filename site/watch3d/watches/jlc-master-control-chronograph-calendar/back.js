// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.backCrystalR, D.backZ], [D.backTextInR, D.backTextInZ]], [[D.backTextInR, D.backTextInZ], [D.backRoundR, D.backTextOutZ], [D.backWallR, D.backWallZ]], [[D.backWallR, D.backWallZ], [D.backWallR, D.caseLowZ + 0.2]]], { segs: 160 }), F.bright));
  return { group };
}
