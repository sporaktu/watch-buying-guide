// The Rolex Oyster Perpetual in every version Rolex sells of one size: the build that assembles its parts and drives them, for the
// index.js of each size's watch. Nothing on it is pressed or turned by the reader: no date, no turning bezel, a screwed-down crown.
// The only things that move are the three hands. The part files are shared by the sizes, and what differs between two sizes stands
// in each watch's own folder: its measurements (dims.js) and its versions (models.js).
// Every version of a size is the same steel watch with another dial, so the dial and the hands (whose metal goes with it) are the
// one unit that is built again for a new version; all the rest is built once.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from the watch's own dims.js, by way of size.js (band.js for the bracelet and clasp). A part that finds a shared
//   figure wrong uses a local constant marked `// NOT IN DIMS:` with its measurement. No part edits another's file.
//   Each is a function of the size (size.js) that returns  build<Part>({ M, F, renderer, frozen, report, model }) ->
//   { group, tick?(date, dt, camera), dispose?(), wear?(model) }.  M is the kit's materials, F is finish.js's: clone before changing
//   any of them. model is a row of models.js for the unit that changes, null for the parts built once: what changes on those with
//   the version is done in wear(model). Group names are fixed:
//   case.js     buildCase      'case'      mid-case, four lugs, crown and its tube, all below D.caseTop. Between the lugs
//                                          it ends in a flat wall at |y| = D.wallY, engraved at 12 with the version's reference.
//                                          Open underneath inside D.backR.
//   back.js     buildBack      'back'      z <= 0 inside D.backR, down to D.backZ, overlapping the mid-case by 0.2.
//   bezel.js    buildBezel     'bezel'     dome from D.bezelZ0 to D.bezelTop, inner wall at D.bezelInnerR; gasket line;
//                                          sapphire (meshes named 'crystal...') D.glassUnder to D.glassTop, r <= D.glassR.
//   rehaut.js   buildRehaut    'rehaut'    the engraved rehaut D.dialR -> D.rehautR and the steel ledge out to D.ledgeR.
//   dial.js     buildDial      'dial'      plate at D.dialZ, print, applied markers and coronet up to D.markerTop.
//   hands.js    buildHands     'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each hand
//                                          is turned only by rotation.z = -angle.
//   bracelet.js buildBracelet  'bracelet'  NOT async, loads in node, exports BRACELET, fills report.bracelet. The links of both halves
//                                          and both end links; the end link reaches |y| = D.wallY - 0.2.
//                                          Stops at pin N: the clasp's knuckles hold it.
//   clasp.js    buildClasp     'clasp'     everything between pin N of one half and pin N of the other.
//   faces.js    what each dial is: its colours, its print, its metal. finish.js, coronet.js and print.js serve them all.
import * as THREE from '../../vendor/three.module.js';
import { makeFinish } from './finish.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['rehaut', () => import('./rehaut.js'), 'buildRehaut'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export function oysterPerpetual(size, models) {
  /** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). model: the version to wear,
   *  one of models (the first by default). */
  return async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const base = size.checkDims().map(f => `dims: ${f}`), report = { warnings: base }, head = { warnings: base };
    const q = size.bezelRatios();
    head.bezel = { dome: +q.dome.toFixed(4), ring: +q.ring.toFixed(4) };
    const F = makeFinish(M, renderer);
    // The band's builder knows only the kit's names, so its polished steel is swapped here for the sides' own.
    const steel = { case: { ...M, polished: F.side }, bracelet: { ...M, polishedAO: F.sideAO }, clasp: { ...M, polishedAO: F.sideAO } };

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
          // not a room it mirrors (a render target): that is F's or the display case's
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
          drop(m);
        }
      });
    };

    const make = async (parts, into, own, m) => {
      const built = {};
      for (const [name, load, fn] of parts) {
        try {
          const part = await size.part((await load()).default)[fn]({ M: steel[name] || M, F, renderer, frozen, report: own, model: m });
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
        if (ticket !== asked || disposed) { release(face); return false; }
        if (worn) release(worn);
        worn = face;
        group.add(face.group);
      }
      for (const p of Object.values(built)) if (p.wear) p.wear(m);
      wears = m;
      account();
      return true;
    };
    await setModel(model || models[0]) || await setModel(models[0]);

    const all = () => [...Object.values(built), ...Object.values(worn.parts)];
    const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
    // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
    const dispose = () => { disposed = true; asked++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
    return { group, tick, press: [], report, dispose, setModel, get model() { return wears.ref; } };
  };
}
