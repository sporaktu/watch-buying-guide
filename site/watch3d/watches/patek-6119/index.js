// The Patek Philippe Calatrava "Clous de Paris" ref. 6119, assembled from its parts: 6119R-001 in rose gold with the silvery grained dial
// and 6119G-001 in white gold with the charcoal one. The options panel switches between them. Only the movement is the same on both; a
// change of version makes every other part again in the other metal and colours.
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, D, S, model, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }   (may be async)
//     M       the kit's materials (kit/materials.js)      F  this version's own (finish.js; F.L its colours). Not given to the movement
//     D       every shared size (dims.js). A part that finds one wrong or missing keeps a local one marked `// NOT IN DIMS:` with its
//             measurement, and tells the lead
//     S       solveStrap(D): where the strap, its holes, loops and buckle lie
//     model   the version worn, one of dims.js's MODELS; null for the movement
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data; push every failed check to report.warnings as text
//   The group is in the watch's own axes (dims.js) and is not moved. Materials and textures of M and F are shared: clone before changing one.
//   What a part makes itself (geometry, materials, textures on its meshes) index.js frees; anything else is the part's dispose().
//   Every word is drawn by lettering.js. No part draws a letter of its own.
//
//   case.js      the mid-case from z 0 to D.bandTop, the four lugs, D.bowl under it down to the back's joint, spring bars with their
//                quick-release pips, the crown's opening, the stamps under the lugs, an inside that lets no light through behind the dial
//   crown.js     the crown D.crownX0..crownX1 with its teeth, its stem, the raised Calatrava cross on its face
//   bezel.js     the joint D.seam0..seam1, the flange, the two rows of hobnails, the rail, the wall D.wallR from the dial up, the crystal
//                (meshes named 'crystal...')
//   back.js      the joint and the plain ring D.backRing, the glass ('crystal back')
//   movement.js  the calibre 30-255 PS, from D.moveTop down to D.moveBottom, radius D.moveFitR, and what holds it in the case
//                In three files, in movement-parts.js's own axes (x right, y up as the back shows it, z = h towards the glass); movement.js turns
//                them over once: a group with rotation.y = Math.PI at z = D.moveBottom.
//                movement-bridges.js  buildBridges({ M, D, frozen, report }): the plate with its perlage, the six bridges with their stripes, bevels,
//                holes and engravings, the notches for the casing screws
//                movement-train.js    buildTrain({ M, D, frozen, report }): everything set in or under them: jewels and screws with their polished
//                countersinks, pins, shock setting, barrels, wheels, pinions, lever, escape wheel, balance, spring, its stud and small bridges
//   dial.js      the dial with its print, applied markers and balls, the seconds dial, D.dialT thick under D.dialTop
//   hands.js     group 'hands' with exactly the children 'hour', 'minute', 'seconds'; the small seconds at (0, D.subY)
//   strap.js     both leathers, loops, stitches (meshes 'strap-short, ...' and 'strap-long, ...'); buckle.js the pin buckle, its bar and tang
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { MODELS, D, checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { solveStrap } from './band.js';

export const about = {
  id: 'patek-6119',
  label: '3D model of a slim polished gold dress watch with two rows of small pyramids round its bezel, faceted gold hour markers and hands, a small seconds dial at 6 and a glass back over a finely finished hand-wound movement, on an alligator strap. The line under it says which metal it is in. Drag to turn.',
  hint: 'Drag to turn: the movement is behind the glass back. Scroll or pinch to come closer.',
  caption: 'After the Patek Philippe Calatrava 6119.',
  // moved a little so that the whole strap is in the picture; the back is seen more nearly straight on, for the movement
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 186, target: [0, 4.8, -13] },
    back: { dir: [0.497, 0.105, -0.861], dist: 194, target: [0, 0, -22] },
    clasp: { dir: [0.12, -0.16, -1], dist: 179, target: [0, 0, -30] },
  },
  options: {
    axes: [{ id: 'metal', name: 'Metal and dial', choices: [
      { id: 'rose', name: 'Rose gold', swatch: '#d9a077', phrase: 'rose gold with a silvery dial' },
      { id: 'white', name: 'White gold', swatch: '#4a4648', phrase: 'white gold with a charcoal dial' },
    ] }],
    models: MODELS,
  },
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const INSIDE = [
  ['movement', () => import('./movement.js'), 'buildMovement'],
];
const WORN = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['strap', () => import('./strap.js'), 'buildStrap'],
  ['buckle', () => import('./buckle.js'), 'buildBuckle'],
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
  const report = { warnings: [] }, S = solveStrap(D), asked = askedParts();
  const base = [...checkDims().map((f) => `dims: ${f}`), ...S.failures.map((f) => `strap: ${f}`)];

  const kit = new Set();
  for (const v of Object.values(M)) {
    if (v && v.isTexture) kit.add(v);
    if (v && v.isMaterial) { kit.add(v); for (const t of Object.values(v)) if (t && t.isTexture) kit.add(t); }
  }
  /** Takes a set of parts off and frees all it made; the kit's own stays. */
  const release = (unit) => {
    const freed = new Set(kit), drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    for (const p of Object.values(unit.parts)) {
      if (p.dispose) p.dispose();
      p.group.removeFromParent();
      p.group.traverse((o) => {
        if (o.geometry) drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (kit.has(m)) continue;
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
          drop(m);
        }
      });
    }
    if (unit.F) unit.F.dispose();
  };
  const make = async (list, unit) => {
    await Promise.all(list.map(async ([name, load, fn]) => {
      if (asked && !asked.includes(name)) return;
      try {
        const part = await (await load())[fn]({ M, F: unit.F, D, S, model: unit.model, renderer, frozen, report: unit.own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        unit.parts[name] = part;
      } catch (err) {
        unit.own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }));
    return unit;
  };
  const wear = (unit, list) => { for (const [name] of list) if (unit.parts[name]) group.add(unit.parts[name].group); };

  const inside = { model: null, F: null, own: { warnings: [] }, parts: {} };
  let worn = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, inside.own, worn.own);
    report.warnings = [...base, ...inside.own.warnings, ...worn.own.warnings];
    report.model = worn.model.ref;
    report.parts = [...Object.keys(inside.parts), ...Object.keys(worn.parts)];
    report.strap = { ...S.summary, ...worn.own.strap };
  };
  const find = (m) => MODELS.find((x) => x.ref === (m && m.ref ? m.ref : m));
  /** Puts the other version on. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish);
    if (!m) return false;
    const mine = ++ticket;
    if (worn && worn.model === m) return true;
    const unit = await make(WORN, { model: m, F: makeFinish(M, m), own: { warnings: [] }, parts: {} });
    if (mine !== ticket || disposed) { release(unit); return false; }
    if (worn) release(worn);
    worn = unit; wear(unit, WORN);
    account();
    return true;
  };
  await Promise.all([make(INSIDE, inside), setModel(find(model) || MODELS[0])]);
  wear(inside, INSIDE);
  account();

  const all = () => [...Object.values(inside.parts), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { disposed = true; ticket++; release(worn); release(inside); };
  return { group, tick, press: [], report, dispose, setModel, get model() { return worn.model.ref; } };
}
