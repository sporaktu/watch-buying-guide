// The NOMOS Glashuette Ludwig 38 enamel white, assembled from its parts. The maker sells it as ref. 236 with a closed steel back and as
// ref. 237 with a glass one; the options panel switches between them, and everything but the back is the same watch.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, D, S, model, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
//     M       the kit's materials (kit/materials.js)      F  this watch's own (finish.js). Which part uses which is said there
//     D       makeDims(): every size. For back.js and movement.js it is the worn version's own (the two backs differ by 0.1)
//             A part that finds a figure wrong or missing keeps a local one marked `// NOT IN DIMS:` with its measurement
//     S       solveStrap(D): where the strap, its holes, loops and buckle lie
//     model   the version worn, one of dims.js's MODELS. Null for the parts both versions share
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   The group is in the watch's own axes (dims.js) and is not moved. Shared materials and textures are never changed: clone first.
//   Every word comes from lettering.js. No part draws a letter of its own.
//
//   case.js      the mid-case D.bowl from z 0 to D.bandTop, the four lugs with their spring-bar holes, the crown's round boss, the
//                spring bars, an inside that lets no light through behind the dial. Polished all over
//   crown.js     the crown at D.crownX0..X1 with its teeth, NOMOS across its face
//   bezel.js     the bezel D.bezel with the fine joint line under it, the polished wall D.wallR from the dial up, the speckled seat
//                D.seat0..seat1, the crystal (meshes named 'crystal...')
//   back.js      from the seam D.backR down to D.backZ. model.glass: the ring with its engraving and the glass D.windowR ('crystal
//                back'); else the closed back with NOMOS GLASHUETTE and its engraving
//   movement.js  only when model.glass: the DUW 4001, from D.moveTop down to D.moveBottom, radius D.moveR
//   dial.js      the dial with its sunk seconds dial and all print, D.dialT thick under D.dialTop
//   hands.js     group 'hands' with exactly the children 'hour', 'minute', 'seconds' and 'cap'; the small seconds at (0, D.subY)
//   strap.js     both leathers, loops, stitches; buckle.js the pin buckle with its bar and tang
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { MODELS, makeDims, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { solveStrap } from './band.js';

export const about = {
  id: 'nomos-ludwig-38-enamel',
  label: '3D model of a slim polished steel watch with a glossy white dial, black Roman numerals and lines, a small seconds dial at 6 and thin blue hands, on a brown leather strap. The line under it says which case back it has. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the NOMOS Glashütte Ludwig 38 enamel white.',
  options: {
    axes: [{ id: 'back', name: 'Case back', choices: [
      { id: 'steel', name: 'Steel back', phrase: 'a closed steel back' },
      { id: 'sapphire', name: 'Glass back', phrase: 'a glass back, with the movement in view' },
    ] }],
    models: MODELS,
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];
const BACK = [
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
];

/** The address's ?parts=case-back builds only those, for looking at one part by itself. */
function askedParts() {
  const nav = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const list = nav && nav.name.includes('?') ? new URL(nav.name).searchParams.get('parts') : null;
  return list ? list.split(/[,-]/) : null;
}

export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] }, F = makeFinish(M), D = makeDims(), S = solveStrap(D), asked = askedParts();
  const base = [...MODELS.flatMap((m) => checkDims(makeDims(m)).map((f) => `dims: ${m.ref}: ${f}`)), ...S.failures.map((f) => `strap: ${f}`)];

  // What a back's own parts made is freed when it is taken off; what the kit and finish.js made is shared and stays.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
    unit.group.removeFromParent();
    const freed = new Set(shared), drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    unit.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
        drop(m);
      }
    });
  };
  const make = async (list, into, own, m, size) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (asked && !asked.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, D: size, S, model: m, renderer, frozen, report: own });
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

  const head = { warnings: base }, built = await make(HEAD, group, head, null, D);
  let worn = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own);
    report.warnings = [...head.warnings, ...worn.own.warnings];
    report.model = worn.model.ref;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  const find = (m) => MODELS.find((x) => x.ref === (m && m.ref ? m.ref : m));
  /** Puts the other back on. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish);
    if (!m) return false;
    const mine = ++ticket;
    if (worn && worn.model === m) return true;
    const unit = { model: m, group: new THREE.Group(), own: { warnings: [] } };
    unit.group.name = `back of ref. ${m.ref}`;
    unit.parts = await make(m.glass ? BACK : BACK.slice(0, 1), unit.group, unit.own, m, makeDims(m));
    if (mine !== ticket || disposed) { release(unit); return false; }
    if (worn) release(worn);
    worn = unit; group.add(unit.group);
    account();
    return true;
  };
  await setModel(find(model) || MODELS[0]);

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, press: [], report, dispose, setModel, get model() { return worn.model.ref; } };
}
