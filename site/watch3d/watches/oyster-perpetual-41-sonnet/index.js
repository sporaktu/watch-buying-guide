// The Rolex Oyster Perpetual 41 in Oystersteel with the green dial (ref. 124300, the -0005 dial): what the stage needs to know
// about it, and the build that assembles its parts and drives them.
//
// PART CONTRACT. Each part is its own file, takes its sizes from dims.js (band.js for the bracelet), and is built in its own
// group. Which file builds which piece, and which steel it is:
//   case.js      group 'case'     mid-case (monobloc: flanks, lugs, lug holes), fluted screw-down Twinlock crown with the coronet
//                                 on its end. Steel: polished flanks and lug sides (gridGeo/lathe), brushed lug tops.
//   bezel.js     group 'bezel'    the smooth domed polished bezel; the sapphire crystal (meshes named crystal*, two additive
//                                 shells); the gasket ring under the crystal's edge. Steel: polished.
//   dial.js      group 'dial'     the green lacquer dial (one painter, run twice), its printed wording and minute track, the
//                                 applied coronet at 12, the applied batons and double batons with their lume inlays, the
//                                 rehaut with ROLEX engraved round it.
//   hands.js     group 'hands'    hour and minute batons, the seconds hand with its tail, the centre cap; tick() sets them.
//   back.js      group 'back'     the screw-down case back (fluted ring, flat centre) and its engraving, seen from below.
//   bracelet.js  group 'bracelet' the three-piece Oyster bracelet, built from band.js's solved loop (BRACELET = BAND).
//   clasp.js     group 'clasp'    the folding Oysterclasp at the seam: cover with the coronet, blades, hinge, catch.
// Nothing here is pressed or turned by the reader: no date, no turning bezel, a screwed-down crown. The only things that
// move are the three hands, which hands.js sets from the time it is given. The emblem for every coronet is emblem.js.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'oyster-perpetual-41-sonnet',
  label: '3D model of a plain steel watch with a smooth domed bezel, a green dial with plain white bars for hours and a three-link steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300 (green dial, -0005).',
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
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  // Night: the lume tag is set once, in finish.js; F is this watch's own materials (the dial's lacquer and its print).
  const F = makeFinish(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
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

  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); };

  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
