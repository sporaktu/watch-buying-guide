// Stage 3 builder: exports and verifies the complete Bronco Raptor Body Shell, Hard Top, Grille + FORD Letters,
// Body-Color Flares, Ford Steel Front & Rear Bumpers, Skid Plate, Tail Lamps, Mirrors, Running Boards, and Snap-In Glass/Lenses!
// Also verifies full-truck chassis-to-body fit AND wheel-to-arch clearance at rest, full bump, full steer, and bump+steer!
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as D from '../../site/garage/bronco-raptor/dims.js';
import * as R from '../../site/garage/bronco-raptor/rig.js';
import { initCAD, truckToZUp, rigidToMat4, snapPin } from './lib/cad.mjs';
import { makeScaleConfig, SLOT_BY_NUM } from './lib/config.mjs';
import { writeSTL, write3MF, packPlate, estimatePlatePrint } from './lib/io.mjs';
import { checkSTLFile, check3MFFile, checkPairClearance } from './lib/check.mjs';
import { buildBodyShell } from './parts/body-shell.mjs';
import { buildAllBodyTrim } from './parts/body-trim.mjs';
import { buildKO2Tire, buildForgedWheel } from './parts/wheel.mjs';
import { buildChassisFrame } from './parts/chassis-frame.mjs';

export async function runStage3({
  scale = 10,
  outDir = '/home/gray/Pictures/watch3d/bronco-raptor/print/body',
} = {}) {
  await initCAD();
  const cfg = makeScaleConfig(scale);
  const stlDir = path.join(outDir, 'stl');
  const asmDir = path.join(outDir, '_assembled');
  mkdirSync(stlDir, { recursive: true });
  mkdirSync(asmDir, { recursive: true });

  console.log(`\n=== STAGE 3: Body Shell, Hard Top, Trim & Glass (1:${scale}) ===`);

  const shell = buildBodyShell(cfg);
  const trim = buildAllBodyTrim(cfg);
  const bodyClipPin = snapPin({ d: cfg.pinMainD, gripLen: 14.5, headD: 6.0, headT: 2.0 });

  // =========================================================================
  // 1. EXPORT & VALIDATE EVERY BODY STL FROM DISK!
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

  expStl('body-cab-tub-blue', 1, shell.print.cabBlue);
  expStl('body-cab-interior-black', 2, shell.print.cabBlack);
  expStl('body-front-clip-blue', 1, shell.print.frontClipBlue);
  expStl('body-front-clip-black', 2, shell.print.frontClipBlack);
  expStl('body-hard-top-grey', 3, shell.print.hardTopGrey);
  expStl('body-spare-carrier-black', 2, shell.print.spareCarrier);
  expStl('grille-black-ford', 2, trim.grille.print.black);
  expStl('grille-reflectors-silver', 4, trim.grille.print.silver);
  expStl('grille-drl-markers-amber', 6, trim.grille.print.amber);
  expStl('flare-front-left', 1, trim.flares.print.frontL);
  expStl('flare-front-right', 1, trim.flares.print.frontR);
  expStl('flare-rear-left', 1, trim.flares.print.rearL);
  expStl('flare-rear-right', 1, trim.flares.print.rearR);
  expStl('bumper-front-steel', 2, trim.frontBumper.print.black);
  expStl('bumper-front-skid-hooks-silver', 4, trim.frontBumper.print.silver);
  expStl('bumper-rear-steel', 2, trim.rearBumper.print.black);
  expStl('bumper-rear-exhaust-silver', 4, trim.rearBumper.print.silver);
  expStl('tail-lamp-left-housing', 2, trim.trim.print.tailL.black);
  expStl('tail-lamp-left-lens', 7, trim.trim.print.tailL.red);
  expStl('tail-lamp-right-housing', 2, trim.trim.print.tailR.black);
  expStl('tail-lamp-right-lens', 7, trim.trim.print.tailR.red);
  expStl('brake-light-3rd-red', 7, trim.trim.print.brake3rdRed);
  expStl('mirror-left-housing', 2, trim.trim.print.mirL.black);
  expStl('mirror-left-face', 4, trim.trim.print.mirL.silver);
  expStl('mirror-left-turn', 6, trim.trim.print.mirL.amber);
  expStl('mirror-right-housing', 2, trim.trim.print.mirR.black);
  expStl('mirror-right-face', 4, trim.trim.print.mirR.silver);
  expStl('mirror-right-turn', 6, trim.trim.print.mirR.amber);
  expStl('running-board-left', 2, trim.trim.print.stepL);
  expStl('running-board-right', 2, trim.trim.print.stepR);
  expStl('body-clip-pin', 2, bodyClipPin);
  // Glass & clear lenses (Slot 9 Translucent Smoke/Clear)
  expStl('glass-windshield', 9, trim.glass.print.windshield);
  expStl('glass-front-door-left', 9, trim.glass.print.frontDoorL);
  expStl('glass-front-door-right', 9, trim.glass.print.frontDoorR);
  expStl('glass-rear-door-left', 9, trim.glass.print.rearDoorL);
  expStl('glass-rear-door-right', 9, trim.glass.print.rearDoorR);
  expStl('glass-quarter-left', 9, trim.glass.print.quarterL);
  expStl('glass-quarter-right', 9, trim.glass.print.quarterR);
  expStl('glass-rear-tailgate', 9, trim.glass.print.rearGlass);
  expStl('lens-headlamp-clear', 9, trim.glass.print.headLens);

  const badStls = stls.filter((x) => !x.check.ok);
  console.log(`  Validated ${stls.length} body STLs from disk -> ${badStls.length} failed.`);

  // =========================================================================
  // 2. PACK & WRITE BAMBU STUDIO H3C BODY PLATES (Plates 5, 6, 7, 8)!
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

  // Plate 5: Main Cab + Rear Body Tub + Front & Rear Steel Bumpers + 12 Body Clip Pins (comfortably fits 330x320 bed!)
  const p5Items = [
    multiItemOf('body-cab-tub', [
      { name: 'body-cab-tub-blue', stlKey: 'body-cab-tub-blue', slot: 1, manifold: shell.print.cabBlue },
      { name: 'body-cab-interior-black', stlKey: 'body-cab-interior-black', slot: 2, manifold: shell.print.cabBlack },
    ]),
    multiItemOf('bumper-front', [
      { name: 'bumper-front-steel', stlKey: 'bumper-front-steel', slot: 2, manifold: trim.frontBumper.print.black },
      { name: 'bumper-front-skid-hooks-silver', stlKey: 'bumper-front-skid-hooks-silver', slot: 4, manifold: trim.frontBumper.print.silver },
    ]),
    multiItemOf('bumper-rear', [
      { name: 'bumper-rear-steel', stlKey: 'bumper-rear-steel', slot: 2, manifold: trim.rearBumper.print.black },
      { name: 'bumper-rear-exhaust-silver', stlKey: 'bumper-rear-exhaust-silver', slot: 4, manifold: trim.rearBumper.print.silver },
    ]),
    ...Array.from({ length: 12 }, (_, i) => itemOf(`body-clip-pin-${i + 1}`, 2, bodyClipPin, 'body-clip-pin')),
  ];
  const p5Packed = packPlate(p5Items, { reservePrimeTower: true });
  const p5Path = path.join(outDir, 'plate-5-cab-and-bumpers.3mf');
  write3MF({ plateName: 'Body Plate 5 — Cab Tub, Front & Rear Bumpers', processProfile: '0.16mm Standard @BBL H3C', layerHeight: 0.16, enableSupport: true, objects: p5Packed.placements }, p5Path);
  const p5Chk = check3MFFile(p5Path);
  const p5Est = estimatePlatePrint(p5Packed.placements, { layerHeight: 0.16, infill: 0.18, supportFrac: 0.08 });

  // Plate 6: Molded Hard Top + Front Clip + Multi-Colour Grille (FORD + Amber DRLs) + Tail Lamps + Mirrors + Spare Carrier
  const p6Items = [
    itemOf('body-hard-top-grey', 3, shell.print.hardTopGrey),
    itemOf('body-spare-carrier-black', 2, shell.print.spareCarrier),
    multiItemOf('body-front-clip', [
      { name: 'body-front-clip-blue', stlKey: 'body-front-clip-blue', slot: 1, manifold: shell.print.frontClipBlue },
      { name: 'body-front-clip-black', stlKey: 'body-front-clip-black', slot: 2, manifold: shell.print.frontClipBlack },
    ]),
    multiItemOf('grille-ford-headlamps', [
      { name: 'grille-black-ford', stlKey: 'grille-black-ford', slot: 2, manifold: trim.grille.print.black },
      { name: 'grille-reflectors-silver', stlKey: 'grille-reflectors-silver', slot: 4, manifold: trim.grille.print.silver },
      { name: 'grille-drl-markers-amber', stlKey: 'grille-drl-markers-amber', slot: 6, manifold: trim.grille.print.amber },
    ]),
    multiItemOf('tail-lamp-left', [
      { name: 'tail-lamp-left-housing', stlKey: 'tail-lamp-left-housing', slot: 2, manifold: trim.trim.print.tailL.black },
      { name: 'tail-lamp-left-lens', stlKey: 'tail-lamp-left-lens', slot: 7, manifold: trim.trim.print.tailL.red },
    ]),
    multiItemOf('tail-lamp-right', [
      { name: 'tail-lamp-right-housing', stlKey: 'tail-lamp-right-housing', slot: 2, manifold: trim.trim.print.tailR.black },
      { name: 'tail-lamp-right-lens', stlKey: 'tail-lamp-right-lens', slot: 7, manifold: trim.trim.print.tailR.red },
    ]),
    itemOf('brake-light-3rd-red', 7, trim.trim.print.brake3rdRed),
    multiItemOf('mirror-left', [
      { name: 'mirror-left-housing', stlKey: 'mirror-left-housing', slot: 2, manifold: trim.trim.print.mirL.black },
      { name: 'mirror-left-face', stlKey: 'mirror-left-face', slot: 4, manifold: trim.trim.print.mirL.silver },
      { name: 'mirror-left-turn', stlKey: 'mirror-left-turn', slot: 6, manifold: trim.trim.print.mirL.amber },
    ]),
    multiItemOf('mirror-right', [
      { name: 'mirror-right-housing', stlKey: 'mirror-right-housing', slot: 2, manifold: trim.trim.print.mirR.black },
      { name: 'mirror-right-face', stlKey: 'mirror-right-face', slot: 4, manifold: trim.trim.print.mirR.silver },
      { name: 'mirror-right-turn', stlKey: 'mirror-right-turn', slot: 6, manifold: trim.trim.print.mirR.amber },
    ]),
  ];
  const p6Packed = packPlate(p6Items, { reservePrimeTower: true });
  const p6Path = path.join(outDir, 'plate-6-hardtop-frontclip-trim.3mf');
  write3MF({ plateName: 'Body Plate 6 — Hard Top, Front Clip, Grille, Lamps & Mirrors', processProfile: '0.16mm High Quality @BBL H3C', layerHeight: 0.16, enableSupport: true, objects: p6Packed.placements }, p6Path);
  const p6Chk = check3MFFile(p6Path);
  const p6Est = estimatePlatePrint(p6Packed.placements, { layerHeight: 0.16, infill: 0.18, supportFrac: 0.06 });

  // Plate 7: All 4 Body-Color Fender Flares + 2 Running Boards + All 10 Flat Translucent Glass Panes & Lenses (Slots 1, 2, 9!)
  const p7Items = [
    itemOf('running-board-left', 2, trim.trim.print.stepL),
    itemOf('running-board-right', 2, trim.trim.print.stepR),
    itemOf('flare-front-left', 1, trim.flares.print.frontL),
    itemOf('flare-front-right', 1, trim.flares.print.frontR),
    itemOf('flare-rear-left', 1, trim.flares.print.rearL),
    itemOf('flare-rear-right', 1, trim.flares.print.rearR),
    itemOf('glass-windshield', 9, trim.glass.print.windshield),
    itemOf('glass-front-door-left', 9, trim.glass.print.frontDoorL),
    itemOf('glass-front-door-right', 9, trim.glass.print.frontDoorR),
    itemOf('glass-rear-door-left', 9, trim.glass.print.rearDoorL),
    itemOf('glass-rear-door-right', 9, trim.glass.print.rearDoorR),
    itemOf('glass-quarter-left', 9, trim.glass.print.quarterL),
    itemOf('glass-quarter-right', 9, trim.glass.print.quarterR),
    itemOf('glass-rear-tailgate', 9, trim.glass.print.rearGlass),
    itemOf('lens-headlamp-left', 9, trim.glass.print.headLens, 'lens-headlamp-clear'),
    itemOf('lens-headlamp-right', 9, trim.glass.print.headLens, 'lens-headlamp-clear'),
  ];
  const p7Packed = packPlate(p7Items, { reservePrimeTower: true });
  const p7Path = path.join(outDir, 'plate-7-flares-and-glass.3mf');
  write3MF({ plateName: 'Body Plate 7 — 4x Body-Color Flares & Clear Glass/Lenses', processProfile: '0.16mm High Quality @BBL H3C', layerHeight: 0.16, enableSupport: true, objects: p7Packed.placements }, p7Path);
  const p7Chk = check3MFFile(p7Path);
  const p7Est = estimatePlatePrint(p7Packed.placements, { layerHeight: 0.16, infill: 0.20, supportFrac: 0.04 });

  const grossBodyMassG = Number((p5Est.totalGrams + p6Est.totalGrams + p7Est.totalGrams).toFixed(1));
  // Compute net finished body mass (excluding support material and prime tower!) for exact chassis spring sizing!
  const netEst = (pl, infill) => {
    const e = estimatePlatePrint(pl, { layerHeight: 0.16, infill, supportFrac: 0 });
    return e.totalGrams - e.primeTowerGrams;
  };
  const netBodyMassG = Number((
    netEst(p5Packed.placements, 0.18) +
    netEst(p6Packed.placements, 0.18) +
    netEst(p7Packed.placements, 0.20)
  ).toFixed(1));
  console.log(`  Plate 5 (Cab+Bumpers):   ok=${p5Chk.ok} fit=${p5Packed.allFit} ${p5Est.totalGrams}g / ${p5Est.totalHours}h`);
  console.log(`  Plate 6 (Top+Clip+Trim): ok=${p6Chk.ok} fit=${p6Packed.allFit} ${p6Est.totalGrams}g / ${p6Est.totalHours}h`);
  console.log(`  Plate 7 (Flares+Glass):  ok=${p7Chk.ok} fit=${p7Packed.allFit} ${p7Est.totalGrams}g / ${p7Est.totalHours}h`);
  console.log(`  Stage 3 Body Mass — Gross filament (w/ supports & tower): ${grossBodyMassG} g | Net assembled body: ${netBodyMassG} g`);

  // =========================================================================
  // 3. FULL-TRUCK WHEEL-TO-ARCH & CHASSIS-TO-BODY COLLISION VERIFICATION!
  // =========================================================================
  const tire = buildKO2Tire(cfg, { includeLettering: false }); // fast exact envelope for collision checks
  const frame = buildChassisFrame(cfg);
  const s = cfg.s;
  const tireFL0 = tire.manifold.translate([0, 0, D.TIRE.front * s]);
  const tireFR0 = tire.manifold.rotate([0, 180, 0]).translate([0, 0, -D.TIRE.front * s]);
  const tireRL0 = tire.manifold.translate([D.WHEELBASE * s, 0, D.TIRE.rear * s]);
  const tireRR0 = tire.manifold.rotate([0, 180, 0]).translate([D.WHEELBASE * s, 0, -D.TIRE.rear * s]);

  const bodyCheckPoses = [
    { id: 'rest', fl: 0, fr: 0, rl: 0, rr: 0, rack: 0 },
    { id: 'bump', fl: R.TRAVEL.front.bump, fr: R.TRAVEL.front.bump, rl: R.TRAVEL.rear.bump, rr: R.TRAVEL.rear.bump, rack: 0 },
    { id: 'steer-left', fl: 0, fr: 0, rl: 0, rr: 0, rack: 68 },
    { id: 'steer-right', fl: 0, fr: 0, rl: 0, rr: 0, rack: -68 },
    { id: 'bump-steer-left', fl: R.TRAVEL.front.bump * 0.85, fr: 0, rl: 0, rr: R.TRAVEL.rear.bump * 0.85, rack: 60 },
  ];
  const archClearanceReport = {};
  for (const pose of bodyCheckPoses) {
    const mv = R.movesOf(pose);
    const tFL = tireFL0.transform(rigidToMat4(mv.wheels[0], s));
    const tFR = tireFR0.transform(rigidToMat4(mv.wheels[1], s));
    const tRL = tireRL0.transform(rigidToMat4(mv.wheels[2], s));
    const tRR = tireRR0.transform(rigidToMat4(mv.wheels[3], s));
    const checks = [
      checkPairClearance('tireFL', tFL, 'frontClip', shell.assembled.frontClipBlue),
      checkPairClearance('tireFL', tFL, 'flareFL', trim.flares.assembled.frontL),
      checkPairClearance('tireFL', tFL, 'frontBumper', trim.frontBumper.assembled.black),
      checkPairClearance('tireFR', tFR, 'frontClip', shell.assembled.frontClipBlue),
      checkPairClearance('tireFR', tFR, 'flareFR', trim.flares.assembled.frontR),
      checkPairClearance('tireRL', tRL, 'cabTub', shell.assembled.cabBlue),
      checkPairClearance('tireRL', tRL, 'flareRL', trim.flares.assembled.rearL),
      checkPairClearance('tireRR', tRR, 'cabTub', shell.assembled.cabBlue),
      checkPairClearance('tireRR', tRR, 'flareRR', trim.flares.assembled.rearR),
      checkPairClearance('tireRL', tRL, 'rearBumper', trim.rearBumper.assembled.black),
    ];
    if (pose.id === 'rest') {
      checks.push(
        checkPairClearance('cabInterior', shell.assembled.cabBlack, 'frameFront', frame.assembled.frontHalf),
        checkPairClearance('cabInterior', shell.assembled.cabBlack, 'frameRear', frame.assembled.rearHalf),
      );
    }
    const collisions = checks.filter((c) => c.colliding);
    archClearanceReport[pose.id] = { pose, checks, collisions };
    console.log(`  Body/Arch Pose [${pose.id}]: collisions=${collisions.length}`);
    for (const c of collisions) console.log(`    COLLISION: ${c.pair} overlap=${c.overlapMm3} mm^3`);
    tFL.delete(); tFR.delete(); tRL.delete(); tRR.delete();
  }

  // =========================================================================
  // 4. EXPORT ASSEMBLED BODY + SPARE TIRE STLs FOR FULL-TRUCK HEADLESS RENDERS!
  // =========================================================================
  const wheelSpare = buildForgedWheel(cfg, { isSpare: true });
  const tireFull = buildKO2Tire(cfg, { includeLettering: true });
  const spareXform = (m) => m.rotate([0, 90, 0]).translate([D.SPARE.x * s, D.SPARE.y * s, D.SPARE.z * s]);

  const putAsm = (name, slot, man) => {
    const zup = truckToZUp(man);
    const f = path.join(asmDir, `${name}.stl`);
    writeSTL(zup, f);
    zup.delete();
    return { name, slot, url: `/print/body/_assembled/${name}.stl` };
  };

  const assembledBody = [
    putAsm('front-clip-blue', 1, shell.assembled.frontClipBlue),
    putAsm('front-clip-black', 2, shell.assembled.frontClipBlack),
    putAsm('cab-blue', 1, shell.assembled.cabBlue),
    putAsm('cab-black', 2, shell.assembled.cabBlack),
    putAsm('hard-top-grey', 3, shell.assembled.hardTopGrey),
    putAsm('spare-carrier-black', 2, shell.assembled.spareCarrier),
    putAsm('grille-black', 2, trim.grille.assembled.black),
    putAsm('grille-silver', 4, trim.grille.assembled.silver),
    putAsm('grille-amber', 6, trim.grille.assembled.amber),
    putAsm('flare-FL', 1, trim.flares.assembled.frontL),
    putAsm('flare-FR', 1, trim.flares.assembled.frontR),
    putAsm('flare-RL', 1, trim.flares.assembled.rearL),
    putAsm('flare-RR', 1, trim.flares.assembled.rearR),
    putAsm('bumper-front-black', 2, trim.frontBumper.assembled.black),
    putAsm('bumper-front-silver', 4, trim.frontBumper.assembled.silver),
    putAsm('bumper-rear-black', 2, trim.rearBumper.assembled.black),
    putAsm('bumper-rear-silver', 4, trim.rearBumper.assembled.silver),
    putAsm('tail-L-black', 2, trim.trim.assembled.tailLBlack),
    putAsm('tail-L-red', 7, trim.trim.assembled.tailLRed),
    putAsm('tail-R-black', 2, trim.trim.assembled.tailRBlack),
    putAsm('tail-R-red', 7, trim.trim.assembled.tailRRed),
    putAsm('brake-3rd-red', 7, trim.trim.assembled.brake3rdRed),
    putAsm('mir-L-black', 2, trim.trim.assembled.mirLBlack),
    putAsm('mir-L-silver', 4, trim.trim.assembled.mirLSilver),
    putAsm('mir-L-amber', 6, trim.trim.assembled.mirLAmber),
    putAsm('mir-R-black', 2, trim.trim.assembled.mirRBlack),
    putAsm('mir-R-silver', 4, trim.trim.assembled.mirRSilver),
    putAsm('mir-R-amber', 6, trim.trim.assembled.mirRAmber),
    putAsm('step-L', 2, trim.trim.assembled.stepL),
    putAsm('step-R', 2, trim.trim.assembled.stepR),
    putAsm('glass-windshield', 9, trim.glass.assembled.windshield),
    putAsm('glass-front-L', 9, trim.glass.assembled.frontDoorL),
    putAsm('glass-front-R', 9, trim.glass.assembled.frontDoorR),
    putAsm('glass-rear-L', 9, trim.glass.assembled.rearDoorL),
    putAsm('glass-rear-R', 9, trim.glass.assembled.rearDoorR),
    putAsm('glass-quarter-L', 9, trim.glass.assembled.quarterL),
    putAsm('glass-quarter-R', 9, trim.glass.assembled.quarterR),
    putAsm('glass-rear', 9, trim.glass.assembled.rearGlass),
    putAsm('lens-head-L', 9, trim.glass.assembled.headLensL),
    putAsm('lens-head-R', 9, trim.glass.assembled.headLensR),
    // Tailgate-mounted Spare Wheel + Tire!
    putAsm('spare-rim', 2, spareXform(wheelSpare.assembled.rimBlack)),
    putAsm('spare-ring', 4, spareXform(wheelSpare.assembled.ringSilver)),
    putAsm('spare-tire', 8, spareXform(tireFull.manifold)),
  ];

  const stripM = (list) => list.map(({ manifold, parts, ...rest }) => ({
    ...rest,
    parts: parts ? parts.map(({ manifold: _m, ...pr }) => pr) : undefined,
  }));

  const summary = {
    scale,
    grossBodyMassG,
    netBodyMassG,
    plates: [
      { id: 'body-plate-5', name: 'Cab Tub, Bumpers & Body Clips', path: p5Path, check: p5Chk, allFit: p5Packed.allFit, estimate: p5Est, placements: stripM(p5Packed.placements) },
      { id: 'body-plate-6', name: 'Hard Top, Front Clip, Grille & Trim', path: p6Path, check: p6Chk, allFit: p6Packed.allFit, estimate: p6Est, placements: stripM(p6Packed.placements) },
      { id: 'body-plate-7', name: 'Fender Flares, Steps & Clear Glass', path: p7Path, check: p7Chk, allFit: p7Packed.allFit, estimate: p7Est, placements: stripM(p7Packed.placements) },
    ],
    stls: stls.map(({ name, slot, file, check }) => ({ name, slot, file, check })),
    archClearanceReport,
    assembledBody,
  };
  writeFileSync(path.join(outDir, 'stage3-manifest.json'), JSON.stringify(summary, null, 2));
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const scaleArg = process.argv.find((a) => a.startsWith('--scale='));
  const scale = scaleArg ? Number(scaleArg.split('=')[1]) : 10;
  await runStage3({ scale });
}
