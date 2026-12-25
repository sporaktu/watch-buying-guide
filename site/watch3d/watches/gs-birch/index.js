// The Grand Seiko Evolution 9 "White Birch" of 2026 and its sisters: SLGB009 (Spring Drive U.F.A., calibre 9RB2) and SLGH031
// (Hi-Beat 36000, calibre 9SA5), both white in steel; SLGH033, green in steel; SLGH029, the black "Night Birch" in titanium. The
// watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md, research/watch3d/gs-birch.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, S, look, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js). S: the metals of this version's case, F.metal(look.metal); case,
// bezel, back, bracelet and clasp take their steel from S, never from M. look: the version's row in looks.js. report: plain
// data the part may add to; a check that fails is a line in report.warnings starting with the part's name. frozen: nothing may
// move by dt. Sizes shared by two parts come from dims.js (the head) and band.js (the bracelet); a part never changes them.
// Who builds which steel:
//   case.js      mid-case with its flanks, the collar under the bezel, lugs, crown with its raised GS, the dark inside
//   bezel.js     the fixed bezel (upright wall, polished slope, brushed ring, lip) and the box-shaped front crystal
//   dial.js      the pressed dial, minute ring and the wall round it, markers, applied GS, print, date window and disc
//   hands.js     hour, minute and seconds hands, one child each, with the cap
//   back.js      the screwed ring with notches and engraving, the back crystal with the lion: everything below z = 0
//   movement-9rb2.js, movement-9sa5.js   what shows through the back, and the steel holder ring round it. The rotor is a child
//                named 'rotor' and the part returns spin(speed)
//   bracelet.js  both end links and the seven links of each half, up to pin 7      clasp.js  everything between the two pins 7
//   birch.js   the bark. The brand marks, letters and facets come from ../gs-lake-suwa/ (emblem.js, lettering.js, facets.js)
// A part is built again only when what it depends on changes: KEY below says what that is.
// The flat still reads the groups by name: glass is meshes whose names contain 'crystal', each hand is one child of the hands
// group, and the bracelet, clasp, back and 'back movement' are left out by their names.
// The one thing to press is the back: it gives the rotor a push. For work on one part at a time: ?only=case-bezel.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { LOOKS } from './looks.js';
import { axes, models } from './models.js';

export const about = {
  id: 'gs-birch',
  name: 'Grand Seiko White Birch',
  label: '3D model of a Grand Seiko with a dial pressed like birch bark, broad faceted hands and markers, a date at 3, a steel or titanium bracelet and a glass back over the movement, showing the current time. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate. Click the caseback to spin the rotor.',
  caption: 'After the Grand Seiko Evolution 9 White Birch.',
  options: { axes, models },
  // The kit's own opening and back views cut the bracelet off at the picture's edge. These keep its directions and hold the
  // whole watch, with a fortieth of the picture to spare (worked out from the model's own corners). The front view is the kit's.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [-2.3, 6, -10.9] },
    side: { dir: [1, 0.06, 0.03], dist: 182, target: [0.1, -0.1, -22.4] },
    back: { dir: [0.6, 0.1, -0.79], dist: 189, target: [-4.8, -1.7, -11.9] },
    clasp: { dir: [0.12, -0.16, -1], dist: 170, target: [4.6, -0.5, -29.4] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 165, target: [1.2, -5.4, -19.2] },
  },
};

// name, loader, the function the file exports, and what the part depends on. Loaders are spelled out so the browser resolves
// each address itself.
const MOVEMENT = { '9RB2': [() => import('./movement-9rb2.js'), 'build9RB2'], '9SA5': [() => import('./movement-9sa5.js'), 'build9SA5'] };
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase', l => `${l.metal} ${l.cal}`],
  ['bezel', () => import('./bezel.js'), 'buildBezel', l => l.metal],
  ['dial', () => import('./dial.js'), 'buildDial', (l, ref) => ref],
  ['hands', () => import('./hands.js'), 'buildHands', l => `${l.cal} ${l.seconds}`],
  ['back', () => import('./back.js'), 'buildBack', (l, ref) => ref],
  ['movement', null, null, l => l.cal],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet', l => l.metal],
  ['clasp', () => import('./clasp.js'), 'buildClasp', l => l.metal],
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
  const report = { warnings: [] }, F = makeFinish(M, renderer);

  // What a part made is freed when it is taken off. What the kit and finish.js made stays: other parts wear it.
  const kept = () => {
    const all = new Set();
    for (const v of [...Object.values(M), ...Object.values(F), ...Object.values(F.sets).flatMap(s => Object.values(s))]) {
      if (v && v.isTexture) all.add(v);
      if (v && v.isMaterial) { all.add(v); for (const t of Object.values(v)) if (t && t.isTexture) all.add(t); }
    }
    return all;
  };
  const strip = (part) => {
    const shared = kept(), gone = new Set(shared), drop = (x) => { if (x && !gone.has(x)) { gone.add(x); x.dispose(); } };
    part.group.removeFromParent();
    if (part.dispose) part.dispose();
    part.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) if (!shared.has(m)) { for (const t of Object.values(m)) if (t && t.isTexture) drop(t); drop(m); }
    });
  };

  const make = async (name, load, fn, look) => {
    const own = { warnings: [] };
    if (name === 'movement') [load, fn] = MOVEMENT[look.cal];
    try {
      const part = await (await load())[fn]({ M, F, S: F.metal(look.metal), look, renderer, frozen, report: own });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = GROUP_NAME[name] || name;
      return { ...part, own };
    } catch (err) {
      console.error(err);
      own.warnings.push(`${name}: left out (${(err && err.message) || err})`);
      return { group: new THREE.Group(), own };
    }
  };

  let worn = null, built = {}, asked = 0, disposed = false;   // built: name -> { key, part }
  /** Puts the watch in another version. False when it is not one of them, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = models.find(x => x.ref === ((wish && wish.ref) || wish));
    if (!m) return false;
    const ticket = ++asked;
    if (worn && worn.ref === m.ref) return true;
    const look = LOOKS[m.ref], next = {}, fresh = [];
    for (const [name, load, fn, keyOf] of PARTS) {
      if (only && !only.includes(name)) continue;
      const key = keyOf(look, m.ref);
      if (built[name] && built[name].key === key) next[name] = built[name];
      else fresh.push(next[name] = { key, part: await make(name, load, fn, look) });
      if (ticket !== asked || disposed) { fresh.forEach(b => strip(b.part)); return false; }
    }
    for (const [name, b] of Object.entries(built)) if (next[name] !== b) strip(b.part);
    built = next;
    worn = m;
    for (const b of Object.values(built)) if (!b.part.group.parent) group.add(b.part.group);
    // the same report object, with this version's entries in place of the last one's
    for (const k of Object.keys(report)) delete report[k];
    const warnings = checkDims(look.cal).map(f => `dims: ${f}`);
    if (only) warnings.push(`only these parts were asked for: ${only.join(', ')}`);
    for (const { part } of Object.values(built)) { Object.assign(report, part.own); warnings.push(...part.own.warnings); }
    Object.assign(report, { warnings, model: m.ref, parts: Object.keys(built) });
    return true;
  };
  await setModel(model) || await setModel(models[0]);

  const tick = (date, dt, camera) => { for (const { part } of Object.values(built)) if (part.tick) part.tick(date, dt, camera); };
  let way = 1;   // one way, then the other
  const push = { down() { way = -way; const mv = built.movement && built.movement.part; if (mv && mv.spin) mv.spin(PUSH * way); } };
  // the back and the movement change with the version, so what is pressed is looked up each time the stage asks
  const press = ['back', 'movement'].filter(n => built[n]).map(n => ({ get object() { return built[n].part.group; }, down: push.down }));
  const dispose = () => {
    disposed = true; asked++;
    for (const { part } of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of [...Object.values(F), ...Object.values(F.sets).flatMap(s => Object.values(s))]) if (m && m.isMaterial) m.dispose();
    F.dispose();
  };
  return { group, tick, press, dispose, report, setModel, get model() { return worn.ref; } };
}
