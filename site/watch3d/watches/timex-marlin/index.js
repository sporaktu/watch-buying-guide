// The Timex Marlin 1965 Reissue Hand-Wound, ref. TW2R47900, assembled from its parts.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, D, S, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
//     M       the kit's materials (kit/materials.js)      F  this watch's own (finish.js). Which part uses which is said there
//     D       dims.js: every size. A part that finds a figure wrong or missing keeps a local one marked `// NOT IN DIMS:` with its measurement
//     S       solveStrap(D): where the strap, its holes, loops and buckle lie
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   The group is in the watch's own axes (dims.js) and is not moved. Shared materials and textures are never changed: clone first.
//   Every word comes from lettering.js, every numeral from numerals.js. No part draws a letter of its own.
//
//   case.js    the mid-case from z 0 up to the slope's inner edge (D.lipR, D.lipZ), the four lugs with their spring-bar holes, the crown's recess, the
//              spring bars, an inside that lets no light through behind the dial. Polished all over
//   crown.js   the crown at D.crownX0..X1: teeth and a plain domed cap
//   bezel.js   what stands inside the slope: the steel ring round the dial, the crystal's foot, the domed acrylic crystal (meshes named 'crystal...')
//   back.js    the snap back from D.backR down to D.backZ with its stamped words
//   dial.js    the silver dial with its rolled rim, pressed numerals and bars, and all print
//   hands.js   group 'hands' with exactly the children 'hour', 'minute', 'seconds' and 'cap'
//   strap.js   both leathers, loops, stitches; buckle.js the pin buckle with its bar and tang
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { solveStrap } from './band.js';

export const about = {
  id: 'timex-marlin',
  crystal: 'acrylic',
  label: '3D model of a small polished steel watch with a high domed crystal, a silver sunray dial, tall black 1960s numerals at the even hours with black batons between them, and thin black hands, on a glossy black strap with a small-scale lizard pattern. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the Timex Marlin 1965 Reissue Hand-Wound, ref. TW2R47900.',
  // the strap is as long as a 193 mm wrist needs: the kit's own hero and back views cut it off at the edge
  views: { hero: { dir: [0.38, 0.41, 0.83], dist: 166, target: [0, 6, -12] }, back: { dir: [0.6, 0.1, -0.79], dist: 198, target: [-8, -1.7, -14.2] }, clasp: { dir: [0.12, -0.16, -1], dist: 178, target: [1.5, -0.4, -30] } },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];

/** The address's ?parts=case-back builds only those, for looking at one part by itself. */
function askedParts() {
  const nav = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const list = nav && nav.name.includes('?') ? new URL(nav.name).searchParams.get('parts') : null;
  return list ? list.split(/[,-]/) : null;
}

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const F = makeFinish(M), S = solveStrap(D), asked = askedParts(), built = {};
  const report = { warnings: [...checkDims().map((f) => `dims: ${f}`), ...S.failures.map((f) => `strap: ${f}`)] };
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, D, S, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);
  const all = Object.values(built);
  const tick = (date, dt, camera) => { for (const p of all) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { for (const p of all) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, press: [], report, dispose };
}
