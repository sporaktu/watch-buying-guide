// The Black Bay Chrono: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeChrono } from './chrono.js';

export const about = {
  id: 'black-bay-chrono',
  label: '3D model of a steel chronograph with a pale turquoise dial, two black sub-dials and a black tachymeter bezel, on a five-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the upper pusher to start and stop the stopwatch, the lower one to reset it.',
  caption: 'After the Tudor Black Bay Chrono "Flamingo Blue", ref. M79360N-0024.',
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

const UNSCREW = 0.45;    // seconds a collar takes to unscrew, or to screw back down
const PLUNGE = 0.16;     // seconds a button stays in when a press was queued behind the unscrewing
const REST = 3;          // seconds after the stopwatch is back at zero before the collars screw down again
const BLOCKED = 0.3;     // how far the reset button goes in while the stopwatch runs (it is blocked)

/**
 * frozen: the time is pinned for a screenshot; nothing then moves by dt. The stopwatch stays at zero with both
 * pushers screwed down unless one is pressed, and then collars, buttons and hands jump to where they are going.
 */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  // Night (kit/stage.js, Lume): Tudor's Swiss Super-LumiNova glows green, in the applied markers and the hour and
  // minute hands; the chronograph hands carry none (NOTES.md, Lume). dial.js and hands.js clone M.lume for these.
  M.lume.userData.lume = { color: '#9dff5a', strength: 0.8 };

  // For looking at a part by itself (the case back without the bracelet in the way): ?parts=case,back builds only those.
  const asked = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('parts');
  const only = asked ? asked.split(',') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    const mod = await load();
    const part = await mod[fn]({ M, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`black-bay-chrono: ${name} built nothing`);
    group.add(part.group);
    built[name] = part;
  }

  // The stopwatch. Both pushers are screwed down until one is used, as the watch is worn:
  // - a press on a screwed-down pusher first unscrews its collar, then the button goes in and does its work;
  // - the upper pusher starts and stops the hands, the lower one sends them back to zero. As on the watch, the lower
  //   one is blocked while the hands run: the button gives a little and nothing happens;
  // - a few seconds after the hands are back at zero and let alone, both collars screw down again.
  const chrono = makeChrono();
  const hands = built.hands && typeof built.hands.setChrono === 'function' ? built.hands : null;
  const given = built.case ? built.case.pushers : null;
  if (built.case && !(given && given.start && given.reset)) report.warnings.push('case: no pushers');
  if (built.hands && !hands) report.warnings.push('hands: no setChrono');
  const pusher = (part, act) => ({ part, act, held: false, queued: false, plunge: 0, depth: 1, screw: 0, screwTo: 0, press: 0 });
  const pushers = given && given.start && given.reset ? [
    pusher(given.start, () => (chrono.startStop(), 1)),
    pusher(given.reset, () => (chrono.reset() ? 1 : BLOCKED)),
  ] : [];
  let quiet = 0;   // seconds the stopwatch has sat at zero, stopped, with no pusher held

  const settle = (dt) => {
    const atRest = !chrono.running && !chrono.busy && chrono.elapsed === 0 && pushers.every(p => !p.held && !p.queued && p.plunge <= 0);
    quiet = atRest ? quiet + dt : 0;
    for (const p of pushers) {
      if (atRest && quiet >= REST) p.screwTo = 0;
      p.screw = frozen ? p.screwTo : p.screw + Math.sign(p.screwTo - p.screw) * Math.min(Math.abs(p.screwTo - p.screw), dt / UNSCREW);
      if (p.queued && p.screw >= 1) { p.queued = false; p.depth = p.act(); p.plunge = frozen ? 0 : PLUNGE; }
      p.plunge = Math.max(0, p.plunge - dt);
      const to = p.screw >= 1 && (p.held || p.plunge > 0) ? p.depth : 0;
      p.press = frozen ? to : p.press + (to - p.press) * Math.min(1, dt * 22);
      p.part.set(p.press, p.screw);
    }
  };

  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    settle(frozen ? 0 : dt);
    if (hands) { const shown = chrono.read(); hands.setChrono(shown.seconds, shown.minutes); }
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };

  const press = pushers.map(p => ({
    object: p.part.object,
    down() {
      p.held = true;
      if (p.screw >= 1) p.depth = p.act();
      else { p.screwTo = 1; p.queued = true; }
    },
    up() { p.held = false; },
  }));

  // The stopwatch counts frame by frame, so give it the time it missed while the frame loop was stopped.
  const idle = (seconds) => { chrono.idle(seconds); if (!frozen) settle(seconds); };

  report.parts = Object.keys(built);
  report.chrono = { beatsPerSecond: 8, counterMinutes: 45 };
  return { group, tick, press, idle, report };
}
