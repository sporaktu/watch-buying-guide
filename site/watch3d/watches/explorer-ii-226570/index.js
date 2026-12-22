// The Rolex Explorer II with the white dial (226570): what the stage needs to know about it, and the build that assembles
// its parts and drives them. Nothing is pressed or turned by the reader: the 24-hour bezel is fixed and the crown is
// screwed down. What moves are the four hands and the date, all from the local time hands.js and dial.js are given.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//   M is the kit's materials, F is finish.js's. Clone before changing any of them. Group names are fixed:
//   case.js     buildCase      'case'      mid-case, four lugs, crown guards, crown and its tube, all below D.caseTop. Between
//                                          the lugs it ends in a flat wall at |y| = D.wallY. Open underneath inside D.backR.
//   back.js     buildBack      'back'      z <= 0 inside D.backRingR, down to D.backZ, overlapping the mid-case by 0.2.
//   bezel.js    buildBezel     'bezel'     fixed ring from D.bezelZ0 to D.bezelPeakZ with its sunk black figures; gasket line;
//                                          sapphire and Cyclops (meshes named 'crystal...') D.glassUnder to D.glassTop.
//   dial.js     buildDial      'dial'      plate at D.dialZ, print, applied markers up to D.markerTop, date, the engraved
//                                          rehaut D.dialR -> D.rehautR up to D.rehautZ, the ledge out to D.ledgeR.
//   hands.js    buildHands     'hands'     exactly one child per hand ('hour', 'gmt', 'minute', 'seconds') plus 'cap'; each
//                                          hand is turned only by rotation.z = -angle. The 24-hour hand reads local time x 15.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. Links k = 0..6
//                                          above (the last one half length), 0..4 below, and both end links, which reach
//                                          |y| = D.wallY - 0.2. Stops at pin N: the clasp's knuckles hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other.
//   lens.js     buildLens                  no group: draws the dial and the hands a second time, enlarged, where they are
//                                          seen through the Cyclops. Runs last, when both are built.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { buildLens } from './lens.js';

export const about = {
  id: 'explorer-ii-226570',
  label: '3D model of a steel watch with a white dial, black-framed markers, an orange 24-hour hand, a fixed steel 24-hour bezel and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Explorer II, ref. 226570.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);
  // The builders know only the kit's names, so the steel they ask for is swapped here for this watch's own: brushed and satin
  // without the stage's tint, and polished sides that mirror a room of their own.
  const G = { ...M, brushed: F.brushed, brushedAO: F.brushedAO, satin: F.satin };
  const steel = { case: { ...G, polished: F.side }, back: { ...G, polished: F.side, polishedAO: F.sideAO }, bracelet: { ...G, polishedAO: F.sideAO }, clasp: { ...G, polishedAO: F.sideAO } };

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M: steel[name] || M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }

  // The enlarged view through the Cyclops. It has copied the materials of the dial and the hands: none may be swapped later.
  const lens = built.bezel && buildLens({ watch: group, dial: built.dial && built.dial.group, hands: built.hands && built.hands.group, report });

  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); if (lens) lens.tick(camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
