// The Tudor Ranger 39 with the "Dune white" dial on its steel bracelet (ref. M79950-0008): what the stage needs to know
// about it, and the build that puts its parts together.
//
// THE PART CONTRACT. Every part file exports one build function that takes { M, renderer, frozen, report } and returns
// { group, tick?, dispose? }. Parts take their sizes from dims.js, the bracelet and the clasp from band.js, colours from
// finish.js, the shield, the rose and the letters from emblem.js. No part reads another part's file.
//   file         group      what is its own
//   case.js      case       mid-case, four lugs, the turned ring on the underside out to caseUnderR, crown and its tube.
//                           Steel from z = 0 to caseTop, plus the lug tips below 0. Leaves the bore under the dial dark
//   bezel.js     bezel      satin bezel, box crystal (meshes named crystal...), black gasket ring: all above caseTop
//   dial.js      dial       domed dial, print, numerals, batons, dots, satin rehaut from dialR to rehautR
//   hands.js     hands      three hands and the centre stack; each child of the group turns at a steady rate
//   back.js      back       case back below z = 0 inside backR: coin edge, engraved ring, plain centre
//   bracelet.js  bracelet   both end links, links 0 to 4 of both halves, screws, dark fillers. Fills report.bracelet
//   clasp.js     clasp      everything between the two pins N: hinge pieces, catch plate, cover, T-fit block, blades
//   strap.js     strap      the fabric strap worn instead of the bracelet, one length that runs behind the case
//   buckle.js    buckle     its frame buckle, tongue and two bar keepers, placed on strap.js's path (strapband.js)
// WHERE TWO PARTS MEET, one of them sinks 0.2 mm or more into the other, hidden from every side. Whose job it is:
//   case / bezel      bezel.js: a skirt at bezelNeckR - 0.3 goes down to caseTop - 0.25 inside the case. The 0.04 line
//                     between caseTop and bezelZ0 stays visible outside it. The case's top is closed from bezelNeckR - 1 out
//   bezel / rehaut    bezel.js: the gasket ring goes down to rehautZ - 0.2 just outside rehautR
//   dial / case       dial.js: the dial's edge and the rehaut's foot go 0.25 under the visible line. case.js leaves the
//                     bore open inside rehautR + 0.3 from z = 4 up, with a dark floor at z = 4
//   case / back       back.js: its wall goes up to z = +0.3 inside the case. case.js's underside ring starts at backR - 0.4
//   lug / end link    bracelet.js: the end link's sides stop 0.05 short of the lugs (a real seam, dark behind it) and its
//                     inner end goes 0.25 into the case flank. Its top line is lugTop(y) at the lug
//   crown / case      case.js, both
//   bracelet / clasp  clasp.js: its end pieces carry pin N of each half between the last links' rounded ends (rowGap
//                     apart) and wrap the pin; bracelet.js stops at its own link 4 and the pin's screw heads are the clasp's
// Nothing here is pressed or turned by the reader: no date, a fixed bezel, a screwed-down crown.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { applyLume, applySteel } from './finish.js';

export const about = {
  id: 'ranger-79950',
  label: '3D model of a satin steel field watch with a warm beige dial, black 3, 6, 9 and 12 numerals, arrow-shaped hands, on a three-row steel bracelet or a green fabric strap. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Ranger 39 mm, ref. 79950, "Dune white" dial.',
  // What Tudor sells this dial on, its own first: the steel bracelet (M79950-0008) and the fabric strap (M79950-0011).
  straps: [{ id: 'steel', name: 'Steel bracelet' }, { id: 'fabric', name: 'Green fabric strap' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// Each strap with its own clasp or buckle, built after the head and swapped by setStrap without touching it.
const STRAPS = {
  steel: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  fabric: [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']],
};

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does).
 *  strap: which of about.straps to wear (the first by default). */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const freeSteel = applySteel(M);
  applyLume(M);

  /** Builds a list of parts into `into`. A part that fails is left out and named, so one bad file never blanks the
   *  watch; the checks fail on the warning. */
  const make = async (list, into, own) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      try {
        const part = await (await load())[fn]({ M, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('it built nothing');
        into.add(part.group);
        parts[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err.message})`);
      }
    }
    return parts;
  };
  const head = await make(PARTS, group, report);
  const headWarnings = report.warnings.slice();

  // What the strap owns is freed when it comes off; the kit's materials (M) and their textures stay, the head uses them.
  const kit = new Set(Object.values(M).filter(v => v && (v.isMaterial || v.isTexture)));
  for (const m of [...kit]) if (m.isMaterial) for (const t of Object.values(m)) if (t && t.isTexture) kit.add(t);
  const release = (worn) => {
    worn.group.removeFromParent();
    for (const part of Object.values(worn.parts)) if (part.dispose) part.dispose();
    const gone = new Set(kit), drop = (x) => { if (!gone.has(x)) { gone.add(x); x.dispose(); } };
    worn.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (gone.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const own = { warnings: [] }, g = new THREE.Group();
    g.name = `worn: ${id}`;
    return { id, group: g, own, parts: await make(STRAPS[id], g, own) };
  };
  // The strap's entries in the report replace the last one's; the head's stay.
  const account = (worn) => {
    for (const key of ['bracelet', 'strap', 'clasp', 'buckle']) delete report[key];
    const { warnings, ...entries } = worn.own;
    Object.assign(report, entries, { warnings: [...headWarnings, ...warnings], strapWorn: worn.id });
    report.parts = [...Object.keys(head), ...Object.keys(worn.parts)];
  };
  let worn = await wear(STRAPS[strap] ? strap : about.straps[0].id);
  group.add(worn.group);
  account(worn);
  let asked = 0, disposed = false;
  /** Builds the other strap whole, then swaps it in. A later request, or the watch being freed, drops this one. */
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next); return false; }
    release(worn);
    worn = next;
    group.add(worn.group);
    account(worn);
    return true;
  };

  const parts = () => [...Object.values(head), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const part of parts()) if (part.tick) part.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { disposed = true; for (const part of parts()) if (part.dispose) part.dispose(); freeSteel(); };

  return { group, tick, press: [], dispose, report, get strap() { return worn.id; }, setStrap };
}
