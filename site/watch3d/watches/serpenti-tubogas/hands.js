// The hands of the Serpenti Tubogas: two broad pointed blades with a crisp bevel, each on its own disc, and a small domed steel pin.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, lathe, arc, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const RAD = Math.PI / 180;
// NOT IN DIMS: the minute hand is 7.4 long (102123: 7.35, 101817: 7.45, from the pin to the tip), the hour hand 5.1; dims.js has 7.75 and 5.15.
// Outline of a half: [across, along]. The shoulder stands three quarters (hour) and six sevenths (minute) of the way out.  [R]
const HOUR = { half: [[0.3, 0.6], [0.33, 1.0], [0.66, 3.74]], tip: 5.1, disc: 1.12, hole: 0.5, z: D.hands.z - 0.4, tall: 0.2 };
const MINUTE = { half: [[0.27, 0.4], [0.29, 0.95], [0.52, 6.35]], tip: 7.4, disc: 0.82, hole: 0.27, z: D.hands.z + 0.3, tall: 0.2 };
const BEVEL = 0.05;

/** A flat disc with a hole and a rounded upper edge, from z0 to z1. */
const disc = (r, hole, z0, z1) => { const e = 0.06; return lathe([[[hole, z0], [r, z0]], [[r, z0], [r, z1 - e]], arc(r - e, z1 - e, e, 0, Math.PI / 2, 6), [[r - e, z1], [hole, z1]], [[hole, z1], [hole, z0]]], { segs: 96 }); };
function handGeo({ half, tip, disc: r, hole, z, tall }) {
  const right = half.map(([x, y]) => [x, y]), left = half.map(([x, y]) => [-x, y]).reverse();
  const blade = bevelPlate([...right, [0, tip], ...left], z, z + tall - 0.03, BEVEL, { under: true });
  blade.computeVertexNormals();
  const plate = disc(r, hole, z - 0.02, z + tall).toNonIndexed();
  for (const g of [blade, plate]) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  return merge([blade, plate]);
}

function buildHands({ model, trim }) {
  const group = new THREE.Group(); group.name = 'hands'; const metal = trim(model).edge;
  const add = (geo, material, name) => { const m = new THREE.Mesh(geo, material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const hour = add(handGeo(HOUR), metal, 'hour hand'), minute = add(handGeo(MINUTE), metal, 'minute hand');
  // the tube both turn on, from inside the dial to inside the minute hand's disc; then the pin through its hole
  const top = MINUTE.z + MINUTE.tall, boss = new THREE.Group(); boss.name = 'boss'; group.add(boss);
  const tube = new THREE.Mesh(lathe([[[0.55, D.dialZ - 0.05], [0.55, MINUTE.z + 0.05]]], { segs: 48 }), metal); tube.name = 'hand tube';
  const domed = new THREE.MeshPhysicalMaterial({ color: 0xd4d6d9, metalness: 1, roughness: 0.32 }), R = 0.45, a = Math.asin(0.25 / R), pin = new THREE.Mesh(lathe([[[0.25, MINUTE.z - 0.02], [0.25, top + 0.03]], arc(0, top + 0.03 - R * Math.cos(a), R, Math.PI / 2 - a, Math.PI / 2, 10)], { segs: 48 }), domed); pin.name = 'centre pin';
  for (const m of [tube, pin]) { m.castShadow = m.receiveShadow = true; boss.add(m); }
  // quartz: no seconds hand; the minute hand creeps with the seconds
  const tick = (date) => { const m = date.getMinutes() + date.getSeconds() / 60, h = date.getHours() % 12 + m / 60; hour.rotation.z = -h * 30 * RAD; minute.rotation.z = -m * 6 * RAD; };
  return { group, tick, dispose() { domed.dispose(); } };
}
export default { buildHands };
