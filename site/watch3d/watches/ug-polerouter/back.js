// The case back: a polished steel ring round a flat sapphire, facing -Z.
//
// NOT CONFIRMED: no picture shows this ring whole. The maker's page says only "screwed steel ring with sapphire", and the frames of
// its movement film (another calibre in the same kind of case) show parts of a broad, smooth, pale ring that slopes down to a bright
// lip beside the glass. So it is built as that and no more: no key notches and no lettering. Every height here is an estimate.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { round, turned } from './bezel.js';

const LIP_R = 15.5;               // [E] the flat lip runs from the glass out to here...
const EDGE_Z = -0.4;              // [E] ...and the broad slope from there out to the ring's upright edge
const BORE = D.backGlassR + 0.07; // the gasket's width beside the glass
const ROOM_R = D.moveR + 0.1;     // the ring is hollow above this for the movement...
const ROOM_Z = D.moveZ0 - 0.05;   // ...down to here
const TUCK = 0.2;                 // how far it runs up into the case
const GLASS_Z = D.backZ + 0.06;   // the glass's outer face, a little sunk

export function buildBack({ M, F, report = {} }) {
  const group = new THREE.Group();
  group.name = 'back';
  const add = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.castShadow = m.receiveShadow = !order; group.add(m); return m; };
  const slope = 180 - Math.atan2(EDGE_Z - D.backZ, D.backRingR - LIP_R) * 180 / Math.PI;
  const ring = add(turned([
    // inside, from the case down to the movement's room and through to the glass: in shadow
    [ROOM_R, TUCK, -90, 0.1], [ROOM_R, ROOM_Z, -90, 0.1], [ROOM_R, ROOM_Z, 0, 0.1], [BORE, ROOM_Z, 0, 0.1], [BORE, ROOM_Z, -90, 0.25], [BORE, D.backZ + 0.12, -90, 0.35],
    ...round([BORE, D.backZ], -90, -135, 0.02, 1, 0.8).slice(0, 1), [BORE, D.backZ + 0.1, -135, 1], [BORE + 0.1, D.backZ, -135, 1],
    [BORE + 0.1, D.backZ, -180, 1], [LIP_R - 0.05, D.backZ, -180, 1],
    ...round([LIP_R, D.backZ], 180, slope, 0.12, 4, 1), ...round([D.backRingR, EDGE_Z], slope, 90, 0.18, 6, 1),
    [D.backRingR, -0.12, 90, 0.55], [D.backRingR, 0, 90, 0.2], [D.backRingR, TUCK, 90, 0.15],
  ].map(([r, z, a, g]) => [r, z, a, g]), 256), F.backAO, 'back ring');
  // Black: the gasket's line round the glass, and a sheet over the slit round the movement so that no light comes through it.
  add(turned([[D.backGlassR - 0.02, D.backZ + 0.12, 180], [BORE + 0.02, D.backZ + 0.12, 180]], 160), M.gasket, 'back gasket');
  add(turned([[D.moveR - 1, D.moveZ1 + 0.1, 180], [ROOM_R + 0.05, D.moveZ1 + 0.1, 180], [ROOM_R + 0.05, D.moveZ1 + 0.1, -90], [ROOM_R + 0.05, TUCK - 0.05, -90]].map((p, i, l) => l[i]), 96), M.dark, 'dark behind the movement');

  // The sapphire: both faces, each seen from behind the watch. The inner one is drawn from inside the glass, as the front's is.
  const R = D.backGlassR, inner = turned([[R, D.backGlassZ, 0], [R / 2, D.backGlassZ, 0], [0, D.backGlassZ, 0]], 96);
  const outer = turned([[0, GLASS_Z, 180], [R / 2, GLASS_Z, 180], ...round([R, GLASS_Z], 180, 90, 0.05, 3), [R, D.backGlassZ, 90]], 128);
  add(inner, F.glassInner, 'crystal back, inner face', 19);
  add(outer, F.glass, 'crystal back', 20);

  const { min, max } = new THREE.Box3().setFromObject(group);
  report.back = { deepest: +min.z.toFixed(3), across: +(2 * new THREE.Box3().setFromObject(ring).max.x).toFixed(3) };
  if (Math.abs(min.z - D.backZ) > 0.01 || Math.abs(max.x - D.backRingR) > 0.01) (report.warnings ||= []).push('back: it is not the size of dims.js');
  return { group };
}
