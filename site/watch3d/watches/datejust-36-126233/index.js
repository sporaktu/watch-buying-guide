// The Rolex Datejust 36, ref. 126233-0017: what the stage needs to know about it, and the build that assembles its parts.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
//
// WHAT A PART IS GIVEN: build<Part>({ M, F, renderer, frozen, report })
//   M       the kit's materials (kit/materials.js): steel is M.polished, M.brushed, M.satin and their AO versions
//   F       this watch's own (finish.js): F.gold, F.goldMirror, F.goldAO, F.goldSatin, F.ink
//   report  plain data; push every failed check to report.warnings as text
// WHAT A PART RETURNS: { group, tick? }. The group is in the watch's own axes (dims.js): do not move it. tick(date, dt,
// camera) runs every frame. Do not swap or recolour a mesh's material after the build: lens.js has copied it.
//
// WHO BUILDS WHAT (one owner for each surface; where two parts meet, dims.js has the figure and they overlap by 0.2 mm)
//   case.js      mid-case as an open ring (nothing inside caseHoleR), lugs, chamfers, crown tube, crystal and its seat ring.
//                Polished steel all over, as on the watch.
//   crown.js     the gold winding crown, from crownX0 out, with its raised coronet.
//   back.js      case back, all steel, everything below z = 0 inside backR.
//   bezel.js     the fluted gold bezel, all of it, from bezelZ0 up.
//   dial.js      the dial's plate with its sunray and printing, the applied coronet, the date window, the date disc under
//                it (and whatever closes the case below that), the rehaut and its engraving.
//   gems.js      the ten settings and their diamonds, standing on dialZ.
//   hands.js     three hands and the cap. The group holds one child for each hand, turned about Z.
//   bracelet.js  the Jubilee: links, both end links. Steel outer rows, gold middle rows.
//   clasp.js     the Oysterclasp across the seam.
//   lens.js      the Cyclops, and the enlarged view through it of the dial, the diamonds and the hands.
//   coronet.js   the coronet, for every part that carries one.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { brightSteel, makeFinish } from './finish.js';
import { makeRooms } from './rooms.js';
import { buildLens } from './lens.js';
import { axes, models } from './models.js';

export const about = {
  id: 'datejust-36-126233',
  label: '3D model of a steel and yellow gold watch with a fluted bezel, a champagne dial set with ten diamonds and a five-row bracelet. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the Rolex Datejust 36, ref. 126233.',
  options: { axes, models },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['gems', () => import('./gems.js'), 'buildGems'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

/** frozen: the time is pinned for a screenshot. */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const rooms = makeRooms(renderer);
  const F = makeFinish(M, rooms), S = brightSteel(M, rooms);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    const mod = await load();
    const part = await mod[fn]({ M: S, F, renderer, frozen, report });
    if (!part || !part.group) throw new Error(`${about.id}: ${name} built nothing`);
    part.group.name = name;
    group.add(part.group);
    built[name] = part;
  }
  // Night: nothing on this dial is luminous (NOTES.md, Lume), so no material carries the kit's lume tag.
  const lens = buildLens({ M, watch: group, see: [built.dial.group, built.gems.group, built.hands.group] });
  group.add(lens.group);

  const parts = Object.values(built);
  const tick = (date, dt, camera) => {
    for (const part of parts) if (part.tick) part.tick(date, dt, camera);
    lens.tick(camera);
  };
  report.parts = [...Object.keys(built), 'cyclops'];
  report.throughLens = lens.split;
  const [{ ref }] = models;
  return { group, tick, press: [], dispose: rooms.dispose, report, model: ref, setModel: async (m) => m.ref === ref };
}
