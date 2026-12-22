// The Stowa Marine Original 41 with Arabic numerals, on the maker's Milanaise bracelet. This file tells the stage what it needs
// to know and puts the parts together.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, S, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
//     M       the kit's materials (kit/materials.js)      F  this watch's own (finish.js)
//     S       solveBand(): where the bracelet, its rows of wire and the clasp's bars lie (band.js)
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   Every size comes from dims.js (D) or band.js (S). A part that finds a figure wrong or missing keeps a local one marked
//   `// NOT IN DIMS:` with its measurement. The group is in the watch's own axes and is not moved.
//   Shared materials and textures are never changed: clone first (and lifted() again, see finish.js).
//
//   case.js      the polished mid-case with its four lugs, z 0 to D.bandTop; the wall inside it, so that no light passes behind
//                the dial; the spring bars, group 'case'
//   crown.js     the crown and its fluted collar at 3 o'clock
//   bezel.js     the polished bezel (D.bezelLine), the wall between dial and crystal, the crystal (meshes named 'crystal...')
//   dial.js      the lacquered dial with its sunk small seconds and all its print, D.dialTop
//   hands.js     group 'hands' with exactly the children 'hour', 'minute', 'seconds' and 'pin'
//   back.js      the screwed back below z 0: ring, eight notches, engraving, its sapphire ('crystal back')
//   movement.js  the Unitas 6498-1, from D.moveTop down to D.moveBottom and below it the wheels, cock and balance
//   bracelet.js  the mesh: rows of wire, the tubes at the lugs, group 'bracelet'; clasp.js its eight bars and butterfly clasp, 'clasp'
//   leather.js   the leather strap (its own curve: leather-band.js), group 'strap'; folding-clasp.js its clasp, 'buckle'
// Head and band are separate: setStrap() takes one band with its clasp off, frees it, and puts the other on.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { solveBand } from './band.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'stowa-marine-41',
  label: '3D model of a polished steel marine watch with a white lacquer dial, black Arabic numerals, a small seconds dial at 6 and blued hands, on a steel mesh bracelet. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the Stowa Marine Original 41, Arabic numerals.',
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 174, target: [0, 0, -19] } },      // the kit's own cuts the clasp off at the edge
  // The bands it can wear, the default first. The maker sells it on either.
  straps: [{ id: 'mesh', name: 'Steel mesh' }, { id: 'leather', name: 'Black leather' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
];
const BANDS = {
  mesh: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  leather: [['strap', () => import('./leather.js'), 'buildLeather'], ['buckle', () => import('./folding-clasp.js'), 'buildFoldingClasp']],
};

/**
 * frozen: the time is pinned for a screenshot. strap: which of about.straps to wear, the first by default.
 * window.WATCH_ONLY ('case-dial') builds only those parts, to look at one by itself.
 */
export async function build({ M, renderer, frozen = false, strap }) {
  const group = new THREE.Group(), report = { warnings: [] };
  group.name = 'watch';
  const F = makeFinish(M), S = solveBand(), only = globalThis.WATCH_ONLY ? String(globalThis.WATCH_ONLY).split('-') : null;
  const make = async (list, into, own) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (only && !only.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, S, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        into.add(part.group);
        parts[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return parts;
  };
  const head = { warnings: [...checkDims().map((f) => `dims: ${f}`), ...S.failures.map((f) => `band: ${f}`)] };
  const built = await make(HEAD, group, head);

  // A band taken off is freed: all it made, but not the materials and textures it shares with the head (M and F).
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (band) => {
    for (const p of Object.values(band.parts)) if (p.dispose) p.dispose();
    band.group.removeFromParent();
    const freed = new Set(shared), drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    band.group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // a render target's room is the display case's
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const band = { id, group: new THREE.Group(), own: { warnings: [] } };
    band.group.name = `band: ${id}`;
    band.parts = await make(BANDS[id], band.group, band.own);
    return band;
  };
  let worn = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own);
    report.warnings = [...head.warnings, ...worn.own.warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  const put = (band) => { worn = band; group.add(band.group); account(); };
  put(await wear(BANDS[strap] ? strap : about.straps[0].id));
  /** False when it is not one of the bands, or when a later wish has overtaken this one. */
  const setStrap = async (id) => {
    if (!BANDS[id]) return false;
    const mine = ++ticket;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (mine !== ticket || disposed) { release(next); return false; }
    release(worn);
    put(next);
    return true;
  };

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  return {
    group, press: [], report, setStrap,
    get strap() { return worn.id; },
    tick(date, dt, camera) { for (const p of all()) if (p.tick) p.tick(date, dt, camera); },
    dispose() { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); },
  };
}
