// The IWC Portugieser Automatic 42 with the silver dial: IW501702 (blue hands and numerals, blue strap) and IW501701 (gold ones,
// black strap). What the stage needs to know about it, and the build that assembles its parts. Nothing on it is pressed.
// Case, crown, back, calibre, dial and clasp are built once; the hands with the appliques (`face`) and the strap (`band`) are two
// units that are built again when the reader changes the model.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the strap and the clasp, calibre.js for the movement). A part that finds a shared
//   figure wrong uses a local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits
//   another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?() }.
//     M       the kit's materials (kit/materials.js): M.polished, M.polishedAO, M.brushed, M.brushedAO, M.satin, M.gasket, M.dark, M.crystal,
//             M.crystalInner. The movement's finishes come from kit/finishes.js.
//     F       this watch's own (finish.js).
//     frozen  the time is pinned for a screenshot: nothing may move by dt.
//     report  plain data; push every failed check to report.warnings as text.
//     model   a row of models.js for hands.js, applied.js and strap.js; null for the others.
//   The group is in the watch's own axes (dims.js); back.js, works.js and rotor.js are drawn from behind and turned over here: see
//   calibre.js. Never change a shared material: clone it first. Lights cast shadows only from the dial's side.
//
//   case.js     'case'     band (brushed, round), four polished lugs with their inner walls, two-step polished bezel, the hairline gap under
//                          it, gasket, the crystal (meshes named 'crystal...'), spring bars, and the inside wall of the band.
//   crown.js    'crown'    tube, collar, toothed crown, and the PROBUS SCAFUSIA emblem on its domed end. From the band out to D.crownX2.
//   back.js     'back'     h 0 to -D.backZ, drawn from behind: the polished ring with its four ears and screws, its engraving, the glass's bezel, the
//                          sapphire (mesh 'crystal back'), and the dark sleeve between the movement and the ring.
//   works.js    'works'    the calibre but for the winding: mainplate and its rim, keyless parts that show, train, barrels, bridges with
//                          their gold lettering, screws, jewels, escapement, balance and hairspring. Drawn from behind.
//   rotor.js    'rotor'    the rotor with its raised letters and gold medallion, its hub, and the Pellaton winding: ceramic wheel, two pawls,
//                          carrier, cam. Drawn from behind.
//   dial.js     'dial'     plate at D.dialZ, print, the two sunk sub-dials, the date window and the date disc under it, and the polished ring
//                          from D.dialR up to D.rehautR (mesh 'rehaut'). Closes the case from behind the dial with a dark disc.
//   applied.js  'applied'  the applied numerals and the twelve blocks.
//   hands.js    'hands'    one child per hand: 'hour', 'minute', 'small seconds', 'power reserve', and 'cap'. Each is turned only by rotation.z;
//                          the two small ones stand at (-D.subX, 0) and (D.subX, 0).
//   strap.js    'strap'    both leather pieces and their keepers. Mesh names begin 'strap short, ' (the 6 o'clock piece and the keepers) or
//                          'strap long, ' (the 12 o'clock piece): the wrist view tells the halves apart by that word before the comma.
//   clasp.js    'clasp'    the folding clasp on the short piece's end; its mesh names begin 'strap short, clasp ...'.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { solveStrap } from './band.js';
import { checkCalibre } from './calibre.js';
import { makeFinish } from './finish.js';
import { axes, models } from './models.js';

export const about = {
  id: 'portugieser-automatic-42',
  label: '3D model of a round steel dress watch: silver dial with applied Arabic numerals, a small seconds dial at 9, a seven-day power reserve dial at 3, the date at 6 and a leather strap. The back is glass and shows the movement. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the IWC Portugieser Automatic 42, ref. IW501702.',
  options: { axes, models },
};

// name, loader, the function the file exports, and whether it is drawn from behind. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['back', () => import('./back.js'), 'buildBack', true],
  ['works', () => import('./works.js'), 'buildWorks', true],
  ['rotor', () => import('./rotor.js'), 'buildRotor', true],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];
// What changes with the model: two units, each built again only when its key changes.
const UNITS = {
  face: { key: (m) => m.hands, parts: [['applied', () => import('./applied.js'), 'buildApplied'], ['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => m.hands, parts: [['strap', () => import('./strap.js'), 'buildStrap']] },
};

/** frozen: the time is pinned for a screenshot. model: the reference to wear (IW501702 by default). */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  const strap = solveStrap();
  const base = [...checkDims().map(f => `dims: ${f}`), ...checkCalibre().map(f => `calibre: ${f}`), ...strap.failures.map(f => `strap: ${f}`)];
  const F = makeFinish(M);

  // What a unit made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
  const shared = new Set();
  for (const set of [M, F]) for (const v of Object.values(set)) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (unit) => {
    for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
    unit.group.removeFromParent();
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    unit.group.traverse((o) => {
      if (o.geometry) drop(o.geometry);
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m) || gone.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // a room it mirrors is not the unit's to free
        drop(m);
      }
    });
  };

  const make = async (parts, into, own, m) => {
    const built = {};
    for (const [name, load, fn, behind] of parts) {
      try {
        const part = await (await load())[fn]({ M, F, renderer, frozen, report: own, model: m });
        if (!part || !part.group) throw new Error('built nothing');
        if (behind) { const turned = new THREE.Group(); turned.rotation.y = Math.PI; turned.add(part.group); part.group = turned; }
        part.group.name = name;
        into.add(part.group);
        built[name] = part;
      } catch (err) {
        own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return built;
  };
  const makeUnit = async (name, m) => {
    const unit = { key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] } };
    unit.group.name = `${name}: ${unit.key}`;
    unit.parts = await make(UNITS[name].parts, unit.group, unit.own, m);
    return unit;
  };

  const head = { strapPath: strap.summary, warnings: [] }, built = await make(PARTS, group, head, null);
  const worn = {};
  let wears = null, asked = 0, disposed = false;
  // A unit's entries in the report go when it does; the rest stay.
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    const units = Object.values(worn);
    Object.assign(report, head, ...units.map((u) => u.own));
    report.warnings = [...base, ...head.warnings, ...units.flatMap((u) => u.own.warnings)];
    report.model = wears.ref;
    report.parts = [...Object.keys(built), ...units.flatMap((u) => Object.keys(u.parts))];
  };
  const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
  /** Puts the watch in another model. False when there is no such one, or when a later wish has overtaken this one. */
  const setModel = async (ref) => {
    const m = find(ref);
    if (!m) return false;
    const ticket = ++asked;
    const wanted = Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m));
    const next = [];
    for (const n of wanted) next.push([n, await makeUnit(n, m)]);
    if (ticket !== asked || disposed) { next.forEach(([, u]) => release(u)); return false; }
    for (const [n, u] of next) { if (worn[n]) release(worn[n]); worn[n] = u; group.add(u.group); }
    wears = m;
    account();
    return true;
  };
  await setModel(find(model) || models[0]);

  const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => {
    disposed = true; asked++;
    for (const p of all()) if (p.dispose) p.dispose();
    for (const m of F.made) m.dispose();
  };
  return { group, tick, press: [], report, dispose, setModel, get model() { return wears.ref; } };
}
