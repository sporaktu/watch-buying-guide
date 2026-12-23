// The Brew Metric Retro Dial: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), its materials from finish.js and
// the coffee bean from emblem.js, so the parts meet and match.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, chrono, renderer, frozen, report })      (async allowed, but not for bracelet.js)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). Steel is F.polished, F.brushed, F.satin
//     chrono    the stopwatch (chrono.js); this file moves it on by dt before any part's tick
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// Which file builds what (nothing else may build it, so that no metal is made twice and none is left out):
//   case.js      the mid-case from z 0 to D.deckZ: deck, polished bevel, flank, the bevel under it, underside, lugs and the
//                slots between them; a floor so no light passes behind the dial; spring bars; the crown with its slots and
//                bean; the two pushers (they call chrono.startStop and chrono.reset and are its press entries)
//   bezel.js     the brushed cushion bezel from the deck up, the polished frame inside it (D.flange...), the crystal
//                (meshes named 'crystal...') and the dark line of its seat ('gasket ...')
//   dial.js      the black dial, the seconds ring round it, markers, lume dots, both counters, the date, the bean at 3
//   hands.js     a group named 'hands', one child per hand: hour, minute, running seconds, the two stopwatch hands and the pins
//   back.js      everything below z 0 at the back: walls, rim, screws, wording, ribs, ring and bean
//   bracelet.js  both halves' links and the bar between the lugs, on band.js
//   clasp.js     the folding clasp: cover with its bean, side walls, push-buttons, blades, from the last pins on
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeChrono, BEAT } from './chrono.js';
import { AXES, MODELS, wear } from './looks.js';

export const about = {
  id: 'brew-metric',
  label: '3D model of a small steel cushion-shaped chronograph with two silver counters and a ring of fifths of a second round its dial, on a tapering steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the upper pusher to start and stop the stopwatch, the lower one to set it back to zero.',
  caption: 'After the Brew Metric Retro Dial, ref. METRIC-BLK.',
  options: { axes: AXES, models: MODELS },
  // The kit's six directions, with distance and middle worked out so that the whole watch stands in each with a small margin.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 167, target: [-2, 4.5, -10.3] },
    front: { dir: [0, 0, 1], dist: 150, target: [1.2, 0.1, 2] },
    side: { dir: [1, 0.06, 0.03], dist: 176, target: [0.1, 0.3, -22.9] },
    back: { dir: [0.6, 0.1, -0.79], dist: 187, target: [-6.6, -1, -13.1] },
    clasp: { dir: [0.12, -0.16, -1], dist: 167, target: [3.6, -0.7, -29.5] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 160, target: [2.2, -4.3, -17.6] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
// The first list is the same on every version; the second is built again when another dial is picked.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];

/** For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those. Read from
 *  the address the page was opened with, since the page tidies unknown settings out of the live one. */
function askedParts() {
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const query = opened && opened.name.includes('?') ? new URL(opened.name).searchParams : null, asked = query && (query.get('parts') || query.get('only'));
  return asked ? asked.split(/[,-]/) : null;
}

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] }, F = makeFinish(M, renderer), chrono = makeChrono(), asked = askedParts();

  // What the kit and finish.js made is shared and stays; what a dial made for itself is freed when it is taken off.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) { if (p.dispose) p.dispose(); p.group.removeFromParent(); }
    const freed = new Set(shared), drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    for (const p of Object.values(unit.parts)) p.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
        drop(m);
      }
    });
    unit.F.dispose();
  };
  const make = async (list, into, own, finish) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (asked && !asked.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F: finish, chrono, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        if (into) into.add(part.group);
        parts[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return parts;
  };

  const head = { warnings: checkDims().map(f => `dims: ${f}`) }, built = await make(HEAD, group, head, F);
  let worn = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own);
    report.warnings = [...head.warnings, ...worn.own.warnings];
    report.model = worn.model.ref;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
    report.chrono = { stepsPerSecond: BEAT, counter: '60 minutes' };
  };
  const find = (m) => MODELS.find((x) => x.ref === (m && m.ref ? m.ref : m));
  /** Puts another dial in, with its hands. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish);
    if (!m) return false;
    const mine = ++ticket;
    if (worn && worn.model === m) return true;
    const unit = { model: m, own: { warnings: [] }, F: wear(F, M, m) };
    unit.parts = await make(FACE, null, unit.own, unit.F);
    if (mine !== ticket || disposed) { release(unit); return false; }
    if (worn) release(worn);
    worn = unit;
    for (const p of Object.values(unit.parts)) group.add(p.group);      // straight into the watch: the flat dial hides whatever stands beside 'hands'
    account();
    return true;
  };
  await setModel(find(model) || MODELS[0]);

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    for (const p of all()) if (p.tick) p.tick(date, dt, camera);
  };
  // Time that passed while no frames were drawn: a running stopwatch kept counting.
  const idle = (seconds) => { if (!frozen) chrono.idle(seconds); };
  const dispose = () => { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); worn.F.dispose(); F.dispose(); };
  const press = Object.values(built).flatMap((p) => p.press || []);
  return { group, tick, idle, press, dispose, report, setModel, get model() { return worn.model.ref; } };
}
