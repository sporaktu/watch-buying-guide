// Wheels: the beadlock-capable forged wheel (option 64T) with its bolted ring, and Ford's standard wheel with six pairs of spokes. The tire is in tire.js.
// Worked out with the axle along z, z pointing out of the truck.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { geometry, plate, merge, bolt, tube, roundBox } from '../shapes.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { panel, knots } from '../panel.js';
import { facing, turnOver, dense } from '../bag.js';
import { word } from '../letters.js';
import { pressTire } from './tread-press.js';
import { buildTire, loaded, treadMaps, sideMaps, farTread, farSide } from './tire.js';
import * as D from './dims.js';
import { matrix } from '../rigid.js';
import { within, sky, opened } from './room.js';
import { fewer, detail } from '../detail.js';
import { met, coarser, from } from '../cuts.js';

const polar = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)], turned = (P, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return P.map(([x, y, r]) => [x * c - y * s, x * s + y * c, r]); };
function wheel() {
  // [R] off a square photograph turned to a mm grid (tools/wheel-grid.py): a plate with six windows inside the pairs and six slots between them,
  // on it each pair as a crisp raised fork 25 mm wide in the arm, its feet standing in a frame on the rim's broad slope
  const holes = [], both = (P) => [...P.map(([x, y, r]) => [x, -y, r]), ...[...P].reverse()];
  for (let k = 0; k < 6; k++) { holes.push(turned([[142, -19, 4], [187, -42, 5], [187, 42, 5], [142, 19, 4]], k * 60)); holes.push(turned([[92, -25, 5], [187, -25, 4], [187, 25, 4], [92, 25, 5]], k * 60 + 30)); }
  const dish = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, p.getZ(i) + 78 - 34 * (1 - D.smooth(70, 212, r))); } return g; }, star = dish(plate(Array.from({ length: fewer(72, 36) }, (_, i, L) => [...polar(203, i * 360 / fewer(72, 36)), 0]), 34, { e: 2.5, corner: 0, n: 2, steps: 3, holes }));
  const fork = both([[123, 38, 5], [206, 84, 5], [215, 52, 5], [199, 38, 5], [182, 42, 5], [141, 19, 5]]), frame = [[181, 80, 4], [207, 93, 6], [226, 55, 6], [210, 34, 6], [210, -34, 6], [226, -55, 6], [207, -93, 6], [181, -80, 4], [188, -44, 3], [188, 44, 3]].reverse(), Y = [];
  const cut = (P) => dense(roundPoly(P, 4, fewer(4, 2)).map(p => [...p, 0]), 26);
  for (let k = 0; k < 6; k++) { Y.push(dish(plate(cut(turned(fork, k * 60)), 13, { e: 2.6, corner: 0, n: 3 }).translate(0, 0, 32)), dish(plate(cut(turned(frame, k * 60)), 9, { e: 2.2, corner: 0, n: 2 }).translate(0, 0, 29.5))); }
  const rim = [facing(lathe([[[189, 58], [191, 76], [196, 88], [203, 95], [214, 100], [226, 105], [232, 110], [238, 111], [240, 108], [240, 102], [232, 96]]], { segs: fewer(96, 16) }), 88, 226), facing(lathe([[[232, -118], [212, -112], [196, -96], [190, -60], [190, 60]]], { segs: fewer(72, 16) }), 0, 400), facing(lathe([[[240, -112], [238, -118], [232, -118]]], { segs: fewer(72, 16) }), -100, 230)];
  const hub = facing(lathe([[[104, 40], [104, 66], [101, 72], [96, 75], [56, 77]], [[52, 76], [51, 90], [49, 93.5], [45, 95], [0, 95]]], { segs: fewer(48, 16) }), 0, 0);
  const seat = []; for (let k = 0; k < 6; k++) { const g = lathe([[[25, 60], [25, 80], [23, 82], [19, 82], [17, 77]]], { segs: fewer(20, 16) }); facing(g, 80, 0); g.translate(...polar(69.85, 30 + 60 * k), 0); seat.push(g); }
  return merge([star, ...Y, ...rim, hub, ...seat]);
}
function nuts() {
  const L = []; for (let k = 0; k < 6; k++) { const [x, y] = polar(69.85, 30 + 60 * k), a = plate(Array.from({ length: 6 }, (_, i) => polar(13.5, i * 60 + 12)), 24, { e: 2.5, corner: 1, n: 2, steps: 1 }).translate(x, y, 72), b = lathe([[[0, 104], [5, 103.2], [9, 100.5], [11.4, 95]]], { segs: fewer(16, 16) }); if (b.attributes.normal.getZ(0) < 0) turnOver(b); L.push(a, b.translate(x, y, 0)); }
  return merge(L);
}


// ------------------------------------------------------------------------------- the forged wheel, 64T
// read off Ford's close-up turned square on (tools/rectify.py) and a square-on photograph of a spare; one spoke looks up in these numbers
const FACE = D.spline([[0, 76], [40, 76], [52, 77], [66, 80], [90, 88], [118, 99], [150, 107], [186, 111], [204, 111], [240, 108]]);          // how far out the spokes stand, by radius
const up = (P, k) => turned(P.map(([x, y, r]) => [x, y, r]), k * 60);
const at = (r, a) => [r * Math.sin(a * Math.PI / 180), r * Math.cos(a * Math.PI / 180)];
/** Whether the cut that is being made is one that is only seen from some way off. */
const plain = () => detail.k < 0.45;
function forged(note) {
  const N = plain() ? 40 : 72, holes = [], ring = Array.from({ length: N }, (_, i) => polar(217, i * 360 / N));
  for (let k = 0; k < 6; k++) {
    holes.push(up([[-28, 191, 5], [28, 191, 5], [32, 150, 7], [20, 133, 8], [-20, 133, 8], [-32, 150, 7]], k));                                   // the window in the fork
    const L = [[at(191, 19), 6], [at(191, 41), 6], [at(150, 41.5), 12], [at(116, 40), 16], [at(92, 35), 12], [at(92, 25), 12], [at(116, 20), 16], [at(150, 18.5), 12]]; holes.push(up(L.map(([p, r]) => [...p, r]), k));      // the opening between two spokes
  }
  const face = (u, v, o) => { const r = Math.hypot(u, v); o[0] = u; o[1] = v; o[2] = FACE(r); return o; };
  const star = panel({ surf: face, outline: ring, holes, ku: knots(-218, 218, 13), kv: knots(-218, 218, 13), gap: 0, roll: 3, flange: 36, back: true, corner: 0, rollSteps: plain() ? 1 : 2, steps: plain() ? 2 : 4, note });
  // the raised edge that runs from the ring down each arm and round under the window, and the ridge down the spoke
  const lay = (g, h = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + FACE(Math.hypot(p.getX(i), p.getY(i))) + h); g.computeVertexNormals(); return g; }, L = [star];
  const frame = [[-52, 181, 2], [-36, 181, 2], [-38, 148, 8], [-25, 127, 8], [25, 127, 8], [38, 148, 8], [36, 181, 2], [52, 181, 2], [51, 140, 10], [32, 112, 10], [-32, 112, 10], [-51, 140, 10]];
  const split = (P) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 16 - 1e-6); return Array.from({ length: n }, (_, j) => (j ? [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, 0] : p)); });
  for (let k = 0; k < 6; k++) L.push(lay(plate(up(split(frame), k), 8, { e: 1.5, corner: 6, n: 2, steps: 4 }), -0.5), lay(plate(up(split([[-13, 114, 4], [13, 114, 4], [11, 86, 4], [15, 56, 6], [-15, 56, 6], [-11, 86, 4]]), k), 5, { e: 1.8, corner: 4, n: 2 }), -0.5));
  // barrel, and the hub with six pockets for the nuts
  L.push(facing(lathe([[[196, 108], [190, 96], [190, 60], [196, 40]]], { segs: fewer(72, 16) }), 80, 400), facing(lathe([[[196, 60], [204, 86], [214, 104], [238, 104]], [[238, 104], [241, 112], [244, 117], [247, 117], [249, 112], [248, 102]]], { segs: fewer(96, 16) }), 90, 236), facing(lathe([[[232, -118], [212, -112], [196, -96], [190, -60], [190, 60]]], { segs: fewer(72, 16) }), 0, 400), facing(lathe([[[246, -112], [240, -118], [232, -118]]], { segs: fewer(72, 16) }), -100, 234));
  for (let k = 0; k < 6; k++) { const [x, y] = polar(69.85, 60 * k), w = lathe([[[23, 86], [21, 87], [19, 85], [18, 78], [0, 78]]], { segs: fewer(24, 16) }); L.push(facing(w, 0, 0).translate(x, y, 0)); }
  L.push(facing(lathe([[[50, 74], [46, 80], [41, 82], [38, 81], [37, 78]]], { segs: fewer(48, 16) }), 70, 44));
  L.push(tube([[...at(182, 30.5), 60], [...at(172, 30.5), 104]], 4.6, { n: 12 }), tube([[...at(173, 30.5), 100], [...at(170, 30.5), 112]], 6, { n: 12 }));
  return merge(L);
}
/** The bolted ring: six raised segments that carry on the arms' edges, six plain ones between them. */
function beadlock() {
  const far = plain(), A = far ? 60 : 144, H = far ? 36 : 72, arc = (r, a0, a1, m) => { const n = far ? m >> 1 : m; return Array.from({ length: n + 1 }, (_, i) => [...at(r, a0 + (a1 - a0) * i / n), 0]); }, L = [];
  L.push(plate(Array.from({ length: A }, (_, i) => polar(238, i * 360 / A)), 14, { e: 3.5, corner: 0, n: far ? 1 : 3, holes: [Array.from({ length: H }, (_, i) => polar(196, i * 360 / H))] }).translate(0, 0, 104));
  for (let k = 0; k < 6; k++) {
    const c = 60 * k, half = [...arc(238.6, c - 17.6, c + 17.6, 14), [...at(228, c + 16.4), 2], [...at(204, c + 16.0), 2], [...at(182, c + 16.4), 2], [...at(182, c + 11.6), 2], [...at(200, c + 11.4), 4], ...arc(224, c + 11.6, c - 11.6, 10).map((p, i, A) => (i && i < A.length - 1 ? p : [p[0], p[1], 5])), [...at(200, c - 11.4), 4], [...at(182, c - 11.6), 2], [...at(182, c - 16.4), 2], [...at(204, c - 16.0), 2], [...at(228, c - 16.4), 2]];
    L.push(plate(half, 11, { e: 1.6, corner: 0, n: far ? 1 : 2, steps: far ? 1 : 3 }).translate(0, 0, 112));
    L.push(plate([...arc(238.2, c + 18.6, c + 41.4, 10), ...arc(195, c + 41.4, c + 18.6, 10)], 3.4, { e: 2, corner: 0, n: far ? 1 : 2 }).translate(0, 0, 117.4));
  }
  return merge(L);
}
const ringBolts = () => { const L = []; for (let i = 0; i < 24; i++) { const [x, y] = polar(211, 7.5 + 15 * i), d = (7.5 + 15 * i + 30) % 60 - 30, z = Math.abs(d) < 17 ? 117.8 : 120.6; if (plain()) L.push(plate(Array.from({ length: 6 }, (_, j) => polar(7, j * 60)), 6.6, { e: 1.2, corner: 0, n: 1 }).translate(x, y, z)); else L.push(plate(Array.from({ length: 12 }, (_, j) => polar(8.4, j * 30)), 1.4, { e: 0.8, corner: 0, n: 1 }).translate(x, y, z), bolt(6.6, 5.8, { sides: 10, socket: 3.1 }).translate(x, y, z)); } return merge(L); };
/** The cap: a dark dish with a lighter disc in it and a bar across that bears the word. */
function cap() {
  const out = {}; out.dish = merge([facing(lathe([[[37, 80], [36, 82.5], [33.5, 83], [32, 82]], [[32, 82], [30, 76], [24, 73]]], { segs: fewer(56, 16) }), 90, 60)]); { const n = out.dish.attributes.normal; if (n.getZ(n.count - 1) < 0) turnOver(out.dish); }
  out.disc = plate(Array.from({ length: 48 }, (_, i) => polar(24, i * 7.5)), 1.2, { e: 0.5, corner: 0, n: 1 }).translate(0, 0, 72.6);
  out.bar = plate([[-31.6, -9.6, 0], [31.6, -9.6, 0], [33.2, 0, 0], [31.6, 9.6, 0], [-31.6, 9.6, 0], [-33.2, 0, 0]], 12, { e: 1, corner: 0, n: 2 }).translate(0, 0, 73);
  const T = 2.1, w = [], put = (P, x, h = []) => w.push(plate(P.map(([a, b, r = 0.4]) => [a + x, b, r]), 0.5, { e: 0.25, corner: 0.4, n: 1, holes: h.map(H => H.map(([a, b]) => [a + x, b, 0.3])) }).translate(0, 0, 84.9)), h = 4.1, W = 10.4;
  put([[0, -h], [T + 0.3, -h], [T + 0.3, -1.3], [W - 0.6, -1.3], [W - 0.6, 0.7], [T + 0.3, 0.7], [T + 0.3, h - T], [W, h - T], [W, h], [1.8, h], [0, h - 1.8]], -23.6);
  put([[1.6, -h], [W - 1.4, -h], [W + 0.2, -h + 1.6], [W + 0.2, h - 1.6], [W - 1.4, h], [1.6, h], [0, h - 1.6], [0, -h + 1.6]], -11.7, [[[T, -h + T], [W + 0.2 - T, -h + T], [W + 0.2 - T, h - T], [T, h - T]]]);
  put([[0, -h], [T, -h], [T, -1.6], [6.0, -1.6], [8.2, -h], [W + 0.4, -h], [8.4, -1.3], [W, 0], [W, h - 1.6], [W - 1.6, h], [0, h]], 0.6, [[[T, 0.3], [W - T, 0.3], [W - T, h - T], [T, h - T]]]);
  put([[0, -h], [W - 1.6, -h], [W, -h + 1.6], [W, h - 1.6], [W - 1.6, h], [0, h]], 12.9, [[[T, -h + T], [W - T, -h + T], [W - T, h - T], [T, h - T]]]);
  out.word = merge(w); return out;
}
/** Six domed nuts, or (for a spare) three of them and three grey washers. */
function lugs(which) { const L = []; for (let k = 0; k < 6; k++) { if (which !== undefined && (k & 1) !== which) continue; const [x, y] = polar(69.85, 60 * k), hex = plate(Array.from({ length: 6 }, (_, i) => polar(12.4, i * 60 + 12)), 20, { e: 1.6, corner: plain() ? 0 : 1, n: plain() ? 1 : 2, steps: 1 }), dome = facing(lathe([[[0, 28.5], [4, 27.6], [8, 24.6], [10.2, 20], [10.4, 17]]], { segs: fewer(20, plain() ? 8 : 16) }), 0, 0), foot = facing(lathe([[[15, 0], [15, 3], [13, 5], [10, 5]]], { segs: fewer(20, plain() ? 8 : 16) }), 0, 0); for (const g of [hex, dome, foot]) L.push(g.translate(x, y, 78)); } return merge(L.map(g => { if (!g.index) return indexed(g); return g; })); }
function indexed(g) { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); return g; }

const circleOf = (r, n = 60) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n), 0]);
/** One shape drawn at several places at once. */
export const many = (to, name, g, m, at) => { const o = new THREE.InstancedMesh(g, m, at.length); at.forEach((a, i) => o.setMatrixAt(i, a)); o.name = name; o.frustumCulled = false; to.add(o); return o; };
/** Puts every wheel, and all that turns with it, where the running gear has it. moves: how each of the four hubs has moved (rig.js). */
export function standWheels(root, moves) { const by = moves.map(q => new THREE.Matrix4().fromArray(matrix(q))); root.traverse((o) => { o.userData.stand?.(by); }); }
const SIZE = 545, axis = new THREE.Vector3(), way = new THREE.Vector3();
/** Which of the five wheels show in the picture, and which of those are near: at most the two nearest, the second only if it is about as near as the first. at: their places in G's frame. */
function sight(G, at, p, reach, view) { const e = from(G, p), inside = within(e); if (opened(e)) reach = Math.min(reach, 1400); const L = at.map(m => met(G, new THREE.Vector3().setFromMatrixPosition(m), SIZE, p, view)), line = L.map(s => s.far).sort((a, b) => a - b)[1]; return { on: L.map((s, i) => s.on && (i === 4 || !inside)), near: L.map((s, i, A) => { const first = Math.min(...A.map(q => q.far)); return s.far < reach && (s.far === first || (!sky.doors && !sky.top && s.far <= line && s.far < 2600 && s.far < 1.65 * first)); }) }; }      // an open truck shows its cabin too: that needs the room
/** Whether the eye is on the outer side of a wheel, where its face shows. */
const faces = (G, m, p) => { way.setFromMatrixPosition(m).applyMatrix4(G.matrixWorld).sub(p).negate(); return axis.setFromMatrixColumn(m, 2).transformDirection(G.matrixWorld).dot(way) > 0.12 * way.length(); };
/** Wheels and what turns with them: put(name, shape, material, places) in make() names each piece once; places are PLACES.road, with or without the spare. Drawn in full near
 *  the eye, in a plain cut further off, not at all outside the picture. */
export function inCuts(G, make) {
  const pairs = [], hubs = PLACES.still.map(m => m.clone()), all = [...hubs, PLACES.spare]; let n = 0, was = '';
  const take = (tail) => { n = 0; make((name, g, m, at) => { const o = many(G, name + tail, g, m, at); (pairs[n++] ||= { at: at.map(a => a.clone()), who: at.map(a => a.wheel ?? 4), rest: at, cut: [] }).cut.push(o); return o; }); };
  take(''); coarser(0.4, () => take(' far'));
  const lay = (s) => { for (const { at, who, cut } of pairs) cut.forEach((o, plain) => { let c = 0; at.forEach((m, i) => { if (s.on[who[i]] && s.near[who[i]] === !plain) o.setMatrixAt(c++, m); }); o.count = c; o.visible = c > 0; o.instanceMatrix.needsUpdate = true; }); };
  G.userData.stand = (by) => { was = ''; hubs.forEach((m, i) => m.multiplyMatrices(by[i], PLACES.still[i])); for (const { at, who, rest } of pairs) at.forEach((m, i) => { if (who[i] < 4) m.multiplyMatrices(by[who[i]], rest[i]); }); G.userData.whole(); };       // laid at once: the bake looks through no eye
  G.userData.eye = (p, reach = 3400, view = null, own = reach) => { const s = sight(G, all, p, own, view); s.on[4] &&= from(G, p).x > 3700; s.near = s.near.map((n, i) => n && faces(G, all[i], p)); const key = s.on.join() + s.near.join(); if (key !== was) { was = key; lay(s); } };
  G.userData.whole = () => { was = ''; for (const { at, cut } of pairs) for (const o of cut) { at.forEach((m, i) => o.setMatrixAt(i, m)); o.count = at.length; o.visible = true; o.instanceMatrix.needsUpdate = true; } }; G.userData.whole(); return pairs;
}
/** Where the wheels stand: on the road (turned a little, as they come to rest), the same unturned (for tires, which are flat below), and the spare. */
export const PLACES = (() => {
  const T = D.TIRE, road = [], half = new THREE.Matrix4().makeRotationY(Math.PI), lean = (a) => new THREE.Matrix4().makeRotationZ(a);
  for (const [x, z, a] of [[0, T.front, 0.4], [D.WHEELBASE, T.rear, -0.9]]) { road.push(new THREE.Matrix4().makeTranslation(x, 0, z).multiply(lean(a))); road.push(new THREE.Matrix4().makeTranslation(x, 0, -z).multiply(half).multiply(lean(a * 1.7))); }
  const spare = new THREE.Matrix4().makeTranslation(D.SPARE.x, D.SPARE.y, D.SPARE.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), still = [new THREE.Matrix4().makeTranslation(0, 0, T.front), null, new THREE.Matrix4().makeTranslation(D.WHEELBASE, 0, T.rear), null]; still[1] = new THREE.Matrix4().makeTranslation(0, 0, -T.front).multiply(half); still[3] = new THREE.Matrix4().makeTranslation(D.WHEELBASE, 0, -T.rear).multiply(half);
  for (const L of [road, still]) L.forEach((m, i) => { m.wheel = i; });       // driver's front, the other front, driver's rear, the other rear
  return { road, still, spare, mid: [...still, spare].map(m => new THREE.Vector3().setFromMatrixPosition(m)) };
})();
/** The four tires on the road. On rough ground every tire takes a shape of its own (shoeTires), so there each of them is a drawing by itself.
 *  pieces: [name, full cut, plain cut, material]. */
export function roadTires(G, pieces, close) {
  const pairs = pieces.map(([n, near, far, m]) => [close && many(G, 'tire ' + n, near, m, PLACES.still), many(G, `tire ${n} far`, far, m, PLACES.still)]), hubs = PLACES.still.map(m => m.clone()), all = [...hubs, PLACES.spare]; let was = '', own = null;
  const lay = (s) => {
    for (const L of pairs) L.forEach((o, plain) => { if (!o) return; let c = 0; if (!own) hubs.forEach((m, i) => { if (s.on[i] && (close ? s.near[i] === !plain : true)) o.setMatrixAt(c++, m); }); o.count = c; o.visible = c > 0; o.instanceMatrix.needsUpdate = true; });
    if (own) for (const o of own.children) { const { wheel, full } = o.userData; o.visible = s.on[wheel] && full === !!(s.near[wheel] && close); }
  };
  G.userData.stand = (by) => { was = ''; hubs.forEach((m, i) => m.multiplyMatrices(by[i], PLACES.still[i])); };
  G.userData.eye = (p, reach = 3400, view = null) => { const s = sight(G, all, p, reach, view), key = s.on.join() + s.near.join(); if (key !== was) { was = key; lay(s); } };
  /** Each tire as a drawing of its own, its corners moved by press(shape, wheel); null goes back to the four alike. */
  G.userData.shoe = (press) => {
    was = ''; if (own) { for (const o of own.children) o.geometry.dispose(); G.remove(own); own = null; } if (!press) return G.userData.whole();
    own = new THREE.Group(); own.name = G.name + ' shod'; for (const L of pairs) L.forEach((o, plain) => { if (o) for (let w = 0; w < 4; w++) { const g = o.geometry.clone(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(o.geometry.userData.round), 3)); g.userData = { like: o.geometry }; g.deleteAttribute('lit'); press(g, w); const q = new THREE.Mesh(g, o.material); q.name = plain ? `${o.name.replace(/ far$/, '')} ${w} far` : `${o.name} ${w}`; q.matrixAutoUpdate = false; q.matrix.copy(hubs[w]); q.frustumCulled = false; q.userData = { wheel: w, full: !plain }; own.add(q); } }); G.add(own); own.updateMatrixWorld(true); G.userData.whole();
  };
  /** All of them in both cuts, as the light is worked out. */
  G.userData.whole = () => { was = ''; for (const L of pairs) for (const o of L) if (o) { hubs.forEach((m, i) => o.setMatrixAt(i, m)); o.count = own ? 0 : 4; o.visible = !own; o.instanceMatrix.needsUpdate = true; } if (own) for (const o of own.children) o.visible = true; }; G.userData.whole();
}
/** Shapes the tires to the ground they stand on; on the flat floor they are alike. */
export function shoeTires(root, pose) { root.traverse((o) => { o.userData.shoe?.(pose.scene ? (g, w) => pressTire(g, w, pose) : null); }); }
export function buildWheels(M, { fine = 1, most = 8192, near: close = true, note } = {}) {
  const G = new THREE.Group(), { still, spare } = PLACES; G.name = 'wheels';
  // tires: the four on the road stand still on their flat, so they are not turned; the spare is round
  const t = buildTire(fine), far = farTread(), plain = farSide(), set = (m, maps, k) => { Object.assign(m, maps); m.normalScale.set(k, k); m.needsUpdate = true; }; set(M.tread, treadMaps(Math.min(4096, most)), 1); set(M.sidewall, sideMaps(Math.min(8192, most)), 1);
  const one = (name, g, m) => { const o = new THREE.Mesh(g.clone(), m); o.name = name; o.applyMatrix4(spare); G.add(o); return o; }, S = [[close && one('spare tread', t.tread, M.tread), one('spare tread far', far, M.tread)], [close && one('spare side', t.side, M.sidewall), one('spare side far', plain, M.sidewall)]];
  if (close) { const all = [...still, spare]; G.userData.eye = (p, reach = 3400, view = null) => { const s = sight(G, all, p, reach, view); const e = from(G, p); s.on[4] &&= !(e.x < 900 && e.y < 800 && Math.abs(e.z) - 900 < 1.2 * (3640 - e.x)); for (const [n, f] of S) {      // from before the truck its body hides the spare
      n.visible = s.on[4] && s.near[4]; f.visible = s.on[4] && !s.near[4]; } }; G.userData.whole = () => { for (const L of S) for (const o of L) o.visible = true; }; }
  const R = new THREE.Group(); R.name = 'tire ko2'; roadTires(R, [['tread', loaded(t.tread), loaded(far), M.tread], ['side', loaded(t.side), loaded(plain), M.sidewall]], close); G.add(R);
  G.add(wheelSet(M, 'forged', { note }));
  return G;
}
/** One of Ford's two kinds of wheel, on the road and on the back. */
export function wheelSet(M, kind, { note } = {}) {
  const K = new THREE.Group(); K.name = 'wheels ' + kind; inCuts(K, (put) => rims(M, kind, put, note)); return K;
}
function rims(M, kind, put, note) {
  const { road, spare } = PLACES, all = [...road, spare];
  if (kind === 'forged') {
    put('wheel', forged(note), M.spoke, all); put('ring', beadlock(), M.forged, all); put('ring-bolts', ringBolts(), M.ringbolt, all);
    put('nuts', lugs(), M.chrome, road); put('nuts-spare', lugs(0), M.chrome, [spare]); put('washers', merge([1, 3, 5].map(k => { const [x, y] = polar(69.85, 60 * k); return facing(lathe([[[15, 78], [15, 84], [13, 86], [8, 86], [7, 80]]], { segs: fewer(20, 16) }), 78, 11).translate(x, y, 0); })), M.steel, [spare]);
    const c = cap(); put('cap-dish', c.dish, M.spoke, road); put('cap-disc', c.disc, M.grey, road); put('cap-bar', c.bar, M.forged, road); put('cap-word', c.word, M.gloss, road);
    // the spare carries the rear camera in place of the cap
    put('camera', merge([facing(lathe([[[37, 76], [36, 90], [33, 95], [27, 97], [15, 98]], [[15, 98], [14, 96], [0, 96]]], { segs: fewer(40, 16) }), 60, 0), roundBox(34, 20, 8, 4, 2).translate(0, -4, 98)]), M.trim, [spare]); put('camera-eye', facing(lathe([[[7, 102], [6, 104], [0, 105.5]]], { segs: fewer(20, 16) }), 0, 0).translate(0, -4, 0), M.gloss, [spare]);
  } else {
    put('wheel', wheel(), M.wheel, all); put('nuts', nuts(), M.chrome, all);
    put('cap', plate([[-33, -11.5], [33, -11.5], [33, 11.5], [-33, 11.5]], 3, { e: 0.8, corner: 2 }).translate(0, 0, 93), M.steel, all); put('cap-word', cap().word.translate(0, 0, 11), M.gloss, all);
  }
}
