// A size of the Land-Dweller, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the shape of the
// case that follows from them, and the parts made from them. What differs between the 40 and the 36 is in D or in a table of the size's own,
// which own() looks up; a part file's default export is a function of the size, and part() calls it once for each.
//
// The case is one piece. Its top is flat under the bezel, breaks along a straight line at |y| = breakY and runs on, straight, down to the case's
// end, where the bracelet's outer links take the slope over. A chamfer follows the whole outer edge, over the break and into the links' own.
import { through } from '../datejust/president.js';

const DEG = Math.PI / 180;

export function sizeOf({ D, over, ...tables }) {
  /** A measured figure or table of a part file: the size's own where its watch gives one, else the first size's, which stands in the part file. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return value && typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }
  const slope = Math.tan(D.endSlope * DEG);
  const along = (table) => { const run = through(table, 8); return (v) => { const a = Math.min(run.at(-1)[0], Math.abs(v)); let i = 1; while (i < run.length - 1 && run[i][0] < a) i++; const [p, q] = [run[i - 1], run[i]]; return p[1] + (q[1] - p[1]) * (a - p[0]) / Math.max(1e-9, q[0] - p[0]); }; };
  /** Outer face of the case seen from above, a positive x at y. */
  const flankX = along(D.plan);
  /** Height of the satin top at y. */
  const topZ = (y) => D.caseTop - slope * Math.max(0, Math.abs(y) - D.breakY);
  /** Where the satin top ends and the chamfer begins, and how far below the top the chamfer meets the flank. */
  const satinX = (y) => flankX(y) - D.chamferWide(Math.abs(y));
  const chamferZ = (y) => topZ(y) - D.chamferDeep;
  /** The flank's lower edge at y. */
  const underZ = along(D.under);

  function checkDims() {
    const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs(D.glassTop - D.backZ - over.thick) < 0.02, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(2 * flankX(0) - over.across) < 0.05, `the case is ${(2 * flankX(0)).toFixed(2)} across, not ${over.across}`);
    for (let y = 0; y <= D.breakY; y += 0.25) if (Math.hypot(flankX(y), y) < D.bezelR + 0.05) { bad.push(`the bezel stands over the case's edge at y ${y}`); break; }
    need(D.bezelZ0 >= D.caseTop + 0.03, 'the bezel lies in the case\'s top');
    need(D.bezelTipR < D.bezelCrestR && D.bezelCrestR < D.bezelEdgeR && D.bezelEdgeR < D.bezelR, 'the bezel radii are out of order');
    need(D.bezelZ0 < D.bezelRimZ && D.bezelRimZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
    need(D.glassR < D.bezelTipR && D.glassFlatR < D.glassR, 'the crystal is wider than the bezel\'s opening');
    need(D.dialZ < D.glassUnder - 1.2 && D.glassUnder < D.glassTop, 'dial and crystal are out of order');
    const z = [D.markerTop, D.hourZ, D.minuteZ, D.secondsZ, D.capZ, D.glassUnder];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.18, `level ${i} of the hands is ${(z[i] - z[i - 1]).toFixed(2)} over the one below`);
    need(D.backZ < D.backGlassZ && D.backGlassZ < D.moveZ0 && D.moveZ0 < D.moveZ1 && D.moveZ1 < D.dialZ, 'back, movement and dial are out of order');
    need(D.backGlassR < D.backToothR0 && D.backToothR0 < D.backToothR1 && D.backToothR1 < D.backR1 && D.backR1 < D.backR, 'the case back radii are out of order');
    for (let y = 0; y < D.backR; y += 0.5) if (Math.sqrt(D.backR ** 2 - y * y) > flankX(y) - 0.3) { bad.push(`the back is wider than the case at y ${y}`); break; }
    need(D.crownX0 >= flankX(0) + 0.05 && D.crownZ + D.crownR < D.bezelZ0 + 1.2, 'the crown does not clear the case');
    need(D.innerHalf.case + 0.02 < D.notchX, 'the inner rows do not fit in the case\'s notch');
    need(Math.abs(D.bandHalf.case - flankX(D.endY)) < 0.25, `band and case differ by ${(D.bandHalf.case - flankX(D.endY)).toFixed(2)} mm where they meet`);
    return bad;
  }

  /** The bezel's own edge as an outline, for the flat dial. */
  const round = () => Array.from({ length: 180 }, (_, i) => [(D.bezelR - 0.03) * Math.cos(i * Math.PI / 90), (D.bezelR - 0.03) * Math.sin(i * Math.PI / 90)]);

  const made = new Map();
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, flankX, satinX, topZ, chamferZ, underZ, checkDims, round, part };
  return size;
}
