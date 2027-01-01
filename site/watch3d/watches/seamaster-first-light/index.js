// The Omega Seamaster Diver 300M Co-Axial Master Chronometer Chronograph 44 mm "007 First Light", ref. 210.32.44.51.01.002,
// on its black, grey and beige NATO strap: what the stage needs to know about it, and the build that assembles its parts and
// drives them. Sources: research/watch3d/seamaster-first-light.md.
//
// The head (case, bezel, dial, hands, back) is drawn in the units of the 42 mm Diver 300M this site already has, and scaled
// here by PLAN to 44 mm; the dial, hands and bezel are raised by RAISE over the deeper chronograph case (dims.js says why).
// The strap is drawn in real millimetres beside it.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, renderer, frozen, report })
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// A part that fails to load or build is left out and named in report.warnings.
//
// Who builds which steel:
//   case.js    mid-case and lugs (brushed), crown and helium valve (polished), the pushers' collars and their ceramic caps,
//              the engravings on the lugs' backs
//   bezel.js   the turning steel ring, the ceramic insert with its enamel scale and lume pip, the crystal and its gasket
//   dial.js    dial, subdials, bronze ring, date frame and disc, markers, print, the wall up to the crystal
//   hands.js   the hands; the stopwatch's three are a group of their own (chrono hands), set by this file
//   back.js    the display back's ring, the sapphire, FIRST LIGHT, the movement
//   strap.js   the two halves of the NATO strap, the spring bars, the keepers, the buckle
//   mark.js    the 007 and its pistol, for the keeper and the back's glass
import * as THREE from '../../vendor/three.module.js';
import { D, PLAN, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeChrono, BEAT } from './chrono.js';

export const about = {
  id: 'seamaster-first-light',
  label: '3D model of a steel dive chronograph with a black wave dial, a bronze-gold counter at 3 o\'clock, a small seconds at 9, a date at 6 and a black ceramic bezel, on a black, grey and beige NATO strap. Drag to rotate.',
  hint: 'Drag to rotate. The chronograph is running: click the pusher at 2 o\'clock to stop or start it, and the one at 4 o\'clock to reset it once stopped. Click or drag the bezel\'s edge to turn it.',
  caption: 'After the Omega Seamaster Diver 300M Chronograph "007 First Light", ref. 210.32.44.51.01.002. 3D model contributed by Polymathical.',
};

// name, loader, the function the file exports, and whether it is part of the scaled head
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase', true],
  ['bezel', () => import('./bezel.js'), 'buildBezel', true],
  ['dial', () => import('./dial.js'), 'buildDial', true],
  ['hands', () => import('./hands.js'), 'buildHands', true],
  ['back', () => import('./back.js'), 'buildBack', true],
  ['strap', () => import('./strap.js'), 'buildStrap', false],
];
const RAISED = new Set(['bezel', 'dial', 'hands']);

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. The stopwatch then rests at zero; otherwise it is running. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const head = new THREE.Group();
  head.name = 'head';
  head.scale.setScalar(PLAN);
  group.add(head);
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);

  // For looking at a part by itself: ?parts=case,back (or case-back) builds only those.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const parts = {};
  for (const [name, load, fn, inHead] of PARTS) {
    if (asked && !asked.split(/[,-]/).includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      if (RAISED.has(name)) part.group.position.z += D.RAISE;
      (inHead ? head : group).add(part.group);
      if (part.chrono) { part.chrono.position.z += D.RAISE; head.add(part.chrono); }
      parts[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(parts);
  const all = Object.values(parts);

  // The stopwatch. The pusher at 2 o'clock starts and stops it, the one at 4 o'clock zeroes it when it is stopped.
  // It is running when the watch appears, so its seconds hand sweeps; in a screenshot (frozen) it rests at zero.
  const chrono = makeChrono({ running: !frozen });
  const pushers = parts.case && parts.case.pushers;
  const hands = parts.hands;
  const PRESS = 0.12;      // seconds a cap stays in after a click
  const state = pushers ? Object.fromEntries(Object.keys(pushers).map(k => [k, { held: false, left: 0, depth: 1, shown: 0 }])) : {};
  const act = { start: () => (chrono.startStop(), 1), reset: () => (chrono.reset() ? 1 : 0.35) };
  const press = all.flatMap(p => p.press || []);
  if (pushers) for (const [name, p] of Object.entries(pushers)) {
    press.push({
      object: p.object,
      down() { const s = state[name]; s.held = true; s.depth = act[name](); s.left = PRESS; },
      up() { state[name].held = false; },
    });
  }
  const show = () => { if (hands && hands.setChrono) { const r = chrono.read(); hands.setChrono(r.seconds, r.minutes, r.hours); } };
  show();

  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    if (pushers) for (const [name, p] of Object.entries(pushers)) {
      const s = state[name];
      s.left = Math.max(0, s.left - (frozen ? 0 : dt));
      const to = s.held || s.left > 0 ? s.depth : 0;
      s.shown = frozen ? to : s.shown + (to - s.shown) * Math.min(1, dt * 24);
      p.set(s.shown);
    }
    show();
    for (const p of all) if (p.tick) p.tick(date, dt, camera);
  };
  const idle = (seconds) => chrono.idle(seconds);
  const dispose = () => { for (const p of all) if (p.dispose) p.dispose(); };
  report.chrono = { beatsPerSecond: BEAT, counters: '60 minutes and 12 hours' };
  return { group, tick, press, idle, dispose, report };
}
