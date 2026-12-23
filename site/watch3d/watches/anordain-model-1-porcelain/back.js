// The Model 1's screwed case back: a satin ring turned in fine circles that bends away to a polished edge, six key slots
// milled into it, and the engraving. model.glass false: the middle is closed and turned like the ring. model.glass true: a
// sapphire on a pale seat, with a dark wall behind it round the movement.
// Measured on two 38 mm backs, each straightened from its own six slots: the closed one is look/back-solid.jpg (The Time Bum;
// btd-skye-caseback-full.jpg is the same), the glass one ref/press/mainspring-caseback.jpg. They differ: the glass one has
// shorter slots, a smaller name, bolder capitals and no arcs between the words. Radii below are parts of D.backR.
//
// Built facing +Z, as you hold the watch to read its back; the group is turned half a turn at the end. Heights h are
// measured out of the watch, h = -z, and angles anticlockwise from 9 o'clock, so that the crown is at 180 degrees.
// The engraving is relief in the ring's own maps: a height field of the letters, added to the kit's satin grain on a polar
// sheet that covers only the band of the letters, a third of the ring to a row.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, flatRing, merge, rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';

const LAYOUTS = {
  // NOT IN DIMS: slot, where a key slot begins and runs out; name, the middle and the size of the O of "anOrdain"; caps, the
  // middle, height, span and stroke of the capitals; arc, the radius and half span of the thin lines
  closed: { slot: [0.814, 0.967], name: { r: 0.669, o: 0.1005 }, caps: { r: 0.6726, h: 0.0655, span: 47.4, line: 0.0088 }, arc: { r: 0.671, half: 14.7, line: 0.0055 } },
  glass: { slot: [0.867, 0.983], name: { r: 0.7805, o: 0.081 }, caps: { r: 0.777, h: 0.061, span: 46.7, line: 0.0125 } },
};
const SLOT_W = 0.106;                    // NOT IN DIMS: a slot's width, 1.98 mm on both backs
const SLOT_DIP = 0.12;                   // NOT IN DIMS: [E] how much deeper its floor is at the inner end than where it runs out
const LINE = 0.57;                       // NOT IN DIMS: the thin ring line round the closed middle
const GLASS = 0.689;                     // NOT IN DIMS: the sapphire's edge; D.backGlassR is the opening of the seat under it
// anticlockwise from 9 o'clock with 12 up. The words stand a quarter of a turn apart, a slot in the middle of each name.
const NAMES = [60, 240], CAPS = [['OLD CRAFTS', 150], ['NEW HANDS', 330]], ARCS = [15, 105, 195, 285];

/** The maker's wordmark as outlines, drawn over M1_Large_A1_G101.webp: baseline y 0, x-height 195, the O's middle at 135. */
const A = 'M18 132C24 162 45 196 88 196C132 196 176 172 176 105L177 35C177 22 184 14 188 5Q189 0 184 0L120 0C117 3 120 10 118 13C100 2 84 -4 62 -4C22 -4 1 30 1 65C1 104 34 126 78 126C96 126 108 123 121 118C124 150 114 174 97 174C84 174 78 158 75 144C58 142 44 134 28 128C22 126 17 127 18 132ZM65 66C65 44 78 32 96 32C112 32 125 40 125 66C125 88 114 98 98 98C78 98 65 88 65 66Z';
const N = 'M-1 160Q-2 166 4 168L54 189Q64 192 68 182L74 164C88 182 104 194 128 194C172 194 189 160 190 104L191 36C192 22 198 14 201 5Q202 0 196 0L138 0Q132 0 134 6C140 20 143 36 143 56L143 108C143 136 130 156 108 156C88 156 72 142 71 112L71 36C71 22 75 14 78 5Q79 0 73 0L4 0Q-2 0 0 6C8 20 12 36 12 56L12 120C12 140 8 150 -1 160Z';
export const WORDMARK = {
  width: 1764, middle: 947, o: 294, oMiddle: 135,
  letters: [[64, A], [297, N], [681, 'M-147 135A147 147 0 1 0 147 135A147 147 0 1 0 -147 135ZM-133 135A133 133 0 1 0 133 135A133 133 0 1 0 -133 135Z'],
    [873, 'M1 162Q-1 168 5 170L56 192Q66 195 68 184L71 160C80 180 90 196 102 196C112 196 138 184 138 170C138 160 116 146 106 140C92 134 78 144 71 136L70 36C70 22 76 14 78 5Q79 0 73 0L4 0Q-2 0 0 6C8 20 12 36 12 56L12 122C12 142 8 152 1 162Z'],
    [1022, 'M0 92C0 36 36 -4 88 -4C106 -4 120 4 133 14C134 8 132 0 138 0L193 0Q199 0 198 6C196 14 190 22 190 36L192 274Q191 286 180 284L134 266Q128 263 131 258C137 248 137 240 137 228L137 180C124 192 110 198 92 198C38 198 0 150 0 92ZM61 96C61 136 80 168 108 168C122 168 131 160 131 144L131 50C131 36 124 28 108 28C80 28 61 56 61 96Z'],
    [1266, A], [1510, 'M2 160Q0 166 6 168L57 190Q67 193 67 182L69 36C70 22 75 14 78 5Q79 0 73 0L5 0Q-1 0 1 6C9 20 13 36 13 56L13 120C13 140 10 150 2 160ZM10 235A31 31 0 1 0 72 235A31 31 0 1 0 10 235Z'], [1628, N]],
};
/** Fill the wordmark, its O's middle at the origin's height; the context's units are the wordmark's own times `k`. */
export function drawWordmark(x, k) {
  for (const [at, d] of WORDMARK.letters) { x.save(); x.scale(k, k); x.translate(at - WORDMARK.middle, -WORDMARK.oMiddle); x.fill(new Path2D(d), 'evenodd'); x.restore(); }
}

// The capitals as the cutter runs, 1 tall, with their widths and the room before the next letter, from the same picture.
const CAPITALS = {
  O: [0.68, 'M.34 1C.11 1 0 .78 0 .5C0 .22 .11 0 .34 0C.57 0 .68 .22 .68 .5C.68 .78 .57 1 .34 1Z'],
  L: [0.45, 'M0 1L0 0L.45 0'], D: [0.62, 'M0 0L0 1L.2 1C.5 1 .62 .8 .62 .5C.62 .2 .5 0 .2 0Z'],
  C: [0.62, 'M.62 .74C.58 .92 .48 1 .33 1C.1 1 0 .78 0 .5C0 .22 .1 0 .33 0C.5 0 .6 .1 .62 .28'],
  R: [0.6, 'M0 0L0 1L.3 1C.5 1 .58 .9 .58 .72C.58 .54 .5 .45 .3 .45L0 .45M.32 .45L.6 0'], A: [0.72, 'M0 0L.36 1L.72 0M.12 .34L.6 .34'],
  F: [0.46, 'M0 0L0 1L.46 1M0 .53L.44 .53'], T: [0.56, 'M0 1L.56 1M.28 1L.28 0'],
  S: [0.62, 'M.6 .74C.59 .92 .47 1 .32 1C.14 1 .05 .9 .05 .76C.05 .6 .16 .54 .33 .49C.53 .43 .62 .37 .62 .24C.62 .08 .48 0 .31 0C.11 0 0 .1 0 .28'],
  N: [0.66, 'M0 0L0 1L.66 0L.66 1'], E: [0.44, 'M.44 1L0 1L0 0L.44 0M0 .53L.4 .53'], W: [1.25, 'M0 1L.3 0L.625 1L.95 0L1.25 1'],
  H: [0.6, 'M0 0L0 1M.6 0L.6 1M0 .52L.6 .52'], ' ': [0.62, ''],
};
const GAPS = { 'OLD CRAFTS': [0.29, 0.19, 0.3, 0.3, 0.28, 0.19, 0.17, 0.18, 0.08], 'NEW HANDS': [0.32, 0.26, 0.14, 0.14, 0.22, 0.22, 0.35, 0.2] };

// ------------------------------------------------------------------------------------------ the engraving

const LEAD = 128, FINE = 2;      // spare pixels at each end of a row; sheet pixels to one of the kit's grain

/** The sheet for a band r0 to r1 (mm): its scale is a whole multiple of the grain's, or the two sets of pixels beat. */
function sheetFor(r0, r1) {
  const S = 512, per = S * FINE / BRUSH_TILE, reps = Math.round(TAU * (r0 + r1) / 2 / BRUSH_TILE), round = reps * S * FINE;
  const top = Math.ceil((r1 + 0.05) * S / BRUSH_TILE), rows = Math.ceil((r1 - r0 + 0.1) * S / BRUSH_TILE) * FINE;
  // row q holds the angles from 30 + 120 q to 150 + 120 q; the sheet's x runs clockwise, as the words do
  const w = Math.ceil(round / 3) + 2 * LEAD, begin = (q) => -(150 + 120 * q) * DEG;
  return { per, reps, round, top, rows, w, h: 3 * rows, begin, r1: top * BRUSH_TILE / S,
    uv: (q, a, r, t) => { t[0] = ((-a - begin(q)) / TAU * round + LEAD) / w; t[1] = 1 - (q * rows + (top * BRUSH_TILE / S - r) * per) / (3 * rows); } };
}

/** Box blurs of a w by h field along and across, one after the other: they turn a cut's edge into a slope and its floor into a trough. */
export function soften(d, w, h, radii) {
  const t = new Float32Array(w * h), s = new Float64Array(w);
  for (const n of radii) {
    const k = 1 / (2 * n + 1);
    for (let y = 0; y < h; y++) { const o = y * w; let s = d[o] * n; for (let i = 0; i <= n; i++) s += d[o + i]; for (let i = 0; i < w; i++) { t[o + i] = s * k; s += d[o + Math.min(w - 1, i + n + 1)] - d[o + Math.max(0, i - n)]; } }
    // along: down the columns a row at a time, every column's sum kept; the same sums, far kinder to memory
    for (let i = 0; i < w; i++) s[i] = t[i] * n;
    for (let y = 0; y <= n; y++) for (let i = 0; i < w; i++) s[i] += t[y * w + i];
    for (let y = 0; y < h; y++) {
      const o = y * w, next = Math.min(h - 1, y + n + 1) * w, last = Math.max(0, y - n) * w;
      for (let i = 0; i < w; i++) { const sum = s[i]; d[o + i] = sum * k; s[i] = sum + (t[next + i] - t[last + i]); }
    }
  }
  return d;
}

/** Colour, normal and roughness of the lettered band: the kit's grain with the cuts' slopes added. */
async function engrave(id, M, D, L, sheet, glass) {
  const [cc, cn, cr] = await kept(id, 'back', [D.backR, glass], () => {
    const { w: W, h: H, rows, per, round } = sheet, R = D.backR;
    const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const [, x] = canvas();
    /** Every row's share of a drawing: put(angle, radius, fn) gives fn millimetres about that place, +y outward. */
    const layer = (draw) => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
      for (let q = 0; q < 3; q++) {
        x.save(); x.beginPath(); x.rect(0, q * rows, W, rows); x.clip();
        draw((deg, r, fn) => { for (const turn of [-1, 0, 1, 2]) {
          const px = (-deg * DEG + turn * TAU - sheet.begin(q)) / TAU * round + LEAD; if (px < -W || px > 2 * W) continue;
          x.save(); x.translate(px, q * rows + (sheet.r1 - r) * per); x.scale(round / TAU / r, -per); fn(); x.restore();
        } });
        x.restore();
      }
      const ink = x.getImageData(0, 0, W, H).data, d = new Float32Array(W * H); for (let i = 0; i < d.length; i++) d[i] = ink[i * 4] / 255;
      return d;
    };
    const bold = soften(layer((put) => { for (const deg of NAMES) put(deg, L.name.r * R, () => drawWordmark(x, L.name.o * R / WORDMARK.o)); }), W, H, [5, 4, 3]);
    const thin = soften(layer((put) => {
      for (const [text, deg] of CAPS) {
        const c = L.caps, h = c.h * R, chars = [...text], gap = GAPS[text], span = (c.span * DEG * c.r - c.line) / c.h;
        const extra = (span - chars.reduce((s, k) => s + CAPITALS[k][0], 0) - gap.reduce((s, g) => s + g, 0)) / gap.length;
        put(deg, c.r * R, () => { x.scale(h, h); x.lineWidth = c.line / c.h; x.translate(-span / 2, -0.5); chars.forEach((k, i) => { if (k !== ' ') x.stroke(new Path2D(CAPITALS[k][1])); x.translate(CAPITALS[k][0] + (gap[i] || 0) + extra, 0); }); });
      }
      if (L.arc) for (const deg of ARCS) put(deg, L.arc.r * R, () => { const l = L.arc.half * DEG * L.arc.r * R; x.lineWidth = L.arc.line * R; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); });
    }), W, H, [3, 2]);
    const DEEP = 0.0085 * R, CUT = 0.0045 * R;                  // [E] 0.16 and 0.085 mm: the name is cut about twice as deep
    const bn = M.brushN.image.data, bc = M.brushC.image.data, S = M.brushN.image.width;
    const soft = M.brushed.normalScale.x, laid = M.brushN.repeat.y;       // the grain as strong as F.satin's, and laid as often to a BRUSH_TILE across it
    const [cn, xn] = canvas(), [cc, xc] = canvas(), [cr, xr] = canvas(), nrm = xn.createImageData(W, H), col = xc.createImageData(W, H), rough = xr.createImageData(W, H);
    const height = (k) => bold[k] * DEEP + thin[k] * CUT;
    for (let y = 0; y < H; y++) {
      const q = Math.floor(y / rows), v = (((sheet.top * laid - Math.floor((y % rows) * laid / FINE) - 1) % S) + S) % S * S;
      const start = Math.round(sheet.begin(q) / TAU * round) - LEAD + 4 * round, up = y ? -W : 0, down = y < H - 1 ? W : 0;
      for (let i = 0; i < W; i++) {
        const k = y * W + i, g = (v + Math.floor((start + i) / FINE) % S) * 4, l = i ? -1 : 0, r = i < W - 1 ? 1 : 0;
        const cut = Math.min(1, bold[k] + thin[k]), keep = soft * (1 - 0.8 * cut);
        const sx = -(height(k + r) - height(k + l)) / 2 * per, sy = -(height(k + up) - height(k + down)) / 2 * per;
        let nx = (bn[g] / 127.5 - 1) * keep - sx, ny = (bn[g + 1] / 127.5 - 1) * keep - sy;
        const m = Math.hypot(nx, ny, 1), e = k * 4, wall = Math.min(1, Math.hypot(sx, sy));
        nrm.data[e] = (nx / m * 0.5 + 0.5) * 255; nrm.data[e + 1] = (ny / m * 0.5 + 0.5) * 255; nrm.data[e + 2] = (0.5 / m + 0.5) * 255;
        col.data[e] = col.data[e + 1] = col.data[e + 2] = (bc[g] * (1 - cut) + 236 * cut) * (1 - 0.45 * wall);
        rough.data[e] = rough.data[e + 1] = rough.data[e + 2] = 255 * (0.5 + 0.5 * cut);
        nrm.data[e + 3] = col.data[e + 3] = rough.data[e + 3] = 255;
      }
    }
    xn.putImageData(nrm, 0, 0); xc.putImageData(col, 0, 0); xr.putImageData(rough, 0, 0);
    return [cc, cn, cr];
  });
  const tex = (c, space) => { const t = new THREE.CanvasTexture(c); t.colorSpace = space; t.anisotropy = M.maxAniso; return t; };
  return { map: tex(cc, THREE.SRGBColorSpace), normalMap: tex(cn, THREE.NoColorSpace), roughnessMap: tex(cr, THREE.NoColorSpace) };
}

// ------------------------------------------------------------------------------------------ the part

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export async function buildBack({ id, M, F, D, model, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const glass = !!(model && model.glass), L = LAYOUTS[glass ? 'glass' : 'closed'], R = D.backR;
  const add = (g, mat, name, shadow = true) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = shadow; group.add(m); return m; };
  const H = (r) => -D.backFace(r), lean = (r) => (H(r - 0.01) - H(r + 0.01)) / 0.02;

  // ---- the face. All its rings share one set of columns, so that they meet corner to corner
  const [s0, s1] = [L.slot[0] * R, L.slot[1] * R], half = SLOT_W * R / 2, EASE = 0.045;           // the slots' edges are broken by this much
  const floor = (r) => H(s1) - SLOT_DIP * (s1 - r) / (s1 - s0), ease = (r) => Math.min(EASE, 0.4 * Math.max(0, H(r) - floor(r)));
  const open = (r) => Math.asin((half + ease(r)) / r), HALF = 24, ACROSS = 6, SECTOR = 2 * HALF + ACROSS;
  /** The angle of column j, from 30 degrees on, when half a slot takes phi. */
  const column = (j, phi) => { const k = Math.floor(j / SECTOR), i = j - k * SECTOR, from = (30 + 60 * k) * DEG, side = (30 * DEG - phi) / HALF;
    return from + (i <= HALF ? i * side : i <= HALF + ACROSS ? 30 * DEG - phi + (i - HALF) * 2 * phi / ACROSS : 30 * DEG + phi + (i - HALF - ACROSS) * side); };
  const band = [(L.name.r - 0.62 * L.name.o) * R, (L.name.r + 0.62 * L.name.o) * R], sheet = sheetFor(...band);
  const grain = (reps) => (a, r, t) => { t[0] = -a / TAU * reps; t[1] = r / BRUSH_TILE; };
  /** A piece of the face: radii rs, columns j0 to j1; its normals are the curve's own and its grain runs clockwise. */
  const face = (rs, angle, j0, j1, uv) => {
    const n = j1 - j0 + 1, g = gridGeo(rs.length, n, (i, j, o) => { const r = rs[i], a = angle(j0 + j, r); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = H(r); }, (i, j, t) => uv(angle(j0 + j, rs[i]), rs[i], t));
    const T = new Float32Array(rs.length * n * 4), nor = g.attributes.normal;
    rs.forEach((r, i) => { const s = lean(r), l = Math.hypot(1, s); for (let j = 0; j < n; j++) { const a = angle(j0 + j, r), k = i * n + j; nor.setXYZ(k, Math.cos(a) * s / l, Math.sin(a) * s / l, 1 / l); T.set([Math.sin(a), -Math.cos(a), 0, 1], k * 4); } });
    g.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
    return g;
  };
  const ALL = 6 * SECTOR, si = s0 - EASE, phi = open(s0) * s0 / si, fixed = (j) => column(j, phi), satin = [], polished = [], dark = [];
  const plain = grain(sheet.reps), inner = glass ? GLASS * R + 0.16 : LINE * R + 0.05;
  satin.push(face(range(inner, band[0], 6), fixed, 0, ALL, plain), face(range(band[1], si, 5), fixed, 0, ALL, plain));
  const lettered = [0, 1, 2].map((q) => face(range(band[0], band[1], 6), fixed, q * 2 * SECTOR, (q + 1) * 2 * SECTOR, (a, r, t) => sheet.uv(q, a, r, t)));
  const wide = [si, ...range(s0, s1, 12)], phiAt = (r) => (r === si ? phi : open(r));
  for (let k = 0; k < 6; k++) satin.push(face(wide, (j, r) => { const p = phiAt(r), c = (60 + 60 * k) * DEG; return c + p + (60 * DEG - 2 * p) * j / (2 * HALF); }, 0, 2 * HALF, plain));
  const EDGE = 0.1, up = Math.atan(lean(R - EDGE)), rE = R - EDGE * (1 - Math.sin(up)), mid = H(rE) - EDGE * Math.cos(up);     // the edge's rounding takes over at rE, on the face's own slope
  satin.push(face(range(s1, rE, 3), (j) => column(j, open(s1)), 0, ALL, plain));

  // ---- the polished edge, and the dark seam between it and the case
  const round = [[R, 0.12], [R, 0.3], [R, mid], ...range(0, Math.PI / 2 - up, 6).slice(1).map((a) => [R - EDGE + EDGE * Math.cos(a), mid + EDGE * Math.sin(a)])];
  polished.push(gridGeo(round.length, ALL + 1, (i, j, o) => { const a = column(j, open(s1)); o[0] = round[i][0] * Math.cos(a); o[1] = round[i][0] * Math.sin(a); o[2] = round[i][1]; }, null, { flip: true }));
  dark.push(lathe([[[R - 0.22, -0.25], [R - 0.22, 0.12]], [[R - 0.22, 0.12], [R - 0.01, 0.12]]], { segs: 192 }));

  // a dark floor behind the face, so that no hairline between two of its rings lets the light through
  dark.push(lathe([range(si - 0.05, glass ? inner : 0, 24).map((r) => [r, H(r) - 0.2])], { segs: 192 }));

  // ---- the key slots: floor, three walls and their broken edges
  const blast = [], walls = [], at = (r, y, a, h, o) => { const f = Math.atan2(y, r) + a, q = Math.hypot(r, y); o[0] = q * Math.cos(f); o[1] = q * Math.sin(f); o[2] = h; };
  const rs = range(s0, s1, 12), along = (r, y) => Math.sqrt(r * r - y * y);          // the slot's own axes: along it, and y across
  for (let k = 0; k < 6; k++) {
    const a = 60 * k * DEG;
    blast.push(gridGeo(rs.length, 7, (i, j, o) => { const y = half * (j / 3 - 1); at(along(rs[i], y), y, a, floor(rs[i]), o); }, (i, j, t) => { t[0] = rs[i] / 2; t[1] = half * j / 6; }, { color: (i, j, c) => { c[0] = c[1] = c[2] = 0.62 + 0.38 * Math.min(1, i / 4) * (j === 0 || j === 6 ? 0.8 : 1); } }));
    for (const s of [1, -1]) for (const [y0, h0, y1, h1] of [[() => half, floor, () => half, (r) => H(r) - ease(r)], [() => half, (r) => H(r) - ease(r), (r) => half + ease(r), H]])
      walls.push(gridGeo(rs.length, 2, (i, j, o) => { const r = rs[i], y = s * (j ? y1(r) : y0(r)); at(along(r, y), y, a, (j ? h1 : h0)(r), o); }, null, { flip: s < 0 }));
    for (const [r0, h0, y0, r1, h1, y1] of [[s0, floor(s0), half, s0, H(s0) - EASE, half], [s0, H(s0) - EASE, half, si, H(si), half + EASE]])
      walls.push(gridGeo(2, 7, (i, j, o) => { const y = (i ? y1 : y0) * (j / 3 - 1); at(along(i ? r1 : r0, y), y, a, i ? h1 : h0, o); }, null, { flip: true }));
  }

  // ---- the middle
  if (glass) {
    const g = GLASS * R, top = -(D.backZ + 0.1), low = -D.backGlassIn, f = H(inner);
    polished.push(lathe([[[inner, f], [inner - 0.05, f - 0.02], [g + 0.03, f - 0.15]], [[g + 0.03, f - 0.15], [g + 0.03, low]]], { segs: 256 }));
    const seat = new THREE.MeshStandardMaterial({ color: 0xa9b4bc, roughness: 0.55, metalness: 0.1 });    // [R] pale blue grey on both photographs
    add(lathe([[[g + 0.1, low - 0.03], [D.backGlassR + 0.05, low - 0.03]], [[D.backGlassR + 0.05, low - 0.03], [D.backGlassR, low - 0.08], [D.backGlassR, low - 0.15]]], { segs: 256 }), seat, 'back-seat');
    // round the movement up to its dial side, so that nothing shows past it
    dark.push(flatRing(D.backGlassR, D.moveR + 0.25, low - 0.15, { segs: 128, down: true }));
    dark.push(lathe([[[D.moveR + 0.2, low], [D.moveR + 0.2, -D.moveTop]]], { segs: 160 }));
    const pane = [[[g, low], [g, top - 0.12]], [[g, top - 0.12], [g - 0.12, top]], [[g - 0.12, top], [0, top]]];
    const glass = (m, k) => { const c = m.clone(); c.specularIntensity = k; return c; };      // as quiet as the front one (bezel.js), or a lamp in it hides the movement
    add(lathe(pane, { segs: 192 }), glass(M.crystal, 0.05), 'crystal back', false).renderOrder = 20;
    add(flatRing(0, g, low, { segs: 128, down: true }), glass(M.crystalInner, 0.02), 'crystal back inner', false).renderOrder = 19;
  } else {
    const line = LINE * R, dot = 0.2;
    // the thin line is a real groove; the turning is cut in rings, each with as many tiles round as suit its own radius
    const groove = lathe([[[line + 0.05, H(line)], [line, H(line) - 0.06], [line - 0.05, H(line)]]], { segs: 256, shade: (r) => (Math.abs(r - line) < 0.01 ? 0.12 : 0.5) });
    add(groove, F.satinAO, 'back-line');
    const cuts = [dot, 0.7, 1.6, 3.2, 5.4, 8, line - 0.05].filter((r, i, all) => i === all.length - 1 || r < line - 0.5);
    for (let i = 0; i + 1 < cuts.length; i++) satin.push(face(range(cuts[i], cuts[i + 1], 3), (j) => j / 192 * TAU, 0, 192, grain(Math.max(1, Math.round(TAU * (cuts[i] + cuts[i + 1]) / 2 / BRUSH_TILE)))));
    polished.push(lathe([[[dot, H(0)], [dot * 0.55, H(0) - 0.05], [0, H(0) - 0.1]]], { segs: 48 }));    // the lathe's centre mark
  }

  // ---- materials of its own: the lettered band, and the slots' floors with the tooth that blasting leaves
  const ring = F.satin.clone();
  Object.assign(ring, await engrave(id, M, D, L, sheet, glass), { roughness: F.satin.roughness * 2 });            // the map halves it again outside the cuts
  ring.normalScale = new THREE.Vector2(1, 1);
  const r = rng(38), T = 128, tooth = new Uint8Array(T * T * 4);
  for (let i = 0; i < T * T; i++) tooth.set([128 + (r() - 0.5) * 150, 128 + (r() - 0.5) * 150, 235, 255], i * 4);
  const pits = new THREE.DataTexture(tooth, T, T); pits.wrapS = pits.wrapT = THREE.RepeatWrapping; pits.magFilter = THREE.LinearFilter; pits.minFilter = THREE.LinearMipmapLinearFilter; pits.generateMipmaps = true; pits.needsUpdate = true;
  const blasted = F.blast.clone(); blasted.normalMap = pits; blasted.normalScale = new THREE.Vector2(0.3, 0.3); blasted.vertexColors = true;

  add(merge(satin), F.satin, 'back-ring'); add(merge(lettered), ring, 'back-engraving'); add(merge(polished), F.steel, 'back-polished');
  add(merge(walls), F.steel, 'back-slot-walls'); add(merge(blast), blasted, 'back-slot-floors'); add(merge(dark), F.dark, 'back-shadow');
  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.back = { triangles, slots: 6, sheet: [sheet.w, sheet.h] };
  group.rotation.y = Math.PI;
  return { group };
}
