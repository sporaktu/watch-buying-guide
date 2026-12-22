// Bulgari Octo Finissimo Automatic, reference 103297: satin-polished steel, 40 mm by 6.40 mm, black matte dial, hands and
// applied marks in polished rhodium, small seconds between 7 and 8, integrated steel bracelet with a folding clasp, calibre
// BVL 138 with its platinum micro-rotor behind a sapphire back.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/octo-finissimo.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one function:
//   export (async) function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js); steel is always F's, never M's. report: plain data; a part's own
// failed check is a line in report.warnings starting with the part's name. frozen: the clock is pinned for a picture and
// nothing may move by dt. Sizes come from dims.js (the head) and band.js (the bracelet), letters from logo.js, and faces
// are made with solid.js. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the flat underside of
// the case, mm. Part of a watch seen from behind: draw it as it is, with its outside facing -Z; do not mirror letters by
// hand, use logo.js's `behind`.
// Who builds what (the seams):
//   case      the mid-case between z = 0 and its brushed top at topZ, corners, lugs with their S-curved undersides, the
//             notches for the bracelet's tabs, the hoods at 12 and 6, and the crown with its tube. Open through the middle:
//             inside r 18.6 it stops at a plain wall. Not the underside plate (back.js) inside |x|, |y| of the flat.
//   bezel     the polished octagon from octZ0 up, the bezel and its polished band, the crystal ('crystal ...' meshes).
//   dial      the blasted ring round the opening, the dial, its applied and printed marks, everything from dialUnder to
//             markTop and up to flangeZ.
//   hands     hour, minute, seconds (children of the group named so) and the cap.
//   back      the case's flat underside (z = 0 plane) out to the lugs' feet, its engravings, the eight screws, the
//             opening's wall and the back crystal ('crystal back').
//   movement  calibre BVL 138, between moveZ0 and moveZ1, inside moveR, and its rotor.
//   bracelet  both halves from the end links (with their tabs) to the last pins, from solveBand().
//   clasp     the two halves between the last pins and the seam, their engraving, the blades under them.
// The stage and the flat stills read the groups by name: the flat drawing leaves out names holding back, bracelet, clasp.
// ?parts=case,bezel in the address builds only those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'octo-finissimo',
  name: 'Bulgari Octo Finissimo Automatic',
  label: '3D model of a Bulgari Octo Finissimo Automatic in satin-polished steel, 40 millimetres across and 6.4 thick: an eight-sided case of many facets under a round bezel, a matte black dial with applied polished markers and small seconds, an integrated steel bracelet, and hands showing the current time',
  hint: 'Drag to turn the watch. Turn it over to see the movement and its micro-rotor, and press the back to set the rotor turning.',
  caption: 'Bulgari Octo Finissimo Automatic, in 3D',
};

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
const GROUP_NAME = { movement: 'back movement' };   // so that the flat drawing leaves it out
const PUSH = 16;   // rad/s given to the micro-rotor by a press on the back

function partsAsked() {
  try {
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts');
    return v ? v.split(',').map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer), built = {}, only = partsAsked();
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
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
  // The stage frees the group; a part frees what it keeps outside it, and the finishes free their room.
  const dispose = () => {
    for (const p of Object.values(built)) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    F.dispose();
  };
  // A press on the case back or the movement sets the micro-rotor turning, one way and then the other.
  const press = [];
  let way = 1;
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
  }
  return { group, tick, press, report, dispose };
}
