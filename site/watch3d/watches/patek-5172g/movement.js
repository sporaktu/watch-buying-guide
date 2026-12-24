// The calibre CH 29-535 PS behind the glass: puts its three parts together. Where things lie and how high: movement-data.js; what they are made of:
// movement-finish.js, movement-parts.js.
//   movement-bridges.js  buildBridges   the main plate, every bridge and cock with its stripes, bevels, screws, pins, jewels, engraving and the Seal
//   movement-train.js    buildTrain     balance, spring, pallets, escape wheel, the gilt wheels of the going train, what is seen of the winding
//   chronoworks.js       buildWorks     column wheel, clutch, stopwatch wheel, blocking lever, hammers, minute counter, springs, the pushers' levers
// Each gets { M, F, S, D, frozen, report } and returns { group, tick?(date, dt, camera), follow?(chrono) }, its group in the frame of movement-data.js.
import * as THREE from '../../vendor/three.module.js';
import { makeCalibre } from './movement-finish.js';
import { checkCalibre } from './movement-data.js';
import { shadeMap } from './movement-shade.js';

const PARTS = [['bridges', () => import('./movement-bridges.js'), 'buildBridges'], ['train', () => import('./movement-train.js'), 'buildTrain'], ['works', () => import('./chronoworks.js'), 'buildWorks']];

export async function buildMovement({ M, F, D, frozen, report }) {
  const group = new THREE.Group(), inner = new THREE.Group(), S = makeCalibre(M), built = [];
  inner.name = 'calibre'; inner.rotation.x = Math.PI; inner.position.z = D.movementZ; group.add(inner);
  report.warnings.push(...checkCalibre().map((t) => `movement: ${t}`));
  for (const [name, load, fn] of PARTS) {
    try { const p = await (await load())[fn]({ M, F, S, D, frozen, report }); p.group.name = name; inner.add(p.group); built.push(p); } catch (err) { console.error(err); report.warnings.push(`movement: ${name} left out (${(err && err.message) || err})`); }
  }
  // the shade between the storeys (movement-shade.js), from where every part lies when the stopwatch stands at zero
  const parts = []; inner.updateMatrixWorld(true);
  const home = inner.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  inner.traverse((o) => { for (const q of o.userData.outlines || []) { m.multiplyMatrices(home, o.matrixWorld); const lay = (l) => l.map((p) => { v.set(p[0], p[1], q.h).applyMatrix4(m); return [v.x, v.y]; }); parts.push({ outline: lay(q.outline), holes: q.holes.map(lay), h: q.h }); } delete o.userData.outlines; });
  S.shade.map.value = shadeMap(parts);
  const update = inner.updateMatrixWorld; inner.updateMatrixWorld = function (force) { update.call(this, force); S.shade.frame.value.copy(this.matrixWorld).invert(); };
  // The one lamp that throws shadows stands before the dial, whose underside keeps it off all this: the shade above is the only one there is.
  inner.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return {
    group,
    follow(chrono) { for (const p of built) if (p.follow) p.follow(chrono); },
    tick(date, dt, camera) { for (const p of built) if (p.tick) p.tick(date, dt, camera); },
    dispose() { for (const p of built) if (p.dispose) p.dispose(); S.dispose(); },
  };
}
