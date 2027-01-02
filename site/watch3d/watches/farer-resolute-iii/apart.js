// The Farer Resolute III taken apart: what each of its parts is, where it goes and what it is made of, for kit/apart.js. Fetched only when asked for.
//
// The movement's parts come from the calibre's own list (calibres/g101.js); its rotor weight is the watch's own (movement.js), with Farer's print.
// The watch's parts are the meshes the watch is shown with, given the insides nobody sees while it is together. Those insides, the two gaskets, the
// shanks of the four screws and the thickness of the glass are estimates, and their cards say so (SURE below); all else is as the watch's own files have it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, planarUV, merge } from '../../kit/geo.js';
import { makeFinishes, hairspring, beat } from '../../kit/finishes.js';
import { itemsOf, makeApart, keep } from '../../kit/apart.js';
import { V, X, like, parted, copyOf, boxOf, seal, surely, strapItems, movementRig } from '../../kit/apart-watch.js';
import { PARTS } from '../../calibres/g101.js';
import { D } from './dims.js';
import { STRAP, solveStrap } from './band.js';

const SEAT = D.movementH - 0.04;         // the dial's seat of the calibre in the watch: z = SEAT - its own height
const REST = Math.PI;                                          // the rotor hangs toward 6 o'clock

/** Where each goes while the movement is still whole, mm: what is before it, in order, and what is behind it. Each has air to its neighbours (tools/apart-check.mjs). */
const FRONT = { dial: 4, 'hour hand': 8, 'minute hand': 11, 'seconds hand': 14, case: 28.5, 'crystal gasket': 33.5, crystal: 37 };
const BACK = { 'case back gasket': 6, 'case back': 10, 'case back glass': 14.5, 'case back screw': 18.5 };
const STEM = 18.5, CROWN = 25;
const DIAL = { hole: 1.015, foot: 0.375, long: 1.9, at: [11.6, 3.78] };      // mm, radii: from the calibre's casing sheet

const PHOTO = 'Shape from photographs', SURE = { '25-2.1': `${PHOTO}, underside estimated`, dial: `${PHOTO}, back estimated`, case: `${PHOTO}, inside estimated`, 'case back glass': `${PHOTO}, thickness estimated`, 'case back screw': `${PHOTO}, length estimated`, 'crystal gasket': 'Shape estimated', 'case back gasket': 'Shape estimated' };

// ------------------------------------------------------------------------------------------- the whole

/** built, worn: the watch's parts (index.js). watch: its group, in which the parts are laid. pause(): awaited between parts. */
export async function makeParts({ built, worn, M, watch, frozen, pause = async () => {} }) {
  watch.updateWorldMatrix(true, true);
  const items = [], add = (name, kit, along, far, pieces, flat = {}, more = {}) => items.push({ name, kit, along, far, flat, pieces, ...more }), at = () => new THREE.Matrix4();
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const over = new THREE.Quaternion().setFromAxisAngle(X, Math.PI);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xa4a6aa, metalness: 1, roughness: 0.34, name: 'turned inside' }), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0, roughness: 0.62, name: 'gasket' });

  // ---- the head
  const head = built.case.group, inCrown = (o) => /^crown (barrel|cap|A)$/.test(o.name), inGlass = (o) => /^crystal/.test(o.name) && !/seat/.test(o.name);
  const crown = copyOf(head, watch, (o) => !inCrown(o)), crystal = copyOf(head, watch, (o) => !inGlass(o));
  const body = copyOf(head, watch, (o) => inCrown(o) || inGlass(o) || o.name === 'spring bar' || o.name === 'case inside');
  const bore = D.backR - 0.2, lip = D.dialZ - 0.3;             // the case's own inside, where the watch has a dark lining
  body.add(mesh(lathe([[[D.glassInnerR, lip], [bore, lip]], [[bore, lip], [bore, 1.3]], [[bore, 1.3], [bore + 0.25, 1.05]], [[bore + 0.25, 1.05], [bore + 0.25, 0]]], { segs: 160 }), steel, 'case bore'));
  const hole = new THREE.CircleGeometry(0.85, 28); hole.rotateY(-Math.PI / 2); hole.translate(bore - 0.02, 0, D.crownZ); body.add(mesh(hole, M.dark, 'hole for the stem'));
  add('case', 'case', 'front', FRONT.case, [{ at: at(), object: body }]);
  add('crystal', 'case', 'front', FRONT.crystal, [{ at: at(), object: crystal }]);
  const ring = new THREE.Group(); ring.add(mesh(seal(D.glassR - 0.02, D.bezelInnerR + 0.1, D.seatZ + 0.05, D.bezelTop - 0.1), rubber, 'crystal gasket')); ring.userData.hides = true;
  add('crystal gasket', 'case', 'front', FRONT['crystal gasket'], [{ at: at(), object: ring }], {}, { inside: true });
  add('crown', 'stem', 'stem', CROWN, [{ at: at(), object: crown }], { q: new THREE.Quaternion().setFromUnitVectors(X, V(0, 0, 1)) });
  await pause();

  // ---- the dial and the hands
  const dial = copyOf(built.dial.group, watch); if (built.numerals) dial.add(copyOf(built.numerals.group, watch));
  // Its back is dark in the watch, where nobody sees it. Here it is bare brass, as most painted dials have it (an estimate: no picture of the back of a Farer dial was found)
  const F = makeFinishes(M), brass = F.brushed({ color: 0xb49a66, roughness: 0.44, fine: 0.02, relief: 0.025, tone: 0.05 }); brass.name = 'back of the dial';
  // the hole in its middle and its two feet, as the calibre's casing sheet has them: 2.03 and 0.75 across, the feet 1.9 long, at 11.6, 3.78 and opposite
  dial.traverse((o) => {
    if (o.name === 'dial face') o.geometry = planarUV(flatRing(DIAL.hole, D.dialR, 0, { segs: 240 }), D.dialR + 0.15);
    if (o.name !== 'dial underside') return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const z0 = g.boundingBox.min.z, z1 = g.boundingBox.max.z;
    const foot = (s) => { const f = lathe([[[DIAL.foot, z0], [DIAL.foot, z0 - DIAL.long + 0.08], [DIAL.foot - 0.08, z0 - DIAL.long], [0, z0 - DIAL.long]].reverse()], { segs: 20 }); f.translate(s * DIAL.at[0], s * DIAL.at[1], 0); return f; };
    o.material = brass; o.geometry = merge([lathe([[[D.dialR, z0], [D.dialR, z1]]], { segs: 240 }), lathe([[[DIAL.hole, z1], [DIAL.hole, z0]]], { segs: 48 }), flatRing(DIAL.hole, D.dialR, z0, { segs: 240, down: true }), foot(1), foot(-1)]);
  });
  add('dial', 'dial', 'front', FRONT.dial, [{ at: at(), object: dial }], {}, { behind: 'back of the dial' });
  for (const hand of built.hands.group.children) {
    const o = new THREE.Group(); for (const m of hand.children) { const c = like(m); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); o.add(c); }
    hand.updateMatrix(); add(hand.name, 'dial', 'front', FRONT[hand.name], [{ at: hand.matrix.clone(), object: o, live: hand }], { turn: hand.name === 'seconds hand' ? 180 : 0 });
  }
  await pause();

  // ---- the back: given its inner side, a glass with a thickness and screws with shanks
  const rear = built.back.group, named = (n) => rear.children.find((o) => o.name === n), toWatch = new THREE.Matrix4().copy(watch.matrixWorld).invert().multiply(rear.matrixWorld);
  const plate = copyOf(rear, watch, (o) => /crystal|screws$|ledge/.test(o.name));
  {
    const e = named('back plate edge').geometry.getAttribute('position'), p = V(0, 0, 0), rim = new Map(); let top = -Infinity;
    for (let i = 0; i < e.count; i++) top = Math.max(top, p.fromBufferAttribute(e, i).applyMatrix4(toWatch).z);
    for (let i = 0; i < e.count; i++) if (Math.abs(p.fromBufferAttribute(e, i).applyMatrix4(toWatch).z - top) < 1e-3) rim.set(Math.round(Math.atan2(p.y, p.x) * 1e4), [p.x, p.y]);
    const loop = [...rim].sort((a, b) => a[0] - b[0]).map((q) => q[1]), P = [], N = [], U = [], I = [], r0 = bore - 0.1, n = loop.length;
    for (const [x, y] of loop) { const k = r0 / Math.hypot(x, y); P.push(x, y, top, x * k, y * k, top); N.push(0, 0, 1, 0, 0, 1); U.push(x / 20, y / 20, x * k / 20, y * k / 20); }
    for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * ((i + 1) % n); I.push(a, b, b + 1, a, b + 1, a + 1); }
    const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); face.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); face.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); face.setIndex(I);
    const w = D.backGlassR, h = D.ringZ + 0.06;                // the wall round the window, as high as the watch has it
    plate.add(mesh(face, steel, 'back plate, inner side'), mesh(lathe([[[r0, top], [r0, 0.95]], [[r0, 0.95], [w + 0.9, 0.95]], [[w + 0.9, 0.95], [w + 0.9, h - 0.1], [w + 0.8, h]], [[w + 0.8, h], [w - 0.02, h]]], { segs: 160 }), steel, 'back plate, inner side'));
  }
  add('case back', 'case', 'back', BACK['case back'], [{ at: at(), object: plate }], { q: over });
  const glass = copyOf(rear, watch, (o) => o.name !== 'back crystal'), pane = named('back crystal').material, zg = D.backZ + 0.12;
  const gr = D.backGlassR - 0.02, z1 = zg + D.backGlassThick, ground = new THREE.MeshPhysicalMaterial({ color: 0xc9d2d8, metalness: 0, roughness: 0.42, transparent: true, opacity: 0.42, depthWrite: false, name: 'ground edge of the glass' });
  const inner = mesh(lathe([[[gr - 0.16, z1], [0.01, z1]]], { segs: 120 }), pane, 'back crystal, inner face'), rimmed = mesh(lathe([[[gr - 0.16, zg - 0.01], [gr, zg + 0.13]], [[gr, zg + 0.13], [gr, z1 - 0.13]], [[gr, z1 - 0.13], [gr - 0.16, z1]]], { segs: 120 }), ground, 'back crystal, edge');
  for (const o of [inner, rimmed]) { o.castShadow = false; o.userData.hides = true; glass.add(o); }
  add('case back glass', 'case', 'back', BACK['case back glass'], [{ at: at(), object: glass }], { q: over });
  const ring2 = new THREE.Group(); ring2.add(mesh(seal(bore - 0.75, bore - 0.12, 0.3, 0.85), rubber, 'case back gasket')); ring2.userData.hides = true;
  add('case back gasket', 'case', 'back', BACK['case back gasket'], [{ at: at(), object: ring2 }], {}, { inside: true });
  const screws = [...parted(named('back screws'), (x, y) => (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0))].sort((a, b) => a[0] - b[0]).map(([, g]) => {
    g.applyMatrix4(toWatch); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V(0, 0, 0)), foot = g.boundingBox.max.z; g.translate(-c.x, -c.y, 0); g.computeBoundingBox();
    const o = new THREE.Group(), r = 0.5, turns = [[r + 0.45, foot], [r, foot]]; o.add(mesh(g, named('back screws').material, 'back screw'));
    const t = []; for (let z = foot + 0.35; z < foot + 1.9; z += 0.1) t.push([r, z], [r - 0.07, z + 0.05]);      // a fine thread, as rings
    const shank = mesh(lathe([[[r, foot + 0.02], [r, foot + 0.3], ...t, [r - 0.15, foot + 2], [0.01, foot + 2]]], { segs: 28 }), named('back screws').material, 'back screw, shank'); shank.userData.hides = true; o.add(shank);
    void turns; return { at: new THREE.Matrix4().makeTranslation(c.x, c.y, 0), object: o };
  });
  add('case back screw', 'case', 'back', BACK['case back screw'], screws);
  await pause();

  await strapItems({ add, watch, head, worn, S: solveStrap(STRAP), STRAP, D, pause });

  // ---- the movement
  const mv = built.movement, m = mv.mats, spring = hairspring({ turns: 1, segs: 4 }), coil = spring.material; coil.name = 'hairspring'; spring.geometry.dispose();
  const plain = (color, roughness, name) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, name });
  const side = plain(0xb9babd, 0.27, 'edges'), black = new THREE.MeshPhysicalMaterial({ color: 0x303135, metalness: 0.8, roughness: 0.46, name: 'black plate' }), cut = plain(0x77797d, 0.34, 'cut edges of the black plate');
  const drum = F.grain({ color: 0x74767a, roughness: 0.36 }), dark = plain(0x5d5f64, 0.24, 'dark steel'); drum.name = 'barrel';
  const faces = {      // each part's face and its edge, from photographs of the G100 taken apart; no more than one of each finish, so that few pictures are drawn
    1: [m.frostPlate, side], 5: [[m.stripes, m.frostRing, 1.45], side], 19.1: [[m.stripes, m.frostRing, 1.5], side], 6.4: [m.frostFloor, side], 6.6: [m.frostFloor, side], 14.1: [m.frostRing, side], 21.1: [m.frostRing, side],
    24.1: [black, cut], 27.1: [m.frostRing, side], 27.2: [m.grainy, side], 13: [drum, side], 12: [m.gilt, m.gold], 7.3: [m.wheel, side], 22.1: [m.wheel, side], 7.4: [m.gold, m.gold],
    6.1: [m.gilt, m.gold], 6.2: [m.wheel, side], 17.2: [m.wheel, side], 17.3: [m.wheel, side], 7.2: [m.wheel, side], 22.2: [m.wheel, side], 22.3: [m.wheel, side],
    20: [m.gilt, m.gold], '19.2.5': [m.gold, m.gold], '25-2.2': [m.grainy, side], 4: [dark, dark], 3.1: [dark, dark], 3.2: [dark, dark],
  };
  const dress = (p, slot, way) => {
    if (slot === 'ruby') return p.n === '19.2.5' ? m.ruby : m.rubyDeep;
    if (slot === 'spring') return coil;
    if (slot === 'dark') return m.shadow;
    if (slot === 'brass') return way === 'edge' ? m.gold : m.gilt;
    if (slot !== 'main') return slot === 'screw' && way === 'top' ? m.screwHead : side;
    const f = faces[p.n] || [m.grainy, side]; return way === 'edge' ? f[1] : f[0];
  };
  const frame = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, SEAT);      // the calibre's own measures into the watch's
  // the weight, with the ring of its bearing that turns with it
  // Under it, where the plate thickens to the rim, the watch's own slope (an estimate) starts over the edge of the maker's bridge and would graze it: here it starts
  // STEP[1] from the middle instead of STEP[0]. Nobody sees it while the watch is together.
  const STEP = [9.875, 10.125], stepOut = (g) => {
    const c = g.clone(), P = c.getAttribute('position'); let n = 0;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y); if (Math.abs(r - STEP[0]) < 2e-3) { P.setXY(i, x * STEP[1] / r, y * STEP[1] / r); n++; } }
    if (!n && !stepOut.done) built.report.warnings.push('apart: the step under the rotor is not where it was'); else stepOut.done = true; return c;
  };
  const turning = new THREE.Group(), weight = new THREE.Group(), lift = new THREE.Matrix4().makeTranslation(0, 0, SEAT - D.movementH); weight.add(turning); turning.rotation.z = REST; turning.name = 'rotor weight';
  for (const o of mv.moving.rotor.children) {
    const as = { 'rotor': m.sunray, 'rotor-rim': m.sunrayRim, 'rotor-patches': m.frostPatch, 'rotor bearing': m.grainy }[o.name], put = (c) => { c.applyMatrix4(lift); turning.add(c); };
    if (as) { put(like(o, o.geometry, as)); continue; }
    // what is left is its edges, polished, and its underside, which nobody sees in the watch: brushed here (an estimate), or the whole of it would mirror one lamp and burn white
    const g = stepOut(o.geometry), P = g.getAttribute('position'), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = g.index ? g.index.count : P.count, lists = [[], []];
    for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k)); [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, t[k])); b.sub(a); c.sub(a); b.cross(c).normalize(); lists[b.z < -0.9 ? 1 : 0].push(...t); }
    lists.forEach((list, k) => { if (list.length) put(like(o, keep(g, list), k ? m.grainy : m.polished)); });
  }
  const wide = boxOf(turning), R = D.movementR - 0.1;
  const upright = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), X), flat = { 4: { q: upright }, 3.1: { q: upright }, 3.2: { q: upright } };
  for (const p of PARTS) {
    if (/screw/.test(p.name)) { const s = p.is.find((i) => i.k === 'solid') || p.is[0], l = p.is.filter((i) => i.k === 'lathe').flatMap((i) => i.p.filter((_, k) => k % 2)); flat[p.n] = { over: Math.max(...s.z) >= Math.max(0, ...l) - 1 }; }      // on their heads, as a watchmaker stands them
    else if (p.side === 1) flat[p.n] = { over: true };         // the dial's side up
  }
  const calibre = await itemsOf(PARTS, { frame, dress, own: { '25-2.1': { object: weight, own: new THREE.Box3(V(-R, -R, wide.min.z), V(R, R, wide.max.z)), ownFlat: wide } }, flat, pause });
  for (const i of calibre) {
    if (i.n === '4') i.far = STEM; if (i.n === '3.2') { i.far = 9.5; i.late = true; } if (i.n === '3.1') { i.far = 8; i.late = true; }
  }
  items.push(...calibre); surely(items, SURE);

  const rig = await movementRig({ watch, calibre, frame, seat: SEAT, number: '25-2.1', bearing: ['25-2.2', '26'], weight, turning, rest: REST, swing: { pull: 30, drag: 1.6, clear: 27 }, wall: { r: 14.6, h: D.movementH + 0.05 }, side: 'rotor-polished', pause });

  // ---- the order on the table: the maker's kits, each with what belongs to it
  const kits = [['strap, long piece', 'strap, short piece', 'strap loop', 'buckle', 'buckle tongue', 'buckle bar', 'spring bar'], ['case', 'crystal', 'crystal gasket'], ['case back', 'case back glass', 'case back gasket', 'case back screw'],
    ['dial', 'hour hand', 'minute hand', 'seconds hand'], ['1'], ['5', '18'], ['25-2.1', '25-2.2', '26'], ['19.1', '20', '19.2.5', '19.2.4', '19.2.3', '19.2.2', '19.2.1'], ['14.1', '14.2', '7.1', '8', '9', '10'], ['13', '12', '16.1', '16.2', '16.3', '11'],
    ['6.4', '6.6', '6.3', '6.5', '6.1', '6.2', '6.7'], ['21.1', '21.2', '15.1', '15.2'], ['17.2', '17.1', '17.3', '17.4'], ['24.1', '24.2', '7.3', '7.2', '7.4', '22.1', '22.3', '22.2'], ['2.2', '2.4', '2.1', '2.3', '2.5'], ['crown', '4', '3.2', '3.1'], ['27.1', '27.2', '27.3']];
  const there = new Set(items.map((i) => i.n || i.name));

  // ---- what moves in it: the balance, the train it lets go, and in the movement by itself the rotor, which the reader can hold
  const find = (n) => api.byName.get(n), pieceOf = (n) => api.pieces.find((p) => p.item === find(n));
  const turn = (n, a) => { const p = pieceOf(n); (p.turn ||= new THREE.Quaternion()).setFromAxisAngle(V(0, 0, 1), a); };
  const gaskets = []; for (const i of items) for (const p of i.pieces) if (p.object) p.object.traverse((o) => { if (o.userData.hides) gaskets.push(o); });
  const tick = (date, dt, camera, { state }) => {
    const alive = state.way === 'movement' && !state.flight, clock = date.getTime() / 1000 % 3600, swing = frozen || !alive ? 0 : beat(date, 4).swing;
    spring.userData.wind(2.3 * swing); turn('20', 2.3 * swing); turn('15.2', 0.12 * Math.max(-1, Math.min(1, 6 * swing)));
    const s = alive && !frozen ? Math.floor(clock * 8) / 8 : 0, w = 2 * Math.PI * s / 60;      // eight steps a second, a turn of the second wheel each minute
    turn('7.1', w); turn('15.1', -12 * w); turn('8', -w / 10); turn('17.1', w / 60);
    rig.tick(dt, camera, { state, frozen });
    for (const o of gaskets) o.visible = state.way !== 'exploded' || state.amount > 0.002;      // what the watch does not show while it is together
  };
  const api = rig.give(makeApart({ items, kits: kits.map((k) => k.filter((n) => there.has(n))).filter((k) => k.length), name: 'parts', tick }));
  api.maker = 'La Joux-Perret';
  return api;
}
