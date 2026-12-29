// The whole truck, put together from its parts. x back, y up, z to the driver's side; the front hub is the middle of it all.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { buildBody } from './body.js';
import { buildBlocks } from './blocks.js';

export function buildTruck(M, options = {}) {
  const G = new THREE.Group(); G.name = 'truck';
  const note = options.note || (() => {});
  for (const [name, make] of [['body', buildBody], ['blocks', buildBlocks]]) { try { G.add(make(M, options)); } catch (e) { note(`${name} failed: ${e.stack || e}`); } }
  return G;
}
