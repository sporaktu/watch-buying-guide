// The leather strap: its two pieces, the two keepers, the stitching, the tan lining with its blind stamps, and the
// quick-release spring bars at the lugs. Where the strap runs, how wide and thick it is, and where the buckle, holes
// and keepers sit are band.js's (solveStrap); the buckle itself is buckle.js's, built from the same numbers.
// Four looks (finish.js's LEATHERS, by the `look` id): two of Farer's "granolo" pebbled calf and two of suede. The
// leather's own materials come in F (leatherFinish(look)); this file paints the maps that go on clones of them.
//
// The method is the Portugieser's. A piece is described by "pairs": stations along its length, each with a point on
// its outer face (T) and the point under it on its wrist side (B). Three kinds of surface are hung on the pairs:
//   skin   the leather (round the spring bar and a little way back under it, along the top, and on the short piece
//          round the buckle's pivot bar and back along the wrist side) and the lining
//   edge   the cut edge: a rounded corner, the wall and a rounded corner, down each side
//   walls  the cut faces of the tang's slot, of the holes and of the quick-release slots
// The grain is one height field per piece, laid out in millimetres along and across it, from which the colour and
// the normal map are both made. What is pressed into the leather (the stitching's groove, the lines beside the welt, the rim of
// a hole) also moves the skin's own points, so it is a real dip.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { D, lugTop, lugUnder } from './dims.js';
import { STRAP, solveStrap } from './band.js';
import { COL, LEATHERS } from './finish.js';
import { kept } from '../../kit/kept.js';
import { work, moduleAt } from '../../kit/work.js';
import {
  boxBlur, paintStripJob, GROOVE_W, HOLE_DISH, HOLE_RIM, XH, LEATHER_ROWS, NAP_TILE, NAP_PX,
} from './strap-paint.js';

const PAINT_MOD = moduleAt('./strap-paint.js', import.meta.url);

// Estimates of this file (not in band.js or dims.js), mm. What differs between the two kinds of leather:
const KIND = {
  // Farer's granolo pictures: a rolled, burnished edge; a welt inside it (a rounded ridge with a pressed line each
  // side: `creases`, from the edge); then the stitching 2 mm in, half sunk in its groove.
  granolo: { edgeR: 0.4, stitchIn: 2.0, creases: [0.75, 1.45], pillow: 0.24, liningFrom: 1.9, crossAfter: 0.7, threadW: 0.34, threadH: 0.2, pressDark: 0.55, flatten: 0.8, flattenWide: 0.8, grooveD: 0.18 },
  // Farer's suede pictures: a raw square edge, no crease, a thicker thread 2.6 mm in, a short flap under the bar.
  // (crossAfter: the two stitches over each edge sit just clear of the lug's tip; any nearer and the thread is in the lug.)
  suede: { edgeR: 0.2, stitchIn: 2.6, creases: [], pillow: 0.3, liningFrom: 1.3, crossAfter: 1.0, threadW: 0.35, threadH: 0.22, pressDark: 0.22, flatten: 0.5, flattenWide: 0, grooveD: 0.27 },
};
const SHOULDER = 1.6;        // the top rises from the stitched margin to its full height over this width
const PAD_IN = 3;            // ...and from nothing at the spring bar over this length
const LINING_STEP = 0.3;     // the lining stands this much proud of the leather flap that comes back under the bar
const LINING_LIP = 0.06;     // the lining's cut edge, as a length along the piece
const CROSS_APART = 0.3;     // the two stitches over each edge (crossAfter past the start of the lining) sit this far to either side
// Farer's front picture has the leather's end about 18.1 mm from the centre at the lugs, under the bezel's edge: the
// leather runs on past the spring bar towards the case before it turns under. By up to NOSE, and less where the
// case's flank is nearer (the middle), keeping NOSE_ROOM from it: a soft end pressed to the case's curve.
const NOSE = 1.55, NOSE_ROOM = 0.25;
const PLY_SHADE = 0.45;       // how dark the thread is down between its two plies (1 on a ply's crest)
const MAP_FROM = -12.5;      // the maps of a piece start this far "before" its spring bar: the wrap and the flap under it
const STITCH_LEN = 3.5, STITCH_GAP = 0.25;
const STITCH_LEAN = 0.09;    // a stitch leans across its row by this much at each end
const LINING_GROOVE = 0.12;  // ...and its depth on the lining
const PRESS_MOST = 0.3;      // the skin's own points are moved in by no more than this
const STATION = 0.75;        // the pieces are built from stations this far apart along them
const TWIST = 0.48;          // one turn of the thread's twist, along it
const TIP_POWER = 1.7;       // the tip's outline is a superellipse of this power (no picture shows the tip: an estimate)
const FOLD_A = 35 * Math.PI / 180;       // the short piece's top joins the fold round the pivot bar this far before its crown
const FOLD_RAMP = 4.2;       // the top starts to rise towards the fold this far before the pivot bar
const SEAM_PAST = 1.6;       // the row of stitches across the short piece is this far past the sewn keeper
const TAIL_PAST = 1.2;       // ...and the folded end comes back this far beyond that row, thinning to nothing
const SLOT_HALF = 1.2;       // half the width of the slot for the tang...
const SLOT_BACK = 2.0;       // ...which starts this far before the pivot bar
const KEEPER_AIR = 0.15;     // room between a keeper and the leather it holds
const KEEPER_EDGE = 0.3;     // rounding of a keeper's edges
const KEEPER_CREASE = 0.75;  // a granolo keeper's crease lines, this far inside its edges
const BAR_INTO_LUG = 0.6;    // a spring bar's pivot reaches this far into each lug
// The quick-release spring bars (Farer's back pictures): a knob on the bar, under the strap, 7.2 mm off the centre
// line, in a slot that runs 3 mm towards the centre. Seen from behind with the piece running up, it is on the left.
const QR = { x: 7.2, slot: 3.0, slotHalf: 0.45, knobR: 0.7, knobH: 0.6, postR: 0.3 };
const QR_SIDE = { short: 1, long: -1 };   // the side (sign of x) each piece's knob is on
// The blind stamps on the lining. Sizes and places are measured on Farer's straight-on back picture; which piece
// carries which follows the photographs of the white watch (the picture named above shows the strap the other way
// round). from: the distance of the stamp's near end from the spring bar. read: 1 reads away from the case, -1
// towards it. up: the side (sign of x) the letters' tops point to.
const STAMPS = {
  short: { lines: [['FARER', 2.9, 1.64], ['UNIVERSAL', 1.48, -2.35]], width: 19.3, height: 6.2, from: 12.9, read: 1, up: 1 },
  long: { lines: [['LEATHER', 2.17, 0]], width: 12.1, height: 2.2, from: 6.6, read: -1, up: 1 },
};
const STAMP_PX = 56;         // the letters are drawn at this many pixels to the millimetre

// The maps. Each atlas is strips side by side, each XH mm to either side of a piece's centre line: the leather's
// ATLAS_W long, the lining's (finer grained, and seen less) LINING_W.
const ATLAS_W = 4096, LINING_W = 2048, LINING_ROWS = 512;
const PEBBLE_SOFT = 0.07;    // the whole is softened over this radius: no ridge between two slopes
const VALLEY = { dark: 0.39, from: 0.035, over: 0.055 };   // how far towards the deep colour a valley is, by its depth

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Give a grid its true normals: nrm(i, j, out), and wind its triangles to face the way they point. */
function trueNormals(g, rows, cols, nrm) {
  const N = g.attributes.normal, t = [0, 0, 0];
  let agree = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const k = i * cols + j;
      nrm(i, j, t);
      agree += N.getX(k) * t[0] + N.getY(k) * t[1] + N.getZ(k) * t[2];
      N.setXYZ(k, t[0], t[1], t[2]);
    }
  }
  if (agree < 0) { const ix = g.index.array; for (let q = 0; q < ix.length; q += 3) { const s = ix[q + 1]; ix[q + 1] = ix[q + 2]; ix[q + 2] = s; } }
  return g;
}

/** gridGeo with the true normals given: nrm(i, j, out) is the unit normal at a grid point. */
function surface(ni, nj, pos, uv, nrm, { closedI = false } = {}) {
  const g = gridGeo(ni, nj, pos, uv, { closedI });
  return trueNormals(g, closedI ? ni + 1 : ni, nj, (i, j, out) => nrm(closedI ? i % ni : i, j, out));
}

/** A tube through rings { c, a, b, ra, rb, d }: centre, the two unit axes of its section, their radii, length so far. */
function tubeGeo(rings, around) {
  const pos = (i, j, out) => {
    const r = rings[i], t = 2 * Math.PI * j / around, w = r.ra * Math.cos(t), h = r.rb * Math.sin(t);
    out[0] = r.c[0] + r.a[0] * w + r.b[0] * h; out[1] = r.c[1] + r.a[1] * w + r.b[1] * h; out[2] = r.c[2] + r.a[2] * w + r.b[2] * h;
  };
  const uv = (i, j, out) => { out[0] = rings[i].d / TWIST; out[1] = j / around; };
  const g = gridGeo(rings.length, around, pos, uv, { closedJ: true });
  return trueNormals(g, rings.length, around + 1, (i, j, out) => {
    const r = rings[i], t = 2 * Math.PI * (j % around) / around, w = r.rb * Math.cos(t), h = r.ra * Math.sin(t), l = Math.hypot(w, h) || 1;
    out[0] = (r.a[0] * w + r.b[0] * h) / l; out[1] = (r.a[1] * w + r.b[1] * h) / l; out[2] = (r.a[2] * w + r.b[2] * h) / l;
  });
}

/**
 * The nap's fibres, as one square that repeats: short strokes lying every way, a few more of them along the strap
 * than across it, some paler and some darker than the leather. NAP_TILE texels of NAP_PX mm each way (the leather
 * maps' own texel across the strap, so a row of it is a row of theirs); -1..1 about a mean of 0.
 */
const NAP_STROKE = { from: 0.15, to: 0.3, width: 0.05, along: 0.35, cover: 1.4 };   // mm; `along`: the share lying along the strap
let napTile = null;
function napFibres() {
  if (napTile) return napTile;
  const N = NAP_TILE, c = document.createElement('canvas'), r = rng(4711);
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  x.lineCap = 'round'; x.lineWidth = NAP_STROKE.width / NAP_PX;
  const count = Math.round(NAP_STROKE.cover * N * N * NAP_PX * NAP_PX / (0.5 * (NAP_STROKE.from + NAP_STROKE.to) * NAP_STROKE.width));
  const ROUNDS = 8, each = Math.ceil(count / ROUNDS);
  for (let k = 0; k < ROUNDS; k++) {
    // every stroke of a round is the same shade (one path); the rounds lie over each other, pale and dark by turns
    x.strokeStyle = k % 2 ? '#fff' : '#000';
    x.globalAlpha = 0.45 + 0.3 * r();
    x.beginPath();
    for (let q = 0; q < each; q++) {
      const len = (NAP_STROKE.from + (NAP_STROKE.to - NAP_STROKE.from) * r()) / NAP_PX;
      const a = r() < NAP_STROKE.along ? (r() + r() + r() - 1.5) * 0.45 : Math.PI * r();
      const dx = 0.5 * len * Math.cos(a), dy = 0.5 * len * Math.sin(a), cx = N * r(), cy = N * r();
      // ...and again a square away wherever it crosses the square's edge, so the square repeats without a seam
      for (const ox of cx < len ? [0, N] : cx > N - len ? [0, -N] : [0]) {
        for (const oy of cy < len ? [0, N] : cy > N - len ? [0, -N] : [0]) { x.moveTo(cx + ox - dx, cy + oy - dy); x.lineTo(cx + ox + dx, cy + oy + dy); }
      }
    }
    x.stroke();
  }
  const img = x.getImageData(0, 0, N, N).data, f = new Float32Array(N * N);
  let mean = 0, sq = 0;
  for (let i = 0; i < f.length; i++) { f[i] = img[i * 4]; mean += f[i]; }
  mean /= f.length;
  for (let i = 0; i < f.length; i++) { f[i] -= mean; sq += f[i] * f[i]; }
  const sd = Math.sqrt(sq / f.length) || 1;
  for (let i = 0; i < f.length; i++) f[i] = clamp(f[i] / (1.5 * sd), -1, 1);
  napTile = f;
  return f;
}

/** One strip of an atlas of `count` strips, each W long and `rows` rows: the stretch s0..s1 of a piece. */
function makeStrip(index, count, rows, W, s0, s1) {
  const perU = 1 / (s1 - s0), perV = 1 / (count * 2 * XH), most = Math.max(perU, perV);
  // three.js scales a normal map's two slopes by how fast u and v run over the surface, the faster one counting as 1
  return { index, count, rows, W, s0, s1, mmU: (s1 - s0) / W, mmV: 2 * XH / rows, kU: most / perU, kV: most / perV, G: null };
}

/**
 * Letters to press into the lining: lines [text, cap height, centre above the block's middle], set to `width`.
 * Returns a soft-edged mask { a, w, h, k }: a is 0..1, k pixels to the millimetre, the block's middle at its centre.
 */
function stampMask(lines, width, height) {
  const k = STAMP_PX, w = Math.ceil((width + 2) * k), h = Math.ceil((height + 2) * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, w / 2, h / 2);   // millimetres from the centre, +Y up, as kit/type.js sets its letters
  x.fillStyle = '#fff';
  for (const [text, cap, y] of lines) { x.save(); x.translate(0, y); letters(x, text, cap, { fit: width, weight: 500 }); x.restore(); }
  const img = x.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = img[i * 4 + 3] / 255;
  // a die's shoulders are not square: soften the mask (a box blur each way, twice)
  boxBlur(a, w, h, 3, 3); boxBlur(a, w, h, 3, 3);
  return { a, w, h, k };
}

/** How far the leather is pressed in at (s, x) of a strip: its grooves and dishes, not the pits of single stitches. */
function pressedAt(strip, s, x) {
  const W = strip.W, fx = clamp((s - strip.s0) / strip.mmU - 0.5, 0, W - 1.001), fy = clamp((x + XH) / strip.mmV - 0.5, 0, strip.rows - 1.001);
  const ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, G = strip.G, k = iy * W + ix;
  return Math.min(PRESS_MOST, (G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + W] * (1 - u) + G[k + W + 1] * u) * v);
}

function dataTexture(data, w, h, { srgb = false, repeat = false, aniso = 1, format = THREE.RGBAFormat } = {}) {
  const t = new THREE.DataTexture(data, w, h, format);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** A small repeating normal map from a height function h(u, v) of period 1 both ways; `slope` scales it. */
function tileNormal(size, h, slope, aniso) {
  const data = new Uint8Array(size * size * 4), e = 1 / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * e, v = (y + 0.5) * e, o = (y * size + x) * 4;
      const du = (h(u + e, v) - h(u - e, v)) * slope, dv = (h(u, v + e) - h(u, v - e)) * slope, l = 127.5 / Math.hypot(du, dv, 1);
      data[o] = 127.5 - du * l; data[o + 1] = 127.5 - dv * l; data[o + 2] = 127.5 + l; data[o + 3] = 255;
    }
  }
  return dataTexture(data, size, size, { repeat: true, aniso });
}

/**
 * The tip of the long piece seen from above, for half-width `half` and length `len`, starting at s0. The stitching
 * runs round a superellipse; the outline is that curve moved out by the stitching's distance from the edge, so the
 * two stay parallel. Returns points { cs, cx, gs, gx, s, hw } from the start of the tip to its point: (cs, cx) on
 * the stitching, (gs, gx) the way out from it, (s, hw) on the outline.
 */
function tipOutline(s0, half, len, n, inset) {
  const a = len - inset, b = half - inset, e = 2 / TIP_POWER, out = [];
  for (let k = 0; k <= n; k++) {
    const tau = (Math.PI / 2) * k / n, c = Math.max(0, Math.cos(tau)), sn = Math.sin(tau);
    const cs = s0 + a * Math.pow(sn, e), cx = b * Math.pow(c, e);
    let gs = Math.pow(sn, e * (TIP_POWER - 1)) / a, gx = Math.pow(c, e * (TIP_POWER - 1)) / b;
    const l = Math.hypot(gs, gx); gs /= l; gx /= l;
    out.push({ cs, cx, gs, gx, s: cs + inset * gs, hw: Math.max(0, cx + inset * gx) });
  }
  return out;
}

/**
 * The pairs of a piece's rounded end at its spring bar: the leather goes round from the outer face to the wrist side.
 * Pair 0 is the one point nearest the case and pair m the two over and under the round's middle; then comes the
 * piece's own station at s = 0. `nose`(x) is how far the round's middle is before the bar at x across the piece: a
 * skin or an edge moves these points that far towards the case, so there is a straight stretch from pair m to s = 0.
 */
function wrapPairs(pc, m, nose) {
  const f = pc.frame(0), R = pc.thick(0) / 2, hw = pc.hw(0), out = [];
  for (let k = 0; k <= m; k++) {
    const phi = (Math.PI / 2) * (1 - k / m), c = Math.cos(phi), sn = Math.sin(phi);
    const point = (dy, dz, s) => ({ y: f.y + R * dy, z: f.z + R * dz, dy, dz, ny: dy, nz: dz, ty: f.ty, tz: f.tz, s, pad: 0, tip: 1, nose });
    out.push({ T: point(f.ny * c - f.ty * sn, f.nz * c - f.tz * sn, -NOSE - R * phi), B: point(-f.ny * c - f.ty * sn, -f.nz * c - f.tz * sn, -NOSE - R * (Math.PI - phi)), hw });
  }
  return out;
}

/**
 * The pair of a piece at s on its plain run: T on the stitched margin's top, B on the wrist side, with their true
 * normals. B.s is where that point is on the leather's own map (pc.botS), B.sl where it is along the piece.
 */
function pairAt(pc, s) {
  const f = pc.frame(s), e = 0.05, o = pc.top0(s), b = pc.bot(s);
  const dO = (pc.top0(s + e) - pc.top0(s - e)) / (2 * e), dB = (pc.bot(s + e) - pc.bot(s - e)) / (2 * e);
  const unit = (y, z) => { const l = Math.hypot(y, z); return [y / l, z / l]; };
  const nT = unit(f.ny - f.ty * dO, f.nz - f.tz * dO), nB = unit(-f.ny + f.ty * dB, -f.nz + f.tz * dB);
  return {
    T: { y: f.y + f.ny * o, z: f.z + f.nz * o, dy: f.ny, dz: f.nz, ny: nT[0], nz: nT[1], ty: f.ty, tz: f.tz, s, pad: pc.pad(s), tip: pc.tip(s) },
    B: { y: f.y + f.ny * b, z: f.z + f.nz * b, dy: -f.ny, dz: -f.nz, ny: nB[0], nz: nB[1], ty: f.ty, tz: f.tz, s: pc.botS(s), sl: s, pad: 0, tip: 1 },
    hw: pc.hw(s),
  };
}

/** Finish a list of pairs: each point learns its pair, and each pair its edge rounding (none where it has no height). */
function closePairs(pairs, edgeR) {
  for (const p of pairs) {
    p.r = Math.min(edgeR, 0.45 * Math.hypot(p.T.y - p.B.y, p.T.z - p.B.z), 0.5 * p.hw);
    p.T.pair = p; p.B.pair = p;
  }
  // how fast the outline closes in along the piece: it turns the edge's wall round the tip
  pairs.forEach((p, k) => {
    const a = pairs[Math.max(0, k - 1)], b = pairs[Math.min(pairs.length - 1, k + 1)];
    const d = Math.hypot(b.T.y - a.T.y, b.T.z - a.T.z);
    p.dhw = d > 1e-6 && (a.T.ty * (b.T.y - a.T.y) + a.T.tz * (b.T.z - a.T.z)) > 0 ? (b.hw - a.hw) / d : 0;
  });
  return pairs;
}

/** Stations along a piece from 0 (not included) to `end`, about `step` apart, with each of `must` among them. */
function stations(end, step, must) {
  const all = [...must, end].filter(m => m > 1e-6 && m <= end + 1e-9), n = Math.round(end / step), out = [];
  for (let k = 1; k <= n; k++) { const s = end * k / n; if (!all.some(m => Math.abs(m - s) < 0.4 * step)) out.push(s); }
  for (const m of all) if (!out.some(s => Math.abs(s - m) < 1e-9)) out.push(m);
  return out.sort((a, b) => a - b);
}

/** Points [s, x] every half millimetre along a row `inset` from the edge down one side of a piece, from sA to sB. */
function sideRow(hw, sA, sB, side, inset) {
  const n = Math.ceil(Math.abs(sB - sA) / 0.5), out = [];
  for (let k = 0; k <= n; k++) { const s = sA + (sB - sA) * k / n; out.push([s, side * (hw(s) - inset)]); }
  return out;
}

/**
 * Stitches along a line of points [s, x]: each is a list of points from where the thread comes up to where it goes
 * down, leaning a little across the line as a hand-sewn row does, with the two holes it uses in .holes.
 */
function layStitches(line) {
  const len = [0];
  for (let k = 1; k < line.length; k++) len.push(len[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const total = len[len.length - 1], pitch = STITCH_LEN + STITCH_GAP, count = Math.max(1, Math.round((total + STITCH_GAP) / pitch));
  const scale = total / (count * pitch - STITCH_GAP);
  const at = (d) => {
    let k = 1;
    while (k < len.length - 1 && len[k] < d) k++;
    const f = clamp((d - len[k - 1]) / (len[k] - len[k - 1] || 1), 0, 1);
    return [line[k - 1][0] + (line[k][0] - line[k - 1][0]) * f, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * f];
  };
  const out = [];
  for (let c = 0; c < count; c++) {
    const d0 = c * pitch * scale, d1 = d0 + STITCH_LEN * scale, pts = [];
    const a = at(d0), b = at(d1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ns = -(b[1] - a[1]) / l, nx = (b[0] - a[0]) / l;
    for (let k = 0; k <= 4; k++) { const p = at(d0 + (d1 - d0) * k / 4), lean = STITCH_LEAN * (k / 2 - 1); pts.push([p[0] + ns * lean, p[1] + nx * lean]); }
    // the thread goes down into one hole between two stitches, on the row itself
    pts.holes = [at(Math.max(0, d0 - 0.5 * STITCH_GAP * scale)), at(Math.min(total, d1 + 0.5 * STITCH_GAP * scale))];
    out.push(pts);
  }
  return out;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export async function buildStrap({ M, F, report, look }) {
  const L = LEATHERS[look] || LEATHERS.petrol, K = KIND[L.kind] || KIND.granolo, suede = L.kind === 'suede';
  const margin = K.stitchIn + 0.35;            // the flat margin the stitching runs in, from the edge
  const S = solveStrap();
  const warn = (text) => report.warnings.push(`strap: ${text}`);
  S.failures.forEach(warn);
  const group = new THREE.Group();
  group.name = 'strap';

  // --- the two pieces as numbers ---------------------------------------------------------------------------------
  const uP = S.buckle.uP, foldR = S.buckle.foldR, lenLong = S.long.s1, tipS = lenLong - STRAP.tipLength;
  const LF = K.liningFrom, LFa = LF - LINING_LIP, crossAt = LF + K.crossAfter;
  const pillow = (s) => K.pillow * smooth(s / PAD_IN);
  // the flap of leather that comes back under the spring bar sits a little higher than the lining that follows it
  const flap = (s) => LINING_STEP * smooth(s / 0.6) * (1 - smooth((s - LFa) / LINING_LIP));

  // The short piece. Towards the buckle its top rises to go over the pivot bar, and its folded end comes back
  // underneath, past the sewn keeper to the row of stitches across.
  const seamU = uP - STRAP.keeperFixed - STRAP.keeperWidth / 2 - SEAM_PAST;
  const uJoin = uP - foldR * Math.sin(FOLD_A), uTail = seamU - TAIL_PAST, uSlot = uP - SLOT_BACK, uRamp = uP - FOLD_RAMP;
  const rise = foldR * Math.cos(FOLD_A) - S.short.thick(uP) / 2;
  const curve = (u, from) => { const q = clamp((u - from) / (uJoin - from), 0, 1); return rise * Math.pow(q, Math.tan(FOLD_A) * (uJoin - from) / rise); };
  const foldEndS = uJoin + foldR * (Math.PI + 2 * FOLD_A);   // the map's s where the fold ends on the wrist side
  const wrapS = (pc) => Math.PI * pc.thick(0) / 2 + 2 * NOSE; // the map's s runs back this far round the leather's end
  const thickS = S.short.thick, thickL = S.long.thick;
  const short = {
    frame: S.loop, thick: thickS, hw: (u) => S.short.width(u) / 2, tip: () => 1,
    pad: (u) => pillow(u) * (1 - smooth((u - uRamp) / 2)),
    top0(u) { return thickS(u) / 2 - this.pad(u) + curve(u, uRamp); },
    bot: (u) => -thickS(u) / 2 + flap(u) - curve(u, uTail),
    botS(u) { return u < LF - 1e-9 ? -wrapS(this) - u : u >= uTail ? foldEndS + (uJoin - u) : u; },
  };
  // The long piece, with its tip.
  const tipHalf = S.long.width(tipS) / 2;
  const tipTable = tipOutline(tipS, tipHalf, STRAP.tipLength, 240, K.stitchIn);
  const long = {
    frame: S.long.centre, thick: thickL,
    hw(s) {
      if (s <= tipS) return S.long.width(s) / 2;
      let lo = 0, hi = tipTable.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tipTable[m].s <= s) lo = m; else hi = m; }
      const a = tipTable[lo], b = tipTable[hi];
      return s >= b.s ? b.hw : a.hw + (b.hw - a.hw) * (s - a.s) / (b.s - a.s || 1);
    },
    tip: (s) => smooth((lenLong - s - margin) / SHOULDER),
    pad: (s) => pillow(s),
    top0(s) { return thickL(s) / 2 - this.pad(s); },
    bot: (s) => -thickL(s) / 2 + flap(s),
    botS(s) { return s < LF - 1e-9 ? -wrapS(this) - s : s; },
  };
  /** The height of a piece's outer face at (s, x) above its centre line, without what is pressed into it. */
  const topAt = (pc, s, x) => pc.top0(s) + pc.pad(s) * pc.tip(s) * smooth((pc.hw(s) - Math.abs(x) - margin) / SHOULDER);

  // --- the stitching, as lines on each piece -----------------------------------------------------------------------
  // A row down each edge from the two stitches over the edge near the lug; on the long piece it goes round the tip,
  // on the short piece it ends where the top rises to the fold. A row across the short piece closes its folded end.
  const rowEnd = uRamp - 0.2;
  const seamW = short.hw(seamU) - K.stitchIn, seam = [];
  for (let k = 0; k <= 28; k++) seam.push([seamU, -seamW + 2 * seamW * k / 28]);
  const tipCurve = tipOutline(tipS, tipHalf, STRAP.tipLength, 40, K.stitchIn);
  const hwL = (s) => long.hw(s), hwS = (u) => short.hw(u);
  const round = [...sideRow(hwL, crossAt, tipS, -1, K.stitchIn), ...tipCurve.slice(1).map(p => [p.cs, -p.cx]), ...tipCurve.slice(0, -1).reverse().map(p => [p.cs, p.cx]), ...sideRow(hwL, tipS, crossAt, 1, K.stitchIn).slice(1)];
  const lines = {
    short: [sideRow(hwS, crossAt, rowEnd, -1, K.stitchIn), sideRow(hwS, crossAt, rowEnd, 1, K.stitchIn), seam],
    long: [round],
  };
  const stitches = { short: lines.short.flatMap(layStitches), long: lines.long.flatMap(layStitches) };
  const pits = (list) => list.flatMap(pts => pts.holes);
  // the two stitches over each edge, as grooves from the row out past the edge
  const crossGrooves = (pc) => [-1, 1].flatMap(side => [-CROSS_APART, CROSS_APART].map(d => [[crossAt + d, side * (pc.hw(crossAt) - K.stitchIn)], [crossAt + d, side * XH]]));
  // the pressed lines each side of the welt (granolo), all the way round each piece on its own map
  const creases = { short: [], long: [], keeper: [] };
  for (const inset of K.creases) {
    const hwMapS = (s) => short.hw(clamp(s, 0, uP)), hwMapL = (s) => long.hw(Math.max(0, s)), gap = K.stitchIn - inset;
    creases.short.push(sideRow(hwMapS, MAP_FROM - 0.5, 96, -1, inset), sideRow(hwMapS, MAP_FROM - 0.5, 96, 1, inset));
    creases.long.push([...sideRow(hwMapL, MAP_FROM - 0.5, tipS, -1, inset), ...tipCurve.slice(1).map(p => [p.cs + gap * p.gs, -(p.cx + gap * p.gx)]),
      ...tipCurve.slice(0, -1).reverse().map(p => [p.cs + gap * p.gs, p.cx + gap * p.gx]), ...sideRow(hwMapL, tipS, MAP_FROM - 0.5, 1, inset).slice(1)]);
  }
  if (K.creases.length) {
    const kx = STRAP.keeperWidth / 2 - KEEPER_CREASE;
    creases.keeper = [[[-8, -kx], [70, -kx]], [[-8, kx], [70, kx]]];
  }
  // the rows as they show on the folded end's wrist side, on the short piece's own map
  const tailRows = lines.short.map(line => line.filter(p => p[0] >= uTail + 0.2).map(p => [short.botS(p[0]), p[1]])).filter(line => line.length > 1);
  // the slot under each spring bar for its quick-release knob, on the leather's map: it runs towards the centre
  const slotCut = (pc, side) => ({ a: [-wrapS(pc), side * (QR.x + 0.1)], b: [-wrapS(pc), side * (QR.x - QR.slot)], r: QR.slotHalf });

  // --- the maps --------------------------------------------------------------------------------------------------
  const shortEnd = foldEndS + (uJoin - uTail) + 1;
  const spans = { longA: [MAP_FROM, 54.5], longB: [53.5, 116.5], short: [MAP_FROM, Math.max(86.5, shortEnd)], keeper: [-4, 58] };
  const splitS = 54;           // the long piece's skin changes strip here
  const strips = {
    longA: makeStrip(0, 4, LEATHER_ROWS, ATLAS_W, ...spans.longA), longB: makeStrip(1, 4, LEATHER_ROWS, ATLAS_W, ...spans.longB),
    short: makeStrip(2, 4, LEATHER_ROWS, ATLAS_W, ...spans.short), keeper: makeStrip(3, 4, LEATHER_ROWS, ATLAS_W, ...spans.keeper),
  };
  const linings = { longA: makeStrip(0, 3, LINING_ROWS, LINING_W, ...spans.longA), longB: makeStrip(1, 3, LINING_ROWS, LINING_W, ...spans.longB), short: makeStrip(2, 3, LINING_ROWS, LINING_W, ...spans.short) };
  if (lenLong > spans.longB[1] - 0.5) warn(`the long piece (${lenLong} mm) runs off its map`);
  const stampAt = (st) => ({ mask: stampMask(st.lines, st.width, st.height), sc: st.from + st.width / 2, xc: 0, read: st.read, up: st.up });
  const marks = {
    long: { grooves: [...lines.long, ...crossGrooves(long)], creases: creases.long, pits: pits(stitches.long), holes: S.holes, cuts: [slotCut(long, QR_SIDE.long)] },
    short: { grooves: [...lines.short, ...crossGrooves(short), ...tailRows], creases: creases.short, pits: pits(stitches.short), holes: [], cuts: [slotCut(short, QR_SIDE.short)] },
    keeper: { creases: creases.keeper },
  };
  const ratio = (deep, lit) => { const a = new THREE.Color(deep), b = new THREE.Color(lit); return [a.r / b.r, a.g / b.g, a.b / b.b]; };
  const leatherRows = LEATHER_ROWS * 4, liningRows = LINING_ROWS * 3;
  const started = performance.now();
  // the maps, and what the skin is moved by: drawn off the main thread in parallel on the first visit, read back after that
  const top = Object.values(strips), [lc, ln, ls, ic, inn, ...pressed] = await kept('farer-resolute-iii', 'strap', LEATHERS[look] ? look : 'petrol', async () => {
    const leatherOut = { colour: new Uint8Array(ATLAS_W * leatherRows * 4), normal: new Uint8Array(ATLAS_W * leatherRows * 4), shadow: new Uint8Array(ATLAS_W * leatherRows) };
    const liningOut = { colour: new Uint8Array(LINING_W * liningRows * 4), normal: new Uint8Array(LINING_W * liningRows * 4), shadow: null };
    const fibres = suede ? napFibres() : null;
    const leatherP = (seed) => ({ kind: suede ? 'suede' : 'granolo', seed, fibres, deep: ratio(L.deep, L.leather), pressDark: K.pressDark, flatten: K.flatten, flattenWide: K.flattenWide, grooveD: K.grooveD, soft: suede ? 0 : PEBBLE_SOFT, valley: suede ? null : VALLEY });
    const liningP = (seed) => ({ kind: 'lining', seed, from: LF, deep: ratio(COL.liningDeep, COL.lining), pressDark: 0.5, flatten: 0.9, grooveD: LINING_GROOVE, sFrom: LF - 0.6 });
    const longLining = { grooves: [...lines.long, ...crossGrooves(long)], pits: pits(stitches.long), holes: S.holes, stamps: [stampAt(STAMPS.long)] };
    const shortLining = { grooves: [...lines.short, ...crossGrooves(short)], pits: pits(stitches.short), holes: [], stamps: [stampAt(STAMPS.short)] };
    const pL = leatherP(11), pS = leatherP(23), pK = { ...leatherP(37), xMost: STRAP.keeperWidth / 2 + 0.6 }, qL = liningP(51), qS = liningP(67);
    const jobs = [
      [strips.longA, marks.long, leatherOut, pL, true, true], [strips.longB, marks.long, leatherOut, pL, true, true],
      [strips.short, marks.short, leatherOut, pS, true, true], [strips.keeper, marks.keeper, leatherOut, pK, true, true],
      [linings.longA, longLining, liningOut, qL, false, false], [linings.longB, longLining, liningOut, qL, false, false],
      [linings.short, shortLining, liningOut, qS, false, false],
    ];
    await Promise.all(jobs.map(async ([st, mk, out, P, wantShadow, wantG]) => {
      const arg = { strip: { rows: st.rows, W: st.W, s0: st.s0, s1: st.s1, mmU: st.mmU, mmV: st.mmV, kU: st.kU, kV: st.kV }, marks: mk, P, holeR: STRAP.holeR, wantShadow, wantG };
      const res = await work(PAINT_MOD, 'paintStripJob', [arg], { fallback: () => paintStripJob(arg).value });
      const off = st.index * st.rows * st.W;
      out.colour.set(res.colour, off * 4);
      out.normal.set(res.normal, off * 4);
      if (out.shadow && res.shadow) out.shadow.set(res.shadow, off);
      if (wantG) st.G = res.G;
    }));
    const pic = (data, width, height) => ({ data, width, height });
    return [pic(leatherOut.colour, ATLAS_W, leatherRows), pic(leatherOut.normal, ATLAS_W, leatherRows), pic(leatherOut.shadow, ATLAS_W, leatherRows), pic(liningOut.colour, LINING_W, liningRows), pic(liningOut.normal, LINING_W, liningRows),
      ...top.map(st => pic(st.G, st.W, st.rows))];
  });
  top.forEach((st, i) => { st.G = pressed[i].data; });
  for (const st of Object.values(linings)) st.G = null;      // the lining's skin is not moved by what is pressed into it
  const paintMs = Math.round(performance.now() - started);
  const textures = [];
  const texture = (...args) => { const t = dataTexture(...args); textures.push(t); return t; };
  const colourMap = texture(lc.data, ATLAS_W, leatherRows, { srgb: true, aniso: M.maxAniso });
  const normalMap = texture(ln.data, ATLAS_W, leatherRows, { aniso: M.maxAniso });
  const shadowMap = texture(ls.data, ATLAS_W, leatherRows, { aniso: M.maxAniso, format: THREE.RedFormat });
  const liningColour = texture(ic.data, LINING_W, liningRows, { srgb: true, aniso: M.maxAniso });
  const liningNormal = texture(inn.data, LINING_W, liningRows, { aniso: M.maxAniso });
  // the thread's twist: two plies wound round each other
  const ply = (u, v) => Math.sqrt(Math.abs(Math.sin(Math.PI * (u + 2 * v))));
  const twist = tileNormal(64, ply, 5, M.maxAniso);
  // ...and the shade between the plies: the thread's own colour on each ply's crest, darker down between two
  const plyShade = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) { const g = Math.round(255 * (PLY_SHADE + (1 - PLY_SHADE) * ply(((i % 64) + 0.5) / 64, (Math.floor(i / 64) + 0.5) / 64))); plyShade.set([g, g, g, 255], i * 4); }
  const twistShade = dataTexture(plyShade, 64, 64, { repeat: true, aniso: M.maxAniso });
  textures.push(twist, twistShade);

  const leather = F.leather.clone();
  leather.map = colourMap; leather.normalMap = normalMap; leather.aoMap = shadowMap;
  if (leather.clearcoat > 0) leather.clearcoatNormalMap = normalMap;
  leather.alphaTest = 0.5;     // the holes
  const cut = F.leatherEdge.clone();
  cut.side = THREE.DoubleSide; // cut faces: the walls of the slots and of the holes
  const lining = F.lining.clone();
  lining.map = liningColour; lining.normalMap = liningNormal; lining.alphaTest = 0.5;
  const thread = F.thread.clone();
  thread.normalMap = twist; thread.map = twistShade;
  // the stitching shows tan on the lining in Farer's pictures
  const liningThread = (F.liningThread || F.lining).clone();
  liningThread.normalMap = twist; liningThread.map = twistShade;

  // --- surfaces ----------------------------------------------------------------------------------------------------
  // Columns across a skin: close together near each edge, where the welt and the stitching's groove are, a column
  // on each side of the tang's slot, and even between.
  const NC = 46, JE = 10, JL = NC / 2 - 3, JR = NC / 2 + 3;
  // (from the edge: the end of its rounding, each pressed line and the welt between, the groove, and a little past it)
  const rowAt = K.stitchIn, press = K.creases.length ? K.creases : [K.edgeR + (rowAt - GROOVE_W - K.edgeR) / 3, K.edgeR + 2 * (rowAt - GROOVE_W - K.edgeR) / 3];
  const fromEdge = [K.edgeR, (K.edgeR + press[0]) / 2, press[0], press[0] + (press[1] - press[0]) / 4, (press[0] + press[1]) / 2, press[1] - (press[1] - press[0]) / 4, press[1],
    Math.max(press[1] + 0.1, rowAt - 0.3), rowAt, rowAt + 0.3, rowAt + 0.8];
  const EDGE_D = fromEdge.map(d => d - K.edgeR);
  const columnX = (pt, j) => {
    const w = pt.pair.hw - pt.pair.r, k = Math.min(1, w / (EDGE_D[JE] + 1.5)), xs = Math.min(SLOT_HALF, 0.3 * w), inner = w - EDGE_D[JE] * k;
    if (j <= JE) return -(w - EDGE_D[j] * k);
    if (j >= NC - JE) return w - EDGE_D[NC - j] * k;
    if (j <= JL) return -inner + (inner - xs) * (j - JE) / (JL - JE);
    if (j >= JR) return xs + (inner - xs) * (j - JR) / (NC - JE - JR);
    return -xs + 2 * xs * (j - JL) / (JR - JL);
  };

  /**
   * A skin over a list of points, columns j0..j1 across.
   *   strip   the strip of its atlas to take the leather or the lining from
   *   keep    how much of what is pressed in a point at x keeps (it fades to nothing at a boundary shared with a
   *           plain surface). A point marked .plain keeps none: the rows where the leather meets the lining.
   *   even    for the lining, which is not moved: this many even columns instead
   */
  function skin(list, j0, j1, strip, keep = null, even = 0) {
    const X = even ? (i, j) => { const w = list[i].pair.hw - list[i].pair.r; return -w + 2 * w * j / even; } : (i, j) => columnX(list[i], j0 + j);
    const pad = (pt, x) => (pt.pad ? pt.pad * pt.tip * smooth((pt.pair.hw - Math.abs(x) - margin) / SHOULDER) : 0);
    const pos = (i, j, out) => {
      const pt = list[i], x = X(i, j);
      let off = pad(pt, x);
      // (what is pressed in fades to nothing where the skin meets the edge's rounding)
      if (strip.G && !pt.plain) off -= pressedAt(strip, pt.s, x) * smooth((pt.pair.hw - pt.pair.r - Math.abs(x)) / 0.3) * (keep ? keep(pt, x) : 1);
      const n = pt.nose ? pt.nose(x) : 0;
      out[0] = x; out[1] = pt.y + pt.dy * off - pt.ty * n; out[2] = pt.z + pt.dz * off - pt.tz * n;
    };
    const uv = (i, j, out) => {
      const pt = list[i % list.length], x = X(i % list.length, j);
      out[0] = (pt.s - strip.s0) / (strip.s1 - strip.s0); out[1] = (strip.index + (x + XH) / (2 * XH)) / strip.count;
    };
    // The normal of the surface: the point's own, tilted by the top's slope across and along.
    const nrm = (i, j, out) => {
      const pt = list[i], x = X(i, j), a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)];
      const px = (pad(pt, x + 0.02) - pad(pt, x - 0.02)) / 0.04;
      let pl = 0, ty = pt.ty, tz = pt.tz;
      if (a.pad || b.pad) {
        const dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dy, dz);
        if (dy * ty + dz * tz < 0) { ty = -ty; tz = -tz; }
        pl = d > 1e-6 ? (pad(b, x) - pad(a, x)) / d : 0;
      }
      const ny = pt.ny - ty * pl, nz = pt.nz - tz * pl;
      // the leather's end is longer towards the lugs: its face turns a little towards the middle
      const nx = -px + (pt.nose ? (pt.nose(x + 0.05) - pt.nose(x - 0.05)) / 0.1 * (pt.ny * pt.ty + pt.nz * pt.tz) : 0), l = Math.hypot(nx, ny, nz);
      out[0] = nx / l; out[1] = ny / l; out[2] = nz / l;
    };
    return surface(list.length, j1 - j0 + 1, pos, uv, nrm);
  }

  /** The cut edge down one side (-1 or +1) of a piece: rounded corner, wall, rounded corner. */
  function edge(pairs, side) {
    const STEPS = 3, cols = 2 * STEPS + 2;
    const at = (k, c) => {
      const p = pairs[k], top = c <= STEPS, pt = top ? p.T : p.B, a = (top ? c : cols - 1 - c) * (Math.PI / 2) / STEPS;
      return { p, pt, a };
    };
    const pos = (k, c, out) => {
      const { p, pt, a } = at(k, c), d = p.r * (1 - Math.cos(a)), n = pt.nose ? pt.nose(p.hw) : 0;
      out[0] = side * (p.hw - p.r + p.r * Math.sin(a)); out[1] = pt.y - pt.ny * d - pt.ty * n; out[2] = pt.z - pt.nz * d - pt.tz * n;
    };
    const nrm = (k, c, out) => {
      const { p, pt, a } = at(k, c);
      // the wall faces sideways, and round the tip turns to face along the piece
      const l = Math.hypot(1, p.dhw), mx = side / l, my = -pt.ty * p.dhw / l, mz = -pt.tz * p.dhw / l;
      const ca = Math.cos(a), sa = Math.sin(a);
      out[0] = mx * sa; out[1] = pt.ny * ca + my * sa; out[2] = pt.nz * ca + mz * sa;
      const n = Math.hypot(out[0], out[1], out[2]); out[0] /= n; out[1] /= n; out[2] /= n;
    };
    const uv = (k, c, out) => { out[0] = k / pairs.length; out[1] = c / cols; };
    return surface(pairs.length, cols, pos, uv, nrm);
  }

  /** Flat faces from four corners [x, y, z], each with one normal. For cut faces seen from both sides. */
  function quads(list) {
    const P = [], N = [], U = [], idx = [];
    for (const { corners, normal } of list) {
      const b = P.length / 3;
      for (const c of corners) { P.push(c[0], c[1], c[2]); N.push(normal[0], normal[1], normal[2]); U.push(0, 0); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }

  /**
   * The thread of a piece's stitches on one face (1 the outer face, -1 the wrist side). Each stitch lies in its
   * groove, a little proud of the leather in the middle, and goes down into the leather at each end.
   */
  function threadGeometry(pc, list, face) {
    const AROUND = 6, parts = [];
    const at = (s, x) => { const f = pc.frame(s), o = face > 0 ? topAt(pc, s, x) : pc.bot(s); return [x, f.y + f.ny * o, f.z + f.nz * o]; };
    for (const pts of list) {
      const n = pts.length, rings = [];
      const length = Math.hypot(pts[n - 1][0] - pts[0][0], pts[n - 1][1] - pts[0][1]);
      for (let k = 0; k < n; k++) {
        const [s, x] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        const p = at(s, x), e = 0.05, f = pc.frame(s);
        const ds = sub(at(s + e, x), p), dx = sub(at(s, x + e), p);
        let nor = unit(cross(ds, dx));
        if ((nor[1] * f.ny + nor[2] * f.nz) * face < 0) nor = [-nor[0], -nor[1], -nor[2]];
        const along = unit([ds[0] * (b[0] - a[0]) + dx[0] * (b[1] - a[1]), ds[1] * (b[0] - a[0]) + dx[1] * (b[1] - a[1]), ds[2] * (b[0] - a[0]) + dx[2] * (b[1] - a[1])]);
        const across = cross(nor, along);
        // how far this point is from the nearer end, as the thread dives there
        const fromEnd = Math.min(k, n - 1 - k) / (n - 1) * length, dive = 1 - smooth(fromEnd / 0.32);
        const lift = K.threadH - (face > 0 ? K.grooveD : LINING_GROOVE + 0.06) - 0.02 - 0.36 * dive, fat = 1 - 0.18 * dive;
        rings.push({ c: [p[0] + nor[0] * lift, p[1] + nor[1] * lift, p[2] + nor[2] * lift], a: across, b: nor, ra: K.threadW * fat, rb: K.threadH * fat, d: k / (n - 1) * length });
      }
      parts.push(tubeGeo(rings, AROUND));
    }
    return merge(parts);
  }

  /**
   * The two stitches over each edge of a piece near its lug: each comes up at the end of the row on the outer face,
   * goes over the edge and down the wall, and back in to the row's end on the lining.
   */
  function crossStitches(pc) {
    const parts = [], R = K.threadW * 1.05, sink = 0.45 * R;
    for (const side of [-1, 1]) {
      for (const d of [-CROSS_APART, CROSS_APART]) {
        const s = crossAt + d, f = pc.frame(s), hw = pc.hw(s), r = K.edgeR, x0 = hw - K.stitchIn, xe = hw - r, oT = pc.top0(s), oB = pc.bot(s);
        const path = [];   // [x, offset from the centre line, the way out: across, up]
        for (let k = 0; k <= 6; k++) path.push([x0 + (xe - x0) * k / 6, oT, 0, 1]);
        for (let k = 1; k <= 5; k++) { const a = (Math.PI / 2) * k / 5; path.push([xe + r * Math.sin(a), oT - r + r * Math.cos(a), Math.sin(a), Math.cos(a)]); }
        for (let k = 1; k <= 4; k++) path.push([hw, oT - r + (oB + r - (oT - r)) * k / 4, 1, 0]);
        for (let k = 1; k <= 5; k++) { const a = Math.PI / 2 + (Math.PI / 2) * k / 5; path.push([xe + r * Math.sin(a), oB + r + r * Math.cos(a), Math.sin(a), Math.cos(a)]); }
        for (let k = 1; k <= 6; k++) path.push([xe + (x0 - xe) * k / 6, oB, 0, -1]);
        const rings = [];
        let run = 0;
        path.forEach((q, k) => {
          if (k) run += Math.hypot(q[0] - path[k - 1][0], q[1] - path[k - 1][1]);
          const fromEnd = Math.min(k, path.length - 1 - k), dive = 1 - smooth(fromEnd / 2.2), out = sink - 0.5 * dive;
          const x = q[0] + q[2] * out, o = q[1] + q[3] * out;
          rings.push({
            c: [side * x, f.y + f.ny * o, f.z + f.nz * o], a: [0, f.ty, f.tz], b: [side * q[2], f.ny * q[3], f.nz * q[3]],
            ra: R * (1 - 0.3 * dive), rb: R * (1 - 0.3 * dive), d: run,
          });
        });
        parts.push(tubeGeo(rings, 6));
      }
    }
    return merge(parts);
  }

  /**
   * One keeper: a band of leather round both pieces at u on the short piece, following the strap's curve there.
   * `room` is what it has to hold: { hw, lo, hi }, the half-width and the lowest and highest offsets from the loop.
   * Returns { face: the leather outside, rest: its edges and inside }.
   */
  function keeperGeometry(keeper, room) {
    const T = STRAP.keeperThick, W = keeper.width, A = room.hw + KEEPER_AIR + 0.1, lo = room.lo - KEEPER_AIR, hi = room.hi + KEEPER_AIR;
    const rc = Math.min(1.0, (hi - lo) / 2 - 0.05), ring = [], strip = strips.keeper;
    // the inside of the band, round the strap: [x, offset from the loop, outward normal]
    const corners = [[A - rc, hi - rc, 0], [-(A - rc), hi - rc, 1], [-(A - rc), lo + rc, 2], [A - rc, lo + rc, 3]];
    for (const [cx, co, q] of corners) {
      for (let k = 0; k <= 6; k++) {
        const a = (q + k / 6) * Math.PI / 2;
        ring.push({ x: cx + rc * Math.cos(a), o: co + rc * Math.sin(a), mx: Math.cos(a), mo: Math.sin(a) });
      }
    }
    let run = 0;
    ring.forEach((p, i) => { if (i) run += Math.hypot(p.x - ring[i - 1].x, p.o - ring[i - 1].o); p.len = run; });
    run += Math.hypot(ring[0].x - ring[ring.length - 1].x, ring[0].o - ring[ring.length - 1].o);
    if (run > strip.s1 - 1) warn(`a keeper (${run.toFixed(1)} mm round) runs off its map`);
    // the band's own section: [along the strap, out from the inside face, normal along, normal out]
    const half = W / 2, e = KEEPER_EDGE, face = [], rest = [];
    for (let k = 0; k <= 8; k++) face.push([-(half - e) + 2 * (half - e) * k / 8, T, 0, 1]);
    const corner = (ca, cd, q) => { for (let k = 1; k <= 4; k++) { const a = (q + k / 4) * Math.PI / 2; rest.push([ca + e * Math.sin(a), cd + e * Math.cos(a), Math.sin(a), Math.cos(a)]); } };
    rest.push(face[8]);
    corner(half - e, T - e, 0);
    corner(half - e, e, 1);
    for (let k = 1; k < 8; k++) rest.push([(half - e) - 2 * (half - e) * k / 8, 0, 0, -1]);
    corner(-(half - e), e, 2);
    corner(-(half - e), T - e, 3);
    const build = (section, withStrip) => {
      const frame = (j) => S.loop(keeper.u + section[j][0]);
      const pos = (i, j, out) => {
        const p = ring[i], sc = section[j], f = frame(j), o = p.o + p.mo * sc[1];
        out[0] = p.x + p.mx * sc[1]; out[1] = f.y + f.ny * o; out[2] = f.z + f.nz * o;
      };
      const nrm = (i, j, out) => {
        const p = ring[i], sc = section[j], f = frame(j);
        out[0] = p.mx * sc[3]; out[1] = f.ny * p.mo * sc[3] + f.ty * sc[2]; out[2] = f.nz * p.mo * sc[3] + f.tz * sc[2];
      };
      // the leather runs round the band: its own strip of the atlas, along the band's length
      const uv = (i, j, out) => {
        const s = i === ring.length ? run : ring[i].len, x = section[j][0];
        if (withStrip) { out[0] = (s - strip.s0) / (strip.s1 - strip.s0); out[1] = (strip.index + (x + XH) / (2 * XH)) / strip.count; } else { out[0] = out[1] = 0; }
      };
      return surface(ring.length, section.length, pos, uv, nrm, { closedI: true });
    };
    return { face: build(face, true), rest: build(rest, false) };
  }

  /** A spring bar across the lug gap at a piece's end: the tube between the lugs and a thinner pivot into each. */
  function springBar(pc) {
    const f = pc.frame(0);
    const tube = new THREE.CylinderGeometry(D.barR, D.barR, D.lugGap - 0.06, 24);
    const pivot = new THREE.CylinderGeometry(D.barR * 0.5, D.barR * 0.5, D.lugGap + 2 * BAR_INTO_LUG, 16);
    return merge([tube, pivot]).rotateZ(Math.PI / 2).translate(0, f.y, f.z);
  }

  /**
   * The quick-release of a piece's spring bar: the knob that stands out of the leather under the bar, and the cut
   * faces of the slot it slides in. Returns { knob, walls: for quads() }.
   */
  function quickRelease(pc, side) {
    const f = pc.frame(0), R = pc.thick(0) / 2, down = [0, -f.ny, -f.nz];
    const turn = Math.atan2(down[2], down[1]);   // turns a cylinder's +Y axis to point out of the wrist side
    const post = new THREE.CylinderGeometry(QR.postR, QR.postR, R, 12).translate(0, R / 2 + 0.3, 0);
    const head = new THREE.CylinderGeometry(QR.knobR, QR.knobR, QR.knobH - 0.14, 24).translate(0, R + 0.1 + (QR.knobH - 0.14) / 2, 0);
    const crown = new THREE.CylinderGeometry(QR.knobR - 0.14, QR.knobR, 0.14, 24).translate(0, R + 0.1 + QR.knobH - 0.07, 0);
    const knob = merge([post, head, crown]).rotateX(turn).translate(side * QR.x, f.y, f.z);
    // the slot's walls, from the leather's face in to the bar
    const xa = side * (QR.x + 0.1 + QR.slotHalf), xb = side * (QR.x - QR.slot - QR.slotHalf), h = QR.slotHalf, d0 = D.barR - 0.2, d1 = Math.sqrt(R * R - h * h) - 0.01;
    const at = (x, a, d) => [x, f.y + f.ty * a + down[1] * d, f.z + f.tz * a + down[2] * d];
    const walls = [
      { corners: [at(xa, -h, d0), at(xb, -h, d0), at(xb, -h, d1), at(xa, -h, d1)], normal: [0, f.ty, f.tz] },
      { corners: [at(xa, h, d0), at(xb, h, d0), at(xb, h, d1), at(xa, h, d1)], normal: [0, -f.ty, -f.tz] },
      { corners: [at(xa, -h, d0), at(xa, h, d0), at(xa, h, d1), at(xa, -h, d1)], normal: [-side, 0, 0] },
      { corners: [at(xb, -h, d0), at(xb, h, d0), at(xb, h, d1), at(xb, -h, d1)], normal: [side, 0, 0] },
    ];
    return { knob, walls };
  }

  // The head between the lugs, as case.js turns it: the flank (a parabola each side of its bulge) and, under it, the
  // case back's plate. headR(z) is its radius at a height, 0 where there is none.
  const V_BULGE = D.bulgeZ / D.caseTop;
  const flankR = (z) => { const v = clamp(z / D.caseTop, 0, 1), u = v < V_BULGE ? (V_BULGE - v) / V_BULGE : (v - V_BULGE) / (1 - V_BULGE); return D.caseR - (v < V_BULGE ? D.caseR - D.caseFootR : D.caseR - D.caseLipR) * u * u; };
  const headR = (z) => (z > D.caseTop || z < D.backZ ? 0 : z >= 0 ? flankR(z) : z >= D.backRimZ ? D.backPlateR : D.backR);
  /** How far a piece's end runs on past its spring bar at x across it: NOSE, or what the case leaves it. */
  function noseOf(pc) {
    const f = pc.frame(0), R = pc.thick(0) / 2, STEP = 0.25, table = [];
    for (let x = 0; x <= pc.hw(0) + 2 * STEP; x += STEP) {
      let n = NOSE;
      const clear = () => {
        for (let k = -24; k <= 24; k++) {
          const phi = (Math.PI / 2) * k / 24, c = Math.cos(phi), up = Math.sin(phi);
          const y = f.y - f.ty * (n + R * c) + f.ny * R * up, z = f.z - f.tz * (n + R * c) + f.nz * R * up;
          if (Math.hypot(x, y) < headR(z) + NOSE_ROOM) return false;
        }
        return true;
      };
      while (n > 0 && !clear()) n = Math.max(0, n - 0.02);
      table.push(n);
    }
    // (softened across, so the end has no kink where the case lets go of it)
    const soft = table.map((n, i) => (table[Math.max(0, i - 1)] + 2 * n + table[Math.min(table.length - 1, i + 1)]) / 4).map((n, i) => Math.min(n, table[i]));
    return (x) => { const q = Math.min(Math.abs(x) / STEP, soft.length - 1.001), i = Math.floor(q); return soft[i] + (soft[i + 1] - soft[i]) * (q - i); };
  }

  // The row of a skin that it shares with the lining: the same point, at s on the leather's own map, not moved.
  const meetsLining = (pt, s) => ({ ...pt, s, plain: true });
  const onLining = (p) => ({ ...p.B, s: p.B.sl });
  const indexAt = (pairs, s, from) => pairs.findIndex((p, k) => k >= from && Math.abs(p.T.s - s) < 1e-9);

  // --- the short piece ---------------------------------------------------------------------------------------------
  const WRAP = 11, NL = 8;   // WRAP: the pairs of a piece's rounded end, before its station at s = 0
  const shortPairs = wrapPairs(short, WRAP - 1, noseOf(short));
  for (const u of [0, ...stations(uJoin, STATION, [LFa, LF, uTail, uSlot])]) shortPairs.push(pairAt(short, u));
  const fP = S.loop(uP), FOLD = 18;
  for (let k = 1; k <= FOLD; k++) {
    const psi = -FOLD_A + (Math.PI / 2 + FOLD_A) * k / FOLD, c = Math.cos(psi), sn = Math.sin(psi);
    const point = (dy, dz, s) => ({ y: fP.y + foldR * dy, z: fP.z + foldR * dz, dy, dz, ny: dy, nz: dz, ty: fP.ty, tz: fP.tz, s, pad: 0, tip: 1 });
    shortPairs.push({
      T: point(fP.ty * sn + fP.ny * c, fP.tz * sn + fP.nz * c, uJoin + foldR * (psi + FOLD_A)),
      B: point(fP.ty * sn - fP.ny * c, fP.tz * sn - fP.nz * c, uJoin + foldR * (Math.PI + FOLD_A - psi)),
      hw: short.hw(uP),
    });
  }
  closePairs(shortPairs, K.edgeR);
  const kFlapS = indexAt(shortPairs, LFa, WRAP), kTail = indexAt(shortPairs, uTail, WRAP), kSlot = indexAt(shortPairs, uSlot, WRAP), kEndS = shortPairs.length - 1;
  // round the piece: the flap under the spring bar, the bar's wrap, the top, the fold, and back along the wrist side
  // to the tail's end
  const roundShort = [
    meetsLining(shortPairs[kFlapS].B, shortPairs[kFlapS].B.s),
    ...shortPairs.slice(WRAP, kFlapS).reverse().map(p => p.B),
    ...shortPairs.slice(1, WRAP).reverse().map(p => p.B),
    ...shortPairs.map(p => p.T),
    ...shortPairs.slice(kTail + 1, kEndS).reverse().map(p => p.B),
    meetsLining(shortPairs[kTail].B, shortPairs[kTail].B.s),
  ];
  const first = kFlapS + kSlot, last = roundShort.length - 1 - (kSlot - kTail);   // the slot's two ends in that list
  const nearSlot = (pt, x) => smooth((Math.abs(x) - SLOT_HALF) / 0.8);
  const shortSkin = merge([
    skin(roundShort.slice(0, first + 1), 0, NC, strips.short),
    skin(roundShort.slice(first, last + 1), 0, JL, strips.short, nearSlot),
    skin(roundShort.slice(first, last + 1), JR, NC, strips.short, nearSlot),
    skin(roundShort.slice(last), 0, NC, strips.short),
  ]);
  const shortLining = skin(shortPairs.slice(kFlapS, kTail + 1).map(onLining), 0, NL, linings.short, null, NL);
  // the slot's cut faces: one across where it starts, top and wrist side, and one down each side
  const slotWalls = [];
  const sp = shortPairs[kSlot];
  slotWalls.push({ corners: [[-SLOT_HALF, sp.T.y, sp.T.z], [SLOT_HALF, sp.T.y, sp.T.z], [SLOT_HALF, sp.B.y, sp.B.z], [-SLOT_HALF, sp.B.y, sp.B.z]], normal: [0, fP.ty, fP.tz] });
  for (let k = kSlot; k < kEndS; k++) {
    const a = shortPairs[k], b = shortPairs[k + 1];
    for (const side of [-1, 1]) {
      const x = side * SLOT_HALF;
      slotWalls.push({ corners: [[x, a.T.y, a.T.z], [x, b.T.y, b.T.z], [x, b.B.y, b.B.z], [x, a.B.y, a.B.z]], normal: [-side, 0, 0] });
    }
  }
  const shortThread = threadGeometry(short, stitches.short, 1), shortUnder = threadGeometry(short, stitches.short, -1);
  const qrShort = quickRelease(short, QR_SIDE.short);

  // --- the long piece ----------------------------------------------------------------------------------------------
  const longPairs = wrapPairs(long, WRAP - 1, noseOf(long));
  for (const s of [0, ...stations(tipS, STATION, [LFa, LF, splitS])]) longPairs.push(pairAt(long, s));
  const TIP = 26, tipStations = tipOutline(tipS, tipHalf, STRAP.tipLength, TIP, K.stitchIn);
  for (let k = 1; k <= TIP; k++) { const p = pairAt(long, tipStations[k].s); p.hw = tipStations[k].hw; longPairs.push(p); }
  closePairs(longPairs, K.edgeR);
  const kFlapL = indexAt(longPairs, LFa, WRAP), kSplit = indexAt(longPairs, splitS, WRAP);
  const roundLong = [
    meetsLining(longPairs[kFlapL].B, longPairs[kFlapL].B.s),
    ...longPairs.slice(WRAP, kFlapL).reverse().map(p => p.B),
    ...longPairs.slice(1, WRAP).reverse().map(p => p.B),
    ...longPairs.map(p => p.T),
  ];
  const longSkin = merge([
    skin(roundLong.slice(0, kFlapL + kSplit + 1), 0, NC, strips.longA),
    skin(roundLong.slice(kFlapL + kSplit), 0, NC, strips.longB),
  ]);
  const longLining = merge([
    skin(longPairs.slice(kFlapL, kSplit + 1).map(onLining), 0, NL, linings.longA, null, NL),
    skin(longPairs.slice(kSplit).map(onLining), 0, NL, linings.longB, null, NL),
  ]);
  // the walls of the holes, from the lining up to the pressed rim
  const holeWalls = S.holes.map((s) => {
    const f = long.frame(s), R = STRAP.holeR, o0 = long.bot(s), o1 = topAt(long, s, 0) - HOLE_DISH;
    const pos = (i, j, out) => {
      const a = 2 * Math.PI * j / 24, o = i ? o1 : o0, c = R * Math.cos(a), sn = R * Math.sin(a);
      out[0] = c; out[1] = f.y + f.ny * o + f.ty * sn; out[2] = f.z + f.nz * o + f.tz * sn;
    };
    const nrm = (i, j, out) => { const a = 2 * Math.PI * j / 24; out[0] = -Math.cos(a); out[1] = -f.ty * Math.sin(a); out[2] = -f.tz * Math.sin(a); };
    return surface(2, 25, pos, (i, j, out) => { out[0] = out[1] = 0; }, nrm);
  });
  const longThread = threadGeometry(long, stitches.long, 1), longUnder = threadGeometry(long, stitches.long, -1);
  const qrLong = quickRelease(long, QR_SIDE.long);
  const crossThread = merge([crossStitches(short), crossStitches(long)]);

  // --- the keepers -------------------------------------------------------------------------------------------------
  const keepers = S.keepers.map((k) => {
    const room = { hw: 0, lo: 0, hi: 0 };
    for (let a = -k.width / 2; a <= k.width / 2 + 1e-9; a += 0.2) {
      const u = k.u + a, s = S.long.u(u);
      room.hw = Math.max(room.hw, short.hw(u), long.hw(s));
      room.lo = Math.min(room.lo, short.bot(u));
      room.hi = Math.max(room.hi, S.long.lift(s) + long.thick(s) / 2, short.thick(u) / 2);
    }
    return keeperGeometry(k, room);
  });

  // --- put together ------------------------------------------------------------------------------------------------
  const parts = [
    ['short piece, leather', shortSkin, leather], ['short piece, lining', shortLining, lining],
    ['short piece, edges', merge([edge(shortPairs, -1), edge(shortPairs, 1)]), F.leatherEdge],
    ['short piece, slot for the tang', quads(slotWalls), cut],
    ['short piece, stitching', shortThread, thread], ['short piece, stitching on the lining', shortUnder, liningThread],
    ['long piece, leather', longSkin, leather], ['long piece, lining', longLining, lining],
    ['long piece, edges', merge([edge(longPairs, -1), edge(longPairs, 1)]), F.leatherEdge],
    ['long piece, holes', merge(holeWalls), cut],
    ['long piece, stitching', longThread, thread], ['long piece, stitching on the lining', longUnder, liningThread],
    ['stitches over the edges', crossThread, thread],
    ['keepers, leather', merge(keepers.map(k => k.face)), leather], ['keepers, edges', merge(keepers.map(k => k.rest)), F.leatherEdge],
    ['spring bars', merge([springBar(short), springBar(long)]), M.satin],
    ['quick-release knobs', merge([qrShort.knob, qrLong.knob]), M.polished],
    ['quick-release slots', quads([...qrShort.walls, ...qrLong.walls]), cut],
  ];
  let triangles = 0;
  for (const [name, geo, mat] of parts) { group.add(mesh(geo, mat, name)); triangles += geo.index.count / 3; }
  for (const st of Object.values(strips)) st.G = null;

  // --- checks, on the points as built ------------------------------------------------------------------------------
  const each = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };
  const fails = (v, least) => !Number.isFinite(v) || v < least;
  // 0. The pieces start on the spring bars dims.js gives.
  for (const [name, f, y] of [['short', short.frame(0), D.barY], ['long', long.frame(0), -D.barY]]) {
    const off = Math.hypot(f.y - y, f.z - D.barZ);
    if (!(off < 0.02)) warn(`the ${name} piece starts ${off.toFixed(3)} mm off its spring bar`);
  }
  // 1. Neither piece, nor its thread or its knob, touches the case's flank or the case back, or passes through a
  //    lug (headR, above, is the head's radius at a height).
  let headRoom = Infinity, lugRoom = Infinity;
  for (const [name, geo] of parts) {
    if (!/piece|stitches|knobs/.test(name)) continue;
    each(geo, (x, y, z) => {
      const r = Math.hypot(x, y);
      if (headR(z) > 0) headRoom = Math.min(headRoom, r - headR(z));
      if (Math.abs(y) <= D.lugTipY && z >= lugUnder(y) && z <= lugTop(y)) lugRoom = Math.min(lugRoom, D.lugGap / 2 - Math.abs(x));
    });
  }
  if (fails(headRoom, 0.2)) warn(`a piece comes within ${headRoom.toFixed(3)} mm of the case's flank or the case back`);
  if (fails(lugRoom, 0.02)) warn(`a piece comes within ${lugRoom.toFixed(3)} mm of a lug's inner face`);
  // 2. Where the long piece lies on the short piece they do not pass through each other: every point of the short
  //    piece's leather stays outside the long piece's wrist side. (Its thread stands a little proud of the leather
  //    and is pressed into the long piece's lining, as on the strap itself: reported, and warned of only if deep.)
  const sFar = S.long.u(S.buckle.uF), under = [];
  for (let s = sFar; s <= lenLong; s += 0.1) { const c = S.long.centre(s); under.push([c.y, c.z, long.thick(s) / 2, long.hw(s)]); }
  const roomUnder = (geo) => { let room = Infinity; each(geo, (x, y, z) => { for (const q of under) if (Math.abs(x) <= q[3]) room = Math.min(room, Math.hypot(y - q[0], z - q[1]) - q[2]); }); return room; };
  const lapRoom = roomUnder(shortSkin), threadRoom = roomUnder(shortThread);
  if (fails(lapRoom, 0)) warn(`the two pieces pass through each other by ${(-lapRoom).toFixed(3)} mm where they lap`);
  if (fails(threadRoom, -0.2)) warn(`the short piece's stitching is ${(-threadRoom).toFixed(3)} mm into the long piece where they lap`);
  let lapCentres = Infinity;
  for (let u = S.long.u(lenLong); u <= uP; u += 0.25) { const s = S.long.u(u); lapCentres = Math.min(lapCentres, S.long.lift(s) - (short.thick(u) + long.thick(s)) / 2); }
  if (fails(lapCentres, 0)) warn(`the pieces' centre lines are ${(-lapCentres).toFixed(3)} mm closer than their half-thicknesses where they lap`);
  // 3. The long piece clears the fold round the pivot bar, and the fold is no bigger than band.js says.
  let foldRoom = Infinity, foldOut = 0;
  for (const q of under) foldRoom = Math.min(foldRoom, Math.hypot(S.buckle.P[0] - q[0], S.buckle.P[1] - q[1]) - q[2] - foldR);
  for (const p of shortPairs.slice(shortPairs.length - FOLD)) for (const pt of [p.T, p.B]) foldOut = Math.max(foldOut, Math.hypot(pt.y - S.buckle.P[0], pt.z - S.buckle.P[1]) - foldR);
  if (fails(foldRoom, 0)) warn(`the long piece passes through the fold at the pivot bar by ${(-foldRoom).toFixed(3)} mm`);
  if (!(foldOut <= 1e-6)) warn(`the fold stands ${foldOut.toFixed(3)} mm outside its radius about the pivot bar`);
  // 4. Every hole is in the leather: on the long piece, between its rows of stitching, short of its tip.
  let holeRoom = Infinity;
  S.holes.forEach((s, i) => {
    const R = STRAP.holeR + HOLE_RIM;
    const room = Math.min(s - R - crossAt, tipS - s - R, long.hw(s) - K.stitchIn - GROOVE_W - R);
    holeRoom = Math.min(holeRoom, room);
    if (fails(room, 0)) warn(`hole ${i + 1} (at ${s.toFixed(1)} mm) is outside the leather between the rows of stitching by ${(-room).toFixed(2)} mm`);
  });
  // 5. The stamps are on the lining, between its rows of stitching.
  for (const [name, st, pc, end] of [['short', STAMPS.short, short, uTail], ['long', STAMPS.long, long, S.holes[0] - STRAP.holeR - HOLE_RIM]]) {
    const room = Math.min(st.from - crossAt, end - st.from - st.width, pc.hw(st.from + st.width) - K.stitchIn - GROOVE_W - st.height / 2);
    if (fails(room, 0)) warn(`the ${name} piece's stamp does not fit its lining by ${(-room).toFixed(2)} mm`);
  }

  const round3 = (v) => +v.toFixed(3);
  report.strap = {
    look: LEATHERS[look] ? look : 'petrol', kind: L.kind, triangles, paintMs, atlas: [ATLAS_W, leatherRows], liningAtlas: [LINING_W, liningRows],
    stitches: 2 * (stitches.short.length + stitches.long.length) + 8, slotHalf: SLOT_HALF, slotBack: SLOT_BACK,
    headRoom: round3(headRoom), lugRoom: round3(lugRoom), lapRoom: round3(lapRoom), threadRoom: round3(threadRoom),
    lapCentres: round3(lapCentres), foldRoom: round3(foldRoom), holeRoom: round3(holeRoom),
  };
  return {
    group,
    /** The maps painted for this strap. Its geometries and cloned materials are freed with the group by index.js. */
    dispose() { for (const t of textures) t.dispose(); },
  };
}
