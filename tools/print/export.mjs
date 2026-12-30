#!/usr/bin/env node
// Unified one-command Bronco Raptor 3D-print exporter & verifier for Bambu Lab H3C.
// Usage:
//   node tools/print/export.mjs --scale=10
//   node tools/print/export.mjs --scale=12 --out=/tmp/bronco-12
//   node tools/print/export.mjs --scale=10 --stage=1|2|3|all --render
//
// Runs Stage 3 first to measure exact CAD body mass, feeds that mass into Stage 2 so all 4 corner
// springs match the assembled truck weight, and feeds the exact front corner load into Stage 1.
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runStage1 } from './stage1.mjs';
import { runStage2 } from './stage2.mjs';
import { runStage3 } from './stage3.mjs';
import { PINNED_COMMIT, PRINTER, FILAMENTS } from './lib/config.mjs';

function parseArgs(argv) {
  const get = (prefix, fallback) => {
    const a = argv.find((x) => x.startsWith(prefix));
    return a ? a.slice(prefix.length) : fallback;
  };
  return {
    scale: Number(get('--scale=', '10')),
    stage: get('--stage=', 'all'),
    outRoot: get('--out=', '/home/gray/Pictures/watch3d/bronco-raptor/print'),
    render: argv.includes('--render'),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!Number.isFinite(opts.scale) || opts.scale < 6 || opts.scale > 24) {
    throw new Error(`Invalid --scale=${opts.scale} (supported range: 6..24, recommended: 10)`);
  }

  console.log(`Bronco Raptor 3D-Print Export (1:${opts.scale}) | Printer: ${PRINTER.name} | Source commit: ${PINNED_COMMIT}`);
  console.log(`Output directory: ${opts.outRoot}`);

  let s1 = null, s2 = null, s3 = null;

  if (opts.stage === 'all' || opts.stage === '3') {
    s3 = await runStage3({ scale: opts.scale, outDir: path.join(opts.outRoot, 'body') });
  }
  if (opts.stage === 'all' || opts.stage === '2') {
    // Pass exact CAD-measured net body mass scaled back to 1:10 base reference when available
    const bodyBase10 = s3 ? s3.netBodyMassG / ((10 / opts.scale) ** 2.3) : 807.9;
    s2 = await runStage2({
      scale: opts.scale,
      outDir: path.join(opts.outRoot, 'chassis'),
      bodyMassEstimateG: bodyBase10,
    });
  }
  if (opts.stage === 'all' || opts.stage === '1') {
    const frontLoadN = s2 ? s2.weightBudget.frontCornerLoadN : 2.44 * ((10 / opts.scale) ** 2.3);
    s1 = await runStage1({
      scale: opts.scale,
      wheelLoadN: frontLoadN,
      outDir: path.join(opts.outRoot, 'test-pieces'),
    });
  }

  // Aggregate summary across all truck plates (Plates 1-7)
  const truckPlates = [...(s2?.plates || []), ...(s3?.plates || [])];
  const allStls = [...(s1?.wheelStls || []), ...(s1?.cornerStls || []), ...(s2?.stls || []), ...(s3?.stls || [])];
  const failedStls = allStls.filter((x) => !x.check.ok);
  const failedPlates = truckPlates.filter((p) => !p.check.ok || !p.allFit);

  const bySlot = new Map(FILAMENTS.map((f) => [f.slot, { slot: f.slot, name: f.name, plastic: f.plastic, grams: 0 }]));
  let totalGrams = 0, totalHours = 0, totalPrimeG = 0;
  for (const p of truckPlates) {
    totalGrams += p.estimate.totalGrams;
    totalHours += p.estimate.totalHours;
    totalPrimeG += p.estimate.primeTowerGrams;
    for (const s of p.estimate.bySlot) {
      bySlot.get(s.slot).grams = Number((bySlot.get(s.slot).grams + s.grams).toFixed(1));
    }
  }

  const allCollisions = [
    ...Object.values(s1?.clearanceReport || {}).flatMap((r) => r.collisions),
    ...Object.values(s2?.clearanceReport || {}).flatMap((r) => r.collisions),
    ...Object.values(s3?.archClearanceReport || {}).flatMap((r) => r.collisions),
  ];

  const summary = {
    scale: opts.scale,
    pinnedCommit: PINNED_COMMIT,
    printer: PRINTER.name,
    stlCount: allStls.length,
    failedStlCount: failedStls.length,
    failedPlateCount: failedPlates.length,
    collisionCount: allCollisions.length,
    truckPlateCount: truckPlates.length,
    estimatedGrossGrams: Number(totalGrams.toFixed(1)),
    estimatedPrimeTowerGrams: Number(totalPrimeG.toFixed(1)),
    estimatedTotalHours: Number(totalHours.toFixed(2)),
    perFilamentGrams: [...bySlot.values()],
    plates: truckPlates.map((p) => ({
      id: p.id,
      name: p.name,
      ok: p.check.ok,
      allFit: p.allFit,
      slots: p.check.slotsUsed,
      grams: p.estimate.totalGrams,
      hours: p.estimate.totalHours,
    })),
    weightBudget: s2?.weightBudget || null,
    frontSpring: s2?.frontSpringSpec || null,
    rearSpring: s2?.rearSpringSpec || null,
  };

  writeFileSync(path.join(opts.outRoot, 'export-summary.json'), JSON.stringify(summary, null, 2));

  console.log('\n=== FULL EXPORT SUMMARY ===');
  console.log(`  STLs verified:  ${summary.stlCount} (${summary.failedStlCount} failed)`);
  console.log(`  3MF plates:     ${summary.truckPlateCount} truck plates (${summary.failedPlateCount} failed)`);
  console.log(`  Kinematic tests:${summary.collisionCount} collisions across all poses`);
  console.log(`  Truck totals (analytical H3C estimate): ${summary.estimatedGrossGrams} g gross / ~${summary.estimatedTotalHours} h`);

  if (opts.render) {
    const flag = opts.stage === 'all' ? '--all' : `--stage${opts.stage}`;
    execFileSync(process.execPath, [path.join(import.meta.dirname, 'render.mjs'), flag], { stdio: 'inherit' });
  }

  if (failedStls.length || failedPlates.length || allCollisions.length) {
    process.exitCode = 1;
  }
}

await main();
