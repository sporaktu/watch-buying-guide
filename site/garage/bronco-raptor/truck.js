// The whole truck, put together from its parts. x back, y up, z to the driver's side; the front hub is the middle of it all.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { buildBody } from './body.js';
import { buildWheels } from './wheels.js';
import { buildFront } from './front.js';
import { buildSide } from './side.js';
import { buildRear } from './rear.js';
import { buildUnder } from './under.js';
import { buildCabin } from './cabin.js';
import { buildGear } from './gear.js';
import { strike, gearOf } from './pose.js';

export function buildTruck(M, options = {}) {
  const G = new THREE.Group(); G.name = 'truck';
  const note = options.note || (() => {});
  for (const [name, make] of [['body', buildBody], ['wheels', buildWheels], ['front', buildFront], ['side', buildSide], ['rear', buildRear], ['under', buildUnder], ['gear', buildGear], ['cabin', buildCabin]]) { try { G.add(make(M, options)); } catch (e) { note(`${name} failed: ${e.stack || e}`); } }
  G.userData.strike = (pose, shared) => strike(G, pose, shared); G.userData.gear = gearOf(G); return G;
}
