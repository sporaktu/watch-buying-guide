// The Casio G-Shock GA-2100-1A1: what the stage needs to know about it, and the build that puts its parts together and runs them.
// Every part is a file of its own and takes its sizes from dims.js (the strap's from band.js), so the parts meet.
//
// The contract between this file and a part:
//   export async function build<Part>({ M, F, renderer, frozen, report })
//     M  the kit's materials (kit/materials.js), used unchanged for all steel but the polished, which is F.steel; F this watch's own (finish.js): resin, paint, lume
//     frozen  the page pinned the time for a screenshot: nothing may then move by dt
//     report  { warnings: [] }: a part pushes a line for any check of its own that fails, and may add report.<part> = { figures }
//   returns { group, tick?(date, dt, camera, state), dispose?() } and what is named below
// Moulded resin (F.resin, F.core, F.dial ... all but the paints) carries a grain: its meshes need uv = mm / GRAIN_TILE, laid flat on
// the face (planar from the side the face looks to). A part drawn without uv shows flat black.
// Which file builds what, and nothing else may build it:
//   bezel.js   the octagon above z = D.octFoot: its wall, rounding and face with the six words cut in as real geometry (letters.js),
//              the round opening's wall down to the glass; the glass (meshes named 'crystal ...') and the dark ring under its rim
//              (named 'glass gasket', or the flat dial loses it)
//   case.js    everything under the octagon but the steel back: the resin cover with its skirts, guards, ribs, notches and button
//              wells; the carbon-filled case seen from below round the plate; the slanting faces the strap lies on; the four side
//              screws; the four buttons. Returns buttons: { adjust, light, mode, start }, each an Object3D with userData.axis = [x, y],
//              the unit vector it is pressed against (pointing out of the watch); this file slides them
//   dial.js    all under the glass that does not move: the plate and its print, the step round it, the notched ring, the hour
//              blocks and the grey plates behind them, the day dial, the display's surround and the words on it. It leaves a hole
//              at D.lcd: the display itself is lcd.js
//   lcd.js     the display: its ground, its digits and marks, its light
//   hands.js   the group 'hands' (hour, minute, cap, and for the flat dial lcd.js's digits and seven still day hands), and outside it the day hand, which jumps
//   back.js    the steel back plate, its screws and engraving
//   strap.js   both pieces of the strap with their tongues under the case, the slide pins, the resin loop
//   buckle.js  the steel buckle, its bar and its tang, on band.js solveStrap().buckle
// The flat dial (site/watch3d/flat.js) leaves out what is named strap, buckle or back, and looks straight down with an
// orthographic camera: lcd.js knows it by that and hands its running digits over to pieces the page can switch (userData.shown).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeModule } from './module.js';

export const about = {
  id: 'casio-ga2100',
  name: 'Casio G-Shock GA-2100-1A1',
  crystal: 'mineral',
  label: '3D model of an all-black resin G-Shock with an octagonal bezel, black hands with pale green panels, a day pointer at 9 and a small light-on-dark digital display, on a ribbed black resin strap. Drag to rotate.',
  hint: 'Drag to rotate. Click the four steel buttons: LIGHT lights the display, START swaps time and date, and MODE steps through world time, stopwatch, timer and alarm.',
  caption: 'After the Casio G-Shock GA-2100-1A1.',
  // The strap's loop is long: the kit's own places for the camera cut it off at the picture's edge.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 192, target: [0, 6, -16] },
    side: { dir: [1, 0.06, 0.03], dist: 200, target: [0, 0, -24] },
    back: { dir: [0.6, 0.1, -0.79], dist: 188, target: [0, 0, -20] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 178, target: [0, -6, -20] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['lcd', () => import('./lcd.js'), 'buildLcd'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];
const PRESS_IN = 0.5;   // [E] mm a button goes in

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) }, F = makeFinish(M), built = {};
  const steels = Object.assign(Object.create(M), { polished: F.steel });     // the kit's, but for the polished one (finish.js)
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M: steels, F, renderer, frozen, report, lcd: built.lcd });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      for (const o of part.also || []) group.add(o);     // the day hand: not one of the 'hands'
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  report.parts = Object.keys(built);

  const module = makeModule(), press = [];
  let now = new Date();
  for (const [name, object] of Object.entries((built.case && built.case.buttons) || {})) {
    const [ax, ay] = object.userData.axis, x = object.position.x, y = object.position.y;
    // From the front only a sliver of a button shows, too little for a finger: a zone nobody sees stands out from it, 5 mm by 8 by 8 (a button's own +Z is its axis).
    // It stands upright, so no corner of it hangs lower than the steel back: the wrist view counts it as a part and would hold the watch off the skin.
    const zone = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 5), new THREE.MeshBasicMaterial({ visible: false }));
    zone.name = `press zone ${name}`; zone.visible = false; zone.position.z = 2.6; zone.rotation.z = Math.atan2(ay, ax); object.add(zone);
    press.push({
      object,
      down() { object.position.set(x - ax * PRESS_IN, y - ay * PRESS_IN, object.position.z); if (module.down[name]) module.down[name](now); },
      up() { object.position.set(x, y, object.position.z); if (module.up[name]) module.up[name](now); },
    });
  }
  if (press.length !== 4) report.warnings.push(`case: ${press.length} buttons, not 4`);

  const tick = (date, dt, camera) => {
    now = date;
    if (!frozen) module.pass(Math.min(dt || 0, 0.5));
    const state = { view: module.view(date), flat: !!(camera && camera.isOrthographicCamera) };
    for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera, state);
  };
  const dispose = () => { F.grain.dispose(); for (const p of Object.values(built)) if (p.dispose) p.dispose(); };
  return { group, tick, press, dispose, report };
}
