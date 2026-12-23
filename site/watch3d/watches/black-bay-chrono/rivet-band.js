// The three-link riveted bracelet as numbers, for the steel watch and for the steel and gold one. Pure maths (no three.js, no canvas), so the
// loop check runs in node. How the links are made: families/tudor/rivet-link.js; the clasps: rivet-clasp.js.
//
// The two are not the same bracelet. On steel the three rows taper together and it closes with the T-fit clasp, which is the Black Bay
// 58 GMT's by every proportion that can be read; on steel and gold the centre row keeps its width and the clasp is the older, shorter one.
//
// Marks: [R] read off Tudor's pictures: the fronts of -0011 and 79363N-0001 (26.65 px a mm at the lugs, from the 22 mm between them) and the
// flat bracelet pictures, whose scale is the pitch's (27.7 and 27.4 px a mm); [E] chosen. No count of the links was found.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { knuckleBars, knuckleLink, linkBends, checkBand, placeLink } from '../../kit/knuckle.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

const COMMON = {
  pitch: 10.4,          // [R]
  pin0: [26.5, -0.3],   // [R] the short centre piece ends 2.95 past the lug tips on the front; the height [E], under the lugs' line
  heading0: -30 * DEG,  // [R] the first link shows 8.9 of its 10.3 on the front: about 30 degrees
  maxTurn: 45 * DEG,
  thickness: 2.9, endGap: 0.13, rowGap: 0.08, capsuleTop: 1.1, capsuleUnder: 1.1,   // as the GMT's
  widthEnd: 21.85,      // between lugs 22 apart
  taperLength: 30, taperOffset: 0,
};
export const STEEL = {
  ...COMMON, links12: 7, links6: 6,                      // [E] the GMT's count, whose clasp and links these are
  heading0: -32.978 * DEG, claspSpan: 35.5, head12: 9.2177, head6: 26.2823,
  widths: [20.9, 19.4, 17.9, 16.9, 16.3, 16.0, 16.0],     // [R] 20.9, then 19.7 on the front; 16.9 and 16.0 beside the clasp
  centres: [10.1, 10.0, 9.8, 9.5, 9.2, 9.0, 9.0],         // [R] 10.1 on the front, 9.5 and 9.0 beside the clasp
  claspWidth: 18.1, claspR: 80, claspOut: 2.35, claspIn: 2.2,
};
export const GOLD = {
  ...COMMON, links12: 6, links6: 6,                      // [E]
  heading0: -42.0143 * DEG,
  claspSpan: 25.2, head12: 12.6, head6: 12.6,             // [R] pin to pin: the rod shows at one end, at the other the next joint less one pitch
  widths: [20.9, 19.8, 19.0, 18.6, 18.6, 18.6],     // [R] 18.6 beside the clasp
  centres: [10.1, 10.1, 10.1, 10.1, 10.1, 10.1],    // [R]
  claspWidth: 19.0, claspR: 70, claspOut: 2.0, claspIn: 2.2,
};

/** Figures of the links and end links that only rivet-link.js needs, mm. As the GMT's where nothing is said. */
export const LINK = {
  BEVEL: 0.36, DOME: 0.13, HAIR: 0.09,
  CREASE_Y: 23.9,   // [R] where the end link's plate stops and its short centre piece starts: 1.0 inside the lug tips
  CREASE_GAP: 0.11, TOP_DEPTH: 0.04,
  BLOCK_IN: 16.9,   // the outer blocks run in to here, under the bezel and inside the case wall
  BLOCK_OUT: 24.9,  // [R] ...and out to here, level with the lug tips
  NOTCH_Y: 22.9,    // [E] the spring bar's notch
  PLATE_IN: 18.6, PLATE_T: 1.5, RING_R: 17.6, FLOOR: 0.1, CLEAR: 1.6, PIECE_BULGE: 0.1,
  THIN: 0.003, THIN_STEP: 0.8, CLEAR_MIN: 0.08,
};

/** Wrist shape of each half for kit/loop.js: found by a search for even joints that bring both halves to the clasp at one height. */
const SHAPE = {
  steel: {
    12: { peak: 0.139685, spread: 0.377286, second: 0.237943, peak2: 0.471819, spread2: 0.126205, base: 0.3 },
    6: { peak: 0.171829, spread: 0.325351, second: -0.001772, peak2: 1.066845, spread2: 0.153317, base: 0.3 },
  },
  gold: {
    12: { peak: 0.839435, spread: 0.168381, second: 0.036968, peak2: 1.296874, spread2: 0.40855, base: 0.3 },
    6: { peak: 0.839435, spread: 0.168381, second: 0.036968, peak2: 1.296874, spread2: 0.40855, base: 0.3 },
  },
};
const TURN0 = -14 * DEG;    // the turn at the first pin, for the first link's shape only

export const lugs = { gap: D.lugGap, lugTop, lugUnder, underLugTop };

/** One bracelet's figures and functions, as rivet-link.js and the clasps take them. */
export function rivetBand(B, shape = SHAPE[B === GOLD ? 'gold' : 'steel']) {
  /** The three rows of a link w wide; the centre row's width goes with the link's. */
  const rowsAt = (w) => {
    let i = B.widths.findIndex((v) => v <= w + 1e-6);
    if (i < 0) i = B.widths.length - 1;
    const c = B.centres[i] / 2, g = B.rowGap / 2;
    return [{ index: 0, outer: true, x0: -w / 2, x1: -c - g }, { index: 1, outer: false, x0: -c + g, x1: c - g }, { index: 2, outer: true, x0: c + g, x1: w / 2 }];
  };
  const rivetsAt = () => [0, B.pitch - B.thickness - B.endGap];
  /** What shows at a link's rivets: 'dome', or on the links nearest the clasp, which come out, 'screw' and 'pin' at the near one. */
  const headsOf = (half, k, side) => ({ near: k < 3 ? 'dome' : (half === 6) === (side > 0) ? 'screw' : 'pin', far: 'dome' });
  const profiles = (L) => {
    const r = B.thickness / 2, last = L.pins.length - 2;
    return linkBends(L, TURN0, { follow: 1 }).map(({ bendA, bendB }, k) => {
      const plain = knuckleLink({ pitch: B.pitch, r, gap: B.endGap, bendA, bendB });
      const round = knuckleLink({ pitch: B.pitch, r, gap: B.endGap, bendA, bendB, lipTop: B.capsuleTop, lipUnder: B.capsuleUnder });
      return { outer: round.outer, centre: plain.centre, last: k === last, top: plain.top, under: plain.under };
    });
  };
  const half = (n, head, s) => solveLoop({ ...B, ...s, segments: n, head });
  function solveBand() {
    const failures = [], L12 = half(B.links12, B.head12, shape[12]), L6 = half(B.links6, B.head6, shape[6]), r = B.thickness / 2, halves = {}, smooth = {};
    for (const [name, L] of [[12, L12], [6, L6]]) {
      failures.push(...checkLoop(L).map((f) => `${name} o'clock half: ${f}`));
      L.pins.forEach(([y, z], k) => {
        if (Math.abs(y) < D.backR && z + r > D.backZ) failures.push(`pin ${k} of the ${name} o'clock half is inside the case back`);
        if (k && Math.abs(y) < D.lugTipY && z + r > D.lugUnderTip) failures.push(`pin ${k} of the ${name} o'clock half is inside the lugs`);
      });
      const links = profiles(L);
      halves[name] = { L, links };
      const c = checkBand(L, { outer: links.map((p, k) => placeLink(L, k, p.outer)), centre: links.map((p, k) => placeLink(L, k, p.centre)), thickness: B.thickness, turn0: TURN0 });
      smooth[name] = { ripple: c.ripple.worst, step: c.step, mismatch: c.mismatch };
      failures.push(...c.failures.map((f) => `${name} o'clock half: ${f}`));
    }
    if (Math.abs(B.head12 + B.head6 - B.claspSpan) > 1e-6) failures.push('the clasp\'s two shares are not its length');
    const off = L12.seam[1] - L6.seam[1];
    if (Math.abs(off) > 0.02) failures.push(`the two halves reach the clasp ${off.toFixed(3)} mm apart in height, so it is not level`);
    if (B.widthEnd > D.lugGap || B.widths[0] > D.lugGap) failures.push('the bracelet is wider than the gap between the lugs');
    if (B.pin0[0] - D.lugTipY < r) failures.push('the first link\'s round runs into the lug tips');
    const y12 = L12.pins[B.links12][0], y6 = -L6.pins[B.links6][0], zp = L12.pins[B.links12][1], yc = (y12 + y6) / 2, h = (y12 - y6) / 2, zc = zp + Math.sqrt(B.claspR ** 2 - h * h);
    const deg = (L) => L.turns.map((t) => +(-t / DEG).toFixed(1));
    const summary = {
      failures, pin0: [...B.pin0], seam: L12.seam.map((v) => +v.toFixed(4)), seam6: L6.seam.map((v) => +v.toFixed(4)), pins: B.links12 + B.links6 + 2, links: B.links12 + B.links6,
      length: +(L12.length + L6.length).toFixed(1), maxTurnDeg: Math.max(...deg(L12), ...deg(L6)), turns12: deg(L12), turns6: deg(L6), widthAtLug: B.widths[0], widthAtClasp: B.widths[B.widths.length - 1],
      widest: +Math.max(...L12.pins.map((p) => p[0]), ...L6.pins.map((p) => p[0])).toFixed(2), smooth,
    };
    return { halves, clasp: { y12, y6, zPin: zp, yc, zc, r: B.claspR, at: (y) => zc - Math.sqrt(B.claspR ** 2 - (y - yc) ** 2) }, failures, summary };
  }
  return { BAND: B, LINK, WIDTHS: B.widths, rowsAt, rivetsAt, headsOf, solveBand, lugs };
}
