// The Datejust 36 (ref. 126233-0017): what the stage needs to know about it, and the build that assembles its
// parts and drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet),
// so the parts meet. Nothing here is pressed or turned by the reader: the bezel is fixed, the crown is screwed
// down. The only things that move are the three hands and the date disc, which hands.js and dial.js set from
// the time they are given. This dial has no lume: the diamond markers and the gold hands do not glow, so no
// material is tagged (see NOTES.md, Lume).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';

export const about = {
  id: 'datejust-126233',
  label: '3D model of a two-tone steel and yellow gold watch with a champagne dial set with diamond hour markers, a fluted gold bezel and a five-row Jubilee bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Datejust 36, ref. 126233-0017.',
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

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  const dispose = () => { for (const part of Object.values(built)) if (part.dispose) part.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
