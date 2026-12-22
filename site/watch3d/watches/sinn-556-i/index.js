// Sinn 556 I, ref. 556.010: 38.5 mm of satin steel, a gloss black dial with white bars and a date at 3, a glass back over
// the Sellita SW200 with Sinn's rotor, on the solid H-link bracelet with the Quick Adjust clasp. The watch for the
// shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md and research/watch3d/sinn-556-i.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js). report: plain data the part may add to; a check that fails is
// a line in report.warnings starting with the part's name. frozen: nothing may move by dt. Sizes shared by two parts come
// from dims.js (the head) and band.js (the bracelet). Who builds which steel:
//   case.js      flanks, lugs, guards, the ring under the flank, crown       bezel.js  bezel, crystal, the ring round the dial
//   back.js      the screwed back, its engraving and its glass               movement.js  what shows through it
//   bracelet.js  end links, H links, centre pieces and their pins            clasp.js  the folding clasp
// The flat stills read the groups by name: glass is meshes whose names contain 'crystal', each hand is one child of the
// hands group, and the bracelet, clasp and back (the movement is 'back movement') are left out by their names.
// The one thing to press is the back: it gives the rotor a push.
// For work on one part at a time: ?only=case-bezel builds just those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'sinn-556-i',
  name: 'Sinn 556 I',
  label: '3D model of a Sinn 556 I in satin steel: a gloss black dial with white luminous bars and no numerals, a date at 3, a steel bracelet of H-shaped links and a glass back over the self-winding movement, showing the current time. Drag to turn.',
  hint: 'Drag to turn. Press the glass back to spin the rotor.',
  caption: 'After the Sinn 556 I, ref. 556.010.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const GROUP_NAME = { movement: 'back movement' };
const PUSH = 22;   // radians a second: one to two turns before the rotor settles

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
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      console.error(err);
      report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
    }
  }
  report.parts = Object.keys(built);
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const press = [];
  let way = 1;   // one way, then the other
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) {
      if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
    }
  }
  const dispose = () => {
    for (const p of Object.values(built)) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  return { group, tick, press, dispose, report };
}
