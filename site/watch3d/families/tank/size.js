// A width of the Tank, as the part files of this folder take it: the measures of each line sold in that width (the Tank Must, the Louis
// Cartier ...), the bands that go with them, and the parts made from them. A part file's default export is a function of the size;
// size.part() calls it once for each size. No three.js here: node loads this.
//
// Axes: the dial faces +Z, 12 o'clock is +Y, the crown +X. z = 0 is the flat underside of the two brancards, the long bars that run
// down both sides of the case and hold the band between their ends.
import { solveBracelet, solveStrap } from './band.js';

/** lines: { must: { D, over, bracelet, strap }, ... }; over: what the maker publishes, { across, long, thick }. */
export function sizeOf(lines) {
  const solved = new Map(), once = (key, f) => { if (!solved.has(key)) solved.set(key, f()); return solved.get(key); };
  const line = (m) => { const l = lines[m.line]; if (!l) throw new Error(`no measures for the line ${m.line}`); return l; };
  const size = {
    lines,
    /** The measures of a version. */
    of: (m) => line(m).D,
    /** The bracelet's chain, the strap's path of a version. */
    bracelet: (m) => once(`${m.line} bracelet`, () => solveBracelet(line(m).D, line(m).bracelet)),
    strap: (m) => once(`${m.line} strap`, () => solveStrap(line(m).D, line(m).strap)),
    /** Failures of every line, empty when all hold. */
    checkDims() {
      const bad = [];
      for (const [name, l] of Object.entries(lines)) {
        const m = { line: name };
        bad.push(...(l.check || checkClassic)(l.D, l.over).map((t) => `${name}: ${t}`));
        if (l.bracelet) bad.push(...size.bracelet(m).failures.map((t) => `${name} bracelet: ${t}`));
        if (l.strap) bad.push(...size.strap(m).failures.map((t) => `${name} strap: ${t}`));
      }
      return bad;
    },
    part: (make) => once(make, () => make(size)),
  };
  return size;
}

/** The checks of a case with two straight brancards (Must and Louis Cartier). */
export function checkClassic(d, over) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(3)}, not ${b}`);
  const up = (list, what) => { for (let i = 1; i < list.length; i++) need(list[i] > list[i - 1], `${what}: ${list[i]} comes after ${list[i - 1]}`); };
  near(2 * d.outerX, over.across, 0.011, 'the width'); near(2 * d.endY, over.long, 0.011, 'the length'); near(d.glassTop - d.backZ, over.thick, 0.011, 'the thickness');
  up([d.trackInX, d.trackOutX, d.numX, d.openX, d.bezelX, d.innerX + 0.001, d.outerX - 1, d.outerX, d.crownX0, d.crownX1, d.crownX2, d.crownX3], 'across');
  up([d.trackInY, d.trackOutY, d.numY, d.openY, d.bezelY, d.bodyY, d.barY, d.endY], 'along');
  up([d.backZ, d.backEdgeZ, 0, d.dialTop - d.dialT, d.dialTop, d.hourZ, d.minuteZ, d.pinTop, d.glassTop - d.glassT, d.bezelTop, d.glassTop], 'heights');
  need(d.minuteZ - d.hourZ - d.handT >= 0.1, 'the minute hand touches the hour hand'); need(d.hourZ - d.dialTop >= 0.2, 'the hour hand touches the dial');
  need(d.glassTop - d.glassT - d.pinTop >= 0.2, 'the hands touch the crystal');
  need(d.minuteL < d.openX, 'the minute hand reaches the edge of the dial at 3'); need(d.hourL < d.minuteL, 'the hour hand is the longer one');
  need(d.barY - d.barR > d.bodyY && d.barY + d.barR < d.endY && d.barZ - d.barR > 0 && d.barZ + d.barR < d.shoulderZ, 'the band\'s bar is not between the ends of the brancards');
  need(d.backX < d.outerX - 0.5 && d.backY < d.endY - 1, 'the back plate is wider than the case');
  need(d.sideScrewY + d.sideScrewR < d.endY - d.cornerR, 'the screws in the flanks run into the rounded ends');
  return bad;
}
