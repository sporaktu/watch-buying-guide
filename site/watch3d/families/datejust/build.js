// The Rolex Datejust in every version Rolex sells of one size: the build that assembles its parts, for the index.js of each size's
// watch. Nothing on it is pressed or turned by the reader: the crown is screwed down. The part files are shared by the sizes, and what
// differs between two sizes stands in each watch's own folder: its measures (dims.js and the tables beside it) and its versions (models.js).
// Case, back and crystal are built once; the face
// (dial, hands, lens), the ring (bezel, crown) and the band (bracelet, clasp) are three units, each built again only when a new
// version needs another one, and loaded only then.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from the watch's own dims.js, by way of size.js (band.js for the bracelet and the clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each is a function of the size (size.js) that returns  build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?(), wear?(model) }.
//     model   the version, a row of models.js: material, bezel, bracelet, dial. For the parts built once it is null: what changes
//             on them with the version is done in wear(model).
//     M       the kit's materials (kit/materials.js): brushed steel is M.brushed / M.brushedAO, plus M.dark, M.glass ...
//     F       this watch's own (finish.js), already in the version's metal; which part uses which is said there. Never use M.polished on a broad surface.
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Never change a shared material: clone it first. After the
//   build no mesh's material may be swapped or recoloured: lens.js has copied dial and hands by then.
//
//   case.js     'case'      mid-case with its four lugs: broad POLISHED tops (topAt), crisp edge, polished flank (flankX), brushed
//                           underside (lugUnder), a small polished facet at each lug's nose. A flat wall at |y| = D.wallY between the
//                           lugs, engraved: the reference at 12 over a slot, ORIG. ROLEX DESIGN. Open underneath inside D.backR and above
//                           inside D.seatR (floor at D.seatZ, hole inside r 16).
//   crown.js    'crown'     tube, toothed crown, coronet over one bar on its end. From the flank out to D.crownX1.
//   back.js     'back'      z <= 0 inside D.backRingR, down to D.backZ; also closes the case from behind the dial (a dark disc).
//   bezel.js    'bezel'     smooth ring D.bezelZ0 to D.bezelTop, inner wall at D.bezelInnerR; gasket line; the sapphire (meshes named
//                           'crystal...') D.glassUnder to D.glassTop, r <= D.glassR. Not the Cyclops.
//   dial.js     'dial'      plate at D.dialZ, print, markers and coronet up to D.markerTop, the date window with its bevel, the date
//                           disc under it, the engraved rehaut D.dialR -> D.rehautR (its mesh is named 'rehaut') and the ledge out
//                           to D.ledgeR. The date disc belongs to 'dial', never to 'hands'.
//   crystal.js  'crystal'   the sapphire and its gasket (meshes named 'crystal...').
//   fluted.js   'bezel'     the fluted ring in the smooth one's place: 74 flutes on the 41, 76 on the 36.
//   gem-bezel.js 'bezel'    the ring set with brilliants, for the sizes that have one; same place.
//   kit/gems.js the set stones, their settings and the painted light on small raised metal, shared with the Tudor Royal.
//   faces.js, roman.js, diamonds.js   the dials of every size: a row of data for each, and the layouts the bars do not cover.
//   jubilee.js, jubilee-clasp.js      the five-row bracelet and its clasp, in the Oyster's place, with the same names and duties.
//   hands.js    'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   lens.js     'lens'      the lead's: the Cyclops (meshes named 'crystal...') and the enlarged view through it.
//   bracelet.js 'bracelet'  NOT async, loads in node with no M and no F, exports BRACELET, fills report.bracelet. The links of both
//                           halves (6 above, 5 below) and both end links, which reach in to |y| = D.wallY - 0.2. Stops at pin N:
//                           the clasp's knuckles hold that one.
//   clasp.js    'clasp'     everything between pin N of one half and pin N of the other.
//   coronet.js  the coronet, for every part that carries one.
import { assemble } from '../assemble.js';
import { makeFinish, inMetal, toneOf } from './finish.js';
import { makeRooms } from './rooms.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
];
const BEZEL = {
  smooth: ['bezel', () => import('./bezel.js'), 'buildBezel'],
  diamonds: ['bezel', () => import('./gem-bezel.js'), 'buildGemBezel'],
  fluted: ['bezel', () => import('./fluted.js'), 'buildFluted'],
};
const BAND = {
  oyster: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  jubilee: [['bracelet', () => import('./jubilee.js'), 'buildJubilee'], ['clasp', () => import('./jubilee-clasp.js'), 'buildJubileeClasp']],
};
// The smallest case's own: a Jubilee and a President that both close with the hidden Crownclasp.
const BAND_28 = {
  oyster: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  jubilee: [['bracelet', () => import('./president.js'), 'buildJubilee28'], ['clasp', () => import('./crownclasp.js'), 'buildCrownclasp']],
  president: [['bracelet', () => import('./president.js'), 'buildPresident'], ['clasp', () => import('./crownclasp.js'), 'buildCrownclasp']],
};
// What a version is made of beyond the parts above: three units, each built again only when its own key changes.
const metalOf = (m) => (m.material === 'white' ? 'steel' : m.material);
const UNITS = {
  face: { key: (m) => `${m.dial} ${toneOf(metalOf(m))}`,     // hands and markers of a steel watch are white gold already
    parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => `${m.bezel} ${toneOf(m.material)}`, parts: (m) => [['crown', () => import('./crown.js'), 'buildCrown'], BEZEL[m.bezel]] },
  band: { key: (m) => `${m.bracelet} ${metalOf(m)}`, parts: (m) => BAND[m.bracelet] },
};
// A size that is also sold in solid gold: its case and back change metal with the version, so they are a unit like the others.
const isSolid = (m) => toneOf(m.material) !== m.material;
const BODY = { key: (m) => (isSolid(m) ? m.material : 'steel'), parts: () => PARTS.slice(0, 2) };

const finish = (M, renderer, size) => {
  const rooms = makeRooms(renderer, size), F = makeFinish(M, rooms);
  return { F, dress: (metal) => inMetal(F, metal, size.own('finish', 'APPLIED', {}), M, size.own('finish', 'GOLD', {})), dispose: () => rooms.dispose() };
};

/** The lens comes after everything it looks at, and belongs to it: it draws the dial and the hands a second time. */
const lensOn = (size) => async (unit, { M, F, group }) => {
  if (unit.name !== 'face' || !unit.parts.dial || !unit.parts.hands) return;
  try {
    const { buildLens } = size.part((await import('./lens.js')).default);
    unit.parts.lens = buildLens({ M, F, watch: group, see: [unit.parts.dial.group, unit.parts.hands.group] });
    unit.parts.lens.group.name = 'lens';
    unit.group.add(unit.parts.lens.group);
  } catch (err) { unit.own.warnings.push(`lens: left out (${err && err.message ? err.message : err})`); }
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). apart: it can be taken apart (apart.js). */
export const datejust = (size, models, { apart = false } = {}) => {
  const solid = models.some(isSolid), band = models.some((m) => m.bracelet === 'president') ? { ...UNITS.band, parts: (m) => BAND_28[m.bracelet] } : UNITS.band;
  return assemble(size, models, {
    parts: solid ? PARTS.slice(2) : PARTS, units: solid ? { body: BODY, ...UNITS, band } : UNITS, finish, after: lensOn(size), apart: apart ? '../families/datejust/apart.js' : null,
  });
};
