// Case back: solid steel, screwed down, no window. Everything below underZ inside underR.
// From the rim inwards, as the maker's picture shows it: a short polished wall and chamfer; an outer ring brushed round
// the centre, cut by six square blasted key notches; a fine line; and a disc with its own circular grain.
//
// Engraving, clockwise with the tops outwards: "8315" on the outer ring by 12 and a number opposite; on the disc
// "FAB. SUISSE - CHRONOMÈTRE - 200m / 660ft - MONTRES SERICA -", the m and ft in script. The number is the one in the
// maker's own picture, 09232/004; every watch has its own (Fratello's shows 11252.105). Nothing else is written there.
//
// Seen from behind with 12 up the crown is on the left, as in Fratello's picture. In the maker's picture it is on the right
// beside "CHRONOMÈTRE": that shows the watch with its crown at 9, or the back screwed in half a turn round. BACK.turn turns it.
//
// Built facing +Z, as if it were a dial, in a group turned half a turn about Y, so lettering drawn the normal way reads
// correctly from behind. Heights h are therefore measured down from z = 0: h = -z.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';

const BACK = {
  turn: 0,             // degrees clockwise, seen from behind, that the engraving is turned from "8315 at 12"
  fall: 0.07,          // [E] the outer ring falls this much towards the rim, so it catches the light apart from the disc
  chamfer: 0.12,       // [R]
  line: 0.05,          // [R] the fine line between ring and disc
  cap: 1.3,            // [R] height of the capitals on the disc, over the stroke's own width
  stroke: 0.15,        // [R] width of a cut
  refCap: 1.15, refR: 15.92,      // [R] "8315"
  numberCap: 1.3, numberR: 16.05, // [R] the number is cut taller
  refStroke: 0.13,     // [R]
  depth: 0.06,         // [E] depth of the cuts
  lift: 0.015,         // the engraving lies this far over the steel
};

// ---- lettering ----
// Each letter is a cutter's path: strokes of points in a box 1 tall and `w` wide (w in capital heights, known when it is
// drawn). { s } is a smooth curve through its points, { l } a line. x runs 0 to 1 across the box unless the glyph is `own`,
// when it is in capital heights like y.
const oval = (cx, cy, rx, ry, a0 = 90, a1 = 450, n = 40, e = 2) => { const p = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG, c = Math.cos(a), s = Math.sin(a); p.push([cx + rx * Math.sign(c) * Math.abs(c) ** (2 / e), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / e)]); } return p; };
const bowl = (x0, xc, y0, y1, rx) => [[x0, y1], ...oval(xc, (y0 + y1) / 2, rx, (y1 - y0) / 2, 90, -90, 18), [x0, y0]];
const S6 = [[0.94, 0.95], [0.69, 1], [0.37, 0.96], [0.1, 0.75], [0, 0.45], [0.03, 0.22], [0.22, 0.03], [0.48, 0], [0.8, 0.08], [1, 0.32], [0.88, 0.54], [0.57, 0.63], [0.3, 0.6], [0.03, 0.46]];
const S9 = [[0.03, 0.2], [0.2, 0.04], [0.45, 0], [0.75, 0.05], [0.94, 0.27], [1, 0.6], [0.95, 0.84], [0.75, 0.97], [0.48, 1], [0.2, 0.95], [0.03, 0.76], [0.08, 0.53], [0.3, 0.41], [0.55, 0.41], [0.8, 0.47], [0.97, 0.6]];
const E = [{ l: [[1, 1], [0, 1], [0, 0], [1, 0]] }, { l: [[0, 0.52], [0.94, 0.52]] }];
const GLYPH = {
  A: [{ l: [[0, 0], [0.5, 1], [1, 0]] }, { l: [[0.16, 0.31], [0.84, 0.31]] }],
  B: [{ l: bowl(0, 0.56, 0.53, 1, 0.35) }, { l: [[0, 1], ...bowl(0, 0.6, 0, 0.53, 0.4), [0, 1]] }],
  C: [{ l: oval(0.51, 0.5, 0.51, 0.5, 38, 338) }],
  E,
  È: [...E, { l: [[0.24, 1.35], [0.46, 1.19]] }],
  F: [{ l: [[1, 1], [0, 1], [0, 0]] }, { l: [[0, 0.51], [0.84, 0.51]] }],
  H: [{ l: [[0, 0], [0, 1]] }, { l: [[1, 0], [1, 1]] }, { l: [[0, 0.52], [1, 0.52]] }],
  I: [{ l: [[0.5, 0], [0.5, 1]] }],
  M: [{ l: [[0, 0], [0, 1], [0.5, 0], [1, 1], [1, 0]] }],
  N: [{ l: [[0, 0], [0, 1], [1, 0], [1, 1]] }],
  O: [{ l: oval(0.5, 0.5, 0.5, 0.5) }],
  R: [{ l: [[0, 0], [0, 1]] }, { l: bowl(0, 0.58, 0.47, 1, 0.37) }, { s: [[0.5, 0.47], [0.74, 0.44], [0.87, 0.32], [0.91, 0.14], [1, 0]] }],
  S: [{ s: [[0.93, 0.74], [0.8, 0.92], [0.5, 1], [0.2, 0.93], [0.05, 0.76], [0.17, 0.6], [0.5, 0.51], [0.84, 0.41], [1, 0.25], [0.85, 0.07], [0.5, 0], [0.15, 0.07], [0, 0.26]] }],
  T: [{ l: [[0, 1], [1, 1]] }, { l: [[0.5, 0], [0.5, 1]] }],
  U: [{ l: [[0, 1], ...oval(0.5, 0.38, 0.5, 0.38, 180, 360, 24), [1, 1]] }],
  '.': [{ l: [[0.5, 0.02], [0.5, 0.03]] }],
  '-': [{ l: [[0, 0.37], [1, 0.37]] }],
  '/': [{ l: [[0, 0], [1, 1]] }],
  2: [{ s: [[0.07, 0.9], [0.31, 0.98], [0.58, 1], [0.8, 0.95], [0.92, 0.82], [0.82, 0.63], [0.55, 0.48], [0.23, 0.32], [0.05, 0.14], [0, 0]] }, { l: [[0, 0], [1, 0]] }],
  6: [{ s: S6 }],
  0: [{ l: oval(0.5, 0.5, 0.5, 0.5) }],
  m: { own: true, w: 1.02, strokes: [{ s: [[0.02, 0.53], [0.12, 0.6], [0.18, 0.52], [0.13, 0.33], [0, 0]] }, { s: [[0.08, 0.2], [0.22, 0.42], [0.41, 0.59], [0.53, 0.57], [0.52, 0.42], [0.38, 0]] }, { s: [[0.47, 0.22], [0.64, 0.45], [0.82, 0.59], [0.94, 0.56], [0.93, 0.4], [0.81, 0.06], [0.9, 0], [1.02, 0.08]] }] },
  // f and t are cut as one: the bar crosses both
  ft: { own: true, w: 1.22, strokes: [{ s: [[1.08, 0.94], [0.99, 1.05], [0.87, 1.02], [0.75, 0.87], [0.62, 0.6], [0.51, 0.28], [0.42, -0.06], [0.3, -0.34], [0.15, -0.47], [0, -0.41]] }, { s: [[1.12, 0.76], [1, 0.48], [0.87, 0.16], [0.86, 0.02], [0.98, 0], [1.13, 0.13]] }, { l: [[0.5, 0.58], [1.22, 0.6]] }] },
  // the outer ring's figures are narrower
  '#0': [{ l: oval(0.5, 0.5, 0.5, 0.5, 90, 450, 44, 2.5) }],
  '#1': [{ l: [[0, 0.8], [0.6, 0.87], [1, 1], [1, 0]] }],
  '#2': [{ s: [[0.05, 0.72], [0.13, 0.9], [0.45, 1], [0.84, 0.91], [0.96, 0.7], [0.82, 0.47], [0.42, 0.23], [0.12, 0.06], [0, 0]] }, { l: [[0, 0], [1, 0]] }],
  '#3': [{ s: [[0.05, 0.8], [0.2, 0.96], [0.5, 1], [0.82, 0.93], [0.93, 0.76], [0.82, 0.58], [0.45, 0.54]] }, { s: [[0.45, 0.54], [0.84, 0.49], [1, 0.28], [0.87, 0.07], [0.5, 0], [0.16, 0.05], [0, 0.23]] }],
  '#4': [{ l: [[0.8, 0], [0.8, 1], [0, 0.28], [1, 0.28]] }],
  '#5': [{ l: [[0.92, 1], [0.24, 1], [0.12, 0.53]] }, { s: [[0.12, 0.53], [0.32, 0.63], [0.58, 0.65], [0.86, 0.56], [1, 0.33], [0.88, 0.09], [0.56, 0], [0.22, 0.04], [0, 0.22]] }],
  '#8': [{ l: oval(0.5, 0.76, 0.4, 0.24) }, { l: oval(0.5, 0.27, 0.5, 0.27) }],
  '#9': [{ s: S9 }],
};

// Where each letter starts and ends, degrees clockwise from the middle of the two notches either side of 12, read off the
// maker's picture unrolled about the back's centre.
const RING = [
  ['F', -25.7, -21.8], ['A', -20.2, -14.5], ['B', -12.6, -7.6], ['.', -5.4, -4], ['S', 1.8, 6.9], ['U', 8.9, 14.2], ['I', 16.6, 17.9], ['S', 20, 25.1], ['S', 26.9, 32.1], ['E', 34, 38.7],
  ['-', 44.2, 46.9],
  ['C', 52.6, 58.4], ['H', 60.7, 65.6], ['R', 68.1, 73], ['O', 75.2, 80.8], ['N', 83.4, 88.6], ['O', 90.8, 96.8], ['M', 99, 105.6], ['È', 108, 113], ['T', 114.5, 119], ['R', 121.1, 126.1], ['E', 128.4, 132.9],
  ['-', 138.8, 141.1],
  ['2', 147.3, 152.2], ['0', 153.4, 159.1], ['0', 160.3, 166], ['m', 167, 173.1], ['/', 178.7, 181.5], ['6', 187.3, 192.6], ['6', 193.6, 199], ['0', 199.9, 205.9], ['ft', 204.5, 211.1],
  ['-', 218.6, 221.2],
  ['M', 227.1, 233.7], ['O', 235.9, 241.9], ['N', 244.5, 249.6], ['T', 251.7, 256.6], ['R', 258.9, 263.5], ['E', 266.1, 270.3], ['S', 272, 277.3],
  ['S', 282.9, 288], ['E', 290.1, 294.5], ['R', 296.8, 301.9], ['I', 304.1, 305.2], ['C', 307.5, 313.4], ['A', 314.8, 320.6],
  ['-', 325.9, 328.2],
];
const REF = [['8', -4.2, -1.4], ['3', -0.4, 2.3], ['1', 4.1, 5.2], ['5', 7.1, 10.1]];
const NUMBER = [['0', 165.4, 168.4], ['9', 169.2, 172.1], ['2', 172.8, 175.8], ['3', 176.6, 179.8], ['2', 180.3, 183.3], ['/', 184, 186.2], ['0', 186.7, 189.8], ['0', 190.6, 193.7], ['4', 194.3, 197.3]];

/** A smooth curve through points (Catmull-Rom), 6 steps a span. */
function through(p) {
  const out = [p[0]], n = p.length;
  for (let i = 0; i < n - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)];
    for (let k = 1; k <= 6; k++) { const t = k / 6; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  }
  return out;
}

/** The letters of one line of engraving as cutter's paths in the back's plane: { paths: [[x, y]...], stroke }. */
function cutLine(list, { r, cap, stroke, figures = false }) {
  const tall = cap - stroke;
  return list.map(([ch, a0, a1]) => {
    const mid = (a0 + a1) / 2 * DEG, g = GLYPH[figures && ch !== '/' ? '#' + ch : ch], strokes = g.strokes || g;
    const wide = (a1 - a0) * DEG * r - stroke, sx = g.own ? wide / g.w : wide, single = ch === 'I' || ch === '.';
    const s = Math.sin(mid), c = Math.cos(mid);
    return { stroke: ch === '.' ? stroke * 1.35 : stroke, paths: strokes.map(q => (q.s ? through(q.s) : q.l).map(([x, y]) => {
      const px = single ? 0 : x * sx - wide / 2, py = y * tall - tall / 2 + r;
      return [px * c + py * s, py * c - px * s];
    })) };
  });
}

/**
 * The engraving as one sheet of small pictures, each a piece of a ring unrolled: across is the angle, up is outwards. The
 * distance of every pixel from the cutter's path gives the cut's shape, so edges stay clean at any size.
 */
function engraving(M) {
  const W = 4096, k = W / (Math.PI * D.backTextR), H1 = Math.ceil(2.85 * k), k2 = 180, H2 = Math.ceil(1.75 * k2), H = 2 * H1 + H2, n = W * H;
  const at = (a, b, r0, h, x0, y0, density, rMid) => ({ a: a * DEG, b: b * DEG, r0, r1: r0 + h / density, x0, y0, w: Math.min(W, Math.round((b - a) * DEG * rMid * density)), h });
  // the disc's ring is halved in the gaps before two dashes
  const parts = [at(-137.7, 42.3, 10.7, H1, 0, 0, k, D.backTextR), at(42.3, 222.3, 10.7, H1, 0, H1, k, D.backTextR)];
  const ref = at(-6, 12, 15.1, H2, 0, 2 * H1, k2, D.backRefR), num = at(163.5, 199.2, 15.1, H2, ref.w + 8, 2 * H1, k2, D.backRefR);
  parts.push(ref, num);
  const dist = new Float32Array(n).fill(1);                            // how far past the cut's edge, mm; negative inside
  const cut = (region, letters) => {
    const { a, b, r0, r1, x0, y0, w, h } = region, du = w / (b - a), dv = h / (r1 - r0);
    for (const { stroke, paths } of letters) for (const p of paths) for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], reach = stroke / 2 + 0.03, ex = bx - ax, ey = by - ay, ll = ex * ex + ey * ey || 1e-12;
      const polar = [[ax, ay], [bx, by]].map(([x, y]) => { let f = Math.atan2(x, y); while (f < a - 0.5) f += TAU; while (f > a - 0.5 + TAU) f -= TAU; return [f, Math.hypot(x, y)]; });
      const u0 = Math.max(0, Math.floor((Math.min(polar[0][0], polar[1][0]) - reach / 10 - a) * du)), u1 = Math.min(w - 1, Math.ceil((Math.max(polar[0][0], polar[1][0]) + reach / 10 - a) * du));
      const v0 = Math.max(0, Math.floor((Math.min(polar[0][1], polar[1][1]) - reach - 0.02 - r0) * dv)), v1 = Math.min(h - 1, Math.ceil((Math.max(polar[0][1], polar[1][1]) + reach + 0.02 - r0) * dv));
      for (let u = u0; u <= u1; u++) {
        const f = a + (u + 0.5) / du, s = Math.sin(f), c = Math.cos(f);
        for (let v = v0; v <= v1; v++) {
          const r = r0 + (v + 0.5) / dv, x = r * s - ax, y = r * c - ay, t = Math.min(1, Math.max(0, (x * ex + y * ey) / ll)), d = Math.hypot(x - ex * t, y - ey * t) - stroke / 2, o = (y0 + v) * W + x0 + u;
          if (d < dist[o]) dist[o] = d;
        }
      }
    }
  };
  const disc = cutLine(RING, { r: D.backTextR, cap: BACK.cap, stroke: BACK.stroke });
  cut(parts[0], disc); cut(parts[1], disc);
  cut(ref, cutLine(REF, { r: BACK.refR, cap: BACK.refCap, stroke: BACK.refStroke, figures: true }));
  cut(num, cutLine(NUMBER, { r: BACK.numberR, cap: BACK.numberCap, stroke: BACK.refStroke, figures: true }));

  // Steep walls and a rounded floor. The walls are darkest; the floor keeps a little of the steel.
  const deep = (o) => { const t = Math.min(1, Math.max(0, -dist[o] / 0.045)); return t * (2 - t); };
  const col = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  let inked = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, q = o * 4, d = dist[o];
    nrm[q] = nrm[q + 1] = 128; nrm[q + 2] = 255; nrm[q + 3] = 255;
    col[q] = col[q + 1] = 70; col[q + 2] = 72;
    if (d > 0.02) continue;
    const g = y < 2 * H1 ? k : k2, dx = (deep(o + (x < W - 1 ? 1 : 0)) - deep(o - (x > 0 ? 1 : 0))) * g / 2 * BACK.depth, dy = (deep(y < H - 1 ? o + W : o) - deep(y > 0 ? o - W : o)) * g / 2 * BACK.depth, l = Math.hypot(dx, dy, 1);
    nrm[q] = (dx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (1 / l * 0.5 + 0.5) * 255;
    const tone = 58 + 62 * Math.max(0, deep(o) - 0.55) / 0.45, alpha = Math.min(1, Math.max(0, 0.5 - d * g * 0.6));
    col[q] = tone; col[q + 1] = tone * 0.985; col[q + 2] = tone * 0.96; col[q + 3] = 255 * alpha; inked += alpha;
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nrm, false), parts, W, H, k, inked: inked / n };
}

// ---- steel ----

const TOP = -D.backZ, RING_R1 = D.backR - BACK.chamfer, RING_R0 = D.backDiscR + BACK.line / 2;
/** Height of the outer ring at r. */
const ringH = (r) => TOP - BACK.fall * (r - RING_R0) / (RING_R1 - RING_R0);

/** The pits of blasting, 1.5 mm a tile. */
function pits(M) {
  const n = 128, r = rng(8315), h = Float32Array.from({ length: n * n }, () => r() + r() - 1), px = new Uint8Array(n * n * 4), H = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.5, dy = (H(x, y + 1) - H(x, y - 1)) * 0.5, l = Math.hypot(dx, dy, 1), q = (y * n + x) * 4;
    px[q] = (dx / l * 0.5 + 0.5) * 255; px[q + 1] = (dy / l * 0.5 + 0.5) * 255; px[q + 2] = (1 / l * 0.5 + 0.5) * 255; px[q + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = M.maxAniso; t.needsUpdate = true;
  return t;
}

/** The outer ring outside backNotchR0, its chamfer and wall, between the notches; and the notches themselves. */
function notched() {
  const half = D.backNotchW / 2, step = TAU / D.backNotches, reps = 11, ring = [], rim = [], cut = [], deep = (r) => ringH(r) - D.backNotchDeep;
  const pt = (r, f, h) => [r * Math.sin(f), r * Math.cos(f), h], T = BRUSH_TILE;
  const grid = (rows, uv, flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { o[0] = rows[i][j][0]; o[1] = rows[i][j][1]; o[2] = rows[i][j][2]; }, (i, j, o) => { const t = uv(rows[i][j], i, j); o[0] = t[0]; o[1] = t[1]; }, { flip });
  const N = 40, wallTop = ringH(RING_R1) - BACK.chamfer * 0.8, low = 0.75;
  for (let s = 0; s < D.backNotches; s++) {
    const mid = s * step, edge = (r) => step / 2 - Math.asin(half / r), at = (r, h) => { const row = []; for (let j = 0; j <= N; j++) row.push(pt(r, mid - edge(r) + 2 * edge(r) * j / N, h)); return row; };
    // U runs round the ring, unbroken across a sector; dP/di (outwards) x dP/dj (clockwise) points down, so flip
    const around = (r) => (j) => (mid - edge(r) + 2 * edge(r) * j / N) / TAU * reps;
    const radii = [D.backNotchR0, 16.8, RING_R1];
    ring.push(grid(radii.map(r => at(r, ringH(r))), (p, i, j) => [around(radii[i])(j), radii[i] / T], true));
    rim.push(grid([at(RING_R1, ringH(RING_R1)), at(D.backR, wallTop)], (p) => [p[0] / T, p[1] / T], true), grid([at(D.backR, wallTop), at(D.backR, low)], (p) => [p[0] / T, p[2] / T], true));

    // the notch after this sector: floor, inner end, two sides, and the wall below its floor
    const n0 = mid + step / 2, f = (r, t) => n0 + Math.asin(half / r) * t, across = (r, h) => [-1, -0.5, 0, 0.5, 1].map(t => pt(r, f(r, t), h)), flat = (p) => [p[0] / 1.5, p[1] / 1.5], up = (p) => [(p[0] + p[1]) / 1.5, p[2] / 1.5];
    const r0 = D.backNotchR0, r1 = D.backR;
    cut.push(grid([across(r0, deep(r0)), across((r0 + r1) / 2, deep(r0)), across(r1 - 0.05, deep(r0))], flat, true));
    cut.push(grid([across(r0, ringH(r0)), across(r0, deep(r0))], up, true));
    for (const t of [-1, 1]) {
      const line = [r0, 16.8, RING_R1, r1], hs = [...line.slice(0, 3).map(ringH), wallTop];
      cut.push(grid([line.map((r, i) => pt(r, f(r, t), hs[i])), line.map(r => pt(r, f(r, t), deep(r0)))], up, t > 0));
    }
    rim.push(grid([across(r1 - 0.05, deep(r0)), across(r1, deep(r0) - 0.05)], flat, true), grid([across(r1, deep(r0) - 0.05), across(r1, low)], up, true));
  }
  return { ring, rim: merge(rim), cut: merge(cut) };
}

export function buildBack({ M, report }) {
  const group = new THREE.Group(), face = new THREE.Group(), T = BRUSH_TILE;
  group.name = 'back';
  face.name = 'case back, facing the wrist'; face.rotation.y = Math.PI;
  group.add(face);

  // The disc is a stack of rings, each with its own length of scratch, so the grain stays long right up to the centre.
  const turned = (r1, r0, h1, h0, reps, rows = 2) => { const run = []; for (let i = 0; i <= rows; i++) run.push([r1 + (r0 - r1) * i / rows, h1 + (h0 - h1) * i / rows]); return lathe([run], { segs: 192, rRef: reps * T / TAU }); };
  const D1 = D.backDiscR - BACK.line / 2, steel = [turned(D1, 9.4, TOP, TOP, 9), turned(9.4, 5.4, TOP, TOP, 6), turned(5.4, 2.6, TOP, TOP, 3), turned(2.6, 0, TOP, TOP, 1), turned(D.backNotchR0 + 0.03, RING_R0, ringH(D.backNotchR0) - 0.003, TOP, 11)];
  const cuts = notched(), groove = lathe([[[RING_R0, TOP], [D.backDiscR, TOP - 0.045]], [[D.backDiscR, TOP - 0.045], [D1, TOP]]], { segs: 192 });

  const blasted = new THREE.MeshPhysicalMaterial({ name: 'case back notches', color: M.polished.color, metalness: 1, roughness: 0.46, normalMap: pits(M), normalScale: new THREE.Vector2(0.3, 0.3) });
  const art = engraving(M), ink = new THREE.MeshPhysicalMaterial({ name: 'case back engraving', color: 0xffffff, metalness: 0.75, roughness: 0.42, map: art.map, normalMap: art.normalMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const sheets = art.parts.map(({ a, b, r0, r1, x0, y0, w, h }, q) => {
    const n = Math.ceil((b - a) / DEG / 2), rows = 3, high = (r) => (q < 2 ? TOP : ringH(r)) + BACK.lift;
    return gridGeo(n + 1, rows + 1, (i, j, o) => { const f = a + (b - a) * i / n, r = r0 + (r1 - r0) * j / rows; o[0] = r * Math.sin(f); o[1] = r * Math.cos(f); o[2] = high(r); },
      (i, j, o) => { o[0] = (x0 + w * i / n) / art.W; o[1] = (y0 + h * j / rows) / art.H; });
  });

  const engraved = merge(sheets);
  engraved.rotateZ(-BACK.turn * DEG);
  for (const [geo, mat, name] of [[merge([...steel, ...cuts.ring]), M.brushed, 'case back'], [merge([cuts.rim, groove]), M.polished, 'case back rim'], [cuts.cut, blasted, 'case back notches'], [engraved, ink, 'case back engraving']]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.receiveShadow = true;                             // nothing it could throw a shadow on is ever seen
    face.add(m);
  }

  const need = (ok, text) => { if (!ok) report.warnings.push(`back: ${text}`); };
  const words = RING.map(l => l[0]).join('');
  need(words === 'FAB.SUISSE-CHRONOMÈTRE-200m/660ft-MONTRESSERICA-', `the ring reads ${words}`);
  for (const list of [RING, REF, NUMBER]) need(list.every((l, i) => l[2] > l[1] && (!i || l[0] === 'ft' || l[1] > list[i - 1][2])), 'letters overlap');
  need(art.k >= 100, `the engraving has only ${art.k.toFixed(0)} pixels a millimetre`);
  need(art.inked > 0.01 && art.inked < 0.2, `the engraving covers ${(art.inked * 100).toFixed(1)} % of its map`);
  need(BACK.refR + BACK.refCap / 2 < RING_R1 && D.backTextR + BACK.cap / 2 < D1, 'the engraving runs off its ring');
  report.back = { map: [art.W, art.H], pixelsPerMm: +art.k.toFixed(1), inked: +art.inked.toFixed(4) };
  return { group };
}
