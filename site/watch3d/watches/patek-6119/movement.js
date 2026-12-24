// The calibre 30-255 PS as it sits in the case: bridges and plate (movement-bridges.js) and what is set in and under them
// (movement-train.js), both built in the movement's own axes and turned over here once.
import * as THREE from '../../vendor/three.module.js';
import { checkMovement } from './movement-parts.js';
import { buildBridges } from './movement-bridges.js';
import { buildTrain } from './movement-train.js';

export async function buildMovement({ M, D, frozen, report }) {
  const group = new THREE.Group(); group.name = 'movement';
  group.rotation.y = Math.PI; group.position.z = D.moveBottom;
  report.warnings.push(...checkMovement().map((f) => `movement: ${f}`));
  const halves = [];
  for (const [name, make] of [['bridges', buildBridges], ['train', buildTrain]]) {
    try { const half = await make({ M, D, frozen, report }); half.group.name = `movement ${name}`; group.add(half.group); halves.push(half); }
    catch (err) { report.warnings.push(`movement ${name}: left out (${err && err.message ? err.message : err})`); }
  }
  return {
    group,
    tick(date, dt, camera) { for (const h of halves) if (h.tick) h.tick(date, dt, camera); },
    dispose() { for (const h of halves) if (h.dispose) h.dispose(); },
  };
}
