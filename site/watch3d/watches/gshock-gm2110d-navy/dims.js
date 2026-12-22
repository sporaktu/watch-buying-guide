// Shared dimensions of the Casio G-Shock GM-2110D-2B, mm. Sources: research/watch3d/gshock-gm2110d-navy.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower rim of the steel cover, the resin case and the
// steel back stand under it. Buttons: B LIGHT at 2, D START at 4, C MODE at 8, A ADJUST at 10. Seen from behind with 12 up, 3 is on
// the LEFT. No three.js here: node loads this file to run checkDims().
const RAD = Math.PI / 180;

export const D = {
  // --- over all
  length: 49.3, width: 44.4, thickness: 11.8,   // [M] Casio Europe; lug end to lug end, across the guards at 3 and 9, back to bezel
  backZ: -1.2,          // [R] the back's lowest point under the cover's rim (WEBC side: 1.2 of 11.8)
  faceZ: 10.6,          // [M] the bezel's top: backZ + thickness

  // --- the octagon ring on top (bezel.js): hairline face, mirror flanks. Quarter outline as corners; octagon() gives it whole
  faceCorners: [[10.2, 19.4], [20.0, 8.5]],    // [R] the face's edge: the corner between 12 and 1:30, and between 1:30 and 3
  ringCorners: [[10.4, 20.15], [20.35, 8.65]],  // [R] the ring's foot, 0.75 further out at 12 and 6, 0.2 to 0.35 elsewhere
  bow: [0.1, 0.62, 0.1, 0.15],   // [R] how far a side bulges between its corners: slanted, at 12 or 6, slanted, at 3 or 9
  cornerR: 1.0,         // [E] the corners' rounding, in plan
  ringZ: 8.0,           // [R] the ring's foot, where the skirt begins (WEBC side: 2.6 below the face)
  openR: 17.05,         // [R] the opening's edge on the face
  textR: 18.45,         // [R] middle of the bezel's lettering from the centre at 12 and 6 (17.6 to 19.3)

  // --- glass
  glassR: 16.7, glassBevel: 0.5,   // [R] its bright edge runs from 16.15 to 16.65
  glassTop: 10.35,      // [E] just under the face
  glassUnder: 9.05,     // [E] 1.3 thick

  // --- the cover under the ring (case.js)
  lugEndY: 24.65,       // [M] half the length
  guardX: 22.2,         // [M] half the width
  lugHalf: 13.0,        // [R] half the case's width at its end, the same as the end link's
  lugEndZ: 3.1,         // [R] top edge of the case's end face (WEBC side)
  buttonY: 9.7,         // [R] the buttons' middles above and below the 3-9 line (FRONT: px 420 and 741)
  buttonZ: 3.7,         // [R] WEBC side
  buttonR: 2.1,         // [R] WEBC side: 4.2 across
  screwY: 20.3, screwZ: 3.0, screwR: 1.6,   // [R] the round screw in each lug's flank
  guardHalf: 5.6,       // [R] half the length of the flat guard between two buttons (FRONT)
  guardZ0: 0.9, guardZ1: 6.9,   // [R] the guard's brushed face (WEBC side)

  // --- dial and flange (dial.js)
  flangeTopR: 16.15, flangeTopZ: 8.95,   // [R] radius; [E] height
  flangeBreakR: 14.9, flangeBreakZ: 8.35, // [R]; [E]
  flangeFootR: 13.9, dialZ: 6.4,   // [R]; [R] the dial 2.4 under the lume blocks (slide of the centres on FRONT)
  fieldR: 12.55,        // [R] the central field; the ring of fine steps lies between it and the flange's foot
  fieldZ: 6.6,          // [E] the field stands 0.2 over the ring
  markerLipZ: 8.85, markerArmZ: 7.35,   // [E] a marker's lip on the flange; [R] the top of its arm, 1.5 under the lume blocks
  sub: [-9.0, 0],       // [R] middle of the day dial
  subDiscR: 3.45, subRing0: 3.6, subRing1: 5.1, subCollar: 5.9,   // [R]
  lcdZ: 5.75,           // [E] the LCD lies under the field
  // The LCD's window, corner by corner [R]
  lcd: [[4.25, -2.1], [10.45, -2.1], [10.45, -4.15], [5.55, -9.0], [-2.45, -9.0]],
  lcdLineY: -5.3,       // [R] the line between its two rows

  // --- hands (hands.js): undersides and tops of their stack
  dayHandZ: [6.75, 7.05],
  hourZ: [7.55, 7.85],
  minuteZ: [8.0, 8.3],
  bossTop: 8.6,
  hourLen: 8.2, minuteLen: 12.2,   // [R]
  hourTail: 4.7, minuteTail: 4.85, // [R]
  dayTip: 3.2,                     // [R]

  // --- back (back.js): the steel plate's flat, its dome and the resin under the cover
  plateZ: -0.87,        // [E] underside of the flat plate with its four screws
  domeR: 14.3,          // [R] where the raised round's flat begins; its shoulder's foot is at 16.3 (both backs, turned square)
  backScrew: [10.8, 16.08],   // [R] |x|, |y| of the four screws (WEBC and ABTW backs)

  // --- end link (bracelet.js): it leaves the case at linkHeading, its top edge against the case's end
  linkHeading: -50 * RAD,   // [R] 49 to 57 degrees on WEBC's side; FRONT's foreshortening gives 54
  linkThick: 3.3,       // [R]
  endLinkBody: 9.1,     // [R] HWG: along the band, from the case to the end of its body
  linkPin: [0, 0],      // filled in below
};
/** Top edge of the end link at the case, just clear of the case's end, and its direction and outward normal in (y, z). */
export const LINK = (() => {
  const c = Math.cos(D.linkHeading), s = Math.sin(D.linkHeading), top = [D.lugEndY + 0.12, D.lugEndZ - 0.05], along = [c, s], out = [-s, c];
  const line = [top[0] - out[0] * D.linkThick / 2, top[1] - out[1] * D.linkThick / 2];   // the pin line at the case's end
  return { top, along, out, line };
})();
D.linkPin = [LINK.line[0] + LINK.along[0] * (D.endLinkBody + 2.0), LINK.line[1] + LINK.along[1] * (D.endLinkBody + 2.0)];   // the body ends horn + gap (1.65 + 0.35) short of the pin

/** One of the ring's outlines, whole, anticlockwise from 3 o'clock's lower corner: [x, y] points, n along each side, the sides bowed
 *  out and the corners rounded. grow moves every side out by that much. */
export function octagon([a, b], { bow = D.bow, r = D.cornerR, grow = 0, n = 24, nc = 6 } = {}) {
  const q = [b, a], base = [...q, ...q.slice().reverse().map(([x, y]) => [-x, y])];         // 3 side round to 9 over the top
  const P = [...base, ...base.map(([x, y]) => [-x, -y])].map(([x, y]) => { const l = Math.hypot(x, y); return [x + x / l * grow, y + y / l * grow]; });
  const N = P.length, sides = P.map((p, i) => {                                             // each side as an arc through its two corners
    const e = P[(i + 1) % N], L = Math.hypot(e[0] - p[0], e[1] - p[1]), nx = (e[1] - p[1]) / L, ny = -(e[0] - p[0]) / L;
    return (t) => { const h = 4 * (bow.length ? bow[i % 4] : bow) * t * (1 - t); return [p[0] + (e[0] - p[0]) * t + nx * h, p[1] + (e[1] - p[1]) * t + ny * h, L]; };
  });
  const out = [];
  for (let i = 0; i < N; i++) {
    const s = sides[i], e = sides[(i + 1) % N], L = s(0)[2], M = e(0)[2], ta = r * 0.45 / L, tb = r * 0.45 / M;   // the bend at a corner is 45 degrees or so
    const t0 = r * 0.45 / L;
    for (let k = 0; k <= n; k++) { const p = s(t0 + (1 - 2 * t0) * k / n); out.push([p[0], p[1]]); }
    const A = s(1 - ta), B = e(tb), C = P[(i + 1) % N];                                       // a quadratic round the corner
    for (let k = 1; k < nc; k++) { const t = k / nc; out.push([0, 1].map(j => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * C[j] + t * t * B[j])); }
  }
  return out;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(D.faceZ - D.backZ - D.thickness) < 0.02, `thickness is ${(D.faceZ - D.backZ).toFixed(2)}, not ${D.thickness}`);
  need(Math.abs(2 * D.lugEndY - D.length) < 0.02, `lug to lug is ${(2 * D.lugEndY).toFixed(2)}, not ${D.length}`);
  need(Math.abs(2 * D.guardX - D.width) < 0.02, `the width is ${(2 * D.guardX).toFixed(2)}, not ${D.width}`);
  const face = octagon(D.faceCorners), foot = octagon(D.ringCorners), reach = (p, k) => Math.max(...p.map(v => v[k]));
  need(reach(foot, 0) < D.guardX && reach(foot, 1) < D.lugEndY, 'the bezel ring is wider than the case under it');
  need(reach(face, 0) < reach(foot, 0) && reach(face, 1) < reach(foot, 1), 'the bezel face overhangs its foot');
  need(Math.min(...face.map(p => Math.hypot(...p))) > D.openR + 2.5, 'the bezel face is too narrow for its lettering');
  const up = ['backZ', 'plateZ', 'lcdZ', 'dialZ', 'fieldZ', 'markerArmZ', 'flangeBreakZ', 'markerLipZ', 'glassUnder', 'glassTop', 'faceZ'];
  for (let i = 1; i < up.length; i++) need(D[up[i]] > D[up[i - 1]], `${up[i]} (${D[up[i]]}) is not above ${up[i - 1]} (${D[up[i - 1]]})`);
  const rad = ['fieldR', 'flangeFootR', 'flangeBreakR', 'flangeTopR', 'glassR', 'openR'];
  for (let i = 1; i < rad.length; i++) need(D[rad[i]] > D[rad[i - 1]], `${rad[i]} (${D[rad[i]]}) is not outside ${rad[i - 1]} (${D[rad[i - 1]]})`);
  const air = (what, lo, hi, least) => need(lo - hi >= least - 1e-9, `${what}: ${(lo - hi).toFixed(2)} of air, under ${least}`);
  air('day hand over the dial', D.dayHandZ[0], D.fieldZ, 0.1);
  air('hour hand over the day hand', D.hourZ[0], D.dayHandZ[1], 0.1);
  air('hour hand over the markers', D.hourZ[0], D.markerArmZ, 0.1);
  air('minute hand over the hour hand', D.minuteZ[0], D.hourZ[1], 0.1);
  air('glass over the hands', D.glassUnder, D.bossTop, 0.2);
  need(D.minuteLen < D.flangeFootR, 'the minute hand reaches the flange');
  need(Math.hypot(D.sub[0], D.sub[1]) - D.dayTip > 1.05, 'the day hand reaches the hands\' boss');
  need(D.buttonY - D.buttonR > D.guardHalf - 0.05, 'the guard covers a button');
  need(D.screwY + D.screwR < D.lugEndY - 0.5, 'a lug screw runs out of the lug');
  need(D.screwZ - D.screwR > 0 && D.buttonZ - D.buttonR > 0, 'a screw or button hangs under the cover');
  need(D.linkPin[0] > D.lugEndY, 'the first hinge is inside the case');
  return bad;
}
