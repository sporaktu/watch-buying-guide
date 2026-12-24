// The Portugieser Chronograph: what the stage needs to know about it, and the build that assembles its parts and
// drives them. Each part is its own file and takes its sizes from dims.js (band.js for the strap), so the parts meet.
//
// The contract between this file and a part:
//   export async function build<Part>({ M, F, renderer, frozen, report })
//     M         the kit's materials (kit/materials.js); F this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera) } and, in addition:
//     case      pushers: { start, reset }. Each is a Group whose own +Z axis points outward along the pusher, with
//               userData.moving set to the child Group that holds everything that travels when it is pressed (cap and
//               stem). This file slides `moving` along -Z by up to D.pusherTravel and treats a press anywhere on the
//               pusher group, unseen meshes included, as a press of the pusher.
//     hands     chrono: { running, elapsed, toggle(), reset() }. toggle() starts or stops it; reset() does nothing
//               and returns false while it runs, and otherwise sends the hands home and returns true.
//     back      follow(chrono): takes the chronograph the pushers work, so that the column wheel and the levers
//               behind the glass answer them.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish, leatherFinish } from './finish.js';

export const about = {
  id: 'portugieser-chrono',
  name: 'IWC Portugieser Chronograph',
  label: '3D model of a steel chronograph with a silver dial, blue numerals and hands, on an alligator strap. Drag to rotate.',
  hint: 'Drag to rotate. Click the top pusher to start and stop the chronograph, and the bottom one to reset it.',
  caption: 'After the IWC Portugieser Chronograph, ref. IW371605.',
  // The straps it can wear, its own first: IWC sells the IW371605 on the blue one with a folding clasp.
  straps: [{ id: 'blue', name: 'Blue alligator' }, { id: 'brown', name: 'Brown alligator' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['numerals', () => import('./numerals.js'), 'buildNumerals'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// Each strap with its own clasp, built after the head and swapped by setStrap without touching it. look is the
// strap's look in strap.js (and its leather in finish.js).
const STRAPS = {
  blue: { look: 'blue', parts: [['strap', () => import('./strap.js'), 'buildStrap'], ['clasp', () => import('./clasp.js'), 'buildClasp']] },
  brown: { look: 'brown', parts: [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']] },
};

/** frozen: the time is pinned for a screenshot; the chronograph is then at rest at zero and no pusher moves.
 *  strap: which of about.straps to wear (the first by default). */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const headWarnings = report.warnings.slice();

  // The strap and its clasp: one group, built whole before it replaces the one worn, and freed when taken off. What is
  // freed is what the strap made, not the kit's materials (M) or their textures, which the head uses too.
  const kit = new Set(), kitMaps = new Set();
  for (const v of Object.values(M)) {
    if (v && v.isTexture) kitMaps.add(v);
    if (v && v.isMaterial) { kit.add(v); for (const t of Object.values(v)) if (t && t.isTexture) kitMaps.add(t); }
  }
  const release = (g) => {
    g.removeFromParent();
    const seen = new Set();
    const drop = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose(); } };
    g.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (kit.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !kitMaps.has(t)) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const want = STRAPS[id];
    const own = { warnings: [] }, parts = {}, g = new THREE.Group();
    g.name = `strap: ${id}`;
    const F2 = { ...F, ...leatherFinish(want.look) };
    const { LOOKS } = await import('./strap.js');
    for (const [name, load, fn] of want.parts) {
      try {
        const mod = await load();
        const part = await mod[fn]({ M, F: F2, renderer, frozen, report: own, look: LOOKS[want.look] });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        g.add(part.group);
        parts[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return { id, group: g, own, parts };
  };
  // The strap's entries in the report replace the last one's; the head's stay.
  const account = (worn) => {
    for (const key of ['strap', 'buckle', 'clasp']) delete report[key];
    const { warnings, ...entries } = worn.own;
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  let worn = await wear(STRAPS[strap] ? strap : about.straps[0].id);
  group.add(worn.group);
  account(worn);
  let asked = 0, disposed = false;
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next.group); return false; }
    release(worn.group);
    worn = next;
    group.add(worn.group);
    account(worn);
    return true;
  };

  // The chronograph. The upper pusher starts and stops it; the lower one sends the hands back to zero, and as on the
  // watch does nothing while it runs. It is at rest when the watch first shows.
  const chrono = built.hands ? built.hands.chrono : null;
  const pushers = built.case && built.case.pushers ? built.case.pushers : null;
  if (chrono && built.back && built.back.follow) built.back.follow(chrono);
  const held = [];
  const press = [];
  if (pushers) {
    for (const [key, act] of [['start', () => chrono && chrono.toggle()], ['reset', () => chrono && chrono.reset()]]) {
      const object = pushers[key];
      if (!object || !object.userData.moving) { report.warnings.push(`case: no ${key} pusher to press`); continue; }
      const state = { object, pressed: false, travel: 0 };
      held.push(state);
      press.push({ object, down() { state.pressed = true; act(); }, up() { state.pressed = false; } });
    }
  }

  const tick = (date, dt, camera) => {
    for (const part of [...Object.values(built), ...Object.values(worn.parts)]) if (part.tick) part.tick(date, dt, camera);
    // A pressed pusher travels in, and springs back out when let go.
    for (const s of held) {
      const target = s.pressed ? 1 : 0;
      s.travel = frozen ? target : s.travel + (target - s.travel) * Math.min(1, dt * 22);
      s.object.userData.moving.position.z = -D.pusherTravel * s.travel;
    }
  };

  // The page was hidden for this long: a running chronograph has kept running.
  const idle = (seconds) => { if (chrono && chrono.running) chrono.elapsed += seconds; };

  // The stage frees the group, the strap worn included; a strap still being built is freed when it is ready.
  const dispose = () => { disposed = true; asked++; };
  return {
    group, tick, press, idle, report, dispose, setStrap,
    get strap() { return worn.id; },
  };
}
