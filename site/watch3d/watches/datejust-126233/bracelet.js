// The Jubilee bracelet's links and its two end links: kit/jubilee.js builds them from this watch's figures (band.js),
// its solved loop and its lugs (dims.js). The clasp, from pin 17 of one half to pin 17 of the other, is clasp.js's.
//
// Yellow Rolesor: the outer rows are brushed Oystersteel with polished sides, the three centre rows polished yellow
// gold. Every piece is a half-moon seen from the side (kit/link.js, JUBILEE). The whole band is baked into one mesh per
// material: four meshes.
import { buildJubilee } from '../../kit/jubilee.js';
import { BAND, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';
import { makeGold } from './finish.js';

export const BRACELET = BAND;

// Estimates of this file (not in band.js or dims.js):
const END = {
  in: 14.2,          // the end link runs in to this y, inside the case
  floor: 0.14,       // its underside sits this far above the lugs' undersides
  knuckleR: 1.0,     // steel under the first pin
  coreIn: 0.3,       // the end link's core is this far inside the rows' underside
};
const SCREW_LINKS = 4;   // links by the clasp that come out: each shows a slotted screw head on the 9 o'clock side

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  M = M || {};
  // In node (the loop check) there are no materials: the geometry and its checks are built all the same.
  const gold = M.polished && M.polished.color ? makeGold(M) : {};
  const goldUnder = gold.satin ? Object.assign(gold.satin.clone(), { vertexColors: true }) : undefined;
  const out = buildJubilee({
    band: BAND, rowsAt, rowsOf, bandWidth, loop: L, dims: { underLugTop, lugUnder, lugSlope }, end: END, screwLinks: SCREW_LINKS, merged: true,
    materials: { outerTop: M.brushedAO, outerEdge: M.polishedAO, centreTop: gold.polishedAO, centreUnder: goldUnder },
  });
  if (report) {
    Object.assign(report.bracelet, out.checks, { warnings: undefined });
    report.warnings.push(...out.checks.warnings.map(w => `bracelet: ${w}`));
  }
  return { group: out.group, loop: L };
}
