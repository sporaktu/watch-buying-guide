// Chopard's marks as shapes, traced from Chopard's own pictures. No three.js and no canvas at load, so node can check
// them. Everything is in units of the capital height, +Y up, baseline at y = 0, and comes back as contours:
//   [{ outer: [[x, y], ...], holes: [[[x, y], ...], ...] }]   fill them on a canvas (drawContours) or extrude them.
//
//   wordmark()  CHOPARD, the wide capitals of the dial, the clasp cap (f-chopard-06.jpg, 26 px a mm more than the
//               dial shows, so the letters were traced there) and, set on a curve, the rotor and bridge.
//   ALPINE      the capitals of ALPINE EAGLE on the back ring (b-chopard-04.jpg): their A has no crossbar.
//   SCRIPT      the handwritten Chopard engraved on the back ring by the crown, as strokes.
//   ROSE        the eight-pointed compass rose of the back ring, flat; case.js models the crown's own in relief.

const TAU = Math.PI * 2;
/** Points of a superellipse arc, angles in degrees anticlockwise from +x. */
const arc = (cx, cy, rx, ry, a0, a1, n = 28, e = 2.2) => Array.from({ length: n + 1 }, (_, i) => {
  const t = (a0 + (a1 - a0) * i / n) * TAU / 360, c = Math.cos(t), s = Math.sin(t);
  return [cx + rx * Math.sign(c) * Math.abs(c) ** (2 / e), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / e)];
});
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// --- CHOPARD: advance widths w and shapes, cap height 1 ---
const WM = {
  C: { w: 0.975, c: [{ outer: [...arc(0.5675, 0.5, 0.5675, 0.512, 47, 313, 40), [0.915, 0.265], ...arc(0.605, 0.5, 0.345, 0.302, 297, 63, 30), [0.915, 0.735]], holes: [] }] },
  H: { w: 1.05, c: [{ outer: [[0, 0], [0.24, 0], [0.24, 0.345], [0.805, 0.345], [0.805, 0], [1.05, 0], [1.05, 1], [0.805, 1], [0.805, 0.57], [0.24, 0.57], [0.24, 1], [0, 1]], holes: [] }] },
  O: { w: 1.135, c: [{ outer: arc(0.5675, 0.5, 0.5675, 0.512, 0, 360, 56).slice(0, -1), holes: [arc(0.5675, 0.5, 0.338, 0.306, 0, 360, 44).slice(0, -1)] }] },
  P: { w: 1.055, c: [{ outer: [[0, 0], [0.255, 0], [0.255, 0.345], [0.72, 0.345], ...arc(0.73, 0.6725, 0.325, 0.3275, -90, 90, 22), [0, 1]], holes: [[[0.255, 0.535], [0.7, 0.535], ...arc(0.7, 0.6675, 0.11, 0.1325, -90, 90, 14), [0.255, 0.8]]] }] },
  A: { w: 1.19, c: [{ outer: [[0, 0], [0.245, 0], [0.365, 0.235], [0.82, 0.235], [0.945, 0], [1.19, 0], [0.69, 1], [0.505, 1]], holes: [[[0.475, 0.43], [0.72, 0.43], [0.6, 0.665]]] }] },
  R: { w: 1.03, c: [{ outer: [[0, 0], [0.25, 0], [0.25, 0.345], [0.53, 0.345], [0.755, 0], [1.03, 0], [0.8, 0.352], ...arc(0.72, 0.6725, 0.3, 0.3275, -72, 90, 20), [0, 1]], holes: [[[0.25, 0.535], [0.7, 0.535], ...arc(0.7, 0.6675, 0.11, 0.1325, -90, 90, 14), [0.25, 0.8]]] }] },
  D: { w: 1.13, c: [{ outer: [[0, 0], [0.62, 0], ...arc(0.62, 0.5, 0.51, 0.5, -90, 90, 30), [0, 1]], holes: [[[0.25, 0.19], [0.6, 0.19], ...arc(0.6, 0.5, 0.28, 0.31, -90, 90, 24), [0.25, 0.81]]] }] },
};
const WM_GAP = [0.175, 0.14, 0.12, -0.13, 0.13, 0.16];   // between the letters on the clasp cap
/** One letter of the wordmark: { w, c }. */
export const wordmarkLetter = (ch) => WM[ch];

// --- the capitals of ALPINE EAGLE ---
export const ALPINE = {
  A: { w: 1.08, c: [{ outer: [[0, 0], [0.285, 0], [0.54, 0.61], [0.795, 0], [1.08, 0], [0.625, 1], [0.455, 1]], holes: [] }] },
  L: { w: 0.71, c: [{ outer: [[0, 0], [0.71, 0], [0.71, 0.265], [0.28, 0.265], [0.28, 1], [0, 1]], holes: [] }] },
  P: { w: 0.8, c: [{ outer: [[0, 0], [0.28, 0], [0.28, 0.3], [0.43, 0.3], ...arc(0.44, 0.65, 0.36, 0.35, -90, 90, 20, 2), [0, 1]], holes: [[[0.28, 0.54], [0.4, 0.54], ...arc(0.4, 0.645, 0.12, 0.105, -90, 90, 12, 2), [0.28, 0.75]]] }] },
  I: { w: 0.28, c: [{ outer: box(0, 0, 0.28, 1), holes: [] }] },
  N: { w: 0.9, c: [{ outer: [[0, 0], [0.27, 0], [0.27, 0.54], [0.66, 0], [0.9, 0], [0.9, 1], [0.63, 1], [0.63, 0.47], [0.24, 1], [0, 1]], holes: [] }] },
  E: { w: 0.69, c: [{ outer: [[0, 0], [0.69, 0], [0.69, 0.25], [0.28, 0.25], [0.28, 0.385], [0.64, 0.385], [0.64, 0.62], [0.28, 0.62], [0.28, 0.75], [0.69, 0.75], [0.69, 1], [0, 1]], holes: [] }] },
  G: { w: 1.03, c: [{ outer: [...arc(0.52, 0.5, 0.52, 0.515, 45, 320, 40, 2), [0.985, 0.26], [0.985, 0.57], [0.52, 0.57], [0.52, 0.35], [0.7, 0.35], ...arc(0.53, 0.5, 0.25, 0.265, 310, 52, 28, 2)], holes: [] }] },
};

const move = (list, dx, dy, k) => list.map(({ outer, holes }) => ({ outer: outer.map(([x, y]) => [dx + k * x, dy + k * y]), holes: holes.map(h => h.map(([x, y]) => [dx + k * x, dy + k * y])) }));

/**
 * CHOPARD in mm: `cap` tall, centred on the origin. track adds to every gap, in cap heights: 0 is the clasp cap's
 * spacing, 0.26 the dial's (8.38 wide at 0.86 tall).
 */
export function wordmark(cap, { track = 0 } = {}) {
  const out = []; let x = 0; const parts = [];
  [...'CHOPARD'].forEach((ch, i) => { parts.push([ch, x]); x += WM[ch].w + (i < 6 ? WM_GAP[i] + track : 0); });
  for (const [ch, at] of parts) out.push(...move(WM[ch].c, (at - x / 2) * cap, -cap / 2, cap));
  out.width = x * cap;
  return out;
}

/** Letters set on a circle: [{ ch, deg, contours }], each centred on its own origin, tops outward, deg clockwise from 12. */
export function onArc(glyphs, str, cap, r, midDeg, { gap = 0.3, space = 0.9 } = {}) {
  const adv = [...str].map(ch => (ch === ' ' ? space : glyphs[ch].w)), total = adv.reduce((a, b) => a + b, 0) + gap * (str.length - 1);
  let x = -total / 2;
  return [...str].map((ch, i) => { const mid = x + adv[i] / 2; x += adv[i] + gap; return ch === ' ' ? null : { ch, deg: midDeg + (mid * cap / r) * 360 / TAU, contours: move(glyphs[ch].c, -adv[i] / 2 * cap, -cap / 2, cap) }; }).filter(Boolean);
}

// --- the script Chopard: centre lines traced on the picture enlarged 8 times, [x, y, width], px; 313 px a mm there ---
const S = [
  [[425, 243, 15], [330, 237, 17], [230, 270, 19], [172, 330, 22], [166, 380, 24], [200, 420, 22], [262, 435, 20], [345, 420, 24], [430, 405, 30], [505, 368, 34], [568, 312, 32], [590, 268, 22], [560, 254, 20], [500, 268, 26], [420, 322, 34], [340, 396, 38], [282, 470, 38], [256, 530, 36], [266, 575, 30], [312, 594, 26], [370, 584, 26], [424, 545, 28], [456, 490, 28], [455, 443, 24], [420, 427, 20], [370, 441, 22], [330, 475, 22], [308, 520, 20]],
  [[430, 588, 34], [500, 500, 38], [585, 410, 38], [662, 325, 32], [697, 302, 24], [700, 328, 26], [660, 382, 30], [596, 432, 26]],
  [[500, 528, 22], [560, 468, 26], [606, 456, 30], [612, 484, 34], [572, 540, 36], [543, 578, 30], [562, 594, 22], [604, 578, 20], [640, 545, 20]],
  [[752, 474, 24], [695, 474, 28], [645, 527, 34], [635, 576, 32], [668, 597, 24], [718, 578, 26], [757, 520, 32], [750, 478, 26], [716, 512, 20], [784, 516, 20]],
  [[914, 402, 36], [850, 490, 38], [780, 590, 36], [694, 680, 34]],
  [[826, 510, 20], [885, 474, 26], [914, 488, 32], [882, 540, 36], [853, 580, 30], [872, 596, 22], [922, 576, 20]],
  [[1078, 470, 26], [1012, 474, 28], [952, 530, 34], [936, 578, 32], [966, 597, 24], [1022, 574, 26], [1082, 510, 30]],
  [[1112, 470, 32], [1072, 530, 36], [1046, 580, 30], [1066, 597, 22], [1110, 575, 20], [1152, 505, 22], [1184, 446, 30], [1200, 478, 28], [1222, 488, 30], [1182, 540, 36], [1152, 580, 30], [1174, 597, 22], [1214, 578, 20]],
  [[1378, 474, 24], [1304, 480, 28], [1244, 536, 34], [1230, 580, 32], [1262, 597, 24], [1322, 572, 26], [1384, 500, 30]],
  [[1546, 302, 32], [1460, 412, 36], [1382, 512, 38], [1332, 584, 32], [1350, 602, 24], [1402, 576, 22], [1441, 514, 18]],
];
const S_K = 313, S_MID = [860, 440];
/** The script as strokes in mm, centred: [[ [x, y, width], ... ], ...]; 4.4 wide at scale 1, its size on the watch. */
export const SCRIPT = S.map(s => s.map(([x, y, w]) => [(x - S_MID[0]) / S_K, -(y - S_MID[1]) / S_K, w / S_K]));

/** Draw the script on a millimetre canvas (kit/type.js mmCanvas) in the current stroke colour, baseline along +x. */
export function drawScript(x, scale = 1) {
  x.save(); x.scale(scale, scale); x.lineCap = 'round'; x.lineJoin = 'round';
  for (const s of SCRIPT) {
    const at = (i) => s[Math.min(s.length - 1, Math.max(0, i))];
    for (let i = 0; i < s.length - 1; i++) {                                 // Catmull-Rom, in short pieces so the width can change
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], N = 8;
      let p = b;
      for (let j = 1; j <= N; j++) {
        const t = j / N, q = [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
        x.lineWidth = (p[2] + q[2]) / 2; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); p = q;
      }
    }
  }
  x.restore();
}

/** Fill contours on a millimetre canvas in the current fill colour. */
export function drawContours(x, list) {
  for (const { outer, holes } of list) {
    x.beginPath();
    for (const ring of [outer, ...holes]) { ring.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }
    x.fill('evenodd');
  }
}

/** The back ring's compass rose, point radius r (1.15 on the watch): dark star with eight bright slits. */
export function rose(r) {
  const k = r / 44.5, p = (a, b) => [a * k, b * k], out = [];
  const spin = (pts, q) => pts.map(([a, b]) => (q === 0 ? [a, b] : q === 1 ? [b, -a] : q === 2 ? [-a, -b] : [-b, a]));
  const outer = [];
  for (let q = 0; q < 4; q++) outer.push(...spin([p(-1.6, 45), p(1.6, 45), p(8.7, 20.8), p(31, 32.2), p(33, 30), p(20.8, 8.7)], q));
  const holes = [];
  for (let q = 0; q < 4; q++) for (const s of [-1, 1]) holes.push(spin([p(s * 2.6, 22), p(s * 2.6, 7.5), p(s * 6.2, 9.5)], q));
  out.push({ outer, holes });
  return out;
}
