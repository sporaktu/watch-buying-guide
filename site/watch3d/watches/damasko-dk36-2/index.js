// Damasko DK36/2, art. SW10263.6: 40 mm of ice-hardened, bead-blasted steel, a matt black dial with raised white lume at
// 3, 6, 9 and 12, day and date below 3 o'clock, a solid screwed back, on Damasko's own steel bracelet with the 35 mm
// adjustable clasp. The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated:
// NOTES.md and research/watch3d/damasko-dk36-2.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js). report: plain data the part may add to; a check that fails is
// a line in report.warnings starting with the part's name. frozen: nothing may move by dt. Sizes shared by two parts come
// from dims.js (the head) and band.js (the bracelet). Who builds which steel:
//   case.js      flanks, lugs, crown guards, the ring under the flank down to the back's seat, the dark gap under the
//                bezel, the lug holes, and the crown with its raised D
//   bezel.js     the fixed bezel, the sapphire, the steel ring round the dial (rehaut)
//   dial.js      the raised middle, the sunken scale ring, print, day and date with their windows, all raised lume
//   hands.js     hour, minute and seconds hands and the pin
//   back.js      the solid screwed back with its slots and engraving
//   bracelet.js  end links, capsule bars, their screws, whatever is dark between them
//   clasp.js     cover, side plates, slide, pushers, pins and blades
// Shared drawings: emblem.js (the D in its eight-sided frame; dial, back and crown), glyphs.js (letters and figures).
// The flat stills read the groups by name: glass is meshes whose names contain 'crystal', each hand is one child of the
// hands group, and the bracelet, clasp and back are left out by their names.
// For work on one part at a time: ?only=case-bezel builds just those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'damasko-dk36-2',
  name: 'Damasko DK36/2',
  label: '3D model of a Damasko DK36/2 in matt grey bead-blasted steel: a black dial with raised white luminous 3, 6 and 9, a luminous triangle at 12, the day and date below 3, a solid engraved back and a steel bracelet of rounded links, showing the current time. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Damasko DK36/2, art. SW10263.6.',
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

const only = (() => {
  try {
    // the page tidies its address before the watch loads, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('only') || new URL(first).searchParams.get('only');
    return v ? v.split('-') : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const F = makeFinish(M), built = {};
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
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  return { group, tick, press: [], dispose, report };
}
