// The Sinn 104 St Sa I W (article 104.012) in millimetres: the sizes more than one file uses, so that the parts meet.
// The dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case (its flank's lower edge is
// a little above). Pure numbers: no three.js here, so the bracelet can be checked in node.
// [M] the maker's or the dealer's figure, [R] read off the maker's square-on pictures (23.6 px/mm in front, 24.2 from the
// side), [E] estimated. research/watch3d/sinn-104.md says where each comes from.
export const DEG = Math.PI / 180;

export const D = {
  caseR: 19.8,             // [R] the round mid-case: white shows between it and the floors of the bezel's teeth
  flankZ: [1.32, 6.03],    // [R] the polished band round the case
  caseTop: 6.33,           // [R]
  lugGap: 20,              // [M]
  lugSpan: 46.5,           // [M] tip to tip
  lugTipIn: 23.25, lugTipOut: 21.55,   // [R] |y| of a lug's tip at its inner and its outer corner: the end is cut at a slant
  lugOut: [[13.07, 21.55], [14.77, 14.2]],   // [R] the lug's outer side in plan, (|x|, |y|): a straight line
  lugLowZ: -1.55,          // [R] the lugs reach this far down, 0.7 below the case back
  backR: 19.38, backZ: -0.87,          // [R] the screwed back
  backGlassR: 12.95,       // [R]
  bezelR: 20.5,            // [M] 41 mm over the teeth
  bezelZ: [6.86, 9.13],    // [R]
  insertR: [16.52, 19.5], insertZ: [9.8, 9.23],   // [R] the black insert, inner and outer edge: it slopes outward
  ringR: [15.1, 16.42], ringZ: 9.92,   // [R] the fixed polished ring that holds the crystal
  crystalR: 15.5, glassEdge: 10.03, glassTop: 11.03, glassUnder: 9.25,   // [M] 11.9 over all; [R] the dome
  dialR: 15.05, dialZ: 6.1,            // [R], [E]
  crownZ: 3.15, crownR: 2.93, crownX: [20.4, 23.3], crownTip: 24.35,     // [R]
  guardX: 20.95, guardY: [2.0, 2.93, 4.71, 5.6],   // [R] crown guards: a flat face between the middle two, slopes to the outer
  mvtR: 12.8, mvtBackZ: 0.75,          // [M] the SW220-1 is 25.6 across; [E] its rotor side
};

/** Heights of the hands above the dial, underside to top: each clears the next and the crystal. */
export const HANDS = {
  hour: { z: [6.72, 6.88], tip: 10.08 },
  minute: { z: [7.12, 7.28], tip: 13.3 },
  second: { z: [7.52, 7.64], tip: 13.25, tail: 4.85 },
};

/** The quick-adjust clasp, mm: lengths along the band, seen from outside. */
export const CLASP = {
  length: 41.8, width: 20.5, inner: 18.1,   // [R]
  wall: 1.2, depth: 5.0, radius: 62,        // [R], [E], [R] curved to the wrist
  button: 9.7, buttonR: 1.25, buttonOut: 1.5,   // [R] the push buttons' middle from the 6 o'clock end
  script: 9.4, scriptW: 11,                 // [R] the engraved Sinn's middle from the same end, and its length across the band
};

/** Height of a lug's top face at (|x|, |y|): one flat facet that falls along the lug and outward. */
export const lugTop = (x, y) => 21.486 - 0.67 * Math.abs(y) - 0.375 * Math.abs(x);

/** What must hold for the parts to meet. Returns a list of failures. */
export function checkDims(d = D, h = HANDS) {
  const bad = [], must = (ok, what) => { if (!ok) bad.push(what); };
  must(Math.abs(d.glassTop - d.backZ - 11.9) < 0.011, `the watch is ${(d.glassTop - d.backZ).toFixed(2)} thick, not 11.9`);
  must(Math.abs(2 * d.bezelR - 41) < 0.011, `the bezel is ${(2 * d.bezelR).toFixed(2)} across, not 41`);
  must(Math.abs(2 * d.lugTipIn - d.lugSpan) < 0.011, 'the lugs do not span 46.5');
  must(d.bezelZ[0] > d.caseTop + 0.1, 'the turning bezel rubs on the case');
  must(d.insertR[0] > d.ringR[1] + 0.05, 'the insert rubs on the crystal ring');
  must(d.crystalR > d.ringR[0] && d.crystalR < d.ringR[1], 'the crystal does not sit in its ring');
  must(d.dialR > d.ringR[0] - 0.2 && d.dialR < d.ringR[1], 'the dial edge shows inside the ring');
  must(d.mvtR < d.backGlassR, 'the back hides the edge of the movement');
  must(d.mvtBackZ > d.backZ + 1, 'the movement touches the back crystal');
  must(d.dialZ - d.mvtBackZ > 4.6, 'the movement has no room under the dial');
  must(d.crownZ + d.crownR < d.bezelZ[0], 'the crown fouls the bezel');
  must(d.crownX[0] > d.caseR, 'the crown sits inside the case');
  const order = [['the dial', d.dialZ], ['the hour hand', ...h.hour.z], ['the minute hand', ...h.minute.z], ['the seconds hand', ...h.second.z]];
  for (let i = 1; i < order.length; i++) must(order[i][1] - order[i - 1][order[i - 1].length - 1] >= 0.1, `${order[i][0]} rubs on ${order[i - 1][0]}`);
  must(d.glassUnder - h.second.z[1] >= 0.2, 'the seconds hand touches the crystal');
  must(CLASP.inner + 2 * CLASP.wall <= CLASP.width + 0.001, 'the clasp walls do not fit its width');
  return bad;
}
