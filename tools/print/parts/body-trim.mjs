// Stage 3B: Bronco Raptor Multi-Colour Body Trim, Grille with Legible FORD Letters, Headlamps & Amber DRLs,
// Body-Color Fender Flares, Ford Steel Front & Rear Bumpers + Silver Skid Plate + Tow Hooks + Dual Exhaust,
// Rear Tail Lamps + 3rd Brake Light, Side Mirrors, Running Boards, and Snap-In Translucent Glass & Lenses!
import * as D from '../../../site/garage/bronco-raptor/dims.js';
import {
  box, cyl, sphere, unionAll, diffAll, extrudePoly, revolveProfile, sweepBeam, rodBetween,
  thickSurface, loftRings, roundPoly2D, roundRect2D, circle2D, linspace,
  groundForPrint,
} from '../lib/cad.mjs';

/** Build the Front Grille + Legible FORD Letters + Headlamp Reflector Bowls + Amber DRL Rings & 3 Raptor Markers.
 *  Multi-colour assembly: Slot 2 (Black grille & FORD), Slot 4 (Silver reflector bowls), Slot 6 (Translucent Amber DRLs & 3 markers). */
function buildGrilleAssembly(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  // Grille sits across x = -78..-72 mm, y = 44.5..72.0 mm, z = -82..+82 mm (flat/gently curved snap-in nose module!)
  const gx = (z) => D.grilleX(z / s) * s;

  // 1. Main Grille Frame + Backing Plate + Recessed Honeycomb + Center Letter Bar (Slot 2 Charcoal Black)
  const outerRect = roundPoly2D([
    [-81.5 * sc, 45.0 * sc, 3.5], [81.5 * sc, 45.0 * sc, 3.5],
    [82.0 * sc, 72.0 * sc, 3.0], [-82.0 * sc, 72.0 * sc, 3.0],
  ], 3.0, 4);
  const lampL = circle2D(10.8 * sc, 36, 69.7 * sc, 59.9 * sc);
  const lampR = circle2D(10.8 * sc, 36, -69.7 * sc, 59.9 * sc);
  // Front bezel rim (with openings for both round headlamps)
  const bezel = extrudePoly(outerRect, 5.5 * sc, { holes: [lampL, lampR] }).rotate([0, -90, 0]).translate([-73.0 * sc, 0, 0]);
  // Solid dark backing behind grille & headlamp buckets (prevents light leak and strengthens grille!)
  const backPlate = extrudePoly(
    roundPoly2D([[-80 * sc, 46 * sc, 2.5], [80 * sc, 46 * sc, 2.5], [80 * sc, 71 * sc, 2.5], [-80 * sc, 71 * sc, 2.5]], 2.5, 4),
    2.2 * sc,
  ).rotate([0, -90, 0]).translate([-71.0 * sc, 0, 0]);
  // Subtle grille mesh slats above & below the FORD bar
  const slats = [];
  for (const sy of [48.5, 51.5, 67.5, 70.0]) {
    slats.push(box(2.5 * sc, 1.1 * sc, 108 * sc, true).translate([-76.5 * sc, sy * sc, 0]));
  }
  for (let i = -5; i <= 5; i++) {
    slats.push(box(2.5 * sc, 22 * sc, 1.2 * sc, true).translate([-76.5 * sc, 58.5 * sc, i * 10.5 * sc]));
  }
  // Center horizontal carrier bar behind FORD letters
  const bar = box(3.5 * sc, 12.0 * sc, 96 * sc, true).translate([-77.0 * sc, 59.5 * sc, 0]);

  // Real Legible 3D FORD Block Letters (10.0 mm tall, 2.1 mm bold stroke, 2.4 mm proud -> super crisp on 0.4 mm nozzle!)
  // Viewed from front (-X looking toward +X): driver's side (+Z) is on the RIGHT, passenger side (-Z) is on the LEFT!
  // Wait: standing in front of truck facing +X, LEFT of photo is -Z (passenger) -> 'F', then 'O', 'R', 'D' toward +Z (driver)!
  const letterDepth = 2.6 * sc;
  const letterX = -78.6 * sc;
  const makeLetter = (outer2D, holes2D = []) =>
    extrudePoly(outer2D, letterDepth, { holes: holes2D }).rotate([0, -90, 0]).translate([letterX, 54.5 * sc, 0]);
  // Note: rotateY(-90) maps local +X -> +Z (right of front photo!), local +Y -> +Y (up!), local +Z -> -X (forward proud!)
  const H = 10.0 * sc, T = 2.2 * sc;
  const letterF = makeLetter([
    [-40 * sc, 0], [-40 * sc + T, 0], [-40 * sc + T, 4.0 * sc], [-26 * sc, 4.0 * sc],
    [-26 * sc, 4.0 * sc + T], [-40 * sc + T, 4.0 * sc + T], [-40 * sc + T, H - T],
    [-24 * sc, H - T], [-24 * sc, H], [-40 * sc, H],
  ]);
  const letterO = makeLetter(
    roundPoly2D([[-19 * sc, 0, 1.8], [-3 * sc, 0, 1.8], [-3 * sc, H, 1.8], [-19 * sc, H, 1.8]], 1.8, 3),
    [roundPoly2D([[-19 * sc + T, T, 0.8], [-3 * sc - T, T, 0.8], [-3 * sc - T, H - T, 0.8], [-19 * sc + T, H - T, 0.8]], 0.8, 2)],
  );
  const letterR = makeLetter(
    [
      [3 * sc, 0], [3 * sc + T, 0], [3 * sc + T, 3.8 * sc], [13.5 * sc, 3.8 * sc],
      [16.5 * sc, 0], [19.5 * sc, 0], [16.2 * sc, 4.2 * sc], [19.0 * sc, 5.4 * sc],
      [19.0 * sc, H - 1.5 * sc], [17.0 * sc, H], [3 * sc, H],
    ],
    [[[3 * sc + T, 5.8 * sc], [16.2 * sc, 5.8 * sc], [16.2 * sc, H - T], [3 * sc + T, H - T]]],
  );
  const letterD = makeLetter(
    roundPoly2D([[24 * sc, 0, 0.2], [38 * sc, 0, 2.2], [40.5 * sc, 2.5 * sc, 1.5], [40.5 * sc, H - 2.5 * sc, 1.5], [38 * sc, H, 2.2], [24 * sc, H, 0.2]], 0.5, 3),
    [[[24 * sc + T, T], [36.8 * sc, T], [38.0 * sc, 2.6 * sc], [38.0 * sc, H - 2.6 * sc], [36.8 * sc, H - T], [24 * sc + T, H - T]]],
  );
  const grilleBlackRaw = unionAll([bezel, backPlate, ...slats, bar, letterF, letterO, letterR, letterD]);
  bezel.delete(); backPlate.delete(); bar.delete(); letterF.delete(); letterO.delete(); letterR.delete(); letterD.delete();
  for (const s0 of slats) s0.delete();

  // 2. Headlamp Reflector Bowls (Slot 4 Cast Silver)
  const silverParts = [];
  for (const sgn of [1, -1]) {
    const cz = 69.7 * sc * sgn, cy = 59.9 * sc;
    silverParts.push(
      extrudePoly(circle2D(8.2 * sc, 32), 2.0 * sc).rotate([0, -90, 0]).translate([-73.4 * sc, cy, cz]),
      // Dual internal projector lenses inside bowl
      box(2.2 * sc, 3.0 * sc, 9.0 * sc, true).translate([-75.0 * sc, cy + 3.0 * sc, cz]),
      box(2.2 * sc, 3.0 * sc, 9.0 * sc, true).translate([-75.0 * sc, cy - 3.0 * sc, cz]),
    );
  }
  const grilleSilver = unionAll(silverParts);
  for (const p of silverParts) p.delete();

  // 3. Signature Bronco Raptor Amber DRL Rings + Horizontal DRL Bars + 3 Top Grille Marker Lights (Slot 6 Translucent Amber!)
  const amberParts = [];
  for (const sgn of [1, -1]) {
    const cz = 69.7 * sc * sgn, cy = 59.9 * sc;
    // Signature round DRL halo ring (OD 20.4 mm, ID 16.6 mm -> 1.9 mm crisp glowing amber band!)
    amberParts.push(
      extrudePoly(circle2D(10.2 * sc, 40), 2.4 * sc, { holes: [circle2D(8.3 * sc, 36)] }).rotate([0, -90, 0]).translate([-76.6 * sc, cy, cz]),
      // Horizontal DRL signature bar running inward from headlamp ring toward FORD letters!
      box(2.4 * sc, 2.2 * sc, 23.0 * sc, true).translate([-77.8 * sc, cy, 55.5 * sc * sgn]),
    );
  }
  // 3 iconic Raptor amber grille marker lights along the top edge (z = -18.3, 0, +18.3 mm, y = 70.0 mm!)
  for (const mz of [-18.3 * sc, 0, 18.3 * sc]) {
    amberParts.push(box(2.6 * sc, 1.8 * sc, 4.4 * sc, true).translate([-78.4 * sc, 70.0 * sc, mz]));
  }
  const grilleAmber = unionAll(amberParts);
  for (const p of amberParts) p.delete();

  const grilleBlack = diffAll(grilleBlackRaw, [grilleSilver, grilleAmber]);
  grilleBlackRaw.delete();

  // Orient flat face-UP (+Z = forward nose!) so FORD letters, DRL rings & 3 markers print crispest on top layer with ZERO supports!
  const rot = [0, 90, 0]; // -X maps to +Z (face UP!)
  const bR = grilleBlack.rotate(rot), sR = grilleSilver.rotate(rot), aR = grilleAmber.rotate(rot);
  const bb = bR.boundingBox();
  const dx = -(bb.min[0] + bb.max[0]) / 2, dy = -(bb.min[1] + bb.max[1]) / 2, dz = -bb.min[2];
  const print = {
    black: bR.translate([dx, dy, dz]),
    silver: sR.translate([dx, dy, dz]),
    amber: aR.translate([dx, dy, dz]),
  };
  bR.delete(); sR.delete(); aR.delete();

  return { assembled: { black: grilleBlack, silver: grilleSilver, amber: grilleAmber }, print };
}

/** Build all 4 Body-Color Bronco Raptor Fender Flares (exact D.FLARE_F & D.FLARE_R curves thickened 2.6 mm, Slot 1 Velocity Blue!). */
function buildFenderFlares(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;

  const makeFlare = (F, isFront) => {
    const seam = F.seam;
    const lip = F.lip;
    const N = 26;
    const sample = (pts, t) => {
      const f = t * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const k = f - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    };
    const wCx = isFront ? 0 : D.WHEELBASE * s;
    const outerRings = [];
    const innerRings = [];
    const thick = 2.6 * sc;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const [sx, sy] = sample(seam, t);
      const [lx, ly] = sample(lip, t);
      const zIn = (D.sideZ(Math.max(200, Math.min(3330, sx)), Math.min(820, sy)) - 12) * s;
      const zOutRaw = F.out(Math.max(isFront ? -430 : 2380, Math.min(isFront ? 600 : 3540, lx))) * s;
      const zOut = Math.max(zIn + thick + 2.0, zOutRaw);
      const lipX = lx * s, lipY = (ly + 16) * s; // +1.6 mm bump margin for 37" TPU tire!
      let rx = lipX - wCx, ry = lipY;
      const rl = Math.hypot(rx, ry) || 1;
      rx /= rl; ry /= rl;
      const pTop = [sx * s, sy * s];
      const dRad = (pTop[0] - lipX) * rx + (pTop[1] - lipY) * ry;
      const seamX = dRad < 6.5 * sc ? lipX + rx * 6.5 * sc : pTop[0];
      const seamY = dRad < 6.5 * sc ? lipY + ry * 6.5 * sc : pTop[1];
      const crestX = lipX + rx * 3.2 * sc;
      const crestY = lipY + ry * 3.2 * sc;
      // Convex 4-vertex outer block + exact offset inner cavity subtracted by manifold-3d CSG -> mathematically 0 self-intersections!
      outerRings.push([
        [seamX, seamY, zIn],
        [crestX, crestY, zOut],
        [lipX, lipY, zOut],
        [lipX, lipY, zIn],
      ]);
      innerRings.push([
        [seamX - rx * thick, seamY - ry * thick, zIn - 2.0],
        [crestX - rx * thick, crestY - ry * thick, zOut - thick],
        [lipX - rx * 1.5, lipY - ry * 1.5, zOut - thick],
        [lipX - rx * 1.5, lipY - ry * 1.5, zIn - 2.0],
      ]);
    }
    const outer = loftRings(outerRings);
    const inner = loftRings(innerRings);
    const shell = outer.subtract(inner);
    outer.delete(); inner.delete();
    return shell;
  };

  const frontL = makeFlare(D.FLARE_F, true);
  const frontR = frontL.mirror([0, 0, 1]);
  const rearL = makeFlare(D.FLARE_R, false);
  const rearR = rearL.mirror([0, 0, 1]);

  return {
    assembled: { frontL, frontR, rearL, rearR },
    print: {
      // Lay each flare flat on its inboard body-mating edge (Z down on bed!) -> smooth curved arch, minimal supports!
      frontL: groundForPrint(frontL, [0, 0, 0]),
      frontR: groundForPrint(frontR, [180, 0, 0]),
      rearL: groundForPrint(rearL, [0, 0, 0]),
      rearR: groundForPrint(rearR, [180, 0, 0]),
    },
  };
}

/** Build Ford Steel Front Bumper + Silver Bash Plate + Chin Skid + Cast Tow Hooks + Fog Pods (multi-colour: Slots 2 & 4). */
function buildFrontBumper(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  // Sweep steel bumper bar along Ford's exact curved nose contour (high-clearance Raptor stubby ends clear 37" tire at full lock!)
  const zs = linspace(-89, 89, 21).map((z) => z * sc);
  const noseX = (zPrint) => {
    const az = Math.abs(zPrint) / sc;
    return Math.min(-55.5, -79.0 + 0.0022 * az * az + Math.max(0, az - 76) * 0.35) * sc;
  };
  const barPts = zs.map((z) => [[noseX(z), 31.2 * sc, z], 4.2 * sc, 4.2 * sc]);
  const mainBar = sweepBeam(barPts, { up: [0, 1, 0], cornerR: 0.9 });
  // Lower bumper wings / fog pod housings on left & right (z = ±58..±91 mm, kept forward of x = -70.5 so 37" tire clears at full steer!) + chassis frame mounting arms
  const blackParts = [mainBar];
  for (const sgn of [1, -1]) {
    blackParts.push(
      box(8.5 * sc, 13.5 * sc, 31 * sc, true).translate([-75.0 * sc, 21.5 * sc, 73.5 * sc * sgn]),
      // Mounting horn sleeves that slide onto front frame rails at x = -58.5, y = 15.8, z = ±43.0 mm!
      box(22.0 * sc, 9.0 * sc, 8.0 * sc, true).translate([-65.0 * sc, 18.0 * sc, 43.0 * sc * sgn]),
      box(12.0 * sc, 14.0 * sc, 8.0 * sc, true).translate([-72.0 * sc, 24.0 * sc, 43.0 * sc * sgn]),
    );
  }
  const bumperBlackRaw = unionAll(blackParts);
  for (const p of blackParts) p.delete();

  // Iconic Silver Bash Plate + Angled Front Skid Plate + Dual Cast Front Tow Hooks (Slot 4 Cast Silver!)
  const silverParts = [
    // Front vertical bash plate across center (z = -58..+58 mm, y = 8..28 mm)
    box(4.5 * sc, 19.5 * sc, 114 * sc, true).translate([-76.8 * sc, 18.0 * sc, 0]),
    // Angled chin skid plate sweeping down and back under front differential (-76..-22 mm, y = 8..-11 mm!)
    sweepBeam([
      [[-76.0 * sc, 8.5 * sc, 0], 56 * sc, 2.0 * sc],
      [[-64.0 * sc, -2.5 * sc, 0], 46 * sc, 2.0 * sc],
      [[-40.0 * sc, -8.5 * sc, 0], 34 * sc, 2.0 * sc],
      [[-24.0 * sc, -11.2 * sc, 0], 30 * sc, 2.0 * sc],
    ], { up: [0, 1, 0], cornerR: 0.4 }),
  ];
  // Dual cast front tow hooks (with closed ring eyes!) at z = ±40.0 mm, y = 21.0 mm
  for (const sgn of [1, -1]) {
    const hook2D = roundPoly2D([
      [-74 * sc, 26 * sc, 0.8], [-82.5 * sc, 25 * sc, 2.2], [-83 * sc, 16 * sc, 2.2], [-74 * sc, 15 * sc, 0.8],
    ], 1.2, 4);
    const eye2D = circle2D(2.2 * sc, 16, -78.8 * sc, 20.5 * sc);
    silverParts.push(extrudePoly(hook2D, 3.6 * sc, { holes: [eye2D], center: true }).translate([0, 0, 40.0 * sc * sgn]));
  }
  const bumperSilver = unionAll(silverParts);
  for (const p of silverParts) p.delete();
  const bumperBlack = bumperBlackRaw.subtract(bumperSilver);
  bumperBlackRaw.delete();

  // Print orientation: upright on bottom skid/bash edge (or flat back x=-54 down!)
  const rot = [0, 90, 0]; // rear mounting face flat on bed -> ZERO supports on tow hooks or bash plate!
  const bR = bumperBlack.rotate(rot), sR = bumperSilver.rotate(rot);
  const ba = bR.boundingBox(), bs = sR.boundingBox();
  const mn = [0, 1, 2].map((k) => Math.min(ba.min[k], bs.min[k]));
  const mx = [0, 1, 2].map((k) => Math.max(ba.max[k], bs.max[k]));
  const dx = -(mn[0] + mx[0]) / 2, dy = -(mn[1] + mx[1]) / 2, dz = -mn[2];
  const print = { black: bR.translate([dx, dy, dz]), silver: sR.translate([dx, dy, dz]) };
  bR.delete(); sR.delete();

  return { assembled: { black: bumperBlack, silver: bumperSilver }, print };
}

/** Build Ford Steel Rear Bumper + Hitch + Dual Angled Silver Exhaust Tips (multi-colour: Slots 2 & 4). */
function buildRearBumper(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const zs = linspace(-94, 94, 19).map((z) => z * sc);
  const rearX = (zPrint) => {
    const az = Math.abs(zPrint) / sc;
    return (371.5 - Math.max(0, az - 74) * 0.92 - 0.0005 * az * az) * sc;
  };
  const bar = sweepBeam(zs.map((z) => [[rearX(z), 19.5 * sc, z], 6.5 * sc, 10.5 * sc]), { up: [0, 1, 0], cornerR: 1.0 });
  // Frame horn mounting arms + central tow hitch receiver box
  const blackParts = [
    bar,
    box(16 * sc, 8.0 * sc, 8.0 * sc, true).translate([360 * sc, 18.6 * sc, 44.5 * sc]),
    box(16 * sc, 8.0 * sc, 8.0 * sc, true).translate([360 * sc, 18.6 * sc, -44.5 * sc]),
    // Hitch receiver tube at center
    extrudePoly(roundRect2D(6.6 * sc, 6.6 * sc, 0.8), 14 * sc, { holes: [roundRect2D(4.2 * sc, 4.2 * sc, 0.4)], center: true }).rotate([0, 90, 0]).translate([365 * sc, 6.0 * sc, 0]),
    box(10 * sc, 10 * sc, 8.0 * sc, true).translate([364 * sc, 11.0 * sc, 0]),
  ];
  const rearBlackRaw = unionAll(blackParts);
  for (const p of blackParts) p.delete();

  // Dual angled stainless exhaust tips on driver's side (z = 31.8 & 39.8 mm, per rear.js!)
  const tips = [31.8 * sc, 39.8 * sc].map((tz) =>
    extrudePoly(circle2D(3.8 * sc, 24), 16 * sc, { holes: [circle2D(2.6 * sc, 20)], center: true }).rotate([0, 90, 0]).translate([356 * sc, 4.5 * sc, tz]),
  );
  // Hanger bracket joining exhaust tips cleanly to bumper underside
  const tipHanger = box(6 * sc, 10 * sc, 14 * sc, true).translate([358 * sc, 10 * sc, 35.8 * sc]);
  const rearSilver = unionAll([...tips, tipHanger]);
  tipHanger.delete();
  for (const t of tips) t.delete();
  const rearBlack = rearBlackRaw.subtract(rearSilver);
  rearBlackRaw.delete();

  const rot = [0, -90, 0]; // rear face UP, inner mount side flat on bed!
  const bR = rearBlack.rotate(rot), sR = rearSilver.rotate(rot);
  const ba = bR.boundingBox(), bs = sR.boundingBox();
  const mn = [0, 1, 2].map((k) => Math.min(ba.min[k], bs.min[k]));
  const mx = [0, 1, 2].map((k) => Math.max(ba.max[k], bs.max[k]));
  const dx = -(mn[0] + mx[0]) / 2, dy = -(mn[1] + mx[1]) / 2, dz = -mn[2];
  const print = { black: bR.translate([dx, dy, dz]), silver: sR.translate([dx, dy, dz]) };
  bR.delete(); sR.delete();

  return { assembled: { black: rearBlack, silver: rearSilver }, print };
}

/** Build Rear Tail Lamp Pods + 3rd Brake Light (Slots 2 Black + 7 Translucent Red), Side Mirrors (Slots 2, 4, 6), and Running Boards (Slot 2). */
function buildSideAndRearTrim(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;

  // 1. Rear Tail Lamps (L/R) — Black frame + Translucent Red upper/lower smoked lenses!
  const makeTailLamp = (sgn) => {
    const z0 = 76.5 * sc * sgn;
    const house = box(6.5 * sc, 32.0 * sc, 15.5 * sc, true).translate([362.5 * sc, 63.0 * sc, z0]);
    const lensUp = box(3.5 * sc, 10.5 * sc, 11.5 * sc, true).translate([365.5 * sc, 72.5 * sc, z0]);
    const lensLow = box(3.5 * sc, 10.5 * sc, 11.5 * sc, true).translate([365.5 * sc, 53.0 * sc, z0]);
    const red = unionAll([lensUp, lensLow]);
    lensUp.delete(); lensLow.delete();
    const black = house.subtract(red);
    house.delete();
    return { black, red };
  };
  const tailL = makeTailLamp(1), tailR = makeTailLamp(-1);
  // High-mount 3rd brake light lens above spare (Slot 7 Translucent Red)
  const brake3rdRed = box(4.5 * sc, 5.2 * sc, 34 * sc, true).translate([372 * sc, 112 * sc, 0]);

  // 2. Side Mirrors (L/R) — Black housing + Silver mirror face + Amber turn signal strip!
  const makeMirror = (sgn) => {
    const arm = sweepBeam([
      [[64 * sc, 89 * sc, 77 * sc * sgn], 2.5 * sc, 2.2 * sc],
      [[75 * sc, 93 * sc, 89 * sc * sgn], 2.5 * sc, 2.2 * sc],
    ], { cornerR: 0.6 });
    const head = extrudePoly(roundRect2D(10 * sc, 16 * sc, 2.2 * sc), 19 * sc, { center: true }).translate([80 * sc, 98.5 * sc, 98 * sc * sgn]);
    const face = box(1.8 * sc, 12.5 * sc, 15 * sc, true).translate([85.0 * sc, 98.5 * sc, 98 * sc * sgn]);
    const amber = box(1.8 * sc, 2.4 * sc, 10 * sc, true).translate([74.8 * sc, 98.5 * sc, 101 * sc * sgn]);
    const black = diffAll(unionAll([arm, head]), [face, amber]);
    arm.delete(); head.delete();
    return { black, silver: face, amber };
  };
  const mirL = makeMirror(1), mirR = makeMirror(-1);

  // 3. Side Running Boards / Steps (L/R, x = 72..242 mm, y = 1..4 mm, z = ±84..±94 mm, Slot 2 Black)
  const makeStep = (sgn) => {
    const board = extrudePoly(roundRect2D(168 * sc, 11.5 * sc, 2.5 * sc), 3.0 * sc, { center: true })
      .rotate([90, 0, 0]).translate([157 * sc, 3.0 * sc, 88.5 * sc * sgn]);
    const brk1 = box(10 * sc, 5.0 * sc, 24 * sc, true).translate([114 * sc, 5.5 * sc, 74 * sc * sgn]);
    const brk2 = box(10 * sc, 5.0 * sc, 24 * sc, true).translate([220 * sc, 5.5 * sc, 74 * sc * sgn]);
    const out = unionAll([board, brk1, brk2]);
    board.delete(); brk1.delete(); brk2.delete();
    return out;
  };
  const stepL = makeStep(1), stepR = makeStep(-1);

  const orientMulti = (mapObj, rot) => {
    const rotated = Object.fromEntries(Object.entries(mapObj).map(([k, m]) => [k, m.rotate(rot)]));
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const m of Object.values(rotated)) {
      const b = m.boundingBox();
      for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], b.min[i]); mx[i] = Math.max(mx[i], b.max[i]); }
    }
    const dx = -(mn[0] + mx[0]) / 2, dy = -(mn[1] + mx[1]) / 2, dz = -mn[2];
    const out = Object.fromEntries(Object.entries(rotated).map(([k, m]) => [k, m.translate([dx, dy, dz])]));
    for (const m of Object.values(rotated)) m.delete();
    return out;
  };

  return {
    assembled: {
      tailLBlack: tailL.black, tailLRed: tailL.red,
      tailRBlack: tailR.black, tailRRed: tailR.red,
      brake3rdRed,
      mirLBlack: mirL.black, mirLSilver: mirL.silver, mirLAmber: mirL.amber,
      mirRBlack: mirR.black, mirRSilver: mirR.silver, mirRAmber: mirR.amber,
      stepL, stepR,
    },
    print: {
      tailL: orientMulti(tailL, [0, -90, 0]),
      tailR: orientMulti(tailR, [0, -90, 0]),
      brake3rdRed: groundForPrint(brake3rdRed, [0, -90, 0]),
      mirL: orientMulti(mirL, [90, 0, 0]),
      mirR: orientMulti(mirR, [90, 0, 0]),
      stepL: groundForPrint(stepL, [90, 0, 0]),
      stepR: groundForPrint(stepR, [90, 0, 0]),
    },
  };
}

/** Build all Snap-In Translucent Smoke / Clear Glass Panes & Clear Lamp Lenses (Slot 9 PETG Translucent)!
 *  Every window prints FLAT on Plate 7 for crystal-clear optical quality with zero stair-stepping! */
function buildGlassAndLenses(cfg) {
  const s = cfg.s;
  const sc = 10 / cfg.scale;
  const gt = cfg.minWallGlass; // 1.4 mm clear PETG pane thickness!

  // 1. Windshield pane (fits flush inside windshieldFrame opening, pitched backward at exact 24.0 deg rake via rotateZ!)
  const windshieldFlat = extrudePoly(
    roundPoly2D([[-64 * sc, -21.5 * sc, 2.5], [64 * sc, -21.5 * sc, 2.5], [58 * sc, 21.5 * sc, 3.5], [-58 * sc, 21.5 * sc, 3.5]], 2.5, 4),
    gt,
    { center: true },
  );
  const windshieldAsm = windshieldFlat.rotate([0, 90, 0]).rotate([0, 0, -24.0]).translate([90.5 * sc, 114.8 * sc, 0]);

  // 2. Front Door Glass (L/R), Rear Door Glass (L/R), Quarter Hardtop Glass (L/R)
  const frontDoorFlat = extrudePoly(roundPoly2D([[86 * sc, 91 * sc, 1.5], [169 * sc, 91 * sc, 1.5], [171 * sc, 131.5 * sc, 2.0], [111 * sc, 131.5 * sc, 2.5]], 1.5, 3), gt);
  const rearDoorFlat = extrudePoly(roundPoly2D([[182 * sc, 91 * sc, 1.5], [248 * sc, 91 * sc, 1.5], [250 * sc, 131.5 * sc, 2.0], [181 * sc, 131.5 * sc, 2.0]], 1.5, 3), gt);
  const quarterFlat = extrudePoly(roundPoly2D([[273 * sc, 97.5 * sc, 2.2], [338 * sc, 97.5 * sc, 2.8], [335 * sc, 131.5 * sc, 2.8], [272 * sc, 131.5 * sc, 2.2]], 2.2, 3), gt);

  const placeSidePane = (flat, sgn, zAvg) => {
    const b = flat.boundingBox();
    const cy = (b.min[1] + b.max[1]) / 2;
    const cx = (b.min[0] + b.max[0]) / 2;
    // Lean inward ~9 deg matching D.glassZ greenhouse tumblehome!
    return flat.translate([-cx, -cy, -gt / 2]).rotate([sgn * -8.5, 0, 0]).translate([cx, cy, zAvg * sgn]);
  };

  // 3. Rear Tailgate Glass (pitched forward 7.5 deg to sit flush in hardtop rear opening!)
  const rearGlassFlat = extrudePoly(roundPoly2D([[-60 * sc, -18 * sc, 2.2], [60 * sc, -18 * sc, 2.2], [57 * sc, 18 * sc, 2.8], [-57 * sc, 18 * sc, 2.8]], 2.2, 3), gt, { center: true });
  const rearGlassAsm = rearGlassFlat.rotate([0, 90, 0]).rotate([0, 0, 7.5]).translate([353.5 * sc, 114.0 * sc, 0]);

  // 4. Clear Headlamp Outer Covers (2x circular lenses)
  const headLensFlat = extrudePoly(circle2D(10.6 * sc, 36), gt);
  const headLensL = headLensFlat.rotate([0, -90, 0]).translate([-78.6 * sc, 59.9 * sc, 69.7 * sc]);
  const headLensR = headLensFlat.rotate([0, -90, 0]).translate([-78.6 * sc, 59.9 * sc, -69.7 * sc]);

  return {
    assembled: {
      windshield: windshieldAsm,
      frontDoorL: placeSidePane(frontDoorFlat, 1, 75.8 * sc),
      frontDoorR: placeSidePane(frontDoorFlat, -1, 75.8 * sc),
      rearDoorL: placeSidePane(rearDoorFlat, 1, 75.8 * sc),
      rearDoorR: placeSidePane(rearDoorFlat, -1, 75.8 * sc),
      quarterL: placeSidePane(quarterFlat, 1, 75.4 * sc),
      quarterR: placeSidePane(quarterFlat, -1, 75.4 * sc),
      rearGlass: rearGlassAsm,
      headLensL,
      headLensR,
    },
    print: {
      windshield: groundForPrint(windshieldFlat),
      frontDoorL: groundForPrint(frontDoorFlat),
      frontDoorR: groundForPrint(frontDoorFlat.mirror([1, 0, 0])),
      rearDoorL: groundForPrint(rearDoorFlat),
      rearDoorR: groundForPrint(rearDoorFlat.mirror([1, 0, 0])),
      quarterL: groundForPrint(quarterFlat),
      quarterR: groundForPrint(quarterFlat.mirror([1, 0, 0])),
      rearGlass: groundForPrint(rearGlassFlat),
      headLens: groundForPrint(headLensFlat),
    },
  };
}

export function buildAllBodyTrim(cfg) {
  return {
    grille: buildGrilleAssembly(cfg),
    flares: buildFenderFlares(cfg),
    frontBumper: buildFrontBumper(cfg),
    rearBumper: buildRearBumper(cfg),
    trim: buildSideAndRearTrim(cfg),
    glass: buildGlassAndLenses(cfg),
  };
}
