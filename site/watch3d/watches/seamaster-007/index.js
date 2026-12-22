// The Omega Seamaster Diver 300M 007 Edition, ref. 210.90.42.20.01.001 ("No Time To Die"), on its titanium mesh: what the
// stage needs to know about it, and the build that assembles its parts and drives them. Each part is its own file and
// takes its sizes from dims.js (band.js for the mesh), so the parts meet, and its materials from finish.js.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, renderer, frozen, report })
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
//
// Who owns what where two parts meet:
//   bracelet.js  every coil of the mesh (also those inside the clasp and the free end), the two end bars at the lugs with
//                their spring bars, the eyelets
//   clasp.js     the cover, its push-pieces, the base, the folding blade, and the rounded end bar at CLASP.barY0..barY1
//                that closes the 12 o'clock mesh
//   case.js      mid-case, lugs with their engravings, crown, helium valve, and the closed top under the dial
//   bezel.js     the turning ring with its aluminium scale, the crystal, the gasket
//   dial.js      dial, markers, print, and the wall round the dial up to the crystal
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'seamaster-007',
  label: '3D model of a titanium dive watch with a matt brown dial, cream markers, a broad arrow, a brown bezel ring and a woven titanium mesh bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s scalloped edge to turn it a click, or drag the edge round: it only goes anticlockwise.',
  caption: 'After the Omega Seamaster Diver 300M 007 Edition, ref. 210.90.42.20.01.001.',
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

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const parts = {};
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(',').includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      parts[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(parts);
  const all = Object.values(parts);
  const press = all.flatMap(p => p.press || []);
  const tick = (date, dt, camera) => { for (const p of all) if (p.tick) p.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card or on the page outside its group frees it in its own dispose().
  const dispose = () => { for (const p of all) if (p.dispose) p.dispose(); };
  return { group, tick, press, dispose, report };
}
