// Rolex GMT-Master II "Sprite", ref. 126720VTNR (m126720vtnr-0001): assembly, views, pressable 24-click bezel.
//
// ===============================================================================================================
// PART CONTRACT (every builder reads this before editing its own file):
//
// Shared inputs passed to every builder: build<Part>({ M, finish, renderer, frozen, report })
// Shared return shape: { group, tick?(date, dt, camera), press?, dispose? }
//   - group.name MUST match the part name ('case', 'bezel', 'dial', 'hands', 'back', 'bracelet', 'clasp').
//   - Crystal meshes MUST have names starting with 'crystal' (so flat-stills.mjs recognizes them).
//   - Every check that fails MUST push a string to `report.warnings`.
//   - When `frozen === true`, `tick` MUST NOT move anything by `dt` (show only `date`).
//
// WHICH FILE BUILDS WHICH STEEL (zero overlap, zero gaps):
//   1. case.js      - Oystersteel mid-case (z = 0..caseTop), brushed lug tops (lugTop), rolled lug ends, polished
//                     curved flanks (flankX), flat walls between lugs, lug inner faces, spring bars, integral
//                     crown guards at 9 o'clock (-X), and 9 o'clock Triplock screw-down crown (24 flutes, coronet
//                     + 3 equal dots facing -X, upright toward +Z).
//   2. bezel.js     - Bidirectional 24-click rotating bezel (z = bezelZ0..bezelTop): 60-notch Oystersteel ring,
//                     inner retaining lip, monobloc black (18-24-6) & green (6-12-18) Cerachrom insert with
//                     recessed platinum-PVD numerals/dots/triangle (split across exact middle of 6 and 18).
//                     Returns `press: [{ object, down() }]` to step the bezel by 15 deg (1 click) while keeping
//                     crystal, 9 o'clock convex Cyclops lens dome (name 'crystalCyclops'), and black gasket FIXED.
//   3. dial.js      - Gloss black lacquer dial plate (z = dialZ, r = dialR) with printed coronet, ROLEX, OYSTER
//                     PERPETUAL DATE, white GMT-MASTER II, SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, 59-tick
//                     minute track, SWISS [coronet] MADE; applied 18k white-gold Chromalight markers (12 triangle,
//                     8 round dots, 3 & 6 batons — NO marker at 9); 9 o'clock date aperture & dynamic date wheel
//                     updated by tick(date) (showing 26 on 2026-11-26); engraved rehaut (coronet at 12, ROLEX...
//                     aligned to minutes, blank at 6 — no invented serial).
//   4. hands.js     - Group named 'hands' containing ONLY the 4 steady-rate hands (+ static hand post/cap):
//                     bottom-to-top: GMT 24-hour hand (green finish.gmtGreen shaft + rhodium/lume triangle, UTC
//                     15 deg/hr), Mercedes hour hand (12h), sword minute hand (60m), lollipop seconds hand (8 bps).
//   5. back.js      - Solid Oystersteel screw-down fluted case back (z = backZ..0 inside backR): brushed flat
//                     centre, mirror-polished cone, 132 V-cut flutes with AO, circularly brushed outer flange &
//                     polished rim tucked into case. Plain exterior (no text).
//   6. bracelet.js  - Exports BRACELET = BAND and synchronous buildBracelet({ M, report }) (MUST run in Node with
//                     no canvas/DOM for tools/watch3d-loopcheck.mjs!). Three-piece solid Oyster links from
//                     solveBand(): POLISHED centre row, BRUSHED outer rows, POLISHED flanks, slotted screws, dark
//                     joint fillers (zero daylight), solid end links hugging lugTop/underLugTop.
//   7. clasp.js     - One rigid Oysterlock folding safety clasp + Easylink 5 mm across solveBand()'s seam: cover
//                     with brushed outer strips and POLISHED raised centre band + thumb scoop, safety catch at 6
//                     o'clock end (y < 0) with POLISHED centre plate & raised coronet, outer knuckles at both
//                     ends, satin inner folding blades + hinges + Easylink arms at 12 o'clock end (y > 0).
// ===============================================================================================================
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'gmt-master-ii-126720vtnr',
  label: '3D model of a left-handed steel GMT watch with a black dial, 9 o\'clock crown and date under a Cyclops lens, green-and-black 24-hour bezel, green GMT hand and Oyster bracelet. Drag to turn; click the bezel to rotate it.',
  hint: 'Drag to turn. Click the bezel to rotate it one hour.',
  caption: 'After the Rolex GMT-Master II, ref. 126720VTNR.',
  // Override hero and side views so the signature 9 o'clock (-X) crown, crown guards and Cyclops face the viewer,
  // with hero distance 184 mm giving clean breathing room around the 48 mm head and Oyster bracelet loop.
  views: {
    hero: { dir: [-0.38, 0.41, 0.83], dist: 184, target: [0, 2, -10] },
    side: { dir: [-1, 0.06, 0.03], dist: 182, target: [0, 0, -19] },
  },
};

// Explicit dynamic import loaders so the browser resolves relative URLs without a bundler.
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
  const finish = makeFinish(M);

  const built = {};
  const press = [];
  for (const [name, load, fn] of PARTS) {
    try {
      const mod = await load();
      const part = await mod[fn]({ M, finish, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
      if (Array.isArray(part.press)) press.push(...part.press);
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }

  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
  };
  const dispose = () => {
    for (const part of Object.values(built)) if (part.dispose) part.dispose();
  };

  report.parts = Object.keys(built);
  return { group, tick, press, dispose, report };
}
