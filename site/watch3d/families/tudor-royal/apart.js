// A Tudor Royal taken apart: the case, the dial, the hands and the bracelet link by link, which are the watch's own shapes, with the parts of the movement inside it
// (calibres/mt5633.js). Fetched when it is first asked for. kit/apart.js lays them out: drawn off along the watch's axis, as the movement by itself, or on a table.
//
// The watch is built to be seen from outside. What only shows once it is open is added here: the bore and its thread, the underside of the bezel, the inner side of
// the case back, the back of the dial, gaskets and tube. None of it is on a photograph of this watch: the sizes are estimates that fit round its movement.
//
// The calibre is set by the dial: its day ring lies under the day's window. The stem then runs about a millimetre behind the middle of the crown, whose height on the case is
// an estimate too, so crown and tube come across to the stem's line as they leave. NOTES.md says more.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { makeFinishes } from '../../kit/finishes.js';
import { makeApart } from '../../kit/apart.js';
import { V, X, like, copyOf, seal, surely, thread, pieceOf, printedRing, movementOf } from '../../kit/apart-watch.js';
import { PARTS } from '../../calibres/mt5633.js';
import { LOOK } from './look-mt5633.js';

/** Where each goes while the movement is still whole, mm: what is before it, in order, and what is behind it. Each has air to its neighbours (tools/apart-check.mjs). */
const FRONT = { dial: 4.5, 'hour hand': 7.5, 'minute hand': 10.2, 'seconds hand': 13, case: 26, 'crystal gasket': 30, crystal: 33, bezel: 40 };
const BACK = { 'case back gasket': 5, 'case back': 9 };
const STEM = 18.5, TUBE = 21, CROWN = 27;
const OUT = 16.5, ON = 62, AIR = 2.4;              // mm: how far to the side the bracelet goes, how much farther while the movement comes apart, and between its links
const DIAL = { hole: 1.0, thick: 0.2 }, IN = { bore: 15.65, step: 1.5, thread: 16.6, wall: 15.7, well: 14.5, floor: -2.75 };      // mm, radii: the insides of case and back

const INSIDE = 'Shape from photographs, inside estimated', GUESS = 'Shape estimated';
const SURE = { dial: 'Shape from photographs, back estimated', case: INSIDE, bezel: INSIDE, 'case back': INSIDE, 'crystal gasket': GUESS, 'case back gasket': GUESS, 'crown tube': GUESS, 'spring bar': GUESS };

/** built: case, back, crystal. worn: { face, hands, ring, band }, the units of the version worn. F: its metals (build.js). watch: the group the parts are laid in. stand(on): shows the watch itself. pause(): awaited between parts. */
export async function makeParts({ size, built, worn, model, M, F, watch, stand, frozen, pause = async () => {} }) {
  const { D } = size; watch.updateWorldMatrix(true, true);
  const items = [], at = () => new THREE.Matrix4(), add = (name, kit, along, far, pieces, flat = {}, more = {}) => items.push({ name, kit, along, far, flat, pieces, ...more });
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; }, group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
  const over = new THREE.Quaternion().setFromAxisAngle(X, Math.PI), metal = (color, roughness, name) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, name });
  const steel = metal(0xa4a6aa, 0.34, 'turned inside'), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0, roughness: 0.62, name: 'gasket' });
  const { dial } = worn.face.parts, { hands } = worn.hands.parts, { bezel, crown } = worn.ring.parts, { bracelet, clasp } = worn.band.parts, coat = F.coat(model), sides = coat ? coat(F.steel.sides) : F.steel.sides;

  // ---- the head. The ring round the dial stays in the case; off the dial it mirrors nothing of it, and is bare steel
  const ofCase = /^rehaut/, ofLugs = /^back-reference/, body = copyOf(built.case.group, watch), rehaut = copyOf(dial.group, watch, (o) => !ofCase.test(o.name));
  for (const o of rehaut.children) o.material = F.steel.ring;
  body.add(...rehaut.children, ...copyOf(built.back.group, watch, (o) => !ofLugs.test(o.name)).children);
  body.add(mesh(lathe([[[D.dialR, D.dialZ], [IN.bore, D.dialZ]], [[IN.bore, D.dialZ], [IN.bore, IN.step]], [[IN.bore, IN.step], [IN.thread, IN.step]], thread(IN.thread, 0.1, IN.step, -1), [[IN.thread, 0.1], [D.backR - 0.3, 0.1]], [[D.backR - 0.3, 0.1], [D.backR - 0.3, 0]], [[D.rehautR + 0.25, D.caseTop - 0.05], [D.rehautR + 0.25, D.rehautZ - 0.06]]], { segs: 160 }), steel, 'case bore'));
  const hole = new THREE.CircleGeometry(0.85, 28); hole.rotateY(-Math.PI / 2); hole.translate(IN.bore - 0.03, 0, D.crownZ); body.add(mesh(hole, M.dark, 'hole for the stem'));
  add('case', 'case', 'front', FRONT.case, [{ at: at(), object: body }]);
  const ring = copyOf(bezel.group, watch);
  ring.add(mesh(lathe([[[D.ringR0, D.ringZ - 0.34], [17.0, D.ringZ - 0.34]], [[17.0, D.ringZ - 0.34], [17.0, 5.34]]], { segs: 200 }), steel, 'bezel, inside'));
  add('bezel', 'case', 'front', FRONT.bezel, [{ at: at(), object: ring }]);
  add('crystal', 'case', 'front', FRONT.crystal, [{ at: at(), object: copyOf(built.crystal.group, watch) }]);
  add('crystal gasket', 'case', 'front', FRONT['crystal gasket'], [{ at: at(), object: group(mesh(seal(D.glassR + 0.02, D.glassR + 0.42, D.glassUnder - 0.05, D.glassTop - 0.3), M.gasket, 'crystal gasket')) }], {}, { inside: true });
  const upright = new THREE.Quaternion().setFromUnitVectors(X, V(0, 0, 1)), seat = D.discZ - LOOK.dialSide, dip = seat - LOOK.stem - D.crownZ, tube = (o) => o.name === 'crown tube';
  add('crown', 'stem', 'stem', CROWN, [{ at: at(), object: copyOf(crown.group, watch, tube) }], { q: upright }, { dip });
  const pipe = lathe([[[1.05, 15.75], [1.35, 15.75], [1.35, 18.6]], [[1.35, 18.6], [2.2, 18.6], [2.2, 19.4]], [[2.2, 20.2], [1.75, 20.2]], thread(1.75, 20.2, 21.5, 1), [[1.75, 21.5], [1.05, 21.5]], [[1.05, 21.5], [1.05, 15.75]]], { segs: 72 }); pipe.rotateY(Math.PI / 2); pipe.translate(0, 0, D.crownZ);
  add('crown tube', 'stem', 'stem', TUBE, [{ at: at(), object: group(...copyOf(crown.group, watch, (o) => !tube(o)).children, mesh(pipe, steel, 'crown tube, inside')) }], { q: upright }, { dip });
  await pause();

  // ---- the dial and the hands
  const loose = dial.apart(DIAL.hole), face = copyOf(dial.group, watch, (o) => ofCase.test(o.name) || /disc$|^dial underside$/.test(o.name)), R = D.dialR + 0.05, low = D.dialZ - DIAL.thick, brass = makeFinishes(M).brushed({ color: 0xb49a66, roughness: 0.44, fine: 0.02, relief: 0.025, tone: 0.05 }); brass.name = 'bare brass';
  face.traverse((o) => { if (o.name === 'dial plate') o.geometry = loose.plate; });
  const under = new THREE.ShapeGeometry(loose.shape, 120); { const I = under.index.array, N = under.getAttribute('normal').array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; for (let i = 2; i < N.length; i += 3) N[i] = -1; under.translate(0, 0, low); }
  face.add(mesh(merge([under, lathe([[[R, low], [R, D.dialZ]]], { segs: 220 }), lathe([[[DIAL.hole, D.dialZ], [DIAL.hole, low]]], { segs: 48 })]), brass, 'dial, back'));
  add('dial', 'dial', 'front', FRONT.dial, [{ at: at(), object: face }], {}, { behind: 'back of the dial' });
  const own = (from) => { const g = new THREE.Group(); from.traverse((o) => { if (!o.isMesh) return; const c = like(o); o.updateMatrix(); c.applyMatrix4(o.matrix); g.add(c); }); return g; };
  for (const name of ['hour hand', 'minute hand', 'seconds hand']) {
    const hand = hands.group.getObjectByName(name), o = own(hand); if (name === 'seconds hand') o.add(...own(hands.group.getObjectByName('centre pin')).children);      // its cap comes off with it
    hand.updateMatrix(); add(name, 'dial', 'front', FRONT[name], [{ at: hand.matrix.clone(), object: o, live: hand }], { turn: 0 });
  }
  await pause();

  // ---- the back: screwed in, and closed
  const lid = copyOf(built.back.group, watch, (o) => ofLugs.test(o.name)), w = IN.thread - 0.05, f = IN.floor;
  lid.add(mesh(lathe([[[D.backR, 0], [w, 0]], thread(w, 0, 1.4, 1), [[w, 1.4], [IN.wall, 1.4]], [[IN.wall, 1.4], [IN.wall, -0.45]], [[IN.wall, -0.45], [IN.well, -0.45]], [[IN.well, -0.45], [IN.well, -2.2], [14.2, -2.36], [13.6, -2.6], [13.1, f]], [[13.1, f], [0.01, f]]], { segs: 160 }), steel, 'case back, inner side'));
  add('case back', 'case', 'back', BACK['case back'], [{ at: at(), object: lid }], { q: over });
  add('case back gasket', 'case', 'back', BACK['case back gasket'], [{ at: at(), object: group(mesh(seal(w + 0.02, w + 0.52, 0.02, 0.5), rubber, 'case back gasket')) }], {}, { inside: true });
  await pause();

  // ---- the bracelet: each half hangs straight down beside the watch, its links a little apart, with the clasp's pieces under the shorter one. Steel links and slim ones take turns
  const links = bracelet.apart(), placeOf = (m) => V(0, 0, 0).setFromMatrixPosition(m), down = (h) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), h * Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2));
  const wears = new Map(), boxed = (made) => { const b = new THREE.Box3(); for (const [g] of made) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; }, fixed = [], spare = [], slim = [], heads = []; let low6 = 0;
  for (const { shapes } of links) if (!wears.has(shapes)) { const made = pieceOf(shapes, sides); wears.set(shapes, { made, box: boxed(made) }); }
  for (const h of [0, 1]) {
    const s = h ? -1 : 1, list = links.filter((l) => l.half === h).sort((a, b) => a.k - b.k), p0 = placeOf(list[0].at), on = V(0, s * ON, 0), long = Math.max(...list.map((l) => { const { min, max } = wears.get(l.shapes).box; return max.y - min.y; })), step = long + AIR / 4;
    for (const l of list) {
      const c = placeOf(l.at), z = p0.z - l.k * step;
      (l.kind !== 'steel' ? slim : l.loose ? spare : fixed).push({ at: l.at, solids: wears.get(l.shapes).made, away: { p: V(c.x, p0.y + s * OUT, z), q: down(h), on } }); if (h) low6 = Math.min(low6, z - long);
    }
    heads.push([p0.y, p0.z, s]); await pause();
  }
  add('bracelet link', 'strap', 'still', 0, fixed); add('bracelet link, removable', 'strap', 'still', 0, spare); add('slim link', 'strap', 'still', 0, slim);
  const { at: setAt, shapes: folded } = clasp.apart(), mine = (key) => pieceOf(folded.filter(([g]) => g.userData.piece === key), sides); let y = heads[1][0] - OUT - 13;
  for (const [name, key] of [['clasp cover', 'cover'], ['safety catch', 'catch'], ['clasp end piece', 'end piece'], ['clasp blade', 'outer blade'], ['clasp blade, inner', 'inner blade'], ['clasp slide', 'slide']]) {
    const made = mine(key), box = boxed(made), q = down(1), lies = box.clone().applyMatrix4(at().makeRotationFromQuaternion(q)); y -= lies.min.y;
    add(name, 'strap', 'still', 0, [{ at: setAt, solids: made, away: { p: V(0, y, low6 - 5 - lies.max.z), q, on: V(0, -ON, 0) } }]); y += lies.max.y + 1.6;
    await pause();
  }
  for (const [g] of folded) if (!g.userData.piece) g.dispose();
  const wide = wears.get(links.find((l) => l.kind === 'steel').shapes).box.max.x - 1, bar = lathe([[[0, -wide], [0.36, -wide], [0.4, -wide + 0.04], [0.4, -wide + 0.9]], [[0.4, -wide + 0.9], [0.75, -wide + 0.9], [0.75, -wide + 1.6], [0.62, -wide + 1.6]], [[0.62, -wide + 1.6], [0.62, wide - 1.6]], [[0.62, wide - 1.6], [0.75, wide - 1.6], [0.75, wide - 0.9], [0.4, wide - 0.9]], [[0.4, wide - 0.9], [0.4, wide - 0.04], [0.36, wide], [0, wide]]], { segs: 24 }); bar.rotateY(Math.PI / 2);
  const turnedSteel = metal(0xc4c6ca, 0.28, 'spring bar');
  add('spring bar', 'strap', 'still', 0, heads.map(([y0, z0, s]) => ({ at: at().setPosition(0, y0, z0), object: group(mesh(bar, turnedSteel, 'spring bar')), away: { p: V(0, y0 + s * 5, z0), q: new THREE.Quaternion(), on: V(0, s * ON, 0) } })));
  await pause();

  // ---- the movement. Its date ring and day ring as they are printed, today's in the windows. Their faces carry their places in mm, seen from the back
  const now = new Date(), { write, window, days, ground } = loose, today = now.getDate(), day = now.getDay();
  const dates = printedRing({ M, across: 26, ground, n: 31, way: -1, turn: LOOK.dateTurn, name: 'printed date ring', draw(x, i) { x.translate(...window); write.date(x, (today - 1 + i) % 31 + 1); } });
  const names = printedRing({ M, across: 29, ground, n: days.length, way: -1, name: 'printed day ring', draw(x, i) { write.day(x, days[(day + i) % days.length]); } });
  const movement = await movementOf({ parts: PARTS, look: LOOK, M, metal, watch, seat, stem: STEM, frozen, pause, printed: (p, slot, way) => (slot === 'main' && way === 'under' ? (p.n === LOOK.dateRing ? dates : p.n === LOOK.dayRing ? names : null) : null) });
  items.push(...movement.calibre); surely(items, SURE);

  // ---- the order on the table: what works together lies together
  const kits = [['bracelet link', 'bracelet link, removable', 'slim link', 'spring bar'], ['clasp cover', 'safety catch', 'clasp end piece', 'clasp blade', 'clasp blade, inner', 'clasp slide'], ['case', 'bezel', 'crystal', 'crystal gasket'], ['case back', 'case back gasket'], ['dial', 'hour hand', 'minute hand', 'seconds hand'], ...LOOK.kits, ['crown', 'crown tube', ...Object.keys(LOOK.stemParts)]];
  return movement.give(makeApart({ items, kits, name: 'parts', tick: movement.tick, stand }));
}
