// The Tudor Ranger 39 with the "Dune white" dial on its steel bracelet (ref. M79950-0008): what the stage needs to know
// about it, and the build that puts its parts together.
//
// THE PART CONTRACT. Every part file exports one build function that takes { M, renderer, frozen, report } and returns
// { group, tick?, dispose? }. Parts take their sizes from dims.js, the bracelet and the clasp from band.js, colours from
// finish.js, the shield, the rose and the letters from emblem.js. No part reads another part's file.
//   file         group      what is its own
//   case.js      case       mid-case, four lugs, the turned ring on the underside out to caseUnderR, crown and its tube.
//                           Steel from z = 0 to caseTop, plus the lug tips below 0. Leaves the bore under the dial dark
//   bezel.js     bezel      satin bezel, box crystal (meshes named crystal...), black gasket ring: all above caseTop
//   dial.js      dial       domed dial, print, numerals, batons, dots, satin rehaut from dialR to rehautR
//   hands.js     hands      three hands and the centre stack; each child of the group turns at a steady rate
//   back.js      back       case back below z = 0 inside backR: coin edge, engraved ring, plain centre
//   bracelet.js  bracelet   both end links, links 0 to 4 of both halves, screws, dark fillers. Fills report.bracelet
//   clasp.js     clasp      everything between the two pins N: hinge pieces, catch plate, cover, T-fit block, blades
// Nothing here is pressed or turned by the reader: no date, a fixed bezel, a screwed-down crown.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { applyLume } from './finish.js';

export const about = {
  id: 'ranger-79950',
  label: '3D model of a satin steel field watch with a warm beige dial, black 3, 6, 9 and 12 numerals, arrow-shaped hands and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Ranger 39 mm, ref. 79950, "Dune white" dial.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  applyLume(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    const mod = await load();
    const part = await mod[fn]({ M, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`ranger-79950: ${name} built nothing`);
    group.add(part.group);
    built[name] = part;
  }

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const part of Object.values(built)) if (part.dispose) part.dispose(); };

  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
