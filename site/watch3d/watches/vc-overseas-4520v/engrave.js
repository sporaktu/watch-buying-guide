// Lettering and canvases shared by every part that carries print or engraving. The page has no condensed grotesque, and
// the maker's name is set in one, so the letters are drawn here as strokes: one skeleton per letter, any weight and any
// width. `round: true` gives the round-ended single line of the movement's engraving and of the date's figures.
// Draw in millimetres with +Y up (mmCanvas). Angles are degrees clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { crossOutline } from './emblem.js';
import { soft } from '../../kit/soft.js';

const DEG = Math.PI / 180;

export const texture = (canvas, srgb, aniso) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
};
/** A texture for parts whose UVs are millimetres from the centre; the canvas covers +-half. */
export const mmTexture = (canvas, srgb, aniso, half) => {
  const t = texture(canvas, srgb, aniso);
  t.repeat.set(1 / (2 * half), 1 / (2 * half));
  t.offset.set(0.5, 0.5);
  return t;
};
/** A canvas in millimetres from its centre, +Y up, drawn by the processor (the card's canvas has come back blank here). */
export function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true })), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

// Widths as shares of the `w` option (the width of an N over the cap height).
const WIDE = { I: 0, '1': 0.62, M: 1.32, W: 1.5, L: 0.84, E: 0.86, F: 0.82, T: 0.92, J: 0.8, '/': 0.75, '-': 0.6, '(': 0.42, ')': 0.42, ' ': 0.5, V: 1.04, A: 1.08, Y: 1.02 };

/** Part of a rounded frame as points: a "stadium" with corner radii, from angle a0 to a1 (degrees anticlockwise from right). */
function bowl(x0, y0, x1, y1, a0, a1, square = 2.5, n = 28) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, P = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + (a1 - a0) * i / n) * DEG, c = Math.cos(a), s = Math.sin(a), p = 2 / square;
    P.push([cx + rx * Math.sign(c) * Math.abs(c) ** p, cy + ry * Math.sign(s) * Math.abs(s) ** p]);
  }
  return P;
}

/** The strokes of one letter: centre lines in cap heights, for stroke weight t and full width w. o runs past the ends that are clipped. */
function glyph(ch, w, t, round) {
  const e = t / 2, L = e, R = w - e, T = 1 - e, B = e, o = round ? -e : 0.12, up = 1 + o, dn = -o, m = 0.5, X = w / 2;
  const lean = (dx) => (round ? e : e * Math.hypot(dx, 1)); // half a slanted stroke's width, measured along the cap line
  const sq = 2.6;
  switch (ch) {
    case 'I': return [[[X, dn], [X, up]]];
    case 'L': return [[[L, up], [L, B], [w + o, B]]];
    case 'T': return [[[dn, T], [w + o, T]], [[X, T], [X, dn]]];
    case 'E': return [[[w + o, T], [L, T], [L, B], [w + o, B]], [[L, 0.52], [w * 0.92, 0.52]]];
    case 'F': return [[[w + o, T], [L, T], [L, dn]], [[L, 0.50], [w * 0.92, 0.50]]];
    case 'H': return [[[L, dn], [L, up]], [[R, dn], [R, up]], [[L, 0.52], [R, 0.52]]];
    case 'N': return [[[L, dn], [L, T], [R, B], [R, up]]];
    case 'M': return [[[L, dn], [L, T], [X, round ? 0.3 : 0.12], [R, T], [R, dn]]];
    case 'V': { const h = lean(X), k = (X - h) * o; return [[[h - k, up], [X, round ? B : 0], [w - h + k, up]]]; }
    case 'W': { const q = w / 4, h = lean(q), k = (q - h) * o; return [[[h - k, up], [q + h / 2, round ? B : 0], [X, round ? T : 1], [w - q - h / 2, round ? B : 0], [w - h + k, up]]]; }
    case 'A': { const h = lean(X), k = (X - h) * o, bar = 0.25, z = h + (X - h) * bar; return [[[h - k, dn], [X, round ? T : 1], [w - h + k, dn]], [[z, bar], [w - z, bar]]]; }
    case 'Y': { const h = lean(X); return [[[h - (X - h) * o * 2, up], [X, 0.42], [w - h + (X - h) * o * 2, up]], [[X, 0.42], [X, dn]]]; }
    case 'K': return [[[L, dn], [L, up]], [[R + e * 0.3, up], [L, 0.36]], [[L + (R - L) * 0.34, 0.56], [R + e * 0.4, dn]]];
    case 'O': case '0': return [[...bowl(L, B, R, T, 90, 450, sq, 56)]];
    case 'C': return [bowl(L, B, R, T, 28, 332, sq, 48)];
    case 'G': return [[...bowl(L, B, R, T, 28, 338, sq, 48), [R, 0.46], [w * 0.55, 0.46]]];
    case 'U': return [[[L, up], ...bowl(L, B, R, 0.72, 180, 360, sq), [R, up]]];
    case 'J': return [[[R, up], ...bowl(L, B, R, 0.62, 360, 190, sq)]];
    case 'D': return [[[L, 0.5], [L, T], [X, T], ...bowl(L, B, R, T, 80, -80, sq), [X, B], [L, B], [L, 0.5]]];
    case 'P': return [[[L, dn], [L, T], [X, T], ...bowl(L, 0.45, R, T, 80, -80, sq), [L, 0.45]]];
    case 'R': return [[[L, dn], [L, T], [X, T], ...bowl(L, 0.47, R, T, 80, -80, sq), [L, 0.47]], [[X, 0.47], [R + e * 0.1, dn]]];
    case 'B': return [[[L, 0.5], [L, T], [X, T], ...bowl(L, 0.53, R - e * 0.4, T, 80, -80, sq), [L, 0.53]], [[X, 0.53], ...bowl(L, B, R, 0.53, 80, -80, sq), [L, B], [L, 0.55]]];
    case 'S': return [[...bowl(L, 0.5, R, T, 25, 180, sq, 22), ...bowl(L, 0.5, R, T, 180, 232, sq, 8), ...bowl(L, B, R, 0.5, 52, 0, sq, 8), ...bowl(L, B, R, 0.5, 0, -155, sq, 22)]];
    case '1': return [[[R, dn], [R, T], [L * 0.6, 0.76]]];
    case '2': return [[...bowl(L, 0.38, R, T, 165, -18, 2.2, 26), [L + e * 0.2, B], [w + o, B]]];
    case '3': return [[...bowl(L, 0.5, R - e * 0.3, T, 150, -90, 2.3, 26)], [...bowl(L, B, R, 0.52, 90, -155, 2.3, 28)]];
    case '4': return [[[R - w * 0.12, dn], [R - w * 0.12, T], [L, 0.27], [w + o, 0.27]]];
    case '5': return [[[R, T], [L + e * 0.5, T], [L + e * 0.2, 0.50], ...bowl(L, B, R, 0.62, 140, -150, 2.3, 30)]];
    case '6': return [[...bowl(L, B, R, 0.60, 180, 540, 2.4, 44)], [...bowl(L, B, R, T, 45, 180, sq, 22), [L, 0.33]]];
    case '7': return [[[dn, T], [R, T], [L + w * 0.16, dn]]];
    case '8': return [[...bowl(L + e * 0.5, 0.53, R - e * 0.5, T, 90, 450, 2.3, 44)], [...bowl(L, B, R, 0.53, 90, 450, 2.3, 44)]];
    case '9': return [[...bowl(L, 0.40, R, T, 0, 360, 2.4, 44)], [...bowl(L, B, R, T, -135, 0, sq, 22), [R, 0.67]]];
    case '/': return [[[0, dn], [w, up]]];
    case '-': return [[[0, 0.42], [w, 0.42]]];
    case '(': return [bowl(e, dn, e + w * 1.6, up, 118, 242, 2)];
    case ')': return [bowl(w - e - w * 1.6, dn, w - e, up, 62, -62, 2)];
    default: return [];
  }
}
const wide = (ch, w, t) => (ch === 'I' ? t : (WIDE[ch] ?? 1) * w);

/** Width of a line set by text(), in mm. */
export function textWidth(str, cap, { w = 0.56, t = 0.17, track = 0.13 } = {}) {
  return [...str].reduce((s, ch, i) => s + wide(ch, w, t) + (i ? track : 0), 0) * cap;
}

/**
 * Draw a line centred on the origin, `cap` tall, in the canvas's fill colour.
 * w: width of an N over the cap; t: stroke over the cap; track: gap between letters over the cap; fit: total width in mm,
 * reached by widening or narrowing the letters and gaps alike (the strokes keep their weight).
 */
export function text(x, str, cap, o = {}) {
  let { w = 0.56, t = 0.17, track = 0.13, round = false, fit = 0 } = o;
  if (fit) { const k = solveFit(str, cap, w, t, track, fit); w *= k; track *= k; }
  let at = -textWidth(str, cap, { w, t, track }) / 2;
  for (const ch of str) {
    const W = wide(ch, w, t);
    x.save(); x.translate(at, -cap / 2); x.scale(cap, cap);
    stroke(x, ch, W, t, round);
    x.restore();
    at += (W + track) * cap;
  }
}
function solveFit(str, cap, w, t, track, fit) {
  let a = 0.3, b = 4;
  for (let i = 0; i < 40; i++) { const k = (a + b) / 2; if (textWidth(str, cap, { w: w * k, t, track: track * k }) > fit) b = k; else a = k; }
  return (a + b) / 2;
}
function stroke(x, ch, W, t, round) {
  x.strokeStyle = x.fillStyle;
  x.lineWidth = t;
  x.lineCap = round ? 'round' : 'butt';
  x.lineJoin = round ? 'round' : 'miter';
  x.miterLimit = 6;
  if (!round) { x.beginPath(); x.rect(-0.02, 0, W + 0.04, 1); x.clip(); }
  for (const P of glyph(ch, W, t, round)) {
    x.beginPath();
    P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    const closed = P.length > 8 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-6;
    if (closed) x.closePath();
    x.stroke();
  }
}

/** The same line round a circle: its middle at `deg` clockwise from 12, letters' middles on radius r. inward: tops towards the centre. span: degrees it fills. */
export function arcText(x, str, r, deg, cap, o = {}) {
  let { w = 0.56, t = 0.17, track = 0.13, round = false, inward = false, span = 0 } = o;
  if (span) { const k = solveFit(str, cap, w, t, track, span * DEG * r); w *= k; track *= k; }
  const total = textWidth(str, cap, { w, t, track }), dir = inward ? -1 : 1;
  let at = -total / 2;
  for (const ch of str) {
    const W = wide(ch, w, t), a = deg * DEG + dir * (at + W * cap / 2) / r;
    x.save();
    x.translate(r * Math.sin(a), r * Math.cos(a));
    x.rotate(-a + (inward ? Math.PI : 0));
    x.translate(-W * cap / 2, -cap / 2); x.scale(cap, cap);
    stroke(x, ch, W, t, round);
    x.restore();
    at += (W + track) * cap;
  }
}

/** The Maltese cross at (cx, cy). line: draw it as an outline this wide instead of solid. */
export function cross(x, cx, cy, span, { turn = 0, line = 0 } = {}) {
  x.beginPath();
  crossOutline(span, { turn }).forEach((p, i) => (i ? x.lineTo(cx + p[0], cy + p[1]) : x.moveTo(cx + p[0], cy + p[1])));
  x.closePath();
  if (line) { x.strokeStyle = x.fillStyle; x.lineWidth = line; x.lineJoin = 'miter'; x.stroke(); } else x.fill();
}

/**
 * The Geneva hallmark (Poincon de Geneve), h tall without its word: a shield with the half eagle on the left and the key
 * on the right, and GENEVE bent under it. Centred on the shield; drawn as fine lines, as the punch leaves it.
 */
export function hallmark(x, h, { word = true } = {}) {
  const line = (P, w) => { x.lineWidth = w; x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
  x.save(); x.scale(h, h);
  x.strokeStyle = x.fillStyle; x.lineCap = 'round'; x.lineJoin = 'round';
  const half = [[0, 0.5], [0.13, 0.43], [0.27, 0.41], [0.39, 0.45], [0.36, 0.25], [0.39, 0.02], [0.35, -0.2], [0.2, -0.38], [0, -0.5]];
  line([...half, ...half.slice(0, -1).reverse().map(([a, b]) => [-a, b])], 0.055);
  line([[0, 0.44], [0, -0.44]], 0.03);
  // half eagle: crowned head turned out, wing feathers, leg and tail
  line([[-0.03, 0.3], [-0.12, 0.33], [-0.2, 0.27], [-0.12, 0.23], [-0.05, 0.18]], 0.045);
  line([[-0.05, 0.16], [-0.18, 0.12], [-0.29, 0.2]], 0.04); line([[-0.05, 0.07], [-0.18, 0.02], [-0.3, 0.08]], 0.04);
  line([[-0.05, -0.02], [-0.17, -0.08], [-0.28, -0.04]], 0.04); line([[-0.04, -0.1], [-0.14, -0.2], [-0.22, -0.18]], 0.04); line([[-0.04, -0.2], [-0.09, -0.32]], 0.045);
  // key: ring bow at the foot, shaft, bit at the top
  x.lineWidth = 0.045; x.beginPath(); x.arc(0.16, -0.22, 0.075, 0, 7); x.stroke();
  line([[0.16, -0.14], [0.16, 0.32]], 0.05); line([[0.16, 0.3], [0.28, 0.3], [0.28, 0.2], [0.16, 0.2]], 0.045);
  x.restore();
  if (word) { x.save(); x.translate(0, h * 0.12); arcText(x, 'GENEVE', h * 0.86, 180, h * 0.2, { inward: true, t: 0.16, w: 0.6, span: 74 }); x.restore(); }
}
