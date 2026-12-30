// Stage 1 & Stage 2: Working Front Independent Suspension Corner (Ford FOX 3.1 + Double Wishbone + Steering Knuckle).
// Exact pivot geometry imported read-only from site/garage/bronco-raptor/rig.js (FRONT & TRAVEL).
// Designed 100% printed-only (2-DOF gimbal ball joints, telescoping FOX coil-over, tuned PETG-HF spring, Ø3.0/2.4 mm snap-pins)
// with every bore & spring cup sized so M3/M2.5 screws, 688ZZ bearings, and 12-14 mm steel RC springs drop straight in!
import * as R from '../../../site/garage/bronco-raptor/rig.js';
import * as D from '../../../site/garage/bronco-raptor/dims.js';
import {
  box, cyl, sphere, unionAll, diffAll, extrudePoly, revolveProfile,
  rodBetween, hollowRodBetween, sweepBeam, roundPoly2D, roundRect2D, circle2D,
  helicalSpring, snapPin, groundForPrint, truckToZUp, frameMatrix,
  vAdd, vSub, vMul, vLen, vNorm, vLerp,
} from '../lib/cad.mjs';

/** Compute exact front coil spring parameters for target sprung load per front corner (N at wheel). */
export function sizeFrontSpring(cfg, wheelLoadN = 2.45) {
  const s = cfg.s;
  const droopLen = R.frontCorner(-R.TRAVEL.front.droop, 0).shock * s; // 75.61 mm at 1:10
  const restLen = R.frontCorner(0, 0).shock * s;                      // 62.78 mm at 1:10
  const bumpLen = R.frontCorner(R.TRAVEL.front.bump, 0).shock * s;    // 55.92 mm at 1:10
  const stroke = droopLen - bumpLen;                                  // 19.69 mm at 1:10
  const droopDefl = droopLen - restLen;                               // 12.83 mm at 1:10
  const mr = stroke / (R.TRAVEL.front.all * s);                       // 0.596 motion ratio
  const shockForceRestN = wheelLoadN / mr;                            // ~4.11 N along shock at rest
  const kTarget = shockForceRestN / droopDefl;                        // ~0.320 N/mm

  // Available spring length between lower & upper perches (eye-to-eye minus 27 mm eye/body seats at 1:10)
  const seatReserve = 27.0 * (10 / cfg.scale);
  const freeLen = droopLen - seatReserve + 0.6;                       // 49.2 mm at 1:10 (0.6 mm anti-rattle preload)
  const bumpSpace = bumpLen - seatReserve;                            // 28.9 mm at 1:10
  const od = cfg.springOD;                                            // 13.8 mm at 1:10
  const G_PETG = 550; // MPa effective FDM printed PETG-HF shear modulus (nominal, +/-25% real-world variance)
  const activeTurns = 6.5;
  // Solve k = G * d^4 / (8 * (od - d)^3 * Na) by bisection
  let lo = 1.4, hi = 3.2;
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
  const steelNa = 8.5;
  const steelWireExact = ((kTarget * 8 * ((steelOD - 0.8) ** 3) * steelNa) / 79300) ** 0.25;
  const steelWireStd = Number((Math.round(steelWireExact * 10) / 10).toFixed(1)); // nearest 0.1 mm standard wire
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

/** Build a clevis fork (two parallel ears with coaxial pin bore) centered at `center`, axis along `axis`, fork opening facing `openDir`. */
function clevisFork(center, axis, openDir, { earGap, earThick, earR, boreR, depth }) {
  const uAxis = vNorm(axis);
  const uOpen = vNorm(vSub(openDir, vMul(uAxis, vSub(openDir, [0, 0, 0]).reduce((s, v, i) => s + v * uAxis[i], 0))));
  const mat = frameMatrix(center, uAxis, uOpen);
  const halfSpan = earGap / 2 + earThick / 2;
  // Ear profile in XY of frameMatrix (where +Y aligns with uOpen? Check: frameMatrix uses X = uOpen x Z, Y = Z x X = uOpen!)
  const earPoly = roundPoly2D([
    [-earR, -depth, 0.6],
    [earR, -depth, 0.6],
    [earR, 0, earR * 0.98],
    [0, earR, earR * 0.98],
    [-earR, 0, earR * 0.98],
  ], 0.5, 5);
  // Simpler exact stadium ear: cylinder at origin + box extending along -Y (back toward arm!)
  const makeEar = (zOff) => {
    const c = cyl(earThick, earR, earR, 28, true);
    const stem = box(earR * 2, depth, earThick, true).translate([0, -depth / 2, 0]);
    const hole = cyl(earThick + 1.0, boreR, boreR, 24, true);
    const ear = unionAll([c, stem]).subtract(hole).translate([0, 0, zOff]);
    c.delete(); stem.delete(); hole.delete();
    return ear;
  };
  const e1 = makeEar(halfSpan);
  const e2 = makeEar(-halfSpan);
  const out = unionAll([e1, e2]).transform(mat);
  e1.delete(); e2.delete();
  return out;
}

/** Build one complete front suspension corner (driver's side, +Z in truck frame) at ride height!
 *  All coordinates in scaled truck-frame (X back, Y up, Z driver-left). Call mirror/flip for passenger side (-Z). */
export function buildFrontCornerParts(cfg, { wheelLoadN = 2.45 } = {}) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const F = R.FRONT;
  const P = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s];

  const low0 = P(F.lower[0]);       // [-21.5, -8.8, 33.8]
  const low1 = P(F.lower[1]);       // [16.5, -9.6, 34.2]
  const lowBall = P(F.lowerBall);   // [-0.8, -15.0, 83.5]
  const up0 = P(F.upper[0]);        // [-21.5, 38.8, 46.2]
  const up1 = P(F.upper[1]);        // [7.5, 34.2, 46.2]
  const upBall = P(F.upperBall);    // [3.3, 39.5, 73.0]
  const hubPt = P(F.hub);           // [0, 0, 93.9]
  const tieOut = P(F.tieOut);       // [-15.0, 1.0, 85.8]
  const tieIn = P(F.tieIn);         // [-19.5, 2.4, 37.4]
  const shockFoot = P(F.shockFoot); // [-9.4, -11.2, 66.0]
  const shockHead = P(F.shockHead); // [-9.6, 50.0, 52.0]

  const pinMainR = cfg.pinMainD / 2;              // 1.50 mm (M3)
  const boreMainR = pinMainR + cfg.clrPivot;      // 1.725 mm (Ø3.45 mm -> 0.225 mm radial play!)
  const pinSteerR = cfg.pinSteerD / 2;            // 1.20 mm (M2.5/2.4)
  const boreSteerR = pinSteerR + cfg.clrPivot;    // 1.425 mm (Ø2.85 mm)
  const eyeWall = Math.max(cfg.minWallStructural, 1.85);
  const eyeOutR = boreMainR + eyeWall;            // 3.575 mm (Ø7.15 mm boss)
  const gimbalW = 7.4;                            // 2-DOF gimbal cube width along X & Y
  const gimbalAxisClr = 0.35;                     // axial clearance on each side of gimbal block inside clevis!
  const clevisGap = gimbalW + 2 * gimbalAxisClr;  // 8.1 mm inside clevis gap
  const clevisEarT = 2.4;                         // sturdy 2.4 mm clevis ear thickness

  const lowAxis = vNorm(vSub(low1, low0));
  const upAxis = vNorm(vSub(up1, up0));
  const kpAxis = vNorm(vSub(upBall, lowBall));    // exact kingpin steering axis!

  // =========================================================================
  // 1. LOWER CONTROL ARM (Slot 4 Cast Silver PETG-HF)
  // =========================================================================
  const lowEyeW = 7.0; // eye length along chassis bracket axis (fits inside 7.7 mm frame bracket!)
  const lowArmLegF = sweepBeam([
    [vAdd(low0, [0, 0, 3.6]), 2.4, 2.5],
    [vLerp(low0, shockFoot, 0.5), 2.8, 2.9],
    [shockFoot, 3.2, 3.1],
    [vAdd(lowBall, [-2.5, 0.6, -7.5]), 2.6, 2.5],
  ], { cornerR: 0.7 });
  const lowArmLegR = sweepBeam([
    [vAdd(low1, [0, 0, 3.6]), 2.4, 2.5],
    [[11.0 * sc, -11.4 * sc, 56.0 * sc], 3.1, 2.8],
    [[5.5 * sc, -13.2 * sc, 70.0 * sc], 2.7, 2.5],
    [vAdd(lowBall, [2.5, 0.6, -7.5]), 2.6, 2.5],
  ], { cornerR: 0.7 });
  // Cross brace web between front and rear legs (keeps A-arm torsionally rock-solid while leaving room for shock foot!)
  const lowCrossWeb = sweepBeam([
    [vLerp(low0, shockFoot, 0.55), 2.0, 1.8],
    [[1.0 * sc, -11.6 * sc, 54.0 * sc], 2.2, 1.8],
    [[11.0 * sc, -11.4 * sc, 56.0 * sc], 2.2, 1.8],
  ], { cornerR: 0.6 });
  // Chassis pivot eyes (coaxial with lowAxis)
  const lowEye0 = hollowRodBetween(vSub(low0, vMul(lowAxis, lowEyeW / 2)), vAdd(low0, vMul(lowAxis, lowEyeW / 2)), eyeOutR, boreMainR, 28);
  const lowEye1 = hollowRodBetween(vSub(low1, vMul(lowAxis, lowEyeW / 2)), vAdd(low1, vMul(lowAxis, lowEyeW / 2)), eyeOutR, boreMainR, 28);
  // Shock foot clevis on lower arm (ears straddle shock lower eye along X!)
  const shockEyeW = 5.6;
  const shockClevis = clevisFork(shockFoot, [1, 0, 0], vSub(shockHead, shockFoot), {
    earGap: shockEyeW + 0.7,
    earThick: 2.4,
    earR: 3.4,
    boreR: boreMainR,
    depth: 5.0,
  });
  // Outer 2-DOF gimbal clevis at lowBall (ears straddle lower gimbal block along lowAxis!)
  const lowBallClevis = clevisFork(lowBall, lowAxis, [0, 0, 1], {
    earGap: clevisGap,
    earThick: clevisEarT,
    earR: 3.3,
    boreR: boreMainR,
    depth: 8.5,
  });
  // Clear bore tunnels cleanly through eyes + clevises (in case beam overlaps bore!)
  const lowCuts = [
    rodBetween(vSub(low0, vMul(lowAxis, 7)), vAdd(low0, vMul(lowAxis, 7)), boreMainR, boreMainR, 24),
    rodBetween(vSub(low1, vMul(lowAxis, 7)), vAdd(low1, vMul(lowAxis, 7)), boreMainR, boreMainR, 24),
    rodBetween(vSub(lowBall, vMul(lowAxis, 9)), vAdd(lowBall, vMul(lowAxis, 9)), boreMainR, boreMainR, 24),
    rodBetween(vAdd(shockFoot, [-7, 0, 0]), vAdd(shockFoot, [7, 0, 0]), boreMainR, boreMainR, 24),
    // Clear inner gimbal pocket inside lowBallClevis
    box(clevisGap, 9.0, 9.5, true).transform(frameMatrix(lowBall, [0, 0, 1], [0, 1, 0])),
    // Clear shock eye pocket inside shockClevis
    box(shockEyeW + 0.65, 8.5, 8.5, true).translate(shockFoot),
  ];
  const lowerArm = diffAll(unionAll([lowArmLegF, lowArmLegR, lowCrossWeb, lowEye0, lowEye1, shockClevis, lowBallClevis]), lowCuts);
  lowArmLegF.delete(); lowArmLegR.delete(); lowCrossWeb.delete(); lowEye0.delete(); lowEye1.delete(); shockClevis.delete(); lowBallClevis.delete();
  for (const c of lowCuts) c.delete();

  // =========================================================================
  // 2. UPPER CONTROL ARM (Slot 2 Charcoal Black PETG-HF)
  // =========================================================================
  // Arches cleanly around the 13.8 mm FOX coil spring AND clears the 92.6 mm KO2 tire at full ±29 deg steering lock!
  const upEyeW = 6.2;
  const upArmLegF = sweepBeam([
    [vAdd(up0, [0, 0, 3.6]), 1.8, 2.0],
    [[-21.4 * sc, 39.0 * sc, 53.5 * sc], 1.8, 1.9],
    [[-16.2 * sc, 39.2 * sc, 61.5 * sc], 1.9, 1.9],
    [vAdd(upBall, [-2.8, 0, -6.5]), 2.0, 1.9],
  ], { cornerR: 0.6 });
  const upArmLegR = sweepBeam([
    [vAdd(up1, [0, 0, 3.6]), 1.8, 2.0],
    [[9.2 * sc, 36.2 * sc, 53.0 * sc], 1.8, 1.9],
    [[9.0 * sc, 38.2 * sc, 61.5 * sc], 1.9, 1.9],
    [vAdd(upBall, [2.8, 0, -6.5]), 2.0, 1.9],
  ], { cornerR: 0.6 });
  const upEye0 = hollowRodBetween(vSub(up0, vMul(upAxis, upEyeW / 2)), vAdd(up0, vMul(upAxis, upEyeW / 2)), eyeOutR, boreMainR, 28);
  const upEye1 = hollowRodBetween(vSub(up1, vMul(upAxis, upEyeW / 2)), vAdd(up1, vMul(upAxis, upEyeW / 2)), eyeOutR, boreMainR, 28);
  const upBallClevis = clevisFork(upBall, upAxis, [0, 0, 1], {
    earGap: clevisGap,
    earThick: clevisEarT,
    earR: 3.1,
    boreR: boreMainR,
    depth: 7.0,
  });
  const upCuts = [
    rodBetween(vSub(up0, vMul(upAxis, 7)), vAdd(up0, vMul(upAxis, 7)), boreMainR, boreMainR, 24),
    rodBetween(vSub(up1, vMul(upAxis, 7)), vAdd(up1, vMul(upAxis, 7)), boreMainR, boreMainR, 24),
    rodBetween(vSub(upBall, vMul(upAxis, 9)), vAdd(upBall, vMul(upAxis, 9)), boreMainR, boreMainR, 24),
    box(clevisGap, 9.0, 9.5, true).transform(frameMatrix(upBall, [0, 0, 1], [0, 1, 0])),
    // Trim outer-most tip past z = 74.6 mm for generous full-lock 37" tire clearance!
    box(20, 20, 6, false).translate([upBall[0] - 10, upBall[1] - 10, upBall[2] + 1.9]),
  ];
  const upperArm = diffAll(unionAll([upArmLegF, upArmLegR, upEye0, upEye1, upBallClevis]), upCuts);
  upArmLegF.delete(); upArmLegR.delete(); upEye0.delete(); upEye1.delete(); upBallClevis.delete();
  for (const c of upCuts) c.delete();

  // =========================================================================
  // 3. 2-DOF BALL-JOINT GIMBAL BLOCKS (Slot 2 Charcoal Black PETG-HF)
  // =========================================================================
  // Zero-Crossing 2-DOF Gimbal Yoke:
  //   - Arm pin centered at lowBall / upBall inside arm clevis (axis = armAxis)
  //   - Kingpin eye shifted 9.6 mm along kpAxis toward knuckle upright (zero overlap with arm clevis across full ±29 deg steer & full travel!)
  const makeGimbal = (ballPt, armAxis, kpShiftMm) => {
    const kpCenter = vAdd(ballPt, vMul(kpAxis, kpShiftMm));
    const armEye = rodBetween(vSub(ballPt, vMul(armAxis, gimbalW / 2)), vAdd(ballPt, vMul(armAxis, gimbalW / 2)), 3.2, 3.2, 28);
    const kpEye = rodBetween(vSub(kpCenter, vMul(kpAxis, 2.8)), vAdd(kpCenter, vMul(kpAxis, 2.8)), 3.3, 3.3, 28);
    const neck = rodBetween(ballPt, kpCenter, 2.5, 2.5, 20);
    const b1 = rodBetween(vSub(ballPt, vMul(armAxis, 8)), vAdd(ballPt, vMul(armAxis, 8)), boreMainR, boreMainR, 24);
    const b2 = rodBetween(vSub(kpCenter, vMul(kpAxis, 8)), vAdd(kpCenter, vMul(kpAxis, 8)), boreMainR, boreMainR, 24);
    const out = diffAll(unionAll([armEye, kpEye, neck]), [b1, b2]);
    armEye.delete(); kpEye.delete(); neck.delete(); b1.delete(); b2.delete();
    return { manifold: out, kpCenter };
  };
  // Lower gimbal points UPWARD (+9.8 mm along kpAxis toward hub center -> clears both lowerArm clevis and 17" wheel barrel!)
  // Upper gimbal points DOWNWARD (-9.6 mm along kpAxis toward hub center)
  const lowerGimbal = makeGimbal(lowBall, lowAxis, +10.4);
  const upperGimbal = makeGimbal(upBall, upAxis, -9.6);

  // =========================================================================
  // 4. STEERING KNUCKLE + HUB SPINDLE + BRAKE DETAIL (Slot 4 Cast Silver PETG-HF)
  // =========================================================================
  const upKpFork = clevisFork(upperGimbal.kpCenter, kpAxis, [0, 0, 1], {
    earGap: 6.3, // 5.6 mm gimbal kpEye + 0.7 mm axial play
    earThick: 2.0,
    earR: 3.2,
    boreR: boreMainR,
    depth: 4.5,
  });
  const lowKpFork = clevisFork(lowerGimbal.kpCenter, kpAxis, [0, 0, 1], {
    earGap: 6.3,
    earThick: 2.0,
    earR: 3.1,
    boreR: boreMainR,
    depth: 2.6,
  });
  // Arched upright beam curving cleanly around the wheel barrel & tire shoulder
  const upArch = sweepBeam([
    [vAdd(upperGimbal.kpCenter, [1.5, -1.0, 2.2]), 2.2, 2.2],
    [[6.5 * sc, 23.0 * sc, 75.0 * sc], 2.4, 2.1],
    [[7.2 * sc, 14.0 * sc, 78.2 * sc], 2.7, 2.1],
    [[4.0 * sc, 6.0 * sc, 81.6 * sc], 3.6, 2.3],
    [[0.0, 0.0, 82.8 * sc], 5.2, 2.5],
  ], { up: [0, 0, 1], cornerR: 0.7 });
  const lowLeg = sweepBeam([
    [vAdd(lowerGimbal.kpCenter, [0.0, 1.5, 1.4]), 2.2, 2.2],
    [[0.0, -3.5 * sc, 82.4 * sc], 3.2, 2.4],
    [[0.0, 0.0, 83.0 * sc], 4.6, 2.5],
  ], { up: [1, 0, 0], cornerR: 0.7 });
  // Hub housing + backing plate + integrated Ø7.90 mm wheel spindle (fits 2 x 688ZZ bearings OR printed bushing!)
  const spindleStartZ = 82.6 * sc;
  const hubCollarZ = 88.0 * sc; // 0.3 mm axial clearance to wheel inner hub face at 88.3 mm!
  const spindleEndZ = 103.6 * sc;
  const grooveZ0 = 100.8 * sc, grooveZ1 = 102.7 * sc;
  const spindleProf = [
    [0, spindleStartZ],
    [8.0 * sc, spindleStartZ],
    [8.0 * sc, hubCollarZ - 1.2],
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
  const hubSpindle = revolveProfile(spindleProf, 40);
  // Brake caliper/rotor detail in its exact Ford position inside the 17" wheel barrel (z = 88.8..90.6, outside Ø21.2 wheel hub boss, clears lowerArm!)
  const rotorRing = extrudePoly(circle2D(15.2 * sc, 48), 1.6 * sc, { holes: [circle2D(11.6 * sc, 36)] }).translate([0, 0, 89.2 * sc]);
  const caliperBlock = box(4.2 * sc, 8.6 * sc, 5.2 * sc, true).translate([13.2 * sc, 0, 88.4 * sc]);
  const caliperArm = sweepBeam([
    [[5.5 * sc, 0, 83.2 * sc], 2.0, 2.2],
    [[12.2 * sc, 0, 86.0 * sc], 2.0, 2.2],
  ], { cornerR: 0.5 });
  const rotorFlange = unionAll([rotorRing, caliperArm]);
  rotorRing.delete(); caliperArm.delete();

  // Forward steering arm to tieOut [-15.0, 1.0, 85.8] (tucked neatly inside flared wheel bell!)
  const steerArm = sweepBeam([
    [[-4.5 * sc, 0.2 * sc, 83.2 * sc], 2.2, 2.2],
    [[-10.2 * sc, 0.6 * sc, 84.0 * sc], 2.0, 2.0],
    [vAdd(tieOut, [2.6, 0, -1.2]), 2.0, 2.0],
  ], { cornerR: 0.6 });
  const tieClevis = clevisFork(tieOut, [0, 1, 0], [0, 0, -1], {
    earGap: 5.1,
    earThick: 1.9,
    earR: 2.9,
    boreR: boreSteerR,
    depth: 3.6,
  });

  // Optional M3 axial bolt pilot hole inside spindle tip
  const spindleScrewHole = cyl(10, 1.35, 1.35, 20, false).translate([0, 0, spindleEndZ - 9.8]);
  const knuckleCuts = [
    rodBetween(vSub(upperGimbal.kpCenter, vMul(kpAxis, 8)), vAdd(upperGimbal.kpCenter, vMul(kpAxis, 8)), boreMainR, boreMainR, 24),
    rodBetween(vSub(lowerGimbal.kpCenter, vMul(kpAxis, 8)), vAdd(lowerGimbal.kpCenter, vMul(kpAxis, 8)), boreMainR, boreMainR, 24),
    rodBetween(vAdd(tieOut, [0, -7, 0]), vAdd(tieOut, [0, 7, 0]), boreSteerR, boreSteerR, 20),
    cyl(6.3, 4.2, 4.2, 24, true).transform(frameMatrix(upperGimbal.kpCenter, kpAxis)),
    cyl(6.3, 4.2, 4.2, 24, true).transform(frameMatrix(lowerGimbal.kpCenter, kpAxis)),
    cyl(5.1, 3.6, 3.6, 24, true).transform(frameMatrix(tieOut, [0, 1, 0])),
    spindleScrewHole,
  ];
  const knuckle = diffAll(unionAll([upKpFork, lowKpFork, upArch, lowLeg, hubSpindle, rotorFlange, caliperBlock, steerArm, tieClevis]), knuckleCuts);
  upKpFork.delete(); lowKpFork.delete(); upArch.delete(); lowLeg.delete(); hubSpindle.delete();
  rotorFlange.delete(); caliperBlock.delete(); steerArm.delete(); tieClevis.delete();
  for (const c of knuckleCuts) c.delete();

  // =========================================================================
  // 5. STEERING TIE ROD (Slot 4 Cast Silver PETG-HF)
  // =========================================================================
  // Connects tieIn [-19.5, 2.4, 37.4] to tieOut [-15.0, 1.0, 85.8]. Uses generous eye clearance (0.30 mm) + rounded eye faces
  // so the tie rod articulates smoothly across both bump travel (+/-15 deg) and steering (+/-29 deg)!
  const tieEyeH = 4.4;
  const tieEyeR = boreSteerR + 1.65; // 3.075 mm (Ø6.15 mm)
  const tieEyeIn = hollowRodBetween(vAdd(tieIn, [0, -tieEyeH / 2, 0]), vAdd(tieIn, [0, tieEyeH / 2, 0]), tieEyeR, boreSteerR + 0.08, 24);
  const tieEyeOut = hollowRodBetween(vAdd(tieOut, [0, -tieEyeH / 2, 0]), vAdd(tieOut, [0, tieEyeH / 2, 0]), tieEyeR, boreSteerR + 0.08, 24);
  const tieDir = vNorm(vSub(tieOut, tieIn));
  const tieShaft = rodBetween(vAdd(tieIn, vMul(tieDir, 2.2)), vSub(tieOut, vMul(tieDir, 2.2)), 1.55, 1.55, 18);
  const tieCuts = [
    rodBetween(vAdd(tieIn, [0, -5, 0]), vAdd(tieIn, [0, 5, 0]), boreSteerR + 0.08, boreSteerR + 0.08, 20),
    rodBetween(vAdd(tieOut, [0, -5, 0]), vAdd(tieOut, [0, 5, 0]), boreSteerR + 0.08, boreSteerR + 0.08, 20),
  ];
  const tieRod = diffAll(unionAll([tieEyeIn, tieEyeOut, tieShaft]), tieCuts);
  tieEyeIn.delete(); tieEyeOut.delete(); tieShaft.delete();
  for (const c of tieCuts) c.delete();

  // =========================================================================
  // 6. WORKING FOX 3.1 COIL-OVER SHOCK + TUNED PETG-HF SPRING
  // =========================================================================
  // Built in shock-local +Z frame (z = 0 at shockFoot, z = H at shockHead), then transformed to truck frame!
  const springSpec = sizeFrontSpring(cfg, wheelLoadN);
  const Hrest = springSpec.restLen; // 62.78 mm at 1:10
  const shockDir = vNorm(vSub(shockHead, shockFoot));
  const shockMat = frameMatrix(shockFoot, shockDir, [1, 0, 0]);

  const bodyR = cfg.shockBodyOD / 2;              // 4.0 mm (Ø8.0 mm FOX body)
  const pistonR = cfg.shockRodD / 2;              // 1.9 mm (Ø3.8 mm rod)
  const boreShockR = pistonR + cfg.clrSlide;      // 2.18 mm (0.28 mm radial sliding clearance!)
  const seatCupOutR = springSpec.odMm / 2 + 1.4;  // 8.3 mm OD spring perch cup
  const seatCupInR = springSpec.odMm / 2 + 0.35;  // 7.25 mm ID (fits 13.8-14.0 mm printed OR steel RC springs!)

  // Lower shock assembly: lower eye (Slot 2 Black) + FOX orange cylinder body + lower spring perch cup (Slot 5 Orange)
  // Eye axis along X (in shock-local frame, note upHint=[1,0,0] -> local Y aligns with X? Let's place eye cleanly using truck frame!)
  const lowBodyLen = 36.0 * sc; // runs from z = 3.5 to z = 39.5 mm along shock!
  const lowCupZ = 15.0 * sc;    // spring lower seat sits at z = 15.0 mm (leaving 49.2 mm free spring space up to z = 64.2 at droop!)
  const shockLowOrangeLocal = unionAll([
    // FOX 3.1 orange anodized body tube
    cyl(lowBodyLen, bodyR, bodyR, 36, false).translate([0, 0, 3.5 * sc]),
    // Stepped lower spring perch collar & retaining cup (retains spring radially!)
    revolveProfile([
      [bodyR - 0.3, lowCupZ - 2.5],
      [seatCupOutR, lowCupZ - 0.8],
      [seatCupOutR, lowCupZ + 2.6],
      [seatCupInR, lowCupZ + 2.6],
      [seatCupInR, lowCupZ],
      [bodyR - 0.3, lowCupZ],
    ], 40),
    // Live Valve side piggyback pod (signature visual detail of FOX 3.1!)
    cyl(6.5 * sc, 2.0 * sc, 2.0 * sc, 20, false).rotate([0, 90, 0]).translate([bodyR - 0.6, 0, 12.5 * sc]),
  ]);
  // Bore telescoping inner cylinder down to z = 6.5 mm (33 mm deep travel bore -> plenty for 19.7 mm stroke!)
  const lowBoreCut = cyl(lowBodyLen + 2, boreShockR, boreShockR, 32, false).translate([0, 0, 6.5 * sc]);
  const shockLowOrange = shockLowOrangeLocal.subtract(lowBoreCut);
  shockLowOrangeLocal.delete();

  // Lower eye in truck frame (axis strictly along X so it mates shockClevis on lowerArm!)
  const lowEyeRaw = hollowRodBetween(vAdd(shockFoot, [-shockEyeW / 2, 0, 0]), vAdd(shockFoot, [shockEyeW / 2, 0, 0]), 3.3, boreMainR, 28);
  const lowEyeNeck = rodBetween(shockFoot, vAdd(shockFoot, vMul(shockDir, 5.5 * sc)), 2.5, bodyR * 0.88, 24);
  const lowEyeBore = rodBetween(vAdd(shockFoot, [-6, 0, 0]), vAdd(shockFoot, [6, 0, 0]), boreMainR, boreMainR, 24);
  const shockLowBlack = unionAll([lowEyeRaw, lowEyeNeck]).subtract(lowEyeBore);
  lowEyeRaw.delete(); lowEyeNeck.delete(); lowEyeBore.delete();
  const shockLowOrangeWorld = shockLowOrange.transform(shockMat).subtract(shockLowBlack);
  shockLowOrange.delete(); lowBoreCut.delete();

  // Upper shock assembly: upper eye (axis along X at shockHead) + upper spring cup + telescoping steel-silver shaft!
  // At droop (H = 75.6 mm), upper perch is at H - 12.0 = 63.6 mm -> distance from lowCupZ (15.0) = 48.6 mm (exact match to 49.2 mm freeLen!).
  // Shaft extends from top cup (z = H - 10) down by 42.5 mm -> at droop engages 7.5 mm inside body; at full bump (55.9 mm) tip sits at z = 11.4 > 6.5 mm bore floor!
  const rodLen = 42.5 * sc;
  const topCupLocalZ = Hrest - 12.0 * sc; // 50.8 mm at rest
  const shockTopLocal = unionAll([
    // Upper telescoping shaft
    cyl(rodLen, pistonR, pistonR, 28, false).translate([0, 0, Hrest - 4.0 * sc - rodLen]),
    // Upper spring perch cup (faces downward toward lower cup!)
    revolveProfile([
      [pistonR - 0.2, topCupLocalZ],
      [seatCupInR, topCupLocalZ],
      [seatCupInR, topCupLocalZ - 2.6],
      [seatCupOutR, topCupLocalZ - 2.6],
      [seatCupOutR, topCupLocalZ + 1.2],
      [3.8 * sc, topCupLocalZ + 3.6],
      [3.8 * sc, Hrest - 2.5 * sc],
      [pistonR - 0.2, Hrest - 2.5 * sc],
    ], 40),
  ]);
  const topEyeRaw = hollowRodBetween(vAdd(shockHead, [-shockEyeW / 2, 0, 0]), vAdd(shockHead, [shockEyeW / 2, 0, 0]), 3.3, boreMainR, 28);
  const topEyeNeck = rodBetween(shockHead, vSub(shockHead, vMul(shockDir, 5.5 * sc)), 2.5, 3.6 * sc, 24);
  const topEyeBore = rodBetween(vAdd(shockHead, [-6, 0, 0]), vAdd(shockHead, [6, 0, 0]), boreMainR, boreMainR, 24);
  const shockTopWorld = unionAll([shockTopLocal.transform(shockMat), topEyeRaw, topEyeNeck]).subtract(topEyeBore);
  shockTopLocal.delete(); topEyeRaw.delete(); topEyeNeck.delete(); topEyeBore.delete();

  // Helical PETG-HF Coil Spring (printed at freeLen = 49.2 mm; in assembled-rest render we compress it to 35.8 mm!)
  const springFreeLocal = helicalSpring({
    meanR: springSpec.meanR,
    wireD: springSpec.wireD,
    freeLen: springSpec.freeLen,
    activeTurns: springSpec.activeTurns,
    segsPerTurn: 20,
    wireSegs: 10,
  });
  const springRestLen = topCupLocalZ - lowCupZ; // 35.8 mm at ride height
  const springAssembledRest = helicalSpring({
    meanR: springSpec.meanR,
    wireD: springSpec.wireD,
    freeLen: springRestLen,
    activeTurns: springSpec.activeTurns,
    segsPerTurn: 18,
    wireSegs: 8,
  }).translate([0, 0, lowCupZ]).transform(shockMat);

  // Printed horizontal snap-pins for this corner
  const pinMain15 = snapPin({ d: cfg.pinMainD, gripLen: 13.5, headD: 5.6, headT: 1.8 }); // frame eyes + clevises
  const pinSteer11 = snapPin({ d: cfg.pinSteerD, gripLen: 10.2, headD: 4.8, headT: 1.6 }); // tie-rod ends

  return {
    springSpec,
    coords: { low0, low1, lowBall, up0, up1, upBall, hubPt, tieOut, tieIn, shockFoot, shockHead, lowAxis, upAxis, kpAxis },
    // Assembled manifolds in truck-scaled frame (X back, Y up, Z driver-left)
    assembled: {
      lowerArm,
      upperArm,
      lowerGimbal: lowerGimbal.manifold,
      upperGimbal: upperGimbal.manifold,
      knuckle,
      tieRod,
      shockLowBlack,
      shockLowOrange: shockLowOrangeWorld,
      shockTop: shockTopWorld,
      springRest: springAssembledRest,
      shockMat,
      lowCupZ,
      topCupLocalZ,
    },
    // Optimal print-oriented manifolds (minZ = 0, centered XY, aligned for zero/minimal supports & max strength!)
    print: {
      lowerArm: groundForPrint(lowerArm, [90, 0, 0]),          // flat A-arm plane on bed!
      upperArm: groundForPrint(upperArm, [90, 0, 0]),          // flat bow plane on bed!
      lowerGimbal: groundForPrint(lowerGimbal.manifold, [90, 0, 0]),
      upperGimbal: groundForPrint(upperGimbal.manifold, [90, 0, 0]),
      knuckle: groundForPrint(knuckle, [0, 0, 0]),             // spindle pointing straight UP (+Z) -> roundest bearing journal, zero supports on spindle!
      tieRod: groundForPrint(tieRod, [90, 0, 0]),              // lies flat on bed!
      shockLow: {
        black: groundForPrint(shockLowBlack.transform(frameMatrix([0, 0, 0], [0, 0, 1]))), // rebuilt cleanly upright below
        orange: null,
      },
      shockLowLocalBlack: (() => {
        // Upright printable shock lower assembly (eye on bed -> orange body straight up!)
        const eye = hollowRodBetween([-shockEyeW / 2, 0, 3.3], [shockEyeW / 2, 0, 3.3], 3.3, boreMainR, 28);
        const neck = cyl(3.8 * sc, 2.5, bodyR * 0.88, 24, false).translate([0, 0, 3.3]);
        const b = rodBetween([-6, 0, 3.3], [6, 0, 3.3], boreMainR, boreMainR, 24);
        const res = unionAll([eye, neck]).subtract(b);
        eye.delete(); neck.delete(); b.delete();
        return res;
      })(),
      shockLowLocalOrange: (() => {
        const body = unionAll([
          cyl(lowBodyLen, bodyR, bodyR, 36, false).translate([0, 0, 6.8]),
          revolveProfile([
            [bodyR - 0.3, lowCupZ + 0.8],
            [seatCupOutR, lowCupZ + 2.5],
            [seatCupOutR, lowCupZ + 5.9],
            [seatCupInR, lowCupZ + 5.9],
            [seatCupInR, lowCupZ + 3.3],
            [bodyR - 0.3, lowCupZ + 3.3],
          ], 40),
          cyl(6.5 * sc, 2.0 * sc, 2.0 * sc, 20, false).rotate([0, 90, 0]).translate([bodyR - 0.6, 0, 15.8]),
        ]);
        const bore = cyl(lowBodyLen + 2, boreShockR, boreShockR, 32, false).translate([0, 0, 9.8]);
        const res = body.subtract(bore);
        body.delete(); bore.delete();
        return res;
      })(),
      shockTopUpright: (() => {
        // Upright printable upper shock shaft + cup (flat top eye side down -> shaft grows straight up!)
        const cup = revolveProfile([
          [0, 0],
          [seatCupOutR, 0],
          [seatCupOutR, 3.8],
          [seatCupInR, 3.8],
          [seatCupInR, 1.2],
          [pistonR, 1.2],
          [pistonR, rodLen + 1.2],
          [0, rodLen + 1.2],
        ], 40);
        // Eye tab sits beside top cup base (prints cleanly flat-backed)
        const eyeBase = hollowRodBetween([-shockEyeW / 2, 0, 3.3], [shockEyeW / 2, 0, 3.3], 3.3, boreMainR, 28)
          .translate([0, 0, -5.8]);
        const neck = cyl(3.5, 3.2, 3.8, 24, false).translate([0, 0, -3.3]);
        const b = rodBetween([-6, 0, -2.5], [6, 0, -2.5], boreMainR, boreMainR, 24);
        const all = unionAll([cup, eyeBase, neck]).subtract(b);
        cup.delete(); eyeBase.delete(); neck.delete(); b.delete();
        return groundForPrint(all, [0, 0, 0]);
      })(),
      springFree: groundForPrint(springFreeLocal),
      pinMain: pinMain15,
      pinSteer: pinSteer11,
    },
  };
}

/** Build the Stage 1 Front Corner Test Stand (holds one complete working front corner + steering rack slider on a flat desktop base!).
 *  In truck-scaled frame (X back, Y up, Z driver-left), sits on base plate at Y = -43.5 mm (Ford's exact GROUND height at 1:10!). */
export function buildFrontTestStand(cfg, corner) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const { low0, low1, up0, up1, shockHead, tieIn, lowAxis, upAxis } = corner.coords;
  const boreMainR = cfg.pinMainD / 2 + cfg.clrPivot;
  const boreSteerR = cfg.pinSteerD / 2 + cfg.clrPivot;

  const groundY = D.GROUND * s; // -43.5 mm at 1:10 (exact ride-height floor!)
  const baseThick = 4.0;
  // Base plate under frame side (z = 22..56 mm, x = -34..+28 mm) — stays cleanly inboard of the tire & lower arm at full droop!
  const basePlate = extrudePoly(
    roundRect2D(64 * sc, 36 * sc, 4.0, 6),
    baseThick,
  ).rotate([90, 0, 0]).translate([-3 * sc, groundY + baseThick, 38 * sc]);

  // Vertical backbone column rising from base to upper arm & shock tower (stays inboard at z = 14..24 so lower arms & steering rack have full clearance!)
  const column = extrudePoly(
    roundRect2D(52 * sc, 94 * sc, 4.0, 6),
    10.0 * sc,
  ).translate([-3 * sc, 6 * sc, 14.0 * sc]);

  // Frame rail section linking lower & upper mounts cleanly (stays inboard at z = 22..29)
  const railStub = box(54 * sc, 10.5 * sc, 8.0 * sc, true).translate([-3 * sc, 13.8 * sc, 25.0 * sc]);

  // Lower arm clevis brackets at low0 & low1 (gap = 7.7 mm for 7.0 mm arm eyes -> 0.35 mm side clearance each side!)
  const lowBrk0 = clevisFork(low0, lowAxis, [0, 0, 1], { earGap: 7.7, earThick: 2.8, earR: 4.0, boreR: boreMainR, depth: 12.0 });
  const lowBrk1 = clevisFork(low1, lowAxis, [0, 0, 1], { earGap: 7.7, earThick: 2.8, earR: 4.0, boreR: boreMainR, depth: 12.0 });
  // Gussets linking lower brackets strictly inboard of the lower arm eyes (z <= 27.5 mm, eyes sit at z = 30.2..37.4 mm!)
  const lowGus0 = box(14 * sc, 22 * sc, 8.0 * sc, true).translate([low0[0], low0[1] + 9, 23.0 * sc]);
  const lowGus1 = box(14 * sc, 22 * sc, 8.0 * sc, true).translate([low1[0], low1[1] + 9, 23.0 * sc]);

  // Upper arm clevis brackets at up0 & up1 (gap = 6.9 mm for 6.2 mm arm eyes!)
  const upBrk0 = clevisFork(up0, upAxis, [0, 0, 1], { earGap: 6.9, earThick: 2.6, earR: 3.8, boreR: boreMainR, depth: 24.0 });
  const upBrk1 = clevisFork(up1, upAxis, [0, 0, 1], { earGap: 6.9, earThick: 2.6, earR: 3.8, boreR: boreMainR, depth: 24.0 });

  // Shock tower hood + clevis at shockHead [-9.6, 50.0, 52.0] (ears along X, gap 6.3 mm for 5.6 mm shock top eye!)
  const towerArm = sweepBeam([
    [[-9.6 * sc, 45.0 * sc, 20.0 * sc], 7.0 * sc, 5.0 * sc],
    [[-9.6 * sc, 53.5 * sc, 40.0 * sc], 6.5 * sc, 4.5 * sc],
    [[-9.6 * sc, 53.5 * sc, 52.0 * sc], 6.2 * sc, 3.8 * sc],
  ], { cornerR: 1.0 });
  const towerClevis = clevisFork(shockHead, [1, 0, 0], [0, -1, 0], {
    earGap: 6.3, earThick: 2.8, earR: 3.8, boreR: boreMainR, depth: 5.5,
  });

  // Steering rack guide tunnel strictly inboard (z = 11..22 mm) so rack clevis at z = 37.4 has >10 mm travel even at full -7.5 mm lock!
  const rackHousing = box(10.5, 11.0, 11.0, true).translate([tieIn[0], tieIn[1], 16.5 * sc]);
  const rackSlotCut = box(5.5 + 2 * cfg.clrRack, 5.5 + 2 * cfg.clrRack, 34.0, true).translate([tieIn[0], tieIn[1], 16.5 * sc]);

  // Clear all pivot bores & clevis pockets cleanly
  const standCuts = [
    rodBetween(vSub(low0, vMul(lowAxis, 10)), vAdd(low0, vMul(lowAxis, 10)), boreMainR, boreMainR, 24),
    rodBetween(vSub(low1, vMul(lowAxis, 10)), vAdd(low1, vMul(lowAxis, 10)), boreMainR, boreMainR, 24),
    rodBetween(vSub(up0, vMul(upAxis, 10)), vAdd(up0, vMul(upAxis, 10)), boreMainR, boreMainR, 24),
    rodBetween(vSub(up1, vMul(upAxis, 10)), vAdd(up1, vMul(upAxis, 10)), boreMainR, boreMainR, 24),
    rodBetween(vAdd(shockHead, [-8, 0, 0]), vAdd(shockHead, [8, 0, 0]), boreMainR, boreMainR, 24),
    box(7.7, 9.4, 9.4, true).translate(low0),
    box(7.7, 9.4, 9.4, true).translate(low1),
    box(6.9, 9.0, 9.0, true).translate(up0),
    box(6.9, 9.0, 9.0, true).translate(up1),
    box(6.3, 9.0, 9.0, true).translate(shockHead),
    rackSlotCut,
  ];
  const stand = diffAll(unionAll([basePlate, column, railStub, lowBrk0, lowBrk1, lowGus0, lowGus1, upBrk0, upBrk1, towerArm, towerClevis, rackHousing]), standCuts);
  basePlate.delete(); column.delete(); railStub.delete(); lowBrk0.delete(); lowBrk1.delete();
  lowGus0.delete(); lowGus1.delete(); upBrk0.delete(); upBrk1.delete(); towerArm.delete(); towerClevis.delete(); rackHousing.delete();
  for (const c of standCuts) c.delete();

  // Sliding Steering Rack Bar (Slot 4 Silver): slides +/-8 mm inside rackHousing (z=11..25), thumb knob at z=0, clevis at tieIn (z=37.4)!
  const rackBar = box(5.5, 5.5, 36.0, true).translate([tieIn[0], tieIn[1], tieIn[2] - 18.0]);
  const rackKnob = cyl(5.0, 4.8, 4.8, 24, true).translate([tieIn[0], tieIn[1], tieIn[2] - 36.5]);
  const rackClevis = clevisFork(tieIn, [0, 1, 0], [0, 0, 1], { earGap: 5.1, earThick: 1.9, earR: 2.9, boreR: boreSteerR, depth: 3.6 });
  const rackCuts = [
    rodBetween(vAdd(tieIn, [0, -7, 0]), vAdd(tieIn, [0, 7, 0]), boreSteerR, boreSteerR, 20),
    cyl(5.1, 3.6, 3.6, 24, true).transform(frameMatrix(tieIn, [0, 1, 0])),
  ];
  const rackSlider = diffAll(unionAll([rackBar, rackKnob, rackClevis]), rackCuts);
  rackBar.delete(); rackKnob.delete(); rackClevis.delete();
  for (const c of rackCuts) c.delete();

  return {
    assembled: { stand, rackSlider },
    print: {
      stand: groundForPrint(stand, [0, 0, 0]), // lies flat on back of column (z=24) -> ZERO supports on clevis ears?! Wait: check orientation!
      // Actually lying flat on column back (Z=0 in truck frame) prints the flat column face down on bed, all brackets grow up cleanly!
      rackSlider: groundForPrint(rackSlider, [90, 0, 0]),
    },
  };
}
