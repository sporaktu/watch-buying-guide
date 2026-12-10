// The Explorer: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
// Nothing on this watch is pressed or turned by the reader: no date, no turning bezel, a screwed-down crown. The only
// things that move are the three hands, which hands.js sets from the time it is given.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';

export const about = {
  id: 'explorer',
  label: '3D model of a plain steel watch with a black dial, large 3, 6 and 9 numerals and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Explorer, ref. 124270.',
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

const STRICT = false;

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error(`explorer: ${name} built nothing`);
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      // WHILE THE PARTS ARE BEING BUILT SIDE BY SIDE: a part that fails is left out and reported, so the others can
      // still be seen. The shot tool fails on the warning. STRICT is set once the parts are in.
      if (STRICT) throw err;
      console.warn(`explorer: ${name} failed`, err);
      report.warnings.push(`${name}: failed to build: ${err && err.message}`);
    }
  }

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const part of Object.values(built)) if (part.dispose) part.dispose(); };

  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
