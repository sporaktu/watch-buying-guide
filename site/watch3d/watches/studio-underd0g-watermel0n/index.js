// Studio Underd0g 01SERIES Watermel0n, reference 01WMB, third generation: 38.5 mm steel, hand-wound column-wheel chronograph (Seagull
// ST-1901B) behind a glass back, a pink dial that ripens to red inside a pale green rind, seeds for hour markers, black Epsom calf strap.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/studio-underd0g-watermel0n.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one function (async or not):
//   export function build<Part>({ M, F, S, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?(), ...extras }
// M: the kit's materials. F: this watch's own (finish.js); its header says which steel is which: use F's where it has one.
// S: solveStrap() (band.js), where the strap, its holes, loops and buckle lie. Shared materials are never changed: clone first.
// report: plain data; a part's own failed check is a line in report.warnings starting with the part's name. frozen: the clock is
// pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and band.js (the strap), letters from lettering.js.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 the underside of the mid-case, mm. A group is not moved, but for two:
// back.js and movement.js draw what is seen from behind, as it is seen from behind (x to the right, 12 up, the crown on the LEFT), facing
// +Z, and this file turns their groups half a turn about Y. A height H towards that viewer is the world's z = -H.
// Every polished steel face uses F.steel or F.steelAO (they never go black); every mesh has a name; casts and takes shadows.
//
// Who builds what, so nothing is built twice or left out:
//   case      the brushed band, the four lugs (brushed flanks in one skin with the band, polished edge along the top that widens to the
//             tip, polished tops), a dark inner wall and floor ring so that no light passes behind the dial, the holes for crown and
//             pushers, the spring bars.
//   bezel     the polished bezel with the hairline gap under it, the steel ring between dial and crystal ('rehaut'), the domed crystal
//             (meshes named 'crystal ...', inner and outer) and its seat ('... gasket', never a name with crystal in it).
//   crown     the fluted crown with the barred zero sunk in its end and its stem; the two pushers with their stems and collars
//             -> pushers: { start, reset }, each { object, set(0..1) }, moving in by D.pusherTravel along its own axis. start is at 2.
//   dial      from D.moveFace up to D.ringZ: the pink plate with its leathery skin, the sunk small seconds, the green ring and minute
//             counter over them, every line of print, the seeds, the holes for the hands' posts.
//   hands     group 'hands' holds ONLY what turns with the time: children 'hour', 'minute', 'seconds' (small, at 9) and 'cap'.
//             Extra group `small` (added to the watch as 'counters'): the chronograph's seconds hand and the 30-minute hand at 3.
//             setChrono({ seconds, minutes }) in degrees.
//   back      (turned) the screwed steel ring with its hollow slope, six key slots, engraving, bright bevel; the sapphire ('crystal back'),
//             its seat ('back glass gasket' would vanish: call it 'back window gasket'), and the dark inner wall round the movement.
//   movement  (turned) the ST-1901B, everything behind the glass. setChrono({ running, seconds, minutes }): degrees for the runner in the
//             middle and the counter's wheel; running turns the column wheel one step and swings the clutch in. tick() beats the balance.
//   strap     both leathers, lining, edges, stitches, holes, the two loops, all named 'strap short, ...' or 'strap long, ...' .
//   buckle    group 'buckle': the pin buckle with its engraving, its bar and its tang through the hole in use.
// flat.js (the flat stills) leaves out groups whose names start with back, bracelet or clasp; hence GROUP_NAME.
// For looking at parts alone while building: ?parts=case,bezel in the page address.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { solveStrap } from './band.js';
import { makeChrono } from './chrono.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'studio-underd0g-watermel0n',
  name: 'Studio Underd0g 01Series Watermel0n',
  label: '3D model of a Studio Underd0g Watermel0n chronograph in steel on a black leather strap. The watermelon dial is pink ripening to red inside a pale green rind with a tachymeter scale, with black seeds for hour markers, small seconds at 9, a green 30-minute counter at 3, and black hands showing the current time',
  hint: 'Drag to rotate. Click the pushers to run the chronograph, and flip it over to see the movement respond.',
  caption: 'After the Studio Underd0g 01Series Watermel0n, third generation, 38.5 mm.',
  // The kit's own three stand too near for this strap: its loop left the picture at the top, right and bottom.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 174, target: [0, 7, -8.5] },
    back: { dir: [0.6, 0.1, -0.79], dist: 194, target: [0, 0, -18.7] },
    clasp: { dir: [0.12, -0.16, -1], dist: 178, target: [0, 0, -30] },
  },
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];
const GROUP_NAME = { movement: 'back movement', strap: 'bracelet strap', buckle: 'clasp buckle' };
const TURNED = new Set(['back', 'movement']);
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
  const S = solveStrap(), F = makeFinish(M), built = {};
  const report = { warnings: [...checkDims().map(f => `dims: ${f}`), ...S.failures.map(f => `strap: ${f}`)], strap: S.summary };
  const loaded = await Promise.all(PARTS.filter(([name]) => !only || only.has(name)).map(async ([name, load, fn]) => {
    try { return [name, (await load())[fn]]; } catch (err) { report.warnings.push(`${name}: did not load (${err && err.message ? err.message : err})`); return [name, null]; }
  }));
  for (const [name, make] of loaded) {
    if (!make) continue;
    try {
      const part = await make({ M, F, S, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      if (TURNED.has(name)) part.group.rotation.y = Math.PI;
      group.add(part.group);
      if (part.small) { part.small.name = 'counters'; group.add(part.small); }
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);

  // The chronograph: this file owns the numbers, hands.js and movement.js show them, crown.js moves the pushers.
  const chrono = makeChrono(), travel = { start: { at: 0, to: 0 }, reset: { at: 0, to: 0 } };
  const pushers = built.crown && built.crown.pushers;
  const show = () => {
    const at = chrono.read();
    if (built.hands && built.hands.setChrono) built.hands.setChrono(at);
    if (built.movement && built.movement.setChrono) built.movement.setChrono({ running: chrono.running, ...at });
  };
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

  const press = [];
  if (pushers) {
    const wire = (k, act) => press.push({ object: pushers[k].object, down() { travel[k].to = 1; travel[k].held = true; act(); }, up() { travel[k].held = false; travel[k].to = 0; } });
    wire('start', () => chrono.startStop());
    wire('reset', () => chrono.reset());
  }

  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials are freed here.
  const dispose = () => {
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    F.dispose();
  };
  return { group, tick, press, report, dispose, idle: (seconds) => chrono.idle(seconds) };
}
