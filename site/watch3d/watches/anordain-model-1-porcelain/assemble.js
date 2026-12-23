// Builds a Model 1 out of its parts. Every anOrdain Model 1 on the site is one row of choices for this file: its own
// index.js gives the size's readings (dims.js), its look (colours, hands, strap) and its own dial, and calls assemble().
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, D, S, look, model, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }
//     M       the kit's materials (kit/materials.js)      F  this family's own (finish.js). Which part uses which is said there
//     D       makeDims(table): every size. NO part imports a size table: another Model 1 is another size of the same case.
//             A part that finds a figure wrong or missing keeps a local one marked `// NOT IN DIMS:` with its measurement
//     S       solveStrap(D, look.strap): where the strap, its holes, keepers and buckle lie
//     look    this watch's colours and shapes: { hand, handEdge, leather, thread, lining, hands, strap }
//     model   the version worn: { ref, movement, glass }: glass says whether the back has a window. Null for the parts all versions share
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   The group is in the watch's own axes (dims.js) and is not moved. Shared materials and textures are never changed: clone first.
//
//   case.js      the mid-case with its four lugs, from z 0 to D.flankTop: satin flank, polished top and bevel on each lug,
//                satin undersides at D.lugFoot, the small facet in each inner corner, the two pointed crown shoulders; a floor
//                and a ceiling ring inside so that no light passes behind the dial; the spring bars. crown.js: the crown
//   bezel.js     the polished bezel D.bezelFoot to D.bezelTop with its shadow gap below, the grey-white ring inside it from
//                D.dialR to the crystal (named 'rehaut'), the crystal (meshes named 'crystal...') and its seat
//   back.js      the screwed back z 0 to D.backZ inside D.backR: turned satin ring, six key slots, engraving. model.glass: a
//                window D.backGlassR with its sapphire ('crystal back'); else the middle is closed and turned like the rest
//   movement.js  only when model.glass: the A1, from D.moveTop down to D.moveBottom
//   dial.js      each watch's own: from D.moveTop up to the glaze and the print
//   hands.js     group 'hands' with exactly the children 'hour', 'minute', 'seconds' and 'cap', shapes from look.hands
//   strap.js     both leathers, keepers, stitches; buckle.js the pin buckle with its bar and tang
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { solveStrap } from './strapband.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const HEAD = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
];
const BACK = [
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
];

/** The address's ?parts=case,back builds only those, for looking at one part by itself. */
function askedParts() {
  const nav = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const list = nav && nav.name.includes('?') ? new URL(nav.name).searchParams.get('parts') : null;
  return list ? list.split(',') : null;
}

/** spec: { id, D, look, models, dial: [name, loader, function] }; the rest is what the stage gives build(). */
export async function assemble({ id, D, look, models, dial }, { M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims(D).map((f) => `dims: ${f}`), report = { warnings: [] };
  const F = makeFinish(M, look), S = solveStrap(D, look.strap), asked = askedParts();
  base.push(...S.failures.map((f) => `strap: ${f}`));

  // What a version's own parts made is freed when they are taken off; what the kit and finish.js made is shared and stays.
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
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // a render target's room is the display case's
        drop(m);
      }
    });
  };
  const make = async (list, into, own, m) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      if (asked && !asked.includes(name)) continue;
      try {
        const part = await (await load())[fn]({ id, M, F, D, S, look, model: m, renderer, frozen, report: own });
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

  const head = { warnings: base }, built = await make([...HEAD, dial], group, head, null);
  let worn = null, wears = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own);
    report.warnings = [...head.warnings, ...worn.own.warnings];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  const find = (m) => models.find((x) => x.ref === (m && m.ref ? m.ref : m));
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish);
    if (!m) return false;
    const mine = ++ticket;
    if (!worn || worn.glass !== m.glass) {
      const unit = { glass: m.glass, group: new THREE.Group(), own: { warnings: [] } };
      unit.group.name = m.glass ? 'back with a window' : 'closed back';
      unit.parts = await make(m.glass ? BACK : BACK.slice(0, 1), unit.group, unit.own, m);
      if (mine !== ticket || disposed) { release(unit); return false; }
      if (worn) release(worn);
      worn = unit; group.add(unit.group);
    }
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { disposed = true; ticket++; for (const p of all()) if (p.dispose) p.dispose(); F.dispose(); };
  return { group, tick, press: [], report, dispose, setModel, get model() { return wears.ref; } };
}
