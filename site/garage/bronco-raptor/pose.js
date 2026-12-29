// Puts the truck where its suspension, tires and the ground under it have it: the body in the world, wheels and links in the body's own frame.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { matrix, undo } from '../rigid.js';
import { settle, posed } from './stance.js';
import { standWheels, shoeTires } from './wheels.js';
import { SLOTS } from './parts.js';

const item = (slot, id) => { const s = SLOTS.find(q => q.id === slot), i = s?.items.find(q => q.id === id) || s?.items[0]; return i || {}; }, kept = new Map();
/** The stance for a choice of parts: { suspension, tire, terrain } by id; `scene` is the ground when it is not the floor. */
export function stanceOf({ suspension, tire, terrain } = {}, scene = null) {
  const key = [suspension || 'standard', tire || 'ko2', scene ? terrain : 'flat', scene?.cut || ''].join(); if (kept.has(key)) return kept.get(key);
  const s = posed(settle({ scene, tire: tire || 'ko2', lift: item('suspension', suspension).lift })); s.scene = scene; kept.set(key, s); return s;
}
/** Applies it. `truck` holds the running gear (gear.js); shared, if given, tells the shaders the way back into the truck's frame. */
export function strike(truck, pose, shared = null) {
  const gear = truck.children.find(o => o.userData.gear)?.userData.gear; if (gear) gear.pose({ frame: pose.still, ...pose.parts }); standWheels(truck, pose.wheels);
  truck.matrixAutoUpdate = false; truck.matrix.fromArray(matrix(pose.body)); truck.updateMatrixWorld(true); shoeTires(truck, pose); if (shared) shared.truckBack.value.fromArray(matrix(undo(pose.body))); return pose;
}
export const gearOf = (truck) => truck.children.find(o => o.userData.gear)?.userData.gear;
