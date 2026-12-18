// Jaeger-LeCoultre Master Control Chronometre Date, reference Q4158120: 38 mm steel, blue-grey sunray dial, date at
// 3, integrated three-row steel bracelet with a hidden butterfly clasp, Calibre 899 behind a sapphire back.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/jlc-master-control-chronometre-date.md.
//
// The part contract. Each part is a module in this folder exporting one async function:
//   export async function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials (kit/materials.js: M.polished, M.brushed, M.satin, M.rhodium, M.crystal, ...). F: this
// watch's own (finish.js). report: plain data the part may add to; a check of its own that fails goes to
// report.warnings as a line starting with the part's name. frozen: the clock is pinned for a picture, so nothing may
// move by dt. Sizes come from dims.js (the head) and band.js (the bracelet), never from a part's own guess where two
// parts meet. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the underside of the mid-case, mm.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each
// hand is one child of the hands group, and the bracelet, clasp, back and movement are left out by their names.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
// For looking at parts alone while building: ?only=case-dial in the page address builds just those (names joined by
// hyphens).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'jlc-master-control-chronometre-date',
  name: 'Jaeger-LeCoultre Master Control Chronometre Date',
  label: '3D model of a Jaeger-LeCoultre Master Control Chronometre Date in steel on its integrated bracelet: a blue-grey sunray dial with polished numerals at 12, 6 and 9, a date at 3 and dauphine hands showing the current time',
  hint: 'Drag to turn the watch. Turn it over to see the movement, and press the back to swing its rotor.',
  caption: 'Jaeger-LeCoultre Master Control Chronometre Date, 38 mm, in 3D',
};

// The parts, in build order.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],             // mid-case, bezel, crystal, rehaut, crown
  ['dial', () => import('./dial.js'), 'buildDial'],             // dial, its print, the date disc
  ['numerals', () => import('./numerals.js'), 'buildNumerals'], // applied numerals, indices, pearls, emblem, date frame
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],             // case back, its lettering, screws and sapphire
  ['movement', () => import('./movement.js'), 'buildMovement'], // Calibre 899 behind the glass
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'], // both halves, pin 0 to the seam
  ['clasp', () => import('./clasp.js'), 'buildClasp'],          // the hidden butterfly clasp and the seam block
];
// What the group is called when it differs from the part's name (flat.js leaves out groups named back, bracelet, clasp).
const GROUP_NAME = { movement: 'back movement' };
const PUSH = 22;   // rad/s given to the rotor by a press on the back

// ?only=: see above. Read from the page's address, when there is a page.
const only = (() => {
  try {
    const v = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('only');
    return v ? new Set(v.split('-')) : null;
  } catch (e) { return null; }
})();
const wanted = (name) => !only || only.has(name);

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (!wanted(name)) continue;
    try {
      const mod = await load();
      const part = await mod[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own
  // dispose(); the watch's own materials (finish.js) are freed here.
  const dispose = () => {
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  // A press on the case back or on the movement behind its glass gives the rotor a push, as a flick of the wrist
  // does: it turns once or twice and settles.
  const press = [];
  let way = 1;   // one way, then the other
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) {
      if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
    }
  }
  return { group, tick, press, report, dispose };
}
