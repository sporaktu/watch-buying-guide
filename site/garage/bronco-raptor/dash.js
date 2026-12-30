// The dash: soft pad with its hood over the gauges, silver fascia, vents, the two screens, the row of switches on top, radio and climate, glove box,
// handles at its ends. Places are solved from Ford's inside pictures of the 2026 truck [M], sizes of small things read off photographs [R].
// Surfaces here are laid out as they are seen from the seats: u runs to the right (to the passenger's side, z = -u), v up.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, roundBox, bolt, tube, sweep, bend, merge } from '../shapes.js';
import { roundPoly, lathe } from '../../watch3d/kit/geo.js';
import { panel, knots, step, curve, mirrorZ } from '../panel.js';
import { drape, stand, circle, dense, box, facing } from '../bag.js';
import { band, eased } from '../upholstery.js';
import { mark } from '../marks.js';
import { sign } from '../signs.js';
import { word } from '../letters.js';
import { detail, fewer } from '../detail.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), fine = () => detail.k > 0.5;
/** Cuts a panel out of a surface: outline in (u, v). */
export const cut = (B, surf, P, m, { du = 30, dv = 20, fu = [], fv = [], ...o } = {}) => { const all = P.flat ? P : [...P], u = all.map(p => p[0]), v = all.map(p => p[1]); B.add(panel({ surf, outline: P, ku: knots(Math.min(...u) - 1, Math.max(...u) + 1, du, fu), kv: knots(Math.min(...v) - 1, Math.max(...v) + 1, dv, fv), gap: 0, roll: 2, rollSteps: 2, flange: 8, corner: 6, steps: 5, note: B.note, ...o }), m); };
/** A frame to build flat things in: its origin, x to the right as seen, z towards the eye, leaning back by `lean`, turned by `turn` about its y. */
export const facingBack = (x, y, z, lean = 0, turn = 0) => new THREE.Matrix4().makeRotationY(Math.PI / 2 + turn).multiply(new THREE.Matrix4().makeRotationX(-lean)).setPosition(x, y, z);
export const putter = (B, m) => (g, k, x = 0, y = 0, z = 0) => B.add(g.translate(x, y, z).applyMatrix4(m), k);

/** The silver face: leans back as it goes down, with a ledge at its foot that starts lower under the screen; at the ends it turns to the front. */
export const face = (u, v, o) => { const hi = u < 214 ? 790 : 826, k = step(205, 225, u), foot = 792 + (hi - 792) * k; o[0] = 970 + (942 - v) * 0.2 + (13 + 9 * k) * step(foot, foot - 46, v) - 58 * Math.max(0, (Math.abs(u) - 556) / 80) ** 2; o[1] = v; o[2] = -u; return o; };
/** The pad's cross sections, from under the windshield over the top to where it meets the face: over the passenger, and over the gauges [M]. */
const FLAT = [[762, 1000], [800, 1014], [880, 1014], [955, 1008], [1000, 997], [1021, 985], [1035, 971], [1031, 957], [1010, 951], [968, 948]], HOOD = [[762, 1000], [800, 1016], [900, 1028], [975, 1034], [1012, 1033], [1034, 1026], [1050, 1012], [1047, 999], [1026, 992], [884, 962]];
const PAD = (() => { const T = [0]; for (let i = 1; i < FLAT.length; i++) T.push(T[i - 1] + Math.hypot(FLAT[i][0] - FLAT[i - 1][0], FLAT[i][1] - FLAT[i - 1][1])); return { T, end: T[T.length - 1], f: [curve(FLAT.map((p, i) => [T[i], p[0]])), curve(FLAT.map((p, i) => [T[i], p[1]]))], h: [curve(HOOD.map((p, i) => [T[i], p[0]])), curve(HOOD.map((p, i) => [T[i], p[1]]))] }; })();
const hooded = (u) => step(-128, -196, u) * (1 - 0.72 * step(-560, -640, u)), short = (u) => 48 * step(60, 640, u) + 60 * step(596, 650, Math.abs(u));
export const pad = (u, v, o) => { const h = hooded(u), t = Math.max(0, Math.min(1, (v - PAD.T[2]) / (PAD.T[4] - PAD.T[2]))), side = -46 * h * Math.max(0, Math.abs(u + 384) / 206 - 0.35) ** 2 * t; o[0] = PAD.f[0](v) * (1 - h) + PAD.h[0](v) * h - short(u) * t * (1 - h) + side; o[1] = PAD.f[1](v) * (1 - h) + PAD.h[1](v) * h - 11 * step(80, 640, u) * t * (1 - h) - 26 * step(604, 660, Math.abs(u)); o[2] = -u; return o; };
const AT = (k) => PAD.T[Math.floor(k)] + (k % 1) * ((PAD.T[Math.floor(k) + 1] ?? PAD.end) - PAD.T[Math.floor(k)]);

/** An upright vent: frame, seven blades, the orange tab on the middle one, a wheel under them [R]. w and h are of the frame, its middle at 0. */
function vent(put, w = 62, h = 143) {
  const x = w / 2, y1 = h / 2, y0 = -h / 2, gy = y0 + 24;
  put(plate([[-x, y0, 10], [x, y0, 10], [x, y1, 9], [-x, y1, 9]], 5, { e: 2, n: 2, holes: [[[-x + 7, gy, 6], [x - 7, gy, 6], [x - 7, y1 - 7, 6], [-x + 7, y1 - 7, 6]]] }), 'cabin'); put(roundBox(w - 12, h - 30, 4, 1, 1), 'dark', 0, 10, -34);
  // the opening's walls, waisted where the tab is
  for (const s of [-1, 1]) put(plate([[-34, gy - 2, 0], [3, gy - 2, 0], [3, 2, 4], [-3, 6, 4], [-3, 22, 4], [3, 26, 4], [3, y1 - 5, 0], [-34, y1 - 5, 0]], 6, { e: 1.2, n: 1, back: true }).rotateY(-Math.PI / 2), 'cabin', s < 0 ? 8 - x + 5 : x - 8, 0, 0);
  const n = 7; for (let i = 0; i < n; i++) { const y = gy + 7 + i * (y1 - 14 - gy) / (n - 1), mid = i === 3; put(roundBox(w - 20, 2.6, 24, 1.1, 1).rotateX(0.10), 'cabin', 0, y, -10); if (fine()) put(roundBox(w - 28, 1, 0.8, 0.3, 1), 'bright', 0, y + 1.1, 2.2); if (mid) { put(roundBox(30, 7, 13, 2.4, 2), 'accent', 0, y, 0); put(roundBox(20, 1.6, 3, 0.7, 1), 'dark', 0, y, 6); } }
  if (fine()) for (const s of [-1, 1]) put(roundBox(1.8, h - 42, 10, 0.6, 1), 'dark', s * 12, 10, -20);
  put(roundBox(34, 9, 8, 3, 2), 'dark', 0, y0 + 12, 2.4); for (let i = -3; i <= 3; i++) put(roundBox(1.9, 6.6, 3, 0.7, 1), i === -3 || i === 3 ? 'cabin' : 'bright', i * 3.9, y0 + 12, 5.6);
}
/** A round knob with a bright collar, notched round its foot; what it says stands on its face. */
export function knob(put, x, y, r, h, name, k = 1, z = 0) {
  put(facing(lathe([[[r + 3, 0], [r + 3, 2], [r + 0.6, 3.4]], [[r + 0.6, 3.4], [r + 0.2, h - 2.4], [r - 0.6, h - 0.8], [r - 2, h]]], { segs: fewer(48, 16) }), h / 2, r - 4), 'bright', x, y, z); put(plate(circle(0, 0, r - 1.8, 40), 2, { e: 0.8, n: 2 }), 'piano', x, y, z + h - 1.6);
  if (fine()) { for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI; put(roundBox(2.4, 2, h * 0.52, 0.6, 1).rotateZ(a), 'cabin', x + (r + 1.6) * Math.cos(a), y + (r + 1.6) * Math.sin(a), z + h * 0.34); } } put(sign(name, k), 'signs', x, y, z + h + 0.7);
}

export function buildDash(B) {
  // ---- soft pad, with its double seam
  const W = 650; cut(B, pad, [[-W, 0, 0], [W, 0, 0], [W, PAD.end, 0], [-W, PAD.end, 0]], 'pad', { du: 26, dv: 15, fu: [[-160, 40, 8], [-600, 40, 5], [606, 40, 5]], fv: [[AT(6), 40, 8]], roll: 1, flange: 2, corner: 0, side: -1 });
  const seam = AT(4.55), run = [[-618, AT(3.2)], [-600, seam], [-196, seam], [-150, seam], [-104, seam], [80, seam], [560, seam], [606, AT(4.1)], [612, AT(3)]]; if (detail.k > 0.3) B.add(band(pad, eased(run, 20), { wide: 13, every: 7, side: -1 }), 'stitch');
  // ---- fascia: beside the gauges on both sides, round the screen, out to the passenger
  const R = [[-214, 940, 6], [628, 940, 6], [632, 812, 16], [520, 749, 40], [-196, 747, 14], [-232, 772, 14], [-226, 838, 10], [-213, 862, 12]], hole = (x0, x1, y0, y1, r) => box(x0, x1, y0, y1, r);
  cut(B, face, R, 'fascia', { du: 28, dv: 12, fu: [[215, 16, 5], [600, 30, 5]], fv: [[800, 30, 8]], roll: 3, holes: [hole(-133, 129, 783, 935, 7), hole(-207, -147, 798, 936, 8), hole(146, 206, 798, 936, 8), hole(549, 594, 806, 932, 8)] });
  cut(B, face, [[-628, 940, 6], [-500, 940, 6], [-503, 850, 10], [-516, 816, 16], [-632, 812, 16]], 'fascia', { du: 28, dv: 14, fu: [[-600, 30, 5]], roll: 3, holes: [hole(-594, -549, 822, 932, 8)] });
  const onFace = (u, v, lift = 0) => { const o = [0, 0, 0]; face(u, v, o); return putter(B, facingBack(o[0] + lift, o[1], o[2], 0.197, u > 400 ? 0.22 : u < -400 ? -0.22 : 0)); };
  vent(onFace(-177, 867)); vent(onFace(176, 867)); vent(onFace(571, 869), 48, 128); vent(onFace(-571, 877), 48, 112);
  // the name: orange letters in a pale edge [R]
  for (const [m, w, r] of [['whiteline', 0.55, 0.9], ['accent', -0.95, 1.5]]) B.add(drape(merge(mark('BRONCO', { size: 14, t: r, e: 0.3, n: 1, bold: w, x: 390, y: 834 })), face), m);
  // ---- the screen, in its own shallow bed
  { const put = onFace(-2, 862, -5); put(roundBox(270, 172, 8, 5, 2), 'piano', 0, 0, -4.4); const g = new THREE.PlaneGeometry(256, 156); put(g, 'screen', 0, 0, 0.1); put(new THREE.PlaneGeometry(262, 162), 'glasspane', 0, 0, 0.7); }
  // ---- gauges: a tunnel of trim, the glass at its end, the lower lip
  { const P = [[-498, 852, 16], [-470, 826, 20], [-236, 826, 20], [-214, 846, 16], [-216, 926, 26], [-252, 962, 26], [-458, 962, 26], [-494, 930, 26]], back = P.map(([u, v, r]) => [-384 + (u + 384) * 0.97 + 30, v * 0.98 + 18, r]); void back;
    const L = roundPoly(P, 0, 5), ring = (k, x, dy) => L.map(([u, v]) => [x, 894 + (v - 894) * k + dy, -(-356 + (u + 356) * k)]), rows = [ring(1.035, 992, 0), ring(1.0, 960, 0), ring(0.965, 872, 0)], pos = [], nor = [], idx = [], n = L.length; rows.forEach((r) => r.forEach((p, i) => { pos.push(...p); const c = [0, 894 - p[1], -(-356) - p[2]], l = Math.hypot(...c); nor.push(0.15, c[1] / l, c[2] / l); })); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); wound(g); B.add(g, 'cabin');
    const put = putter(B, facingBack(874, 894, 356, 0.06)), O = P.map(([u, v, r]) => [(u + 356) * 0.985, (v - 894) * 0.985, r]), q = plate(O, 3, { e: 0.6, n: 1 }), U = q.attributes.uv, S = q.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, (S.getX(i) + 143) / 286, (S.getY(i) + 70) / 140); put(q, 'gauges', 0, 0, -2); }
  // the lip under the gauges and the cover of the steering column
  B.add(roundBox(150, 22, 300, 9, 3).rotateZ(0.12).translate(944, 812, 356), 'cabin'); B.add(sweep(roundPoly([[-62, -52, 26], [62, -52, 26], [66, 30, 20], [48, 46, 18], [-48, 46, 18], [-66, 30, 20]], 0, 4), [V3(900, 742, 385), V3(1112, 842, 385)], { up: [0, 1, 0], scale: (t) => 1.12 - 0.16 * t }), 'cabin');
  // ---- under it: dark strip, knee panel, glove box
  const under = (u, v, o) => { o[0] = 1000 + 28 * step(700, 742, v) - 40 * (719 - Math.min(719, v)) / 135 - 60 * Math.max(0, (Math.abs(u) - 520) / 120) ** 2; o[1] = v; o[2] = -u; return o; };
  cut(B, under, [[-640, 806, 8], [-520, 746, 30], [520, 746, 30], [640, 808, 8], [640, 744, 20], [560, 712, 30], [-560, 712, 30], [-640, 744, 20]], 'cabin', { du: 40, dv: 10, roll: 4, flange: 10 });
  cut(B, under, [[218, 709, 6], [566, 709, 24], [600, 660, 20], [560, 588, 30], [500, 580, 30], [216, 580, 6]], 'cabin', { du: 40, dv: 24, roll: 4 }); cut(B, under, [[128, 709, 2], [212, 709, 4], [210, 580, 4], [128, 596, 2]], 'cabin', { du: 30, dv: 30, roll: 3 });
  cut(B, under, [[-566, 709, 20], [-140, 709, 2], [-140, 596, 2], [-250, 560, 20], [-540, 566, 30], [-596, 640, 20]], 'cabin', { du: 40, dv: 24, roll: 4 });
  { const put = putter(B, facingBack(966, 661, -303, 0.29)); put(plate([[-46, -14, 5], [34, -14, 5], [52, -14, 3], [36, 14, 4], [-46, 14, 6]], 5, { e: 2, n: 2 }), 'deck'); put(roundBox(46, 17, 3, 5, 2), 'dark', -18, 1, 4.6); put(facing(lathe([[[6, 0], [6, 2], [5, 2.6], [0.4, 2.6]]], { segs: 20 }), 1, 0), 'bright', -30, 1, 5.6); }
  // start button, on a plate of its own right of the wheel [M]
  { const put = putter(B, facingBack(1021, 754, 206, 0.12)); put(plate(box(-42, 40, -34, 21, 8), 10, { e: 3, n: 2 }), 'cabin', 0, 0, -8); put(facing(lathe([[[17, 0], [17, 4], [15.4, 5], [14, 4.4]]], { segs: fewer(40, 16) }), 2, 15), 'bright', 0, 0, 1.6); put(plate(circle(0, 0, 14.4, 36), 5, { e: 1.2, n: 2 }), 'piano', 0, 0, 1); put(sign('start', 0.98), 'signs', 0, 0, 6.6); put(roundBox(18, 7, 4, 3, 2), 'cabin', 25, 0, 2); }
  // lamp switch, left of the wheel [R]
  { const put = putter(B, facingBack(1004, 688, 545, 0.24, -0.1)); put(plate(box(-62, 62, -25, 25, 10), 6, { e: 2, n: 2 }), 'deck'); put(plate(box(-57, 57, -20, 20, 5), 1.4, { e: 0.5, n: 1 }), 'piano', 0, 0, 5.6); knob(put, -8, -2, 14, 12, 'fogs', 0.9, 6.4); for (const [n, x, y] of [['low', -47, 9], ['low', -47, -9], ['sun', -30, 14], ['off', 24, 12], ['side', 24, 4], ['autolamp', 24, -4], ['low', 24, -12], ['sun', 46, 9], ['sun', 46, -9]]) put(sign(n, 0.72), 'signs', x, y, 7.6); }
  climate(B); topRow(B);
  // ---- the ends: a padded handle each side, with an orange strip on its inner face [R]
  for (const s of [1, -1]) {
    // a broad strap that faces the seat: smooth on the inner half, ribbed on the outer, an orange line between
    const Q = [[905, 962], [968, 953], [991, 926], [994, 850], [976, 800], [905, 776]], strap = (z, up, a, b) => sweep(roundPoly([[-a, -b, Math.min(a, b) * 0.7], [a, -b, Math.min(a, b) * 0.7], [a, b, Math.min(a, b) * 0.7], [-a, b, Math.min(a, b) * 0.7]], 0, 3), bend(Q.map(([x, y], i) => { const n = [[0, 1], [0.4, 0.9], [0.96, 0.3], [0.99, -0.1], [0.75, -0.65], [0.2, -0.98]][i]; return [x + n[0] * up, y + n[1] * up, z]; }), 22, 4), { up: [0, 0, 1] });
    { const g = strap(s * 664, 0, 7, 22), h = strap(s * 663, 0, 22, 7), size = (q) => { q.computeBoundingBox(); return q.boundingBox.max.z - q.boundingBox.min.z; }; B.add(size(g) > size(h) ? g : h, 'grip'); }
    { const g = strap(s * 662, 6.6, 1.6, 2.6), h = strap(s * 662, 6.6, 2.6, 1.6), size = (q) => { q.computeBoundingBox(); return q.boundingBox.max.z - q.boundingBox.min.z; }; B.add(size(g) > size(h) ? g : h, 'accent'); }
    if (detail.k > 0.6) for (let i = 0; i < 17; i++) { const t = i / 16, y = 926 - 78 * t, x = 991 + 3 * t; B.add(roundBox(3, 2.2, 15, 0.8, 1).translate(x + 7.2, y, s * 675), 'grip'); }
    B.add(roundBox(120, 200, 46, 8, 2).translate(890, 868, s * 664), 'graphite'); if (detail.k > 0.6) for (const [x, y] of [[865, 945], [930, 945], [865, 790], [930, 790]]) B.add(bolt(6, 3, { sides: 12, socket: 3 }).applyMatrix4(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(x, y, s * 687)), 'dark');
    // the panel that closes the dash's end against the door
    B.add(roundBox(150, 512, 16, 6, 2).translate(772, 616, s * 744), 'cabin');
  }
  // what closes it off behind and below
  B.add(roundBox(100, 330, 1330, 20, 2).translate(800, 800, 0), 'dark'); for (const [a, b] of [[-660, -205], [505, 660]]) B.add(roundBox(150, 330, b - a, 12, 2).translate(874, 790, (a + b) / 2), 'dark'); B.add(roundBox(200, 130, 1240, 30, 2).translate(860, 610, 0), 'cabin');
  if (fine()) B.add(drape(word('AIRBAG', { o: [545, 930, 0], x: [1, 0, 0], y: [0, 1, 0], size: 4.6, rise: 0.5, sink: 0.4, mid: true, weight: 0.17, gap: 0.3 }), face), 'dark');
}
/** Turns a strip's triangles the way its normals look. */
function wound(g) { const p = g.attributes.position, n = g.attributes.normal, ix = g.index, a = V3(), b = V3(), c = V3(), m = V3(); for (let i = 0; i < ix.count; i += 3) { const [I, J, K] = [0, 1, 2].map(k => ix.getX(i + k)); a.fromBufferAttribute(p, I); b.fromBufferAttribute(p, J).sub(a); c.fromBufferAttribute(p, K).sub(a); m.fromBufferAttribute(n, I); if (b.cross(c).dot(m) < 0) { ix.setX(i + 1, K); ix.setX(i + 2, J); } } return g; }

/** Radio and climate: an eight-sided plate with four knobs and four rows of keys [M] corners, [R] keys. */
function climate(B) {
  const lean = 0.10, m = facingBack(1040, 688, 1, lean), put = putter(B, m), O = [[-60, 63, 10], [83, 64, 10], [127, 18, 14], [128, -30, 14], [105, -57, 14], [-114, -64, 14], [-138, -26, 14], [-119, 25, 14]];
  put(plate(O.map(([x, y, r]) => [x * 1.05, y * 1.07, r]), 34, { e: 6, n: 3 }), 'cabin', 0, 0, -36); put(plate(O.map(([x, y, r]) => [x * 0.955, y * 0.93, r]), 3, { e: 1.4, n: 2 }), 'deck', 0, 0, -2.4);
  knob(put, -51, 24, 15, 16, 'vol', 1.35); knob(put, 50, 24, 15, 16, 'tune', 1.35); knob(put, -95, -22, 20, 17, 'temp', 1.12); knob(put, 95, -22, 20, 17, 'tempdual', 1.12);
  const row = (y, h, L, z = 1.4) => { for (const [x, w, n, k = 1] of L) { put(plate(box(-w / 2 + 0.4, w / 2 - 0.4, -h / 2 + 0.4, h / 2 - 0.4, 1.4), 2.2, { e: 0.7, n: 1 }), 'cabin', x, y, z - 1.2); put(sign(n, k), 'signs', x, y, z + 1.3); } };
  row(31, 12, [[-20, 19, 'cam', 1.15], [0, 19, 'idle', 1.15], [20, 19, 'park', 1.15]]); row(17, 12, [[-20, 19, 'prev', 1.15], [0, 19, 'play', 1.15], [20, 19, 'next', 1.15]]); put(roundBox(62, 1.4, 1.6, 0.6, 1), 'bright', 0, 24, 1.4);
  row(-15, 13, [[-55, 27, 'maxdef', 1.2], [-31, 19, 'flow', 1.2], [-9, 23, 'auto', 1.2], [14, 19, 'recirc', 1.2], [44, 38, 'maxac', 1.25]]); row(-31, 13, [[-62, 14, 'heatwheel', 1.1], [-47, 14, 'heatseat', 1.05], [-31, 15, 'rear', 1.05], [27, 17, 'ac', 1.2], [48, 24, 'heatseat', 1.05]]); put(roundBox(136, 1.4, 1.6, 0.6, 1), 'bright', -2, -23, 1.4);
  put(roundBox(36, 12, 10, 2.4, 2), 'bright', -2, -32, 3); put(sign('fan', 1.4), 'signs', -2, -31, 8.5);
}
/** The row on top of the dash: six ribbed keys in a bed, their signs behind them on a slope [M] corners. */
function topRow(B) {
  const m = new THREE.Matrix4().makeBasis(V3(0, 0, -1), V3(-1, 0.02, 0).normalize(), V3(0.02, 1, 0).normalize()).setPosition(968, 1009, 14), put = putter(B, m), O = [[-104, -34, 6], [112, -34, 6], [152, -2, 8], [146, 24, 8], [-104, 26, 8], [-124, 0, 8]];
  put(plate(O.map(([x, y, r]) => [x * 1.06, y * 1.12, r]), 9, { e: 1.6, n: 2, holes: [O.map(([x, y, r]) => [x * 0.97, y * 0.92, r])] }), 'deck', 0, 0, -3); put(plate(O, 2, { e: 0.4, n: 1 }), 'cabin', 0, 0, -4);
  for (let i = 0; i < 6; i++) { const x = -83 + i * 35.6; put(plate(box(-16.6, 16.6, -14, 14, 3), 5, { e: 1.6, n: 2 }).rotateX(0.16), 'deck', x, -15, -2); if (fine()) for (let k = -4; k <= 4; k++) put(roundBox(1.3, 13, 1, 0.4, 1).rotateZ(-0.5).rotateX(0.16), 'dark', x + k * 2.8, -15, 3.3); put(sign(['trail', 'lockfront', 'lockrear', 'sway', 'slip', 'hazard'][i], 1.5).rotateX(0.75), 'signs', x, 10, 3.6); }
  put(roundBox(228, 22, 4, 1.6, 1).rotateX(0.75), 'cabin', 6, 11, 0.6);
  // the rail behind it for a telephone's holder, with its round socket [R]
  put(facing(lathe([[[17, 0], [17, 6], [15, 8], [0.4, 8]]], { segs: fewer(36, 14) }), 4, 0), 'deck', 40, 92, 0); put(roundBox(230, 40, 8, 3, 2), 'deck', 20, 92, -2);
}
