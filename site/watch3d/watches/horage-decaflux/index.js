// The Horage DecaFlux PR, Sunray Blue: what the stage needs to know about it, and the build that assembles its parts.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every shared size comes from dims.js (band.js for the bracelet and the clasp), lettering from letters.js, the block marks
//   from emblem.js, steel from M (the kit's, unchanged) and F (finish.js). A part that finds a shared figure wrong uses a local
//   constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//   Clone a material before changing it. Group names are fixed:
//   case.js     buildCase      'case'      z 0 to D.caseTop: the mid-case, its brushed flank carried on into the four lugs in one
//                                          sweep (M.brushed), the polished lug tops between lugOut and lugTop, the round
//                                          polished lug ends, the walls between the lugs, the underside (polished, as on p-back-DFP021.jpg); the crown with
//                                          its twelve teeth and tube, and the H on its satin face. Open inside r 17 above
//                                          z = 4.4, and inside D.backBevelR below z = 0.6.
//   bezel.js    buildBezel     'bezel'     everything above D.caseTop outside the dial: the thin polished band, the domed bezel with
//                                          its circular brushing, the blue ring (F.gasket), the crystal (F.crystal, F.crystalInner,
//                                          F.chamfer; meshes named 'crystal...'), and the polished rehaut from D.dialZ up.
//   dial.js     buildDial      'dial'      the sunray field at D.dialZ out to D.rehautR, all its print, the twelve applied markers.
//   hands.js    buildHands     'hands'     one child per hand ('hour', 'minute', 'seconds') plus 'cannon'; each hand turns only by
//                                          rotation.z = -angle. The seconds hand makes 7 steps a second.
//   back.js     buildBack      'back'      z <= 0.6 inside D.backR: the polished edge, the brushed ring with its engraving, the
//                                          sapphire (meshes named 'crystal...') and the dark inner wall at D.backWallR.
//   movement.js buildMovement  'back movement'  calibre K3 inside D.backWallR, faces toward -Z, from D.plateZ out to D.rotorZ.
//                                          Also returns spin(speed), which pushes the rotor.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. All links of both halves
//                                          and both end links, which reach in to |y| = 16.9 under the bezel. Polished tops on the outer
//                                          rows (M.linkTop here), the rest brushed. Stops at pin N: the clasp's ends hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other: the brushed cover with its H and
//                                          two push buttons, the two-rail blade and the inner blade with HORAGE, their hinge.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'horage-decaflux',
  label: '3D model of a steel watch with a deep blue sunray dial, a light blue seconds hand shaped like a lightning bolt, a steel bracelet and a glass back over the movement. Drag to turn.',
  hint: 'Drag to turn. On the back, press the rotor to spin it.',
  caption: 'After the Horage DecaFlux PR, Sunray Blue.',
  views: {   // the bracelet is as long as it is sold, so the kit's own distances cut it off
    hero: { dir: [0.38, 0.41, 0.83], dist: 187, target: [0, 7, -12] },
    back: { dir: [0.6, 0.1, -0.79], dist: 220, target: [-7.5, -1.5, -14] },
    side: { dir: [1, 0.06, 0.03], dist: 206, target: [0, 0, -25] },
    clasp: { dir: [0.12, -0.16, -1], dist: 197, target: [2, 1, -30] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 182, target: [0, -6, -23] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const GROUP_NAME = { movement: 'back movement' };   // the flat still leaves out the back, and this with it
const PUSH = 18;                                    // radians a second one press gives the rotor

/** ?only=case-dial in the address builds only those parts, for working on one; anything else builds them all. */
function wanted() {
  const opened = globalThis.performance?.getEntriesByType?.('navigation')[0]?.name || '';   // the page has tidied its address by now
  const only = /[?&]only=([a-z-]+)/.exec(opened), names = only ? only[1].split('-') : [];
  return PARTS.some(p => names.includes(p[0])) ? PARTS.filter(p => names.includes(p[0])) : PARTS;
}

/** Something to press that draws nothing: the back's glass, met from outside with none of `covers` in front of it, and only
 *  while the watch is off the wrist. The movement itself is not in the press list, or a drag on the dial would find it. */
function backGlass(covers) {
  const glass = new THREE.Object3D(), inv = new THREE.Matrix4(), ray = new THREE.Ray(), at = new THREE.Vector3();
  glass.name = 'back glass, for a press';
  glass.raycast = (caster, hits) => {
    ray.copy(caster.ray).applyMatrix4(inv.copy(glass.matrixWorld).invert());
    const t = (D.backGlassZ - ray.origin.z) / ray.direction.z;
    if (!(ray.direction.z > 0) || !(t > 0)) return;
    ray.at(t, at);
    if (Math.hypot(at.x, at.y) > D.backGlassR) return;
    let top = glass;
    while (top.parent) top = top.parent;
    if (top.children.some(o => o.name === 'wrist')) return;
    const point = at.applyMatrix4(glass.matrixWorld).clone(), distance = point.distanceTo(caster.ray.origin);
    if (!caster.intersectObjects(covers, true).some(h => h.distance < distance)) hits.push({ distance, point, object: glass });
  };
  return glass;
}

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) }, F = makeFinish(M, renderer), built = {};
  const steel = { bracelet: { ...M, linkTop: F.linkTop } };   // the bracelet is also built in node, with no F
  for (const [name, load, fn] of wanted()) {
    try {
      const part = await (await load())[fn]({ M: steel[name] || M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const press = [];
  if (built.movement?.spin) {
    const glass = backGlass(['bracelet', 'clasp'].filter(n => built[n]).map(n => built[n].group));
    let way = 1;
    group.add(glass);
    press.push({ object: glass, down: () => { if (!frozen) { built.movement.spin(PUSH * way); way = -way; } } });
  }
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, frozen ? 0 : dt, camera); };
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
