// Calibre BVL 138: where everything lies. All of it is read off the maker's straight-on back picture (103297-back-maker-1.jpg,
// 23.62 px to the mm, axis at 802.5, 799) and kept here in that picture's pixels, so that a figure can be checked against it.
// px(), len() and trace() turn it into mm as the back shows it: x to the right (towards 9 o'clock), y up. movement.js builds in a
// group turned half a turn, so nothing is mirrored by hand. No three.js here: node loads this file to draw it over the picture.
export const SCALE = 23.62, AXIS = [802.5, 799];
const RAD = Math.PI / 180;
export const px = ([x, y]) => [(x - AXIS[0]) / SCALE, (AXIS[1] - y) / SCALE];
export const len = (d) => d / SCALE;

/** An arc in picture pixels; angles in degrees, anticlockwise as seen, 0 to the right. */
const arc = (cx, cy, r, a0, a1) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / Math.min(4, 46 / Math.sqrt(r)))), out = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * RAD; out.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]); }
  return out;
};
const RIM = 430;                                    // the plates' own edge, 18.2: just inside the ring
const rim = (a0, a1) => arc(AXIS[0], AXIS[1], RIM, a0, a1);
/** Corners [x, y, radius?] and arcs in one list, in pixels, to a closed outline in mm with the corners rounded. */
export function trace(...items) {
  const p = items.flatMap(q => (Array.isArray(q[0]) ? q : [q])), n = p.length, out = [];
  p.forEach((b, i) => {
    const a = p[(i + n - 1) % n], c = p[(i + 1) % n], r = b[2] || 0;
    if (!r) { out.push(b); return; }
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const cos = (u[0] * v[0] + u[1] * v[1]) / lu / lv, half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2;
    if (half > 1.54) { out.push(b); return; }
    const t = Math.min(r / Math.tan(half), 0.48 * lu, 0.48 * lv), A = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], C = [b[0] + v[0] / lv * t, b[1] + v[1] / lv * t];
    const k = Math.max(3, Math.ceil((Math.PI - 2 * half) / 0.14));
    for (let j = 0; j <= k; j++) {                  // a conic through both ends, weighted so that it is a true circle
      const s = j / k, w = Math.sin(half), d = (1 - s) ** 2 + 2 * s * (1 - s) * w + s * s;
      out.push([0, 1].map(m => ((1 - s) ** 2 * A[m] + 2 * s * (1 - s) * w * b[m] + s * s * C[m]) / d));
    }
  });
  return out.filter((q, i) => { const o = out[(i + 1) % out.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.35; }).map(px);
}

// ---- centres the parts share
export const ROTOR = { at: [1055, 747], recess: 167 };
export const BAL = { at: [584, 1015], r: 95, cut: 117 };
const TOP = [815.5, 504.5], CROWN = [541, 806], SECOND = [807, 799], FOURTH = [807, 1013], ESC = [717, 1042], THIRD = [922, 1076];

// ---- the plates, all in one plane: big bridge over the barrel, automatic bridge, middle bridge, lower bridge, the cover by the rotor
export const BRIDGES = {
  barrel: trace(rim(92.5, 157.5), arc(421, 660, 30, 121.7, -161.3), rim(162.5, 184), [488, 810, 8], arc(...CROWN, 34, 184, 350), [578, 793, 10], [627, 787, 90], [766, 780, 6], arc(...SECOND, 40, 152, 26), [850, 783, 5],
    [888, 782], arc(...ROTOR.at, 167, 191, 141), [929, 621, 12], [916, 601, 14], [893, 597, 10], [879, 599, 8], [842, 573, 5], arc(...TOP, 73, -68, -245), [784, 436]),
  auto: trace(rim(90.9, 43.6), arc(1130, 545, 33, 125, 212), [1104, 580, 3], arc(...ROTOR.at, 167, 72, 131), [941, 626, 4], [934, 611, 8], [917, 594, 12], [894, 589, 8], [879, 590, 8],
    [838, 562, 4], arc(...TOP, 57, -70, -250), [796, 446, 3]),
  middle: trace(rim(186.1, 195.2).reverse(), [487, 830, 6], arc(...CROWN, 52, 208, 350), [597, 811, 8], [627, 807, 90], [772, 802, 4], arc(...SECOND, 27, 186, -4), [840, 801, 4],
    [889, 802], arc(...ROTOR.at, 167, 199, 257), [1016, 940], [1014, 965, 14], [1060, 972, 60], [1100, 968, 80], [1140, 953, 90], [1175, 933, 90], rim(-14, -44), [1000, 1088], [962, 1083, 8],
    arc(...THIRD, 37, -22, -174), [880, 1062, 8], [790, 1040, 5], arc(...ESC, 65, 9, 111), arc(...BAL.at, 117, 18, 126), [503, 931, 13], [488, 926, 14], arc(440, 926, 38, 28, 148)),
  lower: trace(rim(-47.5, -70), arc(914, 1193, 33, 10, 200), rim(-79.7, -105.4), arc(668, 1161, 38, -42, 82), [665, 1121, 4], [692, 1090, 20], [700, 1062, 8], arc(...ESC, 20, 200, -8), [745, 1047, 6],
    [868, 1079, 6], arc(...THIRD, 52, 187, 335), [984, 1100, 8]),
  cover: trace(arc(...ROTOR.at, 167, 259, 336.5), [1216, 808, 2], rim(-1.3, -12.7), [1172, 924, 90], [1138, 944, 90], [1098, 959, 80], [1060, 963, 60], [1022, 957, 9], [1023, 930]),
};
/** The openings between n spokes w wide, r0 to r1 from the middle (0, 0), all in pixels, their corners rounded by q at the rim. */
export const spokeGaps = (n, r0, r1, w, phase, q) => Array.from({ length: n }, (_, k) => {
  const at = (r, a, f) => [AXIS[0] + r * Math.cos(a * RAD), AXIS[1] - r * Math.sin(a * RAD), f], a0 = phase + 360 * k / n, a1 = a0 + 360 / n;
  const d1 = Math.asin(w / 2 / r1) / RAD, d0 = Math.asin(w / 2 / r0) / RAD, e = Math.min((a1 - a0) / 3, q / r1 / RAD * 1.3);
  return trace(at(r1, a0 + d1, q), arc(...AXIS, r1, a0 + d1 + e, a1 - d1 - e), at(r1, a1 - d1, q), at(r0, a1 - d0), arc(...AXIS, r0, a1 - d0 - 3, a0 + d0 + 3), at(r0, a0 + d0));
});
/** Lower parts of the main plate that stand up into view. */
export const LEDGE = trace(arc(...ROTOR.at, 168, 73, 38), rim(26, 44), arc(1130, 545, 30, 128, 210));
export const FEET = [trace(rim(200, 214), [470, 1020, 6], [482, 985, 8], [478, 962, 4], [446, 958, 4]), trace(rim(-124, -108), [650, 1175], [640, 1132, 4], [612, 1134, 10], [590, 1140, 4])];

// ---- stones [x, y, radius of the stone, radius of the sink]. flat: a broad flat cap; cup: a small one with its pivot in an oil cup
export const FLAT = [[701, 483, 13.5, 16], [725, 560, 13.5, 15.5], [547, 621, 15, 18], [617, 621, 14, 15.5], [725, 683, 14, 15.5], [677, 761, 14.5, 17.5], [831, 621, 15, 18]];
export const CUP = [[883, 466, 8.5, 10.5], [952, 478, 8, 10], [1022, 494, 8, 10], [952, 548, 8, 10], [1002, 545, 7, 9], [807, 799, 11, 13],
  [812, 907, 11, 13], [960, 950, 13, 15.5], [807, 1013, 13.5, 15], [922, 1076, 13.5, 15], [717, 1042, 10, 12]];
export const CASERING = [412, 419, 424, 430.7];      // the dark ring that lies over the plates' edge: its inner edge, two steps, its outer edge
export const RINGSTONE = [688, 621, 13, 15.5];      // a stone round the barrel's bright arbor
// let into the floor of the rotor's recess. The third is under the rotor on this picture; slanted ones with the rotor elsewhere show it
export const DEEP = [[1114, 608, 12.5, 14.5], [914, 692, 12.5, 14.5], [1075, 893.5, 12.5, 14.5]];
// ---- screws [x, y, radius of the sink, slot in degrees]
export const SCREWS = [[757.5, 407, 20.5, 62], [822.5, 408, 20.5, 0], [886, 562, 21, -10], [897, 623, 21, -18], [1076, 511, 21, -12], [413, 727, 21, -5], [478, 866, 21, -68], [682, 883, 21, 32],
  [1163, 977, 21, -42], [1097, 1070, 21, -2], [998, 1139, 21, -75], [740, 1133, 21, 75], [1068, 940, 11.5, 50], [1197, 886, 12, 40]];
export const CLAMPS = [{ at: [421, 660], r: 26, deg: 10 }, { at: [1130, 548], r: 28, deg: -40 }, { at: [914, 1195], r: 28, deg: -25 }];   // the big ones at the rim
export const POSTS = [[543, 574, 12.5], [563, 686, 12.5], [599, 754, 11.5], [541, 808, 10]];   // steel cups with a round-ended pin in them
export const PINS = [[572, 556, 4], [894, 420, 6], [907, 405, 6], [912, 434, 7], [816, 504, 6], [1016, 559, 6], [1043, 549, 5.5], [1063, 550, 6], [1082, 552, 6], [1014, 1042, 6]];
export const HOLES = [{ at: [893, 931], r: 20 }, { at: [981, 1020], r: 12.5 }, { at: [984, 561], r: 10 }, { at: [595, 567], r: 15.5 }];   // openings on wheels and screws below

// ---- wheels under the bridges: tip radius, teeth, top and thickness (mm under the bridges' faces). Teeth of top, third and crown are counted on the picture
export const WHEELS = {
  second: { at: SECOND, r: 94, teeth: 92, rim: 17, spokes: 5, phase: 14, z: 0.68, h: 0.16, key: 'gilt' },
  fourth: { at: FOURTH, r: 85, teeth: 96, rim: 9, spokes: 5, phase: 186, z: 0.68, h: 0.13, key: 'gilt' },
  third: { at: THIRD, r: 49, teeth: 51, rim: 12, spokes: 0, phase: 0, z: 0.65, h: 0.16, key: 'gilt' },
  top: { at: TOP, r: 67, teeth: 42, rim: 20, spokes: 0, phase: 0, z: 0.45, h: 0.15, key: 'gilt' },
  crown: { at: CROWN, r: 48.5, teeth: 28, rim: 12, spokes: 0, phase: 2, z: 0.68, h: 0.2, key: 'steel' },
  barrel: { at: [688, 621], r: 181, teeth: 120, rim: 20, spokes: 0, phase: 0, z: 0.95, h: 0.25, key: 'steel' },
  left: { at: [812, 907], r: 96, teeth: 90, rim: 30, spokes: 0, phase: 0, z: 0.94, h: 0.14, key: 'gilt' },
  right: { at: [960, 950], r: 84, teeth: 80, rim: 13, spokes: 5, phase: 62, z: 1.52, h: 0.14, key: 'gilt' },   // seen through the window in the recess's floor, on the slanted pictures
  date: { at: [1003, 552], r: 22, teeth: 26, rim: 6, spokes: 0, phase: 0, z: 0.7, h: 0.14, key: 'gilt' },
};
export const ESCAPE = { at: ESC, r: 59, teeth: 20 };

// ---- the balance bridge, its two screws, the regulator and what lies under the wheel
export const COCK = trace(arc(440, 926, 29, 8, 292), [470, 957, 10], [536, 996, 14], arc(...BAL.at, 45, 157, 255), [601, 1066, 14], [614, 1086, 14], [644, 1140, 8], arc(668, 1161, 30, 150, 412), [668, 1131, 10],
  [628, 1058, 14], arc(...BAL.at, 45, -24, 138), [540, 974, 10], [476, 934, 14]);
export const COCKSCREWS = [[440, 926, 21, -22], [668, 1161, 21, -52]];
export const REG = {
  ring: trace(arc(...BAL.at, 37, 38, 322), [624, 1027, 8], [630, 1022, 6], [657, 1020, 3], [653, 987, 3], [626, 995, 14]),
  slot: trace([547, 1016], [563, 1012], [563, 1016], [547, 1020]), gold: 23, stone: 8.5,
  stud: trace([580, 962, 6], [586, 949, 6], [597, 946, 6], [615, 953, 3], [606, 984], [583, 980]),
};
export const PALLET = { bridge: trace(arc(651, 1031, 19, -60, 130), [622, 1035, 6], [626, 1058, 5], [634, 1064, 3], [646, 1052, 6]), stone: [651, 1031, 9.5, 11.5], plate: trace([546, 1052, 8], [553, 1088, 10], [571, 1102, 10], [612, 1082, 10], [602, 1046, 8]), screw: [571, 1074, 14, -5] };

// ---- the rotor
export const WEIGHT = trace(arc(...ROTOR.at, 151, 186.5, 356.5), [1165, 752], [1130, 745, 2], arc(...ROTOR.at, 72, -2, -178), [980, 745, 2], [968, 750, 60], [940, 759, 60]);
export const HUB = { teeth: 72.5, n: 56, disc: 62, ear: 76, earDeg: 22, race: 42, lip: 39.6, race0: 35, cage: 34.4, inner: 30, inner0: 23.6, screw: 22.4, deg: 28, balls: 7, ball: -20 };
export const WINDOW = { at: [960, 950], r: 89 };            // the opening in that floor over the wheel named right
export const WINDER = { at: [985, 645], r: 56, teeth: 45, ring: 26.2, stud: 21.6, bite: [109, 56, 5.2] };   // the bite out of its cap: from, to (degrees), and how deep

// ---- the words [R]: middle, cap height and width in pixels; slope: degrees at the two ends of a line that bends
export const WORDS = {
  jewels: { text: 'THIRTY-SIX (36) JEWELS', from: [766, 933], to: [1066, 1003], a0: -19, a1: -7, cap: 20.5 },
  calibre: { text: 'BVL 138', from: [852, 1020], to: [947, 1041], a0: -14, a1: -11, cap: 20 },
  swiss: { text: 'SWISS MADE', r: 395, mid: 181.2, width: 153, cap: 19 },
  name: { at: [1059, 836], width: 206, cap: 22 }, metal: { at: [1058, 878], width: 48, cap: 13 },
};
// ---- the stripes: the line between two of them, and their pitch
export const STRIPE = { x: 746.3, pitch: 59.95 };
