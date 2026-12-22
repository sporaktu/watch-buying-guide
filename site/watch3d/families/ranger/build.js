// The Tudor Ranger in every version of one size: the build that assembles its parts, for the index.js of each size's watch. The
// part files are shared by the sizes; what differs between two sizes stands in each watch's own folder: its measurements (dims.js) and
// its versions (models.js). Case, bezel and back are built once; the face (dial, hands) and the band (bracelet and clasp, or
// strap and buckle) are two units, each built again only when a new version needs another one, and loaded only then.
//
// THE PART CONTRACT. Every part file is a function of the size (size.js) that returns one build function taking { M, renderer, frozen, report, model } and returning
// { group, tick?, dispose? }. model is the version (a row of models.js), null for the parts built once. Parts take their sizes from the watch's dims.js by way of size.js, the bracelet and the clasp from band.js, colours from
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
//   ../tudor/fabric-strap.js   strap   the fabric strap worn instead of the bracelet, one length that runs behind the case
//   ../tudor/fabric-buckle.js  buckle  its frame buckle, tongue and two bar keepers, placed on the strap's path (../tudor/fabric-line.js)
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
import { applyLume, applySteel } from './finish.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
// The back is built after the face, so it is not in one list with the case and the bezel.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
];
const BACK = [['back', () => import('./back.js'), 'buildBack']];
const BAND = {
  steel: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  fabric: [['strap', () => import('../tudor/fabric-strap.js'), 'buildStrap'], ['buckle', () => import('../tudor/fabric-buckle.js'), 'buildBuckle']],
};
// What a version is made of beyond the parts built once: two units, each built again only when its own key changes.
const UNITS = {
  face: { key: (m) => m.dial,
    parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => m.strap, parts: (m) => BAND[m.strap] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export function ranger(size, models) {
  /** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does).
   *  model: the version to wear, one of models or its reference (the first by default). */
  async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const head = { warnings: size.checkDims().map(f => `dims: ${f}`) };
    const report = { warnings: head.warnings };
    applySteel(M);
    applyLume(M);

    /** Builds a list of parts into `into`. A part that fails is left out and named, so one bad file never blanks the
     *  watch; the checks fail on the warning. */
    const make = async (list, into, own, model) => {
      const parts = {};
      for (const [name, load, fn] of list) {
        try {
          const part = await size.part((await load()).default)[fn]({ M, renderer, frozen, report: own, model });
          if (!part || !part.group) throw new Error('it built nothing');
          into.add(part.group);
          parts[name] = part;
        } catch (err) {
          own.warnings.push(`${name}: left out (${err.message})`);
        }
      }
      return parts;
    };
    const makeUnit = async (name, m) => {
      const unit = { name, key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] } };
      unit.group.name = `${name}: ${unit.key}`;
      unit.parts = await make(UNITS[name].parts(m), unit.group, unit.own, m);
      return unit;
    };

    // What a unit owns is freed when it comes off; the kit's materials (M) and their textures stay, the other parts use them.
    const kit = new Set(Object.values(M).filter(v => v && (v.isMaterial || v.isTexture)));
    for (const m of [...kit]) if (m.isMaterial) for (const t of Object.values(m)) if (t && t.isTexture) kit.add(t);
    const release = (unit) => {
      unit.group.removeFromParent();
      for (const part of Object.values(unit.parts)) if (part.dispose) part.dispose();
      const gone = new Set(kit), drop = (x) => { if (!gone.has(x)) { gone.add(x); x.dispose(); } };
      unit.group.traverse((o) => {
        if (o.geometry) drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (gone.has(m)) continue;
          for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
          drop(m);
        }
      });
    };

    const worn = {};
    const put = (unit) => { worn[unit.name] = unit; group.add(unit.group); };
    const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));

    // The first version is put together in the order the watch is drawn in: case, bezel, face, back, band.
    let wears = find(model) || models[0];
    const built = await make(HEAD, group, head, null);
    put(await makeUnit('face', wears));
    const back = { warnings: [] };
    Object.assign(built, await make(BACK, group, back, null));
    put(await makeUnit('band', wears));

    let asked = 0, disposed = false;
    // A unit's entries in the report go when it does; the rest stay.
    const account = () => {
      for (const key of Object.keys(report)) delete report[key];
      const { face, band } = worn;
      Object.assign(report, head, face.own, back, band.own, {
        warnings: [head, face.own, back, band.own].flatMap((own) => own.warnings),
        strapWorn: band.key, model: wears.ref,
        parts: ['case', 'bezel', 'dial', 'hands', 'back'].filter((n) => built[n] || face.parts[n]).concat(Object.keys(band.parts)),
      });
    };
    account();

    /** Puts the watch in another version, building what differs whole, then swapping it in. False when it is not one that is
     *  sold, or when a later wish, or the watch being freed, has overtaken this one. */
    const setModel = async (ref) => {
      const m = find(ref);
      if (!m) return false;
      const ticket = ++asked;
      const next = [];
      for (const name of Object.keys(UNITS)) if (worn[name].key !== UNITS[name].key(m)) next.push(await makeUnit(name, m));
      if (ticket !== asked || disposed) { next.forEach(release); return false; }
      for (const unit of next) { release(worn[unit.name]); put(unit); }
      wears = m;
      account();
      return true;
    };

    const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
    const tick = (date, dt, camera) => { for (const part of all()) if (part.tick) part.tick(date, dt, camera); };
    // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
    const dispose = () => { disposed = true; for (const part of all()) if (part.dispose) part.dispose(); };

    return { group, tick, press: [], report, dispose, setModel, get model() { return wears.ref; } };
  }
  return build;
}
