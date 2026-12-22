// Jaeger-LeCoultre Master Control Chronograph Calendar, reference Q4138130: 40 mm steel, silver sunray dial, running seconds at 9,
// 30-minute counter at 3, date and moon phase at 6, day and month under the 12, a pulsometer scale round the edge, steel bracelet
// of polished H-links with brushed centres, calibre 759 behind a sapphire back.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/jlc-master-control-chronograph-calendar.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one function (async or not):
//   export function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?(), ...extras }
// M: the kit's materials. F: this watch's own (finish.js); its header says which steel is which: use F's, not M's.
// report: plain data; a part's own failed check is a line in report.warnings starting with the part's name. frozen: the clock is
// pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and band.js (the bracelet), marks from logo.js.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 is the crown's axis, mm. Anything seen from the back is built facing
// +Z in a group turned half a turn about Y, so its x runs as in the maker's back picture (crown on the LEFT).
// A part frees in dispose() what the stage cannot find in its group; textures on materials in the group are found.
//
// Who builds what, so nothing is built twice or left out:
//   case      the brushed flank, its polished chamfer, the four lugs, the top step under the bezel, a dark inner wall; crown with
//             its JL; two pushers -> pushers: { start, reset }, each { object, set(0..1) } moving in by D.pusher.travel; four
//             correctors. Leaves open: a round hole of radius 18.9 below z = D.caseLowZ, 17.4 above it.
//   bezel     the bezel from D.caseTopZ up, the plain steel wall inside it (rehaut), the crystal (meshes named 'crystal ...').
//   dial      the sunray field with its recessed sub-dials, the pulsometer flange, every line of print, the frame round the two
//             windows with the day and month discs under it, the date ring, the moon disc and its window, the lume dots' black rings.
//             tick() sets day, month and moon from the date (calendar.js).
//   markers   the applied 12, ten daggers, JL emblem, the four lume dots.
//   hands     group 'hands' holds ONLY what turns at a steady rate: hour, minute, running seconds. Extra group `small` (added to the
//             watch as 'counters'): chronograph seconds, 30-minute hand, date hand. setChrono({ seconds, minutes }) in degrees.
//   back      the case-back ring with its two grained panels, engraving, four screws, the back crystal ('crystal back').
//   movement  calibre 759, everything behind the back window: rotor, bridges, balance, column wheel. spin(rad/s) pushes the rotor.
//   endlinks  both end links between the lugs, with their fixed brushed centre (band.js, centres[0]), quick-release bars behind.
//   bracelet  both halves from link 1 to the half link under the clasp. clasp: plates, tile, push-buttons, folded blades.
// flat.js (the flat stills) leaves out groups whose names start with back, bracelet, clasp; hence GROUP_NAME.
// For looking at parts alone while building: ?parts=case,bezel in the page address.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { solveBand } from './band.js';
import { makeChrono } from './chrono.js';
import { makeFinish } from './finish.js';
import { makeRoom } from './room.js';

export const about = {
  id: 'jlc-master-control-chronograph-calendar',
  name: 'Jaeger-LeCoultre Master Control Chronograph Calendar',
  label: '3D model of a Jaeger-LeCoultre Master Control Chronograph Calendar in steel on its steel bracelet: a silver sunray dial with two chronograph sub-dials, day and month windows under an applied 12, a date ring round a blue moon phase, blued chronograph hands, a pulsometer scale, and hands showing the current time',
  hint: 'Drag to turn the watch. Press the pushers for the chronograph, or turn it over and press the back to swing its rotor.',
  caption: 'Jaeger-LeCoultre Master Control Chronograph Calendar, in 3D',
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['markers', () => import('./markers.js'), 'buildMarkers'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['endlinks', () => import('./endlink.js'), 'buildEndlinks'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const GROUP_NAME = { movement: 'back movement', endlinks: 'bracelet end links' };
const PUSH = 20;          // rad/s given to the rotor by a press on the back
const PRESS_S = 0.09;     // seconds a pusher takes to go in, and to come out

const only = (() => {
  try {
    // The page rewrites its address before this loads and drops what it does not know, so the address it was opened with is read too.
    const opened = performance.getEntriesByType('navigation')[0];
    const v = [location.search, opened ? new URL(opened.name).search : ''].map(q => new URLSearchParams(q).get('parts')).find(Boolean);
    return v ? new Set(v.split(/[,-]/)) : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const loop = solveBand().summary;
  report.loop = loop; report.warnings.push(...loop.failures.map(f => `bracelet loop: ${f}`));
  const room = makeRoom(renderer), F = makeFinish(M, room);
  const built = {};
  const parts = await Promise.all(PARTS.filter(([name]) => !only || only.has(name)).map(async ([name, load, fn]) => {
    try { return [name, (await load())[fn]]; } catch (err) { report.warnings.push(`${name}: did not load (${err && err.message ? err.message : err})`); return [name, null]; }
  }));
  for (const [name, make] of parts) {
    if (!make) continue;
    try {
      const part = await make({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      if (part.small) { part.small.name = 'counters'; group.add(part.small); }
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);

  // The chronograph: index.js owns the numbers, hands.js shows them, case.js moves the pushers.
  const chrono = makeChrono(), travel = { start: { at: 0, to: 0 }, reset: { at: 0, to: 0 } };
  const pushers = built.case && built.case.pushers;
  const show = () => { if (built.hands && built.hands.setChrono) built.hands.setChrono(chrono.read()); };
  show();
  const tick = (date, dt, camera) => {
    if (!frozen) {
      chrono.advance(dt);
      if (pushers) for (const k of ['start', 'reset']) {
        const t = travel[k];
        if (t.at === t.to && !t.to) continue;
        t.at += Math.sign(t.to - t.at) * Math.min(Math.abs(t.to - t.at), dt / PRESS_S);
        if (t.at === 1 && !t.held) t.to = 0;
        pushers[k].set(t.at);
      }
    }
    show();
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };

  // What a press does: the pushers, and a push for the rotor on the back.
  const press = [];
  if (pushers) {
    const wire = (k, act) => press.push({ object: pushers[k].object, down() { travel[k].to = 1; travel[k].held = true; act(); }, up() { travel[k].held = false; travel[k].to = 0; } });
    wire('start', () => chrono.startStop());
    wire('reset', () => chrono.reset());
  }
  let way = 1;
  if (built.movement && built.movement.spin) for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });

  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials and rooms are freed here.
  const dispose = () => {
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
    room.dispose();
  };
  return { group, tick, press, report, dispose, idle: (seconds) => chrono.idle(seconds) };
}
