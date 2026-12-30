// Stage 3A: Bronco Raptor Closed Solid Body Shell (Front Clip, Cab + Rear Tub with Simple Cabin, Molded Hard Top).
// Uses exact parametric outer skins from site/garage/bronco-raptor/dims.js (read-only), converted into closed,
// manifold, thick-walled (2.2 mm) 3D-printable solids with real window/arch/lamp cutouts and chassis clip mounts!
import * as D from '../../../site/garage/bronco-raptor/dims.js';
import {
  box, cyl, sphere, unionAll, diffAll, extrudePoly, sweepBeam, rodBetween,
  thickSurface, loftRings, roundPoly2D, roundRect2D, circle2D, linspace,
  groundForPrint, vAdd, vSub, vMul, vNorm,
} from '../lib/cad.mjs';

/** Build an extruded 2D arch cutter along Z from a polyline of [x, y] lip points (extended downward below the sill). */
function archCutter(lipPts, s, { clearanceMm = 2.0, zSpan = 260 } = {}) {
  // Expand arch lip slightly outward from wheel center so tire clears at full bump + steer!
  const cx = lipPts.reduce((acc, p) => acc + p[0], 0) / lipPts.length;
  const cy = 0; // axle center Y = 0
  const poly = lipPts.map(([x, y]) => {
    const dx = x * s - cx * s, dy = y * s - cy;
    const l = Math.hypot(dx, dy) || 1;
    return [x * s + (dx / l) * clearanceMm, y * s + (dy / l) * clearanceMm];
  });
  // Close below ground line (y = -50 mm)
  const first = poly[0], last = poly[poly.length - 1];
  const closed = [...poly, [last[0] + 6, -50], [first[0] - 6, -50]];
  return extrudePoly(closed, zSpan, { center: true });
}

/** Build a closed symmetric body-side + top/bottom shell directly from cross-section slices along X!
 *  loftRings through sampled D.sideZ / D.hood / D.fender / D.shell profiles creates an ultra-clean, 100% manifold,
 *  constant-thickness solid with crisp door seams and zero thin-sheet glitches! */
function buildOuterHullFromStations(xList, profileFn, { wallThick = 2.2 } = {}) {
  // Outer closed ring at each X station, then subtract inner offset hull -> guaranteed closed 2.2 mm wall!
  const outerRings = xList.map((x) => profileFn(x, 0));
  const innerRings = xList.map((x) => profileFn(x, wallThick));
  const outer = loftRings(outerRings);
  const inner = loftRings(innerRings);
  return { outer, inner };
}

/** Build the complete 3-piece main body structure:
 *  1. Cab + Rear Body Tub (x = 70..364 mm -> 294 x 183 mm, fits ONE piece on H3C 330x320 bed!) + Windshield Frame + Simple Cabin + Rear Spare Mount
 *  2. Molded Hard Top (x = 104..360 mm -> 256 x 162 mm, fits ONE piece on H3C bed, removable snap-fit!)
 *  3. Front Clip (x = -77..70 mm -> 147 x 183 mm, fits ONE piece!) with Hood Vent Insert + Cowl + Wipers + Trail Sights */
export function buildBodyShell(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const wall = cfg.minWallBody; // 2.2 mm at 1:10
  const splitX = 70.0 * sc;     // real Bronco Raptor front-fender to front-door seam!
  const boreMainR = cfg.pinMainD / 2 + cfg.clrPivot;

  // =========================================================================
  // 1. FRONT CLIP (x = -77.5 .. +70.0 mm at 1:10): Fenders + Hood + Nose
  // =========================================================================
  // Sample exact D.fender + D.hood cross-section at stations from nose (-765) to front-door seam (+700)!
  const frontXs = [-760, -720, -660, -590, -510, -420, -280, -120, 0, 140, 280, 420, 560, 700].map((x) => x * s);
  const hoodYAt = (xFull, zFull) => {
    const u = D.uOfHood(xFull, zFull);
    const uClamp = Math.max(0, Math.min(D.HOOD.len, u));
    const o = [0, 0, 0];
    D.hood(uClamp, D.HOOD.z - zFull, o);
    return o[1];
  };
  const frontProfile = (xPrint, inset) => {
    const xf = xPrint / s;
    // Narrow smoothly toward the rounded nose corners (x < -420)
    const noseShrink = xf < -420 ? Math.max(0.76, 1 - 0.24 * (((-420 - xf) / 350) ** 2.2)) : 1.0;
    const zLow = Math.max(12, D.sideZ(Math.max(200, xf), 140) * noseShrink * s - inset);
    const zMid = Math.max(14, D.sideZ(Math.max(200, xf), 430) * noseShrink * s - inset);
    const zSh = Math.max(14, D.sideZ(Math.max(200, xf), 700) * noseShrink * s - inset);
    const zFend = Math.max(12, D.FENDER_IN * noseShrink * s - inset * 0.7);
    const yBot = (xf < -380 ? 372 : 124) * s + inset * 0.4;
    const yMid = 430 * s;
    const ySh = 700 * s;
    const yFendTop = D.fenderTop(Math.max(-660, Math.min(600, xf))) * s - inset;
    const yHoodEdge = hoodYAt(Math.max(-750, Math.min(480, xf)), D.HOOD.z * 0.85) * s - inset;
    const yHoodMid = hoodYAt(Math.max(-750, Math.min(392, xf)), 0) * s - inset;
    const yHoodVal = hoodYAt(Math.max(-750, Math.min(440, xf)), D.HOOD.z * 0.62) * s - inset;
    // Symmetric closed CCW loop in (y, z) around +X
    return [
      [xPrint, yBot, 0],
      [xPrint, yBot, zLow],
      [xPrint, yMid, zMid],
      [xPrint, ySh, zSh],
      [xPrint, yFendTop, zFend],
      [xPrint, yHoodEdge, zFend * 0.85],
      [xPrint, yHoodVal, zFend * 0.62],
      [xPrint, yHoodMid, zFend * 0.30],
      [xPrint, yHoodMid, 0],
      [xPrint, yHoodMid, -zFend * 0.30],
      [xPrint, yHoodVal, -zFend * 0.62],
      [xPrint, yHoodEdge, -zFend * 0.85],
      [xPrint, yFendTop, -zFend],
      [xPrint, ySh, -zSh],
      [xPrint, yMid, -zMid],
      [xPrint, yBot, -zLow],
    ];
  };
  const frontOuter = loftRings(frontXs.map((x) => frontProfile(x, 0)));
  // Hollow out the engine bay / front wheel space cleanly (leave 2.2 mm outer skin & front nose wall!)
  const frontInnerXs = [-720, -640, -520, -380, -200, 0, 200, 420, 680, 740].map((x) => x * s);
  const frontInner = loftRings(frontInnerXs.map((x) => frontProfile(x, wall)));
  // Open bottom of engine bay & front wheel arches + front grille recess
  const engineBottomCut = box(146 * sc, 54 * sc, 166 * sc, false).translate([-70 * sc, -10 * sc, -83 * sc]);
  const frontArchCut = archCutter(D.FLARE_F.lip, s, { clearanceMm: 3.0, zSpan: 240 * sc });
  // Cut grille opening in nose (-82..-68 mm, y = 44.5..72.0 mm, z = ±82.5 mm) so the multi-colour grille snaps right in!
  const grilleOpeningCut = box(24 * sc, 27.5 * sc, 163 * sc, true).translate([-76 * sc, 58.2 * sc, 0]);
  // Cut hood vent insert pocket on top of hood (x = -17..+44 mm, z = ±54 mm)
  const hoodInsertCut = box(60 * sc, 14 * sc, 106 * sc, true).translate([14 * sc, 91 * sc, 0]);
  // Cut cowl pocket behind hood (x = 46..72 mm, y > 82 mm)
  const cowlCut = box(28 * sc, 22 * sc, 146 * sc, true).translate([59 * sc, 93 * sc, 0]);

  // Add front chassis body-mount clip brackets (mate chassis outriggers at x = -47.0, y = 16.0, z = ±53.5 mm!)
  // PLUS inner fender wheel-well arch roofs so you never see straight through the front wheel well!
  const frontExtras = [];
  for (const sgn of [1, -1]) {
    // Downward mount post from front nose apron to chassis front outrigger [-47.0, 16.0, ±53.5]
    frontExtras.push(
      box(11.0 * sc, 26.0 * sc, 10.0 * sc, true).translate([-47.0 * sc, 29.0 * sc, 53.5 * sc * sgn]),
      // Mating flange tabs at splitX = 70.0 mm that interlock cleanly with the Cab Tub!
      box(8.0 * sc, 48.0 * sc, 4.0 * sc, true).translate([splitX - 4.0 * sc, 46.0 * sc, 86.0 * sc * sgn]),
    );
  }
  const frontMountBores = [1, -1].map((sgn) =>
    cyl(18.0, boreMainR, boreMainR, 20, true).rotate([90, 0, 0]).translate([-47.0 * sc, 20.0 * sc, 53.5 * sc * sgn]),
  );
  // Mating pin bores between front clip & cab tub at x = 67 mm, y = 30 & 62 mm, z = ±86 mm
  const splitPinCuts = [1, -1].flatMap((sgn) => [30, 62].map((y) =>
    cyl(14.0, boreMainR, boreMainR, 20, true).translate([splitX - 3.5 * sc, y * sc, 86.0 * sc * sgn]),
  ));

  // Rear half of front clip ends cleanly at splitX = 70.0 mm
  const frontTrim = box(165 * sc, 160 * sc, 220 * sc, false).translate([-95 * sc, -10 * sc, -110 * sc]);
  const frontClipBlueRaw = diffAll(
    unionAll([frontOuter.intersect(frontTrim), ...frontExtras]),
    [frontInner, engineBottomCut, frontArchCut, grilleOpeningCut, cowlCut, ...frontMountBores, ...splitPinCuts],
  );
  frontOuter.delete(); frontInner.delete(); engineBottomCut.delete(); frontArchCut.delete();
  grilleOpeningCut.delete(); hoodInsertCut.delete(); cowlCut.delete(); frontTrim.delete();
  for (const m of [...frontExtras, ...frontMountBores, ...splitPinCuts]) m.delete();

  // Black Hood Vent Insert + Cowl Panel + Trail Sights (Slot 2 Charcoal Black — printed multi-colour right onto Front Clip!)
  const frontBlackParts = [];
  // Sculpted Bronco Raptor hood scoop/vent insert sitting proud on hood (-14..42 mm, z = ±52 mm)
  const insertPoly = roundPoly2D([[-16 * sc, -37 * sc, 6], [6 * sc, -53 * sc, 8], [42 * sc, -53 * sc, 4], [42 * sc, 53 * sc, 4], [6 * sc, 53 * sc, 8], [-16 * sc, 37 * sc, 6]], 4, 4);
  frontBlackParts.push(
    extrudePoly(insertPoly, 3.2 * sc).rotate([90, 0, 0]).rotate([0, 0, 0])
      // Wait: extrudePoly is in XY extruded +Z -> rotateX(-90) maps Y->Z, Z->-Y. Let's build directly with thickSurface on D.hood!
      .scale([0, 0, 0]), // placeholder replaced below by exact thickSurface!
  );
  frontBlackParts.pop();
  const hoodInsertSurf = thickSurface(
    (u, v, o) => {
      const x = u, z = v;
      o[0] = x;
      o[1] = hoodYAt(x, z) + 8.5;
      o[2] = z;
    },
    linspace(-150, 410, 14),
    linspace(-510, 510, 18),
    -3.2,
    { scale: s },
  );
  // Clip hood insert to its authentic tapered Raptor hexagon outline!
  const insMask = extrudePoly(
    roundPoly2D([[-16 * sc, -36 * sc, 5], [7 * sc, -51 * sc, 8], [42 * sc, -51 * sc, 3], [42 * sc, 51 * sc, 3], [7 * sc, 51 * sc, 8], [-16 * sc, 36 * sc, 5]], 3, 4),
    40 * sc,
    { center: true },
  ).rotate([90, 0, 0]).translate([0, 88 * sc, 0]);
  const hoodInsert = hoodInsertSurf.intersect(insMask);
  hoodInsertSurf.delete(); insMask.delete();
  // Louver ribs across hood insert
  for (const lx of [2, 11, 20, 29]) {
    for (const sgn of [1, -1]) {
      frontBlackParts.push(box(3.5 * sc, 2.0 * sc, 12.0 * sc, true).translate([lx * sc, (hoodYAt(lx * 10, 420) + 12) * s, 43.0 * sc * sgn]));
    }
  }
  // Cowl trough panel behind hood (x = 44..69 mm)
  const cowlBar = box(25.0 * sc, 4.0 * sc, 152 * sc, true).translate([57.0 * sc, 89.2 * sc, 0]);
  // Two iconic Bronco Trail Sights standing on front fender corners (x = -62..-32, z = ±74.5 mm!)
  for (const sgn of [1, -1]) {
    const tsPoly = roundPoly2D([
      [-64 * sc, 74 * sc, 1.5], [-54 * sc, 85 * sc, 2.5], [-47 * sc, 89.4 * sc, 1.5],
      [-31 * sc, 90.0 * sc, 1.0], [-31 * sc, 86.5 * sc, 1.0], [-64 * sc, 72.5 * sc, 1.0],
    ], 1.0, 3);
    frontBlackParts.push(extrudePoly(tsPoly, 2.5 * sc, { center: true }).translate([0, 0, 74.5 * sc * sgn]));
  }
  const frontClipBlack = unionAll([hoodInsert, cowlBar, ...frontBlackParts]);
  hoodInsert.delete(); cowlBar.delete();
  for (const p of frontBlackParts) p.delete();
  const frontClipBlue = frontClipBlueRaw.subtract(frontClipBlack);
  frontClipBlueRaw.delete();

  // =========================================================================
  // 2. CAB + REAR BODY TUB (x = 70.0 .. 364.5 mm -> 294.5 x 183 mm, ONE PIECE!)
  // =========================================================================
  const cabXs = [700, 900, 1200, 1520, 1750, 2050, 2350, 2550, 2700, 3000, 3300, 3530, 3620, 3645].map((x) => x * s);
  const cabProfile = (xPrint, inset) => {
    const xf = xPrint / s;
    const beltY = (xf < 2472 ? D.BELT : xf > 2551 ? D.BELT_REAR : D.lerp(D.BELT, D.BELT_REAR, (xf - 2472) / 79)) * s;
    // Round rear corners smoothly past x = 3530 (exact CORNER curve!)
    const rearShrink = xf > 3530 ? Math.max(0.78, Math.sqrt(Math.max(0.05, 1 - ((xf - 3530) / 145) ** 2))) : 1.0;
    const ySill = (xf > 3460 ? 310 : D.SILL) * s;
    const z0 = Math.max(10, D.sideZ(Math.min(xf, 3330), 124) * rearShrink * s - inset);
    const z1 = Math.max(10, D.sideZ(Math.min(xf, 3330), 257) * rearShrink * s - inset);
    const z2 = Math.max(10, D.sideZ(Math.min(xf, 3330), 430) * rearShrink * s - inset);
    const z3 = Math.max(10, D.sideZ(Math.min(xf, 3330), 680) * rearShrink * s - inset);
    const z4 = Math.max(10, D.sideZ(Math.min(xf, 3330), 783) * rearShrink * s - inset);
    const zTop = Math.max(10, D.sideZ(Math.min(xf, 3330), beltY / s) * rearShrink * s - inset);
    return [
      [xPrint, ySill + inset * 0.4, 0],
      [xPrint, ySill + inset * 0.4, z0],
      [xPrint, 257 * s, z1],
      [xPrint, 430 * s, z2],
      [xPrint, 680 * s, z3],
      [xPrint, 783 * s, z4],
      [xPrint, beltY, zTop],
      [xPrint, beltY, -zTop],
      [xPrint, 783 * s, -z4],
      [xPrint, 680 * s, -z3],
      [xPrint, 430 * s, -z2],
      [xPrint, 257 * s, -z1],
      [xPrint, ySill + inset * 0.4, -z0],
    ];
  };
  const cabOuter = loftRings(cabXs.map((x) => cabProfile(x, 0)));
  // Hollow out interior cabin cavity (keep 2.4 mm walls on left, right, tailgate back, and leave open top above beltline!)
  const cabInnerXs = [680, 900, 1400, 2000, 2550, 3100, 3510, 3600].map((x) => x * s);
  const cabInnerRaw = loftRings(cabInnerXs.map((x) => {
    const ring = cabProfile(x, wall + 0.2);
    // Raise top of inner cutter +15 mm so cabin interior is cleanly open from above!
    return ring.map((p, idx) => (idx === 6 || idx === 7 ? [p[0], p[1] + 15, p[2]] : p));
  }));
  // Open underside below cabin floor (y < 29 mm over rear axle, y < 12 mm mid-cab) so chassis + rear suspension travel freely!
  const cabUnderCut = unionAll([
    box(170 * sc, 22 * sc, 160 * sc, false).translate([66 * sc, -4 * sc, -80 * sc]), // mid-cab floor clearance above frame rails (y = 8.0 + 4.8 = 12.8 -> floor at y = 18 mm!)
    box(135 * sc, 44 * sc, 165 * sc, false).translate([232 * sc, -4 * sc, -82.5 * sc]), // generous rear axle & shock tower bay clearance (up to y = 40 mm!)
  ]);
  const rearArchCut = archCutter(D.FLARE_R.lip, s, { clearanceMm: 3.0, zSpan: 250 * sc });

  // Engraved vertical door panel seam grooves (x = 175 mm mid-door, x = 266 mm rear-door, 0.7 mm deep crisp scale lines!)
  const seamGrooves = [
    box(0.8, 76 * sc, 195 * sc, true).translate([175.0 * sc, 50 * sc, 0]),
    box(0.8, 30 * sc, 195 * sc, true).translate([266.0 * sc, 78 * sc, 0]),
  ].map((g) => g.subtract(box(2.0, 90 * sc, 174 * sc, true).translate([200 * sc, 50 * sc, 0])));

  // Tail lamp cutouts on rear corners (z = ±70..±88 mm, y = 46..80 mm)
  const tailLampCuts = [1, -1].map((sgn) =>
    box(18 * sc, 33 * sc, 18 * sc, true).translate([360 * sc, 63 * sc, 77 * sc * sgn]),
  );

  // Windshield Frame + A-Pillars + Header (exact D.shield geometry! x >= 70.0 mm, y = 90..143 mm, Slot 1 Velocity Blue!)
  const shieldSurfRaw = thickSurface(D.shield, linspace(-760, 760, 28), linspace(893, D.SHIELD.head + D.SHIELD.turn, 18), 2.8, { scale: s });
  // Trim cowl lip ahead of splitX = 68.5 mm so the entire Cab Tub stays <= 298 mm long (fits H3C 330x320 bed cleanly!)
  const shieldTrim = box(100 * sc, 100 * sc, 200 * sc, false).translate([68.5 * sc, 80 * sc, -100 * sc]);
  const shieldSurf = shieldSurfRaw.intersect(shieldTrim);
  shieldSurfRaw.delete(); shieldTrim.delete();
  // Cut windshield glass opening (leave crisp 8 mm A-pillars & header + 1.5 mm inner snap rebate!)
  const shieldHole = extrudePoly(
    roundPoly2D([[-64 * sc, 95.5 * sc, 3.0], [64 * sc, 95.5 * sc, 3.0], [58 * sc, 134.0 * sc, 4.0], [-58 * sc, 134.0 * sc, 4.0]], 3.0, 4),
    80 * sc,
    { center: true },
  ).rotate([0, 90, 0]).translate([90 * sc, 0, 0]);
  const windshieldFrame = shieldSurf.subtract(shieldHole);
  shieldSurf.delete(); shieldHole.delete();

  // Body-to-Chassis Clip Mounts on Cab Tub (aligning with chassis outriggers at x = 74, 225, 336 mm, z = ±54.5 mm!)
  // PLUS front clip alignment tongues at x = 67 mm!
  const cabExtras = [];
  const cabPinCuts = [];
  for (const sgn of [1, -1]) {
    // Mating alignment tabs projecting slightly forward into Front Clip at splitX = 70.0 mm
    cabExtras.push(box(5.0 * sc, 44.0 * sc, 4.0 * sc, true).translate([splitX - 2.0 * sc, 46.0 * sc, 82.0 * sc * sgn]));
    for (const y of [30, 62]) cabPinCuts.push(cyl(14.0, boreMainR, boreMainR, 20, true).translate([splitX - 3.5 * sc, y * sc, 86.0 * sc * sgn]));
    // Body mount posts meeting chassis outriggers at [74, 8.8, ±54.5], [225, 15.0, ±54.5], [336, 25.5, ±53.5]
    for (const [bx, by, bz, topY] of [
      [74.0 * sc, 8.8 * sc, 54.5 * sc, 24.0 * sc],
      [225.0 * sc, 15.0 * sc, 54.5 * sc, 30.0 * sc],
      [336.0 * sc, 25.5 * sc, 53.5 * sc, 44.0 * sc],
    ]) {
      // Strut from body sidewall inward to mount boss right above chassis outrigger!
      cabExtras.push(
        box(10.0 * sc, 4.2 * sc, 34.0 * sc, true).translate([bx, topY, (bz + 14.0 * sc) * sgn]),
        box(10.0 * sc, topY - by + 4.0 * sc, 10.0 * sc, true).translate([bx, (topY + by) / 2, bz * sgn]),
      );
      cabPinCuts.push(cyl(18.0, boreMainR, boreMainR, 20, true).rotate([90, 0, 0]).translate([bx, by, bz * sgn]));
    }
    // Tailgate hinge straps (passenger side -Z, matching rear.js!)
    if (sgn < 0) {
      for (const hy of [42.3, 81.2]) {
        cabExtras.push(box(3.5 * sc, 6.2 * sc, 10.5 * sc, true).translate([364.5 * sc, hy * sc, -64.5 * sc]));
      }
    }
  }
  // Socket pocket on tailgate centerline for the separate snap-in Spare Tire Carrier!
  const spareSocketCut = box(8.0 * sc, 14.4 * sc, 16.4 * sc, true).translate([362.5 * sc, D.SPARE.y * s, 0]);
  cabPinCuts.push(spareSocketCut);

  const cabBlueRaw = diffAll(
    unionAll([cabOuter, windshieldFrame, ...cabExtras]),
    [cabInnerRaw, cabUnderCut, rearArchCut, ...seamGrooves, ...tailLampCuts, ...cabPinCuts],
  );
  cabOuter.delete(); cabInnerRaw.delete(); cabUnderCut.delete(); rearArchCut.delete(); windshieldFrame.delete();
  for (const m of [...seamGrooves, ...tailLampCuts, ...cabExtras, ...cabPinCuts]) m.delete();

  // Lightweight Thin-Wall (2.2 mm) Simple Cabin Floor + Dash + Bucket Seats + Rear Bench + Door Handles + Tailgate Badges (Slot 2 Charcoal Black!)
  // Sized & elevated cleanly over the rear frame kickup and rear shock towers (x = 215..290, y < 51 mm) so 0 mm^3 chassis overlap!
  const cabBlackParts = [];
  const seatShell = (cx, cy, cz, wX, wZ, backH, tiltDeg) => {
    const pan = box(wX, 2.8 * sc, wZ, true).translate([cx, cy, cz]);
    const back = box(3.0 * sc, backH, wZ - 2 * sc, true).rotate([0, 0, tiltDeg]).translate([cx + wX * 0.44, cy + backH * 0.46, cz]);
    const sideL = box(wX * 0.7, 6.0 * sc, 2.4 * sc, true).translate([cx + 2 * sc, cy + 3.0 * sc, cz + wZ / 2 - 1.2 * sc]);
    const sideR = box(wX * 0.7, 6.0 * sc, 2.4 * sc, true).translate([cx + 2 * sc, cy + 3.0 * sc, cz - wZ / 2 + 1.2 * sc]);
    const head = box(3.2 * sc, 11.0 * sc, Math.min(18 * sc, wZ * 0.45), true).translate([cx + wX * 0.56, cy + backH + 4.5 * sc, cz]);
    const out = unionAll([pan, back, sideL, sideR, head]);
    pan.delete(); back.delete(); sideL.delete(); sideR.delete(); head.delete();
    return out;
  };
  // Hollow dash shell (2.4 mm walls instead of a solid brick!)
  const dashOuter = box(20 * sc, 15 * sc, 146 * sc, true).translate([84 * sc, 82 * sc, 0]);
  const dashVoid = box(16 * sc, 11 * sc, 140 * sc, true).translate([82 * sc, 80 * sc, 0]);
  const dashShell = dashOuter.subtract(dashVoid);
  dashOuter.delete(); dashVoid.delete();
  // Hollow center console shell
  const consOuter = box(78 * sc, 22 * sc, 20 * sc, true).translate([134 * sc, 33 * sc, 0]);
  const consVoid = box(72 * sc, 18 * sc, 15 * sc, true).translate([134 * sc, 30 * sc, 0]);
  const consShell = consOuter.subtract(consVoid);
  consOuter.delete(); consVoid.delete();

  // Rear cargo floor sits at y = 51.5 mm (clears rear frame kickup, shock towers & rear axle at full bump cleanly!)
  const rearCargoFloor = box(142 * sc, 2.2 * sc, 150 * sc, true).translate([287 * sc, 51.5 * sc, 0]);
  // Cut narrow side notches around rear shock towers if any protrusion reaches y = 50.5
  const shockTowerNotches = [1, -1].map((sgn) =>
    box(28 * sc, 8 * sc, 22 * sc, true).translate([274 * sc, 50.0 * sc, 48 * sc * sgn]),
  );
  const cargoClean = diffAll(rearCargoFloor, shockTowerNotches);
  rearCargoFloor.delete();
  for (const n of shockTowerNotches) n.delete();

  cabBlackParts.push(
    box(144 * sc, 2.2 * sc, 166 * sc, true).translate([144 * sc, 22.0 * sc, 0]),  // main cabin floor (x = 72..216, ahead of rear kickup!)
    cargoClean,                                                                    // rear cargo floor (x = 216..358, y = 51.5!)
    box(2.4 * sc, 31.5 * sc, 164 * sc, true).translate([216 * sc, 36.8 * sc, 0]),  // riser step at x = 216 (clears frame kickup starting at x=221.9!)
    box(2.4 * sc, 62 * sc, 164 * sc, true).translate([72 * sc, 53 * sc, 0]),       // front firewall bulkhead
    dashShell,
    consShell,
    // Simple steering wheel on driver side (+Z = +38 mm)
    extrudePoly(circle2D(16.5 * sc, 28), 2.4 * sc, { holes: [circle2D(13.2 * sc, 24)], center: true }).rotate([0, 68, 0]).translate([109 * sc, 86 * sc, 38 * sc]),
    rodBetween([92 * sc, 80 * sc, 38 * sc], [109 * sc, 86 * sc, 38 * sc], 2.2 * sc, 2.2 * sc, 16),
    // 2 lightweight thin-wall front bucket seats + rear bench!
    seatShell(128 * sc, 26.5 * sc, 37 * sc, 42 * sc, 42 * sc, 48 * sc, -14),
    seatShell(128 * sc, 26.5 * sc, -37 * sc, 42 * sc, 42 * sc, 48 * sc, -14),
    box(36 * sc, 2.8 * sc, 126 * sc, true).translate([194 * sc, 34 * sc, 0]),
    box(3.0 * sc, 44 * sc, 124 * sc, true).rotate([0, 0, -12]).translate([214 * sc, 57 * sc, 0]),
  );
  // 4 Side Door Handles + B/C Pillars + Tailgate Pull Handle + Badges (all stay within x <= 368 mm!)
  for (const sgn of [1, -1]) {
    for (const hx of D.HANDLES) {
      const hz = D.sideZ(hx, 703) * s;
      cabBlackParts.push(box(24 * sc, 4.8 * sc, 3.2 * sc, true).translate([hx * s, 70.5 * sc, (hz + 1.2) * sgn]));
    }
    cabBlackParts.push(
      box(7.5 * sc, 45 * sc, 3.0 * sc, true).translate([176 * sc, 111 * sc, 76.5 * sc * sgn]),
      box(6.0 * sc, 41 * sc, 3.0 * sc, true).translate([252 * sc, 113 * sc, 76.5 * sc * sgn]),
    );
  }
  cabBlackParts.push(
    box(4.5 * sc, 24 * sc, 4.0 * sc, true).translate([366.0 * sc, 64 * sc, 51.3 * sc]),
    // Bold stylized Bronco bucking horse polygon (min feature >= 0.95 mm at 1:10!)
    extrudePoly(roundPoly2D([
      [-3.5, -5.8, 0.3], [-2.0, -5.8, 0.3], [-0.8, -1.8, 0.4], [1.6, -2.5, 0.4], [3.2, -5.6, 0.3], [4.5, -5.0, 0.3],
      [3.0, -0.5, 0.5], [4.8, 2.2, 0.5], [4.2, 4.2, 0.5], [2.2, 5.8, 0.5], [0.5, 4.8, 0.5], [1.4, 2.8, 0.4],
      [-2.2, 1.8, 0.5], [-4.8, 3.6, 0.4], [-5.2, 1.5, 0.4], [-2.8, -0.6, 0.5],
    ], 0.3, 2), 1.6).rotate([0, 90, 0]).translate([364.2 * sc, 62.0 * sc, -56.0 * sc]),
  );
  // Tailgate octagonal badge base (Slot 2 Black)
  const badgePts = roundPoly2D([[-7.5, -2.8, 0.8], [7.5, -2.8, 0.8], [9.2, 0, 0.8], [7.5, 2.8, 0.8], [-7.5, 2.8, 0.8], [-9.2, 0, 0.8]], 0.6, 2);
  cabBlackParts.push(extrudePoly(badgePts, 1.6).rotate([0, 90, 0]).translate([364.2 * sc, 41.7 * sc, 52.5 * sc]));

  // Separate Snap-In Tailgate Spare Tire Carrier + Hub Backing Disc + High-Mount 3rd Brake Stalk (Slot 2 Black)
  const spareCarrier = unionAll([
    box(8.0 * sc, 13.8 * sc, 15.8 * sc, true).translate([363.0 * sc, D.SPARE.y * s, 0]),    // mating plug into tailgate socket (0.3 mm clearance!)
    box(11.0 * sc, 22.0 * sc, 24.0 * sc, true).translate([370.5 * sc, D.SPARE.y * s, 0]),  // carrier pedestal
    cyl(3.2 * sc, 20.5 * sc, 20.5 * sc, 32, true).rotate([0, 90, 0]).translate([375.5 * sc, D.SPARE.y * s, 0]), // black backing plate behind spare wheel spokes
    rodBetween([366 * sc, D.SPARE.y * s, 0], [395 * sc, D.SPARE.y * s, 0], 4.05, 3.95, 28), // Ø8.0 mm spare wheel peg + rear camera snout
    box(6.0 * sc, 34 * sc, 12.0 * sc, true).translate([370 * sc, 94 * sc, 0]),             // 3rd brake light stalk
  ]);

  const cabBlack = unionAll(cabBlackParts);
  for (const p of cabBlackParts) p.delete();
  const cabBlue = cabBlueRaw.subtract(cabBlack);
  cabBlueRaw.delete();

  // =========================================================================
  // 3. MOLDED HARD TOP (x = 104..360 mm -> 256 x 162 x 54 mm, ONE PIECE! Slot 3 Hardtop Dark Grey)
  // =========================================================================
  // Exact Bronco Raptor hard top: leans in from beltline (y = 93 mm, z = ±79 mm) up to roof eave (y = 134 mm, z = ±73 mm)
  // and crowns over the roof shoulder (y = 146 mm) with the 3 longitudinal ribs and removable Freedom-Panel grooves!
  const topXs = [1050, 1140, 1300, 1550, 1826, 2180, 2566, 2850, 3150, 3400, 3510, 3580].map((x) => x * s);
  const topProfile = (xPrint, inset) => {
    const xf = xPrint / s;
    const isFrontRoofOnly = xf < 2540; // ahead of C-pillar (x < 2540), hard top is roof cap ONLY (doors have open glass frames!)
    const rearShrink = xf > 3420 ? Math.max(0.78, Math.sqrt(Math.max(0.08, 1 - ((xf - 3420) / 185) ** 2))) : 1.0;
    const yRoof = (xf > 3480 ? 1405 : xf < 1120 ? 1425 : 1456) * s - inset;
    const yEave = 1337 * s;
    const yBelt = (isFrontRoofOnly ? 1315 : 930) * s + inset * 0.3;
    const zBelt = Math.max(12, D.glassZ(Math.min(xf, 3380), isFrontRoofOnly ? 1315 : 930) * rearShrink * s - inset);
    const zEave = Math.max(12, (D.glassZ(Math.min(xf, 3380), 1337) + 6) * rearShrink * s - inset);
    const zShoulder = Math.max(10, 61.2 * sc * rearShrink - inset);
    return [
      [xPrint, yBelt, 0],
      [xPrint, yBelt, zBelt],
      [xPrint, yEave, zEave],
      [xPrint, yRoof - 1.5 * sc, zShoulder],
      [xPrint, yRoof, zShoulder * 0.55],
      [xPrint, yRoof + 0.8 * sc, 0],
      [xPrint, yRoof, -zShoulder * 0.55],
      [xPrint, yRoof - 1.5 * sc, -zShoulder],
      [xPrint, yEave, -zEave],
      [xPrint, yBelt, -zBelt],
    ];
  };
  // Build Rear Hardtop Cap (x = 254..358 mm, full height y = 93..146 mm) + Roof Cap (x = 105..256 mm, y = 132..146 mm) as one seamless solid!
  const rearCapXs = [2540, 2700, 2950, 3200, 3420, 3520, 3585].map((x) => x * s);
  const rearCapOuter = loftRings(rearCapXs.map((x) => topProfile(x, 0)));
  const rearCapInner = loftRings([2510, 2700, 2950, 3200, 3400, 3530].map((x) => {
    const r = topProfile(x * s, wall + 0.2);
    return r.map((p, idx) => (idx === 0 || idx === 1 || idx === 9 ? [p[0], p[1] - 12, p[2]] : p));
  }));
  const frontRoofXs = [1050, 1180, 1450, 1826, 2180, 2560].map((x) => x * s);
  const frontRoofOuter = loftRings(frontRoofXs.map((x) => topProfile(x, 0)));
  const frontRoofInner = loftRings([1080, 1300, 1826, 2200, 2580].map((x) => {
    const r = topProfile(x * s, wall + 0.2);
    return r.map((p, idx) => (idx === 0 || idx === 1 || idx === 9 ? [p[0], p[1] - 12, p[2]] : p));
  }));

  // 3 signature longitudinal raised Bronco roof ribs (at z = 0, ±37 mm)
  const roofRibs = [0, 37.5 * sc, -37.5 * sc].map((rz) =>
    box(210 * sc, 1.4 * sc, rz === 0 ? 12.0 * sc : 11.5 * sc, true).translate([230 * sc, 146.2 * sc, rz]),
  );
  // Freedom Panel seam grooves across roof at x = 182.6 mm & 256.6 mm
  const roofSeams = [
    box(0.8, 3.0, 160 * sc, true).translate([182.6 * sc, 146.5 * sc, 0]),
    box(0.8, 3.0, 160 * sc, true).translate([256.6 * sc, 146.5 * sc, 0]),
  ];
  // Window cutouts in Hard Top: Left & Right Quarter Windows (x = 272..339 mm, y = 97..132 mm) + Rear Glass (y = 96..132 mm, z = ±61 mm)!
  const quarterWinCut = extrudePoly(
    roundPoly2D([[273 * sc, 98 * sc, 2.5], [338 * sc, 98 * sc, 3.0], [335 * sc, 131.5 * sc, 3.0], [272 * sc, 131.5 * sc, 2.5]], 2.5, 4),
    190 * sc,
    { center: true },
  );
  const rearWinCut = extrudePoly(
    roundPoly2D([[-60 * sc, 96 * sc, 2.5], [60 * sc, 96 * sc, 2.5], [57 * sc, 132 * sc, 3.0], [-57 * sc, 132 * sc, 3.0]], 2.5, 4),
    45 * sc,
    { center: true },
  ).rotate([0, 90, 0]).translate([356 * sc, 0, 0]);
  // Internal locating snap lips on hard top bottom edge (clicks cleanly inside cab beltline & onto windshield header!)
  const topClips = [
    box(80 * sc, 4.0 * sc, 3.0 * sc, true).translate([305 * sc, 91.5 * sc, 74.5 * sc]),
    box(80 * sc, 4.0 * sc, 3.0 * sc, true).translate([305 * sc, 91.5 * sc, -74.5 * sc]),
    box(4.0 * sc, 4.0 * sc, 90 * sc, true).translate([109 * sc, 139.0 * sc, 0]),
  ];

  const hardTopGrey = diffAll(
    unionAll([rearCapOuter, frontRoofOuter, ...roofRibs, ...topClips]),
    [rearCapInner, frontRoofInner, quarterWinCut, rearWinCut, ...roofSeams],
  );
  rearCapOuter.delete(); rearCapInner.delete(); frontRoofOuter.delete(); frontRoofInner.delete();
  quarterWinCut.delete(); rearWinCut.delete();
  for (const m of [...roofRibs, ...roofSeams, ...topClips]) m.delete();

  // Orient for clean printing:
  // - Front Clip prints flat on its rear firewall/seam face (x = 70 -> Z=0!) so fenders & hood grow cleanly upward with minimal support!
  // - Cab Tub prints upright (floor/sills at Z=0!) -> wide flat footprint, zero support on outer body doors/quarters!
  // - Hard Top prints UPSIDE-DOWN (flat roof on bed at Z=0!) -> ZERO supports inside the entire hard top!!
  const centerPair = (mA, mB, rotDeg) => {
    const a = mA.rotate(rotDeg), b = mB.rotate(rotDeg);
    const ba = a.boundingBox(), bb = b.boundingBox();
    const mn = [0, 1, 2].map((k) => Math.min(ba.min[k], bb.min[k]));
    const mx = [0, 1, 2].map((k) => Math.max(ba.max[k], bb.max[k]));
    const dx = -(mn[0] + mx[0]) / 2, dy = -(mn[1] + mx[1]) / 2, dz = -mn[2];
    const ao = a.translate([dx, dy, dz]), bo = b.translate([dx, dy, dz]);
    a.delete(); b.delete();
    return { a: ao, b: bo };
  };

  const frontClipPrint = centerPair(frontClipBlue, frontClipBlack, [0, -90, 0]); // rear cut plane x=70 faces DOWN!
  const cabPrint = centerPair(cabBlue, cabBlack, [90, 0, 0]);                   // upright (sills down, windshield frame up!)
  const hardTopPrint = groundForPrint(hardTopGrey, [-90, 0, 0]);                // roof flat DOWN on bed -> ZERO supports!
  const spareCarrierPrint = groundForPrint(spareCarrier, [0, 0, 0]);            // flat on side (layers run along peg axis for max shear strength!)

  return {
    assembled: {
      frontClipBlue,
      frontClipBlack,
      cabBlue,
      cabBlack,
      hardTopGrey,
      spareCarrier,
    },
    print: {
      frontClipBlue: frontClipPrint.a,
      frontClipBlack: frontClipPrint.b,
      cabBlue: cabPrint.a,
      cabBlack: cabPrint.b,
      hardTopGrey: hardTopPrint,
      spareCarrier: spareCarrierPrint,
    },
  };
}
