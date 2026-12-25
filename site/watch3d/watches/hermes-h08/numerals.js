// The H08's figures and its lettering as outlines, in mm. No three.js, so node can check them.
//
// Figures [R]: 049628WW00_front_101 (40.03 px/mm), each turned upright, enlarged five times and laid under these outlines. All ten share
// one box, 2.57 wide and 2.58 tall, with corners of 0.76; the 0, 3, 6, 8 and 9 share one round hole of 0.845 with a flat bar across it.
// A solid runs anticlockwise, a hole clockwise, +y up, about the figure's own middle. A third number eases a corner of the metal by
// that much; the lume's edge, a frame's width further in, follows the corner itself.
const RAD = Math.PI / 180;
const A = (cx, cy, r, a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 9)); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }); };
const B = (p, q, r, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t * t * t * s[k]); });
const ease = (P, f) => { P[0][2] = P[P.length - 1][2] = f; return P; };   // both ends of an arc are corners
const turned = (loops) => loops.map((l) => l.map(([x, y, f]) => [-x, -y, f]));

const W = 1.287, H = 1.29, C = 0.76, E = W - C, G = H - C;      // the box
const HOLE = 0.845, BAR = 0.21, BA = Math.asin(BAR / HOLE) / RAD;   // the round hole; half the bar; where the bar meets the hole
const END = 0.49, EA = Math.asin(END / HOLE) / RAD;             // the cut ends of the open figures
const TR = A(E, G, C, 0, 90), TL = A(-E, G, C, 90, 180), BL = A(-E, -G, C, 180, 270), BR = A(E, -G, C, 270, 360);
const f = 0.09;

const nine = [[...BL.slice(1), ...BR, ...TR, ...TL, [-W, -BAR], ...((P) => { P[0][2] = f; return P; })(A(0, 0, HOLE, -BA, EA - 180)), [-W, -END]], ease(A(0, 0, HOLE, 180 - BA, BA), f)];
export const FIGURES = {
  0: [[...TR, ...TL, ...BL, ...BR], A(0, 0, HOLE, 360, 0).slice(1)],
  1: [[[-0.075, -H], [0.52, -H], ...A(0.43, 0.33, 0.965, 90, 168.1).map((p, i) => (i ? p : [0.52, 1.295])), [-0.075, 0.53, 0.05]]],
  2: [[[-W, -H], [W, -H], [W, -0.85], [-0.765, -0.85, f], ...A(-0.07, -0.917, 0.7, 174, 90), ...A(E, 0.54, 0.757, -90, 90), ...TL.slice(0, -1), [-W, END], ...A(-0.07, 0.145, 0.7, 150.5, 90),
    ...A(0.4, 0.539, 0.306, 90, -90), ...A(-E, 0.233 - C, C, 90, 180)]],
  3: [[...BL.slice(1), ...BR, ...TR, ...TL.slice(0, -1), [-W, END], ...((P) => { P[P.length - 1][2] = f; return P; })(A(0, 0, HOLE, 180 - EA, BA)), [-0.66, BAR], [-0.66, -BAR],
    ...((P) => { P[0][2] = f; return P; })(A(0, 0, HOLE, -BA, EA - 180)), [-W, -END]]],
  4: [[[W, H], ...TL, [-W, -0.565], [0.68, -0.565, 0.05], [0.68, -H], [W, -H]], [[-0.86, -0.1, f], ...A(0, 0, 0.86, 180, 90), [0.68, 0.86, f], [0.68, -0.1, f]]],
  5: [[[-W, H], [-W, -0.2], ...A(0.41, -0.52, 0.32, 90, -90), ...A(-0.07, -0.14, 0.7, -90, -150.5), [-W, -END], ...BL.slice(1), ...A(0.525, -0.527, 0.763, -90, 90), [-0.663, 0.238, 0.05], [-0.663, 0.845, 0.05], [W, 0.845], [W, H]]],
  6: turned(nine),
  7: [[[-1.3, H], [-1.3, 0.9], [0.72, 0.9, 0.05], ...B([0.72, 0.8], [0.72, 0.157], [-0.17, -0.1], [-0.17, -0.78]), [-0.17, -H], [0.455, -H], ...B([0.455, -0.9], [0.455, 0.05], [1.3, 0.2], [1.3, 0.72]), [1.3, H]]],
  8: [[...TR, ...TL, ...BL, ...BR], ease(A(0, 0, HOLE, 180 - BA, BA), f), ease(A(0, 0, HOLE, -BA, BA - 180), f)],
  9: nine,
};
/** Half a figure's width, for setting two side by side. */
export const halfWide = (n) => (+n === 1 ? 0.52 : W);
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4;
const clean = (l) => l.filter((p, i) => !same(p, l[(i + 1) % l.length]) || (p[2] && !l[(i + 1) % l.length][2]));
for (const k of Object.keys(FIGURES)) FIGURES[k] = FIGURES[k].map(clean);

/** A number's loops, its figures side by side about its middle. [R] 0.26 between a 1 and a 0, 0.49 between two ones */
export function number(n) {
  const s = [...String(n)], gap = s[0] === '1' && s[1] === '1' ? 0.49 : 0.27, wide = s.reduce((t, c) => t + 2 * halfWide(c), 0) + gap * (s.length - 1);
  let x = -wide / 2;
  return s.map((c) => { const m = x + halfWide(c); x = m + halfWide(c) + gap; return FIGURES[c].map((l) => l.map((p) => [p[0] + m, p[1], p[2]])); });
}

/** A loop moved d into its solid (the left of its way), its corners mitred. */
export function inset(l, d) {
  const n = l.length;
  return l.map((p, i) => {
    const a = l[(i + n - 1) % n], b = l[(i + 1) % n]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const k = d / Math.max(0.25, 1 + ux * vx + uy * vy);
    return [p[0] - (uy + vy) * k, p[1] + (ux + vx) * k, p[2]];
  });
}
/** A loop with its marked corners eased: a short curve from a point as far along the way in to one as far along the way out. */
export function eased(l, by = (p) => p[2]) {
  const n = l.length, cut = new Map();
  const walk = (i, dir, d) => { let k = i, left = d; const over = []; for (;;) { const q = l[(k + dir + n) % n], s = Math.hypot(q[0] - l[k][0], q[1] - l[k][1]); if (s >= left) return { p: [l[k][0] + (q[0] - l[k][0]) * left / s, l[k][1] + (q[1] - l[k][1]) * left / s], over }; left -= s; k = (k + dir + n) % n; over.push(k); } };
  const gone = new Set();
  l.forEach((p, i) => { const d = by(p, i); if (!d) return; const a = walk(i, -1, d), b = walk(i, 1, d); [...a.over, ...b.over].forEach((k) => gone.add(k)); cut.set(i, [0, 1, 2, 3, 4].map((j) => { const t = j / 4, u = 1 - t; return [0, 1].map((k) => u * u * a.p[k] + 2 * u * t * p[k] + t * t * b.p[k]); })); });
  return l.flatMap((p, i) => (gone.has(i) ? [] : cut.get(i) || [[p[0], p[1]]]));
}
/** Every point where a loop turns by more than 25 degrees. */
export const corners = (l) => l.map((p, i) => { const n = l.length, a = l[(i + n - 1) % n], b = l[(i + 1) % n], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) > 25 * RAD; });
export const area = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

// The words as strokes: [width, path], in the pixels of a crop of 049628WW00_front_101 at 260.2 px/mm, y down. [R]
const eLetter = (dx, dy) => { const q = (x, y) => `${x + dx} ${y + dy}`; return [
  [38, `M${q(438, 193)}L${q(630, 193)}M${q(496, 300)}L${q(575, 300)}M${q(438, 428)}L${q(630, 428)}`], [42, `M${q(628, 195)}V${231 + dy}M${q(628, 426)}V${379 + dy}`], [46, `M${q(477, 193)}V${428 + dy}`]]; };
export const HERMES = { at: [991, 390], y: 5.05, px: 260.2, strokes: [
  [39, 'M112 191H188M277 191H355M112 427H188M277 427H353'], [45, 'M151 191V427M315 191V427'], [36, 'M151 299H315'],
  ...eLetter(0, 0),
  [38, 'M727 193H865M765 308H865M727 431H800M918 431H955'], [45, 'M765 193V431'], [42, 'M865 195C945 195 945 306 865 306'], [44, 'M862 308C905 308 913 330 915 365L919 428'],
  [38, 'M1033 194H1105M1262 194H1335M1035 433H1110M1257 433H1335'], [45, 'M1073 194V433M1294 194V433'], [44, 'M1103 196L1183 388L1262 196'],
  ...eLetter(981, 4), [25, 'M1494 151L1541 157'],
  [36, 'M1880 197V244M1712 374V437'], [44, 'M1870 236C1848 206 1825 195 1795 195C1750 195 1719 215 1719 246C1719 285 1755 298 1805 308C1860 320 1892 340 1892 376C1892 415 1855 441 1805 441C1770 441 1738 424 1720 392'],
  // PARIS
  [30, 'M654 558V690M654 558H695C746 558 746 622 695 622H654M782 690L846 560L907 690M984 558V690M984 558H1026C1074 558 1074 622 1026 622H984M1030 624L1078 690M1173 558V690'],
  [28, 'M804 641H888M1340 566C1325 556 1312 555 1302 555C1281 555 1270 570 1270 584C1270 608 1290 616 1308 625C1330 637 1342 648 1342 664C1342 684 1325 694 1303 694C1289 694 1279 689 1270 681'],
] };
/** SWISS MADE: each letter as strokes in a box 1 high about its middle, and where it stands along the foot, mm from the middle. [R] the same picture */
const L = { S: 'M.29 -.33C.18 -.47 .06 -.47 0 -.47C-.17 -.47 -.27 -.36 -.27 -.24C-.27 -.06 -.1 -.04 .02 0C.18 .04 .3 .09 .3 .24C.3 .38 .18 .47 0 .47C-.14 .47 -.26 .42 -.32 .3', W: 'M-.52 -.47L-.27 .47L0 -.44L.27 .47L.52 -.47', I: 'M0 -.47V.47',
  M: 'M-.38 .47V-.47L0 .4L.38 -.47V.47', A: 'M-.42 .47L0 -.47L.42 .47M-.27 .15H.27', D: 'M-.33 -.47V.47H-.05C.48 .47 .48 -.47 -.05 -.47Z', E: 'M.32 -.47H-.28V.47H.33M-.28 -.02H.27' };
export const SWISS = { r: 15.6, cap: 0.37, pen: 0.16, letters: [['S', -1.72], ['W', -1.31], ['I', -0.92], ['S', -0.66], ['S', -0.3], ['M', 0.57], ['A', 0.98], ['D', 1.39], ['E', 1.77]].map(([c, x]) => [L[c], x]) };
