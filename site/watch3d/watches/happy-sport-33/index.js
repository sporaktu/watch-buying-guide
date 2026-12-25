// The Chopard Happy Sport 33 mm in the versions Chopard lists with nothing set but its loose stones (models.js); by default steel with the
// silver dial on the steel bracelet, ref. 278608-3002. Measurements: dims.js. Facts and pictures: research/watch3d/happy-sport-33.md.
//
// THE PARTS. Every part file has a default export { buildX, ... }. A builder is called with { M, renderer, frozen, report, model, F, metals }:
//   M the kit's materials; F this watch's (finish.js); model the version, a row of models.js (null for the fixed parts); metals(model) the version's two
//   metals, { body, trim }, each { polished, polishedAO, satin, hand, floor }.
// It returns { group, tick?(date, dt, camera), dispose?() }. It never changes a shared material: it takes F.copy(m) first. It frees only what
// is not in its group. A check of its own that fails is pushed to report.warnings.
//
// WHO BUILDS WHICH STEEL. Heights and radii are D's; parts that meet overlap by 0.2 mm.
//   case.js     buildCase: the round band and its four lugs in one body from the underside (z 0) to D.caseTop, the scoop round the crown,
//               the dark step under the flank; the four studs through the lugs (metals(model).trim), each with a nut on the lug's outer side, and the
//               two spring bars between the lugs. Not the bezel, the crown or the back.
//   bezel.js    buildBezel: the domed bezel from D.caseTop up, its inner lip, and the bright wall round the dial (D.wall), all metals.trim.
//               buildCrystals (fixed): the upper crystal over all, the lower one (the stones' floor) over the hands; meshes named 'crystal...'.
//   crown.js    buildCrown: the ten-sided crown with its cut stone (model.crown), and its stem into the case.
//   dial.js     buildDial: dial plate, guilloche disc, print, minute track, applied numerals and batons (metals.trim.hand).
//   hands.js    buildHands: three hands, hubs and the post, one child per hand under a group named 'hands'.
//   stones.js   buildStones: the loose stones in their settings between the crystals, and how they move (motion.js). gem.js: the cut stone.
//   back.js     buildBack: the back ring from z 0.05 down to D.backZ with its six screws and engraving, and its sapphire.
//   movement.js buildMovement (fixed, group named 'back movement'): the calibre 09.01-C seen through the back, with its rotor.
//   bracelet.js buildBracelet: end links, both halves from the lugs to the last pins. band.js: its path as numbers.
//   clasp.js    buildClasp: the closed butterfly clasp: the two half links that meet at the seam, and the blades under them.
//   strap.js    buildStrap: alligator or denim, two pieces with loops, holes and stitches. strap-path.js: its path as numbers.
//   buckle.js   buildBuckle: the pin buckle with its tongue and pivot bar (metals.body).
import { inVersions } from '../../kit/versions.js';
import { checkDims } from './dims.js';
import { axes, models } from './models.js';
import { makeRoom } from './room.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'happy-sport-33',
  label: '3D model of a small round watch with loose diamonds that slide and spin between two sapphire crystals over the dial, on a steel bracelet or a strap. The caption below names the version. Drag to rotate, and the stones run to the lower side.',
  hint: 'Drag to rotate: the loose stones slide and spin.',
  caption: 'After the Chopard Happy Sport 33 mm, ref. 278608-3002.',
  // the stage's own Back view cuts off the clasp and the buckle of a loop this small: a little further away, and looking at the loop's middle
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 184, target: [-5.5, -0.3, -12.2] } },
  options: { axes, models },
};

const INKED = ['278608-4001', '275378-5011', '278608-6001'];       // their dials are printed in an ink of their own: INK in dial.js
const onStrap = (m) => m.band !== 'bracelet';
const trimOf = (m) => (m.metal === 'steel' ? 'steel' : m.metal === 'steel-yellow' ? 'yellow' : 'rose');

export const build = inVersions({
  size: { checkDims, part: (made) => made },
  models,
  fixed: [
    ['movement', () => import('./movement.js'), 'buildMovement'],
    ['crystals', () => import('./bezel.js'), 'buildCrystals'],
  ],
  units: {
    head: { key: (m) => m.metal, parts: () => [
      ['case', () => import('./case.js'), 'buildCase'], ['bezel', () => import('./bezel.js'), 'buildBezel'], ['back', () => import('./back.js'), 'buildBack']] },
    crown: { key: (m) => `${trimOf(m)} ${m.crown}`, parts: () => [['crown', () => import('./crown.js'), 'buildCrown']] },
    face: { key: (m) => `${m.dial} ${trimOf(m)} ${INKED.includes(m.ref) ? m.ref : ''}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
    // the hands are a unit of their own: watch3d/flat.js takes their pictures by hiding every other group of the watch
    hands: { key: trimOf, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
    stones: { key: (m) => `${m.stones} ${trimOf(m)}`, parts: () => [['stones', () => import('./stones.js'), 'buildStones']] },
    band: { key: (m) => `${m.band} ${m.metal}`, parts: (m) => (onStrap(m)
      ? [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']]
      : [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']]) },
  },
  dress({ M, renderer }) {
    const room = makeRoom(renderer), domeRoom = makeRoom(renderer, 1), linkRoom = makeRoom(renderer, 2), F = makeFinish(M, room, domeRoom, linkRoom);
    return { F, metals: F.metals, keep: [room, domeRoom, linkRoom, ...F.all], dispose() { F.dispose(); room.dispose(); domeRoom.dispose(); linkRoom.dispose(); } };
  },
});
