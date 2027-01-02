// Assembles a watch sold in many versions from its parts and changes it from one version to another: the build() of every size of
// the Datejust (datejust/build.js) and of the Explorer (explorer/build.js). What the parts are is theirs; here is only how they are
// put together, taken off and freed.
import * as THREE from '../vendor/three.module.js';
import { takenApart } from '../kit/taken-apart.js';

/**
 * The build() of a watch. size: its measurements and what follows from them (datejust/size.js). models: the versions it is sold in,
 * the default first. how:
 *   parts    [name, load, fn] of the parts built once: load() imports the part file, whose default export is a function of the size
 *            that returns fn. Loaders are spelled out where they are listed, so the browser resolves each address itself.
 *   units    { name: { key(model), parts(model) } }: what a version is made of beyond those, each built again only when its key changes
 *   finish   (M, renderer, size) => { F, dress(material) -> F in that metal, dispose() }: the watch's own materials. An F with an M of
 *            its own gives the parts that one in place of the kit's (a solid gold watch, whose brushed faces are gold)
 *   after    optional, (unit, { M, F, group }) => Promise: adds to a unit what needs its finished parts (the date lens)
 *   apart    optional, the file that takes the watch apart (kit/apart.js), by its path from kit/. Its makeParts() is given the parts as they are worn
 */
export function assemble(size, models, { parts: PARTS, units: UNITS, finish, after, apart: APART = null }) {
  /** frozen: the time is pinned for a screenshot. model: the version to wear, one of models (the first by default). */
  return async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const report = { warnings: size.checkDims().map(f => `dims: ${f}`) }, base = report.warnings;
    const { F, dress, dispose: undress } = finish(M, renderer, size), metals = new Map();

    // What a unit made is freed when it is taken off; the kit's and this watch's own materials stay, the other parts use them.
    const shared = new Set();
    const keep = (set) => {
      for (const v of Object.values(set)) {
        if (v && v.isTexture) shared.add(v);
        if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
      }
    };
    keep(M); keep(F);
    const dressed = (metal) => {
      if (!metals.has(metal)) { const G = dress(metal); keep(G); if (G.M && G.M !== M) keep(G.M); metals.set(metal, G); }
      return metals.get(metal);
    };
    const release = (unit) => {
      for (const p of Object.values(unit.parts)) if (p.dispose) p.dispose();
      unit.group.removeFromParent();
      const drop = (x) => { if (x && !shared.has(x)) { gone.add(x); x.dispose(); } }, gone = new Set();
      unit.group.traverse((o) => {
        if (o.geometry && !gone.has(o.geometry)) drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (shared.has(m) || gone.has(m)) continue;
          // not a room it mirrors (a render target): that is the display case's, or goes with the part that made it
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture && !gone.has(t)) drop(t);
          drop(m);
        }
      });
    };

    const make = async (parts, into, own, F, model) => {
      const built = {};
      for (const [name, load, fn] of parts) {
        try {
          const part = await size.part((await load()).default)[fn]({ M: F.M || M, F, renderer, frozen, report: own, model });
          if (!part || !part.group) throw new Error('built nothing');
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
      const unit = { name, key: UNITS[name].key(m), group: new THREE.Group(), own: { warnings: [] } }, G = dressed(m.material);
      unit.group.name = `${name}: ${unit.key}`;
      unit.parts = await make(UNITS[name].parts(m), unit.group, unit.own, G, m);
      if (after) await after(unit, { M: G.M || M, F: G, group });
      return unit;
    };

    const head = { warnings: base }, built = await make(PARTS, group, head, F, null);
    let worn = {}, wears = null, asked = 0, disposed = false;
    // A unit's entries in the report go when it does; the rest stay.
    const account = () => {
      for (const key of Object.keys(report)) delete report[key];
      const units = Object.values(worn);
      Object.assign(report, head, ...units.map((u) => u.own));
      report.warnings = [...base, ...units.flatMap((u) => u.own.warnings)];
      report.model = wears.ref;
      report.parts = [...Object.keys(built), ...units.flatMap((u) => Object.keys(u.parts))];
    };
    const all = () => [...Object.values(built), ...Object.values(worn).flatMap((u) => Object.values(u.parts))];
    const taken = APART && takenApart({
      file: APART, group, sides: () => [...Object.values(built).map((p) => p.group), ...Object.values(worn).map((u) => u.group)],
      given() { const G = dressed(wears.material); return { size, built, worn, model: wears, M: G.M || M, F: G, frozen }; },
    });
    const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
    /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
    const setModel = async (ref) => {
      const m = find(ref);
      if (!m) return false;
      const ticket = ++asked;
      const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
      if (ticket !== asked || disposed) { next.forEach(release); return false; }
      if (taken && !await taken.cleared(() => ticket === asked && !disposed)) { next.forEach(release); return false; }
      for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
      for (const p of all()) if (p.wear) p.wear(m);
      wears = m;
      account();
      return true;
    };
    await setModel(find(model) || models[0]);

    const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); if (taken) taken.tick(date, dt, camera); };
    // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
    const dispose = () => {
      disposed = true; asked++;
      if (taken) taken.dispose();
      for (const p of all()) if (p.dispose) p.dispose();
      for (const G of metals.values()) for (const m of G.made || []) m.dispose();
      undress();
    };
    return { group, tick, press: [], report, dispose, setModel, ...(taken ? { apart: taken.apart } : {}), get model() { return wears.ref; } };
  };
}
