// The screwed back: the engraved steel ring and its sapphire (ring.js) with the movement (movement.js) behind the glass.
// Both are drawn as you look at them, facing +Z with 12 up and the crown on the left, and turned half a turn about the
// watch's long axis here, so no lettering is ever drawn backwards.
import * as THREE from '../../vendor/three.module.js';
import { buildMovement } from './movement.js';
import { buildRing } from './ring.js';

export async function buildBack({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group(), ring = buildRing({ M, F, report });
  const mv = await buildMovement({ M, F, renderer, frozen, report });
  group.add(ring.group, mv.group);
  group.rotation.y = Math.PI;
  return {
    group,
    tick: (date, dt, camera) => mv.tick(date, dt, camera, group),
    dispose() { ring.dispose(); if (mv.dispose) mv.dispose(); },
  };
}
