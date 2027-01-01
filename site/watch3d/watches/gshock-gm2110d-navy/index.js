// The Casio G-Shock GM-2110D-2B: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), its lettering from letters.js.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, renderer, frozen, report })   (buildBracelet must not be async: it also runs in node)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). Never change a shared one: clone it.
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line of text for every check of its own that fails
//   returns { group, tick?(date, dt, camera, state), dispose?() }. The group is in the watch's axes and is not moved.
//   state     what the module shows now: { view (module5611.js), hour, minute, day (0 is Sunday), light (0 to 1), flat }. Angles in
//             degrees clockwise from 12. light is the LED. flat: the page is baking the still dial, see below.
//
//   case.js      the steel cover under the ring, with skirt, lugs, ribs, guards and screws; the resin case under it. Returns also
//                `buttons`: { A, B, C, D }, each { object, axis } with axis the unit vector it slides out along.
//   bezel.js     the octagon ring with its engraving, the black ring round the glass, the glass (named 'crystal').
//   dial.js      field, step ring, flange, markers, lume, print, LED window; its light by state.light. Open where the day dial and
//                the LCD lie.
//   subdial.js   the day dial at 9: snailed disc, black day ring with its letters, collar, the black hand turned by state.day.
//   lcd.js       the display: ground, segments drawn from state.view, its frame's shadow, its light.
//   hands.js     group 'hands', two children 'hour' and 'minute', each turned only by rotation.z.
//   back.js      the steel back with its engraving and four screws.
//   bracelet.js  end links, links and clasp links. Exports BRACELET and fills report.bracelet from solveBand().
//   clasp.js     the cover, its pushers and blades.
// A part that fails to load or build is left out and named in report.warnings, so that the others can still be looked at.
//
// The still dial (watch3d/flat.js) is one baked picture under turning hands, and is baked again only when the day changes. Its camera
// is orthographic; then the hands run steadily, the baked LCD shows the date alone, and its seconds are 14 pieces that lcd.js makes and
// the still dial shows by the clock.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeModule, handAngles } from './module5611.js';

export const about = {
  id: 'gshock-gm2110d-navy',
  crystal: 'mineral',
  label: '3D model of an octagonal steel G-Shock with a navy dial, two hands, a day subdial, a small live digital display and a brushed steel bracelet. Drag to rotate.',
  hint: 'Drag to rotate. Click the four buttons: light at 2, mode at 8, start at 4, adjust at 10.',
  caption: 'After the Casio G-Shock, ref. GM-2110D-2B.',
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['subdial', () => import('./subdial.js'), 'buildSubdial'],
  ['lcd', () => import('./lcd.js'), 'buildLcd'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const NAMES = { A: 'adjust', B: 'light', C: 'mode', D: 'start' };
const TRAVEL = 0.4;   // [E] how far a button goes in, mm

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);
  // For looking at a part by itself: ?parts=back,clasp builds only those. Read from the address the page was opened with.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(',').includes(name)) continue;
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

  if (built.lcd && built.hands) built.hands.group.add(...built.lcd.seconds);

  const module = makeModule({ frozen }), still = makeModule({ frozen: true });
  let clock = new Date();
  const pushed = {};      // each button: how far in it is, 0 to 1, and where it is going
  const turn = { hour: null, minute: null };
  const press = [], unseen = new THREE.MeshBasicMaterial({ visible: false }), ball = new THREE.SphereGeometry(3.2, 12, 8);
  for (const [key, b] of Object.entries((built.case && built.case.buttons) || {})) {
    const zone = new THREE.Mesh(ball, unseen), home = b.object.position.clone();
    zone.name = `button ${key}, ${NAMES[key]}`;
    zone.position.copy(home).addScaledVector(new THREE.Vector3(...b.axis), 1.9);      // an unseen ball round the button's face, easier to hit; seen from the front the cover hides the rest
    group.add(zone);
    pushed[key] = { at: 0, to: 0, object: b.object, home, axis: new THREE.Vector3(...b.axis) };
    press.push({
      object: zone,
      down() { pushed[key].to = 1; module.press(key, true, performance.now(), clock); },
      up() { pushed[key].to = 0; module.press(key, false, performance.now(), clock); },
    });
  }

  const tick = (date, dt, camera) => {
    clock = date;
    const flat = !!(camera && camera.isOrthographicCamera), now = performance.now();
    let view, want;
    if (flat) {
      view = still.view(date, 0);
      view.bottom = '  '; view.light = 0; view.key += '|flat';
      const m = date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1000) / 60;
      want = { hour: ((date.getHours() % 12) + m / 60) * 30, minute: m * 6 };
    } else {
      view = module.view(date, now);
      want = handAngles(date);
    }
    // The hands go to their next place in a quick step, the short way round.
    for (const k of ['hour', 'minute']) {
      const from = turn[k], gap = from === null ? 0 : ((want[k] - from + 540) % 360) - 180;
      turn[k] = from === null || flat || frozen || Math.abs(gap) < 0.02 ? want[k] : from + gap * Math.min(1, dt * 14);
    }
    for (const b of Object.values(pushed)) {
      b.at = frozen ? b.to : b.at + (b.to - b.at) * Math.min(1, dt * 26);
      b.object.position.copy(b.home).addScaledVector(b.axis, -TRAVEL * b.at);
    }
    group.userData.view = view;      // for tests under a real pointer
    const state = { view, hour: turn.hour, minute: turn.minute, day: date.getDay(), light: view.light, flat };
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera, state);
  };

  const dispose = () => {
    for (const part of Object.values(built)) if (part.dispose) part.dispose();
    F.dispose(); ball.dispose(); unseen.dispose();
  };
  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
