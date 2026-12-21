// PLACEHOLDER: the kit's Jubilee as it is, until this part's builder replaces the file.
import { buildJubilee } from '../../kit/jubilee.js';
import { underLugTop, lugUnder, lugSlope } from './dims.js';
import { BAND, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';

export const BRACELET = BAND;
const END = { in: 15.5, floor: 0.14, knuckleR: 1.0, coreIn: 0.3 };

export function buildBracelet({ M = {}, F = {}, report }) {
  const { L, failures, summary } = solveBand();
  report.bracelet = summary;
  report.warnings ||= [];   // the loop check calls this with an empty report
  report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  const J = buildJubilee({
    band: BAND, rowsAt, rowsOf, bandWidth, loop: L, dims: { underLugTop, lugUnder, lugSlope }, end: END, screwLinks: 4,
    materials: { outerTop: M.brushedAO, outerEdge: M.polishedAO, centreTop: F.goldAO, centreUnder: F.goldAO },
  });
  report.warnings.push(...J.checks.warnings.map(w => `bracelet: ${w}`));
  return { group: J.group };
}
