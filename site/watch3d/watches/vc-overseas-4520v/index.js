// The Vacheron Constantin Overseas 4520V/210A-B128: what the stage needs to know about it, and the build that assembles
// its parts and drives them.
//
// THE PART CONTRACT. Each part file exports build<Part>({ M, F, renderer, frozen, report }) and returns
//   { group, tick?(date, dt, camera), dispose? }
// M is the kit's materials (shared, never changed or disposed), F is finish.js's (shared by this watch's parts). Sizes come
// from dims.js, the chain from band.js, the cross from emblem.js, letters from engrave.js. A failed check in a part goes to
// report.warnings with the part's name in front. When frozen, nothing moves by dt.
//   case      mid-case with lugs and slots, crown (M.brushed top, underside and lug backs; M.polished bevels, flanks, crown)
//   bezel     base ring, six-tab bezel, crystal (F none; crystal meshes named crystal...)
//   dial      flange, dial, track, applied markers, cross, print, date window and disc (F.sun, F.track, F.velvet; M.lume)
//   hands     group named hands with children hour, minute, second (F.whiteGold; M.lume in hour and minute only)
//   back      ring, sapphire and, through movement.js's buildMovement, calibre 5100 and its rotor
//   bracelet  links, screws, the levers under the first links; clasp: the cover, its push-buttons and blades
//   strap     the supplied rubber or calfskin strap (look says which); its folding clasp is strapclasp.js
// Bracelet and clasp together are what the watch wears (WORN): one set, which a strap and its own clasp can replace.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'vc-overseas-4520v',
  label: '3D model of a steel Vacheron Constantin Overseas with a blue sunburst dial, a six-notched bezel, a steel bracelet and a display caseback. Drag to rotate.',
  hint: 'Drag to rotate. Flip it over for the display caseback.',
  caption: 'After the Vacheron Constantin Overseas self-winding, ref. 4520V/210A-B128.',
  straps: [{ id: 'steel', name: 'Steel bracelet' }, { id: 'rubber', name: 'Blue rubber strap' }, { id: 'leather', name: 'Blue calfskin strap' }],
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
  rubber: [['strap', () => import('./strap.js'), 'buildStrap'], ['clasp', () => import('./strapclasp.js'), 'buildStrapClasp']],
  leather: [['strap', () => import('./strap.js'), 'buildStrap'], ['clasp', () => import('./strapclasp.js'), 'buildStrapClasp']],
};

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. strap: which of WORN to wear, steel by default. */
export async function build({ M, renderer, frozen = false, strap = 'steel' }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  // Night: the blue-green of the maker's lume in the markers, the hour hand and the minute hand, sampled on a dealer's
  // picture in the dark. Set before any part clones M.lume.
  M.lume.userData.lume = { color: '#20d0c8', strength: 0.8 };
  M.lume.color.set(0xf3f5f4);   // by day the inlays are plain white, not the kit's cream
  const F = makeFinish(M);
  const steels = { ...M, polished: F.polished, polishedAO: F.polishedAO };   // this watch's mirror steel in place of the kit's
  const assemble = async (list, into, report, look) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      try {
        const part = await (await load())[fn]({ M: steels, F, renderer, frozen, report, look });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        into.add(part.group);
        parts[name] = part;
      } catch (err) {
        report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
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
    set.parts = await assemble(WORN[id], set.group, set.own, id);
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
    if (ticket !== asked || disposed) { release(next); return false; }
    const last = worn;
    put(next);
    release(last);
    return true;
  };
  return {
    group,
    tick(date, dt, camera) { for (const set of [head, worn.parts]) for (const p of Object.values(set)) if (p.tick) p.tick(date, dt, camera); },
    press: [],
    dispose() {
      disposed = true;
      for (const set of [head, worn.parts]) for (const p of Object.values(set)) if (p.dispose) p.dispose();
      for (const m of Object.values(F)) if (m && m.dispose) m.dispose();
    },
    get strap() { return worn.id; },
    setStrap,
    report,
  };
}
