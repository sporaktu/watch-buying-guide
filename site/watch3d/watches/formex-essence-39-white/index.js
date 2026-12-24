// Formex Essence 39 Automatic Chronometer COSC, Alpine White, ref. 0339.1.6613.101: 39 mm steel, white dial with nineteen
// machined grooves, blued hands and markers, date at 6, three-row steel bracelet with a butterfly clasp, sapphire back over
// the Sellita SW200-2 with Formex's skeleton rotor. The watch for the shared stage (../../kit/stage.js). What is measured
// and what is estimated: NOTES.md here and research/watch3d/formex-essence-39-white.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials; all steel is M.brushed, M.satin, M.polished (or their AO twins). F: this watch's own (finish.js).
// report: plain data the part may add to; a check of its own that fails goes to report.warnings as a line starting with the
// part's name. frozen: the clock is pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and
// band.js (the bracelet); lettering from letters.js, the mark and FORMEX from logo.js. Axes: the dial faces +Z, 12 o'clock
// is +Y, 3 o'clock +X, z = 0 the lower edge of the brushed flank, mm.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each hand
// is one child of the hands group, and the bracelet, clasp and back are left out by their names.
//
// Who builds which steel:
//   case      the lower case: shoulder, creased lug faces, flanks, bevels, underside, lug ends, the round walls between the
//             lugs, the opening for the back; the crown with its stem and the recess about it
//   bezel     everything above the shoulder: brushed flat, polished slope with its four pockets, upright band; the four
//             socket screws; the bezel's inner wall down to the minute ring; the front crystal
//   dial      grooved dial, minute ring, markers, mark, print, date opening and disc
//   hands     three hands and the pin
//   back      the angular plate, its lettered ring, four screws and four pins, the back glass, and the movement (movement.js)
//   bracelet  the links with their screws; the end links with their quick-release slides and screws
//   clasp     both halves at the seam, engraved, the folded blades under them, the two push buttons
// Brushing is straight, from 12 to 6, on the bezel's flat, the shoulder, the lug faces and the links; along the case on
// the flanks; round the middle on the back plate. The kit's lathe lays its grain round the axis: give flats planar UVs.
// For work on one part at a time: ?parts=case,bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'formex-essence-39-white',
  name: 'Formex Essence 39 Alpine White',
  label: '3D model of a Formex Essence 39 in steel, with a white dial cut with fine horizontal grooves, blue hands and markers, a date at 6, four socket screws around a brushed bezel, a three-link steel bracelet and a display caseback over an automatic movement. Drag to rotate.',
  hint: 'Drag to rotate. Behind the display caseback, the rotor swings as the watch moves.',
  caption: 'After the Formex Essence 39 Automatic Chronometer in Alpine White, ref. 0339.1.6613.101.',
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

function partsAsked() {
  try {
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts');
    return v ? v.split(/[,-]/).map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);
  const only = partsAsked();
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      console.error(err);
      report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
    }
  }
  report.parts = Object.keys(built);
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => {
    for (const p of Object.values(built)) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) { for (const k of ['map', 'normalMap']) if (m[k] && m[k] !== M.brushN && m[k] !== M.brushC) m[k].dispose(); m.dispose(); }
  };
  return { group, tick, press: [], dispose, report };
}
