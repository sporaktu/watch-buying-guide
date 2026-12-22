import * as THREE from '../../vendor/three.module.js';
import { D, wholeOutline } from './dims.js';
export async function buildCase({ M, F }) {
  const group = new THREE.Group(), s = new THREE.Shape(wholeOutline().reverse().map(p => new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path().absarc(0, 0, 17, 0, Math.PI * 2, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: D.octFoot, bevelEnabled: false }); group.add(new THREE.Mesh(g, F.resin));
  const buttons = {}, b = D.button, t = b.turn * Math.PI / 180;
  for (const [name, sx, sy] of [['adjust', -1, 1], ['light', 1, 1], ['mode', -1, -1], ['start', 1, -1]]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, 2, 32), M.polished), axis = [sx * Math.cos(t), sy * Math.sin(t)];
    o.position.set(sx * b.x, sy * b.y, b.z); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(axis[0], axis[1], 0)); o.userData.axis = axis; o.name = `button ${name}`;
    group.add(o); buttons[name] = o;
  }
  return { group, buttons };
}
