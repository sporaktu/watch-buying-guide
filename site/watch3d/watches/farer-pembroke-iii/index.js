// The Farer Pembroke III: what the stage needs to know about it, and the build that assembles its parts and drives
// them. Each part is its own file and takes its sizes from dims.js (band.js for the strap), so the parts meet.
//
// The contract between this file and a part:
//   export async function build<Part>({ M, F, renderer, frozen, report })
//     M         the kit's materials (kit/materials.js); F this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails, and may add
//               one entry under its own name (report.dial = {...}) with figures worth reading
//   returns { group, tick?(date, dt, camera) }
//   The strap's two parts are also given look: 'sailcloth' or 'tan', the key of band.js STRAPS and finish.js
//   STRAP_COL, and F then also holds that strap's strapTop, strapEdge, strapLining, strapThread and strapKind.
// Which file builds what (nothing else may build it, so that no steel is made twice):
//   case.js    mid-case and lugs as one body, z 0 to D.caseTop, closed underneath out to D.backR; the crown and its
//              bronze cap; the spring bars' holes
//   bezel.js   everything above D.caseTop: the knurled bezel, the flat crystal (meshes named 'crystal...'), the
//              polished seat ring and the gasket under its rim
//   dial.js    the flat lume face with its print, and the sloped date ring, out to D.ringR1
//   hands.js   a group named 'hands' whose direct children are the date hand, the hour hand, the minute hand, the
//              seconds hand and the centre pin, each turning about the dial's axis
//   back.js    the solid case back, everything below z = 0 inside D.backR
//   strap.js   both halves of the strap, its keepers and the spring bars at the lugs
//   buckle.js  the pin buckle and its bar, on band.js solveStrap().buckle
// Lume: a part that glows on the real watch has its own material carrying userData.lume (finish.js says which).
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish, strapFinish } from './finish.js';

export const about = {
  id: 'farer-pembroke-iii',
  name: 'Farer Pembroke III',
  label: '3D model of a steel field watch with an ivory dial, navy numerals and a red-tipped pointer date, on a navy sailcloth strap. Drag to rotate.',
  hint: 'Drag to rotate. The red A points to today\'s date on the outer ring.',
  caption: 'After the Farer Pembroke III, Field Watch Series III, 40 mm.',
  // The straps it can wear, its own first: every Pembroke III ships on the navy sailcloth, with a second of the
  // buyer's choice; the tan St. Venere leather is the one built here.
  straps: [{ id: 'sailcloth', name: 'Navy sailcloth' }, { id: 'tan', name: 'Tan leather' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// The strap and its buckle, built after the head and swapped by setStrap without touching it.
const STRAP_PARTS = [
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];
const STRAPS = Object.fromEntries(about.straps.map(s => [s.id, STRAP_PARTS]));

/** frozen: the time is pinned for a screenshot. strap: which of about.straps to wear (the first by default). */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, F, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      if (part.below) group.add(part.below);   // the date hand: see hands.js
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const headWarnings = report.warnings.slice();

  // The strap and its buckle: one group, built whole before it replaces the one worn, and freed when taken off. What
  // is freed is what the strap made, not the kit's materials (M), this watch's (F) or their textures, which the head
  // uses too.
  const kept = new Set(), keptMaps = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) keptMaps.add(v);
    if (v && v.isMaterial) { kept.add(v); for (const t of Object.values(v)) if (t && t.isTexture) keptMaps.add(t); }
  }
  const release = (g) => {
    g.removeFromParent();
    const seen = new Set();
    const drop = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose(); } };
    g.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (kept.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !keptMaps.has(t)) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const own = { warnings: [] }, parts = {}, g = new THREE.Group();
    g.name = `strap: ${id}`;
    const F2 = { ...F, ...strapFinish(id) };
    for (const [name, load, fn] of STRAPS[id]) {
      try {
        const mod = await load();
        const part = await mod[fn]({ M, F: F2, renderer, frozen, report: own, look: id });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        g.add(part.group);
        parts[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return { id, group: g, own, parts };
  };
  // The strap's entries in the report replace the last one's; the head's stay.
  const account = (worn) => {
    for (const key of ['strap', 'buckle']) delete report[key];
    const { warnings, ...entries } = worn.own;
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  let worn = await wear(STRAPS[strap] ? strap : about.straps[0].id);
  group.add(worn.group);
  account(worn);
  let asked = 0, disposed = false;
  // The watch taken apart (apart.js, kit/apart.js), made when it is first asked for. While its parts are shown the watch itself is not.
  let parts = null, making = null;
  const whole = () => [...Object.values(built).flatMap(p => [p.group, p.below]), worn.group].filter(Boolean);
  const apart = {
    /** The parts, laid in the watch's group but not shown yet. join: brings a file by its path from kit/ (kit/load.js), which an import() here would have
     *  fetched ahead with the watch's own files. pause(): awaited as they are made. */
    make: (join, pause) => (making ||= join('../watches/farer-pembroke-iii/apart.js').then(mod => mod.makeParts({ built, worn, M, watch: group, frozen, pause })).then((p) => {
      if (disposed) { p.dispose(); return null; }
      parts = p; parts.root.visible = false; group.add(parts.root); return parts;
    }).catch((err) => { making = null; throw err; })),
    show(on) { for (const g of whole()) g.visible = !on; if (parts) parts.root.visible = on; },
    /** Put away: another strap is put on, and its parts are others. */
    drop() { apart.show(false); if (parts) parts.dispose(); parts = making = null; },
  };
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next.group); return false; }
    if (making) { await making.catch(() => null); apart.drop(); }
    release(worn.group);
    worn = next;
    group.add(worn.group);
    account(worn);
    return true;
  };

  const tick = (date, dt, camera) => {
    for (const part of [...Object.values(built), ...Object.values(worn.parts)]) if (part.tick) part.tick(date, dt, camera);
    if (parts) parts.tick(date, dt, camera);
  };

  // The stage frees the group, the strap worn included; a strap still being built is freed when it is ready.
  const dispose = () => { disposed = true; asked++; if (parts) parts.dispose(); };
  return {
    group, tick, press: [], report, dispose, setStrap, apart,
    get strap() { return worn.id; },
  };
}
