// The measurements of the Santos-Dumont large (read off ref. WSSA0085 and, for the heights, WSSA0046), mm, and the curves every part is
// cut to. Sources: research/watch3d/cartier-santos-dumont.md. [M] maker, [R] read off a maker's picture, [E] estimate. No three.js: node loads this.
//
// Axes: mm, the dial faces +Z, 12 is +Y, 3 is +X; z = 0 is the edge of the back plate. The watch is bent about the 3-9 line, so a height is a
// function of y alone; the bezel falls away outward from the opening as well (bezelDrop).
//   outline     the body in the quarter x > 0, y > 0, from the 3-9 line to the inside corner of the lug's tip (mirror it four ways)
//   bezelLine   the bezel's foot in the same quarter, from the 3-9 line to the 12-6 line
//   satinTop(y), flankTop(y), flankLow(y), under(y)   the brushed top along its bevel; the brushed flank's two edges; the underside
//   bezelZ(x, y)   the bezel's face: rim(y) at the opening less the fall across it
//   backZ(x, y)    the back plate: its edge at z 0, four slopes, the square panel
import { through, curve, roundRect } from '../../families/santos/size.js';
export { through, curve, roundRect };

export const D = {
  // --- case (case.js) ---
  // [R] front picture, scaled to 31.4 across [M]; the lug ends put at 43.5 [M], they hang lower and look nearer
  out: [[15.7, 0], [15.7, 9], [15.66, 11], [15.44, 12], [14.95, 13], [14.2, 14], [13.45, 15], [12.92, 16], [12.36, 17.04], [11.88, 18.06], [11.39, 19.07], [10.92, 20.08], [10.5, 21.05], [10.25, 21.45], [9.85, 21.68], [9.4, 21.75], [8.97, 21.75]],
  bezel: [[14.4, 0], [14.4, 8.5], [14.3, 9.75], [14.1, 10.77], [13.7, 11.79], [13, 12.78], [11.97, 13.67], [10.98, 14.17], [9.95, 14.37], [8.9, 14.43], [0, 14.43]],   // [R]
  bevelW: 0.32,         // [R] the narrow polished bevel along the top edge, seen from above
  lowW: 0.45,           // [E] the polished lower edge, seen from below
  // [R] heights by |y| off the side picture of WSSA0046, whose two ends agree within 0.1; the crown's axis there is z 2.2 here
  satinTopZ: [[0, 5.12], [4, 5.02], [8, 4.78], [10, 4.6], [12, 4.35], [14, 4.05], [16, 3.6], [17, 3.24], [18, 2.84], [19, 2.32], [20, 1.78], [21, 1.1], [21.75, 0.55]],
  flankTopZ: [[0, 4.65], [4, 4.53], [8, 4.25], [10, 4.06], [12, 3.85], [14, 3.5], [16, 2.95], [18, 2.2], [19, 1.75], [20, 1.25], [21, 0.6], [21.75, 0.1]],
  flankLowZ: [[0, 1.02], [10, 1], [12, 0.92], [14, 0.8], [15, 0.7], [16, 0.52], [17, 0.3], [18, 0.05], [19, -0.25], [20, -0.62], [21, -1], [21.75, -1.2]],
  underZ: [[0, 0.52], [8, 0.52], [11, 0.5], [12, 0.44], [14, 0.25], [15, 0.1], [16, -0.1], [17, -0.3], [18, -0.52], [19, -0.8], [20, -1.15], [21, -1.5], [21.75, -1.6]],
  lugX: 8.97, slotY: 16.05,   // [R] inside of the lugs, and the straight end of the body between them
  // --- crown (crown.js) ---
  crownZ: 2.2,          // the zero of the heights above
  crownX0: 15.55, crownBeadX: 16.75, crownX1: 17.98, crownStoneX: 19.85,   // [R] foot, ring of beads, end of the metal, tip of the stone
  crownR0: 2.05, crownBeadR: 2.32, beadR: 0.32, beads: 16, crownR1: 1.65, crownStoneR: 1.5,   // [R] beads: centers on crownBeadR; 22.5 degrees apart
  // --- bezel and crystal (bezel.js) ---
  rimZ: [[0, 6.67], [4, 6.6], [8, 6.42], [10, 6.26], [12.2, 6.02], [14.43, 5.72]],   // [R] the edge of the opening, by |y|
  fall: [[0, 0], [0.07, 0.01], [0.14, 0.05], [0.75, 0.87], [0.86, 1.07], [0.95, 1.25], [1, 1.45]],   // [R] how far the face lies below that, from the opening (0) to the bezel's foot line (1); then a wall down to the case
  openX: 12.28, openY: 12.16, openR: 2.4,   // [R]
  screwA: [7.75, 13.35], screwB: [13.43, 7.65], screwR: 0.72,   // [R] eight slotted screws: these two and their mirror images
  glassTop: 6.68, glassT: 1,   // [E] a hair proud of the rim; 7.3 thick in all [M]
  // --- dial and hands (dial.js, hands.js) ---
  dialZ: 4, dialX: 11.6, dialY: 11.78, dialR: 1.5,   // [E] height; [R] size
  trackX: 11.39, trackY: 11.57, trackW: 0.61, trackLine: 0.1, trackR: 1.25,   // [R] outer edges of the minute track, its width between the outer edges of its two lines, a line's width, outer corner
  borderX: 10.25, borderY: 10.42,   // [R] the fine step inside the track
  squareX: 5.8, squareY: 5.94,      // [R] the fine step round the middle
  markerH: 0.1,         // [E] the raised numerals
  hourZ: 4.24, minuteZ: 4.5, handT: 0.13, capZ: 4.95,   // [E]
  hourLen: 6.95, minuteLen: 10.69,   // [R]
  // --- back (back.js) ---
  plateX: 14.9, plateY: 14.75, plateR: 4.6,          // [R]
  panelX: 10.65, panelY: 10.45, panelZ: -0.62,       // [R] the square panel; the plate slopes up to its edge from there
  backScrew: [12.4, 12.2], backScrewR: 0.73,         // [R] four screws
  // --- strap (strap.js) ---
  strapW: 17.7,         // [R] at the lugs
};
export const over = { across: 31.4, lugToLug: 43.5, thick: 7.3 };   // [M]

const even = (table) => { const f = through(table); return (y) => f(Math.abs(y)); };
export const satinTop = even(D.satinTopZ), flankTop = even(D.flankTopZ), flankLow = even(D.flankLowZ), under = even(D.underZ), rim = even(D.rimZ);
export const outline = curve(D.out), bezelLine = curve(D.bezel), fall = through(D.fall);

/** Distance along the ray from the opening to the bezel's foot: 0 at the opening, 1 at the foot, for a point between the two. */
const OPEN = roundRect(D.openX, D.openY, D.openR, 16, 8), FOOT = (() => {
  const q = bezelLine, out = [...q];
  for (const p of [...q].reverse()) out.push([-p[0], p[1]]);
  for (const p of q) out.push([-p[0], -p[1]]);
  for (const p of [...q].reverse()) out.push([p[0], -p[1]]);
  return out;
})();
const near = (loop, x, y) => {
  let best = 1e9;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i], [bx, by] = loop[(i + 1) % loop.length], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
};
export const across = (x, y) => { const a = near(OPEN, x, y), b = near(FOOT, x, y); return a / Math.max(1e-6, a + b); };
export const bezelZ = (x, y) => rim(y) - fall(across(x, y));
/** The back plate's surface (negative is out of the back): flat to the panel's edge, then straight up to z 0 at the plate's edge. */
export const backZ = (x, y) => D.panelZ * (1 - Math.min(1, Math.max(0, Math.max((Math.abs(x) - D.panelX) / (D.plateX - D.panelX), (Math.abs(y) - D.panelY) / (D.plateY - D.panelY)))));

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, f = (v) => v.toFixed(2), end = D.out[D.out.length - 1];
  need(Math.abs(2 * D.out[0][0] - over.across) < 0.05, `the case is ${f(2 * D.out[0][0])} wide, not ${over.across}`);
  need(Math.abs(2 * end[1] - over.lugToLug) < 0.05, `lug to lug is ${f(2 * end[1])}, not ${over.lugToLug}`);
  need(Math.abs(D.glassTop - D.panelZ - over.thick) < 0.05, `thickness is ${f(D.glassTop - D.panelZ)}, not ${over.thick}`);
  for (let y = 0; y <= end[1]; y += 0.25) {
    if (satinTop(y) - flankTop(y) < 0.3) { bad.push(`the bevel is flat at y ${f(y)}`); break; }
    if (flankTop(y) - flankLow(y) < 1) { bad.push(`the flank is under 1 mm high at y ${f(y)}`); break; }
    if (flankLow(y) - under(y) < 0.2) { bad.push(`the lower edge is upside down at y ${f(y)}`); break; }
  }
  for (const [x, y] of bezelLine) if (bezelZ(x, y) < satinTop(y) + 0.02) { bad.push(`the bezel's foot lies in the case top at ${f(x)}, ${f(y)} by ${f(satinTop(y) - bezelZ(x, y))}`); break; }
  for (const [x, y] of bezelLine) { const n = outline.reduce((s, q) => Math.min(s, Math.hypot(q[0] - x, q[1] - y)), 99); if (n < D.bevelW + 0.3 && y < 14) { bad.push(`the bezel comes within ${f(n)} of the outline at y ${f(y)}`); break; } }
  need(D.slotY > D.bezel[D.bezel.length - 1][1] + 0.5, 'the bezel runs out over the strap');
  need(D.dialX < D.openX && D.dialY < D.openY && D.trackX < D.dialX && D.trackY < D.dialY, 'dial, track and opening do not nest');
  need(D.lugX > D.strapW / 2 && D.lugX - D.strapW / 2 < 0.2, 'the strap does not fill the gap between the lugs');
  need(D.crownZ - D.crownBeadR - D.beadR > D.panelZ, 'the crown reaches below the back');
  need(D.plateX < D.out[0][0] - D.lowW && D.panelX < D.backScrew[0] - D.backScrewR, 'the back plate, its screws and its panel overlap');
  const z = [D.dialZ + D.markerH, D.hourZ, D.hourZ + D.handT, D.minuteZ, D.minuteZ + D.handT];
  need(z[1] - z[0] >= 0.1 && z[3] - z[2] >= 0.1, 'two layers of the dial and hands are closer than 0.1 mm');
  need(rim(0) - D.glassT - D.capZ >= 0.2 && rim(D.minuteLen) - D.glassT - z[4] >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.dialY, 'the minute hand is longer than the dial');
  return bad;
}

const TABLES = { strap: { line: {
  // the alligator strap on its pin buckle (families/santos/strapline.js, 'pin'); [R] off the side picture of WSSA0046 at 11.68 px a mm where marked
  kind: 'pin', bar: [17.6, 0.4], heading0: -25 * Math.PI / 180, lugX: 8.97, segments: 66,
  width: 17.7, end: 14.8, top: 1.3, under: 1.15, endTop: 0.9, endUnder: 0.85, taper: 75,   // [R] at the lugs; [E] at the buckle
  at: 77.5, frame0: 9.2, frame1: 13.2, foldR: 1.3, tail: 24,   // [R] the buckle's bar, its front, how far the tail goes past the bar
  loops: [3.8, 11.8], loopW: 6.2, holes: [54.4, 60.4, 66.4, 72.4, 78.4, 84.4], inUse: 4,   // [R] loops from the bar, their width; [E] holes 6 apart
} } };
const made = new Map();
/** What kit/versions.js and the part files take: the measures, the curves above, and part(make) for a part file's default export. */
export const size = {
  D, over, outline, bezelLine, satinTop, flankTop, flankLow, under, rim, fall, across, bezelZ, backZ, checkDims, own: (part, name, value) => TABLES[part]?.[name] ?? value,
  part(make) { if (!made.has(make)) made.set(make, make(size)); return made.get(make); },
};
