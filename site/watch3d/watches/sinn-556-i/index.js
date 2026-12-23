// The Sinn 556, in two of the versions Sinn sells, on the solid H-link bracelet with the Quick Adjust clasp: 38.5 mm of satin
// steel and a glass back over the Sellita SW200 with Sinn's rotor. The 556 I (ref. 556.010) has a gloss black dial with white
// bars and the date at 3; the 556 A RS (ref. 556.0141) a matte black one with numerals at 12, 3, 6 and 9, the date between 4
// and 5 and a red seconds hand. The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated:
// NOTES.md and research/watch3d/sinn-556-i.md. The folder keeps the name of the version that was built first.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, look, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js). look: what the version being built has that the other has not
// (faces.js; only the parts in FACE get it). report: plain data the part may add to; a check that fails is a line in
// report.warnings starting with the part's name. frozen: nothing may move by dt. Sizes shared by two parts come from dims.js
// (the head) and band.js (the bracelet). Who builds which steel:
//   case.js      flanks, lugs, guards, the ring under the flank, crown       bezel.js  bezel, crystal, the ring round the dial
//   back.js      the screwed back, its engraving and its glass               movement.js  what shows through it
//   bracelet.js  end links, H links, centre pieces and their pins            clasp.js  the folding clasp
// The steel of case, back, movement, bracelet and clasp is built once and both versions wear it. The parts in FACE are built
// again for the other version: the dial and the hands, and the bezel because its ring mirrors the dial's marks.
// The flat stills read the groups by name: glass is meshes whose names contain 'crystal', each hand is one child of the
// hands group, and the bracelet, clasp and back (the movement is 'back movement') are left out by their names. Every part's
// group stands straight in the watch's, where the stage, the compare view and the flat still look for them.
// The one thing to press is the back: it gives the rotor a push.
// For work on one part at a time: ?only=case-bezel builds just those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { FACES } from './faces.js';
import { axes, models } from './models.js';

export const about = {
  id: 'sinn-556-i',
  name: 'Sinn 556',
  label: '3D model of a Sinn 556 in satin steel: a black dial with white luminous marks, a small date, a steel bracelet of H-shaped links and a glass back over the self-winding movement, showing the current time. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn. Press the glass back to spin the rotor.',
  caption: 'After the Sinn 556.',
  options: { axes, models },
  // The kit's own views cut the bracelet or the clasp off at the picture's edge. These keep its directions and hold the whole
  // watch, with a fortieth of the picture to spare (worked out from the model's own corners). The front view is the kit's.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [-1.5, 5.7, -11.1] },
    side: { dir: [1, 0.06, 0.03], dist: 182, target: [0.1, 0, -23.9] },
    back: { dir: [0.6, 0.1, -0.79], dist: 186, target: [-6.5, -1.5, -13.1] },
    clasp: { dir: [0.12, -0.16, -1], dist: 170, target: [3.2, -0.9, -29.5] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 165, target: [1.3, -5.9, -20.8] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];
const GROUP_NAME = { movement: 'back movement' };
const PUSH = 22;   // radians a second: one to two turns before the rotor settles

const only = (() => {
  try {
    // the page tidies its address before the watch loads, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('only') || new URL(first).searchParams.get('only');
    return v ? v.split('-') : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. model: the version to wear, one of models.js; the
 *  first when none is asked for. */
export async function build({ M, renderer, frozen = false, model = null }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const fixed = { warnings: checkDims().map(f => `dims: ${f}`) }, report = {};
  if (only) fixed.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const F = makeFinish(M);
  const make = async (parts, own, look) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      if (only && !only.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, look, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = GROUP_NAME[name] || name;
        built[name] = part;
      } catch (err) {
        console.error(err);
        own.warnings.push(`${name}: left out (${(err && err.message) || err})`);
      }
    }
    return built;
  };
  const steel = await make(PARTS, fixed);

  // What a face made is freed when it is taken off. What the kit and finish.js made stays: the other parts wear it.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const undress = (face) => {
    const gone = new Set(shared), drop = (x) => { if (x && !gone.has(x)) { gone.add(x); x.dispose(); } };
    for (const p of Object.values(face.parts)) {
      p.group.removeFromParent();
      if (p.dispose) p.dispose();
      p.group.traverse((o) => {
        if (o.geometry) drop(o.geometry);
        for (const m of [].concat(o.material || [])) if (!shared.has(m)) { for (const t of Object.values(m)) if (t && t.isTexture) drop(t); drop(m); }
      });
    }
  };

  let worn = null, built = steel, asked = 0, disposed = false;
  /** Puts the watch in another version. False when it is not one of them, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = models.find(x => x.ref === ((wish && wish.ref) || wish));
    if (!m) return false;
    const ticket = ++asked;
    if (worn && worn.ref === m.ref) return true;
    const own = { warnings: [] }, face = { ref: m.ref, own, parts: await make(FACE, own, FACES[m.ref]) };
    if (ticket !== asked || disposed) { undress(face); return false; }
    if (worn) undress(worn);
    worn = face;
    built = { ...steel, ...face.parts };
    for (const p of Object.values(built)) if (!p.group.parent) group.add(p.group);
    // the same report object, with this version's entries in place of the last one's
    for (const k of Object.keys(report)) delete report[k];
    Object.assign(report, fixed, own, { warnings: [...fixed.warnings, ...own.warnings], model: m.ref, parts: Object.keys(built) });
    return true;
  };
  await setModel(model) || await setModel(models[0]);

  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const press = [];
  let way = 1;   // one way, then the other
  if (steel.movement && steel.movement.spin) {
    for (const name of ['back', 'movement']) {
      if (steel[name]) press.push({ object: steel[name].group, down() { way = -way; steel.movement.spin(PUSH * way); } });
    }
  }
  const dispose = () => {
    disposed = true; asked++;
    for (const p of Object.values(built)) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  return { group, tick, press, dispose, report, setModel, get model() { return worn.ref; } };
}
