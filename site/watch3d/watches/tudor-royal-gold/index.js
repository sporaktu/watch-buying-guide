// The Tudor Royal, 40 mm in steel and yellow gold with the champagne dial (ref. M2840D1A3-0002): what the stage needs to
// know about it, and the build that assembles its parts and drives them. Each part is its own file and takes its sizes
// from dims.js (band.js for the bracelet), so the parts meet. Nothing here is pressed or turned by the reader: the bezel
// is fixed and the crown is screwed down. What moves: the three hands, and the day and date discs.
//
// Who builds what (the seams):
//   case.js      the integrated steel body from z 0 to caseTop, out to the end facets, with the two slots the gold rows
//                run into and a dark floor in them; the crown with its gold cap. Not the back, not the bezel.
//   bezel.js     everything above the case top outside r 16: the gold bezel, the polished steel ring inside it, and the
//                crystal (meshes named 'crystal...').
//   dial.js      dial, print, sticks, lume dots, the two windows with their discs, and the rehaut from the dial's edge
//                up to the steel ring (r 15.1 to 15.9). Sets day and date from the time it is given.
//   hands.js     three gold hands, hubs and the pin; one child per hand under a group named 'hands'.
//   back.js      everything below z 0 inside backR: closed steel back with its toothed ring and engraving.
//   bracelet.js  both halves from the case's slots to the last pins, steel and gold, and the pins in the gaps.
//   rooms.js     the light room the polished steel mirrors, handed to the parts that have any.
//   clasp.js     the closed folding clasp between the last pins: end piece, catch, cover, gold shield, blades, hinges.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeRooms } from './rooms.js';

export const about = {
  id: 'tudor-royal-gold',
  label: '3D model of a two-tone steel and yellow gold watch with a champagne sunray dial, gold stick hour markers, the day at 12, the date at 3, a notched gold bezel and an integrated five-row bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Royal 40 mm in steel and yellow gold, ref. M2840D1A3-0002.',
  // The clasp hangs 7.5 mm towards 6, so these two views look a little lower than the stage's own; otherwise the bottom of
  // the bracelet sits behind the buttons.
  views: {
    side: { dir: [1, 0.06, 0.03], dist: 188, target: [0, -3, -19] },
    clasp: { dir: [0.12, -0.16, -1], dist: 172, target: [0, -5, -30] },
  },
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
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const built = {}, rooms = makeRooms(renderer);
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report, rooms });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  const dispose = () => { for (const part of Object.values(built)) if (part.dispose) part.dispose(); rooms.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
