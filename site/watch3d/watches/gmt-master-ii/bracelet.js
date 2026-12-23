// The Jubilee bracelet's links and its two end links: kit/jubilee.js builds them from this watch's figures (band.js),
// its solved loop and its lugs (dims.js). The clasp, from pin 17 of one half to pin 17 of the other, is clasp.js's.
//
// Outer rows brushed, the three centre rows polished, the bracelet's two sides polished. Every piece is a half-moon
// seen from the side (kit/link.js, JUBILEE). Each segment is its own object placed at its pin and turned to its heading.
import { buildJubilee } from '../../kit/jubilee.js';
import { BAND, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

// Estimates of this file (not in band.js or dims.js):
const END = {
  in: 15.5,          // the end link runs in to this y, inside the case
  floor: 0.14,       // its underside sits this far above the lugs' undersides
  knuckleR: 1.0,     // steel under the first pin: keeps the end link's hang small
  coreIn: 0.3,       // the end link's core is this far inside the rows' underside
};
const SCREW_LINKS = 4;   // links by the clasp that come out: each shows a slotted screw head on the 9 o'clock side

/** G: the metal of the three centre rows. */
export function buildBracelet({ M, G, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  M = M || {};
  G = G || M;
  const out = buildJubilee({
    band: BAND, rowsAt, rowsOf, bandWidth, loop: L, dims: { underLugTop, lugUnder, lugSlope }, end: END, screwLinks: SCREW_LINKS,
    // the wrist side of a polished centre piece is satin, as the outer rows' is; the joint shadow rides with it
    materials: { outerTop: M.brushedAO, outerEdge: M.litAO || M.polishedAO, centreTop: G.litAO || G.polishedAO, centreUnder: G.brushedAO },
  });
  if (report) {
    Object.assign(report.bracelet, out.checks, { warnings: undefined });
    report.warnings.push(...out.checks.warnings.map(w => `bracelet: ${w}`));
  }
  return { group: out.group, loop: L, pose: out.pose, halves: out.halves };
}
