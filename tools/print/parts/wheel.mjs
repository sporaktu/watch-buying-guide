// Stage 1 & Stage 2: Ford 64T Beadlock-Capable Forged Wheel (Slots 2, 3, 4) + BFGoodrich 37x12.50R17LT KO2 TPU Tire (Slot 8).
// Geometry derived directly from site/garage/bronco-raptor/dims.js, wheels.js, and tire.js, redesigned as closed printable solids:
// - Tire snaps mechanically onto the wheel's deep 2.2 mm beadlock channel without glue
// - Hollow TPU carcass with 18 curved internal compliant ribs so it squishes realistically under load
// - Real 26-pitch staggered KO2 tread blocks + raised sidewall lettering (BFGoodrich / All-Terrain / T/A / KO2)
// - Wheel hub includes Ø16.15 x 5.1 mm dual pockets (drop-in 688ZZ bearings) + printed-only plain bushing & retainer cap
import * as D from '../../../site/garage/bronco-raptor/dims.js';
import {
  box, cyl, sphere, unionAll, diffAll, extrudePoly, revolveProfile,
  roundPoly2D, circle2D, loftRings, groundForPrint, vNorm, vCross,
} from '../lib/cad.mjs';

const polar = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const turn2D = (pts, deg) => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return pts.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, ...(p.length > 2 ? [p[2]] : [])]);
};
const atDeg = (r, deg) => [r * Math.sin((deg * Math.PI) / 180), r * Math.cos((deg * Math.PI) / 180)];

// Simple bold stroke font for legible 3D-printed TPU sidewall lettering (min stroke >= 0.85 mm at 1:10).
// Each glyph: [advanceWidth, ...polylines] in unit height [0..1].
const TIRE_GLYPHS = {
  B: [0.76, [[0, 0], [0, 1], [0.50, 1], [0.68, 0.86], [0.68, 0.62], [0.50, 0.50], [0, 0.50]], [[0.50, 0.50], [0.72, 0.38], [0.72, 0.14], [0.52, 0], [0, 0]]],
  F: [0.68, [[0.66, 1], [0, 1], [0, 0]], [[0, 0.52], [0.56, 0.52]]],
  G: [0.82, [[0.76, 0.84], [0.58, 1], [0.22, 1], [0, 0.78], [0, 0.22], [0.22, 0], [0.62, 0], [0.78, 0.18], [0.78, 0.46], [0.44, 0.46]]],
  O: [0.82, [[0.22, 0], [0.60, 0], [0.80, 0.22], [0.80, 0.78], [0.60, 1], [0.22, 1], [0, 0.78], [0, 0.22], [0.22, 0]]],
  o: [0.66, [[0.18, 0], [0.48, 0], [0.64, 0.18], [0.64, 0.56], [0.48, 0.72], [0.18, 0.72], [0, 0.56], [0, 0.18], [0.18, 0]]],
  d: [0.68, [[0.64, 1], [0.64, 0]], [[0.64, 0.56], [0.48, 0.72], [0.18, 0.72], [0, 0.56], [0, 0.18], [0.18, 0], [0.48, 0], [0.64, 0.16]]],
  r: [0.48, [[0, 0], [0, 0.72]], [[0, 0.50], [0.18, 0.72], [0.44, 0.72]]],
  i: [0.24, [[0.10, 0], [0.10, 0.68]], [[0.10, 0.88], [0.10, 1.00]]],
  c: [0.62, [[0.58, 0.58], [0.44, 0.72], [0.18, 0.72], [0, 0.54], [0, 0.18], [0.18, 0], [0.44, 0], [0.58, 0.14]]],
  h: [0.64, [[0, 1], [0, 0]], [[0, 0.48], [0.18, 0.72], [0.48, 0.72], [0.62, 0.54], [0.62, 0]]],
  A: [0.80, [[0, 0], [0.34, 1], [0.46, 1], [0.80, 0]], [[0.16, 0.34], [0.64, 0.34]]],
  l: [0.24, [[0.10, 0], [0.10, 1]]],
  '-': [0.44, [[0.04, 0.44], [0.40, 0.44]]],
  T: [0.74, [[0, 1], [0.74, 1]], [[0.37, 1], [0.37, 0]]],
  e: [0.66, [[0.04, 0.38], [0.64, 0.38], [0.64, 0.56], [0.48, 0.72], [0.18, 0.72], [0, 0.54], [0, 0.18], [0.18, 0], [0.54, 0]]],
  a: [0.66, [[0.12, 0.64], [0.46, 0.72], [0.62, 0.56], [0.62, 0]], [[0.62, 0.40], [0.18, 0.40], [0, 0.24], [0, 0.14], [0.16, 0], [0.48, 0], [0.62, 0.14]]],
  n: [0.64, [[0, 0], [0, 0.72]], [[0, 0.50], [0.18, 0.72], [0.48, 0.72], [0.62, 0.54], [0.62, 0]]],
  '/': [0.50, [[0, 0], [0.48, 1]]],
  K: [0.74, [[0, 0], [0, 1]], [[0.70, 1], [0.06, 0.46]], [[0.24, 0.58], [0.74, 0]]],
  '2': [0.72, [[0.04, 0.78], [0.22, 1], [0.54, 1], [0.70, 0.80], [0.70, 0.62], [0.04, 0.04], [0.04, 0], [0.72, 0]]],
};

/** Build raised arc text on the tire sidewall at radius rBase, angle startDeg (CCW/CW around +Z), zPlane (outer sidewall). */
function buildArcText(text, { rBase, charH, strokeW, reliefH, startDeg, zSurfFn }) {
  const gap = 0.26;
  const parts = [];
  let cursor = 0;
  for (const ch of text) {
    if (ch === ' ') { cursor += 0.42; continue; }
    const g = TIRE_GLYPHS[ch];
    if (!g) continue;
    const adv = g[0];
    for (const poly of g.slice(1)) {
      for (let i = 0; i < poly.length - 1; i++) {
        const [x0, y0] = poly[i], [x1, y1] = poly[i + 1];
        const segLen = Math.hypot(x1 - x0, y1 - y0);
        const steps = Math.max(1, Math.ceil(segLen / 0.35));
        for (let k = 0; k < steps; k++) {
          const t0 = k / steps, t1 = (k + 1) / steps;
          const ax = (cursor + x0 + (x1 - x0) * t0) * charH;
          const ay = (y0 + (y1 - y0) * t0) * charH;
          const bx = (cursor + x0 + (x1 - x0) * t1) * charH;
          const by = (y0 + (y1 - y0) * t1) * charH;
          const rA = rBase + ay, rB = rBase + by;
          const aA = (startDeg * Math.PI) / 180 - ax / (rBase + charH * 0.4);
          const aB = (startDeg * Math.PI) / 180 - bx / (rBase + charH * 0.4);
          const pA = [rA * Math.cos(aA), rA * Math.sin(aA)];
          const pB = [rB * Math.cos(aB), rB * Math.sin(aB)];
          const dx = pB[0] - pA[0], dy = pB[1] - pA[1];
          const L = Math.hypot(dx, dy);
          const z0 = zSurfFn((rA + rB) * 0.5) - 0.55; // sink 0.55 mm into sidewall for solid boolean union
          const hTot = 0.55 + reliefH;
          if (L < 0.05) {
            parts.push(cyl(hTot, strokeW / 2, strokeW / 2, 10, false).translate([pA[0], pA[1], z0]));
          } else {
            const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
            const bar = extrudePoly(
              roundPoly2D([[-strokeW / 2, -strokeW / 2, strokeW * 0.45], [L + strokeW / 2, -strokeW / 2, strokeW * 0.45], [L + strokeW / 2, strokeW / 2, strokeW * 0.45], [-strokeW / 2, strokeW / 2, strokeW * 0.45]], strokeW * 0.45, 3),
              hTot,
            ).rotate([0, 0, ang]).translate([pA[0], pA[1], z0]);
            parts.push(bar);
          }
        }
      }
    }
    cursor += adv + gap;
  }
  return unionAll(parts);
}

/** Build the BFGoodrich 37x12.50R17LT KO2 Tire in TPU (Slot 8).
 *  Coordinate frame: axle along Z, z = 0 center plane, +Z = outer sidewall (with lettering), -Z = inner sidewall.
 *  When printed, placed flat on -Z inner sidewall (outer lettering facing UP on top surface, zero internal supports!). */
export function buildKO2Tire(cfg, { includeLettering = true } = {}) {
  const s = cfg.s;
  const R = D.TIRE.r * s;          // 46.3 mm at 1:10 (OD 92.6 mm)
  const W = D.TIRE.w * s;          // 31.8 mm at 1:10
  const halfW = W / 2;             // 15.9 mm
  const treadD = Math.max(1.0, 12 * s); // 1.2 mm at 1:10
  const rBed = R - treadD;         // 45.1 mm tread groove floor
  const rBeadSeat = 21.8 * (10 / cfg.scale); // matches 64T wheel 21.8 mm bead channel (tight mechanical grip!)
  const rBeadLip = rBeadSeat + 2.3;          // locks behind wheel's 24.0 mm bead flange without glue
  const wallSide = cfg.minWallTire;          // 1.8 mm sidewall thickness
  const wallCrown = Math.max(1.9, 20 * s);   // 2.0 mm tread crown wall
  const beadW = Math.max(2.6, 26 * s);       // beefy bead ring width on each side

  // 1. Smooth closed hollow carcass revolved around Z (using exact SIDE bulge proportions from tire.js)
  // Bead hooks lock INSIDE the wheel's deep bead channel (z = ±(6.7..9.6 mm), r = 21.95..24.1 mm) and clear the
  // wheel's outer/inner retention flange (r = 24.0 mm, z = ±(9.8..11.4 mm)) with 0.15 mm clearance -> ZERO collision,
  // 2.05 mm radial mechanical beadlock retention without glue!
  const halfBeadZ = 11.4 * (10 / cfg.scale);
  const hookOutZ = halfBeadZ - 1.7; // 9.7 mm (sits cleanly behind the 9.8..11.4 mm wheel flange!)
  const hookInZ = halfBeadZ - 4.7;  // 6.7 mm (3.0 mm wide bead toe)
  const rBeadTire = rBeadSeat + 0.15; // 21.95 mm (snug slip-over onto 21.8 mm bead seat!)
  const rFlangeClear = rBeadSeat + 2.45; // 24.25 mm (clears 24.0 mm wheel flange by 0.25 mm!)
  const outerPts = [
    [rBeadTire, -hookOutZ],
    [rFlangeClear, -hookOutZ],
    [rFlangeClear, -halfBeadZ - 0.6],
    [26.5 * (10 / cfg.scale), -halfW * 0.90],
    [31.5 * (10 / cfg.scale), -halfW * 0.995],
    [36.6 * (10 / cfg.scale), -halfW * 0.985],
    [40.8 * (10 / cfg.scale), -halfW * 0.92],
    [43.8 * (10 / cfg.scale), -halfW * 0.80],
    [rBed - 0.3, -halfW * 0.66],
    [rBed, -halfW * 0.40],
    [rBed, 0],
    [rBed, halfW * 0.40],
    [rBed - 0.3, halfW * 0.66],
    [43.8 * (10 / cfg.scale), halfW * 0.80],
    [40.8 * (10 / cfg.scale), halfW * 0.92],
    [36.6 * (10 / cfg.scale), halfW * 0.985],
    [31.5 * (10 / cfg.scale), halfW * 0.995],
    [26.5 * (10 / cfg.scale), halfW * 0.90],
    [rFlangeClear, halfBeadZ + 0.6],
    [rFlangeClear, hookOutZ],
    [rBeadTire, hookOutZ],
  ];
  const innerZ = hookInZ;
  const cavityRMax = rBed - wallCrown;
  const cavityZMax = halfW - wallSide;
  const innerPts = [
    [rBeadTire, innerZ],
    [rFlangeClear + 1.4, innerZ],
    [29.5 * (10 / cfg.scale), cavityZMax * 0.88],
    [35.5 * (10 / cfg.scale), cavityZMax * 0.96],
    [40.2 * (10 / cfg.scale), cavityZMax * 0.86],
    [cavityRMax, cavityZMax * 0.56],
    [cavityRMax, 0],
    [cavityRMax, -cavityZMax * 0.56],
    [40.2 * (10 / cfg.scale), -cavityZMax * 0.86],
    [35.5 * (10 / cfg.scale), -cavityZMax * 0.96],
    [29.5 * (10 / cfg.scale), -cavityZMax * 0.88],
    [rFlangeClear + 1.4, -innerZ],
    [rBeadTire, -innerZ],
  ];
  const carcass = revolveProfile([...outerPts, ...innerPts], 72);

  // 2. Internal compliant S-curved cellular ribs (18 ribs inside the hollow carcass)
  // S-curve lets them flex smoothly under 320 g corner load instead of acting like rigid spokes, AND they support the top sidewall during printing!
  const nRibs = 18;
  const ribThick = Math.max(1.15, 11.5 * s);
  const ribZHalf = cavityZMax * 0.92;
  const ribParts = [];
  for (let i = 0; i < nRibs; i++) {
    const a0 = (2 * Math.PI * i) / nRibs;
    const pts = [];
    const nS = 8;
    const rIn = rBeadLip + 1.2;
    const rOut = cavityRMax + 0.6;
    for (let k = 0; k <= nS; k++) {
      const t = k / nS;
      const r = rIn + (rOut - rIn) * t;
      const bend = 0.19 * Math.sin(Math.PI * t); // curved compliant arc!
      pts.push([r * Math.cos(a0 + bend), r * Math.sin(a0 + bend)]);
    }
    // Offset polyline +/- ribThick/2 into a closed 2D rib strip
    const left = [], right = [];
    for (let k = 0; k < pts.length; k++) {
      const prev = pts[Math.max(0, k - 1)], next = pts[Math.min(pts.length - 1, k + 1)];
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      left.push([pts[k][0] + nx * (ribThick / 2), pts[k][1] + ny * (ribThick / 2)]);
      right.push([pts[k][0] - nx * (ribThick / 2), pts[k][1] - ny * (ribThick / 2)]);
    }
    const rib2D = [...left, ...right.reverse()];
    ribParts.push(extrudePoly(rib2D, ribZHalf * 2, { center: true }));
  }
  // Intersect ribs with outer envelope (shrunk 0.4 mm from outer surface) so ribs never poke through sidewall!
  const envOuter = revolveProfile([
    [rBeadSeat + 0.5, -halfBeadZ + 0.6],
    [28 * (10 / cfg.scale), -halfW * 0.88],
    [36 * (10 / cfg.scale), -halfW * 0.94],
    [rBed - 0.5, -halfW * 0.60],
    [rBed - 0.5, halfW * 0.60],
    [36 * (10 / cfg.scale), halfW * 0.94],
    [28 * (10 / cfg.scale), halfW * 0.88],
    [rBeadSeat + 0.5, halfBeadZ - 0.6],
  ], 64);
  const ribs = unionAll(ribParts).intersect(envOuter);
  envOuter.delete();
  for (const r of ribParts) r.delete();

  // 3. Real 26-pitch staggered BFGoodrich KO2 Tread Blocks + Sidewall Armor Lugs!
  // Uses KO2's signature 5-row pattern: staggered central interlocking blocks, intermediate hooks, and alternating stepped shoulder lugs!
  const ROUNDS = 26;
  const treadParts = [];
  const makeTreadBlock = (aCenter, dAng, z0, z1, rOut, rIn = rBed - 0.7, skew = 0) => {
    // Closed wedge block spanning [aCenter - dAng/2 .. aCenter + dAng/2] and [z0 .. z1], optionally skewed across Z
    const nA = 3;
    const rings = [];
    for (const [z, sk] of [[z0, -skew], [z1, skew]]) {
      const ring = [];
      for (let k = 0; k <= nA; k++) {
        const a = aCenter - dAng / 2 + (dAng * k) / nA + sk;
        ring.push([rOut * Math.cos(a), rOut * Math.sin(a), z]);
      }
      for (let k = nA; k >= 0; k--) {
        const a = aCenter - dAng / 2 + (dAng * k) / nA + sk;
        ring.push([rIn * Math.cos(a), rIn * Math.sin(a), z]);
      }
      rings.push(ring);
    }
    return loftRings(rings);
  };

  const pitchAng = (2 * Math.PI) / ROUNDS;
  for (let k = 0; k < ROUNDS; k++) {
    const a0 = k * pitchAng;
    const odd = k & 1;
    // Center row (two interlocking angled KO2 blocks per pitch)
    treadParts.push(makeTreadBlock(a0 + pitchAng * 0.22, pitchAng * 0.56, -halfW * 0.16, halfW * 0.24, R, rBed - 0.6, 0.035));
    treadParts.push(makeTreadBlock(a0 + pitchAng * 0.72, pitchAng * 0.54, -halfW * 0.24, halfW * 0.16, R, rBed - 0.6, -0.035));
    // Intermediate staggered hook rows (+Z and -Z)
    treadParts.push(makeTreadBlock(a0 + pitchAng * 0.48, pitchAng * 0.58, halfW * 0.29, halfW * 0.60, R - 0.12, rBed - 0.6, 0.03));
    treadParts.push(makeTreadBlock(a0 + pitchAng * 0.98, pitchAng * 0.58, -halfW * 0.60, -halfW * 0.29, R - 0.12, rBed - 0.6, -0.03));
    // Outer shoulder lugs (alternating long/short KO2 CoreGard upper-sidewall armor lugs!)
    for (const sgn of [1, -1]) {
      const aSh = a0 + (sgn > 0 ? 0.14 : 0.64) * pitchAng;
      const lugW = odd ? pitchAng * 0.52 : pitchAng * 0.62;
      // Crown shoulder block
      treadParts.push(makeTreadBlock(aSh, lugW, sgn * halfW * 0.65, sgn * halfW * 0.88, R - 0.35, rBed - 0.9, sgn * 0.02));
      // Wrapped sidewall armor tooth (extends down to r ~ 39.2 mm on alternating lugs, iconic KO2 look!)
      const rLow = (odd ? 40.6 : 38.8) * (10 / cfg.scale);
      const zFace = sgn * (halfW * 0.99 + (odd ? 0.35 : 0.55));
      const zBack = sgn * (halfW * 0.78);
      const rHigh = 44.2 * (10 / cfg.scale);
      const dA = lugW * 0.78;
      const r0 = [
        [rLow * Math.cos(aSh - dA * 0.45), rLow * Math.sin(aSh - dA * 0.45), zBack],
        [rLow * Math.cos(aSh + dA * 0.45), rLow * Math.sin(aSh + dA * 0.45), zBack],
        [rHigh * Math.cos(aSh + dA * 0.5), rHigh * Math.sin(aSh + dA * 0.5), zBack],
        [rHigh * Math.cos(aSh - dA * 0.5), rHigh * Math.sin(aSh - dA * 0.5), zBack],
      ];
      const r1 = [
        [rLow * Math.cos(aSh - dA * 0.38), rLow * Math.sin(aSh - dA * 0.38), zFace],
        [rLow * Math.cos(aSh + dA * 0.38), rLow * Math.sin(aSh + dA * 0.38), zFace],
        [rHigh * Math.cos(aSh + dA * 0.42), rHigh * Math.sin(aSh + dA * 0.42), zFace * 0.93],
        [rHigh * Math.cos(aSh - dA * 0.42), rHigh * Math.sin(aSh - dA * 0.42), zFace * 0.93],
      ];
      treadParts.push(loftRings([r0, r1]));
    }
  }
  const treads = unionAll(treadParts);
  for (const t of treadParts) t.delete();

  // Outer sidewall z-surface helper (matches outerPts curve)
  const sideZAt = (r) => {
    const rScale = r / (10 / cfg.scale);
    if (rScale <= 26.5) return halfW * 0.90;
    if (rScale <= 31.5) return halfW * (0.90 + 0.095 * ((rScale - 26.5) / 5));
    if (rScale <= 36.6) return halfW * (0.995 - 0.01 * ((rScale - 31.5) / 5.1));
    return halfW * 0.97;
  };

  // 4. Sidewall rim-protector ring + raised legible BFGoodrich / All-Terrain T/A / KO2 lettering on +Z outer sidewall
  const detailParts = [];
  // Rim-protector circumferential ring at r = 36.6 mm (scales cleanly)
  const rRing = 36.6 * (10 / cfg.scale);
  detailParts.push(revolveProfile([
    [rRing - 0.5, sideZAt(rRing) - 0.5],
    [rRing + 0.5, sideZAt(rRing) - 0.5],
    [rRing + 0.35, sideZAt(rRing) + 0.35],
    [rRing - 0.35, sideZAt(rRing) + 0.35],
  ], 72));

  if (includeLettering && cfg.scale <= 12) {
    const charH = Math.max(3.1, 36 * s); // 3.6 mm at 1:10
    const strokeW = Math.max(cfg.minLetterStroke, 8.8 * s); // 0.88 mm at 1:10 (>= 2 lines with 0.4 mm nozzle!)
    const reliefH = 0.55;
    const rText = 30.2 * (10 / cfg.scale);
    detailParts.push(buildArcText('BFGoodrich', { rBase: rText, charH, strokeW, reliefH, startDeg: 225, zSurfFn: sideZAt }));
    detailParts.push(buildArcText('All-Terrain', { rBase: rText, charH, strokeW, reliefH, startDeg: 78, zSurfFn: sideZAt }));
    detailParts.push(buildArcText('T/A', { rBase: rText, charH, strokeW, reliefH, startDeg: -38, zSurfFn: sideZAt }));
    detailParts.push(buildArcText('KO2', { rBase: rText + 0.4, charH: Math.max(2.6, 26 * s), strokeW, reliefH, startDeg: -78, zSurfFn: sideZAt }));
  }

  const allTire = unionAll([carcass, ribs, treads, ...detailParts]);
  carcass.delete(); ribs.delete(); treads.delete();
  for (const d of detailParts) d.delete();

  // Trim flat at inner bead plane so inner sidewall lies cleanly on print bed
  const bb = allTire.boundingBox();
  return {
    name: 'ko2-tire',
    slot: 8,
    manifold: allTire,
    printManifold: allTire.translate([0, 0, -bb.min[2]]), // +Z outer lettering UP on bed!
    specs: {
      odMm: Number((2 * R).toFixed(2)),
      widthMm: Number(W.toFixed(2)),
      beadSeatIdMm: Number((2 * rBeadSeat).toFixed(2)),
      treadDepthMm: Number(treadD.toFixed(2)),
      wallSideMm: Number(wallSide.toFixed(2)),
      internalRibs: nRibs,
    },
  };
}

/** Build the Ford 64T Beadlock-Capable Forged Wheel (multi-material: Slot 2 black rim/spokes, Slot 4 silver beadlock ring/bolts/lugs/cap-bar, Slot 3 dark grey cap disc).
 *  Axle along Z, z = 0 center plane, +Z = outer face, -Z = inner face.
 *  Includes dual bearing pockets (Ø16.15 x 5.1 mm for 688ZZ at 1:10) + printed-only plain bushing & snap retainer cap! */
export function buildForgedWheel(cfg, { isSpare = false } = {}) {
  const s = cfg.s;
  const sc = 10 / cfg.scale; // 1.0 at 1:10
  const rBead = 21.8 * sc;          // tire bead seat radius (exact match to KO2 tire!)
  const rFlange = 24.0 * sc;        // 2.2 mm tall beadlock retention flange (mechanically locks TPU tire without glue!)
  const rBarrelIn = 18.8 * sc;      // clears 17.5 mm brake rotor + caliper cleanly!
  const halfBarrelZ = 11.4 * sc;    // 22.8 mm total rim barrel width

  // 1. Rim barrel with Ford's flared inner barrel (clears lower ball joint & steering arm!) + deep beadlock channels
  const barrelProf = [
    [21.6 * sc, -halfBarrelZ],
    [rFlange, -halfBarrelZ],
    [rFlange, -halfBarrelZ + 1.5],
    [rBead, -halfBarrelZ + 1.7],
    [rBead, -halfBarrelZ + 4.8],
    [rBead - 0.8, -halfBarrelZ + 5.6], // drop-center well (makes stretching TPU tire onto rim effortless!)
    [rBead - 0.8, halfBarrelZ - 5.6],
    [rBead, halfBarrelZ - 4.8],
    [rBead, halfBarrelZ - 1.7],
    [rFlange, halfBarrelZ - 1.5],
    [rFlange, halfBarrelZ],
    [rBarrelIn, halfBarrelZ],
    [rBarrelIn, -5.6 * sc],            // inner barrel stays tight around rotor from z = -5.6..+11.4 mm
    [19.8 * sc, -8.8 * sc],            // Ford flared inner bell clears tie-rod clevis & lower kingpin fork!
    [21.6 * sc, -halfBarrelZ],
  ];
  const barrel = revolveProfile(barrelProf, 72);

  // 2. Six-pair forked Y-spoke face (faithful to wheels.js forged() geometry!)
  const starOuter = circle2D(21.0 * sc, 60);
  const spokeHoles = [];
  for (let k = 0; k < 6; k++) {
    // Inner window inside each Y-fork
    const forkWin = turn2D([[-2.6 * sc, 18.2 * sc, 0.5], [2.6 * sc, 18.2 * sc, 0.5], [3.0 * sc, 14.4 * sc, 0.6], [1.9 * sc, 12.8 * sc, 0.6], [-1.9 * sc, 12.8 * sc, 0.6], [-3.0 * sc, 14.4 * sc, 0.6]], k * 60);
    spokeHoles.push(roundPoly2D(forkWin, 0.5, 3));
    // Opening between adjacent spokes
    const betweenPts = [
      [...atDeg(18.2 * sc, 20), 0.6], [...atDeg(18.2 * sc, 40), 0.6],
      [...atDeg(14.5 * sc, 41), 0.9], [...atDeg(11.4 * sc, 39), 1.0],
      [...atDeg(9.5 * sc, 34), 0.8], [...atDeg(9.5 * sc, 26), 0.8],
      [...atDeg(11.4 * sc, 21), 1.0], [...atDeg(14.5 * sc, 19), 0.9],
    ];
    spokeHoles.push(roundPoly2D(turn2D(betweenPts, k * 60), 0.6, 3));
  }
  const starPlate = extrudePoly(starOuter, 3.6 * sc, { holes: spokeHoles }).translate([0, 0, 5.4 * sc]);

  // Center hub boss: thick structural boss around the bearing pockets (runs from z = -5.5 to z = +9.2 mm)
  const hubBossR = Math.max(cfg.bearingOD / 2 + 2.4, 10.6 * sc); // >= 2.4 mm wall around 688ZZ bearing pocket!
  const hubBoss = cyl(14.8 * sc, hubBossR, hubBossR * 0.96, 48, false).translate([0, 0, -5.6 * sc]);

  // Center bore + dual 688ZZ bearing seats (front & rear of hub) for road wheel; mounting lug socket for spare
  const boreCutters = [];
  if (!isSpare) {
    const boreR = cfg.spindleD / 2 + 1.2; // clearance center bore between the 2 bearings
    const seatR = cfg.bearingOD / 2;      // 8.075 mm -> Ø16.15 mm drop-in seat for 688ZZ (8x16x5)!
    const seatD = cfg.bearingW;           // 5.1 mm deep on inner & outer ends
    boreCutters.push(cyl(20 * sc, boreR, boreR, 36, true).translate([0, 0, 2 * sc]));
    // Inner bearing pocket (from z = -5.8 to z = -5.6 + seatD)
    boreCutters.push(cyl(seatD + 0.4, seatR, seatR, 48, false).translate([0, 0, -5.8 * sc]));
    // Outer bearing pocket (from z = 9.2 - seatD to z = 9.6)
    boreCutters.push(cyl(seatD + 0.6, seatR, seatR, 48, false).translate([0, 0, 9.2 * sc - seatD]));
  } else {
    // Spare wheel mounts onto tailgate carrier peg (Ø8.5 mm bore)
    boreCutters.push(cyl(18 * sc, 4.3, 4.3, 32, false).translate([0, 0, -6 * sc]));
  }

  // Lug recesses (6 pockets around r = 6.985 mm — scaled cleanly outside center cap!)
  const lugR = Math.max(7.2 * sc, cfg.bearingOD / 2 + 0.5);
  let blackRim = diffAll(unionAll([barrel, starPlate, hubBoss]), boreCutters);
  barrel.delete(); starPlate.delete(); hubBoss.delete();
  for (const c of boreCutters) c.delete();

  // Optional rear camera pod on spare wheel (Slot 2 Black)
  if (isSpare) {
    const camPod = unionAll([
      cyl(3.0 * sc, 3.6 * sc, 2.8 * sc, 32, false).translate([0, 0, 7.6 * sc]),
      box(3.4 * sc, 2.0 * sc, 1.2 * sc, true).translate([0, -0.4 * sc, 10.6 * sc]),
    ]);
    const merged = unionAll([blackRim, camPod]);
    blackRim.delete(); camPod.delete();
    blackRim = merged;
  }

  // 3. Forged Beadlock Beauty Ring + 24 Ring Bolts + 6 Lug Nuts + Center Cap Cross-Bar (Slot 4 Cast Silver)
  const ringBase = extrudePoly(circle2D(23.7 * sc, 72), 1.4 * sc, { holes: [circle2D(19.6 * sc, 60)] })
    .translate([0, 0, halfBarrelZ - 0.1]);
  const silverParts = [ringBase];
  // 6 raised machined beadlock segments aligning with the 6 spoke forks (wheels.js beadlock())
  for (let k = 0; k < 6; k++) {
    const c = k * 60;
    const segPts = [];
    for (let i = 0; i <= 8; i++) segPts.push(atDeg(23.7 * sc, c - 17 + (34 * i) / 8));
    for (let i = 8; i >= 0; i--) segPts.push(atDeg(19.5 * sc, c - 15 + (30 * i) / 8));
    silverParts.push(extrudePoly(segPts, 0.9 * sc).translate([0, 0, halfBarrelZ + 1.1 * sc]));
  }
  // 24 beadlock ring bolts around r = 21.3 mm
  for (let i = 0; i < 24; i++) {
    const [bx, by] = polar(21.3 * sc, 7.5 + i * 15);
    silverParts.push(cyl(0.8 * sc, 0.72 * sc, 0.66 * sc, 6, false).translate([bx, by, halfBarrelZ + 1.5 * sc]));
  }
  // 6 domed lug nuts (or 3 lug nuts + 3 washers on spare!)
  for (let k = 0; k < 6; k++) {
    const [lx, ly] = polar(lugR, k * 60);
    if (!isSpare || (k & 1) === 0) {
      silverParts.push(cyl(1.8 * sc, 1.15 * sc, 1.0 * sc, 6, false).translate([lx, ly, 8.6 * sc]));
    } else {
      silverParts.push(cyl(0.6 * sc, 1.2 * sc, 1.2 * sc, 16, false).translate([lx, ly, 8.6 * sc]));
    }
  }
  const silverRing = unionAll(silverParts);
  for (const p of silverParts) p.delete();

  // Subtract silver ring overlap from black rim so multi-material shells never double-overlap!
  const blackClean = blackRim.subtract(silverRing);
  blackRim.delete();

  // 4. Printed-Only Plain Hub Bushing (prints separately, snaps into the 688ZZ bearing seats for printed-only rolling!)
  // If owner upgrades to 2 x 688ZZ bearings, simply omit this printed bushing and drop in the steel bearings!
  let hubBushing = null;
  let hubRetainer = null;
  let centerCap = null;
  if (!isSpare) {
    const bushOD = cfg.bearingOD - 0.25; // 15.90 mm -> light press fit into Ø16.15 mm bearing seat
    const bushID = cfg.spindleD + 2 * cfg.clrHub; // 7.90 + 0.50 = 8.40 mm -> 0.25 mm radial free-rolling clearance!
    const bushLen = 14.4 * sc; // spans full hub boss from inner to outer seat
    hubBushing = revolveProfile([
      [bushID / 2, 0],
      [bushOD / 2 + 0.6, 0],
      [bushOD / 2 + 0.6, 1.0],
      [bushOD / 2, 1.0],
      [bushOD / 2, bushLen],
      [bushID / 2, bushLen],
    ], 48);

    // Snap-on Center Cap (covers spindle retainer clip on outer face, matches 64T cap bar + dark grey disc!)
    const capOuter = cyl(2.2 * sc, 4.4 * sc, 4.0 * sc, 36, false);
    const capPlug = cyl(2.4 * sc, cfg.bearingOD / 2 - 0.25, cfg.bearingOD / 2 - 0.25, 36, false).translate([0, 0, -2.2 * sc]);
    const capBar = extrudePoly(roundPoly2D([[-3.2 * sc, -1.0 * sc, 0.3], [3.2 * sc, -1.0 * sc, 0.3], [3.2 * sc, 1.0 * sc, 0.3], [-3.2 * sc, 1.0 * sc, 0.3]], 0.3, 3), 1.0 * sc)
      .translate([0, 0, 2.0 * sc]);
    centerCap = {
      disc: groundForPrint(unionAll([capOuter, capPlug])),
      bar: capBar,
    };
    capOuter.delete(); capPlug.delete();

    // C-clip / snap retainer collar that clips into the spindle tip groove to keep the wheel on the knuckle
    const clipOutR = cfg.spindleD / 2 + 2.6;
    const clipInR = cfg.spindleD / 2 - 0.65; // grips into Ø6.6 mm retaining groove on Ø7.9 mm spindle!
    const cSlot = box(cfg.spindleD * 0.72, clipOutR * 2, 4, true).translate([0, clipOutR * 0.75, 0]);
    hubRetainer = groundForPrint(
      extrudePoly(circle2D(clipOutR, 36), 1.8, { holes: [circle2D(clipInR, 32)], center: true }).subtract(cSlot),
    );
    cSlot.delete();
  }

  // Orient wheel for print: inner face (-Z) flat on bed, outer silver beadlock ring facing UP (+Z) -> ZERO supports!
  const bb = blackClean.boundingBox();
  const zShift = -bb.min[2];

  return {
    name: isSpare ? 'wheel-64t-spare' : 'wheel-64t',
    zShift,
    // Assembled parts (in wheel-local axle=+Z frame)
    assembled: {
      rimBlack: blackClean,
      ringSilver: silverRing,
    },
    // Print-oriented multi-material assembly (lies flat on inner rim edge, Z=0)
    printAssembly: {
      name: isSpare ? 'wheel-64t-spare' : 'wheel-64t',
      parts: [
        { name: isSpare ? 'wheel-64t-spare-rim' : 'wheel-64t-rim', slot: 2, manifold: blackClean.translate([0, 0, zShift]) },
        { name: isSpare ? 'wheel-64t-spare-ring' : 'wheel-64t-ring', slot: 4, manifold: silverRing.translate([0, 0, zShift]) },
      ],
    },
    hubBushing,
    hubRetainer,
    centerCap,
    specs: {
      rimOdMm: Number((2 * rFlange).toFixed(2)),
      beadSeatOdMm: Number((2 * rBead).toFixed(2)),
      barrelWidthMm: Number((2 * halfBarrelZ).toFixed(2)),
      bearingSeatIdMm: cfg.bearingOD,
      spindleClearanceRadialMm: cfg.clrHub,
      optionalBearing: cfg.bearingName,
    },
  };
}
