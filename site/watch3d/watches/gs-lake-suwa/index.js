// The Grand Seiko Evolution 9 Spring Drive 5 Days "Lake Suwa", SLGA021: what the stage needs to know about it, and the
// build that assembles its parts and drives them.
//
// Part contract. Every part file exports one function, `buildX({ M, F, renderer, frozen, report })`, returning
// { group, tick?(date, dt, camera), ... }. M is the kit's materials, F this watch's own (finish.js). Units are mm, the
// dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the lower edge of the mid-case. Shared sizes come from
// dims.js (band.js for the bracelet) and are never repeated or changed in a part file. A check of your own that fails
// goes into report.warnings.
//
// Which file builds which steel, so nothing is made twice or left out:
//   case.js     mid-case, collar, lugs, crown with its raised GS, the front crystal and what it stands on, the dark
//               inside under the dial. Everything from z = 0 (the lugs reach lower) up to the bezel's underside.
//   bezel.js    the fixed bezel: upright wall, wide polished slope, flat brushed ring, bright inner lip.
//   dial.js     the wave-pressed dial, flange ring with the minute ticks, markers, applied GS, print, date.
//   hands.js    hour, minute and seconds hands, one child each, and the centre cap. The seconds hand GLIDES.
//   movement.js calibre 9RA2 as seen from the back: bridge, jewels, screws, reserve indicator, rotor. Between moveZ0
//               and moveZ1, inside moveR.
//   back.js     the screwed ring with its engraving and notches, the back crystal with the lion. Everything below z = 0.
//   bracelet.js both end links and all links, short links included, up to pin 7 of each half.
//   clasp.js    cover with the raised GS, both U-shaped end pieces, push buttons, folding blades.
//   emblem.js   no part: the outlines of GS, the blackletter "Grand Seiko" and the lion, for whoever needs them.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'gs-lake-suwa',
  label: '3D model of a steel watch with a dark blue rippled dial, broad faceted hands and a date at 3, on a steel bracelet, with the movement showing through the back. Drag to turn.',
  hint: 'Drag to turn. The seconds hand glides without ticking. Turn the watch over: the winding rotor hangs as it would, and pressing it sends it round.',
  caption: 'After the Grand Seiko Evolution 9 Spring Drive 5 Days, ref. SLGA021.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the rotor hangs at rest). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);

  // For looking at a part by itself (the movement without the bracelet in the way): ?parts=movement,back builds only
  // those. The page tidies its address before a watch is built, so the address it was opened with is read instead.
  const opened = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name || globalThis.location?.href;
  const asked = opened ? new URL(opened).searchParams.get('parts') : null;
  const only = asked ? asked.split(',') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    const mod = await load();
    const part = await mod[fn]({ M, F, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`gs-lake-suwa: ${name} built nothing`);
    part.group.name = name;
    group.add(part.group);
    built[name] = part;
  }
  const ticking = Object.values(built).filter(p => p.tick);
  report.parts = Object.keys(built);

  // Pressing the rotor, seen through the back, pushes it; it swings and settles again.
  const press = [], rotor = built.movement?.group.getObjectByName('rotor');
  if (rotor && built.movement.spin) press.push({ object: rotor, down() { built.movement.spin(); }, up() {} });
  else if (built.movement) report.warnings.push('movement: no rotor to press');
  return {
    group, press, report,
    tick(date, dt, camera) { for (const part of ticking) part.tick(date, dt, camera); },
  };
}
