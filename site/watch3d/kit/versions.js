// A watch that can be had in several versions: the build() that assembles it from parts shared by its versions, and that changes
// from one to another in place. What the parts are is the family's own business (families/<family>/build.js); this file is the same
// for all: it builds the parts every version has once, and the rest in units, each built again only when a version needs another one.
//
//   size     the size's measurements and its made parts, with checkDims() and part() (families/<family>/size.js)
//   models   the versions, rows of models.js; the first is the default
//   fixed    [[name, load, fn], ...]: the parts that never change. load() imports the part file, whose default export is a function of
//            the size that returns { [fn] }. Spell the loaders out, so that the browser resolves each address itself.
//   units    { name: { key(model), parts(model) } }: parts(model) is such a list; the unit is built again when key(model) changes
//            the hands are a unit of their own: watch3d/flat.js takes their pictures by hiding every other group of the watch
//   dress    ({ M, renderer }) => { ...what every part is handed besides the usual, keep: [materials and sets of them that outlive a
//            unit], dispose() }
//   apart    optional, the file that takes the watch apart (kit/apart.js), by its path from kit/. Its makeParts() is given the parts as they are worn
//
// A part is called with { M, renderer, frozen, report, model, ...dressed } (model is null for the fixed ones) and returns
// { group, tick?(date, dt, camera), dispose?(), wear?(model) }. It never changes a shared material: it clones it first.
import * as THREE from '../vendor/three.module.js';
import { takenApart } from './taken-apart.js';

export function inVersions({ size, models, fixed, units, dress, apart: APART = null }) {
  /** frozen: the time is pinned for a screenshot. model: the reference to wear, the first version by default. */
  return async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const report = { warnings: [] }, head = { warnings: size.checkDims().map((f) => `dims: ${f}`) };
    const { keep = [], dispose: undress, ...dressed } = dress({ M, renderer });

    // What a unit made is freed when it is taken off. What is kept is used by the others: the kit's materials and the family's own.
    const shared = new Set();
    const hold = (v) => {
      if (!v || shared.has(v)) return;
      if (v.isTexture) shared.add(v);
      else if (v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
      else if (typeof v === 'object') Object.values(v).forEach((o) => { if (o && (o.isTexture || o.isMaterial)) hold(o); });
    };
    [M, ...keep].forEach(hold);
    const release = (unit) => {
      const gone = new Set(), drop = (x) => { if (x && !shared.has(x) && !gone.has(x)) { gone.add(x); x.dispose(); } };
      for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
      unit.group.removeFromParent();
      unit.group.traverse((o) => {
        drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (shared.has(m) || gone.has(m)) continue;
          // not a room it mirrors (a render target): that is the display case's, or goes with whoever made it
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
          drop(m);
        }
      });
    };

    const make = async (parts, into, own, m) => {
      const built = {};
      for (const [name, load, fn] of parts) {
        try {
          const part = await size.part((await load()).default)[fn]({ M, renderer, frozen, report: own, model: m, ...dressed });
          if (!part || !part.group) throw new Error('built nothing');
          part.group.name = part.group.name || name;
          into.add(part.group);
          built[name] = part;
        } catch (err) {
          own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
        }
      }
      return built;
    };
    const makeUnit = async (name, m) => {
      const unit = { name, key: units[name].key(m), group: new THREE.Group(), own: { warnings: [] } };
      unit.group.name = `${name}: ${unit.key}`;
      unit.parts = await make(units[name].parts(m), unit.group, unit.own, m);
      return unit;
    };

    const built = await make(fixed, group, head, null), worn = {};
    let wears = null, asked = 0, disposed = false;
    const taken = APART && takenApart({
      file: APART, group, sides: () => [...Object.values(built).map((p) => p.group), ...Object.values(worn).map((u) => u.group)],
      given: () => ({ size, built, worn, model: wears, M, F: dressed, frozen }),
    });
    // A unit's entries in the report go when it does; the rest stay.
    const account = () => {
      for (const key of Object.keys(report)) delete report[key];
      const on = Object.values(worn);
      Object.assign(report, head, ...on.map((u) => u.own));
      report.warnings = [...head.warnings, ...on.flatMap((u) => u.own.warnings)];
      report.model = wears.ref;
      report.parts = [...Object.keys(built), ...on.flatMap((u) => Object.keys(u.parts))];
    };
    const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
    /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
    const setModel = async (ref) => {
      const m = find(ref);
      if (!m) return false;
      const ticket = ++asked;
      const next = await Promise.all(Object.keys(units).filter((n) => !worn[n] || worn[n].key !== units[n].key(m)).map((n) => makeUnit(n, m)));
      if (ticket !== asked || disposed) { next.forEach(release); return false; }
      if (taken && !await taken.cleared(() => ticket === asked && !disposed)) { next.forEach(release); return false; }
      for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
      for (const p of Object.values(built)) if (p.wear) p.wear(m);
      wears = m;
      account();
      return true;
    };
    await setModel(find(model) || models[0]);

    const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
    const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); if (taken) taken.tick(date, dt, camera); };
    // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
    const dispose = () => {
      disposed = true; asked++;
      if (taken) taken.dispose();
      for (const p of all()) if (p.dispose) p.dispose();
      if (undress) undress();
    };
    return { group, tick, press: [], report, dispose, setModel, ...(taken ? { apart: taken.apart } : {}), get model() { return wears.ref; } };
  };
}
