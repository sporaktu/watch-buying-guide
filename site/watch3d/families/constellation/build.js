// The small Omega Constellations (25, 28 and 29 mm) in every version sold without diamonds on the bezel: which parts a watch is made of.
// The part files are shared by the sizes; what differs between two sizes stands in each watch's own folder: its measures (dims.js) and
// its versions (models.js). How parts are put together and changed is the kit's (kit/versions.js). Nothing on the watch is pressed or
// turned by the reader. What moves: the hands, the date disc of the 29, and its movement behind the glass back. Nothing glows [P].
//
// Every part function is called with { M, renderer, frozen, report, model, rooms, metals, trim, surface, face } and returns
// { group, tick?(date, dt, camera), dispose?() }. metals: the sets of finish.js; trim(model): the set the bezel, claws, crown and bars are
// made of ('steel', 'sedna' or 'yellow'); surface(model): 'satin' or 'polished', the case's top, bezel and links; face(model): its dial
// (faces.js), with .gold, the set of its hands and markers. A shared material is never changed: a part clones it first.
//
// Who builds what (the seams). Every size comes from dims.js by way of size.js, and from band.js for the bracelet:
//   case.js      the steel body from z 0 to its top (cone and half-moon facets), flanks, lower bevel, ends with their hollow for the first
//                bar and the tongue under it, the flat steel floor under the dial (buildCase); the crown with its tube (buildCrown).
//                Not the back below z 0, not the bezel, not the claws, not the first bar.
//   bezel.js     the full bezel ring with its Roman numerals, and the gasket ring inside its lip (buildBezel); the four claws (buildClaws);
//                the crystal (buildCrystal, meshes named 'crystal...').
//   dial.js      the dial plate with its ground, print, minute track and SWISS MADE, and the rehaut from the dial's edge up to rehautTopR
//                (buildDial); the round date window with its ring and disc on the 29 (inside buildDial). Not the applied parts.
//   markers.js   everything applied on the dial: twelve batons, or the diamonds in their holders, the omega, the star (buildMarkers).
//   hands.js     two hands (three on the 29), hubs and the pin; one child per hand under a group named 'hands'.
//   back.js      everything below z 0 inside backR: the closed back with its observatory medallion, or the 29's ring and glass (buildBack).
//   movement.js  the calibre 8700 behind that glass (buildMovement).
//   bracelet.js  both halves: the bars from the one in the case to the last ones beside the clasp, the links, the short links.
//   clasp.js     the closed folding clasp between the last bars: both end pieces, plate, pushers, blades, hinges.
//   letters.js   the omega, the wordmark, the script and the star as figures. finish.js the metals, rooms.js what they mirror.
import { inVersions } from '../../kit/versions.js';
import { makeFinish } from './finish.js';
import { faceOf, surfaceOf } from './faces.js';

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). movement: it has one to show. */
export const constellation = (size, models, { movement = false } = {}) => inVersions({
  size, models,
  fixed: [
    ['back', () => import('./back.js'), 'buildBack'],
    ...(movement ? [['movement', () => import('./movement.js'), 'buildMovement']] : []),
    ['crystal', () => import('./bezel.js'), 'buildCrystal'],
  ],
  units: {
    case: { key: surfaceOf, parts: () => [['case', () => import('./case.js'), 'buildCase']] },
    // its markers count: the 29 prints a minute track for its batons only, and either kind leaves its own shade on the plate
    dial: { key: (m) => { const f = faceOf(m); return `${f.id} ${f.metal} ${m.metal}`; }, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
    // the markers are parts of their own, so that batons and diamonds change places without the dial knowing
    markers: { key: (m) => { const f = faceOf(m); return `${f.markers} ${f.metal}`; }, parts: () => [['markers', () => import('./markers.js'), 'buildMarkers']] },
    // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every other group of the watch
    hands: { key: (m) => faceOf(m).metal, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
    ring: { key: (m) => `${m.metal} ${surfaceOf(m)} ${faceOf(m).bezelInk || ''}`, parts: () => [['bezel', () => import('./bezel.js'), 'buildBezel']] },
    grip: { key: (m) => m.metal, parts: () => [['claws', () => import('./bezel.js'), 'buildClaws'], ['crown', () => import('./case.js'), 'buildCrown']] },
    band: { key: (m) => `${m.metal} ${surfaceOf(m)}`, parts: () => [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']] },
  },
  dress({ M, renderer }) {
    const { rooms, metals, dispose } = makeFinish(M, renderer);
    return {
      rooms, metals, trim: (m) => metals[m.metal], surface: surfaceOf, face: (m) => { const f = faceOf(m); return { ...f, gold: metals[f.metal] }; },
      keep: [rooms.polish, rooms.satin, rooms.band, ...Object.values(metals)], dispose,
    };
  },
});
