// Rolex Oyster Perpetual 41, ref. 124300-0005 (green glossy lacquer dial, smooth domed steel bezel,
// three-piece solid-link all-brushed Oyster bracelet with folding Oysterclasp & 5 mm Easylink, calibre 3230).
//
// PART CONTRACT (every builder reads dims.js, band.js, finish.js, coronet.js; never edits them):
//   case.js     buildCase({ M, renderer, frozen, report }) -> { group } named 'case'
//               Owns: mid-case polished flanks, brushed lug tops & underside, lug inner faces, flat walls
//               between lugs at 12 & 6, spring bars, Twinlock crown (24 flutes, coronet + single bar).
//   bezel.js    buildBezel({ M, renderer, frozen, report }) -> { group, crystal } named 'bezel'
//               Owns: smooth domed polished steel bezel (z >= D.bezelZ0), flat sapphire crystal ('crystal*'),
//               gasket ring under crystal edge. Tunes M.crystal / M.crystalInner on this build's own copies.
//   dial.js     buildDial({ M, renderer, frozen, report }) -> { group } named 'dial'
//               Owns: glossy green lacquer dial plate, crisp white pad print (ROLEX, OYSTER PERPETUAL,
//               SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, SWISS [coronet] MADE, 60-pos minute track
//               with 11 white square hour plots, no square at 6), applied 18k white-gold coronet at 12,
//               applied double batons at 3, 6, 9 & single batons at 1,2,4,5,7,8,10,11 (rhodium surrounds +
//               M.lume fills), angled steel rehaut engraved ROLEX + coronet at 12 (no invented serial at 6).
//   hands.js    buildHands({ M, renderer, frozen, report }) -> { group, tick(now), hands } named 'hands'
//               Owns: straight baton hour & minute hands with short flat counter-tails and M.lume strips;
//               slender tapered unlumed seconds hand (NO M.lume!) stepping 8 beats/sec; hubs & centre cap.
//               Each child of 'hands' either stands still or turns at a steady rate (flat-stills requirement).
//   back.js     buildBack({ M, renderer, frozen, report }) -> { group } named 'back'
//               Owns: blank solid screw-down Oystersteel case back (z < 0 inside D.backR): brushed flat centre,
//               brushed/polished bevel cone, 144 fine wrench flutes, polished/satin outer slope. No text.
//   bracelet.js BRACELET (= BAND), buildBracelet({ M, report }) -> { group } named 'bracelet' (NOT async!)
//               Owns: 12 solid 3-piece Oyster links (6/half) + 2 solid end links, all-brushed tops & backs,
//               polished outer flanks, slotted side screws on removable links near clasp, dark gap fillers.
//               Must run safely in node with M=undefined (tools/watch3d-loopcheck.mjs) and fill report.bracelet.
//   clasp.js    buildClasp({ M, renderer, frozen, report }) -> { group } named 'clasp'
//               Owns: folding Oysterclasp across loop seam (NO Oysterlock safety catch flip-lock!): brushed
//               curved cover with subtle stepped longitudinal centre band, polished side walls, curved crescent
//               front lip with raised embossed 5-point coronet, flush end cap/latch block, pin knuckles,
//               inner folding blades and Easylink link (left plain: no invented blade codes).
//
// Nothing on this watch is pressable or turning: press is []. Frozen clock renders exact time with zero dt drift.

import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { applyLumeTag } from './finish.js';

export const about = {
  id: 'oyster-perpetual-124300',
  label: '3D model of a steel watch with a glossy green lacquer dial, double batons at 3, 6 and 9, a smooth domed bezel and an all-brushed three-link Oyster bracelet. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300-0005.',
};

const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  applyLumeTag(M);

  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }

  const tick = (date, dt, camera) => {
    for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera);
  };
  const dispose = () => {
    for (const p of Object.values(built)) if (p.dispose) p.dispose();
  };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
