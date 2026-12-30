// The running gear: everything that moves when a wheel does, as one set of links (rig.js says how each moves). The truck keeps one gear; a kit's
// parts hang on the same links.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { Gear, Links } from '../links.js';
import { twoCuts } from '../cuts.js';
import { STILL } from '../rigid.js';
import { detail } from '../detail.js';
import { movesOf } from './rig.js';
import { looksIn } from './room.js';
import { frontArms, frontShock } from './gear-front.js';
import { rearAxle, rearLinks, rearShock, rearShaft } from './gear-rear.js';

const SIDED = ['f-lower', 'f-upper', 'f-knuckle', 'f-tie', 'f-shaft', 'f-shockLow', 'f-shockTop', 'f-bar', 'f-link', 'r-lower', 'r-upper', 'r-shockLow', 'r-shockTop', 'r-stop'];
export const LINKS = ['frame', ...SIDED.flatMap(n => [n + '+', n + '-']), 'r-axle', 'r-track', 'r-shaft', 'r-stub'];
export const makeGear = () => { const g = new Gear(LINKS); g.pose({ frame: STILL, ...movesOf().parts }); return g; };
/** The ends of the truck, as balls: what lies there is drawn in full only while the eye is near. */
const low = (p, x) => p.y - 80 < 0.5 * Math.hypot(p.x - x, p.z) && !looksIn(p);      // from higher up the body hides them, and from before or behind the bumpers do
export const ENDS = { front: { mid: [0, 80, 0], r: 1050, shows: (p) => low(p, 0) && !(p.x < -700 && Math.abs(p.z) < 900 && p.y > 250) }, rear: { mid: [2850, 80, 0], r: 1050, shows: (p) => low(p, 2850) && !(p.x > 3700 && Math.abs(p.z) < 900 && p.y > 600) } };
/** One set of moving parts, in two cuts. */
export const linked = (M, gear, name, end, ...make) => twoCuts(name, (G, tail) => { const L = new Links(M, gear, name, tail ? (detail.k < 0.2 ? 28 : 18) : 0); for (const f of make) f(L); L.into(G, tail); }, { k: detail.k < 0.5 ? 0.25 : 0.36, near: 0.62, ...ENDS[end] });
/** What a kit may change is in groups of its own: the shocks with their springs, front and rear. */
export function buildGear(M, { gear = makeGear() } = {}) {
  const G = new THREE.Group(); G.name = 'gear'; G.userData.gear = gear;
  G.add(linked(M, gear, 'gear-front', 'front', frontArms), linked(M, gear, 'gear-rear', 'rear', rearAxle, rearLinks, rearShaft), linked(M, gear, 'shocks-front', 'front', (L) => frontShock(L)), linked(M, gear, 'shocks-rear', 'rear', (L) => rearShock(L))); return G;
}
