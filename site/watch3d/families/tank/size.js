// A width of the Tank, as the part files of this folder take it: the measures of each line sold in that width (the Tank Must, the Louis
// Cartier ...), the bands that go with them, and the parts made from them. A part file's default export is a function of the size;
// size.part() calls it once for each size. No three.js here: node loads this.
//
// Axes: the dial faces +Z, 12 o'clock is +Y, the crown +X. z = 0 is the flat underside of the two brancards, the long bars that run
// down both sides of the case and hold the band between their ends.
import { solveBracelet, solveStrap } from './band.js';
import { solveNested } from './band-nested.js';
import { solveFolding } from './band-fold.js';

/** lines: { must: { D, over, bracelet, strap, buckle: 'folding' where the strap has no pin buckle, check }, ... }; over: what the maker publishes, { across, long, thick }. */
export function sizeOf(lines) {
  const solved = new Map(), once = (key, f) => { if (!solved.has(key)) solved.set(key, f()); return solved.get(key); };
  const line = (m) => { const l = lines[m.line]; if (!l) throw new Error(`no measures for the line ${m.line}`); return l; };
  const size = {
    lines,
    /** The measures of a version. */
    of: (m) => line(m).D,
    /** The bracelet's chain, the strap's path of a version. */
    bracelet: (m) => once(`${m.line} bracelet`, () => (line(m).bracelet.pitch ? solveNested : solveBracelet)(line(m).D, line(m).bracelet)),
    strap: (m) => once(`${m.line} strap ${m.buckle || ''}`, () => (m.buckle === 'folding' ? solveFolding : solveStrap)(line(m).D, line(m).strap)),
    /** The head's outline for the flat dial (watch3d/flat.js, about.flat.outline): the case with its crown, a hair over. */
    outline(m) {
      const { outerX, endY, crownX3 } = line(m).D, o = 0.1, y = endY + o, l = -outerX - o, r = crownX3 + o;
      return [[l, -y], [r, -y], [r, y], [l, y]];
    },
    /** Failures of every line, empty when all hold. */
    checkDims() {
      const bad = [];
      for (const [name, l] of Object.entries(lines)) {
        const m = { line: name, buckle: l.buckle };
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
  up([d.backZ, d.backEdgeZ, 0, d.dialTop - d.dialT, d.dialTop, d.hourZ, d.minuteZ, ...(d.secondsZ ? [d.secondsZ] : []), d.pinTop, d.glassTop - d.glassT, d.bezelTop, d.glassTop], 'heights');
  need(d.minuteZ - d.hourZ - d.handT >= 0.1, 'the minute hand touches the hour hand'); need(d.hourZ - d.dialTop >= 0.2, 'the hour hand touches the dial');
  need(d.glassTop - d.glassT - d.pinTop >= 0.2, 'the hands touch the crystal');
  need(d.minuteL < d.openX, 'the minute hand reaches the edge of the dial at 3'); need(d.hourL < d.minuteL, 'the hour hand is the longer one');
  need(d.barY - d.barR > d.bodyY && d.barY + d.barR < d.endY && d.barZ - d.barR > 0 && d.barZ + d.barR < d.shoulderZ, 'the band\'s bar is not between the ends of the brancards');
  need(d.backX < d.outerX - 0.5 && d.backY < d.endY - 1, 'the back plate is wider than the case');
  need(d.sideScrewY + d.sideScrewR < d.endY - d.cornerR, 'the screws in the flanks run into the rounded ends');
  return bad;
}

/** A height by a table [[y, z], ...] of one half of a curved case, the other half its mirror image; a smooth line through the points. */
export function curve(table) {
  const n = table.length, x = table.map((p) => p[0]), v = table.map((p) => p[1]), d = x.slice(1).map((b, i) => (v[i + 1] - v[i]) / (b - x[i]));
  // slopes that never overshoot (Fritsch and Carlson); level in the middle of the case
  const m = v.map((_, i) => (i === 0 ? 0 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
  return (y) => {
    const a = Math.abs(y); if (a >= x[n - 1]) return v[n - 1] + m[n - 1] * (a - x[n - 1]);
    let i = 0; while (a > x[i + 1]) i++; const h = x[i + 1] - x[i], t = (a - x[i]) / h, u = 1 - t;
    return v[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + v[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

/** The checks of the Tank Française: a case curved from 12 to 6, its flanks a panel in a sloping frame. */
export function checkFrancaise(d, over) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(3)}, not ${b}`);
  const up = (list, what) => { for (let i = 1; i < list.length; i++) need(list[i] > list[i - 1], `${what}: ${list[i]} comes after ${list[i - 1]}`); };
  near(2 * d.outerX, over.across, 0.011, 'the width'); near(2 * d.endY, over.long, 0.011, 'the length'); near(d.glassTop - d.backZ, over.thick, 0.011, 'the thickness');
  const front = curve(d.front), top = curve(d.panelTop), bottom = curve(d.panelBottom), glass = curve(d.glass);
  for (let y = 0; y <= d.panelY - 1; y += 0.5) { need(front(y) - top(y) > 0.5, `the front slope is gone at y ${y}`); need(top(y) - bottom(y) > 1.5, `the flank panel is gone at y ${y}`); }
  for (let y = 0; y <= d.openY; y += 0.5) need(glass(y) - front(y) > 0.1 && glass(y) - front(y) < 0.5, `the crystal stands ${(glass(y) - front(y)).toFixed(2)} over the case at y ${y}`);
  up([d.trackX, d.numInX, d.numX, d.openX, d.bezelX, d.innerX + 0.001, d.outerX - 1, d.outerX], 'across'); up([d.trackY, d.numInY, d.numY, d.openY, d.bezelY, d.bodyY, d.endOut, d.endIn, d.endY], 'along');
  up([d.backZ, 0, d.dialTop - d.dialT, d.dialTop, d.hourZ, d.minuteZ, d.pinTop, d.glassTop - d.glassT, d.glassTop], 'heights');
  need(d.minuteZ - d.hourZ - d.handT >= 0.1, 'the minute hand touches the hour hand'); need(d.hourZ - d.dialTop - d.numT >= 0.05, 'the hour hand touches the numerals');
  const tip = d.secondsL || d.minuteL, high = d.secondsL ? d.secondsZ : d.minuteZ;
  for (const [l, z] of [[d.minuteL, d.minuteZ], [tip, high], [0, d.pinTop]]) need(glass(l) - d.glassT - z - (l ? d.handT / 2 : 0) >= 0.15, `the hands touch the crystal ${l} from the middle`);
  need(d.minuteL < d.openX, 'the minute hand reaches the edge of the dial at 3'); need(d.hourL < d.minuteL, 'the hour hand is the longer one');
  return bad;
}

/** The checks of the Tank Américaine: a long case, a crystal and a dial all curved from 12 to 6. */
export function checkAmericaine(d, over) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(3)}, not ${b}`);
  const up = (list, what) => { for (let i = 1; i < list.length; i++) need(list[i] > list[i - 1], `${what}: ${list[i]} comes after ${list[i - 1]}`); };
  near(2 * d.outerX, over.across, 0.011, 'the width'); near(2 * d.endY, over.long, 0.011, 'the length'); near(d.glassTop - d.backZ, over.thick, 0.011, 'the thickness');
  const front = curve(d.front), ridge = curve(d.ridge), rearTop = curve(d.rearTop), rear = curve(d.rear), glass = curve(d.glass), dial = (y) => glass(y) - d.dialUnder;
  near(glass(0), d.glassTop, 0.001, 'the crystal at the middle'); near(dial(0), d.dialTop, 0.001, 'the dial at the middle');
  for (let y = 0; y <= d.endY; y += 0.5) { need(front(y) - ridge(y) > 0.2, `the front edge is gone at y ${y}`); need(ridge(y) - rearTop(y) > 0.5, `the flank is gone at y ${y}`); need(rearTop(y) - rear(y) > 0.1, `the rear bevel is gone at y ${y}`); }
  for (let y = 0; y <= d.openY; y += 0.5) need(Math.abs(glass(y) - front(y)) < 0.35, `the crystal stands ${(glass(y) - front(y)).toFixed(2)} over the case at y ${y}`);
  up([d.trackInX, d.trackX, d.numX, d.openX, d.bezelX, d.innerX + 0.001, d.outerX - 1, d.outerX], 'across'); up([d.trackInY, d.trackY, d.numY, d.openY, d.bezelY, d.bodyY, d.barY, d.endY], 'along');
  up([d.backZ, 0, dial(0) - d.dialT, dial(0), d.hourZ, d.minuteZ, d.pinTop, d.glassTop - d.glassT, d.glassTop], 'heights');
  need(d.minuteZ - d.hourZ - d.handT >= 0.1, 'the minute hand touches the hour hand'); need(d.hourZ - dial(0) >= 0.25, 'the hour hand touches the dial');
  for (const [l, z] of [[d.minuteL, d.minuteZ + d.handT / 2], [0, d.pinTop]]) need(glass(l) - d.glassT - z >= 0.15, `the hands touch the crystal ${l} from the middle`);
  need(d.minuteL < d.openX || d.minuteZ > dial(0) + 0.2, 'the minute hand reaches the edge of the dial at 3'); need(d.hourL < d.minuteL, 'the hour hand is the longer one');
  return bad;
}
