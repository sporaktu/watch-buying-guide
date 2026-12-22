// The Black Bay Pro with the opaline dial: what the stage needs to know about it, and the build that assembles its parts.
//
// Part contract. Every part file exports one function, `buildX({ M, F, renderer, frozen, report })`, returning
// { group, tick?(date, dt, camera), dispose?() }. M is the kit's materials, F this watch's own (finish.js). Units are mm, the
// dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the underside of the mid-case. Shared sizes come from dims.js
// (band.js for the bracelet) and are never repeated or changed in a part file. Every failed check goes to report.warnings.
//
// Which file builds which steel, so nothing is made twice or left out:
//   case.js     mid-case, lugs, crown with its rose, the dark inner wall under the dial. From the underside up to bezelZ0.
//   bezel.js    the fixed bezel with its cut 24-hour scale, the crystal, the ring it stands on and its gasket.
//   dial.js     dial with its print, applied markers, date window and disc, the steel rehaut up to rehautZ.
//   hands.js    GMT, hour, minute and seconds hands, one child each, and the centre stack.
//   back.js     the solid screwed case back: everything below z = 0 inside backR. The lugs' undersides belong to case.js.
//   bracelet.js both end links and all 13 links with their rivets, up to the last pin of each half.
//   clasp.js    the T-fit clasp between those two pins: cover, end piece with the shield catch, blades, slide, spring bars.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'black-bay-pro-opaline',
  label: '3D model of a steel watch with a white opaline dial, black-edged snowflake hands, a yellow 24-hour hand and a fixed steel 24-hour bezel, on a steel bracelet with rivet heads. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Black Bay Pro, ref. M79470-0004.',
  // The kit's opening view looks through the loop at the wrist side of the closed clasp, beside the case at 3 o'clock.
  // This one, 13 degrees round and 14 up, keeps the clasp behind the head.
  views: { hero: { dir: [0.218, 0.242, 0.945], dist: 172, target: [0, 0, -9] } },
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

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);   // tags the lume for the night view, so before any part clones it

  // For looking at a part by itself (the case back without the bracelet in the way): ?parts=case,back builds only those.
  // The page tidies its address before a watch is built, so the address it was opened with is read instead.
  const opened = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name || globalThis.location?.href;
  const asked = opened ? new URL(opened).searchParams.get('parts') : null;
  const only = asked ? asked.split(',') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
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
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
