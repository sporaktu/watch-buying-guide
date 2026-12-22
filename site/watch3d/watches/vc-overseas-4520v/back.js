// TEMPORARY ring to look at the movement; the back's own builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { buildMovement } from './movement.js';

export async function buildBack({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[15.05, 1.3], [15.05, -0.2]], [[18.6, -0.2], [18.6, 1.3]], [[18.6, 1.3], [15.05, 1.3]]], { segs: 240 }), M.brushed));
  const mv = await buildMovement({ M, F, renderer, frozen, report });
  group.add(mv.group);
  group.rotation.y = Math.PI;
  // only for close cameras straight behind: the bracelet's far side would stand in front; one a hair off axis drops the rotor
  const look = cam => {
    if (!cam || !group.parent) return;
    const c = cam.position, near = c.z < -10 && c.length() < 75 && Math.abs(c.x) < 9;
    for (const o of group.parent.children) if (o.name === 'bracelet' || o.name === 'clasp') o.visible = !near;
    for (const n of ['rotor', "the rotor's shadow"]) mv.group.getObjectByName(n).visible = !(near && Math.abs(c.x) > 0.2);
  };
  return { group, tick: (d, dt, cam) => { mv.tick(d, dt, cam, group); look(cam); }, dispose: mv.dispose };
}
