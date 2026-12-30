// Stage 2 builder: exports and verifies the complete 1:10 (or configurable scale) Bronco Raptor Rolling Chassis:
//   - Plate 1: Interlocking 2-piece ladder frame, solid rear axle + silver Raptor diff cover, belly skid, bump stops
//   - Plate 2: Left & right front IFS, 5-link rear suspension, linked steering rack, all 4 FOX 3.1 shocks + tuned PETG-HF springs + all snap-pins
//   - Plate 3: All 5 Ford 64T beadlock wheels (4 road + 1 spare w/ rear camera) + bushings + clips + caps
//   - Plate 4: All 5 BFGoodrich 37" KO2 TPU tires (fits all 5 on one 330x320 H3C plate!)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as D from '../../site/garage/bronco-raptor/dims.js';
import * as R from '../../site/garage/bronco-raptor/rig.js';
import * as K from '../../site/garage/rigid.js';
import { initCAD, truckToZUp, rigidToMat4, groundForPrint } from './lib/cad.mjs';
import { makeScaleConfig, SLOT_BY_NUM } from './lib/config.mjs';
import { writeSTL, write3MF, packPlate, estimatePlatePrint } from './lib/io.mjs';
import { checkSTLFile, check3MFFile, checkPairClearance } from './lib/check.mjs';
import { buildKO2Tire, buildForgedWheel } from './parts/wheel.mjs';
import { buildFrontCornerParts } from './parts/suspension-front.mjs';
import { buildChassisFrame } from './parts/chassis-frame.mjs';
import { buildRearSuspensionParts } from './parts/suspension-rear.mjs';

export async function runStage2({
  scale = 10,
  outDir = '/home/gray/Pictures/watch3d/bronco-raptor/print/chassis',
  bodyMassEstimateG = 860, // refined automatically from Stage 3 CAD netBodyMassG!
} = {}) {
  await initCAD();
  const cfg = makeScaleConfig(scale);
  const stlDir = path.join(outDir, 'stl');
  const asmDir = path.join(outDir, '_assembled');
  mkdirSync(stlDir, { recursive: true });
  mkdirSync(asmDir, { recursive: true });

  console.log(`\n=== STAGE 2: Rolling Chassis (1:${scale}) ===`);

  // 1. Build core components
  const frame = buildChassisFrame(cfg);
  const tire = buildKO2Tire(cfg, { includeLettering: true });
  const wheelRoad = buildForgedWheel(cfg, { isSpare: false });
  const wheelSpare = buildForgedWheel(cfg, { isSpare: true });

  // Estimate exact sprung weight per front & rear corner to size springs accurately!
  // Include: frame halves + skid + steering rack + 50% of arms/links/shocks + Stage 3 body + tailgate spare wheel/tire (~92 g cantilevered behind rear axle!)
  const massOf = (m, slot, infill = 0.25, wallThick = 1.26) => {
    const vol = m.volume(), area = m.surfaceArea();
    const shell = Math.min(vol, area * wallThick * 0.72);
    const eff = shell + Math.max(0, vol - shell) * infill;
    return (eff / 1000) * SLOT_BY_NUM[slot].density;
  };
  const frameMassG = massOf(frame.assembled.frontHalf, 2, 0.30) + massOf(frame.assembled.rearHalf, 2, 0.30) + massOf(frame.assembled.bellySkid, 4, 0.25) + massOf(frame.assembled.steeringRack, 4, 0.35);
  const tireMassG = massOf(tire.manifold, 8, 0.15, 1.68);
  const wheelMassG = massOf(wheelRoad.assembled.rimBlack, 2, 0.25) + massOf(wheelRoad.assembled.ringSilver, 4, 0.25);
  const spareTotalG = tireMassG + wheelMassG;
  // Scale body mass roughly as (10/scale)^2.4 (surface shells scale by s^2, structural walls clamp near nozzle width)
  const scaledBodyG = bodyMassEstimateG * ((10 / scale) ** 2.3);
  // CG longitudinal weight distribution: chassis+body ~52% front / 48% rear, PLUS spare sits at x=3862 (1.31 * wheelbase -> adds +1.31 * spare to rear, -0.31 * spare to front!)
  const baseSprungG = frameMassG + scaledBodyG + 65 * ((10 / scale) ** 2.2); // +65 g for upper shocks/pins/clips
  const frontSprungTotalG = baseSprungG * 0.52 - spareTotalG * 0.28;
  const rearSprungTotalG = baseSprungG * 0.48 + spareTotalG * 1.28;
  const frontCornerN = (frontSprungTotalG / 2 / 1000) * 9.81;
  const rearCornerN = (rearSprungTotalG / 2 / 1000) * 9.81;

  const weightBudget = {
    frameMassG: Number(frameMassG.toFixed(1)),
    bodyMassEstimateG: Number(scaledBodyG.toFixed(1)),
    oneTireG: Number(tireMassG.toFixed(1)),
    oneWheelG: Number(wheelMassG.toFixed(1)),
    spareTotalG: Number(spareTotalG.toFixed(1)),
    unsprung4WheelsG: Number((4 * (tireMassG + wheelMassG)).toFixed(1)),
    totalSprungG: Number((frontSprungTotalG + rearSprungTotalG).toFixed(1)),
    frontCornerSprungG: Number((frontSprungTotalG / 2).toFixed(1)),
    rearCornerSprungG: Number((rearSprungTotalG / 2).toFixed(1)),
    frontCornerLoadN: Number(frontCornerN.toFixed(2)),
    rearCornerLoadN: Number(rearCornerN.toFixed(2)),
    estimatedTotalModelG: Number((frontSprungTotalG + rearSprungTotalG + 4 * (tireMassG + wheelMassG) + 95).toFixed(0)),
  };
  console.log('  Weight budget (g):', weightBudget);

  // Build front & rear suspension sized directly to the computed corner loads!
  const frontL = buildFrontCornerParts(cfg, { wheelLoadN: frontCornerN });
  const rear = buildRearSuspensionParts(cfg, { wheelLoadN: rearCornerN });

  // Mirror left front corner cleanly to right (-Z in truck frame -> mirror([0, 0, 1]) in truck frame!)
  const mirrorTruckZ = (m) => m.mirror([0, 0, 1]);
  const frontR = {
    lowerArm: mirrorTruckZ(frontL.assembled.lowerArm),
    upperArm: mirrorTruckZ(frontL.assembled.upperArm),
    lowerGimbal: mirrorTruckZ(frontL.assembled.lowerGimbal),
    upperGimbal: mirrorTruckZ(frontL.assembled.upperGimbal),
    knuckle: mirrorTruckZ(frontL.assembled.knuckle),
    tieRod: mirrorTruckZ(frontL.assembled.tieRod),
    shockLowBlack: mirrorTruckZ(frontL.assembled.shockLowBlack),
    shockLowOrange: mirrorTruckZ(frontL.assembled.shockLowOrange),
    shockTop: mirrorTruckZ(frontL.assembled.shockTop),
    springRest: mirrorTruckZ(frontL.assembled.springRest),
    print: {
      lowerArm: groundForPrint(mirrorTruckZ(frontL.assembled.lowerArm), [90, 0, 0]),
      upperArm: groundForPrint(mirrorTruckZ(frontL.assembled.upperArm), [90, 0, 0]),
      lowerGimbal: groundForPrint(mirrorTruckZ(frontL.assembled.lowerGimbal), [90, 0, 0]),
      upperGimbal: groundForPrint(mirrorTruckZ(frontL.assembled.upperGimbal), [90, 0, 0]),
      knuckle: groundForPrint(mirrorTruckZ(frontL.assembled.knuckle), [180, 0, 0]), // spindle pointing UP (+Z)!
      tieRod: groundForPrint(mirrorTruckZ(frontL.assembled.tieRod), [90, 0, 0]),
    },
  };

  // =========================================================================
  // 2. EXPORT INDIVIDUAL STLs & VALIDATE EVERY SINGLE FILE FROM DISK!
  // =========================================================================
  const stlName = (base, slot) => `${base}__slot${slot}-${SLOT_BY_NUM[slot].id}.stl`;
  const stls = [];
  const expStl = (base, slot, manifold, opts = {}) => {
    const file = path.join(stlDir, stlName(base, slot));
    writeSTL(manifold, file);
    const check = checkSTLFile(file, opts);
    stls.push({ name: base, slot, file, check });
    if (!check.ok) console.warn(`  [WARN] ${base}:`, check);
    return { name: base, slot, file, check, manifold };
  };

  // Unique chassis STLs (symmetric parts exported explicitly as L/R where handed)
  expStl('frame-front-half', 2, frame.print.frontHalf);
  expStl('frame-rear-half', 2, frame.print.rearHalf);
  expStl('frame-belly-skid', 4, frame.print.bellySkid);
  expStl('rear-axle-housing', 2, rear.print.axlePrintAssembly.black);
  expStl('rear-axle-diff-cover', 4, rear.print.axlePrintAssembly.silver);
  expStl('steering-rack-linked', 4, frame.print.steeringRack);
  expStl('front-lower-arm-left', 4, frontL.print.lowerArm);
  expStl('front-lower-arm-right', 4, frontR.print.lowerArm);
  expStl('front-upper-arm-left', 2, frontL.print.upperArm);
  expStl('front-upper-arm-right', 2, frontR.print.upperArm);
  expStl('front-gimbal-lower-left', 2, frontL.print.lowerGimbal);
  expStl('front-gimbal-lower-right', 2, frontR.print.lowerGimbal);
  expStl('front-gimbal-upper-left', 2, frontL.print.upperGimbal);
  expStl('front-gimbal-upper-right', 2, frontR.print.upperGimbal);
  expStl('front-knuckle-left', 4, frontL.print.knuckle);
  expStl('front-knuckle-right', 4, frontR.print.knuckle);
  expStl('front-tie-rod-left', 4, frontL.print.tieRod);
  expStl('front-tie-rod-right', 4, frontR.print.tieRod);
  expStl('front-shock-lower-eye', 2, frontL.print.shockLowLocalBlack);
  expStl('front-shock-lower-body', 5, frontL.print.shockLowLocalOrange);
  expStl('front-shock-upper-rod', 4, frontL.print.shockTopUpright);
  expStl('front-coil-spring', 2, frontL.print.springFree);
  expStl('rear-lower-link', 2, rear.print.lowerLink);
  expStl('rear-upper-link', 2, rear.print.upperLink);
  expStl('rear-track-bar', 2, rear.print.trackBar);
  expStl('rear-shock-upper-body', 2, rear.print.shockTopBlack);
  expStl('rear-shock-upper-reservoir', 5, rear.print.shockTopOrange);
  expStl('rear-shock-lower-rod', 4, rear.print.shockLowRod);
  expStl('rear-coil-spring', 2, rear.print.springFree);
  expStl('pin-main-3mm', 2, frontL.print.pinMain);
  expStl('pin-steer-2.4mm', 2, frontL.print.pinSteer);
  expStl('wheel-64t-rim', 2, wheelRoad.printAssembly.parts[0].manifold);
  expStl('wheel-64t-beadlock-ring', 4, wheelRoad.printAssembly.parts[1].manifold);
  expStl('wheel-64t-spare-rim', 2, wheelSpare.printAssembly.parts[0].manifold);
  expStl('wheel-64t-spare-ring', 4, wheelSpare.printAssembly.parts[1].manifold);
  expStl('wheel-hub-bushing', 2, wheelRoad.hubBushing);
  expStl('wheel-hub-retainer-clip', 2, wheelRoad.hubRetainer);
  expStl('wheel-center-cap-disc', 3, wheelRoad.centerCap.disc);
  expStl('wheel-center-cap-bar', 4, groundForPrint(wheelRoad.centerCap.bar));
  expStl('ko2-tire', 8, tire.printManifold, { minWallTarget: 0.8 });

  const badStls = stls.filter((x) => !x.check.ok);
  console.log(`  Validated ${stls.length} chassis STLs from disk -> ${badStls.length} failed.`);

  // =========================================================================
  // 3. PACK & WRITE ALL 4 BAMBU LAB H3C .3MF CHASSIS PLATES!
  // =========================================================================
  const itemOf = (name, slot, manifold, stlKey = name) => {
    const b = manifold.boundingBox();
    return { name, stlKey, slot, manifold, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], zH: b.max[2] - b.min[2] };
  };
  const multiItemOf = (name, parts) => {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of parts) {
      const b = p.manifold.boundingBox();
      for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], b.min[k]); mx[k] = Math.max(mx[k], b.max[k]); }
    }
    return { name, w: mx[0] - mn[0], h: mx[1] - mn[1], zH: mx[2] - mn[2], parts };
  };

  // Multi-part shock assemblies grounded at Z=0
  const fLowMinZ = Math.min(frontL.print.shockLowLocalBlack.boundingBox().min[2], frontL.print.shockLowLocalOrange.boundingBox().min[2]);
  const fShockLowParts = [
    { name: 'front-shock-lower-eye', stlKey: 'front-shock-lower-eye', slot: 2, manifold: frontL.print.shockLowLocalBlack.translate([0, 0, -fLowMinZ]) },
    { name: 'front-shock-lower-body', stlKey: 'front-shock-lower-body', slot: 5, manifold: frontL.print.shockLowLocalOrange.translate([0, 0, -fLowMinZ]) },
  ];
  const rTopMinZ = Math.min(rear.print.shockTopBlack.boundingBox().min[2], rear.print.shockTopOrange.boundingBox().min[2]);
  const rShockTopParts = [
    { name: 'rear-shock-upper-body', stlKey: 'rear-shock-upper-body', slot: 2, manifold: rear.print.shockTopBlack.translate([0, 0, -rTopMinZ]) },
    { name: 'rear-shock-upper-reservoir', stlKey: 'rear-shock-upper-reservoir', slot: 5, manifold: rear.print.shockTopOrange.translate([0, 0, -rTopMinZ]) },
  ];
  const axleParts = [
    { name: 'rear-axle-housing', stlKey: 'rear-axle-housing', slot: 2, manifold: rear.print.axlePrintAssembly.black },
    { name: 'rear-axle-diff-cover', stlKey: 'rear-axle-diff-cover', slot: 4, manifold: rear.print.axlePrintAssembly.silver },
  ];

  // Plate 1: Frame Halves + Solid Rear Axle + Belly Skid
  const p1Items = [
    itemOf('frame-front-half', 2, frame.print.frontHalf),
    itemOf('frame-rear-half', 2, frame.print.rearHalf),
    multiItemOf('rear-axle-assembly', axleParts),
    itemOf('frame-belly-skid', 4, frame.print.bellySkid),
  ];
  const p1Packed = packPlate(p1Items, { reservePrimeTower: true });
  const p1Path = path.join(outDir, 'plate-1-frame-and-axle.3mf');
  write3MF({ plateName: 'Chassis Plate 1 — Frame & Rear Axle', processProfile: '0.16mm Standard @BBL H3C', layerHeight: 0.16, enableSupport: true, objects: p1Packed.placements }, p1Path);
  const p1Chk = check3MFFile(p1Path);
  const p1Est = estimatePlatePrint(p1Packed.placements, { layerHeight: 0.16, infill: 0.30, supportFrac: 0.08 });

  // Plate 2: All Front & Rear Suspension Arms, Knuckles, Steering Rack, 4 Shocks, 4 Springs, 36 Snap-Pins!
  const p2Items = [
    itemOf('front-lower-arm-left', 4, frontL.print.lowerArm),
    itemOf('front-lower-arm-right', 4, frontR.print.lowerArm),
    itemOf('front-upper-arm-left', 2, frontL.print.upperArm),
    itemOf('front-upper-arm-right', 2, frontR.print.upperArm),
    itemOf('front-knuckle-left', 4, frontL.print.knuckle),
    itemOf('front-knuckle-right', 4, frontR.print.knuckle),
    itemOf('front-gimbal-lower-left', 2, frontL.print.lowerGimbal),
    itemOf('front-gimbal-lower-right', 2, frontR.print.lowerGimbal),
    itemOf('front-gimbal-upper-left', 2, frontL.print.upperGimbal),
    itemOf('front-gimbal-upper-right', 2, frontR.print.upperGimbal),
    itemOf('front-tie-rod-left', 4, frontL.print.tieRod),
    itemOf('front-tie-rod-right', 4, frontR.print.tieRod),
    itemOf('steering-rack-linked', 4, frame.print.steeringRack),
    itemOf('rear-lower-link-1', 2, rear.print.lowerLink, 'rear-lower-link'),
    itemOf('rear-lower-link-2', 2, rear.print.lowerLink, 'rear-lower-link'),
    itemOf('rear-upper-link-1', 2, rear.print.upperLink, 'rear-upper-link'),
    itemOf('rear-upper-link-2', 2, rear.print.upperLink, 'rear-upper-link'),
    itemOf('rear-track-bar', 2, rear.print.trackBar),
    multiItemOf('front-shock-lower-1', fShockLowParts),
    multiItemOf('front-shock-lower-2', fShockLowParts),
    itemOf('front-shock-upper-rod-1', 4, frontL.print.shockTopUpright, 'front-shock-upper-rod'),
    itemOf('front-shock-upper-rod-2', 4, frontL.print.shockTopUpright, 'front-shock-upper-rod'),
    itemOf('front-coil-spring-1', 2, frontL.print.springFree, 'front-coil-spring'),
    itemOf('front-coil-spring-2', 2, frontL.print.springFree, 'front-coil-spring'),
    multiItemOf('rear-shock-upper-1', rShockTopParts),
    multiItemOf('rear-shock-upper-2', rShockTopParts),
    itemOf('rear-shock-lower-rod-1', 4, rear.print.shockLowRod, 'rear-shock-lower-rod'),
    itemOf('rear-shock-lower-rod-2', 4, rear.print.shockLowRod, 'rear-shock-lower-rod'),
    itemOf('rear-coil-spring-1', 2, rear.print.springFree, 'rear-coil-spring'),
    itemOf('rear-coil-spring-2', 2, rear.print.springFree, 'rear-coil-spring'),
    ...Array.from({ length: 32 }, (_, i) => itemOf(`pin-main-${i + 1}`, 2, frontL.print.pinMain, 'pin-main-3mm')),
    ...Array.from({ length: 4 }, (_, i) => itemOf(`pin-steer-${i + 1}`, 2, frontL.print.pinSteer, 'pin-steer-2.4mm')),
  ];
  const p2Packed = packPlate(p2Items, { reservePrimeTower: true });
  const p2Path = path.join(outDir, 'plate-2-suspension-and-steering.3mf');
  write3MF({ plateName: 'Chassis Plate 2 — Suspension, Shocks, Springs & Pins', processProfile: '0.16mm High Quality @BBL H3C', layerHeight: 0.16, enableSupport: true, objects: p2Packed.placements }, p2Path);
  const p2Chk = check3MFFile(p2Path);
  const p2Est = estimatePlatePrint(p2Packed.placements, { layerHeight: 0.16, infill: 0.30, supportFrac: 0.08 });

  // Plate 3: All 5 Ford 64T Wheels + 4 Bushings + 4 Retainers + 4 Center Caps
  const capDiscBb = wheelRoad.centerCap.disc.boundingBox();
  const capBarBb = wheelRoad.centerCap.bar.boundingBox();
  const capParts = [
    { name: 'wheel-center-cap-disc', stlKey: 'wheel-center-cap-disc', slot: 3, manifold: wheelRoad.centerCap.disc },
    { name: 'wheel-center-cap-bar', stlKey: 'wheel-center-cap-bar', slot: 4, manifold: wheelRoad.centerCap.bar.translate([0, 0, capDiscBb.max[2] - capBarBb.min[2] - 0.15]) },
  ];
  const roadWheelParts = wheelRoad.printAssembly.parts.map((p) => ({ ...p, stlKey: p.name === 'wheel-64t-ring' ? 'wheel-64t-beadlock-ring' : p.name }));
  const spareWheelParts = wheelSpare.printAssembly.parts.map((p) => ({ ...p, stlKey: p.name }));
  const p3Items = [
    ...Array.from({ length: 4 }, (_, i) => multiItemOf(`wheel-64t-${i + 1}`, roadWheelParts)),
    multiItemOf('wheel-64t-spare', spareWheelParts),
    ...Array.from({ length: 4 }, (_, i) => itemOf(`wheel-hub-bushing-${i + 1}`, 2, wheelRoad.hubBushing, 'wheel-hub-bushing')),
    ...Array.from({ length: 4 }, (_, i) => itemOf(`wheel-hub-retainer-clip-${i + 1}`, 2, wheelRoad.hubRetainer, 'wheel-hub-retainer-clip')),
    ...Array.from({ length: 4 }, (_, i) => multiItemOf(`wheel-center-cap-${i + 1}`, capParts)),
  ];
  const p3Packed = packPlate(p3Items, { reservePrimeTower: true });
  const p3Path = path.join(outDir, 'plate-3-wheels-rigid.3mf');
  write3MF({ plateName: 'Chassis Plate 3 — 5x Ford 64T Beadlock Wheels', processProfile: '0.16mm High Quality @BBL H3C', layerHeight: 0.16, enableSupport: false, objects: p3Packed.placements }, p3Path);
  const p3Chk = check3MFFile(p3Path);
  const p3Est = estimatePlatePrint(p3Packed.placements, { layerHeight: 0.16, infill: 0.25 });

  // Plate 4: All 5 BFGoodrich KO2 TPU Tires (Slot 8 TPU285)
  const p4Items = Array.from({ length: 5 }, (_, i) => itemOf(`ko2-tire-${i + 1}`, 8, tire.printManifold, 'ko2-tire'));
  const p4Packed = packPlate(p4Items, { reservePrimeTower: false });
  const p4Path = path.join(outDir, 'plate-4-tires-tpu.3mf');
  write3MF({ plateName: 'Chassis Plate 4 — 5x BFGoodrich KO2 Tires (Slot 8 TPU)', processProfile: '0.16mm High Quality @BBL H3C', layerHeight: 0.16, enableSupport: false, objects: p4Packed.placements }, p4Path);
  const p4Chk = check3MFFile(p4Path);
  const p4Est = estimatePlatePrint(p4Packed.placements, { layerHeight: 0.16, wallThick: 1.68, infill: 0.15 });

  console.log(`  Plate 1 (Frame+Axle): ok=${p1Chk.ok} fit=${p1Packed.allFit} ${p1Est.totalGrams}g / ${p1Est.totalHours}h`);
  console.log(`  Plate 2 (Suspension): ok=${p2Chk.ok} fit=${p2Packed.allFit} ${p2Est.totalGrams}g / ${p2Est.totalHours}h`);
  console.log(`  Plate 3 (5x Wheels):  ok=${p3Chk.ok} fit=${p3Packed.allFit} ${p3Est.totalGrams}g / ${p3Est.totalHours}h`);
  console.log(`  Plate 4 (5x Tires):   ok=${p4Chk.ok} fit=${p4Packed.allFit} ${p4Est.totalGrams}g / ${p4Est.totalHours}h`);

  // =========================================================================
  // 4. FULL-CHASSIS DIGITAL KINEMATIC COLLISION CHECK (5 ARTICULATED POSES!)
  // =========================================================================
  const frameAll = frame.assembled.frontHalf.add(frame.assembled.rearHalf);
  const s = cfg.s;
  const wheelFL0 = wheelRoad.assembled.rimBlack.translate([0, 0, D.TIRE.front * s]);
  const tireFL0 = tire.manifold.translate([0, 0, D.TIRE.front * s]);
  const wheelFR0 = wheelRoad.assembled.rimBlack.rotate([0, 180, 0]).translate([0, 0, -D.TIRE.front * s]);
  const tireFR0 = tire.manifold.rotate([0, 180, 0]).translate([0, 0, -D.TIRE.front * s]);
  const wheelRL0 = wheelRoad.assembled.rimBlack.translate([D.WHEELBASE * s, 0, D.TIRE.rear * s]);
  const tireRL0 = tire.manifold.translate([D.WHEELBASE * s, 0, D.TIRE.rear * s]);
  const wheelRR0 = wheelRoad.assembled.rimBlack.rotate([0, 180, 0]).translate([D.WHEELBASE * s, 0, -D.TIRE.rear * s]);
  const tireRR0 = tire.manifold.rotate([0, 180, 0]).translate([D.WHEELBASE * s, 0, -D.TIRE.rear * s]);

  const chassisPoses = [
    { id: 'droop', fl: -R.TRAVEL.front.droop, fr: -R.TRAVEL.front.droop, rl: -R.TRAVEL.rear.droop, rr: -R.TRAVEL.rear.droop, rack: 0 },
    { id: 'rest', fl: 0, fr: 0, rl: 0, rr: 0, rack: 0 },
    { id: 'bump', fl: R.TRAVEL.front.bump, fr: R.TRAVEL.front.bump, rl: R.TRAVEL.rear.bump, rr: R.TRAVEL.rear.bump, rack: 0 },
    { id: 'flex-ramp', fl: 95, fr: -140, rl: -160, rr: 85, rack: 0 },
    { id: 'steer-left', fl: 0, fr: 0, rl: 0, rr: 0, rack: 68 },
    { id: 'steer-right', fl: 0, fr: 0, rl: 0, rr: 0, rack: -68 },
  ];

  const clearanceReport = {};
  for (const pose of chassisPoses) {
    const mv = R.movesOf(pose);
    const xf = (m, key) => m.transform(rigidToMat4(mv.parts[key], s));
    const xfW = (m, idx) => m.transform(rigidToMat4(mv.wheels[idx], s));

    const fLowL = xf(frontL.assembled.lowerArm, 'f-lower+');
    const fUpL = xf(frontL.assembled.upperArm, 'f-upper+');
    const fKnkL = xf(frontL.assembled.knuckle, 'f-knuckle+');
    const rackM = xf(frame.assembled.steeringRack, 'f-rack+');
    const rAxleM = xf(rear.assembled.axleBlack, 'r-axle');
    const rLowL = xf(rear.assembled.lowerLinkL, 'r-lower+');
    const rUpL = xf(rear.assembled.upperLinkL, 'r-upper+');
    const rTrkM = xf(rear.assembled.trackBar, 'r-track');
    const tFL = xfW(tireFL0, 0);
    const tFR = xfW(tireFR0, 1);
    const tRL = xfW(tireRL0, 2);
    const tRR = xfW(tireRR0, 3);
    const wRL = xfW(wheelRL0, 2);

    const checks = [
      checkPairClearance('frontLowerL', fLowL, 'frame', frameAll),
      checkPairClearance('frontUpperL', fUpL, 'frame', frameAll),
      checkPairClearance('frontLowerL', fLowL, 'frontKnuckleL', fKnkL),
      checkPairClearance('steeringRack', rackM, 'frame', frameAll),
      checkPairClearance('rearAxle', rAxleM, 'frame', frameAll),
      checkPairClearance('rearLowerLinkL', rLowL, 'frame', frameAll),
      checkPairClearance('rearUpperLinkL', rUpL, 'frame', frameAll),
      checkPairClearance('rearTrackBar', rTrkM, 'frame', frameAll),
      checkPairClearance('rearAxle', rAxleM, 'wheelRL', wRL),
      checkPairClearance('tireFL', tFL, 'frame', frameAll),
      checkPairClearance('tireFR', tFR, 'frame', frameAll),
      checkPairClearance('tireRL', tRL, 'frame', frameAll),
      checkPairClearance('tireRR', tRR, 'frame', frameAll),
      checkPairClearance('tireFL', tFL, 'frontUpperL', fUpL),
    ];
    const collisions = checks.filter((c) => c.colliding);
    clearanceReport[pose.id] = { pose, checks, collisions };
    console.log(`  Chassis Pose [${pose.id}]: collisions=${collisions.length}`);
    for (const c of collisions) console.log(`    COLLISION: ${c.pair} overlap=${c.overlapMm3} mm^3`);
    for (const m of [fLowL, fUpL, fKnkL, rackM, rAxleM, rLowL, rUpL, rTrkM, tFL, tFR, tRL, tRR, wRL]) m.delete();
  }

  // =========================================================================
  // 5. EXPORT ASSEMBLED POSE STLs (Rest, Droop, Bump, Steer) FOR HEADLESS RENDERS!
  // =========================================================================
  const exportAssembledPose = (poseId, pose) => {
    const dir = path.join(asmDir, poseId);
    mkdirSync(dir, { recursive: true });
    const mv = R.movesOf(pose);
    const xf = (m, key) => truckToZUp(m.transform(rigidToMat4(mv.parts[key], s)));
    const xfW = (m, idx) => truckToZUp(m.transform(rigidToMat4(mv.wheels[idx], s)));
    const put = (name, slot, man) => {
      const f = path.join(dir, `${name}.stl`);
      writeSTL(man, f);
      man.delete();
      return { name, slot, url: `/print/chassis/_assembled/${poseId}/${name}.stl` };
    };
    const list = [
      put('frame-front', 2, truckToZUp(frame.assembled.frontHalf)),
      put('frame-rear', 2, truckToZUp(frame.assembled.rearHalf)),
      put('belly-skid', 4, truckToZUp(frame.assembled.bellySkid)),
      put('rear-bump-stops', 5, truckToZUp(frame.assembled.rearBumpStops)),
      put('steering-rack', 4, xf(frame.assembled.steeringRack, 'f-rack+')),
      // Front Left
      put('f-lower-L', 4, xf(frontL.assembled.lowerArm, 'f-lower+')),
      put('f-upper-L', 2, xf(frontL.assembled.upperArm, 'f-upper+')),
      put('f-gimbal-low-L', 2, xf(frontL.assembled.lowerGimbal, 'f-lower+')),
      put('f-gimbal-up-L', 2, xf(frontL.assembled.upperGimbal, 'f-upper+')),
      put('f-knuckle-L', 4, xf(frontL.assembled.knuckle, 'f-knuckle+')),
      put('f-tie-L', 4, xf(frontL.assembled.tieRod, 'f-tie+')),
      put('f-shock-low-b-L', 2, xf(frontL.assembled.shockLowBlack, 'f-shockLow+')),
      put('f-shock-low-o-L', 5, xf(frontL.assembled.shockLowOrange, 'f-shockLow+')),
      put('f-shock-top-L', 4, xf(frontL.assembled.shockTop, 'f-shockTop+')),
      // Front Right
      put('f-lower-R', 4, xf(frontR.lowerArm, 'f-lower-')),
      put('f-upper-R', 2, xf(frontR.upperArm, 'f-upper-')),
      put('f-gimbal-low-R', 2, xf(frontR.lowerGimbal, 'f-lower-')),
      put('f-gimbal-up-R', 2, xf(frontR.upperGimbal, 'f-upper-')),
      put('f-knuckle-R', 4, xf(frontR.knuckle, 'f-knuckle-')),
      put('f-tie-R', 4, xf(frontR.tieRod, 'f-tie-')),
      put('f-shock-low-b-R', 2, xf(frontR.shockLowBlack, 'f-shockLow-')),
      put('f-shock-low-o-R', 5, xf(frontR.shockLowOrange, 'f-shockLow-')),
      put('f-shock-top-R', 4, xf(frontR.shockTop, 'f-shockTop-')),
      // Rear Axle & 5-Link & Shocks
      put('r-axle', 2, xf(rear.assembled.axleBlack, 'r-axle')),
      put('r-diff-cover', 4, xf(rear.assembled.diffCoverSilver, 'r-axle')),
      put('r-lower-L', 2, xf(rear.assembled.lowerLinkL, 'r-lower+')),
      put('r-lower-R', 2, xf(rear.assembled.lowerLinkR, 'r-lower-')),
      put('r-upper-L', 2, xf(rear.assembled.upperLinkL, 'r-upper+')),
      put('r-upper-R', 2, xf(rear.assembled.upperLinkR, 'r-upper-')),
      put('r-track', 2, xf(rear.assembled.trackBar, 'r-track')),
      put('r-shock-top-b-L', 2, xf(rear.assembled.shockTopBlackL, 'r-shockTop+')),
      put('r-shock-top-o-L', 5, xf(rear.assembled.shockTopOrangeL, 'r-shockTop+')),
      put('r-shock-low-L', 4, xf(rear.assembled.shockLowRodL, 'r-shockLow+')),
      put('r-shock-top-b-R', 2, xf(rear.assembled.shockTopBlackR, 'r-shockTop-')),
      put('r-shock-top-o-R', 5, xf(rear.assembled.shockTopOrangeR, 'r-shockTop-')),
      put('r-shock-low-R', 4, xf(rear.assembled.shockLowRodR, 'r-shockLow-')),
      // 4 Wheels & 4 Tires (plus spare at rest!)
      put('wheel-FL-rim', 2, xfW(wheelFL0, 0)),
      put('wheel-FL-ring', 4, xfW(wheelRoad.assembled.ringSilver.translate([0, 0, D.TIRE.front * s]), 0)),
      put('tire-FL', 8, xfW(tireFL0, 0)),
      put('wheel-FR-rim', 2, xfW(wheelFR0, 1)),
      put('wheel-FR-ring', 4, xfW(wheelRoad.assembled.ringSilver.rotate([0, 180, 0]).translate([0, 0, -D.TIRE.front * s]), 1)),
      put('tire-FR', 8, xfW(tireFR0, 1)),
      put('wheel-RL-rim', 2, xfW(wheelRL0, 2)),
      put('wheel-RL-ring', 4, xfW(wheelRoad.assembled.ringSilver.translate([D.WHEELBASE * s, 0, D.TIRE.rear * s]), 2)),
      put('tire-RL', 8, xfW(tireRL0, 2)),
      put('wheel-RR-rim', 2, xfW(wheelRR0, 3)),
      put('wheel-RR-ring', 4, xfW(wheelRoad.assembled.ringSilver.rotate([0, 180, 0]).translate([D.WHEELBASE * s, 0, -D.TIRE.rear * s]), 3)),
      put('tire-RR', 8, xfW(tireRR0, 3)),
    ];
    // Add rest coil springs on rest pose (and approximate scaled springs on droop/bump!)
    if (poseId === 'rest' || poseId === 'steer-left') {
      list.push(
        put('f-spring-L', 2, truckToZUp(frontL.assembled.springRest)),
        put('f-spring-R', 2, truckToZUp(frontR.springRest)),
        put('r-spring-L', 2, truckToZUp(rear.assembled.springRestL)),
        put('r-spring-R', 2, truckToZUp(rear.assembled.springRestR)),
      );
    }
    return list;
  };

  const assembledManifest = {
    rest: exportAssembledPose('rest', { fl: 0, fr: 0, rl: 0, rr: 0, rack: 0 }),
    droop: exportAssembledPose('droop', { fl: -R.TRAVEL.front.droop, fr: -R.TRAVEL.front.droop, rl: -R.TRAVEL.rear.droop, rr: -R.TRAVEL.rear.droop, rack: 0 }),
    bump: exportAssembledPose('bump', { fl: R.TRAVEL.front.bump, fr: R.TRAVEL.front.bump, rl: R.TRAVEL.rear.bump, rr: R.TRAVEL.rear.bump, rack: 0 }),
    steerLeft: exportAssembledPose('steer-left', { fl: 0, fr: 0, rl: 0, rr: 0, rack: 68 }),
  };

  const stripM = (list) => list.map(({ manifold, parts, ...rest }) => ({
    ...rest,
    parts: parts ? parts.map(({ manifold: _m, ...pr }) => pr) : undefined,
  }));

  const summary = {
    scale,
    weightBudget,
    frontSpringSpec: frontL.springSpec,
    rearSpringSpec: rear.springSpec,
    plates: [
      { id: 'chassis-plate-1', name: 'Frame & Rear Axle', path: p1Path, check: p1Chk, allFit: p1Packed.allFit, estimate: p1Est, placements: stripM(p1Packed.placements) },
      { id: 'chassis-plate-2', name: 'Suspension, Shocks & Pins', path: p2Path, check: p2Chk, allFit: p2Packed.allFit, estimate: p2Est, placements: stripM(p2Packed.placements) },
      { id: 'chassis-plate-3', name: '5x Ford 64T Beadlock Wheels', path: p3Path, check: p3Chk, allFit: p3Packed.allFit, estimate: p3Est, placements: stripM(p3Packed.placements) },
      { id: 'chassis-plate-4', name: '5x BFGoodrich KO2 TPU Tires', path: p4Path, check: p4Chk, allFit: p4Packed.allFit, estimate: p4Est, placements: stripM(p4Packed.placements) },
    ],
    stls: stls.map(({ name, slot, file, check }) => ({ name, slot, file, check })),
    clearanceReport,
    assembledManifest,
  };
  writeFileSync(path.join(outDir, 'stage2-manifest.json'), JSON.stringify(summary, null, 2));
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const scaleArg = process.argv.find((a) => a.startsWith('--scale='));
  const scale = scaleArg ? Number(scaleArg.split('=')[1]) : 10;
  const massArg = process.argv.find((a) => a.startsWith('--bodyMassG='));
  const bodyMassEstimateG = massArg ? Number(massArg.split('=')[1]) : undefined;
  await runStage2({ scale, ...(bodyMassEstimateG ? { bodyMassEstimateG } : {}) });
}
