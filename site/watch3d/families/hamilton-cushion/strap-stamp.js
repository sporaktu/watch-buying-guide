// What is pressed into the nubuck lining [R]: on the long piece, from the case on, the strap's width in mm and HAMILTON in the round letters
// of Hamilton's straps; on the short one the width again and the maker's code. Read off Fratello's picture of both backs, about 40 px a mm.
import * as THREE from '../../vendor/three.module.js';

const PX = 48;
/** The letters as strokes in a box one high: [width, draw(x, w)]. Left shoulders are square, right ones round. */
const arch = (x, a, b) => { x.moveTo(a, 1); x.lineTo(b - 0.28, 1); x.quadraticCurveTo(b, 1, b, 0.72); x.lineTo(b, 0); };
export const GLYPH = {
  H: [0.86, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.moveTo(0.86, 0); x.lineTo(0.86, 1); x.moveTo(0, 0.5); x.lineTo(0.86, 0.5); }],
  A: [0.84, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 0.84); x.moveTo(0, 0.42); x.lineTo(0.84, 0.42); }],
  M: [1.5, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 1.5); x.moveTo(0.75, 0); x.lineTo(0.75, 1); }],
  I: [0, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); }],
  L: [0.45, (x) => { x.moveTo(0, 1); x.lineTo(0, 0.2); x.quadraticCurveTo(0, 0, 0.2, 0); x.lineTo(0.45, 0); }],
  T: [0.86, (x) => { x.moveTo(0, 1); x.lineTo(0.86, 1); x.moveTo(0.43, 0); x.lineTo(0.43, 1); }],
  O: [0.84, (x) => { x.ellipse(0.42, 0.5, 0.42, 0.5, 0, 0, 2 * Math.PI); }],
  N: [0.86, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); arch(x, 0, 0.86); }],
  D: [0.55, (x) => { x.moveTo(0, 0); x.lineTo(0, 1); x.lineTo(0.25, 1); x.quadraticCurveTo(0.55, 1, 0.55, 0.5); x.quadraticCurveTo(0.55, 0, 0.25, 0); x.lineTo(0, 0); }],
  0: [0.5, (x) => { x.ellipse(0.25, 0.5, 0.25, 0.5, 0, 0, 2 * Math.PI); }],
  1: [0.28, (x) => { x.moveTo(0, 0.74); x.lineTo(0.28, 1); x.lineTo(0.28, 0); }],
  2: [0.5, (x) => { x.moveTo(0.02, 0.74); x.bezierCurveTo(0.06, 1.1, 0.5, 1.06, 0.48, 0.7); x.bezierCurveTo(0.46, 0.46, 0.1, 0.26, 0, 0); x.lineTo(0.5, 0); }],
  6: [0.5, (x) => { x.ellipse(0.25, 0.3, 0.25, 0.3, 0, 0, 2 * Math.PI); x.moveTo(0.42, 1); x.bezierCurveTo(0.2, 0.9, 0, 0.62, 0, 0.3); }],
  8: [0.52, (x) => { x.ellipse(0.26, 0.27, 0.26, 0.27, 0, 0, 2 * Math.PI); x.moveTo(0.46, 0.76); x.ellipse(0.26, 0.77, 0.2, 0.23, 0, 0, 2 * Math.PI); }],
};

/** One word, middle at (s, x): cap height h, starts of its letters `at` or an even gap; along: which way it is read, 's', 'x' or '-x'. */
const words = (size, S, { TURN }) => {
  const w = String(size.D.strapW), k = size.D.strapW / 18;
  return {
    long: [{ text: w, h: 3.1 * k, gap: 0.24, s: TURN + 3.4, along: '-x' }, { text: 'HAMILTON', h: 2.4 * k, s: TURN + 5.9, at: [0, 3.9, 7.3, 12.9, 15.1, 17.1, 20.4, 23.9].map((v) => v * k), along: 's' }],
    short: [{ text: w, h: 3.1 * k, gap: 0.24, s: TURN + 3.2, along: 'x' }, { text: 'DD0626', h: 1.8 * k, gap: 0.42, s: TURN + 9.7, along: 'x' }],
  };
};

/** For each piece: { list: [{ make(put), map }] }; put(s, x, v) lays a corner on the lining. */
export function stamp(size, S, at) {
  if (!globalThis.document) return [];
  const out = [];
  for (const [piece, list] of Object.entries(words(size, S, at))) for (const { text, h, gap = 0, s, at: starts, along } of list) {
    const from = []; let run = 0; [...text].forEach((c, i) => { from.push(starts ? starts[i] : run); run = from[i] + GLYPH[c][0] * h + gap * h; });
    const length = starts ? from[from.length - 1] + GLYPH[text[text.length - 1]][0] * h : run - gap * h, W = length + 1, H = h + 1;
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.ceil(W * PX); c.height = Math.ceil(H * PX); x.lineCap = x.lineJoin = 'round';
    const pass = (color, dx, dy, wide) => { x.setTransform(PX, 0, 0, -PX, (0.5 + dx) * PX, c.height - (0.5 + dy) * PX); x.strokeStyle = color; [...text].forEach((l, i) => { x.save(); x.translate(from[i], 0); x.beginPath(); x.scale(h, h); GLYPH[l][1](x); x.restore(); x.lineWidth = wide; x.stroke(); }); };
    pass('rgba(255,250,236,0.55)', 0.05, -0.05, 0.3); pass('rgba(126,98,56,0.55)', -0.03, 0.03, 0.27); pass('rgba(206,186,146,0.95)', 0.025, -0.025, 0.2);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    // read from behind: towards 6 the watch's own x runs to the left
    const spot = (u, v) => { const a = (u - 0.5) * W, b = (v - 0.5) * H; return along === 's' ? [s + a + W / 2 - 0.5, -b] : along === '-x' ? [s - b, -a] : [s - b, a]; };
    out.push({ piece, map, make: (put, sheet) => { const g = sheet(along === 's' ? 29 : 13, along === 's' ? 5 : 9, (i, j, q) => { const u = along === 's' ? i / 28 : i / 12, v = j / (along === 's' ? 4 : 8); put(...spot(u, v), q); q.uv = [u, v]; }, 1); return g; } });
  }
  return out;
}
