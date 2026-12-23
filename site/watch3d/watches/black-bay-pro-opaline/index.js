// The Black Bay Pro in the versions Tudor sells (models.js), by default with the opaline dial on the steel bracelet: what the
// stage needs to know about it, and the build that assembles its parts. Case, bezel and back are built once. The face (dial,
// hands) and the band are two units, each built again only when a new version needs another one, and loaded only then.
//
// Part contract. Every part file exports one function, `buildX({ M, F, renderer, frozen, report, model })`, returning
// { group, tick?(date, dt, camera), dispose?(), wear?(model) }. M is the kit's materials, F this watch's own (finish.js). Units are mm, the
// dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the underside of the mid-case. Shared sizes come from dims.js
// (band.js for the bracelet) and are never repeated or changed in a part file. Every failed check goes to report.warnings.
// model is the version, a row of models.js; null for the parts built once: what a version changes on them is done in wear(model). M and F are shared by every version: a part that
// wants another colour clones first.
//
// Which file builds which steel, so nothing is made twice or left out:
//   case.js     mid-case, lugs, crown with its rose, the dark inner wall under the dial. From the underside up to bezelZ0.
//   bezel.js    the fixed bezel with its cut 24-hour scale, the crystal, the ring it stands on and its gasket.
//   dial.js     dial with its print, applied markers, date window and disc, the steel rehaut up to rehautZ.
//   hands.js    GMT, hour, minute and seconds hands, one child each, and the centre stack.
//   back.js     the solid screwed case back: everything below z = 0 inside backR. The lugs' undersides belong to case.js.
//   bracelet.js both end links and all 13 links with their rivets, up to the last pin of each half.
//   clasp.js    the T-fit clasp between those two pins: cover, end piece with the shield catch, blades, slide, spring bars.
// The two straps are Tudor's shared ones, ../../families/tudor/: each file there is a function of the size (strapsize.js) that returns its
// build function. They take the kit's steels, so they get a copy of M whose polished one is this watch's own, lit for the display case.
//   fabric-strap.js, fabric-buckle.js   one length of cloth behind the case, its frame buckle with the raised shield plate, two bar keepers
//   hybrid-strap.js                     leather on rubber in two pieces, two keepers; and the folding clasp (folding-clasp.js)
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { axes, models } from './models.js';
import { size } from './strapsize.js';

export const about = {
  id: 'black-bay-pro-opaline',
  label: '3D model of a steel watch with an opaline or a black dial, snowflake hands, a yellow 24-hour hand and a fixed steel 24-hour bezel. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Black Bay Pro, ref. M79470-0004.',
  options: { axes, models },
  // The kit's opening view looks through the loop at the wrist side of the closed clasp, beside the case at 3 o'clock.
  // This one, 13 degrees round and 14 up, keeps the clasp behind the head.
  views: { hero: { dir: [0.218, 0.242, 0.945], dist: 172, target: [0, 0, -9] } },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['back', () => import('./back.js'), 'buildBack'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];
const BAND = {
  bracelet: [
    ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
    ['clasp', () => import('./clasp.js'), 'buildClasp'],
  ],
  fabric: [
    ['strap', () => import('../../families/tudor/fabric-strap.js'), 'buildStrap', true],     // true: a shared part, made for this size
    ['buckle', () => import('../../families/tudor/fabric-buckle.js'), 'buildBuckle', true],
  ],
  hybrid: [
    ['strap', () => import('../../families/tudor/hybrid-strap.js'), 'buildStrap', true],
    ['clasp', () => import('../../families/tudor/hybrid-strap.js'), 'buildClasp', true],
  ],
};
const UNITS = {
  face: { key: (m) => m.dial, parts: () => FACE },
  band: { key: (m) => m.band, parts: (m) => BAND[m.band] },
};

/** frozen: the time is pinned for a screenshot; nothing then moves by dt. model: the version to wear, one of models (the first by default). */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] }, head = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M, renderer);   // tags the lume for the night view, so before any part clones it

  // For looking at a part by itself (the case back without the bracelet in the way): ?parts=case,back builds only those.
  // The page tidies its address before a watch is built, so the address it was opened with is read instead.
  const opened = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.name || globalThis.location?.href;
  const asks = opened ? new URL(opened).searchParams.get('parts') : null;
  const only = asks ? asks.split(',') : null;

  // What a unit made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
    unit.group.removeFromParent();
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    unit.group.traverse((o) => {
      drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m) || gone.has(m)) continue;
        // not a room it mirrors (a render target): that is the display case's, or this watch's own
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
        drop(m);
      }
    });
  };

  const make = async (parts, into, own, m) => {
    const built = {};
    for (const [name, load, fn, isShared] of parts) {
      if (only && !only.includes(name)) continue;
      try {
        const file = await load(), from = isShared ? size.part(file.default) : file;
        const part = await from[fn]({ M: isShared ? { ...M, polishedAO: F.link } : M, F, renderer, frozen, report: own, model: m });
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
  const makeUnit = async (name, m) => {
    const unit = { name, key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] } };
    unit.group.name = `${name}: ${unit.key}`;
    unit.parts = await make(UNITS[name].parts(m), unit.group, unit.own, m);
    return unit;
  };

  const built = await make(PARTS, group, head, null);
  let worn = {}, wears = null, asked = 0, disposed = false;
  // A unit's entries in the report go when it does; the rest stay.
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    const units = Object.values(worn);
    Object.assign(report, head, ...units.map((u) => u.own));
    report.warnings = [...head.warnings, ...units.flatMap((u) => u.own.warnings)];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...units.flatMap((u) => Object.keys(u.parts))];
  };
  const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++asked;
    const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
    if (ticket !== asked || disposed) { next.forEach(release); return false; }
    for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
    for (const p of Object.values(built)) if (p.wear) p.wear(m);
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
  const tick = (date, dt, camera) => {
    for (const p of all()) if (p.tick) p.tick(date, dt, camera);
    if (worn.face && worn.face.own.date !== undefined) report.date = worn.face.own.date;   // the dial's, which changes at midnight
  };
  // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { disposed = true; asked++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, press: [], dispose, report, setModel, get model() { return wears.ref; } };
}
