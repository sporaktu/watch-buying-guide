// A Datejust with the calibre 3235 taken apart: what each of its parts is, where it goes and what it is made of, for kit/apart.js. Shared by the sizes, as the
// rest of this folder is, and fetched only when asked for.
//
// The movement's parts come from the calibre's own list (calibres/3235.js). The watch's are the meshes the watch is shown with, given the insides nobody sees
// while it is together; those insides are estimates, and their cards say so (SURE below). While nothing has left its place yet the watch itself is shown, not its
// parts (`stand`): its links have their joints filled there, and its date lens draws the dial under it a second time.
//
// Each link of the bracelet is one piece, made again in its own frame by the same code that makes the bracelet (bracelet.js, jubilee.js, clasp.js: apart()).
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, merge } from '../../kit/geo.js';
import { makeFinishes, hairspring, beat } from '../../kit/finishes.js';
import { solidsOf } from '../../kit/solids.js';
import { itemsOf, makeApart } from '../../kit/apart.js';
import { V, X, like, copyOf, boxOf, seal, surely, movementRig } from '../../kit/apart-watch.js';
import { PARTS } from '../../calibres/3235.js';
import { LOOK } from './look-3235.js';

/** Where each goes while the movement is still whole, mm: what is before it, in order, and what is behind it. Each has air to its neighbours (tools/apart-check.mjs). */
const FRONT = { dial: 4.5, 'hour hand': 7.5, 'minute hand': 10.2, 'seconds hand': 13, case: 26, 'crystal gasket': 30, crystal: 33, bezel: 40 };
const BACK = { 'case back gasket': 5, 'case back': 9 };
const STEM = 18.5, TUBE = 21, CROWN = 27;
const OUT = 16.5, ON = 62, AIR = 2.4;              // mm: how far to the side the bracelet goes, how much farther while the movement comes apart, and between its links
const DIAL = { hole: 1.0, thick: 0.4 }, IN = { bore: 15.55, step: 1.5, thread: 15.6, wall: 14.9 };      // mm, radii: the insides of case and back

const INSIDE = 'Shape from photographs, inside estimated', SURE = { dial: 'Shape from photographs, back estimated', case: INSIDE, bezel: INSIDE, 'case back': INSIDE, 'crystal gasket': 'Shape estimated', 'case back gasket': 'Shape estimated', 'spring bar': 'Shape estimated' };

/** A fine thread as rings, for a wall at radius r between two heights; way: 1 for a wall that looks outward. */
const thread = (r, z0, z1, way) => { const p = []; for (let z = z0; z < z1 - 0.05; z += 0.14) p.push([r, z], [r - way * 0.07, z + 0.07]); p.push([r, z1]); return way > 0 ? p : p.reverse(); };

/** built: case, back, crystal. worn: { face, ring, band }, the units of the version worn. watch: the group the parts are laid in. stand(on): shows the watch itself. pause(): awaited between parts. */
export async function makeParts({ size, built, worn, model, M, F, watch, stand, frozen, pause = async () => {} }) {
  const { D } = size; watch.updateWorldMatrix(true, true);
  const items = [], at = () => new THREE.Matrix4(), add = (name, kit, along, far, pieces, flat = {}, more = {}) => items.push({ name, kit, along, far, flat, pieces, ...more });
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; }, group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
  const over = new THREE.Quaternion().setFromAxisAngle(X, Math.PI), metal = (color, roughness, name) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, name });
  const steel = metal(0xa4a6aa, 0.34, 'turned inside'), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0, roughness: 0.62, name: 'gasket' });
  const { dial, hands, lens } = worn.face.parts, { bezel, crown } = worn.ring.parts, { bracelet, clasp } = worn.band.parts;
  /** A copy without the pictures the date lens shows, each in what it wears where no lens is over it. */
  const bare = (from, drop = () => false) => { const g = copyOf(from, watch, (o) => / magnified$/.test(o.name) || drop(o)), of = new Map(); from.traverse((o) => { if (o.isMesh && o.userData.plain) of.set(o.name, o.userData.plain); }); g.traverse((o) => { if (of.has(o.name)) o.material = of.get(o.name); }); return g; };

  // ---- the head. The engraved ring round the dial is the inside of the case itself
  const ofCase = /^(rehaut|ledge)/, body = copyOf(built.case.group, watch);
  body.add(...bare(dial.group, (o) => !ofCase.test(o.name)).children);
  body.add(mesh(lathe([[[IN.bore, D.dialZ], [IN.bore, IN.step]], [[IN.bore, IN.step], [IN.thread, IN.step]], thread(IN.thread, 0.1, IN.step, -1), [[IN.thread, 0.1], [D.backR, 0.1]], [[D.backR, 0.1], [D.backR, 0]]], { segs: 160 }), steel, 'case bore'));
  const hole = new THREE.CircleGeometry(0.85, 28); hole.rotateY(-Math.PI / 2); hole.translate(IN.bore - 0.03, 0, D.crownZ); body.add(mesh(hole, M.dark, 'hole for the stem'));
  add('case', 'case', 'front', FRONT.case, [{ at: at(), object: body }]);
  const ring = copyOf(bezel.group, watch), foot = D.bezelZ0 + 0.02;
  ring.add(mesh(lathe([[[D.bezelInnerR, D.bezelTop - 0.3], [D.bezelInnerR, 6.9]], [[D.bezelInnerR, 6.9], [17.1, 6.9]], [[17.1, 6.9], [17.1, foot]], [[17.1, foot], [D.bezelR - 0.05, foot]]], { segs: 200 }), steel, 'bezel, inside'));
  add('bezel', 'case', 'front', FRONT.bezel, [{ at: at(), object: ring }]);
  add('crystal', 'case', 'front', FRONT.crystal, [{ at: at(), object: group(...copyOf(built.crystal.group, watch, (o) => o.name === 'gasket').children, ...(lens ? copyOf(lens.group, watch).children : [])) }]);
  const nylon = group(mesh(seal(D.glassR + 0.02, D.glassR + 0.5, 6.95, D.bezelTop - 0.35), M.gasket, 'crystal gasket'));
  add('crystal gasket', 'case', 'front', FRONT['crystal gasket'], [{ at: at(), object: nylon }], {}, { inside: true });
  const upright = new THREE.Quaternion().setFromUnitVectors(X, V(0, 0, 1));
  add('crown', 'stem', 'stem', CROWN, [{ at: at(), object: copyOf(crown.group, watch, (o) => o.name === 'crown tube') }], { q: upright });
  const pipe = lathe([[[1.05, 15.6], [1.35, 15.6], [1.35, 18.9]], [[1.35, 18.9], [2.3, 18.9], [2.3, 19.2]], [[2.3, 19.2], [1.75, 19.2]], thread(1.75, 19.2, 21.4, 1), [[1.75, 21.4], [1.05, 21.4]], [[1.05, 21.4], [1.05, 15.6]]], { segs: 72 }); pipe.rotateY(Math.PI / 2); pipe.translate(0, 0, D.crownZ);
  add('crown tube', 'stem', 'stem', TUBE, [{ at: at(), object: group(mesh(pipe, steel, 'crown tube')) }], { q: upright });
  await pause();

  // ---- the dial and the hands
  const face = bare(dial.group, (o) => ofCase.test(o.name) || o.name === 'date disc'), { plate, window, writeDate, ground } = dial.apart(DIAL.hole), R = 15.1, low = D.dialZ - DIAL.thick, brass = makeFinishes(M).brushed({ color: 0xb49a66, roughness: 0.44, fine: 0.02, relief: 0.025, tone: 0.05 }); brass.name = 'bare brass';
  face.traverse((o) => { if (o.name === 'dial plate') o.geometry = plate; });
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, 2 * Math.PI, false); for (const l of [window, Array.from({ length: 48 }, (_, i) => [DIAL.hole * Math.cos(i * Math.PI / 24), DIAL.hole * Math.sin(i * Math.PI / 24)])]) shape.holes.push(new THREE.Path(l.map(([x, y]) => new THREE.Vector2(x, y))));
  const under = new THREE.ShapeGeometry(shape, 120); { const I = under.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; under.getAttribute('normal').array.fill(0); for (let i = 2; i < under.getAttribute('normal').array.length; i += 3) under.getAttribute('normal').array[i] = -1; under.translate(0, 0, low); }
  const post = ([x, y]) => { const f = lathe([[[0, low - 1.8], [0.3, low - 1.8], [0.36, low - 1.72], [0.36, low]]], { segs: 20 }); f.translate(x, y, 0); return f; };
  face.add(mesh(merge([under, lathe([[[R, low], [R, D.dialZ]]], { segs: 220 }), lathe([[[DIAL.hole, D.dialZ], [DIAL.hole, low]]], { segs: 48 }), ...LOOK.dialFeet.map(post)]), brass, 'dial underside'));
  add('dial', 'dial', 'front', FRONT.dial, [{ at: at(), object: face }], {}, { behind: 'back of the dial' });
  const plain = (from) => { const g = new THREE.Group(); from.traverse((o) => { if (!o.isMesh || / magnified$/.test(o.name)) return; const c = like(o, o.geometry, o.userData.plain || o.material); o.updateMatrix(); c.applyMatrix4(o.matrix); g.add(c); }); return g; };
  const [hour, minute, seconds, cap] = ['hour', 'minute', 'seconds', 'cap'].map((n) => hands.group.getObjectByName(n));
  for (const [hand, name] of [[hour, 'hour hand'], [minute, 'minute hand'], [seconds, 'seconds hand']]) {
    const o = plain(hand); if (hand === seconds) o.add(...plain(cap).children);      // its cap comes off with it
    hand.updateMatrix(); add(name, 'dial', 'front', FRONT[name], [{ at: hand.matrix.clone(), object: o, live: hand }], { turn: 0 });
  }
  await pause();

  // ---- the back: screwed in, and closed
  const lid = copyOf(built.back.group, watch, (o) => o.name === 'dark drum behind the dial'), w = IN.thread - 0.05;
  lid.add(mesh(lathe([[[D.backRingR, 0], [w, 0]], thread(w, 0, 1.4, 1), [[w, 1.4], [IN.wall, 1.4]], [[IN.wall, 1.4], [IN.wall, D.backZ + 0.9]], [[IN.wall, D.backZ + 0.9], [0.01, D.backZ + 0.9]]], { segs: 160 }), steel, 'case back, inner side'));
  add('case back', 'case', 'back', BACK['case back'], [{ at: at(), object: lid }], { q: over });
  const oring = group(mesh(seal(w + 0.02, w + 0.62, 0.02, 0.6), rubber, 'case back gasket')); add('case back gasket', 'case', 'back', BACK['case back gasket'], [{ at: at(), object: oring }], {}, { inside: true });
  await pause();

  // ---- the bracelet: each half hangs straight down beside the watch, its links a little apart, with the clasp's pieces under the shorter one
  const links = bracelet.apart(), halves = [0, 1].map((h) => links.filter((l) => l.half === h)), placeOf = (m) => V(0, 0, 0).setFromMatrixPosition(m), down = (h) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), h * Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2));
  /** One geometry of several that carry different data: what not all of them have is left out. */
  const joined = (list) => { if (list.length === 1) return list[0]; const all = Object.keys(list[0].attributes).filter((k) => list.every((g) => g.getAttribute(k))); for (const g of list) { for (const k of Object.keys(g.attributes)) if (!all.includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); } const g = merge(list); list.forEach((o) => o.dispose()); return g; };
  /** The shapes of one piece, drawn with all others of the same material: without what only closes its joints, and with steel where a link hides its sides. */
  const solids = (shapes, side) => { const by = new Map(); for (const [g, m] of shapes) { if (g.userData.joint) { g.dispose(); continue; } const mat = g.userData.inner ? side : m; if (g.userData.inner) g.getAttribute('color').array.fill(1); if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g); } return [...by].map(([m, l]) => [joined(l), m]); };
  const ends = [], fixed = [], loose = [], five = links.length > 20; let low6 = 0; const sideSteel = F.linkSide;
  for (const [h, list] of halves.entries()) {
    const s = h ? -1 : 1, chain = list.filter((l) => l.k >= 0).sort((a, b) => a.k - b.k), p0 = placeOf(chain[0].at), pitch = placeOf(chain[1].at).distanceTo(p0), on = V(0, s * ON, 0);
    const made = new Map(); let long = 0;            // how long a link is along the bracelet, its joints with it: the links are hung clear of one another
    for (const l of list) { const all = solids(l.shapes, sideSteel); made.set(l, all); if (l.k >= 0) { const b = new THREE.Box3(); for (const [g] of all) { g.computeBoundingBox(); b.union(g.boundingBox); } long = Math.max(long, b.max.y - b.min.y); } }
    const step = Math.max(pitch + AIR, long + 0.6);
    for (const l of list) {
      const piece = { at: l.at, solids: made.get(l), k: l.k };
      if (l.k < 0) { piece.away = { p: V(0, s * 11, 0), q: new THREE.Quaternion().setFromRotationMatrix(l.at), on }; ends.push(piece); continue; }
      const z = p0.z - l.k * step; piece.away = { p: V(0, p0.y + s * OUT, z), q: down(h), on };
      (five ? (l.k % 2 ? fixed : loose) : l.loose ? loose : fixed).push(piece); if (h) low6 = Math.min(low6, z - long);
    }
    await pause();
  }
  const [A, B] = five ? ['outer links', 'centre links'] : ['bracelet link', 'bracelet link, removable'];
  add('end link', 'strap', 'still', 0, ends); add(A, 'strap', 'still', 0, fixed); add(B, 'strap', 'still', 0, loose);
  const { at: setAt, shapes } = clasp.apart(), y6 = placeOf(halves[1].find((l) => l.k === 0).at).y - OUT; let z = low6 - 6;
  for (const [name, key, out] of [['clasp cover', 'cover', -8], ['clasp blade', 'outer blade', 0], ['clasp blade, inner', 'inner blade', 7], ['Easylink', 'Easylink', 15.5]]) {
    const mine = shapes.filter(([g]) => g.userData.piece === key); if (!mine.length) continue;
    const made = solids(mine, sideSteel), box = new THREE.Box3(); for (const [g] of made) { g.computeBoundingBox(); box.union(g.boundingBox); }
    add(name, 'strap', 'still', 0, [{ at: setAt, solids: made, away: { p: V(0, y6 + out, z + box.min.y), q: down(1), on: V(0, -ON, 0) } }]);
    await pause();
  }
  for (const [g] of shapes) if (!g.userData.piece) g.dispose();
  const half = D.lugGap / 2 - 0.15, bar = lathe([[[0, -half - 0.9], [0.36, -half - 0.9], [0.4, -half - 0.86], [0.4, -half]], [[0.4, -half], [0.75, -half], [0.75, -half + 0.7], [0.62, -half + 0.7]], [[0.62, -half + 0.7], [0.62, half - 0.7]], [[0.62, half - 0.7], [0.75, half - 0.7], [0.75, half], [0.4, half]], [[0.4, half], [0.4, half + 0.86], [0.36, half + 0.9], [0, half + 0.9]]], { segs: 24 }); bar.rotateY(Math.PI / 2);
  const BAR = [20.1, 1.9], turnedSteel = metal(0xc4c6ca, 0.28, 'spring bar');
  add('spring bar', 'strap', 'still', 0, [1, -1].map((s) => ({ at: at().setPosition(0, s * BAR[0], BAR[1]), object: group(mesh(bar, turnedSteel, 'spring bar')), away: { p: V(0, s * (BAR[0] + 4), BAR[1]), q: new THREE.Quaternion(), on: V(0, s * ON, 0) } })));
  await pause();

  // ---- the movement
  const spring = hairspring({ turns: 1, segs: 4 }), coil = spring.material; coil.name = 'hairspring'; spring.geometry.dispose();
  const look = LOOK.make({ M, metal, coil }), SEAT = D.crownZ + LOOK.stem, frame = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, SEAT);      // the calibre's own measures into the watch's
  // the date ring as it is printed: all 31, today's in the window. Its faces carry their places in mm, seen from the back
  const printed = (() => {
    const c = document.createElement('canvas'), N = Math.min(1536, 192 * (M.maxAniso || 8)), W = 24; c.width = c.height = N; const x = c.getContext('2d'), today = new Date().getDate(); x.fillStyle = ground; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 31; i++) { x.setTransform(N / W, 0, 0, N / W, N / 2, N / 2); x.rotate(-LOOK.dateTurn - i * 2 * Math.PI / 31); x.translate(D.dateX, 0); x.scale(1, -1); writeDate(x, (today - 1 + i) % 31 + 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 8; t.repeat.set(1 / W, -1 / W); t.offset.set(0.5, 0.5); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.6, metalness: 0, name: 'printed date ring' });
  })(), dress = (p, slot, way) => (p.n === LOOK.dateRing && slot === 'main' && way === 'under' ? printed : look.dress(p, slot, way));
  const { weight: WEIGHT, bearing: BEARING, rest: REST, reach: r } = LOOK.rotor, turning = new THREE.Group(), weight = group(turning); turning.name = 'rotor weight'; turning.rotation.z = REST;
  for (const [key, g] of Object.entries(solidsOf(PARTS.find((p) => p.n === WEIGHT)).shapes)) turning.add(mesh(g, look.weight(...key.split(' ')), `oscillating weight, ${key.split(' ')[1]}`));
  const wide = boxOf(turning), flat = {}, standing = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), X);
  for (const p of PARTS) {
    if (p.axis === 'x') flat[p.n] = { q: standing };
    else if (/screw/.test(p.name)) { const s = p.is.find((i) => i.k === 'solid'), l = p.is.filter((i) => i.k === 'lathe').flatMap((i) => i.p.filter((_, k) => k % 2)); flat[p.n] = { over: Math.max(...(s ? s.z : [0])) >= Math.max(0, ...l) - 1 }; }      // on their heads, as a watchmaker stands them
    else if (p.side === 1) flat[p.n] = { over: true };         // the dial's side up
  }
  const calibre = await itemsOf(PARTS, { frame, dress, own: { [WEIGHT]: { object: weight, own: new THREE.Box3(V(-r, -r, wide.min.z), V(r, r, wide.max.z)), ownFlat: wide } }, flat, pause });
  for (const i of calibre) { const s = LOOK.stemParts[i.n]; if (s) { i.far = s === true ? STEM : s; i.late = s !== true; } }
  items.push(...calibre); surely(items, SURE);
  const rig = await movementRig({ watch, calibre, frame, seat: SEAT, number: WEIGHT, bearing: BEARING, weight, turning, rest: REST, pause, ...LOOK.rig });

  // ---- the order on the table: what works together lies together
  const kits = [['end link', A, B, 'spring bar'], ['clasp cover', 'clasp blade', 'clasp blade, inner', 'Easylink'], ['case', 'bezel', 'crystal', 'crystal gasket'], ['case back', 'case back gasket'], ['dial', 'hour hand', 'minute hand', 'seconds hand'], ...LOOK.kits, ['crown', 'crown tube', ...Object.keys(LOOK.stemParts)]];
  const there = new Set(items.map((i) => i.n || i.name));

  // ---- what moves in it: the balance, the train it lets go, and in the movement by itself the rotor, which the reader can hold
  const turn = (n, a) => { const p = api.pieces.find((q) => q.item === api.byName.get(n)); if (p) (p.turn ||= new THREE.Quaternion()).setFromAxisAngle(V(0, 0, 1), a); };
  const tick = (date, dt, camera, { state }) => {
    const alive = state.way === 'movement' && !state.flight, clock = date.getTime() / 1000 % 3600, swing = frozen || !alive ? 0 : beat(date, 4).swing, s = alive && !frozen ? Math.floor(clock * 8) / 8 : 0;
    spring.userData.wind(2.3 * swing); for (const [n, a] of LOOK.moves(swing, 2 * Math.PI * s / 60)) turn(n, a);
    rig.tick(dt, camera, { state, frozen });
  };
  const api = rig.give(makeApart({ items, kits: kits.map((k) => k.filter((n) => there.has(n))).filter((k) => k.length), name: 'parts', tick, stand }));
  api.maker = 'Rolex';
  return api;
}
