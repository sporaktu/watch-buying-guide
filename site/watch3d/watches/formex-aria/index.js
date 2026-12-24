// Formex Aria Manufacture Chronometer, Ardesia Grey, ref. 0513.1.5133.100: 40 mm grade 5 titanium, slate dial pleated at
// the hours, small seconds at 6, one-piece-link titanium bracelet, sapphire back over calibre FX01 with its micro-rotor.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/formex-aria.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js): F.ti brushed titanium, F.pol polished titanium, F.copper and so
// on; use F for all the watch's metal. report: plain data the part may add to; a check of its own that fails goes to
// report.warnings as a line starting with the part's name. frozen: the clock is pinned for a picture, so nothing may
// move by dt. Sizes come from dims.js (the head) and band.js (the bracelet), never from a part's own guess where two
// parts meet. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the lower edge of the brushed flank, mm.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each
// hand is one child of the hands group, and the bracelet, clasp and back are left out by their names.
//
// Who builds which metal:
//   case      the mid-case from bezelZ0 down to backPlateZ: brushed top with its crease, chamfers, flanks, under-bevels,
//             lugs with their undersides, the recess between them, the notch at 12 and at 6, the crown with its stem
//   bezel     everything above bezelZ0: bezel, rehaut down to the dial, the front crystal
//   dial      dial, small seconds disc, markers, logo, print
//   hands     three hands and the pin
//   back      the cushion plate, its ring and four screws, the back glass, and calibre FX01 (movement.js)
//   bracelet  the links with their tongues and side screws; the end tabs with their four quick-release pins
//   clasp     the two engraved links at the seam, the folded blades under them, the two push buttons
// For work on one part at a time: ?parts=case,bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'formex-aria',
  name: 'Formex Aria',
  label: '3D model of a Formex Aria in titanium, with a slate-gray dial folded at the hours, copper-colored hands and markers with orange lume, small seconds at 6, a bracelet of one-piece links and a display caseback over a micro-rotor movement. Drag to rotate.',
  hint: 'Drag to rotate. Behind the display caseback, the micro-rotor swings as the watch moves.',
  caption: 'After the Formex Aria Manufacture Chronometer in Ardesia Grey, ref. 0513.1.5133.100.',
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
