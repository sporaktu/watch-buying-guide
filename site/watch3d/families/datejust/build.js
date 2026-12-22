// The Rolex Datejust in every version Rolex sells of one size: the build that assembles its parts, for the index.js of each size's
// watch. Nothing on it is pressed or turned by the reader: the crown is screwed down. The part files are shared by the sizes, and what
// differs between two sizes stands in each watch's own folder: its measures (dims.js and the tables beside it) and its versions (models.js).
// Case, back and crystal are built once; the face
// (dial, hands, lens), the ring (bezel, crown) and the band (bracelet, clasp) are three units, each built again only when a new
// version needs another one, and loaded only then.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from the watch's own dims.js, by way of size.js (band.js for the bracelet and the clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each is a function of the size (size.js) that returns  build<Part>({ M, F, renderer, frozen, report, model }) -> { group, tick?(date, dt, camera), dispose?(), wear?(model) }.
//     model   the version, a row of models.js: material, bezel, bracelet, dial. For the parts built once it is null: what changes
//             on them with the version is done in wear(model).
//     M       the kit's materials (kit/materials.js): brushed steel is M.brushed / M.brushedAO, plus M.dark, M.glass ...
//     F       this watch's own (finish.js), already in the version's metal; which part uses which is said there. Never use M.polished on a broad surface.
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Never change a shared material: clone it first. After the
//   build no mesh's material may be swapped or recoloured: lens.js has copied dial and hands by then.
//
//   case.js     'case'      mid-case with its four lugs: broad POLISHED tops (topAt), crisp edge, polished flank (flankX), brushed
//                           underside (lugUnder), a small polished facet at each lug's nose. A flat wall at |y| = D.wallY between the
//                           lugs, engraved: the reference at 12 over a slot, ORIG. ROLEX DESIGN. Open underneath inside D.backR and above
//                           inside D.seatR (floor at D.seatZ, hole inside r 16).
//   crown.js    'crown'     tube, toothed crown, coronet over one bar on its end. From the flank out to D.crownX1.
//   back.js     'back'      z <= 0 inside D.backRingR, down to D.backZ; also closes the case from behind the dial (a dark disc).
//   bezel.js    'bezel'     smooth ring D.bezelZ0 to D.bezelTop, inner wall at D.bezelInnerR; gasket line; the sapphire (meshes named
//                           'crystal...') D.glassUnder to D.glassTop, r <= D.glassR. Not the Cyclops.
//   dial.js     'dial'      plate at D.dialZ, print, markers and coronet up to D.markerTop, the date window with its bevel, the date
//                           disc under it, the engraved rehaut D.dialR -> D.rehautR (its mesh is named 'rehaut') and the ledge out
//                           to D.ledgeR. The date disc belongs to 'dial', never to 'hands'.
//   crystal.js  'crystal'   the sapphire and its gasket (meshes named 'crystal...').
//   fluted.js   'bezel'     the fluted ring in the smooth one's place: 74 flutes on the 41, 76 on the 36.
//   gem-bezel.js 'bezel'    the ring set with brilliants, for the sizes that have one; same place.
//   kit/gems.js the set stones, their settings and the painted light on small raised metal, shared with the Tudor Royal.
//   faces.js, roman.js, diamonds.js   the dials of every size: a row of data for each, and the layouts the bars do not cover.
//   jubilee.js, jubilee-clasp.js      the five-row bracelet and its clasp, in the Oyster's place, with the same names and duties.
//   hands.js    'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   lens.js     'lens'      the lead's: the Cyclops (meshes named 'crystal...') and the enlarged view through it.
//   bracelet.js 'bracelet'  NOT async, loads in node with no M and no F, exports BRACELET, fills report.bracelet. The links of both
//                           halves (6 above, 5 below) and both end links, which reach in to |y| = D.wallY - 0.2. Stops at pin N:
//                           the clasp's knuckles hold that one.
//   clasp.js    'clasp'     everything between pin N of one half and pin N of the other.
//   coronet.js  the coronet, for every part that carries one.
import * as THREE from '../../vendor/three.module.js';
import { makeFinish, inMetal } from './finish.js';
import { makeRooms } from './rooms.js';

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
];
const BEZEL = {
  smooth: ['bezel', () => import('./bezel.js'), 'buildBezel'],
  diamonds: ['bezel', () => import('./gem-bezel.js'), 'buildGemBezel'],
  fluted: ['bezel', () => import('./fluted.js'), 'buildFluted'],
};
const BAND = {
  oyster: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
  jubilee: [['bracelet', () => import('./jubilee.js'), 'buildJubilee'], ['clasp', () => import('./jubilee-clasp.js'), 'buildJubileeClasp']],
};
// What a version is made of beyond the parts above: three units, each built again only when its own key changes.
const UNITS = {
  face: { key: (m) => `${m.dial} ${m.material === 'white' ? 'steel' : m.material}`,     // hands and markers of a steel watch are white gold already
    parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => `${m.bezel} ${m.material}`, parts: (m) => [['crown', () => import('./crown.js'), 'buildCrown'], BEZEL[m.bezel]] },
  band: { key: (m) => `${m.bracelet} ${m.material === 'white' ? 'steel' : m.material}`, parts: (m) => BAND[m.bracelet] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export function datejust(size, models) {
  /** frozen: the time is pinned for a screenshot. model: the version to wear, one of models (the first by default). */
  async function build({ M, renderer, frozen = false, model }) {
    const group = new THREE.Group();
    group.name = 'watch';
    const report = { warnings: size.checkDims().map(f => `dims: ${f}`) }, base = report.warnings;
    const rooms = makeRooms(renderer), F = makeFinish(M, rooms), metals = new Map([['steel', F]]);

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
      if (!metals.has(metal)) { const G = inMetal(F, metal, size.own('finish', 'APPLIED', {})); keep(G); metals.set(metal, G); }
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
          const part = await size.part((await load()).default)[fn]({ M, F, renderer, frozen, report: own, model });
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
      // The lens comes after everything it looks at, and belongs to it: it draws the dial and the hands a second time.
      if (name === 'face' && unit.parts.dial && unit.parts.hands) {
        try {
          const { buildLens } = size.part((await import('./lens.js')).default);
          unit.parts.lens = buildLens({ M, F: G, watch: group, see: [unit.parts.dial.group, unit.parts.hands.group] });
          unit.parts.lens.group.name = 'lens';
          unit.group.add(unit.parts.lens.group);
        } catch (err) { unit.own.warnings.push(`lens: left out (${err && err.message ? err.message : err})`); }
      }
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
    const find = (ref) => models.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref));
    /** Puts the watch in another version. False when it is not one that is sold, or when a later wish has overtaken this one. */
    const setModel = async (ref) => {
      const m = find(ref);
      if (!m) return false;
      const ticket = ++asked;
      const next = await Promise.all(Object.keys(UNITS).filter((n) => !worn[n] || worn[n].key !== UNITS[n].key(m)).map((n) => makeUnit(n, m)));
      if (ticket !== asked || disposed) { next.forEach(release); return false; }
      for (const u of next) { if (worn[u.name]) release(worn[u.name]); worn[u.name] = u; group.add(u.group); }
      for (const p of Object.values(built)) if (p.wear) p.wear(m);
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
      for (const G of metals.values()) for (const m of G.made || []) m.dispose();
      rooms.dispose();
    };
    return { group, tick, press: [], report, dispose, setModel, get model() { return wears.ref; } };
  }
  return build;
}
