// Horage Supersede Date, Cenote Blue: 39.5 mm in 904L steel, a rotating bezel with two rows of teeth, a blue sunray dial with an
// orange seconds hand and a big date, an integrated bracelet with polished centre links, and the K2 micro-rotor behind sapphire.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/horage-supersede.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one async function (buildBracelet and buildClasp are not async):
//   export async function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js); every steel part uses F's steels. report: plain data; a part's own failed
// check is a line in report.warnings starting with the part's name. frozen: the clock is pinned for a picture, so nothing may move by dt.
// Sizes come from dims.js (the head) and band.js (the bracelet); the block letters from logo.js. Axes: the dial faces +Z, 12 is +Y, 3 is +X,
// z = 0 is the underside of the mid-case, mm.
// Who builds what, so nothing is built twice or left out:
//   case      mid-case and lugs, polished chamfers, lug screws, crown guards, crown with its raised H, the end links (with their fixed
//             centre bar, profiles().centre[0]). Leaves a round hole of radius D.caseHoleR.
//   back      the screwed ring with its engraving, its polished bevel, the sapphire ('crystal back').
//   bezel     everything outside the glass from D.bezelZ0 up: band, two rows of teeth, insert, numerals, pip.
//   glass     the domed sapphire ('crystal front') and the brushed rehaut.
//   dial      blue sunray field, track, all printing, date disc. markers: the eleven markers and the date frame, with lume.
//   hands     one child of the group per hand (hour, minute, seconds), named so.
//   movement  the K2, all of it between D.movementZ (its bridges) and D.dialUnderZ.
//   bracelet  both halves, outer bars 0..N-1 and centre bars 1..N. clasp: cover, pushers, blades.
// The flat stills (site/watch3d/flat.js) read the groups by name and leave out back, bracelet, clasp.
// For looking at parts alone while building: ?only=case-dial in the page address (names joined by hyphens).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { checkDrape } from './band.js';
import { makeFinish } from './finish.js';
import { lightMovement } from '../../families/supersede/metal.js';
import { bezelTurn } from './ring.js';

export const about = {
  id: 'horage-supersede',
  name: 'Horage Supersede Date',
  label: '3D model of a Horage Supersede Date in steel on its integrated bracelet, with a sunray blue dial, an orange seconds hand, a large date at 3, a rotating bezel with two rows of polished teeth, and hands showing the current time',
  hint: 'Drag to rotate. Click the bezel\'s teeth to turn it one minute. Flip the watch over and click the caseback to spin the rotor.',
  caption: 'Horage Supersede Date, in 3D',
};

// The parts, in build order.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['glass', () => import('./glass.js'), 'buildGlass'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['markers', () => import('./markers.js'), 'buildMarkers'],
  ['hands', () => import('./hands.js'), 'buildHands'],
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
  const drape = checkDrape();
  const report = { warnings: [...checkDims().map(f => `dims: ${f}`), ...drape.failures.map(f => `bracelet: ${f}`)], bracelet: drape.summary };
  const finish = makeFinish(M, renderer), F = finish.F;
  const steel = { back: { ...F, brushed: F.ring }, movement: { ...F, polished: F.bridge } };      // the two parts whose steel goes by another name
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.has(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F: steel[name] || F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  if (built.movement) lightMovement(built.movement.group);
  report.parts = Object.keys(built);

  const tick = (date, dt, camera) => { for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera); if (turn) turn.tick(dt, camera); };
  const turn = built.bezel && renderer ? bezelTurn({ root: group, ring: built.bezel.group, canvas: renderer.domElement, frozen }) : null;
  if (turn) group.add(turn.zone);
  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials are freed here.
  const dispose = () => {
    if (turn) turn.dispose();
    for (const part of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    finish.dispose();
  };
  // A press on the case back or the movement behind it gives the rotor a push, one way and then the other.
  const press = turn ? [turn.press] : [];
  let way = 1;
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
  }
  return { group, tick, press, report, dispose };
}
