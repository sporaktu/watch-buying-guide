// Every measurement of the Serpenti Tubogas's head, in mm. x to 3 o'clock, y to 12, z out of the dial; z 0 is the case back's flat.
// Pure arithmetic: no three.js. The coiled bracelet's measurements are in band.js.
// [M] the maker says so  [P] a named magazine  [R] read off a maker's picture  [E] estimated. Sources: research/watch3d/serpenti-tubogas.md
import { through } from '../../kit/through.js';

const { cos, sin, hypot, abs, max, min, PI } = Math;

// The drop shapes as r(f) round C, f from 12 o'clock: a sum of cosines, so both sides are alike, chosen so that
// the curve bends evenly (an uneven one shows at once in the polished bezel).  [R] the two-tone's front picture
const C = [0, 1.5];
const RIM = [15.187, -0.984, 2.538, 0.691, -0.101, 0.253, -0.038, -0.003, 0.007, -0.007];      // the bezel's outer edge, 35.2 x 26.1
const OPENING = [12.025, -0.659, 2.522, 0.598, 0.076, 0.33, -0.046, 0.043, 0.012, -0.015, 0.009, -0.006];      // its inner edge, on the crystal
const radius = (list, f) => list.reduce((s, a, k) => s + a * cos(k * f), 0);

export const D = {
  length: 35,                 // the bezel from end to end  [M] "35 mm"
  C, RIM, OPENING,
  // heights
  backZ: 0,                   // the back plate's flat outside
  dialZ: 7.2,                 // [R] 3.6 below the bezel's inner edge at 9 o'clock, 1.4 at 12: the three-quarter picture
  bandH: 1.1,                 // the bezel's upright band  [R] side
  bodyInset: 0.12,            // the body under the bezel stands back by this at the 12 end
  // the neck, where the case becomes the bracelet
  neckY: -20,
  // crown  [R] side and front
  crown: { y: -0.2, z: 4.35, r: 2.5, x0: 13.0, x1: 15.1, tip: 16.6, stoneR: 1.75, prongs: 4 },
  dialInset: 0.55,            // how far the wall inside the bezel leans in, down to the dial  [R] front
  roll: 0.4,                  // the bezel's crest over its inner lip  [R] side, at 12 and 6
  crystal: { edge: 0.06, thick: 1.1 },   // its edge under the bezel's lip; its thickness [E]
  hands: { z: 8.15, hour: 5.15, minute: 7.75, boss: 1.1 },      // the boss's middle; lengths  [R] front
  time: [10, 9],              // on the maker's pictures
};

// Heights along the length, off the side picture. Its camera stands about 500 mm off, so what is nearer than the middle was brought back by that.
/** The bezel's foot on the case. */
export const footZ = through([[-16.3, 8.2], [-13, 8.22], [-10, 8.39], [-5, 8.6], [-1, 8.64], [5, 8.29], [10, 7.5], [15, 6.46], [19, 6.0]]);
// The crystal's top on the middle line, and how fast it falls away to the sides: it is domed both ways, and the bezel's face runs on from it.
const crest = through([[-13.4, 11.0], [-10, 12.3], [-5, 13.2], [-2, 13.4], [1.5, 13.3], [5, 12.95], [10, 11.9], [13, 10.75], [15, 9.8], [16.5, 9.0]]);
const fall = through([[-13.4, 0.04], [-10, 0.036], [-7, 0.0325], [-4, 0.031], [0, 0.0325], [5, 0.038], [10, 0.049], [13, 0.065], [16.5, 0.07]]);
export const underZ = through([[-20, 0.95], [-16, 1.1], [-10, 1.6], [0, 1.95], [10, 1.9], [19, 1.75]]);
/** The top of the neck on its middle line, from under the bezel to where the bracelet starts. */
export const neckTopZ = through([[-20, 6.62], [-19, 6.75], [-18, 7.0], [-17, 7.4], [-16.2, 7.9], [-15, 8.3], [-13, 8.4]]);

/** A point of a drop outline, f radians from 12 o'clock clockwise (towards 3), moved inwards by d along its normal: [x, y]. */
export function dropAt(list, f, d = 0) {
  const r = radius(list, f), p = [C[0] + r * sin(f), C[1] + r * cos(f)]; if (!d) return p;
  const e = 1e-3, a = radius(list, f - e), b = radius(list, f + e), tx = b * sin(f + e) - a * sin(f - e), ty = b * cos(f + e) - a * cos(f - e), l = hypot(tx, ty);
  return [p[0] + ty / l * d, p[1] - tx / l * d];
}
/** Half the width of a drop outline at y (0 beyond its ends). */
export function halfWidth(list, y, d = 0) {
  if (y >= dropAt(list, 0, d)[1] || y <= dropAt(list, PI, d)[1]) return 0;
  let a = 0, b = PI; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (dropAt(list, m, d)[1] > y) a = m; else b = m; }
  return dropAt(list, (a + b) / 2, d)[0];
}
/** Which way round C a point lies and how far out, as a share of the outline there: 0 at the middle, 1 on it. */
export const shareOf = (list, x, y) => { const f = Math.atan2(x - C[0], y - C[1]); return hypot(x - C[0], y - C[1]) / radius(list, f); };

// Half the case's width where it stands out beside the bezel and runs into the neck.  [R] front
const flank = through([[-20, 8.45], [-19, 8.5], [-18, 8.8], [-17, 9.35], [-16.2, 9.85], [-14.4, 10.85], [-13, 11.55], [-11.7, 12.1], [-9.4, 12.9], [-7.5, 13.25], [-5, 13.4], [-2, 13.3], [1, 12.95], [4, 12.25]]);
/** The case's outline as rows from the 12 end to the neck: [half width, y], close together at the blunt end. */
export function bodyRows(n = 90) {
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const f = 1.42 * i / n, [x, y] = dropAt(RIM, f, D.bodyInset);          // beside the bezel's widest place it has come out from under it
    if (y < 4) break;
    const t = min(1, max(0, (8 - y) / 4)), s = t * t * (3 - 2 * t); rows.push([max(0, x) * (1 - s) + flank(max(y, -20)) * s, y]);
  }
  const from = rows[rows.length - 1][1]; for (let i = 1, m = 60; i <= m; i++) { const y = from + (D.neckY - from) * i / m; rows.push([flank(y), y]); }
  return rows;
}
/** Half the case's width at y. */
export const bodyHalf = (y) => (y >= 8 ? halfWidth(RIM, y, D.bodyInset) : y <= 4 ? flank(y) : (() => { const t = (8 - y) / 4, s = t * t * (3 - 2 * t); return halfWidth(RIM, y, D.bodyInset) * (1 - s) + flank(y) * s; })());

/** The crystal's outer face over (x, y).  [R] side */
export const crystalZ = (x, y) => crest(y) - fall(y) * x * x;
/** The bezel's inner lip, f radians from 12 o'clock: the crystal's edge lies just under it. */
export const lipZ = (f) => crystalZ(...dropAt(OPENING, f)) + D.crystal.edge;

/** What does not add up. Empty when all is well; index.js puts it in the report, and the page shows it as a warning. */
export function checkDims() {
  const bad = [], say = (ok, line) => { if (!ok) bad.push(line); };
  const top = dropAt(RIM, 0)[1], end = dropAt(RIM, PI)[1];
  say(abs(top - end - D.length) < 0.4, `the bezel is ${(top - end).toFixed(2)} long, not ${D.length}`);
  for (let i = 0; i <= 36; i++) {
    const f = PI * i / 36, o = dropAt(RIM, f), q = dropAt(OPENING, f), w = hypot(o[0] - q[0], o[1] - q[1]);
    say(w > 2 && w < 3.9, `the bezel is ${w.toFixed(2)} wide at ${i * 5} degrees`);
    say(lipZ(f) + D.roll > footZ(o[1]) + D.bandH + 0.7, `the bezel does not rise at ${i * 5} degrees`);
    const d = dropAt(OPENING, f, D.dialInset); say(lipZ(f) - D.dialZ > 1.0, `no wall above the dial at ${i * 5} degrees`);
    say(crystalZ(d[0], d[1]) - D.crystal.thick > D.dialZ + 0.05, `the crystal meets the dial at ${i * 5} degrees`);
  }
  say(crystalZ(0, 0) - D.crystal.thick > D.hands.z + 1, 'no room for the hands under the crystal');
  say(footZ(D.crown.y) - 1.2 > D.crown.z + D.crown.r - 0.9, 'the crown runs into the bezel');
  say(D.crown.z - D.crown.r > underZ(D.crown.y) - 0.3, 'the crown hangs below the case');
  say(D.crown.x0 < bodyHalf(D.crown.y) + 0.1, 'the crown stands off the case');
  say(abs(bodyHalf(D.neckY) - 8.45) < 0.1, 'the neck has changed');
  for (const [w, y] of bodyRows()) if (y > 9) say(w <= halfWidth(RIM, y) + 0.001, `the case shows beside the bezel at y ${y.toFixed(1)}`);
  return bad;
}
