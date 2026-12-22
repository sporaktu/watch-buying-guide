// The Tudor Black Bay One 41 with the blue dial on its steel bracelet (ref. M79680-0002): what the stage needs to know about
// it, and the build that puts its parts together.
//
// THE PART CONTRACT. Every part file exports one build function that takes { M, renderer, frozen, report } and returns
// { group, tick?, dispose? }. Parts take their sizes from dims.js, the bracelet and the clasp from band.js, colours from
// finish.js, the shield, the rose and the letters from emblem.js. No part reads another part's file.
//   file         group      what is its own
//   case.js      case       mid-case, four lugs, the underside out from backR - 0.4, crown and its tube. Steel from z = 0 to
//                           caseTop plus the lug tips below 0. Leaves the bore under the dial dark
//   bezel.js     bezel      the fixed bezel, flat crystal (meshes named crystal...), black gasket: all above caseTop
//   dial.js      dial       flat sunray dial, print, applied markers, polished rehaut from dialR to rehautR
//   hands.js     hands      three hands and the centre stack; each child of the group turns at a steady rate
//   back.js      back       the solid case back below z = 0 inside backR
//   bracelet.js  bracelet   both end links, segments 0 to 12 of both halves, pins, dark fillers. Fills report.bracelet
//   clasp.js     clasp      everything between the two pins 13: end pieces, cover, shield catch, T-fit block, blades
// WHERE TWO PARTS MEET, one of them sinks 0.2 mm or more into the other, hidden from every side. Whose job it is:
//   case / bezel      bezel.js: a skirt at bezelR - 1 goes down to caseTop - 0.25 inside the case. The 0.04 line between
//                     caseTop and bezelZ0 stays visible. The case's top is closed from bezelInnerR - 1 out
//   bezel / rehaut    bezel.js: the gasket goes down to rehautZ - 0.2 just outside rehautR
//   dial / case       dial.js: the dial's edge and the rehaut's foot go 0.25 under the visible line. case.js leaves the bore
//                     open inside rehautR + 0.2 from z = 4 up, with a dark floor at z = 4
//   case / back       back.js: its wall goes up to z = +0.3 inside the case. case.js's underside starts at backR - 0.4
//   lug / end link    bracelet.js: the end link's sides stop 0.05 short of the lugs and its inner end goes into the case
//   crown / case      case.js, both
//   bracelet / clasp  clasp.js holds pin 13 of each half in rows 1, 3 and 5 (indices 0, 2, 4), between the last segment's
//                     rows 2 and 4
// Nothing here is pressed or turned by the reader: no date, a fixed bezel, a screwed-down crown.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { applyLume } from './finish.js';

export const about = {
  id: 'black-bay-one-41',
  label: '3D model of a steel watch with a deep blue sunray dial, white triangle, dot and bar markers, a snowflake hour hand and a smooth polished bezel, on a five-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Black Bay One 41 mm, ref. M79680-0002, blue dial.',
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
  const report = { warnings: checkDims().map(f => `dims: ${f}`) }, built = {};
  applyLume(M);
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  const asked = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('parts');
  const only = asked ? asked.split(',') : null;
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    // A part that fails is left out and named, so one bad file never blanks the watch; the checks fail on the warning.
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error('it built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);
  const parts = Object.values(built);
  const tick = (date, dt, camera) => { for (const p of parts) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { for (const p of parts) if (p.dispose) p.dispose(); };
  return { group, tick, press: [], dispose, report };
}
