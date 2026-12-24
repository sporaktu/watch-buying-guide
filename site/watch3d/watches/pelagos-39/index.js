// The Tudor Pelagos 39, ref. 25407N: what the stage needs to know about it, and the build that assembles its parts and
// drives them. Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet,
// and its materials from finish.js.
//
// The contract between this file and a part:
//   export function build<Part>({ M, F, renderer, frozen, report })
//     M, F      the kit's materials (kit/materials.js) and this watch's own (finish.js)
//     frozen    true when the page pinned the time for a screenshot: nothing may then move by dt
//     report    { warnings: [] }; a part pushes a line to warnings for any check of its own that fails
//   returns { group, tick?(date, dt, camera), press?: [{ object, down(), up?() }], dispose?() }
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'pelagos-39',
  label: '3D model of a satin titanium dive watch with a black dial, square markers, snowflake hands, one line of red text, a black ceramic bezel and a three-link titanium bracelet. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Tudor Pelagos 39, ref. 25407N.',
  // Tudor sells it on the bracelet with the rubber strap in the box.
  straps: [{ id: 'bracelet', name: 'Titanium bracelet' }, { id: 'rubber', name: 'Black rubber strap' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// What holds it on the wrist, built after the head and swapped by setStrap without touching it.
const STRAPS = {
  bracelet: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  rubber: [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']],
};

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. strap: which of about.straps to wear. */
export async function build({ M, renderer, frozen = false, strap = about.straps[0].id }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);
  // For looking at a part by itself (the case back without the clasp in the way): ?parts=case,back builds only those.
  // Read from the address the page was opened with, since the page tidies unknown settings out of the live one.
  const opened = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const asked = opened && opened.name.includes('?') ? new URL(opened.name).searchParams.get('parts') : null;

  const assemble = async (list, into, notes) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (asked && !asked.split(',').includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, renderer, frozen, report: notes });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        into.add(part.group);
        parts[name] = part;
      } catch (err) {
        notes.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return parts;
  };
  const built = await assemble(PARTS, group, report);
  const headWarnings = report.warnings.slice();

  // The bracelet or strap with its clasp or buckle: one group, built whole before it replaces the one worn, and freed when
  // taken off. What is freed is what it made itself, not the materials of M and F or their textures, which the head uses.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (g) => {
    g.removeFromParent();
    const freed = new Set(shared);
    const drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    g.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const own = { warnings: [] }, g = new THREE.Group();
    g.name = `worn: ${id}`;
    return { id, group: g, own, parts: await assemble(STRAPS[id], g, own) };
  };
  const press = [];
  let worn = null, keys = [];
  // Its entries in the report, and its parts to press, take the place of the last one's; the head's stay.
  const putOn = (next) => {
    if (worn) release(worn.group);
    worn = next;
    group.add(worn.group);
    for (const k of keys) delete report[k];
    const { warnings, ...entries } = worn.own;
    keys = Object.keys(entries);
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
    press.splice(0, press.length, ...[...Object.values(built), ...Object.values(worn.parts)].flatMap(p => p.press || []));
  };
  putOn(await wear(STRAPS[strap] ? strap : about.straps[0].id));

  let ticket = 0, disposed = false;
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const mine = ++ticket;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (mine !== ticket || disposed) { release(next.group); return false; }   // another was asked for meanwhile
    putOn(next);
    return true;
  };

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  // A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); };
  return { group, tick, press, dispose, report, setStrap, get strap() { return worn.id; } };
}
