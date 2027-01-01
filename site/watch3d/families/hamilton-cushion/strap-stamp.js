// What is pressed into the nubuck lining [R]: on the long piece, from the case on, the strap's width in mm and HAMILTON in the round letters
// of Hamilton's straps; on the short one the width again and the maker's code. Read off Fratello's picture of both backs, about 40 px a mm.
import * as THREE from '../../vendor/three.module.js';
import { ROUND as GLYPH } from './plain.js';

const PX = 48;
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
