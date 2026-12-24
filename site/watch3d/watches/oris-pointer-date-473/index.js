// The Oris Big Crown Pointer Date, Calibre 473, lagoon blue dial (01 473 7786 4065): what the stage needs to know about
// it, and the build that assembles its parts and drives them.
//
// THE PART CONTRACT. Each part file exports build<Part>({ M, F, renderer, frozen, report }) and returns
//   { group, tick?(date, dt, camera), dispose? }
// M is the kit's materials (shared, never changed or disposed; its polished steels are finish.js's, see mirrorSteel), F is
// finish.js's (shared by this watch's parts). Sizes come from dims.js, the chain from band.js, the strap's path from
// strapband.js, the ORIS name from emblem.js. A failed check in a part goes to report.warnings with the part's name in
// front. When frozen, nothing moves by dt.
//   case      mid-case, lugs, spring bars, crown: M.brushed lug tops and flanks, M.polished underside, bevels, crown
//   bezel     the polished ring with its fine groove, and the domed crystal (crystal meshes named crystal...)
//   dial      brushed flange, F.dial, rail, F.wedge, F.numeral, date ring, small seconds, print
//   hands     group named hands with children hour, minute, second (F.hand, F.panel), and `below`: the date hand, which
//             jumps at midnight and so may not be in that group
//   back      the engraved ring and sapphire and, through movement.js's buildMovement, calibre 473
//   bracelet  H-links, plates, end links; clasp: the butterfly clasp across the seam of the loop
//   strap     the brown deer leather strap with its loops; its own folding clasp is strapclasp.js
// Bracelet and clasp together are what the watch wears (WORN): one set, which the strap and its clasp can replace.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'oris-pointer-date-473',
  label: '3D model of a steel Oris Big Crown Pointer Date with a lagoon blue dial, a red-tipped date hand, a steel bracelet and a display caseback. Drag to rotate.',
  hint: 'Drag to rotate. Flip it over for the display caseback.',
  caption: 'After the Oris Big Crown Pointer Date Calibre 473, ref. 01 473 7786 4065.',
  straps: [{ id: 'steel', name: 'Steel bracelet' }, { id: 'leather', name: 'Brown deer leather' }],
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
];
// What the watch can wear, each a whole set: built before it replaces the one worn, and freed when taken off.
const WORN = {
  steel: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  leather: [['strap', () => import('./strap.js'), 'buildStrap'], ['clasp', () => import('./strapclasp.js'), 'buildStrapClasp']],
};

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. strap: which of WORN to wear, steel by default. */
export async function build({ M, renderer, frozen = false, strap = 'steel' }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const F = makeFinish(M);
  // every engraving and print that is lettering of this kind uses the site's own Jost; it must be in before a canvas is drawn
  if (document.fonts) await Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 40px Jost`)));
  const steels = { ...M, polished: F.polished, polishedAO: F.polishedAO };
  const assemble = async (list, into, rep) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      try {
        const part = await (await load())[fn]({ M: steels, F, renderer, frozen, report: rep });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        into.add(part.group);
        if (part.below) into.add(part.below);
        parts[name] = part;
      } catch (err) {
        rep.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return parts;
  };
  const head = await assemble(HEAD, group, report), headWarnings = report.warnings.slice();

  // Freeing a set frees what it made, not the kit's materials (M), this watch's shared ones (F) or their textures.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && (v.isTexture || v.isMaterial)) shared.add(v);
    if (v && v.isMaterial) for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t);
  }
  const release = (set) => {
    set.group.removeFromParent();
    const seen = new Set(), drop = (x) => { if (x && !seen.has(x) && !shared.has(x)) { seen.add(x); x.dispose(); } };
    set.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) { if (shared.has(m)) continue; for (const t of Object.values(m)) if (t && t.isTexture) drop(t); drop(m); }
    });
    for (const p of Object.values(set.parts)) if (p.dispose) p.dispose();
  };
  const wear = async (id) => {
    const set = { id, group: new THREE.Group(), own: { warnings: [] } };
    set.group.name = `worn: ${id}`;
    set.parts = await assemble(WORN[id], set.group, set.own);
    return set;
  };
  // The report's entries for what is worn replace those of the set taken off; the head's stay.
  let worn, entries = [];
  const put = (set) => {
    worn = set;
    group.add(set.group);
    for (const k of entries) delete report[k];
    const { warnings, ...own } = set.own;
    entries = Object.keys(own);
    Object.assign(report, own, { warnings: [...headWarnings, ...warnings], strapWorn: set.id, parts: [...Object.keys(head), ...Object.keys(set.parts)] });
  };
  put(await wear(WORN[strap] ? strap : 'steel'));
  let asked = 0, disposed = false;
  const setStrap = async (id) => {
    if (!WORN[id]) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next); return false; }   // asked for another meanwhile
    const last = worn;
    put(next);
    release(last);
    return true;
  };
  const all = () => [...Object.values(head), ...Object.values(worn.parts)];
  return {
    group,
    tick(date, dt, camera) { for (const p of all()) if (p.tick) p.tick(date, dt, camera); },
    press: [],
    dispose() {
      disposed = true;
      for (const p of all()) if (p.dispose) p.dispose();
      for (const m of Object.values(F)) m.dispose();
    },
    get strap() { return worn.id; },
    setStrap,
    report,
  };
}
