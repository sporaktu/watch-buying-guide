// The Rolex Yacht-Master in the versions Rolex sells of one size: the build that assembles its parts, for the index.js of each size's
// watch. The part files are shared by the sizes, and what differs between two sizes stands in each watch's own folder: its measures
// (dims.js) and its versions (models.js). The bezel turns (turn.js).
// The crystal's head is four units, each built again only when a new version needs another one, and loaded only then:
//   body   case, crown, back    by the case's metal
//   ring   bezel                by its scale and the metal of its grip
//   face   dial, hands          by the dial, the metal of its markers and the case's (the rehaut)
//   band   bracelet and clasp   by the bracelet and the metals of its rows
//
// THE PART CONTRACT
//   Every size comes from the watch's own dims.js, by way of size.js (band.js for the bracelet and the clasp).
//   Each part file is a function of the size that returns  build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?() }.
//     model   the version, a row of models.js
//     M       the kit's materials (kit/materials.js), for what is not metal: glass, lume, darks
//     F       the version's metals (finish.js)
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Never change a shared material: clone it first.
import * as THREE from '../../vendor/three.module.js';
import { makeFinish, WORN } from './finish.js';
import turning from './turn.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const BAND = {
  oyster: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  oysterflex: [['strap', () => import('./oysterflex.js'), 'buildStrap'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
};
const UNITS = {
  body: { key: (m) => WORN[m.metal].case, parts: () => [['case', () => import('./case.js'), 'buildCase'], ['crown', () => import('./case.js'), 'buildCrown'], ['back', () => import('./back.js'), 'buildBack']] },
  ring: { key: (m) => `${WORN[m.metal].bezel} ${WORN[m.metal].grip}`, parts: () => [['bezel', () => import('./bezel.js'), 'buildBezel']] },
  face: { key: (m) => `${m.dial} ${m.name ?? ''} ${WORN[m.metal].case} ${WORN[m.metal].applied}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.bracelet} ${WORN[m.metal].case} ${WORN[m.metal].centre}`, parts: (m) => BAND[m.bracelet] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export function yachtMaster(size, models) {
  /** frozen: the time is pinned for a screenshot; nothing then moves by dt. model: the version to wear, one of models (the first by default). */
  async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const report = { warnings: [] }, base = size.checkDims().map(f => `dims: ${f}`);
    // Night (kit/stage.js, Lume): Chromalight, Rolex's blue, in the markers and the hour, minute and seconds hands' lume (NOTES.md,
    // Lume). dial.js and hands.js clone M.lume for these, and the clones keep the tag.
    M.lume.userData.lume = { color: '#3a8cff', strength: 1 };
    const finish = makeFinish(M);

    // What a unit made is freed when it is taken off; the kit's and this watch's own metals stay, the other parts use them.
    const shared = new Set();
    for (const v of Object.values(M)) {
      if (v && v.isTexture) shared.add(v);
      if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
    }
    const kept = (x) => shared.has(x) || finish.shared.has(x);
    const release = (unit) => {
      for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
      unit.group.removeFromParent();
      const gone = new Set(), drop = (x) => { if (x && !kept(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
      unit.group.traverse((o) => {
        drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (kept(m) || gone.has(m)) continue;
          // not a room it mirrors (a render target): that is the display case's, or goes with the part that made it
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
          drop(m);
        }
      });
    };

    const makeUnit = async (name, m) => {
      const unit = { name, key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] }, parts: {} }, F = finish.of(m);
      const sized = name === 'body' ? size.inMetal(F.case.metal) : size;   // a case can measure otherwise in another metal
      if (sized !== size) unit.own.warnings.push(...sized.checkDims().map((f) => `dims in ${F.case.metal}: ${f}`));
      unit.group.name = `${name}: ${unit.key}`;
      for (const [part, load, fn] of UNITS[name].parts(m)) {
        try {
          const made = await sized.part((await load()).default)[fn]({ M, F, renderer, frozen, report: unit.own, model: m });
          if (!made || !made.group) throw new Error('built nothing');
          made.group.name = part;
          unit.group.add(made.group);
          unit.parts[part] = made;
        } catch (err) {
          console.error(err);
          unit.own.warnings.push(`${part}: left out (${err && err.message ? err.message : err})`);
        }
      }
      return unit;
    };

    const worn = {};
    let wears = null, asked = 0, disposed = false;
    // A unit's entries in the report go when it does; the rest stay.
    const account = () => {
      for (const key of Object.keys(report)) delete report[key];
      const units = Object.values(worn);
      Object.assign(report, ...units.map((u) => u.own));
      report.warnings = [...base, ...units.flatMap((u) => u.own.warnings)];
      report.model = wears.ref;
      report.parts = units.flatMap((u) => Object.keys(u.parts));
    };
    const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
    /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
    const setModel = async (ref) => {
      const m = find(ref);
      if (!m) return false;
      const ticket = ++asked;
      const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
      if (ticket !== asked || disposed) { next.forEach(release); return false; }
      for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
      wears = m;
      account();
      return true;
    };
    await setModel(find(model) || models[0]);

    const { makeTurn } = size.part(turning);
    const turn = makeTurn({ renderer, group, frozen, ring: () => worn.ring.parts.bezel && worn.ring.parts.bezel.ring });
    const all = () => Object.values(worn).flatMap((u) => Object.values(u.parts));
    const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); turn.tick(dt, camera); };
    // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
    const dispose = () => {
      disposed = true; asked++;
      turn.dispose();
      for (const p of all()) if (p.dispose) p.dispose();
      for (const m of finish.shared) m.dispose();
    };
    return { group, tick, press: turn.press, report, dispose, setModel, get model() { return wears.ref; } };
  }
  return build;
}
