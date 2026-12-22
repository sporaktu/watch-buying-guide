// The Tudor Pelagos 39, ref. 25407N: what the stage needs to know about it, and the build that assembles its parts and
// drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet,
// and its materials from finish.js.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'pelagos-39',
  label: '3D model of a satin titanium dive watch with a black dial, square markers, snowflake hands, one red line of print, a black ceramic bezel and a three-row titanium bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Pelagos 39, ref. 25407N.',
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
  const built = {};
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(',').includes(name)) continue;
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
  const press = Object.values(built).flatMap(p => p.press || []);
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
