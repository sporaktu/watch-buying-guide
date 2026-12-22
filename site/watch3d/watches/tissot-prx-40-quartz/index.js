// The Tissot PRX 40 mm quartz, ref. T137.410.11.041.00, blue dial: what the stage needs to know about it, and the build that
// assembles its parts. What is measured and what is estimated: NOTES.md here and research/watch3d/tissot-prx-40-quartz.md.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Shared sizes come from dims.js (band.js for the bracelet and clasp), lettering from letters.js, steel from M (the kit's,
//   unchanged) and F (finish.js). A part that finds a shared figure wrong uses a local constant marked `// NOT IN DIMS:` with
//   its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//   dial.js and bezel.js also take `model`, a row of MODELS (models.js), and return wear(row), which changes colours in place.
//   A part's own failed check is a line in report.warnings starting with the part's name. Clone a material before changing it.
//   Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the underside of the mid-case in its middle, mm.
//   THREE TONES OF STEEL on every part: brushed (M.brushed, M.brushedAO: UVs in mm / 9 with U along the grain), polished
//   (F.mirror, F.mirrorAO), and dark gaps (F.gap). No two parts meet without an edge that catches light or a gap in shadow.
//   case.js     buildCase      'case'      the mid-case from its arched underside to D.caseTop: level top and sloping lug tops
//                                          brushed 12 to 6 with a crisp fold at bendY, polished chamfer along the long edges, upright flanks brushed
//                                          lengthwise, lug ends, the 12 mm slot for the end link; the crown with its teeth, tube and raised T. Leaves a round
//                                          hole of radius 17.6 above z = 3 for the bezel and dial, and of 18.6 below z = 0.3 for the back.
//   bezel.js    buildBezel     'bezel'     the dark gap over caseTop, the round polished bezel, the crystal (meshes named 'crystal...',
//                                          a seal ring if any named '... gasket'), the steel rehaut from D.dialZ up.
//   dial.js     buildDial      'dial'      the sunray field, the plain minute ring, all print, the applied markers with their
//                                          lume, the date window's walls and the date disc (its numeral follows tick's date).
//   hands.js    buildHands     'hands'     one child per hand ('hour', 'minute', 'seconds') plus 'post'; each hand turns only by
//                                          rotation.z = -angle. A quartz watch: the seconds hand steps once a second.
//   back.js     buildBack      'back'      z < 0.3 inside D.ringR: the polished ring under the case, the gap, the closed back with its
//                                          band, slope and engraved plate. Built facing +Z in a group turned half a turn about Y, so what the
//                                          picture shows at (right, up) is at x = right, y = up inside that group.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. Both end links, all full
//                                          links and half links of both halves, from solveBand(). Stops at the last pin of each half.
//   clasp.js    buildClasp     'clasp'     the last link of each half (TISSOT one side of the seam, 1853 the other), the two push
//                                          buttons, and the folding blades inside.
// The flat stills (site/watch3d/flat.js) read the groups by name and leave out back, bracelet and clasp.
// For working on some parts alone: ?only=case-dial in the page's address (names joined by hyphens).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { MODELS, axes, models } from './models.js';

export const about = {
  id: 'tissot-prx-40-quartz',
  label: '3D model of a steel Tissot PRX 40 mm quartz watch with a flat brushed case that runs into its steel bracelet, a round polished bezel, a dark blue sunray dial with slim lit markers and a date at 3, and hands showing the current time. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tissot PRX 40 mm quartz, ref. T137.410.11.041.00.',
  options: { axes, models },   // the five dials sold on this case and bracelet: models.js
  views: {   // the whole watch in the frame: the kit's own hero and back cameras cut the bracelet's end
    hero: { dir: [0.38, 0.41, 0.83], dist: 176, target: [-0.6, 3.4, -10.5] },
    back: { dir: [0.6, 0.1, -0.79], dist: 188, target: [-5.4, -1.3, -12.7] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** ?only=case-dial in the address builds only those parts; anything else builds them all. */
function wanted() {
  const opened = globalThis.performance?.getEntriesByType?.('navigation')[0]?.name || '';   // the page has tidied its address by now
  const only = /[?&]only=([a-z-]+)/.exec(opened), names = only ? only[1].split('-') : [];
  return PARTS.some(p => names.includes(p[0])) ? PARTS.filter(p => names.includes(p[0])) : PARTS;
}

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false, model = null }) {
  const find = (m) => MODELS.find(r => r.ref === (m && m.ref ? m.ref : m));
  let row = find(model) || MODELS[0];
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) }, F = makeFinish(M, renderer), built = {};
  for (const [name, load, fn] of wanted()) {
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report, model: row });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, frozen ? 0 : dt, camera); };
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  // Another dial on the same watch: only colours change, so nothing is built again and nothing can fail half way.
  const setModel = async (ref) => {
    const next = find(ref);
    if (!next) return false;
    row = next;
    for (const p of Object.values(built)) if (p.wear) p.wear(row);
    return true;
  };
  return { group, tick, press: [], dispose, report, setModel, get model() { return row.ref; } };
}
