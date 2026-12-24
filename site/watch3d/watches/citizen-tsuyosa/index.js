// Citizen Tsuyosa Automatic 40 mm: NJ0151-53M with the turquoise dial, and the same watch with the six other plain dials (models.js).
//
// THE PART CONTRACT. A part is a file of its own exporting one function, build<Part>({ M, F, renderer, frozen, report, model }), and
// returns { group, tick?(date, dt, camera), dispose? }. It takes every size from dims.js (D and its functions) or band.js; a size it
// adds is marked [R] or [E]. All steel is F's (finish.js), never M's, which would go black. A clone of an F steel is made with
// F.steelClone(m, changes), or it loses its room. Parts overlap by 0.2 mm where they join and lie 0.02 apart where they are stacked.
// Brushed parts carry uv = mm / BRUSH_TILE with U along the grain. A failed check goes to report.warnings as '<part>: ...'.
// Meshes seen through (crystals) have 'crystal' in their names, and nothing else does.
//
//   case.js     buildCase      the mid-case with its lugs, the drum under it, the scoop for the crown
//   crown.js    buildCrown     crown and its tube, at D.crownA
//   bezel.js    buildBezel     the neck, the bezel, the crystal's gasket, the steel rehaut wall is dial.js's
//   crystal.js  buildCrystal   the flat sapphire (the lens on it is lens.js)
//   back.js     buildBack      the screwed ring with its engraving, and its sapphire
//   movement.js buildMovement  Citizen 8210 as seen through the back; returns spin(v) too: a push for the rotor, rad/s
//   bracelet.js buildBracelet  end links and links; not async, runs in node with no materials; fills report.bracelet
//   clasp.js    buildClasp     cover, blades, push buttons, end piece
//   dial.js     buildDial      dial, markers, print, lume squares, date disc and window, rehaut     } one unit, made again when
//   hands.js    buildHands     three hands, each a child of the group, turned by rotation.z only     } another dial is chosen
//   lens.js     buildLens      the date magnifier: draws dial and hands a second time through itself }
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { axes, models } from './models.js';

export const about = {
  id: 'citizen-tsuyosa',
  label: 'Citizen Tsuyosa Automatic 40mm with a turquoise sunray dial, steel case, three-link steel bracelet, crown at 4 o\'clock and display caseback',
  hint: 'Drag to rotate. Flip it over to see the movement, and click the caseback to spin the rotor.',
  caption: 'Citizen Tsuyosa Automatic, in 3D',
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 215, target: [-7.5, -1.5, -14] } },   // the bracelet is as long as it is sold: the kit's own distance cuts it off
  options: { axes, models },
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
const FACE = [
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];
const GROUP_NAME = { movement: 'back movement' };   // flat.js leaves out groups named back, bracelet, clasp
const PUSH = 18;   // rad/s given to the rotor by a press on the back

// ?only=case-dial builds those parts alone, for work on one part. The page rewrites its address before this loads, so the address it
// was opened with is read as well.
const only = (() => {
  try {
    const opened = performance.getEntriesByType('navigation')[0];
    const v = [location.search, opened ? new URL(opened.name).search : ''].map(q => new URLSearchParams(q).get('only')).find(Boolean);
    return v ? new Set(v.split('-')) : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. model: the version to wear, a row of models.js or its ref. */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims().map(f => `dims: ${f}`), report = { warnings: base };
  const F = makeFinish(M);

  // What a face made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
  const shared = new Set();
  for (const set of [M, F]) for (const v of Object.values(set)) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (face) => {
    for (const p of Object.values(face.parts)) if (p.dispose) p.dispose();
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    for (const { group: g } of Object.values(face.parts)) {
      g.removeFromParent();
      g.traverse((o) => {
        drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (shared.has(m) || gone.has(m)) continue;
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // not the room it mirrors
          drop(m);
        }
      });
    }
  };

  const make = async (parts, into, own, model) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      if (only && !only.has(name)) continue;
      try {
        const part = await (await load())[fn]({ M, F, renderer, frozen, report: own, model });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = GROUP_NAME[name] || name;
        into.add(part.group);
        built[name] = part;
      } catch (err) { own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`); }
    }
    return built;
  };
  const makeFace = async (m) => {
    const face = { group: new THREE.Group(), own: { warnings: [] } };
    face.group.name = `face ${m.dial}`;
    face.parts = await make(FACE, face.group, face.own, m);
    // The lens comes after everything it looks at: it draws the dial and the hands a second time.
    if (face.parts.dial && face.parts.hands && !(only && !only.has('lens'))) {
      try {
        const { buildLens } = await import('./lens.js');
        face.parts.lens = buildLens({ M, watch: group, see: [face.parts.dial.group, face.parts.hands.group] });
        face.group.add(face.parts.lens.group);
      } catch (err) { face.own.warnings.push(`lens: left out (${err && err.message ? err.message : err})`); }
    }
    return face;
  };

  const head = { warnings: [] }, built = await make(PARTS, group, head, null);
  let face = null, wears = null, asked = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, face.own);
    report.warnings = [...base, ...head.warnings, ...face.own.warnings];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...Object.keys(face.parts)];
  };
  const find = (ref) => models.find(m => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts another dial in. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++asked;
    if (!face || wears !== m) {
      const next = await makeFace(m);
      if (ticket !== asked || disposed) { release(next); return false; }
      if (face) release(face);
      face = next;
      // Each part stands in the watch by itself: flat.js takes the hands' pictures by hiding every group but the one that holds them.
      for (const p of Object.values(face.parts)) group.add(p.group);
    }
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const all = () => [...Object.values(built), ...Object.values(face.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials are freed here.
  const dispose = () => {
    disposed = true; asked++;
    for (const p of all()) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  };
  // A press on the back, or on the movement behind it, gives the rotor a push, one way and then the other.
  const press = [];
  let way = 1;
  if (built.movement && built.movement.spin) {
    for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
  }
  return { group, tick, press, report, dispose, setModel, get model() { return wears.ref; } };
}
