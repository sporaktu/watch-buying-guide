// What is engraved on the Constellation's back: the word round the ring, the stamped globe with its omegas and stars, "Stainless Steel",
// and the observatory under its eight stars. Pure figures and canvas strokes, no three.js. Everything is given as seen from behind with 12
// at the top, x to the right, y up.
//
// All [R]: the globe and the observatory read off the 28's back (131.10.28.60.05.001, portrait1, 27.9 px/mm), where the medallion's sunk
// field has radius 7.4; the 25 carries the same picture at 0.892 of the size.
import { STAR } from './letters.js';

const TAU = Math.PI * 2;

// --- the globe: its own radius is 1. Read at 415 px a unit off the enlarged crop, middle at (490, 500) ---
const px = ([x, y]) => [(x - 490) / 415, (500 - y) / 415];
const BIG = [[270, 500], [232, 440], [214, 370], [226, 290], [262, 240], [320, 205], [395, 178], [480, 166], [560, 184], [622, 222], [668, 285], [690, 355], [689, 415], [668, 475], [636, 535], [604, 574],
  [650, 588], [684, 556], [702, 556], [694, 592], [658, 632], [585, 634], [515, 620], [446, 603], [448, 586], [505, 576], [560, 540], [600, 488], [617, 425], [622, 360], [608, 292], [578, 244], [530, 212], [475, 202], [408, 214], [345, 246], [303, 300], [282, 362], [278, 420], [292, 480], [318, 535], [344, 576],
  [308, 586], [248, 566], [200, 552], [174, 536], [166, 490], [158, 446], [182, 456], [196, 492], [238, 500]].map(px);
const SMALL = [[640, 634], [585, 655], [530, 720], [500, 780], [502, 832], [470, 836], [448, 822], [456, 846], [492, 862], [548, 862], [536, 836], [540, 790], [566, 730], [610, 672], [660, 634], [716, 632], [762, 660], [782, 700], [764, 762], [712, 820], [650, 850], [596, 864], [640, 866], [712, 838], [778, 776], [806, 704], [784, 650], [728, 612], [672, 612]].map(px);
const LINES = [   // meridians and the thin small omega far left, [width, points]
  [0.03, [[128, 318], [180, 284], [262, 258], [420, 240], [520, 250], [600, 272], [720, 325], [800, 385], [850, 435], [896, 500]]],
  [0.03, [[676, 145], [620, 116], [556, 104], [482, 168], [420, 222], [356, 320], [316, 390], [290, 450]]],
  [0.036, [[676, 145], [706, 190], [728, 235]]], [0.03, [[724, 335], [714, 440], [690, 560]]],
  [0.03, [[86, 458], [130, 515], [190, 580], [300, 658], [420, 704], [540, 730], [660, 722], [770, 700], [836, 664], [884, 630]]],
  [0.034, [[264, 590], [258, 690]]], [0.034, [[286, 812], [318, 868], [420, 902], [490, 862], [560, 800], [610, 730], [650, 640]]],
  [0.045, [[222, 804], [186, 752], [172, 712], [208, 694], [248, 716], [272, 764], [266, 800], [288, 822]]],
].map(([w, p]) => [w, p.map(px)]);
const GLOBE_STARS = [[...px([366, 684]), 0.155, 14], [...px([766, 300]), 0.19, 150]];

function smooth(ctx, pts, closed) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  ctx.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = 1 / 7;
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) * t, b[1] + (c[1] - a[1]) * t, c[0] - (d[0] - b[0]) * t, c[1] - (d[1] - b[1]) * t, ...c);
  }
}

/** The stamped globe, radius r, on a canvas in mm (+Y up), in the current strokeStyle and fillStyle. */
export function paintGlobe(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 0.034; ctx.beginPath(); ctx.arc(0, 0, 0.985, 0, TAU); ctx.stroke();
  for (const [w, p] of LINES) { ctx.lineWidth = w; ctx.beginPath(); smooth(ctx, p, false); ctx.stroke(); }
  for (const s of [BIG, SMALL]) { ctx.beginPath(); smooth(ctx, s, true); ctx.closePath(); ctx.fill(); }
  for (const [u, v, k, turn] of GLOBE_STARS) {
    const a = turn * TAU / 360, c = Math.cos(a) * k, s = Math.sin(a) * k;
    ctx.beginPath(); STAR.forEach(([p, q], i) => ctx[i ? 'lineTo' : 'moveTo'](u + p * c - q * s, v + p * s + q * c)); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** "Stainless Steel" in a straight line, `long` mm over all, middle at x, y. */
export function paintSteel(ctx, x, y, long) {
  ctx.save(); ctx.translate(x, y); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; ctx.font = '400 100px Jost';
  const k = long / ctx.measureText('Stainless Steel').width;
  ctx.scale(k, -k); ctx.fillText('Stainless Steel', 0, 34); ctx.restore();
}

// --- the observatory: raised plates, mm on the 28. [outline, hole?, island in the hole?]
export const FIELD = 7.4;
const curve = (pts, n = 5) => {      // a smooth line through points
  const out = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  }
  out.push(pts[pts.length - 1]); return out;
};
const rim = (a0, a1, n, r = FIELD - 0.02) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * TAU / 360; return [r * Math.cos(a), r * Math.sin(a)]; });
const deg = ([x, y]) => Math.atan2(y, x) * 360 / TAU;
const WALL_L = [-6.16, -4.1], WALL_R = [4.6, -5.8], SIDE_T = [5.78, -4.62], SIDE_B = [4.9, -5.55];
export const PLATES = [
  // the dome's left half, then the shutter and its right half, which are one plate cut by the slit's edge
  { out: [...curve([[-1.38, 3.55], [-2.1, 3.13], [-2.7, 2.62], [-3.2, 2.02], [-3.52, 1.42], [-3.7, 0.9]]), ...curve([[-3.62, 0.94], [-3.0, 1.24], [-2.3, 1.5], [-1.58, 1.69]]), [-1.5, 2.6]] },
  { out: [[-1.42, 1.74], [-1.33, 2.6], [-1.18, 3.55], [-1.1, 3.85], [-0.98, 3.98], [0.52, 4.07], [0.68, 3.99], ...curve([[0.9, 3.78], [1.5, 3.58], [2.2, 3.17], [2.9, 2.53], [3.4, 1.82], [3.72, 1.15], [3.84, 0.84]]),
    ...curve([[3.7, 0.94], [3.0, 1.28], [2.0, 1.6], [1.0, 1.78], [0.42, 1.82]]), [0.5, 2.8], [0.58, 3.45], [0.72, 3.7], [0.55, 3.88], [0.42, 3.66], [0.31, 2.8], [0.23, 1.83], ...curve([[0.0, 1.83], [-0.7, 1.8], [-1.4, 1.74]]).slice(1, -1)],
    hole: [[-1.1, 2.36], [-0.02, 2.46], [0.12, 3.62], [-0.94, 3.56]], island: [[-0.86, 2.54], [-0.16, 2.6], [-0.05, 3.42], [-0.76, 3.38]] },
  { out: [...curve([[-4.0, 0.42], [-3.68, 0.74], [-3.0, 1.09], [-2.0, 1.42], [-1.0, 1.61], [0, 1.67], [1.0, 1.61], [2.0, 1.44], [3.0, 1.1], [3.8, 0.7], [4.24, 0.32]]), [4.35, 0.05], [4.32, -0.42],
    ...curve([[4.2, -0.4], [3.9, -0.02], [3.0, 0.58], [2.0, 0.94], [1.0, 1.1], [0, 1.15], [-1.0, 1.08], [-2.0, 0.87], [-3.0, 0.45], [-3.6, 0.0], [-4.04, -0.48]]), [-4.1, -0.1], [-4.08, 0.22]] },
  { out: [...curve([[-4.08, -0.6], [-3.6, -0.15], [-3.0, 0.3], [-2.0, 0.72], [-1.0, 0.93], [0, 1.0], [1.0, 0.95], [2.0, 0.79], [3.0, 0.42], [3.9, -0.2], [4.3, -0.58]]), [4.36, -1.0], [4.22, -1.42], [3.96, -1.8],
    ...curve([[3.93, -1.1], [3.7, -0.58], [3.1, -0.1], [2.0, 0.3], [1.0, 0.46], [0, 0.5], [-1.0, 0.43], [-2.0, 0.2], [-3.0, -0.3], [-3.52, -0.75], [-3.68, -1.15]]), [-3.69, -1.82], [-3.96, -1.48], [-4.1, -1.05]] },
  { out: [...curve([[-3.5, -1.12], [-3.2, -0.66], [-2.6, -0.26], [-1.8, 0.05], [-1.0, 0.23], [0, 0.3], [1.0, 0.26], [2.0, 0.1], [3.0, -0.3], [3.52, -0.68], [3.76, -1.15]]), [3.77, -1.86], [-3.49, -2.64]] },
  { out: [[-6.63, -3.25], [4.98, -1.98], [6.2, -3.98], [6.1, -4.14], [5.0, -2.38], [-6.46, -3.62]] },     // the roof's two edges
  { out: [[-6.32, -3.86], [4.86, -2.61], [6.0, -4.3], [5.88, -4.46], [4.73, -2.78], [-6.22, -4.0]] },
  { out: [WALL_L, [4.6, -3.04], WALL_R, ...rim(deg(WALL_R), deg(WALL_L), 24).slice(1, -1)] },               // the wall and the side round the corner
  { out: [[4.9, -3.32], SIDE_T, ...rim(deg(SIDE_T), deg(SIDE_B), 4).slice(1, -1), SIDE_B] },
];
/** The eight stars over it: [x, y, radius to a point, turn in degrees anticlockwise from one point up]. */
export const SKY = [[-0.88, 6.4, 0.66, -9], [-1.75, 4.88, 0.66, 180], [1.72, 5.0, 0.62, 187], [3.98, 4.68, 0.82, 187], [-4.7, 3.66, 0.86, 185], [4.68, 2.22, 0.58, -20], [6.13, 0.66, 0.68, 188], [-6.18, 0.08, 0.84, 178]];
