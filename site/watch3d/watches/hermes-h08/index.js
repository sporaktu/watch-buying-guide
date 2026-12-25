// The Hermès H08 with three hands and a date, caliber H1837: W049427WW00 in titanium on its bracelet, and the 18 other versions on the
// maker's lists on 24 December 2026 (models.js). The watch for the shared stage (../../kit/stage.js). Where every figure and color comes from:
// research/watch3d/hermes-h08.md; what is modeled, estimated and still wrong: NOTES.md here.
//
// THE PART CONTRACT. A part is a file of its own exporting one function, build<Part>({ M, F, look, face, renderer, frozen, report }), and
// returns { group, tick?(date, dt, camera), dispose? }. M: the kit's materials. F: this watch's (finish.js). look: the version, a row of
// models.js. face: its dial's colors, a row of faces.js. report: plain data the part may add to; a check of its own that fails goes to
// report.warnings as '<part>: ...'. frozen: the clock is pinned, nothing may move by dt.
// Sizes come from dims.js (D and its curves) and band.js, never from a part's own guess where two parts meet; a size a part adds is marked
// [R] or [E]. Dial towards +z, 12 o'clock +y, 3 o'clock +x, millimetres. Parts overlap by 0.2 where they join; stacked faces stand 0.02 apart.
// Brushed parts carry uv = mm / BRUSH_TILE with U along the grain. Only glass has 'crystal' in its mesh names.
//
//   shell   case.js      buildCase       the case with its lugs, from flankLowZ to deckZ, hollow inside r 17; the floor under the bezel; the drum behind the plate
//           crown.js     buildCrown      the crown with its H, and its tube
//           back.js      buildBack       the screwed plate with its engraving, its screws, and the back's glass (named 'crystal back')
//   ring    bezel.js     buildBezel      the bezel (top, side, slope), the ring at the crystal, the gasket, the dark wall down to the dial's rim
//           crystal.js   buildCrystal    the domed front glass (meshes named 'crystal ...')
//   face    dial.js      buildDial       the dial with its bowl, print, bars, numerals, date window and disc
//   hands   hands.js     buildHands      three hands, each a child of the group turned by rotation.z only; the pivot
//   band    bracelet.js  buildBracelet   end pieces, links and pillows of the titanium bracelet; fills report.bracelet; runs in node
//           clasp.js     buildClasp      the clasp link with the word, its buttons, the two blades
//           strap.js     buildStrap      the rubber or the webbing strap, by look.band; fills report.bracelet
//           buckle.js    buildBuckle     the buckle frame, its tongue, the folding clasp under it
//   fixed   movement.js  buildMovement   the H1837 as seen through the back; returns spin(v) too: a push for the rotor, rad/s
import * as THREE from '../../vendor/three.module.js';
import { checkDims, ringOf, BEZEL_Q } from './dims.js';
import { makeFinish, inside } from './finish.js';
import { AXES, MODELS, modelOf } from './models.js';
import { FACES } from './faces.js';

export const about = {
  id: 'hermes-h08',
  label: 'Hermès H08 with a cushion-shaped titanium case and bezel, black dial with rounded white numerals, orange-tipped seconds hand, date between 4 and 5, titanium bracelet and display caseback',
  hint: 'Drag to rotate. Flip it over to see the movement, and click the caseback to spin the rotor.',
  caption: 'After the Hermès H08, ref. W049427WW00.',
  options: { axes: AXES, models: MODELS },
  flat: { outline: ringOf(BEZEL_Q, 40).map((p) => [p.x, p.y]) },      // the flat picture is cut to the bezel's cushion, not to a circle
  // The kit's own directions, moved back to hold the bracelet and either strap whole, worked out from the parts' own corners.
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 183, target: [-2.5, 5.3, -12.3] },
    front: { dir: [0, 0, 1], dist: 156, target: [1.5, 0, 2] },
    side: { dir: [1, 0.06, 0.1], dist: 181, target: [2.5, 0.8, -25.6] },
    back: { dir: [0.6, 0.1, -0.79], dist: 201, target: [-8.5, -0.5, -14.1] },
    clasp: { dir: [0.12, -0.16, -1], dist: 185, target: [-1, 1.8, -31] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 179, target: [2.7, -6.3, -21.2] },
  },
};

const PARTS = {
  movement: [() => import('./movement.js'), 'buildMovement'],
  case: [() => import('./case.js'), 'buildCase'],
  crown: [() => import('./crown.js'), 'buildCrown'],
  back: [() => import('./back.js'), 'buildBack'],
  bezel: [() => import('./bezel.js'), 'buildBezel'],
  crystal: [() => import('./crystal.js'), 'buildCrystal'],
  dial: [() => import('./dial.js'), 'buildDial'],
  hands: [() => import('./hands.js'), 'buildHands'],
  bracelet: [() => import('./bracelet.js'), 'buildBracelet'],
  clasp: [() => import('./clasp.js'), 'buildClasp'],
  strap: [() => import('./strap.js'), 'buildStrap'],
  buckle: [() => import('./buckle.js'), 'buildBuckle'],
};
// What is made again when a version needs another one: key says when, parts what.
const UNITS = {
  fixed: { key: () => 'always', parts: () => ['movement'] },
  shell: { key: (m) => `${m.shell} ${m.crown} ${m.plate} ${m.mark}`, parts: () => ['case', 'crown', 'back'] },
  ring: { key: (m) => `${m.bezel} ${m.line} ${m.dial}`, parts: () => ['bezel', 'crystal'] },
  face: { key: (m) => m.dial, parts: () => ['dial'] },
  hands: { key: (m) => m.dial, parts: () => ['hands'] },
  band: { key: (m) => `${m.band} ${m.buckle}`, parts: (m) => (m.band === 'bracelet' ? ['bracelet', 'clasp'] : ['strap', 'buckle']) },
};
const NAMES = { movement: 'back movement' };   // flat.js leaves out groups named back, bracelet, clasp, strap, buckle
const PUSH = 16;                               // rad/s given to the rotor by a press on the back

// ?only=case-dial builds those parts alone, for work on one part. The page rewrites its address before this loads, so the address it was
// opened with is read as well.
const only = (() => {
  try {
    const opened = performance.getEntriesByType('navigation')[0];
    const v = [location.search, opened ? new URL(opened.name).search : ''].map((q) => new URLSearchParams(q).get('only')).find(Boolean);
    return v ? new Set(v.split('-')) : null;
  } catch (e) { return null; }
})();

/** frozen: the time is pinned for a screenshot; nothing may then move by dt. model: the version to wear, a row of models.js or its reference. */
export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const base = checkDims().map((f) => `dims: ${f}`), report = { warnings: base };
  const F = makeFinish(M), shared = new Set([...inside(M), ...inside(F)]);

  // What a unit made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
  const release = (unit) => {
    const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
    for (const p of Object.values(unit.parts)) {
      if (p.dispose) p.dispose();
      p.group.removeFromParent();
      p.group.traverse((o) => {
        drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (shared.has(m) || gone.has(m)) continue;
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);   // not the room it mirrors
          drop(m);
        }
      });
    }
  };
  const makeUnit = async (name, m) => {
    const unit = { name, key: UNITS[name].key(m), parts: {}, own: { warnings: [] } };
    await Promise.all(UNITS[name].parts(m).map(async (part) => {
      if (only && !only.has(part)) return;
      try {
        const [load, fn] = PARTS[part], p = await (await load())[fn]({ M, F, look: m, face: FACES[m.dial], renderer, frozen, report: unit.own });
        if (!p || !p.group) throw new Error('built nothing');
        p.group.name = NAMES[part] || part;
        unit.parts[part] = p;
      } catch (err) { unit.own.warnings.push(`${part}: left out (${err && err.message ? err.message : err})`); }
    }));
    return unit;
  };

  const worn = {};
  let wears = null, asked = 0, disposed = false;
  const parts = () => Object.values(worn).flatMap((u) => Object.values(u.parts));
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    const on = Object.values(worn);
    Object.assign(report, ...on.map((u) => u.own));
    report.warnings = [...base, ...on.flatMap((u) => u.own.warnings)];
    report.model = wears.ref;
    report.parts = on.flatMap((u) => Object.keys(u.parts));
  };
  /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (to) => {
    const m = modelOf(to);
    if (!m) return false;
    const ticket = ++asked;
    const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
    if (ticket !== asked || disposed) { next.forEach(release); return false; }
    for (const u of next) {
      if (worn[u.name]) release(worn[u.name]);
      worn[u.name] = u;
      for (const p of Object.values(u.parts)) group.add(p.group);   // each part in the watch by itself: flat.js, the compare view and the phones look there
    }
    wears = m;
    account();
    return true;
  };
  await setModel(modelOf(model) || MODELS[0]);

  const tick = (date, dt, camera) => { for (const p of parts()) if (p.tick) p.tick(date, dt, camera); };
  // The stage frees the group; a part frees what it keeps outside it, and this watch's own materials are freed here.
  const dispose = () => {
    disposed = true; asked++;
    for (const p of parts()) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } }
    for (const x of inside(F)) x.dispose();
  };
  // A press on the back's glass, or on the movement behind it, gives the rotor a push, one way and then the other.
  const press = [], movement = worn.fixed.parts.movement;
  let way = 1;
  if (movement && movement.spin) press.push({ object: movement.group, down() { way = -way; movement.spin(PUSH * way); } });
  return { group, tick, press, report, dispose, setModel, get model() { return wears.ref; } };
}
