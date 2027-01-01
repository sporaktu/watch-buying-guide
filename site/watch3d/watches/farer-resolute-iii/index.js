// The Farer Resolute III: what the stage needs to know about it, and the build that assembles its parts and drives
// them. Each part is its own file and takes its sizes from dims.js (band.js for the strap), so the parts meet.
// The watch has no date, a fixed bezel and a screwed-down crown. What moves is the three hands (hands.js, from the
// time it is given) and, behind the glass back, the rotor and the balance (movement.js, never when the time is
// frozen). The reader can turn the rotor, park it or take it off (kit/rotor.js).
//
// The contract between this file and a part:
//   export async function build<Part>({ M, F, renderer, frozen, report, look? })
//     M         the kit's materials (kit/materials.js); F this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails, and may add
//               one entry of plain data under its own name (report.case = { triangles: ... })
//     look      strap and buckle only: the id of the strap being built (one of about.straps); F then holds
//               that strap's leather (finish.js, leatherFinish)
//   returns { group, tick?(date, dt, camera), dispose?() }
// The group's name is the part's name below ('back movement' for the movement), which the flat dial reads (site/watch3d/flat.js): the glass must be
// meshes whose names contain 'crystal', and each hand one child of the hands group.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
// For looking at parts alone while building: ?only=case-dial in the page address builds just those (names joined by
// hyphens; 'strap' and 'buckle' are the strap's two).
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish, leatherFinish } from './finish.js';

export const about = {
  id: 'farer-resolute-iii',
  name: 'Farer Resolute III',
  label: '3D model of a steel watch with a gloss white dial, twelve black numerals on ice-blue lume blocks, an orange seconds hand and a bronze-capped crown, on a leather strap with a steel pin buckle. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Farer Resolute III.',
  // Four of the straps Farer sells it on, the one in its own pictures first.
  straps: [
    { id: 'petrol', name: 'Petrol granolo leather' }, { id: 'black', name: 'Black granolo leather' },
    { id: 'grey', name: 'Gray suede' }, { id: 'suede', name: 'Brown suede' },
  ],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['numerals', () => import('./numerals.js'), 'buildNumerals'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
];
// The flat dial leaves out whatever is named as being behind the head (site/watch3d/flat.js); the movement is.
const GROUP_NAME = { movement: 'back movement' };
const STRAP_PARTS = [
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];

// ?only=: see above. Read from the page's address, when there is a page.
const only = (() => {
  try {
    const v = new URLSearchParams(globalThis.location ? globalThis.location.search : '').get('only');
    return v ? new Set(v.split('-')) : null;
  } catch (e) { return null; }
})();
const wanted = (name) => !only || only.has(name);

/** frozen: the time is pinned for a screenshot; nothing may then move by dt.
 *  strap: which of about.straps to wear (the first by default). */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));
  const F = makeFinish(M);

  const make = async (list, args, into, warnings) => {
    for (const [name, load, fn] of list) {
      if (!wanted(name)) continue;
      try {
        const mod = await load();
        const part = await mod[fn](args);
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = GROUP_NAME[name] || name;
        into.group.add(part.group);
        into.parts[name] = part;
      } catch (err) {
        warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
  };

  const wear = async (id) => {
    const g = new THREE.Group();
    g.name = `strap: ${id}`;
    const worn = { id, group: g, parts: {}, own: { warnings: [] } };
    const F2 = { ...F, ...leatherFinish(id) };
    await make(STRAP_PARTS, { M, F: F2, renderer, frozen, report: worn.own, look: id }, worn, worn.own.warnings);
    return worn;
  };
  const known = (id) => about.straps.some(s => s.id === id);
  const head = { group, parts: {} };
  // Build the strap alongside the head so the strap's worker strips overlap the head's parts; add order stays head then strap.
  const [, firstWorn] = await Promise.all([
    make(PARTS, { M, F, renderer, frozen, report }, head, report.warnings),
    wear(known(strap) ? strap : about.straps[0].id),
  ]);
  const built = head.parts;
  // the wall the movement lies behind takes the movement's shade
  if (built.back && built.back.wall && built.movement && built.movement.shade) built.back.wall.material = built.movement.shade.on(built.back.wall.material, { as: 'wall' });
  const headWarnings = report.warnings.slice();
  const headEntries = Object.keys(report);

  // The strap and its buckle: one group, built whole before it replaces the one worn, and freed when taken off. What
  // is freed is what the strap made, not the kit's materials (M) or their textures, which the head uses too.
  const kit = new Set(), kitMaps = new Set();
  for (const v of Object.values(M)) {
    if (v && v.isTexture) kitMaps.add(v);
    if (v && v.isMaterial) { kit.add(v); for (const t of Object.values(v)) if (t && t.isTexture) kitMaps.add(t); }
  }
  const headOwn = new Set(Object.values(F));
  const release = (worn) => {
    for (const part of Object.values(worn.parts)) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
    worn.group.removeFromParent();
    const seen = new Set();
    const drop = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose(); } };
    worn.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (kit.has(m) || headOwn.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !kitMaps.has(t)) drop(t);
        drop(m);
      }
    });
  };
  // The strap's entries in the report replace the last one's; the head's stay.
  const account = (worn) => {
    for (const key of Object.keys(report)) if (!headEntries.includes(key)) delete report[key];
    const { warnings, ...entries } = worn.own;
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  let worn = firstWorn;
  group.add(worn.group);
  account(worn);
  let asked = 0, disposed = false;
  // The watch taken apart (apart.js, kit/apart.js), made when it is first asked for. While its parts are shown the watch itself is not.
  let parts = null, making = null;
  const whole = () => [...Object.values(built), worn].map(p => p.group);
  const apart = {
    /** The parts, laid in the watch's group but not shown yet. join: brings a file by its path from kit/ (kit/load.js), which an import() here would have
     *  fetched ahead with the watch's own files. pause(): awaited as they are made. */
    make: (join, pause) => (making ||= join('../watches/farer-resolute-iii/apart.js').then(mod => mod.makeParts({ built, worn, M, watch: group, frozen, pause })).then((p) => {
      if (disposed) { p.dispose(); return null; }
      parts = p; parts.root.visible = false; group.add(parts.root); return parts;
    }).catch((err) => { making = null; throw err; })),
    show(on) { for (const g of whole()) g.visible = !on; if (parts) parts.root.visible = on; },
    /** Put away: another strap is put on, and its parts are others. */
    drop() { apart.show(false); if (parts) parts.dispose(); parts = making = null; },
  };
  const setStrap = async (id) => {
    if (!known(id)) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next); return false; }
    if (making) { await making.catch(() => null); apart.drop(); }
    release(worn);
    worn = next;
    group.add(worn.group);
    account(worn);
    return true;
  };

  const tick = (date, dt, camera) => {
    for (const part of [...Object.values(built), ...Object.values(worn.parts)]) if (part.tick) part.tick(date, dt, camera);
    if (parts) parts.tick(date, dt, camera);
  };

  // The stage frees the group, the strap worn included; a strap still being built is freed when it is ready. A part
  // that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => {
    disposed = true; asked++;
    if (parts) parts.dispose();
    for (const part of [...Object.values(built), ...Object.values(worn.parts)]) { try { if (part.dispose) part.dispose(); } catch (e) { /* free the rest */ } }
  };
  return {
    group, tick, report, dispose, setStrap, apart,
    get strap() { return worn.id; },
  };
}
