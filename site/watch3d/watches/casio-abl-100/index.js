// The Casio Vintage ABL-100 on its metal bracelets: the gold ABL-100WEG-9A first, and five sisters (models.js, looks.js). A plated plastic case with four buttons,
// a printed plate, a live liquid crystal display (module 3565) and a steel bracelet with a sliding clasp. The watch for the shared stage (../../kit/stage.js). What
// is measured and what is estimated: NOTES.md, research/watch3d/casio-abl-100.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, S, B, look, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
// M: the kit's materials. F: this watch's own (finish.js). S: the plated resin of this version's case, F.metal(look.metal). B: { band, slider }, the bracelet's metal
// and the clasp slider's, F.metal() sets too. Case, bezel, bracelet and clasp take their metal from S or B, never from M. look: the version's row in looks.js.
// report: plain data the part may add to; a check that fails is a line in report.warnings that starts with the part's name. frozen: nothing may move by dt.
// Sizes shared by two parts come from dims.js (the head) and band.js (the bracelet and clasp); a part never changes them.
// Who builds what:
//   case.js      everything of plated resin outside the bezel's outer edge LINE.bezel: the walls, the ledge under the bezel, the two strips at 12 and at 6 with the groove
//                between them, the lugs, the guards, the notches for the bracelet, the spring bars, and the dark inside (nothing may be seen through the case).
//                Returns also `buttons`: { adjust, light, mode, search }, one Object3D each with its middle at D.btnAt, x = D.btnX at its face; index.js presses them
//   bezel.js     the bezel from LINE.bezel in to LINE.glass (its polished face and the slope down to the ledge outside), the black rim under the glass's edge, and the
//                glass (meshes named crystal...)
//   dial.js      the printed plate from LINE.glass in to the window, at D.plateZ, with every word, ring and line, and the window's cut walls down to the display
//   display.js   everything seen in the window: reflector, printed figures, segments, light (segments.js, module.js)
//   back.js      the steel back with its engraving and screws: everything under z = 0 inside the lugs
//   bracelet.js  the two end pieces with their rolled tubes and all links of solveBand() that are not `inClasp`
//   clasp.js     the slider, the cover with CASIO, the short half's base, the wrist plate, and the links of the long half that are `inClasp`: the tail
// A part is built again only when what it depends on changes: the last item of each row in PARTS says what that is.
// The flat still reads the groups by name: glass is meshes whose names contain 'crystal'; bracelet, clasp and back are left out by their names.
// For work on one part at a time: ?only=case-bezel.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { LOOKS } from './looks.js';
import { axes, models } from './models.js';
import { makeModule } from './module.js';

// The head seen from the front, buttons and all, for the flat dial: a quarter, mirrored.
const QUARTER = [[18.55, 0], [18.55, 3.2], [19.0, 3.4], [19.05, 4.75], [19.95, 4.8], [19.95, 7.3], [19.05, 7.35], [18.9, 8.6], [17.1, 9.85], [13.35, 16.55], [12.55, 18.45], [11.25, 20.85], [0, 20.85]];
const outline = [...QUARTER, ...QUARTER.slice(0, -1).reverse().map(([x, y]) => [-x, y]), ...QUARTER.slice(1).map(([x, y]) => [-x, -y]), ...QUARTER.slice(1, -1).reverse().map(([x, y]) => [x, -y])];

export const about = {
  id: 'casio-abl-100',
  name: 'Casio Vintage ABL-100',
  crystal: 'acrylic',      // a clear resin
  label: '3D model of a Casio digital watch with an eight-sided plated case, four side buttons, a gray liquid crystal display and a slim metal bracelet, showing the current time, day and date. The caption below names the version. Drag to turn.',
  hint: 'Drag to rotate. The four buttons work: ADJUST shows the steps, LIGHT the backlight.',
  caption: 'After the Casio Vintage ABL-100.',
  options: { axes, models },
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 182, target: [0, 0, -22] } },   // the kit's own cuts the clasp off
  flat: { outline },
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase', l => l.metal],
  ['bezel', () => import('./bezel.js'), 'buildBezel', l => `${l.metal} ${l.plate.finish === 'grain' ? l.plate.ground : 'black rim'}`],     // the rim wears the plate's own paint where that is sandy
  ['dial', () => import('./dial.js'), 'buildDial', (l, ref) => ref],
  ['display', () => import('./display.js'), 'buildDisplay', l => l.lcd],
  ['back', () => import('./back.js'), 'buildBack', () => 'steel'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet', l => l.band],
  ['clasp', () => import('./clasp.js'), 'buildClasp', l => `${l.band} ${l.slider}`],
];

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
  const report = { warnings: [] }, F = makeFinish(M, renderer), module = makeModule();   // one module for all versions: a running stopwatch runs on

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

  // From the front only a sliver of a button shows, too little for a finger: a zone nobody sees stands round it. It stays above the steel back, because the wrist view
  // counts it as a part and would hold the watch off the skin.
  const zoneMat = new THREE.MeshBasicMaterial({ visible: false });
  const zones = (part) => {
    for (const [name, o] of Object.entries(part.buttons || {})) {
      const zone = new THREE.Mesh(new THREE.BoxGeometry(5.5, 7.5, 6), zoneMat);
      zone.name = `press zone ${name}`; zone.visible = false;
      zone.position.set(D.btnAt[name][0] * 1.6, 0, 0.6); o.add(zone);
    }
  };
  const make = async (name, load, fn, look) => {
    const own = { warnings: [] };
    try {
      const part = await (await load())[fn]({ M, F, S: F.metal(look.metal), B: { band: F.metal(look.band), slider: F.metal(look.slider) }, look, renderer, frozen, report: own, module });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      if (name === 'case') {
        const n = Object.keys(part.buttons || {}).length;
        if (n !== 4) own.warnings.push(`case: ${n} buttons, not 4`);
        zones(part);
      }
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
    const warnings = checkDims().map(f => `dims: ${f}`);
    if (only) warnings.push(`only these parts were asked for: ${only.join(', ')}`);
    for (const { part } of Object.values(built)) { Object.assign(report, part.own); warnings.push(...part.own.warnings); }
    Object.assign(report, { warnings, model: m.ref, parts: Object.keys(built) });
    return true;
  };
  await setModel(model) || await setModel(models[0]);

  const tick = (date, dt, camera) => {
    if (!frozen) module.pass(Math.min(dt || 0, 0.5));
    for (const { part } of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  // The case changes with the version, so the button is looked up each time the stage asks.
  const button = (name) => built.case && built.case.part.buttons && built.case.part.buttons[name];
  const press = ['adjust', 'light', 'mode', 'search'].filter(button).map((name) => {
    const home = button(name).position.x;
    return {
      get object() { return button(name); },
      down() { button(name).position.x = home - D.btnAt[name][0] * D.btnTravel; module.press[name](); },
      up() { button(name).position.x = home; if (name === 'mode') module.press.up(); },
    };
  });
  const dispose = () => {
    disposed = true; asked++;
    for (const { part } of Object.values(built)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    zoneMat.dispose();
    F.dispose();
  };
  return { group, tick, press, dispose, report, setModel, get model() { return worn.ref; } };
}
