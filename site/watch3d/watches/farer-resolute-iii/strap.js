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
const GROOVE_W = 0.5;        // the groove the thread lies half sunk in: half its width (its depth is the kind's grooveD)
const LINING_GROOVE = 0.12;  // ...and its depth on the lining
const PRESS_MOST = 0.3;      // the skin's own points are moved in by no more than this
const PIT_R = 0.34, PIT_D = 0.26;        // where the thread goes down into the leather
const CREASE_W = 0.36, CREASE_D = 0.1;   // a pressed line beside the welt: half-width and depth
const STATION = 0.75;        // the pieces are built from stations this far apart along them
const TWIST = 0.48;          // one turn of the thread's twist, along it
const TIP_POWER = 1.7;       // the tip's outline is a superellipse of this power (no picture shows the tip: an estimate)
const FOLD_A = 35 * Math.PI / 180;       // the short piece's top joins the fold round the pivot bar this far before its crown
const FOLD_RAMP = 4.2;       // the top starts to rise towards the fold this far before the pivot bar
const SEAM_PAST = 1.6;       // the row of stitches across the short piece is this far past the sewn keeper
const TAIL_PAST = 1.2;       // ...and the folded end comes back this far beyond that row, thinning to nothing
const SLOT_HALF = 1.2;       // half the width of the slot for the tang...
const SLOT_BACK = 2.0;       // ...which starts this far before the pivot bar
const HOLE_DISH = 0.07, HOLE_RIM = 0.7;   // a hole's rim is pressed in this far, over this width round it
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
const STAMP_D = 0.11;        // how deep the letters are pressed
const STAMP_PX = 56;         // the letters are drawn at this many pixels to the millimetre

// The maps. Each atlas is strips side by side, each XH mm to either side of a piece's centre line: the leather's
// ATLAS_W long, the lining's (finer grained, and seen less) LINING_W.
const ATLAS_W = 4096, LINING_W = 2048, XH = 10.75, LEATHER_ROWS = 768, LINING_ROWS = 512;
const RELIEF = 1.0;          // the normal map's slopes are the height field's times this
// A granolo pebble, from Farer's front picture enlarged: a soft pillow lying across the strap.
const PEBBLE = 0.56, PEBBLE_X = 1.26;    // along the strap, and across it
const PEBBLE_D = 0.1;        // the valley between two pillows is this deep...
const PEBBLE_EDGE = 0.27;    // ...and a pillow falls away to each valley round it from this far in: a dome
const PEBBLE_SOFT = 0.07;    // the whole is softened over this radius: no ridge between two slopes
const PEBBLE_STEP = 0.05;    // ...so it is worked out only this far apart, and spread between
const PEBBLE_PORE = 0.008;   // the skin's own fine grain on the pillows (not softened)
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

/** Smooth noise, 0..1, the same on every load: f(x, y), and f.row(y) for the same along one row, which is faster. */
function makeNoise(seed) {
  const r = rng(seed), n = 64, g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const f = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * n, y1 = ((yi + 1) & 63) * n;
    return (g[y0 + x0] * (1 - u) + g[y0 + x1] * u) * (1 - v) + (g[y1 + x0] * (1 - u) + g[y1 + x1] * u) * v;
  };
  f.row = (y) => {
    const yi = Math.floor(y), fy = y - yi, v = fy * fy * (3 - 2 * fy), y0 = (yi & 63) * n, y1 = ((yi + 1) & 63) * n, line = new Float64Array(n + 1);
    for (let k = 0; k < n; k++) line[k] = g[y0 + k] * (1 - v) + g[y1 + k] * v;
    line[n] = line[0];
    return (x) => { const xi = Math.floor(x), fx = x - xi, u = fx * fx * (3 - 2 * fx), k = xi & 63; return line[k] * (1 - u) + line[k + 1] * u; };
  };
  return f;
}

/**
 * Pebbles: cells cs by cx mm, one point somewhere in each. Returns f(s, x): the distance in mm from (s, x) to the
 * nearest crease between two pebbles, leaving the pebble's own shade (0..1) in f.tint. With `edge`, f.dome is also
 * left: 1 on the pebble's top, falling to 0 at the creases round it over `edge` mm, with no ridge anywhere on it
 * (the product of a rounded ramp from each crease, where the distance to the nearest alone would leave a roof's
 * ridges).
 */
function pebbleField(seed, cs, cx, edge = 0) {
  const N = 128, r = rng(seed), jx = new Float32Array(N * N), jy = new Float32Array(N * N), tint = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { jx[i] = 0.1 + 0.8 * r(); jy[i] = 0.1 + 0.8 * r(); tint[i] = r(); }
  const PX = new Float32Array(9), PY = new Float32Array(9), DD = new Float32Array(9);
  // the points and shades of the nine cells round the last one asked for: the next texel is nearly always in it
  const CU = new Float64Array(9), CV = new Float64Array(9), CT = new Float32Array(9);
  let lastU = NaN, lastV = NaN;
  const field = (s, x) => {
    const u = s / cs, v = x / cx, iu = Math.floor(u), iv = Math.floor(v);
    if (iu !== lastU || iv !== lastV) {
      lastU = iu; lastV = iv;
      for (let dj = -1, q = 0; dj <= 1; dj++) {
        const row = ((iv + dj) & 127) * N;
        for (let di = -1; di <= 1; di++, q++) {
          const k = row + ((iu + di) & 127);
          CU[q] = iu + di + jx[k]; CV[q] = iv + dj + jy[k]; CT[q] = tint[k];
        }
      }
    }
    let d1 = 1e9, at = 0;
    for (let q = 0; q < 9; q++) {
      const px = (CU[q] - u) * cs, py = (CV[q] - v) * cx, d = px * px + py * py;
      PX[q] = px; PY[q] = py; DD[q] = d;
      if (d < d1) { d1 = d; at = q; }
    }
    let e = 1e9, dome = 1;
    for (let q = 0; q < 9; q++) {
      if (q === at) continue;
      const ax = PX[q] - PX[at], ay = PY[q] - PY[at], d = (DD[q] - d1) / (2 * Math.sqrt(ax * ax + ay * ay) + 1e-9);
      if (d < e) e = d;
      if (edge && d < edge) { const w = 1 - d / edge; dome *= 1 - w * w; }
    }
    field.tint = CT[at]; field.dome = dome;
    return e;
  };
  field.tint = 0; field.dome = 1;
  return field;
}

// What a leather is before anything is pressed into it, in two parts, so that only what needs every texel is worked
// out at every texel:
//   step, coarse(s, x, o): what is smooth over `step` mm, worked out on a grid that far apart and spread between:
//     o.h its height (mm, 0 at the face, negative below it), o.m its shade (the colour's multiplier), o.k how far
//     towards the deep colour it is. paintStrip softens o.h (P.soft) and darkens its valleys (P.valley).
//   fineRow(x) -> fine(s, o): what is fine, at every texel of the row at x: o.f is added to the height, o.t
//     multiplies the shade, o.d is added to o.k (each left alone where the leather has none: 0, 1, 0).
//   fill: the shade to give texels no part of the strap shows (the mean, so nothing paler bleeds in from them).

/** Granolo: soft pillows lying across the strap with narrow valleys between them, as Farer's close-ups show. */
function granoloBase(seed) {
  const cells = pebbleField(seed, PEBBLE, PEBBLE_X, PEBBLE_EDGE), grain = makeNoise(seed + 1), cloud = makeNoise(seed + 2);
  const warpA = makeNoise(seed + 3), warpB = makeNoise(seed + 4), fineA = makeNoise(seed + 5), fineB = makeNoise(seed + 6);
  return {
    step: PEBBLE_STEP, fill: 0.95,
    coarse: (s, x, o) => {
      // the valleys wander, so no pillow has a straight side
      const ws = s + 0.21 * (warpA(s * 1.57, x) - 0.5) + 0.1 * (fineA(s * 4.1, x * 4.1) - 0.5);
      const wx = x + 0.32 * (warpB(s * 1.57, x) - 0.5) + 0.1 * (fineB(s * 4.1, x * 4.1) - 0.5);
      cells(ws, wx);
      // A dome that rolls off into the valleys round it (paintStrip softens it, and darkens the valleys by their
      // depth). The valleys are not all as deep: here one is a dark cleft, there it nearly closes.
      const depth = 0.5 + 0.5 * smooth(1.7 * cloud(s * 1.3 + 9, x * 0.9) - 0.3);
      o.h = -PEBBLE_D * depth * (1 - cells.dome);
      o.m = 0.9 + 0.1 * (0.5 * cells.tint + 0.5 * cloud(s * 0.14, x * 0.14));
      o.k = 0;
    },
    // the skin's own fine grain on the pillows
    fineRow: (x) => {
      const a = grain.row(x * 7.3), b = grain.row(x * 17.1);
      return (s, o) => { o.f = -PEBBLE_PORE * (0.6 * a(s * 7.3) + 0.4 * b(s * 17.1)); };
    },
  };
}

/**
 * The nap's fibres, as one square that repeats: short strokes lying every way, a few more of them along the strap
 * than across it, some paler and some darker than the leather. NAP_TILE texels of NAP_PX mm each way (the leather
 * maps' own texel across the strap, so a row of it is a row of theirs); -1..1 about a mean of 0.
 */
const NAP_TILE = 512, NAP_PX = 2 * XH / LEATHER_ROWS;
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

/**
 * Suede: no cells and no cracks, only a nap. Its colour is the leather's own, a little paler or darker in broad soft
 * patches a few millimetres across where the nap lies one way or the other (longer along the strap than across
 * it), and finer still in its fibres. Nothing has an outline and nothing is darker than about nine tenths of the
 * colour. Only the fibres stand in relief, and barely: the surface is matt and soft.
 */
const NAP_BASE = 0.898;      // the shade at the middle of its range: the palest fibre on the palest patch is just 1
const NAP_PATCH = 0.06, NAP_FIBRE = 0.05;   // how far the patches, and the fibres, move the shade either way
const NAP_RELIEF = 0.012;    // how far a fibre stands above or lies below the face, mm
function suedeBase(seed) {
  const lay = makeNoise(seed + 1), lie = makeNoise(seed + 2), fibres = napFibres(), N = NAP_TILE, shift = rng(seed + 3);
  const offS = N * shift(), offX = Math.floor(N * shift());
  return {
    step: 0.25, fill: NAP_BASE,
    coarse: (s, x, o) => {
      const p = 0.6 * (lay(s / 7 + 3.1, x / 4.5 + 1.7) - 0.5) + 0.4 * (lie(s / 3.3, x / 2.4) - 0.5);
      o.h = 0; o.k = 0;
      o.m = NAP_BASE * (1 + NAP_PATCH * clamp(p / 0.22, -1, 1));
    },
    fineRow: (x) => {
      const row = (((Math.round((x + XH) / NAP_PX - 0.5) + offX) % N) + N) % N * N;
      return (s, o) => {
        const u = s / NAP_PX + offS, iu = Math.floor(u), w = u - iu, k = ((iu % N) + N) % N;
        const f = fibres[row + k] * (1 - w) + fibres[row + (k + 1) % N] * w;
        o.f = NAP_RELIEF * f; o.t = 1 + NAP_FIBRE * f;
      };
    },
  };
}

/** The lining: a tan calf with a fine grain. `from` is where it starts on its piece: its cut edge is paler. */
function liningBase(seed, from) {
  const cells = pebbleField(seed, 0.3, 0.27), cloud = makeNoise(seed + 1), fine = makeNoise(seed + 2);
  return {
    step: 0, fill: 0.95,
    fineRow: (x) => {
      const grain = fine.row(x * 14), shade = cloud.row(x * 0.2);
      return (s, o) => {
        const e = cells(s, x), q = e / 0.05, c = 1 / (1 + q * q);
        o.f = -0.016 * c - 0.004 * grain(s * 14);
        o.t = s < from ? 1 : 0.92 + 0.06 * shade(s * 0.2) + 0.02 * cells.tint;
        o.d = 0.1 * c * c;
      };
    },
  };
}

/** Distance from (s, x) to the segment a-b. */
function segDist(s, x, a, b) {
  const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux;
  const t = l2 > 0 ? clamp(((s - a[0]) * us + (x - a[1]) * ux) / l2, 0, 1) : 0;
  const ds = s - a[0] - us * t, dx = x - a[1] - ux * t;
  return Math.sqrt(ds * ds + dx * dx);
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

/**
 * Paint one strip of an atlas, from strip.s0 to strip.s1 along its piece.
 * marks: { grooves, creases: [polylines of [s, x]], pits: [[s, x]], holes: [s], cuts: [{ a, b, r }], stamps }.
 * out: { colour, normal, shadow? } for the whole atlas; shadow is how open each point is to the light around it.
 * P: { base, deep: the deep colour over the lit one, pressDark, flatten, flattenWide?, soft?, valley?, xMost?, sFrom? }.
 *    soft: the radius (mm) the base's height is softened over; valley: { dark, from, over }, the deep colour by
 *    depth; xMost, sFrom: no part of the strap shows a texel further from the centre line, or before, than these.
 * Leaves in strip.G what is pressed into the leather (mm, positive down) for the skin to be moved by.
 */
function paintStrip(strip, marks, out, P, toSRGB) {
  const W = strip.W, RH = strip.rows, { mmU, mmV, s0, s1 } = strip, n = W * RH;
  const H = new Float32Array(n), G = new Float32Array(n), tone = new Float32Array(n), dark = new Float32Array(n);
  const base = P.base, fill = base.fill;
  // the rows and columns that show
  const pyA = clamp(Math.floor((XH - (P.xMost || XH)) / mmV), 0, RH), pyB = RH - pyA;
  const pxA = clamp(Math.floor(((P.sFrom === undefined ? s0 : P.sFrom) - s0) / mmU), 0, W);

  // What is pressed in: the stitching's groove, the lines beside the welt, the pits at each stitch's ends, the dish
  // round each hole and the stamped letters. G is the deepest of them.
  const box = (a, b, half) => {
    if (Math.max(a[0], b[0]) + half < s0 || Math.min(a[0], b[0]) - half > s1) return null;
    return [clamp(Math.floor((Math.min(a[0], b[0]) - half - s0) / mmU), 0, W - 1), clamp(Math.ceil((Math.max(a[0], b[0]) + half - s0) / mmU), 0, W - 1),
      clamp(Math.floor((Math.min(a[1], b[1]) - half + XH) / mmV), 0, RH - 1), clamp(Math.ceil((Math.max(a[1], b[1]) + half + XH) / mmV), 0, RH - 1)];
  };
  const press = (a, b, half, depth, flat = 0) => {
    const q = box(a, b, half);
    if (!q) return;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, a, b);
        const g = depth * (1 - smooth((d - flat) / (half - flat)));
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  };
  for (const line of marks.grooves || []) for (let k = 1; k < line.length; k++) press(line[k - 1], line[k], GROOVE_W, P.grooveD);
  for (const line of marks.creases || []) for (let k = 1; k < line.length; k++) press(line[k - 1], line[k], CREASE_W, CREASE_D);
  for (const p of marks.pits || []) press(p, p, PIT_R, PIT_D);
  for (const s of marks.holes || []) press([s, 0], [s, 0], STRAP.holeR + HOLE_RIM, HOLE_DISH, STRAP.holeR);
  for (const st of marks.stamps || []) {
    const m = st.mask, hs = m.w / (2 * m.k), hx = m.h / (2 * m.k), q = box([st.sc - hs, st.xc - hx], [st.sc + hs, st.xc + hx], 0);
    if (!q) continue;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const r = st.read * (s0 + (px + 0.5) * mmU - st.sc), up = st.up * (-XH + (py + 0.5) * mmV - st.xc);
        const fx = m.w / 2 + r * m.k - 0.5, fy = m.h / 2 - up * m.k - 0.5, ix = Math.floor(fx), iy = Math.floor(fy);
        if (ix < 0 || iy < 0 || ix >= m.w - 1 || iy >= m.h - 1) continue;
        const u = fx - ix, v = fy - iy, k = iy * m.w + ix;
        const g = STAMP_D * smooth(((m.a[k] * (1 - u) + m.a[k + 1] * u) * (1 - v) + (m.a[k + m.w] * (1 - u) + m.a[k + m.w + 1] * u) * v) * 1.15);
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  }

  // The grid for what is smooth: every cu-th texel along and every cv-th across, the texels between taking theirs
  // from the four round them.
  const pitch = base.step || 0.1, cu = Math.max(1, Math.round(pitch / mmU)), cv = Math.max(1, Math.round(pitch / mmV));
  const Wc = Math.ceil((W - 1) / cu) + 2, Rc = Math.ceil((RH - 1) / cv) + 2, nc = Wc * Rc;
  let Hc = null, Mc = null, Kc = null, wide = null;
  if (base.step) {
    Hc = new Float32Array(nc); Mc = new Float32Array(nc).fill(fill); Kc = new Float32Array(nc);
    const o = { h: 0, m: 1, k: 0 }, iA = Math.max(0, Math.floor(pyA / cv) - 1), iB = Math.min(Rc, Math.ceil(pyB / cv) + 2);
    for (let i = iA; i < iB; i++) {
      const x = -XH + (i * cv + 0.5) * mmV;
      for (let j = 0, q = i * Wc; j < Wc; j++, q++) { base.coarse(s0 + (j * cu + 0.5) * mmU, x, o); Hc[q] = o.h; Mc[q] = o.m; Kc[q] = o.k; }
    }
    if (P.soft) {
      // As soft as two passes of a box P.soft each way were on the full map (whole texels there, so each strip has
      // its own figure), less what spreading the grid between its points already softens.
      const sd = (mm, c) => { const r = Math.round(P.soft / mm), full = ((2 * r + 1) ** 2 - 1) / 6 - c * c / 6; return Math.sqrt(Math.max(0, full)) / c; };
      gaussBlur(Hc, Wc, Rc, sd(mmU, cu), sd(mmV, cv));
    }
  }
  // the grain dies away towards what is pressed (flattenWide), over a width much greater than the grid's pitch
  if (P.flattenWide) {
    wide = new Float32Array(nc);
    for (let i = 0; i < Rc; i++) { const row = Math.min(RH - 1, i * cv) * W; for (let j = 0; j < Wc; j++) wide[i * Wc + j] = G[row + Math.min(W - 1, j * cu)]; }
    boxBlur(wide, Wc, Rc, Math.round(0.3 / (cu * mmU)), Math.round(0.3 / (cv * mmV)));
  }

  // Every texel that shows: the smooth part from the grid, the fine part on top, less what is pressed in. Pressed
  // leather loses its grain.
  const jx = new Int32Array(W), wx = new Float32Array(W);
  for (let px = 0; px < W; px++) { jx[px] = Math.floor(px / cu); wx[px] = px / cu - jx[px]; }
  const rowH = new Float32Array(Wc), rowM = new Float32Array(Wc), rowK = new Float32Array(Wc), rowW = new Float32Array(Wc);
  const o = { f: 0, t: 1, d: 0 }, valley = P.valley, flatten = P.flatten, flattenWide = P.flattenWide || 0;
  tone.fill(fill);
  for (let py = pyA; py < pyB; py++) {
    const x = -XH + (py + 0.5) * mmV, i0 = Math.floor(py / cv), wy = py / cv - i0, a = i0 * Wc, b = a + Wc;
    if (Hc) for (let j = 0; j < Wc; j++) { rowH[j] = Hc[a + j] * (1 - wy) + Hc[b + j] * wy; rowM[j] = Mc[a + j] * (1 - wy) + Mc[b + j] * wy; rowK[j] = Kc[a + j] * (1 - wy) + Kc[b + j] * wy; }
    if (wide) for (let j = 0; j < Wc; j++) rowW[j] = wide[a + j] * (1 - wy) + wide[b + j] * wy;
    const fine = base.fineRow ? base.fineRow(x) : null;
    for (let px = pxA, i = py * W + pxA; px < W; px++, i++) {
      const j = jx[px], w = wx[px];
      let h = 0, m = 1, k = 0;
      if (Hc) { h = rowH[j] * (1 - w) + rowH[j + 1] * w; m = rowM[j] * (1 - w) + rowM[j + 1] * w; k = rowK[j] * (1 - w) + rowK[j + 1] * w; }
      if (valley) k = Math.max(k, valley.dark * smooth((-h - valley.from) / valley.over));
      if (fine) { fine(s0 + (px + 0.5) * mmU, o); h += o.f; m *= o.t; k += o.d; }
      const g = G[i], keep = 1 - flatten * Math.min(1, (g + (wide ? flattenWide * (rowW[j] * (1 - w) + rowW[j + 1] * w) : 0)) / 0.08);
      H[i] = h * keep - g; tone[i] = m; dark[i] = valley ? k * keep : k;
    }
  }
  // Right at a hole's rim the leather is pressed level, so the hole's wall meets it all the way round.
  for (const s of marks.holes || []) {
    const reach = STRAP.holeR + 0.5;
    if (s + reach < s0 || s - reach > s1) continue;
    for (let py = Math.floor((XH - reach) / mmV); py <= Math.ceil((XH + reach) / mmV); py++) {
      for (let px = clamp(Math.floor((s - reach - s0) / mmU), 0, W - 1); px <= clamp(Math.ceil((s + reach - s0) / mmU), 0, W - 1); px++) {
        const ds = s0 + (px + 0.5) * mmU - s, dx = -XH + (py + 0.5) * mmV, d = Math.sqrt(ds * ds + dx * dx), w = 1 - smooth((d - STRAP.holeR - 0.15) / 0.35);
        H[py * W + px] += (-HOLE_DISH - H[py * W + px]) * w;
      }
    }
  }

  const { colour, normal, shadow } = out, deep = P.deep, d0 = deep[0], d1 = deep[1], d2 = deep[2];
  const row0 = strip.index * RH, gU = RELIEF * strip.kU / (2 * mmU), gV = RELIEF * strip.kV / (2 * mmV);
  const flat = toSRGB[Math.round(1023 * fill)];
  for (let py = 0; py < RH; py++) {
    if (py < pyA || py >= pyB) {
      // nothing shows here: the leather's mean colour, level
      for (let px = 0, q = (row0 + py) * W * 4; px < W; px++, q += 4) { colour[q] = colour[q + 1] = colour[q + 2] = flat; colour[q + 3] = 255; normal[q] = normal[q + 1] = 127; normal[q + 2] = normal[q + 3] = 255; }
      if (shadow) shadow.fill(255, (row0 + py) * W, (row0 + py + 1) * W);
      continue;
    }
    const up = Math.min(RH - 1, py + 1) * W, down = Math.max(0, py - 1) * W;
    for (let px = 0; px < W; px++) {
      const i = py * W + px, q = ((row0 + py) * W + px) * 4;
      const du = (H[py * W + Math.min(W - 1, px + 1)] - H[py * W + Math.max(0, px - 1)]) * gU;
      const dv = (H[up + px] - H[down + px]) * gV;
      const l = 127.5 / Math.sqrt(du * du + dv * dv + 1);
      normal[q] = 127.5 - du * l; normal[q + 1] = 127.5 - dv * l; normal[q + 2] = 127.5 + l; normal[q + 3] = 255;
      // the leather's own colour on its face, the deep colour down in a crease, a groove or a pit
      const pressed = Math.min(1, 3 * G[i]), k = Math.min(1, dark[i] + P.pressDark * pressed), m = 1023 * Math.min(1, tone[i]);
      if (k === 0) colour[q] = colour[q + 1] = colour[q + 2] = toSRGB[Math.round(m)];   // most of the leather: none of the deep colour
      else { colour[q] = toSRGB[Math.round(m * (1 - k + k * d0))]; colour[q + 1] = toSRGB[Math.round(m * (1 - k + k * d1))]; colour[q + 2] = toSRGB[Math.round(m * (1 - k + k * d2))]; }
      colour[q + 3] = 255;
      if (shadow) shadow[(row0 + py) * W + px] = 255 * (1 - Math.min(0.8, 0.35 * dark[i] + 0.8 * pressed));
    }
  }
  // What is cut right through (the holes, the slots for the quick-release knobs): nothing is drawn there.
  const cuts = [...(marks.cuts || []), ...(marks.holes || []).map(s => ({ a: [s, 0], b: [s, 0], r: STRAP.holeR }))];
  for (const cut of cuts) {
    const q = box(cut.a, cut.b, cut.r + 0.2);
    if (!q) continue;
    for (let py = q[2]; py <= q[3]; py++) {
      for (let px = q[0]; px <= q[1]; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, cut.a, cut.b);
        const at = ((row0 + py) * W + px) * 4 + 3;
        colour[at] = Math.min(colour[at], 255 * clamp(0.5 + (d - cut.r) / 0.08, 0, 1));
      }
    }
  }
  strip.G = G;
}

/** Soften a field a (w by h) in place by a bell sx texels wide along and sy across (standard deviations). */
function gaussBlur(a, w, h, sx, sy) {
  const bell = (sd) => {
    const r = Math.max(1, Math.ceil(3 * sd)), k = new Float32Array(2 * r + 1);
    let t = 0;
    for (let q = -r; q <= r; q++) t += k[q + r] = sd > 0.05 ? Math.exp(-q * q / (2 * sd * sd)) : q ? 0 : 1;
    for (let q = 0; q < k.length; q++) k[q] /= t;
    return k;
  };
  // The sums are kept a whole row at a time and four taps are taken together, so that memory is walked in order.
  const kx = bell(sx), ky = bell(sy), nx = kx.length, ny = ky.length, rx = (nx - 1) / 2, ry = (ny - 1) / 2;
  const b = new Float32Array(a.length), t = new Float64Array(w), wide = w + 2 * rx, row = new Float32Array(wide);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let i = 0; i < wide; i++) row[i] = a[o + clamp(i - rx, 0, w - 1)];
    t.fill(0);
    let q = 0;
    for (; q + 3 < nx; q += 4) {
      const k0 = kx[q], k1 = kx[q + 1], k2 = kx[q + 2], k3 = kx[q + 3];
      for (let x = 0, i = q; x < w; x++, i++) t[x] = t[x] + k0 * row[i] + k1 * row[i + 1] + k2 * row[i + 2] + k3 * row[i + 3];
    }
    for (; q < nx; q++) { const k0 = kx[q]; for (let x = 0, i = q; x < w; x++, i++) t[x] += k0 * row[i]; }
    b.set(t, o);
  }
  const line = (y) => clamp(y, 0, h - 1) * w;
  for (let y = 0; y < h; y++) {
    t.fill(0);
    let q = 0;
    for (; q + 3 < ny; q += 4) {
      const k0 = ky[q], k1 = ky[q + 1], k2 = ky[q + 2], k3 = ky[q + 3];
      const i0 = line(y - ry + q), i1 = line(y - ry + q + 1), i2 = line(y - ry + q + 2), i3 = line(y - ry + q + 3);
      for (let x = 0; x < w; x++) t[x] = t[x] + k0 * b[i0 + x] + k1 * b[i1 + x] + k2 * b[i2 + x] + k3 * b[i3 + x];
    }
    for (; q < ny; q++) { const k0 = ky[q], i0 = line(y - ry + q); for (let x = 0; x < w; x++) t[x] += k0 * b[i0 + x]; }
    a.set(t, y * w);
  }
}

/** Soften a field a (w by h) in place: the mean over rx to either side, then over ry up and down. The columns are summed side by side, a row at a time: walked one by one, each step is a new line of memory. */
function boxBlur(a, w, h, rx, ry) {
  const b = new Float32Array(a.length), kx = 1 / (2 * rx + 1), ky = 1 / (2 * ry + 1), sum = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let t = 0;
    for (let q = -rx; q <= rx; q++) t += a[o + clamp(q, 0, w - 1)];
    for (let x = 0; x < w; x++) { b[o + x] = t * kx; t += a[o + Math.min(w - 1, x + rx + 1)] - a[o + Math.max(0, x - rx)]; }
  }
  for (let q = -ry; q <= ry; q++) {
    const o = clamp(q, 0, h - 1) * w;
    for (let x = 0; x < w; x++) sum[x] += b[o + x];
  }
  for (let y = 0; y < h; y++) {
    const o = y * w, next = Math.min(h - 1, y + ry + 1) * w, past = Math.max(0, y - ry) * w;
    for (let x = 0; x < w; x++) {
      const t = sum[x];
      a[o + x] = t * ky;
      sum[x] = t + (b[next + x] - b[past + x]);
    }
  }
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
    longLining: { grooves: [...lines.long, ...crossGrooves(long)], pits: pits(stitches.long), holes: S.holes, stamps: [stampAt(STAMPS.long)] },
    shortLining: { grooves: [...lines.short, ...crossGrooves(short)], pits: pits(stitches.short), holes: [], stamps: [stampAt(STAMPS.short)] },
  };
  const toSRGB = new Uint8Array(1024);
  for (let i = 0; i < 1024; i++) { const v = i / 1023; toSRGB[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }
  const ratio = (deep, lit) => { const a = new THREE.Color(deep), b = new THREE.Color(lit); return [a.r / b.r, a.g / b.g, a.b / b.b]; };
  const leatherBase = suede ? suedeBase : granoloBase;
  const leatherP = (seed) => ({ base: leatherBase(seed), deep: ratio(L.deep, L.leather), pressDark: K.pressDark, flatten: K.flatten, flattenWide: K.flattenWide, grooveD: K.grooveD, soft: suede ? 0 : PEBBLE_SOFT, valley: suede ? null : VALLEY });
  const liningP = (seed) => ({ base: liningBase(seed, LF), deep: ratio(COL.liningDeep, COL.lining), pressDark: 0.5, flatten: 0.9, grooveD: LINING_GROOVE, sFrom: LF - 0.6 });
  const leatherRows = LEATHER_ROWS * 4, liningRows = LINING_ROWS * 3;
  const started = performance.now();
  // the maps, and what the skin is moved by: drawn on the first visit, read back after that
  const top = Object.values(strips), [lc, ln, ls, ic, inn, ...pressed] = await kept('farer-resolute-iii', 'strap', LEATHERS[look] ? look : 'petrol', async () => {
    const leatherOut = { colour: new Uint8Array(ATLAS_W * leatherRows * 4), normal: new Uint8Array(ATLAS_W * leatherRows * 4), shadow: new Uint8Array(ATLAS_W * leatherRows) };
    const liningOut = { colour: new Uint8Array(LINING_W * liningRows * 4), normal: new Uint8Array(LINING_W * liningRows * 4), shadow: null };
    const pL = leatherP(11), pS = leatherP(23), pK = { ...leatherP(37), xMost: STRAP.keeperWidth / 2 + 0.6 }, qL = liningP(51), qS = liningP(67);
    const jobs = [
      [strips.longA, marks.long, leatherOut, pL], [strips.longB, marks.long, leatherOut, pL], [strips.short, marks.short, leatherOut, pS], [strips.keeper, marks.keeper, leatherOut, pK],
      [linings.longA, marks.longLining, liningOut, qL], [linings.longB, marks.longLining, liningOut, qL], [linings.short, marks.shortLining, liningOut, qS],
    ];
    for (const [st, mk, out, P] of jobs) {
      paintStrip(st, mk, out, P, toSRGB);
      await new Promise(resolve => setTimeout(resolve, 0));   // let the page breathe between strips
    }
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
