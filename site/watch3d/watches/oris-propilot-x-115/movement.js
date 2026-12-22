// Calibre 115 as real parts: joins its two halves. The dial side is movement-front.js, the bridge side movement-back.js.
import * as THREE from '../../vendor/three.module.js';
import { buildFront } from './movement-front.js';
import { buildRear } from './movement-back.js';

export async function buildMovement(ctx) {
  const group = new THREE.Group(), halves = [await buildFront(ctx), await buildRear(ctx)];
  group.add(...halves.map(h => h.group));
  return {
    group, press: halves.flatMap(h => h.press || []),
    tick(date, dt, camera) { for (const h of halves) if (h.tick) h.tick(date, dt, camera); },
    dispose() { for (const h of halves) if (h.dispose) h.dispose(); },
  };
}
