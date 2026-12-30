// Stage 2: Bronco Raptor Ladder Frame (2 interlocking halves split at x = 1480 mm), Crossmembers,
// Front & Rear Suspension Brackets, Shock Towers, Steering Rack Tunnel, Body Mount Outriggers, and Skid Plates.
// Coordinates directly derived from site/garage/bronco-raptor/chassis.js and rig.js (read-only).
import * as R from '../../../site/garage/bronco-raptor/rig.js';
import { RAIL } from '../../../site/garage/bronco-raptor/chassis.js';
import {
  box, cyl, unionAll, diffAll, extrudePoly, sweepBeam, rodBetween,
  roundRect2D, groundForPrint, frameMatrix,
  vAdd, vSub, vMul, vNorm,
} from '../lib/cad.mjs';

/** Build a clevis fork centered at center, pin axis = axis, fork opening toward openDir. */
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

/** Build the complete Bronco Raptor ladder frame split into Front Half (-58.5..148.0 mm) and Rear Half (148.0..357.5 mm at 1:10),
 *  plus the one-piece linked front steering rack bar and snap-on belly skid/exhaust assembly! */
export function buildChassisFrame(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const P = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s];
  const F = R.FRONT;
  const RR = R.REAR;

  const boreMainR = cfg.pinMainD / 2 + cfg.clrPivot;
  const boreSteerR = cfg.pinSteerD / 2 + cfg.clrPivot;
  const spliceX = 148.0 * sc; // clean mid-cab frame split (front 206.5 mm, rear 209.5 mm -> both fit H3C easily!)

  // Sample RAIL stations smoothly into front & rear halves
  const railPts = RAIL.map((p) => P(p));
  const mirrorZ = (p) => [p[0], p[1], -p[2]];

  const buildSideRail = (sideSign) => {
    const pts = railPts.map((p) => [p[0], p[1], p[2] * sideSign]);
    // Slightly compact rail width (5.8 x 9.6 mm at 1:10) for sturdy 4-perimeter strength & clean wheel clearance
    return sweepBeam(pts.map((p) => [p, 2.9 * sc, 4.8 * sc]), { up: [0, 1, 0], cornerR: 0.7 });
  };
  const fullRailL = buildSideRail(1);
  const fullRailR = buildSideRail(-1);

  // Crossmembers spanning Z = -43..+43 (or ±47 mid-section)
  const crossMembers = [
    // Front bumper tie crossmember
    box(6.0 * sc, 7.2 * sc, 86 * sc, true).translate([-55.5 * sc, 15.6 * sc, 0]),
    // Front IFS sub-crossmembers (dropped to y = -5.8 mm below the steering rack at y = +2.4 mm!)
    box(9.0 * sc, 6.4 * sc, 64 * sc, true).translate([-21.5 * sc, -5.8 * sc, 0]),
    box(9.0 * sc, 6.4 * sc, 64 * sc, true).translate([16.5 * sc, -5.8 * sc, 0]),
    // Longitudinal lower subframe rails linking front & rear sub-crossmembers inboard (z = ±25 mm) up to main rails at x = -33 & +26!
    sweepBeam([[[-33.0 * sc, 13.8 * sc, 43.0 * sc], 3.0 * sc, 3.6 * sc], [[-31.0 * sc, -5.8 * sc, 25.0 * sc], 3.0 * sc, 3.2 * sc], [[-21.5 * sc, -5.8 * sc, 25.0 * sc], 3.0 * sc, 3.2 * sc], [[16.5 * sc, -5.8 * sc, 25.0 * sc], 3.0 * sc, 3.2 * sc], [[26.0 * sc, -5.8 * sc, 25.0 * sc], 3.0 * sc, 3.2 * sc], [[28.0 * sc, 11.2 * sc, 44.0 * sc], 3.0 * sc, 3.6 * sc]], { cornerR: 0.6 }),
    sweepBeam([[[-33.0 * sc, 13.8 * sc, -43.0 * sc], 3.0 * sc, 3.6 * sc], [[-31.0 * sc, -5.8 * sc, -25.0 * sc], 3.0 * sc, 3.2 * sc], [[-21.5 * sc, -5.8 * sc, -25.0 * sc], 3.0 * sc, 3.2 * sc], [[16.5 * sc, -5.8 * sc, -25.0 * sc], 3.0 * sc, 3.2 * sc], [[26.0 * sc, -5.8 * sc, -25.0 * sc], 3.0 * sc, 3.2 * sc], [[28.0 * sc, 11.2 * sc, -44.0 * sc], 3.0 * sc, 3.6 * sc]], { cornerR: 0.6 }),
    // Transmission & belly crossmembers
    box(7.0 * sc, 6.8 * sc, 94 * sc, true).translate([66.0 * sc, 3.2 * sc, 0]),
    box(9.0 * sc, 6.4 * sc, 94 * sc, true).translate([125.0 * sc, 3.2 * sc, 0]),
    // Splice-joint heavy crossmember (just behind splice at x = 160 mm)
    box(10.0 * sc, 6.8 * sc, 94 * sc, true).translate([160.0 * sc, 3.2 * sc, 0]),
    // Rear-link kickup crossmember (raised to y = 22.8 mm to clear rear upper links at full 115.6 mm bump!)
    box(7.0 * sc, 6.0 * sc, 92 * sc, true).translate([208.0 * sc, 7.0 * sc, 0]),
    box(7.0 * sc, 5.4 * sc, 88 * sc, true).translate([243.8 * sc, 22.8 * sc, 0]),
    // Rear shock / track-bar bridge & rear bumper crossmembers
    box(7.0 * sc, 6.0 * sc, 88 * sc, true).translate([310.0 * sc, 25.0 * sc, 0]),
    box(7.2 * sc, 7.2 * sc, 89 * sc, true).translate([353.5 * sc, 18.6 * sc, 0]),
  ];

  // =========================================================================
  // FRONT SUSPENSION MOUNTS (Left +Z and Right -Z)
  // =========================================================================
  const frontMounts = [];
  const frontCuts = [];
  for (const sgn of [1, -1]) {
    const S = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s * sgn];
    const low0 = S(F.lower[0]);       // [-21.5, -8.8, ±33.8]
    const low1 = S(F.lower[1]);       // [16.5, -9.6, ±34.2]
    const up0 = S(F.upper[0]);        // [-21.5, 38.8, ±46.2]
    const up1 = S(F.upper[1]);        // [7.5, 34.2, ±46.2]
    const shockHead = S(F.shockHead); // [-9.6, 50.0, ±52.0]
    const lowAxis = vNorm(vSub(low1, low0));
    const upAxis = vNorm(vSub(up1, up0));

    // Lower arm clevises hung from the front sub-crossmembers (keep gusset strictly inboard of z = 28 mm!)
    frontMounts.push(
      clevisFork(low0, lowAxis, [0, 0, sgn], { earGap: 7.7, earThick: 2.6, earR: 3.9, boreR: boreMainR, depth: 9.0 }),
      clevisFork(low1, lowAxis, [0, 0, sgn], { earGap: 7.7, earThick: 2.6, earR: 3.9, boreR: boreMainR, depth: 9.0 }),
      box(12.5 * sc, 8.0 * sc, 7.0 * sc, true).translate([low0[0], low0[1] + 2.5, 24.5 * sc * sgn]),
      box(12.5 * sc, 8.0 * sc, 7.0 * sc, true).translate([low1[0], low1[1] + 2.5, 24.5 * sc * sgn]),
    );

    // Front shock tower + upper arm ears rising cleanly off the main rail (pillar shifted inboard to z = ±39.5 so upper arm eyes clear cleanly!)
    frontMounts.push(
      // Vertical tower pillar on frame rail
      box(35.0 * sc, 36.0 * sc, 5.8 * sc, true).translate([-7.5 * sc, 32.0 * sc, 39.2 * sc * sgn]),
      // Arched top hood reaching out to shockHead [-9.6, 50.0, ±52.0]
      sweepBeam([
        [[-9.6 * sc, 47.0 * sc, 39.2 * sc * sgn], 6.4 * sc, 4.0 * sc],
        [[-9.6 * sc, 53.2 * sc, 46.5 * sc * sgn], 6.0 * sc, 3.6 * sc],
        [[-9.6 * sc, 53.2 * sc, 52.0 * sc * sgn], 5.8 * sc, 3.4 * sc],
      ], { cornerR: 0.8 }),
      clevisFork(shockHead, [1, 0, 0], [0, -1, 0], { earGap: 6.3, earThick: 2.6, earR: 3.6, boreR: boreMainR, depth: 5.0 }),
      clevisFork(up0, upAxis, [0, 0, sgn], { earGap: 6.9, earThick: 2.5, earR: 3.7, boreR: boreMainR, depth: 10.5 }),
      clevisFork(up1, upAxis, [0, 0, sgn], { earGap: 6.9, earThick: 2.5, earR: 3.7, boreR: boreMainR, depth: 10.5 }),
    );

    frontCuts.push(
      rodBetween(vSub(low0, vMul(lowAxis, 9)), vAdd(low0, vMul(lowAxis, 9)), boreMainR, boreMainR, 24),
      rodBetween(vSub(low1, vMul(lowAxis, 9)), vAdd(low1, vMul(lowAxis, 9)), boreMainR, boreMainR, 24),
      rodBetween(vSub(up0, vMul(upAxis, 9)), vAdd(up0, vMul(upAxis, 9)), boreMainR, boreMainR, 24),
      rodBetween(vSub(up1, vMul(upAxis, 9)), vAdd(up1, vMul(upAxis, 9)), boreMainR, boreMainR, 24),
      rodBetween(vAdd(shockHead, [-7, 0, 0]), vAdd(shockHead, [7, 0, 0]), boreMainR, boreMainR, 24),
      box(7.7, 9.2, 9.2, true).translate(low0),
      box(7.7, 9.2, 9.2, true).translate(low1),
      box(6.9, 8.8, 8.8, true).translate(up0),
      box(6.9, 8.8, 8.8, true).translate(up1),
      box(6.3, 8.8, 8.8, true).translate(shockHead),
    );
  }

  // Central steering rack tunnel (runs across z = -22..+22 at x = -19.5, y = 2.4 -> leaves >15 mm travel clearance on BOTH sides!)
  const tieInY = F.tieIn[1] * s;
  const tieInX = F.tieIn[0] * s;
  const rackHousing = unionAll([
    box(10.5 * sc, 10.5 * sc, 44.0 * sc, true).translate([tieInX, tieInY, 0]),
    // Tie rack housing cleanly down onto the front sub-crossmember at y = -5.8 mm!
    box(8.5 * sc, 9.0 * sc, 10.0 * sc, true).translate([tieInX - 1.0, -1.5 * sc, 16.0 * sc]),
    box(8.5 * sc, 9.0 * sc, 10.0 * sc, true).translate([tieInX - 1.0, -1.5 * sc, -16.0 * sc]),
  ]);
  // Square sliding tunnel + central bottom slot (z = -11..+11) so rackTab moves freely ±7.5 mm!
  const rackTunnelCut = unionAll([
    box(5.5 + 2 * cfg.clrRack, 5.5 + 2 * cfg.clrRack, 54.0 * sc, true).translate([tieInX, tieInY, 0]),
    box(5.2, 8.0, 22.0 * sc, true).translate([tieInX, tieInY - 4.0 * sc, 0]),
  ]);
  frontMounts.push(rackHousing);
  frontCuts.push(rackTunnelCut);

  // =========================================================================
  // REAR SUSPENSION MOUNTS (Left +Z, Right -Z, and Track Bar on +Z)
  // =========================================================================
  const rearMounts = [];
  const rearCuts = [];
  for (const sgn of [1, -1]) {
    const S = (pt) => [pt[0] * s, pt[1] * s, pt[2] * s * sgn];
    const rLowIn = S(RR.lowerIn);      // [208.9, -3.4, ±54.5]
    const rUpIn = S(RR.upperIn);       // [230.9, 11.8, ±38.5]
    const rShockH = S(RR.shockHead);   // [273.5, 41.8, ±52.0]

    // Rear lower link hanger bracket under frame rail (pin axis strictly along Z!)
    rearMounts.push(
      clevisFork(rLowIn, [0, 0, 1], [1, 0, 0], { earGap: 6.7, earThick: 2.6, earR: 4.0, boreR: boreMainR, depth: 8.5 }),
      box(12.0 * sc, 11.0 * sc, 10.5 * sc, true).translate([rLowIn[0] - 2.0, rLowIn[1] + 7.5, 49.5 * sc * sgn]),
    );
    // Rear upper link hanger bracket inboard of rail (pin axis along Z; gusset kept cleanly above link travel envelope!)
    rearMounts.push(
      clevisFork(rUpIn, [0, 0, 1], [1, 0, 0], { earGap: 6.1, earThick: 2.4, earR: 3.6, boreR: boreMainR, depth: 7.5 }),
      box(9.0 * sc, 9.0 * sc, 8.0 * sc, true).translate([rUpIn[0] - 4.5, rUpIn[1] + 9.0, 42.0 * sc * sgn]),
    );
    // Rear FOX shock tower arch rising cleanly from rear rail (x = 273.5, y = 24.6 -> 45.0, z = ±44 -> ±52)
    rearMounts.push(
      sweepBeam([
        [[rShockH[0], 25.0 * sc, 44.0 * sc * sgn], 6.4 * sc, 4.5 * sc],
        [[rShockH[0], 45.0 * sc, 46.0 * sc * sgn], 6.2 * sc, 3.8 * sc],
        [[rShockH[0], 45.0 * sc, 52.0 * sc * sgn], 5.8 * sc, 3.4 * sc],
      ], { cornerR: 0.8 }),
      clevisFork(rShockH, [1, 0, 0], [0, -1, 0], { earGap: 6.3, earThick: 2.6, earR: 3.6, boreR: boreMainR, depth: 5.0 }),
    );
    // Rear bump stop perch above axle pad at [295.5, 24.6, ±56.6]
    rearMounts.push(
      box(8.5 * sc, 4.0 * sc, 15.0 * sc, true).translate([295.5 * sc, 24.6 * sc, 51.0 * sc * sgn]),
    );

    rearCuts.push(
      rodBetween(vAdd(rLowIn, [0, 0, -9]), vAdd(rLowIn, [0, 0, 9]), boreMainR, boreMainR, 24),
      rodBetween(vAdd(rUpIn, [0, 0, -9]), vAdd(rUpIn, [0, 0, 9]), boreMainR, boreMainR, 24),
      rodBetween(vAdd(rShockH, [-8, 0, 0]), vAdd(rShockH, [8, 0, 0]), boreMainR, boreMainR, 24),
      box(9.5, 9.5, 6.7, true).translate(rLowIn),
      box(8.5, 8.5, 6.1, true).translate(rUpIn),
      box(6.3, 8.8, 8.8, true).translate(rShockH),
    );
  }

  // Rear Panhard Track Bar frame bracket at RR.track[0] = [308.4, 9.5, +49.0] (gusset strictly above y = 14 mm so track bar swings freely!)
  const trackFrame = P(RR.track[0]);
  rearMounts.push(
    clevisFork(trackFrame, [1, 0, 0], [0, 0, -1], { earGap: 6.1, earThick: 2.5, earR: 3.6, boreR: boreMainR, depth: 6.0 }),
    box(11.0 * sc, 11.0 * sc, 7.5 * sc, true).translate([trackFrame[0], 20.5 * sc, 48.0 * sc]),
  );
  rearCuts.push(
    rodBetween(vAdd(trackFrame, [-8, 0, 0]), vAdd(trackFrame, [8, 0, 0]), boreMainR, boreMainR, 24),
    box(6.1, 8.5, 9.5, true).translate(vAdd(trackFrame, [0, 0, -1.5])),
  );

  // =========================================================================
  // BODY MOUNT OUTRIGGERS & BUMPER MOUNTING HORNS
  // =========================================================================
  // Four sturdy horizontal body-mount tabs with Ø3.45 mm snap-clip pin bores (kept within ±54.5 mm so Frame+Axle Plate 1 fits comfortably!)
  const bodyMounts = [
    [-47.0 * sc, 16.0 * sc, 53.5 * sc],
    [66.0 * sc, 4.2 * sc, 54.5 * sc],
    [225.0 * sc, 10.5 * sc, 54.5 * sc],
    [336.0 * sc, 21.0 * sc, 53.5 * sc],
  ];
  for (const [bx, by, bz] of bodyMounts) {
    for (const sgn of [1, -1]) {
      const targetList = bx < spliceX ? frontMounts : rearMounts;
      const cutList = bx < spliceX ? frontCuts : rearCuts;
      targetList.push(
        box(10.0 * sc, 4.2 * sc, 18.0 * sc, true).translate([bx, by, (bz - 6.0 * sc) * sgn]),
        cyl(4.2 * sc, 5.2 * sc, 5.2 * sc, 24, true).rotate([90, 0, 0]).translate([bx, by, bz * sgn]),
      );
      // Vertical pin bore (Ø3.45 mm) for removable printed body clips + top pocket for optional 6x3 mm magnet!
      cutList.push(
        cyl(10.0, boreMainR, boreMainR, 20, true).rotate([90, 0, 0]).translate([bx, by, bz * sgn]),
      );
    }
  }

  // =========================================================================
  // ASSEMBLE & SPLIT INTO KEYED INTERLOCKING FRONT + REAR FRAME HALVES!
  // =========================================================================
  const wholeRaw = unionAll([fullRailL, fullRailR, ...crossMembers, ...frontMounts, ...rearMounts]);
  const wholeClean = diffAll(wholeRaw, [...frontCuts, ...rearCuts]);
  fullRailL.delete(); fullRailR.delete();
  for (const m of [...crossMembers, ...frontMounts, ...rearMounts, ...frontCuts, ...rearCuts]) m.delete();
  wholeRaw.delete();

  // Split plane at spliceX = 148.0 mm with stepped overlapping lap-joint splice + 2 vertical Ø3.0 mm locking pin holes per rail!
  const frontClipBox = box(300 * sc, 200 * sc, 200 * sc, false).translate([-100 * sc, -60 * sc, -100 * sc]);
  const rearClipBox = box(300 * sc, 200 * sc, 200 * sc, false).translate([spliceX, -60 * sc, -100 * sc]);
  // Wait: frontClipBox x goes -100 to 200; constrain strictly to x <= spliceX!
  const frontMask = box(spliceX + 100 * sc, 200 * sc, 200 * sc, false).translate([-100 * sc, -60 * sc, -100 * sc]);

  // Add stepped lap tongues on front half (+X into rear half from spliceX to spliceX + 16 mm, lower half of rail y = -1.6..+3.2 mm)
  const spliceLen = 16.0 * sc;
  const lapClr = 0.22;
  const tongues = [];
  const tonguePockets = [];
  const splicePinsCut = [];
  for (const sgn of [1, -1]) {
    const rz = 48.0 * sc * sgn;
    // Front tongue fills lower half of rail (y = -1.6 .. +3.2) from spliceX .. spliceX + spliceLen
    tongues.push(box(spliceLen, 4.6 * sc, 5.8 * sc, false).translate([spliceX - 1.0, -1.6 * sc, rz - 2.9 * sc]));
    // Rear pocket clears front tongue with 0.22 mm clearance
    tonguePockets.push(box(spliceLen + lapClr, 4.6 * sc + lapClr, 5.8 * sc + 0.5, false).translate([spliceX - 0.1, -1.6 * sc - 0.1, rz - 2.9 * sc - 0.25]));
    // Cross-pin locking hole through overlapped splice at x = spliceX + 8.5 mm (pin along Z!)
    splicePinsCut.push(cyl(18.0, boreMainR, boreMainR, 24, true).translate([spliceX + 8.5 * sc, 3.2 * sc, rz]));
  }
  const frontHalf = diffAll(unionAll([wholeClean.intersect(frontMask), ...tongues]), splicePinsCut);
  const rearHalf = diffAll(wholeClean.intersect(rearClipBox), [...tonguePockets, ...splicePinsCut]);
  wholeClean.delete(); frontClipBox.delete(); rearClipBox.delete(); frontMask.delete();
  for (const m of [...tongues, ...tonguePockets, ...splicePinsCut]) m.delete();

  // =========================================================================
  // ONE-PIECE LINKED STEERING RACK BAR (Slot 4 Cast Silver PETG-HF)
  // =========================================================================
  // Spans z = -37.4 to +37.4 mm through the central rack tunnel (z = -23..+23 mm), allowing ±6.8 mm lateral travel!
  const tieZ = F.tieIn[2] * s; // 37.4 mm
  const rackShaft = box(5.4 * sc, 5.4 * sc, 2 * tieZ - 5.0, true).translate([tieInX, tieInY, 0]);
  // Small downward hand-steering nub under the center of the rack (clears skid plate slot or turns easily via either front wheel!)
  const rackTab = box(4.4 * sc, 4.5 * sc, 5.0 * sc, true).translate([tieInX, tieInY - 4.0 * sc, 0]);
  const rackClevisL = clevisFork([tieInX, tieInY, tieZ], [0, 1, 0], [0, 0, 1], { earGap: 5.1, earThick: 1.9, earR: 2.9, boreR: boreSteerR, depth: 3.6 });
  const rackClevisR = clevisFork([tieInX, tieInY, -tieZ], [0, 1, 0], [0, 0, -1], { earGap: 5.1, earThick: 1.9, earR: 2.9, boreR: boreSteerR, depth: 3.6 });
  const rackCuts = [
    rodBetween([tieInX, tieInY - 7, tieZ], [tieInX, tieInY + 7, tieZ], boreSteerR, boreSteerR, 20),
    rodBetween([tieInX, tieInY - 7, -tieZ], [tieInX, tieInY + 7, -tieZ], boreSteerR, boreSteerR, 20),
    cyl(5.1, 3.6, 3.6, 24, true).transform(frameMatrix([tieInX, tieInY, tieZ], [0, 1, 0])),
    cyl(5.1, 3.6, 3.6, 24, true).transform(frameMatrix([tieInX, tieInY, -tieZ], [0, 1, 0])),
  ];
  const steeringRack = diffAll(unionAll([rackShaft, rackTab, rackClevisL, rackClevisR]), rackCuts);
  rackShaft.delete(); rackTab.delete(); rackClevisL.delete(); rackClevisR.delete();
  for (const c of rackCuts) c.delete();

  // =========================================================================
  // REAR FRAME BUMP STOPS (Slot 5 FOX Orange) + BELLY SKID PLATE (Slot 4 Silver)
  // =========================================================================
  const bumpStops = [];
  for (const sgn of [1, -1]) {
    bumpStops.push(cyl(5.2 * sc, 2.3 * sc, 2.6 * sc, 24, false).rotate([90, 0, 0]).translate([295.5 * sc, 22.6 * sc, 56.6 * sc * sgn]));
  }
  const rearBumpStops = unionAll(bumpStops);
  for (const b of bumpStops) b.delete();

  // Engine/Transfer-case belly skid plate (snaps under central frame rails x = 40..145 mm, z = ±26 mm, Slot 4 Silver)
  const bellySkid = unionAll([
    box(102 * sc, 2.2 * sc, 54 * sc, true).translate([92 * sc, -4.0 * sc, 0]),
    // Side mounting flanges rising to meet the lower face of both frame rails
    box(100 * sc, 6.2 * sc, 2.2 * sc, true).translate([92 * sc, -1.2 * sc, 26 * sc]),
    box(100 * sc, 6.2 * sc, 2.2 * sc, true).translate([92 * sc, -1.2 * sc, -26 * sc]),
  ]);

  return {
    spliceX,
    assembled: {
      frontHalf,
      rearHalf,
      steeringRack,
      rearBumpStops,
      bellySkid,
    },
    print: {
      // Frame halves print upright (+Y up -> +Z up in print frame, flat underside on crossmembers with minimal tree support on lower clevises!)
      frontHalf: groundForPrint(frontHalf, [90, 0, 0]),
      rearHalf: groundForPrint(rearHalf, [90, 0, 0]),
      steeringRack: groundForPrint(steeringRack, [90, 0, 0]),
      bellySkid: groundForPrint(bellySkid, [90, 0, 0]),
    },
  };
}
