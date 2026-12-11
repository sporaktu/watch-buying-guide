// The Portugieser Chronograph: what the stage needs to know about it, and the build that assembles its parts and
// drives them. Each part is its own file and takes its sizes from dims.js (band.js for the strap), so the parts meet.
//
// The contract between this file and a part:
//   export async function build<Part>({ M, F, renderer, frozen, report })
//     M         the kit's materials (kit/materials.js); F this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera) } and, in addition:
//     case      pushers: { start, reset }. Each is a Group whose own +Z axis points outward along the pusher, with
//               userData.moving set to the child Group that holds everything that travels when it is pressed (cap and
//               stem). This file slides `moving` along -Z by up to D.pusherTravel and treats a press anywhere on the
//               pusher group, unseen meshes included, as a press of the pusher.
//     hands     chrono: { running, elapsed, toggle(), reset() }. toggle() starts or stops it; reset() does nothing
//               and returns false while it runs, and otherwise sends the hands home and returns true.
//     back      follow(chrono): takes the chronograph the pushers work, so that the column wheel and the levers
//               behind the glass answer them.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'portugieser-chrono',
  name: 'IWC Portugieser Chronograph',
  label: '3D model of a steel chronograph with a silver dial, blue numerals and hands, on a brown alligator strap. Drag to turn.',
  hint: 'Drag to turn. Press the upper pusher to start and stop the stopwatch, the lower one to reset it.',
  caption: 'After the IWC Portugieser Chronograph, ref. IW371605.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['numerals', () => import('./numerals.js'), 'buildNumerals'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];

/** frozen: the time is pinned for a screenshot; the chronograph is then at rest at zero and no pusher moves. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }

  // The chronograph. The upper pusher starts and stops it; the lower one sends the hands back to zero, and as on the
  // watch does nothing while it runs. It is at rest when the watch first shows.
  const chrono = built.hands ? built.hands.chrono : null;
  const pushers = built.case && built.case.pushers ? built.case.pushers : null;
  if (chrono && built.back && built.back.follow) built.back.follow(chrono);
  const held = [];
  const press = [];
  if (pushers) {
    for (const [key, act] of [['start', () => chrono && chrono.toggle()], ['reset', () => chrono && chrono.reset()]]) {
      const object = pushers[key];
      if (!object || !object.userData.moving) { report.warnings.push(`case: no ${key} pusher to press`); continue; }
      const state = { object, pressed: false, travel: 0 };
      held.push(state);
      press.push({ object, down() { state.pressed = true; act(); }, up() { state.pressed = false; } });
    }
  }

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    // A pressed pusher travels in, and springs back out when let go.
    for (const s of held) {
      const target = s.pressed ? 1 : 0;
      s.travel = frozen ? target : s.travel + (target - s.travel) * Math.min(1, dt * 22);
      s.object.userData.moving.position.z = -D.pusherTravel * s.travel;
    }
  };

  // The page was hidden for this long: a running chronograph has kept running.
  const idle = (seconds) => { if (chrono && chrono.running) chrono.elapsed += seconds; };

  report.parts = Object.keys(built);
  return { group, tick, press, idle, report };
}
