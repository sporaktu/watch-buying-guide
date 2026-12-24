// The Oris ProPilot X Kermit Edition, ref. 01 400 7778 7157-Set: what the stage needs to know about it, and the build
// that assembles its parts. Every part takes its sizes from dims.js (band.js for the bracelet) and its materials from
// finish.js, so parts built separately meet and match.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, renderer, frozen, report })
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js)
//     frozen    true when the page pinned the time: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
//
// Who builds which metal:
//   case.js      mid-case, lugs, crown guards, crown with its raised ORIS
//   bezel.js     toothed bezel, brushed ring, crystal, green rehaut
//   dial.js      dial, print, lume blocks, date window and date disc (its tick turns the disc)
//   hands.js     hour, minute and seconds hands and the cap; the group is named `hands`
//   back.js      the back's toothed ring, engraved ring with six notches, back glass
//   movement.js  calibre 400 behind that glass, with its rotor
//   bracelet.js  end links and links. Not async: the loop check runs it in node, so it paints no canvas
//   clasp.js     cover marked LIFT, side rails, blades and hinge
//
// The date disc carries plain numerals 1 to 31. On the real watch the 1st is a picture of Kermit; that artwork is not
// reproduced here (NOTES.md).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'oris-propilot-x-kermit',
  label: '3D model of a brushed titanium watch with a bright green dial, white baton markers, a date at 6 o\'clock, a toothed bezel and a titanium bracelet. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Oris ProPilot X Kermit Edition, ref. 01 400 7778 7157-Set.',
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

/** ?parts=case,back builds only those, for looking at a part by itself. Read from the address the page was opened with. */
function partsAsked() {
  const nav = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const list = nav && nav.name.includes('?') ? new URL(nav.name).searchParams.get('parts') : null;
  return list ? list.split(',') : null;
}

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M), asked = partsAsked(), built = {};
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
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
  const dispose = () => { for (const p of all) if (p.dispose) p.dispose(); };
  return { group, tick, press: all.flatMap(p => p.press || []), dispose, report };
}
