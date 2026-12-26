// The Rolex Land-Dweller in every version Rolex sells of one size without stones: the build that assembles its parts, for the index.js of
// each size's watch. Nothing on it is pressed or turned by the reader: the crown is screwed down. The part files are shared by the sizes; what
// differs stands in each watch's own folder: its measures (dims.js) and its versions (models.js). Movement and crystal are built once; the body
// (case, back), the ring (bezel, crown), the band (bracelet, clasp) and the face (dial, hands, lens) are units, each built again only when a
// version needs another.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every figure comes from the watch's own dims.js, by way of size.js (band.js for bracelet, clasp and the case's notch). A part that finds a
//   shared figure wrong uses a local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   A part file's default export is a function of the size that returns { build<Part>, ... }. A figure or table that differs between the 40 and the
//   36 is read as size.own('<part file>', '<NAME>', the 40's value), so the 36 can give its own.
//   build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?() }
//     model   the version, a row of models.js: ref, material (rolesor, everose, platinum), dial (white, ice). Null for movement and crystal.
//     M       the kit's materials (kit/materials.js): M.dark, M.crystal, M.rhodium ...
//     F       this watch's own (finish.js), already in the version's metal; what each is for is said there.
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Never change a shared material: clone it first (twin() from finish.js keeps
//   what was written into its shader, a plain clone() does not). After the build no mesh of dial or hands may be given another material: lens.js
//   has copied them by then.
//
//   case.js      'case'      the one-piece case: satin top (topZ) with its break at breakY, chamfer (satinX to flankX, chamferDeep), polished flank
//                            down to underZ, brushed underside, the round ends the links meet, the notch |x| < notchX at 12 and 6 with the fixed
//                            pieces of the inner rows in it (band.js atFixed), and the hole openR. No userData.caseEnd: the case itself
//                            runs on past 18 mm (its end is at endY), so the wrist view finds where it ends by measuring.
//   back.js      'back'      z <= 0 inside backR: the wall, the toothed ring, the ring round the glass, the glass (named 'crystal ...').
//   bezel.js     'bezel'     bezelZ0 to bezelTop: rim, 60 (56) flutes on F.flutes, the cone inside them down to the crystal, the gasket line.
//   crown.js     'crown'     tube, toothed crown, coronet over the marks on its end face. From crownX0 to crownX1.
//   crystal.js   'crystal'   the sapphire and its gasket (named 'crystal ...'), glassUnder to glassTop. Not the Cyclops.
//   dial.js      'dial'      the plate with its cut honeycomb at dialZ, ring with ticks, print, markers, 6, 9 and coronet up to markerTop, the date
//                            window and its disc, the rehaut from ringR1 to rehautR (its mesh named 'rehaut'). Closed from behind.
//   hands.js     'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   movement.js  'movement'  calibre 7135 between moveZ0 and moveZ1 inside moveR, seen through the back; its rotor and balance.
//   lens.js      'lens'      the Datejust's Cyclops (families/datejust/lens.js), on this watch's figures.
//   bracelet.js  'bracelet'  NOT async, loads in node with no M and no F, exports BRACELET, fills report.bracelet. All 23 links and the rows between.
//   clasp.js     'clasp'     the coronet that opens it and the blades under the links.
import { assemble } from '../assemble.js';
import { colourless } from './dial-light.js';
import { makeFinish } from './finish.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
];
const UNITS = {
  body: { key: (m) => m.material, parts: () => [['case', () => import('./case.js'), 'buildCase'], ['back', () => import('./back.js'), 'buildBack']] },
  ring: { key: (m) => m.material, parts: () => [['bezel', () => import('./bezel.js'), 'buildBezel'], ['crown', () => import('./crown.js'), 'buildCrown']] },
  band: { key: (m) => m.material, parts: () => [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']] },
  face: { key: (m) => `${m.dial} ${m.material}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
};

/** The lens comes after everything it looks at, and belongs to it: it draws the dial and the hands a second time. */
const lensOn = (size) => async (unit, { M, F, group }) => {
  if (unit.name !== 'face' || !unit.parts.dial || !unit.parts.hands) return;
  try {
    const { buildLens } = size.part((await import('../datejust/lens.js')).default);
    unit.parts.lens = buildLens({ M, F, watch: group, see: [unit.parts.dial.group, unit.parts.hands.group] });
    unit.parts.lens.group.name = 'lens';
    // the lens's two faces have materials of their own; its side is the crystal's and stays
    unit.parts.lens.group.traverse((o) => { if (/, (top|ground edge)$/.test(o.name)) colourless(o.material); });
    unit.group.add(unit.parts.lens.group);
  } catch (err) { unit.own.warnings.push(`lens: left out (${err && err.message ? err.message : err})`); }
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const landDweller = (size, models) => assemble(size, models, { parts: PARTS, units: UNITS, finish: makeFinish, after: lensOn(size) });
