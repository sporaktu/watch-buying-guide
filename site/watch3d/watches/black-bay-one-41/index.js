// The Tudor Black Bay One 41 in the twelve versions it is sold in (models.js), by default in steel with the blue dial, ref.
// M79680-0002: what the stage needs to know about it, and the build that puts its parts together.
//
// Case, back and crystal are built once. The face (dial, hands), the metal (bezel, crown) and the band (bracelet, clasp) are three units,
// each built again only when a new version needs another one. Every version has the same shapes: a dial is a row of finish.js's DIALS,
// gold is steel turned gold there, and only the diamonds bring a file of their own.
//
// THE PART CONTRACT. Every part file exports build functions that take { M, renderer, frozen, report } and, for a unit's part, also
//   gold    the yellow gold twins of M.polished, M.polishedAO and M.bezel where this part has gold on this version, else null
//   look    the dial's row of DIALS;  lume  the lume of hands and markers;  stones  whether diamonds stand in the dots' places
// and return { group, tick?, dispose? }. M is the kit's with the watch's own steel in it (steel.js), also as M.flank and M.bezel. Parts take their sizes from dims.js, the bracelet and the clasp from band.js, colours from
// finish.js, the shield, the rose and the letters from emblem.js. stones.js is dial.js's. No other part reads another part's file.
//   file         group      what is its own
//   case.js      case       mid-case, four lugs, the underside out from backR - 0.4, crown and its tube (group crown). Steel from z = 0 to
//                           caseTop plus the lug tips below 0. Leaves the bore under the dial dark
//   bezel.js     bezel      the fixed bezel, flat crystal (meshes named crystal...), black gasket (group crystal): all above caseTop
//   dial.js      dial       flat sunray dial, print, applied markers, polished rehaut from dialR to rehautR
//   hands.js     hands      three hands and the centre stack; each child of the group turns at a steady rate
//   back.js      back       the solid case back below z = 0 inside backR
//   bracelet.js  bracelet   both end links, segments 0 to 12 of both halves, pins, dark fillers. Fills report.bracelet
//   clasp.js     clasp      everything between the two pins 13: end pieces, cover, shield catch, T-fit block, blades
// WHERE TWO PARTS MEET, one of them sinks 0.2 mm or more into the other, hidden from every side. Whose job it is:
//   case / bezel      bezel.js: a skirt at bezelR - 1 goes down to caseTop - 0.25 inside the case. The 0.04 line between
//                     caseTop and bezelZ0 stays visible. The case's top is closed from r 17.15 out
//   bezel / rehaut    bezel.js: the gasket goes down to rehautZ - 0.2 just outside rehautR
//   dial / case       dial.js: the dial's edge and the rehaut's foot go 0.25 under the visible line. case.js leaves the bore
//                     open inside rehautR + 0.2 from z = 4 up, with a dark floor at z = 4
//   case / back       back.js: its wall goes up to z = +0.3 inside the case. case.js's underside starts at backR - 0.4
//   lug / end link    bracelet.js: the end link's sides stop 0.05 short of the lugs and its inner end goes into the case
//   crown / case      case.js, both
//   bracelet / clasp  clasp.js holds pin 13 of each half in rows 1, 3 and 5 (indices 0, 2, 4), between the last segment's
//                     rows 2 and 4
// Nothing here is pressed or turned by the reader: no date, a fixed bezel, a screwed-down crown.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { DIALS, applyLume, makeExtras } from './finish.js';
import { axes, models } from './models.js';
import { makeSteel } from './steel.js';

export const about = {
  id: 'black-bay-one-41',
  label: '3D model of a watch in steel, or in steel and yellow gold, with a sunray dial, triangle, dot and bar markers, a snowflake hour hand and a smooth polished bezel, on a five-row bracelet. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Black Bay One 41 mm, ref. M79680-0002, blue dial.',
  options: { axes, models },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crystal', () => import('./bezel.js'), 'buildCrystal'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// What changes with the version: each unit is built again only when its own key changes.
const UNITS = {
  metal: { key: (m) => m.metal, gilt: (m) => m.metal === 'gold', parts: [
    ['bezel', () => import('./bezel.js'), 'buildBezel'],
    ['crown', () => import('./case.js'), 'buildCrown'],
  ] },
  face: { key: (m) => `${m.dial} ${m.markers}`, gilt: (m) => !!DIALS[m.dial].gilt, parts: [
    ['dial', () => import('./dial.js'), 'buildDial'],
    ['hands', () => import('./hands.js'), 'buildHands'],
  ] },
  band: { key: (m) => m.metal, gilt: (m) => m.metal === 'gold', parts: [
    ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
    ['clasp', () => import('./clasp.js'), 'buildClasp'],
  ] },
};
// The hands and the frames on the dial keep the kit's steel; all other steel is steel.js's.
const KIT_STEEL = new Set(['dial', 'hands']);
// For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those. The crown comes
// with the case and the crystal with the bezel, unless they are named themselves.
const WITH = { crown: 'case', crystal: 'bezel' };

/** frozen: the time is pinned for a screenshot; nothing may then move by dt (nothing here does). model: the version to wear, one of models. */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims().map(f => `dims: ${f}`), report = { warnings: base };
  applyLume(M);
  const asked = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('parts');
  const only = asked ? asked.split(',') : null, wanted = (name) => !only || only.includes(name) || only.includes(WITH[name]);

  // The kit's materials and the gold and cream ones stay when a unit is taken off; what a part made for itself goes with it.
  const shared = new Set(), keep = (m) => { shared.add(m); for (const t of Object.values(m)) if (t && t.isTexture) shared.add(t); };
  for (const v of Object.values(M)) if (v && v.isMaterial) keep(v); else if (v && v.isTexture) shared.add(v);
  const extras = makeExtras(M, keep), steel = makeSteel(M, renderer, keep);

  const make = async (parts, into, own, more = {}) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      if (!wanted(name)) continue;
      // A part that fails is left out and named, so one bad file never blanks the watch; the checks fail on the warning.
      try {
        const part = await (await load())[fn]({ M: KIT_STEEL.has(name) ? M : steel.M, renderer, frozen, report: own, ...more });
        if (!part || !part.group) throw new Error('it built nothing');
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
    const { key, gilt, parts } = UNITS[name], look = DIALS[m.dial], unit = { name, key: key(m), group: new THREE.Group(), own: { warnings: [] } };
    unit.group.name = `${name}: ${unit.key}`;
    unit.parts = await make(parts, unit.group, unit.own, {
      gold: gilt(m) ? steel.gold() : null, look, lume: look.cream ? extras.cream() : M.lume, stones: m.markers === 'diamonds',
    });
    return unit;
  };
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
    unit.group.removeFromParent();
    unit.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!shared.has(m)) m.dispose();
    });
  };

  const head = { warnings: [] }, built = await make(PARTS, group, head);
  const worn = {};
  let wears = null, wish = 0, disposed = false;
  /** A unit's entries in the report go when it does; the rest stay. */
  const account = () => {
    const units = Object.values(worn);
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, ...units.map((u) => u.own));
    report.warnings = [...base, ...head.warnings, ...units.flatMap((u) => u.own.warnings)];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...units.flatMap((u) => Object.keys(u.parts))];
  };
  const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++wish;
    const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
    if (ticket !== wish || disposed) { next.forEach(release); return false; }
    for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => {
    disposed = true; wish++;
    for (const p of all()) if (p.dispose) p.dispose();
    extras.dispose(); steel.dispose();
  };
  return { group, tick, press: [], dispose, report, setModel, get model() { return wears.ref; } };
}
