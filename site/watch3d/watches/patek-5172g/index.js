// The Patek Philippe 5172G, in the two versions the maker sells: a hand-wound chronograph in white gold, 41 mm across, with three-tier lugs, a box
// crystal and a glass back over the calibre CH 29-535 PS. The 5172G-001 has a varnished blue dial on navy calfskin, the 5172G-010 a rose-gilt one
// with charcoal numerals and hands on brown alligator. What is measured and what is estimated: NOTES.md and research/watch3d/patek-5172g.md.
//
// THE PART CONTRACT
//   export async function build<Part>({ M, F, D, S, look, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?(), ... }
//     M       the kit's materials (kit/materials.js)     F  this watch's own metal (finish.js)
//     D       dims.js: every size two parts share. A part that finds a figure wrong or missing keeps a local one marked `// NOT IN DIMS:`
//             with its measurement, and says so
//     S       solveStrap(D): where the strap, its holes, loops and clasp lie
//     look    faces.js: what the version being built has that the other has not. Only the parts in FACE get it, and they are built again for
//             the other version: they must make their own materials and textures, and never change a shared one
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text starting with the part's name
//   The group is in the watch's own axes (dims.js) and stands straight in the watch's group; turn things inside it.
//
//   case.js      the mid-case with its bevels, the four three-tier lugs with their hallmarks, spring bars, the ring inside that lets no light through
//   crown.js     the crown with the Calatrava cross, both pushers. Also returns pushers: { start, reset }, each a Group whose own +Z points out along
//                the pusher, with userData.moving the child Group that travels when it is pressed (this file slides it along -Z)
//   bezel.js     the bezel, the ring down to the dial, the box crystal (meshes named 'crystal...')
//   back.js      the cover and the sapphire in it (its glass is not in the flat still: the group is named 'back')
//   movement.js  the calibre behind the glass: movement-*.js, chronoworks.js. Also returns follow(chrono)
//   clasp.js     the white gold fold-over clasp with the Calatrava cross
//   dial.js      FACE  dial, print, applied numerals (numerals.js)
//   hands.js     FACE  group 'hands' with exactly the children 'hour', 'minute' and 'seconds' (the small seconds at 9), and beside it `more`, a group
//                named 'stopwatch hands' with the central hand and the minute counter's, which do not turn steadily; returns follow(chrono)
//   strap.js     FACE  both leathers with loops, stitches and lining
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
// For work on one part at a time: ?only=case-crown builds just those.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { solveStrap } from './band.js';
import { makeChrono } from './chrono.js';
import { FACES } from './faces.js';
import { axes, models } from './models.js';

export const about = {
  id: 'patek-5172g',
  name: 'Patek Philippe 5172G',
  label: '3D model of a Patek Philippe 5172G in polished white gold: a chronograph with two small dials, luminous numerals and hands, three-stepped lugs and a glass back over the hand-wound movement, showing the current time. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn. The upper pusher starts and stops the stopwatch, the lower one sets it back to zero: turn the watch over and watch the levers work.',
  caption: 'After the Patek Philippe 5172G.',
  options: { axes, models },
  // the whole watch in every view; the back from as far round as it takes for the clasp to leave the calibre free
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 178, target: [0, 1.5, -21] },
    side: { dir: [1, 0.06, 0.03], dist: 182, target: [0, 0, -23] },
    back: { dir: [0.62, 0.06, -0.78], dist: 196, target: [-6, 0, -19] },
    clasp: { dir: [0.12, -0.16, -1], dist: 190, target: [1, -1.5, -30] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 178, target: [0, -4, -21] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
];
const GROUP_NAME = { movement: 'back movement' };

const only = (() => {
  try {
    // the page tidies its address before the watch loads, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('only') || new URL(first).searchParams.get('only');
    return v ? v.split('-') : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. model: the version to wear, one of models.js; the first when none is asked for. */
export async function build({ M, renderer, frozen = false, model = null }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const F = makeFinish(M), S = solveStrap(D), chrono = makeChrono();
  const fixed = { warnings: [...checkDims().map((f) => `dims: ${f}`), ...S.failures.map((f) => `strap: ${f}`)] }, report = {};
  if (only) fixed.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const make = async (parts, own, look) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      if (only && !only.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, D, S, look, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = GROUP_NAME[name] || name;
        if (part.follow) part.follow(chrono);
        built[name] = part;
      } catch (err) {
        console.error(err);
        own.warnings.push(`${name}: left out (${(err && err.message) || err})`);
      }
    }
    return built;
  };
  const head = await make(PARTS, fixed);

  // What a version's own parts made is freed when they are taken off. What the kit and finish.js made stays: the other parts wear it.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const undress = (face) => {
    const gone = new Set(shared), drop = (x) => { if (x && !gone.has(x)) { gone.add(x); x.dispose(); } };
    for (const p of Object.values(face.parts)) {
      if (p.dispose) p.dispose();
      for (const g of [p.group, p.more]) {
        if (!g) continue;
        g.removeFromParent();
        g.traverse((o) => {
          if (o.geometry) drop(o.geometry);
          for (const m of [].concat(o.material || [])) if (!shared.has(m)) { for (const t of Object.values(m)) if (t && t.isTexture) drop(t); drop(m); }
        });
      }
    }
  };

  let worn = null, built = head, asked = 0, disposed = false;
  /** Puts the watch in another version. False when it is not one of them, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = models.find((x) => x.ref === ((wish && wish.ref) || wish));
    if (!m) return false;
    const ticket = ++asked;
    if (worn && worn.ref === m.ref) return true;
    const own = { warnings: [] }, face = { ref: m.ref, own, parts: await make(FACE, own, FACES[m.ref]) };
    if (ticket !== asked || disposed) { undress(face); return false; }
    if (worn) undress(worn);
    worn = face;
    built = { ...head, ...face.parts };
    for (const p of Object.values(built)) for (const g of [p.group, p.more]) if (g && !g.parent) group.add(g);
    // the same report object, with this version's entries in place of the last one's
    for (const k of Object.keys(report)) delete report[k];
    Object.assign(report, fixed, own, { warnings: [...fixed.warnings, ...own.warnings], strapPath: S.summary, model: m.ref, parts: Object.keys(built) });
    return true;
  };
  await setModel(model) || await setModel(models[0]);

  // The pushers. The upper one starts and stops the stopwatch; the lower one zeroes it, and as on the watch does nothing while it runs.
  const held = [], press = [], pushers = head.crown && head.crown.pushers;
  if (pushers) {
    for (const [key, down, up] of [['start', () => chrono.startStop(), () => chrono.release()], ['reset', () => chrono.reset(), () => chrono.release()]]) {
      const object = pushers[key];
      if (!object || !object.userData.moving) { report.warnings.push(`crown: no ${key} pusher to press`); continue; }
      const state = { object, pressed: false, travel: 0, deep: key === 'reset' ? () => (chrono.running ? 0.25 : 1) : () => 1 };
      held.push(state);
      press.push({ object, down() { state.pressed = true; down(); }, up() { state.pressed = false; up(); } });
    }
  }

  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    for (const s of held) {                       // a pressed pusher travels in, and springs back out when let go
      const target = s.pressed ? s.deep() : 0;
      s.travel = frozen ? 0 : s.travel + (target - s.travel) * Math.min(1, dt * 30);
      s.object.userData.moving.position.z = -D.pusherTravel * s.travel;
    }
    for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera);
  };
  const dispose = () => {
    disposed = true; asked++;
    for (const p of Object.values(built)) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    F.dispose();
  };
  return { group, tick, press, idle: (seconds) => chrono.idle(seconds), dispose, report, setModel, chrono, get model() { return worn.ref; } };
}
