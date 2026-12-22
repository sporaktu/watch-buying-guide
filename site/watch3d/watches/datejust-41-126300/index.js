// The Rolex Datejust 41 in Oystersteel with the white dial, ref. 126300-0005: what the stage needs to know about it, and
// the build that assembles its parts. Nothing on it is pressed or turned by the reader: the crown is screwed down.
//
// THE PART CONTRACT (what each part file owns, exports and may rely on)
//   Every size comes from dims.js (band.js for the bracelet and the clasp). A part that finds a shared figure wrong uses a
//   local constant marked `// NOT IN DIMS:` with its measurement; the lead folds it back. No part edits another's file.
//   Each exports  build<Part>({ M, F, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }.
//     M       the kit's materials (kit/materials.js): brushed steel is M.brushed / M.brushedAO, plus M.dark, M.glass ...
//     F       this watch's own (finish.js); which part uses which is said there. Never use M.polished on a broad surface.
//     report  plain data; push every failed check to report.warnings as text.
//   The group is in the watch's own axes (dims.js) and is not moved. Never change a shared material: clone it first. After the
//   build no mesh's material may be swapped or recoloured: lens.js has copied dial and hands by then.
//
//   case.js     'case'      mid-case with its four lugs: broad POLISHED tops (topAt), crisp edge, polished flank (flankX), brushed
//                           underside (lugUnder), a small polished facet at each lug's nose. A flat wall at |y| = D.wallY between the
//                           lugs, engraved: 126300 at 12 over a slot, ORIG. ROLEX DESIGN. Open underneath inside D.backR and above
//                           inside D.seatR (floor at D.seatZ, hole inside r 16).
//   crown.js    'crown'     tube, toothed crown, coronet over one bar on its end. From the flank out to D.crownX1.
//   back.js     'back'      z <= 0 inside D.backRingR, down to D.backZ; also closes the case from behind the dial (a dark disc).
//   bezel.js    'bezel'     smooth ring D.bezelZ0 to D.bezelTop, inner wall at D.bezelInnerR; gasket line; the sapphire (meshes named
//                           'crystal...') D.glassUnder to D.glassTop, r <= D.glassR. Not the Cyclops.
//   dial.js     'dial'      plate at D.dialZ, print, markers and coronet up to D.markerTop, the date window with its bevel, the date
//                           disc under it, the engraved rehaut D.dialR -> D.rehautR (its mesh is named 'rehaut') and the ledge out
//                           to D.ledgeR. The date disc belongs to 'dial', never to 'hands'.
//   hands.js    'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   lens.js     'lens'      the lead's: the Cyclops (meshes named 'crystal...') and the enlarged view through it.
//   bracelet.js 'bracelet'  NOT async, loads in node with no M and no F, exports BRACELET, fills report.bracelet. The links of both
//                           halves (6 above, 5 below) and both end links, which reach in to |y| = D.wallY - 0.2. Stops at pin N:
//                           the clasp's knuckles hold that one.
//   clasp.js    'clasp'     everything between pin N of one half and pin N of the other.
//   coronet.js  the coronet, for every part that carries one.
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';
import { makeRooms } from './rooms.js';

export const about = {
  id: 'datejust-41-126300',
  label: '3D model of a steel watch with a smooth polished bezel, a white dial with bar markers and a magnified date, and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Scroll or pinch to come closer.',
  caption: 'After the Rolex Datejust 41, ref. 126300.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./crown.js'), 'buildCrown'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
];
// The bracelets, each with its own clasp: built after the head and swapped by setStrap without touching it.
const STRAPS = {
  oyster: [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']],
};

/** frozen: the time is pinned for a screenshot. strap: which bracelet to wear (the Oyster by default). */
export async function build({ M, renderer, frozen = false, strap = 'oyster' }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const rooms = makeRooms(renderer), F = makeFinish(M, rooms);

  const make = async (parts, into, rep) => {
    const built = {};
    for (const [name, load, fn] of parts) {
      try {
        const part = await (await load())[fn]({ M, F, renderer, frozen, report: rep });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = name;
        into.add(part.group);
        built[name] = part;
      } catch (err) {
        rep.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }
    return built;
  };
  const built = await make(PARTS, group, report);
  // The lens comes after everything it looks at.
  if (built.dial && built.hands) {
    try {
      const { buildLens } = await import('./lens.js');
      built.lens = buildLens({ M, F, watch: group, see: [built.dial.group, built.hands.group] });
      built.lens.group.name = 'lens';
      group.add(built.lens.group);
    } catch (err) { report.warnings.push(`lens: left out (${err && err.message ? err.message : err})`); }
  }
  const headWarnings = report.warnings.slice();

  // What a bracelet made is freed when it is taken off; the kit's and this watch's own materials stay, the head uses them.
  const shared = new Set();
  for (const v of [...Object.values(M), ...Object.values(F)]) {
    if (v && v.isTexture) shared.add(v);
    if (v && v.isMaterial) { shared.add(v); for (const t of Object.values(v)) if (t && t.isTexture) shared.add(t); }
  }
  const release = (g) => {
    g.removeFromParent();
    const drop = (x) => { if (x && !shared.has(x)) { shared.add(x); x.dispose(); } };
    g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) {
        if (shared.has(m)) continue;
        for (const t of Object.values(m)) if (t && t.isTexture) drop(t);
        drop(m);
      }
    });
  };
  const wear = async (id) => {
    const own = { warnings: [] }, g = new THREE.Group();
    g.name = `strap: ${id}`;
    return { id, group: g, own, parts: await make(STRAPS[id], g, own) };
  };
  // The bracelet's entries in the report replace the last one's; the head's stay.
  const account = (worn) => {
    for (const key of ['bracelet', 'clasp']) delete report[key];
    const { warnings, ...entries } = worn.own;
    Object.assign(report, entries);
    report.warnings = [...headWarnings, ...warnings];
    report.strapWorn = worn.id;
    report.parts = [...Object.keys(built), ...Object.keys(worn.parts)];
  };
  let worn = await wear(STRAPS[strap] ? strap : 'oyster');
  group.add(worn.group);
  account(worn);
  let asked = 0, disposed = false;
  const setStrap = async (id) => {
    if (!STRAPS[id]) return false;
    const ticket = ++asked;
    if (worn.id === id) return true;
    const next = await wear(id);
    if (ticket !== asked || disposed) { release(next.group); return false; }
    release(worn.group);
    worn = next;
    group.add(worn.group);
    account(worn);
    return true;
  };

  const tick = (date, dt, camera) => { for (const p of [...Object.values(built), ...Object.values(worn.parts)]) if (p.tick) p.tick(date, dt, camera); };
  // The stage frees the group. A part that keeps anything on the graphics card outside its group frees it in its own dispose().
  const dispose = () => {
    disposed = true; asked++;
    for (const p of [...Object.values(built), ...Object.values(worn.parts)]) if (p.dispose) p.dispose();
    rooms.dispose(); for (const t of F.own) t.dispose();
  };
  return { group, tick, press: [], report, dispose, setStrap, get strap() { return worn.id; } };
}
