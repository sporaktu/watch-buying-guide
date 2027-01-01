// The Farer Resolute III taken apart: what each of its parts is, where it goes and what it is made of, for kit/apart.js. Fetched only when asked for.
//
// The movement's parts come from the calibre's own list (calibres/g101.js); its rotor weight is the watch's own (movement.js), with Farer's print.
// The watch's parts are the meshes the watch is shown with, given the insides nobody sees while it is together. Those insides, the two gaskets, the
// shanks of the four screws and the thickness of the glass are estimates (`estimate` below); all else is as the watch's own files have it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, planarUV, merge } from '../../kit/geo.js';
import { makeFinishes, hairspring, rotorSwing, beat } from '../../kit/finishes.js';
import { movementShade } from '../../kit/movement-shade.js';
import { itemsOf, makeApart, keep, batched, stepsOf } from '../../kit/apart.js';
import { PARTS } from '../../calibres/g101.js';
import { D } from './dims.js';
import { STRAP, solveStrap } from './band.js';

const SEAT = D.movementH - 0.04;         // the dial's seat of the calibre in the watch: z = SEAT - its own height
const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), none = new THREE.Quaternion();
const REST = Math.PI;                                          // the rotor hangs toward 6 o'clock
const OUT = 16.5, ON = 62;                                     // mm: how far to the side the strap goes, and how much farther while the movement comes apart

/** Where each goes while the movement is still whole, mm: what is before it, in order, and what is behind it. Each has air to its neighbours (tools/apart-check.mjs). */
const FRONT = { dial: 4, 'hour hand': 8, 'minute hand': 11, 'seconds hand': 14, case: 28.5, 'crystal gasket': 33.5, crystal: 37 };
const BACK = { 'case back gasket': 6, 'case back': 10, 'case back glass': 14.5, 'case back screw': 18.5 };
const STEM = 18.5, CROWN = 25;
const DIAL = { hole: 1.015, foot: 0.375, long: 1.9, at: [11.6, 3.78] };      // mm, radii: from the calibre's casing sheet

export const estimate = ['rotor weight, its underside', 'dial', 'crystal gasket', 'case back gasket', 'case back screw', 'case back glass', 'case'];

/** The parts of a mesh's shape, sorted by where the middle of each triangle is: of(x, y, z) -> key. */
function parted(mesh, of) {
  const g = mesh.geometry, P = g.getAttribute('position'), n = g.index ? g.index.count : P.count, lists = new Map(), v = V(0, 0, 0), c = V(0, 0, 0);
  for (let i = 0; i < n; i += 3) {
    c.set(0, 0, 0); const t = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k));
    for (const k of t) c.add(v.fromBufferAttribute(P, k)); c.divideScalar(3); const key = of(c.x, c.y, c.z); if (!lists.has(key)) lists.set(key, []); lists.get(key).push(...t);
  }
  return new Map([...lists].map(([key, list]) => [key, keep(g, list)]));
}
const like = (mesh, geometry = mesh.geometry, material = mesh.material) => { const o = new THREE.Mesh(geometry, material); o.name = mesh.name; o.castShadow = mesh.castShadow; o.receiveShadow = mesh.receiveShadow; o.renderOrder = mesh.renderOrder; o.userData = { ...mesh.userData }; return o; };
/** A copy of an object as it stands in the watch, without the meshes for which drop(mesh) is true. */
function copyOf(from, watch, drop = () => false) {
  const out = new THREE.Group(), back = new THREE.Matrix4().copy(watch.matrixWorld).invert(); from.updateWorldMatrix(true, true);
  from.traverse((o) => { if (!o.isMesh || drop(o)) return; const c = like(o); c.applyMatrix4(back.clone().multiply(o.matrixWorld)); out.add(c); });
  return out;
}
const boxOf = (g) => { const b = new THREE.Box3(), one = new THREE.Box3(); g.updateWorldMatrix(true, true); g.traverse((o) => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return b; };

// ------------------------------------------------------------------------------------------- the strap, laid straight

/** The strap's two pieces along their own middle lines. Straight, a piece hangs from its spring bar away from the wearer's side, its outside outward. */
function straightener() {
  const S = solveStrap(STRAP), lines = {};
  for (const [name, at, length] of [['short', (s) => S.loop(s), S.short.u1], ['long', (s) => S.long.centre(s), S.long.s1]]) {
    const n = Math.round(length * 4), L = []; for (let i = 0; i <= n; i++) { const s = length * i / n, p = at(s); L.push([s, p.y, p.z, p.ty, p.tz, p.ny, p.nz]); }
    lines[name] = { L, side: name === 'short' ? 1 : -1 };
  }
  /** The nearest place of the line: [place, distance squared]. */
  const near = (L, y, z) => {
    const d = (i) => (L[i][1] - y) ** 2 + (L[i][2] - z) ** 2; let b = 0, bd = Infinity;
    for (let i = 0; i < L.length; i += 8) { const e = d(i); if (e < bd) { bd = e; b = i; } }
    for (let i = Math.max(0, b - 8); i <= Math.min(L.length - 1, b + 8); i++) { const e = d(i); if (e < bd) { bd = e; b = i; } }
    return [b, bd];
  };
  const straight = (name, y, z) => { const { L, side } = lines[name], p = L[near(L, y, z)[0]], dy = y - p[1], dz = z - p[2]; return [side * (D.barY + dy * p[5] + dz * p[6]), D.barZ - (p[0] + dy * p[3] + dz * p[4]), p]; };
  return {
    S,
    /** Which piece a point near the head belongs to, and for a keeper which one. */
    keeperOf: (y, z) => { const { L } = lines.short; return L[near(L, y, z)[0]][0] > S.buckle.uP - (STRAP.keeperFixed + STRAP.keeperLoose) / 2 ? 'sewn' : 'loose'; },
    /** Gives a shape its straight form beside the bent one (a morph target), and returns that form's box. */
    bend(g, name) {
      const P = g.getAttribute('position'), N = g.getAttribute('normal'), p = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3), { side } = lines[name], box = new THREE.Box3(), v = V(0, 0, 0);
      for (let i = 0; i < P.count; i++) {
        const [y, z, l] = straight(name, P.getY(i), P.getZ(i)), ny = N.getY(i), nz = N.getZ(i);
        p.set([P.getX(i), y, z], 3 * i); n.set([N.getX(i), side * (ny * l[5] + nz * l[6]), -(ny * l[3] + nz * l[4])], 3 * i); box.expandByPoint(v.fromArray(p, 3 * i));
      }
      g.morphAttributes.position = [new THREE.BufferAttribute(p, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(n, 3)];
      return box;
    },
    /** What takes a stiff thing at u of the short piece from where it is worn to where the straight piece has it. */
    stiff(u) {
      const p = S.loop(u), q = new THREE.Quaternion().setFromAxisAngle(X, Math.atan2(-1, 0) - Math.atan2(p.tz, p.ty)), from = V(0, p.y, p.z).applyQuaternion(q);
      return { q, p: V(0, D.barY, D.barZ - u).sub(from) };
    },
  };
}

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
  const seal = (r0, r1, z0, z1) => lathe([[[r1, z0 + 0.1], [r1, z1 - 0.1], [r1 - 0.1, z1], [r0 + 0.1, z1], [r0, z1 - 0.1], [r0, z0 + 0.1], [r0 + 0.1, z0], [r1 - 0.1, z0], [r1, z0 + 0.1]]], { segs: 144 });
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

  // ---- the strap
  const T = straightener(), byPiece = { short: new THREE.Group(), long: new THREE.Group(), loose: new THREE.Group(), bar12: new THREE.Group(), bar6: new THREE.Group() }, flatBox = { short: new THREE.Box3(), long: new THREE.Box3() };
  const bent = { short: [], long: [] }, toPiece = (piece, m, g) => { flatBox[piece].union(T.bend(g, piece)); const o = like(m, g); o.frustumCulled = false; o.updateMorphTargets(); bent[piece].push(o); byPiece[piece].add(o); };
  const strapParts = worn.parts.strap ? worn.parts.strap.group.children : [];
  for (const m of strapParts) {
    const own = (g) => { const c = g.clone(); c.morphAttributes = {}; return c; };
    if (/^(short|long) piece/.test(m.name)) toPiece(m.name.startsWith('short') ? 'short' : 'long', m, own(m.geometry));
    else if (/^keepers/.test(m.name)) { for (const [k, g] of parted(m, (x, y, z) => T.keeperOf(y, z))) if (k === 'sewn') toPiece('short', m, g); else byPiece.loose.add(like(m, g)); }
    else if (/^(spring bars|quick-release knobs)/.test(m.name)) { for (const [k, g] of parted(m, (x, y) => (y > 0 ? 'bar12' : 'bar6'))) byPiece[k].add(like(m, g)); }
    else for (const [k, g] of parted(m, (x, y) => (y > 0 ? 'short' : 'long'))) toPiece(k, m, g);
    await pause();
  }
  for (const o of head.children) if (o.name === 'spring bar') byPiece[o.position.y > 0 ? 'bar12' : 'bar6'].add(...copyOf(o, watch).children);
  const laid = (side) => new THREE.Quaternion().setFromAxisAngle(X, side * Math.PI / 2);   // outside up, and up and down the table
  for (const [piece, side, name] of [['long', -1, 'strap, long piece'], ['short', 1, 'strap, short piece']]) {
    if (!bent[piece].length) continue;
    add(name, 'strap', 'still', 0, [{ at: at(), object: byPiece[piece], own: boxOf(byPiece[piece]), ownFlat: flatBox[piece], away: { p: V(0, side * OUT, 0), q: none.clone(), on: V(0, side * ON, 0) }, bend: (k) => { for (const o of bent[piece]) o.morphTargetInfluences[0] = k; } }], { q: laid(side) });
  }
  // the buckle's parts go on down from the short piece's end, each clear of the one above it
  let down = flatBox.short.isEmpty() ? D.barZ - STRAP.lenShort : flatBox.short.min.z;
  const buckle = worn.parts.buckle ? worn.parts.buckle.group : null, off = (o, u, name) => {
    const s = T.stiff(u), b = boxOf(o).applyMatrix4(new THREE.Matrix4().compose(s.p, s.q, V(1, 1, 1))), z = down - 3 - b.max.z; down -= 3 + b.max.z - b.min.z;
    add(name, 'strap', 'still', 0, [{ at: at(), object: o, away: { p: s.p.clone().add(V(0, OUT, z)), q: s.q, on: V(0, ON, 0) } }], { q: laid(1).multiply(s.q) });
  };
  if (byPiece.loose.children.length) off(byPiece.loose, T.S.keepers[1].u, 'strap loop');
  if (buckle) for (const [name, of] of [['buckle bar', /bar$/], ['buckle tongue', /tang$/], ['buckle', /frame$|logo$/]]) off(copyOf(buckle, watch, (o) => !of.test(o.name)), T.S.buckle.uP, name);
  const bars = ['bar12', 'bar6'].filter((k) => byPiece[k].children.length).map((k) => { const side = k === 'bar12' ? 1 : -1; return { at: at(), object: byPiece[k], away: { p: V(0, side * 7, 0), q: none.clone(), on: V(0, side * ON, 0) } }; });
  if (bars.length) add('spring bar', 'strap', 'still', 0, bars);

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
  items.push(...calibre);

  // ---- its shade, for both sides of it: as the watch has it while the movement is together, gone when its parts are
  const stand = new THREE.Object3D(), front = new THREE.Object3D(); stand.matrixAutoUpdate = front.matrixAutoUpdate = false; stand.matrix.copy(frame); front.matrix.makeTranslation(0, 0, SEAT);
  const rig = new THREE.Group(); rig.name = 'frames'; rig.add(stand, front); watch.add(rig); rig.updateWorldMatrix(true, true);
  const standIns = (way) => calibre.flatMap((i) => i.pieces.flatMap((p) => (p.solids || []).filter(([g]) => g.userData.way === undefined || g.userData.way !== way).map(([geometry]) => ({ isMesh: true, geometry, matrixWorld: new THREE.Matrix4().multiplyMatrices(watch.matrixWorld, p.at), n: i.n }))));
  weight.applyMatrix4(calibre.find((i) => i.n === '25-2.1').pieces[0].at); rig.add(weight); weight.updateWorldMatrix(true, true);      // where it is in the watch, for its shade
  const list = standIns(), ringR = 14.6, bareOnes = list.filter((o) => o.n === '25-2.2' || o.n === '26'); await pause();
  const behind = movementShade({ frame: stand, still: list, rotor: turning, bare: bareOnes, wall: { r: ringR, h: D.movementH + 0.05 }, floor: -2 }); await pause();
  const before = movementShade({ frame: front, still: list, wall: { r: ringR, h: 2 }, floor: -3.2 }); await pause();
  rig.remove(weight); weight.position.set(0, 0, 0); weight.quaternion.identity(); weight.scale.set(1, 1, 1);
  const uniformsOf = (shade) => { const s = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <aomap_fragment>' }, t = new THREE.MeshStandardMaterial(); shade.on(t).onBeforeCompile(s); t.dispose(); return s.uniforms; };
  const sides = [uniformsOf(before), uniformsOf(behind)], now = { uPartsShade: { value: 1 } }, open = new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 1, 1); open.needsUpdate = true;
  for (const k of ['uMvStill', 'uMvRotor', 'uMvFrame', 'uMvTurn', 'uMvAxis', 'uMvLamp', 'uMvSize', 'uMvTop']) now[k] = { value: sides[1][k].value };
  sides[0].uMvRotor = { value: open };
  const more = (s) => { Object.assign(s.uniforms, now); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPartsShade;').replace('reflectedLight.indirectSpecular *= mvAir;', 'mvAir = mix( 1.0, mvAir, uPartsShade ); mvLit = mix( 1.0, mvLit, uPartsShade );\n        reflectedLight.indirectSpecular *= mvAir;'); };
  const shaded = new Map(), shade = (mat, as = '') => { const key = `${mat.uuid}${as}`; if (!shaded.has(key)) { const c = behind.on(mat, { as }); shaded.set(key, batched(c, more)); } return shaded.get(key); };
  for (const s of new Set(calibre.flatMap((i) => i.pieces.flatMap((p) => p.solids || [])))) s[1] = shade(s[1]);      // each once: the pieces of a part share theirs
  for (const o of turning.children) o.material = shade(o.material, o.name === 'rotor-polished' ? 'side' : '');

  // ---- the order on the table: the maker's kits, each with what belongs to it
  const kits = [['strap, long piece', 'strap, short piece', 'strap loop', 'buckle', 'buckle tongue', 'buckle bar', 'spring bar'], ['case', 'crystal', 'crystal gasket'], ['case back', 'case back glass', 'case back gasket', 'case back screw'],
    ['dial', 'hour hand', 'minute hand', 'seconds hand'], ['1'], ['5', '18'], ['25-2.1', '25-2.2', '26'], ['19.1', '20', '19.2.5', '19.2.4', '19.2.3', '19.2.2', '19.2.1'], ['14.1', '14.2', '7.1', '8', '9', '10'], ['13', '12', '16.1', '16.2', '16.3', '11'],
    ['6.4', '6.6', '6.3', '6.5', '6.1', '6.2', '6.7'], ['21.1', '21.2', '15.1', '15.2'], ['17.2', '17.1', '17.3', '17.4'], ['24.1', '24.2', '7.3', '7.2', '7.4', '22.1', '22.3', '22.2'], ['2.2', '2.4', '2.1', '2.3', '2.5'], ['crown', '4', '3.2', '3.1'], ['27.1', '27.2', '27.3']];
  const there = new Set(items.map((i) => i.n || i.name));

  // ---- what moves in it: the balance, the train it lets go, and in the movement by itself the rotor, which the reader can hold
  let hang = null, grip = null; const find = (n) => api.byName.get(n), pieceOf = (n) => api.pieces.find((p) => p.item === find(n));
  const turn = (n, a) => { const p = pieceOf(n); (p.turn ||= new THREE.Quaternion()).setFromAxisAngle(V(0, 0, 1), a); };
  const gaskets = []; for (const i of items) for (const p of i.pieces) if (p.object) p.object.traverse((o) => { if (o.userData.hides) gaskets.push(o); });
  const tick = (date, dt, camera, { state }) => {
    const alive = state.way === 'movement' && !state.flight, clock = date.getTime() / 1000 % 3600, swing = frozen || !alive ? 0 : beat(date, 4).swing;
    spring.userData.wind(2.3 * swing); turn('20', 2.3 * swing); turn('15.2', 0.12 * Math.max(-1, Math.min(1, 6 * swing)));
    const s = alive && !frozen ? Math.floor(clock * 8) / 8 : 0, w = 2 * Math.PI * s / 60;      // eight steps a second, a turn of the second wheel each minute
    turn('7.1', w); turn('15.1', -12 * w); turn('8', -w / 10); turn('17.1', w / 60);
    if (hang) { turning.rotation.z = hang.step(dt, camera, pieceOf('25-2.1').node, frozen); turning.visible = grip.visible; }
    for (const o of gaskets) o.visible = state.way !== 'exploded' || state.amount > 0.002;      // what the watch does not show while it is together
    behind.update(); before.update();
    const z = camera ? V(0, 0, 0).copy(camera.position).applyMatrix4(new THREE.Matrix4().copy(stand.matrixWorld).invert()).normalize().z : 1, from = sides[z > 0 ? 1 : 0];
    for (const k of Object.keys(now)) if (from[k]) { const v = from[k].value; if (v && v.isMatrix4) now[k].value = v; else now[k].value = v; }
    now.uPartsShade.value = state.way === 'table' ? 0 : state.way === 'exploded' ? Math.max(0, 1 - stepsOf(state.amount)[1] / 0.12) : Math.min(1, Math.max(0, (Math.abs(z) - 0.02) / 0.14));
  };
  const api = makeApart({ items, kits: kits.map((k) => k.filter((n) => there.has(n))).filter((k) => k.length), name: 'parts', tick });
  const bearing = ['25-2.2', '26'].map((n) => ({ set visible(on) { for (const p of api.pieces) if (p.item === find(n)) p.off = !on; } }));
  const set = api.setWay, drop = api.dispose;
  api.setWay = (way, atOnce) => {
    set(way, atOnce);
    if (way === 'movement' && !hang) { grip = new THREE.Group(); grip.name = 'rotor'; weight.add(grip); grip.add(turning); hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 30, drag: 1.6, rotor: grip, clear: 27, bare: bearing }); }
    if (way !== 'movement' && hang) { for (const b of bearing) b.visible = true; weight.add(turning); grip.removeFromParent(); hang = grip = null; turning.visible = true; turning.rotation.z = REST; }
  };
  api.dispose = () => { drop(); behind.dispose(); before.dispose(); open.dispose(); rig.removeFromParent(); };
  api.maker = 'La Joux-Perret';
  return api;
}
