// The Universal Genève Polerouter Date in steel with the blue dial, ref. UGPO002: what the stage needs to know about it, and
// the build that assembles its parts. Nothing on it is pressed or turned by the reader.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and the clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//     M       the kit's materials (kit/materials.js).
//     F       this watch's own (finish.js), grouped there by the part that uses them. Clone before changing one.
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Parts that meet overlap by 0.2 mm.
//
//   case.js     'case'      mid-case and four lugs: polished tops (lugTop) rolling over the edge, brushed flanks (flankX, lugUnder);
//                           the wall between the lugs at |y| = D.wallY; the fluted crown on its tube. Open inside D.seatR.
//   bezel.js    'bezel'     polished ring D.bezelZ0 to D.bezelTop; the domed sapphire (meshes named 'crystal...').
//   dial.js     'dial'      blue disc with its four quarters and crosshair, print, ribbed ring, markers, date frame and date disc.
//   hands.js    'hands'     one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   back.js     'back'      screwed ring, z <= 0 inside D.backRingR down to D.backZ; its sapphire (named 'crystal...').
//   movement.js 'movement'  calibre UG-110 between D.moveZ0 and D.moveZ1, r <= D.moveR, with the turning micro-rotor.
//   bracelet.js 'bracelet'  NOT async, loads in node with no M and no F, fills report.bracelet. Both halves and end links.
//   clasp.js    'clasp'     the folded butterfly clasp, between pin N of one half and pin N of the other.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeRooms } from './rooms.js';

export const about = {
  id: 'ug-polerouter',
  label: '3D model of a steel watch with a blue dial crossed by two fine lines, a ribbed steel ring with bar markers, a date at 3 and a four-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the Universal Genève Polerouter Date, ref. UGPO002.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const rooms = makeRooms(renderer), F = makeFinish(M, rooms), built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  group.traverse(o => { const fill = F.fills.get(o.material); if (fill) o.onBeforeRender = fill; });
  report.parts = Object.keys(built);
  const each = (what, ...args) => { for (const p of Object.values(built)) if (p[what]) p[what](...args); };
  return {
    group, press: [], report,
    tick: (date, dt, camera) => each('tick', date, dt, camera),
    // The stage frees the group. What was made outside it is freed here.
    dispose: () => { each('dispose'); rooms.dispose(); for (const t of F.own) t.dispose(); },
  };
}
