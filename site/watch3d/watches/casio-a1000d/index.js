// Casio Vintage A1000D-7: 39.6 x 38 mm steel case with cut corners, mother-of-pearl round a positive LCD, three buttons,
// solid steel back, three-row steel bracelet with a one-touch 3-fold clasp, module 3479.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/casio-a1000d.md.
//
// THE PART CONTRACT. Each part is a module in this folder exporting one async function (buildBracelet is not async):
//   export async function build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js): F.polished, F.guard (the guards' bevels), F.edge, F.brushed, F.satin and the display's. report: plain
// data; a part's own failed check is a line in report.warnings starting with the part's name. frozen: the clock is pinned for
// a picture, so nothing may move by dt. Sizes come from dims.js (the head) and band.js (the bracelet); the wordmark from
// logo.js; flat-faced steel from solids.js. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X, z = 0 is the
// underside of the mid-case, mm.
// Who builds what, so nothing is built twice or left out:
//   case      the mid-case from z = 0 to the ledge at D.ledgeZ, the four lugs with their sloping brushed fronts (one face across
//             the case above and below the bezel, with the 18 mm notch for the end bar) and mirror flanks, three guards a side,
//             the four notches between them, the three sprung buttons, the brushed underside round the back.
//             Returns { group, buttons: { light, mode, start } }: each an Object3D that index.js slides inwards when pressed.
//             Leaves the space inside TIER.inner, from z = 0 up, for the rest.
//   bezel     from the ledge up: the polished band in two tiers (TIER.foot, step, ring), the brushed ring, its inner edge, the dark
//             polished band under the glass down to the mother-of-pearl (rehaut), the flat glass (meshes named 'crystal...').
//   dial      the mother-of-pearl with its window, the applied CASIO, the print, the window's polished frame and its walls down
//             to the reflector, and the reflector itself (F.ground) at D.groundZ. NOT the digits.
//   display   the digits and signs, the light, the module's modes. Written by the lead (segments.js, display.js).
//   back      everything of the back below z = 0: polished frame, four screws, raised brushed plate, engraving; and the plate
//             that closes the case at z = 0 behind it.
//   bracelet  the end bars between the lugs with their middle tab and spring-bar ends, and every whole link, from solveBand().
//   clasp     the cover with its two push tabs and CASIO, the half outer links it carries, the folded blades, hinge and stud.
// The flat stills (site/watch3d/flat.js) read the groups by name and leave out back, bracelet, clasp.
// For looking at parts alone while building: window.CASIO_ONLY = 'case-bezel' before the watch loads (names joined by hyphens).
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'casio-a1000d',
  crystal: 'mineral',
  label: '3D model of a Casio Vintage A1000D-7, a polished and brushed steel digital watch with cut corners, a white mother-of-pearl face around a gray display with the day, date and time in black digits, three small buttons and a three-link steel bracelet. Drag to rotate.',
  hint: 'Drag to rotate. Click the buttons: light at top left, mode at bottom left, start and stop at bottom right.',
  caption: 'After the Casio Vintage A1000D-7.',
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 180, target: [0, 0, -21] } },   // the kit's cuts the clasp off at the picture's edge
};

// The parts, in build order.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['display', () => import('./display.js'), 'buildDisplay'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M), built = {};
  const only = typeof window !== 'undefined' && window.CASIO_ONLY ? new Set(String(window.CASIO_ONLY).split('-')) : null;
  for (const [name, load, fn] of PARTS) {
    if (only && !only.has(name)) continue;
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
  report.parts = Object.keys(built);

  // The flat dial (site/watch3d/flat.js) cuts the head out as a circle as wide as the case is at 9 o'clock. This case is longer than
  // it is wide, and that circle would take its corners off. So where the clock is pinned, as it is there, the head carries one
  // triangle without area, which draws nothing, as far out at 9 o'clock as the tips of the lugs are from the middle.
  if (frozen && built.case) {
    const far = new THREE.BufferGeometry(), at = [-Math.hypot(D.lugTipX, D.lugTipY) - 0.1, 0, D.ringZ - 1];
    far.setAttribute('position', new THREE.Float32BufferAttribute([...at, ...at, ...at], 3));
    far.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    const mark = new THREE.Mesh(far, F.dark);
    mark.name = 'how far the flat dial reaches';
    built.case.group.add(mark);
  }

  const tick = (date, dt, camera) => { for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera); };
  // The stage frees what hangs in the group; a part frees what it keeps outside it, and this watch's own materials go here.
  const dispose = () => {
    for (const part of Object.values(built)) if (part.dispose) part.dispose();
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };

  // The buttons: the steel slides in, and the module does what the manual says that button does.
  const press = [], knobs = built.case && built.case.buttons, module = built.display && built.display.buttons;
  if (knobs && module) {
    for (const [name, object] of Object.entries(knobs)) {
      const rest = object.position.x, way = -D.btnAt[name][0] * D.btnTravel;
      press.push({ object, down() { object.position.x = rest + way; module[name](); }, up() { object.position.x = rest; } });
    }
  } else if (!only) report.warnings.push('buttons: the case or the display is missing, so they do nothing');
  return { group, tick, press, dispose, report };
}
