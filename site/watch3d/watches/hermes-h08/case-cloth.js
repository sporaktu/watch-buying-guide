// The two glass-fiber composites of the H08's case, drawn dot by dot from noise that repeats without a seam. The case is cut from a stack of
// cloth, so its top shows the layers lying down (`top`) and its sides show them edge on (`edge`), which one picture cannot give.
//   fiber  402990WW00_front_wm_101, 402990WW00_detail_wm_104: ragged pale patches of thread, mostly across the watch, some lengthwise;
//          the sides a darker gray of fine lengthwise lines
//   slate  408396WW00_front_wm_101, 408520WW00_front_wm_101: pale, with soft thin veins about 0.75 mm apart that wander like a map's
//          contours; the sides short lengthwise flecks, side-glassfibre-2026-blanc-7-mc.jpg
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, rng } from '../../kit/geo.js';

/** Smooth noise, 0..1, over a unit square that repeats; nx by ny cells. */
function noise(r, nx, ny) {
  const T = Float32Array.from({ length: nx * ny }, r), s = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), m = (k, n) => ((k % n) + n) % n;
    const i0 = m(i, nx), i1 = m(i + 1, nx), j0 = m(j, ny) * nx, j1 = m(j + 1, ny) * nx;
    return (T[j0 + i0] * (1 - a) + T[j0 + i1] * a) * (1 - b) + (T[j1 + i0] * (1 - a) + T[j1 + i1] * a) * b;
  };
}
/** Rows of overlapping patches with wandering edges: at(u, v) -> [tone of the patch 0..1, how far down it 0..1, along it 0..1, its number]. */
function patches(r, rows, cols, wander, rough) {
  const far = noise(r, 7, 9), near = noise(r, 34, 60), side = noise(r, 9, 7), T = Float32Array.from({ length: rows * cols }, r), O = Float32Array.from({ length: rows }, r), m = (k, n) => ((k % n) + n) % n;
  return (u, v) => {
    const y = v * rows + wander * (far(u, v) - 0.5) + rough * (near(u, v) - 0.5), j = Math.floor(y), jj = m(j, rows);
    const x = u * cols + O[jj] + 0.7 * (side(u, v) - 0.5) + rough * 0.4 * (near(v, u) - 0.5), i = Math.floor(x), k = jj * cols + m(i, cols);
    return [T[k], y - j, x - i, k];
  };
}
const PAINT = {
  fiber: {
    top: [11, (r) => {
      const p = patches(r, 13, 5, 1.6, 0.55), across = noise(r, 9, 150), down = noise(r, 150, 9), cloud = noise(r, 12, 14);
      return (u, v) => {
        const [t, d, a, k] = p(u, v), lengthwise = (k * 7) % 10 < 3, thread = lengthwise ? down(u, v) : across(u, v);
        return 170 + 34 * t + 34 * (thread - 0.5) + 26 * (cloud(u, v) - 0.5) - 30 * Math.exp(-d / 0.12) - 20 * Math.exp(-a / 0.05) * t;
      };
    }],
    edge: [12, (r) => { const a = noise(r, 6, 170), b = noise(r, 14, 90), c = noise(r, 5, 9); return (u, v) => 148 + 46 * (a(u, v) - 0.5) + 30 * (b(u, v) - 0.5) + 22 * (c(u, v) - 0.5); }],
  },
  slate: {
    top: [16, (r) => {
      const p = patches(r, 21, 3, 2.6, 0.4), w = noise(r, 26, 30), cloud = noise(r, 12, 14), fine = noise(r, 120, 120);
      return (u, v) => { const [t, d] = p(u, v), deep = 0.15 + 1.05 * w(u, v); return 182 + 12 * t + 22 * (cloud(u, v) - 0.5) + 8 * (fine(u, v) - 0.5) - 58 * deep * Math.exp(-d / 0.1) - 22 * deep * Math.exp(-(1 - d) / 0.16); };
    }],
    edge: [12, (r) => {
      const p = patches(r, 42, 11, 1.2, 0.7), a = noise(r, 20, 160), c = noise(r, 6, 9);
      return (u, v) => { const [t, d] = p(u, v); return 176 + 26 * (t - 0.5) + 22 * (a(u, v) - 0.5) + 16 * (c(u, v) - 0.5) - 34 * t * Math.exp(-d / 0.22); };
    }],
  },
};

/** { top, edge }: copies of the composite's material wearing the two pictures. Null for any other shell. */
export function clothOf(shell, material) {
  if (!PAINT[shell]) return null;
  return Object.fromEntries(Object.entries(PAINT[shell]).map(([name, [mm, make]], i) => {
    const m = material.clone();
    if (typeof document !== 'undefined') {                // in node the checks build without pictures
      const S = 768, c = document.createElement('canvas'), dot = make(rng(31 + i)); c.width = c.height = S;
      const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
      for (let y = 0, k = 0; y < S; y++) for (let x = 0; x < S; x++, k += 4) { const t = dot(x / S, y / S); d[k] = t; d[k + 1] = t; d[k + 2] = t + 2; d[k + 3] = 255; }
      g.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(BRUSH_TILE / mm); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = material.map ? material.map.anisotropy : 8;
      m.map = t;
    }
    return [name, m];
  }));
}
