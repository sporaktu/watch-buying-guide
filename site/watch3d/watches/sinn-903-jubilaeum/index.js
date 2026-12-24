// The Sinn 903 Ti II Jubilaeum, ref. 903.100: what the stage needs to know about it, and the build that assembles its
// parts and drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), its
// materials from finish.js, its figures from figures.js and Sinn's script from emblem.js, so the parts meet and match.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, chrono, renderer, frozen, report })      (async allowed, but not for bracelet.js)
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js). NO part uses M.polished,
//               M.brushed or M.satin: those are steel, and this watch is titanium: F.tiPolished, F.tiSatin, F.tiBlast
//     chrono    the stopwatch (chrono.js); this file moves it on by dt before any part's tick
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// Which file builds what (nothing else may build it, so that no metal is made twice and none is left out):
//   case.js      everything of the mid-case: the satin flank z 0 to D.bandTop, the lugs, the polished cove from the flank's
//                foot in to D.underR at D.underZ, a floor ring and a ceiling ring so no light passes behind the dial, the
//                screw-down crown with its raised S, the two pushers (they call chrono.startStop and chrono.reset and are
//                its press entries), the spring bars
//   bezel.js     the fluted bezel from D.bezelZ0 up, the slide-rule ring inside it with its printed scale (one group that
//                turns as the reader holds the bezel: 'turning'), the crystal (meshes named 'crystal...') and its seat
//   dial.js      the blue dial out to D.dialR with all its print, the three silver sub-dials, the applied Sinn, the eight
//                lume bars and the 12
//   hands.js     a group named 'hands', one child per hand: hour, minute, small seconds (9), 30-minute counter (3),
//                12-hour counter (6), chronograph seconds, and the centre pin
//   back.js      the case back below D.underZ: satin edge, six notches, engraved ring, polished step, the sapphire
//                ('crystal back...'), and the dark inside wall round the movement
//   movement.js  the La Joux-Perret L112 behind the glass: everything from D.movementTopZ down to D.rotorZ
//   bracelet.js  both halves' links and the end links between the lugs, on band.js
//   clasp.js     the folding clasp across the seam, from the last pins on
//   strap.js     the brown cordovan strap in the box, on strapband.js, its keepers; buckle.js its pin buckle
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeChrono, BEAT } from './chrono.js';

export const about = {
  id: 'sinn-903-jubilaeum',
  label: '3D model of a titanium navigation chronograph with a blue sunburst dial, three silver subdials, a slide rule scale around the dial and a scalloped bezel that turns it, on a five-link titanium bracelet. Drag to rotate.',
  hint: 'Drag to rotate. Click the pushers to run the chronograph. Press and hold the bezel to turn the slide rule.',
  caption: 'After the Sinn 903 Ti II Jubil\u00e4um, ref. 903.100, limited to 500.',
  // Sinn sells it on the bracelet with the cordovan strap in the box.
  straps: [{ id: 'bracelet', name: 'Titanium bracelet' }, { id: 'cordovan', name: 'Brown cordovan strap' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// What holds it on the wrist, built after the head and swapped by setStrap without touching it.
const STRAPS = {
  bracelet: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  cordovan: [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']],
};

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. strap: which of about.straps to wear. */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer), chrono = makeChrono();
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const assemble = async (list, into, notes) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (asked && !asked.split(',').includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, chrono, renderer, frozen, report: notes });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        into.add(part.group);
        parts[name] = part;
      } catch (err) {
        notes.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return parts;
  };
  const built = await assemble(PARTS, group, report);
  const headWarnings = report.warnings.slice();

  // The bracelet or strap with its clasp or buckle: one group, built whole before it replaces the one worn, and freed when
  // taken off. What is freed is what it made itself, not the materials of M and F or their textures, which the head uses.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (g) => {
    g.removeFromParent();
    const freed = new Set(shared);
    const drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    g.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const own = { warnings: [] }, g = new THREE.Group();
    g.name = `worn: ${id}`;
    return { id, group: g, own, parts: await assemble(STRAPS[id], g, own) };
  };
  const press = [];
  let worn = null, keys = [];
  // Its entries in the report, and its parts to press, take the place of the last one's; the head's stay.
  const putOn = (next) => {
    if (worn) release(worn.group);
    worn = next;
    group.add(worn.group);
    for (const k of keys) delete report[k];
    const { warnings, ...entries } = worn.own;
    keys = Object.keys(entries);
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
    press.splice(0, press.length, ...[...Object.values(built), ...Object.values(worn.parts)].flatMap(p => p.press || []));
  };
  putOn(await wear(STRAPS[strap] ? strap : about.straps[0].id));

  let ticket = 0, disposed = false;
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const mine = ++ticket;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (mine !== ticket || disposed) { release(next.group); return false; }   // another was asked for meanwhile
    putOn(next);
    return true;
  };

  report.chrono = { beatsPerSecond: BEAT, counters: '30 minutes, 12 hours' };
  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => {
    if (!frozen) chrono.advance(dt);
    for (const p of all()) if (p.tick) p.tick(date, dt, camera);
  };
  // Time that passed while no frames were drawn: a running stopwatch kept counting.
  const idle = (seconds) => { if (!frozen) chrono.idle(seconds); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, idle, press, dispose, report, setStrap, get strap() { return worn.id; } };
}
