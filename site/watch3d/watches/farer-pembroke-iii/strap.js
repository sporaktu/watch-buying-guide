// The strap, in its two looks: the navy sailcloth the watch ships on and the tan St. Venere leather. Both pieces, the
// two keepers and the quick-release spring bars at the lugs. Where the strap runs, how wide and thick it is, and where
// the buckle, the holes and the keepers sit are band.js's (solveStrap); the pin buckle itself is buckle.js's, built
// from the same numbers. The structure is the Portugieser's strap (../portugieser-chrono/strap.js), re-cut.
//
// A piece is described by "pairs": stations along its length, each with a point on its outer face (T) and the point
// under it on its wrist side (B), both at the height of the margin where the stitching runs. The padding and the
// rolled edge are added across the width on top of T. The surfaces hung on the pairs:
//   top      the cloth or leather: round the spring bar, along the top, and on the short piece round the buckle's
//            pivot bar and back along the wrist side
//   edge     the sealed edge: a rounded corner, the wall and a rounded corner, down each side
//   lining   on the wrist side. The leather strap's is as wide as the strap; the sailcloth's is a layer of its own,
//            narrower by liningIn a side and standing liningStep proud of the cloth's underside
//   walls    the cut faces of the tang's slot and of the holes
// The cloth's weave (or the leather's grain) is painted per piece in millimetres along and across it, as one atlas of
// colour and a half-size one of normals and shading; only what is pressed into the surface (the stitching's groove,
// the holes' rims) also moves the top's own points.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { D, flankR, lugTop, lugUnder } from './dims.js';
import { STRAPS, solveStrap } from './band.js';
import { STRAP_COL } from './finish.js';
import { kept } from '../../kit/kept.js';

// NOT IN DIMS: everything in LOOKS and the constants under it is this file's own estimate, mm. [R] = read on the
// maker's front renders (25.6 px to the mm), [P] = on the press pictures, the rest [E].
const LOOKS = {
  sailcloth: {
    marginThick: 2.3, marginGain: 0.45,   // thickness at the stitched margin: this at the buckle end, plus this share of the padding's swell
    margin: 2.8, shoulder: 2.6,           // the margin's width from the edge, and the padding's shoulder beyond it
    roll: 0.22,                           // the edge outside the stitching stands up as a soft roll [R]
    stitchIn: 2.4,                        // [R] the stitching's distance from the edge (1.4 from the lining's edge [P])
    stitchFrom: 5.8,                      // [R] the rows start this far from the spring bar
    stitchLen: 1.9, stitchGap: 0.6, stitchW: 0.24, stitchH: 0.17, stitchSlant: 0.1,
    grooveW: 0.5, grooveD: 0.14, pitR: 0.34, pitD: 0.22,
    edgeWrap: 0,                          // no stitch over the edge
    liningIn: 1.0, liningStep: 0.45,      // [P] the lining is 1 mm narrower a side, a layer of its own
    liningSlope: 15, burnish: 0,
    holePatch: 2.7,                       // half-width of the smooth patch the holes are punched in [P: Series II strap]
    // the look's materials as drawn under the studio's lamps, against the maker's render [R]: the cloth's sheen, the
    // surface's mirror-like share (gloss, 1 = a plain dielectric), the yarns' crowns and the dark between them (times
    // STRAP_COL's top and deep), how far the map shades the hollows, the thread's and the lining's tone
    sheen: 0.16, gloss: 0.25, crownTone: [2.0, 1.7, 1.45], deepTone: 0.08, shade: 0.92, threadTone: 0.6, liningTone: 1, liningRelief: 0.2,
  },
  tan: {
    marginThick: 2.05, marginGain: 0.6,
    margin: 2.9, shoulder: 3.2,
    roll: 0.16,                           // [R] the leather is turned over a rounded edge
    stitchIn: 2.3,                        // [R]
    stitchFrom: 4.4,                      // [R]
    stitchLen: 2.7, stitchGap: 0.3, stitchW: 0.34, stitchH: 0.24, stitchSlant: 0.24,   // [R] a thick twisted thread, each stitch lying a little askew
    grooveW: 0.6, grooveD: 0.16, pitR: 0.46, pitD: 0.24,
    edgeWrap: 2,                          // [R] the rows start with two turns of thread over the edge
    liningIn: 0, liningStep: 0,
    liningSlope: 6, burnish: 0.3,         // the leather darkens towards its burnished edge
    holePatch: 0,
    sheen: 0, gloss: 0.45, crownTone: [0.82, 0.8, 0.68], deepTone: 0.5, shade: 0.5, threadTone: [0.3, 0.2, 0.1], liningTone: 0.9, liningRelief: 0.25,
  },
};
const EDGE_R = 0.3;          // rounding of the sealed edge
const PAD_IN = 6;            // the padding grows from nothing at the spring bar over this length
const TIP_POWER = 1.7;       // the tip's outline is a superellipse of this power: a little more pointed than a half-circle
const FOLD_A = 35 * Math.PI / 180;       // the short piece's top joins the fold round the pivot bar this far before its crown
const FOLD_RAMP = 4.2;       // the top starts to rise towards the fold this far before the pivot bar
const TAIL = 5.4;            // the folded end comes back this far on the wrist side, thinning to nothing
const SLOT_HALF = 1.2;       // half the width of the slot for the tang...
const SLOT_BACK = 2.0;       // ...which starts this far before the pivot bar
const SEAM_DIP = 0.12;       // the row sewn across the short piece pulls its top down this far
const HOLE_DISH = 0.07, HOLE_RIM = 0.7;   // a hole's rim is pressed in this far, over this width round it
const PATCH_D = 0.04, PATCH_STITCH = 0.6; // the holes' patch lies this far below the cloth; its stitching this far inside its edge
const LIN0 = 1.2, LIN_RAMP = 1.6;         // the sailcloth's lining starts this far from the bar and comes up over this length
const KEEPER_AIR = 0.15;     // room between a keeper and the strap it holds
const KEEPER_EDGE = 0.3;     // rounding of a keeper's edges
const BAR_INTO_LUG = 0.6;    // a spring bar's pivot reaches this far into each lug
const QR_X = 7.4;            // the quick-release lever: this far from the centre line, towards one lug [P]...
const QR_TURN = 0.25;        // ...on the strap's end, this far (radians) round from its wrist side towards the case...
const QR_R = 0.36, QR_PROUD = 0.55;       // ...a knob this thick, standing this far out of its slot
const STEP = 0.45;           // distance between stations along a piece

// The maps. One atlas of three strips, each XH mm to either side of the centre line; colour at full size, the normal
// and shading maps at half (4096 and 2048 are the house limits).
const ATLAS_W = 4096, STRIP_H = 1024, XH = 10.75;
const RELIEF = 1.25;         // the normal map's slopes are the height field's times this
const LINING_TILE = 20;      // mm to one repeat of the lining's grain
const GRAIN = 0.26, GRAIN_N = 60;          // the leather's grain: cells about this many mm across [R], in a tile of this many
// The sailcloth [R]: fat yarns lying in bands that fall to the right at WEAVE_A as the 12 o'clock piece is seen from
// the front; each shows as floats WEAVE_L long, and each band is shifted against the last, so the floats' ends line up
// as the ribs seen from a distance.
const WEAVE_A = -28 * Math.PI / 180, WEAVE_W = 0.48, WEAVE_L = 1.25, WEAVE_SHIFT = 0.42, WEAVE_H = 0.2;

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// true where a value is so close to a whole number that the last bit of the arithmetic could tip the byte it becomes
const near = (v) => (v + 1e-9 | 0) !== (v - 1e-9 | 0);

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/**
 * gridGeo with the true normals given: nrm(i, j, out) is the unit normal at a grid point. The triangles are wound to
 * face the way those normals point.
 */
function surface(ni, nj, pos, uv, nrm, { closedI = false } = {}) {
  const g = gridGeo(ni, nj, pos, uv, { closedI });
  const N = g.attributes.normal, rows = closedI ? ni + 1 : ni, t = [0, 0, 0];
  let agree = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < nj; j++) {
      const k = i * nj + j;
      nrm(closedI ? i % ni : i, j, t);
      agree += N.getX(k) * t[0] + N.getY(k) * t[1] + N.getZ(k) * t[2];
      N.setXYZ(k, t[0], t[1], t[2]);
    }
  }
  if (agree < 0) { const ix = g.index.array; for (let q = 0; q < ix.length; q += 3) { const s = ix[q + 1]; ix[q + 1] = ix[q + 2]; ix[q + 2] = s; } }
  return g;
}

/** Smooth noise, 0..1, the same on every load; it repeats every 64. */
function makeNoise(seed) {
  const r = rng(seed), n = 64, g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * n, y1 = ((yi + 1) & 63) * n;
    return (g[y0 + x0] * (1 - u) + g[y0 + x1] * u) * (1 - v) + (g[y1 + x0] * (1 - u) + g[y1 + x1] * u) * v;
  };
}

const hash = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/**
 * The sailcloth at (s, x) of a piece: leaves in out the height h (mm, 0 on a yarn's crown, negative below), the shade
 * m (0..1) and how far down between the yarns the point is, k (0..1). `turned` is the 6 o'clock piece, which is the
 * same cloth turned half a turn.
 */
function weave(turned) {
  const ca = Math.cos(WEAVE_A), sa = Math.sin(WEAVE_A), sx = turned ? -1 : 1, TWO_PI = 2 * Math.PI;
  return (s, x, out) => {
    const X = sx * x, p = (X * ca + s * sa) / WEAVE_L, q = (-X * sa + s * ca) / WEAVE_W;
    const jb = Math.floor(q), qf = q - jb - 0.5, pp = p + jb * WEAVE_SHIFT, ib = Math.floor(pp), pf = pp - ib - 0.5;
    const tone = hash(ib, jb), t = pf + 0.5, tail = smooth((t - 0.5) / 0.5);
    // A float is a plump length of yarn. Its head (the end towards the upper left on the 12 o'clock piece) comes up
    // steeply from under the float before it; its tail sinks and narrows as it goes under the next one's head.
    const e = t < 0.2 ? Math.sqrt(1 - (1 - t / 0.2) ** 2) : 1 - 0.8 * tail;
    const b2 = Math.abs(2 * qf) / (0.9 - 0.22 * tail), c = Math.sqrt(Math.max(0, 1 - b2 * b2));
    let h = c * e;
    // its fibres, lying a little across it: coarse ones in the height, finer ones in the shade
    const fibre = Math.sin(TWO_PI * (qf * 3 + pf * 0.5 + tone)), fine = Math.sin(TWO_PI * (qf * 6.5 + pf * 0.9 + 7 * tone));
    h *= 1 + 0.07 * fibre;
    out.h = (h - 1) * WEAVE_H;
    out.m = 0.76 + 0.14 * tone + (0.05 * fibre + 0.14 * fine) * h;
    out.k = 1 - smooth(h / 0.7);
  };
}

/**
 * The leather's grain as a tile that repeats every GRAIN_N * GRAIN mm both ways: small uneven cells with fine creases
 * between them. Returns { size, crease, tone }: per point, how far into a crease it is (0..1) and its cell's own tone.
 */
function grainTile(seed) {
  const size = 1024, N = GRAIN_N, crease = new Float32Array(size * size), tone = new Float32Array(size * size);
  const px = new Float32Array(N * N), py = new Float32Array(N * N), r = rng(seed);
  for (let k = 0; k < N * N; k++) { px[k] = 0.2 + 0.6 * r(); py[k] = 0.2 + 0.6 * r(); }   // no two points close enough to pinch a cell shut
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * N / size, v = (y + 0.5) * N / size, ci = Math.floor(u), cj = Math.floor(v);
      let d1 = 9, d2 = 9, who = 0;
      for (let b = -1; b <= 1; b++) {
        for (let a = -1; a <= 1; a++) {
          const k = ((cj + b + N) % N) * N + (ci + a + N) % N, d = Math.hypot(ci + a + px[k] - u, cj + b + py[k] - v);
          if (d < d1) { d2 = d1; d1 = d; who = k; } else if (d < d2) d2 = d;
        }
      }
      crease[y * size + x] = 1 - smooth((d2 - d1) / 0.3);
      tone[y * size + x] = (px[who] - 0.2) / 0.6;
    }
  }
  return { size, crease, tone };
}

/** The leather at (s, x): a fine grain of small cells and creases, a few wrinkles, and the pull-up's light and dark. */
function hide(seed) {
  const fine = makeNoise(seed), finer = makeNoise(seed + 1), vein = makeNoise(seed + 2), cloud = makeNoise(seed + 3), mid = makeNoise(seed + 4), warp = makeNoise(seed + 5);
  const tile = grainTile(seed + 6), per = tile.size / (GRAIN_N * GRAIN), mask = tile.size - 1;
  return (s, x, out) => {
    const n = 0.6 * fine(s * 4.3, x * 4.3) + 0.4 * finer(s * 8.9, x * 8.9);
    // the cells are pulled about, so they do not sit in rows
    const w = warp(s * 0.4, x * 0.4), pa = 34 * (mid(s * 1.2 + 7, x * 1.2) - 0.5), pb = 34 * (cloud(s * 1.2, x * 1.2 + 3) - 0.5);
    const q = (Math.floor(x * per + pa) & mask) * tile.size + (Math.floor(s * per + pb) & mask);
    // the grain is stronger in some places than in others
    const g = tile.crease[q] * (0.35 + 0.65 * smooth((mid(s * 0.33 + 4, x * 0.33) - 0.25) / 0.4));
    const v = Math.abs(vein(s * 0.8 + 2.5 * w, x * 0.8 - 2.5 * w) - 0.5);
    const crease = (1 / (1 + (v / 0.011) ** 2)) * smooth((mid(s * 0.55 + 9, x * 0.55) - 0.56) / 0.14);
    out.h = -0.02 * g - 0.014 * crease - 0.014 * (1 - n);
    out.m = (0.6 + 0.4 * (0.3 * cloud(s * 0.1, x * 0.1) + 0.3 * mid(s * 0.47, x * 0.47) + 0.2 * mid(s * 1.6 + 5, x * 1.6 + 3) + 0.2 * n)) * (0.9 + 0.1 * tile.tone[q]);
    out.k = Math.min(1, 0.26 * g + 0.2 * crease);
  };
}

/** Distance from (s, x) to the segment a-b. */
function segDist(s, x, a, b) {
  const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux;
  const t = l2 > 0 ? clamp(((s - a[0]) * us + (x - a[1]) * ux) / l2, 0, 1) : 0;
  return Math.hypot(s - a[0] - us * t, x - a[1] - ux * t);
}

/**
 * Paint one strip of the atlas: the piece `marks` belongs to, from strip.s0 to strip.s1 along it.
 * marks: { surface(s, x, out), hw(s), grooves: [polyline of [s, x]], pits: [[s, x]], holes: [s] }.
 * Fills the strip's rows of maps.colour (full size) and of maps.normal and maps.shadow (half size; shadow is how open
 * each point is to the light around it), and leaves what is pressed into the surface (mm, negative) in strip.H for
 * the top's own points to be moved by.
 */
function paintStrip(strip, marks, K, o, tones, maps) {
  const W = ATLAS_W, RH = STRIP_H, { mmU, mmV, s0 } = strip;
  const H = new Float32Array(W * RH), G = new Float32Array(W * RH);
  const shade = new Uint8Array(W * RH), down = new Uint8Array(W * RH), patch = new Uint8Array(W * RH), sewn = new Uint8Array(W * RH);
  const smp = { h: 0, m: 0, k: 0 }, hwCol = new Float32Array(W);
  for (let px = 0; px < W; px++) hwCol[px] = marks.hw(s0 + (px + 0.5) * mmU);
  for (let py = 0; py < RH; py++) {
    const x = -XH + (py + 0.5) * mmV, ax = Math.abs(x);
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      marks.surface(s0 + (px + 0.5) * mmU, x, smp);
      if (K.burnish) smp.m *= 1 - K.burnish * (1 - smooth((hwCol[px] - ax) / 1.8));
      H[i] = smp.h; shade[i] = 255 * clamp(smp.m, 0, 1); down[i] = 255 * smp.k;
    }
  }
  const box = (sA, sB, xA, xB) => (sB < s0 || sA > strip.s1 ? null : [
    clamp(Math.floor((sA - s0) / mmU), 0, W - 1), clamp(Math.ceil((sB - s0) / mmU), 0, W - 1),
    clamp(Math.floor((xA + XH) / mmV), 0, RH - 1), clamp(Math.ceil((xB + XH) / mmV), 0, RH - 1)]);
  // What is pressed in: the stitching's groove, the pits at each stitch's ends, the dish round each hole. G is the
  // deepest of them.
  const stamp = (a, b, half, depth, flat = 0) => {
    const bx = box(Math.min(a[0], b[0]) - half, Math.max(a[0], b[0]) + half, Math.min(a[1], b[1]) - half, Math.max(a[1], b[1]) + half);
    if (!bx) return;
    for (let py = bx[2]; py <= bx[3]; py++) {
      for (let px = bx[0]; px <= bx[1]; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, a, b);
        const g = depth * (1 - smooth((d - flat) / (half - flat)));
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  };
  // The sailcloth's holes are punched in a long smooth patch let into the cloth, stitched round its edge.
  const holes = marks.holes, half = K.holePatch, holeDepth = HOLE_DISH + (half ? PATCH_D : 0);
  if (half && holes.length) {
    const a = [holes[0] - 0.4, 0], b = [holes[holes.length - 1] + 0.4, 0], grain = makeNoise(57), bx = box(a[0] - half - 0.4, b[0] + half + 0.4, -half - 0.4, half + 0.4);
    for (let py = bx ? bx[2] : 1; bx && py <= bx[3]; py++) {
      for (let px = bx[0]; px <= bx[1]; px++) {
        const s = s0 + (px + 0.5) * mmU, x = -XH + (py + 0.5) * mmV, i = py * W + px, d = segDist(s, x, a, b) - half;
        if (d > 0.14) continue;
        const w = smooth((0.14 - d) / 0.2), g = grain(s * 5.3, x * 5.3);
        H[i] = H[i] * (1 - w) - 0.014 * g * w;
        shade[i] = shade[i] * (1 - w) + 255 * (0.86 + 0.14 * g) * w;
        down[i] = Math.max(down[i] * (1 - w), 215 * Math.exp(-((d / 0.08) ** 2)));
        patch[i] = 255 * w;
        const dd = Math.abs(d + PATCH_STITCH) / 0.2;
        if (dd < 1) {
          const run = s < a[0] ? a[0] - (half - PATCH_STITCH) * Math.atan2(a[0] - s, Math.abs(x)) : s > b[0] ? b[0] + (half - PATCH_STITCH) * Math.atan2(s - b[0], Math.abs(x)) : s;
          if ((((run / 1.9) % 1) + 1) % 1 < 0.72) { H[i] += 0.07 * (1 - dd * dd); sewn[i] = 255 * Math.sqrt(1 - dd * dd); }
        }
      }
    }
    stamp(a, b, half + 0.1, PATCH_D, half - 0.2);
  }
  for (const line of marks.grooves) for (let k = 1; k < line.length; k++) stamp(line[k - 1], line[k], K.grooveW, K.grooveD);
  for (const p of marks.pits) stamp(p, p, K.pitR, K.pitD);
  for (const s of holes) stamp([s, 0], [s, 0], o.holeR + HOLE_RIM, holeDepth, o.holeR);
  // Right at a hole's rim the surface is pressed level, whatever it was punched through, so the hole's wall meets it
  // all the way round.
  for (const s of holes) {
    const reach = o.holeR + 0.5, bx = box(s - reach, s + reach, -reach, reach);
    for (let py = bx ? bx[2] : 1; bx && py <= bx[3]; py++) {
      for (let px = bx[0]; px <= bx[1]; px++) {
        const d = Math.hypot(s0 + (px + 0.5) * mmU - s, -XH + (py + 0.5) * mmV), w = 1 - smooth((d - o.holeR - 0.15) / 0.35);
        H[py * W + px] *= 1 - w;
      }
    }
  }

  // colour, at full size
  const row0 = strip.index * RH, { top, deep, patchTone, thread, toSRGB } = tones, Q = toSRGB.length - 1;
  // Most points are plain leather: nothing pressed, patched or sewn. Their colour hangs on two bytes only, so each pair is
  // worked out once.
  const plain = new Uint32Array(65536), plainBytes = new Uint8Array(plain.buffer), words = new Uint32Array(maps.colour.buffer, maps.colour.byteOffset, maps.colour.length >> 2);
  for (let py = 0; py < RH; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px, o4 = ((row0 + py) * W + px) * 4;
      const key = G[i] === 0 && patch[i] === 0 && sewn[i] === 0 ? (shade[i] << 8) | down[i] : -1;
      if (key >= 0 && plain[key] !== 0) { words[o4 >> 2] = plain[key]; continue; }
      const press = Math.min(1, 3 * Math.max(0, G[i] - (patch[i] / 255) * PATCH_D)), k = Math.min(1, down[i] / 255 + press), m = shade[i] / 255, pw = patch[i] / 255, tw = sewn[i] / 255;
      for (let ch = 0; ch < 3; ch++) {
        const base = top[ch] + (patchTone[ch] - top[ch]) * pw, v = base * m * (1 - k) + deep[ch] * m * k;
        maps.colour[o4 + ch] = toSRGB[Math.round(Q * clamp(v + (thread[ch] * m - v) * tw, 0, 1))];
      }
      maps.colour[o4 + 3] = 255;
      if (key >= 0) { for (let ch = 0; ch < 4; ch++) plainBytes[key * 4 + ch] = maps.colour[o4 + ch]; }
    }
  }
  // The holes themselves: nothing is drawn inside the rim.
  for (const s of holes) {
    const R = o.holeR, reach = R + 0.2, bx = box(s - reach, s + reach, -reach, reach);
    for (let py = bx ? bx[2] : 1; bx && py <= bx[3]; py++) {
      for (let px = bx[0]; px <= bx[1]; px++) {
        const d = Math.hypot(s0 + (px + 0.5) * mmU - s, -XH + (py + 0.5) * mmV);
        maps.colour[((row0 + py) * W + px) * 4 + 3] = 255 * clamp(0.5 + (d - R) / 0.08, 0, 1);
      }
    }
  }
  // normals and shading, at half size: each of their points is four of the height field's
  const W2 = W / 2, R2 = RH / 2, Hh = new Float32Array(W2 * R2), r2 = strip.index * R2;
  for (let py = 0; py < R2; py++) {
    for (let px = 0; px < W2; px++) {
      const i = 2 * py * W + 2 * px, i2 = py * W2 + px;
      Hh[i2] = 0.25 * (H[i] - G[i] + H[i + 1] - G[i + 1] + H[i + W] - G[i + W] + H[i + W + 1] - G[i + W + 1]);
      const k = 0.25 * (down[i] + down[i + 1] + down[i + W] + down[i + W + 1]) / 255, press = Math.min(1, 3 * Math.max(0, 0.25 * (G[i] + G[i + 1] + G[i + W] + G[i + W + 1]) - (patch[i] / 255) * PATCH_D));
      maps.shadow[(r2 + py) * W2 + px] = 255 * (1 - Math.min(0.92, K.shade * k + 0.8 * press));
    }
  }
  const gU = RELIEF * strip.kU / (4 * mmU), gV = RELIEF * strip.kV / (4 * mmV);
  for (let py = 0; py < R2; py++) {
    for (let px = 0; px < W2; px++) {
      const o4 = ((r2 + py) * W2 + px) * 4;
      const du = (Hh[py * W2 + Math.min(W2 - 1, px + 1)] - Hh[py * W2 + Math.max(0, px - 1)]) * gU;
      const dv = (Hh[Math.min(R2 - 1, py + 1) * W2 + px] - Hh[Math.max(0, py - 1) * W2 + px]) * gV;
      // Math.hypot is slow and its root can differ from this one in the last bit: it is asked only where that would tip a byte
      const h = Math.sqrt(du * du + dv * dv + 1);
      let l = 127.5 / h;
      if (h !== 1 && (near(127.5 - du * l) || near(127.5 - dv * l) || near(127.5 + l))) l = 127.5 / Math.hypot(du, dv, 1);
      maps.normal[o4] = 127.5 - du * l; maps.normal[o4 + 1] = 127.5 - dv * l; maps.normal[o4 + 2] = 127.5 + l; maps.normal[o4 + 3] = 255;
    }
  }
  for (let i = 0; i < G.length; i++) G[i] = -G[i];
  strip.H = G;
}

/** Height of what is pressed into the strip's surface at (s, x). */
function relief(strip, s, x) {
  const fx = clamp((s - strip.s0) / strip.mmU - 0.5, 0, ATLAS_W - 1.001), fy = clamp((x + XH) / strip.mmV - 0.5, 0, STRIP_H - 1.001);
  const ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, H = strip.H, k = iy * ATLAS_W + ix;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + ATLAS_W] * (1 - u) + H[k + ATLAS_W + 1] * u) * v;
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
 * runs round a superellipse; the outline is that curve moved out by the stitching's distance from the edge, `inset`,
 * so the two stay parallel. Returns points { cs, cx, s, hw } from the start of the tip to its point: (cs, cx) on the
 * stitching, (s, hw) on the outline.
 */
function tipOutline(s0, half, len, n, inset) {
  const a = len - inset, b = half - inset, e = 2 / TIP_POWER, out = [];
  for (let k = 0; k <= n; k++) {
    const tau = (Math.PI / 2) * k / n, c = Math.max(0, Math.cos(tau)), sn = Math.sin(tau);
    const cs = s0 + a * Math.pow(sn, e), cx = b * Math.pow(c, e);
    let gs = Math.pow(sn, e * (TIP_POWER - 1)) / a, gx = Math.pow(c, e * (TIP_POWER - 1)) / b;
    const l = Math.hypot(gs, gx); gs /= l; gx /= l;
    out.push({ cs, cx, s: cs + inset * gs, hw: Math.max(0, cx + inset * gx) });
  }
  return out;
}

/**
 * The pairs of a piece's rounded end at its spring bar: the strap goes round the bar from the outer face to the
 * wrist side. Pair 0 is the one point nearest the case; the last would be the piece's own station at s = 0.
 */
function wrapPairs(pc, m) {
  const f = pc.frame(0), R = pc.thick(0) / 2, hw = pc.hw(0), out = [];
  for (let k = 0; k < m; k++) {
    const phi = (Math.PI / 2) * (1 - k / m), c = Math.cos(phi), sn = Math.sin(phi);
    const point = (dy, dz, s) => ({ y: f.y + R * dy, z: f.z + R * dz, dy, dz, ny: dy, nz: dz, ty: f.ty, tz: f.tz, s, pad: 0, roll: 0, tip: 1 });
    out.push({ T: point(f.ny * c - f.ty * sn, f.nz * c - f.tz * sn, -R * phi), B: point(-f.ny * c - f.ty * sn, -f.nz * c - f.tz * sn, -R * (Math.PI - phi)), hw });
  }
  return out;
}

/** The pair of a piece at s on its plain run: T on the margin's top, B on the wrist side, with their true normals. */
function pairAt(pc, s) {
  const f = pc.frame(s), e = 0.05, o = pc.top0(s), b = pc.bot(s);
  const dO = (pc.top0(s + e) - pc.top0(s - e)) / (2 * e), dB = (pc.bot(s + e) - pc.bot(s - e)) / (2 * e);
  const unit = (y, z) => { const l = Math.hypot(y, z); return [y / l, z / l]; };
  const nT = unit(f.ny - f.ty * dO, f.nz - f.tz * dO), nB = unit(-f.ny + f.ty * dB, -f.nz + f.tz * dB);
  return {
    T: { y: f.y + f.ny * o, z: f.z + f.nz * o, dy: f.ny, dz: f.nz, ny: nT[0], nz: nT[1], ty: f.ty, tz: f.tz, s, pad: pc.pad(s), roll: pc.roll(s), tip: pc.tip(s) },
    B: { y: f.y + f.ny * b, z: f.z + f.nz * b, dy: -f.ny, dz: -f.nz, ny: nB[0], nz: nB[1], ty: f.ty, tz: f.tz, s: pc.botS ? pc.botS(s) : s, pad: 0, roll: 0, tip: 1 },
    hw: pc.hw(s), s,
  };
}

/** Finish a list of pairs: each point learns its pair, and each pair its edge rounding (none where it has no height). */
function closePairs(pairs) {
  for (const p of pairs) {
    p.r = Math.min(EDGE_R, 0.45 * Math.hypot(p.T.y - p.B.y, p.T.z - p.B.z), 0.5 * p.hw);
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

/**
 * The sailcloth's lining as pairs of its own, from a piece's pairs: its hidden top a little inside the piece's
 * underside, its face pc.step(s) below it, its half-width hwL(s). It covers the stations where the step is not nothing.
 */
function liningOf(pairs, pc, hwL) {
  const on = pairs.map(p => p.s !== undefined && pc.step(p.s) > 1e-6), out = [];
  pairs.forEach((p, k) => {
    if (p.s === undefined || !(on[k] || on[k - 1] || on[k + 1])) return;
    const st = pc.step(p.s) + 0.02, b = p.B;
    out.push({
      T: { ...b, y: b.y - b.dy * 0.12, z: b.z - b.dz * 0.12, dy: -b.dy, dz: -b.dz, ny: -b.ny, nz: -b.nz },
      B: { ...b, y: b.y + b.dy * st, z: b.z + b.dz * st },
      hw: hwL(p.s), s: p.s,
    });
  });
  return closePairs(out);
}

/** x of column j of n across a skin at a point: even, but with a column on each side of the tang's slot. */
function columnX(pt, j, n, slotted) {
  const w = pt.pair.hw - pt.pair.r;
  if (!slotted) return -w + 2 * w * j / n;
  const xs = Math.min(SLOT_HALF, 0.3 * w), jL = n / 2 - 5, jR = n / 2 + 5;
  if (j <= jL) return -w + (w - xs) * j / jL;
  if (j >= jR) return xs + (w - xs) * (j - jR) / (n - jR);
  return -xs + 2 * xs * (j - jL) / (jR - jL);
}

/**
 * Height of a piece's top over its margin at x across it, where it is hw wide to each side: the padding (padC at the
 * centre line), which starts a margin's width in from the edge, and the soft roll of the edge outside the stitching.
 */
function crown(K, padC, roll, hw, x) {
  const e = hw - Math.abs(x);
  let h = padC ? padC * smooth((e - K.margin) / K.shoulder) : 0;
  if (roll) { const sn = Math.sin(Math.PI * clamp((e - EDGE_R) / (K.stitchIn - K.grooveW - EDGE_R), 0, 1)); h += roll * sn * sn; }
  return h;
}

/**
 * A skin over a list of points, columns j0..j1 of n across.
 *   strip   the atlas strip to take the cloth or leather from (UVs and relief), or null for a plain skin
 *   keep    how much of the relief a point at x keeps (it fades to nothing at a boundary shared with a plain surface)
 *           A point marked .plain keeps none: the rows where the top meets the lining.
 *   uv1     optional second texture coordinate, uv1(pt, x, out)
 */
function skin(K, list, n, j0, j1, { strip = null, slotted = false, keep = null, uv1 = null } = {}) {
  const X = (i, j) => columnX(list[i], j0 + j, n, slotted);
  const pad = (pt, x) => (pt.pad || pt.roll ? crown(K, pt.pad * pt.tip, pt.roll * pt.tip, pt.pair.hw, x) : 0);
  const pos = (i, j, out) => {
    const pt = list[i], x = X(i, j);
    let off = pad(pt, x);
    if (strip && !pt.plain) off += relief(strip, pt.s, x) * smooth((pt.pair.hw - pt.pair.r - Math.abs(x)) / 0.8) * (keep ? keep(pt, x) : 1);
    out[0] = x; out[1] = pt.y + pt.dy * off; out[2] = pt.z + pt.dz * off;
  };
  const uv = (i, j, out) => {
    const pt = list[i % list.length], x = X(i % list.length, j);
    if (strip) { out[0] = (pt.s - strip.s0) / (strip.s1 - strip.s0); out[1] = (strip.index + (x + XH) / (2 * XH)) / 3; }
    else { out[0] = pt.s / LINING_TILE; out[1] = x / LINING_TILE; }
  };
  // The normal of the padded surface: the point's own, tilted by the padding's slope across and along.
  const nrm = (i, j, out) => {
    const pt = list[i], x = X(i, j), a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)];
    const px = (pad(pt, x + 0.02) - pad(pt, x - 0.02)) / 0.04;
    let pl = 0, ty = pt.ty, tz = pt.tz;
    if (a.pad || b.pad) {
      const dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dy, dz);
      if (dy * ty + dz * tz < 0) { ty = -ty; tz = -tz; }
      pl = d > 1e-6 ? (pad(b, x) - pad(a, x)) / d : 0;
    }
    const ny = pt.ny - ty * pl, nz = pt.nz - tz * pl, l = Math.hypot(px, ny, nz);
    out[0] = -px / l; out[1] = ny / l; out[2] = nz / l;
  };
  const g = surface(list.length, j1 - j0 + 1, pos, uv, nrm);
  if (uv1) {
    const cols = j1 - j0 + 1, U = new Float32Array(list.length * cols * 2), t = [0, 0];
    for (let i = 0; i < list.length; i++) for (let j = 0; j < cols; j++) { uv1(list[i], X(i, j), t); U[(i * cols + j) * 2] = t[0]; U[(i * cols + j) * 2 + 1] = t[1]; }
    g.setAttribute('uv1', new THREE.BufferAttribute(U, 2));
  }
  return g;
}

/** The sealed edge down one side (-1 or +1) of a piece: rounded corner, wall, rounded corner (each of `steps`). */
function edge(pairs, side, steps = 3) {
  const cols = 2 * steps + 2;
  const at = (k, c) => {
    const p = pairs[k], top = c <= steps, pt = top ? p.T : p.B, a = (top ? c : cols - 1 - c) * (Math.PI / 2) / steps;
    return { p, pt, a };
  };
  const pos = (k, c, out) => {
    const { p, pt, a } = at(k, c), d = p.r * (1 - Math.cos(a));
    out[0] = side * (p.hw - p.r + p.r * Math.sin(a)); out[1] = pt.y - pt.ny * d; out[2] = pt.z - pt.nz * d;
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

/** A flat face from four corners [x, y, z], with one normal. For cut faces seen from both sides. */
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

/** Stations along a piece from 0 (not included) to `end`, about `step` apart, with each of `must` among them. */
function stations(end, step, must) {
  const out = [];
  const n = Math.round(end / step);
  for (let k = 1; k <= n; k++) out.push(end * k / n);
  for (const m of must) { let best = 0; for (let k = 1; k < out.length; k++) if (Math.abs(out[k] - m) < Math.abs(out[best] - m)) best = k; out[best] = m; }
  return out;
}

/** Points [s, x] every half millimetre along the stitching's row down one side of a piece, from sA to sB. */
function sideRow(pc, sA, sB, side, inset) {
  const n = Math.ceil(Math.abs(sB - sA) / 0.5), out = [];
  for (let k = 0; k <= n; k++) { const s = sA + (sB - sA) * k / n; out.push([s, side * (pc.hw(s) - inset)]); }
  return out;
}

/** Stitches along a line of points [s, x]: each is a list of points from where the thread comes up to where it goes down. */
function layStitches(K, line) {
  const len = [0];
  for (let k = 1; k < line.length; k++) len.push(len[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const total = len[len.length - 1], pitch = K.stitchLen + K.stitchGap, count = Math.max(1, Math.round((total + K.stitchGap) / pitch));
  const scale = total / (count * pitch - K.stitchGap);
  const at = (d) => {
    let k = 1;
    while (k < len.length - 1 && len[k] < d) k++;
    const f = clamp((d - len[k - 1]) / (len[k] - len[k - 1] || 1), 0, 1);
    return [line[k - 1][0] + (line[k][0] - line[k - 1][0]) * f, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * f];
  };
  const out = [];
  for (let c = 0; c < count; c++) {
    const d0 = c * pitch * scale, d1 = d0 + K.stitchLen * scale, pts = [];
    const a = at(d0), b = at(d1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, skew = (K.stitchSlant || 0) / l;
    for (let k = 0; k <= 6; k++) { const q = at(d0 + (d1 - d0) * k / 6), w = (k / 6 - 0.5) * skew; pts.push([q[0] - (b[1] - a[1]) * w, q[1] + (b[0] - a[0]) * w]); }
    out.push(pts);
  }
  return out;
}

/**
 * The thread of a piece's stitches. Each stitch lies in its groove, a little proud of the surface in the middle, and
 * goes down into it at each end.
 */
function threadGeometry(K, pc, stitches) {
  const AROUND = 6, parts = [];
  // a point of the piece's top (without its relief) and the frame of the surface there, along the stitch
  const top = (s, x) => {
    const f = pc.frame(s), o = pc.top0(s) + crown(K, pc.pad(s) * pc.tip(s), pc.roll(s) * pc.tip(s), pc.hw(s), x);
    return [x, f.y + f.ny * o, f.z + f.nz * o];
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  for (const pts of stitches) {
    const n = pts.length, rings = [];
    const length = Math.hypot(pts[n - 1][0] - pts[0][0], pts[n - 1][1] - pts[0][1]);
    for (let k = 0; k < n; k++) {
      const [s, x] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
      const p = top(s, x), e = 0.05, f = pc.frame(s);
      const ds = sub(top(s + e, x), p), dx = sub(top(s, x + e), p);
      let nor = unit(cross(ds, dx));
      if (nor[1] * f.ny + nor[2] * f.nz < 0) nor = [-nor[0], -nor[1], -nor[2]];
      const along = unit([ds[0] * (b[0] - a[0]) + dx[0] * (b[1] - a[1]), ds[1] * (b[0] - a[0]) + dx[1] * (b[1] - a[1]), ds[2] * (b[0] - a[0]) + dx[2] * (b[1] - a[1])]);
      const across = cross(nor, along);
      // how far this point is from the nearer end, as the thread dives there
      const fromEnd = Math.min(k, n - 1 - k) / (n - 1) * length, dive = 1 - smooth(fromEnd / 0.5);
      const lift = K.stitchH - K.grooveD - 0.02 - 0.42 * dive, fat = 1 - 0.35 * dive;
      rings.push({ c: [p[0] + nor[0] * lift, p[1] + nor[1] * lift, p[2] + nor[2] * lift], nor, across, fat, d: k / (n - 1) * length });
    }
    const pos = (i, j, out) => {
      const r = rings[i], a = 2 * Math.PI * j / AROUND, w = K.stitchW * r.fat * Math.cos(a), h = K.stitchH * r.fat * Math.sin(a);
      out[0] = r.c[0] + r.across[0] * w + r.nor[0] * h; out[1] = r.c[1] + r.across[1] * w + r.nor[1] * h; out[2] = r.c[2] + r.across[2] * w + r.nor[2] * h;
    };
    const nrm = (i, j, out) => {
      const r = rings[i], a = 2 * Math.PI * j / AROUND, w = K.stitchH * Math.cos(a), h = K.stitchW * Math.sin(a), l = Math.hypot(w, h);
      out[0] = (r.across[0] * w + r.nor[0] * h) / l; out[1] = (r.across[1] * w + r.nor[1] * h) / l; out[2] = (r.across[2] * w + r.nor[2] * h) / l;
    };
    const uv = (i, j, out) => { out[0] = rings[i].d; out[1] = j / AROUND; };
    parts.push(gridGeo(n, AROUND, pos, uv, { closedJ: true }));
    const g = parts[parts.length - 1], N = g.attributes.normal, t = [0, 0, 0];
    let agree = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j <= AROUND; j++) { const q = i * (AROUND + 1) + j; nrm(i, j % AROUND, t); agree += N.getX(q) * t[0] + N.getY(q) * t[1] + N.getZ(q) * t[2]; N.setXYZ(q, t[0], t[1], t[2]); }
    if (agree < 0) { const ix = g.index.array; for (let q = 0; q < ix.length; q += 3) { const s = ix[q + 1]; ix[q + 1] = ix[q + 2]; ix[q + 2] = s; } }
  }
  return merge(parts);
}

/**
 * One keeper: a band of the strap's own material round both pieces at u on the short piece, following the strap's
 * curve there. `room` is what it has to hold: { hw, lo, hi }, the half-width and the lowest and highest offsets from
 * the loop. Returns { face: its outside, rest: its edges and inside, A, top, flat: the outside's half-width, its
 * offset from the loop and the half-width of its level part }.
 */
function keeperGeometry(S, o, keeper, room, strip) {
  const T = o.keeperThick, W = keeper.width, A = room.hw + KEEPER_AIR + 0.1, lo = room.lo - KEEPER_AIR, hi = room.hi + KEEPER_AIR;
  const rc = Math.min(1.0, (hi - lo) / 2 - 0.05), ring = [];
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
      const p = ring[i], sc = section[j], f = frame(j), off = p.o + p.mo * sc[1];
      out[0] = p.x + p.mx * sc[1]; out[1] = f.y + f.ny * off; out[2] = f.z + f.nz * off;
    };
    const nrm = (i, j, out) => {
      const p = ring[i], sc = section[j], f = frame(j);
      out[0] = p.mx * sc[3]; out[1] = f.ny * p.mo * sc[3] + f.ty * sc[2]; out[2] = f.nz * p.mo * sc[3] + f.tz * sc[2];
    };
    // the cloth or leather is taken from the middle of the short piece's strip, turned a quarter turn
    const uv = (i, j, out) => {
      const s = 9 + 46 * (i === ring.length ? run : ring[i].len) / run, x = section[j][0];
      if (withStrip) { out[0] = (s - strip.s0) / (strip.s1 - strip.s0); out[1] = (strip.index + (x + XH) / (2 * XH)) / 3; } else { out[0] = out[1] = 0; }
    };
    return surface(ring.length, section.length, pos, uv, nrm, { closedI: true });
  };
  return { face: build(face, true), rest: build(rest, false), A, top: hi + T, flat: A - rc };
}

/**
 * A quick-release spring bar across the lug gap at the start of a piece (f is the piece's frame there): the tube
 * between the lugs, a thinner pivot into each, and the lever's knob, which stands out of the strap's end on its wrist
 * side at x. Returns { steel, slot: the dark opening the knob stands in, tip: the knob's far end }.
 */
function springBar(f, R, x) {
  const tube = new THREE.CylinderGeometry(D.barR, D.barR, D.lugGap - 0.06, 24);
  const pivot = new THREE.CylinderGeometry(D.barR * 0.5, D.barR * 0.5, D.lugGap + 2 * BAR_INTO_LUG, 16);
  const bar = merge([tube, pivot]).rotateZ(Math.PI / 2).translate(0, f.y, f.z);
  // out of the strap's end: from its wrist side, turned a little towards the case
  const c = Math.cos(QR_TURN), s = Math.sin(QR_TURN), dy = -f.ny * c - f.ty * s, dz = -f.nz * c - f.tz * s, ey = -dz, ez = dy;
  const r0 = D.barR * 0.8, r1 = R + QR_PROUD, turn = Math.atan2(dz, dy);
  const stem = new THREE.CylinderGeometry(QR_R, QR_R, r1 - r0, 14).rotateX(turn).translate(x, f.y + dy * (r0 + r1) / 2, f.z + dz * (r0 + r1) / 2);
  const head = new THREE.SphereGeometry(QR_R * 1.18, 14, 10).scale(1, 0.7, 1).rotateX(turn).translate(x, f.y + dy * r1, f.z + dz * r1);
  // the slot runs along the bar from the knob towards the middle of the strap, the way the lever is drawn back
  const xa = x - Math.sign(x) * 2.4, xb = x + Math.sign(x) * 0.75, HALF = 0.36, n = 6;
  const pos = (i, j, out) => { const a = -HALF + 2 * HALF * i / n, q = R + 0.03; out[0] = j ? xb : xa; out[1] = f.y + q * (dy * Math.cos(a) + ey * Math.sin(a)); out[2] = f.z + q * (dz * Math.cos(a) + ez * Math.sin(a)); };
  const nrm = (i, j, out) => { const a = -HALF + 2 * HALF * i / n; out[0] = 0; out[1] = dy * Math.cos(a) + ey * Math.sin(a); out[2] = dz * Math.cos(a) + ez * Math.sin(a); };
  const slot = surface(n + 1, 2, pos, (i, j, out) => { out[0] = out[1] = 0; }, nrm);
  return { steel: merge([bar, stem, head]), slot, tip: [x, f.y + dy * (r1 + QR_R), f.z + dz * (r1 + QR_R)] };
}

export async function buildStrap({ M, F, report, look = 'sailcloth' }) {
  const id = LOOKS[look] ? look : 'sailcloth';
  const K = LOOKS[id], o = STRAPS[id], C = STRAP_COL[id], cloth = C.kind === 'cloth';
  const S = solveStrap(o);
  const warn = (text) => report.warnings.push(`strap: ${text}`);
  if (id !== look) warn(`there is no strap "${look}"; the sailcloth is built`);
  S.failures.forEach(warn);
  const group = new THREE.Group();
  group.name = 'strap';

  // --- the two pieces as numbers ---------------------------------------------------------------------------------
  const uP = S.buckle.uP, foldR = S.buckle.foldR, lenLong = S.long.s1, tipS = lenLong - o.tipLength;
  const marginThick = (thick) => Math.min(thick - 0.15, K.marginThick + K.marginGain * Math.max(0, thick - o.thickEnd));
  const padded = (thick, s) => Math.max(0, thick - marginThick(thick)) * smooth(s / PAD_IN);
  const rolled = (pad, s) => Math.min(K.roll, 0.6 * pad) * smooth((s - K.stitchFrom + 2.5) / 2.5);

  // The short piece. Towards the buckle its top rises to go over the pivot bar, and its folded end comes back underneath.
  const uJoin = uP - foldR * Math.sin(FOLD_A), uTail = uP - TAIL, uSlot = uP - SLOT_BACK, uRamp = uP - FOLD_RAMP;
  const rise = foldR * Math.cos(FOLD_A) - S.short.thick(uP) / 2;
  const seamU = uRamp - 0.2;   // the short piece's rows end at a row across, just before its top rises to the fold
  const curve = (u, from) => { const q = clamp((u - from) / (uJoin - from), 0, 1); return rise * Math.pow(q, Math.tan(FOLD_A) * (uJoin - from) / rise); };
  const foldEndS = uJoin + foldR * (Math.PI + 2 * FOLD_A);   // the atlas's s where the fold ends on the wrist side
  const short = {
    frame: S.loop, thick: S.short.thick, hw: (u) => S.short.width(u) / 2, tip: () => 1,
    pad: (u) => padded(S.short.thick(u), u) * (1 - smooth((u - uRamp) / 2)),
    roll(u) { return rolled(this.pad(u), u); },
    // the sailcloth's lining ends before the folded end comes back
    step: (u) => K.liningStep * smooth((u - LIN0) / LIN_RAMP) * (1 - smooth((u - (uTail - LIN_RAMP - 0.6)) / LIN_RAMP)),
    top0(u) { return S.short.thick(u) / 2 - this.pad(u) + curve(u, uRamp) - SEAM_DIP * (1 - smooth(Math.abs(u - seamU) / 1.5)); },
    bot(u) { return -S.short.thick(u) / 2 + this.step(u) - curve(u, uTail); },
    botS: (u) => (u >= uTail ? foldEndS + (uJoin - u) : u),
  };
  // The long piece, with its tip.
  const tipHalf = S.long.width(tipS) / 2;
  const tipTable = tipOutline(tipS, tipHalf, o.tipLength, 240, K.stitchIn);
  const long = {
    frame: S.long.centre, thick: S.long.thick,
    hw(s) {
      if (s <= tipS) return S.long.width(s) / 2;
      let lo = 0, hi = tipTable.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tipTable[m].s <= s) lo = m; else hi = m; }
      const a = tipTable[lo], b = tipTable[hi];
      return s >= b.s ? b.hw : a.hw + (b.hw - a.hw) * (s - a.s) / (b.s - a.s || 1);
    },
    tip: (s) => smooth((lenLong - s - K.margin) / K.shoulder),
    pad: (s) => padded(S.long.thick(s), s),
    roll(s) { return rolled(this.pad(s), s); },
    step: (s) => K.liningStep * smooth((s - LIN0) / LIN_RAMP),
    top0(s) { return S.long.thick(s) / 2 - this.pad(s); },
    bot(s) { return -S.long.thick(s) / 2 + this.step(s); },
  };
  const liningHw = (pc, end) => (s) => Math.max(0, Math.min(pc.hw(s) - K.liningIn, pc.hw(Math.min(end, s + K.liningIn))));

  // --- the stitching, as lines on each piece -----------------------------------------------------------------------
  const seamW = short.hw(seamU) - K.stitchIn, seam = [];
  for (let k = 0; k <= 28; k++) seam.push([seamU, -seamW + 2 * seamW * k / 28]);
  const tipCurve = tipOutline(tipS, tipHalf, o.tipLength, 40, K.stitchIn);
  const from = K.stitchFrom;
  const round = [...sideRow(long, from, tipS, -1, K.stitchIn), ...tipCurve.slice(1).map(p => [p.cs, -p.cx]), ...tipCurve.slice(0, -1).reverse().map(p => [p.cs, p.cx]), ...sideRow(long, tipS, from, 1, K.stitchIn).slice(1)];
  // the leather's rows start with turns of thread over the edge
  const wraps = (pc) => [-1, 1].flatMap(side => Array.from({ length: K.edgeWrap }, (_, k) => {
    const s = from - 0.15 - k * 2.1 * K.stitchW, w = pc.hw(s);
    return [[s, side * (w - K.stitchIn - 0.2)], [s - 0.25, side * (w - 1)], [s - 0.3, side * (w - 0.12)]];
  }));
  const lines = {
    short: [sideRow(short, from, seamU, -1, K.stitchIn), sideRow(short, from, seamU, 1, K.stitchIn), seam],
    long: [round],
  };
  const one = (line) => [Array.from({ length: 7 }, (_, k) => { const t = k / 6 * 2, i = Math.min(1, Math.floor(t)), f = t - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; })];
  const stitches = {
    short: [...lines.short.flatMap(l => layStitches(K, l)), ...wraps(short).flatMap(one)],
    long: [...lines.long.flatMap(l => layStitches(K, l)), ...wraps(long).flatMap(one)],
  };
  const pits = (list) => list.flatMap(pts => [pts[0], pts[pts.length - 1]]);

  // --- the maps --------------------------------------------------------------------------------------------------
  const strip = (index, s0, s1) => {
    const perU = 1 / (s1 - s0), perV = 1 / (3 * 2 * XH), most = Math.max(perU, perV);
    // three.js scales a normal map's two slopes by how fast u and v run over the surface, the faster one counting as 1
    return { index, s0, s1, mmU: (s1 - s0) / ATLAS_W, mmV: 2 * XH / STRIP_H, kU: most / perU, kV: most / perV, H: null };
  };
  const strips = { longA: strip(0, -5.5, 56.5), longB: strip(1, 55.5, 117.5), short: strip(2, -5.5, 80.5) };
  const splitS = 56;           // the long piece's top changes strip here
  const marks = {
    long: { surface: cloth ? weave(true) : hide(11), hw: (s) => long.hw(clamp(s, 0, lenLong)), grooves: [...lines.long, ...wraps(long)], pits: pits(stitches.long), holes: S.holes },
    short: { surface: cloth ? weave(false) : hide(23), hw: (s) => short.hw(clamp(s, 0, uP)), grooves: [...lines.short, ...wraps(short)], pits: pits(stitches.short), holes: [] },
  };
  const W2 = ATLAS_W / 2, H2 = STRIP_H * 3 / 2;
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const toSRGB = new Uint8Array(4096);
  for (let i = 0; i < toSRGB.length; i++) { const v = i / (toSRGB.length - 1); toSRGB[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }
  const topTone = rgb(C.top), thread0 = F.strapThread.color.clone();
  if (Array.isArray(K.threadTone)) { thread0.r *= K.threadTone[0]; thread0.g *= K.threadTone[1]; thread0.b *= K.threadTone[2]; } else thread0.multiplyScalar(K.threadTone);
  // the cloth's yarns are a little lighter on their crowns than the render's median, which takes in the dark between them
  const tones = { top: topTone.map((v, i) => v * K.crownTone[i]), deep: rgb(C.deep).map(v => v * K.deepTone), patchTone: rgb(C.lining).map((v, i) => 0.9 * v + 0.1 * topTone[i]), thread: [thread0.r, thread0.g, thread0.b], toSRGB };
  const started = performance.now();
  // the maps, and what the skin is moved by: drawn on the first visit, read back after that
  const [colour, normal, shadow, ...pressed] = await kept('farer-pembroke-iii', 'strap', id, async () => {
    const maps = { colour: new Uint8Array(ATLAS_W * STRIP_H * 3 * 4), normal: new Uint8Array(W2 * H2 * 4), shadow: new Uint8Array(W2 * H2) };
    for (const [st, mk] of [[strips.longA, marks.long], [strips.longB, marks.long], [strips.short, marks.short]]) {
      paintStrip(st, mk, K, o, tones, maps);
      await new Promise(resolve => setTimeout(resolve, 0));   // let the page breathe between strips
    }
    return [{ data: maps.colour, width: ATLAS_W, height: STRIP_H * 3 }, { data: maps.normal, width: W2, height: H2 }, { data: maps.shadow, width: W2, height: H2 },
      ...Object.values(strips).map(st => ({ data: st.H, width: ATLAS_W, height: STRIP_H }))];
  });
  Object.values(strips).forEach((st, i) => { st.H = pressed[i].data; });
  const paintMs = Math.round(performance.now() - started);
  const colourMap = dataTexture(colour.data, ATLAS_W, STRIP_H * 3, { srgb: true, aniso: M.maxAniso });
  const normalMap = dataTexture(normal.data, W2, H2, { aniso: M.maxAniso });
  const shadowMap = dataTexture(shadow.data, W2, H2, { aniso: M.maxAniso, format: THREE.RedFormat });

  const top = F.strapTop.clone();
  top.name = `strap top (${id})`;
  top.color.set(0xffffff);     // the colour is in the map
  top.map = colourMap; top.normalMap = normalMap; top.aoMap = shadowMap;
  if (top.clearcoat > 0) top.clearcoatNormalMap = normalMap;
  top.alphaTest = 0.5;         // the holes
  if (cloth) top.sheen = K.sheen;
  top.specularIntensity = K.gloss;
  const cut = F.strapEdge.clone();
  cut.side = THREE.DoubleSide; // cut faces: the walls of the slot and of the holes
  const grainA = makeNoise(41), grainB = makeNoise(42);
  // the lining: pebbled on the sailcloth's, a fine grain on the leather's. The noise's lattice is 64 across, so whole
  // multiples of it repeat with the tile
  const liningGrain = tileNormal(512, cloth
    ? (u, v) => 0.7 * grainA(u * 32, v * 32) + 0.3 * grainB(u * 64, v * 64)
    : (u, v) => 0.5 * grainA(u * 128, v * 128) + 0.5 * grainB(u * 192, v * 192), K.liningSlope, M.maxAniso);
  const lining = F.strapLining.clone();
  lining.normalMap = liningGrain; lining.normalScale = new THREE.Vector2(K.liningRelief, K.liningRelief);
  lining.color.multiplyScalar(K.liningTone);
  // The long piece's lining has the holes too: a small map of them along the centre line, on a second set of UVs.
  const HOLE_S0 = S.holes[0] - 3, HOLE_S1 = S.holes[S.holes.length - 1] + 3, HOLE_X = 1.5, HW = 2048, HH = 128;
  const holeData = new Uint8Array(HW * HH * 4).fill(255);
  for (const s of S.holes) {
    for (let py = 0; py < HH; py++) {
      for (let px = Math.floor((s - 1.2 - HOLE_S0) / (HOLE_S1 - HOLE_S0) * HW); px <= Math.ceil((s + 1.2 - HOLE_S0) / (HOLE_S1 - HOLE_S0) * HW); px++) {
        const d = Math.hypot(HOLE_S0 + (px + 0.5) * (HOLE_S1 - HOLE_S0) / HW - s, -HOLE_X + (py + 0.5) * 2 * HOLE_X / HH);
        holeData[(py * HW + px) * 4 + 1] = 255 * clamp(0.5 + (d - o.holeR) / 0.08, 0, 1);
      }
    }
  }
  const holeMap = dataTexture(holeData, HW, HH, { aniso: M.maxAniso });
  holeMap.channel = 1;
  const holeUV = (pt, x, out) => { out[0] = (pt.s - HOLE_S0) / (HOLE_S1 - HOLE_S0); out[1] = (x + HOLE_X) / (2 * HOLE_X); };
  const liningHoled = lining.clone();
  liningHoled.alphaMap = holeMap; liningHoled.alphaTest = 0.5;
  const underHoled = F.strapEdge.clone();   // the cloth's own underside, beside and under the sailcloth's lining
  underHoled.alphaMap = holeMap; underHoled.alphaTest = 0.5;
  // the thread: a twist of two strands
  const thread = F.strapThread.clone();
  thread.color.copy(thread0);
  thread.normalMap = tileNormal(64, (u, v) => Math.abs(Math.sin(Math.PI * (2 * u + 2 * v))), 0.9, M.maxAniso);
  thread.normalMap.repeat.set(1 / (3.2 * K.stitchW), 1);
  const slotDark = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.9, metalness: 0 });
  slotDark.name = 'strap quick-release slot';

  // The row of a top skin that it shares with the lining: the same point, at s on the top's own map, without relief.
  const meetsLining = (pt, s) => ({ ...pt, s, plain: true });
  const stepped = K.liningStep > 0;

  // --- the short piece ---------------------------------------------------------------------------------------------
  const WRAP = 10, NC = 64, NL = 8, JL = NC / 2 - 5, JR = NC / 2 + 5;
  const shortPairs = wrapPairs(short, WRAP);
  for (const u of [0, ...stations(uJoin, STEP, [uTail, uSlot])]) shortPairs.push(pairAt(short, u));
  const fP = S.loop(uP), FOLD = 18;
  for (let k = 1; k <= FOLD; k++) {
    const psi = -FOLD_A + (Math.PI / 2 + FOLD_A) * k / FOLD, c = Math.cos(psi), sn = Math.sin(psi);
    const point = (dy, dz, s) => ({ y: fP.y + foldR * dy, z: fP.z + foldR * dz, dy, dz, ny: dy, nz: dz, ty: fP.ty, tz: fP.tz, s, pad: 0, roll: 0, tip: 1 });
    shortPairs.push({
      T: point(fP.ty * sn + fP.ny * c, fP.tz * sn + fP.nz * c, uJoin + foldR * (psi + FOLD_A)),
      B: point(fP.ty * sn - fP.ny * c, fP.tz * sn - fP.nz * c, uJoin + foldR * (Math.PI + FOLD_A - psi)),
      hw: short.hw(uP),
    });
  }
  closePairs(shortPairs);
  const iS = (u) => shortPairs.findIndex((p, k) => k >= WRAP && Math.abs(p.T.s - u) < 1e-9);
  const kTail = iS(uTail), kSlot = iS(uSlot), kEndS = shortPairs.length - 1;
  // round the piece: wrist side of the bar wrap, the top, the fold, and back along the wrist side to the tail's end
  const roundShort = [
    meetsLining(shortPairs[WRAP].B, -Math.PI * short.thick(0) / 2),
    ...shortPairs.slice(1, WRAP).reverse().map(p => p.B),
    ...shortPairs.map(p => p.T),
    ...shortPairs.slice(kTail + 1, kEndS).reverse().map(p => p.B),
    meetsLining(shortPairs[kTail].B, shortPairs[kTail].B.s),
  ];
  const first = WRAP + kSlot, last = roundShort.length - 1 - (kSlot - kTail);   // the slot's two ends in that list
  const nearSlot = (pt, x) => smooth((Math.abs(x) - SLOT_HALF) / 0.8);
  const shortSkin = merge([
    skin(K, roundShort.slice(0, first + 1), NC, 0, NC, { strip: strips.short, slotted: true }),
    skin(K, roundShort.slice(first, last + 1), NC, 0, JL, { strip: strips.short, slotted: true, keep: nearSlot }),
    skin(K, roundShort.slice(first, last + 1), NC, JR, NC, { strip: strips.short, slotted: true, keep: nearSlot }),
    skin(K, roundShort.slice(last), NC, 0, NC, { strip: strips.short, slotted: true }),
  ]);
  const shortUnder = shortPairs.slice(WRAP, kTail + 1);
  const shortLiningPairs = stepped ? liningOf(shortUnder, short, liningHw(short, uP)) : shortUnder;
  const shortLining = skin(K, shortLiningPairs.map(p => p.B), NL, 0, NL);
  // the slot's cut faces: one across where it starts, top and wrist side, and one down each side
  const slotWalls = [];
  const pS = shortPairs[kSlot];
  slotWalls.push({ corners: [[-SLOT_HALF, pS.T.y, pS.T.z], [SLOT_HALF, pS.T.y, pS.T.z], [SLOT_HALF, pS.B.y, pS.B.z], [-SLOT_HALF, pS.B.y, pS.B.z]], normal: [0, fP.ty, fP.tz] });
  for (let k = kSlot; k < kEndS; k++) {
    const a = shortPairs[k], b = shortPairs[k + 1];
    for (const side of [-1, 1]) {
      const x = side * SLOT_HALF;
      slotWalls.push({ corners: [[x, a.T.y, a.T.z], [x, b.T.y, b.T.z], [x, b.B.y, b.B.z], [x, a.B.y, a.B.z]], normal: [-side, 0, 0] });
    }
  }
  const shortThread = threadGeometry(K, short, stitches.short);

  // --- the long piece ----------------------------------------------------------------------------------------------
  const longPairs = wrapPairs(long, WRAP);
  for (const s of [0, ...stations(tipS, STEP, [splitS])]) longPairs.push(pairAt(long, s));
  const TIP = 26, tipStations = tipOutline(tipS, tipHalf, o.tipLength, TIP, K.stitchIn);
  for (let k = 1; k <= TIP; k++) { const p = pairAt(long, tipStations[k].s); p.hw = tipStations[k].hw; longPairs.push(p); }
  closePairs(longPairs);
  const kSplit = longPairs.findIndex((p, k) => k >= WRAP && Math.abs(p.T.s - splitS) < 1e-9);
  const roundLong = [meetsLining(longPairs[WRAP].B, -Math.PI * long.thick(0) / 2), ...longPairs.slice(1, WRAP).reverse().map(p => p.B), ...longPairs.map(p => p.T)];
  const longSkin = merge([
    skin(K, roundLong.slice(0, WRAP + kSplit + 1), NC, 0, NC, { strip: strips.longA, slotted: true }),
    skin(K, roundLong.slice(WRAP + kSplit), NC, 0, NC, { strip: strips.longB, slotted: true }),
  ]);
  const longUnder = longPairs.slice(WRAP);
  const longLiningPairs = stepped ? liningOf(longUnder, long, liningHw(long, lenLong)) : longUnder;
  const longLining = skin(K, longLiningPairs.map(p => p.B), NL, 0, NL, { uv1: holeUV });
  // the walls of the holes, from the lining up to the pressed rim
  const holeDepth = HOLE_DISH + (K.holePatch ? PATCH_D : 0);
  const holeWalls = S.holes.map((s) => {
    const f = long.frame(s), t = long.thick(s), R = o.holeR, o0 = -t / 2 - 0.02, o1 = long.top0(s) + long.pad(s) - holeDepth;
    const pos = (i, j, out) => {
      const a = 2 * Math.PI * j / 24, off = i ? o1 : o0, c = R * Math.cos(a), sn = R * Math.sin(a);
      out[0] = c; out[1] = f.y + f.ny * off + f.ty * sn; out[2] = f.z + f.nz * off + f.tz * sn;
    };
    const nrm = (i, j, out) => { const a = 2 * Math.PI * j / 24; out[0] = -Math.cos(a); out[1] = -f.ty * Math.sin(a); out[2] = -f.tz * Math.sin(a); };
    return surface(2, 25, pos, (i, j, out) => { out[0] = out[1] = 0; }, nrm);
  });
  const longThread = threadGeometry(K, long, stitches.long);

  // --- the keepers: the fixed one, by the buckle, is sewn; the loose one is plain ------------------------------------
  const keeperThread = [];
  const keepers = S.keepers.map((k) => {
    const room = { hw: 0, lo: 0, hi: 0 };
    for (let a = -k.width / 2; a <= k.width / 2 + 1e-9; a += 0.2) {
      const u = k.u + a, s = S.long.u(u);
      room.hw = Math.max(room.hw, short.hw(u), long.hw(s));
      room.lo = Math.min(room.lo, -short.thick(u) / 2 - 0.02);
      room.hi = Math.max(room.hi, S.long.lift(s) + long.thick(s) / 2, short.thick(u) / 2);
    }
    const g = keeperGeometry(S, o, k, room, strips.short);
    if (k.fixed) {
      const face = { frame: S.loop, top0: () => g.top, pad: () => 0, roll: () => 0, tip: () => 1, hw: () => g.A };
      const rows = [-1, 1].map(side => Array.from({ length: 31 }, (_, i) => [k.u + side * (k.width / 2 - 1.0), (g.flat - 0.4) * (i / 15 - 1)]));
      keeperThread.push(threadGeometry({ ...K, grooveD: K.stitchH * 0.55 }, face, rows.flatMap(l => layStitches(K, l))));
    }
    return g;
  });

  // --- the spring bars, with their quick-release levers --------------------------------------------------------------
  const bars = [springBar(short.frame(0), short.thick(0) / 2, QR_X), springBar(long.frame(0), long.thick(0) / 2, -QR_X)];

  // --- put together ------------------------------------------------------------------------------------------------
  const parts = [
    ['short piece, top', shortSkin, top], ['short piece, lining', shortLining, lining],
    ['short piece, edges', merge([edge(shortPairs, -1), edge(shortPairs, 1)]), F.strapEdge],
    ['short piece, slot for the tang', quads(slotWalls), cut], ['short piece, stitching', shortThread, thread],
    ['long piece, top', longSkin, top], ['long piece, lining', longLining, liningHoled],
    ['long piece, edges', merge([edge(longPairs, -1), edge(longPairs, 1)]), F.strapEdge],
    ['long piece, holes', merge(holeWalls), cut], ['long piece, stitching', longThread, thread],
    ['keepers, top', merge(keepers.map(k => k.face)), top], ['keepers, edges', merge(keepers.map(k => k.rest)), F.strapEdge],
    ['keeper, stitching', merge(keeperThread), thread],
    ['spring bars', merge(bars.map(b => b.steel)), M.satin], ['quick-release slots', merge(bars.map(b => b.slot)), slotDark],
  ];
  if (stepped) {
    parts.push(
      ['short piece, underside', skin(K, shortUnder.map(p => p.B), 2, 0, 2), F.strapEdge],
      ['short piece, lining edges', merge([edge(shortLiningPairs, -1, 2), edge(shortLiningPairs, 1, 2)]), lining],
      ['long piece, underside', skin(K, longUnder.map(p => p.B), 2, 0, 2, { uv1: holeUV }), underHoled],
      ['long piece, lining edges', merge([edge(longLiningPairs, -1, 2), edge(longLiningPairs, 1, 2)]), lining],
    );
  } else {
    underHoled.dispose();
  }
  let triangles = 0;
  for (const [name, geo, mat] of parts) { group.add(mesh(geo, mat, name)); triangles += geo.index.count / 3; }
  for (const st of Object.values(strips)) st.H = null;

  // --- checks, on the points as built ------------------------------------------------------------------------------
  const each = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };
  const pieces = parts.filter(([name]) => /piece/.test(name)).map(([, geo]) => geo);
  // 1. Neither piece touches the barrel flank or the case back, or passes through a lug; and at the lugs the strap
  //    leaves no more than 0.1 mm of air a side.
  const room = (x, y, z) => { const r = Math.hypot(x, y); return z >= 0 && z <= D.caseTop ? r - flankR(z) : z < 0 && z >= D.backZ ? r - D.backR : Infinity; };
  let headRoom = Infinity, lugRoom = Infinity;
  for (const geo of pieces) {
    each(geo, (x, y, z) => {
      headRoom = Math.min(headRoom, room(x, y, z));
      if (Math.abs(y) <= D.lugTipY && z >= lugUnder(y) && z <= lugTop(y)) lugRoom = Math.min(lugRoom, D.lugGap / 2 - Math.abs(x));
    });
  }
  const leverRoom = Math.min(...bars.map(b => room(b.tip[0], b.tip[1], b.tip[2])));
  const lugAir = D.lugGap / 2 - short.hw(0);
  if (headRoom < 0.05) warn(`a piece comes within ${headRoom.toFixed(3)} mm of the barrel flank or the case back`);
  if (lugRoom < 0.02) warn(`a piece comes within ${lugRoom.toFixed(3)} mm of a lug's inner face`);
  if (lugAir > 0.1 + 1e-9) warn(`the strap leaves ${lugAir.toFixed(3)} mm of air to each lug, more than 0.1`);
  if (leverRoom < 0.05) warn(`a quick-release lever comes within ${leverRoom.toFixed(3)} mm of the case`);
  // 2. Where the long piece lies on the short piece they do not pass through each other: every point of the short
  //    piece's top and thread stays outside the long piece's wrist side.
  const sFar = S.long.u(S.buckle.uF), lapped = [];
  for (let s = sFar; s <= lenLong; s += 0.1) { const c = S.long.centre(s); lapped.push([c.y, c.z, long.thick(s) / 2 + (stepped ? 0.02 : 0), long.hw(s)]); }
  let lapRoom = Infinity;
  for (const geo of [shortSkin, shortThread]) {
    each(geo, (x, y, z) => { for (const q of lapped) if (Math.abs(x) <= q[3]) lapRoom = Math.min(lapRoom, Math.hypot(y - q[0], z - q[1]) - q[2]); });
  }
  if (lapRoom < 0) warn(`the two pieces pass through each other by ${(-lapRoom).toFixed(3)} mm where they lap`);
  let lapCentres = Infinity;
  for (let u = S.long.u(lenLong); u <= uP; u += 0.25) { const s = S.long.u(u); lapCentres = Math.min(lapCentres, S.long.lift(s) - (short.thick(u) + long.thick(s)) / 2); }
  if (lapCentres < 0) warn(`the pieces' centre lines are ${(-lapCentres).toFixed(3)} mm closer than their half-thicknesses where they lap`);
  // 3. The long piece clears the fold round the pivot bar, and the fold is no bigger than band.js says.
  let foldRoom = Infinity, foldOut = 0;
  for (const q of lapped) foldRoom = Math.min(foldRoom, Math.hypot(S.buckle.P[0] - q[0], S.buckle.P[1] - q[1]) - q[2] - foldR);
  for (const p of shortPairs.slice(shortPairs.length - FOLD)) for (const pt of [p.T, p.B]) foldOut = Math.max(foldOut, Math.hypot(pt.y - S.buckle.P[0], pt.z - S.buckle.P[1]) - foldR);
  if (foldRoom < 0) warn(`the long piece passes through the fold at the pivot bar by ${(-foldRoom).toFixed(3)} mm`);
  if (foldOut > 1e-6) warn(`the fold stands ${foldOut.toFixed(3)} mm outside its radius about the pivot bar`);
  // 4. The taper is there to be seen.
  const widthLug = 2 * short.hw(0), widthBuckle = 2 * short.hw(uP);
  if (widthLug - widthBuckle < 1) warn(`the strap narrows by only ${(widthLug - widthBuckle).toFixed(2)} mm`);

  report.strap = {
    look: id, triangles, paintMs, atlas: [ATLAS_W, STRIP_H * 3], surfaceMaps: [W2, H2],
    widthLug: +widthLug.toFixed(2), widthBuckle: +widthBuckle.toFixed(2), thickLug: o.thickLug, thickEnd: o.thickEnd,
    stitches: stitches.short.length + stitches.long.length,
    headRoom: +headRoom.toFixed(3), lugRoom: +lugRoom.toFixed(3), lugAir: +lugAir.toFixed(3), leverRoom: +leverRoom.toFixed(3),
    lapRoom: +lapRoom.toFixed(3), lapCentres: +lapCentres.toFixed(3), foldRoom: +foldRoom.toFixed(3),
  };
  bothSides(group, 'quick-release slots');
  return { group };
}
