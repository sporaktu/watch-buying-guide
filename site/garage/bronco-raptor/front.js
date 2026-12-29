// The face of the truck: grille and its letters, headlamps, front bumper with its hooks, fog lamps, silver plate and skid. Seen from in
// front: u runs to the driver's side (z), v up. Every place is read off Ford's front picture (0.5 mm a step at 7 times its size) [R].
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, bolt, roundBox, geometry } from '../shapes.js';
import { panel, knots } from '../panel.js';
import { lathe, roundPoly } from '../../watch3d/kit/geo.js';
import { Bag, drape, dense, flipX, box, circle, facing, turnOver, stand } from '../bag.js';
import { word } from '../letters.js';
import * as D from './dims.js';

const grille = (u, v, o) => { o[0] = D.grilleX(u); o[1] = v; o[2] = u; return o; };
export const LAMP = { u: 697, v: 599, r: 116 };
const mirrored = (half) => [...half, ...flipX(half).map(([x, y, r]) => [x, y, r])];         // a half outline from the middle's foot round to its top

function buildGrille(B, note) {
  // the frame: a stepped outline, one opening that runs into both lamp rounds
  const out = mirrored([[0, 445, 0], [452, 445, 14], [498, 422, 18], [560, 424, 0], [760, 440, 40], [812, 462, 46], [829, 520, 30], [830, 640, 60], [812, 726, 30], [780, 743, 20], [0, 745, 0]].map(p => p));
  const hole = mirrored([[0, 466, 0], [446, 466, 14], [488, 452, 14], [560, 458, 14], ...circle(LAMP.u, LAMP.v, LAMP.r, 26, -112, 104), [600, 716, 10], [0, 717, 0]]);
  B.add(panel({ surf: (u, v, o) => { grille(u, v, o); o[0] -= 13 - 7 * D.smooth(745, 700, v); return o; }, outline: out, holes: [hole], ku: knots(-832, 832, 36, [[-800, 26, 6], [800, 26, 6]]), kv: knots(420, 746, 40), gap: 0, roll: 4.5, flange: 48, corner: 0, steps: 5, note }), 'face');
  // behind it all: dark
  B.add(drape(plate(dense(box(-812, 812, 420, 740), 50), 4, { e: 1, corner: 0, n: 1 }), (u, v, o) => { grille(u, v, o); o[0] += 96; return o; }), 'dark');
  // honeycomb: long six-sided cells in staggered rows above and below the letters
  const cell = (cx, cy, w = 104, h = 33, t = 3.4) => { const hex = (a, b) => [[cx - a, cy], [cx - a + b * 0.62, cy - b], [cx + a - b * 0.62, cy - b], [cx + a, cy], [cx + a - b * 0.62, cy + b], [cx - a + b * 0.62, cy + b]]; return plate(hex(w / 2 + t / 2, h / 2 + t / 2), 26, { e: 1.2, corner: 0, n: 1, holes: [hex(w / 2 - t, h / 2 - t)] }); };
  const fits = (u, v) => Math.hypot(Math.abs(u) - LAMP.u, v - LAMP.v) > LAMP.r + 6 && Math.abs(u) < 660;
  const row = (v0, n, dv) => { for (let i = -7; i <= 7; i++) for (let j = 0; j < n; j++) { const u = i * 92, v = v0 + j * dv + (i & 1 ? dv / 2 : 0); if (fits(Math.abs(u) + 40, v)) B.add(drape(cell(u, v), (a, b, o) => { grille(a, b, o); o[0] += 44; return o; }), 'mesh'); } };
  row(651, 2, 34); row(466, 3, 34);
  for (const v of [[646, 720], [450, 543]]) B.add(drape(plate(dense(box(430, 612, v[0], v[1]), 40), 3, { e: 1, corner: 0, n: 1 }), (a, b, o) => { grille(a, b, o); o[0] += 52; return o; }), 'mesh', true);
  B.add(drape(plate(box(-31, 31, 424, 545), 30, { e: 3, corner: 3 }), (a, b, o) => { grille(a, b, o); o[0] += 42; return o; }), 'trim');
  // the bar with the letters
  const back = (d) => (a, b, o) => { grille(a, b, o); o[0] += d; return o; }, arm = [[448, 571, 4], [640, 571, 0], [640, 625, 0], [448, 625, 4]];
  const rail = (y0, y1) => B.add(drape(plate(dense(box(-592, 592, y0, y1), 40), 40, { e: 2.5, corner: 1, n: 2 }), back(36)), 'mesh');
  rail(624, 645); rail(546, 571);
  for (let k = 0; k < 4; k++) for (const y of [628.5 + k * 4, 550 + k * 4.8]) B.add(drape(plate(dense(box(436, 590, y - 1, y + 1), 40), 2.2, { e: 0.7, corner: 0, n: 1 }), back(-4)), 'face', true);
  const flat = (o, h = []) => B.add(drape(plate(o, 20, { e: 2, corner: 1.2, n: 2, holes: h }), back(7)), 'face');
  flat([[-426, 546], [-382, 546], [-382, 573], [-229, 573], [-229, 600], [-382, 600], [-382, 620], [-226, 620], [-226, 645], [-396, 645], [-426, 624]]);
  flat([[-176, 546], [-38, 546], [-19, 569], [-19, 624], [-46, 645], [-176, 645], [-203, 626], [-203, 569]], [box(-171, -47, 570, 620, 1)]);
  flat([[11, 546], [42, 546], [42, 573], [184, 573], [201, 556], [201, 546], [201.5, 546], [203, 571], [183, 585], [200, 600], [200, 622], [170, 645], [11, 645]], [box(46, 164, 600, 620, 1)]);
  flat([[221, 546], [420, 546], [420, 624], [398, 645], [221, 645]], [[[259, 570], [374, 570], [374, 612], [366, 620], [259, 620]]]);
  for (let k = -11; k <= 11; k++) B.add(drape(plate(box(k * 37 - 2, k * 37 + 2, 570, 622), 20, { e: 0.8, corner: 0, n: 1 }), back(48)), 'trim');
  B.add(drape(plate(dense(box(-440, 440, 592, 597), 40), 20, { e: 0.8, corner: 0, n: 1 }), back(46)), 'trim');
  { const lens = plate(circle(-3, 598, 21, 28).map(([x, y]) => [x, 598 + (y - 598) * 1.25]), 22, { e: 5, corner: 0, n: 3 }); B.add(drape(lens, back(8)), 'gloss'); B.add(drape(plate(circle(-3, 592, 8, 20), 4, { e: 2, corner: 0, n: 2 }), back(-13)), 'lamp'); }
  // three marker lights in a housing under the frame's top edge
  { const h = [[-218, 681, 3], [-150, 681, 3], [-128, 676, 6], [-60, 676, 6], [-40, 681, 3], [0, 681, 0]], out2 = [...h, ...flipX(h).slice(1)]; const o = [...out2, [271, 717, 2], [-271, 717, 2]]; B.add(drape(plate(dense(o, 40), 46, { e: 4, corner: 2, n: 2 }), back(38)), 'face'); }
  for (const u of [-183, 0, 183]) { B.add(drape(plate([[u - 30, 684, 3], [u + 30, 684, 3], [u + 36, 709, 3], [u - 36, 709, 3]], 3, { e: 1.2, corner: 3 }), back(-7)), 'gloss'); B.add(drape(plate([[u - 17, 687, 4], [u + 17, 687, 4], [u + 24, 698, 3], [u + 24, 706, 3], [u - 24, 706, 3], [u - 24, 698, 3]], 6, { e: 3, corner: 3, n: 3 }), back(-8)), 'amber'); }
  // slats low in the opening under the frame
  for (const v of [426, 437]) B.add(drape(plate(dense(box(-470, 470, v - 1.6, v + 1.6), 40), 16, { e: 0.8, corner: 0, n: 1 }), back(48)), 'trim');
}

/** One headlamp in its own flat axes: x outwards, y up, z out of the truck; then set in the grille. */
function buildLamp(B) {
  const put = (g, m) => B.add(stand(g, grille, LAMP.u, LAMP.v, 1, 0), m, true), round = (run, segs = 72) => lathe([run], { segs });
  put(facing(round([[117, 10], [115.5, 11], [113, 6], [109, -14], [104, -20]]), 60, 0).applyMatrix4(new THREE.Matrix4()), 'gloss');
  put(facing(round(circle(94, -9, 7, 14, 90, -270).map(([r, z]) => [r, z]), 72), -9, 94), 'ring');
  put(facing(round([[106, -20], [104, -22], [90, -22], [88, -30], [82, -56], [40, -64], [0, -66]]), 80, 0), 'gloss');
  // two bright bowls, fluted as a lamp's are, with their light sources
  const bowl = (a0, a1,) => { const nr = 14, na = 44, pos = [], nor = [], uv = [], idx = [], at = (r, a) => { const x = r * Math.cos(a), y = r * Math.sin(a), k = Math.round(x / 12) * 12, f = Math.abs(x - k) / 6; return [x, y, -58 + 34 * (r / 86) ** 2 + 2.4 * f * f - 1.1 * Math.abs(Math.sin(y / 9))]; };
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const r = 10 + 76 * i / nr, a = (a0 + (a1 - a0) * j / na) * Math.PI / 180, p = at(r, a), q = at(r + 0.8, a), s = at(r, a + 0.01), u = q.map((x, k) => x - p[k]), v = s.map((x, k) => x - p[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); pos.push(...p); nor.push(...n.map(x => x / l)); uv.push(0, 0); }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); } return geometry(pos, nor, uv, idx); };
  put(bowl(17, 163), 'gloss'); put(bowl(197, 343), 'gloss');
  // the light sources: small bright cushions in the middle of each half, each tipped a little its own way so that they glint one by one
  for (const s of [1, -1]) {
    for (let j = 0; j < 3; j++) for (let i = -3; i <= 3; i++) { const x = i * 14.2, y = 31 + j * 14.5; if (Math.hypot(x, y) > 72) continue; const t = plate(box(-6.6, 6.6, -6.7, 6.7, 1.5), 7, { e: 5, corner: 1, n: 4 }); t.rotateX(-0.22 * s * (j - 0.4) + 0.12 * Math.sin(i * 5 + j * 3)).rotateY(0.16 * Math.sin(i * 7.3 + j * 2.1)); put(t.translate(x, s * y, -50 + 0.0042 * (x * x + y * y)), 'lamp'); }
    put(plate(box(-34, 34, s * 25 - 2.2, s * 25 + 2.2, 2), 12, { e: 1.5, corner: 2 }).translate(0, 0, -44), 'bulb'); put(plate(box(-66, 66, s * 18 - 3, s * 18 + 3, 2), 20, { e: 1.5, corner: 2 }).translate(0, 0, -44), 'gloss');
  }
  // a dark cup behind all of it, closed from both sides, so that no daylight shows past the bowls
  for (const inside of [0, 1]) { const cup = facing(round([[108, -10], [108, -78], [0, -80]], 40), -40, 0); put(inside ? turnOver(cup) : cup, 'dark'); }
  // clear dome over it
  put(facing(round(Array.from({ length: 9 }, (_, i) => { const r = 106 * (1 - i / 8); return [r, -6 + 14 * (1 - (r / 106) ** 2)]; }), 64), -200, 0), 'lens');
  // the amber bar that runs from the lamp into the letters
  const face = (d) => (a, b, o) => { grille(a, b, o); o[0] += d; return o; };
  B.both(drape(plate(dense([[446, 572, 5], [752, 572, 14], [768, 598, 14], [752, 624, 14], [446, 624, 5]], 30), 34, { e: 3, corner: 4, n: 2 }), face(30)), 'gloss');
  B.both(drape(plate(dense(box(449, 748, 588, 608, 3), 30), 6, { e: 3, corner: 3, n: 3 }), face(-3)), 'amber');
}

// ------------------------------------------------------------------------------------------------ bumper
/** Where the bumper's front stands: x at a place across the truck. */
const bx = D.spline([[0, -790], [250, -787], [420, -777], [577, -754], [690, -731], [806, -702], [862, -660], [902, -568], [932, -468]]), noseX = (z) => bx(Math.abs(z));
const fold = (z) => 113 + 52 * D.smooth(318, 236, Math.abs(z));                  // the silver plate's crease: low at the sides, high in the middle
const silver = (u, v, o) => { const f = fold(u), below = D.hinge(f - v, 3), low = D.hinge(78 - v, 5); o[0] = noseX(u) + 16 + 0.36 * below + 0.5 * low + 0.0012 * Math.max(0, 200 - v) ** 1.0; o[1] = v; o[2] = u; return o; };
// the skid: s runs down and back from the plate's foot
const SK = D.spline([[0, -716], [18, -706], [120, -616], [205, -533], [350, -398], [530, -226], [620, -138]]), SKY = D.spline([[0, 84], [18, 70], [120, 22], [205, -14], [350, -66], [530, -116], [620, -128]]);
const rib = (z, s) => { const a = Math.abs(z), q = (a + 48) / 97, t = Math.abs(q - Math.round(q)) * 2, w = D.smooth(262, 232, a) * D.smooth(48, 84, s); return 13 * w * D.smooth(0.34, 0.66, t); };
const skid = (u, v, o) => { const s = -v, h = rib(u, s), x = SK(s), y = SKY(s), dx = SK(s + 1) - SK(s - 1), dy = SKY(s + 1) - SKY(s - 1), l = Math.hypot(dx, dy); o[0] = x + dy / l * h + (noseX(u) - noseX(0)) * D.lerp(1, 0, D.smooth(0, 220, s)) * 0.8; o[1] = y - dx / l * h; o[2] = u; return o; };

function buildBumper(B, note) {
  const path = Array.from({ length: 65 }, (_, i) => { const z = -931 + 1862 * i / 64; return new THREE.Vector3(noseX(z), 0, z); });
  B.add(sweep(roundPoly([[-2, 281, 5], [-3, 330, 12], [8, 345, 9], [62, 347, 6], [66, 281, 4]], 6, 4), path, { up: [0, 1, 0] }), 'trim');
  // top deck behind the bar, and dark behind everything
  B.add(sweep([[40, 326], [150, 332], [150, 300], [40, 300]], path.slice(3, 62), { up: [0, 1, 0] }), 'dark');
  B.add(roundBox(120, 260, 1100, 6, 1).translate(-590, 220, 0), 'dark'); B.add(roundBox(60, 110, 1300, 6, 1).translate(-640, 380, 0), 'dark');
  // ends with the fog lamp recess
  const end = (u, v, o) => { o[0] = noseX(u) + 3 + 0.24 * (281 - v); o[1] = v; o[2] = u; return o; }, back = (d) => (u, v, o) => { end(u, v, o); o[0] += d; o[2] -= d * 0.3; return o; };
  B.both(panel({ surf: end, outline: [[598, 283, 0], [598, 137, 4], [760, 163, 0], [884, 190, 26], [922, 242, 16], [934, 283, 0]], holes: [[[613, 274, 8], [613, 188, 8], [820, 224, 14], [846, 242, 14], [850, 274, 8]]], ku: knots(590, 940, 26), kv: knots(130, 290, 30), gap: 0, roll: 3.5, flange: 46, corner: 0, note }), 'trim');
  B.both(drape(plate(dense([[600, 282], [600, 172], [824, 210], [856, 234], [856, 282]], 30), 3, { e: 1, corner: 0, n: 1 }), back(48)), 'dark');
  for (const [u, lit] of [[667, 0], [773, 1]]) {
    const o = [[u - 48, 220, 14], [u + 46, 224, 14], [u + 48, 276, 14], [u - 48, 276, 14]], i = [[u - 34, 229, 8], [u + 34, 231, 8], [u + 35, 268, 8], [u - 35, 268, 8]];
    B.both(drape(plate(dense(o, 24), 34, { e: 5, corner: 10, n: 3, holes: [i] }), back(38)), 'trim');
    if (lit) { B.both(drape(plate(i, 6, { e: 1, corner: 6 }), back(26)), 'lamp'); for (const q of [-18, 0, 18]) B.both(drape(plate(box(u + q - 6, u + q + 6, 242, 256, 3), 5, { e: 2, corner: 3 }), back(21)), 'bulb'); B.both(drape(plate(i, 3, { e: 1.2, corner: 6 }), back(8)), 'lens'); }
    else { B.both(drape(plate(i, 6, { e: 2.5, corner: 6 }), back(12)), 'trim'); }
  }
  const say = (t, u, v, size, d, m, s) => B.add(drape(word(t, { o: [s > 0 ? u : -u, v, 0], x: [1, 0, 0], y: [0, 1, 0], size, rise: 1.2, sink: 0.6, mid: true, wide: 1.1, weight: 0.22, gap: 0.42 }), s > 0 ? back(d) : (a, b, o) => { back(d)(-a, b, o); o[2] = -o[2]; return o; }), m);
  for (const s of [1, -1]) { say('RAPTOR', 667, 245, 9, 6, 'grey', s); say('RIGID', 773, 270, 5, 4, 'grey', s); }
  // winglets below the ends
  const wing = (u, v, o) => { const q = (190 - v) / 120; o[0] = noseX(u) + 34 + 26 * q; o[1] = v; o[2] = u - 14 * q; return o; };
  B.both(panel({ surf: wing, outline: [[597, 136, 6], [596, 97, 8], [622, 66, 12], [850, 91, 24], [882, 122, 20], [897, 188, 8]], ku: knots(590, 900, 30), kv: knots(60, 190, 30), gap: 0, roll: 6, flange: 60, corner: 0, note }), 'trim');
  B.both(drape(plate(dense([[616, 112], [634, 90], [834, 112], [856, 134], [864, 164], [640, 128]], 30), 3, { e: 2.4, corner: 8, n: 2 }), wing), 'grey');
  // the silver plate with the hook pockets
  const pocket = (s) => { const P = [[346, 268, 4], [346, 150, 6], [407, 134, 6], [468, 150, 6], [468, 268, 4]]; return s > 0 ? P : flipX(P); };
  const half = [[0, 77, 0], [540, 77, 10], [592, 96, 12], [600, 130, 4], [600, 279, 6], [238, 279, 4], [238, 172, 12], [0, 172, 0]];
  B.add(panel({ surf: silver, outline: mirrored(half), holes: [pocket(1), pocket(-1)], ku: knots(-602, 602, 26, [[-277, 42, 8], [277, 42, 8]]), kv: knots(75, 281, 26, [[113, 10, 4], [165, 10, 4]]), gap: 0, roll: 5, flange: 40, corner: 0, note }), 'silver');
  const deep = (d) => (u, v, o) => { silver(u, v, o); o[0] = noseX(407) + d; return o; };
  for (const s of [1, -1]) {
    B.add(drape(plate(pocket(s).map(([x, y]) => [x + Math.sign(x - s * 407) * 6, y, 0]), 3, { e: 1, corner: 0, n: 1 }), deep(54)), 'dark'); B.add(drape(plate(pocket(s).map(([x, y]) => [s * 407 + (x - s * 407) * 0.87, 206 + (y - 206) * 0.88, 5]), 12, { e: 4, corner: 5, n: 3 }), deep(50)), 'silver');
    // the hook: a cast finger that comes out, forward and down, with an eye at its root
    const H0 = -10, H = [[-712, 262, 6], [-776, 262, 16], [-812, 246, 22], [-818, 214, 20], [-806, 150, 10], [-782, 146, 10], [-776, 196, 14], [-752, 214, 18], [-712, 206, 6]].map(([x, y, r]) => [x + H0, y, r]);
    B.add(plate(H, 36, { e: 6, corner: 6, n: 3, holes: [circle(-778 + H0, 238, 9, 18)], back: true }).translate(0, 0, s * 407 - 18), 'cast');
    B.add(roundBox(14, 118, 62, 6, 2).translate(-722, 204, s * 407), 'cast');
  }
  for (const [u, v] of [[0, 142], [163, 142], [313, 134], [503, 134], [578, 146], [0, 92], [163, 92], [313, 90], [468, 90], [565, 98]]) for (const s of u ? [1, -1] : [1]) B.add(stand(bolt(8, 5, { sides: 14, socket: 3.6 }), silver, s * u, v), 'gloss');
  B.add(panel({ surf: skid, outline: [[-575, 0], [-588, -52, 20], [-566, -150, 40], [-478, -214, 40], [-388, -300, 40], [-368, -420, 30], [-366, -600, 10], [366, -600, 10], [368, -420, 30], [388, -300, 40], [478, -214, 40], [566, -150, 40], [588, -52, 20], [575, 0]], ku: knots(-590, 590, 12), kv: knots(-602, 2, 26, [[-66, 20, 5]]), gap: 0, roll: 5, flange: 22, corner: 0, note }), 'silver');
  for (const [u, s] of [[330, 150], [165, 96], [270, 190], [90, 190], [0, 96], [440, 190]]) for (const m of u ? [1, -1] : [1]) B.add(stand(bolt(7.5, 4.5, { sides: 14, socket: 3.4 }), skid, m * u, -s), u > 400 ? 'steel' : 'gloss');
  // the opening in the middle: slats, and the plain cover of the radar
  B.add(roundBox(6, 104, 190, 3, 2).translate(-712, 226, 0), 'grey'); for (let k = 0; k < 5; k++) B.add(roundBox(26, 5, 480, 2, 1).translate(-706, 186 + k * 21, 0), 'trim');
  // parking sensors and bolts on the bar
  const bar = (u, v, o) => { o[0] = noseX(u) - 2.6; o[1] = v; o[2] = u; return o; };
  for (const u of [294, 806]) { B.both(stand(plate(circle(0, 0, 15, 28), 2, { e: 0.8, corner: 0, n: 1, holes: [circle(0, 0, 12.4, 28)] }), bar, u, 311), 'grey'); B.both(stand(plate(circle(0, 0, 12, 28), 1.4, { e: 0.6, corner: 0, n: 1 }), bar, u, 311), 'trim'); }
  for (const u of [390, 512]) { B.both(stand(bolt(6.5, 5, { sides: 14, socket: 3 }), bar, u, 312), 'gloss'); B.both(bolt(6.5, 7, { sides: 14, socket: 3 }).rotateX(-Math.PI / 2).translate(noseX(u) + 34, 345, u), 'gloss'); }
}
export function buildFront(M, { note = () => {} } = {}) { const B = new Bag(M, 'front'); buildGrille(B, note); buildLamp(B); buildBumper(B, note); return B.done(); }
