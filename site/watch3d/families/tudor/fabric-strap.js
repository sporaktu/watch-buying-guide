// Tudor's fabric strap: one length of cloth from its fold inside the buckle, over the 12 o'clock bar, behind the case
// back, over the 6 o'clock bar and on to the bound tip of the tail. Where it runs, its checks and what it needs of a watch are in
// fabric-line.js. The buckle and its keepers are fabric-buckle.js's. CLOTHS holds the colours it is woven in.
//
//   cloth    one closed skin round the whole length, square holes cut through both faces, with their cut walls
//   binding  the whipped cord round the tail's rounded end
//   bars     the two spring bars the cloth goes over
//
// The weave is drawn yarn by yarn into one repeating tile, 20.4 mm (the strap's width and its edges) by four weave
// repeats: every yarn is a rounded, slightly twisted strand with its own fibres that lies over or dips under the others.
// The tile gives a colour map with the hollows between the yarns darkened, so the ribs stay when it is seen small, and a
// normal map from the same heights. Texture rows run up along s: no canvas, so nothing is flipped.
//
// Marks: [R] measured on 0011-cover-gallery-bracelet-c.png (12.75 px a mm), [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import strapband from './fabric-line.js';

export default (size) => {
  const { D } = size;
  const { STRAP, solveStrap } = size.part(strapband);

  const O = STRAP, T = O.thick, HW = O.width / 2;
  const EDGE = 0.42;            // [E] radius of the soft edge
  const REPEAT = 3.545;         // [R] the weave repeats this often along the strap...
  const COL = 1.0, RISE = 1.80; // [R] ...and one rib over: 1.0 across and 1.78 to 1.88 along
  const TILE_W = O.width + 0.6, TILE_L = 4 * REPEAT, PX_W = 2048, PX_L = 1536;
  const RELIEF = 1.0;           // strength of the normal map, by eye
  const HOLE_R = 0.28;          // [R] the holes' corners

  // sRGB, 0 to 255: the yarn lit straight on. The pictures' own green is 120 119 85 at its brightest tenth, 75 74 47 in the
  // middle and 31 30 14 in the hollows; set by eye so the page shows those.
  // ground: the plain cloth's yarn; bind: the cord round the tail's end; bare: half the width in the middle that the ground
  // leaves to the stripe; seed: of the small unevennesses. stripe: one repeat as read off the picture, each stitch its middle x,
  // middle y, half length, lean, threads, height, colour; a `thick` yarn is thicker and smoother; edge: how far out the
  // ground's own ends show beside the stripe. A cloth without a stripe has null there, and may have a fleck: many short ends of yarn to a tile.
  const SAND = [188, 148, 97], RED = [188, 17, 24], YELLOW = [228, 192, 24];
  const CLOTHS = {
    green: { ground: [101, 100, 67], bind: [104, 103, 71], bare: 1.5, edge: 1.55, seed: 79950, thick: [RED], stripe: ((s, d) => [ // [R]
      [-0.47, 0.35, 0.68, 0.20, 4, 0.09, s], [-0.06, 1.07, 0.64, 0.22, 4, 0.11, s], [0.48, 2.22, 0.70, 0.18, 4, 0.10, s],
      [-0.46, 2.29, 0.20, 0.60, 2, 0.05, s], [-0.24, 2.66, 0.22, 0.75, 2, 0.06, s], [0.09, 3.11, 0.22, 0.45, 2, 0.04, s],
      [0.66, 3.12, 0.28, 0.22, 2, 0.02, s], [0.52, 0.55, 0.20, 0.80, 2, 0.06, s], [0.66, 0.98, 0.22, 0.75, 2, 0.07, s],
      [0.33, 0.17, 0.20, 0.55, 2, 0.04, s], [-0.70, 1.81, 0.27, 0.18, 2, 0.02, s],
      [-1.00, 2.84, 0.66, 0.10, 3, 0.09, d], [-1.31, 0.87, 0.21, 0.85, 2, 0.07, d], [-0.93, 1.29, 0.26, 0.25, 2, 0.08, d],
      [-1.27, 1.78, 0.36, -0.24, 2, 0.04, d], [1.30, 0.61, 0.60, 0.08, 3, 0.08, d], [1.09, 1.36, 0.25, 0.25, 2, 0.08, d],
      [1.38, 1.90, 0.30, 0.25, 2, 0.06, d], [1.05, 2.92, 0.70, 0.18, 3, 0.09, d],
    ])(SAND, RED) },
    // The Black Bay Pro's. [R] stitches off btd_fabric-black-16.jpg (65 px a mm), width 1.8 there and 1.76 on m79470-0002's band picture;
    // yellow 221 189 32 on the photograph, 246 201 0 on Tudor's picture; the black yarn's lit tops 70, its middle 9 to 40. Same weave as the green one.
    black: { sheen: 0.35, ground: [38, 38, 41], bind: [30, 31, 34], bare: 1.0, edge: 0.98, seed: 79470, thick: [YELLOW], stripe: ((y) => [
      [-0.46, 0.67, 0.68, -0.20, 4, 0.10, y], [0.05, 2.94, 0.68, -0.15, 4, 0.11, y], [0.58, 2.32, 0.68, -0.18, 4, 0.10, y],
      [-0.65, 1.45, 0.42, -0.12, 2, 0.06, y], [-0.50, 2.44, 0.28, -0.70, 2, 0.06, y], [-0.68, 2.86, 0.24, -0.60, 2, 0.05, y],
      [0.00, 1.55, 0.25, 0.00, 2, 0.05, y], [-0.28, 2.04, 0.28, 0.00, 2, 0.05, y], [0.70, 0.36, 0.32, 0.00, 2, 0.06, y],
      [0.47, 0.84, 0.27, -0.70, 2, 0.06, y], [0.28, 1.24, 0.22, -0.60, 2, 0.05, y], [0.38, 3.45, 0.24, 0.00, 2, 0.05, y],
    ])(YELLOW) },
    // Plain black with a grey fleck [R]: on 79363n-0003_band-c.png the cloth is 1 2 2 in the middle, and an eighth of it is short grey ends, 101 101 102 and up.
    blackFleck: { sheen: 0.4, ground: [11, 11, 12], bind: [14, 14, 15], bare: -1, edge: 0, seed: 79363, thick: [], stripe: null, fleck: { col: [118, 118, 120], many: 2300 } },
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

  // ---------------------------------------------------------------------------------------------------------------------
  // The tile
  // ---------------------------------------------------------------------------------------------------------------------

  /** 32 fibres side by side, 64 steps each, every one with its own strength: -1 to 1 or so. */
  const THREADS = (() => {
    const R = rng(3), a = Array.from({ length: 32 }, () => [0.45 + 0.9 * R(), (R() - 0.5) * 0.9]);
    return Float32Array.from({ length: 2048 }, (_, k) => { const [amp, off] = a[k >> 6]; return Math.sin(6.2832 * (k % 64) / 64 - 1.5708) * amp + off * Math.sin(3.1416 * (k % 64) / 64); });
  })();

  /** A drawing of yarns: heights in mm and a colour a pixel, repeating along the strap. */
  function sheet(w, h, mmW, mmL, ground) {
    const H = new Float32Array(w * h).fill(-0.2), C = new Float32Array(w * h * 3);
    for (let k = 0; k < w * h; k++) { C[3 * k] = ground[0]; C[3 * k + 1] = ground[1]; C[3 * k + 2] = ground[2]; }
    const sx = w / mmW, sy = h / mmL;
    /**
     * One yarn from (x0, y0) to (x1, y1), mm from the tile's left edge and along it. r half its width, z how high its middle
     * stands, dip how far its ends go under, bow how far it bends sideways, fibres across its width, lay their slant.
     */
    const yarn = ({ x0, y0, x1, y1, r, z, dip = 0.3, bow = 0, col, tone = 1, fibres = 3, lay = 0.5, phase = 0, sq = 3 }) => {
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, lx = x1 - x0, ly = y1 - y0, len = Math.hypot(lx, ly) / 2 + r * 0.35;
      const ax = lx / 2 / (len - r * 0.35), ay = ly / 2 / (len - r * 0.35);
      const ex = Math.abs(ax) * len + (r + Math.abs(bow)) * Math.abs(ay) + r * 0.2, ey = Math.abs(ay) * len + (r + Math.abs(bow)) * Math.abs(ax) + r * 0.2;
      const i0 = Math.max(0, Math.ceil((mx - ex) * sx)), i1 = Math.min(w - 1, Math.floor((mx + ex) * sx));
      const j0 = Math.ceil((my - ey) * sy), j1 = Math.floor((my + ey) * sy);
      for (let j = j0; j <= j1; j++) {
        const row = (((j % h) + h) % h) * w, dy = j / sy - my;
        for (let i = i0; i <= i1; i++) {
          const dx = i / sx - mx, t = (dx * ax + dy * ay) / len;
          if (t <= -1 || t >= 1) continue;
          const end = Math.abs(t) ** sq, rr = r * (1 - 0.32 * end), d = (dx * ay - dy * ax - bow * (1 - 2 * t * t)) / rr;
          if (d <= -1 || d >= 1) continue;
          // the fibres: two sets of fine threads, unequal and slightly crossed, so a yarn looks spun and not moulded
          const round = Math.sqrt(1 - d * d), q = Math.asin(d) / 3.1416 * fibres + t * lay + phase;
          const f = 0.75 * THREADS[((q + 40 * phase) * 64) & 2047] + 0.5 * THREADS[((q * 1.7 - t * 0.5 * lay + 23 * phase + 9) * 64) & 2047];
          const height = z - dip * end - r * 0.75 * (1 - round) + 0.016 * f * round, k = row + i;
          if (height <= H[k]) continue;
          H[k] = height;
          const lit = tone * (0.80 + 0.20 * round) * (1 + 0.24 * f) * (1 - 0.12 * end);
          C[3 * k] = col[0] * lit; C[3 * k + 1] = col[1] * lit; C[3 * k + 2] = col[2] * lit;
        }
      }
    };
    /** The two maps. hollow: how dark the deepest gaps get. */
    const maps = (hollow, relief) => {
      const n = w * h, B = new Float32Array(n), tmp = new Float32Array(n), rad = Math.round(0.17 * sx), rad2 = Math.round(0.17 * sy);
      for (let j = 0; j < h; j++) {                      // blurred heights: a running mean along, then across
        let sum = 0; const o = j * w;
        for (let i = -rad; i <= rad; i++) sum += H[o + clamp(i, 0, w - 1)];
        for (let i = 0; i < w; i++) { tmp[o + i] = sum / (2 * rad + 1); sum += H[o + Math.min(w - 1, i + rad + 1)] - H[o + Math.max(0, i - rad)]; }
      }
      const col = new Float32Array(w);
      for (let j = -rad2; j <= rad2; j++) { const o = (((j % h) + h) % h) * w; for (let i = 0; i < w; i++) col[i] += tmp[o + i]; }
      for (let j = 0; j < h; j++) {
        const o = j * w, add = ((j + rad2 + 1) % h) * w, sub = ((j - rad2 + h) % h) * w;
        for (let i = 0; i < w; i++) { B[o + i] = col[i] / (2 * rad2 + 1); col[i] += tmp[add + i] - tmp[sub + i]; }
      }
      const colour = new Uint8Array(n * 4), normal = new Uint8Array(n * 4);
      // three.js counts the faster-running of the two texture axes as 1, so the slower one's slopes are given back here
      const kx = relief * sx / 2 * mmW / Math.min(mmW, mmL), ky = relief * sy / 2 * mmL / Math.min(mmW, mmL);
      for (let j = 0; j < h; j++) {
        const o = j * w, up = ((j + 1) % h) * w, dn = ((j - 1 + h) % h) * w;
        for (let i = 0; i < w; i++) {
          const k = o + i, deep = clamp((B[k] - H[k]) / 0.13 + 0.12, 0, 1), shade = 1 - (1 - hollow) * deep;
          for (let c = 0; c < 3; c++) colour[4 * k + c] = clamp(C[3 * k + c] * shade, 0, 255);
          colour[4 * k + 3] = 255;
          const nx = -(H[o + Math.min(w - 1, i + 1)] - H[o + Math.max(0, i - 1)]) * kx, ny = -(H[up + i] - H[dn + i]) * ky;
          const cap = Math.min(1, 1.6 / Math.max(1e-6, Math.hypot(nx, ny))), l = 1 / Math.hypot(nx * cap, ny * cap, 1);
          normal[4 * k] = 127.5 + 127.5 * nx * cap * l; normal[4 * k + 1] = 127.5 + 127.5 * ny * cap * l; normal[4 * k + 2] = 127.5 + 127.5 * l; normal[4 * k + 3] = 255;
        }
      }
      return { colour, normal, w, h };
    };
    return { yarn, maps };
  }

  /** The strap's cloth. x from the middle of the strap, y along it (towards the tail), the outer face as the reader sees it. */
  function paintCloth(cloth) {
    const { ground: GREEN, stripe, bare, edge, thick } = cloth;
    const S = sheet(PX_W, PX_L, TILE_W, TILE_L, GREEN.map(v => v * 0.2)), R = rng(cloth.seed), X0 = TILE_W / 2;
    const j = (a) => (R() - 0.5) * 2 * a;
    // a yarn by its middle, its half length and its lean from straight along the strap, leaning like "/"
    const put = (x, y, half, lean, o) => {
      const dx = Math.sin(lean) * half, dy = Math.cos(lean) * half;
      S.yarn({ x0: X0 + x + dx, y0: y - dy, x1: X0 + x - dx, y1: y + dy, phase: R(), tone: 1 + j(0.08), ...o });
    };
    // a stitch of n threads side by side, a little splayed and uneven at the ends, black between them
    const stitch = (x, y, half, lean, n, gap, o) => {
      for (let k = 0; k < n; k++) {
        const off = (k - (n - 1) / 2) * gap, mid = 1 - Math.abs(off) / (n * gap);
        put(x + off * Math.cos(lean) + j(0.012), y + off * Math.sin(lean) + j(0.05), half * (0.86 + 0.14 * mid + j(0.06)), lean - off * 0.25 + j(0.04), { fibres: 1.4, lay: 0.5, sq: 5, dip: 0.13, ...o, z: o.z + 0.05 * mid });
      }
    };
    // --- what lies under the ribs: the cloth is packed full, so dark ends of yarn show in the gaps
    for (let y = 0; y < TILE_L - 0.05; y += TILE_L / 44) for (let x = -HW - 0.2; x < HW + 0.25; x += 0.34) {
      put(x + j(0.12), y + j(0.10), 0.20 + j(0.06), 0.72 + j(0.45), { r: 0.08 + j(0.015), z: -0.10 + j(0.03), dip: 0.10, col: GREEN, tone: 0.66 + j(0.24), fibres: 1.2, lay: 0.5, sq: 2.6 });
    }
    // --- the green ground, rib by rib. The repeat is [R] on two pictures: 1.0 by 1.8 on the flat one, 1.03 on the front one
    for (let c = -11; c <= 11; c++) {
      for (let r = 0; r < 4; r++) {
        const x = c * COL + 0.18 + j(0.03), y = c * RISE + r * REPEAT + j(0.04);
        const inside = (dx) => Math.abs(x + dx) > bare && Math.abs(x + dx) < HW + 0.1;
        // the main stitch of the rib, four threads, then the thinner one beside it, three
        if (inside(0)) stitch(x, y, 0.58, 0.30 + j(0.05), 4, 0.122, { r: 0.068, z: 0.07, bow: 0.03, col: GREEN, tone: 1 + j(0.1) });
        if (inside(0.5)) stitch(x + 0.50, y + 0.88, 0.56, 0.36 + j(0.05), 3, 0.122, { r: 0.066, z: 0.05, bow: -0.03, col: GREEN, tone: 0.94 + j(0.1) });
        // between the ribs: short curved stitches lying nearly across, and a knob under them
        for (let q = 0; q < 4; q++) if (inside(0.66 + 0.1 * q)) put(x + 0.66 + 0.10 * q + j(0.03), y - 0.42 + 0.26 * q + j(0.03), 0.23 + j(0.03), 1.0 - 0.07 * q + j(0.1), { r: 0.066, z: 0.04 - 0.012 * q, dip: 0.12, bow: 0.06, col: GREEN, tone: 1.08 + j(0.18), fibres: 1, lay: 0.3, sq: 2.6 });
        if (inside(1.33)) stitch(x + 1.33, y + 0.72, 0.17, 0.8 + j(0.15), 2, 0.13, { r: 0.07, z: 0.0, dip: 0.12, col: GREEN, tone: 1.0 + j(0.15), sq: 2.6 });
        if (inside(0.18)) put(x + 0.16, y + 0.84, 0.18, 0.75 + j(0.2), { r: 0.07, z: 0.0, dip: 0.12, col: GREEN, tone: 0.95 + j(0.15), fibres: 1, sq: 2.6 });
      }
    }
    // --- the edges: short stitches wrapping round
    const nEdge = 48, pitch = TILE_L / nEdge;
    for (const side of [-1, 1]) for (let k = 0; k < nEdge; k++) {
      const y = k * pitch + j(0.03);
      S.yarn({ x0: X0 + side * (HW - 0.1 + j(0.10)), y0: y + 0.10 * side, x1: X0 + side * (HW + 0.55), y1: y - 0.10 * side, r: 0.095, z: 0.02, dip: 0.08, col: GREEN, tone: 0.95 + j(0.14), fibres: 1.4, lay: 0.6, phase: R() });
    }
    if (cloth.fleck) for (let q = 0; q < cloth.fleck.many; q++) put(j(HW), R() * TILE_L, 0.07 + 0.09 * R(), j(1.1), { r: 0.034 + j(0.01), z: 0.16, dip: 0.1, col: cloth.fleck.col, tone: 0.75 + j(0.4), fibres: 1, sq: 2.6 });
    // --- the stripe
    if (stripe) for (let r = 0; r < 4; r++) {
      for (const [x, y, half, lean, n, z, col] of stripe) {
        const red = thick.includes(col);
        stitch(x + j(0.03), y + r * REPEAT + j(0.03), half, lean + j(0.05), n, red ? 0.135 : 0.14, { r: red ? 0.082 : 0.077, z, col, dip: 0.12 });
      }
      // the green yarns showing between them, lying across
      for (let q = 0; q < 12; q++) put(j(edge - 0.2), (r + q / 12) * REPEAT, 0.34, 1.35 + j(0.12), { r: 0.075, z: -0.05, dip: 0.08, col: GREEN, tone: 0.7, fibres: 1 });
      for (const side of [-1, 1]) for (let q = 0; q < 14; q++) put(side * edge + j(0.1), (r + (q + 0.5) / 14) * REPEAT, 0.2, 1.1 + j(0.2), { r: 0.07, z: 0.0, dip: 0.1, col: GREEN, tone: 0.95 + j(0.15), fibres: 1 });
    }
    return S.maps(0.0, RELIEF);
  }

  /** The whipped cord of the bound end: stitches side by side round it, 2.4 mm of it, across = once round. */
  function paintBinding(BIND) {
    const w = 256, h = 256, mmW = 3.6, mmL = 2.4, S = sheet(w, h, mmW, mmL, BIND.map(v => v * 0.4)), R = rng(11), n = 11;
    for (let k = 0; k < n; k++) for (const part of [-0.1, 1.7]) {
      const y = (k + (R() - 0.5) * 0.3) * mmL / n;
      S.yarn({ x0: part, y0: y - 0.16, x1: part + 2.0, y1: y + 0.2, r: 0.135, z: 0.05, dip: 0.06, col: BIND, tone: 0.92 + 0.16 * R(), fibres: 1.5, lay: 0.6, phase: R(), sq: 6 });
    }
    return S.maps(0.35, 0.8);
  }

  function texture(data, w, h, aniso, srgb) {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The shape
  // ---------------------------------------------------------------------------------------------------------------------

  /** Half the tail's width, d mm before its tip [R]: 5.2 at 1.6, 6.8 at 3.0, 8.0 at 4.3, 9.3 at 6.7 on the picture. */
  const flapHalf = (d) => HW * (1 - Math.max(0, 1 - d / O.flap) ** 1.9) ** 0.55;

  /** How much light the outer face gets beside the case, where the bezel and the case stand over it. */
  function shadeAt(f, h) {
    const y = Math.abs(f.y + f.ny * h), z = f.z + f.nz * h;
    if (z < -8 || y > 30) return 1;
    if (y < D.caseUnderR + 1.9 && z < 2) return 0.3;     // down the slot and behind the case
    return 0.42 + 0.58 * smooth((y - D.bezelR) / 3.2);
  }

  /** The 12 o'clock side is dark where the tail lies on it: seen only through the tail's holes and at its rim. */
  function underTail(L, s, x) {
    if (s > L.sAt.bar12 - 20 || s < L.sAt.fold) return 1;
    const a = L.foldA - (s - L.sAt.fold), d = a - O.tip;  // a along the buckle, d mm in from the tail's tip
    if (d <= 0 || a > O.topBar0) return 1;
    return 1 - 0.72 * smooth((flapHalf(Math.min(d, O.flap)) - Math.abs(x)) / 1.2 + 0.15);
  }

  function buildCloth(L) {
    const inset = 0.5, end = L.length - inset;           // the cloth stops inside the binding
    const half = (s) => { const d = L.length - s; return d >= O.flap ? HW : Math.max(0.05, flapHalf(d) - inset * smooth((O.flap - d) / 1.5)); };
    // stations: close together on the bends and round the tip, and one on each side of every hole
    const holes = L.holes.map(s => [s - O.holeLen / 2, s + O.holeLen / 2]), at = new Set();
    const span = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); for (let k = 0; k <= n; k++) at.add(+(a + (b - a) * k / n).toFixed(4)); };
    const { fold, bar12, bar6, buckle } = L.sAt;
    span(0, fold - 2.6, 0.5); span(fold - 2.6, fold + 0.4, 0.09); span(fold + 0.4, bar12, 0.5); span(bar12, bar12 + 9.5, 0.13);
    span(bar12 + 9.5, bar6 - 9.5, 0.8); span(bar6 - 9.5, bar6, 0.13); span(bar6, buckle, 0.5); span(buckle, L.length - O.flap, 0.35);
    for (let k = 0; k <= 40; k++) at.add(+(end - (O.flap - inset) * (1 - Math.sin(Math.PI / 2 * k / 40))).toFixed(4));
    for (const h of holes) for (const s of h) at.add(+s.toFixed(4));
    const cut = new Set(holes.flat().map(s => +s.toFixed(4)));
    let st = [...at].sort((a, b) => a - b);
    st = st.filter((s, i) => cut.has(s) || (![...cut].some(c => Math.abs(c - s) < 0.06) && (i === 0 || s - st[i - 1] > 0.02)));

    // Round the section: across the outer face, round the edge, back along the wrist side. e is where the drawing is read,
    // mm from its middle: it runs out over the edge to the tile's own rim and comes back on the wrist side.
    const nr = 6, hw2 = O.holeW / 2, face = HW - EDGE, rim = TILE_W / 2, wall = 0.12;
    const steps = [0.27, 0.5, 0.72].map(t => face - (face - hw2) * t), across = [-face, ...steps.map(x => -x), -hw2, 0, hw2, ...steps.slice().reverse(), face];
    const side = [];
    for (let k = 1; k <= nr; k++) { const w = Math.PI / 2 * k / nr; side.push([face + EDGE * Math.sin(w), T / 2 - EDGE * (1 - Math.cos(w)), face + (rim - wall - face) * k / nr]); }
    const upper = side.map(([x, h, e]) => ({ x, h, e })), lower = side.map(([x, h, e]) => ({ x, h: -h, e, under: true })).reverse();
    const flip = (c) => ({ ...c, x: -c.x, e: -c.e });
    const cols = [
      ...across.map(x => ({ x, h: T / 2, e: x })), ...upper, { x: HW, h: 0, e: rim }, ...lower,
      ...across.slice().reverse().map(x => ({ x, h: -T / 2, e: x, under: true })), ...lower.slice().reverse().map(flip), { x: -HW, h: 0, e: -rim }, ...upper.slice().reverse().map(flip),
    ];
    const n = cols.length, F = st.map(s => L.frame(s)), W = st.map(half);
    // round the tip the section narrows: the columns inside keep their share of the width, the edge keeps its shape
    const squeeze = (c, w) => (w >= HW ? c.x : Math.abs(c.x) <= face ? c.x * Math.max(0, w - EDGE) / face : Math.sign(c.x) * Math.max(0, w - HW + Math.abs(c.x)));
    const pos = (i, j, o) => { const f = F[i], c = cols[j]; o[0] = squeeze(c, W[i]); o[1] = f.y + f.ny * c.h; o[2] = f.z + f.nz * c.h; };
    const g = gridGeo(st.length, n, pos,
      (i, j, o) => { const c = cols[j % n]; o[0] = 0.5 + (W[i] < HW ? squeeze(c, W[i]) : c.e) / TILE_W; o[1] = st[i] / TILE_L; },
      { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = cols[j].under ? 0.85 : shadeAt(F[i], cols[j].h) * underTail(L, st[i], cols[j].x); } });
    // the skin over the holes is taken out
    const row = new Map(st.map((s, i) => [s, i])), gone = new Set();
    const c0 = across.indexOf(-hw2), cu = cols.findIndex(c => c.under && c.x === hw2);
    for (const [a, b] of holes) for (let i = row.get(+a.toFixed(4)); i < row.get(+b.toFixed(4)); i++) for (const j of [c0, c0 + 1, cu, cu + 1]) gone.add(i * n + j);
    const idx = g.index.array, keep = [];
    for (let q = 0; q < idx.length; q += 6) if (!gone.has(q / 6)) for (let k = 0; k < 6; k++) keep.push(idx[q + k]);
    g.setIndex(keep);
    const list = [g, ...holes.map(([a, b]) => holeWalls(L, a, b))];
    // TRICK, stated: the case is round between the lugs and the cloth is straight, so a tipped view finds a sliver of
    // daylight in the four corners. A thin flap of the same cloth fills each one, level with the case's underside, in shade.
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const m = 12, r = D.caseUnderR - 0.1, x0 = 3.5, x1 = D.lugGap / 2 - 0.01, at = (i) => sx * (x0 + (x1 - x0) * i / m);
      const y = (i, j) => sy * (j ? D.caseUnderR + 0.02 : Math.sqrt(r * r - at(i) ** 2));
      list.push(gridGeo(m + 1, 2, (i, j, o) => { o[0] = at(i); o[1] = y(i, j); o[2] = 0.35; },
        (i, j, o) => { o[0] = 0.5 + at(i) / TILE_W; o[1] = -y(i, j) / TILE_L; }, { flip: sx * sy < 0, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.2; } }));
    }
    // the folded end's own cut face
    list.push(capAt(L, 0, cols, -1), capAt(L, end, cols.map(c => ({ ...c, x: squeeze(c, half(end)) })), 1));
    return merge(list);
  }

  function capAt(L, s, cols, dir) {
    const f = L.frame(s), n = cols.length;
    return gridGeo(2, n, (i, j, o) => { const c = cols[j], k = i ? 1 : 0; o[0] = c.x * k; o[1] = f.y + f.ny * c.h * k; o[2] = f.z + f.nz * c.h * k; },
      (i, j, o) => { o[0] = 0.3 + 0.02 * i; o[1] = j * 0.01; }, { closedJ: true, flip: dir > 0, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.5; } });
  }

  /** The cut walls of a hole, and the four small corners that round it off on both faces. */
  function holeWalls(L, a, b) {
    const hw = O.holeW / 2, line = [], corners = [[hw, b, 0], [-hw, b, 1], [-hw, a, 2], [hw, a, 3]], list = [];
    const spot = (x, s, h, o) => { const f = L.frame(s); o[0] = x; o[1] = f.y + f.ny * h; o[2] = f.z + f.nz * h; };
    for (const [x, s, q] of corners) {
      const cx = x - Math.sign(x) * HOLE_R, cs = s === b ? s - HOLE_R : s + HOLE_R, bend = [];
      for (let k = 0; k <= 5; k++) { const w = Math.PI / 2 * (q + k / 5); bend.push([cx + HOLE_R * Math.cos(w), cs + HOLE_R * Math.sin(w)]); }
      line.push(...bend);
      for (const h of [T / 2, -T / 2]) list.push(gridGeo(6, 2, (i, j, o) => (j ? spot(x, s, h, o) : spot(bend[i][0], bend[i][1], h, o)),
        (i, j, o) => { const p = j ? [x, s] : bend[i]; o[0] = 0.5 + p[0] / TILE_W; o[1] = p[1] / TILE_L; }, { flip: h > 0, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.9; } }));
    }
    const hs = [T / 2, T / 4, -T / 4, -T / 2];
    list.push(gridGeo(line.length, 4, (i, j, o) => spot(line[i][0], line[i][1], hs[j], o),
      (i, j, o) => { o[0] = 0.62 + hs[j] / TILE_W; o[1] = i * 0.012; }, { closedI: true, flip: false, color: (i, j, o) => { o[0] = o[1] = o[2] = [0.7, 0.45, 0.4, 0.5][j]; } }));
    return merge(list);
  }

  /** The bound edge: a flattened cord along the tail's outline, sinking into the edges where the rounding starts. */
  function buildBinding(L) {
    const pts = [], n = 120;
    for (let k = 0; k <= n; k++) {                       // evenly round the outline, from one side over the tip to the other
      const w = -1 + 2 * k / n, d = O.flap * (1 - Math.cos(Math.PI / 2 * Math.abs(w) ** 1.15)) * 0.985;
      pts.push([Math.sign(w) * (Math.abs(w) < 1e-9 ? 0 : flapHalf(d)), L.length - d]);
    }
    const N = pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(a[1] - b[1]) / l * -1, -(b[0] - a[0]) / l * -1]; });
    const len = [0];
    for (let k = 1; k <= n; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const m = 18, rIn = O.bind / 2, rUp = T / 2 + 0.05;
    return gridGeo(n + 1, m, (i, j, o) => {
      const w = 2 * Math.PI * j / m, q = 0.72 + 0.28 * smooth(Math.min(len[i], len[n] - len[i]) / 1.6);
      // out is away from the cloth, seen in the plane of the strap
      let ox = N[i][0], os = N[i][1];
      if (ox * pts[i][0] + os * (pts[i][1] - (L.length - O.flap)) < 0) { ox = -ox; os = -os; }
      const c = Math.cos(w), sn = Math.sin(w), off = -rIn + rIn * q * Math.sign(c) * Math.abs(c) ** 0.8, h = rUp * q * Math.sign(sn) * Math.abs(sn) ** 0.8;
      const f = L.frame(pts[i][1] + os * off);
      o[0] = pts[i][0] + ox * off; o[1] = f.y + f.ny * h; o[2] = f.z + f.nz * h;
    }, (i, j, o) => { o[0] = j / m; o[1] = len[i] / 2.4; }, { closedJ: true, flip: false, color: (i, j, o) => { o[0] = o[1] = o[2] = Math.sin(2 * Math.PI * j / m) < -0.3 ? 0.4 : 1; } });
  }

  /** Vertex shading, for the kit's steels that take it (brushedAO, polishedAO). */
  function shaded(g, f) {
    const n = g.attributes.position.count, c = new Float32Array(3 * n);
    for (let k = 0; k < n; k++) c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = f(k);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }

  async function buildStrap({ M, report, model }) {
    const L = solveStrap(), group = new THREE.Group();
    group.name = 'strap';
    const t0 = performance.now(), worn = CLOTHS[model && model.cloth] || CLOTHS.green, cloth = paintCloth(worn), bound = paintBinding(worn.bind), paintMs = Math.round(performance.now() - t0);

    const fabric = (maps, name) => {
      const paint = { color: 0xffffff, roughness: 0.92, metalness: 0, vertexColors: true };
      // sheen: a row whose cloth is so black that a common surface's own grey gloss would show over it says how much of that is left
      const m = worn.sheen == null ? new THREE.MeshStandardMaterial(paint) : new THREE.MeshPhysicalMaterial({ ...paint, specularIntensity: worn.sheen });
      m.name = name;
      m.map = texture(maps.colour, maps.w, maps.h, M.maxAniso, true);
      m.normalMap = texture(maps.normal, maps.w, maps.h, M.maxAniso, false);
      return m;
    };
    const add = (g, m, name) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
    add(buildCloth(L), fabric(cloth, 'strap cloth'), 'strap cloth');
    add(buildBinding(L), fabric(bound, 'strap binding'), 'strap binding');

    // [E] the spring bars, across the whole gap. They lie in the shade of the cloth: through its holes they show dark, not bright
    const bar = ([y, z]) => { const g = new THREE.CylinderGeometry(O.barR, O.barR, D.lugGap + 0.3, 24, 1); g.rotateZ(Math.PI / 2); g.translate(0, y, z); shaded(g, () => 0.1); return g; };
    add(merge(L.bars.map(bar)), M.brushedAO, 'spring bars');

    let triangles = 0;
    group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.strap = { ...L.summary, triangles, draws: group.children.length, paintMs };
    for (const f of L.failures) report.warnings.push(`strap: ${f}`);
    bothSides(group, 'strap cloth');      // at the lugs one looks in under the loops
    return { group };
  }

  return { paintCloth, buildStrap };
};
