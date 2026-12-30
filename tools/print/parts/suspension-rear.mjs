// Stage 2: Working Rear Solid Axle + 5-Link Suspension (4 Control Links + Panhard Track Bar) + Rear FOX 3.1 Piggyback Shocks.
// Exact pivot coordinates imported read-only from site/garage/bronco-raptor/rig.js (REAR & TRAVEL).
// Reuses the exact same Ø7.90 mm hub spindle / 688ZZ bearing seat geometry as the front knuckles so all 4 road wheels swap freely!
import * as R from '../../../site/garage/bronco-raptor/rig.js';
import * as D from '../../../site/garage/bronco-raptor/dims.js';
import {
  box, cyl, sphere, unionAll, diffAll, extrudePoly, revolveProfile,
  rodBetween, hollowRodBetween, sweepBeam, roundPoly2D, roundRect2D, circle2D,
  helicalSpring, groundForPrint, frameMatrix,
  vAdd, vSub, vMul, vLen, vNorm, vLerp,
} from '../lib/cad.mjs';

/** Compute exact rear PETG-HF coil spring parameters for target sprung wheel load per rear corner (N at wheel). */
export function sizeRearSpring(cfg, wheelLoadN = 2.65) {
  const s = cfg.s;
  const droopLen = R.rearAxle(-R.TRAVEL.rear.droop, -R.TRAVEL.rear.droop)['shock+'] * s; // 82.33 mm at 1:10
  const restLen = R.rearAxle(0, 0)['shock+'] * s;                                        // 59.14 mm at 1:10
  const bumpLen = R.rearAxle(R.TRAVEL.rear.bump, R.TRAVEL.rear.bump)['shock+'] * s;      // 49.10 mm at 1:10
  const stroke = droopLen - bumpLen;                                                     // 33.23 mm at 1:10
  const droopDefl = droopLen - restLen;                                                  // 23.19 mm at 1:10
  const mr = stroke / (R.TRAVEL.rear.all * s);                                           // 0.934 motion ratio!
  const shockForceRestN = wheelLoadN / mr;                                               // ~2.84 N along shock at rest
  const kTarget = shockForceRestN / droopDefl;                                           // ~0.122 N/mm

  // Available spring length between perches (reserve 15.5 mm total for top/bottom eyes & perches -> bumpSpace = 33.6 mm!)
  const seatReserve = 15.5 * (10 / cfg.scale);
  const freeLen = droopLen - seatReserve + 0.6; // 67.4 mm at 1:10
  const bumpSpace = bumpLen - seatReserve;      // 33.6 mm at 1:10
  const od = cfg.springOD;                      // 13.8 mm at 1:10
  const G_PETG = 550; // MPa nominal effective FDM PETG-HF shear modulus
  const activeTurns = 8.5;
  let lo = 1.4, hi = 3.0;
  for (let i = 0; i < 30; i++) {
    const d = (lo + hi) / 2;
    const Dm = od - d;
    const k = (G_PETG * (d ** 4)) / (8 * (Dm ** 3) * activeTurns);
    if (k < kTarget) lo = d; else hi = d;
  }
  const wireD = Number(((lo + hi) / 2).toFixed(2));
  const meanR = (od - wireD) / 2;
  const kActual = (G_PETG * (wireD ** 4)) / (8 * ((2 * meanR) ** 3) * activeTurns);
  const solidH = (activeTurns + 1.5) * wireD;
  const fBump = kActual * stroke;
  const C = (2 * meanR) / wireD;
  const Kw = (4 * C - 1) / (4 * C - 4) + 0.615 / C;
  const peakShearMPa = Kw * (8 * fBump * (2 * meanR)) / (Math.PI * (wireD ** 3));

  // Recommended drop-in steel compression spring (music wire G = 79300 MPa, OD = 12.0 mm, fits our 14.4 mm spring cups!)
  const steelOD = Number((12.0 * (10 / cfg.scale)).toFixed(1));
  const steelNa = 11.5;
  const steelWireExact = ((kTarget * 8 * ((steelOD - 0.7) ** 3) * steelNa) / 79300) ** 0.25;
  const steelWireStd = Number((Math.round(steelWireExact * 10) / 10).toFixed(1));
  const steelRateNmm = Number(((79300 * (steelWireStd ** 4)) / (8 * ((steelOD - steelWireStd) ** 3) * steelNa)).toFixed(3));
  const steelFreeLen = Math.round(freeLen);

  return {
    droopLen: Number(droopLen.toFixed(2)),
    restLen: Number(restLen.toFixed(2)),
    bumpLen: Number(bumpLen.toFixed(2)),
    stroke: Number(stroke.toFixed(2)),
    motionRatio: Number(mr.toFixed(3)),
    wheelLoadN: Number(wheelLoadN.toFixed(2)),
    shockForceRestN: Number(shockForceRestN.toFixed(2)),
    kTargetNmm: Number(kTarget.toFixed(3)),
    kActualNmm: Number(kActual.toFixed(3)),
    freeLen: Number(freeLen.toFixed(2)),
    bumpSpace: Number(bumpSpace.toFixed(2)),
    odMm: Number(od.toFixed(2)),
    meanR: Number(meanR.toFixed(2)),
    wireD,
    activeTurns,
    solidHeightMm: Number(solidH.toFixed(2)),
    coilBindMarginMm: Number((bumpSpace - solidH).toFixed(2)),
    peakShearMPa: Number(peakShearMPa.toFixed(1)),
    recommendedSteelSpring: {
      spec: `${steelWireStd} mm wire × ${steelOD} mm OD × ${steelFreeLen} mm free length (music wire / 304 steel, ~${steelNa} active coils)`,
      wireD: steelWireStd,
      odMm: steelOD,
      freeLenMm: steelFreeLen,
      rateNmm: steelRateNmm,
    },
  };
}

function clevisFork(center, axis, openDir, { earGap, earThick, earR, boreR, depth }) {
  const uAxis = vNorm(axis);
  const dot = openDir[0] * uAxis[0] + openDir[1] * uAxis[1] + openDir[2] * uAxis[2];
  const uOpen = vNorm(vSub(openDir, vMul(uAxis, dot)));
  const mat = frameMatrix(center, uAxis, uOpen);
  const halfSpan = earGap / 2 + earThick / 2;
  const makeEar = (zOff) => {
    const c = cyl(earThick, earR, earR, 28, true);
    const stem = box(earR * 2, depth, earThick, true).translate([0, -depth / 2, 0]);
    const hole = cyl(earThick + 1.0, boreR, boreR, 24, true);
    const ear = unionAll([c, stem]).subtract(hole).translate([0, 0, zOff]);
    c.delete(); stem.delete(); hole.delete();
    return ear;
  };
  const e1 = makeEar(halfSpan), e2 = makeEar(-halfSpan);
  const out = unionAll([e1, e2]).transform(mat);
  e1.delete(); e2.delete();
  return out;
}

/** Build the complete rear solid axle assembly, 5 links, and rear FOX 3.1 piggyback coil-over shocks at ride height! */
export function buildRearSuspensionParts(cfg, { wheelLoadN = 2.65 } = {}) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const X = D.WHEELBASE * s; // 294.9 mm at 1:10
  const RR = R.REAR;
  const P = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s];

  const boreMainR = cfg.pinMainD / 2 + cfg.clrPivot;
  const boreRollR = cfg.pinMainD / 2 + cfg.clrPivot + 0.05; // extra +0.05 mm radial freedom on 5-link bushings for smooth cross-axle articulation!
  const eyeWall = Math.max(cfg.minWallStructural, 1.85);
  const eyeOutR = boreRollR + eyeWall;

  // =========================================================================
  // 1. SOLID REAR AXLE HOUSING + DUAL SPINDLES (Slot 2 Black) + CAST ALU DIFF COVER (Slot 4 Silver)
  // =========================================================================
  const hubZ = D.TIRE.rear * s;      // 94.3 mm
  const hubCollarZ = hubZ - 5.9 * sc; // 88.4 mm (0.3 mm axial clearance to wheel inner hub boss at 88.7 mm!)
  const spindleEndZ = hubZ + 9.7 * sc;
  const grooveZ0 = hubZ + 6.9 * sc, grooveZ1 = hubZ + 8.8 * sc;

  // Main axle tube (Ø9.4 mm sturdy solid tube spanning z = -88.4..+88.4) + dual integral spindles matching front knuckles!
  const halfAxleProf = (sgn) => {
    const prof = [
      [0, 0],
      [4.9 * sc, 0],
      [4.7 * sc, 78.0 * sc],
      [7.8 * sc, 82.0 * sc],
      [7.8 * sc, hubCollarZ - 1.2],
      [5.8 * sc, hubCollarZ],
      [cfg.spindleD / 2, hubCollarZ],
      [cfg.spindleD / 2, grooveZ0],
      [cfg.spindleD / 2 - 0.75, grooveZ0],
      [cfg.spindleD / 2 - 0.75, grooveZ1],
      [cfg.spindleD / 2, grooveZ1],
      [cfg.spindleD / 2, spindleEndZ - 0.6],
      [cfg.spindleD / 2 - 0.6, spindleEndZ],
      [0, spindleEndZ],
    ];
    let m = revolveProfile(prof, 40);
    if (sgn < 0) m = m.rotate([180, 0, 0]);
    return m.translate([X, 0, 0]);
  };
  const tubeL = halfAxleProf(1);
  const tubeR = halfAxleProf(-1);

  // Central Dana-style differential pumpkin + forward pinion nose (centered slightly at z = +1.4 mm per gear-rear.js)
  const diffZ = 1.4 * sc;
  const pumpkin = unionAll([
    sphere(12.2 * sc, 32).scale([0.92, 1.05, 0.96]).translate([X - 1.0 * sc, 0, diffZ]),
    // Forward pinion snout toward R.REAR.pinion [261.9, 2.6, 2.0]
    rodBetween([X - 6 * sc, 0.5 * sc, diffZ], [X - 24 * sc, 2.2 * sc, 2.0 * sc], 6.4 * sc, 4.2 * sc, 28),
  ]);

  // Axle-side clevis brackets for lower links, upper links, shocks, track bar, and bump pads
  const axleBrackets = [];
  const axleCuts = [];
  for (const sgn of [1, -1]) {
    const S = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s * sgn];
    const lowOut = S(RR.lowerOut);   // [287.9, -5.8, ±50.0]
    const upOut = S(RR.upperOut);    // [289.1, 14.8, ±28.5]
    const sFoot = S(RR.shockFoot);   // [283.7, -13.6, ±70.0]

    // Lower link ears under tube (pin axis along Z)
    axleBrackets.push(
      clevisFork(lowOut, [0, 0, 1], [-1, 0, 0], { earGap: 6.7, earThick: 2.5, earR: 3.9, boreR: boreMainR, depth: 8.5 }),
      box(10.0 * sc, 9.0 * sc, 11.0 * sc, true).translate([X - 1.0, -3.5 * sc, lowOut[2]]),
    );
    // Upper link towers above tube beside pumpkin (pin axis along Z)
    axleBrackets.push(
      clevisFork(upOut, [0, 0, 1], [-1, 0, 0], { earGap: 6.1, earThick: 2.4, earR: 3.6, boreR: boreMainR, depth: 9.0 }),
      box(10.5 * sc, 13.0 * sc, 10.0 * sc, true).translate([X - 2.0, 7.5 * sc, upOut[2]]),
    );
    // Rear shock lower clevis hanging forward-below tube (pin axis along X!)
    axleBrackets.push(
      clevisFork(sFoot, [1, 0, 0], [0, 1, 0], { earGap: 6.3, earThick: 2.5, earR: 3.6, boreR: boreMainR, depth: 6.0 }),
      box(11.0 * sc, 12.0 * sc, 8.5 * sc, true).translate([X - 4.0, -6.5 * sc, sFoot[2]]),
    );
    // Bump stop landing pad on top of axle tube at [X+0.6, 5.4, ±56.6]
    axleBrackets.push(box(7.5 * sc, 2.2 * sc, 7.0 * sc, true).translate([X + 0.6 * sc, 5.2 * sc, 56.6 * sc * sgn]));

    axleCuts.push(
      rodBetween(vAdd(lowOut, [0, 0, -9]), vAdd(lowOut, [0, 0, 9]), boreMainR, boreMainR, 24),
      rodBetween(vAdd(upOut, [0, 0, -9]), vAdd(upOut, [0, 0, 9]), boreMainR, boreMainR, 24),
      rodBetween(vAdd(sFoot, [-8, 0, 0]), vAdd(sFoot, [8, 0, 0]), boreMainR, boreMainR, 24),
      box(9.5, 9.5, 6.7, true).translate(lowOut),
      box(8.5, 8.5, 6.1, true).translate(upOut),
      box(6.3, 8.5, 8.5, true).translate(sFoot),
      // Optional M3 spindle tip screw hole
      cyl(9, 1.35, 1.35, 20, false).rotate([sgn < 0 ? 180 : 0, 0, 0]).translate([X, 0, (spindleEndZ - 8.8) * sgn]),
    );
  }
  // Track bar axle clevis on passenger side at RR.track[1] = [308.4, 4.2, -65.5] (pin axis along X!)
  const trackAxle = P(RR.track[1]);
  axleBrackets.push(
    clevisFork(trackAxle, [1, 0, 0], [0, 0, 1], { earGap: 6.1, earThick: 2.5, earR: 3.6, boreR: boreMainR, depth: 6.5 }),
    box(13.0 * sc, 8.0 * sc, 9.0 * sc, true).translate([X + 6.5 * sc, 2.0 * sc, trackAxle[2]]),
  );
  axleCuts.push(
    rodBetween(vAdd(trackAxle, [-8, 0, 0]), vAdd(trackAxle, [8, 0, 0]), boreMainR, boreMainR, 24),
    box(6.1, 8.5, 8.5, true).translate(trackAxle),
  );

  // Cast Aluminium Octagonal Differential Cover with cooling fins + Raptor 'R' badge (Slot 4 Cast Silver, multi-colour on axle!)
  const octPts = roundPoly2D([
    [-6.6 * sc, -13.0 * sc, 1.5], [6.6 * sc, -13.0 * sc, 1.5],
    [11.0 * sc, -8.2 * sc, 1.5], [11.0 * sc, 8.2 * sc, 1.5],
    [6.6 * sc, 13.0 * sc, 1.5], [-6.6 * sc, 13.0 * sc, 1.5],
    [-11.0 * sc, 8.2 * sc, 1.5], [-11.0 * sc, -8.2 * sc, 1.5],
  ], 1.4, 4);
  const diffCoverParts = [
    extrudePoly(octPts, 3.2 * sc).rotate([0, 90, 0]).translate([X + 5.2 * sc, 0, diffZ]),
    extrudePoly(octPts.map(([a, b]) => [a * 0.78, b * 0.78]), 2.6 * sc).rotate([0, 90, 0]).translate([X + 7.6 * sc, 0, diffZ]),
  ];
  // 5 horizontal cooling fins on driver's half of diff cover
  for (let i = -2; i <= 2; i++) {
    diffCoverParts.push(box(2.0 * sc, 1.1 * sc, 5.2 * sc, true).translate([X + 10.6 * sc, i * 2.5 * sc, diffZ + 3.8 * sc]));
  }
  // Raised Raptor 'R' circular badge on passenger half of cover (Ø4.8 mm ring + bold R relief!)
  diffCoverParts.push(
    extrudePoly(circle2D(2.5 * sc, 24), 1.0 * sc, { holes: [circle2D(1.8 * sc, 20)] }).rotate([0, 90, 0]).translate([X + 10.0 * sc, -2.5 * sc, diffZ - 4.2 * sc]),
    box(1.0 * sc, 2.4 * sc, 0.85 * sc, true).translate([X + 10.5 * sc, -2.5 * sc, diffZ - 3.6 * sc]),
  );
  // Subtle rear brake rotors & calipers inside wheel barrels (z = ±89.6..91.2 mm, matching front!)
  for (const sgn of [1, -1]) {
    diffCoverParts.push(
      extrudePoly(circle2D(14.8 * sc, 48), 1.5 * sc, { holes: [circle2D(11.4 * sc, 36)] }).translate([X, 0, sgn > 0 ? 89.6 * sc : -91.1 * sc]),
      box(4.0 * sc, 7.6 * sc, 4.4 * sc, true).translate([X + 12.6 * sc, 0, 89.2 * sc * sgn]),
    );
    // Attach rotor cleanly to axle backing flange at X + 11.5 mm
    axleBrackets.push(box(8.5 * sc, 5.0 * sc, 2.4 * sc, true).translate([X + 7.5 * sc, 0, 85.2 * sc * sgn]));
  }
  const diffCoverSilver = unionAll(diffCoverParts);
  for (const p of diffCoverParts) p.delete();

  const axleBlackRaw = diffAll(unionAll([tubeL, tubeR, pumpkin, ...axleBrackets]), axleCuts);
  const axleBlack = axleBlackRaw.subtract(diffCoverSilver);
  axleBlackRaw.delete(); tubeL.delete(); tubeR.delete(); pumpkin.delete();
  for (const m of [...axleBrackets, ...axleCuts]) m.delete();

  // =========================================================================
  // 2. FIVE CONTROL LINKS (2 Lower, 2 Upper, 1 Track Bar — Slot 2 Charcoal Black)
  // =========================================================================
  const makeLink = (pA, pB, pinAxis, eyeW, { windowed = false, radius = 2.0 } = {}) => {
    const uAxis = vNorm(pinAxis);
    const eyeA = hollowRodBetween(vSub(pA, vMul(uAxis, eyeW / 2)), vAdd(pA, vMul(uAxis, eyeW / 2)), eyeOutR, boreRollR, 28);
    const eyeB = hollowRodBetween(vSub(pB, vMul(uAxis, eyeW / 2)), vAdd(pB, vMul(uAxis, eyeW / 2)), eyeOutR, boreRollR, 28);
    const dir = vNorm(vSub(pB, pA));
    const L = vLen(vSub(pB, pA));
    let beam;
    if (windowed) {
      // Iconic Raptor boxed lower control arm with 3 lightening windows!
      const mat = frameMatrix(pA, dir, [0, 1, 0]);
      const armBox = extrudePoly(roundRect2D(5.2 * sc, 7.6 * sc, 1.0, 4), L - 5.0).translate([0, 0, 2.5]);
      // 3 thru-windows along X (width of bar)
      const wins = [0.28, 0.52, 0.74].map((t) =>
        box(8.0, 3.6 * sc, 10.5 * sc, true).translate([0, 0, L * t]),
      );
      beam = diffAll(armBox, wins).transform(mat);
      armBox.delete();
      for (const w of wins) w.delete();
    } else {
      beam = rodBetween(vAdd(pA, vMul(dir, 2.5)), vSub(pB, vMul(dir, 2.5)), radius, radius, 20);
    }
    const cuts = [
      rodBetween(vSub(pA, vMul(uAxis, 8)), vAdd(pA, vMul(uAxis, 8)), boreRollR, boreRollR, 24),
      rodBetween(vSub(pB, vMul(uAxis, 8)), vAdd(pB, vMul(uAxis, 8)), boreRollR, boreRollR, 24),
    ];
    const out = diffAll(unionAll([eyeA, eyeB, beam]), cuts);
    eyeA.delete(); eyeB.delete(); beam.delete();
    for (const c of cuts) c.delete();
    return out;
  };

  const lowerLinkL = makeLink(P(RR.lowerIn), P(RR.lowerOut), [0, 0, 1], 6.0, { windowed: true });
  const lowerLinkR = makeLink([RR.lowerIn[0] * s, RR.lowerIn[1] * s, -RR.lowerIn[2] * s], [RR.lowerOut[0] * s, RR.lowerOut[1] * s, -RR.lowerOut[2] * s], [0, 0, 1], 6.0, { windowed: true });
  const upperLinkL = makeLink(P(RR.upperIn), P(RR.upperOut), [0, 0, 1], 5.4, { radius: 1.9 });
  const upperLinkR = makeLink([RR.upperIn[0] * s, RR.upperIn[1] * s, -RR.upperIn[2] * s], [RR.upperOut[0] * s, RR.upperOut[1] * s, -RR.upperOut[2] * s], [0, 0, 1], 5.4, { radius: 1.9 });
  const trackBar = makeLink(P(RR.track[0]), P(RR.track[1]), [1, 0, 0], 5.4, { radius: 1.95 });

  // =========================================================================
  // 3. REAR FOX 3.1 PIGGYBACK COIL-OVER SHOCKS + TUNED PETG-HF REAR SPRINGS
  // =========================================================================
  const springSpec = sizeRearSpring(cfg, wheelLoadN);
  const sFootL = P(RR.shockFoot); // [283.7, -13.6, 70.0]
  const sHeadL = P(RR.shockHead); // [273.5, 41.8, 52.0]
  const Hrest = springSpec.restLen; // 59.14 mm
  const shockDirL = vNorm(vSub(sHeadL, sFootL));
  const shockMatL = frameMatrix(sFootL, shockDirL, [1, 0, 0]);

  const bodyR = cfg.shockBodyOD / 2;         // 4.0 mm
  const pistonR = cfg.shockRodD / 2;         // 1.9 mm
  const boreShockR = pistonR + cfg.clrSlide; // 2.18 mm
  const seatCupOutR = springSpec.odMm / 2 + 1.4;
  const seatCupInR = springSpec.odMm / 2 + 0.35;
  const shockEyeW = 5.6;

  // Rear FOX 3.1 is INVERTED relative to front (per gear-rear.js!):
  // - Upper body (mounted to frame tower at shockHead) carries the black main tube + signature FOX ORANGE head & piggyback reservoir!
  // - Lower rod (mounted to axle at shockFoot) carries the lower spring perch cup + silver shaft telescoping UP into the upper body!
  // Spring spans from lower cup (z = 6.5 mm from foot) to upper cup (z = H - 8.5 mm from foot):
  //   - At droop (82.3 mm): space = 82.3 - 15.0 = 67.3 mm (matches 67.4 mm freeLen!)
  //   - At rest (59.1 mm): space = 44.1 mm
  //   - At bump (49.1 mm): space = 34.1 mm > 23.2 mm solidH (10.9 mm coil-bind clearance!)
  const lowCupZ = 6.5 * sc;
  const topCupLocalZ = Hrest - 8.5 * sc; // 50.6 mm
  const upperBodyLen = 40.0 * sc;        // telescopes smoothly over entire 33.2 mm stroke!
  const lowerRodLen = 45.0 * sc;         // at droop (82.3 mm), still engages 10.7 mm inside upper body!

  // Rear shock upper assembly in truck frame (Driver +Z): Black main body tube + Orange FOX piggyback head/reservoir!
  const rTopBodyLocal = unionAll([
    cyl(upperBodyLen, bodyR, bodyR, 36, false).translate([0, 0, Hrest - 4.0 * sc - upperBodyLen]),
    revolveProfile([
      [bodyR - 0.2, topCupLocalZ + 2.6],
      [seatCupOutR, topCupLocalZ + 1.2],
      [seatCupOutR, topCupLocalZ - 2.4],
      [seatCupInR, topCupLocalZ - 2.4],
      [seatCupInR, topCupLocalZ],
      [bodyR - 0.2, topCupLocalZ],
    ], 40),
  ]);
  const rTopBore = cyl(upperBodyLen + 2, boreShockR, boreShockR, 32, false).translate([0, 0, Hrest - 7.0 * sc - upperBodyLen]);
  const rTopBlackRaw = rTopBodyLocal.subtract(rTopBore);
  rTopBodyLocal.delete(); rTopBore.delete();

  // Signature FOX Orange piggyback head & side reservoir hanging forward (-X) off the top of the rear shock!
  const rHeadEye = hollowRodBetween(vAdd(sHeadL, [-shockEyeW / 2, 0, 0]), vAdd(sHeadL, [shockEyeW / 2, 0, 0]), 3.5, boreMainR, 28);
  const rHeadCap = rodBetween(sHeadL, vSub(sHeadL, vMul(shockDirL, 8.5 * sc)), 3.5 * sc, 4.5 * sc, 32);
  const resTop = vAdd(vSub(sHeadL, vMul(shockDirL, 7.5 * sc)), [-9.5 * sc, -1.0 * sc, 0.5 * sc]);
  const resBot = vSub(resTop, vMul(shockDirL, 21.0 * sc));
  const rBridge = rodBetween(vSub(sHeadL, vMul(shockDirL, 6.5 * sc)), resTop, 2.7 * sc, 2.7 * sc, 20);
  const rReservoir = rodBetween(resTop, resBot, 3.3 * sc, 3.3 * sc, 28);
  const rHeadEyeCut = rodBetween(vAdd(sHeadL, [-7, 0, 0]), vAdd(sHeadL, [7, 0, 0]), boreMainR, boreMainR, 24);
  const rTopOrangeL = unionAll([rHeadEye, rHeadCap, rBridge, rReservoir]).subtract(rHeadEyeCut);
  rHeadEye.delete(); rHeadCap.delete(); rBridge.delete(); rReservoir.delete(); rHeadEyeCut.delete();

  const rTopBlackL = rTopBlackRaw.transform(shockMatL).subtract(rTopOrangeL);
  rTopBlackRaw.delete();

  // Rear shock lower assembly (Driver +Z): Silver telescoping rod + lower eye + lower spring cup
  const rLowLocal = unionAll([
    cyl(lowerRodLen, pistonR, pistonR, 28, false).translate([0, 0, 3.5 * sc]),
    revolveProfile([
      [pistonR - 0.2, lowCupZ - 2.2],
      [seatCupOutR, lowCupZ - 0.6],
      [seatCupOutR, lowCupZ + 2.4],
      [seatCupInR, lowCupZ + 2.4],
      [seatCupInR, lowCupZ],
      [pistonR - 0.2, lowCupZ],
    ], 40),
  ]);
  const rFootEye = hollowRodBetween(vAdd(sFootL, [-shockEyeW / 2, 0, 0]), vAdd(sFootL, [shockEyeW / 2, 0, 0]), 3.3, boreMainR, 28);
  const rFootNeck = rodBetween(sFootL, vAdd(sFootL, vMul(shockDirL, 5.5 * sc)), 2.6, 3.2, 24);
  const rFootCut = rodBetween(vAdd(sFootL, [-7, 0, 0]), vAdd(sFootL, [7, 0, 0]), boreMainR, boreMainR, 24);
  const rLowRodL = unionAll([rLowLocal.transform(shockMatL), rFootEye, rFootNeck]).subtract(rFootCut);
  rLowLocal.delete(); rFootEye.delete(); rFootNeck.delete(); rFootCut.delete();

  // Rear PETG-HF helical spring (free for printing, compressed at rest for assembled render)
  const rSpringFree = helicalSpring({
    meanR: springSpec.meanR,
    wireD: springSpec.wireD,
    freeLen: springSpec.freeLen,
    activeTurns: springSpec.activeTurns,
    segsPerTurn: 20,
    wireSegs: 10,
  });
  const rSpringRestL = helicalSpring({
    meanR: springSpec.meanR,
    wireD: springSpec.wireD,
    freeLen: topCupLocalZ - lowCupZ,
    activeTurns: springSpec.activeTurns,
    segsPerTurn: 18,
    wireSegs: 8,
  }).translate([0, 0, lowCupZ]).transform(shockMatL);

  // Clean upright printable versions of rear shock upper & lower parts!
  const rTopPrintBlack = (() => {
    const t = unionAll([
      cyl(upperBodyLen, bodyR, bodyR, 36, false).translate([0, 0, 7.5]),
      revolveProfile([
        [bodyR - 0.2, 10.5],
        [seatCupOutR, 12.0],
        [seatCupOutR, 15.2],
        [seatCupInR, 15.2],
        [seatCupInR, 12.8],
        [bodyR - 0.2, 12.8],
      ], 40),
    ]);
    const b = cyl(upperBodyLen + 2, boreShockR, boreShockR, 32, false).translate([0, 0, 10.5]);
    const res = t.subtract(b);
    t.delete(); b.delete();
    return res;
  })();
  const rTopPrintOrange = (() => {
    const eye = hollowRodBetween([-shockEyeW / 2, 0, 3.5], [shockEyeW / 2, 0, 3.5], 3.5, boreMainR, 28);
    const cap = cyl(5.0, 3.6, 4.4, 32, false).translate([0, 0, 3.5]);
    const bridge = rodBetween([0, 0, 7.0], [-9.5 * sc, 0, 7.0], 2.7 * sc, 2.7 * sc, 20);
    const resCyl = cyl(21.0 * sc, 3.3 * sc, 3.3 * sc, 28, false).translate([-9.5 * sc, 0, 5.5]);
    const cut = rodBetween([-7, 0, 3.5], [7, 0, 3.5], boreMainR, boreMainR, 24);
    const res = unionAll([eye, cap, bridge, resCyl]).subtract(cut);
    eye.delete(); cap.delete(); bridge.delete(); resCyl.delete(); cut.delete();
    return res;
  })();
  const rLowPrintUpright = (() => {
    const eye = hollowRodBetween([-shockEyeW / 2, 0, 3.3], [shockEyeW / 2, 0, 3.3], 3.3, boreMainR, 28);
    const neck = cyl(4.0, 2.6, 3.2, 24, false).translate([0, 0, 3.3]);
    const cup = revolveProfile([
      [0, 6.2],
      [seatCupOutR, 7.2],
      [seatCupOutR, 10.2],
      [seatCupInR, 10.2],
      [seatCupInR, 7.8],
      [pistonR, 7.8],
      [pistonR, 7.8 + lowerRodLen],
      [0, 7.8 + lowerRodLen],
    ], 40);
    const cut = rodBetween([-7, 0, 3.3], [7, 0, 3.3], boreMainR, boreMainR, 24);
    const res = unionAll([eye, neck, cup]).subtract(cut);
    eye.delete(); neck.delete(); cup.delete(); cut.delete();
    return res;
  })();

  // Mirror axle-relative left shock to right (-Z) in truck frame
  const mirrorTruckZ = (m) => m.mirror([0, 0, 1]);

  return {
    springSpec,
    assembled: {
      axleBlack,
      diffCoverSilver,
      lowerLinkL,
      lowerLinkR,
      upperLinkL,
      upperLinkR,
      trackBar,
      shockTopBlackL: rTopBlackL,
      shockTopOrangeL: rTopOrangeL,
      shockLowRodL: rLowRodL,
      springRestL: rSpringRestL,
      shockTopBlackR: mirrorTruckZ(rTopBlackL),
      shockTopOrangeR: mirrorTruckZ(rTopOrangeL),
      shockLowRodR: mirrorTruckZ(rLowRodL),
      springRestR: mirrorTruckZ(rSpringRestL),
    },
    print: {
      // Axle prints flat on its rear diff side (spindles horizontal along Y -> high bending strength along axle axis!)
      axlePrintAssembly: (() => {
        const b = axleBlack.rotate([90, 0, 0]);
        const sv = diffCoverSilver.rotate([90, 0, 0]);
        const minZ = Math.min(b.boundingBox().min[2], sv.boundingBox().min[2]);
        const cx = (b.boundingBox().min[0] + b.boundingBox().max[0]) / 2;
        const cy = (b.boundingBox().min[1] + b.boundingBox().max[1]) / 2;
        const bOut = b.translate([-cx, -cy, -minZ]);
        const svOut = sv.translate([-cx, -cy, -minZ]);
        b.delete(); sv.delete();
        return { black: bOut, silver: svOut };
      })(),
      lowerLink: groundForPrint(lowerLinkL, [0, 0, 0]), // lies flat on Z side face (windows straight vertical -> zero supports!)
      upperLink: groundForPrint(upperLinkL, [0, 0, 0]),
      trackBar: groundForPrint(trackBar, [90, 0, 0]),
      shockTopBlack: rTopPrintBlack,
      shockTopOrange: rTopPrintOrange,
      shockLowRod: rLowPrintUpright,
      springFree: groundForPrint(rSpringFree),
    },
  };
}
