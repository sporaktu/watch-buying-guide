// The Stowa Marine Original 41 with Arabic numerals, on the maker's Milanaise bracelet. This file tells the stage what it needs
// to know and puts the parts together.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, S, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
//     M       the kit's materials (kit/materials.js)      F  this watch's own (finish.js)
//     S       solveBand(): where the bracelet, its rows of wire and the clasp's bars lie (band.js)
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   Every size comes from dims.js (D) or band.js (S). A part that finds a figure wrong or missing keeps a local one marked
//   `// NOT IN DIMS:` with its measurement. The group is in the watch's own axes and is not moved.
//   Shared materials and textures are never changed: clone first (and lifted() again, see finish.js).
//
//   case.js      the polished mid-case with its four lugs, z 0 to D.bandTop; the wall inside it, so that no light passes behind
//                the dial; the spring bars, group 'case'
//   crown.js     the crown and its fluted collar at 3 o'clock
//   bezel.js     the polished bezel (D.bezelLine), the wall between dial and crystal, the crystal (meshes named 'crystal...')
//   dial.js      the lacquered dial with its sunk small seconds and all its print, D.dialTop
//   hands.js     group 'hands' with exactly the children 'hour', 'minute', 'seconds' and 'pin'
//   back.js      the screwed back below z 0: ring, eight notches, engraving, its sapphire ('crystal back')
//   movement.js  the Unitas 6498-1, from D.moveTop down to D.moveBottom and below it the wheels, cock and balance
//   bracelet.js  the mesh: rows of wire, the tubes at the lugs, group 'bracelet'
//   clasp.js     the eight bars and the butterfly clasp, group 'clasp'
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { solveBand } from './band.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'stowa-marine-41',
  label: '3D model of a polished steel marine watch with a white lacquer dial, black Arabic numerals, a small seconds dial at 6 and blued hands, on a steel mesh bracelet. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the Stowa Marine Original 41, Arabic numerals.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot. window.WATCH_ONLY ('case-dial') builds only those parts, to look at one by itself. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group(), report = { warnings: [] }, built = {};
  group.name = 'watch';
  const F = makeFinish(M), S = solveBand(), only = globalThis.WATCH_ONLY ? String(globalThis.WATCH_ONLY).split('-') : null;
  report.warnings.push(...checkDims().map((f) => `dims: ${f}`), ...S.failures.map((f) => `band: ${f}`));
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, S, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);
  const parts = Object.values(built);
  return {
    group, press: [], report,
    tick(date, dt, camera) { for (const p of parts) if (p.tick) p.tick(date, dt, camera); },
    dispose() { for (const p of parts) if (p.dispose) p.dispose(); F.dispose(); },
  };
}
