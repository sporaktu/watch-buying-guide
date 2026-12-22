// "Petite Tapisserie": the dial's raised squares, as geometry, and the finest cutting on them, as small repeating maps.
// The squares are cut by an engine that follows a disc turning about the centre, so everything carries fine concentric
// lines: unbroken on the flat tops, broken into rows of tiny diamonds in the grooves [R]. That turned grain is what makes
// two opposite wedges of squares light up while the others go dark, and the wedges swing round as the watch turns.
// Pure shapes and pixels; dial.js gives them their materials.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

const TAU = 2 * Math.PI;
const LINE = 0.066;                   // [R] from one concentric line to the next
const ROWS = 8;                       // lines in one repeat of the maps
const DOTS = 896, DOTS_IN_MAP = 8;    // [R] diamonds round the dial: 0.084 apart at r 12, closing up to plain lines inwards
const CORNER = 0.1, FOOT_CORNER = 0.15; // [R] the squares' rounded corners, top and foot
const EDGE = 0.02;                    // the crisp top edge is eased this much

/** Keep what lies outside the date window's frame: a convex polygon in, up to four out. */
function outsideDate(poly) {
  const cut = (p, side, at, keepLess) => {        // clip a convex polygon at x or y = at
    const inn = [], out = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], da = a[side] - at, db = b[side] - at;
      (da <= 0 ? inn : out).push(a);
      if (da * db < 0) { const t = da / (da - db), m = a.map((v, k) => v + (b[k] - v) * t); inn.push(m); out.push(m); }
    });
    return keepLess ? [inn, out] : [out, inn];
  };
  const res = [];
  let rest = poly;
  for (const [side, at, less] of [[0, D.dateX0, true], [0, D.dateX1, false], [1, -D.dateH, true], [1, D.dateH, false]]) {
    if (rest.length < 3) break;
    const [keep, on] = cut(rest, side, at, less);
    if (keep.length > 2) res.push(keep);
    rest = on;
  }
  return res;
}

/** Collects flat or shaded polygons, and gives them the turned grain's coordinates: U round the dial, V outwards. */
function soup(perTurn) {
  const P = [], N = [], U = [], C = [], T = [];
  return {
    /** corners [x, y, z, nx, ny, nz, grey]; `up`: the side of the dial (y above or below 0) it belongs to */
    poly(p, up) {
      for (let i = 2; i < p.length; i++) for (const v of [p[0], p[i - 1], p[i]]) {
        P.push(v[0], v[1], v[2]);
        const l = Math.hypot(v[3], v[4], v[5]); N.push(v[3] / l, v[4] / l, v[5] / l);
        let a = Math.atan2(v[1], v[0]);
        if (up && a < 0) a += TAU; else if (!up && a > 0) a -= TAU;
        U.push(a / TAU * perTurn, Math.hypot(v[0], v[1]) / (LINE * ROWS));
        C.push(v[6], v[6], v[6]);
        // the grain's direction, given point by point: worked out from U and V it jumps at a square's diagonal near the centre
        const r = Math.hypot(v[0], v[1]); T.push(...(r > 1e-6 ? [-v[1] / r, v[0] / r] : [1, 0]), 0, -1);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['tangent', T, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
      return g;
    },
  };
}

const near = (poly) => Math.min(...poly.map(p => Math.hypot(p[0], p[1])));

/**
 * The squares and the grooves' floor: { squares, floor }. shade(r) is a grey 0..1 for the smoked dial. Whatever lies
 * under the inner ring is left out; squares on the ring's edge run on under it, as they do on the watch.
 */
export function tapisserieGeometry(shade = () => 1) {
  const a = D.tileTop / 2, b = D.tileFoot / 2, SEG = 3, squares = soup(DOTS / DOTS_IN_MAP), floor = soup(DOTS / DOTS_IN_MAP);
  const limit = D.dialR + 0.2;
  const ring = (half, r) => {                      // a rounded square, anticlockwise: [x, y, outward x, outward y]
    const out = [];
    for (let q = 0; q < 4; q++) for (let i = 0; i <= SEG; i++) {
      const t = (q + i / SEG) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t), sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1;
      out.push([sx * (half - r) + r * c, sy * (half - r) + r * s, c, s]);
    }
    return out;
  };
  const top = ring(a - EDGE, CORNER), edge = ring(a, CORNER + EDGE), foot = ring(b, FOOT_CORNER), n = top.length;
  const rise = D.dialZ - D.grooveZ, run = b - a, sl = Math.hypot(rise, run), nh = rise / sl, nz = run / sl;
  const N = Math.ceil(limit / D.tilePitch);
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    const cx = (i + 0.5) * D.tilePitch, cy = (j + 0.5) * D.tilePitch, up = cy > 0;
    if (Math.hypot(Math.max(0, Math.abs(cx) - b), Math.max(0, Math.abs(cy) - b)) > limit) continue;
    const g = shade(Math.hypot(cx, cy));
    const put = (p) => { for (const q of outsideDate(p)) squares.poly(q, up); };
    put(top.map(p => [cx + p[0], cy + p[1], D.dialZ, 0, 0, 1, g]));
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, at = (p, z, h, w, s) => [cx + p[0], cy + p[1], z, p[2] * h, p[3] * h, w, g * s];
      put([at(foot[k], D.grooveZ, nh, nz, 0.5), at(foot[m], D.grooveZ, nh, nz, 0.5), at(edge[m], D.dialZ - EDGE * 0.7, nh, nz, 1), at(edge[k], D.dialZ - EDGE * 0.7, nh, nz, 1)]);
      put([at(edge[k], D.dialZ - EDGE * 0.7, 0.5, 1, 1), at(edge[m], D.dialZ - EDGE * 0.7, 0.5, 1, 1), at(top[m], D.dialZ, 0.5, 1, 1), at(top[k], D.dialZ, 0.5, 1, 1)]);
    }
  }
  const s = D.tilePitch / 2, F = Math.ceil(limit / s);
  for (let i = -F; i < F; i++) for (let j = -F; j < F; j++) {
    const at = (u, v) => { const x = (i + u) * s, y = (j + v) * s; return [x, y, D.grooveZ, 0, 0, 1, shade(Math.hypot(x, y))]; };
    const p = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
    if (near(p) > limit) continue;
    for (const q of outsideDate(p)) floor.poly(q, j >= 0);
  }
  return { squares: squares.geometry(), floor: floor.geometry() };
}

/** A tileable normal map and brightness map from a height function h(u, v), both 0..1 across one repeat, in mm. */
function maps(size, h, wide, tall, light) {
  const nrm = new Uint8Array(size * size * 4), col = new Uint8Array(size * size * 4), e = 1 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) * e, v = (y + 0.5) * e, k = (y * size + x) * 4;
    const dx = (h(u + e / 2, v) - h(u - e / 2, v)) / (e * wide), dy = (h(u, v + e / 2) - h(u, v - e / 2)) / (e * tall), l = Math.hypot(dx, dy, 1);
    nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
    col[k] = col[k + 1] = col[k + 2] = 255 * light(u, v); col[k + 3] = 255;
  }
  const tex = (d, srgb) => {
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  };
  return { normal: tex(nrm, false), color: tex(col, true) };
}

const frac = (x) => x - Math.floor(x);

/** { lines, dots }: for the tops, plain turned lines; for the grooves, the same lines broken into staggered diamonds. */
export function tapisserieMaps() {
  const wide = TAU * 11 / (DOTS / DOTS_IN_MAP), tall = LINE * ROWS;
  const vary = (v) => 0.75 + 0.25 * Math.sin(TAU * v * 3) * Math.sin(TAU * v * 5 + 1);
  const ridge = (v) => Math.abs(2 * frac(v * ROWS) - 1);      // 0 at the crest, 1 in the cut
  const lines = maps(256, (u, v) => -0.013 * vary(v) * ridge(v) ** 1.6, wide, tall, (u, v) => 1 - 0.45 * ridge(v) ** 3);
  const gem = (u, v) => {
    const row = Math.floor(v * ROWS), x = Math.abs(2 * frac(u * DOTS_IN_MAP + (row & 1) * 0.5) - 1), y = Math.abs(2 * frac(v * ROWS) - 1);
    return Math.max(0, 1 - 0.95 * x - 0.95 * y);
  };
  const dots = maps(256, (u, v) => 0.02 * gem(u, v), wide, tall, (u, v) => 0.55 + 0.45 * Math.min(1, 2.2 * gem(u, v)));
  return { lines, dots, dispose() { for (const m of [lines, dots]) { m.normal.dispose(); m.color.dispose(); } } };
}
