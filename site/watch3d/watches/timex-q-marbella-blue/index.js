// Q Timex Marbella 40.5 mm, ref. TW2Y81400: all steel, blue dial with cut horizontal grooves, a round brushed bezel with four
// hexagonal bolts and a faceted polished slope, an H-link bracelet that grows out of the case, quartz. The watch for the shared
// stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and research/watch3d/timex-q-marbella-blue.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials; all steel is M.brushed, M.satin, M.polished (or their AO twins). F: this watch's own (finish.js).
// report: plain data the part may add to; a check of its own that fails goes to report.warnings as a line starting with the
// part's name. frozen: the clock is pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and
// band.js (the bracelet); lettering from letters.js. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the flat
// underside of the mid-case, mm. The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names
// contain 'crystal' (a seal is a 'gasket'), each hand is one child of the hands group, and the bracelet, clasp and back are left out.
//
// Who builds which steel:
//   case      the mid-case and its lugs: level top, lug faces, flanks, polished bevels, lug ends, underside, the notch for the first
//             centre plate, the drilled holes, the opening for the back, the flat cut behind the crown; the crown and its stem
//   bezel     brushed upright band, polished slope with its four facets and the cut at 3, brushed flat with the four bolts in their
//             holes, the polished step inside, the gasket; the crystal
//   dial      grooved plate, ring, print, markers with their lume
//   hands     three hands and the pin
//   back      the snap-on back: polished slope with two pry notches, engraved disc
//   bracelet  H links, centre plates (plate 0 with its quick-release spring bar too), pins, the short links' steel is the clasp's
//   clasp     the two short links that hold it, cover with TIMEX and its two push buttons, brackets and folded blades
// Brushing runs from 12 to 6 on the case's top, the lugs, the underside and all the links; along the case on its flanks; round the
// middle on the bezel's flat. The kit's lathe lays its grain round the axis: give flats brushed 12 to 6 planar coordinates.
// For work on one part at a time: ?parts=case,bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'timex-q-marbella-blue',
  name: 'Timex Q Marbella Blue',
  crystal: 'mineral',
  label: '3D model of a Q Timex Marbella in steel, with a horizontally grooved blue dial, a round brushed bezel with four hexagonal bolts, a six-sided crown and an integrated bracelet of H-shaped links. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Q Timex Marbella 40.5 mm, ref. TW2Y81400.',
  views: {   // the kit's directions; distances and targets fitted to this loop so the whole watch is in each
    hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [-2.8, 4.5, -10] },
    front: { dir: [0, 0, 1], dist: 158, target: [2.1, -0.9, 2] },
    side: { dir: [1, 0.06, 0.03], dist: 194, target: [0.2, -1.5, -22.4] },
    back: { dir: [0.6, 0.1, -0.79], dist: 207, target: [-4.4, -3.5, -11.8] },
    clasp: { dir: [0.12, -0.16, -1], dist: 181, target: [5.2, -3, -28.9] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 177, target: [0.6, -5.9, -19.6] },
  },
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
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts') || new URL(first).searchParams.get('only');
    return v ? v.split(/[,-]/).map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);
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
    for (const m of Object.values(F)) if (m && m.isMaterial) { for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap']) if (m[k] && m[k] !== M.brushN && m[k] !== M.brushC) m[k].dispose(); m.dispose(); }
  };
  return { group, tick, press: [], dispose, report };
}
