// Stage 1 builder: exports and verifies the two evening-printable test pieces:
//   1. One Ford 64T beadlock wheel + BFGoodrich KO2 TPU tire (with mechanical beadlock seat, internal ribs, sidewall lettering)
//   2. One working front suspension corner on a bench test stand (full scaled 33 mm travel + steering + printed spring & pins)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as R from '../../site/garage/bronco-raptor/rig.js';
import { initCAD, truckToZUp, rigidToMat4, groundForPrint } from './lib/cad.mjs';
import { makeScaleConfig, SLOT_BY_NUM, PRINTER } from './lib/config.mjs';
import { writeSTL, write3MF, packPlate, estimatePlatePrint } from './lib/io.mjs';
import { checkSTLFile, check3MFFile, checkPairClearance } from './lib/check.mjs';
import { buildKO2Tire, buildForgedWheel } from './parts/wheel.mjs';
import { buildFrontCornerParts, buildFrontTestStand } from './parts/suspension-front.mjs';

export async function runStage1({ scale = 10, wheelLoadN = 2.44, outDir = '/home/gray/Pictures/watch3d/bronco-raptor/print/test-pieces' } = {}) {
  await initCAD();
  const cfg = makeScaleConfig(scale);
  const wheelDir = path.join(outDir, 'wheel-and-tire');
  const cornerDir = path.join(outDir, 'front-corner');
  mkdirSync(path.join(wheelDir, 'stl'), { recursive: true });
  mkdirSync(path.join(cornerDir, 'stl'), { recursive: true });

  console.log(`\n=== STAGE 1: Test Pieces (1:${scale}) ===`);

  // =========================================================================
  // TEST PIECE A: Wheel + TPU Tire
  // =========================================================================
  const tire = buildKO2Tire(cfg, { includeLettering: true });
  const wheel = buildForgedWheel(cfg, { isSpare: false });

  // Export individual STLs (named by part and filament slot/colour)
  const stlName = (base, slot) => `${base}__slot${slot}-${SLOT_BY_NUM[slot].id}.stl`;
  const wheelStls = [];
  const exportStl = (dir, base, slot, manifold, opts = {}) => {
    const file = path.join(dir, 'stl', stlName(base, slot));
    writeSTL(manifold, file);
    const chk = checkSTLFile(file, opts);
    wheelStls.push({ name: base, slot, file, check: chk });
    if (!chk.ok) console.warn(`  [WARN] ${base}:`, chk);
    return { name: base, slot, file, check: chk, manifold };
  };

  exportStl(wheelDir, 'ko2-tire', 8, tire.printManifold, { minWallTarget: 0.8 });
  exportStl(wheelDir, 'wheel-64t-rim', 2, wheel.printAssembly.parts[0].manifold);
  exportStl(wheelDir, 'wheel-64t-beadlock-ring', 4, wheel.printAssembly.parts[1].manifold);
  exportStl(wheelDir, 'wheel-hub-bushing', 2, wheel.hubBushing);
  exportStl(wheelDir, 'wheel-hub-retainer-clip', 2, wheel.hubRetainer);
  exportStl(wheelDir, 'wheel-center-cap-disc', 3, wheel.centerCap.disc);
  exportStl(wheelDir, 'wheel-center-cap-bar', 4, groundForPrint(wheel.centerCap.bar));

  // Pack & write Plate T1A (Rigid wheel + bushing + clip + cap, multi-colour Slots 2/3/4)
  const wheelBb = wheel.printAssembly.parts[0].manifold.boundingBox();
  const capDiscBb = wheel.centerCap.disc.boundingBox();
  const capAssembly = {
    name: 'wheel-center-cap',
    parts: [
      { name: 'wheel-center-cap-disc', slot: 3, manifold: wheel.centerCap.disc },
      { name: 'wheel-center-cap-bar', slot: 4, manifold: wheel.centerCap.bar.translate([0, 0, -wheel.centerCap.disc.boundingBox().min[2] + (wheel.centerCap.disc.boundingBox().max[2] - 2.2 * (10 / scale))]) },
    ],
  };
  // Simpler exact center cap alignment: shift bar cleanly onto top of disc
  const capBarH = wheel.centerCap.bar.boundingBox();
  const capTopZ = capDiscBb.max[2];
  capAssembly.parts[1].manifold = wheel.centerCap.bar.translate([0, 0, capTopZ - capBarH.min[2] - 0.15]);

  const rigidWheelItems = [
    { name: 'wheel-64t', w: wheelBb.max[0] - wheelBb.min[0], h: wheelBb.max[1] - wheelBb.min[1], zH: wheelBb.max[2] - wheelBb.min[2], parts: wheel.printAssembly.parts },
    { name: 'wheel-hub-bushing', w: wheel.hubBushing.boundingBox().max[0] - wheel.hubBushing.boundingBox().min[0], h: wheel.hubBushing.boundingBox().max[1] - wheel.hubBushing.boundingBox().min[1], zH: wheel.hubBushing.boundingBox().max[2] - wheel.hubBushing.boundingBox().min[2], slot: 2, manifold: wheel.hubBushing },
    { name: 'wheel-hub-retainer-clip', w: wheel.hubRetainer.boundingBox().max[0] - wheel.hubRetainer.boundingBox().min[0], h: wheel.hubRetainer.boundingBox().max[1] - wheel.hubRetainer.boundingBox().min[1], zH: wheel.hubRetainer.boundingBox().max[2] - wheel.hubRetainer.boundingBox().min[2], slot: 2, manifold: wheel.hubRetainer },
    { name: 'wheel-center-cap', w: capDiscBb.max[0] - capDiscBb.min[0], h: capDiscBb.max[1] - capDiscBb.min[1], zH: capDiscBb.max[2] + 1.2, parts: capAssembly.parts },
  ];
  const packedWheelRigid = packPlate(rigidWheelItems, { reservePrimeTower: true });
  const wheel3mfPath = path.join(wheelDir, 'test-wheel-rigid.3mf');
  write3MF({
    plateName: 'Test 1A — Ford 64T Wheel (PETG-HF)',
    processProfile: '0.16mm High Quality @BBL H3C',
    layerHeight: 0.16,
    enableSupport: false,
    objects: packedWheelRigid.placements,
  }, wheel3mfPath);
  const wheel3mfChk = check3MFFile(wheel3mfPath);
  const wheelRigidEst = estimatePlatePrint(packedWheelRigid.placements, { layerHeight: 0.16, infill: 0.25 });

  // Plate T1B: Dedicated TPU Tire Plate (Slot 8 TPU285, 40 °C textured PEI, zero supports!)
  const tireBb = tire.printManifold.boundingBox();
  const tireObjects = [{
    name: 'ko2-tire-tpu',
    cx: PRINTER.bedX / 2,
    cy: PRINTER.bedY / 2,
    rotZ: 0,
    slot: 8,
    manifold: tire.printManifold,
    w: tireBb.max[0] - tireBb.min[0],
    h: tireBb.max[1] - tireBb.min[1],
    zH: tireBb.max[2] - tireBb.min[2],
  }];
  const tire3mfPath = path.join(wheelDir, 'test-tire-tpu.3mf');
  write3MF({
    plateName: 'Test 1B — BFGoodrich KO2 Tire (Slot 8 TPU 2.85mm)',
    processProfile: '0.16mm High Quality @BBL H3C',
    layerHeight: 0.16,
    enableSupport: false,
    objects: tireObjects,
  }, tire3mfPath);
  const tire3mfChk = check3MFFile(tire3mfPath);
  const tireEst = estimatePlatePrint(tireObjects, { layerHeight: 0.16, wallThick: 1.68, infill: 0.15 });

  // Check tire-to-wheel bead mechanical seating overlap (should be slight ~0.0-0.2 mm snug contact on bead seat, zero spoke collision!)
  const tireWheelBead = checkPairClearance('ko2-tire', tire.manifold, 'wheel-64t-rim', wheel.assembled.rimBlack, 10);
  console.log('  Test 1A/1B Wheel+Tire 3MFs:', wheel3mfChk.ok, tire3mfChk.ok, 'bead check:', tireWheelBead);
  console.log('  Estimates — Wheel rigid:', wheelRigidEst.totalGrams, 'g /', wheelRigidEst.totalHours, 'h | Tire TPU:', tireEst.totalGrams, 'g /', tireEst.totalHours, 'h');

  // =========================================================================
  // TEST PIECE B: Working Front Suspension Corner on Bench Stand
  // =========================================================================
  const corner = buildFrontCornerParts(cfg, { wheelLoadN });
  const standPkg = buildFrontTestStand(cfg, corner);

  const cornerStls = [];
  const exportCornerStl = (base, slot, manifold, opts = {}) => {
    const file = path.join(cornerDir, 'stl', stlName(base, slot));
    writeSTL(manifold, file);
    const chk = checkSTLFile(file, opts);
    cornerStls.push({ name: base, slot, file, check: chk });
    if (!chk.ok) console.warn(`  [WARN] ${base}:`, chk);
    return { name: base, slot, file, check: chk, manifold };
  };

  exportCornerStl('front-test-stand', 2, standPkg.print.stand);
  exportCornerStl('front-lower-arm', 4, corner.print.lowerArm);
  exportCornerStl('front-upper-arm', 2, corner.print.upperArm);
  exportCornerStl('front-gimbal-lower', 2, corner.print.lowerGimbal);
  exportCornerStl('front-gimbal-upper', 2, corner.print.upperGimbal);
  exportCornerStl('front-knuckle', 4, corner.print.knuckle);
  exportCornerStl('front-tie-rod', 4, corner.print.tieRod);
  exportCornerStl('front-rack-slider', 4, standPkg.print.rackSlider);
  exportCornerStl('front-shock-lower-eye', 2, corner.print.shockLowLocalBlack);
  exportCornerStl('front-shock-lower-body', 5, corner.print.shockLowLocalOrange);
  exportCornerStl('front-shock-upper-rod', 4, corner.print.shockTopUpright);
  exportCornerStl('front-coil-spring', 2, corner.print.springFree);
  exportCornerStl('pin-main-3mm', 2, corner.print.pinMain);
  exportCornerStl('pin-steer-2.4mm', 2, corner.print.pinSteer);

  // Build multi-part shock lower assembly (Black eye + Orange FOX body) grounded at Z=0
  const sLowB = corner.print.shockLowLocalBlack;
  const sLowO = corner.print.shockLowLocalOrange;
  const sLowMinZ = Math.min(sLowB.boundingBox().min[2], sLowO.boundingBox().min[2]);
  const sLowParts = [
    { name: 'front-shock-lower-eye', slot: 2, manifold: sLowB.translate([0, 0, -sLowMinZ]) },
    { name: 'front-shock-lower-body', slot: 5, manifold: sLowO.translate([0, 0, -sLowMinZ]) },
  ];
  const sLowBb = sLowParts[1].manifold.boundingBox();

  const itemOf = (name, slot, manifold) => {
    const b = manifold.boundingBox();
    return { name, slot, manifold, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], zH: b.max[2] - b.min[2] };
  };

  // Full plate of Test Piece B (includes ALL 10 pins needed to assemble the corner: 8x main 3mm + 2x steer 2.4mm!)
  const cornerPlateItems = [
    itemOf('front-test-stand', 2, standPkg.print.stand),
    itemOf('front-lower-arm', 4, corner.print.lowerArm),
    itemOf('front-upper-arm', 2, corner.print.upperArm),
    itemOf('front-gimbal-lower', 2, corner.print.lowerGimbal),
    itemOf('front-gimbal-upper', 2, corner.print.upperGimbal),
    itemOf('front-knuckle', 4, corner.print.knuckle),
    itemOf('front-tie-rod', 4, corner.print.tieRod),
    itemOf('front-rack-slider', 4, standPkg.print.rackSlider),
    { name: 'front-shock-lower', w: sLowBb.max[0] - sLowBb.min[0], h: sLowBb.max[1] - sLowBb.min[1], zH: sLowBb.max[2] - sLowBb.min[2], parts: sLowParts },
    itemOf('front-shock-upper-rod', 4, corner.print.shockTopUpright),
    itemOf('front-coil-spring', 2, corner.print.springFree),
    ...Array.from({ length: 8 }, (_, i) => itemOf(`pin-main-${i + 1}`, 2, corner.print.pinMain)),
    ...Array.from({ length: 2 }, (_, i) => itemOf(`pin-steer-${i + 1}`, 2, corner.print.pinSteer)),
  ];
  const packedCorner = packPlate(cornerPlateItems, { reservePrimeTower: true });
  const corner3mfPath = path.join(cornerDir, 'test-front-corner.3mf');
  write3MF({
    plateName: 'Test 2 — Front Suspension Corner + Stand (PETG-HF)',
    processProfile: '0.16mm High Quality @BBL H3C',
    layerHeight: 0.16,
    enableSupport: true, // light tree supports for horizontal shock coil overhang & knuckle fork ears
    objects: packedCorner.placements,
  }, corner3mfPath);
  const corner3mfChk = check3MFFile(corner3mfPath);
  const cornerEst = estimatePlatePrint(packedCorner.placements, { layerHeight: 0.16, infill: 0.30, supportFrac: 0.08 });
  console.log('  Test 2 Front Corner 3MF:', corner3mfChk.ok, 'allFit:', packedCorner.allFit, 'est:', cornerEst.totalGrams, 'g /', cornerEst.totalHours, 'h');

  // =========================================================================
  // DIGITAL KINEMATIC COLLISION & CLEARANCE CHECK ACROSS FULL TRAVEL + STEER!
  // =========================================================================
  const poses = [
    { id: 'droop', t: -R.TRAVEL.front.droop, rack: 0 },
    { id: 'rest', t: 0, rack: 0 },
    { id: 'bump', t: R.TRAVEL.front.bump, rack: 0 },
    { id: 'steer-left', t: 0, rack: 68 },
    { id: 'steer-right', t: 0, rack: -68 },
    { id: 'bump-steer-left', t: R.TRAVEL.front.bump * 0.85, rack: 62 },
  ];
  const clearanceReport = {};
  const wheelAtHub = wheel.assembled.rimBlack.translate([0, 0, cfg.mm(939)]);
  const tireAtHub = tire.manifold.translate([0, 0, cfg.mm(939)]);

  for (const pose of poses) {
    const k = R.frontCorner(pose.t, pose.rack);
    const xform = (m, rigid) => m.transform(rigidToMat4(rigid, cfg.s));
    const lowM = xform(corner.assembled.lowerArm, k.lower);
    const upM = xform(corner.assembled.upperArm, k.upper);
    const knkM = xform(corner.assembled.knuckle, k.knuckle);
    const tieM = xform(corner.assembled.tieRod, k.tie);
    const sLowM = xform(corner.assembled.shockLowOrange, k.shockLow);
    const sTopM = xform(corner.assembled.shockTop, k.shockTop);
    const rackM = xform(standPkg.assembled.rackSlider, k.rack);
    const whlM = xform(wheelAtHub, k.knuckle);
    const trM = xform(tireAtHub, k.knuckle);

    const checks = [
      checkPairClearance('lowerArm', lowM, 'stand', standPkg.assembled.stand),
      checkPairClearance('upperArm', upM, 'stand', standPkg.assembled.stand),
      checkPairClearance('lowerArm', lowM, 'knuckle', knkM),
      checkPairClearance('upperArm', upM, 'knuckle', knkM),
      checkPairClearance('upperArm', upM, 'shockBody', sLowM),
      checkPairClearance('shockBody', sLowM, 'shockTop', sTopM),
      checkPairClearance('rackSlider', rackM, 'stand', standPkg.assembled.stand),
      checkPairClearance('knuckle', knkM, 'wheelRim', whlM),
      checkPairClearance('tire', trM, 'stand', standPkg.assembled.stand),
      checkPairClearance('tire', trM, 'upperArm', upM),
      checkPairClearance('tire', trM, 'lowerArm', lowM),
      checkPairClearance('tieRod', tieM, 'lowerArm', lowM),
    ];
    clearanceReport[pose.id] = {
      hubYmm: Number((k.hub[1] * cfg.s).toFixed(2)),
      shockLenMm: Number((k.shock * cfg.s).toFixed(2)),
      steerDeg: Number((Math.atan2(k.axle[0], k.axle[2]) * 180 / Math.PI).toFixed(1)),
      checks,
      collisions: checks.filter((c) => c.colliding),
    };
    const nCol = clearanceReport[pose.id].collisions.length;
    console.log(`  Pose [${pose.id}]: hubY=${clearanceReport[pose.id].hubYmm} mm, shock=${clearanceReport[pose.id].shockLenMm} mm, steer=${clearanceReport[pose.id].steerDeg} deg -> collisions=${nCol}`);
    for (const c of clearanceReport[pose.id].collisions) {
      console.log(`    COLLISION: ${c.pair} overlap=${c.overlapMm3} mm^3`);
    }
    lowM.delete(); upM.delete(); knkM.delete(); tieM.delete(); sLowM.delete(); sTopM.delete(); rackM.delete(); whlM.delete(); trM.delete();
  }
  wheelAtHub.delete(); tireAtHub.delete();

  // Also export assembled-pose STLs into a temp render-cache subdir for headless rendering of Stage 1!
  const asmDir = path.join(outDir, '_assembled');
  mkdirSync(asmDir, { recursive: true });
  const asmItems = [
    ['stand', 2, truckToZUp(standPkg.assembled.stand)],
    ['lowerArm', 4, truckToZUp(corner.assembled.lowerArm)],
    ['upperArm', 2, truckToZUp(corner.assembled.upperArm)],
    ['lowerGimbal', 2, truckToZUp(corner.assembled.lowerGimbal)],
    ['upperGimbal', 2, truckToZUp(corner.assembled.upperGimbal)],
    ['knuckle', 4, truckToZUp(corner.assembled.knuckle)],
    ['tieRod', 4, truckToZUp(corner.assembled.tieRod)],
    ['rackSlider', 4, truckToZUp(standPkg.assembled.rackSlider)],
    ['shockLowBlack', 2, truckToZUp(corner.assembled.shockLowBlack)],
    ['shockLowOrange', 5, truckToZUp(corner.assembled.shockLowOrange)],
    ['shockTop', 4, truckToZUp(corner.assembled.shockTop)],
    ['springRest', 2, truckToZUp(corner.assembled.springRest)],
    ['wheelRim', 2, truckToZUp(wheel.assembled.rimBlack.translate([0, 0, cfg.mm(939)]))],
    ['wheelRing', 4, truckToZUp(wheel.assembled.ringSilver.translate([0, 0, cfg.mm(939)]))],
    ['tire', 8, truckToZUp(tire.manifold.translate([0, 0, cfg.mm(939)]))],
  ];
  for (const [n, slot, m] of asmItems) {
    writeSTL(m, path.join(asmDir, `${n}.stl`));
    m.delete();
  }

  const stripManifold = (list) => list.map(({ manifold, parts, ...rest }) => ({
    ...rest,
    parts: parts ? parts.map(({ manifold: _m, ...pr }) => pr) : undefined,
  }));
  const summary = {
    scale,
    wheelSpecs: wheel.specs,
    tireSpecs: tire.specs,
    springSpec: corner.springSpec,
    wheel3mf: { path: wheel3mfPath, check: wheel3mfChk, estimate: wheelRigidEst, allFit: packedWheelRigid.allFit, placements: stripManifold(packedWheelRigid.placements) },
    tire3mf: { path: tire3mfPath, check: tire3mfChk, estimate: tireEst, allFit: true, placements: stripManifold(tireObjects) },
    corner3mf: { path: corner3mfPath, check: corner3mfChk, estimate: cornerEst, allFit: packedCorner.allFit, placements: stripManifold(packedCorner.placements) },
    wheelStls: wheelStls.map(({ name, slot, file, check }) => ({ name, slot, file, check })),
    cornerStls: cornerStls.map(({ name, slot, file, check }) => ({ name, slot, file, check })),
    tireWheelBead,
    clearanceReport,
  };
  writeFileSync(path.join(outDir, 'stage1-manifest.json'), JSON.stringify(summary, null, 2));
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const scaleArg = process.argv.find((a) => a.startsWith('--scale='));
  const scale = scaleArg ? Number(scaleArg.split('=')[1]) : 10;
  await runStage1({ scale });
}
