// The alligator strap: its two leather pieces, the two keepers and the spring bars at the lugs. Where the strap runs,
// how wide and thick it is, and where the buckle, holes and keepers sit are band.js's (solveStrap); the pin buckle
// itself is buckle.js's and the folding clasp clasp.js's, built from the same numbers. Two looks (LOOKS): the brown
// strap for the pin buckle, with a slot in its short piece for the tang, and the blue one for the folding clasp,
// whose short piece has none.
//
// A piece is described by "pairs": stations along its length, each with a point on its outer face (T) and the point
// under it on its wrist side (B), both at the height of the flat margin where the stitching runs. The padding is
// added across the width on top of T. Three kinds of surface are hung on the pairs:
//   skin   the alligator (round the spring bar, along the top, and on the short piece round the buckle's pivot bar
//          and back along the wrist side) and the lining
//   edge   the painted edge: a rounded corner, the flat wall and a rounded corner, down each side
//   walls  the cut faces of the tang's slot and of the holes
// The scales are one height field per piece, laid out in millimetres along and across it, from which the colour and
// the normal map are both made, and by which the skin's own points are moved, so a crease is a real dip.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { D, lugTop, lugUnder } from './dims.js';
import { STRAP, solveStrap } from './band.js';
import { STRAP as PIN_STRAP, FOLD_STRAP } from './band.js';
import { COL } from './finish.js';
import { kept } from '../../kit/kept.js';

/** The looks: band.js's numbers, the lit and creased leather the scales are painted between, and the colour the
 *  stitching leans towards (by threadMix). The leather's own materials come in F (finish.js's leatherFinish). */
export const LOOKS = {
  brown: { band: PIN_STRAP, leather: COL.leather, leatherDeep: COL.leatherDeep, threadLight: 0x6b4630, threadMix: 0.25 },
  blue: { band: FOLD_STRAP, leather: COL.navyLeather, leatherDeep: COL.navyLeatherDeep, threadLight: COL.navyThread, threadMix: 0 },
};

// Estimates of this file (not in band.js or dims.js), mm.
const EDGE_R = 0.3;          // rounding of the painted edge
const MARGIN = 2.6;          // the flat margin along each edge...
const SHOULDER = 2.4;        // ...and the width of the rounded shoulder from it up to the padding's full height
const MARGIN_THICK = 2.1;    // thickness of the strap at the margin
const PAD_IN = 6;            // the padding grows from nothing at the spring bar over this length
const TACK = 5;              // the row of stitches across each piece, this far from its spring bar
const TACK_PRESS = 0.7;      // how much of the padding that row pulls down...
const TACK_SPREAD = 1.3;     // ...and over what distance to each side
const STITCH_IN = 2.0;       // the stitching's distance from the edge
const STITCH_LEN = 2.2, STITCH_GAP = 0.8;
const STITCH_W = 0.3, STITCH_H = 0.18;   // half-width and half-height of the thread, pressed a little flat
const GROOVE_W = 0.42, GROOVE_D = 0.13;  // the groove the thread lies in: half-width and depth
const PIT_R = 0.36, PIT_D = 0.28;        // where the thread goes down into the leather
const TIP_POWER = 1.7;       // the tip's outline is a superellipse of this power: a little more pointed than a half-circle
const FOLD_A = 35 * Math.PI / 180;       // the short piece's top joins the fold round the pivot bar this far before its crown
const FOLD_RAMP = 4.2;       // the top starts to rise towards the fold this far before the pivot bar
const TAIL = 5.4;            // the folded end comes back this far on the wrist side, thinning to nothing
const SLOT_HALF = 1.2;       // half the width of the slot for the tang...
const SLOT_BACK = 2.0;       // ...which starts this far before the pivot bar
const HOLE_DISH = 0.07, HOLE_RIM = 0.7;   // a hole's rim is pressed in this far, over this width round it
const KEEPER_AIR = 0.15;     // room between a keeper and the leather it holds
const KEEPER_EDGE = 0.3;     // rounding of a keeper's edges
const BAR_INTO_LUG = 0.6;    // a spring bar's pivot reaches this far into each lug

// The maps. One atlas of three strips, each XH mm to either side of the centre line.
const ATLAS_W = 4096, STRIP_H = 1024, XH = 10.75;
const RELIEF = 1.25;         // the normal map's slopes are the height field's times this
const LINING_TILE = 6;       // mm to one repeat of the lining's grain
const SCALES_HALF = 6;       // half the width of the middle column of scales
const CREASE_W = 0.1, CREASE_D = 0.06;   // half-width and depth of a crease between two scales
const CREASE_LINE = 0.12;    // half-width of the darker line down a crease
const SHOULDER_D = 0.022, SHOULDER_W = 0.45;   // a scale's rim rolls off into the crease: by this much, over this width

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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

/** Smooth noise, 0..1, the same on every load. */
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

/**
 * The scales of one piece, s from sA to sB along it. A belly skin cut for a dress strap: one column of large, nearly
 * rectangular scales down the middle, their creases running across the strap, and along each edge a row of small
 * scales, some of them two side by side.
 * Returns edge(s, x): the distance in mm from (s, x) to the nearest crease, and leaves the scale's own shade
 * (0..1) in .tint.
 */
function scalePattern(seed, sA, sB) {
  const r = rng(seed), CORNER = 0.16;
  // a row of scales is its creases across the strap: where each starts, how it leans, and the scale that follows it
  const row = (pitch, spread, splits) => {
    const cuts = [];
    for (let s = sA - 16; s < sB + 16; s += pitch * (1 - spread / 2 + spread * r())) {
      cuts.push({ s, lean: (r() - 0.5) * 0.1, tint: r(), tint2: r(), split: r() < splits ? 1.7 + 0.5 * r() : 0 });
    }
    return cuts;
  };
  const middle = row(9, 0.4, 0), sides = [row(3.6, 0.35, 0.4), row(3.6, 0.35, 0.4)];
  const scaleAt = (cuts, s, x) => {
    let lo = 0, hi = cuts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cuts[m].s + cuts[m].lean * x <= s) lo = m; else hi = m; }
    return lo;
  };
  const warpA = makeNoise(seed + 1), warpB = makeNoise(seed + 2), wave = makeNoise(seed + 3);
  const pattern = {
    tint: 0,
    edge(s, x) {
      // the creases wander a little, as a skin's do
      const p = s + 0.5 * (warpA(s * 0.19, x * 0.19) - 0.5), q = x + 0.4 * (warpB(s * 0.19, x * 0.19) - 0.5);
      const side = q < 0 ? 0 : 1, ax = Math.abs(q);
      const border = SCALES_HALF + 0.5 * (wave(p * 0.12, side * 7.3) - 0.5);   // between the middle column and the edge row
      const inMiddle = ax < border, cuts = inMiddle ? middle : sides[side], k = scaleAt(cuts, p, q), c = cuts[k], n = cuts[k + 1];
      let sum = Math.exp(-Math.abs(ax - border) / CORNER) + Math.exp(-(p - c.s - c.lean * q) / CORNER) + Math.exp(-(n.s + n.lean * q - p) / CORNER);
      pattern.tint = c.tint;
      if (!inMiddle && c.split) {
        sum += Math.exp(-Math.abs(ax - border - c.split) / CORNER);
        if (ax > border + c.split) pattern.tint = c.tint2;
      }
      return -CORNER * Math.log(sum);   // the nearest crease, with the scale's corners a little rounded
    },
  };
  return pattern;
}

/** Distance from (s, x) to the segment a-b. */
function segDist(s, x, a, b) {
  const us = b[0] - a[0], ux = b[1] - a[1], l2 = us * us + ux * ux;
  const t = l2 > 0 ? clamp(((s - a[0]) * us + (x - a[1]) * ux) / l2, 0, 1) : 0;
  return Math.hypot(s - a[0] - us * t, x - a[1] - ux * t);
}

/**
 * Paint one strip of the atlas: the piece `marks` belongs to, from strip.s0 to strip.s1 along it.
 * marks: { pattern, grooves: [polyline of [s, x]], pits: [[s, x]], holes: [s] }.
 * Fills the strip's rows of `colour`, `normal` and `shadow` (how open each point is to the light around it: the
 * bottom of a crease does not mirror the room) and leaves the height field (mm, 0 at a scale's face, negative
 * below it) in strip.H for the skin to be moved by.
 */
function paintStrip(strip, marks, colour, normal, shadow, deep, toSRGB) {
  const W = ATLAS_W, RH = STRIP_H, { mmU, mmV, s0 } = strip;
  const H = new Float32Array(W * RH), G = new Float32Array(W * RH);
  const shade = new Uint8Array(W * RH), crease = new Uint8Array(W * RH);
  const grainA = makeNoise(91), grainB = makeNoise(92), cloud = makeNoise(93), pat = marks.pattern;
  for (let py = 0; py < RH; py++) {
    const x = -XH + (py + 0.5) * mmV;
    for (let px = 0; px < W; px++) {
      const s = s0 + (px + 0.5) * mmU, i = py * W + px;
      const e = Math.max(0, pat.edge(s, x));
      const q = e / CREASE_W, c = 1 / ((1 + q * q) * (1 + q * q)), ql = e / CREASE_LINE, line = 1 / ((1 + ql * ql) * (1 + ql * ql));
      const dome = 1 / ((1 + e / SHOULDER_W) * (1 + e / SHOULDER_W));
      const grain = 0.009 * grainA(s * 3.1, x * 3.1) + 0.004 * grainB(s * 8.3, x * 8.3);
      H[i] = -CREASE_D * c - SHOULDER_D * dome - grain;
      shade[i] = 255 * (0.8 + 0.2 * (0.5 * pat.tint + 0.5 * cloud(s * 0.13, x * 0.13))) * (1 - 0.04 * dome);
      crease[i] = 255 * line;
    }
  }
  // The stitching's groove, the pits at each stitch's ends and the dish round each hole: G is the deepest of them.
  const stamp = (a, b, half, depth, flat = 0) => {
    const x0 = clamp(Math.floor((Math.min(a[0], b[0]) - half - s0) / mmU), 0, W - 1), x1 = clamp(Math.ceil((Math.max(a[0], b[0]) + half - s0) / mmU), 0, W - 1);
    const y0 = clamp(Math.floor((Math.min(a[1], b[1]) - half + XH) / mmV), 0, RH - 1), y1 = clamp(Math.ceil((Math.max(a[1], b[1]) + half + XH) / mmV), 0, RH - 1);
    if (Math.max(a[0], b[0]) + half < s0 || Math.min(a[0], b[0]) - half > strip.s1) return;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const d = segDist(s0 + (px + 0.5) * mmU, -XH + (py + 0.5) * mmV, a, b);
        const g = depth * (1 - smooth((d - flat) / (half - flat)));
        if (g > G[py * W + px]) G[py * W + px] = g;
      }
    }
  };
  for (const line of marks.grooves) for (let k = 1; k < line.length; k++) stamp(line[k - 1], line[k], GROOVE_W, GROOVE_D);
  for (const p of marks.pits) stamp(p, p, PIT_R, PIT_D);
  for (const s of marks.holes) stamp([s, 0], [s, 0], STRAP.holeR + HOLE_RIM, HOLE_DISH, STRAP.holeR);
  for (let i = 0; i < H.length; i++) H[i] -= G[i];
  // Right at a hole's rim the leather is pressed level, whatever scale or crease it was punched through, so the
  // hole's wall meets it all the way round.
  for (const s of marks.holes) {
    const reach = STRAP.holeR + 0.5;
    if (s + reach < s0 || s - reach > strip.s1) continue;
    for (let py = Math.floor((XH - reach) / mmV); py <= Math.ceil((XH + reach) / mmV); py++) {
      for (let px = clamp(Math.floor((s - reach - s0) / mmU), 0, W - 1); px <= clamp(Math.ceil((s + reach - s0) / mmU), 0, W - 1); px++) {
        const d = Math.hypot(s0 + (px + 0.5) * mmU - s, -XH + (py + 0.5) * mmV), w = 1 - smooth((d - STRAP.holeR - 0.15) / 0.35);
        H[py * W + px] += (-HOLE_DISH - H[py * W + px]) * w;
      }
    }
  }

  const row0 = strip.index * RH, gU = RELIEF * strip.kU / (2 * mmU), gV = RELIEF * strip.kV / (2 * mmV);
  for (let py = 0; py < RH; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px, o = ((row0 + py) * W + px) * 4;
      const du = (H[py * W + Math.min(W - 1, px + 1)] - H[py * W + Math.max(0, px - 1)]) * gU;
      const dv = (H[Math.min(RH - 1, py + 1) * W + px] - H[Math.max(0, py - 1) * W + px]) * gV;
      const l = 127.5 / Math.hypot(du, dv, 1);
      normal[o] = 127.5 - du * l; normal[o + 1] = 127.5 - dv * l; normal[o + 2] = 127.5 + l; normal[o + 3] = 255;
      // the leather's own colour on a scale's face, the deep brown down in a crease, a groove or a pit
      const press = Math.min(1, 3 * G[i]), k = Math.min(1, crease[i] / 255 + press), m = shade[i] / 255;
      for (let ch = 0; ch < 3; ch++) colour[o + ch] = toSRGB[Math.round(1023 * m * (1 - k + k * deep[ch]))];
      colour[o + 3] = 255;
      shadow[(row0 + py) * W + px] = 255 * (1 - Math.min(0.8, 0.3 * crease[i] / 255 + 0.8 * press));
    }
  }
  // The holes themselves: nothing is drawn inside the rim.
  for (const s of marks.holes) {
    const R = STRAP.holeR, reach = R + 0.2;
    const x0 = clamp(Math.floor((s - reach - s0) / mmU), 0, W - 1), x1 = clamp(Math.ceil((s + reach - s0) / mmU), 0, W - 1);
    if (s + reach < s0 || s - reach > strip.s1) continue;
    for (let py = Math.floor((XH - reach) / mmV); py <= Math.ceil((XH + reach) / mmV); py++) {
      for (let px = x0; px <= x1; px++) {
        const d = Math.hypot(s0 + (px + 0.5) * mmU - s, -XH + (py + 0.5) * mmV);
        colour[((row0 + py) * W + px) * 4 + 3] = 255 * clamp(0.5 + (d - R) / 0.08, 0, 1);
      }
    }
  }
  strip.H = H;
}

/** Height of the strip's relief at (s, x). */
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
 * runs round a superellipse; the outline is that curve moved out by the stitching's distance from the edge, so the
 * two stay parallel. Returns points { cs, cx, s, hw } from the start of the tip to its point: (cs, cx) on the
 * stitching, (s, hw) on the outline.
 */
function tipOutline(s0, half, len, n) {
  const a = len - STITCH_IN, b = half - STITCH_IN, e = 2 / TIP_POWER, out = [];
  for (let k = 0; k <= n; k++) {
    const tau = (Math.PI / 2) * k / n, c = Math.max(0, Math.cos(tau)), sn = Math.sin(tau);
    const cs = s0 + a * Math.pow(sn, e), cx = b * Math.pow(c, e);
    let gs = Math.pow(sn, e * (TIP_POWER - 1)) / a, gx = Math.pow(c, e * (TIP_POWER - 1)) / b;
    const l = Math.hypot(gs, gx); gs /= l; gx /= l;
    out.push({ cs, cx, s: cs + STITCH_IN * gs, hw: Math.max(0, cx + STITCH_IN * gx) });
  }
  return out;
}

/**
 * The pairs of a piece's rounded end at its spring bar: the leather goes round the bar from the outer face to the
 * wrist side. Pair 0 is the one point nearest the case; the last would be the piece's own station at s = 0.
 */
function wrapPairs(pc, m) {
  const f = pc.frame(0), R = pc.thick(0) / 2, hw = pc.hw(0), out = [];
  for (let k = 0; k < m; k++) {
    const phi = (Math.PI / 2) * (1 - k / m), c = Math.cos(phi), sn = Math.sin(phi);
    const point = (dy, dz, s) => ({ y: f.y + R * dy, z: f.z + R * dz, dy, dz, ny: dy, nz: dz, ty: f.ty, tz: f.tz, s, pad: 0, tip: 1 });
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
    T: { y: f.y + f.ny * o, z: f.z + f.nz * o, dy: f.ny, dz: f.nz, ny: nT[0], nz: nT[1], ty: f.ty, tz: f.tz, s, pad: pc.pad(s), tip: pc.tip(s) },
    B: { y: f.y + f.ny * b, z: f.z + f.nz * b, dy: -f.ny, dz: -f.nz, ny: nB[0], nz: nB[1], ty: f.ty, tz: f.tz, s: pc.botS ? pc.botS(s) : s, pad: 0, tip: 1 },
    hw: pc.hw(s),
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
 * A skin over a list of points, columns j0..j1 of n across.
 *   strip   the atlas strip to take the alligator from (UVs and relief), or null for the lining
 *   keep    how much of the relief a point at x keeps (it fades to nothing at a boundary shared with a plain surface)
 *           A point marked .plain keeps none: the rows where the alligator meets the lining.
 *   uv1     optional second texture coordinate, uv1(pt, x, out)
 */
function skin(list, n, j0, j1, { strip = null, slotted = false, keep = null, uv1 = null } = {}) {
  const X = (i, j) => columnX(list[i], j0 + j, n, slotted);
  const pad = (pt, x) => (pt.pad ? pt.pad * pt.tip * smooth((pt.pair.hw - Math.abs(x) - MARGIN) / SHOULDER) : 0);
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

/** The painted edge down one side (-1 or +1) of a piece: rounded corner, wall, rounded corner. */
function edge(pairs, side) {
  const STEPS = 4, cols = 2 * STEPS + 2;
  const at = (k, c) => {
    const p = pairs[k], top = c <= STEPS, pt = top ? p.T : p.B, a = (top ? c : cols - 1 - c) * (Math.PI / 2) / STEPS;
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
function sideRow(pc, sA, sB, side) {
  const n = Math.ceil(Math.abs(sB - sA) / 0.5), out = [];
  for (let k = 0; k <= n; k++) { const s = sA + (sB - sA) * k / n; out.push([s, side * (pc.hw(s) - STITCH_IN)]); }
  return out;
}

/** Stitches along a line of points [s, x]: each is a list of points from where the thread comes up to where it goes down. */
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
    for (let k = 0; k <= 8; k++) pts.push(at(d0 + (d1 - d0) * k / 8));
    out.push(pts);
  }
  return out;
}

/**
 * The thread of a piece's stitches. Each stitch lies in its groove, a little proud of the leather in the middle, and
 * goes down into the leather at each end.
 */
function threadGeometry(pc, stitches) {
  const AROUND = 8, parts = [];
  // a point of the piece's top (without its relief) and the frame of the surface there, along the stitch
  const top = (s, x) => {
    const f = pc.frame(s), o = pc.top0(s) + pc.pad(s) * pc.tip(s) * smooth((pc.hw(s) - Math.abs(x) - MARGIN) / SHOULDER);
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
      const lift = STITCH_H - GROOVE_D - 0.02 - 0.42 * dive, fat = 1 - 0.35 * dive;
      rings.push({ c: [p[0] + nor[0] * lift, p[1] + nor[1] * lift, p[2] + nor[2] * lift], nor, across, fat, d: k / (n - 1) * length });
    }
    const pos = (i, j, out) => {
      const r = rings[i], a = 2 * Math.PI * j / AROUND, w = STITCH_W * r.fat * Math.cos(a), h = STITCH_H * r.fat * Math.sin(a);
      out[0] = r.c[0] + r.across[0] * w + r.nor[0] * h; out[1] = r.c[1] + r.across[1] * w + r.nor[1] * h; out[2] = r.c[2] + r.across[2] * w + r.nor[2] * h;
    };
    const nrm = (i, j, out) => {
      const r = rings[i], a = 2 * Math.PI * j / AROUND, w = STITCH_H * Math.cos(a), h = STITCH_W * Math.sin(a), l = Math.hypot(w, h);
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
 * One keeper: a band of leather round both pieces at u on the short piece, following the strap's curve there.
 * `room` is what it has to hold: { hw, lo, hi }, the half-width and the lowest and highest offsets from the loop.
 * Returns { face: the alligator outside, rest: its edges and inside }.
 */
function keeperGeometry(S, keeper, room, strip) {
  const T = STRAP.keeperThick, W = keeper.width, A = room.hw + KEEPER_AIR + 0.1, lo = room.lo - KEEPER_AIR, hi = room.hi + KEEPER_AIR;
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
      const p = ring[i], sc = section[j], f = frame(j), o = p.o + p.mo * sc[1];
      out[0] = p.x + p.mx * sc[1]; out[1] = f.y + f.ny * o; out[2] = f.z + f.nz * o;
    };
    const nrm = (i, j, out) => {
      const p = ring[i], sc = section[j], f = frame(j);
      out[0] = p.mx * sc[3]; out[1] = f.ny * p.mo * sc[3] + f.ty * sc[2]; out[2] = f.nz * p.mo * sc[3] + f.tz * sc[2];
    };
    // the alligator is taken from the middle of the short piece's strip, turned a quarter turn
    const uv = (i, j, out) => {
      const s = 7 + 53 * (i === ring.length ? run : ring[i].len) / run, x = section[j][0];
      if (withStrip) { out[0] = (s - strip.s0) / (strip.s1 - strip.s0); out[1] = (strip.index + (x + XH) / (2 * XH)) / 3; } else { out[0] = out[1] = 0; }
    };
    return surface(ring.length, section.length, pos, uv, nrm, { closedI: true });
  };
  return { face: build(face, true), rest: build(rest, false) };
}

/** A spring bar across the lug gap at (y, z): the tube between the lugs and a thinner pivot into each. */
function springBar(y, z) {
  const tube = new THREE.CylinderGeometry(D.barR, D.barR, D.lugGap - 0.06, 24);
  const pivot = new THREE.CylinderGeometry(D.barR * 0.5, D.barR * 0.5, D.lugGap + 2 * BAR_INTO_LUG, 16);
  return merge([tube, pivot]).rotateZ(Math.PI / 2).translate(0, y, z);
}

export async function buildStrap({ M, F, report, look = LOOKS.brown }) {
  const S = solveStrap(look.band);
  const slotted = S.buckle.clasp !== 'fold';   // the pin buckle's tang goes through a slot in the short piece
  const warn = (text) => report.warnings.push(`strap: ${text}`);
  S.failures.forEach(warn);
  const group = new THREE.Group();
  group.name = 'strap';

  // --- the two pieces as numbers ---------------------------------------------------------------------------------
  const uP = S.buckle.uP, foldR = S.buckle.foldR, lenLong = S.long.s1, tipS = lenLong - STRAP.tipLength;
  const padded = (thick, s) => Math.max(0, thick - MARGIN_THICK) * smooth(s / PAD_IN) * (1 - TACK_PRESS * Math.exp(-(((s - TACK) / TACK_SPREAD) ** 2)));

  // The short piece. Towards the buckle its top rises to go over the pivot bar, and its folded end comes back underneath.
  const uJoin = uP - foldR * Math.sin(FOLD_A), uTail = uP - TAIL, uSlot = uP - SLOT_BACK, uRamp = uP - FOLD_RAMP;
  const rise = foldR * Math.cos(FOLD_A) - S.short.thick(uP) / 2;
  const curve = (u, from) => { const q = clamp((u - from) / (uJoin - from), 0, 1); return rise * Math.pow(q, Math.tan(FOLD_A) * (uJoin - from) / rise); };
  const foldEndS = uJoin + foldR * (Math.PI + 2 * FOLD_A);   // the atlas's s where the fold ends on the wrist side
  const short = {
    frame: S.loop, thick: S.short.thick, hw: (u) => S.short.width(u) / 2, tip: () => 1,
    pad: (u) => padded(S.short.thick(u), u) * (1 - smooth((u - uRamp) / 2)),
    top0(u) { return S.short.thick(u) / 2 - this.pad(u) + curve(u, uRamp); },
    bot: (u) => -S.short.thick(u) / 2 - curve(u, uTail),
    botS: (u) => (u >= uTail ? foldEndS + (uJoin - u) : u),
  };
  // The long piece, with its tip.
  const tipHalf = S.long.width(tipS) / 2;
  const tipTable = tipOutline(tipS, tipHalf, STRAP.tipLength, 240);
  const long = {
    frame: S.long.centre, thick: S.long.thick,
    hw(s) {
      if (s <= tipS) return S.long.width(s) / 2;
      let lo = 0, hi = tipTable.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tipTable[m].s <= s) lo = m; else hi = m; }
      const a = tipTable[lo], b = tipTable[hi];
      return s >= b.s ? b.hw : a.hw + (b.hw - a.hw) * (s - a.s) / (b.s - a.s || 1);
    },
    tip: (s) => smooth((lenLong - s - MARGIN) / SHOULDER),
    pad: (s) => padded(S.long.thick(s), s),
    top0(s) { return S.long.thick(s) / 2 - this.pad(s); },
    bot: (s) => -S.long.thick(s) / 2,
  };

  // --- the stitching, as lines on each piece -----------------------------------------------------------------------
  const tack = (pc) => { const w = pc.hw(TACK) - STITCH_IN, n = Math.ceil(4 * w), line = []; for (let k = 0; k <= n; k++) line.push([TACK, -w + 2 * w * k / n]); return line; };
  const seamU = uRamp - 0.2;   // the short piece's rows end at a row across, just before its top rises to the fold
  const seamW = short.hw(seamU) - STITCH_IN, seam = [];
  for (let k = 0; k <= 28; k++) seam.push([seamU, -seamW + 2 * seamW * k / 28]);
  const tipCurve = tipOutline(tipS, tipHalf, STRAP.tipLength, 40);
  const round = [...sideRow(long, 1.2, tipS, -1), ...tipCurve.slice(1).map(p => [p.cs, -p.cx]), ...tipCurve.slice(0, -1).reverse().map(p => [p.cs, p.cx]), ...sideRow(long, tipS, 1.2, 1).slice(1)];
  const lines = {
    short: [sideRow(short, 1.2, seamU, -1), sideRow(short, 1.2, seamU, 1), seam, tack(short)],
    long: [round, tack(long)],
  };
  const stitches = { short: lines.short.flatMap(layStitches), long: lines.long.flatMap(layStitches) };
  const pits = (list) => list.flatMap(pts => [pts[0], pts[pts.length - 1]]);

  // --- the maps --------------------------------------------------------------------------------------------------
  const strip = (index, s0, s1) => {
    const perU = 1 / (s1 - s0), perV = 1 / (3 * 2 * XH), most = Math.max(perU, perV);
    // three.js scales a normal map's two slopes by how fast u and v run over the surface, the faster one counting as 1
    return { index, s0, s1, mmU: (s1 - s0) / ATLAS_W, mmV: 2 * XH / STRIP_H, kU: most / perU, kV: most / perV, H: null };
  };
  const strips = { longA: strip(0, -5.5, 56.5), longB: strip(1, 55.5, 117.5), short: strip(2, -5.5, 80.5) };
  const splitS = 56;           // the long piece's skin changes strip here
  const marks = {
    long: { pattern: scalePattern(11, -6, 118), grooves: lines.long, pits: pits(stitches.long), holes: S.holes },
    short: { pattern: scalePattern(23, -6, 81), grooves: lines.short, pits: pits(stitches.short), holes: [] },
  };
  const lit = new THREE.Color(look.leather), dark = new THREE.Color(look.leatherDeep);
  const deep = [dark.r / lit.r, dark.g / lit.g, dark.b / lit.b];
  const toSRGB = new Uint8Array(1024);
  for (let i = 0; i < 1024; i++) { const v = i / 1023; toSRGB[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }
  const started = performance.now();
  // the maps, and what the skin is moved by: drawn on the first visit, read back after that
  const W = ATLAS_W, H = STRIP_H * 3;
  const [colour, normal, shadow, ...pressed] = await kept('portugieser-chrono', 'strap', look, async () => {
    const colour = new Uint8Array(W * H * 4), normal = new Uint8Array(W * H * 4), shadow = new Uint8Array(W * H);
    for (const [st, mk] of [[strips.longA, marks.long], [strips.longB, marks.long], [strips.short, marks.short]]) {
      paintStrip(st, mk, colour, normal, shadow, deep, toSRGB);
      await new Promise(resolve => setTimeout(resolve, 0));   // let the page breathe between strips
    }
    return [{ data: colour, width: W, height: H }, { data: normal, width: W, height: H }, { data: shadow, width: W, height: H },
      ...Object.values(strips).map(st => ({ data: st.H, width: W, height: STRIP_H }))];
  });
  Object.values(strips).forEach((st, i) => { st.H = pressed[i].data; });
  const paintMs = Math.round(performance.now() - started);
  const colourMap = dataTexture(colour.data, ATLAS_W, STRIP_H * 3, { srgb: true, aniso: M.maxAniso });
  const normalMap = dataTexture(normal.data, ATLAS_W, STRIP_H * 3, { aniso: M.maxAniso });
  const shadowMap = dataTexture(shadow.data, ATLAS_W, STRIP_H * 3, { aniso: M.maxAniso, format: THREE.RedFormat });

  const gator = F.leather.clone();
  gator.map = colourMap; gator.normalMap = normalMap; gator.clearcoatNormalMap = normalMap; gator.aoMap = shadowMap;
  gator.alphaTest = 0.5;       // the holes
  const cut = F.leatherEdge.clone();
  cut.side = THREE.DoubleSide; // cut faces: the walls of the slot and of the holes
  const grainA = makeNoise(41), grainB = makeNoise(42);
  const liningGrain = tileNormal(256, (u, v) => {
    // the lattice is 64 across, so whole multiples of it repeat with the tile
    const a = grainA(u * 64, v * 64), b = grainB(u * 32, v * 32);
    return 0.6 * a + 0.4 * b;
  }, 9, M.maxAniso);
  const lining = F.lining.clone();
  lining.normalMap = liningGrain; lining.normalScale = new THREE.Vector2(0.5, 0.5);
  // The long piece's lining has the holes too: a small map of them along the centre line, on a second set of UVs.
  const HOLE_S0 = S.holes[0] - 3, HOLE_S1 = S.holes[S.holes.length - 1] + 3, HOLE_X = 1.5, HW = 2048, HH = 128;
  const holeData = new Uint8Array(HW * HH * 4).fill(255);
  for (const s of S.holes) {
    for (let py = 0; py < HH; py++) {
      for (let px = Math.floor((s - 1.2 - HOLE_S0) / (HOLE_S1 - HOLE_S0) * HW); px <= Math.ceil((s + 1.2 - HOLE_S0) / (HOLE_S1 - HOLE_S0) * HW); px++) {
        const d = Math.hypot(HOLE_S0 + (px + 0.5) * (HOLE_S1 - HOLE_S0) / HW - s, -HOLE_X + (py + 0.5) * 2 * HOLE_X / HH);
        holeData[(py * HW + px) * 4 + 1] = 255 * clamp(0.5 + (d - STRAP.holeR) / 0.08, 0, 1);
      }
    }
  }
  const holeMap = dataTexture(holeData, HW, HH, { aniso: M.maxAniso });
  holeMap.channel = 1;
  const liningHoled = lining.clone();
  liningHoled.alphaMap = holeMap; liningHoled.alphaTest = 0.5;
  const thread = F.thread.clone();
  thread.color.lerp(new THREE.Color(look.threadLight), look.threadMix);   // brown: the thread a little lighter than the leather

  // The row of a skin that it shares with the lining: the same point, at s on the alligator's own map, without relief.
  const meetsLining = (pt, s) => ({ ...pt, s, plain: true });

  // --- the short piece ---------------------------------------------------------------------------------------------
  const WRAP = 12, NC = 72, NL = 8, JL = NC / 2 - 5, JR = NC / 2 + 5;
  const shortPairs = wrapPairs(short, WRAP);
  for (const u of [0, ...stations(uJoin, 1 / 3, [uTail, uSlot])]) shortPairs.push(pairAt(short, u));
  const fP = S.loop(uP), FOLD = 22;
  for (let k = 1; k <= FOLD; k++) {
    const psi = -FOLD_A + (Math.PI / 2 + FOLD_A) * k / FOLD, c = Math.cos(psi), sn = Math.sin(psi);
    const point = (dy, dz, s) => ({ y: fP.y + foldR * dy, z: fP.z + foldR * dz, dy, dz, ny: dy, nz: dz, ty: fP.ty, tz: fP.tz, s, pad: 0, tip: 1 });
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
  const shortSkin = !slotted ? skin(roundShort, NC, 0, NC, { strip: strips.short, slotted: true }) : merge([
    skin(roundShort.slice(0, first + 1), NC, 0, NC, { strip: strips.short, slotted: true }),
    skin(roundShort.slice(first, last + 1), NC, 0, JL, { strip: strips.short, slotted: true, keep: nearSlot }),
    skin(roundShort.slice(first, last + 1), NC, JR, NC, { strip: strips.short, slotted: true, keep: nearSlot }),
    skin(roundShort.slice(last), NC, 0, NC, { strip: strips.short, slotted: true }),
  ]);
  const shortLining = skin(shortPairs.slice(WRAP, kTail + 1).map(p => p.B), NL, 0, NL);
  // the slot's cut faces: one across where it starts, top and wrist side, and one down each side
  const slotWalls = [];
  if (slotted) {
  const pS = shortPairs[kSlot];
  slotWalls.push({ corners: [[-SLOT_HALF, pS.T.y, pS.T.z], [SLOT_HALF, pS.T.y, pS.T.z], [SLOT_HALF, pS.B.y, pS.B.z], [-SLOT_HALF, pS.B.y, pS.B.z]], normal: [0, fP.ty, fP.tz] });
  for (let k = kSlot; k < kEndS; k++) {
    const a = shortPairs[k], b = shortPairs[k + 1];
    for (const side of [-1, 1]) {
      const x = side * SLOT_HALF;
      slotWalls.push({ corners: [[x, a.T.y, a.T.z], [x, b.T.y, b.T.z], [x, b.B.y, b.B.z], [x, a.B.y, a.B.z]], normal: [-side, 0, 0] });
    }
  }
  }
  const shortThread = threadGeometry(short, stitches.short);

  // --- the long piece ----------------------------------------------------------------------------------------------
  const longPairs = wrapPairs(long, WRAP);
  for (const s of [0, ...stations(tipS, 1 / 3, [splitS])]) longPairs.push(pairAt(long, s));
  const TIP = 30, tipStations = tipOutline(tipS, tipHalf, STRAP.tipLength, TIP);
  for (let k = 1; k <= TIP; k++) { const p = pairAt(long, tipStations[k].s); p.hw = tipStations[k].hw; longPairs.push(p); }
  closePairs(longPairs);
  const kSplit = longPairs.findIndex((p, k) => k >= WRAP && Math.abs(p.T.s - splitS) < 1e-9);
  const roundLong = [meetsLining(longPairs[WRAP].B, -Math.PI * long.thick(0) / 2), ...longPairs.slice(1, WRAP).reverse().map(p => p.B), ...longPairs.map(p => p.T)];
  const longSkin = merge([
    skin(roundLong.slice(0, WRAP + kSplit + 1), NC, 0, NC, { strip: strips.longA, slotted: true }),
    skin(roundLong.slice(WRAP + kSplit), NC, 0, NC, { strip: strips.longB, slotted: true }),
  ]);
  const longLining = skin(longPairs.slice(WRAP).map(p => p.B), NL, 0, NL, {
    uv1: (pt, x, out) => { out[0] = (pt.s - HOLE_S0) / (HOLE_S1 - HOLE_S0); out[1] = (x + HOLE_X) / (2 * HOLE_X); },
  });
  // the walls of the holes, from the lining up to the pressed rim
  const holeWalls = S.holes.map((s) => {
    const f = long.frame(s), t = long.thick(s), R = STRAP.holeR, o0 = -t / 2, o1 = long.top0(s) + long.pad(s) - HOLE_DISH;
    const pos = (i, j, out) => {
      const a = 2 * Math.PI * j / 24, o = i ? o1 : o0, c = R * Math.cos(a), sn = R * Math.sin(a);
      out[0] = c; out[1] = f.y + f.ny * o + f.ty * sn; out[2] = f.z + f.nz * o + f.tz * sn;
    };
    const nrm = (i, j, out) => { const a = 2 * Math.PI * j / 24; out[0] = -Math.cos(a); out[1] = -f.ty * Math.sin(a); out[2] = -f.tz * Math.sin(a); };
    return surface(2, 25, pos, (i, j, out) => { out[0] = out[1] = 0; }, nrm);
  });
  const longThread = threadGeometry(long, stitches.long);

  // --- the keepers -------------------------------------------------------------------------------------------------
  const keepers = S.keepers.map((k) => {
    const room = { hw: 0, lo: 0, hi: 0 };
    for (let a = -k.width / 2; a <= k.width / 2 + 1e-9; a += 0.2) {
      const u = k.u + a, s = S.long.u(u);
      room.hw = Math.max(room.hw, short.hw(u), long.hw(s));
      room.lo = Math.min(room.lo, short.bot(u));
      room.hi = Math.max(room.hi, S.long.lift(s) + long.thick(s) / 2, short.thick(u) / 2);
    }
    return keeperGeometry(S, k, room, strips.short);
  });

  // --- put together ------------------------------------------------------------------------------------------------
  const parts = [
    ['short piece, alligator', shortSkin, gator], ['short piece, lining', shortLining, lining],
    ['short piece, edges', merge([edge(shortPairs, -1), edge(shortPairs, 1)]), F.leatherEdge],
    ...(slotted ? [['short piece, slot for the tang', quads(slotWalls), cut]] : []), ['short piece, stitching', shortThread, thread],
    ['long piece, alligator', longSkin, gator], ['long piece, lining', longLining, liningHoled],
    ['long piece, edges', merge([edge(longPairs, -1), edge(longPairs, 1)]), F.leatherEdge],
    ['long piece, holes', merge(holeWalls), cut], ['long piece, stitching', longThread, thread],
    ['keepers, alligator', merge(keepers.map(k => k.face)), gator], ['keepers, edges', merge(keepers.map(k => k.rest)), F.leatherEdge],
    ['spring bars', merge([springBar(D.barY, D.barZ), springBar(-D.barY, D.barZ)]), M.satin],
  ];
  let triangles = 0;
  for (const [name, geo, mat] of parts) { group.add(mesh(geo, mat, name)); triangles += geo.index.count / 3; }
  for (const st of Object.values(strips)) st.H = null;

  // --- checks, on the points as built ------------------------------------------------------------------------------
  const each = (geo, fn) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };
  const leather = parts.filter(([name]) => /piece/.test(name)).map(([, geo]) => geo);
  // 1. Neither piece touches the caseband or the case back, or passes through a lug.
  let headRoom = Infinity, lugRoom = Infinity;
  for (const geo of leather) {
    each(geo, (x, y, z) => {
      const r = Math.hypot(x, y);
      if (z >= 0 && z <= D.bandTop) headRoom = Math.min(headRoom, r - D.bandR);
      else if (z < 0 && z >= D.backZ) headRoom = Math.min(headRoom, r - D.backR);
      if (Math.abs(y) <= D.lugTipY && z >= lugUnder(y) && z <= lugTop(y)) lugRoom = Math.min(lugRoom, D.lugGap / 2 - Math.abs(x));
    });
  }
  if (headRoom < 0.05) warn(`a piece comes within ${headRoom.toFixed(3)} mm of the caseband or the case back`);
  if (lugRoom < 0.02) warn(`a piece comes within ${lugRoom.toFixed(3)} mm of a lug's inner face`);
  // 2. Where the long piece lies on the short piece they do not pass through each other: every point of the short
  //    piece's alligator and thread stays outside the long piece's wrist side.
  const sFar = S.long.u(S.buckle.uF), under = [];
  for (let s = sFar; s <= lenLong; s += 0.1) { const c = S.long.centre(s); under.push([c.y, c.z, long.thick(s) / 2, long.hw(s)]); }
  let lapRoom = Infinity;
  for (const geo of [shortSkin, shortThread]) {
    each(geo, (x, y, z) => { for (const q of under) if (Math.abs(x) <= q[3]) lapRoom = Math.min(lapRoom, Math.hypot(y - q[0], z - q[1]) - q[2]); });
  }
  if (lapRoom < 0) warn(`the two pieces pass through each other by ${(-lapRoom).toFixed(3)} mm where they lap`);
  let lapCentres = Infinity;
  for (let u = S.long.u(lenLong); u <= uP; u += 0.25) { const s = S.long.u(u); lapCentres = Math.min(lapCentres, S.long.lift(s) - (short.thick(u) + long.thick(s)) / 2); }
  if (lapCentres < 0) warn(`the pieces' centre lines are ${(-lapCentres).toFixed(3)} mm closer than their half-thicknesses where they lap`);
  // 3. The long piece clears the fold round the pivot bar, and the fold is no bigger than band.js says.
  let foldRoom = Infinity, foldOut = 0;
  for (const q of under) foldRoom = Math.min(foldRoom, Math.hypot(S.buckle.P[0] - q[0], S.buckle.P[1] - q[1]) - q[2] - foldR);
  for (const p of shortPairs.slice(shortPairs.length - FOLD)) for (const pt of [p.T, p.B]) foldOut = Math.max(foldOut, Math.hypot(pt.y - S.buckle.P[0], pt.z - S.buckle.P[1]) - foldR);
  if (foldRoom < 0) warn(`the long piece passes through the fold at the pivot bar by ${(-foldRoom).toFixed(3)} mm`);
  if (foldOut > 1e-6) warn(`the fold stands ${foldOut.toFixed(3)} mm outside its radius about the pivot bar`);

  report.strap = {
    triangles, paintMs, atlas: [ATLAS_W, STRIP_H * 3],
    stitches: stitches.short.length + stitches.long.length,
    headRoom: +headRoom.toFixed(3), lugRoom: +lugRoom.toFixed(3), lapRoom: +lapRoom.toFixed(3), lapCentres: +lapCentres.toFixed(3), foldRoom: +foldRoom.toFixed(3),
  };
  return { group };
}
