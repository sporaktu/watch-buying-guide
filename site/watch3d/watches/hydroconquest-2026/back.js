// The case back: solid, screwed in. Everything below z = 0 inside D.backR, down to D.backZ on its flat ring.
// From the edge inward, as Longines's own picture of this reference shows it (hydro-gallery-caseback-wordmark-emblem.png):
//   a thin polished rim; a cone brushed in circles with six key notches, whose blasted floors run nearly level while the
//   cone rises; a flat ring brushed in circles and engraved; a narrow blasted groove; a raised rim; and a blasted field
//   with LONGINES on an arc, a globe with its lines cut through a turned disc, and the winged hourglass, all in relief.
//
// Built facing +Z, as a dial is, inside a group turned half a turn about Y, so lettering set the normal way reads
// correctly from behind and the crown is on the left with 12 up. Heights h are measured down from the mid-case (h = -z).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, insetPoly, polyArea, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { satinLight } from './finish.js';
import { square, longinesLetters, wings, fillPolys, plain } from './lettering.js';

// The back's radii and heights are in dims.js, read through a camera fitted to that picture; here is only what is raised
// from or cut into it. [R] read off the same picture, [E] estimate.
const BACK = {
  globeR: 5.05,          // [R]
  parallels: [3.68, 1.57], meridians: [1.57, 3.55], cut: 0.1,   // [R] middles of the cuts at the equator; half a cut's width
  foot: 6.0, cap: 3.3,   // [R] LONGINES: feet at this radius, height of its capitals
  wingsW: 15.5, wingsTop: -5.85,    // [R]
};
// [R] The middle of each letter of LONGINES, degrees clockwise from 12, and how much wider or narrower it is than on the dial.
const LETTERS = [[-113.6, 1], [-81.1, 1], [-44.8, 1], [-11.9, 1.07], [13.7, 1.02], [45.7, 1], [80.8, 0.97], [115.2, 1]];
// [R] The ring's engraving: where each line starts and ends, its feet's radius and its height. All feet point to the centre.
// The whole back sits 2.1 degrees clockwise of the lugs in the picture; here HYDROCONQUEST is centred on 12.
const LINES = [
  { text: 'HYDROCONQUEST', from: -47.4, to: 47.4, r: 12.5, cap: 1.28, bold: 0.012 },
  { text: '58304592', from: 53.1, to: 79.1, r: 12.52, cap: 1.06, plain: true },
  { text: '30bar (300meter)', from: 84.6, to: 139.1, r: 12.52, cap: 0.9, bold: 0.012 },
  { text: 'MAGNETIC RESISTANT', from: 145.2, to: 213.9, r: 12.52, cap: 0.9, bold: 0.012 },
  { text: 'STAINLESS STEEL', from: 219.4, to: 273.9, r: 12.52, cap: 0.9, bold: 0.012 },
  { text: 'L3.788.4', from: 281.3, to: 303.9, r: 12.5, cap: 0.94, plain: true },
];
const CUT_DEEP = 0.055;        // [E] depth of the engraving
const T = BRUSH_TILE, TOP = -D.backZ;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const SLOPE = (TOP + D.backConeZ) / (D.backConeR1 - D.backConeR);
const coneH = (r) => TOP - (r - D.backConeR) * SLOPE;

// ------------------------------------------------------------------------------------------------ the engraved ring's maps
/** Colour and normal maps for the flat ring, rolled out: U once round (12 o'clock in the middle, clockwise to the right),
 *  V from its inner edge out. The engraving is cut with sloping walls into the kit's own brushing, which runs round. */
function ringMaps(M, renderer) {
  const W = Math.min(8192, renderer.capabilities.maxTextureSize), r0 = D.backRingR, r1 = D.backConeR, rm = 13.1;
  const k = W / (TAU * rm), Hh = Math.round((r1 - r0) * k), n = W * Hh;        // pixels a (true) millimetre at the letters
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = x.strokeStyle = '#fff';
  // canvas units: millimetres at rm along, millimetres from r0 up. Row 0 of the texture data is the inner edge.
  x.setTransform(k, 0, 0, k, W / 2, 0);
  let widest = 0;
  for (const L of LINES) {
    // The feet's centre is wrapped into the strip; a line that crosses 6 o'clock is drawn a second time a whole turn away.
    for (const turn of [0, -360]) {
      const mid = (L.from + L.to) / 2 + turn, arc = (L.to - L.from) * DEG;
      if (L.plain) {
        const rr = L.r + L.cap / 2, n1 = [...L.text].reduce((s, ch) => s + (ch === '.' ? 0.30 / 0.62 : 1), 0), step = arc * rr / n1;
        x.save(); x.translate(mid * DEG * rm, L.r - r0); x.scale(rm / rr, 1);
        plain(x, L.text, L.cap, 0, 0, { w: step, stroke: L.cap * 0.115, squeeze: Math.min(1.1, step * 0.76 / (0.5 * L.cap)) });
        x.restore();
      } else {
        const set = square(L.text, L.cap, { width: arc * L.r });
        for (const g of set) {
          if (!g.polys.length) continue;
          // each letter stands straight at its own angle: every point is taken round the circle on its own
          const cx = g.x + g.w / 2, a0 = mid * DEG + cx / L.r;
          fillPolys(x, g.polys.map(p => p.map(([px, py]) => { const X = px - cx, Y = L.r + py; return [(a0 + Math.atan2(X, Y)) * rm, Math.hypot(X, Y) - r0]; })), L.bold);
        }
        widest = Math.max(widest, arc);
      }
    }
  }
  const px = x.getImageData(0, 0, W, Hh).data, R = 1;
  let a = new Float32Array(n), b = new Float32Array(n), inked = 0;
  for (let i = 0; i < n; i++) { a[i] = px[i * 4 + 3] / 255; inked += a[i]; }
  const soften = (from, to, lines, len, line, step, wrap) => {
    for (let l = 0; l < lines; l++) for (let i = 0, o = l * line; i < len; i++) {
      const p = i ? i - 1 : wrap ? len - 1 : 0, q = i < len - 1 ? i + 1 : wrap ? 0 : i;
      to[o + i * step] = (from[o + p * step] + 2 * from[o + i * step] + from[o + q * step]) / 4;
    }
  };
  for (let pass = 0; pass < 2 * R; pass++) { soften(a, b, Hh, W, W, 1, true); soften(b, a, W, Hh, 1, W, false); }

  const bn = M.brushN.image, bc = M.brushC.image.data, bs = bn.width, strength = M.brushed.normalScale.x;
  const tiles = Math.round(TAU * rm / T), su = bs * tiles / W, sv = bs / (T * k);   // the grain closes on itself
  const nrm = new Uint8Array(n * 4), col = new Uint8Array(n * 4), cut = CUT_DEEP * k / 2;
  for (let j = 0; j < Hh; j++) {
    const ty = j * sv, j0 = (ty | 0) % bs, j1 = (j0 + 1) % bs, fy = ty % 1, up = Math.min(Hh - 1, j + 1) * W, dn = Math.max(0, j - 1) * W;
    for (let i = 0; i < W; i++) {
      const tx = i * su, i0 = (tx | 0) % bs, i1 = (i0 + 1) % bs, fx = tx % 1, o = j * W + i, q = o * 4;
      const p0 = (j0 * bs + i0) * 4, p1 = (j0 * bs + i1) * 4, p2 = (j1 * bs + i0) * 4, p3 = (j1 * bs + i1) * 4;
      const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
      const nx = bn.data[p0] * w0 + bn.data[p1] * w1 + bn.data[p2] * w2 + bn.data[p3] * w3, ny = bn.data[p0 + 1] * w0 + bn.data[p1 + 1] * w1 + bn.data[p2 + 1] * w2 + bn.data[p3 + 1] * w3;
      const m = a[o], grain = strength * (1 - 0.7 * m), left = a[i ? o - 1 : o + W - 1], right = a[i < W - 1 ? o + 1 : o - W + 1];
      const sx = (nx / 127.5 - 1) * grain + cut * (right - left), sy = (ny / 127.5 - 1) * grain + cut * (a[up + i] - a[dn + i]), l = Math.hypot(sx, sy, 1);
      nrm[q] = (sx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (sy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (1 / l * 0.5 + 0.5) * 255;
      const tone = (bc[p0] * w0 + bc[p1] * w1 + bc[p2] * w2 + bc[p3] * w3) * (1 - 0.62 * m * m);
      col[q] = col[q + 1] = col[q + 2] = tone; nrm[q + 3] = col[q + 3] = 255;
    }
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(nrm, false), k, size: [W, Hh], inked: inked / n };
}

/** The even pits of bead blasting: a small tileable normal map, 1.4 mm a tile. */
function pits(M) {
  const n = 128, r = rng(42), h = Float32Array.from({ length: n * n }, () => r()), px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const sx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], sy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], l = Math.hypot(sx, sy, 1), q = (y * n + x) * 4;
    px[q] = (sx / l * 0.5 + 0.5) * 255; px[q + 1] = (sy / l * 0.5 + 0.5) * 255; px[q + 2] = (1 / l * 0.5 + 0.5) * 255; px[q + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = M.maxAniso; t.needsUpdate = true;
  return t;
}
const PIT = 1.4;

/** The shade at the feet of everything raised in the field: white, darkened round the given outlines, blurred. One texel
 *  square covers the field; places outside it read the white edge. Uses the second set of texture coordinates. */
function footShade(shapes, half) {
  const n = 1024, k = n / (2 * half), c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = x.strokeStyle = '#fff';
  x.setTransform(k, 0, 0, k, n / 2, n / 2);                        // row 0 of the data is the foot of the picture
  for (const s of shapes) fillPolys(x, s, 0.05);
  x.lineWidth = 0.16; x.beginPath(); x.arc(0, 0, D.backFieldR, 0, TAU); x.stroke();
  const px = x.getImageData(0, 0, n, n).data, w = Math.max(1, Math.round(FOOT.soft * k / 2)), data = new Uint8Array(n * n * 4);
  let a = Float32Array.from({ length: n * n }, (_, i) => px[i * 4 + 3] / 255), b = new Float32Array(n * n);
  for (let pass = 0; pass < 2; pass++) for (const [step, line] of [[1, n], [n, 1]]) {
    for (let l = 0; l < n; l++) {
      let sum = 0;
      const o = l * line;
      for (let i = -w; i <= w; i++) sum += a[o + Math.max(0, i) * step];
      for (let i = 0; i < n; i++) { b[o + i * step] = sum / (2 * w + 1); sum += a[o + Math.min(n - 1, i + w + 1) * step] - a[o + Math.max(0, i - w) * step]; }
    }
    [a, b] = [b, a];
  }
  for (let i = 0; i < n * n; i++) { const e = i % n === 0 || i % n === n - 1 || i < n || i >= n * n - n; data.fill(e ? 255 : 255 * (1 - (1 - FOOT.tone) * Math.min(1, a[i] * 1.6)), i * 4, i * 4 + 3); data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true;
  return t;
}
const FIELD = 0xb2b0ac, FIELD_ROUGH = 0.72;   // [R] a light warm grey, a little darker than the brushed letters: about 160 against 200 on the picture
const FOOT = { tone: 0.42, soft: 0.13 };      // [R] the shade round the feet of the letters: how light it is there, and how far it reaches, mm
const NOTCH = 0.52;                           // the notches' floors are the same metal in shade
const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };

// ------------------------------------------------------------------------------------------------ surfaces
// Points are given as [clock angle in radians, radius, h].
const at = ([a, r, h]) => [r * Math.sin(a), r * Math.cos(a), h];
function patch(rows, uv, normal, light = null) {
  const pts = rows.map(row => row.map(at)), make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = pts[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j], pts[i][j], i, j); o[0] = t[0]; o[1] = t[1]; }, { flip });
  let g = make(false), sum = 0;
  const N = g.attributes.normal, w = rows[0].length, want = (k) => unit(normal((k / w) | 0, k % w, rows[(k / w) | 0][k % w]));
  for (let k = 0; k < N.count; k++) { const d = want(k); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) { g.dispose(); g = make(true); }
  for (let k = 0; k < N.count; k++) g.attributes.normal.setXYZ(k, ...want(k));
  if (light) {                                                     // vertex colours: how much light reaches the place
    const c = new Float32Array(N.count * 3);
    for (let k = 0; k < N.count; k++) c.fill(light(rows[(k / w) | 0][k % w], k % w), k * 3, k * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return g;
}
const ROUND = Math.round(TAU * 17 / T);                        // brush tiles once round the cone
/** Tangents that run round the back, clockwise: without them three.js works them out from the texture coordinates, and
 *  where those are stretched (the ring's long map, the globe near its middle) it flattens the grain. */
function turned(g) {
  const P = g.attributes.position, t = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y) || 1; t.set([y / r, -x / r, 0, 1], i * 4); }
  g.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
  return g;
}
const uvRound = ([a, r]) => [a / TAU * ROUND, r / T];
const uvFlat = (_, p) => [p[0] / PIT, p[1] / PIT];

/** Half the notch's angle at radius r, its inner corners rounded. */
function notchHalf(r) {
  const { notchR0, notchR1, notchW0, notchW1, notchRound: q } = D, w = notchW0 + (notchW1 - notchW0) * (r - notchR0) / (notchR1 - notchR0), e = r - notchR0;
  return Math.asin((e < q ? w - q + Math.sqrt(Math.max(0, q * q - (q - e) * (q - e))) : w) / r);
}
const floorH = (r) => -D.notchZ0 - (D.notchZ1 - D.notchZ0) * (r - D.notchR0) / (D.notchR1 - D.notchR0);

function cone(steel, floors) {
  const { backConeR: coneR0, backConeR1: coneR1, notchR0, notchR1 } = D, STEP = TAU / D.backNotches, nor = (i, j, p) => [SLOPE * Math.sin(p[0]), SLOPE * Math.cos(p[0]), 1];
  const ring = (ra, rb) => patch([0, 0.5, 1].map(f => Array.from({ length: 241 }, (_, j) => { const r = ra + (rb - ra) * f; return [TAU * j / 240, r, coneH(r)]; })), uvRound, nor);
  steel.push(ring(coneR0, notchR0), ring(notchR1, coneR1 - 0.05));
  const rs = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.45].map(e => notchR0 + e);
  for (let i = 1; i <= 8; i++) rs.push(notchR0 + 0.45 + (notchR1 - notchR0 - 0.45) * i / 8);
  for (let s = 0; s < D.backNotches; s++) {
    const a = s * STEP;
    steel.push(patch(rs.map(r => { const w = notchHalf(r); return Array.from({ length: 37 }, (_, j) => [a + w + (STEP - 2 * w) * j / 36, r, coneH(r)]); }), uvRound, nor));
    floors.push(patch(rs.map(r => { const w = notchHalf(r); return [-1, -0.5, 0, 0.5, 1].map(f => [a + w * f, r, floorH(r)]); }), uvFlat, () => [0, 0, 1], ([, r], j) => NOTCH * (0.3 + (j === 0 || j === 4 ? 0.7 : 1.35) * smooth((r - notchR0) / 3.2))));
    for (const side of [-1, 1]) {
      const slope = (r) => (notchHalf(Math.min(notchR1, r + 0.01)) - notchHalf(Math.max(notchR0, r - 0.01))) / (Math.min(notchR1, r + 0.01) - Math.max(notchR0, r - 0.01)) * r;
      // the wall faces across the notch, and outward where its corner turns into the end wall
      floors.push(patch(rs.map(r => { const w = a + side * notchHalf(r); return [0, 0.5, 1].map(f => [w, r, floorH(r) + (coneH(r) - floorH(r)) * f]); }), (p, q) => [p[1] / PIT, q[2] / PIT],
        (i, j, p) => { const t = [Math.cos(p[0]), -Math.sin(p[0])], o = [Math.sin(p[0]), Math.cos(p[0])], m = Math.min(40, slope(p[1])); return [-side * t[0] + o[0] * m, -side * t[1] + o[1] * m, 0.02]; }, ([, r], j) => NOTCH * (0.22 + 0.2 * j + 0.3 * smooth((r - notchR0) / 3.2))));
    }
    const w = notchHalf(notchR0);
    floors.push(patch([0, 0.5, 1].map(f => [-1, 0, 1].map(u => [a + w * u, notchR0, floorH(notchR0) + (coneH(notchR0) - floorH(notchR0)) * f])), (p, q) => [p[0] * 15 / PIT, q[2] / PIT], (i, j, p) => [Math.sin(p[0]), Math.cos(p[0]), 0.02], ([, , h]) => NOTCH * (0.2 + 0.4 * (h - floorH(notchR0)) / (coneH(notchR0) - floorH(notchR0)))));
  }
}

// ------------------------------------------------------------------------------------------------ relief
/** Loose triangles with circular brushing about the back's centre: tops are cut fine enough for the grain to bend. */
function relief() {
  const top = { P: [], N: [], U: [] }, edge = { P: [], N: [], U: [], C: [] };
  const tiles = Math.round(TAU * 7 / T) || 1;
  const put = (set, tri, n) => {
    const mid = Math.atan2(tri[0][0] + tri[1][0] + tri[2][0], tri[0][1] + tri[1][1] + tri[2][1]);
    for (const p of tri) {
      const d = Math.atan2(p[0], p[1]) - mid;
      set.P.push(p[0], p[1], p[2]); set.N.push(...n); set.U.push((mid + Math.atan2(Math.sin(d), Math.cos(d))) / TAU * tiles, Math.hypot(p[0], p[1]) / T);
    }
  };
  const face = (a, b, c, depth = 0) => {
    const l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), m = Math.max(...l);
    if (m > Math.min(0.6, 0.12 + 0.25 * Math.hypot((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) && depth < 12) {   // finer towards the middle
      const i = l.indexOf(m), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][i], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
      face(p, h, r, depth + 1); face(h, q, r, depth + 1);
      return;
    }
    put(top, [a, b, c], [0, 0, 1]);
  };
  /** One raised piece: polys (outline, then holes) in millimetres, its top at h1 and its foot in the field. */
  const raise = (polys, h1, h0, bevel = 0.05) => {
    const tops = polys.map((p, i) => ((polyArea(p) > 0) !== (i === 0) ? [...p].reverse() : p)), feet = tops.map(p => insetPoly(p, -bevel));
    const V = tops.map(p => p.map(q => new THREE.Vector2(q[0], q[1]))), flat = tops.flat();
    for (const f of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
      const [a, b, c] = f.map(i => flat[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
      face(...(ccw ? [a, b, c] : [a, c, b]).map(p => [p[0], p[1], h1]));
    }
    tops.forEach((p, m) => p.forEach((a, i) => {
      const j = (i + 1) % p.length, b = p[j], c = feet[m][i], d = feet[m][j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = unit([(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0.35]);
      const A = [a[0], a[1], h1], B = [b[0], b[1], h1], C = [c[0], c[1], h0], E = [d[0], d[1], h0];
      put(edge, [A, C, E], n); put(edge, [A, E, B], n);
      for (const v of [1, 0.3, 0.3, 1, 0.3, 1]) edge.C.push(v, v, v);     // lit along the top, dark at the foot
    }));
  };
  const geo = (s) => { const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', s.P, 3], ['normal', s.N, 3], ['uv', s.U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); if (s.C) g.setAttribute('color', new THREE.Float32BufferAttribute(s.C, 3)); return g; };
  return { raise, top: () => turned(geo(top)), edge: () => geo(edge) };
}

/** The globe's pieces: a disc cut by four straight parallels and four meridians that close in towards the poles. */
function globe() {
  const { globeR: R, parallels, meridians, cut } = BACK, out = [];
  const ys = [-R, -parallels[0], -parallels[1], parallels[1], parallels[0], R], xs = [-Infinity, -meridians[1], -meridians[0], meridians[0], meridians[1], Infinity];
  const lat = (y) => Math.sqrt(Math.max(0, 1 - (y / R) * (y / R))), line = (m, y) => (Math.abs(m) === Infinity ? Math.sign(m) * R * lat(y) : m * Math.pow(lat(y), 1.25));
  for (let b = 0; b < 5; b++) for (let m = 0; m < 5; m++) {
    const y0 = ys[b] + (b ? cut : 0.004), y1 = ys[b + 1] - (b < 4 ? cut : 0.004), N = 14, L = [], Q = [];
    for (let i = 0; i <= N; i++) {
      // steps close up towards the poles, where the outline turns fastest
      const f = i / N, e = b === 0 ? f * f : b === 4 ? 1 - (1 - f) * (1 - f) : f, y = y0 + (y1 - y0) * e;
      let l = line(xs[m], y) + (m ? cut : 0), r = line(xs[m + 1], y) - (m < 4 ? cut : 0);
      const edgeX = R * lat(y); l = Math.max(l, -edgeX); r = Math.min(r, edgeX);
      if (r - l > 0.04) { L.push([l, y]); Q.push([r, y]); }
    }
    if (L.length > 2) out.push([[...Q, ...L.reverse()]]);
  }
  return out;
}

export async function buildBack({ M, F, renderer, report }) {
  const group = new THREE.Group(), face = new THREE.Group();
  face.name = 'case back, facing the wrist';
  face.rotation.y = Math.PI;
  group.add(face);
  const B = BACK, field = TOP - D.backField, steel = [], floors = [];

  cone(steel, floors);
  const maps = ringMaps(M, renderer), SEG = 360, ringMat = satinLight(M.brushed.clone());
  ringMat.name = 'case back ring'; ringMat.map = maps.map; ringMat.normalMap = maps.normalMap; ringMat.normalScale = new THREE.Vector2(1, 1);   // the strength is baked in
  const ring = turned(patch([D.backRingR, (D.backRingR + D.backConeR) / 2, D.backConeR].map(r => Array.from({ length: SEG + 1 }, (_, j) => [-Math.PI + TAU * j / SEG, r, TOP])),
    ([a, r]) => [0.5 + a / TAU, (r - D.backRingR) / (D.backConeR - D.backRingR)], () => [0, 0, 1]));

  // turned profiles, [r, h] from the edge inward, so that they face out and down, towards the wrist
  const rim = D.backR, low = -D.backEdgeZ, c1 = D.backConeR1;
  const bright = lathe([
    [[rim, -0.3], [rim, low - 0.16], [rim - 0.05, low - 0.05], [rim - 0.16, low], [c1 + 0.06, low + 0.02]],
    [[c1 + 0.06, low + 0.02], [c1 + 0.03, -D.backConeZ - 0.07], [c1 - 0.01, -D.backConeZ - 0.01], [c1 - 0.05, coneH(c1 - 0.05) + 0.001]],
    [[D.backRingR + 0.05, TOP + 0.001], [D.backRingR, TOP - 0.04], [D.backRingR, TOP - D.backGroove]],
    [[D.backBandR + 0.02, TOP - D.backGroove], [D.backBandR, TOP - 0.06], [D.backBandR - 0.06, TOP - 0.02]],
    [[D.backFieldR + 0.06, TOP - 0.02], [D.backFieldR, TOP - 0.06], [D.backFieldR - 0.02, field]],
  ], { segs: 320 });
  steel.push(lathe([[[D.backBandR - 0.06, TOP - 0.02], [D.backFieldR + 0.06, TOP - 0.02]]], { segs: 240 }));
  floors.push(...[[D.backRingR, D.backBandR, TOP - D.backGroove, 1], [D.backFieldR, 0.001, field, 8]].map(([ra, rb, h, n]) =>
    patch(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 193 }, (_, j) => [TAU * j / 192, ra + (rb - ra) * i / n, h])), uvFlat, () => [0, 0, 1], () => (n === 1 ? 0.7 : 1))));

  const R = relief(), high = TOP - 0.02, raised = [];
  const raise = (polys, bevel) => { R.raise(polys, high, field, bevel); raised.push(polys); };
  longinesLetters(B.cap, 'medium').forEach((g, i) => {
    const a = LETTERS[i][0] * DEG, c = Math.cos(a), s = Math.sin(a), wide = LETTERS[i][1];
    raise(g.polys.map(p => p.map(([x, y]) => { const X = x * wide, Y = B.foot + y; return [X * c + Y * s, -X * s + Y * c]; })));
  });
  for (const piece of globe()) raise(piece, 0.035);
  const w = wings(B.wingsW).map(p => p.map(([x, y]) => [x, y + B.wingsTop]));
  raise(w, 0.035);

  const blasted = F.blasted.clone();
  blasted.name = 'case back, blasted'; blasted.color.set(FIELD); blasted.roughness = FIELD_ROUGH; blasted.vertexColors = true; satinLight(blasted); blasted.normalMap = pits(M); blasted.normalScale = new THREE.Vector2(0.3, 0.3);
  const half = D.backFieldR + 0.35, floor = merge(floors), FP = floor.attributes.position, uv1 = new Float32Array(FP.count * 2);
  for (let i = 0; i < FP.count; i++) { uv1[i * 2] = FP.getX(i) / (2 * half) + 0.5; uv1[i * 2 + 1] = FP.getY(i) / (2 * half) + 0.5; }
  floor.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
  blasted.map = footShade(raised, half);
  let triangles = 0;
  for (const [name, geo, mat] of [['rims', bright, M.polished], ['brushed cone', merge(steel), M.brushed], ['engraved ring', ring, ringMat],
    ['blasted floors', floor, blasted], ['relief', R.top(), M.brushed], ['relief edges', R.edge(), M.polishedAO]]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = `case back, ${name}`;
    m.receiveShadow = true;                                        // it throws no shadow that can be seen, so it casts none
    face.add(m);
    triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  }

  report.back = { triangles, map: maps.size, pixelsPerMm: +maps.k.toFixed(1), inked: +maps.inked.toFixed(4) };
  const need = (ok, text) => { if (!ok) report.warnings.push(`back: ${text}`); };
  need(maps.k >= 90, `the engraving has only ${maps.k.toFixed(0)} pixels a millimetre`);
  need(maps.inked > 0.02 && maps.inked < 0.2, `the engraving covers ${(maps.inked * 100).toFixed(1)} % of its map, so it was not drawn as planned`);
  need(LINES.every((l, i) => !i || l.from > LINES[i - 1].to + 3) && LINES[LINES.length - 1].to < LINES[0].from + 360, 'the lines of the ring run into each other');
  need(B.foot + B.cap * 1.05 < D.backFieldR && B.foot > B.globeR + 0.5, 'LONGINES does not fit between the globe and the rim');
  need(floorH(D.notchR1) <= coneH(D.notchR1) + 0.02 && floorH(D.notchR0) < coneH(D.notchR0) - 0.8, 'the key notches have no depth');
  return { group };
}
