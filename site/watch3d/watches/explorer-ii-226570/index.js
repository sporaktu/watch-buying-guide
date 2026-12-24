// The Rolex Explorer II (226570) with its white dial or its black one (models.js): what the stage needs to know about it, and the build that assembles
// its parts and drives them. Nothing is pressed or turned by the reader: the 24-hour bezel is fixed and the crown is
// screwed down. What moves are the four hands and the date, all from the local time hands.js and dial.js are given.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?() }.
//   model is a row of models.js for the face (dial, hands and lens), the one unit that is built again for the other dial.
//   M is the kit's materials, F is finish.js's. Clone before changing any of them. Group names are fixed:
//   case.js     buildCase      'case'      mid-case, four lugs, crown guards, crown and its tube, all below D.caseTop. Between
//                                          the lugs it ends in a flat wall at |y| = D.wallY. Open underneath inside D.backR.
//   back.js     buildBack      'back'      z <= 0 inside D.backRingR, down to D.backZ, overlapping the mid-case by 0.2.
//   bezel.js    buildBezel     'bezel'     fixed ring from D.bezelZ0 to D.bezelPeakZ with its sunk black figures; gasket line;
//                                          sapphire and Cyclops (meshes named 'crystal...') D.glassUnder to D.glassTop.
//   dial.js     buildDial      'dial'      plate at D.dialZ, print, applied markers up to D.markerTop, date, the engraved
//                                          rehaut D.dialR -> D.rehautR up to D.rehautZ, the ledge out to D.ledgeR.
//   hands.js    buildHands     'hands'     exactly one child per hand ('hour', 'gmt', 'minute', 'seconds') plus 'cap'; each
//                                          hand is turned only by rotation.z = -angle. The 24-hour hand reads local time x 15.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. Links k = 0..6
//                                          above (the last one half length), 0..4 below, and both end links, which reach
//                                          |y| = D.wallY - 0.2. Stops at pin N: the clasp's knuckles hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other.
//   lens.js     buildLens                  no group: draws the dial and the hands a second time, enlarged, where they are
//                                          seen through the Cyclops. Runs last, when both are built.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { buildLens } from './lens.js';
import { axes, models } from './models.js';

export const about = {
  id: 'explorer-ii-226570',
  label: '3D model of a steel GMT watch with a white or black dial, framed markers, an orange 24-hour hand, a fixed steel 24-hour bezel and a three-link steel bracelet. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Rolex Explorer II, ref. 226570.',
  options: { axes, models },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). model: the version to wear, one of
 *  models (the first by default). */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims().map(f => `dims: ${f}`), report = { warnings: base }, head = { warnings: base };
  const F = makeFinish(M, renderer);
  // The builders know only the kit's names, so the steel they ask for is swapped here for this watch's own: brushed and satin
  // without the stage's tint, and polished sides that mirror a room of their own.
  const G = { ...M, brushed: F.brushed, brushedAO: F.brushedAO, satin: F.satin };
  const steel = { case: { ...G, polished: F.side }, back: { ...G, polished: F.side, polishedAO: F.sideAO }, bracelet: { ...G, polishedAO: F.sideAO }, clasp: { ...G, polishedAO: F.sideAO } };

  const make = async (parts, into, own, m) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      try {
        const part = await (await load())[fn]({ M: steel[name] || M, F, renderer, frozen, report: own, model: m });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        into.add(part.group);
        built[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return built;
  };
  const built = await make(PARTS, group, head, null);

  // What a face made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
  const shared = new Set();
  for (const set of [M, F]) for (const v of Object.values(set)) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (face) => {
    for (const p of Object.values(face.parts)) if (p.dispose) p.dispose();
    face.group.removeFromParent();
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    face.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m) || gone.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // not a room it mirrors
        drop(m);
      }
    });
  };

  let worn = null, wears = null, asked = 0, disposed = false;
  // The face's entries in the report go when it does; the rest stay.
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own, { warnings: [...base, ...worn.own.warnings], model: wears.ref, parts: [...Object.keys(built), ...Object.keys(worn.parts)] });
  };
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = models.find(x => x.ref === (ref && ref.ref ? ref.ref : ref));
    if (!m) return false;
    const ticket = ++asked;
    if (!worn || worn.dial !== m.dial) {
      const face = { dial: m.dial, group: new THREE.Group(), own: { warnings: [] } };
      face.group.name = `face: ${m.dial}`;
      face.parts = await make(FACE, face.group, face.own, m);
      // The enlarged view through the Cyclops. It has copied the materials of the dial and the hands: none may be swapped later.
      face.lens = built.bezel && buildLens({ watch: group, dial: face.parts.dial && face.parts.dial.group, hands: face.parts.hands && face.parts.hands.group, report: face.own });
      if (ticket !== asked || disposed) { release(face); return false; }
      if (worn) release(worn);
      worn = face;
      group.add(face.group);
    }
    wears = m;
    account();
    return true;
  };
  await setModel(model) || await setModel(models[0]);

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); if (worn.lens) worn.lens.tick(camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { disposed = true; asked++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, press: [], dispose, report, setModel, get model() { return wears.ref; } };
}
