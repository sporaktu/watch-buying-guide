// The Oyster Perpetual 41 in green (124300-0005): what the stage needs to know about it, and the build that assembles
// its parts and drives them. Nothing on this watch is pressed or turned by the reader: no date, no turning bezel, a
// screwed-down crown. The only things that move are the three hands, set from the time hands.js is given.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//   M is the kit's materials, F is finish.js's. Clone before changing any of them. Group names are fixed:
//   case.js     buildCase      'case'      mid-case, four lugs, crown and its tube, all below D.caseTop. Between the lugs
//                                          it ends in a flat wall at |y| = D.wallY. Open underneath inside D.backR.
//   back.js     buildBack      'back'      z <= 0 inside D.backR, down to D.backZ, overlapping the mid-case by 0.2.
//   bezel.js    buildBezel     'bezel'     dome from D.bezelZ0 to D.bezelTop, inner wall at D.bezelInnerR; gasket line;
//                                          sapphire (meshes named 'crystal...') D.glassUnder to D.glassTop, r <= D.glassR.
//   dial.js     buildDial      'dial'      plate at D.dialZ, print, applied markers and coronet up to D.markerTop, the
//                                          engraved rehaut D.dialR -> D.rehautR, the steel ledge out to D.ledgeR.
//   hands.js    buildHands     'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each hand
//                                          is turned only by rotation.z = -angle.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. Links k = 0..6 above, 0..4 below
//                                          of both halves and both end links; the end link reaches |y| = D.wallY - 0.2.
//                                          Stops at pin N: the clasp's knuckles hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other.
import * as THREE from '../../vendor/three.module.js';
import { checkDims, bezelRatios } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'oyster-perpetual-41-opus56',
  label: '3D model of a plain steel watch with a gloss green dial, white baton markers and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300.',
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
  const q = bezelRatios();
  report.bezel = { dome: +q.dome.toFixed(4), ring: +q.ring.toFixed(4) };
  const F = makeFinish(M, renderer);
  // The band's builder knows only the kit's names, so its polished steel is swapped here for the sides' own.
  const steel = { case: { ...M, polished: F.side }, bracelet: { ...M, polishedAO: F.sideAO }, clasp: { ...M, polishedAO: F.sideAO } };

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

  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
