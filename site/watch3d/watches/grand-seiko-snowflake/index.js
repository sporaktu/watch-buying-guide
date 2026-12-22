// The Grand Seiko "Snowflake", ref. SBGA211: what the stage needs to know about it, and the build that assembles its
// parts and drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), its
// materials from finish.js and its letters from letters.js, so the parts meet and match.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, renderer, frozen, report })      (async allowed, but not for bracelet.js)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). NO part uses M.polished,
//               M.brushed or M.satin: those are steel, and this watch is titanium: F.tiMirror, F.tiSatin, F.tiBlast
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// Which file builds what (nothing else may build it, so that no metal is made twice and none is left out):
//   case.js      the mid-case with its four lugs, from under the bezel (r 19.1 at D.caseTopZ) down to D.footZ and in to
//                D.backR; the ledge that shows between bezel and end link at 6 and 12; a floor and a ceiling ring so no
//                light passes behind the dial; the screw-down crown with its raised GS; the spring bars
//   bezel.js     the polished conical bezel from D.bezelFootZ up, its flat top, the crystal (meshes named 'crystal...'),
//                its seat, and the polished ring between crystal and dial (D.rehaut...)
//   dial.js      the snow dial out to D.dialR with its print, markers, GS, date window and date ring, the power-reserve
//                fan with its hand (which is NOT in 'hands': it does not turn at a steady rate)
//   hands.js     a group named 'hands', one child per hand: hour, minute, seconds (gliding), and the centre pin
//   back.js      the case back below D.footZ inside D.backR: engraved ring, six notches, ribbed groove, lip, the sapphire
//                ('crystal back...'), and the dark inside wall round the movement
//   movement.js  the calibre 9R65 behind the glass: everything from D.movementTopZ down to D.rotorZ
//   bracelet.js  both halves' full links and the end links between the lugs, on band.js
//   clasp.js     from the last pins on: the short links, the end pieces, the cover with its GS, buttons and inner blades
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'grand-seiko-snowflake',
  label: '3D model of a titanium wristwatch with a white dial textured like wind-blown snow, faceted markers, a power reserve display and a blue seconds hand that glides without ticking, on a titanium bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the glass back to spin the rotor.',
  caption: 'After the Grand Seiko Snowflake, ref. SBGA211.',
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

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map((f) => `dims: ${f}`) };
  const F = makeFinish(M, renderer), built = {};
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;
  for (const [name, load, fn] of PARTS) {
    if (asked && !asked.split(',').includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);
  const all = Object.values(built);
  const press = all.flatMap((p) => p.press || []);
  let way = -1;
  if (built.movement && !built.movement.spin) report.warnings.push('movement: has no spin(), so the rotor cannot be pressed');
  if (built.movement && built.movement.spin) {
    // What is pressed is an unseen disc over the back. The stage asks only the pressable parts whether the pointer meets
    // them, not what lies in front, so with the movement itself a drag begun on the dial spun the rotor. The disc has one
    // side, so it is met from behind only, and it lets go of a ray that meets the bracelet or the clasp first.
    const zone = new THREE.Mesh(new THREE.CircleGeometry(D.backR, 64).rotateY(Math.PI).translate(0, 0, D.backZ - 0.02), new THREE.MeshBasicMaterial({ visible: false }));
    const over = ['clasp', 'bracelet'].filter((n) => built[n]).map((n) => built[n].group);
    zone.name = 'back, pressed';
    zone.raycast = (ray, hits) => {
      const mine = []; THREE.Mesh.prototype.raycast.call(zone, ray, mine);
      if (mine.length && !ray.intersectObjects(over, true).some((h) => h.distance < mine[0].distance)) hits.push(mine[0]);
    };
    group.add(zone);
    press.push({ object: zone, down() { way = -way; built.movement.spin(20 * way); } });
  }
  return {
    group, report,
    press,
    tick(date, dt, camera) { for (const p of all) if (p.tick) p.tick(date, dt, camera); },
    // a part that keeps anything on the graphics card outside its group frees it in its own dispose()
    dispose() { for (const p of all) if (p.dispose) p.dispose(); F.dispose(); },
  };
}
