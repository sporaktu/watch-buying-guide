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
// WHERE TWO PARTS MEET, one of them sinks 0.2 mm or more into the other, hidden from every side. Whose job it is:
//   case / bezel      bezel.js: a skirt at bezelNeckR - 0.3 goes down to caseTop - 0.25 inside the case. The 0.04 line
//                     between caseTop and bezelZ0 stays visible outside it. The case's top is closed from bezelNeckR - 1 out
//   bezel / rehaut    bezel.js: the gasket ring goes down to rehautZ - 0.2 just outside rehautR
//   dial / case       dial.js: the dial's edge and the rehaut's foot go 0.25 under the visible line. case.js leaves the
//                     bore open inside rehautR + 0.3 from z = 4 up, with a dark floor at z = 4
//   case / back       back.js: its wall goes up to z = +0.3 inside the case. case.js's underside ring starts at backR - 0.4
//   lug / end link    bracelet.js: the end link's sides stop 0.05 short of the lugs (a real seam, dark behind it) and its
//                     inner end goes 0.25 into the case flank. Its top line is lugTop(y) at the lug
//   crown / case      case.js, both
//   bracelet / clasp  clasp.js: its end pieces carry pin N of each half between the last links' rounded ends (rowGap
//                     apart) and wrap the pin; bracelet.js stops at its own link 4 and the pin's screw heads are the clasp's
// Nothing here is pressed or turned by the reader: no date, a fixed bezel, a screwed-down crown.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { applyLume, applySteel } from './finish.js';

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
  applySteel(M);
  applyLume(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    // A part that fails is left out and named, so one bad file never blanks the watch. The checks fail on the warning.
    try {
      const mod = await load();
      const part = await mod[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error('it built nothing');
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err.message})`);
    }
  }

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const part of Object.values(built)) if (part.dispose) part.dispose(); };

  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
