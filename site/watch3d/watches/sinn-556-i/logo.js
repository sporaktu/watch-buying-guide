// Sinn's lettering, drawn here from looking at the maker's pictures: the "Sinn" script (dial, rotor, case back, crown's
// S apart) as outlines, and a plain single-stroke alphabet for the lines of capitals, which on this watch are all of
// one stroke width. Millimetres, +Y up. No three.js, so node can load it.

// The script on the dial, read on Sinn's front picture enlarged to 260 px/mm [R]. Points of closed outlines; a third
// number of 1 marks a sharp corner, the rest are joined smoothly. x from the left end of the line, y from the feet.
const PX = 260, X0 = 918, Y0 = 660;
const S = [[903, 143, 1], [868, 127], [820, 113], [755, 103], [690, 108], [638, 123], [590, 155], [558, 195], [545, 240], [555, 285], [583, 335], [620, 398], [655, 455], [674, 498], [673, 530], [655, 562], [620, 588], [575, 604], [520, 612], [460, 610], [390, 598], [320, 568], [240, 520], [195, 488], [160, 470, 1], [80, 515, 1], [125, 550], [195, 590], [270, 632], [350, 665], [430, 682], [520, 688], [600, 682], [670, 662], [725, 625], [760, 572], [771, 515], [765, 465], [740, 405], [705, 350], [665, 292], [643, 250], [642, 215], [655, 188], [685, 170], [725, 163], [775, 171], [825, 186], [866, 174]];
const I = [[891, 412], [925, 408], [957, 411], [968, 427], [948, 480], [920, 535], [893, 590, 1], [930, 574], [972, 552], [983, 567], [974, 587], [935, 612], [885, 640], [850, 656], [818, 662], [795, 652], [788, 626], [800, 582], [838, 502], [872, 430]];
const N = [[1092, 412], [1125, 408], [1160, 410], [1172, 426], [1160, 456], [1144, 488, 1], [1205, 455], [1268, 418], [1318, 407], [1350, 424], [1358, 456], [1338, 504], [1293, 583, 1], [1325, 570], [1360, 552], [1371, 567], [1360, 588], [1320, 612], [1262, 642], [1225, 658], [1193, 655], [1177, 629], [1190, 585], [1213, 545], [1241, 507, 1], [1205, 514], [1160, 538], [1112, 580], [1072, 627], [1046, 658], [1018, 662], [990, 660], [978, 645], [986, 608], [1012, 562], [1040, 512], [1074, 434]];
const NEXT = 387;           // the second n is the first moved along
const DOT = [962, 333, 42];

/** A closed outline through its points: smooth between the corners (Catmull-Rom), `k` steps to a piece. */
export function smoothLoop(P, k = 6) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const b = P[i], c = P[(i + 1) % n], a = b[2] ? b : P[(i + n - 1) % n], d = c[2] ? c : P[(i + 2) % n];
    for (let s = 0; s < k; s++) {
      const t = s / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  return out;
}

/** The script's five outlines, for a line `width` long from the S's tail to the last n (6.45 on the dial), its feet on y = 0. */
export function sinnShapes(width = 6.45) {
  const k = width / 6.45 / PX, put = p => [(p[0] - X0) * k, (Y0 - p[1]) * k];
  const dot = Array.from({ length: 28 }, (_, i) => [DOT[0] + DOT[2] * Math.cos(i / 14 * Math.PI), DOT[1] + DOT[2] * Math.sin(i / 14 * Math.PI)]);
  return [smoothLoop(S), smoothLoop(I), dot, smoothLoop(N), smoothLoop(N.map(p => [p[0] + NEXT, p[1], p[2]]))].map(l => l.map(put));
}
/** Fill the script on a canvas whose units are millimetres, its middle at the origin and its feet on y = 0. */
export function fillSinn(x, width) {
  for (const l of sinnShapes(width)) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); }
}

// ---- one-stroke letters. Each: its width and its strokes, for a capital 1 tall. M move, L line, C cubic curve.
const k = 0.5523;
const oval = (cx, cy, a, b) => ['M', cx + a, cy, 'C', cx + a, cy + k * b, cx + k * a, cy + b, cx, cy + b, 'C', cx - k * a, cy + b, cx - a, cy + k * b, cx - a, cy, 'C', cx - a, cy - k * b, cx - k * a, cy - b, cx, cy - b, 'C', cx + k * a, cy - b, cx + a, cy - k * b, cx + a, cy];
const G = {
  ' ': [0.3, []], '.': [0.04, ['M', 0.02, 0, 'L', 0.02, 0.02]], '/': [0.35, ['M', 0, 0, 'L', 0.35, 1]], '-': [0.3, ['M', 0, 0.4, 'L', 0.3, 0.4]],
  A: [0.74, ['M', 0, 0, 'L', 0.37, 1, 'L', 0.74, 0, 'M', 0.13, 0.33, 'L', 0.61, 0.33]],
  B: [0.56, ['M', 0, 0.53, 'L', 0.3, 0.53, 'C', 0.6, 0.53, 0.6, 1, 0.28, 1, 'L', 0, 1, 'L', 0, 0, 'L', 0.32, 0, 'C', 0.66, 0, 0.66, 0.53, 0.3, 0.53]],
  C: [0.66, ['M', 0.66, 0.74, 'C', 0.6, 1.08, 0, 1.12, 0, 0.5, 'C', 0, -0.12, 0.6, -0.08, 0.66, 0.26]],
  D: [0.62, ['M', 0, 0, 'L', 0, 1, 'L', 0.22, 1, 'C', 0.76, 1, 0.76, 0, 0.22, 0, 'L', 0, 0]],
  E: [0.5, ['M', 0.5, 1, 'L', 0, 1, 'L', 0, 0, 'L', 0.5, 0, 'M', 0, 0.53, 'L', 0.45, 0.53]],
  G: [0.7, ['M', 0.67, 0.75, 'C', 0.58, 1.1, 0, 1.12, 0, 0.5, 'C', 0, -0.1, 0.55, -0.1, 0.69, 0.22, 'L', 0.69, 0.48, 'L', 0.38, 0.48, 'M', 0.69, 0.3, 'L', 0.69, 0]],
  H: [0.6, ['M', 0, 0, 'L', 0, 1, 'M', 0.6, 0, 'L', 0.6, 1, 'M', 0, 0.53, 'L', 0.6, 0.53]],
  I: [0, ['M', 0, 0, 'L', 0, 1]],
  K: [0.58, ['M', 0, 0, 'L', 0, 1, 'M', 0.56, 1, 'L', 0, 0.38, 'M', 0.2, 0.6, 'L', 0.58, 0]],
  L: [0.45, ['M', 0, 1, 'L', 0, 0, 'L', 0.45, 0]],
  M: [0.76, ['M', 0, 0, 'L', 0, 1, 'L', 0.38, 0.12, 'L', 0.76, 1, 'L', 0.76, 0]],
  O: [0.78, oval(0.39, 0.5, 0.39, 0.5)],
  R: [0.58, ['M', 0, 0, 'L', 0, 1, 'L', 0.3, 1, 'C', 0.66, 1, 0.66, 0.47, 0.3, 0.47, 'L', 0, 0.47, 'M', 0.32, 0.47, 'C', 0.56, 0.47, 0.5, 0.2, 0.58, 0]],
  S: [0.56, ['M', 0.53, 0.75, 'C', 0.5, 1.08, 0.03, 1.08, 0.03, 0.75, 'C', 0.03, 0.42, 0.56, 0.6, 0.56, 0.25, 'C', 0.56, -0.08, 0.03, -0.08, 0, 0.26]],
  T: [0.62, ['M', 0, 1, 'L', 0.62, 1, 'M', 0.31, 1, 'L', 0.31, 0]],
  U: [0.6, ['M', 0, 1, 'L', 0, 0.32, 'C', 0, -0.1, 0.6, -0.1, 0.6, 0.32, 'L', 0.6, 1]],
  W: [0.96, ['M', 0, 1, 'L', 0.24, 0, 'L', 0.48, 0.96, 'L', 0.72, 0, 'L', 0.96, 1]],
  // small letters, as "Made in Germany" needs them
  a: [0.44, ['M', 0.03, 0.55, 'C', 0.07, 0.8, 0.42, 0.78, 0.42, 0.5, 'L', 0.42, 0.12, 'C', 0.42, 0.04, 0.44, 0.02, 0.47, 0.01, 'M', 0.42, 0.44, 'C', 0.3, 0.38, 0, 0.44, 0, 0.18, 'C', 0, -0.08, 0.38, -0.06, 0.42, 0.24]],
  d: [0.46, ['M', 0.46, 1, 'L', 0.46, 0, 'M', 0.46, 0.36, 'C', 0.46, 0.82, 0, 0.82, 0, 0.36, 'C', 0, -0.1, 0.46, -0.1, 0.46, 0.36]],
  e: [0.48, ['M', 0, 0.38, 'L', 0.48, 0.38, 'C', 0.46, 0.84, 0, 0.82, 0, 0.36, 'C', 0, -0.08, 0.42, -0.08, 0.46, 0.2]],
  i: [0, ['M', 0, 0, 'L', 0, 0.71, 'M', 0, 0.95, 'L', 0, 1]],
  m: [0.72, ['M', 0, 0, 'L', 0, 0.71, 'M', 0, 0.45, 'C', 0.02, 0.8, 0.36, 0.78, 0.36, 0.48, 'L', 0.36, 0, 'M', 0.36, 0.45, 'C', 0.4, 0.8, 0.72, 0.78, 0.72, 0.48, 'L', 0.72, 0]],
  n: [0.42, ['M', 0, 0, 'L', 0, 0.71, 'M', 0, 0.42, 'C', 0.02, 0.82, 0.42, 0.8, 0.42, 0.46, 'L', 0.42, 0]],
  r: [0.24, ['M', 0, 0, 'L', 0, 0.71, 'M', 0, 0.42, 'C', 0.02, 0.62, 0.1, 0.71, 0.24, 0.7]],
  y: [0.46, ['M', 0, 0.71, 'L', 0.23, 0.04, 'M', 0.46, 0.71, 'L', 0.2, -0.08, 'C', 0.15, -0.24, 0.08, -0.24, 0.02, -0.22]],
  0: [0.56, oval(0.28, 0.5, 0.28, 0.5)],
  1: [0.28, ['M', 0, 0.76, 'C', 0.14, 0.78, 0.24, 0.88, 0.25, 1, 'L', 0.25, 0]],
  2: [0.54, ['M', 0.02, 0.7, 'C', 0.02, 1.1, 0.54, 1.1, 0.54, 0.72, 'C', 0.54, 0.45, 0.06, 0.36, 0, 0, 'L', 0.55, 0]],
  3: [0.54, ['M', 0.03, 0.76, 'C', 0.06, 1.08, 0.52, 1.08, 0.52, 0.76, 'C', 0.52, 0.6, 0.4, 0.53, 0.22, 0.53, 'C', 0.42, 0.53, 0.55, 0.44, 0.55, 0.27, 'C', 0.55, -0.08, 0.03, -0.1, 0, 0.24]],
  4: [0.62, ['M', 0.44, 0, 'L', 0.44, 1, 'L', 0.3, 1, 'L', 0, 0.28, 'L', 0.62, 0.28]],
  5: [0.54, ['M', 0.5, 1, 'L', 0.1, 1, 'L', 0.04, 0.5, 'C', 0.2, 0.7, 0.55, 0.64, 0.55, 0.32, 'C', 0.55, -0.08, 0.03, -0.1, 0, 0.22]],
  6: [0.54, ['M', 0.5, 0.78, 'C', 0.44, 1.08, 0, 1.12, 0, 0.42, 'C', 0, -0.14, 0.55, -0.14, 0.55, 0.32, 'C', 0.55, 0.7, 0.06, 0.7, 0.01, 0.34]],
  7: [0.54, ['M', 0, 1, 'L', 0.54, 1, 'C', 0.34, 0.72, 0.2, 0.36, 0.17, 0]],
  8: [0.56, [...oval(0.28, 0.76, 0.24, 0.24), ...oval(0.28, 0.26, 0.28, 0.26)]],
  9: [0.54, ['M', 0.05, 0.22, 'C', 0.11, -0.08, 0.55, -0.12, 0.55, 0.58, 'C', 0.55, 1.14, 0, 1.14, 0, 0.68, 'C', 0, 0.3, 0.49, 0.3, 0.54, 0.66]],
};

function strokeGlyph(x, ch) {
  const c = G[ch][1];
  x.beginPath();
  for (let i = 0; i < c.length;) {
    if (c[i] === 'M') { x.moveTo(c[i + 1], c[i + 2]); i += 3; } else if (c[i] === 'L') { x.lineTo(c[i + 1], c[i + 2]); i += 3; } else { x.bezierCurveTo(c[i + 1], c[i + 2], c[i + 3], c[i + 4], c[i + 5], c[i + 6]); i += 7; }
  }
  x.stroke();
}
// The run of a line: each letter's middle and width, for capitals `cap` tall filling `fit` mm between the outer edges of the ink.
function run(str, cap, fit, { squeeze = 1, weight = 0.14, gap = 0.2 } = {}) {
  const w = [...str].map(c => { if (!G[c]) throw new Error(`no letter "${c}" in logo.js`); return G[c][0] * squeeze * cap + weight * cap; });
  const sum = w.reduce((a, b) => a + b, 0), g = fit ? (fit - sum) / Math.max(1, w.length - 1) : gap * cap;
  const total = sum + g * (w.length - 1), out = [];
  let at = -total / 2;
  w.forEach((v, i) => { out.push([str[i], at + v / 2, v]); at += v + g; });
  return { out, total };
}
/**
 * A straight line of type with flat ends, as print has them: `ink` is the height of the capitals from edge to edge and
 * `pen` the width of a stroke, both mm. Strokes are drawn a little long and cut off level at the top and foot.
 */
export function typeLine(x, str, ink, pen, fit, o = {}) {
  const cap = ink - pen;
  x.save(); x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 8;
  x.beginPath(); x.rect(-20, -ink / 2, 40, ink); x.clip();
  strokeLine(x, str, cap, fit, { ...o, weight: pen / cap }); x.restore();
}
/** Stroke a straight line of text, capitals `cap` tall, centred on the origin. Uses the current strokeStyle and line caps. */
export function strokeLine(x, str, cap, fit, o = {}) {
  const { squeeze = 1, weight = 0.14 } = o;
  const r = run(str, cap, fit, o);
  for (const [ch, at] of r.out) {
    x.save(); x.translate(at, -cap / 2); x.scale(cap * squeeze, cap); x.translate(-G[ch][0] / 2, 0);
    x.lineWidth = weight; strokeEven(x, ch, squeeze); x.restore();
  }
  return r.total;
}
// Stroke with a round pen under an uneven scale: the path is made scaled and stroked unscaled.
function strokeEven(x, ch, squeeze) {
  if (Math.abs(squeeze - 1) < 1e-6) { strokeGlyph(x, ch); return; }
  const c = G[ch][1], q = squeeze;
  x.scale(1 / q, 1);
  x.beginPath();
  for (let i = 0; i < c.length;) {
    if (c[i] === 'M') { x.moveTo(c[i + 1] * q, c[i + 2]); i += 3; } else if (c[i] === 'L') { x.lineTo(c[i + 1] * q, c[i + 2]); i += 3; } else { x.bezierCurveTo(c[i + 1] * q, c[i + 2], c[i + 3] * q, c[i + 4], c[i + 5] * q, c[i + 6]); i += 7; }
  }
  x.stroke();
}
/**
 * Stroke text along a circle of radius r (to the middle of the capitals), centred on clock angle `deg`, `fit` mm long.
 * Tops point outward, or to the centre with `inward`.
 */
export function strokeArc(x, str, r, deg, cap, fit, o = {}) {
  const { squeeze = 1, weight = 0.14, inward = false } = o, R = Math.PI / 180;
  const t = run(str, cap, fit, o);
  for (const [ch, at] of t.out) {
    const a = deg * R + (inward ? -1 : 1) * at / r;
    x.save();
    x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (inward ? Math.PI : 0));
    x.translate(0, -cap / 2); x.scale(cap * squeeze, cap); x.translate(-G[ch][0] / 2, 0);
    x.lineWidth = weight; strokeEven(x, ch, squeeze);
    x.restore();
  }
  return t.total;
}
