// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { BAND, checkBracelet } from './band.js';
export function buildClasp({ F }) {
  const group = new THREE.Group(), l = checkBracelet().solved.links.at(-1), m = new THREE.Mesh(new THREE.BoxGeometry(BAND.width, l.len - 0.2, 2.7), F.metals.titanium.satin);
  m.position.set(0, l.at[0], l.at[1]); group.add(m);
  return { group };
}
