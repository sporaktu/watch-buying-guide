// Oris Big Crown ProPilot X Calibre 115, ref. 01 115 7759 7153-Set7 22 01TLC: 44 mm titanium, a dial cut away to a web of
// struts over the ten-day calibre 115, small seconds at half past seven, a power reserve with uneven steps at 3, a
// titanium bracelet with the LIFT clasp, and the calibre again through the back.
// The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated: NOTES.md here and
// research/watch3d/oris-propilot-x-115.md.
//
// The part contract. Each part is a module in this folder exporting
//   build<Part>({ M, F, renderer, frozen, report, state }) -> { group, tick?(date, dt, camera), dispose?(), press? }
// state: { days, winding, turn }, the spring. days is what is left in it, 0 to 10; winding is true while the crown is held
// down (case.js sets it from its press entry); turn is how far the crown has been turned in all, in radians. index.js moves
// days and turn on each tick, before the parts' own ticks; a part only reads them.
// M: the kit's materials. F: this watch's own (finish.js); use F for all the watch's metal. report: plain data the part may
// add to; a check of its own that fails goes to report.warnings as a line starting with the part's name. frozen: the
// clock is pinned for a picture, so nothing may move by dt. Sizes come from dims.js (the head) and band.js (the
// bracelet), never from a part's own guess where two parts meet. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock
// +X, z = 0 is the lowest point of the lugs' tips, mm. Parts on the back are drawn as seen from the back and turned over as
// a whole (rotation.y = PI), so their own x runs the other way.
// The flat stills (site/watch3d/flat.js) read the groups by name: glass is meshes whose names contain 'crystal', each
// hand is one child of the hands group, and the bracelet, clasp and back are left out by their names.
//
// Who builds what:
//   case      mid-case under the bezel, four lugs with their facets, crown guards, crown and its stem, the dark inside wall
//   bezel     the fluted bezel, the sloped flange with its ribs, the front crystal
//   dial      the openworked plate, all its print and lume, the small seconds ring, the power reserve scale
//   hands     hour, minute, small seconds and power reserve hands, the cap. Lengths and heights: dims.js
//   movement  movement-front.js: everything of the calibre on the dial side of z = 3.6, and the whole barrel with its spring
//             movement-back.js: everything behind z = 3.6, and the whole balance. movement.js only joins the two
//   back      the ring with its flutes, notches and engraving, the back crystal
//   bracelet  both end links, the U-shaped first links, all other links, their screws
//   clasp     from pin N of one half to pin N of the other: blade, cover with LIFT, its frame, the cross piece
// For work on one part at a time: ?parts=case-bezel builds only those.
import * as THREE from '../../vendor/three.module.js';
import { D, checkDims } from './dims.js';
import { makeFinish, dropFinish } from './finish.js';
import { shade } from './shade.js';

export const about = {
  id: 'oris-propilot-x-115',
  label: '3D model of an Oris Big Crown ProPilot X Calibre 115 in titanium: a dark grey dial cut away to a web of struts, with the mainspring, bridges and gilt wheels of the movement behind it, white hands, a small seconds dial, a power reserve scale from 10 to 0, a notched bezel and a titanium bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the crown to wind the ten-day spring.',
  caption: 'After the Oris Big Crown ProPilot X Calibre 115, ref. 01 115 7759 7153-Set7 22 01TLC.',
  views: {   // the kit's hero and back cut the bracelet and the clasp off at the picture's edge: this is a longer watch than most
    hero: { dir: [0.38, 0.41, 0.83], dist: 192, target: [0, 5, -13] },
    back: { dir: [0.6, 0.1, -0.79], dist: 188, target: [0, 0, -22] },
    side: { dir: [1, 0.05, 0.03], dist: 205, target: [0, 0, -25] },
    clasp: { dir: [0.12, -0.16, -1], dist: 178, target: [0, 0, -46] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 190, target: [0, -6, -25] },
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

function partsAsked() {
  try {
    // the page tidies its address before the watch is loaded, so the address it was opened with is asked
    const first = (performance.getEntriesByType('navigation')[0] || {}).name || location.href;
    const v = new URL(first).searchParams.get('parts');
    return v ? v.split(/[,-]/).map(s => s.trim()).filter(Boolean) : null;
  } catch (e) { return null; }
}

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);
  const state = { days: 6.25, winding: false, turn: 0 };   // 6.25 days is where the hand stands on the maker's picture
  const only = partsAsked();
  if (only) report.warnings.push(`only these parts were asked for: ${only.join(', ')}`);
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    try {
      const part = await (await load())[fn]({ M, F, renderer, frozen, report, state });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      console.error(err);
      report.warnings.push(`${name}: left out (${(err && err.message) || err})`);
    }
  }
  report.parts = Object.keys(built);
  let shadow = null;
  if (built.movement) try {   // the depth of the calibre: its metal is darkened where the dial and its own bridges keep the light away
    const halves = built.movement.group.children;
    shadow = shade({ root: built.movement.group, others: built.dial ? [built.dial.group] : [], still: m => halves.includes(m.parent), collars: { front: [D.flangeLowR, D.flangeTopZ], back: [D.windowR, D.backRimZ] } });
  } catch (err) { console.error(err); report.warnings.push(`shade: left out (${(err && err.message) || err})`); }
  const parts = Object.values(built);
  const tick = (date, dt, camera) => {
    if (!frozen && dt > 0) {
      state.days = Math.max(0, state.days - dt / 86400);
      if (state.winding && state.days < 10) { state.turn += 5 * dt; state.days = Math.min(10, state.days + 0.9 * dt); }   // a full wind takes many turns; here a few seconds
    }
    for (const p of parts) if (p.tick) p.tick(date, dt, camera);
  };
  const dispose = () => {
    for (const p of parts) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    if (shadow) shadow.dispose();
    dropFinish(F);
  };
  return { group, tick, press: parts.flatMap(p => p.press || []), dispose, report };
}
