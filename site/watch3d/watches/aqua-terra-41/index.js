// The Omega Seamaster Aqua Terra 150M 41 mm, silvery teak dial (220.10.41.21.02.005): what the stage needs to know about
// it, and the build that assembles its parts and drives them.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and clasp), every mark from emblem.js. A part that finds a
//   shared figure wrong uses a local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No
//   part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//   M is the kit's materials, F is finish.js's. Clone before changing any of them. Group names are fixed:
//   case.js     buildCase      'case'      the mid-case with its brushed upright flank, the four twisted lugs with their
//                                          polished facets and end bevels, the flat walls between the lugs at |y| =
//                                          D.wallY, the crown and its tube, and the marks under the lugs. Open
//                                          underneath inside r D.backR and on top inside r D.bezelBaseR.
//   back.js     buildBack      'back'      z <= 0.3 inside D.backR: the polished edge with 16 scallops, the brushed ring
//                                          with its engraving, the sapphire (meshes named 'crystal...') and the dark
//                                          inner wall at D.backWallR up to z = D.plateZ. Nothing of the movement.
//   movement.js buildMovement  'back movement'  calibre 8900 inside D.backWallR, faces toward -Z, from D.plateZ out to
//                                          D.rotorZ. Also returns spin(speed) to push the rotor.
//   bezel.js    buildBezel     'bezel'     everything above D.bezelZ0 outside the dial: the polished bezel, its inner wall,
//                                          the gasket line and the domed sapphire (meshes named 'crystal...').
//   dial.js     buildDial      'dial'      the teak field at D.dialZ, the minute ring at D.ringZ, print, applied markers and
//                                          logo, the date window and its disc, and the rehaut D.ringR -> D.rehautR.
//   hands.js    buildHands     'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each hand is
//                                          turned only by rotation.z = -angle. The seconds hand steps 7 times a second.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. All links of
//                                          both halves and both end links, which reach in to |y| = D.wallY - 0.3 and
//                                          carry a centre bar of their own from s = -pitch + r + gap to the round at
//                                          screw 0. Stops at pin N: the clasp's end pieces hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other: two end pieces, the
//                                          cover with its pushers, the folded blades.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'aqua-terra-41',
  label: '3D model of a steel watch with a horizontally lined silver dial, blackened markers and hands, an orange seconds hand and a steel bracelet. Drag to rotate.',
  hint: 'Drag to rotate. Click the rotor on the back to spin it.',
  caption: 'After the Omega Seamaster Aqua Terra 150M, ref. 220.10.41.21.02.005.',
  // 14 degrees round and 11 up: the kit's own angle looks through the loop at the wrist side of the closed clasp
  views: { hero: { dir: [0.2375, 0.1908, 0.9525], dist: 172, target: [0, 0, -9] } },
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
const GROUP_NAME = { movement: 'back movement' };   // so the flat still, which leaves out the back, leaves it out too
const PUSH = 20;   // radians a second a press gives the rotor

/** ?only=case-dial in the address builds only those parts (for working on one); anything else builds them all. */
function wanted() {
  // the page has tidied its address by now, so this reads the one it was opened with
  const opened = globalThis.performance?.getEntriesByType?.('navigation')[0]?.name || '';
  const only = /[?&]only=([a-z-]+)/.exec(opened);
  const names = only ? only[1].split('-').filter(n => PARTS.some(p => p[0] === n)) : [];
  return names.length ? PARTS.filter(p => names.includes(p[0])) : PARTS;
}

/**
 * What a press on the back lands on: the back's glass, met from outside with nothing in front of it. The stage looks for a
 * press among the pressable parts alone, so with the whole movement in that list a drag begun on the dial went through the
 * dial, pushed the rotor and did not turn the watch. This draws nothing.
 */
function backGlass(covers) {
  const glass = new THREE.Object3D(), inv = new THREE.Matrix4(), local = new THREE.Ray(), at = new THREE.Vector3();
  glass.name = 'back glass, for a press';
  glass.raycast = (caster, hits) => {
    local.copy(caster.ray).applyMatrix4(inv.copy(glass.matrixWorld).invert());
    const t = (D.backGlassZ - local.origin.z) / local.direction.z;
    if (!(local.direction.z > 0) || !(t > 0)) return;            // from the front, or edge on
    local.at(t, at);
    if (Math.hypot(at.x, at.y) > D.backGlassR) return;
    let top = glass;
    while (top.parent) top = top.parent;
    if (top.children.some(o => o.name === 'wrist')) return;      // worn, the back lies on the arm
    const point = at.applyMatrix4(glass.matrixWorld).clone(), distance = point.distanceTo(caster.ray.origin);
    if (caster.intersectObjects(covers, true).some(h => h.distance < distance)) return;   // the bracelet or the clasp is in the way
    hits.push({ distance, point, object: glass });
  };
  return glass;
}

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);
  // The band's builder knows only the kit's names, so the polished steel of its sides is swapped here for F's.
  const steel = { bracelet: { ...M, sideAO: F.sideAO, centreAO: F.centreAO } };

  const built = {};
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

  let way = 1;
  const push = () => { if (!frozen && built.movement?.spin) { built.movement.spin(PUSH * way); way = -way; } };
  const press = [];
  if (built.movement) {
    const glass = backGlass(['bracelet', 'clasp'].filter(n => built[n]).map(n => built[n].group));
    group.add(glass); press.push({ object: glass, down: push });
  }

  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, frozen ? 0 : dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
