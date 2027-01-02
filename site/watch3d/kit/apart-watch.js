// What the watches that can be taken apart have in common: the pieces of a watch's own shapes, a leather strap that straightens, and a movement's
// shade and its rotor; for a watch with a closed back its whole movement, and a metal bracelet's pieces. A watch's apart.js says what its parts are, with these; kit/apart.js lays them out. Fetched only when asked for.
import * as THREE from '../vendor/three.module.js';
import { lathe, merge, rng } from './geo.js';
import { rotorSwing, hairspring, beat } from './finishes.js';
import { solidsOf } from './solids.js';
import { movementShade } from './movement-shade.js';
import { keep, batched, stepsOf, itemsOf } from './apart.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), none = new THREE.Quaternion();
const OUT = 16.5, ON = 62;                                     // mm: how far to the side the strap goes, and how much farther while the movement comes apart

/** The parts of a mesh's shape, sorted by where the middle of each triangle is: of(x, y, z) -> key. */
export function parted(mesh, of) {
  const g = mesh.geometry, P = g.getAttribute('position'), n = g.index ? g.index.count : P.count, lists = new Map(), v = V(0, 0, 0), c = V(0, 0, 0);
  for (let i = 0; i < n; i += 3) {
    c.set(0, 0, 0); const t = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k));
    for (const k of t) c.add(v.fromBufferAttribute(P, k)); c.divideScalar(3); const key = of(c.x, c.y, c.z); if (!lists.has(key)) lists.set(key, []); lists.get(key).push(...t);
  }
  return new Map([...lists].map(([key, list]) => [key, keep(g, list)]));
}
export const like = (mesh, geometry = mesh.geometry, material = mesh.material) => { const o = new THREE.Mesh(geometry, material); o.name = mesh.name; o.castShadow = mesh.castShadow; o.receiveShadow = mesh.receiveShadow; o.renderOrder = mesh.renderOrder; o.userData = { ...mesh.userData }; return o; };
/** A copy of an object as it stands in the watch, without the meshes for which drop(mesh) is true. */
export function copyOf(from, watch, drop = () => false) {
  const out = new THREE.Group(), back = new THREE.Matrix4().copy(watch.matrixWorld).invert(); from.updateWorldMatrix(true, true);
  from.traverse((o) => { if (!o.isMesh || drop(o)) return; const c = like(o); c.applyMatrix4(back.clone().multiply(o.matrixWorld)); out.add(c); });
  return out;
}
export const boxOf = (g) => { const b = new THREE.Box3(), one = new THREE.Box3(); g.updateWorldMatrix(true, true); g.traverse((o) => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return b; };
/** A gasket: a ring with its corners broken. */
export const seal = (r0, r1, z0, z1) => lathe([[[r1, z0 + 0.1], [r1, z1 - 0.1], [r1 - 0.1, z1], [r0 + 0.1, z1], [r0, z1 - 0.1], [r0, z0 + 0.1], [r0 + 0.1, z0], [r1 - 0.1, z0], [r1, z0 + 0.1]]], { segs: 144 });
/** What the cards say of how sure each part is. The calibre's parts have it from their list; the watch's own are made from photographs. but: { name or number: what else is to be said }. */
export function surely(items, but) {
  const left = new Set(Object.keys(but));
  for (const i of items) { const k = i.n || i.name; if (!i.calibre || but[k]) i.sure = but[k] || 'Shape from photographs'; left.delete(k); }
  if (left.size) console.warn(`apart: no part ${[...left].join(', ')}`);
}
/** Blasted metal: a maker of materials with a fine even tooth. */
export function frosting(aniso, size = 256, tile = 6) {
  const rnd = rng(4101), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { const a = rnd() * 2 * Math.PI, s = Math.sqrt(rnd()) * 0.8; d.set([127.5 + 127.5 * Math.cos(a) * s, 127.5 + 127.5 * Math.sin(a) * s, 127.5 + 127.5 * Math.sqrt(1 - s * s), 255], i * 4); }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return (color, roughness, lean, name = '') => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, normalMap: t, normalScale: new THREE.Vector2(lean, lean), name });
}

// ------------------------------------------------------------------------------------------- the strap, laid straight

/** The strap's two pieces along their own middle lines. Straight, a piece hangs from its spring bar away from the wearer's side, its outside outward. */
function straightener(S, STRAP, D) {
  const lines = {};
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

/** The strap's parts: two pieces that straighten, the loose loop, the buckle's and the spring bars. S: band.js's solveStrap(STRAP). head: the group that has the case's own spring bars. */
export async function strapItems({ add, watch, head, worn, S, STRAP, D, pause }) {
  const at = () => new THREE.Matrix4();
  const T = straightener(S, STRAP, D), byPiece = { short: new THREE.Group(), long: new THREE.Group(), loose: new THREE.Group(), bar12: new THREE.Group(), bar6: new THREE.Group() }, flatBox = { short: new THREE.Box3(), long: new THREE.Box3() };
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
  if (byPiece.loose.children.length) off(byPiece.loose, S.keepers[1].u, 'strap loop');
  if (buckle) for (const [name, of] of [['buckle bar', /bar$/], ['buckle tongue', /tang$/], ['buckle', /frame|logo$/]]) off(copyOf(buckle, watch, (o) => !of.test(o.name)), S.buckle.uP, name);
  const bars = ['bar12', 'bar6'].filter((k) => byPiece[k].children.length).map((k) => { const side = k === 'bar12' ? 1 : -1; return { at: at(), object: byPiece[k], away: { p: V(0, side * 7, 0), q: none.clone(), on: V(0, side * ON, 0) } }; });
  if (bars.length) add('spring bar', 'strap', 'still', 0, bars);
}


// ------------------------------------------------------------------------------------------- the movement: its shade, and the rotor the reader can hold

const FLOOR = -2;         // mm in the calibre's own heights: below all of its parts
/** The shade of a movement's parts, for both sides of it: as the watch has it while the movement is together, gone when its parts are; and its rotor weight, which hangs in
 *  the movement by itself. calibre: its items (itemsOf). frame: the calibre's own measures into the watch's; seat: the height of its dial seat there. number, bearing: the list's
 *  numbers of the weight and of what comes off with it. weight, turning: the weight as it lies in its item, and in it what turns. rest: its turn as it hangs. swing: rotorSwing's
 *  figures. wall: a ring round the bridges' side that shades them. side: the name of the weight's upright faces. edges: how much
 *  brighter a face is along an edge it ends at, where the real part has a bevel too fine for its shape here. foot: how much darker along the foot of a step. */
export async function movementRig({ watch, calibre, frame, seat, number, bearing, weight, turning, rest, swing, wall, side = '', edges = 0, foot = 0, pause }) {
  const stand = new THREE.Object3D(), front = new THREE.Object3D(); stand.matrixAutoUpdate = front.matrixAutoUpdate = false; stand.matrix.copy(frame); front.matrix.makeTranslation(0, 0, seat);
  const rig = new THREE.Group(); rig.name = 'frames'; rig.add(stand, front); watch.add(rig); rig.updateWorldMatrix(true, true);
  const list = calibre.flatMap((i) => i.pieces.flatMap((p) => (p.solids || []).map(([geometry]) => ({ isMesh: true, geometry, matrixWorld: new THREE.Matrix4().multiplyMatrices(watch.matrixWorld, p.at), n: i.n }))));
  weight.applyMatrix4(calibre.find((i) => i.n === number).pieces[0].at); rig.add(weight); weight.updateWorldMatrix(true, true);      // where it is in the watch, for its shade
  const bare = list.filter((o) => bearing.includes(o.n)); await pause();
  if (!(wall.h > FLOOR)) throw new Error(`the ring round the movement must stand higher than ${FLOOR} mm, or there is no height to shade`);
  const behind = movementShade({ frame: stand, still: list, rotor: turning, bare, wall, floor: FLOOR }); await pause();
  const before = movementShade({ frame: front, still: list, wall: { r: wall.r, h: 2 }, floor: -3.2 }); await pause();
  rig.remove(weight); weight.position.set(0, 0, 0); weight.quaternion.identity(); weight.scale.set(1, 1, 1);
  const uniformsOf = (shade) => { const s = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <aomap_fragment>' }, t = new THREE.MeshStandardMaterial(); shade.on(t).onBeforeCompile(s); t.dispose(); return s.uniforms; };
  const sides = [uniformsOf(before), uniformsOf(behind)], now = { uPartsShade: { value: 1 } }, open = new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 1, 1); open.needsUpdate = true;
  for (const k of ['uMvStill', 'uMvRotor', 'uMvFrame', 'uMvTurn', 'uMvAxis', 'uMvLamp', 'uMvSize', 'uMvTop']) now[k] = { value: sides[1][k].value };
  sides[0].uMvRotor = { value: open };
  const more = (edge) => (s) => { Object.assign(s.uniforms, now, { uPartsEdge: { value: edge }, uPartsFoot: { value: foot } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPartsShade, uPartsEdge, uPartsFoot;').replace('reflectedLight.indirectSpecular *= mvAir;', `mvAir = mix( 1.0, mvAir, uPartsShade ); mvLit = mix( 1.0, mvLit, uPartsShade );\n        float mvDown = vMv.z - uMvSize.z - uMvSize.y * texture2D( uMvStill, vMv.xy * uMvSize.x + 0.5 ).r; mvAir *= 1.0 + uPartsEdge * uPartsShade * smoothstep( 0.03, 0.2, mvDown ) * ( 1.0 - smoothstep( 0.6, 1.0, mvDown ) ); mvAir *= 1.0 - uPartsFoot * uPartsShade * smoothstep( 0.04, 0.22, - mvDown );\n        reflectedLight.indirectSpecular *= mvAir;`); };
  const shaded = new Map(), shade = (mat, as = '', edge = edges) => { const key = `${mat.uuid}${as}`; if (!shaded.has(key)) { const c = behind.on(mat, { as }); shaded.set(key, batched(c, more(edge))); } return shaded.get(key); };
  for (const s of new Set(calibre.flatMap((i) => i.pieces.flatMap((p) => p.solids || [])))) s[1] = shade(s[1]);      // each once: the pieces of a part share theirs
  for (const o of turning.children) o.material = shade(o.material, side && o.name === side ? 'side' : '', 0);      // no edge of the works is the weight's; so give it metals of its own where `edges` is used

  let hang = null, grip = null, api = null, covers = [];
  return {
    /** Each frame: the rotor's own motion, and the shade of the side the camera is on. */
    tick(dt, camera, { state, frozen }) {
      if (hang) { turning.rotation.z = hang.step(dt, camera, api.pieces.find((p) => p.item === api.byName.get(number)).node, frozen); turning.visible = grip.visible; }
      behind.update(); before.update();
      const z = camera ? V(0, 0, 0).copy(camera.position).applyMatrix4(new THREE.Matrix4().copy(stand.matrixWorld).invert()).normalize().z : 1, from = sides[z > 0 ? 1 : 0];
      for (const k of Object.keys(now)) if (from[k]) now[k].value = from[k].value;
      now.uPartsShade.value = state.way === 'table' ? 0 : state.way === 'exploded' ? Math.max(0, 1 - stepsOf(state.amount)[1] / 0.12) : Math.min(1, Math.max(0, (Math.abs(z) - 0.02) / 0.14));
    },
    /** Gives the parts laid out (makeApart) their rotor: it hangs while the movement is shown by itself. */
    give(parts) {
      api = parts; covers = bearing.map((n) => ({ set visible(on) { for (const p of api.pieces) if (p.item === api.byName.get(n)) p.off = !on; } }));
      const set = api.setWay, drop = api.dispose;
      api.setWay = (way, atOnce) => {
        set(way, atOnce);
        if (way === 'movement' && !hang) { grip = new THREE.Group(); grip.name = 'rotor'; weight.add(grip); grip.add(turning); hang = rotorSwing({ heavy: -Math.PI / 2, rest, ...swing, rotor: grip, bare: covers }); }
        if (way !== 'movement' && hang) { for (const b of covers) b.visible = true; weight.add(turning); grip.removeFromParent(); hang = grip = null; turning.visible = true; turning.rotation.z = rest; }
      };
      api.dispose = () => { drop(); behind.dispose(); before.dispose(); open.dispose(); rig.removeFromParent(); };
      return api;
    },
  };
}

// ------------------------------------------------------------------------------------------- a watch whose movement is seen only when it is taken apart, and its metal

/** A fine thread as rings, for a wall at radius r between two heights; way: 1 for a wall that looks outward. */
export const thread = (r, z0, z1, way) => { const p = []; for (let z = z0; z < z1 - 0.05; z += 0.14) p.push([r, z], [r - way * 0.07, z + 0.07]); p.push([r, z1]); return way > 0 ? p : p.reverse(); };

/** One geometry of several that carry different data: what not all of them have is left out. */
export function joined(list) {
  const all = Object.keys(list[0].attributes).filter((k) => list.every((g) => g.getAttribute(k)));
  for (const g of list) { for (const k of Object.keys(g.attributes)) if (!all.includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); }
  if (list.length === 1) return list[0];
  const g = merge(list); list.forEach((o) => o.dispose()); return g;
}
/** The shapes of a link or a piece of the clasp, [[geometry, material], ...], drawn with all others of the same material: without what only closes its joints
 *  (userData.joint), and with steel (side) where it hides its sides (userData.inner). */
export function pieceOf(shapes, side) {
  const by = new Map();
  for (const [g, m] of shapes) {
    if (g.userData.joint) { g.dispose(); continue; }
    const mat = g.userData.inner ? side : m; if (g.userData.inner) g.getAttribute('color').array.fill(1);
    if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g);
  }
  return [...by].map(([m, l]) => [joined(l), m]);
}

/** A disc's face as it is printed all round, n marks on it, the first where the window shows it, for the face that looks at the dial. across: mm over the picture.
 *  turn: how the ring lies in the calibre's list. way: 1 when the next mark is anticlockwise of the last, seen from the dial. draw(x, i): mark i, in the dial's own mm. */
export function printedRing({ M, across, ground, n, turn = 0, way = 1, draw, name }) {
  const c = document.createElement('canvas'), N = Math.min(1536, 192 * (M.maxAniso || 8)); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, N, N);
  for (let i = 0; i < n; i++) { x.setTransform(N / across, 0, 0, N / across, N / 2, N / 2); x.rotate(-turn - way * i * 2 * Math.PI / n); x.scale(1, -1); draw(x, i); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = M.maxAniso || 8; t.repeat.set(1 / across, -1 / across); t.offset.set(0.5, 0.5); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.6, metalness: 0, name });
}

/** A calibre's movement for a watch that has no other: its items, its rotor held in its swing, and what moves in it. look: what the parts are made of, how they
 *  lie on the table and what moves (families/datejust/look-3235.js). seat: the height of the calibre's zero in the watch. stem: how far the winding stem is drawn
 *  out. printed(part, slot, way): the material of a printed face, or nothing. Add its `calibre` to the items, its `tick` to makeApart(), and give() it what that returns. */
export async function movementOf({ parts: PARTS, look: LOOK, M, metal, watch, seat, stem = 18.5, printed = () => null, frozen, pause }) {
  const spring = hairspring({ turns: 1, segs: 4 }), coil = spring.material; coil.name = 'hairspring'; spring.geometry.dispose();
  const look = LOOK.make({ M, metal, coil }), frame = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, seat), dress = (p, slot, way) => printed(p, slot, way) || look.dress(p, slot, way);      // frame: the calibre's own measures into the watch's
  const { weight: WEIGHT, bearing, rest, reach: r } = LOOK.rotor, turning = new THREE.Group(), weight = new THREE.Group(); turning.name = 'rotor weight'; turning.rotation.z = rest; weight.add(turning);
  for (const [key, g] of Object.entries(solidsOf(PARTS.find((p) => p.n === WEIGHT)).shapes)) { const o = new THREE.Mesh(g, look.weight(...key.split(' '))); o.name = `oscillating weight, ${key.split(' ')[1]}`; o.castShadow = o.receiveShadow = true; turning.add(o); }
  const wide = boxOf(turning), flat = {}, standing = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), X);
  for (const p of PARTS) {
    if (p.axis === 'x') flat[p.n] = { q: standing };
    else if (/screw/.test(p.name)) { const s = p.is.find((i) => i.k === 'solid'), l = p.is.filter((i) => i.k === 'lathe').flatMap((i) => i.p.filter((_, k) => k % 2)); flat[p.n] = { over: Math.max(...(s ? s.z : [0])) >= Math.max(0, ...l) - 1 }; }      // on their heads, as a watchmaker stands them
    else if (p.side === 1) flat[p.n] = { over: true };         // the dial's side up
  }
  const calibre = await itemsOf(PARTS, { frame, dress, own: { [WEIGHT]: { object: weight, own: new THREE.Box3(V(-r, -r, wide.min.z), V(r, r, wide.max.z)), ownFlat: wide } }, flat, pause });
  for (const i of calibre) { const s = LOOK.stemParts[i.n]; if (s) { i.far = s === true ? stem : s; i.late = s !== true; } }
  const rig = await movementRig({ watch, calibre, frame, seat, number: WEIGHT, bearing, weight, turning, rest, pause, ...LOOK.rig });
  let api = null; const turn = (n, a) => { const p = api.pieces.find((q) => q.item === api.byName.get(n)); if (p) (p.turn ||= new THREE.Quaternion()).setFromAxisAngle(V(0, 0, 1), a); };
  return {
    calibre,
    /** The balance, the train it lets go, and in the movement by itself the rotor, which the reader can hold. */
    tick(date, dt, camera, { state }) {
      const alive = state.way === 'movement' && !state.flight, clock = date.getTime() / 1000 % 3600, swing = frozen || !alive ? 0 : beat(date, 4).swing, s = alive && !frozen ? Math.floor(clock * 8) / 8 : 0;
      spring.userData.wind(2.3 * swing); for (const [n, a] of LOOK.moves(swing, 2 * Math.PI * s / 60)) turn(n, a);
      rig.tick(dt, camera, { state, frozen });
    },
    give: (parts) => (api = rig.give(parts)),
  };
}
