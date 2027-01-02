// The Tudor Royal in every version Tudor sells of one size: which parts it is made of. The part files are shared by the sizes, and
// what differs between two sizes stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the
// parts are put together and changed is the kit's (kit/versions.js). Nothing on the watch is pressed or turned by the reader: the
// bezel is fixed and the crown is screwed down. What moves: the hands, and the day and date discs.
//
// Built once: case, back, crystal. Built again when a version needs another one: the face (dial), the hands, the ring (bezel, crown)
// and the band (bracelet, clasp).
//
// Who builds what (the seams). Every size comes from dims.js by way of size.js, and from band.js for the bracelet:
//   case.js      the integrated steel body from z 0 to caseTop, out to the end facets, with the two slots the slim rows run into and
//                a dark floor in them (buildCase); the crown (buildCrown). Not the back, not the bezel.
//   bezel.js     everything above the case top outside D.ringR0: the notched bezel and the polished steel ring inside it
//                (buildBezel), and the crystal (buildCrystal, meshes named 'crystal...').
//   gem-bezel.js the bezel set with diamonds, in the notched one's place; diamonds.js: the set stones among the hour markers.
//   dial.js      dial, print, markers, the windows with their discs, and the rehaut from the dial's edge up to the steel ring. Sets
//                day and date from the time it is given. faces.js: what each dial looks like. roman.js: the applied numerals.
//   hands.js     three hands, hubs and the pin; one child per hand under a group named 'hands'.
//   back.js      everything below z 0 inside backR: closed steel back with its toothed ring and engraving.
//   bracelet.js  both halves from the case's slots to the last pins, and the pins in the gaps.
//   clasp.js     the closed folding clasp between the last pins: end piece, catch, cover, shield, blades, hinges.
//   finish.js    the metals. trim(metal) is what the bezel, the crown, the slim rows and the clasp's shield are made of: 'gold',
//                'steel', or the gold of a plated watch, whose other steel wears a coat of it; a face's markers and hands have their own, gold, steel or blue (faces.js).
//   rooms.js     what the steel mirrors: a room for each kind of face.
//   apart.js     the watch taken apart, with the parts of its movement (calibres/mt5633.js); look-mt5633.js: what those are made of. Fetched only when asked for.
import { inVersions } from '../../kit/versions.js';
import { coatOf, makeSteel, makeTrims } from './finish.js';
import { faceOf } from './faces.js';

const FIXED = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['crystal', () => import('./bezel.js'), 'buildCrystal'],
];
const UNITS = {
  face: { key: (m) => m.dial, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => { const f = faceOf(m.dial); return `${f.metal} ${f.lume}`; }, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => `${m.bezel} ${m.metal}`, parts: (m) => [
    m.bezel === 'diamonds' ? ['bezel', () => import('./gem-bezel.js'), 'buildGemBezel'] : ['bezel', () => import('./bezel.js'), 'buildBezel'],
    ['crown', () => import('./case.js'), 'buildCrown'],
  ] },
  band: { key: (m) => m.metal, parts: () => [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). apart: it can be taken apart (apart.js). */
export const royal = (size, models, { apart = false } = {}) => inVersions({
  size, models, fixed: FIXED, units: UNITS, apart: apart ? '../families/tudor-royal/apart.js' : null,
  dress({ M, renderer }) {
    const steel = makeSteel(M, renderer), trims = makeTrims(M, steel);
    // coat(model): what the steel of the case, the back and the band wears, for a watch plated all over (finish.js); null on every one Tudor sells.
    // trim(model): the metal of the version's bezel, crown, slim rows and shield; face(model): its dial, and trims of its markers and hands
    return {
      steel, coat: coatOf, trim: (m) => trims[m.metal], face: (m) => { const f = faceOf(m.dial); return { ...f, metals: trims[f.metal] }; },
      keep: [steel, ...Object.values(trims)], dispose() { for (const t of Object.values(trims)) for (const m of Object.values(t)) m.dispose(); steel.dispose(); },
    };
  },
});
