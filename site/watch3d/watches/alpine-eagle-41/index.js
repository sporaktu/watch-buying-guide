// Chopard Alpine Eagle 41, reference 298600-3001: 41 mm Lucent Steel, "Aletsch Blue" dial stamped with an eagle's iris,
// round bezel with eight screws, crown with a compass rose, integrated bracelet of single links with raised polished
// caps, Calibre 01.01-C behind a sapphire back.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/alpine-eagle-41.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one async function (buildBracelet is not async):
//   export async function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js): use F's steels (F.polished, F.brushed, F.satin, F.polishedAO,
// F.brushedAO), never M's. report: plain data; a part's own failed check is a line in report.warnings starting with the
// part's name. frozen: the clock is pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head)
// and band.js (the bracelet); marks from logo.js. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 is
// the underside of the mid-case, mm.
// Who builds what, so nothing is built twice or left out:
//   case      the brushed barrel to the ends of the lugs, polished chamfers, the four polished flank blocks, the polished
//             centre cap between each pair of lugs, the crown and its tube. Leaves a round hole of radius 16 for the rest.
//   bezel     the joint line under the bezel, bezel, eight screws, rehaut, crystal (meshes named 'crystal...').
//   dial      the stamped blue field, the minute ring with its strokes and lume squares, all printing, the date window's
//             walls and the date disc. THE FIELD IS REAL RELIEF: one height field of the stamped rays drives the normals (and
//             the mesh, where it shows), so the light moves across it as the watch turns. No painted highlights and no
//             painted gradient; the colour map may only darken furrows a little.
//   markers   the applied numerals and batons with their lume.
//   hands     one child of the group per hand (hour, minute, seconds), named so.
//   back      the mid-case's underside plate, back ring, engraving, screws, collar and sapphire ('crystal back').
//   movement  Calibre 01.01-C, all of it behind D.movementZ and D.rotorZ. Snailed bridges, circular-grained
//             mainplate, the rotor's fluted sector, as Chopard says and its picture shows: NO straight Geneva stripes.
//   bracelet  both halves, first pin to the clasp's links, from solveBand(). clasp: the last link of each half, the long
//             cap engraved CHOPARD, the pushers and the folding blades.
// The flat stills (site/watch3d/flat.js) read the groups by name and leave out back, bracelet, clasp.
// For looking at parts alone while building: ?only=case-dial in the page address (names joined by hyphens).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeRoom } from './room.js';

export const about = {
  id: 'alpine-eagle-41',
  name: 'Chopard Alpine Eagle 41',
  label: '3D model of a Chopard Alpine Eagle 41 in Lucent Steel on its integrated bracelet: a blue dial stamped with rays like an eagle\'s iris, Roman numerals at the quarters, a date between 4 and 5, a round bezel with eight screws, and hands showing the current time',
  hint: 'Drag to turn the watch. Turn it over to see the movement, and press the back to swing its rotor.',
  caption: 'Chopard Alpine Eagle 41, in 3D',
};

// The parts, in build order.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['markers', () => import('./markers.js'), 'buildMarkers'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const GROUP_NAME = { movement: 'back movement' };   // flat.js leaves out groups named back, bracelet, clasp
const PUSH = 20;   // rad/s given to the rotor by a press on the back

const only = (() => {
  try {
    // The page rewrites its address to /watch/<id>/ before this loads and drops what it does not know, so the address
    // the page was opened with is read as well.
    const opened = performance.getEntriesByType('navigation')[0];
    const v = [location.search, opened ? new URL(opened.name).search : ''].map(q => new URLSearchParams(q).get('only')).find(Boolean);
    return v ? new Set(v.split('-')) : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const room = makeRoom(renderer), F = makeFinish(M, room);
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.has(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);

  const tick = (date, dt, camera) => { for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera); };
  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials are freed here.
  const dispose = () => {
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
    room.dispose();
  };
  // A press on the case back or the movement behind it gives the rotor a push, one way and then the other.
  const press = [];
  let way = 1;
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
  }
  return { group, tick, press, report, dispose };
}
