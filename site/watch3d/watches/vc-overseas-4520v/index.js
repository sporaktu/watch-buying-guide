// The Vacheron Constantin Overseas 4520V/210A-B128: what the stage needs to know about it, and the build that assembles
// its parts and drives them.
//
// THE PART CONTRACT. Each part file exports build<Part>({ M, F, renderer, frozen, report }) and returns
//   { group, tick?(date, dt, camera), dispose? }
// M is the kit's materials (shared, never changed or disposed), F is finish.js's (shared by this watch's parts). Sizes come
// from dims.js, the chain from band.js, the cross from emblem.js, letters from engrave.js. A failed check in a part goes to
// report.warnings with the part's name in front. When frozen, nothing moves by dt.
//   case      mid-case with lugs and slots, crown (M.brushed top, underside and lug backs; M.polished bevels, flanks, crown)
//   bezel     base ring, six-tab bezel, crystal (F none; crystal meshes named crystal...)
//   dial      flange, dial, track, applied markers, cross, print, date window and disc (F.sun, F.track, F.velvet; M.lume)
//   hands     group named hands with children hour, minute, second (F.whiteGold; M.lume in hour and minute only)
//   back      ring, sapphire and, through movement.js's buildMovement, calibre 5100 and its rotor
//   bracelet  links, screws, the levers under the first links; clasp: the cover, its push-buttons and blades
// Bracelet and clasp together are what the watch wears; a strap would take their place as one set.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'vc-overseas-4520v',
  label: '3D model of a steel Vacheron Constantin Overseas with a blue sunburst dial, a six-notched bezel, a steel bracelet and a glass back. Drag to turn.',
  hint: 'Drag to turn. The back is glass.',
  caption: 'After the Vacheron Constantin Overseas self-winding, ref. 4520V/210A-B128.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
const WORN = [
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  // Night: the blue-green of the maker's lume in the markers, the hour hand and the minute hand, sampled on a dealer's
  // picture in the dark. Set before any part clones M.lume.
  M.lume.userData.lume = { color: '#20d0c8', strength: 1 };
  M.lume.color.set(0xf3f5f4);   // by day the inlays are plain white, not the kit's cream
  const F = makeFinish(M), built = {};
  for (const [name, load, fn] of [...HEAD, ...WORN]) {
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
  report.parts = Object.keys(built);
  const each = Object.values(built);
  return {
    group,
    tick(date, dt, camera) { for (const p of each) if (p.tick) p.tick(date, dt, camera); },
    press: [],
    dispose() { for (const p of each) if (p.dispose) p.dispose(); for (const m of Object.values(F)) if (m && m.dispose && m !== M.rhodium) m.dispose(); },
    report,
  };
}
