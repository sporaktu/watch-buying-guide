// The Q Timex Marbella, 34 mm in gold-tone steel with the grooved gold dial (ref. TW2Y82000): what the stage needs to know
// about it, and the build that assembles its parts and drives them. Each part is its own file and takes its sizes from
// dims.js (band.js for the bracelet), so the parts meet. Nothing here is pressed or turned by the reader: the bezel is
// fixed and its bolts are decoration. What moves: the three hands.
//
// Who builds what (the seams). Every part is given { M, renderer, frozen, report, rooms, gold } and returns { group, tick? }:
//   case.js      the mid-case from z 0 to caseTop: brushed top, slopes, end faces and flanks, the polished cut corners, the
//                notch in each slope that takes the first centre piece, the round opening in the underside, the hole for the
//                dial; the crown with its Q. Not the back, not the bezel.
//   bezel.js     everything above the case top outside the dial: brushed top, polished bevel with its four facets, skirt,
//                the wall down to the ring, the four bolts, the crystal (meshes named 'crystal...').
//   dial.js      the grooved dial, print, markers with lume, and the sloping ring with the minute strokes and squares.
//   hands.js     hour, minute and seconds hand, hub and cap; one child per hand under a group named 'hands'.
//   back.js      everything below z 0 inside openR: the closed steel back and its engraving.
//   bracelet.js  both halves from the case's ends to the last full links, with the centre pieces and pins.
//   clasp.js     the closed folding clasp between them: both end pieces, cover, push buttons, folded blades.
//   wordmark.js  TIMEX and the Q as outlines, for dial, clasp, back and crown.
//   finish.js    the gold (made once here and handed to every part as `gold`), the lume, the colours.
//   rooms.js     the light room the polished metal mirrors.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeGold } from './finish.js';
import { makeRooms } from './rooms.js';

export const about = {
  id: 'timex-q-marbella-gold',
  crystal: 'mineral',
  label: '3D model of a gold-tone steel watch with a horizontally grooved gold-tone dial, gold-tone baton markers, a round bezel with four bolts, a six-sided crown and an integrated gold-tone bracelet of H-shaped links. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Q Timex Marbella 34 mm in gold-tone, ref. TW2Y82000.',
  // The case is small and its bracelet hangs in a tall loop, so these views stand a little lower and further off than the
  // stage's own: from those the bracelet ran out of the picture.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 176, target: [0, 4, -14] },
    side: { dir: [1, 0.06, 0.03], dist: 182, target: [0, 0, -25] },
    back: { dir: [0.6, 0.1, -0.79], dist: 180, target: [1, 0, -24] },
    clasp: { dir: [0.12, -0.16, -1], dist: 170, target: [0, 0, -30] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 170, target: [1, -6, -21] },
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
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const built = {}, rooms = makeRooms(renderer), gold = makeGold(M, rooms);
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report, rooms, gold });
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
