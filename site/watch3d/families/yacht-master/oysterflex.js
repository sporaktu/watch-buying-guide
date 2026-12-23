// The Oysterflex as the Yacht-Master wears it: the kit's strap (kit/oysterflex.js) with this size's figures. It runs from the case's
// round wall between the lugs to the same two screws of the clasp as the bracelet, so the clasp hangs at the same place on both.
import { solveOysterflex, checkOysterflex, buildOysterflex } from '../../kit/oysterflex.js';
import { drawCoronet } from './coronet.js';
import band from './band.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { D, lugTop } = size, { BAND, rowsAt, solveBand } = size.part(band);
  const END_Y = size.own('oysterflex', 'END_Y', 18.35);        // [R] Rolex's front of 126655-0002: the end face beside the bezel
  const WIDTH = size.own('oysterflex', 'WIDTH', 16.8);         // [R] there it narrows by 0.07 in each mm: this at the clasp
  const LETTER = size.own('oysterflex', 'LETTER', 'E');        // [R] the length: a half of about 55 mm from bar to screw
  const CODE = size.own('oysterflex', 'CODE', '350501');       // [R] moulded in the 40's
  const MORE = size.own('oysterflex', 'MORE', {});             // what else of the kit's figures is different in a size

  /** The strap of this size, solved and checked. */
  function solveStrap() {
    const { L } = solveBand(), row = rowsAt(BAND.widthClasp)[1];
    const S = solveOysterflex({ gap: D.lugGap, endY: END_Y, topZ: lugTop(END_Y), wall: 19.45 - 20 + D.gripR, pin: L.pins[BAND.segments], endWidth: WIDTH, row: row.x1 - row.x0, ...MORE });
    return { S, ...checkOysterflex(S, { lugTop, backR: D.backR, bezel: { r: D.gripR, z: D.bezelZ0 } }) };
  }

  function buildStrap({ F, report }) {
    const { S, failures, summary } = solveStrap(), made = buildOysterflex({ S, bar: F.case.satin, coronet: drawCoronet, size: LETTER, code: CODE });
    if (report) { report.strap = { ...summary, triangles: made.triangles }; for (const f of failures) report.warnings.push(`strap: ${f}`); }
    return { group: made.group };
  }

  return { solveStrap, buildStrap };
};
