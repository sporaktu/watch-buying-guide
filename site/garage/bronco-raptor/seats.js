// The seats: two in front, the bench behind with its folding middle. Places and sizes are solved from Ford's own inside pictures of the 2026 truck
// (their camera worked out, points seen in two or more of them put where the lines of sight meet) [M]; [E] is an estimate. x back, y up, z to the driver's side.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, roundBox, bolt, loft, tube, sweep, merge } from '../shapes.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import { panel, knots, step, mirrorZ, frame } from '../panel.js';
import { drape, stand, circle, dense, ready } from '../bag.js';
import { skin, band, eased, flipU, whole } from '../upholstery.js';
import { mark as marks } from '../marks.js';
import { detail, fewer } from '../detail.js';

const mark = (name, o) => merge(marks(name, o));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Cuts covers out of a skin: P the outline in (u, v). */
const cover = (B, surf, z0, { side = 1, du = 15, dv = 20 } = {}) => (P, m, o = {}) => {
  const u = P.map(p => p[0]), v = P.map(p => p[1]); B.add(panel({ surf, outline: P, ku: knots(Math.min(...u) - 1, Math.max(...u) + 1, du), kv: knots(Math.min(...v) - 1, Math.max(...v) + 1, dv), gap: 0.8, roll: 5, rollSteps: 3, flange: 9, side, corner: 14, steps: 5, note: B.note, ...o }).translate(0, 0, z0), m);
};

/** What lies under the covers: a skin a little lower down, so that no seam lets the light through. */
const under = (B, surf, z0, w, v0, v1, m = 'seam', cut = 0) => { const deep = detail.k < 0.3 ? 15 : 5, f = { p: [0, 0, 0], n: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] }, E = surf.end; void w; B.add(panel({ surf: (u, v, o) => { frame(surf, u, v, 1, f); o[0] = f.p[0] - f.n[0] * deep; o[1] = f.p[1] - f.n[1] * deep; o[2] = f.p[2] - f.n[2] * deep; return o; }, outline: cut ? [[-E, v0, 0], [E, v0, 0], [E, 980, 0], [cut, 980, 0], [cut, v1, 0], [-cut, v1, 0], [-cut, 980, 0], [-E, 980, 0]] : [[-E, v0, 0], [E, v0, 0], [E, v1, 0], [-E, v1, 0]], ku: knots(-E, E, 30), kv: knots(v0, v1, 34), gap: 1, roll: 0.5, rollSteps: 1, flange: 0.5, corner: 0 }).translate(0, 0, z0), m); };
/** The cloth in a front seat's back: straight sides, a round foot, a flat arch on top; its right half from the foot up [M]. */
const INSERT = [[28, 583], [70, 592], [108, 612], [131, 640], [139, 662], [144, 730], [146, 790], [144, 812], [136, 829], [120, 844], [98, 857], [64, 866], [24, 870]];
/** A front seat, its middle at z0; out: +1 where its outer side looks to the driver's door. */
const clamp01 = (t) => Math.max(0, Math.min(1, t));
export function frontSeat(B, z0, out) {
  // ---- the back
  const back = skin({ path: [[380, 1724, 380], [413, 1725, 413], [520, 1731, 520], [646, 1743, 646], [725, 1774, 725], [807, 1809, 807], [860, 1833, 860], [930, 1860, 930], [996, 1885, 996], [1050, 1908, 1050]],
    swell: [[380, 74], [430, 86], [554, 104], [650, 94], [760, 60], [845, 34], [919, 44], [975, 36], [1010, 22], [1050, 18]], rise: [128, 214], crest: 229, R: 34, deep: (v) => 64 + 26 * step(400, 620, v) - 22 * step(860, 1000, v), crown: 5,
    top: { from: 972, to: 130, high: (a) => 1000 + 38 * step(96, 178, a) - 46 * step(190, 300, a) } }), E = back.end, W = E - 98, put = cover(B, back, z0), both = (P, m, o) => { put(P, m, o); put(flipU(P), m, o); };
  put(whole(INSERT.map(([u, v]) => [u, v, 0])), 'seatcloth', { lift: -2, roll: 1.5, flange: 3 });
  put(whole([...INSERT.slice(9).reverse().map(([u, v]) => [u, v + 3, 0]).filter(p => p[0] < 128), [130, 834, 4], [118, 984, 6], [116, 1101, 0]]), 'seatsuede');
  both([[148, 811, 6], [229, 857, 12], [285, 878, 10], [E, 884, 0], [E, 984, 0], [W, 984, 0], [W, 1101, 0], [118, 1101, 0], [119, 984, 4], [133, 832, 6]], 'seathide');
  both([[139, 399, 6], [235, 402, 20], [300, 420, 20], [E, 430, 0], [E, 880, 0], [284, 874, 10], [229, 853, 12], [147, 805, 6], [140, 648, 6]], 'seathide');
  put(whole([[137, 399, 6], [137, 646, 0], ...INSERT.slice(0, 4).reverse().map(([u, v]) => [u, v - 3, 0])]), 'seathide');
  const sew = (surf, P, o = {}) => { const { m = 'stitch', ...r } = o; if (detail.k > 0.3) for (const s of [1, -1]) B.add(band(surf, P.map(([u, v]) => [s * u, v]), r).translate(0, 0, z0), m); };
  sew(back, eased([[150, 1060], [160, 1012], [205, 975], [226, 922], [196, 868], [133, 838]], 22), { wide: 12 });
  sew(back, eased([[226, 868], [229, 780], [228, 640], [226, 520], [214, 420]], 60), { wide: 12 });
  sew(back, eased([[E - 94, 872], [E - 92, 700], [E - 94, 440]], 40), { wide: 4, m: 'stitchorange' });
  under(B, back, z0, E - 2, 398, 900); under(B, back, z0, E - 2, 900, 1096, 'seathide', W - 4);
  // the side is flat there: a strip of hide behind the seam between side and shoulder
  for (const q of [1, -1]) { const g = plate([[1866, 940, 0], [1936, 940, 0], [1951, 985, 0], [1874, 985, 0]], 3, { e: 0.3, n: 1, back: true }).translate(0, 0, 257.5); B.add((q > 0 ? g : mirrorZ(g)).translate(0, 0, z0), 'seathide'); }
  // the mark is pressed into the cover: its edges stand out a hair [R]
  B.add(drape(mark('RAPTOR', { size: 21, t: 1.1, e: 0.5, n: 1 }).translate(0, 938 - 12, 0), back).translate(0, 0, z0), 'seatmark');
  // ---- behind: leather above, and below it the moulded shell with its lattice for hooks and a net pocket under it [R]
  const LL = [0, 0, 0], RR = [0, 0, 0], AA = [0, 0, 0], CC = [0, 0, 0], QQ = [0, 0, 0], hull = (u, v, o) => { const s = clamp01((u + 262) / 524), y = Math.max(399, Math.min(1101, v)), t = step(930, 1101, y); back(-E, y, LL); back(E, y, RR); back(-E, 1101, AA); back(E, 1101, CC); back((2 * s - 1) * E, 1101, QQ); for (let i = 0; i < 3; i++) o[i] = LL[i] + (RR[i] - LL[i]) * s + t * (QQ[i] - AA[i] - (CC[i] - AA[i]) * s); o[0] += 10 * (1 - (2 * s - 1) ** 2) * (1 - t); return o; };
  const rear = (u, v, o) => { let y = v, q = u; for (let k = 0; k < 5; k++) { hull(q, y, o); y += v - o[1]; q += u - o[2]; } return hull(q, y, o); };
  // the cover's own edges, joined behind: down both sides and along the top, so the back is one closed body
  cover(B, hull, z0, { side: -1, du: 30, dv: 24 })([[-262, 399, 0], [262, 399, 0], [262, 1101, 0], [-262, 1101, 0]], 'seathide', { gap: 0, roll: 0.6, rollSteps: 1, flange: 1, corner: 0 });
  { const hole = [], cell = (x0, x1, y0, y1) => [[x0, y0, 4], [x1, y0, 4], [x1, y1, 4], [x0, y1, 4]], shell = (u, v, o) => { rear(u, v, o); o[0] += 13; return o; };
    if (detail.k > 0.5) for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const w = 43, x = (c - 3) * w, y = 852 - r * 37, k = r > 2 ? 3.4 - (r - 2) * 0.55 : 3.5; if (Math.abs(c - 3) <= k) hole.push(cell(x - 18, x + 18, y - 30, y)); } hole.push([[-160, 632, 8], [-116, 492, 20], [116, 492, 20], [160, 632, 8]]);
    const P = [[-250, 640, 40], [-206, 420, 40], [206, 420, 40], [250, 640, 40], [252, 806, 40], [176, 892, 34], [-176, 892, 34], [-252, 806, 40]];
    B.add(drape(plate(dense(P, 60), 15, { e: 2.5, n: 2, holes: hole }), (u, v, o) => { shell(u, v, o); o[0] -= 14; return o; }, -1).translate(0, 0, z0), 'cabin'); B.add(panel({ surf: (u, v, o) => { rear(u, v, o); o[0] += 3; return o; }, outline: P.map(([x, y, r]) => [x * 0.95, 650 + (y - 650) * 0.95, r]), ku: knots(-240, 240, 60), kv: knots(430, 880, 60), gap: 0, roll: 1, rollSteps: 1, flange: 1, side: -1, note: B.note }).translate(0, 0, z0), 'dark');
    const cord = (u, v) => { const o = [0, 0, 0]; shell(u, v, o); return V3(o[0] + 12, o[1], o[2] + z0); }; B.add(tube([-150, -75, 0, 75, 150].map(u => cord(u, 646 + 8 * (u / 150) ** 2)), 3, { r: 60, n: 7 }), 'accent');
    B.add(panel({ surf: (u, v, o) => { shell(u, v, o); o[0] -= 4; return o; }, outline: [[-168, 640, 10], [-120, 486, 26], [120, 486, 26], [168, 640, 10]], ku: knots(-170, 170, 30), kv: knots(480, 645, 30), gap: 0, roll: 0.5, rollSteps: 1, flange: 1, side: -1, note: B.note }).translate(0, 0, z0), 'net');
    if (detail.k > 0.5) for (const [u, v] of [[-196, 846], [196, 846], [-206, 700], [206, 700], [-130, 470], [130, 470]]) B.add(stand(bolt(7, 3, { sides: 12, socket: 3 }), shell, u, v, -1).translate(0, 0, z0), 'gloss'); }
  // ---- head restraint on two posts
  headrest(B, z0, { foot: 1010, top: 1234, half: [90, 116, 122, 114, 92], front: [1847, 1828], rear: [1926, 1938] });
  for (const s of [-1, 1]) B.add(tube([V3(1893, 965, z0 + s * 62), V3(1889, 1040, z0 + s * 62)], 6.5, { n: 12 }), 'chromed');
  // ---- the cushion: v runs from the front edge's foot over the top to the back
  const seat = skin({ path: [[0, 1192, 392], [60, 1186, 452], [105, 1187, 497], [140, 1197, 530], [172, 1222, 551], [260, 1308, 536], [345, 1392, 515], [485, 1530, 485], [580, 1622, 452], [700, 1735, 412]],
    swell: [[0, -12], [90, -10], [150, 10], [210, 46], [290, 80], [420, 88], [520, 62], [600, 18], [700, 0]], rise: [128, 206], crest: 222, R: 40, deep: 96, crown: 4 }), T = seat.end, lay = cover(B, seat, z0, { side: 1 }), pair = (P, m, o) => { lay(P, m, o); lay(flipU(P), m, o); };
  // the middle is of the ribbed cloth, with a smooth tongue in it that comes up over the front edge [R]
  lay([[-121, 2, 0], [-66, 2, 0], [-61, 175, 6], [-52, 335, 30], [52, 335, 30], [61, 175, 6], [66, 2, 0], [121, 2, 0], [138, 180, 20], [168, 465, 30], [90, 486, 60], [-90, 486, 60], [-168, 465, 30], [-138, 180, 20]], 'seatcloth', { lift: -1.5, roll: 1.5, flange: 3 });
  lay([[-65, 2, 0], [65, 2, 0], [60, 175, 6], [51, 333, 30], [-51, 333, 30], [-60, 175, 6]], 'seathide');
  pair([[122, 2, 0], [T, 2, 0], [T, 560, 0], [240, 566, 30], [186, 556, 10], [169, 466, 6], [139, 180, 20]], 'seathide');
  lay([[-168, 470, 20], [-90, 490, 60], [90, 490, 60], [168, 470, 20], [188, 560, 10], [210, 690, 0], [-210, 690, 0], [-188, 560, 10]], 'seathide');
  sew(seat, eased([[190, 552], [208, 500], [220, 420], [221, 300], [212, 200], [176, 128], [150, 40]], 50), { wide: 12, side: 1 });
  sew(seat, eased([[T - 92, 540], [T - 90, 300], [T - 92, 30]], 60), { wide: 4, m: 'stitchorange' });
  // ---- what carries it: side shield with the switches, rails, feet
  const P = [[1236, 412, 24], [1290, 440, 20], [1560, 444, 24], [1700, 470, 30], [1742, 436, 22], [1720, 372, 26], [1600, 336, 20], [1300, 330, 30], [1232, 366, 24]];
  for (const s of [1, -1]) { const g = plate(P, 26, { e: 7, n: 3, back: true }).translate(0, 0, 246), k = s > 0 ? g : mirrorZ(g); B.add(k.translate(0, 0, z0), 'cabin'); }
  if (detail.k > 0.5) { const S = (g, m) => { const h = out > 0 ? g : mirrorZ(g); B.add(h.translate(0, 0, z0), m); }; S(plate([[1392, 382, 6], [1470, 382, 6], [1470, 398, 6], [1392, 398, 6]], 9, { e: 3 }).translate(0, 0, 272), 'coarse'); S(plate([[1494, 376, 5], [1510, 374, 5], [1524, 406, 5], [1508, 408, 5]], 10, { e: 3 }).translate(0, 0, 272), 'coarse'); S(plate(circle(1562, 390, 15, 28), 7, { e: 3 }).translate(0, 0, 272), 'coarse'); }
  B.add(roundBox(500, 60, 440, 10, 2).translate(1480, 372, z0), 'cabin');
  // the cushion's foot, seen from the open door
  B.add(roundBox(110, 12, 500, 5, 2).translate(1248, 393, z0), 'seathide');
  for (const s of [-1, 1]) { B.add(roundBox(560, 34, 46, 6, 2).translate(1500, 300, z0 + s * 200), 'iron2'); for (const x of [1262, 1740]) B.add(roundBox(70, 150, 52, 8, 2).translate(x, 216, z0 + s * 200), 'cabin'); }
  // the buckle on its stalk, on the inner side
  buckle(B, V3(1557, 540, z0 - out * 237), V3(1600, 360, z0 - out * 232));
}
/** A head restraint: five cuts up its height, each a rounded block; its front has a sewn-in panel. */
function headrest(B, z0, { foot, top, half, front, rear, r = 34 }) {
  // a block with its corners rounded off: 46 mm seen from the front, more from the side
  const H = (t) => { const k = t * 4, i = Math.min(3, Math.floor(k)); return half[i] + (half[i + 1] - half[i]) * step(0, 1, k - i); }, m0 = fewer(5, 2), k = half[2] / 122, rc = Math.min(46 * k, 0.34 * (top - foot)), L = [], cut = (y, e) => { const t = (y - foot) / (top - foot), x0 = front[0] + (front[1] - front[0]) * t, x1 = rear[0] + (rear[1] - rear[0]) * t, m = (x0 + x1) / 2, w = Math.max(H(t), half[2] * 0.86) - rc * (1 - e), d = (x1 - x0) / 2 * (1 - 0.66 * (1 - e)); L.push([[m - d, y, z0 - w * 0.94], [m - d, y, z0 + w * 0.94], [m + d * 0.4, y, z0 + w], [m + d, y, z0 + w * 0.82], [m + d, y, z0 - w * 0.82], [m + d * 0.4, y, z0 - w]]); };
  for (let i = 0; i <= m0; i++) { const a = Math.PI / 2 * i / m0; cut(foot + rc * (1 - Math.cos(a)), Math.sin(a)); } for (const t of [0.35, 0.5, 0.65]) cut(foot + (top - foot) * t, 1); for (let i = m0; i >= 0; i--) { const a = Math.PI / 2 * i / m0; cut(top - rc * (1 - Math.cos(a)), Math.sin(a)); }
  B.add(loft(L, { r, steps: fewer(5, 2) }), 'seathide');
  if (detail.k > 0.3) { // the thread lies on the block's own front: as wide and as deep as the cut at that height, round at its edges
    const f = (u, v, o) => { const t = (v - foot) / (top - foot), q = Math.max(0, Math.min(v - foot, top - v)), e = q < rc ? Math.sin(Math.acos(1 - q / rc)) : 1, x0 = front[0] + (front[1] - front[0]) * t, x1 = rear[0] + (rear[1] - rear[0]) * t, w = (Math.max(H(t), half[2] * 0.86) - rc * (1 - e)) * 0.94, a = Math.min(r, Math.max(0, Math.abs(u) - (w - r))); o[0] = (x0 + x1) / 2 - (x1 - x0) / 2 * (1 - 0.66 * (1 - e)) + r - Math.sqrt(r * r - a * a); o[1] = v; o[2] = u; return o; }, h = top - foot; B.add(band(f, eased([[-84 * k, top - h * 0.16], [-80 * k, foot + h * 0.32], [-66 * k, foot + h * 0.12], [66 * k, foot + h * 0.12], [80 * k, foot + h * 0.32], [84 * k, top - h * 0.16]], 22), { wide: 11, lift: 1.5 }).translate(0, 0, z0), 'stitch'); }
}
/** A belt's buckle: black body, red press at its end. */
function buckle(B, p, foot) {
  const d = p.clone().sub(foot).normalize(), m = new THREE.Matrix4().makeBasis(V3(0, 0, 1).cross(d).normalize().multiplyScalar(-1), d, V3(0, 0, 1)).setPosition(p), at = (g, k) => B.add(g.applyMatrix4(m), k); at(roundBox(52, 70, 24, 6, 3).translate(0, -36, 0), 'cabin'); at(roundBox(44, 12, 19, 3, 2).translate(0, -2, 0), 'press'); at(roundBox(30, 2, 3, 0.8, 1).translate(-3, 4.4, 0), 'dark'); B.add(sweep(roundPoly([[-15, -3, 2], [15, -3, 2], [15, 3, 2], [-15, 3, 2]], 1, 2), [p.clone().addScaledVector(d, -68), foot], { up: [1, 0, 0] }), 'cabin');
}

/** The bench: two backs, the middle with its arm rest, one cushion in two parts. */
export function rearSeat(B) {
  for (const s of [1, -1]) {
    const z0 = s * 335, back = skin({ path: [[440, 2446, 440], [555, 2470, 555], [673, 2502, 673], [780, 2536, 780], [895, 2572, 895], [990, 2602, 990], [1050, 2620, 1050]], swell: [[440, 30], [560, 34], [700, 30], [850, 20], [960, 14], [1050, 8]], rise: [140, 214], crest: 218, R: 22, deep: 74, crown: 5, top: { from: 985, to: 110, high: (a) => 1034 - 16 * step(150, 260, a) } }), E = back.end, put = cover(B, back, z0, { du: 18, dv: 24 }), both = (P, m, o) => { put(P, m, o); put(flipU(P), m, o); };
    put(whole([[128, 474, 14], [130, 560, 10], [112, 895, 26]]), 'seatcloth', { lift: -1.5, roll: 1.5, flange: 3 }); put(whole([[113, 899, 20], [128, 960, 6], [96, 1000, 10], [92, 1094, 0]]), 'seatsuede');
    both([[130, 430, 0], [E, 430, 0], [E, 1094, 0], [94, 1094, 0], [98, 1002, 10], [130, 961, 6], [115, 897, 16], [132, 560, 10]], 'seathide'); put([[-128, 430, 0], [128, 430, 0], [127, 470, 12], [-127, 470, 12]], 'seathide');
    under(B, back, z0, 0, 432, 1090);
    if (detail.k > 0.3) { for (const q of [1, -1]) { B.add(band(back, eased([[150, 1050], [172, 1000], [190, 940], [140, 890]], 24).map(([u, v]) => [q * u, v])).translate(0, 0, z0), 'stitch'); B.add(band(back, eased([[206, 860], [208, 660], [204, 450]], 40).map(([u, v]) => [q * u, v])).translate(0, 0, z0), 'stitch'); } B.add(band(back, [[-124, 673], [124, 673]], { wide: 5, lift: -1 }).translate(0, 0, z0), 'seam'); }
    headrest(B, z0, { foot: 1046, top: 1242, half: [74, 88, 90, 84, 70], front: [2596, 2612], rear: [2676, 2694], r: 28 }); for (const q of [-1, 1]) B.add(tube([V3(2652, 1000, z0 + q * 48), V3(2648, 1070, z0 + q * 48)], 6, { n: 10 }), 'chromed');
    const seat = skin({ path: [[0, 2032, 372], [70, 2026, 440], [110, 2034, 480], [150, 2066, 508], [260, 2174, 514], [420, 2332, 500], [560, 2470, 478]], swell: [[0, 0], [150, 8], [260, 22], [420, 24], [560, 10]], rise: [150, 222], crest: 232, R: 26, deep: 90, crown: 5 }), T = seat.end, lay = cover(B, seat, z0, { du: 18, dv: 24 }), pair = (P, m) => { lay(P, m); lay(flipU(P), m); };
    lay(whole([[136, 150, 12], [142, 420, 26]]), 'seatcloth', { lift: -1.5, roll: 1.5, flange: 3 }); lay(whole([[138, 2, 0], [137, 146, 8]]), 'seathide'); lay(whole([[143, 425, 16], [150, 552, 0]]), 'seathide'); pair([[140, 2, 0], [T, 2, 0], [T, 552, 0], [152, 552, 0], [145, 424, 14], [139, 148, 8]], 'seathide');
    if (detail.k > 0.3) for (const q of [1, -1]) B.add(band(seat, eased([[216, 540], [222, 400], [222, 200], [200, 110], [190, 20]], 50).map(([u, v]) => [q * u, v]), {}).translate(0, 0, z0), 'stitch');
    // it stands free on two thin legs in front, on hinges behind [P]
    B.add(roundBox(440, 92, 500, 22, 3).translate(2262, 416, z0), 'seathide'); for (const q of [-176, 176]) { B.add(tube([V3(2104, 382, z0 + q), V3(2128, 148, z0 + q)], 9, { n: 10 }), 'iron2'); B.add(roundBox(58, 14, 40, 5, 2).translate(2130, 150, z0 + q), 'iron2'); B.add(roundBox(70, 70, 26, 6, 2).translate(2424, 436, z0 + q), 'iron2'); } buckle(B, V3(2404, 545, s * 118), V3(2440, 470, s * 112));
  }
  // the middle: its back holds the arm rest, folded up; a low head restraint
  const mid = skin({ path: [[430, 2440, 430], [556, 2474, 556], [700, 2514, 700], [900, 2574, 900], [1010, 2606, 1010], [1050, 2616, 1050]], swell: [[430, 0], [1050, 0]], rise: [60, 84], crest: 78, R: 12, deep: 60, top: { from: 995, to: 90, high: () => 1032 } }), put = cover(B, mid, 0, { du: 20, dv: 40 }), arm = (u, v, o) => { mid(u, v, o); o[0] -= 12; return o; };
  put(whole([[mid.end, 430, 0], [mid.end, 1080, 0]]), 'seathide'); cover(B, arm, 0, { du: 20, dv: 40 })([[-58, 585, 16], [44, 585, 16], [44, 770, 14], [62, 806, 20], [62, 985, 14], [-62, 985, 14], [-62, 660, 20]], 'seathide', { roll: 7, flange: 16 });
  if (detail.k > 0.5) B.add(drape(plate([[-10, 930, 2], [10, 930, 2], [10, 972, 2], [-10, 972, 2]], 1.6, { e: 0.5, n: 1 }), (u, v, o) => { arm(u, v, o); return o; }).translate(-1, 0, 0), 'web');
  headrest(B, 0, { foot: 1040, top: 1118, half: [72, 86, 90, 88, 74], front: [2592, 2598], rear: [2668, 2676], r: 24 }); for (const q of [-1, 1]) B.add(tube([V3(2640, 1000, q * 40), V3(2638, 1056, q * 40)], 6, { n: 10 }), 'chromed');
  B.add(roundBox(430, 110, 170, 26, 4).translate(2245, 452, 0), 'seathide');
  // carpet on their backs, with the three catches [R]
  B.add(plate([[-600, 500, 20], [600, 500, 20], [600, 1010, 30], [-600, 1010, 30]], 14, { e: 4 }).rotateY(Math.PI / 2).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.29, 0, 0, 0)).translate(2692 - 0.29 * 1010, 0, 0), 'carpet');
}
