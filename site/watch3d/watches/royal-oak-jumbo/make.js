// The Royal Oak "Jumbo" Extra-Thin as a build that takes its metal: the steel watch (this folder's index.js) and the
// yellow gold one are the same parts in another finish, so one fix serves both.
//
// makeRoyalOak(variant) returns the build() the stage calls. variant (plain data):
//   id      the watch's id, for messages
//   metal   'steel' | 'gold': case, bezel, back and bracelet
//   dial    { base, light, groove, frame, dark, print, marks, ring, date, dateInk, smoke, gain } colours of the dial (dial.js):
//           print the names, marks the minute marks and SWISS MADE, ring the inner ring, ringFoot the light left at its foot (1 if left out), smoke how it darkens outwards: null or [[radius, share], ...]
//   back    { serial, marks } what is engraved on the case back besides "Royal Oak" (back.js)
//   rotor   'pink' | 'yellow' (movement.js)
//
// The part contract. Each part exports build<Part>({ M, F, V, renderer, frozen, report }) -> { group, tick?(date, dt,
// camera), dispose?() }. M: the kit's materials. F: this watch's own (finish.js). V: the variant. report: plain data; a
// check of a part's own that fails goes to report.warnings as a line starting with the part's name. frozen: the clock is
// pinned for a picture and nothing may move by dt. Sizes come from dims.js (the head) and band.js (the bracelet).
// Who builds what (the seams):
//   case.js      the mid-case with its lugs, the notches and slots at the lug ends, the bead-blasted underside, the lug
//                screws, the crown. Open through the middle: inside r 15.2 it stops at a plain wall.
//   bezel.js     everything above caseTop outside r 15.08: gasket, bezel, its eight screws; and the crystal.
//   dial.js      the dial, its print, the applied markers and monogram, the date, the inner ring up to the crystal.
//   hands.js     two hands, their hubs and the cap.
//   back.js      the ring below caseUnder with its screws and engraving, its glass, and the holder round the movement.
//   movement.js  calibre 7121 and its rotor, between moveZ0 and moveZ1, inside moveR.
//   bracelet.js  both halves from the studs in the lugs to the last pins.
//   clasp.js     the two blocks between the last pins, the AP badge, the pushers and the folded blades.
// ?parts=case,bezel in the address builds only those.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

function partsAsked() {
  try {
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked too
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URLSearchParams(location.search).get('parts') || new URL(first).searchParams.get('parts');
    return v ? v.split(',').map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

export function makeRoyalOak(V) {
  /** frozen: the time is pinned for a screenshot; nothing may then move by dt. */
  return async function build({ M, renderer, frozen = false }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const report = { warnings: checkDims().map(f => `dims: ${f}`) };
    const F = makeFinish(M, renderer, V.metal), built = {}, only = partsAsked();
    if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
    for (const [name, load, fn] of PARTS) {
      if (only && !only.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, V, renderer, frozen, report });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        group.add(part.group);
        built[name] = part;
      } catch (err) {
        console.error(err);
        report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
      }
    }
    const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
    const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); F.dispose(); };
    report.parts = Object.keys(built);
    return { group, tick, press: [], dispose, report };
  };
}
