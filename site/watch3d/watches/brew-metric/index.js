// The Brew Metric Retro Dial: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), its materials from finish.js and
// the coffee bean from emblem.js, so the parts meet and match.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, chrono, renderer, frozen, report })      (async allowed, but not for bracelet.js)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). Steel is F.polished, F.brushed, F.satin
//     chrono    the stopwatch (chrono.js); this file moves it on by dt before any part's tick
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// Which file builds what (nothing else may build it, so that no metal is made twice and none is left out):
//   case.js      the mid-case from z 0 to D.deckZ: deck, polished bevel, flank, the bevel under it, underside, lugs and the
//                slots between them; a floor so no light passes behind the dial; spring bars; the crown with its slots and
//                bean; the two pushers (they call chrono.startStop and chrono.reset and are its press entries)
//   bezel.js     the brushed cushion bezel from D.bezelFoot up, the polished frame inside it (D.flange...), the crystal
//                (meshes named 'crystal...') and the dark line of its seat ('gasket ...')
//   dial.js      the black dial, the seconds ring round it, markers, lume dots, both counters, the date, the bean at 3
//   hands.js     a group named 'hands' with hour, minute and running seconds; beside it the two stopwatch hands and the pin
//   back.js      everything below z 0 at the back: walls, rim, screws, wording, ribs, ring and bean
//   bracelet.js  both halves' links and the bar between the lugs, on band.js
//   clasp.js     the folding clasp: cover with its bean, side walls, push-buttons, blades, from the last pins on
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeChrono, BEAT } from './chrono.js';

export const about = {
  id: 'brew-metric',
  label: '3D model of a small steel cushion-shaped chronograph with a matt black dial, a teal seconds ring with a yellow stretch from 25 to 35 seconds, two silver counters and yellow and orange hands, on a steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the upper pusher to start and stop the stopwatch, the lower one to set it back to zero.',
  caption: 'After the Brew Metric Retro Dial, ref. METRIC-BLK.',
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
  const F = makeFinish(M, renderer), chrono = makeChrono(), parts = {};
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const query = opened && opened.name.includes('?') ? new URL(opened.name).searchParams : null, asked = query && (query.get('parts') || query.get('only'));
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(/[,-]/).includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, chrono, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      parts[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const all = Object.values(parts);
  report.parts = Object.keys(parts);
  report.chrono = { stepsPerSecond: BEAT, counter: '60 minutes' };
  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    for (const p of all) if (p.tick) p.tick(date, dt, camera);
  };
  // Time that passed while no frames were drawn: a running stopwatch kept counting.
  const idle = (seconds) => { if (!frozen) chrono.idle(seconds); };
  const dispose = () => { for (const p of all) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, idle, press: all.flatMap(p => p.press || []), dispose, report };
}
