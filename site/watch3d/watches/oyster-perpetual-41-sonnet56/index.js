// The Oyster Perpetual 41 (ref. 124300-0005), Claude Sonnet 5.6 build: what the stage needs to know about it, and
// the build that assembles its parts and drives them.
//
// The part contract. Every part file exports one function:
//     export async function build<Part>({ M, renderer, frozen, report }) -> { group, tick?, dispose? }
//     (bracelet.js's buildBracelet is NOT async: the loop check runs it in node with no M.)
//   M         the kit's materials (kit/materials.js), already lume-tagged by this file
//   frozen    the time is pinned for a screenshot: nothing may move by dt
//   report    push failed checks to report.warnings (strings, prefixed with the part's name)
//   group     named after the part; a crystal mesh is named crystal...
//   tick(date, dt, camera)   only the hands (seconds at 8 steps a second) need it
// Frame: mm, +x = 3 o'clock, +y = 12 o'clock, +z out of the dial. All shared figures are in dims.js (read only);
// if one is wrong, put a local `// NOT IN DIMS: ...` constant in your file and report it.
//
// Who builds which steel:
//   case.js      mid-case with its curved polished flanks and brushed lug tops (lugTop/lugUnder/flankX in dims.js),
//                the seat the bezel sits on (seatR, up to bezelZ0, a dark shadow gap), the bore walls inside the dial
//                opening (below dialZ), the crown (crownX0..crownX1, teeth, coronet in relief, short bar) and its tube.
//   bezel.js     the domed, polished bezel (bezelZ0..bezelTop), the engraved rehaut (dialR..rehautR, dialZ..rehautZ,
//                "ROLEX" repeated with a coronet at 12), the gasket and the sapphire crystal (mesh name "crystal...").
//   dial.js      the dial plate (z = dialZ, radius dialR): green gloss, printing, minute track, applied markers and
//                the applied coronet at 12.
//   hands.js     hour, minute and seconds hands, their tubes and the cap. Group named "hands", one child per hand.
//   back.js      everything under z = caseBottom: the polished taper, the fluted ring, the flat back.
//   bracelet.js  both halves of the bracelet including the end links at the lugs; plan from band.js.
//   clasp.js     the Oysterclasp at the loop's seam (band.js solveBand().L.seam), with cover, coronet, blades,
//                hinge and safety catch.
// The coronet is traced once in coronet.js: every part that needs it uses that outline.

import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { tagLume } from './finish.js';
import { polishTent, softRoom } from './tent.js';

export const about = {
  id: 'oyster-perpetual-41-sonnet56',
  label: '3D model of a steel watch with a glossy green dial, baton hour markers, a smooth domed bezel and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300.',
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

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map((f) => `dims: ${f}`) };
  tagLume(M);
  const tent = polishTent(renderer);   // what the mirror polish reflects: see tent.js
  const soft = softRoom(renderer);     // and what the satin-polished bracelet sides reflect
  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report, tent, soft });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
