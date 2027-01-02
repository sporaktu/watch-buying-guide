// The Farer Pembroke III taken apart: what each of its parts is, where it goes and what it is made of, for kit/apart.js. Fetched only when asked for.
//
// The movement's parts come from the calibre's own list (calibres/sw221.js). The watch's parts are the meshes the watch is shown with, given the insides
// nobody sees while it is together; those insides and a few more things are estimates, and their cards say so (SURE below). The case back is closed, so no picture shows this
// watch's own movement: its finishes follow photographs of the Sellita SW200 family taken apart, and its rotor weight is left plain.
//
// Where the movement sits follows from the crown: Sellita has the stem 2.29 mm behind the dial's seat. The dial of the watch as it is shown stands 1.3 mm
// higher than that seat (its height is an estimate, and so is the crown's): see NOTES.md.
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, planarUV, merge } from '../../kit/geo.js';
import { makeFinishes, hairspring, beat } from '../../kit/finishes.js';
import { solidsOf } from '../../kit/solids.js';
import { itemsOf, makeApart } from '../../kit/apart.js';
import { V, X, like, copyOf, boxOf, seal, surely, frosting, strapItems, movementRig } from '../../kit/apart-watch.js';
import { PARTS } from '../../calibres/sw221.js';
import { D } from './dims.js';
import { STRAPS, solveStrap } from './band.js';

const SEAT = D.crownZ + 2.29;            // the dial's seat of the calibre in the watch: z = SEAT - its own height
const REST = Math.PI;                    // the rotor hangs toward 6 o'clock

/** Where each goes while the movement is still whole, mm: what is before it, in order, and what is behind it. Each has air to its neighbours (tools/apart-check.mjs). */
const FRONT = { dial: 4.5, 'date hand': 7.5, 'hour hand': 10.5, 'minute hand': 13.2, 'seconds hand': 16, case: 28.5, 'date scale': 31, 'crystal gasket': 33.5, bezel: 38, crystal: 42 };
const BACK = { 'case back gasket': 4, 'case back': 8.5 };
const STEM = 18.5, CROWN = 25;
const DIAL = { hole: 1.3, foot: 0.375, long: 2.5, at: [11.6, 3.78], thick: 0.4 };      // mm, radii: from the calibre's dial sheet
const IN = { bore: 16.5, step: 1.4, thread: 18.15, seat: 0.35, foot: 18.9, wall: 17.3, floor: -0.25, lip: 17.6 };      // mm: the insides of case, back and bezel

const INSIDE = 'Shape from photographs, inside estimated', SURE = { dial: 'Shape from photographs, back estimated', 'date scale': 'Shape from photographs, underside estimated', case: INSIDE, bezel: INSIDE, 'case back': INSIDE, 'crystal gasket': 'Shape estimated', 'case back gasket': 'Shape estimated' };

/** A fine thread as rings, for a wall at radius r between two heights; way: 1 for a wall that looks outward. */
const thread = (r, z0, z1, way) => { const p = []; for (let z = z0; z < z1 - 0.05; z += 0.14) p.push([r, z], [r - way * 0.07, z + 0.07]); p.push([r, z1]); return way > 0 ? p : p.reverse(); };

/** built, worn: the watch's parts (index.js). watch: its group, in which the parts are laid. pause(): awaited between parts. */
export async function makeParts({ built, worn, M, watch, frozen, pause = async () => {} }) {
  watch.updateWorldMatrix(true, true);
  const items = [], add = (name, kit, along, far, pieces, flat = {}, more = {}) => items.push({ name, kit, along, far, flat, pieces, ...more }), at = () => new THREE.Matrix4();
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
  const over = new THREE.Quaternion().setFromAxisAngle(X, Math.PI), named = (part, n) => { let f = null; part.group.traverse((o) => { if (o.name === n) f ||= o; }); if (!f) built.case && console.warn(`apart: no ${n}`); return f; };
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xa4a6aa, metalness: 1, roughness: 0.34, name: 'turned inside' }), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0, roughness: 0.62, name: 'gasket' });
  const F = makeFinishes(M), brass = F.brushed({ color: 0xb49a66, roughness: 0.44, fine: 0.02, relief: 0.025, tone: 0.05 }); brass.name = 'bare brass';

  // ---- the head
  const head = built.case.group, ofCrown = /^crown /, ofGlass = /^crystal(?! (seat|gasket))/;
  const body = copyOf(head, watch, (o) => ofCrown.test(o.name));
  body.add(mesh(lathe([[[IN.bore, D.caseTop], [IN.bore, IN.step]], [[IN.bore, IN.step], [IN.thread, IN.step]], thread(IN.thread, IN.seat, IN.step, -1), [[IN.thread, IN.seat], [IN.foot, IN.seat]], [[IN.foot, IN.seat], [IN.foot, 0]]], { segs: 160 }), steel, 'case bore'));
  const hole = new THREE.CircleGeometry(0.85, 28); hole.rotateY(-Math.PI / 2); hole.translate(IN.bore - 0.03, 0, D.crownZ); body.add(mesh(hole, M.dark, 'hole for the stem'));
  add('case', 'case', 'front', FRONT.case, [{ at: at(), object: body }]);
  const bezel = copyOf(built.bezel.group, watch, (o) => ofGlass.test(o.name) || o.name === 'crystal gasket');
  bezel.add(mesh(lathe([[[IN.lip, D.caseTop], [19.17, D.caseTop]], [[19.17, D.caseTop], [19.25, 6.35]], [[IN.lip, 8.76], [IN.lip, D.caseTop]], [[D.seatR0, 8.76], [IN.lip, 8.76]]], { segs: 200 }), steel, 'bezel, inside'));
  add('bezel', 'case', 'front', FRONT.bezel, [{ at: at(), object: bezel }]);
  add('crystal', 'case', 'front', FRONT.crystal, [{ at: at(), object: copyOf(built.bezel.group, watch, (o) => !ofGlass.test(o.name)) }]);
  const gr = D.ringR1 + 0.03, gx = IN.lip - 0.05;              // its inner upper corner is square: a hair of it shows between the dial's ring and the seat, as on the watch, so it is never hidden
  const ring = group(mesh(lathe([[[gx, 8.4], [gx, 8.65], [gx - 0.1, 8.758]], [[gx - 0.1, 8.758], [gr, 8.758]], [[gr, 8.758], [gr, 8.4]], [[gr, 8.4], [gr + 0.1, 8.3], [gx - 0.1, 8.3], [gx, 8.4]]], { segs: 288 }), M.gasket, 'crystal gasket'));
  add('crystal gasket', 'case', 'front', FRONT['crystal gasket'], [{ at: at(), object: ring }], {}, { inside: true });
  add('crown', 'stem', 'stem', CROWN, [{ at: at(), object: copyOf(head, watch, (o) => !ofCrown.test(o.name)) }], { q: new THREE.Quaternion().setFromUnitVectors(X, V(0, 0, 1)) });
  await pause();

  // ---- the dial, the sloped scale round it and the hands
  const dial = copyOf(built.dial.group, watch, (o) => /^(date ring|dial closure)$/.test(o.name)), z0 = D.dialZ - DIAL.thick, R = 14.48;
  dial.traverse((o) => {      // the face and the print on it get the hole in the middle, their pictures where they were
    if (o.name !== 'dial face' && o.name !== 'dial print') return; const P = o.geometry.getAttribute('position'), U = o.geometry.getAttribute('uv'); let k = 0; for (let i = 0; i < P.count; i++) if (P.getX(i) > P.getX(k)) k = i;
    const r = P.getX(k), half = r / 2 / (U.getX(k) - 0.5), g = flatRing(DIAL.hole, r, P.getZ(k), { segs: 256 }); o.geometry = o.name === 'dial print' ? planarUV(g, half) : g;
  });
  const foot = (s) => { const f = lathe([[[0, z0 - DIAL.long], [DIAL.foot - 0.08, z0 - DIAL.long], [DIAL.foot, z0 - DIAL.long + 0.08], [DIAL.foot, z0]]], { segs: 20 }); f.translate(s * DIAL.at[0], s * DIAL.at[1], 0); return f; };
  dial.add(mesh(merge([lathe([[[R, z0], [R, D.dialZ]]], { segs: 240 }), lathe([[[DIAL.hole, D.dialZ], [DIAL.hole, z0]]], { segs: 48 }), flatRing(DIAL.hole, R, z0, { segs: 240, down: true }), foot(1), foot(-1)]), brass, 'dial underside'));
  add('dial', 'dial', 'front', FRONT.dial, [{ at: at(), object: dial }], {}, { behind: 'back of the dial' });
  const scale = copyOf(built.dial.group, watch, (o) => o.name !== 'date ring');
  scale.add(mesh(lathe([[[D.dialR, D.dialZ + 0.01], [D.ringR1, D.dialZ + 0.01]], [[D.ringR1, D.dialZ + 0.01], [D.ringR1, D.ringZ1]]], { segs: 240 }), brass, 'date scale, underside'));
  add('date scale', 'dial', 'front', FRONT['date scale'], [{ at: at(), object: scale }]);
  const pin = named(built.hands, 'centre pin top');
  for (const hand of [...built.hands.below.children, ...built.hands.group.children]) {
    if (hand.name === 'centre pin') continue;
    const o = group(...hand.children.map((m) => { const c = like(m); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); return c; })); if (hand.name === 'seconds hand') o.add(like(pin));      // its cap comes off with it
    hand.updateMatrix(); add(hand.name, 'dial', 'front', FRONT[hand.name], [{ at: hand.matrix.clone(), object: o, live: hand }], { turn: hand.name === 'seconds hand' ? 180 : 0 });
  }
  await pause();

  // ---- the back: screwed in by its own edge, and closed
  const plate = copyOf(built.back.group, watch), w = IN.thread - 0.05, top = 0.25;
  plate.add(mesh(lathe([[[D.backR, top], [D.backR - 0.03, top]], [[D.backR - 0.03, top], [D.backR - 0.03, -0.02]], [[D.backR - 0.03, -0.02], [w, -0.02]], [[w, -0.02], [w, 0.38]], thread(w, 0.38, 1.33, 1), [[w, 1.33], [IN.wall, 1.33]], [[IN.wall, 1.33], [IN.wall, IN.floor]], [[IN.wall, IN.floor], [0.01, IN.floor]]], { segs: 160 }), steel, 'case back, inner side'));
  add('case back', 'case', 'back', BACK['case back'], [{ at: at(), object: plate }], { q: over });
  const ring2 = group(mesh(seal(w + 0.12, IN.foot - 0.05, 0, 0.33), rubber, 'case back gasket')); ring2.userData.hides = true;
  add('case back gasket', 'case', 'back', BACK['case back gasket'], [{ at: at(), object: ring2 }], {}, { inside: true });
  await pause();

  const STRAP = STRAPS[worn.id]; await strapItems({ add, watch, head, worn, S: solveStrap(STRAP), STRAP, D, pause });

  // ---- the movement. Blasted nickel, gilt wheels and dark winding steel, as photographs of the SW200 family taken apart show them
  const spring = hairspring({ turns: 1, segs: 4 }), coil = spring.material; coil.name = 'hairspring'; spring.geometry.dispose();
  const metal = (color, roughness, name) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, name }), finish = (m, name) => { m.name = name; return m; };
  const frosted = frosting(M.maxAniso || 8), blasted = frosted(0x9d9891, 0.64, 0.15, 'blasted nickel'), edge = metal(0xbfbdb8, 0.27, 'edges'), steelTop = finish(F.brushed({ color: 0xc9cacd, roughness: 0.3 }), 'brushed steel'), turned = finish(F.grain({ color: 0xbfc1c5 }), 'turned steel');
  const gilt = finish(F.grain({ color: 0xf0cd8c, roughness: 0.34 }), 'gilt'), gold = metal(0xe2bd74, 0.2, 'gilt edges'), dark = metal(0x5d5f64, 0.24, 'dark steel'), crown = finish(F.grain({ color: 0x7b7d82, roughness: 0.3 }), 'crown wheel'), drum = finish(F.grain({ color: 0x74767a, roughness: 0.36 }), 'barrel');
  const brown = new THREE.MeshPhysicalMaterial({ color: 0x6b4530, metalness: 0.55, roughness: 0.42, name: 'brown coating' }), copper = metal(0xc98a63, 0.32, 'copper'), black = metal(0x6a6c71, 0.2, 'dark polished screws');
  const head2 = metal(0xdcdee2, 0.3, 'screw heads'), weightTop = finish(F.grain({ color: 0xc9cacc, roughness: 0.32 }), 'oscillating weight'), stone = F.ruby.clone(); stone.name = 'rubies'; stone.color.set(0x8a2458); stone.emissive.set(0x2c0a1c);
  const nickel = [blasted, edge], faces = {
    1: nickel, 13: nickel, 16: nickel, 22: nickel, '24-1': nickel, 25: nickel, 30: nickel, '1-2': [steelTop, edge], 14: [drum, edge], 19: [crown, edge], 20: [gilt, gold], 23: [gilt, gold], 40: [gilt, gold], 43: [gilt, gold], 33: [copper, copper],
    27: [brown, brown], 28: [brown, brown], 2: [dark, dark], 3: [dark, dark], 4: [dark, dark], 5: [steelTop, edge], 6: [steelTop, edge], 7: [steelTop, edge], 8: [steelTop, edge], 15: [steelTop, edge], 17: [steelTop, edge], 42: [steelTop, edge], 44: [steelTop, edge], 45: [steelTop, edge], 34: [steelTop, edge], 47: [blasted, edge],
  };
  const dress = (p, slot, way) => {
    if (slot === 'ruby') return stone;
    if (slot === 'spring') return coil;
    if (slot === 'train') return way === 'teeth' ? gold : way === 'edge' ? edge : turned;      // the -2 calibres' train wheels: grey, only the flanks of their teeth gilt
    if (slot === 'brass') return way === 'edge' ? gold : gilt;
    if (slot === 'screw') return p.n === '105' ? black : way === 'top' ? head2 : edge;
    if (slot !== 'main') return edge;
    const f = faces[p.n] || [turned, edge]; return way === 'edge' ? f[1] : f[0];
  };
  const frame = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, SEAT);      // the calibre's own measures into the watch's
  const weightEdge = metal(0xbfbdb8, 0.27, 'edges of the oscillating weight');
  const WEIGHT = '31-1', BEARING = ['31-2', '106'], turning = new THREE.Group(), weight = group(turning); turning.name = 'rotor weight'; turning.rotation.z = REST;
  for (const [key, g] of Object.entries(solidsOf(PARTS.find((p) => p.n === WEIGHT)).shapes)) turning.add(mesh(g, / edge$/.test(key) ? weightEdge : weightTop, `oscillating weight, ${key.split(' ')[1]}`));
  const wide = boxOf(turning), r = 12.7, upright = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), X), flat = { 4: { q: upright }, 3: { q: upright }, 2: { q: upright } };
  for (const p of PARTS) {
    if (/screw/.test(p.name)) { const s = p.is.find((i) => i.k === 'solid'), l = p.is.filter((i) => i.k === 'lathe').flatMap((i) => i.p.filter((_, k) => k % 2)); flat[p.n] = { over: Math.max(...s.z) >= Math.max(0, ...l) - 1 }; }      // on their heads, as a watchmaker stands them
    else if (p.side === 1) flat[p.n] = { over: true };         // the dial's side up
  }
  const calibre = await itemsOf(PARTS, { frame, dress, own: { [WEIGHT]: { object: weight, own: new THREE.Box3(V(-r, -r, wide.min.z), V(r, r, wide.max.z)), ownFlat: wide } }, flat, pause });
  for (const i of calibre) { if (i.n === '4') i.far = STEM; if (i.n === '3') { i.far = 9.5; i.late = true; } if (i.n === '2') { i.far = 8; i.late = true; } }
  items.push(...calibre); surely(items, SURE);
  const rig = await movementRig({ watch, calibre, frame, seat: SEAT, number: WEIGHT, bearing: BEARING, weight, turning, rest: REST, swing: { pull: 30, drag: 1.6, clear: 138 }, wall: { r: 14.6, h: 5.1 }, edges: 0.5, pause });

  // ---- the order on the table: what works together lies together
  const kits = [['strap, long piece', 'strap, short piece', 'strap loop', 'buckle', 'buckle tongue', 'buckle bar', 'spring bar'], ['case', 'bezel', 'crystal', 'crystal gasket'], ['case back', 'case back gasket'],
    ['dial', 'date scale', 'date hand', 'hour hand', 'minute hand', 'seconds hand'], ['1', '1-1', '1-2'], ['16', '101'], ['31-1', '31-2', '106'], ['25', '30', '105', '104'], ['26', '29', '28', '27'], ['24-1', '23', '24-3', '24-4', '24-2', '24-6', '24-5'],
    ['13', '12', '11', '10', '9'], ['14', '20', '103', '19', '102', '17', '18', '15'], ['22', '21'], ['43', '46', '44', '45', '100'], ['47'], ['42', '35', '33', '34', '32', '107'], ['40', '38', '39', '36', '37', '41'], ['8', '6', '7', '5'], ['crown', '4', '3', '2']];
  const there = new Set(items.map((i) => i.n || i.name));

  // ---- what moves in it: the balance, the train it lets go, and in the movement by itself the rotor, which the reader can hold
  const turn = (n, a) => { const p = api.pieces.find((q) => q.item === api.byName.get(n)); (p.turn ||= new THREE.Quaternion()).setFromAxisAngle(V(0, 0, 1), a); };
  const hidden = []; for (const i of items) for (const p of i.pieces) if (p.object && p.object.userData.hides) hidden.push(p.object);
  const tick = (date, dt, camera, { state }) => {
    const alive = state.way === 'movement' && !state.flight, clock = date.getTime() / 1000 % 3600, swing = frozen || !alive ? 0 : beat(date, 4).swing;
    spring.userData.wind(2.3 * swing); turn('23', 2.3 * swing); turn('21', 0.12 * Math.max(-1, Math.min(1, 6 * swing)));
    const s = alive && !frozen ? Math.floor(clock * 8) / 8 : 0, a = 2 * Math.PI * s / 60;      // eight steps a second, a turn of the second wheel each minute
    turn('12', a); turn('9', -12 * a); turn('11', -a / 10); turn('10', a * 13 / 770);
    rig.tick(dt, camera, { state, frozen });
    for (const o of hidden) o.visible = state.way !== 'exploded' || state.amount > 0.002;      // what the watch does not show while it is together
  };
  const api = rig.give(makeApart({ items, kits: kits.map((k) => k.filter((n) => there.has(n))).filter((k) => k.length), name: 'parts', tick }));
  api.maker = 'Sellita';
  return api;
}
